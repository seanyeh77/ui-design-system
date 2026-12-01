/* A small static server for ui check: pages given as files are opened over http, not file://, so module scripts,
   fetch() and web fonts load as they do on a real server. */
import { createServer, type Server } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, normalize, relative, resolve, sep, dirname } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
};

export interface StaticServer {
  origin: string;
  root: string;
  close: () => Promise<void>;
}

/** A folder too wide to serve: the file system's root or the home folder (it holds keys and settings). */
export function tooWide(root: string): boolean {
  const r = resolve(root);
  return r === resolve(sep) || /^[A-Za-z]:\\?$/.test(r) || r === resolve(homedir());
}

/** Serves root on 127.0.0.1 at a free port, for this machine only. A directory serves its index.html; a path with no
 *  file and no extension (a client-side route such as /settings) serves root/index.html, as a single-page app's host
 *  does. Safe by default: only requests addressed to 127.0.0.1 or localhost at its port are answered (a page elsewhere
 *  cannot reach it by DNS rebinding), no dotfile or dot-folder is served (.env, .git), and a symlink is followed only
 *  when it stays inside root. Throws for root / or the home folder. */
export function serveStatic(root: string): Promise<StaticServer> {
  if (tooWide(root)) throw new Error(`will not serve ${resolve(root)}: give the folder of the pages (--dir dist, or run from the project).`);
  const base = realpathSync(resolve(root));
  let hosts = new Set<string>();
  const server: Server = createServer((req, res) => {
    if (!hosts.has(String(req.headers.host ?? '').toLowerCase())) {
      res.writeHead(403).end();
      return;
    }
    let path: string;
    try {
      path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    // A backslash or NUL is never part of a web path: on Windows the backslash would be a folder separator.
    if (/[\\\0]/.test(path)) {
      res.writeHead(400).end();
      return;
    }
    let file = normalize(join(base, path));
    const inside = (f: string) => f === base || f.startsWith(base + sep);
    if (!inside(file)) {
      res.writeHead(403).end();
      return;
    }
    // No hidden files or folders (.env, .git, .ssh), checked on the resolved path, part by part.
    if (
      relative(base, file)
        .split(sep)
        .some((part) => part.startsWith('.') && part !== '.well-known')
    ) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file) && !extname(path) && existsSync(join(base, 'index.html'))) file = join(base, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    // A symlink that leads out of root is not followed.
    if (!inside(realpathSync(file))) {
      res.writeHead(403).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
      ok({ origin: `http://127.0.0.1:${port}`, root: base, close: () => new Promise((done) => server.close(() => done())) });
    });
  });
}

/** The directory every file lies in (their deepest common ancestor). */
export function commonDir(files: string[]): string {
  const parts = files.map((f) => dirname(resolve(f)).split(sep));
  const first = parts[0] ?? [];
  let n = first.length;
  for (const p of parts) {
    let i = 0;
    while (i < n && p[i] === first[i]) i++;
    n = i;
  }
  return first.slice(0, n).join(sep) || sep;
}

/** A file's URL on the server rooted at root. */
export const urlOn = (origin: string, root: string, file: string): string =>
  origin + '/' + relative(root, resolve(file)).split(sep).map(encodeURIComponent).join('/');
