const { randomInt } = require("node:crypto");
const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const Customer = require("../models/Customer");
const events = require("../events/parcelEvents");
const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];
exports.create = async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational)
    return res.status(400).json({
      success: false,
      message: "Origin hub does not exist or is not operational",
    });
  const customer = await Customer.findById(req.user.id);
  if (!customer)
    return res
      .status(401)
      .json({ success: false, message: "Customer no longer exists" });
  // Never trust a price or customer ID supplied by the browser.
  const charge = Math.round(
    (50 + 20 * weightKg) * (serviceType === "express" ? 1.5 : 1),
  );
  let parcel;
  // The unique index is the final authority, even across concurrent processes.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      parcel = await Parcel.create({
        trackingId: `SP${Date.now()}${randomInt(100000, 1000000)}`,
        customerId: req.user.id,
        originHubId,
        destinationCity,
        weightKg,
        serviceType,
        charge,
      });
      break;
    } catch (err) {
      if (err.code !== 11000 || !err.keyPattern?.trackingId || attempt === 4)
        throw err;
    }
  }
  // emit() starts the listener, but does not await its asynchronous two-second work.
  events.emit("parcel-booked", {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });
  res
    .status(201)
    .json({ success: true, parcel, trackingId: parcel.trackingId });
};
exports.mine = async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate("originHubId", "name city");
  res.json({ success: true, parcels });
};
exports.cancel = async (req, res) => {
  const current = await Parcel.findById(req.params.id);
  if (!current)
    return res
      .status(404)
      .json({ success: false, message: "Parcel not found" });
  if (current.customerId.toString() !== req.user.id)
    return res
      .status(403)
      .json({ success: false, message: "Only the parcel owner can cancel it" });
  // Include the old status in the update filter so two requests cannot both win.
  const parcel = await Parcel.findOneAndUpdate(
    { _id: current._id, customerId: req.user.id, status: "booked" },
    { $set: { status: "cancelled" } },
    { returnDocument: "after", runValidators: true },
  );
  if (!parcel)
    return res.status(400).json({
      success: false,
      message: "Only booked parcels can be cancelled",
    });
  res.json({ success: true, parcel });
};
exports.updateStatus = async (req, res) => {
  const current = await Parcel.findById(req.params.id);
  if (!current)
    return res
      .status(404)
      .json({ success: false, message: "Parcel not found" });
  const index = FLOW.indexOf(current.status);
  const status = req.body?.status;
  const nextIndex = FLOW.indexOf(status);
  if (index < 0 || nextIndex !== index + 1)
    return res.status(400).json({
      success: false,
      message:
        "Only the next status in booked → in-transit → out-for-delivery → delivered is allowed",
    });
  const parcel = await Parcel.findOneAndUpdate(
    { _id: current._id, status: current.status },
    { $set: { status } },
    { returnDocument: "after", runValidators: true },
  );
  if (!parcel)
    return res.status(400).json({
      success: false,
      message: "Parcel changed concurrently; reload before retrying",
    });
  res.json({ success: true, parcel });
};
