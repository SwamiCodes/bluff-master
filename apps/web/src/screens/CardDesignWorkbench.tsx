import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpDown, Eye, RotateCw, Trash2 } from 'lucide-react';
import { RANKS, SUITS, type VisibleCard } from '@free-arena/contracts';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import {
  CardCountBadge,
  GameButton,
  SegmentedControl,
  StatusPill,
} from '../components/ui';
import {
  COURT_12,
  CardBack,
  CardFlipPreview,
  DECK_52,
  FanRackPreview,
  PlayingCard,
  STUDY_SAMPLE_RANKS,
  StandaloneRankGlyph,
  TYPOGRAPHY_STUDIES,
  type TypographyStudyId,
} from '../features/cards';

const REP_AS: VisibleCard = { id: 'rep-as', rank: 'A', suit: 'spades' };
const REP_10H: VisibleCard = { id: 'rep-10h', rank: '10', suit: 'hearts' };
const REP_KC: VisibleCard = { id: 'rep-kc', rank: 'K', suit: 'clubs' };
const REP_QH: VisibleCard = { id: 'rep-qh', rank: 'Q', suit: 'hearts' };
const REP_JD: VisibleCard = { id: 'rep-jd', rank: 'J', suit: 'diamonds' };

const REPRESENTATIVE_CARDS: readonly VisibleCard[] = [
  REP_AS,
  REP_10H,
  REP_KC,
  REP_QH,
  REP_JD,
] as const;

const DEFAULT_VIEWPORT: ViewportPreset = {
  id: '740x360',
  label: '740×360',
  width: 740,
  height: 360,
  kind: 'mobile',
};

type HandSizePreset = '5' | '13' | '26' | '52' | '104';

interface ViewportPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  kind: 'mobile' | 'tablet' | 'desktop';
}

const VIEWPORT_PRESETS: readonly ViewportPreset[] = [
  { id: '480x270', label: '480×270', width: 480, height: 270, kind: 'mobile' },
  { id: '568x320', label: '568×320', width: 568, height: 320, kind: 'mobile' },
  { id: '640x360', label: '640×360', width: 640, height: 360, kind: 'mobile' },
  { id: '667x375', label: '667×375', width: 667, height: 375, kind: 'mobile' },
  { id: '740x360', label: '740×360', width: 740, height: 360, kind: 'mobile' },
  { id: '844x390', label: '844×390', width: 844, height: 390, kind: 'mobile' },
  { id: '932x430', label: '932×430', width: 932, height: 430, kind: 'mobile' },
  { id: '1024x768', label: '1024×768', width: 1024, height: 768, kind: 'tablet' },
  { id: '1280x720', label: '1280×720', width: 1280, height: 720, kind: 'desktop' },
];

const RANK_ORDER = new Map(RANKS.map((r, i) => [r, i]));
const SUIT_ORDER = new Map(SUITS.map((s, i) => [s, i]));

/**
 * Builds a deterministic hand of `size` cards with the 5 representative cards
 * placed prominently in the first 13 cards so M1 visual review always inspects them.
 */
function buildStudyHand(size: number): VisibleCard[] {
  const deckCount = size > 52 ? 2 : 1;
  const result: VisibleCard[] = [...REPRESENTATIVE_CARDS];
  const usedFirstDeck = new Set(REPRESENTATIVE_CARDS.map((c) => `${c.suit}-${c.rank}`));

  for (let d = 0; d < deckCount; d += 1) {
    for (const rank of RANKS) {
      for (const suit of SUITS) {
        if (d === 0 && usedFirstDeck.has(`${suit}-${rank}`)) continue;
        result.push({
          id: `study-d${d + 1}-${suit}-${rank}`,
          rank,
          suit,
        });
      }
    }
  }
  return result.slice(0, size);
}

/**
 * Development-only Milestone M1 Card Design Workbench.
 * Presents 3 SVG path typography studies, 6 representative card samples,
 * 7 card presentation states, mobile-scale previews, and an interactive curved fan study.
 */
export function CardDesignWorkbench() {
  const [activeStudy, setActiveStudy] = useState<TypographyStudyId>('optionA');
  const [handSize, setHandSize] = useState<HandSizePreset>('13');
  const [viewportId, setViewportId] = useState<string>('740x360');
  const [showBacksInRack, setShowBacksInRack] = useState(false);
  const [sortedByRank, setSortedByRank] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(['rep-10h', 'rep-kc']);
  const [flipFaceUp, setFlipFaceUp] = useState(true);
  const [capNotice, setCapNotice] = useState<string | null>(null);

  const viewport =
    VIEWPORT_PRESETS.find((v) => v.id === viewportId) ?? DEFAULT_VIEWPORT;

  const baseHand = useMemo(() => buildStudyHand(Number(handSize)), [handSize]);
  const displayHand = useMemo(() => {
    if (!sortedByRank) return baseHand;
    return [...baseHand].sort((a, b) => {
      const rankDiff = (RANK_ORDER.get(a.rank) ?? 0) - (RANK_ORDER.get(b.rank) ?? 0);
      if (rankDiff !== 0) return rankDiff;
      const suitDiff = (SUIT_ORDER.get(a.suit) ?? 0) - (SUIT_ORDER.get(b.suit) ?? 0);
      if (suitDiff !== 0) return suitDiff;
      return a.id.localeCompare(b.id);
    });
  }, [baseHand, sortedByRank]);

  const maxSelectable = Number(handSize) > 52 ? 8 : 4;

  const handleToggleCard = (cardId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        setCapNotice(null);
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= maxSelectable) {
        setCapNotice(`Maximum ${maxSelectable} cards selected (${maxSelectable === 8 ? '2-deck' : '1-deck'} cap)`);
        return prev;
      }
      setCapNotice(null);
      return [...prev, cardId];
    });
  };

  return (
    <PortraitShell maxWidthClass="max-w-6xl">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Card Design Workbench
            </h1>
            <StatusPill tone="success">M1 · Complete 52-Card Deck + 12 Royal Courts</StatusPill>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Approved Option A classic condensed SVG typography, all 52 original card faces, 12
            distinct suit-specific royal illustrations, universal card back, visual states, and
            mobile-landscape curved fan preview.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] border border-border-control bg-surface px-3.5 text-sm font-semibold text-text-primary hover:bg-surface-raised"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>M0 Workbench</span>
          </Link>
        </div>
      </header>

      {/* Section 1: Side-by-side Typography Approval Studies */}
      <section
        id="typography-studies"
        className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              1. Typography Approval Studies (Pure SVG Paths)
            </h2>
            <p className="text-xs text-text-secondary">
              Comparing A, K, Q, J, 10, 3, 6, and 9 across three handcrafted SVG path families. Zero
              browser or OS font dependency.
            </p>
          </div>
          <SegmentedControl
            label="Active study for cards below"
            value={activeStudy}
            onChange={setActiveStudy}
            options={TYPOGRAPHY_STUDIES.map((s) => ({
              value: s.id,
              label: s.id === 'optionA' ? 'Option A' : s.id === 'optionB' ? 'Option B' : 'Option C',
            }))}
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {TYPOGRAPHY_STUDIES.map((study) => {
            const isSelected = study.id === activeStudy;
            return (
              <div
                key={study.id}
                data-testid={`typography-study-${study.id}`}
                className={[
                  'flex flex-col gap-3 rounded-[var(--radius-control)] border p-3.5 transition-colors',
                  isSelected
                    ? 'border-gold bg-surface-raised shadow-[var(--shadow-selection)]'
                    : 'border-border-subtle bg-arena-bg/60',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">{study.name}</h3>
                    <p className="mt-0.5 text-xs text-text-secondary">{study.description}</p>
                  </div>
                  <GameButton
                    size="sm"
                    variant={isSelected ? 'primary' : 'secondary'}
                    onClick={() => {
                      setActiveStudy(study.id);
                    }}
                  >
                    {isSelected ? 'Active' : 'Use'}
                  </GameButton>
                </div>

                {/* Large ivory glyph tiles for A, K, Q, J, 10, 3, 6, 9 */}
                <div className="grid grid-cols-4 gap-2">
                  {STUDY_SAMPLE_RANKS.map((rank, idx) => {
                    const isRed = idx % 2 === 1;
                    return (
                      <div
                        key={rank}
                        className="flex flex-col items-center justify-center rounded-lg border border-[#B4B5AC] bg-card-face py-2 shadow-sm"
                      >
                        <StandaloneRankGlyph
                          rank={rank}
                          study={study.id}
                          color={isRed ? '#C81020' : '#111111'}
                          className="h-11 w-8"
                        />
                        <span className="mt-0.5 text-[10px] font-medium text-[#555]">{rank}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Overlapping phone-scale strip preview (52px cards) */}
                <div>
                  <div className="mb-1.5 text-[11px] font-medium text-text-muted">
                    Phone-scale overlap check (52px width)
                  </div>
                  <div className="flex items-center overflow-x-auto rounded-lg bg-felt-base/90 px-3 py-2.5">
                    {REPRESENTATIVE_CARDS.map((card, idx) => (
                      <div
                        key={`${study.id}-${card.id}`}
                        style={{ marginLeft: idx === 0 ? 0 : '-28px', zIndex: idx + 1 }}
                      >
                        <PlayingCard
                          card={card}
                          study={study.id}
                          width={52}
                          interactive={false}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Representative Card Artwork (6 Samples) */}
      <section
        id="representative-artwork"
        className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              2. Representative Card Artwork (Full-Size Comparison)
            </h2>
            <p className="text-xs text-text-secondary">
              Ace of Spades, 10 of Hearts (traditional 10-pip layout), King of Clubs, Queen of
              Hearts, Jack of Diamonds (double-ended royal illustrations), and Free Arena branded
              card back.
            </p>
          </div>
          <StatusPill tone="gold">
            Showing {TYPOGRAPHY_STUDIES.find((s) => s.id === activeStudy)?.shortLabel}
          </StatusPill>
        </div>

        <div
          className="mt-4 rounded-[var(--radius-panel)] border-2 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_76%)] p-5"
          data-testid="representative-gallery"
        >
          <div className="grid grid-cols-2 place-items-center gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {REPRESENTATIVE_CARDS.map((card) => (
              <div key={card.id} className="flex flex-col items-center gap-2">
                <PlayingCard
                  card={card}
                  study={activeStudy}
                  width={136}
                  interactive={false}
                />
                <span className="text-xs font-medium text-text-primary">
                  {card.rank} of {card.suit.charAt(0).toUpperCase() + card.suit.slice(1)}
                </span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-2">
              <CardBack width={136} label="Free Arena branded card back" />
              <span className="text-xs font-medium text-text-primary">Free Arena Back</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: All 7 Card Visual States & Mobile-Scale Previews */}
      <section
        id="card-states"
        className="mt-6 grid gap-6 lg:grid-cols-12"
      >
        <div className="rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4 lg:col-span-8">
          <h2 className="text-lg font-semibold text-text-primary">
            3. Card Visual States &amp; Flip Transition
          </h2>
          <p className="text-xs text-text-secondary">
            Normal, Desktop Hover, Selected (gold outline + upward lift + checkmark), Disabled,
            Face-down, Revealed, and interactive 3D flip transition.
          </p>

          <div className="mt-4 flex flex-wrap items-end justify-around gap-4 rounded-[var(--radius-panel)] bg-felt-base/80 px-4 py-6">
            <div className="flex flex-col items-center gap-2">
              <PlayingCard
                card={REP_AS}
                study={activeStudy}
                width={84}
                interactive={false}
              />
              <span className="text-[11px] font-medium text-text-primary">Normal</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <PlayingCard
                card={REP_10H}
                study={activeStudy}
                width={84}
                forceHover
                interactive={false}
              />
              <span className="text-[11px] font-medium text-text-primary">Hovered</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="-translate-y-4">
                <PlayingCard
                  card={REP_KC}
                  study={activeStudy}
                  width={84}
                  selected
                  interactive={false}
                />
              </div>
              <span className="text-[11px] font-semibold text-gold">Selected</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <PlayingCard
                card={REP_QH}
                study={activeStudy}
                width={84}
                disabled
              />
              <span className="text-[11px] font-medium text-text-secondary">Disabled</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <CardBack width={84} />
              <span className="text-[11px] font-medium text-text-primary">Face-down</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <PlayingCard
                card={REP_JD}
                study={activeStudy}
                width={84}
                revealed
                interactive={false}
              />
              <span className="text-[11px] font-medium text-gold-highlight">Revealed</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <CardFlipPreview
                card={REP_KC}
                study={activeStudy}
                faceUp={flipFaceUp}
                onToggle={() => {
                  setFlipFaceUp((v) => !v);
                }}
                width={84}
              />
              <GameButton
                size="sm"
                variant="secondary"
                iconLeft={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => {
                  setFlipFaceUp((v) => !v);
                }}
              >
                Flip ({flipFaceUp ? 'Front' : 'Back'})
              </GameButton>
            </div>
          </div>
        </div>

        {/* Actual Mobile-Scale Card Previews */}
        <div className="rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4 lg:col-span-4">
          <h2 className="text-lg font-semibold text-text-primary">4. Actual Mobile Scale</h2>
          <p className="text-xs text-text-secondary">
            True 1:1 CSS-pixel card widths tested for phone landscape racks (48px, 60px, 76px).
          </p>

          <div className="mt-4 flex flex-col gap-4 rounded-[var(--radius-panel)] bg-felt-base/80 p-4">
            {[48, 60, 76].map((w) => (
              <div key={w} className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-semibold text-text-primary">
                  {w}×{Math.round((w * 7) / 5)}px
                </span>
                <div className="flex items-center gap-1.5">
                  <PlayingCard
                    card={REP_AS}
                    study={activeStudy}
                    width={w}
                    interactive={false}
                  />
                  <PlayingCard
                    card={REP_10H}
                    study={activeStudy}
                    width={w}
                    interactive={false}
                  />
                  <PlayingCard
                    card={REP_KC}
                    study={activeStudy}
                    width={w}
                    interactive={false}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Interactive Curved Fan Rack & Mobile Landscape Viewport Preview */}
      <section
        id="curved-fan-preview"
        className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              5. Curved Fan Rack &amp; Viewport Preview (M1 Visual Study)
            </h2>
            <p className="text-xs text-text-secondary">
              Tap cards to select/deselect. Large hands (26/52/104) flatten and scroll horizontally
              to preserve jumbo-index legibility. Production arena layout solver belongs to M2.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CardCountBadge count={displayHand.length} label="Hand" />
            <StatusPill tone="gold">
              {selectedIds.length} / {maxSelectable} selected
            </StatusPill>
          </div>
        </div>

        {/* Hand size + Utility controls */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <SegmentedControl
            label="Hand size fixture"
            value={handSize}
            onChange={(next) => {
              setHandSize(next);
              setCapNotice(null);
              // Keep only selections still present in the new hand
              const nextIds = new Set(buildStudyHand(Number(next)).map((c) => c.id));
              setSelectedIds((prev) => prev.filter((id) => nextIds.has(id)));
            }}
            options={[
              { value: '5', label: '5' },
              { value: '13', label: '13' },
              { value: '26', label: '26' },
              { value: '52', label: '52' },
              { value: '104', label: '104' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <GameButton
              size="sm"
              variant={sortedByRank ? 'primary' : 'secondary'}
              iconLeft={<ArrowUpDown className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setSortedByRank((v) => !v);
              }}
            >
              {sortedByRank ? 'Sorted: Rank' : 'Sort'}
            </GameButton>
            <GameButton
              size="sm"
              variant="secondary"
              iconLeft={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              disabled={selectedIds.length === 0}
              onClick={() => {
                setSelectedIds([]);
                setCapNotice(null);
              }}
            >
              Clear
            </GameButton>
            <GameButton
              size="sm"
              variant={showBacksInRack ? 'primary' : 'secondary'}
              iconLeft={<Eye className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setShowBacksInRack((v) => !v);
              }}
            >
              {showBacksInRack ? 'Showing Backs' : 'Show Backs'}
            </GameButton>
          </div>
        </div>

        {/* Viewport selector buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-text-secondary">Viewport:</span>
          {VIEWPORT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setViewportId(preset.id);
              }}
              className={[
                'min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 tabular-nums text-xs font-medium transition-colors',
                preset.id === viewport.id
                  ? 'border-gold bg-gold text-on-gold font-semibold'
                  : 'border-border-subtle bg-surface text-text-secondary hover:border-border-control hover:text-text-primary',
              ].join(' ')}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {capNotice ? (
          <div className="mt-2">
            <StatusPill tone="warning">{capNotice}</StatusPill>
          </div>
        ) : null}

        {/* Exact CSS-pixel bounded viewport frame */}
        <div className="mt-4 overflow-x-auto pb-2">
          <div
            data-testid="viewport-preview-frame"
            data-viewport-id={viewport.id}
            style={{
              width: `${viewport.width}px`,
              height: `${viewport.height}px`,
            }}
            className="mx-auto flex flex-col justify-between overflow-hidden rounded-[var(--radius-dialog)] border-2 border-border-control/70 bg-[radial-gradient(ellipse_at_50%_40%,#143326_0%,var(--arena-bg)_78%)] p-2 shadow-[var(--shadow-dialog)]"
          >
            {/* Top simulated compact arena bar */}
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="tabular-nums text-[11px] font-semibold text-gold">
                {viewport.width} × {viewport.height} CSS px ({viewport.kind})
              </span>
              <span className="text-[11px] text-text-secondary">
                {TYPOGRAPHY_STUDIES.find((s) => s.id === activeStudy)?.shortLabel} · {handSize}{' '}
                cards
              </span>
            </div>

            {/* Simulated emerald felt table oval */}
            <div className="mx-auto flex w-[76%] flex-1 items-center justify-center rounded-[999px] border-2 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_76%)] px-4 py-1 text-center shadow-inner">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[11px] font-semibold text-text-primary">
                  Emerald Felt Table Preview (M1)
                </span>
                <span className="text-[10px] text-text-secondary">
                  Tap cards below to verify lift, gold outline &amp; overlap legibility
                </span>
              </div>
            </div>

            {/* Interactive M1 Curved Fan Rack */}
            <div className="w-full shrink-0 pt-1">
              <FanRackPreview
                cards={displayHand}
                selectedIds={selectedIds}
                onToggleCard={handleToggleCard}
                study={activeStudy}
                showBacks={showBacksInRack}
                viewportWidth={viewport.width}
                viewportHeight={viewport.height}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: All 12 Distinct Suit-Specific Royal Courts */}
      <section
        id="royal-courts-12"
        className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              6. All 12 Distinct Suit-Specific Royal Illustrations
            </h2>
            <p className="text-xs text-text-secondary">
              Each King, Queen, and Jack features suit-specific traditional regalia, props, and
              double-ended symmetry.
            </p>
          </div>
          <StatusPill tone="gold">12 / 12 Courts</StatusPill>
        </div>

        <div
          className="mt-4 rounded-[var(--radius-panel)] border-2 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_76%)] p-4"
          data-testid="royal-courts-gallery"
        >
          <div className="grid grid-cols-3 place-items-center gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {COURT_12.map((face) => (
              <div key={face.key} className="flex flex-col items-center gap-1.5">
                <PlayingCard
                  card={{ id: `court-${face.key}`, rank: face.rank, suit: face.suit }}
                  study={activeStudy}
                  width={110}
                  interactive={false}
                />
                <span className="text-xs font-medium text-text-primary">
                  {face.rank} of {face.suit.charAt(0).toUpperCase() + face.suit.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Complete 52-Card Deck Gallery */}
      <section
        id="full-deck-52"
        className="mt-6 rounded-[var(--radius-panel)] border border-border-subtle bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              7. Complete 52-Card Deck Gallery
            </h2>
            <p className="text-xs text-text-secondary">
              All 52 canonical SVG faces organized by suit (Spades, Hearts, Clubs, Diamonds) plus
              the universal Free Arena card back.
            </p>
          </div>
          <StatusPill tone="success">52 Faces + 1 Back</StatusPill>
        </div>

        <div
          className="mt-4 flex flex-col gap-4 rounded-[var(--radius-panel)] border-2 border-trim-dark bg-[radial-gradient(ellipse_at_center,var(--felt-light)_0%,var(--felt-base)_76%)] p-4"
          data-testid="full-52-deck-gallery"
        >
          {SUITS.map((suit) => {
            const suitCards = DECK_52.filter((c) => c.suit === suit);
            return (
              <div key={suit} className="flex flex-col gap-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-gold">
                  {suit} ({suitCards.length})
                </div>
                <div className="grid grid-cols-5 place-items-center gap-2 sm:grid-cols-7 lg:grid-cols-13">
                  {suitCards.map((face) => (
                    <PlayingCard
                      key={face.key}
                      card={{ id: `deck52-${face.key}`, rank: face.rank, suit: face.suit }}
                      study={activeStudy}
                      width={72}
                      interactive={false}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          <div className="mt-2 flex items-center gap-3 border-t border-gold/25 pt-3">
            <CardBack width={72} label="Universal Free Arena card back" />
            <div className="text-xs text-text-secondary">
              <div className="font-semibold text-text-primary">Universal Free Arena Card Back</div>
              <div>Identical across all 52 faces and two-deck (104-card) matches.</div>
            </div>
          </div>
        </div>
      </section>
    </PortraitShell>
  );
}
