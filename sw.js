/* Service worker — jen oznámení do telefonu (Web Push). Nic neukládá do mezipaměti, aplikace se načítá vždy čerstvá. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'FBC Strakonice';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: '/icons/icon-192.png',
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
