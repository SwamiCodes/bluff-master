# Free Arena Card Assets — Provenance & Licensing (v1)

- **Origin:** 100% original SVG vector artwork authored for Free Arena in Milestone M1.
- **Approved Rank Typography:** Option A (Reference-Inspired Classic Condensed) — original SVG `<path>` vectors defined in `apps/web/src/features/cards/rankGlyphs.ts`. Zero external font files, zero CDN dependencies, and zero reliance on OS/system fonts.
- **Suit Symbols:** Original monochrome-distinct vector paths (`spades`, `hearts`, `clubs`, `diamonds`) defined in `apps/web/src/features/cards/suitPaths.ts`. No emoji glyphs.
- **Complete 52-Card Deck (`faces/`):**
  - 4 Aces (`A♠` ornate filigree medallion, `A♥`, `A♣`, `A♦`).
  - 36 Numbered Cards (`2–10` × 4 suits) with conventional traditional pip counts and mirrored lower pip arrangements.
  - 12 Distinct Suit-Specific Royal Court Illustrations (`K/Q/J` × `spades/hearts/clubs/diamonds`) with unique traditional props, palettes, and double-ended symmetry.
- **Universal Card Back (`back.svg`):** Original 180-degree rotationally symmetric Free Arena emerald/gold back. Identical for all 52 faces and two-deck copies.
- **Reproducible Export:** Generated directly from source React SVG components via `node apps/web/scripts/export-card-svgs.mjs`.
- **Status:** Complete 52-card deck + universal back generated for M1 final review.
