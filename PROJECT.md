# Free Arena — Project Specification

> Document: PROJECT.md | Version: 1.2 | Status: Approved gameplay baseline; supporting details pending
> Product: Free Arena | First game: Bluff | Development approach: UI/UX first

## 1. Product vision

Free Arena is a mobile-first, browser-based card gaming platform for friends who want to play together without installing an app, creating an account, or paying to play. Its first game is Bluff. The experience should feel like a polished native mobile card game while remaining lightweight, intuitive and accessible through a web link.

**Product principle: Premium experience, simple interaction.** Invest in card readability, responsive layouts, satisfying animations and reliable gameplay rather than unnecessary features or decorative complexity.

## 2. Objectives

- Let friends create or join a private match with minimal steps.
- Provide an enjoyable offline practice mode against CPU opponents.
- Deliver an immersive landscape game table with tactile card interaction, clear turn feedback and satisfying audio-visual effects.
- Keep gameplay fair: hidden cards must remain private, and online decisions must be validated by the server.
- Support common phones, tablets and desktop browsers without maintaining separate applications.
- Begin with a small, inexpensive deployment suitable for testing with friends; expand only after measuring demand and performance.

## 3. Audience and platform

| Item | Requirement |
|---|---|
| Audience | Friends, casual card players and Bluff beginners |
| Platform | Responsive web app; installable PWA where supported |
| Devices | Android, iPhone, tablets, laptops and desktops |
| UI language | English |
| Identity | Nickname and temporary session; no login or signup |
| Business model | Free entertainment; no wagering or real-money gambling |
| Initial scale | Approximately 100 users as a planning target, not a verified capacity guarantee |
| Connectivity | Internet for online matches; offline CPU mode after assets are cached |

## 4. Version 1 scope

### 4.1 Play with Friends

- Private multiplayer rooms supporting 2–8 players.
- Create room or join through a six-character room code, invitation link or QR code.
- Enter a nickname; no account creation.
- Lobby displays host, connected players, available seats and match settings.
- Host starts the match after the minimum player requirement and readiness policy are satisfied.
- Approved deck defaults: one standard 52-card deck for 2–4 players; two decks for 5–8 players. Host can override before the match. Maximum 4/8 cards per play respectively.
- Default turn timer: 30 seconds; automatically pass on timeout when passing is legal. On opening timeout, automatically play one truthful card.
- Reconnect window: 30 seconds, with secure session recovery and current game state restoration when possible.
- Match result, replay/rematch and exit to lobby/home.

### 4.2 Play vs CPU

- One human and one to three computer opponents (2–4 total players).
- Easy, Medium and Hard difficulty settings.
- Same visual table, card design, rules and feedback as online mode.
- Offline operation after a successful initial load and cache preparation, subject to browser storage availability.
- CPU decisions must not use opponents' private cards; difficulty should vary through legal information, probability and decision strategy.

### 4.3 Shared features

- Short, optional How to Play tutorial.
- Compact game history with public claims, passes, challenges and results.
- Sound effects ON by default; background music OFF by default and optional; mute and supported-device vibration.
- Reduced motion option and readable feedback that does not depend on color or sound alone.
- Clear loading, connection, invalid room, room full, timeout and exit states.

## 5. User journeys

```text
Home
├── Play with Friends
│   ├── Create Room ─┐
│   └── Join Room ───┴── Waiting Lobby
│                           └── Enter Game / Fullscreen
│                               └── Countdown → Shuffle & Deal
│                                   └── Gameplay → Results → Rematch / Lobby / Home
├── Play vs CPU
│   └── Match Setup → Enter Game / Fullscreen
│       └── Countdown → Shuffle & Deal → Gameplay → Results → Replay / Home
├── How to Play
└── Settings
```

Keep navigation shallow. Invitation links should prefill the room code, asking only for missing information. Avoid unnecessary splash delays, forced tutorials and repeated confirmations for ordinary actions.

## 6. Core gameplay concept

Bluff is a turn-based game in which players try to empty their hands by playing face-down cards and announcing their rank and quantity. A player may tell the truth or bluff.

The agreed challenge principle is that the next eligible player may call Bluff on the previous claim; other players cannot challenge out of turn. If the challenged claim is true, the challenger collects the entire center pile. If the claim is false, the player who made the claim collects the entire center pile. Only the challenged batch is revealed, not the entire pile or other players' hands.

Approved Fixed Rank rule: the opening player selects the rank for the round. Subsequent plays must claim that same rank until the round resets, regardless of the actual cards selected. For example, if Kings are the active rank, a player may play two Queens face-down and claim two Kings, but may not claim Queens.

Passing transfers challenge eligibility to the next eligible player; the latest claim remains challengeable until superseded or the round ends under the formal rules. Only the currently eligible player may challenge. After a challenge, the player who collects the entire pile starts the fresh round and chooses its rank.

The player selects actual cards independently from the claimed rank. Quantity is derived from the selection, never entered separately. The claim selector allows rank choice at the beginning of a fresh round only; during an active round it displays the locked rank and the selected quantity. Do not provide a public Truth/Bluff indicator or separate buttons that reveal the player's intention.

A player with zero cards is a provisional winner until the final claim's permitted challenge opportunity has resolved. Only the next eligible player may challenge or pass on the final claim; a pass or timeout confirms victory, as does a true challenge. A false challenge cancels provisional victory. If all other players pass on an ordinary claim, discard the pile face-down and let the latest claimant open a new round. On leave or expired reconnect grace, remove the player and discard their remaining hand face-down. If fewer than two participants remain, end without a gameplay winner. Supporting removal details are defined or flagged in GAME-RULES.md.

**Important:** this section is a product-level summary, not an executable rulebook. Unresolved rule variants are listed in Section 13.

## 7. Experience and design direction

### 7.1 Visual identity

- Premium emerald green oval table, dark surroundings, restrained wood/gold accents and high-contrast playing cards.
- Clean English interface, compact labels, consistent icons and readable typography.
- No traditional navbar during gameplay; subtle exit control in the top-right.
- Avoid unnecessary gradients, excessive glow, permanent overlays and distracting decorative panels.

### 7.2 Playing cards

- Original classic jumbo-index deck inspired by the approved visual direction: tall, compact rank lettering, large suit marks, warm ivory faces, deep black and rich crimson suits.
- A, K, Q, J and 2–10 must remain distinguishable at small sizes. The exact typeface is not yet approved; use custom vector rank shapes or a licensed suitable condensed font after visual comparison.
- Traditional-style royal illustrations for King, Queen and Jack, using original or appropriately licensed artwork.
- Consistent SVG/vector card faces and a matching branded card back. Two-deck matches require distinct internal card identities even when faces match.
- Selected cards lift upward and receive a restrained golden outline/glow; never rely on glow alone.

### 7.3 Adaptive Fan Card Rack

- Bottom-center curved, overlapping card hand inspired by the reference image.
- Controlled fan arc, responsive spacing and visible rank/suit indices.
- Tap to select or deselect; drag interaction may supplement tap but must never be required.
- Sort and clear selection available without cluttering the arena.
- Large hands flatten the arc and use horizontal swipe/scroll as necessary rather than shrinking cards below practical readability and touch targets.
- Preserve selected cards and ensure they remain reachable while browsing large hands. Support the maximum legal hand size, not just the initial deal.

### 7.4 Gameplay layout

- Horizontal emerald oval table with balanced seating for 2–8 players.
- Local player's hand anchored at the bottom; opponents around the remaining table perimeter in turn order.
- Center pile, last public claim, active player and countdown clearly visible.
- Contextual actions: Play Cards, Call Bluff and Pass only when applicable; inactive actions must not appear usable.
- Compact claim selector overlay when opening a fresh round, not a permanent 13-rank panel. During an active round, show the locked rank and a direct Play action with the selected quantity. Keep the timer visible or clearly communicated while choosing a rank.
- History and settings use compact overlays; preserve the game context and prevent accidental actions behind dialogs.

### 7.5 Orientation and fullscreen

- Home, setup and lobby are portrait-friendly and responsive.
- Actual gameplay, countdown, dealing, challenges and results use a landscape-first arena.
- Request fullscreen and landscape lock from a supported user interaction; do not assume a remote host's start event can force another device to rotate.
- If the browser refuses fullscreen or orientation lock, provide a clear manual rotate/enter-game fallback. Never trap users in an unsupported state.
- Respect safe areas, notches, browser chrome and system gestures. Use actual available viewport dimensions.
- Avoid page scrolling during gameplay; local hand/history scrolling is permitted.
- Release app-controlled fullscreen/orientation lock when leaving the arena. Desktop must remain playable without forcing fullscreen.

## 8. Screen and state inventory

| ID | Screen / state | Main responsibility |
|---|---|---|
| 01 | Splash/loading | Prepare required assets without artificial delay |
| 02 | Home | Two primary modes, help and settings |
| 03 | CPU setup | Nickname, players, difficulty, deck settings |
| 04 | Multiplayer entry | Create or join |
| 05 | Create room | Host and match settings |
| 06 | Join room | Code/link/QR entry and validation |
| 07 | Lobby | Players, readiness, invitations, start |
| 08 | Enter arena/countdown | Fullscreen/rotation handling and synchronized start |
| 09 | Shuffle/deal | Animated distribution and initial hand |
| 10 | Game table | Turn, pile, hand, seats and available actions |
| 11 | Card selection/claim | Select actual cards and announce legal rank |
| 12 | Challenge/reveal | Reveal only challenged cards and explain outcome |
| 13 | Pile collection | Animate transfer and update hand count |
| 14 | History | Compact public event log |
| 15 | Results | Winner, useful match summary and rematch |
| 16 | Settings | Audio, vibration and motion preferences |
| 17 | How to Play | Optional short tutorial |
| 18 | Reconnect/error | Recovery, countdown and clear failure feedback |
| 19 | Exit confirmation | Confirm deliberate match departure |

These are UX states, not necessarily 19 independent routes. Prefer overlays and reusable components where appropriate. Detailed layouts belong in UI-UX.md and WIREFRAMES.md.

## 9. Animation and audio principles

| Event | Intended experience |
|---|---|
| Match starts | Brief countdown and convincing deck shuffle |
| Dealing | Cards fly from the deck to each seat, opponents' cards face-down |
| Selection | Responsive upward lift and clear selection feedback |
| Play | Selected cards glide from hand to center pile |
| Challenge | Brief focus on the challenged batch, followed by card flips |
| Result | Clear truth/bluff feedback, then pile moves to recipient |
| Active turn | Visible timer and subtle avatar highlight |
| Match win | Short celebratory effect, then result controls |

Effects should be interruptible, respect reduced motion and never block recovery or authoritative state updates. Keep ordinary turns quick. Sound should reinforce card events without overwhelming players; sound effects default to ON, background music defaults to OFF. Optional music and all audio must respect browser autoplay restrictions and mute preferences. Detailed timing belongs in ANIMATIONS.md.

## 10. Engineering direction

The intended stack is React + Vite + TypeScript, Tailwind CSS, Motion for UI/card transitions, Node.js + Express and Socket.IO for multiplayer. Additional libraries should be introduced only when justified. TECH-STACK.md will define package choices, architecture and conventions.

- Separate pure game rules from rendering, CPU strategy and network transport.
- Use the same rule definitions for offline and online modes where practical.
- In online mode, the server owns shuffle, private hands, turn order, timers, validation and results.
- Send each client only its own private cards and shared public game state; never broadcast full decks or opponents' hands.
- Validate room membership, session identity, card ownership, legal actions and current turn on every request. Prevent replay and duplicate actions.
- Use temporary server-memory rooms for the initial release; no database, account system or Redis requirement unless later justified.
- Suggested hosting: Vercel frontend and Render backend, subject to current plan limits and suitability. Do not assume free infrastructure guarantees uptime or capacity. Server restart may destroy temporary rooms; disclose this and offer a clean recovery path.

## 11. Quality and acceptance targets

| Area | Acceptance target |
|---|---|
| Usability | First-time players can create/join a match without reading a manual; ordinary play requires few taps |
| Layout | No clipped actions, inaccessible cards or overlapping critical controls in tested supported viewports |
| Device coverage | Test representative small and large landscape phones, iOS Safari, Android Chrome, tablets and desktop; include 2–8 seats and large hands |
| Accessibility | Readable contrast, clear focus, keyboard support on desktop, accessible labels and approximately 44 CSS px touch targets where practical |
| Animation | Aim for smooth rendering on typical phones; reduced motion and low-cost effects for weaker devices |
| Reliability | Handle disconnects, duplicate actions, timeouts, refresh and unsupported orientation gracefully |
| Fair play | No unauthorized access to opponents' private hands; legal actions validated server-side |
| Game correctness | Test card conservation, turn order, both challenge outcomes, passing, final-card challenge and rematch |
| Performance | Cache static assets, minimize initial bundle and avoid needless continuous requests; measure real performance before making capacity claims |

Suggested viewport test set: 568×320, 667×375, 740×360, 844×390 and 932×430 CSS pixels, plus tablet and desktop layouts. These are examples, not device guarantees. Test on actual devices in addition to browser emulation.

## 12. Scope boundaries

Not part of V1: public matchmaking, rankings/leaderboards, tournaments, chat or voice chat, accounts, persistent statistics, friends lists, purchases, currency, wagering, advertisements, spectator mode, additional card games, complex 3D graphics or an administrative dashboard. Do not add these as prerequisites for a working Bluff game.

Future expansion may include additional games, public matchmaking and optional profiles after the core product is stable. Keep the architecture modular without building unused systems prematurely.

## 13. Approved decisions and remaining approvals

### 13.1 Approved decisions (2026-11-27)

| Decision | Approved rule |
|---|---|
| Claim rank | Fixed Rank — same rank only within a round; actual cards may differ. |
| Pass and challenge | The next eligible player may challenge the last claim after a pass. |
| After challenge | The pile collector starts the fresh round. |
| Turn timeout | Auto-pass when legal; default timer 30 seconds. |
| Audio | Sound effects ON, background music OFF by default. |
| All-pass | Discard center pile face-down; latest claimant opens a new round. |
| Opening timeout | Automatically play one truthful card. |
| Deck selection | Default 1 deck for 2–4 players, 2 for 5–8; host can override. |
| Play limit | Maximum 4 cards with 1 deck, 8 with 2, capped by hand size. |
| Final claim | Only next eligible player may challenge or pass. |
| Departure | Remove player and discard remaining hand face-down. |
| Insufficient players | End match without winner when fewer than two remain. |

### 13.2 Remaining approvals

- Exact opening-seat/deal selection and truthful timeout card selection method.
- Departure of latest claimant or final responder, host migration and supporting room lifecycle details.
- Deadline boundary handling and final card artwork, typography and back design.

See GAME-RULES.md v1.1. Do not silently invent unresolved behavior.

## 14. Development roadmap and phase gates

1. **Documentation:** Approve project scope, technology direction and rules. Prepare design system, card design, UX, wireframes, responsiveness and animation specifications.
2. **UI foundation:** Build theme, original card assets, adaptive rack, table and reusable controls with mock data.
3. **Interactive UI prototype:** Implement Home, setup, lobby, landscape arena, claims, challenges, results and recovery states; mock interactions only.
4. **UI validation:** Test viewport coverage, card readability, touch behavior, full-screen fallbacks, 2–8 seats, large hands, animations and audio. Obtain approval before backend work.
5. **Offline game engine:** Implement approved rules, tests and CPU strategy; connect UI to real game state and verify offline PWA behavior.
6. **Online multiplayer:** Implement authoritative server, private rooms, invitations, reconnect, timer and rematch behavior.
7. **Production readiness:** Validate security, reliability, device compatibility and measured load; deploy and conduct a small friends-only pilot.

Do not skip approval gates or claim a phase complete without evidence. UI-first does not mean changing agreed rules or embedding multiplayer security logic in client components.

## 15. Documentation map

| Document | Responsibility |
|---|---|
| PROJECT.md | Product purpose, scope and acceptance baseline |
| TECH-STACK.md | Architecture, dependencies and project structure |
| GAME-RULES.md | Approved formal rules and edge cases |
| DESIGN-SYSTEM.md | Visual tokens and component styling |
| CARD-DESIGN.md | Card artwork, typography and fan rack |
| UI-UX.md | Screen interactions, states and user journeys |
| WIREFRAMES.md | Layouts for all target devices and states |
| RESPONSIVE.md | Viewport, orientation and compatibility behavior |
| ANIMATIONS.md | Motion choreography and audio feedback |
| MASTER.md | AI coding agent execution order and approval gates |
| GAME-ENGINE.md | Later: state machine, CPU and rule implementation |
| MULTIPLAYER.md | Later: protocol, rooms and recovery |
| SECURITY.md | Later: validation, privacy and anti-cheat |
| TESTING.md | Later: detailed test cases and evidence |
| DEPLOYMENT.md | Later: hosting configuration and operations |

## 16. Definition of success

Free Arena V1 succeeds when friends can open a link, join a private room, play a complete fair Bluff match and immediately play again, with a convincing mobile-game feel and no unnecessary complexity. The offline mode should provide the same core experience without an internet connection after preparation. A release is not considered ready until the approved game rules, responsive layouts and real multiplayer behavior have been tested.

---

**Project guardrail:** Prioritize clarity, fairness, responsiveness and satisfying card interaction over feature count. Any new feature that compromises those priorities must be deferred or explicitly approved.
