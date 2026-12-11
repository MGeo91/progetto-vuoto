// Plotter di bordo: l'app si apre anche senza rete (mappa e meteo no).
// La pagina si scarica sempre dalla rete se c'è; la copia salvata serve solo quando manca il segnale.
const V = 'plotter-v1', CDN = ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})));
    await Promise.all(CDN.map(u => fetch(u, {mode: 'no-cors'}).then(r => c.put(u, r)).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = ms => new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin){
    e.respondWith((async () => {
      const c = await caches.open(V);
      try {
        const n = await Promise.race([fetch(r, {cache: 'no-cache'}), timeout(6000)]);
        if (n && n.ok) c.put(r.mode === 'navigate' ? './' : r, n.clone());
        return n;
      } catch(err){
        return (await c.match(r, {ignoreSearch: true})) || (r.mode === 'navigate' ? await c.match('./') : null) || Response.error();
      }
    })());
  } else if (CDN.includes(r.url)){
    e.respondWith(caches.match(r.url).then(m => m || fetch(r)));
  }
});
