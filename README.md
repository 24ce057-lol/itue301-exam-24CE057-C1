# SwiftParcel frontend

React + Vite + JavaScript implementation of ITUE301 Set A Tasks 1 and 2.

## Run

```powershell
cd Y:\AWDF\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Development: http://localhost:5173. The dev server is currently running.

`.env` must contain `VITE_API_URL=http://localhost:5000/api/v1`. Restart Vite after changing it.

```powershell
npm run build
npm run preview
```

Production preview: http://localhost:4173. Backend CORS must allow both ports; this was coordinated with the backend chat.

## Actual bundle comparison

| Build | Main JavaScript (bytes) | Main gzip (bytes) | AgentPanel chunk (bytes) |
| --- | ---: | ---: | ---: |
| Before lazy loading | 279,610 | 88,646 | Included in main |
| After lazy loading | 280,279 | 89,051 | 694 |

Measured on 8 December 2026 using identical source except static versus lazy AgentPanel import. Units are bytes, not rounded kB. Repeat with `node scripts/measure-bundles.mjs`. This script restores the lazy source and leaves a lazy production build. Logs and JSON are in `evidence/`.

The main bundle increases by 669 bytes: lazy-import/preload support costs more than this small placeholder panel saves. The separate AgentPanel chunk is 694 bytes (376 gzip bytes). No speed improvement is claimed.

## Current integration blocker

MongoDB setup was deferred in the backend chat. The real API at port 5000 is offline. Live authenticated flows and authenticated network evidence therefore remain pending. No mock API or hardcoded parcel dataset is used.

See [FRONTEND_REPORT.md](FRONTEND_REPORT.md) for architecture, verified checks, limitations, and viva notes.

## Consolidated motion layer (8 December 2026)

All keyframes and animation/transition declarations now live in `src/styles/animations.css`, imported once by main.jsx. Remove that import to remove the motion layer. No dependencies were added. JSX additions are presentation-only: indexed grid wrappers, status marker/badge key, keyed derived estimate, and spinners using existing loading flags.

| Motion build | Main JS (decimal kB) | Bytes |
| --- | ---: | ---: |
| Before | 280.444 | 280444 |
| After | 280.863 | 280863 |

Separate lazy chunk: `AgentPanel-DJ-XMZXq.js` (694 bytes). Build succeeded. All application state/handlers/effects/API/auth/routing were compared against the pre-change source and remain unchanged. Browser verified login, pause/play, and 360px layout without horizontal overflow. Authenticated card and booking motion is implemented but live end-to-end checks still require the backend.

Only transform and opacity animate. Badge updates fade opacity instead of transitioning background-color (to respect the strict GPU-only requirement). CSS ripple originates at the button centre. Stagger delay is capped after eight cards and card wrappers use content-visibility. Background mesh and truck are disabled on touch/small screens. All non-essential motion is gated by prefers-reduced-motion: no-preference. Existing pause control also pauses global decorative motion on the login page.

Complete changed source: [motion-full-code.md](evidence/motion-full-code.md). Historical lazy-import comparison above describes the earlier build, not the motion update.
