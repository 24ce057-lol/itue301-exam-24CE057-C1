const fs = require("node:fs");
const path = require("node:path");
const output = path.join(__dirname, "../postman");
fs.mkdirSync(output, { recursive: true });
function request(name, method, endpoint, status, body, token, extra = []) {
  return {
    name,
    request: {
      method,
      header: [
        { key: "Content-Type", value: "application/json" },
        ...(token
          ? [{ key: "Authorization", value: `Bearer {{${token}}}` }]
          : []),
      ],
      url: "{{baseUrl}}" + endpoint,
      ...(body
        ? {
            body: {
              mode: "raw",
              raw: JSON.stringify(body, null, 2),
              options: { raw: { language: "json" } },
            },
          }
        : {}),
    },
    event: [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [
            `pm.test('HTTP ${status}', () => pm.response.to.have.status(${status}));`,
            "pm.test('No password exposed', () => pm.expect(pm.response.text()).not.to.include('\"password\"'));",
            ...extra,
          ],
        },
      },
    ],
  };
}
const booking = {
  originHubId: "{{hubId}}",
  destinationCity: "Surat",
  weightKg: 2,
  serviceType: "express",
};
const item = [
  request(
    "01 Register customer (client role ignored)",
    "POST",
    "/auth/register",
    201,
    {
      name: "Postman Customer",
      email: "{{registrationEmail}}",
      password: "{{registrationPassword}}",
      role: "agent",
    },
    null,
    [
      "pm.test('Customer role enforced', () => pm.expect(pm.response.json().customer.role).to.eql('customer'));",
    ],
  ),
  request("02 Duplicate email", "POST", "/auth/register", 409, {
    name: "Postman Customer",
    email: "{{registrationEmail}}",
    password: "{{registrationPassword}}",
  }),
  request(
    "03 Login customer",
    "POST",
    "/auth/login",
    200,
    { email: "{{customerEmail}}", password: "{{customerPassword}}" },
    null,
    ["pm.environment.set('customerToken', pm.response.json().token);"],
  ),
  request(
    "04 Login agent",
    "POST",
    "/auth/login",
    200,
    { email: "{{agentEmail}}", password: "{{agentPassword}}" },
    null,
    ["pm.environment.set('agentToken', pm.response.json().token);"],
  ),
  request("05 Invalid credentials", "POST", "/auth/login", 401, {
    email: "{{customerEmail}}",
    password: "incorrect",
  }),
  request("06 List hubs and select demo IDs", "GET", "/hubs", 200, null, null, [
    "const hubs = pm.response.json().hubs;",
    "pm.environment.set('hubId', hubs.find(h => h.isOperational)._id);",
    "pm.environment.set('closedHubId', hubs.find(h => !h.isOperational)._id);",
  ]),
  request(
    "07 Toggle hub (agent only)",
    "PATCH",
    "/hubs/{{closedHubId}}",
    200,
    {},
    "agentToken",
  ),
  request(
    "08 Restore closed hub",
    "PATCH",
    "/hubs/{{closedHubId}}",
    200,
    {},
    "agentToken",
  ),
  request(
    "09 Book 2 kg express parcel",
    "POST",
    "/parcels",
    201,
    booking,
    "customerToken",
    [
      "pm.environment.set('parcelId', pm.response.json().parcel._id);",
      "pm.test('Charge is 135', () => pm.expect(pm.response.json().parcel.charge).to.eql(135));",
    ],
  ),
  request("10 My parcels", "GET", "/parcels/my", 200, null, "customerToken"),
  request(
    "11 Invalid weight",
    "POST",
    "/parcels",
    400,
    { ...booking, weightKg: 31 },
    "customerToken",
  ),
  request(
    "12 Non-operational hub",
    "POST",
    "/parcels",
    400,
    { ...booking, originHubId: "{{closedHubId}}" },
    "customerToken",
  ),
  request("13 Missing token", "GET", "/parcels/my", 401),
  request(
    "14 Customer cannot toggle hub",
    "PATCH",
    "/hubs/{{closedHubId}}",
    403,
    {},
    "customerToken",
  ),
  request(
    "15 Agent cannot book",
    "POST",
    "/parcels",
    403,
    booking,
    "agentToken",
  ),
  request(
    "16 Login different owner",
    "POST",
    "/auth/login",
    200,
    { email: "{{registrationEmail}}", password: "{{registrationPassword}}" },
    null,
    ["pm.environment.set('otherToken', pm.response.json().token);"],
  ),
  request(
    "17 Wrong owner cannot cancel",
    "PATCH",
    "/parcels/{{parcelId}}/cancel",
    403,
    {},
    "otherToken",
  ),
  request(
    "18 Skip status rejected",
    "PATCH",
    "/parcels/{{parcelId}}/status",
    400,
    { status: "delivered" },
    "agentToken",
  ),
  request(
    "19 Next status accepted",
    "PATCH",
    "/parcels/{{parcelId}}/status",
    200,
    { status: "in-transit" },
    "agentToken",
  ),
  request(
    "20 Backward status rejected",
    "PATCH",
    "/parcels/{{parcelId}}/status",
    400,
    { status: "booked" },
    "agentToken",
  ),
  request(
    "21 In-transit cannot cancel",
    "PATCH",
    "/parcels/{{parcelId}}/cancel",
    400,
    {},
    "customerToken",
  ),
  request(
    "22 Book parcel for cancellation",
    "POST",
    "/parcels",
    201,
    booking,
    "customerToken",
    ["pm.environment.set('cancelParcelId', pm.response.json().parcel._id);"],
  ),
  request(
    "23 Owner cancels booked parcel",
    "PATCH",
    "/parcels/{{cancelParcelId}}/cancel",
    200,
    {},
    "customerToken",
  ),
  request(
    "24 Cancellation cannot repeat",
    "PATCH",
    "/parcels/{{cancelParcelId}}/cancel",
    400,
    {},
    "customerToken",
  ),
];
const timings = [];
for (let run = 1; run <= 3; run++) {
  timings.push(
    request(
      `Invalidate cache ${run}`,
      "PATCH",
      "/hubs/{{closedHubId}}",
      200,
      {},
      "agentToken",
    ),
  );
  for (const kind of ["MISS", "HIT"])
    timings.push(
      request(`${kind} measurement ${run}`, "GET", "/hubs", 200, null, null, [
        `pm.test('X-Cache ${kind}', () => pm.expect(pm.response.headers.get('X-Cache')).to.eql('${kind}'));`,
        `if (pm.response.code === 200 && pm.response.headers.get('X-Cache') === '${kind}') {`,
        `const rows = JSON.parse(pm.environment.get('cacheMeasurements') || '[]'); rows.push({run:${run},kind:'${kind}',ms:pm.response.responseTime});`,
        "pm.environment.set('cacheMeasurements', JSON.stringify(rows)); console.log('CACHE_MEASUREMENT', rows[rows.length-1]);",
        "for (const kind of ['MISS', 'HIT']) { const group = rows.filter(r => r.kind === kind); if (group.length) console.log('AVERAGE', kind, group.reduce((sum,r) => sum+r.ms,0)/group.length); }",
        "}",
      ]),
    );
}
timings.push(
  request(
    "Restore closed hub after measurements",
    "PATCH",
    "/hubs/{{closedHubId}}",
    200,
    {},
    "agentToken",
  ),
);
item.push({
  name: "25 Cache measurements (run whole folder)",
  event: [
    {
      listen: "prerequest",
      script: {
        type: "text/javascript",
        exec: [
          "if (pm.info.requestName === 'Invalidate cache 1') pm.environment.set('cacheMeasurements', '[]');",
        ],
      },
    },
  ],
  item: timings,
});
const collection = {
  info: {
    name: "SwiftParcel — all eight endpoints and validation",
    schema:
      "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    description:
      "Start MongoDB, seed and start the backend. Import the environment and fill local credentials. Run sequentially. Run cache folder only after login and hub discovery. No real measurements are bundled.",
  },
  event: [
    {
      listen: "prerequest",
      script: {
        type: "text/javascript",
        exec: [
          "if (pm.info.requestName.startsWith('01 ')) { pm.environment.set('registrationEmail', 'postman-' + Date.now() + '@example.test'); pm.environment.set('registrationPassword', pm.variables.replaceIn('{{$guid}}')); }",
        ],
      },
    },
  ],
  item,
};
fs.writeFileSync(
  path.join(output, "SwiftParcel.postman_collection.json"),
  JSON.stringify(collection, null, 2),
);
fs.writeFileSync(
  path.join(output, "SwiftParcel.postman_environment.json"),
  JSON.stringify(
    {
      name: "SwiftParcel Local",
      values: Object.entries({
        baseUrl: "http://localhost:5000/api/v1",
        customerEmail: "customer@swiftparcel.test",
        customerPassword: "",
        agentEmail: "agent@swiftparcel.test",
        agentPassword: "",
        customerToken: "",
        agentToken: "",
        hubId: "",
        closedHubId: "",
        parcelId: "",
      }).map(([key, value]) => ({
        key,
        value,
        enabled: true,
        type: /Password|Token/.test(key) ? "secret" : "default",
      })),
      _postman_variable_scope: "environment",
    },
    null,
    2,
  ),
);
console.log("Generated Postman collection and credential-free environment.");
