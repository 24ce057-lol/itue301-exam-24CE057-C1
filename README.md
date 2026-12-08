# SwiftParcel Courier Booking & Tracking System

ITUE301 Advanced Web Development Frameworks - Set A
Roll number: 24CE057 | Batch: C1

React/Vite frontend and Express/Mongoose backend with JWT authentication, parcel booking and tracking, role checks, hub caching and asynchronous notifications.

## Setup

Install Node.js 22.12+ and npm. Use MongoDB locally or a MongoDB Atlas database.
For Atlas, create a database user and allow your machine's IP in Network Access, then put the connection URI (including `/swiftparcel`) in `backend/.env`.
For local MongoDB, start MongoDB on port 27017; the example URI uses the `swiftparcel` database.

In a terminal at the repository root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
# Edit .env: set MONGO_URI, JWT_SECRET and PORT.
# Generate a random JWT_SECRET with:
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm run seed
npm start
```

`npm start` runs `node server.js`. The seed creates three hubs (one non-operational), a customer and an agent directly in MongoDB. Generated demo login credentials are stored privately in `backend/.local/demo-credentials.json`. Registration always creates a customer. Do not commit `.env` or `.local`.

In a second terminal at the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. The example frontend configuration uses `http://localhost:5000/api/v1`. For a production build, run `npm run build`; run `npm run preview` to serve it on port 4173.

## Features and endpoints

Frontend routes: `/` (login/register), `/book` and `/my-parcels` (authenticated), `/agent` (agent-only lazy-loaded panel). Parcel cards include status badges, express tags and booked-only cancellation. Booking computes a live estimate; the backend independently computes the authoritative charge.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/v1/auth/register | Public |
| POST | /api/v1/auth/login | Public |
| GET | /api/v1/hubs | Public |
| PATCH | /api/v1/hubs/:id | Agent |
| POST | /api/v1/parcels | Customer |
| GET | /api/v1/parcels/my | Customer |
| PATCH | /api/v1/parcels/:id/cancel | Owner |
| PATCH | /api/v1/parcels/:id/status | Agent |

## Richardson Maturity Model

Level 2: the API uses resource URLs, HTTP methods and meaningful HTTP status codes.
It does not provide hypermedia controls, so it does not reach Level 3.

## Task 2: measured bundle sizes

Measured from the current frontend source on 8 December 2026 using `node scripts/measure-bundles.mjs` from `frontend/`.

| Build | Main JS bytes | Main gzip bytes | AgentPanel bytes |
| --- | ---: | ---: | ---: |
| Before lazy loading | 280197 | 88715 | Included in main |
| After lazy loading | 280866 | 89114 | 694 |

The AgentPanel is emitted as a separate chunk. The main bundle grows by 669 bytes because lazy-loading support outweighs this small placeholder; no main-bundle reduction is claimed. Raw measurements and build logs are in `frontend/evidence/`. The existing build screenshot is historical and has different chunk hashes. `network-setup.png` shows Slow 3G configuration only; it does not prove an authenticated AgentPanel download.

## Task 5: hub cache measurements

Recorded by the existing Postman collection using Newman 6.2.3 (Postman's command-line runner) on 8 December 2026; these measurements were rerun against this repository during implementation.

| Sample | MISS ms | HIT ms |
| --- | ---: | ---: |
| 1 | 122 | 2 |
| 2 | 77 | 2 |
| 3 | 128 | 3 |
| Average | 109.00 | 2.33 |

Cache hits averaged 106.67 ms less than misses in these samples because they avoided a MongoDB query. The cache TTL is 60 seconds; agent hub updates invalidate it. See `backend/evidence/verification.json` for the sanitized recorded results (60 API checks; 34 Postman requests and 76 assertions) and `backend/evidence/notification.txt` for the POST response preceding notification completion.

## Scaling across three instances

Each process has an independent node-cache, so invalidation on one instance leaves stale data on the others.
Replace it with shared Redis and coordinated invalidation.
An in-process EventEmitter does not distribute work across instances and pending notifications are lost on restart.
Use a durable message queue with retryable, idempotent workers, keeping API instances stateless behind the load balancer.

## Verification

Run `npm test` in `backend/` for the 12 database-independent tests (all passed during repository preparation). The current frontend production build and static/lazy comparison also passed.
After configuring MongoDB and seeding, run `npm run test:api` with the API running and `npm run test:db` for database verification. These integration checks create test data; use a development database.
Import `backend/postman/SwiftParcel.postman_collection.json` and its environment into Postman; populate credentials locally. Never publish exported tokens or private environments.

## Remaining exam submission evidence

The required `24CE057_SetA_Report.pdf` is not present yet. Complete it with actual screenshots of populated My Parcels and filter, Postman booking 201 and a 400/409 response, current build output and authenticated AgentPanel download under Slow 3G, Postman X-Cache MISS/HIT headers, notification logs, and a saved Parcel in MongoDB Compass/Atlas.
Submit the public repository URL and final commit SHA together with that PDF through the faculty form. Existing logs and measurements do not replace the required screenshots.


## Current verification and viva notes

The final source passed 12 unit/middleware tests, 60 live API checks, 34 Postman collection requests and 76 assertions. Database checks verified all three exact collection names, unique and compound indexes, all five parcel statuses, and idempotent seeding.
Browser checks against this checkout verified customer/agent sign-in, populated cards, local filtering, booking a 2 kg express parcel for Rs 135, and the non-agent redirect. Actual screenshots are in frontend/evidence/my-parcels.jpg, booking.jpg and agent-panel.jpg.
Testing used API port 5001 and preview port 4174 to avoid disrupting the existing app. Fresh-checkout defaults remain 5000 and 5173/4173. An optional FRONTEND_ORIGIN backend variable permits an alternate frontend origin.

- Context shares auth without passing it through every component; the server still checks every protected request.
- useEffect fetches data; AbortController cancels obsolete requests on unmount. finally clears loading.
- map replaces a changed parcel; filter selects visible parcels without another request.
- JWT is signed, not encrypted. bcrypt hashes passwords; select:false and a JSON transform keep hashes out of responses.
- Middleware runs in registration order. Express 5 forwards async controller errors to the final error handler.
- MongoDB updates include the old parcel status in their filter, so simultaneous status changes cannot both succeed.
- The hub generation counter prevents an older database read from repopulating the cache after invalidation.
- EventEmitter invokes listeners immediately, but the listener yields at its timer. The API does not await its promise.
- The root .env.example is a backend template: copy it into backend/.env (or use backend/.env.example). The frontend has its own example containing only VITE_API_URL.

Native Postman screenshot capture returned the wrong application window even after retrying. The successful Newman results are genuine CLI evidence, not substitutes for the required Postman screenshots. The PDF and remaining graphical evidence are still pending.
