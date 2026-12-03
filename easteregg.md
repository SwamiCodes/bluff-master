# Bluff Master — Royal Fan Motion & Secret Creator Card

> Document: `easteregg.md` | Version 1.0 | Production implementation specification for Antigravity
> Scope: Home Screen only | Stack: React, Tailwind CSS, Motion (Framer Motion)
> Theme: Emerald Luxury | Status: design proposal ready for local implementation and owner review

## 1. Objective and boundaries

Create a restrained, premium collectible-card Easter egg and smooth five-card fan breathing motion on mobile and desktop. The fifth card should feel like a playing card first and a creator profile second. Inspiration: tactile card motion and luxury card-room aesthetics, not a reproduction of another game's assets.

Preserve the existing Home Screen layout, responsive positioning, existing card artwork, mahogany-emerald oval medallion, typography, routing, game modes, offline CPU, multiplayer, and approved rules in `New_Game_rules.md`. No gameplay deck changes, backend changes, accounts, betting, extra API requests, or unrelated redesign. The creator card is a decorative Home-only object, never a playable card or a new deck ID.

The existing fan contains, in order: A♠, Q♥, K♣, J♦, and a face-down emerald/gold card. Only the fifth card is interactive. Use actual existing SVG assets for these five cards, not the simplified illustrations below. Inspect the actual project and existing design tokens before coding; this document does not assert that the local source has been inspected.

## 2. Selected content and visual direction

| Element | Specification |
|---|---|
| Wordmark | BLUFF MASTER |
| Edition | COLLECTOR'S EDITION |
| Corner index | J♠ (J represents Jatin; mirrored lower-right) |
| Name | JATIN |
| Handle | @SwamiCodes |
| Role | THE HOUSE DEALER (creator) |
| Recommended inscription | Built the table. Kept the poker face. |
| Portfolio | https://jatindev-portfolio.vercel.app/ |
| GitHub | https://github.com/SwamiCodes |
| Footer | CREATOR SERIES · 01 |
| Ratio | 5:7, never stretched |
| Return | Outside click/tap, close button, Escape |

Tagline alternatives (use only one, default A unless owner chooses otherwise):

- A — Built the table. Kept the poker face.
- B — Every bluff begins with a good hand.
- C — I code the game. You play the bluff.

No large biography, portrait, social feed, gambling motifs, chips, neon, confetti, or oversized website CTA. The role is thematic credit, not a special gameplay privilege.

## 3. Design tokens

| Token | Value | Usage |
|---|---|---|
| Obsidian | #0B1412 | Existing Home backdrop |
| Felt emerald | #164B35 | Existing card back / table |
| Deep emerald | #0D2B1E | Collector face |
| Face highlight | #205A40 | Restrained radial lighting |
| Champagne gold | #D6B77B | Borders, primary action |
| Foil highlight | #F0D69E | Name, index, glint |
| Antique gold | #8C6939 | Foil shadow |
| Warm ivory | #FFFDF3 | Outer paper edge, readable text |
| Muted ivory | #B9C6B8 | Secondary text |
| Mahogany | Existing medallion tokens | Preserve actual artwork |

```css
--collector-foil: linear-gradient(135deg, #8C6939 0%, #F0D69E 25%, #D6B77B 50%, #B18D51 75%, #F0D69E 100%);
```

Use a warm ivory outer paper edge (5–8 px at desktop size), deep emerald radial face, fine double-line gold inner frame, subtle static engraved diamond/linen pattern, metallic spade emblem, diagonal mirrored indices and realistic static ambient shadow. Radius approximately 4–5% of width. Limit foil to name, emblem and borders. Do not animate gradients, blur or shadow radius. Use a separate reflection layer. Backdrop: obsidian at about 80% opacity with optional static emerald radial tint, no expensive full-screen blur.

### Typography

Reuse existing locally hosted fonts: Cinzel, Plus Jakarta Sans, JetBrains Mono. Do not introduce new families. Font values are target sizes at 300px portrait and 240px landscape card width; use card-relative sizing and compact layout rules.

| Element | Family | Weight | Portrait | Landscape |
|---|---|---:|---:|---:|
| JATIN | Cinzel | 700 | 34px | 26px |
| J♠ indices | Cinzel | 700 | 23px | 18px |
| Edition label | Plus Jakarta Sans | 600 | 10px | 8–9px |
| Handle | JetBrains Mono | 400 | 12px | 10–11px |
| Role | Plus Jakarta Sans | 700 | 11px | 10px |
| Tagline | Plus Jakarta Sans | 500 | 13px | 11–12px |
| Links | Plus Jakarta Sans | 600 | 12px | 11–12px |
| Edition number | JetBrains Mono | 400 | 9px | 8px |

## 4. ASCII wireframes

### Home fan (existing layout; illustrative only)

```text
             A♠    Q♥    K♣    J♦    [♠ BACK]
              \     \     |     /       / ✧
               \     \    |    /       /
                 ╭───────────────────╮
               ╭─┤ EMERALD MEDALLION ├─╮
               ╰─┴───────────────────┴─╯
                         Mahogany rim

     Cards 1–4: decorative float only
     Card 5: same artwork + rare foil glint + accessible button
```

### Portrait mobile — 360 × 640; target 300 × 420 card

```text
┌────────────── 360px ──────────────┐
│       Dimmed Home Background      │
│                            [ × ]  │
│  ╔════════════════════════════╗   │
│  ║ J    BLUFF MASTER          ║   │
│  ║ ♠   COLLECTOR'S EDITION    ║   │
│  ║       ─────◆─────          ║   │
│  ║                            ║   │
│  ║          ╭──────╮          ║   │
│  ║          │  ♠   │          ║   │
│  ║          ╰──────╯          ║   │
│  ║           JATIN            ║   │
│  ║        @SwamiCodes         ║   │
│  ║      THE HOUSE DEALER      ║   │
│  ║       ──────────────       ║   │
│  ║      Built the table.      ║   │
│  ║    Kept the poker face.    ║   │
│  ║                            ║   │
│  ║  ┌──────────┐ ┌─────────┐  ║   │
│  ║  │Portfolio↗│ │GitHub ↗ │  ║   │
│  ║  └──────────┘ └─────────┘  ║   │
│  ║                            ║   │
│  ║     CREATOR SERIES · 01  ♠ ║   │
│  ║                          J ║   │
│  ╚════════════════════════════╝   │
│       Tap outside to return       │
└───────────────────────────────────┘
                  640px
```

### Landscape mobile — 844 × 390; target 240 × 336 card

```text
┌────────────────────────────── 844px ───────────────────────────────┐
│ Dimmed Home Screen                                          [ × ]  │
│                      ╔══════════════════════╗                     │
│                      ║ J   BLUFF MASTER     ║                     │
│                      ║ ♠ COLLECTOR'S EDITION║                     │
│                      ║        ╭────╮        ║                     │
│                      ║        │ ♠  │        ║                     │
│                      ║        ╰────╯        ║                     │
│                      ║        JATIN         ║                     │
│                      ║     @SwamiCodes      ║                     │
│                      ║   THE HOUSE DEALER   ║                     │
│                      ║     ───────────      ║                     │
│                      ║   Built the table.   ║                     │
│                      ║ Kept the poker face. ║                     │
│                      ║ ┌─────────┐ ┌──────┐ ║                     │
│                      ║ │Portfolio│ │GitHub│ ║                     │
│                      ║ └─────────┘ └──────┘ ║                     │
│                      ║                    ♠ ║                     │
│                      ║  CREATOR SERIES 01 J ║                     │
│                      ╚══════════════════════╝                     │
│                       Tap outside to return                       │
└────────────────────────────────────────────────────────────────────┘
                               390px
```

At short heights place the close button beside the card in available horizontal space; hide the optional outside-tap caption, shrink the emblem, remove ornament spacing and edition footer before shrinking essential text or touch targets. Never introduce internal scrolling. Keep name, handle, role, tagline and both links visible. Do not force landscape or fullscreen for this Home feature.

### Responsive sizing

| Viewport | Target card (subject to actual safe area) |
|---|---|
| 320×568 | 280×392 |
| 360×640 | 300×420 |
| 390×844 | 330×462 |
| 667×375 | 230×322 |
| 844×390 | 240×336 |
| 932×430 | 260×364 |
| 1440×900 | 360×504 |

```css
.creator-card {
  --available-width: calc(100dvw - 32px - env(safe-area-inset-left) - env(safe-area-inset-right));
  --available-height: calc(100dvh - 54px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  width: min(var(--target-width, 360px), var(--available-width), calc(var(--available-height) * 5 / 7));
  aspect-ratio: 5 / 7;
  container-type: inline-size;
}
@media (orientation: portrait) and (max-width: 600px) {
  .creator-card { --target-width: clamp(280px, calc(100dvw - 60px), 330px); }
}
@media (orientation: landscape) and (max-height: 500px) {
  .creator-card { --target-width: clamp(180px, calc(100dvh * .6154), 260px); }
}
```

These are implementation starting values, not verified fit. Use actual visual viewport dimensions when needed, safe area, and real measured content. At 480×270 and similarly short layouts, remove nonessential decoration and move close control to side; verify two 44px links fit. If extreme viewport/accessibility font enlargement makes requirements physically incompatible, report the limitation and provide accessible fallback rather than clipping controls. Target zero scrolling at the specified normal viewports.

## 5. Reusable component architecture

```text
HomeScreen (existing)
└── RoyalFan (existing/refine)
    ├── Medallion (existing, unchanged)
    ├── FanCard × 4 (existing art + motion wrapper)
    └── SecretCardTrigger (accessible button)
        ├── ExistingCardBack
        └── FoilHint (noninteractive overlay)

CreatorCardOverlay (portal)
├── Backdrop (separate layer)
├── CardPositionWrapper (translate/scale/rotateZ)
│   └── CardFlipWrapper (rotateY only)
│       ├── BackFace (existing back artwork)
│       └── CreatorCardFront
│           ├── CollectorFrame / CornerIndices
│           ├── CollectorEmblem
│           ├── CreatorIdentity
│           ├── Tagline
│           └── CreatorActionLinks
├── RevealFoilReflection (decorative)
├── CloseButton
└── Optional ReturnHint
```

Names are suggested responsibilities, not mandatory new files; reuse existing equivalents. Keep interactive content semantic HTML, not text baked into an SVG or image. Never nest links inside a button. Hide decorative SVG from assistive tech. Avoid a second independently mounted Home instance.

## 6. Five-card float — exact motion values

Keep base fan placement on outer wrappers. Inner wrappers apply y and rotateZ only. Shared rhythm with small phase offsets gives a coherent wave.

| Card | Desktop lift | Mobile lift | Sway | Phase offset |
|---|---:|---:|---:|---:|
| A♠ | 5px | 2.5px | -0.35° | 0ms |
| Q♥ | 6px | 3px | +0.25° | -480ms |
| K♣ | 7px | 3.5px | +0.15° | -960ms |
| J♦ | 6px | 3px | -0.25° | -1440ms |
| Secret | 7px | 3.5px | +0.40° | -1920ms |

Desktop cycle 6400ms; mobile 7200ms. Keyframes 0%, 50%, 100%. Ease `cubic-bezier(.42,0,.58,1)`. No x drift, no opacity change. Desktop optional scale 1 → 1.006 → 1, mobile fixed 1. CSS preferred for continuous loops. Pause on hidden tab, offscreen fan, overlay active and unmount; freeze at sampled position before opening to avoid jumps.

```css
@keyframes royal-breathe {
  0%,100% { transform: translateY(0) rotateZ(0deg); }
  50% { transform: translateY(var(--lift)) rotateZ(var(--sway)); }
}
.fan-card-motion {
  animation: royal-breathe var(--period, 6400ms) cubic-bezier(.42,0,.58,1) infinite;
  animation-delay: var(--phase, 0ms);
}
.fan-paused .fan-card-motion { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .fan-card-motion, .foil-hint { animation: none !important; }
}
```

Motion alternative (choose one implementation, not both):

```tsx
const floatTransition = {
  duration: isCompactMobile ? 7.2 : 6.4,
  times: [0, 0.5, 1],
  ease: [0.42, 0, 0.58, 1],
  repeat: Infinity,
  delay: -index * 0.48,
};
const floatAnimation = { y: [0, -lift, 0], rotateZ: [0, sway, 0] };
```

## 7. Discovery hint

Recommended: occasional gold foil glint, not a persistent CTA. First hint after ~5000ms on Home; subsequent hints every 14000–18000ms; each lasts 650ms, max opacity .40, small diagonal sweep near upper-right border. No audio or vibration. Alternatives: gentle brief lift, foil rim pulse; do not combine all three continuously. Use a static gradient overlay and animate its transform/opacity only. Stop hint scheduling when inactive and clean up timers.

Desktop hover: 5–7px lift and +1° tilt; keyboard focus: clearly visible gold outline. Mobile press: scale .97 for 90ms; canceled touch/scroll returns to idle. No fake hover on touch. Keep the fifth card sufficiently exposed for an accessible target; do not make neighboring cards interactive. Accessible label: `Reveal secret creator card`. Use native button semantics.

## 8. Opening animation — 820ms

| Track | Start–end | Motion | Easing |
|---|---|---|---|
| Initial lift | 0–120ms | Lift ~8px from actual source | cubic-bezier(.22,1,.36,1) |
| Glide/zoom | 80–680ms | Source → viewport center, scale to 1.015 | cubic-bezier(.22,1,.36,1) |
| Y flip | 140–700ms | 0° → 180° | cubic-bezier(.45,0,.55,1) |
| Backdrop | 60–380ms | opacity 0 → .8 | cubic-bezier(.2,0,0,1) |
| Reveal glint | 540–800ms | subtle transform/opacity sweep | ease-in-out |
| Settle | 680–820ms | scale 1.015 → 1 | cubic-bezier(.16,1,.3,1) |

Key moments: 0ms sample source geometry; 120ms lift; 280ms glide underway; 420ms edge-on at 90°; 540ms front visible; 680ms arrive; 700ms flip complete; 820ms enable links and settle. No bounce or screen shake.

```text
FAN / BACK       LIFT             EDGE-ON        FRONT / CENTER
   [♠]        →     [♠]       →      |      →      [J♠ JATIN]
   0ms             120ms           420ms            820ms
```

Use a portal. Capture actual source geometry and current transform once before hiding it; preserve its layout slot. Because getBoundingClientRect() is an axis-aligned bounding box for a rotated card, also capture untransformed dimensions and rotation/transform matrix (or use equivalent FLIP/shared-layout mapping). Do not derive scale from rotated bounding-box width alone. Freeze source motion before measurement. The portal card starts visually identical to the source. Use outer translate/scale/rotateZ, inner rotateY. Calculate target dimensions once, animate only transforms. Hide original with visibility/opacity while keeping layout; avoid duplicate image flashes. On resize/orientation change recompute target geometry and safely settle or retarget current transition. Do not measure every frame.

```css
.creator-card-stage { perspective: 1100px; }
.creator-card-flipper { transform-style: preserve-3d; position: relative; width: 100%; height: 100%; }
.creator-card-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.creator-card-front { transform: rotateY(180deg); }
```

Keep opacity, clipping and filters off the preserve-3d wrapper; use face-local clipping or separate layers. Front links must be inert and untabbable until OPEN; back artwork is decorative. Safari/WebKit backface rendering must be tested.

## 9. Closing animation — 620ms

| Time | Behavior |
|---|---|
| 0–90ms | Disable front controls, begin close |
| 60–440ms | rotateY 180° → 0° |
| 80–540ms | Glide toward latest fan position |
| 120–500ms | Fade backdrop out |
| 540–620ms | Restore actual source tilt and size |
| 620ms | Remove portal, restore source and focus, resume fan |

Re-measure destination if viewport changed. Restore source at the same sampled breathing phase to avoid a snap. Close via outside tap, dedicated close icon or Escape. Do not close when clicking inside front or activating links. During OPENING/CLOSING guard duplicate activations and queue one dismissal or settle safely. If route unmounts, clean up immediately.

```text
IDLE → OPENING → OPEN → CLOSING → IDLE
                   ├─ Portfolio → external tab
                   └─ GitHub → external tab
```

## 10. Accessibility and action links

Use native anchors with exact supplied URLs, `target="_blank" rel="noopener noreferrer"`. Portfolio: gold filled with obsidian text; GitHub: dark emerald with thin gold outline. Both side by side, approximately 44px minimum touch height, readable labels and external-link indicator. Keep visible focus states. No nested interactive elements or click-through.

Use dialog semantics (`role="dialog"`, `aria-modal="true"`, accessible title), background inert, focus trap, focus on close button or appropriate dialog heading, Escape support, restore trigger focus after close. Lock underlying scroll without shifting Home. Restore prior scroll state and inert settings on exit. Hidden faces and duplicate source must not appear in accessibility tree while overlay is active. Ensure close control has 44px target and safe-area clearance. No animation-dependent focus trap failure.

Reduced-motion fallback: no continuous float, glint, sparkle, spatial travel or Y flip. Show front directly in center with 150ms opacity fade, close in 120ms. Preserve all functionality and accessibility. Do not require animation for discovery.

## 11. SVG design references (complete standalone source)

These SVGs are editable visual studies reconstructed from the conversation's vector previews. They are not production assets or exact screenshots of the existing app. Save each fenced SVG to a temporary design-review file if desired. The interactive front must be implemented with HTML links and responsive text; the SVG face is a visual reference only. Use existing production card back and royal artwork in actual implementation. No external assets or fonts are embedded; installed font fallback may change appearance.

### SVG A — Collector front (5:7)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" role="img" aria-label="Jatin collector edition creator card">
  <defs>
    <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8C6939"/><stop offset=".27" stop-color="#F0D69E"/><stop offset=".52" stop-color="#D6B77B"/><stop offset=".76" stop-color="#A0804A"/><stop offset="1" stop-color="#F0D69E"/></linearGradient>
    <radialGradient id="felt"><stop stop-color="#205A40"/><stop offset=".75" stop-color="#102E22"/><stop offset="1" stop-color="#0B2118"/></radialGradient>
    <linearGradient id="ivory" x2=".8" y2="1"><stop stop-color="#FFFDF3"/><stop offset="1" stop-color="#E2D2AA"/></linearGradient>
    <pattern id="engrave" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M9 0L18 9L9 18L0 9Z" fill="none" stroke="#D6B77B" stroke-width=".5" opacity=".09"/></pattern>
  </defs>
  <rect width="300" height="420" rx="14" fill="url(#ivory)"/>
  <rect x="6" y="6" width="288" height="408" rx="10" fill="url(#felt)" stroke="#A98950"/>
  <rect x="6" y="6" width="288" height="408" rx="10" fill="url(#engrave)"/>
  <rect x="13" y="13" width="274" height="394" rx="7" fill="none" stroke="url(#foil)" stroke-width="1.5"/>
  <rect x="18" y="18" width="264" height="384" rx="5" fill="none" stroke="#D6B77B" opacity=".3"/>
  <g fill="#F0D69E" font-family="Cinzel,Georgia,serif" text-anchor="middle"><text x="31" y="43" font-size="24" font-weight="700">J</text><text x="31" y="65" font-size="22">♠</text><g transform="rotate(180 150 210)"><text x="31" y="43" font-size="24" font-weight="700">J</text><text x="31" y="65" font-size="22">♠</text></g></g>
  <g text-anchor="middle" font-family="Plus Jakarta Sans,Arial,sans-serif"><text x="150" y="38" font-size="10" letter-spacing="2" fill="#D6B77B">BLUFF MASTER</text><text x="150" y="53" font-size="8" letter-spacing="1.4" fill="#B9C6B8">COLLECTOR’S EDITION</text></g>
  <path d="M64 74H130M170 74H236" stroke="#D6B77B" opacity=".5"/><path d="M150 68l6 6-6 6-6-6z" fill="#D6B77B"/>
  <circle cx="150" cy="127" r="43" fill="#0C2117" stroke="url(#foil)" stroke-width="1.5"/><circle cx="150" cy="127" r="36" fill="none" stroke="#D6B77B" stroke-dasharray="1 4"/>
  <text x="150" y="146" font-size="57" text-anchor="middle" fill="url(#foil)" font-family="Georgia,serif">♠</text>
  <text x="150" y="197" font-size="34" font-family="Cinzel,Georgia,serif" font-weight="700" text-anchor="middle" fill="#F0D69E">JATIN</text>
  <text x="150" y="218" font-size="12" font-family="JetBrains Mono,monospace" text-anchor="middle" fill="#D9DCCB">@SwamiCodes</text>
  <text x="150" y="239" font-size="10" font-family="Plus Jakarta Sans,Arial,sans-serif" font-weight="700" letter-spacing="1.8" text-anchor="middle" fill="#D6B77B">THE HOUSE DEALER</text>
  <path d="M65 253H235" stroke="#D6B77B" opacity=".35"/>
  <g font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="13" text-anchor="middle" fill="#FFFDF3"><text x="150" y="274">Built the table.</text><text x="150" y="292">Kept the poker face.</text></g>
  <rect x="35" y="310" width="110" height="44" rx="5" fill="#D6B77B" stroke="#F0D69E"/><rect x="155" y="310" width="110" height="44" rx="5" fill="#102B1F" stroke="#D6B77B"/>
  <g font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="12" font-weight="600" text-anchor="middle"><text x="90" y="337" fill="#0B1412">Portfolio ↗</text><text x="210" y="337" fill="#F0D69E">GitHub ↗</text></g>
  <path d="M88 370H212" stroke="#D6B77B" opacity=".3"/><text x="150" y="389" font-family="JetBrains Mono,monospace" font-size="8" letter-spacing="1.4" fill="#B6AE91" text-anchor="middle">CREATOR SERIES · 01</text>
</svg>
```

### SVG B — Five-card fan and medallion (static visual reference)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 300">
 <defs>
  <radialGradient id="bg"><stop stop-color="#1B4934"/><stop offset="1" stop-color="#0B1412"/></radialGradient>
  <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#895B3D"/><stop offset="1" stop-color="#342217"/></linearGradient>
  <linearGradient id="iv" x2="1" y2="1"><stop stop-color="#FFFDF3"/><stop offset="1" stop-color="#E9DEC1"/></linearGradient>
  <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#8D6D39"/><stop offset=".4" stop-color="#F0D69E"/><stop offset="1" stop-color="#D6B77B"/></linearGradient>
  <g id="paper"><rect x="2" y="5" width="88" height="124" rx="7" fill="#000" opacity=".25"/><rect width="88" height="123.2" rx="6" fill="url(#iv)" stroke="#D6B77B"/></g>
  <g id="back"><use href="#paper"/><rect x="5" y="5" width="78" height="113" rx="4" fill="#123E2A" stroke="#D6B77B"/><rect x="10" y="10" width="68" height="103" rx="2" fill="none" stroke="url(#gold)"/><path d="M44 18L72 62L44 106L16 62Z" fill="none" stroke="#D6B77B"/><circle cx="44" cy="62" r="19" fill="none" stroke="#D6B77B"/><text x="44" y="72" text-anchor="middle" font-size="30" fill="url(#gold)">♠</text></g>
 </defs>
 <rect width="440" height="300" rx="12" fill="url(#bg)"/>
 <ellipse cx="220" cy="260" rx="164" ry="25" fill="#000" opacity=".3"/>
 <ellipse cx="220" cy="230" rx="162" ry="51" fill="url(#wood)"/>
 <ellipse cx="220" cy="217" rx="162" ry="51" fill="#39281C" stroke="#B89051" stroke-width="1.8"/>
 <ellipse cx="220" cy="217" rx="149" ry="43" fill="#164B35" stroke="#D6B77B" stroke-width="2"/>
 <g font-family="Georgia,serif">
 <g transform="translate(67 82) rotate(-28 44 62)"><use href="#paper"/><g fill="#151515"><text x="8" y="25" font-size="22" font-weight="bold">A</text><text x="9" y="43" font-size="17">♠</text><text x="44" y="86" text-anchor="middle" font-size="48">♠</text><g transform="rotate(180 44 62)"><text x="8" y="25" font-size="22">A</text></g></g></g>
 <g transform="translate(121 72) rotate(-14 44 62)"><use href="#paper"/><g fill="#A51529"><text x="8" y="25" font-size="22" font-weight="bold">Q</text><text x="9" y="43" font-size="17">♥</text><text x="44" y="86" text-anchor="middle" font-size="48">♥</text><g transform="rotate(180 44 62)"><text x="8" y="25" font-size="22">Q</text></g></g></g>
 <g transform="translate(175 62)"><use href="#paper"/><g fill="#151515"><text x="8" y="25" font-size="22" font-weight="bold">K</text><text x="9" y="43" font-size="17">♣</text><text x="44" y="86" text-anchor="middle" font-size="48">♣</text><g transform="rotate(180 44 62)"><text x="8" y="25" font-size="22">K</text></g></g></g>
 <g transform="translate(229 72) rotate(14 44 62)"><use href="#paper"/><g fill="#A51529"><text x="8" y="25" font-size="22" font-weight="bold">J</text><text x="9" y="43" font-size="17">♦</text><text x="44" y="86" text-anchor="middle" font-size="48">♦</text><g transform="rotate(180 44 62)"><text x="8" y="25" font-size="22">J</text></g></g></g>
 <g transform="translate(283 82) rotate(28 44 62)"><use href="#back"/><path d="M57 12L76 12L76 30" fill="none" stroke="#FFF2BD" stroke-width="2" opacity=".4"/></g>
 </g>
</svg>
```

### SVG C — Discovery hint alternatives (visual comparison)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180">
 <defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#95753D"/><stop offset=".5" stop-color="#F0D69E"/><stop offset="1" stop-color="#B2945A"/></linearGradient><g id="b"><rect x="0" y="0" width="80" height="112" rx="6" fill="#FFFDF3"/><rect x="5" y="5" width="70" height="102" rx="4" fill="#164B35" stroke="#D6B77B"/><rect x="10" y="10" width="60" height="92" rx="3" stroke="url(#g)" fill="none"/><path d="M40 14L66 56L40 98L14 56Z" fill="none" stroke="#B99C63"/><circle cx="40" cy="56" r="18" stroke="#D6B77B" fill="#0B2E1E"/><text x="40" y="66" font-size="28" text-anchor="middle" fill="#D6B77B">♠</text></g></defs>
 <rect width="360" height="180" rx="12" fill="#0B1412"/>
 <g transform="translate(20 20)"><use href="#b"/><path d="M70 1L71 9L79 10L71 12L70 20L68 12L60 10L68 8Z" fill="#FFF3C6" opacity=".4"/></g>
 <g transform="translate(140 15) rotate(3 40 56)"><use href="#b"/></g>
 <g transform="translate(260 20)"><use href="#b"/><rect x="5" y="5" width="70" height="102" rx="4" fill="none" stroke="#F0D69E" stroke-width="2.4"/></g>
 <g fill="#F0D69E" font-family="Arial,sans-serif" font-size="11" text-anchor="middle"><text x="60" y="153">A — Gold glint</text><text x="180" y="153">B — Gentle lift</text><text x="300" y="153">C — Foil pulse</text></g>
</svg>
```

### SVG D — Foil and typography study

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 110">
 <defs><linearGradient id="foilSample" x2=".8" y2="1"><stop stop-color="#8C6939"/><stop offset=".25" stop-color="#F0D69E"/><stop offset=".5" stop-color="#D6B77B"/><stop offset=".75" stop-color="#B18D51"/><stop offset="1" stop-color="#F0D69E"/></linearGradient></defs>
 <rect width="340" height="110" rx="8" fill="#0B1412"/><rect x="5" y="7" width="330" height="32" rx="4" fill="url(#foilSample)"/>
 <text x="170" y="81" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="45" font-weight="700" fill="url(#foilSample)">JATIN</text>
 <text x="170" y="101" text-anchor="middle" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="9" letter-spacing="3" fill="#D6B77B">THE HOUSE DEALER</text>
</svg>
```

## 12. Performance contract

Target 60 FPS on capable mid-range phones, not a guarantee. CSS transform for continuous float; Motion transform and opacity for reveal. Use small bounded compositor layers; avoid blanket permanent will-change, animated blur/filter/box-shadow, per-frame React setState, reflow, random per-frame changes, WebGL/Three.js, or new animation dependencies. Pause decorative loops on visibility change/offscreen. Cancel timers/animations/listeners on unmount. Preserve offline PWA assets; links require internet, but card reveal does not. No extra API requests. Measure frames and dropped frames on real devices where possible; report actual device/browser and limitations. Do not claim battery savings without measurement.

## 13. QA acceptance matrix

Test 320×568, 360×640, 390×844, 480×270, 568×320, 667×375, 740×360, 844×390, 932×430, 1280×720, 1440×900; tablet and desktop larger sizes as supported. Verify Chromium and WebKit/Safari where available, plus physical Android/iOS if possible.

- Existing Home layout and exact card assets remain unchanged; only fifth card is interactive.
- Five cards breathe subtly on both desktop/mobile; no transform conflicts or fan layout shift.
- Glint remains subtle, no repeated loud pulse; stops when hidden or overlay active.
- Opening starts at actual source, flips without mirrored text, lands centered, no duplicate card flash.
- Return hits actual source; rotate/resize during OPENING, OPEN and CLOSING safely.
- Portfolio and GitHub links match exact URLs and open securely; clicks never dismiss accidentally.
- Close button, outside click, Escape, keyboard focus and focus restoration work.
- Rapid taps cannot create duplicate portals or inconsistent state.
- No page or internal card scrolling at required normal viewports, no clipped controls, safe-area clearance; inspect text enlargement separately.
- Reduced-motion fallback works, hidden document pauses loops, route unmount cleans resources.
- Offline Home and creator card work; no new API calls; existing CPU/online entry routes still work.
- Check animation frame timings and repeated open/close cycles for retained nodes/listeners.
- Run existing typecheck, lint, tests, Playwright and production build; do not weaken tests.
- Capture desktop and mobile before/after, portrait and landscape open card, and reveal/return video. Clearly distinguish browser emulation from physical device tests.

## 14. Antigravity master prompt (copy/paste)

Read `easteregg.md` completely before modifying anything. Inspect the existing Home Screen, five-card fan, medallion, actual card SVG assets, responsive layout, design tokens, fonts, motion infrastructure, accessibility utilities and PWA configuration. Implement only the two Home enhancements specified in this document: synchronized gentle mobile/desktop breathing and the interactive fifth-card creator Easter egg.

Preserve the actual Home composition and artwork. Use existing Emerald Luxury colors (#0B1412, #164B35, #D6B77B, #F0D69E, #FFFDF3) and Cinzel, Plus Jakarta Sans, JetBrains Mono. Do not replace existing cards with the simplified SVG examples. Use SVG A as the collector-face visual reference, SVG B for fan arrangement, SVG C for discovery hints and SVG D for foil. Build the collector face with semantic HTML/CSS and real interactive anchors, not a flattened picture or generic profile modal. Preserve 5:7 proportions and use the supplied portrait and landscape wireframes.

Use exact per-card amplitudes, sway values, phase offsets, 6400/7200ms float cycles, and occasional 650ms gold glint as specified. Separate fan placement, breathing, interactive lift and flip transforms. Pause continuous decoration when hidden or overlay active. Only the fifth card is a button.

Reveal JATIN / @SwamiCodes / THE HOUSE DEALER, default tagline “Built the table. Kept the poker face.”, Portfolio and GitHub with the exact links specified. Use the 820ms opening and 620ms return choreography, React portal, measured source/target geometry, separate Y-axis flip wrapper and separate backdrop. Prevent duplicate overlays, stale positions and mirrored faces. Support outside tap, close and Escape, focus management, reduced motion and orientation changes. Keep all links accessible and avoid scrolling at 360×640 and 844×390, as well as the other supported test viewports. Prioritize essential content over decorative detail in short landscape layouts.

No game-rule changes, no gameplay deck modifications, no backend/network changes, no unrelated screens, no new animation engine. Preserve offline functionality. Run the QA matrix, existing typecheck, lint, automated tests and production build. Produce a local report listing files changed, components reused, screenshots/videos, actual measured performance, responsive/accessibility results, tests and unverified limitations. Do not claim 60 FPS or physical-device verification without evidence. Do not deploy or push; stop for owner review.

## 15. Decision and verification note

This specification consolidates the previous discussion and suggested defaults (J♠, The House Dealer, tagline A, subtle gold glint). These are design choices rather than independently verified existing implementation details. The standalone SVG references reproduce the visual direction, not the live interactive chat previews; motion behavior is specified separately for React implementation. Responsive sizing has been clarified to account for target viewport and safe-area limitations. No local application source has been changed by creating this document. Final rendering, zero-scroll fit, performance, accessibility and browser compatibility remain subject to actual implementation/testing.
