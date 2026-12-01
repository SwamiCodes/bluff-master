# Free Arena — CARD-DESIGN.md

> Version 1.0 | Proposed production design specification | UI-first development
> Companion documents: PROJECT.md, TECH-STACK.md, GAME-RULES.md, DESIGN-SYSTEM.md

## 1. Purpose and authority

Create a recognizable, premium, tactile playing-card system for Bluff that feels like holding physical cards with friends. The same deck, hand component, feedback and presentation must be used in offline CPU and online multiplayer. Readability, fair play, touch accuracy and responsiveness are release requirements, not optional polish.

The approved direction is Jumbo Index Classic cards, an adaptive curved fan, a premium emerald oval table, and landscape-first gameplay. Exact lettering, artwork, card-back composition and numerical geometry below are proposed until reviewed in a real prototype. GAME-RULES.md owns gameplay decisions; DESIGN-SYSTEM.md owns global visual tokens; TECH-STACK.md owns libraries. This file must not change any of them. Do not implement backend functionality during the UI-only phase.

## 2. Reference and visual direction

Reference: user-provided `Screenshot 2026-11-27 152028.png` (also supplied as `image(20261127-095046).png`). Visible characteristics include warm light card faces, tall large rank indices, strong red and black suit symbols, traditional court artwork on visible face cards, overlapping curved hand and luminous golden selection highlights. The screenshot is cropped and does not establish an exact font, complete face artwork, original card ratio or ownership/license.

Use the reference as inspiration, not as an asset source. Create original artwork or use documented, appropriately licensed assets. Do not crop, trace proprietary artwork, recreate logos or import the reference screenshot into the game. The desired feel is classic physical playing cards with modern mobile legibility, not fantasy collectibles, flashy casino UI or generic dashboard tiles.

## 3. Deck specification

- Four suits: spades, hearts, clubs, diamonds. Thirteen ranks: A, 2–10, J, Q, K. Exactly 52 unique faces; no Jokers.
- Default one deck for 2–4 participants and two decks for 5–8; host may override before the match. Maximum legal play is four or eight cards respectively, subject to ownership and game state.
- Two decks reuse the same 52 face designs. Never invent extra ranks or visually mark deck number. Every physical instance has a unique opaque ID independent of its face; IDs must never reveal hidden ranks.
- One identical face-down back across suits, ranks and deck copies. No rank-specific back variation, hidden tooltips or revealing metadata on opponent cards.
- Support every rank/suit combination in fixtures; the numeric cards use the correct count of conventional pips, not a single oversized suit in place of the actual value.

## 4. Face geometry and visual tokens

Use a normalized SVG viewBox of `0 0 150 210` (5:7). All 52 faces and backs use identical outer geometry. Proposed corner radius 7 units; outer stroke 0.8–1.2 units; artwork must remain inside the face. Render proportionally; never stretch the card to fill its container. Selection outlines and shadows are external CSS/presentation layers and do not change face geometry.

| Token | Value / intention |
| --- | --- |
| Face | #FFFDF3, warm ivory |
| Black ink | #111111 |
| Red ink | #C81020 |
| Edge | #B4B5AC, subtle |
| Back field | #164B35 |
| Back accent / selection | #D6B77B |
| Card shadow | 0 2px 5px #0004 |
| Rank index inset | 8–10 viewBox units, proposed |
| Upper index zone | approximately 36–42 units wide, 70 units high |
| Lower index | mirrored by 180-degree rotation |

Keep the face primarily flat and clean. Texture, if any, must be imperceptibly subtle at rack size and must not reduce contrast. Avoid ornamental gold on normal faces; gold is primarily functional selection feedback. Avoid raster noise, gradients on every pip, bevel-heavy borders and expensive live effects.

## 5. Rank lettering — critical visual requirement

The user rejected the earlier generic Georgia-style A/K appearance. Do not ship that style by default. The reference suggests tall condensed numerals and more pronounced letterforms on royal ranks. Do not claim an exact font match. Develop a coherent original set of 13 rank glyphs: A, 2, 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K.

Create at least two small typography studies: (1) tall humanist condensed numerals with restrained slab-like court letters; (2) a cohesive custom condensed family with controlled terminals. Compare both with the reference direction in a 13-card overlapping hand, not only full-size individual cards. A licensed condensed font may be used as a starting point, but shipping SVG paths should be approved visually and licensed for the chosen use. Do not mechanically stretch an arbitrary generic font to simulate premium lettering.

Rank design checklist:
- Large, upright, high-contrast top-left rank with suit immediately below it. The lower-right index is the same pair rotated 180 degrees.
- Consistent baseline, cap height, stroke weight and optical alignment. A, K, Q, J and numerals must look related even if terminal treatments differ.
- Keep A and K unmistakable; Q must not resemble O or 0; J must not resemble 1; 6 and 9 must remain distinct; 10 must fit without shrinking to illegibility.
- Make 10 a deliberately spaced two-digit glyph, not two cropped characters. Measure the exposed corner width with it as the worst-case index.
- Avoid dependence on browser fonts for card faces. Export approved rank glyphs as vector paths or SVG symbols with a verified license. Use the same glyphs in red and black through fill tokens.
- UI typography remains the separate Inter/system-ui direction in DESIGN-SYSTEM.md. Never apply the card font to every menu, timer or button.

Proposed review: render A/K/Q/J/10 at full size and at 48, 60 and 76 CSS-pixel card widths, including rotated and overlapped states. Do not approve lettering solely from a large preview. Exact glyph artwork is a design approval gate, not completed by this Markdown specification.

## 6. Suit symbols and face artwork

Use four original or properly licensed vector suit symbols, never emoji. Use true shapes: spade with stem, club with three lobes and stem, heart, diamond. Suit shapes must remain distinguishable in monochrome; color is supplementary. All index and center suit artwork uses consistent black/red ink.

### 6.1 Aces

One central suit motif, clean composition, large corner indices. Ace of Spades may carry a restrained original detail if it remains visually consistent with the other aces. No crown, gold trim or special gameplay meaning unless separately approved.

### 6.2 Number cards

Provide rank-specific conventional pip layouts for 2–10. Maintain symmetric left/right placement where appropriate, correct pip count, consistent optical size and sufficient white space. Mirrored lower pips should follow a coherent traditional arrangement. Use a normalized central art zone that does not collide with the corner indices. Review 8, 9 and 10 particularly for crowded layouts. A number card must be readable from its corner without requiring the center artwork to be visible.

### 6.3 Court cards

Create 12 distinct King, Queen and Jack faces, one per suit/rank combination, using original or licensed traditional double-ended royal illustrations. Use a restrained traditional palette (red, gold, black, ivory and optional muted blue), clean linework and a consistent art frame. The king, queen and jack must be recognizable at medium size and suit identity must remain obvious. Mirrored artwork is preferred to preserve orientation. Avoid detailed faces or ornamental features that compete with the jumbo indices. Do not substitute a large suit symbol for the final court illustration. Keep illustration vectors optimized; if detailed artwork needs a different asset strategy, measure the impact before approving it.

## 7. Card back

Proposed: warm ivory outer edge, emerald interior, fine gold geometric pattern and centered Free Arena emblem. Use a symmetrical design with a recognizable spade motif and restrained branding. Prefer 180-degree rotational symmetry; if a wordmark breaks symmetry, mirror it or omit it. Every back must be visually identical, regardless of actual face or deck. No dynamic rank-colored highlights on hidden cards. Keep the pattern legible at center-pile and opponent-seat thumbnail sizes. Use one cached SVG, not a separate back per card. Final back artwork requires review.

## 8. Card presentation states

| State | Presentation | Behavior |
| --- | --- | --- |
| Normal | Ivory face, shallow shadow | Selectable only when legal |
| Pressed | Brief tactile transform | Immediate local feedback |
| Selected | Raised 12–24px, solid gold outline and restrained glow | Tap again to deselect |
| Focused | Distinct visible focus outline | Keyboard accessible |
| Unavailable | Mild dimming with clear status | No illegal action |
| Face-down | Common branded back | No private face rendered |
| Dealing | Back moves from deck to seat | Local hand faces appear only at appropriate presentation point |
| Played | Face-down travel to pile | Show public rank/quantity separately |
| Challenged | Last batch flips to reveal | Only authorized reveal payload |
| Collecting | Pile moves toward recipient | Other players see backs, recipient sees own hand afterward |

Selection must remain visible without relying on color alone: upward lift plus outline, accessible selected state, and a selected-count label. No persistent glowing border on unselected cards. Do not disable a card merely because its rank differs from the current claim: this would prevent bluffing.

## 9. Adaptive Curved Fan Card Rack

The fan lives bottom-center of the fullscreen landscape arena. Reserve a separate action tray and safe-area padding. Do not let cards, shadows or lifted cards intersect action buttons, avatars, turn text or important table content. The entire game page must not scroll; only the hand region may scroll when necessary.

### 9.1 Measurement and geometry

Measure the usable rack container with ResizeObserver; use actual available width and height after safe areas and reserved UI. Start with 48–76 CSS-pixel card width on typical landscape phones, ratio 5:7. Size by both width and height. Reserve selected lift and rotated bounds in the rack height. Geometry values are starting proposals, not device guarantees.

```ts
const t = n <= 1 ? 0 : (2 * i / (n - 1)) - 1;
const rotation = t * maxAngle;
const offsetY = arcDepth * t * t - (selected ? lift : 0);
const offsetX = i * spacing;
```

Use an appropriate rotation origin near the lower center of each card. Compute actual transformed bounds, not only unrotated widths, before centering the rack. Clamp arc depth and rotation to available room. Proposed maxAngle 10–22 degrees for medium hands, smaller for large hands; arc depth 8–24px; selected lift 12–24px. One card is upright, centered, with zero arc. Stable ordering and z-index should follow visible card order, with selected cards raised only when that does not obscure neighboring hit regions.

### 9.2 Spacing policy

Choose a minimum exposed index width based on the rendered width of 10 plus padding and rotation. For a card width W, count n and available rack width R, nominal spacing is min(W + preferredGap, (R - W)/(n - 1)) for n > 1, before rotation bounds. Never reduce spacing below the minimum necessary to see the index and reach the card. If it cannot fit, enable local horizontal swipe/scroll and use a flatter fan. Do not pretend that every card of a 104-card hand is simultaneously readable on a small phone.

| Hand fixture | Proposed layout |
| --- | --- |
| 1–5 | Centered, wide spacing and modest fan |
| 6–13 | Natural overlap and curved fan |
| 14–26 | Reduced angle, tighter but readable overlap; scroll when needed |
| 27–52 | Flatter fan with scroll and visible position cue |
| 53–104 | Scrollable large hand, preserved selection and focus |

Thresholds are illustrative; use measured layout, not count alone. On long hands keep an explicit total hand count, selected count, accessible sorting and scroll cues. Allow browsing to either end. Preserve scroll position and selected IDs on ordinary updates. Ensure every card can be reached, including the last card. Use virtualization only if measured performance requires it, with focus and selected-state preservation.

### 9.3 Touch, drag and selection

Tap is the primary interaction; tap again deselects. Drag is optional enhancement, not the only way to play. Recognize horizontal swipe as navigation rather than selecting every card under the gesture. Use Pointer Events, reasonable movement threshold, pointer cancellation and local hit testing consistent with visible stacking. Avoid invisible hit layers covering neighbors. Provide at least 44px-equivalent accessible interaction where practical; if overlapping visible index strips are narrower, provide a reliable expanded browsing/focus mode instead of claiming all cards have 44px independent hit targets. Verify on real touch devices.

Selected cards retain stable instance IDs when sorted, scrolled or resized. Provide Clear and selected count. Sorting is local presentation only, by rank/suit, stable for duplicate deck copies. Do not reorder the authoritative hand or reset the turn timer. During active play cap selection at the legal 4/8 limit and show brief feedback when reached. No selection changes after submission until authoritative response or valid recovery. On rejection preserve legal selections where possible.

## 10. Claim UI and game rules integration

Actual selected ranks and claimed rank are independent. A player can bluff using any owned cards within the legal count. On an opening turn, Play opens a compact 13-rank claim selector; quantity comes from selected IDs. On an active round, rank is locked and Play N [Rank] submits that rank directly; never offer a free rank change. No separate public Truth and Bluff buttons. Call Bluff means challenge another player's latest claim, not declare one's own lie.

Example: opening player selects two Kings and claims Queens. Subsequent players must claim Queens even if playing Kings. Show only the declared rank/count to opponents. The next eligible player can challenge or pass; ordinary pass transfers challenge eligibility. Correct claim: challenger collects the pile; incorrect claim: claimant collects. Collector opens the new round. Ordinary all-pass discards pile face-down, latest claimant opens. Final card play grants only the next eligible player Bluff/Pass; pass or timeout confirms victory; successful catch returns the pile and continues. Follow GAME-RULES.md for all other behavior and pending technical edge cases.

Close stale claim overlays on turn expiry, reconnection or authoritative state change. Timer continues through dialogs. On timeout use approved auto-pass or truthful opening play when required, not a visual animation as a decision. Never reveal other hands in results, history, sorting, debug overlays or animation preparation.

## 11. Motion and sound integration

Use Motion for React and CSS transforms/opacity; do not add a second animation engine. Proposed durations aligned with TECH-STACK.md: selection 100–160ms, card play 180–280ms, shuffle 350–600ms, dealing 900–1600ms, reveal 450–750ms, collection 300–600ms. ANIMATIONS.md owns final choreography. Animate using measured source and destination rectangles; update endpoints after layout changes and snap safely if interrupted. Do not animate expensive blur continuously. Use shared animation events for CPU and online. Local selection feedback does not wait for the network; actual play is committed only on authoritative acceptance. Avoid double playback on retries or reconnect. Group large batches visually without changing counts or hiding required reveal results. Reduced motion uses short fades or immediate position changes. Sound effects default ON; music OFF. Audio is optional feedback and follows browser audio unlock and local settings.

## 12. Asset architecture and licensing

Follow TECH-STACK.md repository conventions. Proposed local asset structure:

```text
public/assets/cards/
  v1/
    faces/           # 52 optimized SVG faces, if using individual files
    back.svg
    manifest.json
    LICENSES.md
src/components/cards/
  PlayingCard.tsx
  CardBack.tsx
  FanHand.tsx
  cardLayout.ts
```

Adapt paths to actual monorepo; do not create duplicate components if equivalent files exist. A shared SVG symbol system or generated individual SVGs are both acceptable; choose one primary rendering path. Reuse rank/suit paths and avoid 52 copies of large embedded fonts. Use optimized deterministic SVG IDs or isolate instances to prevent gradient/clip collisions. No scripts, remote resources or untrusted SVG markup. Keep source artwork editable in repository and generate production assets reproducibly. Manifest should map rank/suit to approved asset, version and provenance. Record author, source, license and permitted use for every external font, artwork and sound. Do not ship unclear licenses. Keep assets same-origin and versioned for offline PWA caching; no required font or image CDN during gameplay. Verify cached CPU mode after initial successful asset load. A missing face is a release blocker, not a reason to show a wrong rank.

## 13. Component and privacy contract

Suggested interfaces (illustrative, not a new network protocol):

```ts
type Rank = 'A'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K';
type Suit = 'spades'|'hearts'|'clubs'|'diamonds';
type VisibleCard = { id: string; rank: Rank; suit: Suit };
type CardView = { kind: 'face'; card: VisibleCard } | { kind: 'back'; key: string };
```

`PlayingCard` receives visible face data only when authorized. `CardBack` receives no face data. `FanHand` receives only the local player's visible hand, legal interaction state and callbacks. Opponent seats receive counts, not private card lists. Center pile receives public counts, last claim and authorized challenge reveal batches. Animation components must not store or expose hidden faces. Online server validates ownership, rank, count, turn and state version; CSS hiding is not security. CPU logic must use legal observations only. Accessibility names for own cards include rank/suit and selection; opponent backs announce only public information. Use keyboard selection, clear and play controls, visible focus and concise announcements. Avoid screen-reader timer spam.

## 14. Performance and responsive validation

Target 60 FPS on representative devices and visible local selection feedback within 100ms, not guaranteed results. Measure with browser performance tools. Test representative landscape CSS viewport fixtures 568x320, 640x360, 740x360, 844x390, 932x430 plus tablet/desktop; test real iOS Safari and Android Chrome, including safe-area insets and rotation/fullscreen fallback. Do not use fixed desktop scaling or CSS rotation as a substitute for orientation support. Test 2–8 seats and all hand sizes, especially the 104-card stress fixture. Ensure the claim overlay and actions remain reachable on small landscape heights. Verify behavior on resize, fullscreen exit, orientation change and network reconciliation without losing valid selection. Use local scrolling only where necessary. Compare CPU and multiplayer presentation using the same fixtures.

## 15. UI-first build and approval sequence

1. Create typography studies and a suit symbol sheet; compare A/K/Q/J/10 at small sizes.
2. Create representative faces: Ace of Spades, 10 of Hearts, King of Clubs, Queen of Hearts, Jack of Diamonds and one back. Review full-size and fan rack presentation before producing the rest.
3. Complete all 52 original/licensed faces; audit suit, rank, pip count and mirrored indices. Reuse deck artwork for two-deck mode.
4. Implement PlayingCard, CardBack and measured FanHand using typed mock fixtures only. Test selection, sorting, scroll, long hands and legal count limits.
5. Integrate with the shared arena and claim UI mock states. Demonstrate dealing, selection, face-down play, challenge reveal and collection.
6. Test on actual devices; revise glyphs, geometry and interaction until readable and satisfying. Do not start multiplayer backend solely because visuals render.

## 16. Acceptance checklist

- [ ] All 52 unique faces exist, correctly labeled and suited; no Jokers.
- [ ] A/K/Q/J/10 have approved premium tall jumbo-index lettering; no generic placeholder font.
- [ ] Number faces have correct pip counts; all 12 court faces have approved royal artwork.
- [ ] Card back is identical across ranks/decks, with no hidden information.
- [ ] 1, 5, 13, 26, 52 and 104-card fixtures remain accessible at representative sizes.
- [ ] No clipping of top indices, selected cards or critical controls; every card reachable.
- [ ] Swipe is distinguished from tap; selection survives sorting, browsing and resize.
- [ ] Duplicate faces from two decks remain distinct selectable instances.
- [ ] Legal 4/8 selection cap, opening rank choice and locked active rank verified.
- [ ] Opponent cards and unrevealed pile faces are absent from client payloads/rendering in online integration.
- [ ] Only challenged batch reveals; final-card rules preserved.
- [ ] Motion is interruptible, reduced-motion supported, audio settings respected.
- [ ] Offline and online presentation components are shared.
- [ ] Asset provenance and licensing recorded; offline assets cached and tested.
- [ ] Real-device touch accuracy, readability and frame timing measured before release.

## 17. Status and limitations

Approved: reference-inspired jumbo-index classic direction, curved adaptive rack, golden selection feedback, premium emerald theme, landscape-first arena, identical CPU/online visual experience and previously approved game rules. Proposed: exact glyph designs, asset illustrations, back design, vector geometry, spacing and performance thresholds. These require visual and device approval. This file is a specification; it does not contain finished SVG artwork, licensed font binaries, an implemented component or measured device results. No existing companion file is modified by this document.
