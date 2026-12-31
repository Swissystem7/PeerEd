// Play/PWA readiness guard: the manifest, the worker and the icons are
// real files at real URLs (a Blob-URL worker is refused by browsers, so
// the stage-12 blob registration never installed anything). If any of
// these files goes missing or drifts, this test fails.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.subarray(1, 4).toString('latin1'), 'PNG', file + ' is a PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

test('manifest.webmanifest: PeerEd, start_url, standalone, real icon files', () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.name, 'PeerEd');
  assert.equal(m.short_name, 'PeerEd');
  assert.equal(m.start_url, '.');
  assert.equal(m.display, 'standalone');
  const bySize = Object.fromEntries(m.icons.map((i) => [i.sizes, i]));
  assert.ok(bySize['192x192'], 'a 192 icon is declared');
  assert.ok(bySize['512x512'], 'a 512 icon is declared');
  const maskable = m.icons.find((i) => i.purpose === 'maskable');
  assert.ok(maskable, 'a maskable icon is declared');
  for (const icon of m.icons) {
    const file = path.join(ROOT, icon.src);
    assert.ok(fs.existsSync(file), icon.src + ' exists on disk');
    const { w, h } = pngSize(file);
    const [want] = icon.sizes.split('x').map(Number);
    assert.equal(w, want, icon.src + ' width matches its declared size');
    assert.equal(h, want, icon.src + ' is square');
  }
});

test('sw.js: a real worker file caching the shell, the manifest and the icons', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /addEventListener\('install'/, 'install handler');
  assert.match(sw, /addEventListener\('fetch'/, 'fetch handler');
  for (const f of ['./app.html', './manifest.webmanifest', './icons/icon-512.png'])
    assert.ok(sw.includes(f), 'the precache list includes ' + f);
});

test('the built app.html links the manifest and registers sw.js — no blob registration', () => {
  const app = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
  assert.ok(app.includes("swLink.href = 'manifest.webmanifest'"), 'manifest link created in the built file');
  assert.ok(app.includes("register('sw.js')"), 'worker registration in the built file');
  assert.ok(!app.includes('pwaLib.swSource()'), 'no Blob-URL worker in the built file');
  assert.ok(!app.includes('pwaLib.manifestJson()'), 'no Blob-URL manifest in the built file');
});
