// Hält das ganze Spiel auf dem Gerät. Version und Dateiliste setzt das Bauskript ein.
const VERSION = '9efdfd', NAME = 'riftscale-', DATEIEN = {
  "app.css": "sha256-b7wv5uAsv5sobeCyCmQm3nfoWksI1sW91CESFg/M1SU=",
  "app.js": "sha256-Fm1SFAngWitVOPWjOMNcwBbbuYmvlXs1Qce6CmGOKw0=",
  "apple-touch-icon.png": "sha256-tOvjpUrm6Qtz4Pkq9H8f0IOO9xTJlifkpIjMdOlDxCI=",
  "engine.js": "sha256-CbEg19QE18ZLIK2aLn7ZKzSXF43vftlUJPYQL0Fpfd4=",
  "favicon-32.png": "sha256-YHWtQtJyEUKKXFyzmK8c2FHWnkKTAoaA0H2CFZSU96A=",
  "favicon-64.png": "sha256-oeS7aaf7zl8BTCmH9cMESxso9R7CAtdLu4ZfPhqk+g0=",
  "figuren.js": "sha256-LkBFrNh2qane3Vl6pM7Gu4hRsO8HcRuHOA37Ow6luu8=",
  "icon-192.png": "sha256-zdOqnDxBOTizJpJgVdWDQ6WbX8u4ha7TxgW9WIy154k=",
  "icon-512.png": "sha256-NUzXJdThOxjywebMD3O0IOd6GKlDM++Ia6YL6eL7Ue0=",
  "icon-maskable-512.png": "sha256-MWC89F45e3m7oWSpAAGh5wKlvZG3o68+fJVMUNDi96Q=",
  "icons.js": "sha256-p9XUfZQ6HQG7CBNGxi3oWAb/jNDvnR5yCDASG0aK1Xg=",
  "index.html": "sha256-BUmojbYwgolqT8VwxkOrMj16HNWQMVY3qpZNJNIOgOs=",
  "logo.svg": "sha256-yuenoqmHBK1MQiBIcWQ0ePNLAc5krDyZcvdWCmuY8Uo=",
  "manifest.webmanifest": "sha256-Btb6d5jzQTDwW8bdMn6xaUf6QyJn9aWHUDiomLB0wxg=",
  "schrift/alegreya-sans-400.woff2": "sha256-Yk6n6FpT9ryxX4YheThlRtMYLsjt3jLFEmYtMeG/3hg=",
  "schrift/alegreya-sans-500.woff2": "sha256-3tt+Tc4osHzb67XeT14xoHBsdZWRbC6xlaCNCX6QcNE=",
  "schrift/alegreya-sans-700.woff2": "sha256-Gi8wBuzHBDRb01vkM0HAeyvDP/JZVdcPR5gM/7MJnEg=",
  "schrift/alegreya-sans-800.woff2": "sha256-Dt3g9VMH2F6Ez81IAPStYwuBH0nd5XmgLEQkQLb+How=",
  "schrift/grenze-gotisch-600.woff2": "sha256-kJmquiJWv+ctNYbcCzV6/39DbDlWRiI0D/mOjoioTQo=",
  "schrift/schrift.css": "sha256-dzRjm3LtipyABNF11oB6QFRAhkzClDIWgH1n0MBQp60=",
  "style.css": "sha256-+TtjS1wljQnvJQ0FyosXiOqKpqQYRCyLB59EMBYCGT8=",
  "ton.js": "sha256-j140dF4Srb7CrHCJHjGORbPsXhfYI3BiBCoXCmgSPBc=",
  "ui.js": "sha256-5bzaTly06aJnUF5T9d1NQu3wmOKEfluxwLiCY0qcfwk=",
  "version.js": "sha256-ksbno0toP27aMN60PfpahZnRSWhCO48Ten+Jae/OJ6s="
};
// Jede Datei wird mit ihrer Prüfsumme geladen: Entweder kommt eine neue Version vollständig an oder gar nicht.
self.addEventListener('install', e => e.waitUntil((async () => {
  // Erst alles vollständig laden und prüfen, dann speichern. Ein abgebrochenes Speichern würde sonst die nächste Version aufhalten.
  const da = await Promise.all(Object.entries(DATEIEN).map(async ([pfad, integrity]) => {
    const r = await fetch(new Request(pfad, { cache: 'reload', integrity })); if (!r.ok) throw new Error(pfad);
    return [pfad, new Response(await r.arrayBuffer(), { headers: { 'content-type': r.headers.get('content-type') || '' } })];
  }));
  const c = await caches.open(NAME + VERSION); for (const [pfad, r] of da) await c.put(pfad, r);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
  caches.keys().then(N => N.forEach(n => { if (n.startsWith(NAME) && n !== NAME + VERSION) caches.delete(n); })).catch(() => {}); // aufräumen, ohne den Start aufzuhalten
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), hier = new URL('./', self.location); if (e.request.method !== 'GET' || u.origin !== hier.origin || !u.pathname.startsWith(hier.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME + VERSION), da = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    return da || fetch(e.request);
  })());
});
