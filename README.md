# SwiftParcel

Courier booking and tracking using React/Vite, Express, MongoDB, JWT and bcrypt.

## Run locally

Use Node.js 22.12+ and MongoDB locally or Atlas. For local MongoDB, start the service on port 27017. For Atlas, create a database user and allow your IP in Network Access. Put the database URI in backend/.env; never publish it.

From the project root:

```powershell
cd backend
npm ci
# Only for first setup; do not overwrite an existing .env:
Copy-Item .env.example .env
# Edit MONGO_URI, JWT_SECRET (random secret, at least 32 characters), PORT.
npm run seed
node server.js
# Alternatively: npm start
```

The seed creates three hubs, including one non-operational hub, and customer/agent demo accounts. Generated credentials are private in backend/.local/demo-credentials.json. Registration always creates a customer; agents cannot book customer parcels.

In another terminal:

```powershell
cd frontend
npm ci
# Only for first setup:
Copy-Item .env.example .env
npm run dev
```

Set VITE_API_URL=http://localhost:5000/api/v1 in frontend/.env. Restart Vite after changes. Development uses port 5173; npm run build followed by npm run preview uses port 4173. Profile displays the signed-in account; AgentPanel remains a lazy-loaded placeholder.

## Richardson Maturity Model

Level 2: resource URLs, HTTP methods and meaningful HTTP response codes are used.
There are no hypermedia controls, so this API does not reach Level 3.

## Bundle comparison

Measured on 8 December 2026 using frontend/scripts/measure-bundles.mjs. Both builds succeeded; the script restored lazy loading.

| Build | Main JS bytes | Main gzip bytes | AgentPanel bytes |
| --- | ---: | ---: | ---: |
| Before lazy loading | 285910 | 89998 | Included in main |
| After lazy loading | 286285 | 90312 | 988 |

The main bundle increases by 375 bytes because loader overhead exceeds the size saved by this small placeholder. AgentPanel is independently loaded. Raw evidence: frontend/evidence/bundle-sizes.json and build-before.txt/build-after.txt.

## Postman cache timings

Recorded 8 December 2026 by Newman 6.2.3, the Postman collection runner. These are existing measured results, not a fresh desktop Postman run. Source: backend/evidence/verification.json.

| Sample | MISS ms | HIT ms |
| --- | ---: | ---: |
| 1 | 135 | 3 |
| 2 | 141 | 2 |
| 3 | 159 | 4 |
| Average | 145 | 3 |

HIT averaged 142 ms less than MISS in these samples because the cache avoided querying MongoDB. Desktop Postman screenshots are still required for the report.

## Scaling across three instances

Each instance has its own node-cache; invalidating one leaves stale data in the other two.
Replace process-local caching with shared Redis and coordinated invalidation.
In-process EventEmitter work can be lost on restart and is not shared across instances.
Use RabbitMQ, BullMQ or Kafka with durable, retryable workers; keep API instances stateless behind the load balancer.

## Verification

```powershell
cd frontend
npm run build
# Confirm dist/assets/AgentPanel-*.js exists.
cd ../backend
npm test
node server.js
```

If the API already occupies port 5000, use that instance or stop it before starting another. With a development database and the server running, npm run test:api creates test records; npm run test:db checks database constraints. Import backend/postman/SwiftParcel.postman_collection.json into Postman and keep credentials/tokens local.

See SET_A_STATUS.md for verified task status and remaining submission evidence. The named Git checkout is itue301-exam-24CE057-C1; the active frontend/backend folders here are outside that checkout. Changes here are not automatically committed or published there.
