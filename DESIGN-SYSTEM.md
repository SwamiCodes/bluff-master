# Free Arena — Design System

> Document: DESIGN-SYSTEM.md | Version: 1.0 | Status: Proposed visual baseline for review
> Product: Free Arena / Bluff | UI language: English | UI/UX-first development

## 1. Purpose and authority

Create the feeling of sitting around a real card table with friends: readable cards, natural movement, satisfying sound and immediate feedback. The interface must be premium without becoming complicated. Offline CPU and online multiplayer must use the same arena, components, design tokens and presentation event vocabulary.

Read PROJECT.md v1.2, TECH-STACK.md v1.1 and GAME-RULES.md v1.1 before implementing. GAME-RULES.md governs action legality, outcomes and privacy; this document governs visual presentation. Unresolved gameplay edge cases must not be silently decided here. CARD-DESIGN.md will specify the actual deck, UI-UX.md screen behavior, WIREFRAMES.md compositions, RESPONSIVE.md adaptive algorithms, and ANIMATIONS.md detailed motion choreography. Proposed numerical tokens in this file are starting values, not measured device results.

## 2. Art direction

**Premium Emerald / Classic Cards / Modern Minimal.** Use a dark, quiet surrounding arena, an emerald felt oval table, restrained warm metallic trim, ivory cards and readable English labels. Realistic 2D artwork and restrained depth are preferable to a heavy 3D engine. Make the table and hand the stars of gameplay. Gold is a functional accent, not a decoration for every element.

- No dashboard-style sidebar, permanent navigation, oversized header, coins, chips, wagers, shop, ads, leaderboards or chat in V1.
- No glass-heavy interface, neon overload, busy wallpaper, fake lighting effects or excessive blur.
- Use one coherent visual language for every screen, including errors, offline setup and multiplayer lobby.
- Original artwork or properly licensed assets only; the reference screenshot is inspiration, not an asset to extract or reproduce exactly.

## 3. Semantic color tokens

| CSS token | Value | Purpose |
|---|---|---|
| `--arena-bg` | `#0B1412` | Main background |
| `--surface` | `#162820` | Panels and secondary controls |
| `--surface-raised` | `#20372B` | Dialogs and elevated surfaces |
| `--border-subtle` | `#34483D` | Decorative separation |
| `--border-control` | `#738B7B` | Visible interactive boundaries |
| `--felt-base` | `#164B35` | Table perimeter |
| `--felt-light` | `#246B49` | Table center lighting |
| `--trim-dark` | `#493224` | Table rail depth |
| `--gold` | `#D6B77B` | Primary action, selection, current turn |
| `--gold-highlight` | `#E5C58B` | Controlled highlight |
| `--on-gold` | `#17221A` | Primary button text |
| `--text-primary` | `#F4F5F2` | Main text |
| `--text-secondary` | `#A9BCB0` | Supporting text |
| `--text-muted` | `#89968D` | Inactive metadata |
| `--card-face` | `#FFFDF3` | Warm ivory card |
| `--suit-black` | `#111111` | Spades and clubs |
| `--suit-red` | `#C81020` | Hearts and diamonds |
| `--challenge` | `#873F36` | Call Bluff action |
| `--danger-text` | `#F0B3A7` | Failure and challenge outcome |
| `--success` | `#73C99A` | Confirmed success / connectivity |
| `--warning` | `#E5C58B` | Timer urgency and recovery |
| `--focus` | `#F2D89D` | Keyboard focus outline |

Use semantic CSS custom properties and map Tailwind utilities to them. Avoid repeating raw hex values throughout components. Primary gold text must be dark; challenge button text must be light. Target WCAG AA contrast: 4.5:1 for ordinary text, 3:1 for large text and meaningful interactive boundaries. Verify all actual combinations, including textures, opacity and overlays; token selection alone is not proof of compliance. Never encode state solely by color.

## 4. Typography and iconography

UI typography and card typography are separate systems. Proposed UI family: locally hosted Inter (regular, medium, semibold and bold), with `system-ui, sans-serif` fallback. Use only licensed font files and avoid runtime dependence on a font CDN. Use tabular numerals for timers, hand counts and room codes; room code may use a local monospace fallback. No decorative serif for buttons or gameplay status.

| Role | Suggested CSS size | Weight / line height |
|---|---|---|
| Home title | 28–40px | 700 / 1.1 |
| Screen heading | 20–26px | 600 / 1.2 |
| Dialog title | 18–22px | 600 / 1.25 |
| Primary action | 14–16px | 600 / 1.2 |
| Body | 14–16px | 400 / 1.45 |
| Gameplay status | 12–15px | 600 / 1.25 |
| Player name / count | 12–14px | 500 / 1.25 |
| Secondary metadata | 11–13px | 400 / 1.3 |

Use clamp() where useful. Do not solve small-screen overflow by endlessly reducing text. Truncate long names visually with ellipsis, retain full accessible name. Use consistent outline SVG icons (e.g. Lucide, subject to dependency approval or existing implementation); 18–24px typical art inside a larger touch target. Label unfamiliar icons. Suit marks must be vector paths, not platform-dependent emoji.

Card ranks: original tall, condensed jumbo-index lettering inspired by the approved reference direction. The exact glyph shapes and font are pending CARD-DESIGN.md. Compare A/K/Q/J/10 in overlapping hands before approving; do not substitute Georgia or stretch generic text and claim it matches the reference. K/Q/J require classic royal illustrations; number cards require conventional pip arrangements. All artwork original or licensed.

## 5. Spacing, shape and depth

Base spacing scale in CSS pixels: 4, 8, 12, 16, 20, 24, 32, 40, 48. Prefer 8–16 inside compact gameplay groups and 16–24 on setup screens. Responsive exceptions are permitted to preserve safe areas and touch targets.

| Component | Radius starting point |
|---|---|
| Button / input | 8–10px |
| Card face | proportional, about 5% of width |
| Panel | 12–16px |
| Dialog | 16px |
| Avatar / status ring | circular |

Use shallow shadows: control `0 2px 6px #0003`, raised dialog `0 12px 32px #0006`, card `0 2px 5px #0004`. Selection glow should be localized and restrained, with a solid outline and vertical lift. Avoid animating expensive blur and large box shadows per frame. Use transforms and opacity for moving elements. Do not introduce a second animation engine.

## 6. Arena and table

- Horizontal oval emerald table, visually centered in the available safe rectangle, with a thin warm rail and subtle felt shading. Use static CSS/SVG gradients and optional lightweight texture. Avoid heavy canvas, WebGL or animated textures.
- Keep center pile, current rank, last claim, pile count and turn status readable. Table branding may be subtle but must never compete with game information.
- Local hand bottom-center, local status nearby; opponent seats on remaining perimeter. Keep actual turn order clockwise when mapping seats relative to the local player.
- Use measured container dimensions rather than fixed desktop scaling. Reserve bottom rack height including selected-card lift, side action area, top controls and safe areas before sizing the oval.
- Top-right subtle exit icon with accessible label and confirmation. History can be a compact top or bottom corner control; no traditional gameplay navbar.
- Desktop can have a centered bounded arena without forcing fullscreen. Mobile gameplay is landscape-first from enter-game through results. Follow the fullscreen/rotation fallback in PROJECT.md; never guarantee automatic rotation on every phone.

## 7. Adaptive Fan Card Rack

The bottom hand should resemble real cards held in a controlled fan. Center cards are near upright; outer cards rotate modestly and sit slightly lower. Do not use a flat row as the default when enough room exists.

Proposed geometry: card ratio 5:7, width determined by available rack height and width; typical landscape starting width 48–76 CSS px, subject to real-device testing. For normalized position t in [-1,1], use rotation `t * maxAngle` and vertical offset `arcDepth * t*t`; selected cards subtract a lift from the vertical offset. Suggested maxAngle 10–22 degrees, arcDepth 8–24px, lift 12–24px, clamped against available space. For one card, t=0. Recompute spacing after resize, sorting and pile collection; preserve unique card identity and selected state.

- Small hands: spread naturally. Medium hands: overlap while exposing rank and suit. Large hands: flatten arc, maintain readable corner indices and enable horizontal swipe/scroll if all cards cannot fit. Never squeeze an entire 104-card hand into tiny unreadable targets.
- Target exposed hit areas of at least 44 CSS px where possible. When overlap makes this impractical, use expanded browsing/scroll spacing or an accessible hand-picker interaction rather than tiny adjacent targets. Test actual rotated hit geometry, stacking order and swipe-versus-tap discrimination.
- Do not clip rank labels or selected lifted cards. Keep card rack and action buttons from overlapping. Scroll focused/selected cards into view when appropriate; preserve selection across sorting and browsing. No page scroll in arena; local hand scroll is allowed.
- Tap selects/deselects; drag may supplement tap but never required. Clear selection and Sort (rank/suit) are compact secondary controls. No truth/bluff indicator on private selection.
- Use original SVG faces and back; render private faces only for the owning player, or the authorized revealed batch. Opponents show backs or counts, never hidden faces. Identical faces in two decks must have distinct stable IDs.

## 8. Components and states

| Component | Required states / behavior |
|---|---|
| Primary button | Gold, dark text; default, hover, pressed, focus, pending, disabled |
| Secondary button | Dark surface, visible boundary; Pass, Back, Cancel, Clear |
| Challenge button | Restrained red, explicit `Call Bluff`; only available when legal |
| Exit action | Small visual icon, large hit target; confirmation before leaving |
| Input | Label, placeholder, focus, error, disabled; room code and nickname |
| Segmented option | Selected indicator, focus, disabled; difficulty/deck setup |
| Avatar | Initials or original preset art, name, hand count, turn ring, connection state |
| Timer | Tabular numeric countdown, progress ring/bar, textual status, urgency |
| Card | Normal, selected, pressed, face-down, revealed, moving, unavailable |
| Room tile | Host, Ready, Waiting, Disconnected and empty seat states |
| Dialog | Heading, description, clear actions, focus management, escape/back handling |
| Feedback | Local inline validation, compact toast for noncritical messages; critical state persists |
| History | Scrollable compact overlay with public events only |
| Loading | Short contextual skeleton or progress; no artificial delay |

Minimum target size: aim for 44x44 CSS px for primary controls and sufficient spacing between destructive/primary actions. Visible focus rings must not be clipped. Press feedback is immediate; pending actions prevent duplicate submission without blocking unrelated selection feedback. Disabled controls cannot send commands. Use icons plus text for important states.

## 9. Gameplay action presentation (approved rules)

| State | Visible interaction |
|---|---|
| Fresh opening | Select actual cards; Play opens compact 13-rank selector |
| Active rank | Select actual cards; direct `Play N [Rank]`, `Call Bluff`, `Pass` when legal |
| Other player's turn | `Waiting for [name]`; no enabled gameplay actions |
| Final response | `Final claim — Call Bluff or Pass`; no Play action |
| Countdown / deal / reveal / collection | Noninteractive action region; show event feedback |
| Reconnection / match ended | Recovery or result actions only |

Rank selector uses A, 2–10, J, Q, K in a compact two-row grid when space permits. Display selected quantity from actual selected IDs, never allow manual quantity entry. Example opening: choose two Kings and claim Queens. Existing King round: two Queens may be played as Kings, not claimed as Queens. Do not show a rank selector allowing changes in active rounds. Respect maximum selection of 4 cards with one deck and 8 with two. Give clear local feedback on reaching the limit. Show timer while dialog is open; close stale dialog on turn expiry or state change. Do not reset deadline due to overlays.

Normal pass transfers eligible challenge rights; final pass immediately confirms winner. Last-card player is not shown as winner until authoritative final response resolves. Reveal only the last challenged batch, not the entire pile. Show who collects the pile, and when the collector begins a fresh round. All-pass ordinary reset discards face-down. No UI guesses about unresolved departure policies. Auto-pass and truthful opening timeout must be presented as automatic actions, not fabricated user choices.

## 10. Screen families and overlays

| Family | Visual hierarchy |
|---|---|
| Splash | Logo, honest loading status; no minimum delay |
| Home | Bluff identity, two large mode choices, compact settings/help |
| CPU setup | Nickname, player count, difficulty and deck, one primary Start |
| Create / Join | Simple labeled form; contextual errors, no extra steps |
| Lobby | Room code, copy/share/QR, readiness, player list, host start |
| Enter arena | User gesture for fullscreen; rotate guidance when needed |
| Arena | Table, seats, pile, hand, contextual controls |
| Results | Winner or neutral termination, accurate summary, rematch/home |
| Settings / tutorial | Compact overlays or simple supporting screens |

Overlays must fit the safe landscape height. Keep primary confirmation reachable; allow local scroll for long content. Dim the background moderately without hiding essential timer information. Modal focus returns to the invoking control when appropriate. Prevent accidental taps through overlays. Do not pretend opening settings pauses an online match. On active play, close claim overlay when the current turn is no longer valid. Results use the same table identity rather than an unrelated page theme.

## 11. Motion, audio and tactile feedback

Motion for React is the primary animation system; CSS transitions for inexpensive local feedback. Use shared presentation events for CPU and online play. Animation never decides game state. Use authoritative result events and reconcile on reconnect. Respect prefers-reduced-motion and in-app preference; provide short fade or instant state updates instead of large travel paths, flashes or camera movement.

| Event | Proposed starting timing |
|---|---|
| Selection lift | 100–160ms |
| Card travel | 180–280ms |
| Shuffle | 350–600ms |
| Deal sequence | 900–1600ms |
| Bluff reveal | 450–750ms |
| Pile collection | 300–600ms |
| Winner celebration | 500–900ms |

These timing ranges follow the existing technical direction; ANIMATIONS.md owns exact sequencing. Long batches may be grouped visually without changing card counts. Do not block live authoritative state behind an unbounded animation queue. Target 60 FPS on representative phones and visible touch feedback within 100ms; measure rather than promise. Sound effects ON, background music OFF by default. Audio unlocks after user interaction where required; settings persist locally. Use short original/licensed shuffle, dealing, tap, placement, challenge, collection and result sounds. Optional supported-device vibration; no gameplay dependence on it. Avoid repetitive timer sounds or forced audio.

## 12. Responsive and accessibility requirements

Use React DOM + SVG, Tailwind/CSS variables, CSS Grid/Flexbox, dynamic viewport units with fallback, safe-area insets and ResizeObserver. Keep actual usable viewport and touch size as constraints. Portrait-friendly home/lobby; landscape arena. Do not rotate the entire DOM with CSS as a replacement for browser orientation support. Provide a manual rotate/enter fallback and leave action. Handle browser chrome, notches, keyboard on setup forms, orientation changes and fullscreen exit without losing game state.

Test representative CSS viewport sizes: 568x320, 640x360, 740x360, 844x390, 932x430, tablet and desktop; also narrow portrait setup and desktop windows. These are test fixtures, not device guarantees. Test 2–8 seats, all safe-area combinations and 1–104 card hands. Real phones including iOS Safari and Android Chrome are necessary before approval. Support keyboard navigation, visible focus, meaningful button names and accessible private card labels (e.g. King of Spades, selected). Screen-reader announcements for turns, claims and outcomes should be concise, not every timer tick. Never announce private opponent faces. Preserve readable text with zoom and reduced motion; avoid flashing effects.

## 13. Implementation conventions

Suggested reusable components: ArenaShell, OvalTable, PlayerSeat, TurnTimer, CenterPile, PlayingCard, CardBack, FanHand, ActionTray, ClaimDialog, ChallengeReveal, PileTransfer, HistoryDrawer, RoomCodePanel, PlayerList, GameButton, SettingsDialog, RotatePrompt, ReconnectOverlay, MatchResult, ExitDialog. Names are suggestions; follow TECH-STACK.md repository structure. Components receive sanitized view state, callbacks and presentation events; they do not calculate authoritative rules or expose complete server state. Use semantic design tokens in a central stylesheet, not per-screen hardcoded themes. Keep icons, cards, fonts and sounds local/versioned for offline caching. No new dependency without justification. Implement UI with typed mock states first, including error and terminal cases; do not implement unapproved backend behavior in design phase.

## 14. Design acceptance checklist

- [ ] Shared UI renders the same scripted match state in CPU and multiplayer modes.
- [ ] All screens use coherent tokens, typography, buttons and status language.
- [ ] 2–8 seats do not obscure the pile, claims, controls or each other.
- [ ] 1, 5, 13, 26, 52 and 104-card fixtures remain accessible; no lost selections or clipped indices.
- [ ] Card rank glyphs A/K/Q/J/10 and suits pass visual review at smallest practical rack size.
- [ ] Fixed-rank direct play and opening-only claim selector match approved rules.
- [ ] Final response offers only Bluff or Pass to the eligible responder; no premature winner.
- [ ] True/false challenge, pile transfer, all-pass reset, reconnect and neutral termination are distinct and clear.
- [ ] Opponent private faces never appear in DOM, accessible names, mock public views or history.
- [ ] Touch targets, focus, contrast, reduced motion and swipe selection tested.
- [ ] No page scrolling in arena; dialogs and long hands can scroll locally.
- [ ] Fullscreen fallback and safe areas tested on real supported and unsupported browsers.
- [ ] Sound/music defaults correct; mute and reduced motion work without altering rules.
- [ ] Animation performance and touch latency measured against TECH-STACK.md targets.
- [ ] No unauthorized extra features, dependency or rule changes.

## 15. Review and pending decisions

Approved direction: premium emerald oval, adaptive curved rack, jumbo-index classic cards, landscape-first gameplay, no traditional navbar, simple contextual actions, identical CPU/online experience. Proposed in this document: exact palette values, Inter UI font, icon style, spacing, shadow and fan geometry tokens. Review these in the prototype before calling them final. Card rank lettering, card back and original royal artwork remain pending CARD-DESIGN.md approval. Exact screen arrangements and motion timing remain pending their dedicated documents. Supporting gameplay edge cases remain governed by GAME-RULES.md. This document is a specification only, not proof of implementation, accessibility compliance or measured performance.
