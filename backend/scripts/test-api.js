// Real MongoDB integration checks. Start MongoDB, run npm run seed and npm start first.
require("dotenv").config({ quiet: true });
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const base =
  process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`;
const results = [];
async function request(name, method, endpoint, expected, body, token) {
  const start = performance.now();
  const response = await fetch(base + endpoint, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, expected, `${name}: ${JSON.stringify(data)}`);
  assert.equal(
    JSON.stringify(data).includes('"password"'),
    false,
    `${name}: password exposed`,
  );
  results.push({
    name,
    status: response.status,
    ms: +(performance.now() - start).toFixed(2),
    cache: response.headers.get("x-cache"),
  });
  console.log(`PASS ${name}: ${response.status}`);
  return { data, response };
}
async function main() {
  const credentials = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../.local/demo-credentials.json")),
  );
  const customer = (
    await request(
      "Customer login",
      "POST",
      "/auth/login",
      200,
      credentials.customer,
    )
  ).data;
  const agent = (
    await request("Agent login", "POST", "/auth/login", 200, credentials.agent)
  ).data;
  const claims = jwt.decode(customer.token);
  assert.equal(claims.exp - claims.iat, 3600);
  const registration = {
    name: "API Test Customer",
    email: `api-${crypto.randomUUID()}@example.test`,
    password: crypto.randomBytes(18).toString("base64url"),
    role: "admin",
  };
  assert.equal(
    (
      await request(
        "Registration ignores role",
        "POST",
        "/auth/register",
        201,
        registration,
      )
    ).data.customer.role,
    "customer",
  );
  await request("Duplicate email", "POST", "/auth/register", 409, registration);
  const other = (
    await request("Other owner login", "POST", "/auth/login", 200, registration)
  ).data;
  await request("Invalid credentials", "POST", "/auth/login", 401, {
    email: registration.email,
    password: "incorrect",
  });
  await request("Missing JWT", "GET", "/parcels/my", 401);
  await request("Invalid JWT", "GET", "/parcels/my", 401, undefined, "invalid");
  await request(
    "Expired JWT",
    "GET",
    "/parcels/my",
    401,
    undefined,
    jwt.sign(
      { id: customer.customer._id, role: "customer" },
      process.env.JWT_SECRET,
      { expiresIn: -1 },
    ),
  );
  const hubs = (await request("List hubs", "GET", "/hubs", 200)).data.hubs;
  const operational = hubs.find((h) => h.isOperational);
  const closed = hubs.find((h) => !h.isOperational);
  assert.ok(
    operational && closed,
    "Seed must include operational and closed hubs",
  );
  await request(
    "Hub role guard",
    "PATCH",
    `/hubs/${closed._id}`,
    403,
    {},
    customer.token,
  );
  await request("Agent cannot book", "POST", "/parcels", 403, {}, agent.token);
  for (let i = 1; i <= 3; i++) {
    const toggle = (
      await request(
        `Cache toggle ${i}`,
        "PATCH",
        `/hubs/${closed._id}`,
        200,
        {},
        agent.token,
      )
    ).data.hub;
    const miss = await request(`Cache MISS ${i}`, "GET", "/hubs", 200);
    assert.equal(miss.response.headers.get("x-cache"), "MISS");
    assert.equal(
      miss.data.hubs.find((h) => h._id === closed._id).isOperational,
      toggle.isOperational,
    );
    assert.equal(
      (
        await request(`Cache HIT ${i}`, "GET", "/hubs", 200)
      ).response.headers.get("x-cache"),
      "HIT",
    );
  }
  await request(
    "Restore closed hub",
    "PATCH",
    `/hubs/${closed._id}`,
    200,
    {},
    agent.token,
  );
  const booking = {
    originHubId: operational._id,
    destinationCity: "Surat",
    weightKg: 2,
    serviceType: "express",
    charge: 1,
    customerId: other.customer._id,
  };
  const parcel = (
    await request(
      "Book express parcel",
      "POST",
      "/parcels",
      201,
      booking,
      customer.token,
    )
  ).data.parcel;
  assert.equal(parcel.charge, 135);
  assert.equal(parcel.customerId, customer.customer._id);
  for (const weightKg of [0, 31, "2", null])
    await request(
      `Invalid weight ${weightKg}`,
      "POST",
      "/parcels",
      400,
      { ...booking, weightKg },
      customer.token,
    );
  await request(
    "Closed hub",
    "POST",
    "/parcels",
    400,
    { ...booking, originHubId: closed._id },
    customer.token,
  );
  await request(
    "Nonexistent hub",
    "POST",
    "/parcels",
    400,
    { ...booking, originHubId: "000000000000000000000001" },
    customer.token,
  );
  await request(
    "Owner protection",
    "PATCH",
    `/parcels/${parcel._id}/cancel`,
    403,
    {},
    other.token,
  );
  await request(
    "Cancel booked",
    "PATCH",
    `/parcels/${parcel._id}/cancel`,
    200,
    {},
    customer.token,
  );
  await request(
    "Cancel twice",
    "PATCH",
    `/parcels/${parcel._id}/cancel`,
    400,
    {},
    customer.token,
  );
  await request(
    "Cancelled cannot advance",
    "PATCH",
    `/parcels/${parcel._id}/status`,
    400,
    { status: "in-transit" },
    agent.token,
  );
  for (const target of [
    "booked",
    "in-transit",
    "out-for-delivery",
    "delivered",
  ]) {
    const demo = (
      await request(
        `Demo ${target}`,
        "POST",
        "/parcels",
        201,
        booking,
        customer.token,
      )
    ).data.parcel;
    await request(
      "No skipped status",
      "PATCH",
      `/parcels/${demo._id}/status`,
      400,
      { status: "delivered" },
      agent.token,
    );
    await request(
      "Status role guard",
      "PATCH",
      `/parcels/${demo._id}/status`,
      403,
      { status: "in-transit" },
      customer.token,
    );
    for (const status of ["in-transit", "out-for-delivery", "delivered"].slice(
      0,
      ["booked", "in-transit", "out-for-delivery", "delivered"].indexOf(target),
    )) {
      await request(
        `Advance to ${status}`,
        "PATCH",
        `/parcels/${demo._id}/status`,
        200,
        { status },
        agent.token,
      );
    }
    await request(
      "No backward status",
      "PATCH",
      `/parcels/${demo._id}/status`,
      400,
      { status: "booked" },
      agent.token,
    );
  }
  const race = (
    await request(
      "Concurrent update setup",
      "POST",
      "/parcels",
      201,
      booking,
      customer.token,
    )
  ).data.parcel;
  const statuses = await Promise.all(
    [1, 2].map(() =>
      fetch(`${base}/parcels/${race._id}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${agent.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "in-transit" }),
      }).then((r) => r.status),
    ),
  );
  assert.deepEqual(statuses.sort(), [200, 400]);
  results.push({ name: "Atomic concurrent status update", statuses });
  const mine = (
    await request(
      "My parcels",
      "GET",
      "/parcels/my",
      200,
      undefined,
      customer.token,
    )
  ).data.parcels;
  assert.ok(
    mine.every(
      (p) =>
        p.customerId === customer.customer._id &&
        p.originHubId.name &&
        p.originHubId.city,
    ),
  );
  assert.ok(
    mine.every(
      (p, i) =>
        !i || Date.parse(mine[i - 1].createdAt) >= Date.parse(p.createdAt),
    ),
  );
  await request(
    "Malformed ID",
    "PATCH",
    "/parcels/bad/cancel",
    400,
    {},
    customer.token,
  );
  await request(
    "Missing parcel",
    "PATCH",
    "/parcels/000000000000000000000001/cancel",
    404,
    {},
    customer.token,
  );
  await new Promise((resolve) => setTimeout(resolve, 2200));
  fs.mkdirSync(path.join(__dirname, "../.local"), { recursive: true });
  fs.writeFileSync(
    path.join(__dirname, "../.local/api-results.json"),
    JSON.stringify(
      {
        measuredAt: new Date().toISOString(),
        runner: "Node fetch (not Postman)",
        results,
      },
      null,
      2,
    ),
  );
  console.log(
    "All real API checks passed; demonstration parcels retained. Results: .local/api-results.json",
  );
}
main().catch((err) => {
  console.error("API TEST FAILED:", err.message);
  process.exitCode = 1;
});
