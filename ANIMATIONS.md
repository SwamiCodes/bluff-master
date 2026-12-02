# Free Arena — Animation, Sound & Interaction Experience

> Document: ANIMATIONS.md | Version: 1.0 | Status: Proposed implementation specification; device validation pending

## 1. Experience objective

Free Arena must feel like playing real cards with friends, not operating a website. Make every touch immediate, every card movement understandable and every challenge satisfying. Premium motion is essential, but decorative effects must never slow decisions, obscure cards, compromise privacy or introduce rule complexity. Use the same presentation system in offline CPU and online multiplayer. The difference is the source of authoritative events, not the quality of presentation.

Read PROJECT.md, TECH-STACK.md, GAME-RULES.md, DESIGN-SYSTEM.md, CARD-DESIGN.md, UI-UX.md, WIREFRAMES.md and RESPONSIVE.md. GAME-RULES.md owns legality and outcomes; RESPONSIVE.md owns measured layout; CARD-DESIGN.md owns artwork and hand geometry. This document owns motion and audio choreography. Timing values are proposed engineering targets, not measured results. Do not resolve pending operational rules through animations.

## 2. Technology and motion principles

- Use the existing Motion for React integration (Framer Motion direction), CSS transitions and SVG card assets. No second animation engine, heavy 3D renderer or mandatory WebGL.
- Use transforms (translate, rotate, scale) and opacity for moving objects. Measure geometry once per transition, not every frame. Avoid continuously animating blur, large shadows, width, height, top or left.
- Keep physical movement coherent: source hand/deck → destination; no teleportation during normal play; no exaggerated bounce or unnecessary camera shake.
- Selection is local, immediate and reversible. Committed card movements are driven by accepted engine events only. No artificial network wait for selection.
- Keep controls, ranks, timer and active player readable. Moving cards must not intercept pointer events or cover essential controls.
- Use a bounded transient motion layer above table and hands, below controls and dialogs. Clean up every effect on completion, cancellation, match exit or unmount.
- Prefer one strong effect per event. Gold glow indicates selection or active turn, not every animated element.

## 3. Motion tokens and timing budget

| Token / event | Proposed duration | Choreography |
|---|---:|---|
| Button press | 70–110 ms | Subtle scale to 0.97, restore |
| Card selection / deselection | 100–160 ms | Lift / settle, outline transition |
| Fan reflow | 140–220 ms | Short position and rotation adjustment |
| Dialog enter / exit | 120–200 ms | Opacity and slight scale |
| Countdown | 3 seconds | 3 → 2 → 1, synchronized phase |
| Shuffle | 350–600 ms | Split, interleave, gather |
| Deal | 900–1600 ms total | Stagger or batch in seat order |
| Card play | 180–280 ms | Hand to center pile |
| Pass feedback | 100–180 ms | Small status change; no card movement |
| Challenge focus and flip | 450–750 ms | Focus, reveal latest batch, show result |
| Pile collection | 300–600 ms | Gather and travel to collector |
| All-pass discard | 200–350 ms | Face-down sweep/fade |
| Victory feedback | 500–900 ms | Restrained celebration; non-blocking |
| Reconnect overlay | 120–180 ms | Fade in/out; no stale replay |

Use ease-out for feedback, ease-in-out for travel, and a short critically damped spring or equivalent for fan settling. Suggested cubic-bezier for entry: (0.2, 0.8, 0.2, 1). Avoid overshooting card hit regions. Use a local reduced-motion preference and OS preference; reduced mode replaces travel with short fades or instant state changes, never suppresses information.

## 4. Match entry, shuffle and dealing

### 4.1 Arena entry

Show the same oval emerald table that will be used in gameplay. Attempt fullscreen/landscape on supported local gestures according to RESPONSIVE.md. Remote Start does not confer browser user activation. Use Enter Arena/manual rotation fallback without holding the online match indefinitely. Do not force fullscreen on desktop. Show actual phase and remaining time if the match is already live.

### 4.2 Countdown

Display a centered compact 3–2–1 indicator over the table; keep seat anchors visible. Countdown follows the accepted phase/deadline; do not independently start a second client countdown on delayed packets. Disable game commands while phase is not playable. Optional gentle tick only once per displayed second. Do not replay skipped numbers on reconnect. Countdown duration is proposed; the engine owns actual phase boundaries.

### 4.3 Shuffle

Show one deck or a representative stack for two decks. Split into two packets, move apart slightly, interleave backs, settle into one stack. Use roughly 6–12 proxy cards, not 104 simultaneous DOM animations. Display exact deck count if needed. Audio: one soft shuffle sample. All backs identical. The animation does not shuffle, reveal or determine the real deck order; the engine has already produced the authoritative distribution using its own validated logic.

### 4.4 Distribution

1. Measure center deck, local hand and opponent seat anchors after layout is ready.
2. Deal in accepted distribution order; for large decks group multiple cards visually with short stagger, maintaining correct recipients and total counts.
3. Opponent proxy cards stay face-down. Only authorized local hand faces can appear, preferably as they arrive or at final fan reveal.
4. Local cards settle into the adaptive fan, with rank/suit readability and no clipping. Opponent seats show public counts.
5. Remove deck proxies, show active actor and accepted turn timer. Do not fabricate a first-player selection or change dealing rules.

Use a limited number of simultaneous proxies (initial target 8–12); batch for 52/104 cards. Suggested stagger 25–65 ms, tuned to total duration, not per-card delay multiplied by 104. Audio: soft dealing ticks with a global rate limit. Skip obsolete deal animations after reconnect or tab resume. If the authoritative phase advances sooner than a local effect, reconcile promptly instead of blocking legal play.

## 5. Adaptive fan interaction

- Tap own card: immediate press feedback, then lift approximately 18–24 CSS px on spacious layouts, bounded by reserved responsive lift clearance. Use a thin gold outline and restrained static glow; no continuously pulsing selection.
- Deselect: return to measured fan position without changing the card's identity or selection of other cards. Clear deselects all in a short coordinated transition.
- Use stable physical card instance IDs, including duplicate faces in two-deck mode. Preserve selection through sorting, resizing and swiping.
- Respect 4-card cap (one deck) / 8-card cap (two decks). On cap, retain selection and show concise feedback; no dramatic shake or repeated sound.
- Swipe long hands horizontally without selecting cards accidentally. Use Pointer Events and distinguish tap from scroll/drag using movement threshold; proposed 8 CSS px, refine on devices. Respect keyboard and accessible selection.
- Optional drag-to-play interaction must never bypass claim selection, confirmation or engine validation. Do not submit from ambiguous drags; tap remains the primary interaction. No hover-only affordance.
- Keep the visible rank/suit corner and hit region usable. If overlap becomes excessive, use expanded browsing/scroll fallback; never force 104 cards into one unreadable fan.

## 6. Claim and card play choreography

Opening round: selected cards remain lifted; compact rank dialog enters with a short fade/scale. Show A, 2–10, J, Q, K and selected quantity; player can claim any rank. Confirm submits once. Cancel preserves selection. During an active fixed-rank round, no editable rank picker; show Play N [current rank]. Actual cards may differ from the claim. No truth/bluff hints before challenge.

Online: while submission pending, prevent duplicate commands. Keep hand intact; show subtle pending feedback only when useful. On rejection restore legal selection and show a concise error. Do not play a success sound or animate cards leaving before authoritative acceptance.

On accepted play:

- Capture selected source card rectangles and pile anchor; update authoritative state immediately, with a transient overlay preserving visual continuity.
- Animate selected cards to center over 180–280 ms, stagger lightly; rotate/flip to identical backs before exposing any card to other players. On remote clients use backs from actor seat, never private face data.
- Settle on the pile, play one placement cue, display public claim and exact pile count. Fan reflows to remaining cards. Highlight next actor and authoritative deadline.
- If local player played their final cards, show provisional status, not victory. Final response rules in section 9 apply.

No fake game state in production; fixture-driven preview is allowed during UI-first phase.

## 7. Pass, timeout and all-pass reset

Normal Pass: show a brief public `Passed` status near actor, transfer active turn ring, retain latest claim and pile. Challenge eligibility passes to next eligible player under approved rules. No card movement or reveal.

Normal timeout: show `Time expired · Auto-pass` after accepted automatic action. Opening timeout: show `Time expired · Auto-played 1 [Rank]` and use ordinary play animation with authorized card visibility. Actual forced card selection is an engine policy still pending. Never choose card based on animation or UI timer expiry.

All opponents pass in an ordinary round: accepted discard event retires the center pile face-down, with short sweep/fade; do not reveal or give discarded cards to any player. Latest claimant opens the next round under the approved rule. Rank is unset until an opening play is accepted. Do not reuse all-pass presentation for the final response window.

## 8. Bluff challenge and pile collection

### 8.1 Challenge

Only eligible actor can call Bluff. Once accepted, disable stale action commands; show `Player X challenged Player Y`. Briefly focus the center using a local dim/scale effect, not a full camera movement. Preserve relevant status and accessibility announcements.

### 8.2 Reveal

Move only the latest challenged batch into a readable strip; up to eight cards with two decks. Use compact two-row layout if needed. Flip each from back to face using a short rotateY with perspective or a scaleX swap fallback. Swap to authorized reveal face at midpoint. No flashing. Total focus/flip choreography 450–750 ms; use light stagger, not an extended per-card delay. Only the accepted reveal payload may supply faces; never reveal earlier pile cards or opponent hands.

Show result in text with actor names and claim: `Claim was true` or `Bluff caught`. If all revealed ranks match the locked claim, challenger collects; otherwise claimant collects. A mixed batch with at least one wrong rank is false. Use success/danger accents as supporting information, not sole indicators. Audio: one challenge cue and one short result cue; avoid loud or humiliating effects.

### 8.3 Pile transfer

Gather revealed cards back into a pile representation and transfer all pile cards to the challenge loser (pile collector). Use 4–10 visual proxies for large piles, with exact `+N cards` label. Travel 300–600 ms toward recipient seat or local fan. Reconcile counts and hand layout to authoritative state, never add cards twice. Earlier pile faces remain hidden. Coordinated sequence: `BLUFF CALLED!` -> highlight challenger & claimant -> reveal latest batch -> `TRUE CLAIM!` / `BLUFF CAUGHT!` -> transfer pile to loser -> `NEW ROUND` -> highlight challenge winner as next opener unless the match has ended. Use a short fade/snap on resize or interruption. Pile transfer must not introduce a local-only extra turn delay.

## 9. Final claim and match result (approved Option A)

When a claimant has zero cards after accepted play, display `Final claim — Call Bluff or Pass`. Only the next eligible player gets the response window. Other players observe. No regular Play action for final responder.

| Accepted event | Presentation |
|---|---|
| Final Pass or legal timeout | No reveal; announce confirmed claimant victory |
| Final challenge, claim true | Reveal latest batch; challenger collects pile; claimant wins |
| Final challenge, claim false | Reveal latest batch; claimant collects pile; game continues and challenger (challenge winner) opens |
| Insufficient players termination | Neutral result; no crown or victory sound |

Do not automatically declare winner from hand count, timer animation or disconnect. Final responder removal policy is pending in GAME-RULES.md. Show winner only on authoritative match result. If a legitimate final challenge includes collection, retain the outcome context before transitioning to results, without inventing a new gameplay phase.

Victory: modest crown/trophy, gold accent, optional small confetti burst (bounded count, e.g. 12–20 particles), one short win cue. Results and rematch controls become available as authoritative state permits; animation never prevents exit or rematch. Losing players see actual winner name; no fake scores or hidden cards. No victory animation for neutral termination.

## 10. Turn indicator and temporal fairness

Use the established gold active-seat ring and one readable countdown. Render progress from authoritative deadline with a local monotonic clock mapping; correct drift on snapshots. Do not decrement an independent counter that decides game state. Default turn duration 30 seconds. Use tabular numerals. Suggested urgency at 5 seconds: subtle color/text change and at most one short warning sound per turn; do not flash or loop. Keep the timer running through claim, settings and history overlays. Deadline boundary policy remains an engine decision.

Initial dealing and challenge resolution require explicit authoritative phase boundaries. All clients receive the same legal action window regardless of frame rate, audio state or local animation duration. If an animation conflicts with a new legal action, shorten/cancel the effect and show current state. Do not await every animation completion to start the next server turn.

## 11. Sound and tactile feedback

Use one Howler-based service with versioned local compressed assets. Sound effects ON and background music OFF by default (approved). Persist local preference and provide accessible mute/settings controls. Audio unlock must follow browser gesture policies; silent mode remains fully usable. Optional vibration only on supported devices, with user control; do not depend on iOS support or vibrate on every action.

| Cue | Trigger | Initial mixing direction |
|---|---|---|
| UI tap | Accepted local interaction | Very soft, optional |
| Card selection | Local select/deselect | Short paper tick |
| Shuffle | Accepted deal preparation | Natural card rustle |
| Deal | Accepted distribution presentation | Soft staggered ticks |
| Play | Accepted card placement | Crisp felt/card tap |
| Pass | Accepted pass | Subtle click or silence |
| Challenge | Accepted challenge | Brief tension accent |
| Reveal/result | Authorized outcome | Short flip/result sound |
| Pile collection/discard | Accepted transfer/reset | Paper sweep |
| Turn warning | One per eligible local turn | Quiet alert |
| Win | Confirmed winner/result | Short celebration |
| Music | User opts in | Low-volume loop, optional |

Proposed gain defaults: master 0.75, effects 0.65, music 0.20; tune using normalized source assets, never force loud playback. Limit simultaneous sounds to about 3–4; rate-limit deal ticks and coalesce bursts. Use original/properly licensed assets; record provenance in manifest. No external audio URLs required during gameplay. Cache assets with PWA shell after initial successful load. Handle missing/blocked audio gracefully; no retry storm. Stop/duck music on hide or exit, do not replay past events on resume. Mute immediately stops relevant channels. Audio timing follows visual event markers, not authoritative command scheduling.

## 12. Presentation architecture

Suggested modules (adapt to existing repository; do not duplicate):

```text
src/game/presentation/
  motionTokens.ts
  presentationEvents.ts
  animationCoordinator.ts
  useArenaAnchors.ts
  useReducedMotion.ts
  MotionLayer.tsx
  CardTravel.tsx
  ChallengeReveal.tsx
  audioService.ts
  assetManifest.ts
```

Use the shared sanitized view contract, never entire private server state. Proposed event envelope: matchId, eventId, sequence/stateVersion, type, actor/recipient IDs, public counts/claim, authorized visible batch if applicable, accepted phase and timing metadata. Own card IDs may be supplied only to the authorized client. Back proxies do not need face data. Validate event ordering and match identity; do not rely on presentation IDs for server authorization.

Suggested event vocabulary: MATCH_STARTED, DEAL_ACCEPTED, TURN_CHANGED, PLAY_ACCEPTED, PASS_ACCEPTED, AUTO_ACTION_ACCEPTED, CHALLENGE_ACCEPTED, REVEAL_RESOLVED, PILE_TRANSFERRED, PILE_DISCARDED, MATCH_ENDED, SNAPSHOT_RESTORED. These names are illustrative; map to actual engine protocol rather than invent parallel truth. CPU and online adapters emit equivalent sanitized events.

Coordinator behavior:

1. Receive accepted event or snapshot; reject stale match/version events; deduplicate by match/event identity.
2. Capture necessary previous geometry and authorized visual descriptors.
3. Apply/reconcile canonical view immediately; derive legal controls from it.
4. Schedule bounded transient effect with cancellation token; never mutate engine state from completion callback.
5. If new state invalidates effect, cancel/snap to latest view. Clean up proxies, sound and timers. Do not queue outdated actions indefinitely.

Use local selection feedback outside the network event queue. Avoid shared global animation state that causes whole-arena rerenders on every frame. Maintain stable React keys and geometry anchors; disable animation of initial hydrated snapshot unless explicitly presenting a live new match event.

## 13. Responsive, lifecycle and recovery behavior

On orientation change, viewport resize, browser chrome change or safe-area update: cancel/rebase active travel paths, remeasure destination anchors, preserve selection and authoritative state. Never leave orphan cards at old coordinates. Ensure selected lift, popup and final reveal remain inside safe viewport. Both landscape directions must work. Respect reduced motion and no-fullscreen fallback. No DOM rotation trick.

On socket disconnect: stop submitting actions, show recovery overlay and actual reconnect grace (30 seconds), not a fabricated server countdown. Keep local visuals non-authoritative; restore personalized snapshot on reconnect. Cancel stale transitions and suppress past sounds. Do not pause other players. On confirmed removal discard remaining hand face-down, with no private faces exposed; if fewer than two players remain show neutral termination. Pending departure policies remain pending.

On backgrounding, suspend unnecessary effects and audio; on foreground, derive current phase and timer from latest accepted state and request recovery as appropriate. Never replay accumulated dealing/challenge sequences. Offline CPU must remain independent of online connectivity after required assets are cached; local pause/resume policies must follow approved engine design, not silently change gameplay. Release app-owned fullscreen/orientation/wake lock on real arena exit and remove listeners, animation frames and audio handles. React StrictMode must not duplicate cues.

## 14. Performance and accessibility

- Target 60 FPS on representative phones and visible selection feedback within 100 ms; measure frame pacing and input-to-paint on real devices. At 60 Hz frame budget is about 16.7 ms; avoid long main-thread tasks.
- Use a single motion layer, stable SVG paths and bounded proxies. Batch animations for 104-card stress cases. Avoid many simultaneous will-change layers; release compositor hints after use.
- On weaker devices first reduce decorative particles, glow, proxy counts and stagger density; preserve card readability, immediate interaction, outcome and legal controls. Reduced effects must not change game rules.
- Cache locally hosted card art, fonts and audio; preload critical assets, defer optional music. Profile decoded audio and SVG memory as well as bundle size.
- Honor OS reduced motion and explicit local preference. Avoid rapid flashing; supply text result and turn status, accessible card labels, focus management, keyboard actions and no timer tick announcements on every second. Audio-off users must receive all information visually.

## 15. UI-first implementation order

1. Build motion tokens, shared event fixtures and audio service interface; no server implementation yet.
2. Implement selection, fan reflow, claim popup and press feedback; verify on compact landscape.
3. Add shuffle and deal preview with 2–8 seats and one/two decks.
4. Add accepted play, pass, timeout and all-pass fixtures.
5. Add true/false challenge reveal, large pile transfer, final response and results.
6. Add licensed local sounds and settings; verify blocked audio, mute and reduced motion.
7. Add rotation, resize, reconnect and interruption fixtures. Test both landscape directions and long hands.
8. Obtain UI approval before real engine/network implementation. Later wire same coordinator to accepted CPU/server events and run integration tests. No mock actions in production.

## 16. Acceptance and QA matrix

| Scenario | Required outcome |
|---|---|
| Rapid taps and deselects | Immediate feedback; correct stable selected IDs |
| Select ninth card with two decks | Cap feedback; no invalid submission |
| Swipe 52/104-card hand | All cards reachable; no accidental taps |
| Sort selected duplicates | Correct physical cards remain selected |
| Deal 52/104 across 2–8 seats | Exact totals; opponents face-down; bounded effects |
| Opening claim / locked round | Correct popup only when opening; no editable active rank |
| Delayed / rejected play | No fake committed movement or success sound |
| Duplicate event / snapshot | No repeated move, sound or count mutation |
| True and mixed false challenge | Latest batch only; correct result/collector |
| Eight-card reveal | All authorized faces readable in landscape |
| Large pile collection | Exact count; no clipped or orphan cards |
| Normal pass / all-pass | Eligibility transferred / discard face-down |
| Opening / ordinary timeout | Correct accepted auto-action, timer never reset by UI |
| Final Pass / true / false | Approved Option A; no premature victory |
| Rotate while cards moving | Valid state and geometry restored |
| Reconnect during reveal | Latest view restored; no old sound or hidden faces |
| Background tab / wake | No stale queue; current deadline/status |
| Reduced motion / mute | Same gameplay and outcomes, no forced sound |
| Only one player remains | Neutral result; no victory effect |
| Exit/rematch | Old callbacks cannot affect new match |

Test 480x270 stress, 568x320, 640x360, 667x375, 740x360, 844x390, 932x430, tablet and desktop; real Android Chrome and iPhone Safari required. Use Vitest for event deduplication, phase reconciliation and coordinator cancellation; Playwright for fixture flows and multiplayer integration later. Profile actual phones for animation smoothness, long tasks, audio overlap, memory and touch accuracy. Record device, browser, viewport, build, scenario and observed results; do not claim universal compatibility or FPS before measurement.

## 17. Definition of done

- [ ] Realistic shuffle, dealing, fan selection, placement, challenge flip, pile transfer and discard are present.
- [ ] Offline and online use identical presentation components and sound mapping.
- [ ] No animation decides legality, winner, timeout or card ownership.
- [ ] Fixed-rank rules, next-only final challenge, approved pass/reset behavior and privacy preserved.
- [ ] Local interactions feel immediate; network rejection and reconnect are honest and recoverable.
- [ ] Responsive motion verified across target devices, both landscape directions and large hands.
- [ ] Licensed original assets, audio ON/music OFF defaults, mute and reduced motion verified.
- [ ] No stale effect, duplicate sound, clipping, invisible touch targets or unbounded queue.
- [ ] Test evidence and known limitations documented before implementation is called complete.

Open decisions: exact sound assets, final easing and timing tuning, device-tier thresholds and unresolved engine policies listed in GAME-RULES.md. These are not newly approved gameplay rules. Existing eight documents remain unchanged. Next: MASTER.md, which coordinates UI-first milestones and approval gates.
