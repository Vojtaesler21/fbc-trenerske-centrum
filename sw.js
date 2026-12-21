/* Service worker — oznámení do telefonu (Web Push) + start aplikace i bez signálu.
   Síť má vždy přednost (aplikace je vždy čerstvá); z mezipaměti se bere jen když síť nejde.
   Data (Supabase) se nikdy necachují. */
const CACHE = 'fbc-shell-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/logo.webp'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const cacheable = (u) => u.origin === self.location.origin
  ? !u.pathname.startsWith('/_blob/') && !u.pathname.startsWith('/api/')
  : ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname);
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (!cacheable(u)) return;
  e.respondWith((async () => {
    try {
      // slabý signál: když máme uloženou kopii a síť neodpoví do 7 s, použije se kopie (jinak by start v tělocvičně visel)
      const cached = await caches.match(r, { ignoreSearch: r.mode === 'navigate' });
      const res = cached ? await Promise.race([fetch(r), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))]) : await fetch(r);
      if (res && (res.ok || res.type === 'opaque')) { const c = await caches.open(CACHE); c.put(r, res.clone()).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = await caches.match(r, { ignoreSearch: r.mode === 'navigate' });
      if (hit) return hit;
      if (r.mode === 'navigate') { const idx = await caches.match('/'); if (idx) return idx; }
      throw err;
    }
  })());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'FBC Strakonice';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    lang: 'cs',
    timestamp: d.at || Date.now(),
    data: { go: d.go || '' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || '';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find((c) => new URL(c.url).origin === self.location.origin);
    if (w) { w.postMessage({ type: 'fbc-go', go }); try { await w.focus(); } catch {} return; }
    await self.clients.openWindow('/' + (go ? '?go=' + encodeURIComponent(go) : ''));
  })());
});
