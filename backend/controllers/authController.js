const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Customer = require("../models/Customer");
exports.register = async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72 ||
    (phone !== undefined && typeof phone !== "string")
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Provide name, valid email, password (8 characters minimum, 72 bytes maximum), and optional phone string",
    });
  }
  // Pick allowed fields explicitly. A supplied role (even admin) is ignored.
  const customer = await Customer.create({
    name,
    email,
    phone,
    password: await bcrypt.hash(password, 12),
    role: "customer",
  });
  res.status(201).json({ success: true, customer });
};
exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string")
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required" });
  // The hash is normally excluded; login needs it only for bcrypt comparison.
  const customer = await Customer.findOne({
    email: email.trim().toLowerCase(),
  }).select("+password");
  if (!customer || !(await bcrypt.compare(password, customer.password)))
    return res
      .status(401)
      .json({ success: false, message: "Invalid credentials" });
  const token = jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h", algorithm: "HS256" },
  );
  res.json({ success: true, token, customer, role: customer.role });
};
