# Free Arena — Bluff (V1)

A mobile-first, landscape-first browser **Bluff** card game designed for realistic physical-card feel, offline CPU practice (Easy / Medium / Hard), and private-room online multiplayer with friends — no login, no ads, no betting, no database.

## Architecture & Workspaces

- `packages/contracts` — Shared Zod schemas and TypeScript contracts (`SanitizedMatchView`, `GameCommand`, `PresentationEvent`, multiplayer room schemas).
- `packages/game-core` — Pure, deterministic authoritative Bluff game engine (52/104-card physical decks, Fisher–Yates shuffle, fixed-rank rules, Final Claim Option A, strict 30s deadlines, player removal precedence, card-conservation invariants).
- `packages/cpu` — Privacy-isolated Easy, Medium, and Hard CPU strategies using only sanitized own-hand + public match state.
- `apps/server` — Authoritative single-instance Node.js + Express + Socket.IO private-room backend (in-memory rooms, cryptographically secure 6-char codes & reconnect tokens, per-recipient view projection, 30s reconnect grace, clockwise host migration, 2-hour TTL cleanup).
- `apps/web` — React 19 + Vite 8 + TypeScript + Tailwind v4 + Motion + Workbox PWA frontend (52 original SVG playing cards, Option A jumbo typography, emerald oval arena, curved overlapping card rack, procedural Web Audio synthesis).

## Local Development

Requirements: **Node.js `>= 24`** and **npm `>= 11`**.

```bash
npm install

# Terminal 1: Authoritative multiplayer backend (http://localhost:3001)
npm run dev:server

# Terminal 2: Frontend dev server (http://localhost:5173)
npm run dev
```

## Multi-Phone LAN Testing (Same Wi-Fi)

1. Start the backend (`HOST=0.0.0.0` by default): `npm run dev:server`
2. Start the frontend bound to LAN: `npx --workspace @free-arena/web vite --host 0.0.0.0`
3. Open `http://<YOUR_PC_LAN_IP>:5173/home` on each phone. When `VITE_SERVER_URL` is unset, the client automatically connects to `http://<current-hostname>:3001`.

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npx playwright test --workers=1

# Reproducible CPU comparative & multiplayer load benchmarks
npx tsx apps/server/scripts/load-benchmark.ts
```

## Offline CPU & PWA Support

The production build (`npm run build`) generates a Workbox service worker (`dist/sw.js`) that precaches the app shell, gameplay chunks, all 52 SVG cards, card back, and audio manifest. After an initial online load, **Play vs CPU** works completely offline. Dynamic multiplayer traffic (`/socket.io`, `/api`, `/health`, `/ready`) is excluded from caching.

## Production Deployment (Render + Vercel)

1. **Backend (Render):** Deploy using the included [render.yaml](render.yaml) blueprint (single-instance Node.js web service, `NODE_ENV=production`, `ALLOW_LAN_ORIGINS=false`, `ALLOWED_ORIGINS=https://<your-vercel-domain>`).
2. **Frontend (Vercel):** Set Root Directory to `apps/web` (uses [apps/web/vercel.json](apps/web/vercel.json)) and configure `VITE_SERVER_URL=https://<your-render-service>.onrender.com`.

## Known Free-Tier Limitations

- **Render Free Web Service:** 512 MB RAM, 0.1 CPU, spins down after 15 minutes of inactivity (~1-minute cold start on wake), 750 free instance hours/month per workspace. Because rooms are intentionally in-memory, any spin-down or restart clears active online rooms.
- **Vercel Hobby Plan:** Non-commercial personal/pilot use only, 100 GB/month Fast Data Transfer, 1M CDN requests/month.
- **Offline CPU** remains unaffected by backend cold starts or downtime.
