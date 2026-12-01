import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, Copy, Crown, LogOut, Play, QrCode, Share2, WifiOff } from 'lucide-react';
import type { DeckCount } from '@free-arena/contracts';
import { PortraitShell } from '../components/layout/ResponsiveShell';
import { GameButton, ModalSheet, SegmentedControl, StatusPill } from '../components/ui';
import { onlineSession, type OnlineRoomState } from '../session/onlineSessionAdapter';

/**
 * Screen 07 — Waiting Lobby (UI-UX.md §4.07, WIREFRAMES.md §3.07).
 * Powered by live authoritative Socket.IO room updates via `onlineSession`.
 * Automatically transitions all connected members into `/play?mode=online` when host starts.
 */
export function WaitingLobbyScreen() {
  const navigate = useNavigate();

  const [roomState, setRoomState] = useState<OnlineRoomState>(() => onlineSession.getRoomState());
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  useEffect(() => {
    const unsub = onlineSession.subscribeRoom((next) => {
      setRoomState(next);
      if (next.room?.status === 'playing') {
        void navigate('/play?mode=online');
      }
    });

    // If user refreshed on /lobby, attempt secure token reconnect automatically
    if (!onlineSession.getRoomState().room) {
      void onlineSession.tryReconnect();
    }

    return unsub;
  }, [navigate]);

  const room = roomState.room;
  const localPlayerId = roomState.playerId;

  const inviteUrl =
    typeof window !== 'undefined' && room
      ? `${window.location.origin}/join?code=${room.code}`
      : '';

  useEffect(() => {
    if (!qrOpen || !inviteUrl) return;
    let active = true;
    void QRCode.toDataURL(inviteUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0B1412', light: '#FFFDF3' },
    }).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [qrOpen, inviteUrl]);

  if (!room) {
    return (
      <PortraitShell maxWidthClass="max-w-lg">
        <div className="mt-12 flex flex-col items-center gap-4 rounded-[var(--radius-dialog)] border border-border-subtle bg-surface/80 p-6 text-center">
          <h1 className="text-lg font-semibold text-text-primary">No active room</h1>
          <p className="text-sm text-text-secondary">
            Create a private room or enter a 6-character invitation code to join.
          </p>
          <GameButton
            variant="primary"
            onClick={() => {
              void navigate('/multiplayer');
            }}
          >
            Back to Multiplayer
          </GameButton>
        </div>
      </PortraitShell>
    );
  }

  const localIsHost = room.hostId === localPlayerId;
  const connectedCount = room.members.filter((m) => m.connection === 'connected').length;
  const emptySeatCount = Math.max(0, room.maxPlayers - room.members.length);
  const canStart = localIsHost && connectedCount >= 2;

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(label);
    } catch {
      setCopiedNotice(`${label}: ${text}`);
    }
    window.setTimeout(() => {
      setCopiedNotice(null);
    }, 2500);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Free Arena — Bluff Invite',
          text: `Join my Bluff room: ${room.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await copyText(inviteUrl, 'Invite link copied');
  };

  const handleStart = () => {
    if (!canStart || starting) return;
    setActionError(null);
    setStarting(true);
    void onlineSession
      .startMatch()
      .then((ack) => {
        setStarting(false);
        if (!ack.ok) {
          setActionError(ack.message);
        }
      })
      .catch(() => {
        setStarting(false);
        setActionError('Failed to start match. Check connection.');
      });
  };

  return (
    <PortraitShell maxWidthClass="max-w-xl">
      <div data-testid="waiting-lobby-screen" className="flex flex-col gap-4">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-text-primary">Waiting Lobby</h1>
            {roomState.connectionStatus === 'reconnecting' ? (
              <StatusPill tone="warning" icon={<WifiOff className="h-3 w-3" />}>
                Reconnecting…
              </StatusPill>
            ) : (
              <StatusPill tone="success">Connected</StatusPill>
            )}
          </div>
          <GameButton
            variant="icon"
            aria-label="Leave lobby"
            onClick={() => {
              setLeaveOpen(true);
            }}
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </GameButton>
        </header>

        {/* Room code & invite actions */}
        <section className="flex flex-col items-center gap-3 rounded-[var(--radius-dialog)] border border-gold/60 bg-[radial-gradient(ellipse_at_top,var(--felt-light)_0%,var(--felt-base)_80%)] p-5 text-center shadow-[var(--shadow-dialog)]">
          <span className="text-[11px] font-semibold tracking-[0.2em] text-gold uppercase">
            Room Code
          </span>
          <div
            data-testid="lobby-room-code"
            className="font-mono text-3xl font-bold tracking-[0.28em] text-text-primary tabular-nums"
          >
            {room.code}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <GameButton
              size="sm"
              variant="secondary"
              iconLeft={<Copy className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                void copyText(room.code, 'Code copied');
              }}
            >
              Copy
            </GameButton>
            <GameButton
              size="sm"
              variant="secondary"
              iconLeft={<Share2 className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                void handleShare();
              }}
            >
              Share
            </GameButton>
            <GameButton
              size="sm"
              variant="secondary"
              iconLeft={<QrCode className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setQrOpen(true);
              }}
            >
              QR Code
            </GameButton>
          </div>

          {copiedNotice ? (
            <StatusPill tone="success" icon={<Check className="h-3.5 w-3.5" />}>
              {copiedNotice}
            </StatusPill>
          ) : null}
        </section>

        {/* Real live seat list */}
        <section className="flex flex-col gap-3 rounded-[var(--radius-dialog)] border border-border-subtle bg-surface/75 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-text-primary tabular-nums">
              Players ({room.members.length} / {room.maxPlayers})
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {room.members.map((p) => {
              const isLocal = p.id === localPlayerId;
              return (
                <div
                  key={p.id}
                  data-testid={`lobby-member-${p.id}`}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-control/60 bg-surface-raised px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-text-primary">
                        {p.name}
                      </span>
                      {isLocal ? (
                        <span className="rounded bg-felt-base px-1 py-0.5 text-[10px] font-semibold text-gold uppercase">
                          You
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      {p.connection === 'reconnecting'
                        ? 'Reconnecting…'
                        : p.isHost
                          ? 'Host'
                          : 'Connected'}
                    </div>
                  </div>
                  {p.isHost ? (
                    <Crown className="h-4 w-4 shrink-0 text-gold" aria-label="Host" />
                  ) : null}
                </div>
              );
            })}

            {Array.from({ length: emptySeatCount }, (_, i) => (
              <div
                key={`empty-${i}`}
                className="flex items-center justify-center rounded-[var(--radius-control)] border border-dashed border-border-subtle/80 bg-arena-bg/40 px-3 py-2.5 text-xs text-text-muted"
              >
                Open seat
              </div>
            ))}
          </div>

          {/* Host deck override */}
          <div className="mt-1 border-t border-border-subtle pt-3">
            {localIsHost ? (
              <SegmentedControl
                label={`Match deck · ${room.turnSeconds}s turn timer`}
                value={String(room.deckCount)}
                onChange={(val) => {
                  void onlineSession.setDeckCount(Number(val) as DeckCount);
                }}
                options={[
                  { value: '1', label: '1 Deck (52)', sublabel: 'Max 4 / play' },
                  { value: '2', label: '2 Decks (104)', sublabel: 'Max 8 / play' },
                ]}
              />
            ) : (
              <div className="text-xs text-text-secondary">
                Deck: {room.deckCount === 1 ? '1 Deck (52)' : '2 Decks (104)'} · Turn timer: 30s ·
                Waiting for host to start…
              </div>
            )}
          </div>

          {actionError ? (
            <p role="alert" className="text-center text-xs font-medium text-danger-text">
              {actionError}
            </p>
          ) : null}

          {localIsHost ? (
            <div className="flex flex-col gap-1.5 pt-1">
              <GameButton
                variant="primary"
                disabled={!canStart}
                pending={starting}
                iconLeft={<Play className="h-4 w-4" aria-hidden="true" />}
                onClick={handleStart}
                className="w-full"
              >
                Start Game
              </GameButton>
              {connectedCount < 2 ? (
                <p className="text-center text-xs text-warning">
                  At least 2 players are required to start. Share the room code or QR code above.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[var(--radius-control)] border border-border-subtle bg-arena-bg/50 px-3 py-2.5 text-center text-xs text-text-secondary">
              Waiting for host to start the match…
            </div>
          )}
        </section>
      </div>

      {/* Local QR Invite Modal */}
      <ModalSheet
        open={qrOpen}
        title="Invite via QR Code"
        description={`Scan with a phone camera to open Room ${room.code}.`}
        onClose={() => {
          setQrOpen(false);
        }}
        footer={
          <>
            <GameButton
              variant="secondary"
              onClick={() => {
                void copyText(inviteUrl, 'Invite link copied');
              }}
            >
              Copy Link
            </GameButton>
            <GameButton
              variant="primary"
              onClick={() => {
                setQrOpen(false);
              }}
            >
              Close
            </GameButton>
          </>
        }
      >
        <div className="flex flex-col items-center gap-3 py-2">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR code for room ${room.code}`}
              className="h-52 w-52 rounded-xl border-2 border-gold/60 bg-card-face p-1.5"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center rounded-xl bg-surface text-xs text-text-secondary">
              Generating QR…
            </div>
          )}
          <div className="font-mono text-lg font-bold tracking-[0.22em] text-gold">{room.code}</div>
          <div className="max-w-full truncate text-xs text-text-secondary">{inviteUrl}</div>
        </div>
      </ModalSheet>

      {/* Leave Lobby Confirmation */}
      <ModalSheet
        open={leaveOpen}
        title="Leave lobby?"
        description="You will leave this private room."
        onClose={() => {
          setLeaveOpen(false);
        }}
        footer={
          <>
            <GameButton
              variant="secondary"
              onClick={() => {
                setLeaveOpen(false);
              }}
            >
              Stay
            </GameButton>
            <GameButton
              variant="challenge"
              onClick={() => {
                setLeaveOpen(false);
                void onlineSession.leaveRoom().then(() => {
                  void navigate('/home');
                });
              }}
            >
              Leave Room
            </GameButton>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          Leaving removes your seat from room <strong className="text-gold">{room.code}</strong>.
        </p>
      </ModalSheet>
    </PortraitShell>
  );
}
