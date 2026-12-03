import { useEffect, useState, type SyntheticEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, LogIn } from 'lucide-react';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton, TextField } from '../components/ui';
import { onlineSession } from '../session/onlineSessionAdapter';
import { useAppFlowStore } from '../stores/appFlowStore';

/**
 * Screen 06 — Join Room (UI-UX.md §4.06, WIREFRAMES.md §3.06).
 * Single accessible 6-char room code input with uppercase normalization,
 * invite-link `?code=` prefill, and live authoritative Socket.IO join.
 */
export function JoinRoomScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const storedNickname = useAppFlowStore((s) => s.nickname);
  const setStoredNickname = useAppFlowStore((s) => s.setNickname);
  const startOnlineSession = useAppFlowStore((s) => s.startOnlineSession);

  const prefilled = (params.get('code') ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

  const [code, setCode] = useState(prefilled);
  const [nickname, setNickname] = useState(storedNickname);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  // Pre-warm socket while user enters code/nickname so Join Room resolves instantly
  useEffect(() => {
    onlineSession.warmupConnection();
  }, []);

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = nickname.trim();

    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setError('Room code must be 6 letters or numbers.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Enter at least 2 characters for your nickname.');
      return;
    }

    setError(null);
    setJoining(true);
    setStoredNickname(cleanName);

    void onlineSession
      .joinRoom({ code: cleanCode, nickname: cleanName })
      .then((ack) => {
        setJoining(false);
        if (!ack.ok) {
          setError(ack.message);
          return;
        }
        startOnlineSession();
        void navigate('/lobby');
      })
      .catch(() => {
        setJoining(false);
        setError('Unable to reach multiplayer server. Please try again.');
      });
  };

  return (
    <PortraitShell maxWidthClass="max-w-lg">
      <div data-testid="join-room-screen" className="flex flex-col gap-5">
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
                Enter Private Table
              </div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Join Room</h1>
            </div>
          </div>
          <span className="rounded-full border border-gold/45 bg-[#12201A]/85 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-gold-highlight uppercase">
            Code / Link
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
            label="Room code"
            value={code}
            onChange={(e) => {
              setError(null);
              const cleaned = e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '')
                .slice(0, 6);
              setCode(cleaned);
            }}
            placeholder="A7K29X"
            monospace
            maxLength={6}
            autoComplete="off"
            className="text-center text-lg tracking-[0.26em]"
            helperText={
              prefilled
                ? 'Room code prefilled from invitation link.'
                : 'Enter the 6-character invitation code shared by the host.'
            }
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

          <GameButton
            type="submit"
            variant="primary"
            pending={joining}
            iconLeft={<LogIn className="h-4 w-4" aria-hidden="true" />}
            className="mt-1 w-full"
          >
            Join Room
          </GameButton>
        </form>
      </div>
    </PortraitShell>
  );
}
