import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import {
  CreateRoomPayloadSchema,
  JoinRoomPayloadSchema,
  ReconnectRoomPayloadSchema,
  SetDeckPayloadSchema,
  SubmitCommandPayloadSchema,
  type CommandAck,
  type RoomSessionAck,
  type SimpleAck,
} from '@free-arena/contracts';
import { RoomManager, type RoomManagerOptions } from './roomManager.js';

export interface BluffServerOptions extends RoomManagerOptions {
  allowedOrigins?: string[];
  /** Allow private LAN/localhost origins automatically in non-production environments */
  allowLanOrigins?: boolean;
  /** Optional token to unlock detailed operational metrics on /ready via x-metrics-token header */
  adminMetricsToken?: string;
  maxConnections?: number;
  maxEventsPerSecond?: number;
}

export interface BluffServerInstance {
  app: express.Express;
  httpServer: http.Server;
  io: SocketIOServer;
  roomManager: RoomManager;
  listen: (port: number, host?: string) => Promise<number>;
  close: () => Promise<void>;
}

const LAN_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;

/**
 * Creates the authoritative Express + Socket.IO Bluff server (M7/M8).
 * - Strict production origin enforcement on both HTTP CORS and Socket.IO handshake.
 * - Zod validation on every client payload.
 * - Per-socket token-bucket rate limiting, connection cap, and 16 KiB payload limit.
 * - Minimal public `/health` and `/ready` endpoints (protected operational metrics).
 * - Per-recipient sanitized state emission (never broadcasts private cards or tokens).
 */
export function createBluffServer(options?: BluffServerOptions): BluffServerInstance {
  const isProd = process.env.NODE_ENV === 'production';
  const allowLanOrigins = options?.allowLanOrigins ?? !isProd;
  const allowedOrigins = options?.allowedOrigins ?? [
    'http://localhost:5173',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:4173',
  ];
  const adminMetricsToken = options?.adminMetricsToken;
  const maxConnections = options?.maxConnections ?? 200;
  const maxEventsPerSec = options?.maxEventsPerSecond ?? 25;

  let errorCount = 0;

  const isOriginPermitted = (origin: string | undefined): boolean => {
    if (!origin) return true; // Non-browser health checks / native CLI clients
    if (allowedOrigins.includes(origin)) return true;
    if (allowLanOrigins && LAN_ORIGIN_REGEX.test(origin)) return true;
    return false;
  };

  const app = express();
  app.disable('x-powered-by');
  app.use(
    cors({
      origin: (origin, cb) => {
        if (isOriginPermitted(origin)) {
          cb(null, true);
        } else {
          errorCount += 1;
          cb(new Error('Origin not allowed'));
        }
      },
      credentials: false,
    }),
  );

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    maxHttpBufferSize: 16 * 1024, // 16 KiB payload limit
    pingInterval: 10_000, // Keep mobile Wi-Fi/NAT sockets alive and detect drops fast
    pingTimeout: 8_000,
    cors: {
      origin: (origin, cb) => {
        if (isOriginPermitted(origin)) {
          cb(null, true);
        } else {
          errorCount += 1;
          cb(new Error('Origin not allowed'));
        }
      },
    },
  });

  const roomManager = new RoomManager(
    {
      sendRoomSnapshot: (socketId, room) => {
        io.to(socketId).emit('room:update', room);
      },
      sendMatchUpdate: (socketId, payload) => {
        io.to(socketId).emit('match:update', payload);
      },
    },
    options,
  );

  app.get('/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'free-arena-bluff-server',
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.get('/ready', (req, res) => {
    const providedToken = req.header('x-metrics-token');
    const authorizedMetrics =
      Boolean(adminMetricsToken) && providedToken === adminMetricsToken;

    if (!authorizedMetrics) {
      res.status(200).json({ ok: true, status: 'ready' });
      return;
    }

    const stats = roomManager.getStats();
    const mem = process.memoryUsage();
    res.status(200).json({
      ok: true,
      status: 'ready',
      uptimeSeconds: Math.round(process.uptime()),
      connections: io.engine.clientsCount,
      ...stats,
      rssMb: Number((mem.rss / 1024 / 1024).toFixed(1)),
      heapUsedMb: Number((mem.heapUsed / 1024 / 1024).toFixed(1)),
      errorCount,
    });
  });

  // Enforce handshake origin + global connection cap
  io.use((socket, next) => {
    const origin = socket.handshake.headers.origin;
    if (!isOriginPermitted(origin)) {
      errorCount += 1;
      next(new Error('ORIGIN_NOT_ALLOWED'));
      return;
    }
    if (io.engine.clientsCount >= maxConnections) {
      errorCount += 1;
      next(new Error('SERVER_CAPACITY'));
      return;
    }
    next();
  });

  io.on('connection', (socket: Socket) => {
    let windowStart = Date.now();
    let eventCount = 0;

    const allowEvent = (): boolean => {
      const now = Date.now();
      if (now - windowStart >= 1000) {
        windowStart = now;
        eventCount = 0;
      }
      eventCount += 1;
      return eventCount <= maxEventsPerSec;
    };

    socket.on('room:create', (rawPayload: unknown, cb?: (ack: RoomSessionAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' });
        return;
      }
      const parsed = CreateRoomPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        cb?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid room settings.',
        });
        return;
      }
      cb?.(roomManager.createRoom(socket.id, parsed.data));
    });

    socket.on('room:join', (rawPayload: unknown, cb?: (ack: RoomSessionAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' });
        return;
      }
      const parsed = JoinRoomPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        cb?.({
          ok: false,
          code: 'INVALID_PAYLOAD',
          message: parsed.error.issues[0]?.message ?? 'Invalid join payload.',
        });
        return;
      }
      cb?.(roomManager.joinRoom(socket.id, parsed.data));
    });

    socket.on('room:reconnect', (rawPayload: unknown, cb?: (ack: RoomSessionAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests.' });
        return;
      }
      const parsed = ReconnectRoomPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        cb?.({ ok: false, code: 'INVALID_TOKEN', message: 'Invalid reconnect payload.' });
        return;
      }
      cb?.(roomManager.reconnectRoom(socket.id, parsed.data));
    });

    socket.on('room:set_deck', (rawPayload: unknown, cb?: (ack: SimpleAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests.' });
        return;
      }
      const parsed = SetDeckPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        cb?.({ ok: false, code: 'INVALID_PAYLOAD', message: 'Invalid deck count.' });
        return;
      }
      cb?.(roomManager.setDeckCount(socket.id, parsed.data.deckCount));
    });

    socket.on('room:start', (cb?: (ack: SimpleAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests.' });
        return;
      }
      cb?.(roomManager.startMatch(socket.id));
    });

    socket.on('room:rematch', (cb?: (ack: SimpleAck) => void) => {
      if (!allowEvent()) {
        cb?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many requests.' });
        return;
      }
      cb?.(roomManager.requestRematch(socket.id));
    });

    socket.on('room:leave', (cb?: (ack: SimpleAck) => void) => {
      cb?.(roomManager.leaveRoom(socket.id));
    });

    socket.on('game:command', (rawPayload: unknown, cb?: (ack: CommandAck) => void) => {
      if (!allowEvent()) {
        cb?.({
          ok: false,
          actionId: 'rate-limited',
          code: 'ACTION_UNAVAILABLE',
          message: 'Too many commands. Please slow down.',
        });
        return;
      }
      const parsed = SubmitCommandPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        cb?.({
          ok: false,
          actionId: 'invalid',
          code: 'INVALID_CARDS',
          message: 'Malformed command payload.',
        });
        return;
      }
      cb?.(roomManager.submitCommand(socket.id, parsed.data));
    });

    socket.on('disconnect', () => {
      roomManager.handleSocketDisconnect(socket.id);
    });
  });

  const listen = (port: number, host = '0.0.0.0'): Promise<number> =>
    new Promise((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(port, host, () => {
        const addr = httpServer.address();
        if (typeof addr === 'object' && addr !== null) {
          resolve(addr.port);
        } else {
          resolve(port);
        }
      });
    });

  const close = async (): Promise<void> => {
    roomManager.dispose();
    await new Promise<void>((resolve) => {
      void io.close(() => {
        httpServer.close(() => {
          resolve();
        });
      });
    });
  };

  return { app, httpServer, io, roomManager, listen, close };
}
