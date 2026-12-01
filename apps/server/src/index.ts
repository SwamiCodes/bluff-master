import { createBluffServer } from './server.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';
const ALLOW_LAN_ORIGINS =
  process.env.ALLOW_LAN_ORIGINS !== undefined
    ? process.env.ALLOW_LAN_ORIGINS === 'true'
    : !IS_PROD;

const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ??
  (IS_PROD
    ? ''
    : 'http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:4173')
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const MAX_ROOMS = Number(process.env.MAX_ROOMS ?? 50);
const MAX_CONNECTIONS = Number(process.env.MAX_CONNECTIONS ?? 200);
const ADMIN_METRICS_TOKEN = process.env.ADMIN_METRICS_TOKEN?.trim() || undefined;

if (IS_PROD && ALLOWED_ORIGINS.length === 0) {
  console.warn(
    JSON.stringify({
      level: 'warn',
      event: 'missing_allowed_origins',
      message: 'ALLOWED_ORIGINS is empty in production; cross-origin browser connections will be blocked.',
    }),
  );
}

const server = createBluffServer({
  allowedOrigins: ALLOWED_ORIGINS,
  allowLanOrigins: ALLOW_LAN_ORIGINS,
  adminMetricsToken: ADMIN_METRICS_TOKEN,
  maxRooms: MAX_ROOMS,
  maxConnections: MAX_CONNECTIONS,
});

void server.listen(PORT, HOST).then((boundPort) => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'server_started',
      host: HOST,
      port: boundPort,
      nodeEnv: process.env.NODE_ENV ?? 'development',
      maxRooms: MAX_ROOMS,
      maxConnections: MAX_CONNECTIONS,
    }),
  );
});

const shutdown = (signal: string) => {
  console.log(JSON.stringify({ level: 'info', event: 'server_shutdown_start', signal }));
  void server.close().then(() => {
    console.log(JSON.stringify({ level: 'info', event: 'server_shutdown_complete' }));
    process.exit(0);
  });
};

process.on('SIGINT', () => {
  shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});
