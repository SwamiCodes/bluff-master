# Free Arena — MASTER.md

> Version 1.0 | Execution contract for Antigravity / AI coding agents
> Status: Documentation baseline; implementation and physical-device verification pending.
> Product: Bluff V1 | UI-first | Professional experience, simple interaction.

## 1. Mission and non-negotiable priorities

Build a polished, responsive card game that feels like playing Bluff at a real table with friends. Offline CPU and online private-room modes must share the same visual arena, cards, controls, sound vocabulary, rules and animation choreography. The goal is not a dashboard, a generic web template or a collection of static screens. It is a satisfying game with immediate tactile feedback, readable cards, natural movement and clear consequences.

Keep V1 simple: Bluff only, no login, no betting, no currency, no ads, no chat, no public matchmaking, no rankings, no tournaments, no unnecessary 3D engine, database or admin panel. Do not introduce features, dependencies or infrastructure solely because they might be useful later. Free-tier hosting is a pilot constraint, not a reason to hide experience or reliability failures.

**Priority order:** approved rules and privacy; usable interactions and responsive geometry; visual quality and physical-game feel; measured performance; implementation convenience. Do not sacrifice the first four to satisfy the last.

## 2. Mandatory document reading and authority

Before modifying code, read all nine companion documents in this order. Do not rely on their filenames, summaries or an earlier agent's claims.

| Order | Document | Authority |
|---|---|---|
| 1 | PROJECT.md | Product scope, objectives, approved decisions and phase gates |
| 2 | TECH-STACK.md | Dependencies, architecture, repository boundaries, performance budgets |
| 3 | GAME-RULES.md | Authoritative approved gameplay variant, legality, invariants and pending policies |
| 4 | DESIGN-SYSTEM.md | Visual tokens, components, typography and art direction |
| 5 | CARD-DESIGN.md | Original/licensed SVG artwork, rank lettering, card interaction and fan geometry |
| 6 | UI-UX.md | Screen behavior, navigation, interaction states and copy |
| 7 | WIREFRAMES.md | Structural placement, seating and state layouts |
| 8 | RESPONSIVE.md | Viewport constraints, orientation, fit algorithm and device acceptance |
| 9 | ANIMATIONS.md | Motion/audio sequencing, event reconciliation and performance |

MASTER.md controls execution, not gameplay. Explicit user-approved changes supersede older drafts; document the affected files before implementing. GAME-RULES.md governs rules, not visual positioning. RESPONSIVE.md governs fit and usability when a conceptual wireframe cannot fit. Exact glyphs, artwork, layout geometry and timings marked proposed are not approved final assets. Do not silently resolve conflicts or missing requirements. Report the conflicting passages, propose a minimal resolution and obtain approval where the issue affects approved scope, game rules or visual direction. If a document is missing, report it and do not invent its contents.

## 3. Approved baseline — regression guard

- Online: 2–8 players, private rooms; offline: 1 human + 1–3 CPUs, Easy/Medium/Hard. No account required.
- One standard 52-card deck by default for 2–4 players; two for 5–8; host may override before starting. No Jokers. Physical card IDs unique even for duplicate faces. Maximum 4/8 cards per move respectively, capped by hand size.
- Opening player selects any rank; active round rank is fixed. Actual played cards may differ. Quantity derives from selected IDs. Opening claim selector only; active round uses direct action such as Play 2 Kings. No separate Truth/Bluff play buttons.
- Only current next eligible player may challenge latest accepted batch. Ordinary Pass transfers eligibility, preserving claim and pile. Every other eligible player passing since latest play retires the pile face-down; latest claimant opens a fresh round.
- Challenge reveals only latest batch. True claim: claimant wins challenge, challenger takes entire pile. Any mismatch: challenger wins challenge, claimant takes entire pile. Challenge winner opens fresh round (unless match ended on a truthful final claim).
- Default turn timer 30 seconds. Timeout auto-passes when legal; opening timeout plays one truthful card automatically. No timer reset from selecting, opening popup, rotating or reconnecting.
- Final claim Option A: zero hand is provisional; only next eligible responder may Call Bluff or Pass. Pass/timeout or truthful challenged claim means claimant wins; false challenged claim returns pile to claimant and match continues. No further opponent responses after final Pass.
- Reconnect grace 30 seconds; removed player's hand retired face-down. Fewer than two participants ends without winner. Never invent unresolved departure handling.
- Sound effects ON; background music OFF; optional supported haptics and reduced motion.
- Premium emerald oval, original jumbo-index classic cards, warm ivory faces, custom tall condensed rank lettering, traditional court artwork, adaptive curved fan, restrained golden selection glow, no gameplay navbar. Local player bottom-center. Mobile gameplay landscape-first; entry screens portrait-friendly.

All supporting gameplay and lifecycle policies have been approved (see GAME-RULES.md §16): random first seat with clockwise 1-at-a-time dealing, random truthful opening-timeout card, latest claimant removal retiring pending pile face-down, final responder removal resolving as Auto Pass (unless < 2 players remain, which terminates neutrally), strict 30-second authoritative deadline with no network grace, and M7 private-room policies (clockwise host migration, no mid-match joins, 30s reconnect grace, 2-hour room TTL, immediate empty-room deletion, rematch returning to lobby for manual host start). Local offline PWA caching is implemented in M6; production deployment and final install verification remain in M8.

## 4. Working protocol

At each task: inspect existing repository, read relevant documents and check existing changes. Preserve user edits. Never initialize over an existing project or delete unrelated files. Use the existing package manager/lockfile when present; otherwise follow TECH-STACK.md. Create only folders needed for the current milestone. Use strict TypeScript, typed fixtures and stable component interfaces. Keep diffs scoped and avoid rewrites of approved components.

Before each milestone provide a short plan, affected files, relevant document sections and acceptance checks. Implement in small coherent steps; run applicable checks after each. Fix regressions before moving forward. Do not claim implementation, testing, deployment, commit or approval without evidence. Do not push, publish, deploy or spend money without explicit permission. Do not modify companion documentation silently. If blocked, report the exact blocker, work completed and next decision needed.

## 5. Architecture boundaries

Use React + Vite + TypeScript, Tailwind, Motion, SVG, Zustand, Howler.js, Zod, Workbox/PWA, Vitest and Playwright per TECH-STACK.md. Later Node.js + Express + Socket.IO. No additional animation engine unless measured need and approval. Use the documented apps/web, apps/server and packages/game-core, contracts, cpu structure incrementally.

One presentation layer and a typed session adapter boundary: mock now, local CPU later, authoritative online later. UI receives only its permitted view, selected own IDs, public claims/counts, legal actions, deadline and accepted presentation events. Keep transient selection local. Do not couple UI to transport or implement rules in animation callbacks. Mock mode is deterministic and visibly identified during development; no simulated server success in production. Do not create a real backend, socket service, authoritative engine or CPU strategy in the UI-only phase.

## 6. Execution roadmap and approval gates

### M0 — Repository and UI foundation
- Inspect workspace; establish package scripts, strict typing, theme tokens, local asset paths, responsive shell, mock adapter and fixture catalog.
- Build reusable buttons, fields, modal/sheet, timer, avatar, card count and status primitives. Keep touch/focus behavior and accessibility consistent.
- Run typecheck, lint (if configured), build and basic smoke checks. Record commands and results.
- Exit: clean working UI foundation; no server or unrelated scope.

### M1 — Card artwork approval (stop for user review)
- Start with typography studies for A/K/Q/J/10 and suit vectors. Use the user's reference image as visual direction, not a source to copy; if unavailable, request it or use clearly labeled concept assets.
- Prepare Ace of Spades, 10 of Hearts, King of Clubs, Queen of Hearts, Jack of Diamonds and one back. Show full-size and overlapping fan views at phone scale. No generic placeholder lettering or emoji suit artwork in final cards.
- Obtain approval of representative faces and back before generating full deck. Record provenance/license. Produce 52 unique faces, correct pip counts, all 12 court illustrations, mirrored indices and identical back; reuse artwork for two decks.
- Exit: artwork approval and asset QA. If unapproved, stop here for review; do not imply a placeholder deck is finished.

### M2 — Main landscape arena and adaptive hand (stop for visual review)
- Implement safe viewport/orientation shell, measured layout solver, emerald oval, 2–8 ordered seats, center pile, rank, latest claim, timer, contextual action tray and small exit. No traditional navbar, no document scrolling.
- Implement adaptive curved fan with stable ID selection, golden lift, tap/deselect, sort, clear, drag where appropriate and swipe browsing. Do not shrink 104 cards into unreadable strips. Keep selected cards and legal actions reachable.
- Use mock fixtures for 0/1/5/7/13/26/52/104 cards, both deck caps, duplicate faces, both rotations and safe areas. Validate actual hit regions and collisions, not only screenshots.
- Attempt fullscreen and landscape lock only via supported user activation. Provide explicit Enter Arena/Fullscreen and manual rotation fallback. Remote start is not a guaranteed fullscreen gesture. Unsupported fullscreen must not prevent valid landscape browser play. Accidental fullscreen exit must not leave match.
- Exit: show representative small, standard, wide mobile and desktop screenshots plus interaction demo. Request layout approval before expanding the remaining screens.

### M3 — Complete interactive UI prototype
Implement all 19 screen/state specifications in UI-UX.md and WIREFRAMES.md:
1. Splash/loading; 2. Home; 3. CPU setup; 4. Multiplayer entry; 5. Create room; 6. Join room; 7. Waiting lobby; 8. Arena entry/countdown; 9. Shuffle/deal; 10. Main arena; 11. Selection/claim; 12. Bluff challenge/reveal; 13. Collection/all-pass reset; 14. History; 15. Match result; 16. Settings; 17. How to play; 18. Reconnect; 19. Exit confirmation.

Build connected mock journeys (Home to CPU and Home/invite to lobby to arena to results), not 19 disconnected images. Include invalid room input, room full/lost, loading, pending/rejected play, opponent turn, timeout, final response, true/false reveal, insufficient-player end, rematch and exit. Opening rank chooser contains 13 ranks only when legal. Normal locked rank play goes directly to submission. Final responder has only Call Bluff/Pass. History contains public events only. Modal focus and dismissal must preserve match state.

### M4 — Motion, sound and platform polish
- Implement ANIMATIONS.md event coordinator, shared across mock/CPU/online adapters. Use accepted events for committed movement and sounds; immediate local selection feedback needs no network round trip.
- Countdown → shuffle → deal; selected cards lift → play face-down → pile settles; challenge → reveal latest batch → result → pile collects; all-pass discard face-down; victory only on accepted result.
- Use motion tokens, bounded animated objects, transform/opacity and measured positions; avoid per-frame global React state. Preserve selected IDs on resize/rotation. Cancel stale callbacks on exit/rematch; deduplicate events, sound and snapshots. Reconnect/background resumes current state instead of replaying stale queue.
- Proposed timings from ANIMATIONS.md: selection 100–160ms, play 180–280ms, shuffle 350–600ms, dealing 900–1600ms, reveal 450–750ms, collection 300–600ms. Tune by device testing without altering rules or deadlines.
- Licensed/local card audio, sound ON/music OFF defaults, audio unlock via user interaction, mute and reduced motion; optional haptic and wake lock only when supported. Release platform resources on exit.

### M5 — UI acceptance gate (mandatory hard stop)
Run the UI/device matrix in section 8 and companion checklists. Provide screenshots, reproducible interaction demo, pass/fail test report, measured performance where available and explicit outstanding device/artwork issues. Obtain explicit user approval of UI/UX, cards, responsiveness and animation experience. Approval of documentation is not approval of implementation. Do not proceed automatically to M6 even if all automated checks pass. Physical-device availability limitations must be disclosed; a user-approved continuation with known gaps is not a compatibility certification.

### M6 — Shared engine and offline CPU (only after separate authorization)
Resolve pending game policies with user approval first. Add GAME-ENGINE.md and relevant TESTING.md details before authoritative implementation. Build deterministic pure rules/state transitions with injected clock/randomness; test card conservation, unique ownership, legal actors/ranks/commands, pass streak, challenge, 4/8 cap, timeout, final Option A and departures. Implement CPU strategies using own hand and legal public information only. Integrate local adapter into existing arena; no visual redesign. Cache assets and CPU module via PWA; verify cached offline matches and update behavior. First-ever uncached offline launch is not guaranteed.

### M7 — Online multiplayer (separate approval)
Prepare MULTIPLAYER.md and SECURITY.md. Implement server authority, private six-character rooms, membership, validated commands, secure reconnect identity, invitations, host/start/rematch and approved cleanup. Use secure unbiased server shuffle, per-recipient filtered snapshots, monotonic versions, action IDs, absolute deadlines and duplicate/stale rejection. Never send private opponent faces, unrevealed pile/deck identities or server secrets to clients. Test independent browser clients, reconnect, rejection, latency and network interruptions. Reuse the same presentation and event mapping. No public matchmaking or persistent database without approval.

### M8 — Production readiness and private pilot (separate approval)
Complete TESTING.md and DEPLOYMENT.md. Validate parity, security, real-device touch, audio, orientation, offline cache, load and reliability. Local LAN first where helpful, then approved Vercel/Render deployment. Verify current provider terms and limits before deployment; free hosting may sleep/restart and memory-only rooms may be lost. Do not bypass provider rules with artificial keep-alive. Report cold/warm behavior and room-loss UX. Pilot with friends, gather feedback about fun and clarity, fix issues and only then seek release approval. No public deployment without consent.

## 7. Quality rules for every implementation

- No fixed desktop canvas scaled blindly onto phones. Fit actual available CSS viewport and safe-area bounds, including browser chrome and both landscape rotations.
- Aim for approximately 44 CSS px primary control targets; compact layout must preserve usability. No critical overlap, inaccessible exit, clipped selection or hidden card index. Intentional card fan overlap is allowed only if hit testing remains reliable.
- Do not reveal hidden cards through DOM, logs, history, public snapshots, animation layers or debugging tools. In online mode private faces must not arrive in the client at all. A visual card back is not a security boundary.
- No fake success on network rejection. Do not duplicate moves/sounds or reset deadlines because animation finishes, resize occurs or reconnect happens. State controls presentation, never the reverse.
- Keep accessible labels, keyboard navigation, focus, contrast, non-color feedback, reduced motion and mute. No forced audio or unsupported platform promises.
- Do not add third-party artwork/font/audio without provenance/license. Keep local versioned assets for offline mode; no runtime dependency on external font/image URLs for gameplay.

## 8. Testing and evidence matrix

Use Vitest for pure logic and presentation coordination; Playwright for interactive flows, browser viewport checks and later multiplayer contexts. Use real physical Android and iPhone for native behavior. Document actual device/browser/build, viewport, safe area, seats, hand size, expected/actual and screenshot/trace. Mark NOT RUN where unavailable. Never equate emulation with native fullscreen, audio or touch verification.

| Dimension | Required coverage |
|---|---|
| Landscape CSS viewports | 480×270 stress; 568×320; 640×360; 667×375; 740×360; 844×390; 932×430 |
| Tablet/desktop | 1024×768; 1180×820; 1280×720; 1440×900; 1920×1080 |
| Portrait setup | 320×568; 390×844; 768×1024; keyboard open and rotation |
| Seats and hands | 2–8 seats; 0/1/5/7/13/26/52/104 card fixtures; both 4/8 caps; duplicate faces |
| Touch | First/middle/last card, 10 index, rapid tap, swipe vs selection, sort/clear, selected lift, drag cancellation |
| Rules UI | Opening selector, fixed rank, normal pass, all-pass, true/false challenge, final Option A, timeout, neutral end |
| Platform | Both rotations, notch, fullscreen denied/exit, browser bars, wake/background, mute/reduced motion, installed PWA |
| Later engine | All GAME-RULES.md acceptance scenarios, deterministic timers, conservation and terminal state |
| Later network | Independent clients, stale/duplicate commands, privacy inspection, reconnect, server restart, latency/load |

Performance targets (from TECH-STACK.md; not claims): selection feedback within 100ms; aim 60 FPS on representative 60Hz phones; initial route JS <=250 KiB gzip target; interactive <=3s on representative mid-range/Fast 4G; warm online command feedback p95 <=250ms on healthy representative network; pilot planning target around 100 users subject to load testing. Measure actual conditions and report failures. Avoid reducing essential experience to hit a number; optimize measured bottlenecks first.

## 9. Agent reporting template

Use this format after each milestone or substantial task:

```text
Milestone / status: COMPLETE | PARTIAL | BLOCKED | AWAITING APPROVAL
Documents read / relevant sections:
Implemented scope:
Files created / changed:
Commands run and actual exit/results:
UI fixtures and browser/device matrix (PASS / FAIL / NOT RUN):
Screenshots / demo / performance evidence paths:
Regressions found and fixed:
Open issues, assumptions and pending approvals:
Scope explicitly not implemented:
Next milestone and required permission:
```

Keep a concise progress log in the repository if needed; it is a report, not a new product authority. Never mark a checkbox complete just because code exists. Do not generate fictional test logs, screenshots or deployment URLs. If tests cannot run, state the reason and exact next verification. Use user approval gates as hard stops rather than automatically advancing through the roadmap.

## 10. First execution prompt and stopping point

When the user asks to start with MASTER.md, read the nine companion files and inspect the repository. Report a brief baseline and start M0 only. If the workspace already contains code, audit it against the documents and reuse compatible work; do not blindly recreate it. Work incrementally through the UI milestones subject to M1/M2 visual approval and M5 explicit UI sign-off. Do not implement the authoritative game engine, real CPU logic, real multiplayer backend, hosting or deployment during UI-first work. Mock interactions are allowed and must be labeled.

The project is complete only after later authorized engine and network implementation, real playtesting, measured acceptance checks and release approval. The ten documentation files are specifications, not evidence of a working or tested game. Preserve the approved visual experience and simple rules throughout.
