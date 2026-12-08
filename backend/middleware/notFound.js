// Reaching this middleware means no API router matched the request.
module.exports = (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
};
