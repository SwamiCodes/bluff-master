import { create } from 'zustand';
import {
  getDefaultDeckCount,
  type CpuDifficulty,
  type DeckCount,
} from '@free-arena/contracts';

export interface LobbyPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isLocal: boolean;
  ready: boolean;
}

export interface CpuMatchConfig {
  nickname: string;
  totalPlayers: 2 | 3 | 4;
  difficulty: CpuDifficulty;
  deckCount: DeckCount;
}

export interface MockRoomState {
  code: string;
  maxPlayers: number;
  deckCount: DeckCount;
  turnSeconds: 30;
  players: LobbyPlayer[];
  localIsHost: boolean;
}

interface AppFlowStore {
  splashDone: boolean;
  nickname: string;
  cpuConfig: CpuMatchConfig;
  activeMode: 'cpu' | 'online';
  room: MockRoomState | null;

  completeSplash: () => void;
  setNickname: (name: string) => void;
  updateCpuConfig: (patch: Partial<CpuMatchConfig>) => void;
  createMockRoom: (params: {
    nickname: string;
    maxPlayers: number;
    deckCount: DeckCount;
  }) => MockRoomState;
  joinMockRoom: (params: {
    nickname: string;
    code: string;
  }) => { ok: true; room: MockRoomState } | { ok: false; error: string };
  setRoomDeckCount: (deckCount: DeckCount) => void;
  addSimulatedFriend: () => void;
  toggleLocalReady: () => void;
  leaveRoom: () => void;
  startCpuSession: () => void;
  startOnlineSession: () => void;
}

const FRIEND_NAMES = ['Alex', 'Sam', 'Dev', 'Maya', 'Riya', 'Noah', 'Zara'];

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'A';
  }
  return out;
}

export const useAppFlowStore = create<AppFlowStore>((set, get) => ({
  splashDone: false,
  nickname: 'Player 1',
  activeMode: 'cpu',
  cpuConfig: {
    nickname: 'Player 1',
    totalPlayers: 4,
    difficulty: 'medium',
    deckCount: 1,
  },
  room: null,

  completeSplash: () => {
    set({ splashDone: true });
  },

  setNickname: (nickname) => {
    set((s) => ({
      nickname,
      cpuConfig: { ...s.cpuConfig, nickname },
    }));
  },

  updateCpuConfig: (patch) => {
    set((s) => ({
      nickname: patch.nickname ?? s.nickname,
      cpuConfig: { ...s.cpuConfig, ...patch },
    }));
  },

  createMockRoom: ({ nickname, maxPlayers, deckCount }) => {
    const cleanName = nickname.trim() || 'Host';
    const room: MockRoomState = {
      code: generateRoomCode(),
      maxPlayers,
      deckCount,
      turnSeconds: 30,
      localIsHost: true,
      players: [
        { id: 'p1', name: cleanName, isHost: true, isLocal: true, ready: true },
        { id: 'p2', name: 'Alex', isHost: false, isLocal: false, ready: true },
      ],
    };
    set({ nickname: cleanName, activeMode: 'online', room });
    return room;
  },

  joinMockRoom: ({ nickname, code }) => {
    const normalized = code.trim().toUpperCase();
    const cleanName = nickname.trim();
    if (!cleanName) {
      return { ok: false, error: 'Please enter a nickname.' };
    }
    if (!/^[A-Z0-9]{6}$/.test(normalized)) {
      return { ok: false, error: 'Room code must be 6 letters or numbers.' };
    }
    // Deterministic mock error codes for UI state verification
    if (normalized === 'FULL00') {
      return { ok: false, error: 'This room is full (8/8 players).' };
    }
    if (normalized === 'GONE00') {
      return { ok: false, error: 'This room is no longer available.' };
    }
    if (normalized === 'BUSY00') {
      return { ok: false, error: 'This match has already started.' };
    }

    const room: MockRoomState = {
      code: normalized,
      maxPlayers: 4,
      deckCount: getDefaultDeckCount(4),
      turnSeconds: 30,
      localIsHost: false,
      players: [
        { id: 'p2', name: 'Alex', isHost: true, isLocal: false, ready: true },
        { id: 'p1', name: cleanName, isHost: false, isLocal: true, ready: true },
        { id: 'p3', name: 'Sam', isHost: false, isLocal: false, ready: true },
      ],
    };
    set({ nickname: cleanName, activeMode: 'online', room });
    return { ok: true, room };
  },

  setRoomDeckCount: (deckCount) => {
    set((s) => (s.room ? { room: { ...s.room, deckCount } } : s));
  },

  addSimulatedFriend: () => {
    const { room } = get();
    if (!room || room.players.length >= room.maxPlayers) return;
    const nextIdx = room.players.length;
    const used = new Set(room.players.map((p) => p.name));
    const candidate =
      FRIEND_NAMES.find((n) => !used.has(n)) ?? `Friend ${nextIdx + 1}`;
    const updatedPlayers: LobbyPlayer[] = [
      ...room.players,
      {
        id: `p${nextIdx + 1}`,
        name: candidate,
        isHost: false,
        isLocal: false,
        ready: true,
      },
    ];
    set({
      room: {
        ...room,
        players: updatedPlayers,
      },
    });
  },

  toggleLocalReady: () => {
    set((s) => {
      if (!s.room) return s;
      return {
        room: {
          ...s.room,
          players: s.room.players.map((p) =>
            p.isLocal ? { ...p, ready: !p.ready } : p,
          ),
        },
      };
    });
  },

  leaveRoom: () => {
    set({ room: null });
  },

  startCpuSession: () => {
    set({ activeMode: 'cpu' });
  },

  startOnlineSession: () => {
    set({ activeMode: 'online' });
  },
}));
