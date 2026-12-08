const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Asynchronous listener for parcel-booked events.
 * Simulates a 2-second SMS notification without blocking the HTTP response.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS for ${trackingId} -> ${destinationCity} (${customerEmail})`
    );

    await delay(2000);

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | SMS delivered for ${trackingId} (${customerEmail})`
    );
  } catch (err) {
    // Never allow background notification failures to crash the server
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | Failed for ${trackingId}:`,
      err.message
    );
  }
});
