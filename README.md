<div align="center">

# ♠️ Bluff Master — Free Arena

**A luxury emerald-and-gold real-time multiplayer & offline PWA Bluff card game — zero login, zero ads, instant private rooms.**

[![Play Live](https://img.shields.io/badge/Play%20Live-playbluffmaster.vercel.app-1B5E42?style=for-the-badge&logo=vercel&logoColor=F0D69E)](https://playbluffmaster.vercel.app/)
[![Backend Health](https://img.shields.io/badge/Multiplayer%20API-Render%20Singapore-0B2118?style=for-the-badge&logo=render&logoColor=D6B77B)](https://bluff-master-dss3.onrender.com/health)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline%20Ready-D6B77B?style=for-the-badge&logo=pwa&logoColor=0B1412)](https://playbluffmaster.vercel.app/)
[![MIT License](https://img.shields.io/badge/License-MIT-A0804A?style=for-the-badge)](LICENSE)

[🎮 **Play Now**](https://playbluffmaster.vercel.app/) · [⚡ **Live Server Health**](https://bluff-master-dss3.onrender.com/health) · [👨‍💻 **Creator Portfolio**](https://jatindev-portfolio.vercel.app/)

</div>

---

## Live Links & Testing

| Environment | URL | Notes |
| :--- | :--- | :--- |
| **Live Frontend (Vercel)** | **https://playbluffmaster.vercel.app/** | Play immediately on phone, tablet, or desktop — no login required |
| **Multiplayer Backend (Render)** | **https://bluff-master-dss3.onrender.com/health** | Authoritative Socket.IO server hosted in Singapore for low-latency play |
| **Offline Mode (PWA)** | Installable from browser | After one visit, **Play vs CPU** works completely offline via Workbox |

> **Note on Render Free Tier:** The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. The first online room creation after an idle period may take ~15–30 seconds while the server wakes up; **Offline CPU mode** always launches instantly.

---

## Visual Showcase

### Home Lounge — Emerald Luxury & Animated 5-Card Royal Fan
![Bluff Master Home Screen](docs/screenshots/home-screen.png)

### Live Gameplay Arena — Curved Card Rack, Circular Turn Timers & Printed Felt Table
![Bluff Master Gameplay Arena](docs/screenshots/gameplay-arena.png)

### Interactive Easter Egg — Collector's Edition 5th Creator Card
*Tap the 5th face-down card in the Home Screen Royal Fan to trigger a GPU-accelerated 3D flip reveal.*

![Secret 5th Creator Card](docs/screenshots/creator-card.png)

---

## Key Features

- **Real-Time Private Multiplayer (2–8 Players):** Authoritative Socket.IO server with cryptographically secure 6-character room codes, QR code invites, shareable join links, 30-second reconnect grace tokens, and automatic clockwise host migration.
- **Offline CPU Mode (Easy / Medium / Hard):** Privacy-isolated AI bots that only see their own hand and public table claims — works 100% offline as an installable Progressive Web App (PWA).
- **Custom 52-Card SVG Deck:** Hand-crafted playing cards with crisp jumbo indices, 12 distinct suit-specific royal court illustrations, and an emerald-gold luxury card back.
- **Fair Authoritative Bluff Rules Engine:** Physical 52-card (2–4 players) and 104-card (5–8 players) decks, Fisher–Yates shuffling, fixed-rank claim enforcement, Final Claim Option A, 30-second turn deadlines, and a 10-second animated bluff challenge reveal.
- **Responsive Mobile & Desktop UX:** Zero-scroll portrait/landscape layout solver across 11+ tested viewports (`320×568` to `1440×900`), circular countdown turn timers, curved overlapping fan hand, and procedural Web Audio sound effects.
- **Interactive 5th-Card Easter Egg:** Synchronized gentle breathing wave across all 5 home cards with a rare gold-foil glint hint and a 60 FPS 3D Y-flip Collector's Edition creator card overlay.

---

## Architecture & Monorepo Workspaces

Built as a clean 5-workspace npm monorepo with strict TypeScript, ESLint, and automated unit + integration test coverage (`40/40` tests passing):

```text
bluff-master/
├── packages/
│   ├── contracts/   # Shared Zod schemas & TypeScript contracts (SanitizedMatchView, GameCommand, Room schemas)
│   ├── game-core/   # Pure, deterministic Bluff rules engine & card-conservation invariants
│   └── cpu/         # Privacy-isolated Easy, Medium & Hard CPU decision strategies
├── apps/
│   ├── server/      # Single-instance Node.js + Express + Socket.IO authoritative room server
│   └── web/         # React 19 + Vite 8 + Tailwind CSS v4 + Motion + Workbox PWA client
├── docs/screenshots/# Verified desktop & UI showcase captures
├── render.yaml      # Render production backend blueprint (Singapore)
└── apps/web/vercel.json  # Vercel SPA + PWA caching & crawler rewrite config
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.9, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Zustand, React Router, Lucide Icons |
| **Backend** | Node.js 24, Express 5, Socket.IO 4.8, Zod 4, `tsx` |
| **Offline & PWA** | `vite-plugin-pwa`, Workbox Service Worker (`83` precached assets) |
| **Quality & Testing** | Vitest, React Testing Library, Playwright E2E, ESLint 9, TypeScript strict mode |
| **Hosting & SEO** | Vercel (Frontend + Edge CDN), Render (Socket.IO Backend), JSON-LD VideoGame Schema, Open Graph, Sitemap & Google Search Console |

---

## Local Development

**Prerequisites:** Node.js `>= 24` and npm `>= 11`.

```bash
# 1. Clone the repository
git clone https://github.com/SwamiCodes/bluff-master.git
cd bluff-master

# 2. Install dependencies across all 5 workspaces
npm install

# 3. Terminal 1 — Start the authoritative Socket.IO server (http://localhost:3001)
npm run dev:server

# 4. Terminal 2 — Start the Vite frontend dev server (http://localhost:5173)
npm run dev
```

### Multi-Phone LAN Testing (Same Wi-Fi)

1. Start the backend (`HOST=0.0.0.0` by default): `npm run dev:server`
2. Start the frontend bound to LAN: `npx --workspace @free-arena/web vite --host 0.0.0.0`
3. Open `http://<YOUR_PC_LAN_IP>:5173/home` on each phone — when `VITE_SERVER_URL` is unset, the client automatically connects to `http://<current-hostname>:3001`.

---

## Verification & Quality Checks

```bash
npm run typecheck   # Strict TypeScript checks across all 5 workspaces
npm run lint        # ESLint checks across all 5 workspaces
npm run test        # 40 automated unit & Socket.IO integration tests
npm run build       # Full production + Workbox PWA build
```

---

## Deployment Architecture

1. **Backend (Render):** Deployed via [render.yaml](render.yaml) as a single-instance Node.js web service (`NODE_ENV=production`, `HOST=0.0.0.0`, `ALLOWED_ORIGINS=https://playbluffmaster.vercel.app`, health check at `/health`).
2. **Frontend (Vercel):** Root Directory set to `apps/web` using [apps/web/vercel.json](apps/web/vercel.json) with `VITE_SERVER_URL=https://bluff-master-dss3.onrender.com`.

---

## Author

Built by **Jatin** (`@SwamiCodes`) — *The House Dealer*

- 🌐 **Portfolio:** https://jatindev-portfolio.vercel.app/
- 🐙 **GitHub:** https://github.com/SwamiCodes
- 🎮 **Live Game:** https://playbluffmaster.vercel.app/

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
Copyright © 2026 **Jatin (`@SwamiCodes`)**.
