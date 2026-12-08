const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const calculateCharge = require('../utils/calculateCharge');
const generateTrackingId = require('../utils/generateTrackingId');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

/**
 * POST /api/v1/parcels
 * Customer-only endpoint to book a parcel.
 */
const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub is not operational',
      });
    }

    const computedCharge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge: computedCharge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Emit asynchronous notification event without blocking the 201 response
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : 'unknown',
    });

    return res.status(201).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/parcels/my
 * Lists the logged-in customer's parcels sorted newest first with hub details.
 */
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only endpoint to cancel a parcel while status is 'booked'.
 */
const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the parcel owner can cancel this parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel because its status is "${parcel.status}"`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint to move parcel status forward exactly one step along FLOW.
 */
const updateParcelStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: `Cannot update status from "${parcel.status}"`,
      });
    }

    if (currentIndex === FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: 'Parcel has already been delivered',
      });
    }

    const expectedNextStatus = FLOW[currentIndex + 1];
    const requestedStatus = req.body && req.body.status;

    if (requestedStatus !== undefined) {
      const targetIndex = FLOW.indexOf(requestedStatus);
      if (targetIndex === -1 || targetIndex !== currentIndex + 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${parcel.status}" to "${requestedStatus}". Next valid status is "${expectedNextStatus}".`,
        });
      }
    }

    parcel.status = expectedNextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
