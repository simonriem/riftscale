// Macht aus der Seite eine App: offline spielbar, neue Versionen kommen von selbst.
(() => {
  if (navigator.standalone) document.documentElement.classList.add('app'); // iOS meldet display-mode nicht immer richtig
  navigator.storage?.persist?.().catch(() => {}); // bittet den Browser, den Spielstand nicht aufzuräumen
  if (!('serviceWorker' in navigator)) return;
  const lief = !!navigator.serviceWorker.controller; // beim allerersten Besuch gibt es nichts zu ersetzen
  let neu = false, geprueft = Date.now();
  // Eine neue Version startet nur, wenn gerade nichts läuft, das verloren gehen könnte. Sonst beim nächsten Mal.
  const wechseln = () => { if (!neu || !window.SPIEL?.ruhe) return; neu = false; window.SPIEL.speichern(); location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!lief) return; neu = true; if (document.hidden || document.getElementById('auftakt')) wechseln(); });
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      document.addEventListener('visibilitychange', () => {
        wechseln(); // beim Weglegen oder Zurückkommen, nie mitten im Tippen
        if (!document.hidden && Date.now() - geprueft > 60000) { geprueft = Date.now(); reg.update().catch(() => {}); }
      });
    } catch (e) { /* ohne geht es auch, dann nur mit Internet */ }
  });
})();
