# Free Arena — Technical Architecture & Technology Stack

> Version 1.1 | Status: Engineering baseline aligned with approved rules | Companions: PROJECT.md v1.2 and GAME-RULES.md v1.1
> Product: Free Arena / Bluff | UI-first development | Mobile landscape gameplay

## 1. Engineering objective

Deliver the tactile enjoyment of playing physical cards with friends in a browser: responsive selection, recognizable cards, convincing dealing, clear social turn feedback, satisfying sound and uninterrupted play. Offline CPU and online multiplayer must use the same visual arena, controls, rules and feedback. Network transport must not create a second, inferior gameplay interface.

**Quality over feature count.** Never trade card readability, touch accuracy, reliable turns or responsive interaction for decorative complexity. Do not add accounts, payments, 3D engines, databases or public matchmaking to V1.

## 2. Selected stack

| Layer | Technology | Responsibility |
|---|---|---|
| Client | React + TypeScript | Reusable UI and strongly typed state |
| Build | Vite | Development server, optimized static build |
| Styling | Tailwind CSS + CSS custom properties | Design tokens, layout, safe areas and responsive styles |
| Routing | React Router | Home, setup, lobby and arena; overlays remain local states |
| State | Zustand | Small client session, settings and game-view stores |
| Motion | Motion for React (`motion/react`) | Card layout, selection, dealing, reveal and transitions |
| Graphics | SVG + CSS | Original vector deck, card backs, table and icons |
| Icons | Lucide React | Consistent non-card interface icons |
| Audio | Howler.js | Preloaded short sound effects, optional music, mute |
| Offline | vite-plugin-pwa / Workbox | App shell and versioned static asset caching |
| Rules | Pure TypeScript shared package | Deterministic validated game transitions |
| CPU | TypeScript strategies | Easy, Medium, Hard; legal information only |
| Server | Node.js supported LTS + Express | Health endpoint, room service and Socket.IO hosting |
| Transport | Socket.IO client/server | Real-time authenticated room sessions and events |
| Validation | Zod | Runtime checks at network boundaries |
| QR | qrcode | Generate invitation QR locally; scanning can use phone camera |
| Tests | Vitest + React Testing Library + Playwright | Engine, components, browser flows and multiplayer tests |
| Workspace | npm workspaces | Shared contracts without extra monorepo infrastructure |
| Hosting | Vercel frontend + Render backend (initial target) | Subject to current plan limits and real performance |

Pin compatible package versions and commit the lockfile when initializing. Use the supported Node LTS at implementation time; record it in `.nvmrc` and `engines`. Do not guess version numbers or use unpinned production dependencies. TypeScript strict mode, ESLint and Prettier are required.

### Dependency restraint

Motion is the primary animation system; use native CSS transforms for inexpensive effects. Do not add GSAP, PixiJS, Phaser, Three.js, Unity or a second animation engine unless measured evidence and approval justify it. React DOM + SVG is sufficient for the proposed 2D game. No Redis or database is required for the first single-instance pilot. Do not add a QR camera scanner dependency unless in-app scanning is explicitly required.

## 3. System architecture

```text
                  Shared React Arena UI
          Components / Motion / Sound / Settings
                            |
                  GameSession interface
                    /                 \\
          Local CPU adapter        Online adapter
                |                     | Socket.IO
       Shared rules engine       Authoritative Node server
                |                     |
         Local CPU strategy      Shared rules engine + rooms
```

The shared engine is pure and does not import React, browser APIs, Socket.IO, audio or timers. Both adapters expose player-specific views, legal actions, commands, connection status and presentation events. UI must not branch into separate offline and online implementations of the table or hand. A local match uses the same event contract as a network match; the offline adapter resolves commands locally, while the online adapter waits for authoritative acknowledgement.

## 4. Repository structure

```text
free-arena/
  PROJECT.md
  TECH-STACK.md
  GAME-RULES.md
  DESIGN-SYSTEM.md
  CARD-DESIGN.md
  UI-UX.md
  WIREFRAMES.md
  RESPONSIVE.md
  ANIMATIONS.md
  MASTER.md
  package.json
  package-lock.json
  apps/
    web/
      src/
        app/               # routing, providers, bootstrap
        screens/           # home, setup, lobby, arena
        features/
          arena/           # table, seats, pile, timers
          cards/           # SVG face, fan rack, selection
          claims/          # opening rank picker, locked-rank play
          history/         # public event history
          settings/        # audio and motion preferences
          rooms/           # create, join, invite, reconnect
        session/           # GameSession, local/online/mock adapters
        stores/            # narrowly scoped Zustand stores
        motion/            # animation orchestration
        audio/             # sound service
        platform/          # fullscreen, orientation, wake lock
        styles/            # design tokens, responsive layout
      public/assets/       # versioned cards, fonts, sounds
    server/
      src/
        rooms/             # room lifecycle, membership, expiry
        sessions/          # secure identity and reconnection
        transport/         # Socket.IO event handlers
        game/              # authoritative engine adapter
        config/            # validated environment configuration
        index.ts
  packages/
    game-core/             # pure rules, state transitions, deck
    contracts/             # schemas, commands, public/private views
    cpu/                   # legal-information CPU strategies
  tests/e2e/
```

Create folders incrementally, not empty scaffolding for speculative features. Future game modules can be added without rewriting the arena shell, but do not build a generic game platform before Bluff works.

## 5. Shared game contracts and rules

Use discriminated TypeScript unions for commands and events. Example conceptual commands: `PLAY_CARDS { cardIds, claimedRank, actionId, expectedVersion }`, `CALL_BLUFF`, `PASS`. Exact wire schemas are defined later. Use stable unique card IDs even in two-deck games. Maintain a monotonic state version and absolute authoritative turn deadline.

- Opening player chooses a rank; subsequent claims use the locked rank until reset.
- Actual selected cards may differ from claimed rank; quantity is derived from selected cards.
- Only the next eligible player can challenge the latest claim. Passing transfers eligibility without revealing cards.
- Challenge reveals only the latest batch. True claim: challenger collects entire pile. False claim: claimant collects entire pile. Collector opens the fresh round.
- Default turn time is 30 seconds; auto-pass only when legal.
- A zero-card hand is provisional until its permitted challenge opportunity resolves.

Approved shared engine rules: retire the entire pile face-down after all other players pass and let the latest claimant open; force one truthful card on opening timeout; default 1 deck for 2–4 and 2 decks for 5–8 with host override before start; cap plays at 4/8 respectively. Final claim allows only the next eligible responder to challenge or pass; timeout is Pass. On departure or expired grace, retire the departing hand face-down; fewer than two participants terminates without a winner. Supporting policies (deal/opening selection, claimant or final responder removal, host migration and deadline boundary) remain pending in GAME-RULES.md. Mock examples must be labeled.

Engine invariants: card conservation, no duplicate card IDs, exactly one current eligible actor when a turn is active, valid ownership, legal rank, valid challenge target, no action after terminal state. Use injected clock and shuffle/random source for reproducible tests. Online shuffle uses server-side cryptographically secure unbiased random selection; do not accept a client-provided deck.

## 6. Mobile arena and card rendering

Home and lobby are portrait-friendly; actual gameplay is landscape-first, fullscreen where supported. Use CSS Grid/Flexbox for major zones and measured container geometry for table seats and fan layout. Use `100dvh` with fallback, `env(safe-area-inset-*)`, `clamp()` and ResizeObserver. Avoid fixed screen-sized canvases or scaling an entire desktop UI down.

- Original SVG 52-card deck plus branded back; warm ivory, black/crimson, jumbo-index condensed ranks and traditional royal artwork. Exact lettering/art approval belongs to CARD-DESIGN.md. Use licensed or original assets and locally hosted fonts where necessary. Avoid depending on OS suit glyph appearance.
- Adaptive Fan Card Rack: calculate spread, rotation and arc from actual hand container dimensions and number of cards. Keep stable keys; preserve selected state during resize, sorting and scrolling. Lift selected cards and show gold outline plus non-color feedback.
- Keep index readable and hit targets usable. If the hand exceeds minimum safe spacing, flatten the fan and enable horizontal browsing; do not endlessly shrink cards. Test up to the full deck capacity (52/104 as applicable), including selection across scroll positions.
- Use Pointer Events for tap/drag; tap must always work. Distinguish swipe from selection; prevent accidental double submission. Keyboard focus and accessible labels for desktop.
- Dynamic seats for 2–8 players in actual turn order. Local hand bottom-center; action controls separate from hand, exit top-right; no gameplay navbar. No page scroll during arena; hand and overlays may scroll independently.
- Request fullscreen and landscape lock on a local user gesture. For remote game start, present Enter Game if required. Browser rejection must lead to manual rotate/fullscreen fallback, not an error loop. On exit release lock, fullscreen and wake lock where supported. Handle visibility changes and browser back safely.

## 7. Animation architecture — essential experience

Use a presentation event queue separate from authoritative state. State updates immediately; animations visualize confirmed transitions using stable card IDs and event IDs. Capture geometry before hand/pile changes, animate transforms/opacity using overlay cards or layout transitions, then reconcile to the canonical state. Avoid animating layout properties per frame. Never use animation completion as proof that a legal move occurred.

| Effect | Proposed timing (tune on devices) |
|---|---|
| Selection lift | 100–160 ms |
| Card play glide | 180–280 ms |
| Countdown | 3 seconds at match start |
| Shuffle | 350–600 ms |
| Deal | 900–1600 ms total, stagger/batch for large decks |
| Challenge focus and flip | 450–750 ms |
| Pile collection | 300–600 ms, grouped for large piles |
| Victory feedback | 500–900 ms, non-blocking |

Both modes use identical effects and sound mapping. Local selection responds immediately, including online; committed play animation follows valid acknowledgement/event. While pending, disable duplicate commands and show subtle status only if needed. Rejected moves preserve the hand and selection. Reconnect, tab backgrounding, reduced motion and resize may cancel/snap animations and recover from latest state; no outdated replay or double audio. Initial dealing and challenge resolution have explicit server-controlled phase boundaries so turn timing remains fair, independent of individual animation speed. Detailed choreography and timing are proposals for ANIMATIONS.md, not approved fixed values.

## 8. Audio and physical-game feel

Use one Howler-based audio service with short compressed local assets: shuffle, deal, selection (subtle), card placement, challenge, reveal, pile collection, turn warning and win. Sound effects ON by default, music OFF by default. Unlock audio on user interaction, gracefully handle blocked playback, persist preferences locally and avoid stacking sounds when dealing many cards. Optional supported-device vibration, never required. Pause unnecessary audio when hidden; avoid looped warnings. Use original or properly licensed sounds. CPU and online must sound identical for equivalent events.

## 9. Offline CPU and PWA

Cache app shell, relevant JS chunks, card SVGs, fonts, tutorial and sound assets through a versioned service worker. Show offline readiness only after necessary assets are cached. First visit may require internet; browser eviction or private mode can remove cached assets. Never promise offline availability before preparation.

Local adapter runs the shared engine and CPU strategies on the device. Easy uses simple legal choices, Medium uses public history and probabilities, Hard uses stronger inference without access to hidden opponent hands or future deck order. CPU receives only its own view and legal information; no artificial cheating. Use short human-like decision pauses as presentation, not heavy synchronous computation. Move strategy to a Web Worker only if profiling shows frame disruption. CPU mode remains usable if the online server is unavailable. Store preferences locally; persistent match recovery is not required for V1 unless approved.

Do not cache live game snapshots, private session responses or Socket.IO traffic in the service worker. Defer applying disruptive service-worker updates until matches finish; keep contracts compatible during deployment or display a clear version mismatch.

## 10. Multiplayer, reliability and fairness

Server owns shuffle, private hands, turns, deadline, legal actions, challenge result, winner and room state. One Socket.IO room per match for public events; private snapshots sent to each authenticated session only. Never send the full authoritative state or hidden deck to clients. Use cryptographically random session tokens distinct from room codes. Room codes are invitations, not authentication.

Serialize commands per room; check session, room, actor, card ownership, expected version and action ID. Deduplicate retries. Send explicit acknowledgement and authoritative version; clients ignore stale events, detect gaps and request a fresh personalized snapshot. Socket transport alone is not an exactly-once guarantee. Bound history and payload sizes; validate all inputs, escape nickname text, restrict origins, rate-limit joins/actions and avoid logging secrets or private hands.

Reconnect grace: 30 seconds. Restore the same seat and private view using session credential while room exists. Display clear recovery state, do not keep stale actions usable. Server continues authoritative timing according to finalized rules. Remove expired or voluntarily departed seats and retire their remaining hands face-down; terminate without winner below two participants. Host transfer and special claimant/final-responder departure handling still require approval. Room cleanup and bounded memory are mandatory; proposed finished/abandoned TTL 2 hours subject to lifecycle review. Use one server instance initially; horizontal scaling would require shared room state and coordination, not just a Socket.IO adapter.

## 11. Performance budgets and acceptance gates

These are engineering targets, not measured results. Establish a baseline and revise only with evidence and approval.

| Metric | Target / method |
|---|---|
| Touch selection | Visible response within 100 ms on representative phones |
| Frame pacing | Aim for 60 fps on typical 60 Hz devices; inspect dropped frames during deal/reveal/large hand |
| Initial JS | Aim <= 250 KiB gzip for initial route; lazy-load arena and CPU features |
| Initial experience | Aim <= 3 s to interactive on representative mid-range phone and simulated Fast 4G; report cold/warm separately |
| Assets | Cache compact SVG/audio; measure download size, avoid huge textures |
| Online command feedback | Aim p95 <= 250 ms on healthy representative network with warm server; measure network separately |
| Layout | No critical overlap/clipping; usable card hit areas, approximately 44 CSS px controls where practical |
| Scale | Pilot planning target around 100 users; load-test before claiming capacity |

Avoid global per-frame React state, timer-triggered full arena rerenders and needless polling. Use narrow Zustand selectors, stable memoized components and CSS transforms. Reuse assets, cap decorative effects, isolate animation overlays, measure main-thread long tasks and memory after repeated matches. Use reduced-motion mode without removing essential result information. Do not reduce visual quality by default solely to save resources; target the actual measured bottleneck.

## 12. Testing strategy

- Vitest: deterministic engine transitions, card conservation, fixed rank, passing, challenge outcomes, final play, timer and duplicate action cases; include the approved all-pass discard, forced truthful opening play, deck overrides, 4/8 caps, single final responder, departure and insufficient-player termination; add tests for unresolved policies after approval.
- Component tests: selection, sort, locked-rank direct play, opening claim popup, contextual actions, settings and accessibility.
- Playwright: Home → setup → arena → results; host/join flows with independent browser contexts, reconnect, stale/duplicate action rejection, private-state inspection and rematch.
- Visual viewport matrix: 568x320, 667x375, 740x360, 844x390, 932x430 CSS px; tablet and desktop; 2–8 seats and hands of 1, 7, 13, 26, 52 and 104 cards as applicable. Verify on actual Android Chrome and iPhone Safari as well as emulation; emulation does not prove native fullscreen, orientation or audio behavior.
- PWA: cold first visit, cached offline launch, missing cache, update while in match and server outage. CPU mode must not depend on a server call.
- Real multiplayer: test latency, packet loss, disconnect, background/foreground, invalid commands, server restart and repeated games. Inspect wire payloads for privacy. Load-test with representative room sizes and event rates, measuring CPU, memory, event loop lag and p95 response.
- Experience parity: run equivalent scripted offline/online moves and verify identical UI states, animations, audio cues and rule outcomes. Conduct a friends-only playtest for clarity, responsiveness and enjoyment; automated tests cannot measure fun alone.

## 13. Deployment and operational constraints

Vercel static frontend, Render long-running Node service supporting Socket.IO, HTTPS/WSS, SPA route fallback, validated environment variables (e.g. `VITE_API_URL`, `ALLOWED_ORIGINS`, `PORT`). No secrets in Vite client variables. Health endpoint, structured sanitized logs, graceful shutdown, room cleanup and bounded connection counts. Local LAN testing binds server to `0.0.0.0` and uses accessible host IP; service workers generally require HTTPS or localhost, so plain LAN IP is not a valid offline PWA verification environment.

Free hosting is a pilot constraint, not a promise of production-grade availability. Sleep/cold starts, quotas, restart and regional latency may interrupt online play; memory-only rooms disappear on restart. Show explicit Connecting/Room Lost states and easy return to lobby/home. Do not use artificial keep-alive traffic to circumvent provider rules. Verify current provider terms before release, including suitability of the chosen frontend plan. If measured reliability fails the experience gate, approve a hosting change or limit the pilot rather than concealing the tradeoff. Offline mode must remain independent of server availability.

## 14. Implementation sequence and approval gates

1. Finish documentation and approved game rules; no authoritative gameplay coding yet.
2. Build React UI foundation, original cards, table, adaptive rack and design tokens with mock session adapter.
3. Build all UX states and animations/audio with deterministic mock events. Test phones, large hands and fallback behavior. Obtain UI approval.
4. Implement shared pure engine and unit tests; integrate offline CPU adapter and PWA; verify full offline matches.
5. Implement Node/Socket.IO authoritative server and online adapter; reuse existing arena without visual redesign. Verify real multi-client matches.
6. Run parity, privacy, device, network, performance and friends-only acceptance tests; deploy only after evidence.

No phase may be declared complete based on a mock demo alone. Do not replace approved UI or rule behavior to accommodate implementation convenience. Record decisions, test evidence and remaining limitations. Changes to scope or infrastructure must be approved.

## 15. Definition of technical success

A user can enter a private game through a link or start offline CPU practice with the same responsive, polished arena. Selecting, claiming, dealing, challenging and collecting cards feels natural. Online actions are fair and recover safely; offline matches operate after cache preparation. The game stays simple, readable and enjoyable even with large hands or small phones. Actual device and network tests, not framework choice alone, establish release readiness.
