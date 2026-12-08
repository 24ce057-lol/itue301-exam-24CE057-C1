require("dotenv").config({
  path: require("node:path").join(__dirname, "../.env"),
  quiet: true,
});
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Hub = require("../models/Hub");
async function seed() {
  await require("../config/db")();
  await Promise.all([
    Customer.init(),
    Hub.init(),
    require("../models/Parcel").init(),
  ]);
  for (const hub of [
    {
      name: "Ahmedabad Central",
      city: "Ahmedabad",
      pincode: "380001",
      isOperational: true,
    },
    {
      name: "Anand Station Hub",
      city: "Anand",
      pincode: "388001",
      isOperational: true,
    },
    {
      name: "Vadodara Alkapuri",
      city: "Vadodara",
      pincode: "390007",
      isOperational: false,
    },
  ])
    await Hub.updateOne(
      { name: hub.name, city: hub.city },
      { $setOnInsert: hub },
      { upsert: true, runValidators: true },
    );
  const filename = path.join(__dirname, "../.local/demo-credentials.json");
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const credentials = fs.existsSync(filename)
    ? JSON.parse(fs.readFileSync(filename, "utf8"))
    : {
        customer: {
          name: "Demo Customer",
          email: "customer@swiftparcel.test",
          password: crypto.randomBytes(18).toString("base64url"),
        },
        agent: {
          name: "Demo Agent",
          email: "agent@swiftparcel.test",
          password: crypto.randomBytes(18).toString("base64url"),
        },
      };
  // Persist generated credentials before DB writes so an interrupted seed can resume.
  fs.writeFileSync(filename, JSON.stringify(credentials, null, 2));
  for (const [role, data] of Object.entries(credentials)) {
    const existing = await Customer.findOne({ email: data.email }).select(
      "+password",
    );
    if (existing) {
      if (
        existing.role !== role ||
        !(await bcrypt.compare(data.password, existing.password))
      )
        throw new Error(
          `Existing ${role} demo account differs; refusing to overwrite it`,
        );
    } else
      await Customer.create({
        ...data,
        password: await bcrypt.hash(data.password, 12),
        role,
      });
  }
  console.log(
    "Seed complete. Private credentials: backend/.local/demo-credentials.json",
  );
}
seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
