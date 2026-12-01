import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { commonDir, serveStatic, urlOn } from './serve.ts';

test('serves a folder over http: files with their types, index.html for a folder and for an app route, nothing outside', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ui-serve-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), '<!doctype html><script type="module" src="/assets/app.js"></script>');
  writeFileSync(join(root, 'assets', 'app.js'), 'document.body.textContent = "ok";');
  const s = await serveStatic(root);
  try {
    const js = await fetch(s.origin + '/assets/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type') ?? '', /javascript/);
    for (const path of ['/', '/settings']) {
      const r = await fetch(s.origin + path);
      assert.equal(r.status, 200, path);
      assert.match(await r.text(), /type="module"/);
    }
    assert.equal((await fetch(s.origin + '/assets/missing.js')).status, 404);
    // A path out of the folder never reaches the file: the request is answered from inside it.
    const out = await new Promise<{ status: number; body: string }>((ok) => {
      const { request } = require('node:http') as typeof import('node:http');
      const r = request(s.origin + '/', { path: '/../../etc/hosts' }, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => ok({ status: res.statusCode ?? 0, body }));
      });
      r.end();
    });
    assert.ok(out.status === 403 || !/localhost/.test(out.body), `status ${out.status}`);
    assert.equal(urlOn(s.origin, root, join(root, 'assets', 'app.js')), s.origin + '/assets/app.js');
  } finally {
    await s.close();
  }
});

test('files given together are served from the folder they share', () => {
  assert.equal(commonDir(['/a/b/c/x.html', '/a/b/d/y.html']), '/a/b');
  assert.equal(commonDir(['/a/b/x.html']), '/a/b');
});

test('answers only this machine by its own address, never a dotfile, never a symlink out of the folder, never / or home', async () => {
  const { symlinkSync } = await import('node:fs');
  const { homedir } = await import('node:os');
  const { tooWide } = await import('./serve.ts');
  const root = mkdtempSync(join(tmpdir(), 'ui-serve-'));
  const outside = mkdtempSync(join(tmpdir(), 'ui-secret-'));
  writeFileSync(join(outside, 'secret.txt'), 'secret');
  writeFileSync(join(root, '.env'), 'TOKEN=1');
  mkdirSync(join(root, '.git'));
  writeFileSync(join(root, '.git', 'config'), '[core]');
  writeFileSync(join(root, 'a.html'), '<p>a</p>');
  symlinkSync(join(outside, 'secret.txt'), join(root, 'link.txt'));
  const s = await serveStatic(root);
  try {
    assert.equal((await fetch(s.origin + '/a.html')).status, 200);
    assert.equal((await fetch(s.origin + '/.env')).status, 404);
    assert.equal((await fetch(s.origin + '/.git/config')).status, 404);
    // Encoded backslashes and NUL never reach the file system.
    assert.equal((await fetch(s.origin + '/%5C.env')).status, 400);
    assert.equal((await fetch(s.origin + '/a.html%00')).status, 400);
    assert.equal((await fetch(s.origin + '/link.txt')).status, 403);
    // DNS rebinding: a request that names another host is refused.
    const port = new URL(s.origin).port;
    const other = await new Promise<number>((ok) => {
      const r = require('node:http').request(
        { host: '127.0.0.1', port, path: '/a.html', headers: { host: `evil.example:${port}` } },
        (res: { statusCode?: number; resume: () => void }) => {
          res.resume();
          ok(res.statusCode ?? 0);
        },
      );
      r.end();
    });
    assert.equal(other, 403);
  } finally {
    await s.close();
  }
  assert.equal(tooWide('/'), true);
  assert.equal(tooWide(homedir()), true);
  assert.equal(tooWide(root), false);
});
