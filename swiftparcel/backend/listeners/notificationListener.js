const parcelEvents = require('../events/parcelEvents');

/**
 * Simulated asynchronous SMS notification listener for booked parcels.
 * Runs in the background so the HTTP response is not delayed.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start ${new Date().toISOString()} | trackingId=${trackingId} destination=${destinationCity} email=${email}`
    );
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(
      `[NOTIFY] done ${new Date().toISOString()} | SMS sent for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error ${new Date().toISOString()} | ${err.message}`);
  }
});
