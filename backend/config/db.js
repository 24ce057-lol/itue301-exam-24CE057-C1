const mongoose = require("mongoose");
module.exports = async function connectDB() {
  // Atlas may need longer than a local server during DNS discovery or failover.
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 30000,
  });
  console.log("[DB] Connected to swiftparcel");
};
