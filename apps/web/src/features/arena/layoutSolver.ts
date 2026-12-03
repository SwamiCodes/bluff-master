export type LayoutTier = 'extreme' | 'compact' | 'standard' | 'spacious';
export type ActionTrayPlacement = 'side' | 'inline';
export type SeatZone = 'left' | 'upper-left' | 'top' | 'upper-right' | 'right';

export interface SeatPlacement {
  /** Index within opponents array (0 = P2, next clockwise after local player) */
  opponentIndex: number;
  /** Normalized anchor within the upper-middle seat stage (0..1) */
  xPct: number;
  yPct: number;
  zone: SeatZone;
  compact: boolean;
}

export interface FanGeometry {
  cardWidth: number;
  cardHeight: number;
  spacing: number;
  overlapRatio: number;
  maxAngle: number;
  arcDepth: number;
  lift: number;
  needsScroll: boolean;
  contentWidth: number;
  rackHeight: number;
  availableWidth: number;
}

export interface ArenaLayoutSolution {
  tier: LayoutTier;
  /** Bounded arena content width (caps wide desktops at 1280px) */
  arenaWidth: number;
  arenaHeight: number;
  topBarHeight: number;
  bottomBandHeight: number;
  /** Unobstructed upper-middle stage height above the local fan for seats and CenterPile */
  stageHeight: number;
  actionTrayPlacement: ActionTrayPlacement;
  actionTrayWidth: number;
  localHudWidth: number;
  seatCompact: boolean;
  /** Hybrid opponent seat placements in cyclic clockwise order (P2..PN) */
  opponentSeats: SeatPlacement[];
  /** Extended emerald oval coordinates relative to the full arena container */
  ovalInsetX: number;
  ovalTop: number;
  /** Small bottom offset so the oval's lower rim extends intentionally behind the local FanHand */
  ovalBottom: number;
  fan: FanGeometry;
}

/**
 * Hybrid seating anchors in cyclic clockwise order from local bottom-center:
 * P2 starts left/upper-left, progressing across top to right (WIREFRAMES.md §6, RESPONSIVE.md §5).
 */
const HYBRID_SEAT_ANCHORS: Record<number, readonly { x: number; y: number; zone: SeatZone }[]> = {
  1: [{ x: 0.5, y: 0.12, zone: 'top' }],
  2: [
    { x: 0.22, y: 0.18, zone: 'upper-left' },
    { x: 0.78, y: 0.18, zone: 'upper-right' },
  ],
  3: [
    { x: 0.09, y: 0.54, zone: 'left' },
    { x: 0.5, y: 0.11, zone: 'top' },
    { x: 0.91, y: 0.54, zone: 'right' },
  ],
  4: [
    { x: 0.09, y: 0.56, zone: 'left' },
    { x: 0.31, y: 0.12, zone: 'upper-left' },
    { x: 0.69, y: 0.12, zone: 'upper-right' },
    { x: 0.91, y: 0.56, zone: 'right' },
  ],
  5: [
    { x: 0.09, y: 0.58, zone: 'left' },
    { x: 0.24, y: 0.15, zone: 'upper-left' },
    { x: 0.5, y: 0.1, zone: 'top' },
    { x: 0.76, y: 0.15, zone: 'upper-right' },
    { x: 0.91, y: 0.58, zone: 'right' },
  ],
  6: [
    { x: 0.09, y: 0.68, zone: 'left' },
    { x: 0.14, y: 0.26, zone: 'upper-left' },
    { x: 0.38, y: 0.12, zone: 'top' },
    { x: 0.62, y: 0.12, zone: 'top' },
    { x: 0.86, y: 0.26, zone: 'upper-right' },
    { x: 0.91, y: 0.68, zone: 'right' },
  ],
  7: [
    { x: 0.09, y: 0.72, zone: 'left' },
    { x: 0.11, y: 0.32, zone: 'upper-left' },
    { x: 0.31, y: 0.12, zone: 'top' },
    { x: 0.5, y: 0.12, zone: 'top' },
    { x: 0.69, y: 0.12, zone: 'top' },
    { x: 0.89, y: 0.32, zone: 'upper-right' },
    { x: 0.91, y: 0.72, zone: 'right' },
  ],
};

function resolveTier(width: number, height: number): LayoutTier {
  if (height < 300 || width < 550) return 'extreme';
  if (height < 355 || width < 660) return 'compact';
  if (height < 520 || width < 1000) return 'standard';
  return 'spacious';
}

/**
 * Controlled-proportion curved fan geometry:
 * - Targets card height ~23–27% of usable landscape viewport height (capped on large desktops).
 * - Maintains ~45–55% overlap for normal hands (8–17 cards) with natural progressive arc & tilt.
 * - Progressively flattens and enables horizontal scrolling for large hands (26–104 cards).
 */
export function solveFanGeometry(
  handCount: number,
  availableWidth: number,
  viewportHeight: number,
  tier: LayoutTier,
): FanGeometry {
  const lift = tier === 'extreme' ? 12 : tier === 'compact' ? 15 : tier === 'standard' ? 18 : 22;

  // Target card height ~24.5% of landscape viewport height (strict 23-27% band on phones, capped on desktop)
  const targetHeightFraction =
    tier === 'extreme' ? 0.25 : tier === 'compact' ? 0.25 : tier === 'standard' ? 0.255 : 0.2;
  const rawCardHeight = Math.round(viewportHeight * targetHeightFraction);
  const clampedCardHeight = Math.max(66, Math.min(tier === 'spacious' ? 132 : 112, rawCardHeight));
  const cardWidth = Math.max(47, Math.round((clampedCardHeight * 5) / 7));
  const cardHeight = Math.round((cardWidth * 7) / 5);

  // Target ~48-52% overlap (spacing ~0.48-0.52 * cardWidth) for normal curved hands,
  // wider spacing for tiny hands (2-5), and strict exposed-index floor (~37% width, min 21px)
  const minExposedSpacing = Math.max(21, Math.round(cardWidth * 0.37));
  const preferredSpacing =
    handCount <= 5
      ? Math.round(cardWidth * 0.64)
      : handCount <= 17
        ? Math.round(cardWidth * 0.5)
        : Math.round(cardWidth * 0.44);

  const innerTrackWidth = Math.max(180, availableWidth - 20);
  let spacing = preferredSpacing;
  let needsScroll = false;

  if (handCount > 1) {
    const fitSpacing = Math.floor((innerTrackWidth - cardWidth) / (handCount - 1));
    if (fitSpacing >= minExposedSpacing) {
      spacing = Math.min(preferredSpacing, fitSpacing);
      needsScroll = false;
    } else {
      spacing = minExposedSpacing;
      needsScroll = true;
    }
  }

  const overlapRatio = handCount <= 1 ? 0 : Math.max(0, 1 - spacing / cardWidth);

  // Natural curved fan arc for normal hands (8-17 cards); progressively flattened for large scrolling hands
  const maxAngle =
    handCount <= 1
      ? 0
      : handCount <= 5
        ? 11
        : handCount <= 17 && !needsScroll
          ? tier === 'extreme'
            ? 14
            : 19
          : needsScroll
            ? 3
            : 10;

  const arcDepth =
    handCount <= 1
      ? 0
      : handCount <= 5
        ? 10
        : handCount <= 17 && !needsScroll
          ? tier === 'extreme'
            ? 12
            : 20
          : needsScroll
            ? 3
            : 10;

  const contentWidth =
    handCount <= 0 ? 0 : cardWidth + Math.max(0, handCount - 1) * spacing + 44;
  // Reserve full lift headroom above while lowering the fan closer to the bottom safe area without bottom clipping
  const rackHeight = cardHeight + lift + Math.round(arcDepth * 0.5) + 3;

  return {
    cardWidth,
    cardHeight,
    spacing,
    overlapRatio,
    maxAngle,
    arcDepth,
    lift,
    needsScroll,
    contentWidth,
    rackHeight,
    availableWidth,
  };
}

/**
 * Pure measured layout solver for the Free Arena landscape gameplay shell.
 * Extends the emerald oval table downward behind the local card rack to eliminate
 * the artificial gap while keeping seats, CenterPile, and ActionTray collision-free.
 */
export function solveArenaLayout(
  viewportWidth: number,
  viewportHeight: number,
  playerCount: number,
  handCount: number,
): ArenaLayoutSolution {
  const safeW = Math.max(320, Math.round(viewportWidth));
  const safeH = Math.max(240, Math.round(viewportHeight));

  const arenaWidth = Math.min(safeW, 1280);
  const arenaHeight = safeH;
  const tier = resolveTier(arenaWidth, arenaHeight);

  const topBarHeight =
    tier === 'extreme' ? 30 : tier === 'compact' ? 34 : tier === 'standard' ? 36 : 44;

  const actionTrayPlacement: ActionTrayPlacement =
    arenaWidth >= 600 && arenaHeight >= 310 ? 'side' : 'inline';
  const actionTrayWidth =
    actionTrayPlacement === 'side'
      ? tier === 'spacious'
        ? 152
        : tier === 'standard'
          ? 116
          : 108
      : arenaWidth;

  const localHudWidth =
    actionTrayPlacement === 'side'
      ? tier === 'spacious'
        ? 106
        : arenaWidth >= 740
          ? 92
          : 76
      : 0;
  const fanAvailableWidth =
    actionTrayPlacement === 'side'
      ? Math.max(220, arenaWidth - actionTrayWidth - localHudWidth - 16)
      : Math.max(240, arenaWidth - 12);

  const fan = solveFanGeometry(handCount, fanAvailableWidth, arenaHeight, tier);
  const inlineActionExtra = actionTrayPlacement === 'inline' ? (tier === 'extreme' ? 32 : 36) : 0;
  const bottomBandHeight = Math.max(
    actionTrayPlacement === 'side' ? 92 : tier === 'extreme' ? 80 : 88,
    fan.rackHeight + inlineActionExtra,
  );
  const stageHeight = Math.max(104, arenaHeight - topBarHeight - bottomBandHeight);

  const opponentCount = Math.max(1, Math.min(7, playerCount - 1));
  const rawAnchors = HYBRID_SEAT_ANCHORS[opponentCount] ?? [
    { x: 0.09, y: 0.54, zone: 'left' as const },
    { x: 0.5, y: 0.11, zone: 'top' as const },
    { x: 0.91, y: 0.54, zone: 'right' as const },
  ];
  const seatCompact = tier === 'extreme' || tier === 'compact' || opponentCount >= 5;

  const opponentSeats: SeatPlacement[] = rawAnchors.map((anchor, idx) => ({
    opponentIndex: idx,
    xPct: anchor.x,
    yPct: anchor.y,
    zone: anchor.zone,
    compact: seatCompact,
  }));

  const hasSideSeats = rawAnchors.some((a) => a.zone === 'left' || a.zone === 'right');
  const ovalInsetX = hasSideSeats
    ? seatCompact
      ? Math.max(28, Math.round(arenaWidth * 0.048))
      : Math.max(42, Math.round(arenaWidth * 0.06))
    : Math.max(22, Math.round(arenaWidth * 0.045));

  // Upper rim sits cleanly beneath top bar / top seats
  const ovalTop = topBarHeight + (tier === 'extreme' ? 16 : seatCompact ? 22 : 26);

  // Lower rim extends intentionally behind the lowered local FanHand (eliminating the dead horizontal strip)
  const ovalBottom =
    actionTrayPlacement === 'inline'
      ? Math.max(12, Math.round(fan.cardHeight * 0.32))
      : Math.max(14, Math.round(fan.cardHeight * 0.28));

  return {
    tier,
    arenaWidth,
    arenaHeight,
    topBarHeight,
    bottomBandHeight,
    stageHeight,
    actionTrayPlacement,
    actionTrayWidth,
    localHudWidth,
    seatCompact,
    opponentSeats,
    ovalInsetX,
    ovalTop,
    ovalBottom,
    fan,
  };
}
