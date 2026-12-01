import { useId } from 'react';
import type { Suit } from '@free-arena/contracts';
import { SuitIconGroup } from './SuitSymbol';

export interface CourtArtworkProps {
  rank: 'K' | 'Q' | 'J';
  suit: Suit;
}

const ROYAL_PALETTE = {
  crimson: '#B81D24',
  crimsonDeep: '#8A1219',
  gold: '#D6B05C',
  goldDeep: '#9D7B2F',
  navy: '#1E3F66',
  emerald: '#1B5E42',
  skin: '#F3D5B5',
  ivory: '#FFFDF3',
  ink: '#171717',
  steel: '#DCE3EA',
  steelShade: '#8F9BA8',
} as const;

interface SuitRoyalTheme {
  cloak: string;
  surcoat: string;
  accent: string;
  hair: string;
  backdropTint: string;
}

const SUIT_THEMES: Record<Suit, SuitRoyalTheme> = {
  spades: {
    cloak: ROYAL_PALETTE.navy,
    surcoat: ROYAL_PALETTE.crimson,
    accent: ROYAL_PALETTE.gold,
    hair: '#382B22',
    backdropTint: '#E9EEF4',
  },
  hearts: {
    cloak: ROYAL_PALETTE.crimson,
    surcoat: ROYAL_PALETTE.navy,
    accent: ROYAL_PALETTE.gold,
    hair: '#694626',
    backdropTint: '#F9ECEC',
  },
  clubs: {
    cloak: ROYAL_PALETTE.crimson,
    surcoat: ROYAL_PALETTE.emerald,
    accent: ROYAL_PALETTE.gold,
    hair: '#4A3525',
    backdropTint: '#EAF4EE',
  },
  diamonds: {
    cloak: ROYAL_PALETTE.crimsonDeep,
    surcoat: ROYAL_PALETTE.gold,
    accent: ROYAL_PALETTE.navy,
    hair: '#78502A',
    backdropTint: '#FBF5E4',
  },
};

function KingProp({ suit }: { suit: Suit }) {
  switch (suit) {
    case 'spades':
      // Upright broadsword
      return (
        <g data-royal-prop="spades-broadsword">
          <path
            d="M 97 33 L 100 39 L 100 84 L 94 84 L 94 39 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="1"
          />
          <line x1="97" y1="36" x2="97" y2="83" stroke={ROYAL_PALETTE.steelShade} strokeWidth="0.9" />
          <rect
            x="90.5"
            y="83"
            width="13"
            height="3.2"
            rx="1"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <rect
            x="95.4"
            y="86.2"
            width="3.2"
            height="7"
            fill={ROYAL_PALETTE.navy}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.8"
          />
        </g>
      );
    case 'hearts':
      // Classic King of Hearts raised sword angled behind the crown
      return (
        <g data-royal-prop="hearts-raised-sword">
          <path
            d="M 55 43 L 94 35 L 98 37.5 L 94 40 L 55 47 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.95"
          />
          <rect
            x="93"
            y="33"
            width="3"
            height="10"
            rx="1"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.85"
          />
          <circle cx="99.5" cy="38" r="2.1" fill={ROYAL_PALETTE.crimson} stroke={ROYAL_PALETTE.ink} strokeWidth="0.8" />
        </g>
      );
    case 'clubs':
      // Upright sword + golden sovereign orb
      return (
        <g data-royal-prop="clubs-orb-and-sword">
          <path
            d="M 97 34 L 99.5 39 L 99.5 84 L 94.5 84 L 94.5 39 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="1"
          />
          <rect
            x="91"
            y="83"
            width="12"
            height="3"
            rx="1"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <circle cx="51" cy="85" r="6" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="1" />
          <path d="M 51 75 V 79 M 48.5 77 H 53.5" stroke={ROYAL_PALETTE.ink} strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case 'diamonds':
      // Ceremonial battle-axe
      return (
        <g data-royal-prop="diamonds-battleaxe">
          <line x1="97" y1="36" x2="97" y2="96" stroke={ROYAL_PALETTE.goldDeep} strokeWidth="2.4" />
          <path
            d="M 97 40 C 104 39 107 45 107 52 C 107 59 103 63 97 61 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="1"
          />
          <path
            d="M 97 46 L 91 49 L 97 53 Z"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.8"
          />
        </g>
      );
  }
}

function KingHalfFigure({ suit }: { suit: Suit }) {
  const theme = SUIT_THEMES[suit];
  return (
    <g>
      <rect x="40" y="28" width="70" height="77" fill="#FAF4E3" />
      <path d="M 40 94 L 110 72 L 110 105 L 40 105 Z" fill={theme.backdropTint} opacity="0.7" />

      {/* Royal cloak & shoulders */}
      <path
        d="M 42 105 C 44 84 54 74 75 74 C 96 74 106 84 108 105 Z"
        fill={theme.cloak}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.2"
      />
      {/* Surcoat center panel */}
      <path
        d="M 59 75 L 91 75 L 95 105 L 55 105 Z"
        fill={theme.surcoat}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      {/* Suit-specific brocade pattern */}
      <path
        d="M 60 76 L 90 105 M 90 76 L 60 105"
        stroke={theme.accent}
        strokeWidth="3.0"
      />
      <polygon
        points="75,82 81,90 75,98 69,90"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Ermine collar */}
      <path
        d="M 57 73 Q 75 82 93 73 L 91 79 Q 75 87 59 79 Z"
        fill={ROYAL_PALETTE.ivory}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1"
      />
      <circle cx="66" cy="78" r="1" fill={ROYAL_PALETTE.ink} />
      <circle cx="75" cy="80.5" r="1" fill={ROYAL_PALETTE.ink} />
      <circle cx="84" cy="78" r="1" fill={ROYAL_PALETTE.ink} />

      {/* Behind-crown sword renders behind head for King of Hearts */}
      {suit === 'hearts' ? <KingProp suit="hearts" /> : null}

      {/* Hair & full royal beard */}
      <path
        d="M 59 54 C 57 62 59 70 64 73 L 86 73 C 91 70 93 62 91 54 Z"
        fill={theme.hair}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1"
      />
      {/* Face */}
      <path
        d="M 64 51 C 64 46 86 46 86 51 L 85 65 C 85 71 79 74 75 74 C 71 74 65 71 65 65 Z"
        fill={ROYAL_PALETTE.skin}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      {/* Mustache & trimmed beard */}
      <path
        d="M 65 63 C 68 62 72 63 75 65 C 78 63 82 62 85 63 C 85 70 80 74.5 75 74.5 C 70 74.5 65 70 65 63 Z"
        fill={theme.hair}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Facial features */}
      <circle cx="70.5" cy="56.5" r="1.2" fill={ROYAL_PALETTE.ink} />
      <circle cx="79.5" cy="56.5" r="1.2" fill={ROYAL_PALETTE.ink} />
      <path
        d="M 68 53.5 Q 70.5 52.3 73 53.5 M 77 53.5 Q 79.5 52.3 82 53.5 M 75 56 L 74.3 61 L 76.2 61"
        fill="none"
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* Five-point royal crown */}
      <path
        d="M 62 49 L 60 36 L 67 42 L 75 33 L 83 42 L 90 36 L 88 49 Z"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <rect
        x="62"
        y="46.5"
        width="26"
        height="3.5"
        fill={theme.cloak}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      <circle cx="75" cy="48.2" r="1.1" fill={ROYAL_PALETTE.gold} />
      <circle cx="67.5" cy="48.2" r="0.9" fill={ROYAL_PALETTE.ivory} />
      <circle cx="82.5" cy="48.2" r="0.9" fill={ROYAL_PALETTE.ivory} />

      {suit !== 'hearts' ? <KingProp suit={suit} /> : null}
      <SuitIconGroup suit={suit} x={50} y={40} size={13} />
    </g>
  );
}

function QueenProp({ suit }: { suit: Suit }) {
  switch (suit) {
    case 'spades':
      // Golden royal scepter
      return (
        <g data-royal-prop="spades-scepter">
          <line x1="97" y1="42" x2="96" y2="94" stroke={ROYAL_PALETTE.goldDeep} strokeWidth="2.2" />
          <polygon
            points="97,35 101,41 97,46 93,41"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <circle cx="97" cy="41" r="1.4" fill={ROYAL_PALETTE.navy} />
        </g>
      );
    case 'hearts':
      // Classic Tudor rose
      return (
        <g data-royal-prop="hearts-tudor-rose">
          <line x1="96" y1="68" x2="95" y2="91" stroke="#2D6A4F" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="92" cy="79" rx="3.2" ry="1.6" transform="rotate(-25 92 79)" fill="#2D6A4F" />
          <circle cx="96" cy="63" r="6.2" fill={ROYAL_PALETTE.crimson} stroke={ROYAL_PALETTE.ink} strokeWidth="0.9" />
          <circle cx="96" cy="63" r="3.4" fill={ROYAL_PALETTE.ivory} stroke={ROYAL_PALETTE.crimsonDeep} strokeWidth="0.7" />
          <circle cx="96" cy="63" r="1.5" fill={ROYAL_PALETTE.gold} />
        </g>
      );
    case 'clubs':
      // Twin-blossom clover flower
      return (
        <g data-royal-prop="clubs-blossom">
          <line x1="96" y1="67" x2="95" y2="92" stroke="#1B5E42" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="96" cy="59" r="3.8" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="0.85" />
          <circle cx="92.5" cy="64" r="3.5" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="0.85" />
          <circle cx="99.5" cy="64" r="3.5" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="0.85" />
          <circle cx="96" cy="62.5" r="1.8" fill={ROYAL_PALETTE.crimson} />
        </g>
      );
    case 'diamonds':
      // Ornate golden court fan
      return (
        <g data-royal-prop="diamonds-fan">
          <path
            d="M 95 84 L 88 61 Q 96 56 105 62 Z"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.95"
          />
          <path
            d="M 95 84 L 92 60 M 95 84 L 97 59 M 95 84 L 101 61"
            stroke={ROYAL_PALETTE.crimsonDeep}
            strokeWidth="0.8"
          />
          <circle cx="95" cy="84" r="2" fill={ROYAL_PALETTE.crimson} stroke={ROYAL_PALETTE.ink} strokeWidth="0.7" />
        </g>
      );
  }
}

function QueenHalfFigure({ suit }: { suit: Suit }) {
  const theme = SUIT_THEMES[suit];
  return (
    <g>
      <rect x="40" y="28" width="70" height="77" fill="#FAF4E3" />
      <path d="M 40 96 L 110 74 L 110 105 L 40 105 Z" fill={theme.backdropTint} opacity="0.7" />

      {/* Flowing royal veil */}
      <path
        d="M 58 46 C 53 60 51 74 52 88 L 98 88 C 99 74 97 60 92 46 Z"
        fill={ROYAL_PALETTE.ivory}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      <path
        d="M 55 56 C 53 66 53 76 54 86 L 62 86 L 62 56 Z M 95 56 C 97 66 97 76 96 86 L 88 86 L 88 56 Z"
        fill={theme.surcoat}
        opacity="0.9"
      />

      {/* Royal gown & bodice */}
      <path
        d="M 43 105 C 46 84 56 75 75 75 C 94 75 104 84 107 105 Z"
        fill={theme.cloak}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.2"
      />
      {/* Gold embroidered stomacher */}
      <path
        d="M 64 76 L 86 76 L 82 105 L 68 105 Z"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1"
      />
      <path
        d="M 75 78 L 80 88 L 75 98 L 70 88 Z"
        fill={theme.surcoat}
        stroke={ROYAL_PALETTE.ivory}
        strokeWidth="0.8"
      />
      <path
        d="M 61 75 Q 75 83 89 75"
        fill="none"
        stroke={ROYAL_PALETTE.ivory}
        strokeWidth="2.4"
      />

      {/* Hair curls */}
      <path
        d="M 62 50 C 59 56 60 66 64 70 L 86 70 C 90 66 91 56 88 50 Z"
        fill={theme.hair}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Face */}
      <path
        d="M 65 51 C 65 46 85 46 85 51 L 84 64 C 84 70 79 73.5 75 73.5 C 71 73.5 66 70 66 64 Z"
        fill={ROYAL_PALETTE.skin}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      <circle cx="70.8" cy="57" r="1.1" fill={ROYAL_PALETTE.ink} />
      <circle cx="79.2" cy="57" r="1.1" fill={ROYAL_PALETTE.ink} />
      <path
        d="M 68.5 54 Q 70.8 53 73 54 M 77 54 Q 79.2 53 81.5 54 M 75 57.5 L 74.5 61.5 L 76 61.5"
        fill="none"
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.85"
        strokeLinecap="round"
      />
      <path
        d="M 72.2 66 Q 75 67.8 77.8 66"
        fill="none"
        stroke={ROYAL_PALETTE.crimson}
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Gold coronet */}
      <path
        d="M 63 48.5 L 62 37.5 L 68.5 42.5 L 75 34 L 81.5 42.5 L 88 37.5 L 87 48.5 Z"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="75" cy="34" r="1.6" fill={theme.cloak} stroke={ROYAL_PALETTE.ink} strokeWidth="0.6" />
      <circle cx="62" cy="37.5" r="1.3" fill={ROYAL_PALETTE.ivory} stroke={ROYAL_PALETTE.ink} strokeWidth="0.6" />
      <circle cx="88" cy="37.5" r="1.3" fill={ROYAL_PALETTE.ivory} stroke={ROYAL_PALETTE.ink} strokeWidth="0.6" />

      <QueenProp suit={suit} />
      <SuitIconGroup suit={suit} x={50} y={40} size={13} />
    </g>
  );
}

function JackProp({ suit }: { suit: Suit }) {
  switch (suit) {
    case 'spades':
      // Ceremonial curved spear / pike
      return (
        <g data-royal-prop="spades-pike">
          <line x1="97.5" y1="38" x2="97.5" y2="95" stroke={ROYAL_PALETTE.goldDeep} strokeWidth="2.2" />
          <path
            d="M 97.5 32 L 101.5 44 L 97.5 41 L 93.5 44 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <circle cx="97.5" cy="46" r="2" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="0.7" />
        </g>
      );
    case 'hearts':
      // Leafed branch / royal axe
      return (
        <g data-royal-prop="hearts-leaf-branch">
          <path
            d="M 96 93 Q 98 68 95 44"
            fill="none"
            stroke="#2D6A4F"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="92" cy="56" rx="4" ry="2.2" transform="rotate(-30 92 56)" fill="#2D6A4F" stroke={ROYAL_PALETTE.ink} strokeWidth="0.7" />
          <ellipse cx="99" cy="64" rx="4" ry="2.2" transform="rotate(25 99 64)" fill="#2D6A4F" stroke={ROYAL_PALETTE.ink} strokeWidth="0.7" />
          <ellipse cx="95" cy="44" rx="3.4" ry="4.5" fill={ROYAL_PALETTE.gold} stroke={ROYAL_PALETTE.ink} strokeWidth="0.8" />
        </g>
      );
    case 'clubs':
      // Golden arrow / lance
      return (
        <g data-royal-prop="clubs-golden-lance">
          <line x1="97" y1="36" x2="97" y2="94" stroke={ROYAL_PALETTE.gold} strokeWidth="2.4" />
          <polygon
            points="97,32 101.5,41 97,39 92.5,41"
            fill={ROYAL_PALETTE.gold}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <path
            d="M 94 74 L 97 70 L 100 74 M 94 79 L 97 75 L 100 79"
            fill="none"
            stroke={ROYAL_PALETTE.crimson}
            strokeWidth="1.2"
          />
        </g>
      );
    case 'diamonds':
      // Ceremonial halberd
      return (
        <g data-royal-prop="diamonds-halberd">
          <line x1="97.5" y1="36" x2="97.5" y2="95" stroke={ROYAL_PALETTE.goldDeep} strokeWidth="2.2" />
          <path
            d="M 97.5 34 L 101 44 L 97.5 48 L 94 44 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
          <path
            d="M 97.5 47 C 103 48 105 53 104 59 C 101 57 99 56 97.5 57 Z"
            fill={ROYAL_PALETTE.steel}
            stroke={ROYAL_PALETTE.ink}
            strokeWidth="0.9"
          />
        </g>
      );
  }
}

function JackHalfFigure({ suit }: { suit: Suit }) {
  const theme = SUIT_THEMES[suit];
  const plumeColor = suit === 'clubs' ? ROYAL_PALETTE.gold : ROYAL_PALETTE.ivory;

  return (
    <g>
      <rect x="40" y="28" width="70" height="77" fill="#FAF4E3" />
      <path d="M 40 94 L 110 74 L 110 105 L 40 105 Z" fill={theme.backdropTint} opacity="0.7" />

      {/* Royal doublet */}
      <path
        d="M 43 105 C 46 84 56 75 75 75 C 94 75 104 84 107 105 Z"
        fill={theme.surcoat}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.2"
      />
      {/* Quartered trim */}
      <path
        d="M 75 75 L 93 77 L 98 105 L 75 105 Z"
        fill={theme.cloak}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1"
      />
      <rect
        x="72.5"
        y="76"
        width="5"
        height="29"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Pleated white ruff collar */}
      <path
        d="M 59 74 Q 67 80 75 76 Q 83 80 91 74 L 89 80 Q 75 85 61 80 Z"
        fill={ROYAL_PALETTE.ivory}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1"
      />

      {/* Pageboy hair */}
      <path
        d="M 61 52 C 58 58 59 66 63 70 L 87 70 C 91 66 92 58 89 52 Z"
        fill={theme.hair}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Youthful face */}
      <path
        d="M 65 51 C 65 46 85 46 85 51 L 84 65 C 84 71 79 74 75 74 C 71 74 66 71 66 65 Z"
        fill={ROYAL_PALETTE.skin}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      <circle cx="70.8" cy="57" r="1.15" fill={ROYAL_PALETTE.ink} />
      <circle cx="79.2" cy="57" r="1.15" fill={ROYAL_PALETTE.ink} />
      <path
        d="M 68.5 54 Q 70.8 53 73 54 M 77 54 Q 79.2 53 81.5 54 M 75 57.5 L 74.5 62 L 76.2 62 M 72 66.5 Q 75 68 78 66.5"
        fill="none"
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* Velvet plumed knave cap */}
      <path
        d="M 60 50 C 59 38 69 34 78 35 C 87 36 91 42 90 50 Z"
        fill={theme.cloak}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="1.1"
      />
      <path
        d="M 60 48.5 Q 75 45 90 48.5 L 89 52 Q 75 49 61 52 Z"
        fill={ROYAL_PALETTE.gold}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />
      {/* Plume feather */}
      <path
        d="M 83 38 C 91 31 98 31 102 36 C 96 36 91 39 87 43 Z"
        fill={plumeColor}
        stroke={ROYAL_PALETTE.ink}
        strokeWidth="0.9"
      />

      <JackProp suit={suit} />
      <SuitIconGroup suit={suit} x={50} y={40} size={13} />
    </g>
  );
}

/**
 * All 12 distinct suit-specific double-ended traditional royal illustrations
 * (K/Q/J × spades/hearts/clubs/diamonds) inside the 150 × 210 card face.
 */
export function CourtArtwork({ rank, suit }: CourtArtworkProps) {
  const clipId = useId();
  const topClipId = `${clipId}-top`;
  const bottomClipId = `${clipId}-bottom`;

  const renderHalf = () => {
    switch (rank) {
      case 'K':
        return <KingHalfFigure suit={suit} />;
      case 'Q':
        return <QueenHalfFigure suit={suit} />;
      case 'J':
        return <JackHalfFigure suit={suit} />;
    }
  };

  return (
    <g data-court-artwork={`${rank}-${suit}`} data-court-variant={`${rank}-${suit}`}>
      <defs>
        <clipPath id={topClipId}>
          <rect x="40" y="28" width="70" height="77" />
        </clipPath>
        <clipPath id={bottomClipId}>
          <rect x="40" y="105" width="70" height="77" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${topClipId})`}>{renderHalf()}</g>

      <g clipPath={`url(#${bottomClipId})`}>
        <g transform="rotate(180 75 105)">{renderHalf()}</g>
      </g>

      <line
        x1="40"
        y1="105"
        x2="110"
        y2="105"
        stroke={ROYAL_PALETTE.goldDeep}
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />

      <rect
        x="40"
        y="28"
        width="70"
        height="154"
        rx="2"
        fill="none"
        stroke={ROYAL_PALETTE.goldDeep}
        strokeWidth="1.2"
      />
      <rect
        x="42"
        y="30"
        width="66"
        height="150"
        rx="1"
        fill="none"
        stroke={ROYAL_PALETTE.ink}
        strokeOpacity="0.25"
        strokeWidth="0.6"
      />
    </g>
  );
}
