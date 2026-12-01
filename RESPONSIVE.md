# Free Arena — RESPONSIVE.md

**Version:** 1.0 | **Status:** Implementation specification; device validation pending

**Priority:** Mobile landscape gameplay first; no compromise on card readability, touch accuracy, fairness or the physical card-game feel.

## 1. Purpose and companion documents

This document defines responsive layout, platform integration and acceptance gates for Free Arena's Bluff game. It complements PROJECT.md, TECH-STACK.md, GAME-RULES.md, DESIGN-SYSTEM.md, CARD-DESIGN.md, UI-UX.md and WIREFRAMES.md. Game rules remain authoritative in GAME-RULES.md; this file must never change turn order, legal actions, timers or privacy. Design and geometry values below are initial engineering proposals, not measured device results. Use actual device measurements to refine them before approval.

One shared React/TypeScript DOM + SVG arena serves CPU and online multiplayer. Use Tailwind/CSS variables, Grid/Flexbox, ResizeObserver and existing Motion integration. No separate mobile game engine, new heavy rendering library or fixed desktop canvas scaled to phone size.

## 2. Platform and orientation contract

| Screen family | Phone portrait | Phone landscape | Tablet / desktop |
|---|---|---|---|
| Splash, home, CPU setup, create/join, lobby | Fully usable; preferred | Fully usable | Centered adaptive layout |
| Countdown, shuffle, deal, gameplay | Rotate / enter-arena guidance | Primary immersive layout | Horizontal arena; no forced fullscreen |
| Claim, challenge, collection, results | Rotate guidance or recovery overlay | Same arena and state | Same components |
| Settings, history, exit, reconnect | Adaptive bounded overlay | Adaptive bounded overlay | Adaptive bounded overlay |

Landscape means both left and right rotations. Home is portrait-friendly, not forcibly locked. Actual arena is landscape-first and fullscreen where supported. Preserve a usable landscape browser mode when fullscreen or orientation lock is refused. Do not rotate the DOM by 90 degrees, fake browser fullscreen or claim that all iPhones support automatic lock.

### Arena entry lifecycle

1. CPU Start or local host Start/Enter Arena gesture initiates a best-effort fullscreen request when supported; invoke directly from the gesture, not after unrelated asynchronous network work. Network start must not depend on permission success.
2. Once fullscreen succeeds, attempt landscape orientation lock if exposed. Handle rejected promises and missing methods independently. A successful fullscreen request does not imply orientation lock succeeded.
3. Non-host remote Start events show a local Enter Arena action if a gesture is necessary. A remote socket event cannot create browser user activation. Lobby may offer a voluntary prepare/enter action, without introducing an unapproved readiness rule.
4. If already landscape, render the arena even without fullscreen. If portrait, show a compact rotate-device panel, Enter Fullscreen/Retry when applicable, and an exit/recovery action. Avoid endless auto-retries. Display remaining turn time if a live match is already running.
5. On resize, orientation change or accidental fullscreen exit, retain the match, local selection and latest authoritative snapshot. Offer re-entry on a fresh tap; never leave the match automatically.
6. On actual return to lobby/home, release only app-owned fullscreen, orientation lock and wake lock, remove listeners and reset arena layout state. Do not force portrait or exit unrelated browser fullscreen.

Use feature detection rather than user-agent assumptions. iOS Safari, Android browsers, standalone PWA and in-app browsers may differ. Do not promise unsupported features. HTTPS is required for production PWA and applicable secure-context APIs. Screen wake lock is optional: request while active/visible when supported, handle release, reacquire on visibility return when appropriate, release on exit. Vibration and audio are optional capabilities, not gameplay dependencies. Audio starts only after a valid gesture if required by browser.

## 3. Viewport and safe-area foundation

Use CSS pixels, never raw device pixels or device model names as layout thresholds. Include `width=device-width, initial-scale=1, viewport-fit=cover` in viewport metadata; do not disable zoom globally. Layout dimensions come from the actual arena content box, after safe insets and browser chrome. Use `100dvh` with `100vh` fallback; normal setup pages may scroll, gameplay page may not. Avoid subtracting safe-area insets twice.

```css
.arena-shell {
  box-sizing: border-box;
  inline-size: 100%;
  block-size: 100vh;
  block-size: 100dvh;
  padding-top: max(4px, env(safe-area-inset-top, 0px));
  padding-right: max(4px, env(safe-area-inset-right, 0px));
  padding-bottom: max(4px, env(safe-area-inset-bottom, 0px));
  padding-left: max(4px, env(safe-area-inset-left, 0px));
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  isolation: isolate;
}
.arena-shell > * { min-width: 0; min-height: 0; }
.hand-scroll { overflow-x: auto; overscroll-behavior-x: contain; touch-action: pan-x; }
.arena-overlay { max-block-size: 100%; overflow: auto; }
```

This is illustrative foundation CSS, not a complete layout. Manage body scroll only during arena mount and restore prior styles on exit. Keep local scroll regions keyboard- and touch-accessible. Use visualViewport resize/scroll signals where useful for browser chrome and keyboard, with fallback to window resize and container measurements. Do not use visualViewport scale changes to counteract intentional user zoom. Use logical sizes where helpful but test physical safe insets after rotation. Avoid interaction targets directly against system gesture edges. Handle foldable window resizing; use segmented viewport information only where supported and necessary, otherwise keep critical controls within a contiguous usable region.

## 4. Adaptive layout solver

Measure safe content width W and height H. Establish zones in this order:

- Top utility strip: small exit button, history/settings if space permits, room/connection or offline context; no traditional navbar.
- Bottom interaction band: hand, selected lift, scroll cue, selected/total count, sort/clear and contextual actions.
- Remaining table/seat region: oval felt, opponent seat groups, center pile and latest claim, locked rank, active player/timer.

Use a single grid with measured variants. Standard landscape uses hand and right action tray within bottom band. Compact variants move optional utilities into a small accessible overflow control, compact player art, and choose an inline or two-row action arrangement when a vertical stack cannot fit. Keep exit discoverable and action order predictable. Table felt may extend decoratively beneath empty space but interactive card/control regions cannot overlap.

| Initial range (safe CSS dimensions) | Proposed layout strategy |
|---|---|
| H < 300 or W < 560 in landscape | Extreme compact: prioritize touch targets, one-line status, compact seats, flatter locally scrolling hand, optional expanded hand browser |
| H 300–359 | Compact landscape: reduced decorative felt, compact seats and measured actions |
| H 360–449 | Standard landscape: natural fan, horizontal oval, side action tray when it fits |
| H >= 450 with W >= 800 | Spacious arena: larger cards/avatars within caps, more comfortable spacing |
| Large desktop window | Bounded centered arena, keyboard/mouse support, no unlimited scaling |

These thresholds are hints, not exclusive breakpoints. Select variant by actual component fit; a wide but short phone still uses compact rules. Start with top strip 36–44px, hand band 108–146px, side action tray 108–144px, gaps 8–12px as in WIREFRAMES.md. Account for touch areas and rotated card bounds; increase or reflow instead of blindly retaining these dimensions. Use `clamp()` for visual sizing, not for shrinking essential text or controls into illegibility. Primary interactive buttons target at least 44×44 CSS px; icons may be smaller within their hit areas. Avoid relying on color alone. If critical controls cannot fit, provide a usable recovery/expanded interaction layout or explicitly mark the viewport unsupported; do not claim universal compatibility.

### Fit algorithm (implementation sketch)

```ts
// Pure geometry; not game state. Run on size/seat/hand changes, not each timer tick.
const safe = measureArenaContentBox();
const candidates = buildLayoutCandidates(safe, playerCount, handCount, legalActions);
const layout = candidates.find(c => fitsMeasuredBounds(c, safe)
  && keepsCriticalRegionsDisjoint(c)
  && hasUsableActionTargets(c)
  && hasReachableCardIndices(c));
// If no candidate fits, use explicit compact/expanded-hand recovery.
```

Batch measurement with requestAnimationFrame where necessary; update only when dimensions meaningfully change, avoid ResizeObserver feedback loops. Reflow must never regenerate card IDs, change rules, issue play commands or reset turn timers. Keep animation anchors in the same coordinate system; remeasure after layout shifts. During rotation/resize, finish or cancel decorative transitions and settle into authoritative state rather than replaying stale actions.

## 5. 2–8 player seating

Local player is always bottom-center, opponents retain cyclic order from left around top to right, matching WIREFRAMES.md. Normalize anchors relative to measured seat zone, not whole screen.

| Total players | Opponent anchors (x,y), normalized |
|---|---|
| 2 | (.50,.10) |
| 3 | (.23,.23), (.77,.23) |
| 4 | (.08,.50), (.50,.10), (.92,.50) |
| 5 | (.08,.50), (.32,.10), (.68,.10), (.92,.50) |
| 6 | (.08,.55), (.25,.13), (.50,.08), (.75,.13), (.92,.55) |
| 7 | (.08,.65), (.20,.24), (.40,.08), (.65,.08), (.84,.24), (.92,.65) |
| 8 | (.08,.72), (.13,.34), (.32,.10), (.50,.06), (.68,.10), (.87,.34), (.92,.72) |

Measure each seat group (avatar, name, card count, turn/disconnect indicator). Clamp within safe region and check pairwise overlap and collisions with pile, status, rack lift and controls. Compact avatars and truncate nicknames with accessible full names before sacrificing count or active status. Move anchors along perimeter without crossing order. Active player highlight never shifts positions. Reconnection preserves seat identity; departure follows approved rules. Opponent faces never appear except legally revealed last claim. Do not add unnecessary individual card-back piles if count and compact back icon communicate the same information.

## 6. Adaptive curved fan card rack

Use original 5:7 SVG assets, custom jumbo indices and royal artwork from CARD-DESIGN.md. Render normal ivory faces, deep black/red suits and selected gold outline + lift. Reserve a dedicated rack viewport and enough vertical headroom for selected cards. No card may overlap essential actions or get clipped at notch/home indicator.

Initial tuning: card width 48–76 CSS px on typical landscape phones; height = width × 7/5; arc depth 8–24px; rotation maximum 10–22 degrees for medium hands; selected lift 12–24px. These values may change by measured height, rotation bounds and readability; do not force them where they cannot fit. Single card upright centered. Larger hands flatten before reducing rank size.

```ts
const t = n <= 1 ? 0 : 2 * i / (n - 1) - 1;
const angle = t * maxAngle;
const y = arcDepth * t * t - (selected ? lift : 0);
const x = i * spacing;
// n=0: no fan; show waiting/final state, not a blank actionable hand.
```

Compute transformed bounding boxes of all visible cards using lower-center rotation origin, including shadows/lift reserve. Center the resulting union in the rack when it fits; otherwise create local horizontal scroll content with start/end padding. Nominal spacing for n>1 is min(cardWidth + gap, (rackWidth - cardWidth)/(n-1)); enforce a measured exposed-index floor based on glyph `10`, suit width, padding and rotation. If floor cannot fit, scroll rather than compress below it. Do not require all 104 cards to be simultaneously visible. Keep scroll cue, total count and selected count available.

| Hand size | Behavior |
|---|---|
| 0–1 | Empty/final state or single centered card |
| 2–5 | Wide fan, modest rotation |
| 6–13 | Natural curved overlap |
| 14–26 | Flatter fan; scroll if needed |
| 27–52 | Compact scrollable fan |
| 53–104 | Long local scroll; expanded browsing/focus option |

Use stable unique instance IDs including duplicate deck copies. Sort by rank/suit locally, preserve selected IDs and reachable focus. Do not use index as identity. Preserve scroll anchor when possible after sort/resize/collection; reveal newly selected/focused card when necessary. Never silently deselect valid cards during rotation. Cap selections at approved deck limit (4 or 8). Clear selection explicitly. Disable pending duplicate submission. Virtualize only after profiling; preserve selected/focused cards and accessibility.

### Touch and gesture contract

Tap toggles a visible card; lifted card has clear outline, not glow alone. Swipe scroll must never toggle or submit a card accidentally. Pointer down records card ID and start position; cancel tap when motion exceeds a proposed 8–12 CSS px threshold or pointercancel fires. Do not capture horizontal scrolling prematurely; optional drag should require deliberate gesture and have tap alternative. Respect browser system gestures. Hit testing matches visible z-order; do not overlay invisible targets on neighbors. Overlap may yield narrow strips; do not pretend each strip provides a 44px target. Offer a clear expanded hand mode (flat, locally scrollable cards with full targets) for precise selection, large hands and accessibility. It must preserve same IDs, selected count, legal actions and timer and not pause online turns. This is a proposed usability fallback, not a new game mode.

## 7. Controls, overlays and gameplay continuity

Use GAME-RULES.md action matrix. Opening: select cards and choose rank in compact popup; 13 ranks, proposed 7+6 grid, quantity derived from selected cards. Active round: rank locked and direct play, no unnecessary claim popup. Challenge and Pass only where legal. Final response Option A: only next eligible player sees Call Bluff / Pass; no Play. Waiting, animation, disconnected and terminal states cannot send gameplay actions. Preserve public timer, actor, latest claim, current rank, pile and counts across layout changes. Timer is authoritative, not tied to CSS animation or browser visibility.

On short landscape screens, popup max dimensions fit safe area, with scrollable content and reachable confirmation/close. Prefer compact grid but adapt column count if 44px targets cannot fit; no tiny buttons. History/settings/exit/reconnect overlays use bounded panels, no full-page scrolling. Provide focus trapping for modal interactions, Escape/back where appropriate, return focus, meaningful labels and clear close. If a timer expires while claim modal is open, reconcile against current engine state and close stale UI; no late submission. Online match never pauses for local orientation, modal, reduced motion or browser background. Offline follows approved rule/engine behavior, not an invented pause policy.

## 8. Portrait setup, tablet and desktop

Portrait screens use fluid width with a centered content max width (proposed 420–520px for single-column forms) and normal vertical scroll. Inputs remain visible above keyboard; preserve nickname/code on resize, use appropriate input mode, paste support and accessible validation. Keep primary action reachable without sticky footer covering form. Landscape setup may use two columns only when content fits. Lobby player list scrolls locally if needed; room code and host action remain reachable. QR overlay fits viewport and retains Copy fallback.

Tablet uses same horizontal arena with more generous spacing, not enlarged phone controls without limit. Desktop supports narrow resized windows, keyboard selection/activation, visible focus, mouse hover as optional enhancement, no hover-only actions. Touch laptop/tablet hybrids detect pointer capability rather than assuming by width. At browser zoom or increased text size, reflow controls and allow bounded local scrolling; never disable accessibility zoom. Orientation prompt must not trap desktop users.

## 9. Performance without sacrificing experience

Maintain TECH-STACK.md targets: visible touch feedback <=100ms, aim 60fps on representative 60Hz phones, initial JS <=250 KiB gzip target, initial interaction <=3s on representative mid-range Fast 4G, healthy warm-server command feedback p95 <=250ms target. These are budgets, not guaranteed measurements. Use CSS transforms/opacity, shared SVG assets, narrow Zustand subscriptions, stable components and no global frame-by-frame React updates. Avoid heavy permanent blur, filters, huge felt textures and per-card shadow animations. Keep rank/face sharp at different DPRs. Resize should not fetch new assets or restart a match. Reduced-motion retains meaningful reveal/result and card feedback. Prefer measured adaptation of decorative particles/shadows over reducing card readability. Audio effects ON, music OFF by default; respect mute and browser gesture policy. Offline PWA caches required local assets; test after initial successful cache, not just online emulation.

## 10. Test matrix and required scenarios

CSS viewport fixtures, not device guarantees. Test both orientations of setup; arena both landscape directions. Include safe-area simulation and real-device testing.

| Fixture | Primary focus |
|---|---|
| 480×270 (stress) | Extreme compact recovery, no inaccessible exit/actions |
| 568×320 | Small phone, 8 seats, 13+ cards |
| 640×360 | Compact Android-like layout |
| 667×375 | Small landscape / browser chrome |
| 740×360 | Standard landscape, side tray |
| 844×390 | Notch and both landscape directions |
| 932×430 | Wide phone, fan sizing |
| 1024×768 / 1180×820 | Tablet landscape |
| 1280×720 / 1440×900 / 1920×1080 | Desktop bounds, resizing and keyboard |
| 320×568 / 390×844 / 768×1024 | Portrait setup, keyboard, rotation recovery |

For every primary landscape fixture test 2–8 seats and hands 0,1,5,7,13,26,52,104; selection at 4/8 cap; first/middle/last cards; `10` indices and duplicate copies; sort/clear/swipe; opening popup, locked rank play, normal pass/challenge, final response, timeout, reveal, collection, discard, results, reconnect and insufficient-player end. Run automated geometry matrix with deterministic mock data, then interaction tests using Playwright. For every candidate layout assert critical interactive bounds inside safe content, no pairwise critical collisions (intentional fan overlap excluded), no document overflow, all legal actions reachable and no illegal action accepted. Test card hit behavior separately via taps at visible indices; screenshot comparison alone is insufficient.

Real device minimum coverage: low/mid-range Android Chrome, modern Android with cutout, iPhone Safari with notch, iPhone with smaller viewport if available, tablet, desktop Chromium and Safari/Firefox where supported. Also installed PWA, browser mode, permission denial, browser bar shown/hidden, fullscreen exit, manual rotate, keyboard on setup, font/zoom changes, background/foreground, network drop during rotate, reconnect while modal open. Emulation does not prove native fullscreen, safe areas, audio, touch accuracy or wake lock. If physical hardware unavailable, record as untested rather than pass.

## 11. Acceptance gates and handoff

- [ ] All primary landscape fixtures fit without document scrolling or critical overlap; extreme stress has explicit usable recovery.
- [ ] 2–8 seats preserve cyclic order; names/counts/timer readable, local hand bottom-center.
- [ ] Every card reachable for 0–104 hand fixtures; selected lift and rotated bounds visible; swipe never triggers play.
- [ ] Opening rank selector reachable; active rank locked; final Option A exposes only legal response.
- [ ] Safe areas correct on both rotations; exit/settings/history accessible; keyboard and zoom tested.
- [ ] Fullscreen supported/denied/manual browser fallback tested; accidental exit does not leave match.
- [ ] Resize and rotation preserve state, selected IDs and authoritative timer; no stale commands.
- [ ] Offline and online use same arena and visual states; offline cached assets work without network.
- [ ] Performance traces recorded on representative phones; no unsupported universal claims.
- [ ] Accessibility checks include focus, labels, non-color states, expanded hand and reduced motion.
- [ ] Real-device evidence recorded before compatibility sign-off.

Build order: viewport/orientation shell → layout solver → seating → fan rack → contextual actions and overlays → mock state/resize testing → motion integration → physical-device validation → user approval before backend work. Use existing documents for game behavior. Report fixture, browser/device, safe-area dimensions, mode, seats, hand size, expected vs actual, screenshot/trace and remediation. Do not mark tests passed without execution. No implementation or tests are claimed by this document. Exact geometry, compact thresholds and expanded hand UI are proposed engineering details; tune with evidence. Outstanding game lifecycle decisions remain in GAME-RULES.md.
