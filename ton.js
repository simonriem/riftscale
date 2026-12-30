// Klänge: alle werden im Browser erzeugt, es gibt keine Tondateien.
// TON.spiel(name, stufe) spielt einen Klang, TON.an(ja) schaltet ein oder aus.
const TON = (() => {
  let ctx = null, aus = null, rausch = null, an = true, ruhig = 0; const zuletzt = {};
  function bau(c) { // Ausgang mit Begrenzer und ein Vorrat an Rauschen
    const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 1.6; k.threshold.value = -16; k.ratio.value = 8; g.connect(k); k.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx = c; aus = g; rausch = b;
  }
  const huelle = (t, laut, lang, ein = .003) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + ein); g.gain.exponentialRampToValueAtTime(.0001, t + lang); g.connect(aus); return g; };
  function ton(t, von, bis, lang, laut, art = 'sine', ein) { const o = ctx.createOscillator(); o.type = art; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + lang); o.connect(huelle(t, laut, lang, ein)); o.start(t); o.stop(t + lang + .02); }
  function zisch(t, von, bis, lang, laut, art = 'bandpass', q = 1, ein) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = rausch; f.type = art; f.Q.value = q; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + lang); s.connect(f); f.connect(huelle(t, laut, lang, ein)); s.start(t, Math.random() * .4); s.stop(t + lang + .02); }
  const glocke = (t, f, lang, laut) => { ton(t, f, f, lang, laut); ton(t, f * 2.76, f * 2.76, lang * .45, laut * .3); };
  const K = {
    // w = 0 leicht und schnell bis 1 schwer und langsam
    treffer: (t, w = .5) => { zisch(t, 3200 - 1900 * w, 500, .07 + .07 * w, .5); ton(t, 230 - 110 * w, 55, .1 + .14 * w, .5 + .4 * w); },
    krit: (t, w = .5) => { zisch(t, 5200, 400, .22, .7); ton(t, 170, 38, .34 + .1 * w, 1); ton(t + .01, 880, 1320, .16, .16, 'triangle'); },
    platte: t => { for (const [f, v] of [[1240, .22], [1873, .16], [2790, .1]]) ton(t, f, f * .98, .16, v, 'triangle'); zisch(t, 5000, 3000, .05, .3); },
    kraft: t => { ton(t, 420, 840, .2, .16, 'triangle'); zisch(t, 900, 3800, .22, .16); },
    schild: t => { ton(t, 520, 780, .26, .16, 'sine', .04); ton(t, 784, 1170, .26, .09, 'sine', .04); },
    getroffen: t => { ton(t, 130, 48, .16, .55, 'triangle'); zisch(t, 700, 200, .1, .3, 'lowpass'); },
    sieg: t => [392, 523, 659].forEach((f, i) => glocke(t + i * .08, f, .4, .2)),
    boss: t => [262, 392, 523, 659, 784].forEach((f, i) => glocke(t + i * .11, f, .9, .24)),
    nieder: t => [294, 233, 175].forEach((f, i) => ton(t + i * .16, f, f * .94, .42, .26, 'triangle', .02)),
    karte: t => zisch(t, 700, 3400, .16, .28, 'bandpass', 1.4, .05),
    // jede Seltenheit klingt anders: Holz, Münze, Zauberglanz, Gong mit Fanfare, Grollen mit Chor
    beute: (t, r = 0) => [
      () => { ton(t, 210, 120, .13, .55, 'triangle'); ton(t + .1, 165, 100, .14, .4, 'triangle'); zisch(t, 900, 300, .06, .25); },
      () => { glocke(t, 988, .3, .2); glocke(t + .09, 1319, .55, .22); },
      () => { [659, 831, 988, 1245, 1661].forEach((f, i) => glocke(t + i * .06, f, .8, .16)); zisch(t, 2500, 9000, .6, .08, 'bandpass', 2, .2); },
      () => { ton(t, 98, 92, 2.2, .8, 'sine', .01); ton(t, 147, 143, 1.6, .35, 'triangle', .01); zisch(t, 5000, 600, .9, .3); [392, 523, 659, 784, 1047].forEach((f, i) => { glocke(t + .16 + i * .11, f, 1.5, .24); ton(t + .16 + i * .11, f, f, .5, .1, 'sawtooth', .02); }); },
      () => { ton(t, 41, 62, 2.4, 1, 'sawtooth', .2); ton(t, 62, 58, 2.4, .7, 'sine', .05); zisch(t, 200, 1800, 1.3, .5, 'lowpass', 1, .5); [220, 262, 311, 440, 622].forEach((f, i) => { ton(t + .45, f, f * 1.005, 1.9, .13, 'triangle', .5); glocke(t + .5 + i * .13, f * 2, 1.4, .12); }); }
    ][r](),
    stern: t => [1568, 2093, 2637, 3136].forEach((f, i) => glocke(t + i * .05, f, .6, .13)),
    anlegen: t => { zisch(t, 2600, 900, .07, .35); ton(t + .05, 310, 190, .12, .32, 'triangle'); },
    zerlegen: t => { zisch(t, 5200, 700, .28, .4); [1500, 2100, 1800].forEach((f, i) => ton(t + .04 + i * .05, f, f * .8, .1, .09, 'triangle')); },
    schmiede: t => { platteHart(t); platteHart(t + .19); }, portal: t => { ton(t, 60, 190, .8, .5, 'sine', .3); zisch(t, 250, 2600, .8, .3, 'bandpass', 2, .4); },
    tipp: t => ton(t, 620, 480, .045, .09, 'triangle')
  };
  const platteHart = t => { ton(t, 160, 70, .1, .5); for (const f of [1050, 1580, 2410]) ton(t, f, f * .99, .3, .15, 'triangle'); };
  const wach = () => { // Browser erlauben Ton erst nach einer Berührung
    if (!an) return; try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* nur neuere iPhones */ } bau(new A()); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) { ctx = null; }
  };
  if (typeof window !== 'undefined' && window.addEventListener) { for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wach, true); document.addEventListener('visibilitychange', () => { if (ctx && document.hidden) ctx.suspend().catch(() => {}); }); }
  return {
    K, bau, an(ja) { an = ja; if (ja) wach(); },
    stille(ms) { ruhig = performance.now() + ms - 60; if (ctx && aus) { const g = aus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.0001, t, .04); g.setValueAtTime(1.6, t + (ms - 60) / 1000); } },
    spiel(n, x, abstand = 45) { if (!an || !ctx || ctx.state !== 'running') return; const j = performance.now(); if (j < ruhig || j - (zuletzt[n] || -1e9) < abstand) return; zuletzt[n] = j; K[n](ctx.currentTime + .005, x); }
  };
})();
