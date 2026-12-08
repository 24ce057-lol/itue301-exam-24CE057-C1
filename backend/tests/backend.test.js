const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { app } = require('../server');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
let server, base;
const id = new mongoose.Types.ObjectId().toString();
const token = role => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});
after(() => new Promise(resolve => server.close(resolve)));
async function call(path, options = {}) {
  const response = await fetch(base + path, options);
  return { response, body: await response.json() };
}
test('404 and malformed JSON return structured errors', async () => {
  let result = await call('/unknown');
  assert.equal(result.response.status, 404);
  assert.equal(result.body.success, false);
  result = await call('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(result.response.status, 400);
  assert.equal(result.body.stack, undefined);
});
test('missing, malformed, expired and wrong-algorithm JWTs return 401', async () => {
  for (const value of ['', 'Bearer bad', `Bearer ${jwt.sign({ id, role: 'customer' }, process.env.JWT_SECRET, { expiresIn: -1 })}`, `Bearer ${jwt.sign({ id, role: 'customer' }, process.env.JWT_SECRET, { algorithm: 'HS384' })}`]) {
    assert.equal((await call('/parcels/my', { headers: { Authorization: value } })).response.status, 401);
  }
});
test('customer cannot update hubs and agent cannot book or list customer parcels', async () => {
  assert.equal((await call(`/hubs/${id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token('customer')}` } })).response.status, 403);
  assert.equal((await call('/parcels', { method: 'POST', headers: { Authorization: `Bearer ${token('agent')}` } })).response.status, 403);
  assert.equal((await call('/parcels/my', { headers: { Authorization: `Bearer ${token('agent')}` } })).response.status, 403);
});
test('admin shares operational access but cannot use customer routes', async () => {
  // Stub database calls so route authorization is tested without changing live data.
  const originalToggle = Hub.findOneAndUpdate;
  const originalFind = Parcel.findById;
  try {
    Hub.findOneAndUpdate = async () => ({ _id: id, isOperational: false });
    Parcel.findById = async () => ({ _id: id, status: 'booked', customerId: new mongoose.Types.ObjectId() });
    const headers = { Authorization: `Bearer ${token('admin')}`, 'Content-Type': 'application/json' };
    assert.equal((await call(`/hubs/${id}`, { method: 'PATCH', headers })).response.status, 200);
    // An invalid transition proves the admin passed authorization and reached the controller.
    assert.equal((await call(`/parcels/${id}/status`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'delivered' }) })).response.status, 400);
    assert.equal((await call(`/parcels/${id}/cancel`, { method: 'PATCH', headers })).response.status, 403);
    assert.equal((await call('/parcels', { method: 'POST', headers })).response.status, 403);
    assert.equal((await call('/parcels/my', { headers })).response.status, 403);
    assert.equal((await call(`/parcels/${id}/status`, { method: 'PATCH', headers: { Authorization: `Bearer ${token('customer')}` } })).response.status, 403);
  } finally {
    Hub.findOneAndUpdate = originalToggle;
    Parcel.findById = originalFind;
  }
});
test('invalid parcel input is rejected before a database call', async () => {
  // No database is connected: any accidental query would buffer and fail this test.
  for (const patch of [{ destinationCity: ' ' }, { destinationCity: 2 }, { weightKg: '2' }, { weightKg: 0 }, { weightKg: 31 }, { weightKg: null }, { serviceType: 'overnight' }, { originHubId: 'bad' }]) {
    const body = { originHubId: id, destinationCity: 'Anand', weightKg: 2, serviceType: 'express', ...patch };
    assert.equal((await call('/parcels', { method: 'POST', headers: { Authorization: `Bearer ${token('customer')}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).response.status, 400);
  }
});
test('non-finite weights fail validation', () => {
  const validate = require('../middleware/validateParcel');
  for (const weightKg of [Infinity, -Infinity, NaN]) {
    let status;
    const res = { status(code) { status = code; return this; }, json() {} };
    validate({ body: { originHubId: id, destinationCity: 'Anand', serviceType: 'standard', weightKg } }, res, () => assert.fail('Must not call next'));
    assert.equal(status, 400);
  }
});
test('CORS permits frontend origin and exposes cache header', async () => {
  for (const origin of ['http://localhost:5173', 'http://localhost:4173']) {
    const response = await fetch(base + '/parcels', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.equal(response.headers.get('access-control-expose-headers'), 'X-Cache');
    assert.match(response.headers.get('access-control-allow-headers'), /authorization/i);
  }
});
test('registration validates inputs without querying MongoDB', async () => {
  assert.equal((await call('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test', email: 'bad', password: 'short' }) })).response.status, 400);
});
test('schemas use exact collections, timestamps and required indexes', () => {
  for (const model of [Customer, Hub, Parcel]) {
    assert.equal(model.collection.name, model.modelName);
    assert.equal(model.schema.options.timestamps, true);
  }
  assert.ok(Parcel.schema.indexes().some(([index]) => index.customerId === 1 && index.createdAt === -1));
  assert.ok(Parcel.schema.indexes().some(([index, options]) => index.trackingId === 1 && options.unique));
  assert.equal(Customer.schema.path('password').options.select, false);
});
test('schema validation enforces pincode, weights, service and status', () => {
  assert.ok(new Hub({ name: 'Test', city: 'Anand', pincode: '123' }).validateSync());
  assert.ok(new Parcel({ trackingId: 'SP1', customerId: id, originHubId: id, destinationCity: 'Anand', weightKg: 31, serviceType: 'bad', status: 'bad' }).validateSync());
  const customer = new Customer({ name: 'Test', email: 'TEST@EXAMPLE.COM', password: 'hash' });
  assert.equal(customer.email, 'test@example.com');
  assert.equal(customer.validateSync(), undefined);
  // Model validation must also protect seed scripts and other direct writes.
  for (const email of ['bad', 'a@b', 'a b@example.com', 'a@@example.com']) {
    assert.ok(new Customer({ name: 'Test', email, password: 'hash' }).validateSync().errors.email);
  }
  assert.equal(customer.toJSON().password, undefined);
});
test('profile JSON includes phone for legacy accounts and never includes password', () => {
  for (const phone of [undefined, null, '9876543210']) {
    const customer = new Customer({ name: 'Profile Test', email: 'profile@example.test', password: 'private-hash', phone, createdAt: new Date() });
    const profile = JSON.parse(JSON.stringify(customer));
    for (const key of ['_id', 'name', 'email', 'phone', 'role', 'createdAt']) assert.ok(Object.hasOwn(profile, key), key);
    assert.equal(profile.phone, phone ?? '');
    assert.equal(Object.hasOwn(profile, 'password'), false);
  }
});
test('Mongoose errors map to safe HTTP responses', () => {
  const handler = require('../middleware/errorHandler');
  const validation = new Hub({ pincode: 'x' }).validateSync();
  for (const [error, expected] of [[validation, 400], [{ code: 11000 }, 409], [{ name: 'CastError' }, 400], [new Error('private details'), 500]]) {
    let status, body;
    handler(error, {}, { status(code) { status = code; return this; }, json(value) { body = value; } }, () => {});
    assert.equal(status, expected); assert.equal(body.success, false); assert.equal(body.stack, undefined);
    if (error === validation) assert.deepEqual(body.messages, Object.values(validation.errors).map(item => item.message));
    if (expected === 500) assert.equal(body.message, 'Internal server error');
  }
});
test('cache TTL is sixty seconds', () => {
  const cache = require('../utils/cache');
  cache.set('test:ttl', []);
  assert.ok(cache.getTtl('test:ttl') - Date.now() <= 60000);
  assert.ok(cache.getTtl('test:ttl') - Date.now() > 59000);
  cache.del('test:ttl');
});
test('notification listener registers once and emit returns before delayed completion', async () => {
  const events = require('../events/parcelEvents');
  const register = require('../listeners/notificationListener');
  register(); register();
  assert.equal(events.listenerCount('parcel-booked'), 1);
  const start = performance.now();
  events.emit('parcel-booked', { trackingId: 'SP-UNIT-TEST', destinationCity: 'Anand', email: 'test@example.test' });
  assert.ok(performance.now() - start < 1000);
  await new Promise(resolve => setTimeout(resolve, 2100));
});
