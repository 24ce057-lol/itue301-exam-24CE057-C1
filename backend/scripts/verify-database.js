require("dotenv").config({
  path: require("node:path").join(__dirname, "../.env"),
  quiet: true,
});
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Hub = require("../models/Hub");
const Parcel = require("../models/Parcel");
async function main() {
  await require("../config/db")();
  const before = {
    customers: await Customer.countDocuments(),
    hubs: await Hub.countDocuments(),
  };
  execFileSync(process.execPath, [path.join(__dirname, "seed.js")], {
    cwd: path.join(__dirname, ".."),
    stdio: "pipe",
  });
  const after = {
    customers: await Customer.countDocuments(),
    hubs: await Hub.countDocuments(),
  };
  assert.deepEqual(
    after,
    before,
    "Idempotent seed must preserve record counts",
  );
  const collections = (
    await mongoose.connection.db
      .listCollections({}, { nameOnly: true })
      .toArray()
  )
    .map((c) => c.name)
    .sort();
  for (const name of ["Customer", "Hub", "Parcel"])
    assert.ok(collections.includes(name));
  const indexes = await Parcel.collection.indexes();
  assert.ok(indexes.some((i) => i.key.trackingId === 1 && i.unique));
  assert.ok(
    indexes.some((i) => i.key.customerId === 1 && i.key.createdAt === -1),
  );
  const statuses = await Parcel.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  assert.deepEqual(
    statuses.map((s) => s._id),
    ["booked", "cancelled", "delivered", "in-transit", "out-for-delivery"],
  );
  const hubs = await Hub.find()
    .select("name city pincode isOperational")
    .lean();
  assert.ok(hubs.some((h) => !h.isOperational));
  const demoAccounts = await Customer.find({
    email: { $in: ["customer@swiftparcel.test", "agent@swiftparcel.test"] },
  })
    .select("email role")
    .lean();
  assert.equal(demoAccounts.length, 2);
  const evidence = {
    verifiedAt: new Date().toISOString(),
    database: mongoose.connection.name,
    collections,
    indexes,
    seedBefore: before,
    seedAfter: after,
    statuses,
    hubs,
    demoAccounts,
  };
  fs.writeFileSync(
    path.join(__dirname, "../.local/database-verification.json"),
    JSON.stringify(evidence, null, 2),
  );
  console.log(JSON.stringify(evidence, null, 2));
}
main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
