# Free Arena — Structural Wireframes

> Version 1.0 | UI-first prototype specification | 27 November 2026
> Companion files: PROJECT.md, TECH-STACK.md, GAME-RULES.md, DESIGN-SYSTEM.md, CARD-DESIGN.md, UI-UX.md.

## 1. Purpose and authority

Build a premium, realistic card-table experience with simple interactions. These text wireframes define placement and hierarchy, not final artwork or fixed pixel canvases. Use the same arena for offline CPU and online friends. GAME-RULES.md governs legal actions; UI-UX.md governs screen behavior; DESIGN-SYSTEM.md and CARD-DESIGN.md govern visual tokens and assets. Do not add new features or resolve pending engine policies from sample layouts. All names, counts and codes below are illustrative fixtures. No backend implementation until UI approval.

Legend: `[ ]` = control, `(P2)` = player seat, `////` = face-down card/pile, `^` = lifted selected card, `*` = active turn. Only legal controls are interactive. All UI copy is English. Setup screens are portrait-friendly; game entry through results is landscape-first. No gameplay navbar, sidebar or footer.

## 2. Navigation map

```text
Splash -> Home -> CPU Setup --------------------+
             |                                  |
             +-> Friends -> Create/Join -> Lobby +-> Enter Arena
Invite link ---------------------> Join --------+       |
                                                   Countdown
                                                       |
                                                     Deal
                                                       |
                 Settings / History <------------> Arena
                                                       |
                                       Claim / Reveal / Collection
                                                       |
                                                     Result
                                              Replay / Lobby / Home
```

Reconnect and exit are overlays on the current session, not new matches. Browser rotation, refresh and back must not duplicate sessions. Opening a dialog never resets the turn deadline.

## 3. Entry and setup wireframes (01–07)

### 01 — Splash / Loading

```text
+----------------------------+
|                            |
|          [Brand]           |
|         FREE ARENA         |
|                            |
|       Preparing game       |
|       [========== ]        |
|                            |
+----------------------------+
```

Use measurable progress or an indeterminate indicator, never fake percentages or forced delay. Error variant: `Unable to load game` / `[Retry]`. Offline cache not ready: explain first connection requirement. Online server outage must not block cached CPU play.

### 02 — Home

```text
+----------------------------+
| FREE ARENA        [Gear]   |
|                            |
|       [Card artwork]       |
|           BLUFF            |
|                            |
| +------------------------+ |
| | Play with Friends    > | |
| | Private / 2–8 players  | |
| +------------------------+ |
| +------------------------+ |
| | Play vs CPU          > | |
| | Offline practice       | |
| +------------------------+ |
|       [How to Play]        |
+----------------------------+
```

Wide desktop: two mode tiles side by side, centered bounded content. No login, public rooms, coins, ads or leaderboard. CPU availability independent of server connectivity.

### 03 — CPU Setup

```text
+----------------------------+
| [Back] Practice Match      |
| Your nickname              |
| [________________________] |
| Total players              |
| [2]   [3]   [4]            |
| 1 human + 3 CPUs           |
| Difficulty                 |
| [Easy] [Medium] [Hard]     |
| Deck                       |
| [1 / 52] [2 / 104]         |
|        [Start Game]        |
+----------------------------+
```

Example shows four players; description updates. Medium is proposed default, one deck default with override. Keep inputs on validation failure; prevent duplicate starts. Direct Start gesture attempts landscape/fullscreen.

### 04 — Multiplayer Entry

```text
+----------------------------+
| [Back] Play with Friends   |
|                            |
| [Create Room             >]|
|  Host a private game       |
|                            |
| [Join Room               >]|
|  Enter invitation code     |
|                            |
| Connecting... / [Retry]    |
+----------------------------+
```

Connection label reflects actual status; mock fixtures explicitly labeled in development. No public matchmaking. On failure retain navigation and CPU access.

### 05 — Create Room

```text
+----------------------------+
| [Back] Create Room         |
| Nickname                   |
| [________________________] |
| Maximum players            |
| [2][3][4][5][6][7][8]       |
| Deck                       |
| [1 Deck] [2 Decks]         |
| 30 seconds per turn        |
| Private room               |
|        [Create Room]       |
| [Inline error if needed]   |
+----------------------------+
```

One deck default for 2–4 actual players; two for 5–8. Preserve explicit host override and confirm recommendation in lobby. No unapproved turn-duration picker. Enter lobby only after accepted creation.

### 06 — Join Room

```text
+----------------------------+
| [Back] Join Room           |
| Enter room code            |
| [ A 7 K 2 9 X ]            |
| Nickname                   |
| [________________________] |
| [Inline validation]        |
|         [Join Room]        |
| Optional: [Scan QR]        |
+----------------------------+
```

One accessible code input with paste and invite prefill. QR opens invitation URL via phone camera; in-app scanner optional. Full, expired, invalid and unavailable variants retain input. Already-started handling depends on pending mid-match join policy.

### 07 — Waiting Lobby

```text
+--------------------------------+
| Waiting Lobby           [Exit] |
| ROOM CODE                      |
|          A7K29X                |
| [Copy]    [Share]    [QR]      |
| Players 4 / 8                  |
| [You / Host]   [Alex / Ready]  |
| [Dev / Ready]  [Sam / Waiting] |
| [Empty seat]   [Empty seat]    |
| [Empty seat]   [Empty seat]    |
| Deck: [1] [2]   Turn: 30s     |
|         [Start Game]           |
| Minimum 2 players              |
+--------------------------------+
```

Host sees settings and Start; others see waiting or readiness according to approved lifecycle policy. Ready states are illustrative, not an all-ready requirement. QR overlay: code, scannable invite URL, Copy and Close; share fallback copy. Room presence is separate from device fullscreen readiness. Host migration remains pending.

## 4. Arena entry and dealing (08–09)

### 08 — Enter Arena / Countdown

```text
+--------------------------------------------------------------+
| Room A7K29X                                            [Exit] |
|                  .----------------------.                    |
|    (P2)         /       (P3)              \         (P4)     |
|                |          GET READY        |                  |
|                |              3            |                  |
|                 \________________________/                   |
|                          (You)                               |
+--------------------------------------------------------------+
```

Proposed 3–2–1 visual countdown follows accepted session phase. No legal play controls. For blocked fullscreen/portrait show `Rotate your device` plus `[Enter Fullscreen]` and landscape browser fallback. User gesture required when browser requires it; remote Start cannot guarantee rotation. Never indefinitely stall online match for local permission. Tell player if game timer is running. Desktop does not force fullscreen.

### 09 — Shuffle and Deal storyboard

```text
A: SHUFFLE                 B: DEAL                       C: READY
       P3                        P3                           P3 13
 P2  [////]  P4             P2 <- deck -> P4            P2 13      P4 13
     shuffle                      |                         empty pile
       You                        v                        YOUR TURN
                                 You                       [fan hand]
```

Same table and seat anchors throughout. Animate accepted distribution round-robin or staggered groups for large decks. Counts must be exact; only local faces appear. Transition when authoritative phase allows; skip obsolete animation after reconnect. Reduced motion shows concise deal summary. First-player selection remains pending in game rules.

## 5. Main Game Arena (10)

### Standard phone landscape — 740 × 360 CSS px reference

```text
+------------------------------------------------------------------------+
| Room A7K29X  Connected                          [History][Gear][Exit] |
|                           (P3) 8 cards                                 |
|              .----------------------------------------.                |
|  (P2) 10    /                                          \   (P4) 11    |
|            |                [////]                      |              |
|            |              Pile: 14 cards                |              |
|            |         P2 claimed 2 Kings                 |              |
|             \         Current rank: King              /               |
|              '--------- YOUR TURN * 24s -------------'                |
|                         [timer progress]                               |
|  You / 13     /3/6/4/5/9/Q/2/3/5/8/^K/A/^K\     [Play 2 Kings]        |
|  2 selected         ADAPTIVE CURVED FAN           [Call Bluff]         |
|  [Sort][Clear]                                    [Pass]               |
+------------------------------------------------------------------------+
```

Keep private hand corners readable; local identity never overlaps rank indices. Last claim includes actor, quantity and rank; current rank and pile count remain distinct even if text is combined. Active actor has gold ring and textual status, not color alone. Use no duplicated competing timers. Bottom-right action tray and lower-left utilities are proposed placements; move utilities to a compact control on narrow screens if needed. Keep tray stable across legal states. No fake data in production. Opponent hands are counts/identical backs only.

### Small landscape — 568 × 320 CSS px reference

```text
+--------------------------------------------------------+
| A7K29X  [History] [Gear]                         [X]  |
|             P3     P4     P5                          |
|       P2 .------------------------. P6                |
|          |  Pile 14 / Rank K      |                   |
|       P8 |  P2: 2 Kings           | P7                |
|           '--- YOUR TURN 24s -----'                   |
|  You / 13     curved hand window      [Play 2 K]      |
|  [Sort] [Clear]  < cards swipe >      [Call Bluff]    |
|                                       [Pass]          |
+--------------------------------------------------------+
```

This schematic does not prescribe exact text sizes. Preserve safe-area insets and separate zones. Reduce optional branding/metadata first; compact seat art next; flatten fan and scroll locally before shrinking indices. Keep essential labels and legal buttons accessible. Aim for 44 CSS px control targets; if a vertical tray cannot fit, use a measured alternative two-row/inline arrangement with no collision. Do not shrink a desktop canvas wholesale.

### Proposed zone sizing algorithm

Measure safe width W and height H after browser chrome/insets. Reserve top controls, bottom hand height including selection lift, and action/utility regions before calculating table ellipse. Example starting ranges: top 36–44px; hand band 108–146px; action tray 108–144px wide where space permits; gap 8–12px. These are prototype starting values, not mandatory fixed sizes or tested breakpoints. With short H prioritize controls, then card indices and active info, then decorative felt. Table may visually underlay noninteractive space but must not obscure controls. No page scroll. Desktop uses a bounded arena with more room, not unlimited scaling.

### Wide desktop / tablet landscape

```text
+--------------------------------------------------------------------------------+
| Room / Offline                                                [History][Gear][X]|
|                     P3           P4           P5                               |
|             P2 .------------------------------------------. P6                |
|                |                                          |                    |
|                |          FACE-DOWN PILE                  |                    |
|             P8 |     Pile count / claim / current rank    | P7                |
|                 '----------- Active turn + timer --------'                    |
|      You / Count       [large adaptive curved hand]       [Play N Rank]        |
|      Sort / Clear                                         [Call Bluff] [Pass]  |
+--------------------------------------------------------------------------------+
```

Landscape tablet follows same arena; tablet portrait shows rotate guidance during game. Setup views may stay portrait. No desktop-only game features or second gameplay implementation.

## 6. Individual seating layouts (2–8 players)

P1 = local player at bottom. P2 is next in cyclic turn order, moving clockwise from local bottom toward left, across top, then right. Renumber relative to viewer while keeping authoritative order unchanged. Seat art/count/name grouped as one measured bounding box. Never reorder on active-turn change. Examples show positions, not exact avatar art.

```text
2 players                 3 players                 4 players
       P2                  P2       P3                    P3
   .---------.             .---------.              .---------.
   |  PILE   |             |  PILE   |           P2 |  PILE   | P4
   '---------'             '---------'              '---------'
      YOU                     YOU                       YOU

5 players                 6 players
     P3     P4                P3  P4  P5
   .----------.              .----------.
P2 |   PILE   | P5        P2 |   PILE   | P6
   '----------'              '----------'
       YOU                        YOU

7 players                 8 players
     P3  P4  P5               P3  P4  P5  P6
   .------------.           .--------------.
P2 |    PILE    | P6     P2 |     PILE     | P7
   '------------'           '--------------'
              P7                          P8
       YOU                         YOU
```

Proposed normalized anchors within the table/seat zone (x,y in 0..1; y downward; local hand outside this zone). Use bounding-box collision checks, not blind percentages. At eight seats, use both side arcs and compact upper seats if four top labels do not fit. Move anchors along the perimeter without crossing cyclic order. These coordinates are starting points, not production-tested.

| Total | Opponent anchors in order P2 onward |
|---|---|
| 2 | (.50,.10) |
| 3 | (.23,.23), (.77,.23) |
| 4 | (.08,.50), (.50,.10), (.92,.50) |
| 5 | (.08,.50), (.32,.10), (.68,.10), (.92,.50) |
| 6 | (.08,.55), (.25,.13), (.50,.08), (.75,.13), (.92,.55) |
| 7 | (.08,.65), (.20,.24), (.40,.08), (.65,.08), (.84,.24), (.92,.65) |
| 8 | (.08,.72), (.13,.34), (.32,.10), (.50,.06), (.68,.10), (.87,.34), (.92,.72) |

The 7/8 ASCII diagrams illustrate perimeter distribution; the ordered anchor table is the preferred starting geometry. On smaller viewports use compact side/top arrangement while preserving the same clockwise order. Reserve safe space for names/counts, top controls, lower hand and selection lift. Long nicknames truncate visually; accessible name remains full. Reconnect or departure uses approved lifecycle policy, not a guessed turn mutation.

## 7. Hand, selection and claim (11)

### Adaptive Fan Card Rack

```text
5 cards:             [3] [6] [K] [A] [Q]
                   /                   \
13 cards:        /3/6/4/5/9/Q/2/3/5/8/K/A/K\
Selected:        /3/6/4/5/9/Q/2/3/5/8/^K/A/^K\
26+ cards:       < [visible card window / flatter arc] >
                 [local swipe position]  [26 cards / 2 selected]
```

Original 5:7 SVG deck, warm ivory, tall custom jumbo indices, conventional pips and traditional court art. Actual typography/art approval belongs to CARD-DESIGN.md. No generic emoji card assets. Use unique IDs for duplicate copies. Reserve upward lift and rotated bounds. Suggested geometry from companion files: 48–76px width starting range, max angle 10–22°, arc depth 8–24px, lift 12–24px. For normalized t in [-1,1], angle = t × maxAngle, y = arcDepth × t² minus selected lift. Single card t=0. Flatten curve and enable local scroll before exposed rank/suit or touch usability suffers. Never squeeze 104 cards into a single tiny fan. Tap toggles, Sort preserves IDs, Clear clears; swipe must not accidentally play/select. Drag is optional supplementary input.

### Opening round — compact claim popup

```text
+--------------------------------------------------------------+
|                 [Arena dimmed behind dialog]                  |
|            +----------------------------------+              |
|            | Claim Your Cards             [X] |              |
|            | [K club] [K diamond]  2 selected |              |
|            | [A][2][3][4][5][6][7]             |              |
|            | [8][9][10][J][Q][K]              |              |
|            |       [Confirm · 2 Queens]       |              |
|            +----------------------------------+              |
|              Timer continues; actual faces private           |
+--------------------------------------------------------------+
```

Opening only: choose any rank independent of selected actual ranks. No Pass/Call Bluff. Cancel preserves selection; timer never resets. On active round rank locked: no editable selector, direct `Play N Kings` or active rank. Maximum selection 4 with one deck, 8 with two. Show cap feedback. Do not indicate truth/bluff before challenge. Online pending retains hand and prevents duplicate submission; rejection reconciles ownership; accepted play moves cards face-down and updates counts. Close stale dialogs on turn change or expiry.

### Contextual action tray fixtures

| State | Visible actions/status |
|---|---|
| Opening, none selected | Play Cards (disabled); select cards hint |
| Opening, selected | Play N Cards -> claim popup |
| Active round, selected | Play N [Rank]; Call Bluff if eligible; Pass |
| Active round, no selection | Disabled Play; Call Bluff if eligible; Pass |
| Opponent turn | Waiting for [name]; no legal commands |
| Final responder | Call Bluff; Pass only |
| Final claimant/other observers | Final claim · waiting for [name] |
| Pending / reveal / deal / reconnect | No duplicate or stale legal commands |

Keep physical tray placement stable; do not shift a destructive action under a finger. No separate Truth or Bluff play button. Call Bluff always challenges someone else's claim.

## 8. Challenge, collection and history (12–14)

### 12 — Bluff Challenge / Reveal

```text
+--------------------------------------------------------------+
|                 P3 challenges P2                            |
|                  Claim: 2 Kings                              |
|                    [ Q♣ ] [ Q♦ ]                            |
|                      BLUFF CAUGHT!                           |
|                 P2 collects 14 cards                        |
|               [Arena remains visible behind]                |
+--------------------------------------------------------------+
```

Truth variant: reveal two Kings, `Claim was true`, challenger collects. False variant: at least one revealed rank differs; claimant collects. Reveal only latest batch, not whole pile or either hand. For eight cards use a compact horizontal strip or two rows of four with readable indices; local scroll if unavoidable. No user-controlled reveal result, no game actions during resolution. Announce result in text, not color alone.

### 13 — Pile Collection / All-Pass Reset

```text
Challenge:                         All-pass:
     (P3)                                (P3)
 P2 <--- [////] --- P4               P2    [////]    P4
   P2 collects 14                       Pile cleared face-down
   P2 starts new round                  Latest claimant starts
          You                                 You
```

Animate actual accepted destination and count; if local collector, expand fan safely. All-pass retires pile face-down, never exposes or adds to a hand. New round rank is unset until opening play accepted. Animation does not mutate game state or delay authoritative transitions.

### 14 — Game History

```text
+--------------------------------------------------------------+
| Room / Active timer             | Game History          [X] |
|      [Arena still visible]      | P3 called Bluff           |
|                                 | P2 claimed 2 Kings        |
|      Pile / turn status         | P4 passed                 |
|                                 | You claimed 1 King        |
|      [Hand context]             | < scroll public events >  |
+--------------------------------------------------------------+
```

Compact landscape side overlay or adapted sheet; not permanent sidebar. Preserve timer and selection, close when necessary for action (proposed). Display only public claims, passes, challenges, authorized reveals, outcomes and automatic actions. No hidden truth flags, private card faces, or secret CPU decisions. History does not pause play.

## 9. Results and support screens (15–19)

### 15 — Match Result

```text
+--------------------------------------------------------------+
|                    [Arena background]                        |
|                         [Trophy]                             |
|                         YOU WIN!                             |
|                  Match summary (if recorded)                 |
|                Duration / Correct challenges                |
|                       [Play Again]                           |
|                   [Lobby]   [Home]                           |
+--------------------------------------------------------------+
```

Opponent victory: `[Name] wins`. Neutral end: `Match ended — not enough players`, no trophy/winner. CPU replay creates a new local match; online rematch follows pending host/readiness policy. Lobby only if valid; exit arena releases app-controlled fullscreen/orientation. Never fabricate stats or expose unchallenged cards.

### 16 — Settings

```text
+----------------------------------+
| Settings                     [X] |
| Sound effects               [ON] |
| Background music           [OFF] |
| Vibration           [if supported]|
| Reduced motion              [ ]  |
|                 [Done]           |
+----------------------------------+
```

Same settings from Home and arena; persist locally. In-game dialog keeps match timer running, does not pause other players. English only. Audio unlock follows browser gesture support; vibration optional. Close restores context.

### 17 — How to Play

```text
+----------------------------------+
| [Back] How to Play               |
|          STEP 2 / 5              |
|      [K♣] [K♦] -> 2 Queens       |
| Opening: choose any rank         |
| Later turns: rank stays locked   |
| [Previous]              [Next]   |
|             [Done]               |
+----------------------------------+
```

Five proposed tutorial stages: objective/deal, opening and fixed rank, playing and passing, challenge and pile, winning/final response. Explain all-pass discard and final next-only rule. Optional local practice, not forced onboarding. No network requirement for cached tutorial.

### 18 — Reconnection / Network Recovery

```text
+--------------------------------------------------------------+
|                    [Last known arena]                        |
|                     Connection Lost                          |
|               Reconnecting... 24s remaining                  |
|                  [Retry Now] [Leave]                         |
|                Match may continue meanwhile                 |
+--------------------------------------------------------------+
```

Disable stale commands. Restore authoritative personalized snapshot, including phase, hand, timer, pile and eligibility. Do not replay stale animations. Grace period 30 seconds; after expiry remove player and discard remaining hand face-down. If room unavailable, show explicit terminal state and valid navigation. CPU unaffected by server outage. Final responder/claimant departure and host migration are pending policies, not resolved by the wireframe.

### 19 — Exit Confirmation

```text
+--------------------------------------------------------------+
|                       Leave game?                            |
|         You may lose your seat or local match progress.      |
|               [Keep Playing]   [Leave Game]                  |
+--------------------------------------------------------------+
```

Destructive action visually distinct, adequate touch spacing, focus return on cancel. Explicit leave follows approved departure rules. Accidental fullscreen exit is not a game exit. Browser back/refresh cannot be guaranteed to show unload modal; recover safely where supported.

## 10. Critical gameplay state storyboards

### Ordinary pass and all-pass

```text
P1 claims 2 Kings -> P2 passes -> P3 may Call Bluff / Play / Pass
                                   |
                   all other eligible players pass
                                   v
                      discard pile face-down
                      latest claimant opens new round
```

Latest claim remains challengeable after ordinary Pass; new accepted play replaces challenge target. Do not allow original claimant to challenge own claim. Fixed rank remains unchanged until round reset.

### Final response — approved Option A

```text
P1 plays last 2 cards, claims Kings -> P1 has 0 cards (not yet winner)
                                     |
                           P2 ONLY: Call Bluff / Pass
                       +-------------+--------------+
                    Pass/timeout   True claim      False claim
                         |             |                |
                      P1 wins       P2 collects      P1 collects
                                    P1 wins          P1 opens round
```

No Play action for final responder. P3/P4 observe only; unlike normal pass, final Pass immediately accepts victory without revealing cards. Display provisional status until authoritative result. Never announce victory during the challenge window.

### Timeout and rejected input

| Fixture | Presentation |
|---|---|
| Opening timeout | `Time expired · Auto-played 1 [Rank]` after accepted truthful play |
| Ordinary timeout | `Time expired · Auto-pass` after accepted event |
| Final timeout | Accepted final claim, winner result |
| Submission pending | Stable hand, button pending, no duplicate command |
| Rejected move | Brief explanation, reconcile current hand/turn, safe selection retained |
| Turn changes during dialog | Dismiss stale claim, show current actor and timer |
| All but one player leave | Neutral match-ended overlay |

Exact forced-card choice, deadline boundary, first actor, host migration, claimant/responder removal and rematch policies remain pending per companion documents.

## 11. Responsive and layering contract

- Test 568×320, 667×375, 740×360, 844×390 and 932×430 CSS px, both rotation directions, tablet and desktop. These are representative viewport fixtures, not device guarantees.
- Use dynamic viewport units with fallbacks, safe-area insets, measured component bounds and resize handling. Support browser chrome and manual landscape mode. Avoid CSS rotating the entire application.
- Layer order: static arena/felt; seats and pile; local fan; transient motion layer; controls; single modal/critical recovery overlay. Ensure moving cards cannot intercept clicks. No hidden opponent faces under backs.
- Local hand scroll, history and long dialog content may scroll; arena itself must not. Provide keyboard focus, accessible rank/suit labels for own cards, selected state, and public-only opponent labels. Modal focus returns safely; reduced motion retains identical meaning.
- Preserve timer, rank, latest claim, actor, card counts and legal controls before decoration. Touch regions should target 44 CSS px where practical; overlapping cards require actual hit testing and expanded browsing if needed. Avoid reliance on hover.
- Real Android/iPhone testing is mandatory before claiming universal compatibility. Device rotation, wake lock, fullscreen and vibration are browser-dependent.

## 12. Implementation handoff and acceptance

Build reusable ArenaShell, OvalTable, PlayerSeat, TurnTimer, CenterPile, FanHand, PlayingCard, ActionTray, ClaimDialog, ChallengeReveal, PileTransfer, HistoryDrawer, MatchResult, RotatePrompt, ReconnectOverlay and ExitDialog, following UI-UX.md. Keep dummy fixtures separate from production routes. Use the shared sanitized view contract for CPU and multiplayer. Do not introduce a second animation engine or implement backend in this phase.

- [ ] All 19 screens/states navigable in UI prototype, including loading/error/retry variants.
- [ ] Both modes use identical arena and card assets.
- [ ] All seven player counts tested with cyclic order, long names and active ring.
- [ ] 1, 5, 7, 13, 26, 52 and 104 cards tested; no clipped rank or selected card; scrolling and sorting preserve IDs.
- [ ] Opening-only claim popup; active fixed rank direct play; 4/8 selection caps.
- [ ] Ordinary pass, all-pass, truthful/false challenge and final next-only response correctly depicted.
- [ ] Latest batch only revealed, no private opponent data in DOM or motion layer.
- [ ] Fullscreen/rotate denied, reconnect, stale command and neutral result cases represented.
- [ ] Small viewport controls usable with safe areas; no page scroll; no permanent navbar/sidebar.
- [ ] Reduced motion, muted audio, keyboard and touch paths work.
- [ ] Visual approval and real-device measurements before locking dimensions; no claim of measured performance from wireframes alone.

Next documents: RESPONSIVE.md (measured geometry, device behavior and test matrix), ANIMATIONS.md (event choreography), MASTER.md (implementation sequence). Exact dimensions, anchor placements, art, optional preselection and overlay positioning are proposed, not new approved rules. Existing six documents are unchanged.
