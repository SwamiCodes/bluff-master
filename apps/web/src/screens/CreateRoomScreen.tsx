import { useEffect, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { getDefaultDeckCount, type DeckCount } from '@free-arena/contracts';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton, SegmentedControl, TextField } from '../components/ui';
import { onlineSession } from '../session/onlineSessionAdapter';
import { useAppFlowStore } from '../stores/appFlowStore';

const PLAYER_OPTIONS = [2, 3, 4, 5, 6, 7, 8] as const;

/**
 * Screen 05 — Create Room (UI-UX.md §4.05, WIREFRAMES.md §3.05).
 * Creates an authoritative private room via Socket.IO.
 */
export function CreateRoomScreen() {
  const navigate = useNavigate();
  const storedNickname = useAppFlowStore((s) => s.nickname);
  const setStoredNickname = useAppFlowStore((s) => s.setNickname);
  const startOnlineSession = useAppFlowStore((s) => s.startOnlineSession);

  const [nickname, setNickname] = useState(storedNickname);
  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [deckCount, setDeckCount] = useState<DeckCount>(1);
  const [deckManuallySet, setDeckManuallySet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pre-warm socket while host picks room settings so Create Room resolves instantly
  useEffect(() => {
    onlineSession.warmupConnection();
  }, []);

  const handlePlayerCountChange = (next: number) => {
    setMaxPlayers(next);
    if (!deckManuallySet) {
      setDeckCount(getDefaultDeckCount(next));
    }
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setError('Enter at least 2 characters for your nickname.');
      return;
    }
    setError(null);
    setSubmitting(true);
    setStoredNickname(trimmed);

    void onlineSession
      .createRoom({ nickname: trimmed, maxPlayers, deckCount })
      .then((ack) => {
        setSubmitting(false);
        if (!ack.ok) {
          setError(ack.message);
          return;
        }
        startOnlineSession();
        void navigate('/lobby');
      })
      .catch(() => {
        setSubmitting(false);
        setError('Unable to connect to multiplayer server. Please try again.');
      });
  };

  return (
    <PortraitShell maxWidthClass="max-w-lg">
      <div data-testid="create-room-screen" className="flex flex-col gap-5">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <GameButton
              variant="icon"
              aria-label="Back to Multiplayer"
              onClick={() => {
                void navigate('/multiplayer');
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </GameButton>
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-gold/85 uppercase">
                Host Private Table
              </div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Create Room</h1>
            </div>
          </div>
          <span className="rounded-full border border-gold/45 bg-[#12201A]/85 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-gold-highlight uppercase">
            2–8 Players
          </span>
        </header>

        <form
          onSubmit={handleSubmit}
          className="relative flex flex-col gap-4 overflow-hidden rounded-[var(--radius-dialog)] border border-gold/35 bg-[#12201A]/85 p-5 shadow-[0_18px_44px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(229,197,139,0.2)] backdrop-blur-md"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-gold-highlight/70 to-transparent"
          />
          <TextField
            label="Your nickname"
            value={nickname}
            onChange={(e) => {
              setError(null);
              setNickname(e.target.value.slice(0, 20));
            }}
            placeholder="Enter nickname"
            error={error}
            autoComplete="nickname"
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text-primary">Maximum players (2–8)</span>
            <div className="grid grid-cols-7 gap-1.5">
              {PLAYER_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    handlePlayerCountChange(count);
                  }}
                  aria-pressed={maxPlayers === count}
                  className={[
                    'min-h-[44px] cursor-pointer rounded-[var(--radius-control)] border text-sm font-semibold transition-colors',
                    maxPlayers === count
                      ? 'border-[#FFF1CC]/60 bg-gradient-to-b from-[#EED49B] to-[#C49A56] text-[#141F17] font-bold shadow-[0_4px_12px_rgba(214,183,123,0.28),inset_0_1px_0_rgba(255,255,255,0.4)]'
                      : 'border-gold/20 bg-[#0A1310]/85 text-text-secondary hover:border-gold/55 hover:text-text-primary',
                  ].join(' ')}
                >
                  {count}
                </button>
              ))}
            </div>
            <p className="text-xs text-text-secondary">
              Recommended: {getDefaultDeckCount(maxPlayers) === 1 ? '1 deck (52)' : '2 decks (104)'}{' '}
              for {maxPlayers} players. You can override before starting.
            </p>
          </div>

          <SegmentedControl
            label="Deck configuration"
            value={String(deckCount)}
            onChange={(val) => {
              setDeckManuallySet(true);
              setDeckCount(Number(val) as DeckCount);
            }}
            options={[
              { value: '1', label: '1 Deck (52)', sublabel: 'Max 4 / play' },
              { value: '2', label: '2 Decks (104)', sublabel: 'Max 8 / play' },
            ]}
          />

          <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/60 px-3 py-2 text-xs text-text-secondary">
            <span>Turn timer: 30 seconds (strict)</span>
            <span className="font-semibold text-gold">Private room</span>
          </div>

          <GameButton
            type="submit"
            variant="primary"
            pending={submitting}
            iconLeft={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
            className="mt-1 w-full"
          >
            Create Room
          </GameButton>
        </form>
      </div>
    </PortraitShell>
  );
}
