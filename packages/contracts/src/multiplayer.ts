import { z } from 'zod';
import { DeckCountSchema } from './cards.js';
import {
  CommandAckSchema,
  GameCommandSchema,
  PresentationEventSchema,
  SanitizedMatchViewSchema,
  SeatConnectionSchema,
} from './session.js';

export const RoomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, 'Room code must be 6 uppercase letters or numbers.');

export const NicknameSchema = z
  .string()
  .trim()
  .min(2, 'Enter at least 2 characters for your nickname.')
  .max(20, 'Nickname must be 20 characters or fewer.');

export const RoomMemberPublicSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  seatIndex: z.number().int().min(0).max(7),
  isHost: z.boolean(),
  connection: SeatConnectionSchema,
});
export type RoomMemberPublic = z.infer<typeof RoomMemberPublicSchema>;

export const RoomStatusSchema = z.enum(['lobby', 'playing', 'finished']);
export type RoomStatus = z.infer<typeof RoomStatusSchema>;

/**
 * Public lobby & room metadata safe to send to room members.
 * Strictly excludes reconnect tokens and private card faces.
 */
export const RoomPublicSnapshotSchema = z.object({
  code: RoomCodeSchema,
  status: RoomStatusSchema,
  maxPlayers: z.number().int().min(2).max(8),
  deckCount: DeckCountSchema,
  turnSeconds: z.literal(30),
  hostId: z.string().min(1),
  members: z.array(RoomMemberPublicSchema),
  serverNowMs: z.number().int().positive(),
});
export type RoomPublicSnapshot = z.infer<typeof RoomPublicSnapshotSchema>;

// ─── Client -> Server Payloads ──────────────────────────────────────────────

export const CreateRoomPayloadSchema = z.object({
  nickname: NicknameSchema,
  maxPlayers: z.number().int().min(2).max(8),
  deckCount: DeckCountSchema.optional(),
});
export type CreateRoomPayload = z.infer<typeof CreateRoomPayloadSchema>;

export const JoinRoomPayloadSchema = z.object({
  code: RoomCodeSchema,
  nickname: NicknameSchema,
});
export type JoinRoomPayload = z.infer<typeof JoinRoomPayloadSchema>;

export const ReconnectRoomPayloadSchema = z.object({
  code: RoomCodeSchema,
  reconnectToken: z.string().min(16).max(128),
});
export type ReconnectRoomPayload = z.infer<typeof ReconnectRoomPayloadSchema>;

export const SetDeckPayloadSchema = z.object({
  deckCount: DeckCountSchema,
});
export type SetDeckPayload = z.infer<typeof SetDeckPayloadSchema>;

export const SubmitCommandPayloadSchema = GameCommandSchema;
export type SubmitCommandPayload = z.infer<typeof SubmitCommandPayloadSchema>;

// ─── Server -> Client Responses & Events ────────────────────────────────────

export const RoomErrorCodeSchema = z.enum([
  'INVALID_PAYLOAD',
  'ROOM_NOT_FOUND',
  'ROOM_FULL',
  'MATCH_IN_PROGRESS',
  'NOT_HOST',
  'NOT_ENOUGH_PLAYERS',
  'INVALID_TOKEN',
  'NOT_IN_ROOM',
  'RATE_LIMITED',
  'SERVER_CAPACITY',
]);
export type RoomErrorCode = z.infer<typeof RoomErrorCodeSchema>;

export const RoomSessionAckSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    playerId: z.string().min(1),
    /** Private cryptographically secure reconnect token sent ONLY to this player's socket */
    reconnectToken: z.string().min(16),
    room: RoomPublicSnapshotSchema,
    matchView: SanitizedMatchViewSchema.nullable(),
  }),
  z.object({
    ok: z.literal(false),
    code: RoomErrorCodeSchema,
    message: z.string().min(1),
  }),
]);
export type RoomSessionAck = z.infer<typeof RoomSessionAckSchema>;

export const SimpleAckSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: RoomErrorCodeSchema,
    message: z.string().min(1),
  }),
]);
export type SimpleAck = z.infer<typeof SimpleAckSchema>;

export const MatchUpdateEnvelopeSchema = z.object({
  view: SanitizedMatchViewSchema,
  events: z.array(PresentationEventSchema),
  serverNowMs: z.number().int().positive(),
});
export type MatchUpdateEnvelope = z.infer<typeof MatchUpdateEnvelopeSchema>;

export const CommandAckEnvelopeSchema = CommandAckSchema;
export type CommandAckEnvelope = z.infer<typeof CommandAckEnvelopeSchema>;
