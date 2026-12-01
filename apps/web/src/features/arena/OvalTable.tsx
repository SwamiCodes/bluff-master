import { useId } from 'react';

export interface OvalTableProps {
  insetX: number;
  top: number;
  bottom: number;
}

/**
 * Premium horizontal emerald felt oval table (Layer 2 in arena hierarchy).
 * Extends downward behind the local card rack so the table and hand share one
 * cohesive physical surface with zero dead horizontal gap.
 */
export function OvalTable({ insetX, top, bottom }: OvalTableProps) {
  const weaveId = useId();

  return (
    <div
      data-testid="oval-table"
      style={{
        left: `${insetX}px`,
        right: `${insetX}px`,
        top: `${top}px`,
        bottom: `${bottom}px`,
        borderRadius: '44% / 50%',
      }}
      className="pointer-events-none absolute z-10 border-[5px] border-trim-dark bg-[radial-gradient(ellipse_at_50%_44%,var(--felt-light)_0%,var(--felt-base)_72%,#0F3525_100%)] shadow-[0_16px_38px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(214,183,123,0.42),inset_0_12px_30px_rgba(0,0,0,0.28)]"
    >
      {/* Subtle lightweight SVG felt weave texture */}
      <svg
        aria-hidden="true"
        style={{ borderRadius: '44% / 50%' }}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
      >
        <defs>
          <pattern id={weaveId} width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M 0 3 H 6 M 3 0 V 6" stroke="#FFFDF3" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${weaveId})`} />
      </svg>

      {/* Inner gold hairline table ring */}
      <div
        aria-hidden="true"
        style={{ borderRadius: '44% / 50%' }}
        className="pointer-events-none absolute inset-2.5 border border-gold/25"
      />

      {/* Subtle embossed felt watermark positioned cleanly above the fan */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[68%] left-1/2 -translate-x-1/2 select-none text-[10px] font-semibold tracking-[0.28em] text-gold/20 uppercase"
      >
        FREE ARENA
      </span>
    </div>
  );
}
