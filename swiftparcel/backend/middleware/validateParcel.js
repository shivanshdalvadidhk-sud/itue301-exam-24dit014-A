const ALLOWED_SERVICES = ['standard', 'express'];

/**
 * Validates POST /api/v1/parcels request body BEFORE any database call.
 */
const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    errors.push('originHubId is required');
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    errors.push('destinationCity must be a non-empty string');
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a valid number');
  }

  if (serviceType !== undefined && !ALLOWED_SERVICES.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${ALLOWED_SERVICES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  return next();
};

module.exports = validateParcel;
