const V = 'hz-v5';
const SC = self.registration.scope;
const CORE = [SC, SC + 'app/', SC + 'manifest.webmanifest', SC + 'icon-192.png', SC + 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const pageKey = u => u.origin + u.pathname.replace(/index\.html$/, '');
/* pages: network first (fresh every time), saved copy only when offline */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.mode !== 'navigate' || !r.url.startsWith(SC)) return;
  const key = pageKey(new URL(r.url));
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const res = await fetch(r);
      if (res && res.ok) c.put(key, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      return (await c.match(key)) || (await c.match(SC + 'app/')) || (await c.match(SC)) || Response.error();
    }
  })());
});
/* photos and videos are not touched: the browser loads them directly */
