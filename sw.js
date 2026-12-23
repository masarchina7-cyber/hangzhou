const V = 'hz-v4';
const SC = self.registration.scope;
const CORE = [SC, SC + 'app/', SC + 'manifest.webmanifest', SC + 'icon-192.png', SC + 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const notify = () => self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ t: 'hz-updated' })));
const pageKey = u => u.origin + u.pathname.replace(/index\.html$/, '');
function swr(e, key) {
  e.respondWith((async () => {
    const c = await caches.open(V);
    const cached = await c.match(key);
    const old = cached ? cached.clone() : null;
    const net = fetch(e.request, { cache: 'no-store' }).then(async res => {
      if (res && res.ok) {
        const txt = await res.clone().text();
        await c.put(key, res.clone());
        if (old) { const o = await old.text(); if (o !== txt) await notify(); }
      }
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    const res = await net;
    return res || (await c.match(SC + 'app/')) || (await c.match(SC)) || Response.error();
  })());
}
function img(e) {
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const res = await fetch(e.request);
      if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const m = await c.match(e.request);
      return m || Response.error();
    }
  })());
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !r.url.startsWith(SC)) return;
  if (/\.(mp4|webm)$/i.test(u.pathname)) return;
  if (r.mode === 'navigate') return swr(e, pageKey(u));
  if (/\.(jpe?g|png|webp|gif|svg)$/i.test(u.pathname)) return img(e);
});
