const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  // Validate direct model writes as well as HTTP registration requests.
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' }
}, { timestamps: true, collection: 'Customer' });
// Also protect documents created in memory from accidentally exposing a hash.
schema.set('toJSON', { transform: (_doc, ret) => {
  delete ret.password;
  // Keep the read-only profile contract consistent for older accounts without a phone.
  ret.phone = ret.phone ?? '';
  return ret;
} });
module.exports = mongoose.model('Customer', schema);
