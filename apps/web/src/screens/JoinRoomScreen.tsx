import { useState, type SyntheticEvent } from 'react';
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
          <div className="flex items-center gap-2">
            <GameButton
              variant="icon"
              aria-label="Back to Multiplayer"
              onClick={() => {
                void navigate('/multiplayer');
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </GameButton>
            <h1 className="text-xl font-semibold text-text-primary">Join Room</h1>
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-[var(--radius-dialog)] border border-border-subtle bg-surface/75 p-5 shadow-[var(--shadow-dialog)]"
        >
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
