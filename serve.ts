// Local static server for playing GLASS-STRING offline from game/ (`node serve.ts [--port N]`).
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = resolve(dirname(fileURLToPath(import.meta.url)), 'game');

function resolvePort(argv: string[]): number {
  const flagIdx = argv.indexOf('--port');
  if (flagIdx === -1) return 8080;
  const candidate = Number(argv[flagIdx + 1]);
  return Number.isInteger(candidate) && candidate > 0 && candidate < 65536 ? candidate : 8080;
}

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

const port = resolvePort(process.argv.slice(2));

createServer((req, res) => {
  const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
  let cleanPath: string;
  try {
    cleanPath = decodeURIComponent(parsed.pathname);
  } catch {
    res.writeHead(400).end('Malformed URL');
    return;
  }
  if (cleanPath.endsWith('/')) cleanPath += 'index.html';
  const target = resolve(join(GAME_DIR, normalize(cleanPath)));
  if (target !== GAME_DIR && !target.startsWith(GAME_DIR + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  let length: number;
  try {
    const info = statSync(target);
    if (!info.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    length = info.size;
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }

  const mime = CONTENT_TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': mime,
    'content-length': length,
    'cache-control': 'no-store',
  });
  createReadStream(target).pipe(res);
}).listen(port, '127.0.0.1', () => {
  console.log(`GLASS-STRING serving game/ at http://127.0.0.1:${port}`);
});
