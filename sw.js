const V = 'hz-v3';
const SC = self.registration.scope;
const K_IDX = SC, K_DATA = SC + 'data.json';
const CORE = [SC, SC + 'manifest.webmanifest', SC + 'icon-192.png', SC + 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const notify = () => self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ t: 'hz-updated' })));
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
    return res || (await c.match(K_IDX)) || Response.error();
  })());
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !r.url.startsWith(SC)) return;
  if (/\.(mp4|webm)$/i.test(u.pathname)) return;
  if (r.mode === 'navigate') return swr(e, K_IDX);
  if (/\.(jpe?g|png|webp|gif|svg)$/i.test(u.pathname)) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
  }
});
