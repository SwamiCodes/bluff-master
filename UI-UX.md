# Free Arena — UI/UX Specification

> Document: UI-UX.md | Version: 1.0 | Status: Proposed screen specifications for UI prototype approval
> Companion documents: PROJECT.md v1.2, TECH-STACK.md v1.1, GAME-RULES.md v1.1, DESIGN-SYSTEM.md, CARD-DESIGN.md

## 1. Experience objective and authority

Free Arena is a lightweight, mobile-first Bluff card game for friends and offline CPU practice. It must feel like sitting at a real card table: readable cards, responsive handling, believable dealing, clear claims, suspenseful challenges and satisfying pile transfers. Keep the interaction simple enough for a first-time player. Premium means craftsmanship, not more controls or decoration.

Use the same arena, components, legal action presentation, motion and audio in both modes. CPU and online adapters supply the view state; do not build two separate experiences. GAME-RULES.md is authoritative for approved rules. DESIGN-SYSTEM.md owns visual tokens; CARD-DESIGN.md owns card assets and fan geometry; TECH-STACK.md owns technical budgets. WIREFRAMES.md, RESPONSIVE.md and ANIMATIONS.md will refine geometry and sequences without changing approved rules. This document specifies behavior, not implemented or tested functionality.

## 2. Experience principles

- No account, login, wallet, betting, public matchmaking, chat, ads, leaderboard or unrelated V1 features.
- English interface; short, natural labels. Two primary modes on Home. No traditional gameplay navbar, footer or sidebar.
- Use dark surroundings, premium emerald oval felt, restrained wood/gold accents and warm ivory cards with original tall jumbo-index ranks. Gold emphasizes selection and active turns; no constant flashing.
- The player should always know whose turn it is, what rank is active, what the latest claim is, how many cards are in the pile and which actions are legal.
- Tap selection is immediate and local. Playing a card online requires authoritative acceptance; never fake a successful move.
- Prioritize touch accuracy and readable cards over fitting every card into one viewport. Provide local hand scrolling when needed.
- No artificial loading delays or forced tutorials. Animate meaningful events; keep reduced-motion behavior equally understandable.

## 3. Navigation and session model

```text
Splash / loading -> Home
 Home -> CPU setup -> Enter arena -> Countdown -> Deal -> Arena
 Home -> Multiplayer -> Create / Join -> Lobby -> Enter arena -> Countdown -> Deal -> Arena
 Invite link -> Join (prefilled code) -> Lobby
 Arena -> Challenge / Collection / History / Settings (same arena)
 Arena -> Result -> Replay or Rematch / Lobby / Home
 Arena -> Exit confirmation -> Lobby or Home (according to session)
 Arena -> Reconnecting -> Restored arena or Room unavailable / Home
 Home -> Settings / How to Play -> Home
```

Home, setup and lobby are portrait-friendly and adapt to desktop. Countdown through results use the landscape arena. Overlays are not independent game sessions. Browser back, refresh and rotation must not silently create a second room or match. Route guards and exact reconnect credentials belong to technical implementation. In the prototype use deterministic fixtures and labeled mock sessions.

## 4. Screen inventory and specifications

### 01 — Splash / Loading

**Layout:** centered brand mark, Free Arena wordmark, short progress/status message. No fixed minimum display duration. Show progress only when measurable; otherwise an indeterminate indicator.

**Behavior:** load required shell and settings; route to Home or valid invite flow. Do not block offline CPU access on online server health. On failure, show Retry and a useful error; explain if offline assets are not yet cached. Avoid a blank screen, repeated reloads or a fabricated 100% indicator.

### 02 — Home

**Layout:** compact brand, small Settings control, Bluff identity/artwork, two large mode cards (`Play with Friends`, `Play vs CPU`), secondary `How to Play`. A discreet no-login message is optional. On wide screens place mode cards side by side; on narrow screens stack them. No carousel or marketing clutter.

**Behavior:** Friends leads to multiplayer entry; CPU opens setup without requiring server availability. Settings and tutorial return to the same Home context. If cached CPU assets are ready, offline play remains available; otherwise explain first-load requirement. Do not require installation.

### 03 — CPU Setup

**Layout:** Back, `Practice Match`, nickname, total players (2/3/4), difficulty (Easy/Medium/Hard), deck (1/2), `Start Game`. Show concise difficulty descriptions and number of CPU opponents. Default one deck, with override permitted; suggested initial difficulty Medium is a proposed UI default.

**Behavior:** validate nickname and settings; preserve form when returning from a recoverable issue. Start from a direct gesture attempts arena entry/fullscreen. Disable duplicate start while preparing. CPU is not an online room and needs no room code. No artificial connection indicator. A cached game can operate offline; actual offline capability depends on successful cache preparation.

### 04 — Multiplayer Entry

**Layout:** Back, `Play with Friends`, Create Room and Join Room cards. Small actual connection status if useful. No public room list.

**Behavior:** connect lazily as needed. Show `Connecting…`, `Server unavailable`, Retry and Back; keep CPU reachable. Never label a server online based on static mock text in production.

### 05 — Create Room

**Layout:** nickname, maximum players 2–8, one/two deck selector, default 30-second turn information, private-room label, Create Room. One deck recommended for 2–4 and two decks for 5–8; host may override before start. A proposed UI implementation can update recommendation when the player capacity changes, but preserve explicit host override; confirm actual player-count recommendation in lobby before start.

**Behavior:** submit once; show pending state, inline validation and retry on failure. Preserve user input. Enter Lobby only after authoritative room creation. Do not expose alternate turn durations as approved settings; 30 seconds is the approved default. Any configurability beyond this is pending.

### 06 — Join Room

**Layout:** six-character room code input, nickname, Join Room, optional Scan QR entry. Treat code as one accessible input even if visually segmented. Invitation links prefill code. QR can encode the invitation URL and be scanned by a normal phone camera; in-app scanning is optional and requires permission/fallback.

**Behavior:** accept paste, normalize input according to validated room-code format, show helpful errors for invalid, expired, full, unavailable or already-started rooms. A no-mid-match-join policy remains subject to GAME-RULES.md operational approval; mock such errors explicitly. Never lose nickname on retry. Do not ask for contacts or camera until requested.

### 07 — Waiting Lobby

**Layout:** room code, Copy, Share, QR, player count, seat list, host label, ready/connection states, deck settings and host Start button. Use compact rows or grid for 8 seats. QR opens a small overlay. Copy fallback when native share is unavailable.

**Behavior:** server drives presence and eligibility. Host can change deck before match; no changes mid-match. Minimum two participants. Show why Start is unavailable. Non-host sees readiness control or waiting status according to approved readiness policy; do not invent an authoritative all-ready rule. Ready/start status is separate from browser fullscreen permission. Leaving or host migration must follow approved lifecycle policy; unresolved cases are mock-only until confirmed.

### 08 — Enter Arena / Countdown

**Layout:** arena-entry button and rotate guidance when needed; same table behind a compact countdown overlay. No full navigation chrome.

**Behavior:** attempt fullscreen and landscape lock in a direct user gesture when supported. Remote host start cannot guarantee rotation on all clients. Provide manual rotate and Enter Fullscreen fallback; never use CSS rotation as a substitute for browser support. If browser denies fullscreen, offer usable landscape browser mode. A remote match must not wait indefinitely for a local animation or permission prompt. Countdown is driven by session phase; proposed 3-2-1 presentation is not an authoritative timing policy. No game actions during countdown. If user is still rotating after match begins, communicate that the game timer may be running.

### 09 — Shuffle and Deal

**Layout:** central face-down deck, believable shuffle, animated distribution to seats, then local hand appears in curved rack. Opponents show hand counts and identical backs if needed, never private faces.

**Behavior:** use accepted deal event; animate round-robin order and actual counts without fabricating card identities. Large deals may use staggered groups. Transition to opening turn on authoritative phase, not individual animation completion. Catch up or skip nonessential animation when late/reconnected. Reduced motion shows concise deal feedback. No enabled gameplay controls until phase allows them.

### 10 — Main Game Arena

**Layout zones:**

| Zone | Contents |
|---|---|
| Top-left | Small room code / offline context, connection status only when relevant |
| Top-right | Subtle Exit; compact Settings/History access if space permits |
| Table perimeter | Opponent seats, nickname, hand count, active-turn indicator |
| Center | Face-down pile, pile count, current rank and latest claim with claimant |
| Lower center | Local hand, selection state, adaptive curved fan |
| Lower side | Sort / Clear and contextual action tray, without covering cards |

Use a horizontal emerald oval. Local hand anchored bottom-center. Local identity/count must not overlay readable card corners. Opponent positions follow cyclic turn order, not arbitrary placement. For 2 players place opponent opposite; for 3–4 use balanced sides/top; for 5–8 distribute remaining seats around upper/side arcs with collision checks. Exact coordinates are owned by WIREFRAMES.md and RESPONSIVE.md. Keep active turn and timer visible even with many cards. Do not create duplicate conflicting timer displays.

**Behavior:** bind sanitized view state. Pile count, claim, rank, opponent counts and active seat update together from accepted events. During waiting, show `[Name]'s turn`; legal actions only for current actor. Use clear textual active state, not just color. Preserve hand scroll and sort during unrelated opponent updates. Never expose actual opponent cards in markup, tooltips or history.

### 11 — Card Selection and Claim

**Local selection:** tap toggles selected card; lift and gold outline appear promptly, with optional sound/vibration. Selected count derives from unique IDs. Clear removes selection, Sort preserves IDs. Drag is supplementary; distinguish horizontal swipe from tap/drag. Cap selection at 4 with one deck or 8 with two (or remaining hand size if smaller). Show `Maximum 4 cards` / `Maximum 8 cards` when applicable; do not silently discard selected cards.

**Opening round:** `Play N Cards` opens compact claim overlay; show selected quantity and private preview, 13 rank choices A, 2–10, J, Q, K, and `Confirm · N [Rank]`. Rank choice is independent of actual cards; two Kings can be claimed as Queens. Cancel keeps selection and does not restart timer. No Pass or Call Bluff on opening. Confirm sends selected IDs and chosen rank. Lock rank only after accepted play.

**Active round:** no editable rank selector. `Play N Kings` (or corresponding active rank) submits directly. Player may select any actual cards, including mixed ranks. Do not reveal whether selected cards match the claim. Show `Call Bluff` and `Pass` only when legal. Keep the selected count, rank and timer visible.

**Online pending:** prevent duplicate submissions; show brief pending feedback while retaining the hand until accepted. On rejection, restore safe local interaction, reconcile snapshot, keep selection only if still owned and legal. Never replay a stale command automatically as a new move. On acceptance animate selected cards face-down into center and update counts. Close stale claim dialog on expiry or turn change.

### 12 — Bluff Challenge / Reveal

**Layout:** compact arena-centered challenge event, claimant and challenger names, claimed quantity/rank, revealed latest batch and outcome. Keep context visible; avoid a full-screen unrelated result page.

**Behavior:** only current eligible player can challenge latest claim. No interrupt from other seats. Reveal only the challenged batch, not earlier pile or hands. `Claim was true` means challenger collects entire pile; `Bluff caught!` means claimant collects entire pile. Mixed batch is false if any card mismatches. Display both text and visual feedback; no misleading red/green-only indication. No actions during resolution. With 8 revealed cards adapt arrangement to landscape space without illegible indices. Final-claim resolution follows section 6.

### 13 — Pile Collection / All-Pass Reset

**Layout:** center pile travels to named collector; clear message e.g. `Alex collects 14 cards`. Receiver hand count and local rack reconcile. Distinguish collecting from discarding.

**Behavior:** after challenge, the challenge loser collects the entire center pile and the challenge winner opens a fresh round and chooses a new rank (unless the match ended on a truthful final claim). Display `TRUE CLAIM!` or `BLUFF CAUGHT!`, personalized outcome (`CHALLENGE WON` / `BLUFF CAUGHT!` / `CHALLENGE FAILED` / `YOU WERE CAUGHT!` or neutral summary for other players), actual collected count, and `YOUR TURN` / `<Name>'s TURN`. For ordinary all-pass, animate pile retiring face-down and show `Round cleared · [Latest claimant] starts`. Do not reveal discarded cards or transfer them to a hand. New rank resets only on accepted round transition. No animation-driven mutations. Use grouping for large piles; actual count remains exact.

### 14 — Game History

**Layout:** compact scrollable side drawer or landscape-adapted sheet; title, Close, newest public events with readable actor/action. Do not use a tall portrait sheet that obscures all arena controls on small landscape phones.

**Behavior:** claims, passes, challenges, revealed batches and outcomes only. Include auto-pass/forced opening play as automatic events. No unchallenged private cards or secret CPU logic. Keep timer available, do not pause match. Close promptly when a new relevant action requires attention (proposed presentation); preserve current selection where valid. Bounded history and ordering by authoritative sequence, not client clock alone.

### 15 — Match Result

**Layout:** landscape arena result overlay, winner name or `You win!`, neutral completion for insufficient players, short accurate match summary, primary replay/rematch, secondary Lobby/Home. Use restrained victory animation and sound; no fake rewards or ranks.

**Behavior:** show winner only after authoritative final response. Neutral `Match ended — not enough players` has no gameplay winner. Stats only if recorded accurately; proposed duration, successful challenges, remaining cards; never invent a count of undiscovered bluffs. CPU replay creates new local match. Online rematch uses host/room lifecycle policy and must not force other players into a game without valid readiness. Return to portrait-friendly lobby/home releases app-controlled fullscreen/orientation. Unresolved rematch policy remains pending.

### 16 — Settings

**Layout:** compact dialog or simple supporting screen from Home; sound effects (ON default), background music (OFF default), optional supported vibration, reduced motion. UI language English; no nonfunctional language selector. Clearly labeled mute/close.

**Behavior:** local persistence, apply immediately, audio unlock after supported gesture. Unsupported vibration hidden or explained. Opening Settings does not pause online gameplay or reset deadline. CPU pause behavior not approved; do not imply pause. Motion preference changes presentation only. Avoid settings navigation that accidentally leaves room.

### 17 — How to Play

**Layout:** optional short tutorial, five clear steps with original card examples: objective, fixed-rank play, bluff, challenge/pass, final claim. Back/Next/Close; no forced walkthrough. Example opening claim vs locked rank explicitly distinguished.

**Behavior:** demonstrate that actual cards may differ from claim, only eligible next player challenges, passes transfer ordinary challenge right, and whole pile goes to loser. Explain all-pass discard and next-only final response. Any practice scenario is local and labeled; no hidden network dependency.

### 18 — Reconnection / Network Recovery

**Layout:** same arena with clear noninteractive recovery overlay, status, 30-second reconnect window when applicable, Retry and Leave. Separate weak/connecting status from expired room.

**Behavior:** disable stale actions while disconnected; reconnect same session and fetch personalized snapshot. Do not reset turn deadlines or pretend network loss freezes everyone. On restore reconcile hand, pile, rank, timer, eligibility and phase; skip stale animations. If room lost/restart/expired, explain and offer return Home/Lobby only if valid. On expired grace remove player and retire remaining cards face-down; supporting departure policies remain pending. CPU mode is independent of server outage.

### 19 — Exit Confirmation

**Layout:** compact modal, `Leave game?`, `Keep Playing`, `Leave Game` with distinct destructive styling. Explain loss of seat/session or local progress as applicable; do not use threatening copy.

**Behavior:** ordinary settings/history close without leave. Explicit leave follows authoritative departure policy and clears local session only as appropriate. Do not claim remaining match can continue if fewer than two participants. Release fullscreen/orientation only on actual exit; accidental browser fullscreen exit must not leave game. Browser back must not create duplicate sessions; browser limitations mean unload confirmation cannot be guaranteed. Pending host transfer/final-responder removal remain governed by GAME-RULES.md.

## 5. Contextual action matrix

| Phase / viewer | Play | Call Bluff | Pass | Rank selector |
|---|---|---|---|---|
| Opening actor | Select then confirm | No | No | Yes |
| Active actor | Direct locked rank | If latest claim valid | Yes | No |
| Waiting player | No | No | No | No |
| Final responder | No | Yes | Yes | No |
| Countdown/deal/reveal/collection | No | No | No | No |
| Reconnecting/terminal | No | No | No | No |

Use one stable action tray; contextual hiding or disabled status must not cause accidental button movement under a finger. Explain disabled Play when no cards selected. No separate Truth/Bluff play buttons. `Call Bluff` always means challenge someone else. Local selection while waiting is optional and not a legal move; if implemented, reconcile when turn changes and never send out-of-turn action.

## 6. Final card, pass and timeout UX — approved rules

When a player plays all remaining cards, show `Final claim · 0 cards` / `Waiting for [next player]`; do not show victory yet. Only next eligible responder sees Call Bluff or Pass. No ordinary Play action; others are observers.

| Response | Outcome |
|---|---|
| Pass or timeout | Claimant wins without reveal |
| Call Bluff, true | Challenger collects entire pile; claimant wins |
| Call Bluff, false | Claimant collects entire pile and opens new round; game continues |

For normal claims, a Pass transfers challenge eligibility to next player; when all other eligible players pass, discard pile face-down and latest claimant opens. Final response is intentionally different: a single Pass ends match. Tutorial and status must explain this clearly.

Default turn deadline 30 seconds. Normal timeout auto-passes when legal; opening timeout automatically plays one truthful card. UI says `Time expired · Auto-pass` or `Time expired · Auto-played 1 [Rank]` only after authoritative event. Do not choose actual forced card locally online. Do not reset timer from popups, sorting or reconnection. Deadline boundary and truthful-card selection details are pending engine decisions.

## 7. Adaptive layout and accessibility

Use CSS dynamic viewport with fallbacks, safe-area insets, actual container measurement and responsive geometry; no fixed phone canvas stretched to all devices. Desktop uses same horizontal arena without forcing fullscreen. Keep table and hand/actions distinct even at 568x320 CSS px. Long hand scroll is local and selected cards remain reachable; flatten arc before shrinking indices. Support 1–104 cards, unique IDs across decks, and 2–8 seats. Reserve headroom for selected lift and prevent notch clipping. Touch target aim approximately 44 CSS px where practical; overlapping card hit regions must be verified separately. No page scroll during arena; allow local hand, history and long overlay content to scroll.

Keyboard support: focusable card selection, visible focus, activate with standard keys, clear accessible labels for own rank/suit and selected state; opponent accessibility exposes public counts only. Modal focus containment/return, Escape to dismiss where safe, no accidental click-through. Do not announce every timer tick through live regions; announce meaningful turn and result events. Test contrast, readable text, reduced motion and sound-off play. Never use color alone to convey selection or challenge outcome. Target representative real Android and iPhone devices, including browser chrome and manual rotate fallback.

## 8. Motion and audio experience contract

Use Motion/SVG/CSS transforms as specified in TECH-STACK.md; not a heavy 3D engine. Immediate selection feedback, believable shuffle/deal, face-down placement, latest-batch flip, pile transfer and restrained winner effect. Proposed timing ranges from technical document: selection 100–160ms; play 180–280ms; shuffle 350–600ms; dealing 900–1600ms; reveal 450–750ms; collection 300–600ms; winner 500–900ms. These are starting ranges, not fixed authoritative delays. ANIMATIONS.md will own sequence details. Audio cues accompany real accepted events; avoid duplicate playback on retry/snapshot. Sound ON, music OFF, mute/reduced motion respected. No audio or animation is required to understand outcome.

## 9. Component boundaries and mock data

Reuse ArenaShell, OvalTable, PlayerSeat, TurnTimer, CenterPile, PlayingCard, FanHand, ActionTray, ClaimDialog, ChallengeReveal, PileTransfer, HistoryDrawer, RoomCodePanel, PlayerList, SettingsDialog, RotatePrompt, ReconnectOverlay, MatchResult and ExitDialog (suggested names). Receive sanitized view props and callbacks, not entire authoritative state. Separate transient selection from accepted actions. Fixtures must include opening/active/waiting/final turns, true/false challenge, all-pass, timeout, long hands, room errors, reconnect, neutral result and victory. Do not implement actual backend or unapproved engine policies during UI-first phase. Mock event controls stay in development only.

## 10. Copy and error guidelines

| Situation | Example English copy |
|---|---|
| Opening | Your turn · Choose a rank |
| Active | Current rank: King · Play 2 Kings |
| Waiting | Waiting for Alex… |
| Invalid selection | Select up to 4 cards |
| Ordinary pass | Alex passed |
| Final response | Final claim · Call Bluff or Pass |
| Network | Connection lost · Reconnecting… |
| Room gone | This room is no longer available |
| Neutral end | Match ended — not enough players |
| Offline cache missing | Connect once to prepare offline play |

Use actionable errors and retain valid input. Do not expose stack traces, raw server errors or session tokens. No public accusation of bluffing before reveal. Pluralize ranks and counts naturally.

## 11. Acceptance checklist and phase gate

- [ ] All 19 screen/state specifications represented with deterministic UI fixtures.
- [ ] Home to CPU and Home/invite to lobby flows complete without unnecessary navigation.
- [ ] Landscape arena respects safe areas, rotation fallback, no page scroll, no traditional navbar.
- [ ] 2–8 seats do not collide; actor, timer, rank, claim and pile count readable.
- [ ] Approved fixed-rank rule, 4/8 caps, opening-only selector, normal pass and final next-only response correctly presented.
- [ ] True/false reveal shows only latest batch and correct pile recipient; all-pass discards face-down.
- [ ] 1, 7, 13, 26, 52, 104 card hand cases usable; selection preserved across sorting/swiping.
- [ ] Pending/rejected commands do not fake success or duplicate animation.
- [ ] Reconnect, room loss, insufficient players and exit states usable.
- [ ] Keyboard, touch, focus, contrast, reduced motion and mute tested.
- [ ] Representative mobile viewport matrix: 568x320, 667x375, 740x360, 844x390, 932x430; tablet/desktop; actual Android/iPhone testing later.
- [ ] Target visible selection feedback within 100ms and smooth 60fps on representative phones; measure against TECH-STACK.md, not claim untested performance.
- [ ] CPU and online scripted events produce equivalent presentation; real friends-only playtest before release.
- [ ] No private opponent faces in public data or DOM, no new scope or backend implementation without approval.

## 12. Decisions and limitations

Approved: landscape-first gameplay, premium emerald oval, adaptive curved hand, fixed rank, next-only final response (Option A), passing rules, deck defaults/override and 4/8 cap, 30-second default, truthful opening timeout, removal and neutral termination, audio defaults. Proposed: exact placement of supporting controls, Medium default difficulty, countdown presentation, history placement/auto-close, copy, layout breakpoints and optional preselection. Pending: artwork/font approval, first seat/deal selection, readiness/host migration, mid-match joins, final-responder departure, claimant departure, deadline boundary, room cleanup/rematch policies. Do not silently resolve these in UI or engine.

This is a screen behavior specification, not finished artwork, pixel-perfect wireframes, working multiplayer or measured performance. Next document: WIREFRAMES.md. Existing companion files remain unchanged.
