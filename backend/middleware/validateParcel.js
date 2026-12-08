const mongoose = require("mongoose");
module.exports = (req, res, next) => {
  const { destinationCity, weightKg, serviceType, originHubId } =
    req.body || {};
  let message;
  if (typeof destinationCity !== "string" || !destinationCity.trim())
    message = "destinationCity must be a non-empty string";
  else if (
    typeof weightKg !== "number" ||
    !Number.isFinite(weightKg) ||
    weightKg < 0.1 ||
    weightKg > 30
  )
    message = "weightKg must be a finite number between 0.1 and 30";
  else if (!["standard", "express"].includes(serviceType))
    message = "serviceType must be standard or express";
  else if (!mongoose.isObjectIdOrHexString(originHubId))
    message = "originHubId must be a valid MongoDB ID";
  if (message) return res.status(400).json({ success: false, message });
  next();
};
