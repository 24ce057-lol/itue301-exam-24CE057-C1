const events = require("../events/parcelEvents");
let registered = false;
module.exports = function registerNotificationListener() {
  if (registered) return;
  registered = true;
  events.on("parcel-booked", async ({ trackingId, destinationCity, email }) => {
    try {
      console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId}`);
      // A timer yields to Node's event loop; it does not block HTTP requests.
      await new Promise((resolve) => setTimeout(resolve, 2000));
      console.log(
        `[NOTIFY] done ${new Date().toISOString()} ${trackingId} SMS simulation to ${email}: parcel for ${destinationCity}`,
      );
    } catch (err) {
      console.error("[NOTIFY] failed", err.message);
    }
  });
};
