# SwiftParcel frontend examination report

Date: 8 December 2026 (Asia/Calcutta).

## Delivery and setup

All implementation files are inside `Y:\AWDF\frontend`. No backend files or pre-existing project files were modified or deleted by this frontend task.

Requirements: Node.js and npm. Tested with Node v26.14.0 and npm 12.2.3. Dependencies are locked in package-lock.json.

```powershell
cd Y:\AWDF\frontend
npm install
Copy-Item .env.example .env
npm run dev
# Separate terminal:
npm run build
npm run preview
```

The environment setting is `VITE_API_URL=http://localhost:5000/api/v1`. It is read only by `src/services/api.js`. Dev port is 5173 (strict); preview port is 4173 (strict). Both servers were started and left running. Restart Vite when changing environment values.

## Architecture

- `AuthContext.jsx`: customer, token and role; login/logout functions; per-tab sessionStorage persistence. Passwords are never persisted. Server authorization remains authoritative.
- `api.js`: native Fetch wrapper, JSON requests/responses, Bearer token attachment, server errors and connection-error handling.
- `NavBar.jsx`: React Router Link navigation, role-aware agent link, logout.
- `ProtectedRoute.jsx`: checks authentication before rendering children, then the agent role.
- `ParcelCard.jsx`: presentational component with exactly seven required props: trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel. Displays all six parcel values, status colour map, conditional EXPRESS tag and booked-only cancellation. It never calls the API.
- `LoginPage.jsx`: controlled sign-in and registration forms, required fields, email validation, backend-aligned 8-character registration password minimum, progress/errors, post-login role redirect. Registration returns to sign-in because the contract does not return a token.
- `BookParcelPage.jsx`: retrieves real hubs; disables non-operational hubs; validates 0.1–30 kg; calculates the estimate during render; submits numeric weight without a charge; displays the server tracking ID. A successful form cannot be accidentally resubmitted until details change.
- `MyParcelsPage.jsx`: useEffect fetch with parcels/loading/error state and finally cleanup. The required exact load error is displayed. Filtering uses filter() over existing state without fetching. Cancellation finds MongoDB _id from trackingId and uses map() to replace only the returned parcel. Duplicate concurrent cancellation requests for the same ID are suppressed.
- `AgentPanel.jsx`: heading and parcel-status placeholder as requested, without added backend endpoints.
- `App.jsx`: routes and React.lazy/Suspense. ProtectedRoute surrounds Suspense, so an unauthorized visitor cannot render the lazy component. Fallback is exactly `Loading agent tools...`.
- `index.css`: responsive light logistics dashboard, navy navigation, blue actions, accessible focus outlines, status pills, mobile layouts and reduced-motion support.
- `vite.config.js`: automatic JSX transform. Browser verification caught and corrected a missing JSX runtime configuration before final measurements.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | LoginPage | Public; authenticated users redirect by role |
| `/book` | BookParcelPage | Authenticated |
| `/my-parcels` | MyParcelsPage | Authenticated |
| `/agent` | AgentPanel | Authenticated agent only |
| Other paths | Redirect | `/` |

Unauthenticated protected access redirects to `/`. A signed-in non-agent accessing `/agent` redirects to `/my-parcels`. Protected API calls returning 401 clear the session and redirect to `/`.

## API integration

Uses POST /auth/register, POST /auth/login, GET /hubs, POST /parcels, GET /parcels/my and PATCH /parcels/:id/cancel. Agent editing endpoints are intentionally unused because only a placeholder was requested.

Hub fields match the backend: _id, name, city, isOperational. Registration now matches the backend minimum password length. Backend CORS initially allowed only 5173; the backend chat corrected it to permit 4173 as well. No backend modifications were made by this frontend task.

## Bundle measurements

| Build | Main JavaScript (bytes) | Main gzip (bytes) | AgentPanel chunk (bytes) |
| --- | ---: | ---: | ---: |
| Before lazy loading | 279,610 | 88,646 | Included in main |
| After lazy loading | 280,279 | 89,051 | 694 |

Final main bundle: `index-B44rmDJE.js`. Separate lazy chunk: `AgentPanel-_n9VG6iS.js`, 694 bytes / 376 gzip bytes. The main bundle increases 669 bytes because lazy-import support outweighs this tiny placeholder. Splitting is verified; a loading-speed improvement is not claimed.

The reproducible `scripts/measure-bundles.mjs` temporarily builds a static import, restores the original lazy source in finally, builds again and records actual bytes/gzip sizes. See evidence/build-before.txt, evidence/build-after.txt and evidence/bundle-sizes.json.

## Verification results

| Check | Result |
| --- | --- |
| Dependency installation | Passed |
| npm run dev on 5173 | Passed; left running |
| npm run build | Passed, including final build |
| npm run preview on 4173 | Passed; opened in browser |
| npm audit --omit=dev | Zero vulnerabilities |
| Desktop login rendering | Passed, screenshot captured |
| Mobile login rendering at 390 × 844 | Passed, screenshot captured; viewport reset |
| Registration fields and mode switch | Passed in browser |
| Registration against unavailable real API | Correct connection error displayed; loading state cleared |
| Unauthenticated /book, /my-parcels, /agent | Browser verified redirect to sign-in |
| Separate production AgentPanel chunk | Passed: actual file generated |
| Slow 3G and disabled cache setup | Captured in native Brave DevTools |
| Successful registration/customer login/agent login | Blocked: backend offline |
| Real hub dropdown and disabled hub interaction | Implemented; live verification blocked |
| Live 2 kg express estimate and booking | Formula is 135 by inspection; browser booking blocked |
| Actual server tracking ID and My Parcels cards | Blocked: backend offline |
| Filtering without requests | Implemented; live Network verification blocked |
| Cancellation without full refetch | Implemented; live Network verification blocked |
| Authenticated non-agent redirect and logout | Implemented; authenticated testing blocked |
| Expired/invalid token handling | Implemented for protected 401 responses; end-to-end verification blocked |
| Authenticated AgentPanel download under Slow 3G | Blocked; not claimed as verified |
| Authenticated desktop/mobile layouts | CSS implemented; live data verification blocked |

Vite emits a non-fatal React Router `use client` directive warning; builds complete successfully. No mocked API, fabricated parcels, fake agent session, fabricated measurements or synthetic screenshots were used.

## Evidence inventory

- `login-desktop.jpg`: actual production login page.
- `login-mobile.jpg`: actual 390 × 844 responsive login page.
- `api-unavailable.jpg`: actual registration error while the real API is offline.
- `production-build.jpg`: actual build log viewed in the browser, from an earlier successful build before source formatting. Its chunk hashes differ from the final build. Final authoritative measurements are in build-after.txt and bundle-sizes.json.
- `network-setup.png`: actual Brave Network panel with cache disabled and custom Slow 3G selected. Settings: download 400 kbit/s, upload 400 kbit/s, latency 2,000 ms. This is setup evidence only, not proof of an AgentPanel download.
- `build-before.txt`, `build-after.txt`, `bundle-sizes.json`: final measured output.
- `dev-server.log`, `preview-server.log`: actual server startup logs.

The requested populated My Parcels screenshot and authenticated AgentPanel Network screenshot could not be captured while the backend was unavailable. Browser automation was subsequently stopped by the user with Escape; no further computer interaction was performed.

## Remaining integration procedure

After MongoDB setup and backend seeding/start are completed in the backend task:

1. Register a customer and sign in at localhost:5173; confirm role redirect.
2. Open Book a parcel, verify real operational and disabled hub options, choose 2 kg express and confirm estimated charge ₹135. Submit once and verify actual server tracking ID/charge.
3. Book an additional parcel if needed. Inspect My Parcels, change the status filter with Network open, and confirm no new list request. Cancel one booked parcel and verify only PATCH /parcels/:id/cancel, no list refetch.
4. Check non-agent /agent redirect, logout, agent login using the backend's private demo credentials, and protected API 401 logout using an invalid/expired test token.
5. Open a fresh production preview browser session on 4173, DevTools Network, Disable cache, Slow 3G. Verify no AgentPanel request on login/customer routes. Log in as a real agent; verify /agent downloads AgentPanel-*.js and capture the screenshot. The agent login redirects directly to /agent, so capture should begin before submitting login.
6. Capture populated ParcelCards/filter screenshot and mobile authenticated views. Update this report with actual outcomes only.

## Viva explanations

- Context shares authentication without passing props through every page. State updates rerender consumers.
- A protected route returns Navigate before its children render. Frontend route checks complement server JWT/role checks.
- Controlled inputs derive their values from state and update through onChange.
- Estimated price and filtered parcels are derived values. Recomputing during render avoids duplicate state getting out of sync.
- For 2 kg: 50 + 20 × 2 = 90; express applies 1.5, so Math.round(135) = 135. Only the server sets the actual charge.
- useEffect fetches when the page mounts; AbortController stops an obsolete request after unmount; finally resets loading.
- Tracking IDs are user-facing references. Cancellation maps the reference to MongoDB _id before sending the request.
- map() replaces one updated record immutably; filter() selects visible records without network traffic.
- React.lazy defers importing the panel until it renders; Suspense displays a fallback while the chunk loads. Build splitting alone does not prove request timing.
- Responsive CSS grids and a 650px breakpoint stack content on mobile. Status text accompanies colour so meaning does not rely on colour alone.

## Animation update

Added a floating SVG parcel, travelling route lights, pulsing hubs, ambient glow, staggered page/card entrances, button shine and hover elevation using CSS without new dependencies. The login illustration is also visible on mobile. Pause/play controls stop decorative loops; prefers-reduced-motion disables animations and transitions, including pseudo-elements. Browser checked login rendering and pause/play state changes. Production build and both bundle measurements were rerun successfully. Screenshot: evidence/animated-login.jpg. Live backend testing remains subject to the existing blocker.

## Midnight Dispatch theme update

The requested custom theme is implemented in src/theme.css using shared dark evergreen and mint tokens across login, booking, parcel cards and the agent panel. The login scene adds rotating orbit rings, glowing route markers and a floating mint parcel. Motion pause/play and reduced-motion support remain available. Desktop and 390px mobile views, registration switching, and motion controls were browser checked. Evidence: evidence/midnight-theme-desktop.jpg and evidence/midnight-theme-mobile.jpg. The production build and bundle comparison were rerun. Backend-dependent checks remain pending.

## Consolidated motion layer (8 December 2026)

All keyframes and animation/transition declarations now live in `src/styles/animations.css`, imported once by main.jsx. Remove that import to remove the motion layer. No dependencies were added. JSX additions are presentation-only: indexed grid wrappers, status marker/badge key, keyed derived estimate, and spinners using existing loading flags.

| Motion build | Main JS (decimal kB) | Bytes |
| --- | ---: | ---: |
| Before | 280.444 | 280444 |
| After | 280.863 | 280863 |

Separate lazy chunk: `AgentPanel-DJ-XMZXq.js` (694 bytes). Build succeeded. All application state/handlers/effects/API/auth/routing were compared against the pre-change source and remain unchanged. Browser verified login, pause/play, and 360px layout without horizontal overflow. Authenticated card and booking motion is implemented but live end-to-end checks still require the backend.

Only transform and opacity animate. Badge updates fade opacity instead of transitioning background-color (to respect the strict GPU-only requirement). CSS ripple originates at the button centre. Stagger delay is capped after eight cards and card wrappers use content-visibility. Background mesh and truck are disabled on touch/small screens. All non-essential motion is gated by prefers-reduced-motion: no-preference. Existing pause control also pauses global decorative motion on the login page.

Complete changed source: [motion-full-code.md](evidence/motion-full-code.md). Historical lazy-import comparison above describes the earlier build, not the motion update.
