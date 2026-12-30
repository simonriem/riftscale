// Hält das ganze Spiel auf dem Gerät. Version und Dateiliste setzt das Bauskript ein.
const VERSION = '657516', NAME = 'riftscale-', DATEIEN = {
  "app.css": "sha256-AXqV2oDuD2VGHSwnDN6zMuf1EObGokcfeGSJgkSDGNY=",
  "app.js": "sha256-LzKLKTj89pmf8iqUZgkNCyE4i145uB4tfZw1VQPt1GU=",
  "apple-touch-icon.png": "sha256-jfQuxU0xIW1F4ikS/zTCDP3Uwks3PxFwUXYCPkX4X98=",
  "engine.js": "sha256-h7ZBmLyU0zfKBLXQ2zmEDnxHuakSmhF/7aNxH+YhEWY=",
  "favicon-32.png": "sha256-yQZoH3muscKOV8pTayvWFbaQlMujE5a4OrhKpu0ik2U=",
  "favicon-64.png": "sha256-b3rwHS1JqqcjQcvCW64an8fAkHXk6iTdLnONDJXBDBg=",
  "figuren.js": "sha256-GKumj6Z2rlaGPlyGoyDI9uLvJAaHcVxsJw3dZ6OI2dY=",
  "icon-192.png": "sha256-DOxZ9nKE9us3uUi0L9uGbQ84B+ldAlvoy1QRAck1V7I=",
  "icon-512.png": "sha256-iMp/0X2tWxOOKtLTDhgz8YKTxnz1pf3rWlAaNkObbXg=",
  "icon-maskable-512.png": "sha256-anvrFQVzT49Z4vw2ivn9ez0wZ9v+/UMC2GONwbShWhI=",
  "icons.js": "sha256-g+/O2I0QhN+9aHL2An+vmuoZIF98/gc04X1BPTTaBm8=",
  "index.html": "sha256-HRkFz4c87kR0HWOH0i7PqT17RdqmEfEDAPx3LFel40g=",
  "logo.svg": "sha256-GslgSiBVq/ZhxzkR5pI0FHL/er6mct2P85bTZkurLNQ=",
  "manifest.webmanifest": "sha256-Btb6d5jzQTDwW8bdMn6xaUf6QyJn9aWHUDiomLB0wxg=",
  "schrift/alegreya-sans-400.woff2": "sha256-Yk6n6FpT9ryxX4YheThlRtMYLsjt3jLFEmYtMeG/3hg=",
  "schrift/alegreya-sans-500.woff2": "sha256-3tt+Tc4osHzb67XeT14xoHBsdZWRbC6xlaCNCX6QcNE=",
  "schrift/alegreya-sans-700.woff2": "sha256-Gi8wBuzHBDRb01vkM0HAeyvDP/JZVdcPR5gM/7MJnEg=",
  "schrift/alegreya-sans-800.woff2": "sha256-Dt3g9VMH2F6Ez81IAPStYwuBH0nd5XmgLEQkQLb+How=",
  "schrift/grenze-gotisch-600.woff2": "sha256-kJmquiJWv+ctNYbcCzV6/39DbDlWRiI0D/mOjoioTQo=",
  "schrift/schrift.css": "sha256-dzRjm3LtipyABNF11oB6QFRAhkzClDIWgH1n0MBQp60=",
  "style.css": "sha256-J74I92B4iQ+bJU50CspHGTzRdBA/K1KFNwWYfvxKODQ=",
  "ton.js": "sha256-j140dF4Srb7CrHCJHjGORbPsXhfYI3BiBCoXCmgSPBc=",
  "ui.js": "sha256-VIDZLKLDf718m+79sR8A1g4twBGFgp53PnwMdLE4lU4=",
  "version.js": "sha256-tLE8j316XA7OUocJNRnGQ8+Yvc9hoYor9VjWW+S9kFA="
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
