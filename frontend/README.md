# SwiftParcel frontend

React + Vite implementation of the courier booking, parcel list, profile and lazy agent panel.

See [the project README](../README.md) for current frontend/backend setup, MongoDB configuration, measurement tables and scaling notes.

```powershell
npm ci
# First setup only: copy .env.example to .env and set VITE_API_URL.
npm run dev
npm run build
npm run preview
```

Development uses port 5173 and preview uses 4173. The backend API base comes from VITE_API_URL. Agent accounts use the agent panel; booking and My Parcels require a customer account.

The 8 December 2026 audit build passed with a separate AgentPanel chunk. Earlier evidence and FRONTEND_REPORT.md describe historical checks and may predate the live backend and profile feature. Use SET_A_STATUS.md at the project root for the current task audit. No styling was changed by the audit.

The optional comparison command is `node scripts/measure-bundles.mjs`. The latest complete comparison succeeded; current byte measurements are in the root README and evidence/bundle-sizes.json.
