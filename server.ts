import 'dotenv/config';
import { createServer } from 'node:http';
import next from 'next';
import { Server } from 'socket.io';
import { Engine, setEngine } from './src/server/engine';
import { setIo } from './src/server/notify';
import { runJobs } from './src/server/jobs';
import { startDemo } from './src/server/demo';
import { SESSION_COOKIE, userFromToken } from './src/lib/session';

/**
 * One Node process serves the website (Next.js) and the live auctions (Socket.IO).
 * The auction engine keeps the timers, so run exactly one copy of this process.
 */
const dev = process.env.NODE_ENV !== 'production';
const port = Number(process.env.PORT || 3000);
const app = next({ dev });
const handle = app.getRequestHandler();

function cookieValue(header: string | undefined, name: string): string | null {
  for (const part of (header ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

await app.prepare();
const http = createServer((req, res) => void handle(req, res));
const io = new Server(http, { path: '/rt', serveClient: false, cors: { origin: false } });
setIo(io);
const engine = new Engine(io);
setEngine(engine);
await engine.restore();
void startDemo(engine).catch((e) => console.error('demo', e));

io.on('connection', (socket) => {
  const token = cookieValue(socket.handshake.headers.cookie, SESSION_COOKIE);
  // Read the user fresh for every action, so a new card or username takes effect at once.
  engine.attach(socket, () => userFromToken(token));
});

http.listen(port, () => console.log(`Neptune Breaks on http://localhost:${port}`));
const chores = () => runJobs().catch((e) => console.error('jobs', e));
setInterval(chores, 5 * 60_000);
setTimeout(chores, 10_000);
