import { SUIT_PATHS } from '../cards';

export interface FounderEmblemProps {
  gradientId: string;
  ultraShort?: boolean;
}

/**
 * Restrained Luxury Crowned Spade + Botanical Laurel Wreath Emblem (Royal Emerald Founder Card).
 * - Pure geometric SVG paths in a crisp 200x160 coordinate system — zero bitmap blur at any viewport.
 * - Matches the restrained Champagne Gold (#D6B77B) + Foil Highlight (#F0D69E) palette.
 */
export function FounderEmblem({ gradientId, ultraShort = false }: FounderEmblemProps) {
  const crownGradId = `${gradientId}-crown`;
  const laurelGradId = `${gradientId}-laurel`;

  // Symmetrical laurel leaf angles around the left arc of the medallion (mirrored for right arc)
  const leftLeaves = [
    { x: 52, y: 129, rot: 46, scale: 0.78 },
    { x: 43, y: 117, rot: 32, scale: 0.9 },
    { x: 37, y: 103, rot: 18, scale: 0.98 },
    { x: 35, y: 88, rot: 4, scale: 1.0 },
    { x: 38, y: 73, rot: -12, scale: 0.92 },
    { x: 44, y: 60, rot: -28, scale: 0.8 },
  ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 154"
      style={{
        width: ultraShort ? 'clamp(56px, 34cqi, 84px)' : 'clamp(74px, 45cqi, 162px)',
        height: 'auto',
      }}
      className="shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8C6939" />
          <stop offset="26%" stopColor="#F0D69E" />
          <stop offset="52%" stopColor="#D6B77B" />
          <stop offset="78%" stopColor="#B18D51" />
          <stop offset="100%" stopColor="#F0D69E" />
        </linearGradient>
        <linearGradient id={crownGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B89457" />
          <stop offset="40%" stopColor="#F0D69E" />
          <stop offset="72%" stopColor="#D6B77B" />
          <stop offset="100%" stopColor="#F0D69E" />
        </linearGradient>
        <linearGradient id={laurelGradId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#9A7742" />
          <stop offset="50%" stopColor="#D6B77B" />
          <stop offset="100%" stopColor="#F0D69E" />
        </linearGradient>
      </defs>

      {/* Subtle Restrained Royal Crown perched cleanly above the medallion */}
      <g transform="translate(100, 14)">
        {/* Crown body (classic 3-peak heraldic silhouette) */}
        <path
          d="M -21 16 L -24 2 L -11 9 L 0 -5 L 11 9 L 24 2 L 21 16 Z"
          fill={`url(#${crownGradId})`}
          stroke="#F0D69E"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        {/* Crown base band */}
        <rect
          x="-21"
          y="18.5"
          width="42"
          height="3.2"
          rx="1.6"
          fill={`url(#${crownGradId})`}
        />
        {/* Crown peak pearls */}
        <circle cx="-24" cy="0" r="2.2" fill="#F0D69E" />
        <circle cx="0" cy="-7.5" r="2.8" fill="#F0D69E" />
        <circle cx="24" cy="0" r="2.2" fill="#F0D69E" />
      </g>

      {/* Left & Right Symmetrical Laurel Wreath Branches */}
      <g>
        {/* Left stem arc */}
        <path
          d="M 65 138 C 40 124 34 86 46 57"
          fill="none"
          stroke="#B89457"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Left leaves */}
        {leftLeaves.map((leaf, i) => (
          <g
            key={`l-${i}`}
            transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot}) scale(${leaf.scale})`}
          >
            <path
              d="M 0 0 C -5 -4 -6 -11 0 -16 C 6 -11 5 -4 0 0 Z"
              fill={`url(#${laurelGradId})`}
            />
          </g>
        ))}

        {/* Right mirrored branch & leaves */}
        <g transform="translate(200, 0) scale(-1, 1)">
          <path
            d="M 65 138 C 40 124 34 86 46 57"
            fill="none"
            stroke="#B89457"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          {leftLeaves.map((leaf, i) => (
            <g
              key={`r-${i}`}
              transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot}) scale(${leaf.scale})`}
            >
              <path
                d="M 0 0 C -5 -4 -6 -11 0 -16 C 6 -11 5 -4 0 0 Z"
                fill={`url(#${laurelGradId})`}
              />
            </g>
          ))}
        </g>

        {/* Bottom wreath tie diamond */}
        <path d="M 100 144 L 104 148 L 100 152 L 96 148 Z" fill="#D6B77B" opacity="0.9" />
      </g>

      {/* Center Circular Medallion — Deep Royal Emerald Core + Champagne Gold Double Rim */}
      <circle
        cx="100"
        cy="94"
        r="46"
        fill="#0A2117"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.2"
      />
      <circle
        cx="100"
        cy="94"
        r="39.5"
        fill="none"
        stroke="#D6B77B"
        strokeWidth="1"
        strokeDasharray="2 4.5"
        opacity="0.72"
      />

      {/* Embossed Foil Spade Centered Inside Medallion */}
      <g transform="translate(74, 68) scale(2.167)">
        <path d={SUIT_PATHS.spades} fill={`url(#${gradientId})`} />
      </g>
    </svg>
  );
}
