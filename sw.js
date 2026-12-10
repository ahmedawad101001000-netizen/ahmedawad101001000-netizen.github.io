/* Ahmed Awad · JOKER — service worker */
const VERSION = 'pwa-2026-12-10-2';
const SHELL_CACHE = 'shell-' + VERSION;
const MEDIA_CACHE = 'media-2026-12-10-1';
const SHELL = [
  './',
  'index.html',
  'ui-enhance.js',
  'site.webmanifest',
  'fonts/c.woff2', 'fonts/r.woff2', 'fonts/s1.woff2', 'fonts/s2.woff2',
  'favicon.ico', 'favicon-32.png', 'favicon-16.png', 'favicon.png',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'logo-nav.png', 'logo-nav-sm.png',
  'des/hero-933w.webp', 'des/hero-640.webp'
];
const MEDIA_DIRS = ['/des/', '/vid/', '/audio/'];
const MEDIA_MAX = 90;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map(url =>
      cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, MEDIA_CACHE]);
    const names = await caches.keys();
    await Promise.all(names.filter(n => !keep.has(n)).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function trim(cache, max) {
  const keys = await cache.keys();
  if (keys.length <= max) return;
  const extra = keys.slice(0, keys.length - max);
  for (const key of extra) await cache.delete(key);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(SHELL_CACHE);
          cache.put('index.html', fresh.clone());
        }
        return fresh;
      } catch (err) {
        const cache = await caches.open(SHELL_CACHE);
        const cached = (await cache.match('index.html')) || (await cache.match('./'));
        if (cached) return cached;
        return new Response('<!doctype html><meta charset="utf-8"><title>offline</title>'
          + '<body style="background:#040818;color:#E4AB2D;font-family:sans-serif;text-align:center;padding:18vh 8%">'
          + '<h1>مفيش اتصال</h1><p style="color:#c9d1e8">افتح الصفحة تاني لما النت يرجع.</p>', {
            headers: { 'content-type': 'text/html; charset=utf-8' }, status: 200
          });
      }
    })());
    return;
  }

  if (MEDIA_DIRS.some(dir => url.pathname.indexOf(dir) !== -1)) {
    event.respondWith((async () => {
      const cache = await caches.open(MEDIA_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone());
          trim(cache, MEDIA_MAX);
        }
        return res;
      } catch (err) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const hit = await cache.match(req);
    const network = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    return hit || (await network) || new Response('', { status: 504, statusText: 'offline' });
  })());
});
