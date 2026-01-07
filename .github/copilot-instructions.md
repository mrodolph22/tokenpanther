<!-- .github/copilot-instructions.md -->

# TokenPanther — Copilot instructions (concise)

Purpose: give AI coding agents the exact, discoverable knowledge needed to be immediately productive in this repo.

- Architecture (big picture)

  - Frontend: React + Vite app (root). UI lives in components/\* and App.tsx. UI drives searches and holds API RPC URLs in component state (see `App.tsx` and `components/ApiConfigurationPrompt.tsx`).
  - Optional Backend: `etherscout-backend/` is an Express + TypeScript service that exposes POST /api/transfers and implements near-identical log-scanning logic as the frontend service.
  - Data flow: UI collects RPC URLs from user, then either calls frontend service (`services/transferService.ts`) directly (uses ethers.JsonRpcProvider) or can call the backend API if wired. Both sides perform JSON-RPC eth_getLogs scanning in chunks and return normalized TransferEvent objects (see `types.ts` / `etherscout-backend/src/types.ts`).

- Critical implementation patterns and rules (do not break these)

  - Address normalization: always use ethers.getAddress(...) (see `normalizeAddress` in both `services/transferService.ts` and `etherscout-backend/src/services/transfersService.ts`). Agents should follow the same normalization and error messages.
  - Serialized RPC calls: both frontend and backend use an RpcQueue to serialize RPC interactions (avoid parallel getLogs/getBlock calls). If you change provider behavior, update RpcQueue-consumers too.
  - Chunking & rate limits: eth_getLogs calls are split into small segments. Key constants:
    - MAX_SEGMENT_SIZE = 10 (Alchemy free-tier constraint — see `getLogsSlotted` in both services).
    - CHUNK_SIZE in front-end: 200 (eth) / 100 (base); backend uses similar values and a MAX_BLOCKS_TO_SCAN cap. Keep these limits in any scanning logic changes.
  - Caching: token metadata and block timestamps are cached in-memory (tokenMetadataCache, blockCache). Use the same keys/shape if extending caching.
  - Error/validation: the backend validates request payloads using Zod (see `etherscout-backend/src/routes/transfers.ts`). Typical client errors: invalid token/wallet address formats; RPC URL missing errors: `RPC URL for chain ${chain} is missing.`

- Developer workflows & run commands

  - Frontend (root):
    - Install: `npm install`
    - Dev: `npm run dev` (vite)
    - Build: `npm run build`
  - Backend (`etherscout-backend`):
    - Install: `cd etherscout-backend && npm install`
    - Dev (fast reload): `npm run dev` (uses ts-node-dev)
    - Build: `npm run build` then `npm run start` to serve `dist`.
  - Env vars:
    - Backend `etherscout-backend/src/config.ts` reads ALCHEMY*ETH_HTTP_URL, ALCHEMY_BASE_HTTP_URL, ANKR*\* fallbacks via dotenv. Missing required keys throw.
    - Frontend uses an in-app API configurator (no persisted .env). Vite config reads GEMINI_API_KEY but the app uses user-supplied RPC URLs at runtime.

- Integration points & communication

  - Frontend scanning: `services/transferService.ts` is the canonical in-client scanner and uses ethers.JsonRpcProvider with createProvider(). If you want a server-proxied flow, call `POST /api/transfers` on the backend router in `etherscout-backend/src/routes/transfers.ts`.
  - Ethers.js logging: the backend configures `ethers.FetchRequest.setLogFunc(...)` in `etherscout-backend/src/index.ts` — useful for debugging RPC payloads and responses.

- Project-specific conventions and examples

  - TransferEvent shape: defined in `types.ts` and mirrored in backend `src/types.ts` — keep fields identical when changing serialization.
  - Search limits: default limit = 25, upper bound enforced in backend Zod schema: max 250 (see `transfers.ts` schema).
  - UI flow: API URLs are provided via `ApiConfigurationPrompt` which tests `eth_blockNumber` and masks API keys in the displayed curl example.
  - Use small delays between segments (see delay(...) usage) — these gaps are part of rate-limit handling.

- Where to look first when making changes

  - Frontend scanning & RPC patterns: `services/transferService.ts`
  - Backend scanning & API: `etherscout-backend/src/services/transfersService.ts` and `.../routes/transfers.ts`
  - Provider creation & env handling: `etherscout-backend/src/rpcProvider.ts` and `etherscout-backend/src/config.ts`
  - UI entrypoints: `App.tsx`, `components/ApiConfigurationPrompt.tsx`, `components/SearchForm.tsx`, `components/TransfersTable.tsx`

- Quick prompts for common agent tasks
  - To add a new chain: update `types.ts` chain union, `constants.ts` (CHAINS + POPULAR_TOKENS), and ensure provider creation handles the new id in both front and back providers.
  - To change chunking/rate-limit strategy: update MAX_SEGMENT_SIZE and CHUNK_SIZE in both services and run backend + frontend dev to observe RPC logs (backend logs RPC payloads).
  - To persist API keys: the app currently keeps URLs in-memory (session); add persistence carefully (localStorage or server-side vault) and note security implications.

If anything here is unclear or you want additional examples (small PRs, tests, or a prompted-change checklist), tell me which section to expand and I will iterate.
