# Set A completion status

Checked against the original Set - A.pdf on 8 December 2026.

| Task | Code status | Evidence/submission status |
| --- | --- | --- |
| 1: React architecture, routing, state | Implemented: required pages/components, props, conditional badges/cancel, context, controlled booking and derived estimate. | Current customer screenshot with cards/filter still needed in report. |
| 2: API and lazy loading | Implemented: bearer fetch, loading/error/finally, 401 logout, client filter, local cancel update, booking trackingId and separate lazy chunk. | Current static/lazy measurements recorded. Slow 3G Network screenshot proving deferred chunk download still needed. |
| 3: REST and middleware | Implemented: eight routes, JWT/bcrypt, role guards, logging, safe errors and RMM explanation. | Existing API/Postman evidence retained; fresh report screenshots of booking201 and error400/409 still needed. |
| 4: Mongoose and business rules | Implemented: exact collections, schema constraints/indexes, seed hubs, server charge, ownership, forward-only statuses, populated owner query and DB error mapping. | Validation errors now include a messages array alongside the compatible message string. Saved Parcel screenshot still needed. |
| 5: Cache/events/scaling | Implemented: TTL60, shared key, invalidation, asynchronous two-second listener and scaling discussion. | Recorded Newman MISS/HIT samples and notification log exist. Required desktop screenshots still need inclusion in report. |

## Explicit extension to the paper

At the user's request, admin now shares agent operational permissions and can open /agent. The paper literally says non-agent roles redirect from /agent and labels the operational routes Agent. This extension therefore differs from strict agent-only grading. Customer registration, customer-only booking/listing, owner-only cancellation and password protection remain intact. No admin account was provisioned.

## Verification

Frontend production build and static/lazy comparison succeeded. AgentPanel remains separate (988 bytes). Backend unit/middleware suite is run after the final code changes. Historical integration evidence is in backend/evidence/verification.json; do not represent it as a new run.

## Submission still outstanding

- Create 24CE057_SetA_Report.pdf containing actual screenshots: customer cards/filter; Postman booking201; Task4 error400/409; build output; deferred AgentPanel under Slow3G; X-Cache MISS/HIT; POST log preceding notification done; saved Parcel in Atlas/Compass.
- Review and commit the synchronized Git checkout, push it, verify public visibility and record the final commit SHA.
- Submit the public repository URL, final SHA and PDF through the faculty form. No faculty submission or remote push was performed here.

The active application lives in Y:/AWDF/frontend and backend. Reviewed source/config/documentation files are copied into Y:/AWDF/itue301-exam-24CE057-C1; secrets, private credentials, dependencies and build output are excluded. Restart the backend to load updated route/error-handler code.
