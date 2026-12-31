'use strict';
// PeerEd service worker — a real file at a real URL (the shell's old
// Blob-URL registration is refused by browsers, so the worker never
// installed). Same cache-first, offline-only logic as src/lib/pwa.js's
// swSource: cache the app shell on install, answer from the cache,
// never call out to the network on a miss.
var CACHE = 'peered-v1';
var FILES = ['./', './app.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return (k === CACHE || k.indexOf('peered-') !== 0) ? null : caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) { e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('./app.html', { ignoreSearch: true }); }).then(function (hit) { return hit || new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }); })); });
