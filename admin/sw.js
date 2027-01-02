/* Joker Admin — service worker (scope: /admin/) */
const VERSION = 'joker-admin-2027-01-02-1';
const CACHE = 'joker-admin-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'push-config.json',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('joker-admin-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const c = await caches.open(CACHE);
          c.put('index.html', fresh.clone());
        }
        return fresh;
      } catch (err) {
        const c = await caches.open(CACHE);
        const hit = (await c.match('index.html')) || (await c.match('./'));
        if (hit) return hit;
        return new Response('<!doctype html><meta charset="utf-8"><title>offline</title>'
          + '<body style="background:#040818;color:#E4AB2D;font-family:sans-serif;text-align:center;padding:18vh 8%">'
          + '<h1>مفيش اتصال</h1><p style="color:#c9d1e8">افتح Joker Admin تاني لما النت يرجع.</p>', {
            headers: { 'content-type': 'text/html; charset=utf-8' }, status: 200
          });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

/* ---- push ---- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'Joker Admin';
  const opts = {
    body: d.body || 'فيه جديد على الموقع',
    icon: d.icon || 'icon-192.png',
    badge: d.badge || 'icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: d.tag || 'joker-admin',
    renotify: true,
    data: { url: d.url || './' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) return c.focus();
    }
    return self.clients.openWindow(target);
  })());
});

/* page -> SW: show a notification right now (used by the test button) */
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'notify') return;
  e.waitUntil(self.registration.showNotification(d.title || 'Joker Admin', {
    body: d.body || 'إشعار تجربة',
    icon: d.icon || 'icon-192.png',
    badge: d.badge || 'icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: d.tag || 'joker-test',
    data: { url: d.url || './' }
  }));
});
