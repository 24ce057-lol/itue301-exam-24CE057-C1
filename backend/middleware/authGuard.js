const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
module.exports = (req, res, next) => {
  const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || "");
  if (!match)
    return res
      .status(401)
      .json({ success: false, message: "Bearer token required" });
  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (
      !mongoose.isObjectIdOrHexString(payload.id) ||
      !["customer", "agent", "admin"].includes(payload.role)
    )
      throw new Error("Invalid claims");
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
};
