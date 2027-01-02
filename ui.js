// Anzeige und Bedienung. Die Regeln stehen in engine.js.
(() => {
  const app = document.getElementById('app'), KEYS = ['loot-startinsel-1', 'loot-startinsel-1-spieler2'], WER = 'loot-startinsel-spieler', RC = ['var(--r0)', 'var(--r1)', 'var(--r2)', 'var(--r3)', 'var(--r4)'];
  // Fünf Punkte zur Bedienung (30.12.): jeder lässt sich hier einzeln abschalten, dann ist alles wie vorher
  const BED = { setsUnten: true, filterKnopf: true, leuchten: true, schloss: true, zeichen: true };
  let filtAuf = false;
  let S, V = 'kampf', out = null, slot = '', spiel = null, probe = null, zuletzt = Date.now(), sicher = false, serie = null, teil = 0, rolle = 0, nullen = false, filt = { el: '', r: '', sort: 'macht' }, welt = 'start', lauf = null, zurueck = '', um = { an: false }, rezept = '', arte = '', runde = 0, seit = 0, vorher = '', eile = false;
  const ic = (n, c = 'currentColor', s = 28) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${(ICONS[n] || '').replaceAll('fill="currentFill"', `fill="${c}" fill-opacity=".2"`)}</svg>`;
  const z = (x, d = 0) => x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const n1 = x => (Math.round(x * 10) / 10).toLocaleString('de-DE');
  // Zwei getrennte Spielstände auf demselben Gerät. Der erste ist der ursprüngliche.
  let wer = 0; const imKopf = []; // imKopf: falls der Browser nichts speichern darf
  const speichern = () => { const j = Date.now(); S.zeit += Math.min(60000, j - zuletzt); zuletzt = j; try { localStorage.setItem(KEYS[wer], JSON.stringify(S)); } catch (e) { /* ohne Speicher läuft das Spiel trotzdem */ } };
  const btn = (a, t, k = '', x = '') => `<button type="button" class="b ${k}" data-a="${a}" ${x}>${t}</button>`;
  const VORLAUF = 180; // in Listen füllt sich eine Zeile erst nach dieser Zeit, damit Tippen und Scrollen nichts aufleuchten lässt
  const HALTEN = 1000; // so lange hältst du einen Knopf zum Zerlegen gedrückt, in Millisekunden
  const halt = (a, t, n, k = '') => `<button type="button" class="b kl halt ${k}" style="--h:${HALTEN}ms" data-a="${a}" data-halt><i></i><span>${t}<small>Halten, ${preis('spl', n, '+')}</small></span></button>`;
  const tonAn = () => S.ton !== 0, tonKnopf = () => `<button type="button" class="ton" data-a="ton" aria-label="Ton" aria-pressed="${tonAn()}">${ic(tonAn() ? 'ton' : 'stumm', 'currentColor', 24)}</button>`;
  const EILE = 2; // so viel schneller läuft der Kampf, solange der Knopf gehalten wird
  // Der große Knopf liegt auf jedem Bildschirm an derselben Stelle, darunter eine Zeile so hoch wie die Leiste
  const unterzeile = (t = '', k = '', st = '') => `<div class="nachfuss ${k}" style="${st}">${t}</div>`;
  const kampfFuss = () => { const halt = serie ? btn('serieaus', serie.aus ? 'Endet' : 'Anhalten', '', serie.aus ? 'disabled' : '') : ''; return S.frei.karte ? `<div class="fuss seiten">${halt || '<i></i>'}<i></i>${tonKnopf()}</div>${nav(E.eilOffen(S) ? { eile: 1, i: 'tempo', t: `${EILE}× halten` } : null, 1)}` : `<div class="fuss lauf">${halt}<span class="b eile aus breit"></span></div>${unterzeile(tonKnopf(), 'tonz')}`; };
  // iPhones vibrieren im Browser nur, wenn der Finger selbst einen Schalter trifft: Er liegt unsichtbar über der Fläche
  const HAP = '<label class="hap" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label>';
  const ruettle = m => { try { navigator.vibrate?.(m); } catch (e) { /* kann nicht jedes Gerät */ } };
  const bosse = () => Object.keys(E.BOSS).filter(b => E.waehlbar(S, b) && (b !== 'burg' || E.burgOffen(S)));
  const plan = (b, s = E.stats(S)) => E.schaetze(s, E.enemy(b, Math.random));

  // ---- Bausteine ----
  const PROZ = ['kraft', 'zauber', 'cc', 'cd', 'as', 'ls', ...E.ELKEYS];
  const GF = { spl: 'var(--gold)', kern: '#c9a6ff' };
  const EF = { feuer: '#ff9a6b', gift: '#a5d86a', blutung: '#ff7d86', schatten: '#c3abf0', blitz: '#ffe36b', wasser: '#6fc4ff', heilig: '#fff3d6', pflanze: '#3fcf97' };
  const farbe = el => EF[el] || 'var(--fg, #efe7d8)', elemente = s => (s.alt ? [s.el, s.alt.el].sort((a, b) => s.pkt[b] - s.pkt[a]) : s.el ? [s.el] : []),
    // Bei Hybrid stehen immer beide Elemente da, das mit den meisten Punkten zuerst. Gerechnet wird mit dem, das mehr Schaden macht.
    elNamen = (s, ohne = 'physisch') => elemente(s).map(k => E.ELEMENTE[k]).join(' und ') || ohne,
    elBilder = (s, g, c) => { const L = elemente(s); return L.length ? `<i class="els ${L.length > 1 ? 'zwei' : ''}">${L.map(k => ic(k, c || EF[k], L.length > 1 ? Math.round(g * .84) : g)).join('')}</i>` : ''; },
    schule = s => elemente(s).map(k => `<strong style="color:${EF[k]}">${E.ELEMENTE[k]}</strong>`).join(' und ') || '<strong>Physisch</strong>';
  // Alle Werte eines Teils als Zeilen: [Name, Zahl, Text]
  function wl(...its) {
    const x = {}, r = [], it = its[0]; for (const i of its) { const q = E.itemStats(i); if (i !== it && it.s === 'waffe') x.neben = q.dps; for (const k in q) x[k] = (x[k] || 0) + q[k]; }
    const p = (n, v, d, e = '') => v > .04 && r.push([n, v, z(v, d) + e]);
    if (it.s === 'waffe') { const t = E.art(it).rate; p('Pro Treffer', (x.dps) / t, 0); p('Schläge pro Sekunde', t, 2); }
    p('Schaden pro Sekunde', x.dps, 1); p('Leben', x.hp, 0); p('Verteidigung', x.arm, 0); p('Regeneration', x.reg, 1); p('Dornen', x.dor, 1); p('Schutzschild', x.sch, 0);
    for (const k of PROZ) p(E.ATTR[k].n, x[k], 0);
    return r;
  }
  const st = (n, ...its) => (its.some(i => i.at.some(x => x[2] && E.ATTR[x[0]].n === n)) ? '<em class="stern" aria-label="Meisterwert">★</em>' : '');
  const kurz = it => wl(it).filter(([n]) => n !== 'Schläge pro Sekunde').map(([n, , t]) => `<span class="nb">${t} ${el(n)}${st(n, it)}</span>`).join(', ');
  // Für die Liste noch kürzer: Schaden pro Sekunde reicht, Namen gekürzt
  const KURZ = { 'Schaden pro Sekunde': 'Schaden/s', Verteidigung: 'Verteid.', 'Krit-Chance': 'Krit', 'Krit-Multiplikator': 'Krit-Multi', Angriffstempo: 'Tempo', Regeneration: 'Heilung/s', Schutzschild: 'Schild' };
  const knapp = it => wl(it).filter(([n]) => n !== 'Schläge pro Sekunde' && n !== 'Pro Treffer').map(([n, , t]) => { const k = E.ELKEYS.find(k => E.ATTR[k].n === n); return `<span class="nb">${t} ${k ? `<em style="color:${EF[k]}">${E.ELEMENTE[k]}</em>` : KURZ[n] || n}${st(n, it)}</span>`; }).join(', ');
  // Die legendäre Kraft eines Teils als Satz
  const kraft = (it, k = '') => { const l = E.legende(it); return l ? `<span class="lg ${l.rot ? 'rot' : ''} ${k}"><b>${l.k}:</b> ${l.t}</span>` : ''; };
  const mz = it => `<b class="mz">Macht ${E.macht(it)}</b>`;
  const art2 = it => (it.s === 'waffe' ? (E.zweihand(it) ? 'zweihändig' : 'einhändig') : E.RAR[it.r].n.toLowerCase()), unter = it => `${mz(it)}, ${art2(it)}`;
  // Zeichen für alles, womit man bezahlt: Splitter, Riftkern und je Element eine Essenzkugel
  const wz = (k, s = 20, c) => (GF[k] ? ic(k === 'spl' ? 'splitter' : 'kern', c || GF[k], s) : `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c || EF[k]}" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="12" r="11" stroke-width="1.5" fill="${c || EF[k]}" fill-opacity=".16"/><path d="M5.200 9.500a7.500 7.500 0 0 1 3.300-4" stroke-width="1.3" opacity=".75"/><g transform="translate(5.100 5.300) scale(.575)" stroke-width="2.300">${(ICONS[k] || '').replaceAll('fill="currentFill"', `fill="${c || EF[k]}" fill-opacity=".45"`)}</g></svg>`);
  const wn = (k, n) => (k === 'spl' ? 'Splitter' : k === 'kern' ? (n === 1 ? 'Riftkern' : 'Riftkerne') : E.essenz(k));
  const menge = (k, n, s = 18, c, vor = '') => `<span class="mge" role="img" aria-label="${vor}${n} ${wn(k, n)}">${wz(k, s, c)}<b>${vor}${n}</b></span>`, preis = (k, n, vor) => menge(k, n, 17, 'currentColor', vor);
  const kachel = (it, g = 44) => `<div class="ik" style="width:${g}px;height:${g}px;border-color:${RC[it.r]}">${ic(E.art(it).i, RC[it.r], g * .66)}</div>`;
  const den = m => E.BOSS[m].n.replace(/^Der /, 'den ').replace(/^Die /, 'die ').replace(/(krake|riese)$/, '$1n').replace(/fürst$/, 'fürsten').replace(/drache$/, 'drachen').replace('vergessene', 'vergessenen');
  const el = n => { const k = E.ELKEYS.find(k => E.ATTR[k].n === n); return k ? `<em style="color:${EF[k]}">${n}</em>` : n; };
  // Kraft der anderen Schule wirkt mit dem Element des Charakters nicht
  const tot = (n, s) => [s, ...(s.alt ? [s.alt] : [])].every(x => n === E.ATTR[E.MAGIE.includes(x.el) ? 'kraft' : 'zauber'].n);
  // ---- Die Karte: Jedes Teil ist überall gleich aufgebaut ----
  // Oben Seltenheit und Platz, dann Bild und Macht, Name, Werte in fester Reihenfolge, unten die besondere Kraft.
  const REIHE = ['Pro Treffer', 'Schläge pro Sekunde', 'Schaden pro Sekunde', ...PROZ.filter(k => k !== 'ls').map(k => E.ATTR[k].n), ...E.SCHUTZ.map(k => E.ATTR[k].n)], SCHUTZN = E.SCHUTZ.map(k => E.ATTR[k].n); // erst Angriff, dann Schutz
  const KNAPP = { 'Pro Treffer': 'Pro Treffer', 'Schläge pro Sekunde': 'Schläge/s', ...KURZ }, stellen = n => (n === 'Schläge pro Sekunde' ? 2 : /^(Schaden pro Sekunde|Regeneration|Dornen)$/.test(n) ? 1 : 0);
  const kname = (n, klein) => { const k = E.ELKEYS.find(k => E.ATTR[k].n === n); return k ? `<em style="color:${EF[k]}">${klein ? ic(k, EF[k], 14) + E.ELEMENTE[k] : n}</em>` : klein ? KNAPP[n] || n : n; };
  // o: tag = Überschrift, gegen = das andere Teil (oder mehrere), neu = Unterschiede als Zahl zeigen, s = Werte des Charakters, platz
  function teilkarte(its, o = {}) {
    const [it, zwei] = its, klein = !!o.tag, a = it ? wl(...its) : [], b = o.gegen && o.gegen.length ? wl(...o.gegen) : [], f = (l, n) => l.find(x => x[0] === n), namen = REIHE.filter(n => f(a, n) || f(b, n));
    const ersterSchutz = namen.find(n => SCHUTZN.includes(n)), zeilen = namen.map(n => {
      const x = f(a, n), y = f(b, n), p = x ? x[1] : 0, q = y ? y[1] : 0, d = stellen(n), v = +(p - q).toFixed(d), aus = o.s && tot(n, o.s), egal = !o.gegen || aus || !v || /^(Pro|Schläge)/.test(n);
      return `<span class="wz ${n === ersterSchutz && n !== namen[0] ? 'grenze' : ''} ${/^(Pro|Schläge)/.test(n) ? 'takt' : ''} ${aus ? 'tot' : ''} ${st(n, ...its) ? 'gst' : ''} ${egal ? '' : v > 0 ? 'mehr' : 'weniger'}"><span>${kname(n, klein)}${st(n, ...its)}</span><b>${x ? x[2] : '–'}</b>${klein ? `<i>${egal ? '' : o.neu ? (v > 0 ? '+' : '−') + z(Math.abs(v), d) : v > 0 ? '▲' : '▼'}</i>` : ''}</span>`;
    }).join('');
    const tag = klein ? `${o.halt ? '<i class="full"></i>' : ''}<span class="ktag">${o.tag}</span>` : '', tun = o.tun ? `<span class="ktun ${o.art || ''}">${o.tun}</span>` : '', kk = o.tun ? `wahlk ${o.halt ? 'halt' : ''} ${o.a ? '' : 'starr'}` : '', at = o.a ? `data-a="${o.a}" role="button" tabindex="0" ${o.halt ? `data-halt style="--h:${HALTEN}ms"` : ''}` : '';
    if (!it) return `<span class="kt klein leerk ${kk}" ${at}>${tag}<span class="kt1"><span>Leer</span><span>${E.SLOT_NAME[o.platz]}</span></span><span class="kt2"><span class="ik leer"></span></span><span class="fr ktn mu">Noch leer</span><span class="kw">${zeilen}</span>${tun}</span>`;
    const m0 = o.gegen && o.gegen[0] ? E.macht(o.gegen[0]) : null, dm = m0 == null ? 0 : E.macht(it) - m0;
    return `<span class="kt ${klein ? 'klein' : ''} rf f${it.r} ${kk}" ${at}>${tag}<span class="kt1"><span class="r${it.r}">${E.RAR[it.r].n}</span><span>${it.s === 'waffe' ? (E.zweihand(it) ? 'Zweihändig' : 'Einhändig') : it.r === 4 ? '' : E.SLOT_NAME[it.s]}</span></span><span class="kt2">${`<span class="ik" style="border-color:${RC[it.r]}">${ic(E.art(it).i, RC[it.r], klein ? 30 : 58)}</span>`}<span class="ktm"><small>Macht</small><b>${E.macht(it)}</b>${o.neu && dm ? `<em class="${dm > 0 ? 'ok' : 'bad'}">${dm > 0 ? '▲' : '▼'} ${Math.abs(dm)}</em>` : ''}</span></span><span class="fr ktn r${it.r}">${E.name(it)}</span>${zwei ? `<span class="ktz">mit <span class="r${zwei.r}">${E.name(zwei)} ${E.macht(zwei)}</span></span>` : ''}<span class="kw">${zeilen}</span>${its.some(i => i.leg) ? `<span class="ktk">${its.map(i => kraft(i)).join('')}</span>` : ''}${tun}</span>`;
  }
  // Zwei Karten nebeneinander: Grün ist besser als das andere Teil, Rot schlechter. Darunter nur Hinweise, keine Summen: Die Teile selbst sollen zählen.
  const kasten = x => (x ? `<div class="kasten">${x}</div>` : '');
  function duell(alt, neu, platz, L = {}, R = {}) { // L und R: was ein Tipp auf die linke oder rechte Karte tut
    const G = E.mit(S, neu, platz); if (!G) return `<div class="duell">${teilkarte([S.items[S.gear.waffe]], { tag: 'Braucht beide Hände', ...L })}${teilkarte([neu], { tag: 'Neu', ...R })}</div><p>Dafür brauchst du zuerst eine Waffe für eine Hand.</p>`;
    // Ändert das Teil auch die andere Hand, stehen Waffe und Nebenhand zusammen auf jeder Seite
    const paar = (platz === 'waffe' && G.neben !== S.gear.neben) || (platz === 'neben' && G.waffe !== S.gear.waffe), teile = (g, x) => (paar ? ['waffe', 'neben'].map(k => S.items[g[k]]).filter(Boolean) : x ? [x] : []);
    const A = teile(S.gear, alt), B = teile(G, neu), b = wl(...B);
    const [s, n] = E.vergleich(S, neu, platz);
    return `<div class="duell">${teilkarte(A, { tag: 'Angelegt', gegen: B, s, platz, ...L })}${teilkarte(B, { tag: 'Neu', gegen: A, neu: 1, s: n, platz, ...R })}</div>
${kasten(`${elemente(n).sort().join() !== elemente(s).sort().join() ? `<div class="wechsel">${ic('tausch', 'var(--gold)', 22)}<span>Dein Element wechselt: ${schule(s)} wird zu ${schule(n)}${(L => (L.length ? `<small class="mu">Neu: ${L.map(([k, p]) => `${E.ELEMENTE[k]} ${z(p)}`).join(', ')} Punkte</small>` : ''))(rang(n).filter(x => x[1] > 0 && (istEl(n, x[0]) || istEl(s, x[0]))))}</span></div>` : ''}${b.some(x => tot(x[0], n)) ? `<div class="mu">${b.find(x => tot(x[0], n))[0]} wirkt nicht ${n.el ? `mit ${E.ELEMENTE[n.el]}` : 'ohne Magie-Element'}.</div>` : ''}`)}`;
  }
  const wertvoll = it => E.SPLITTER[it.r] + [...Array(it.up)].reduce((n, _, i) => n + Math.floor(E.KOSTEN[i] / 2), 0);
  // Die Leiste mit dem großen Knopf in der Mitte. g = was er hier tut: { a: Aktion, i: Symbol, t: Text, aus: gesperrt, eile: zum Halten, hap: mit Vibration }. Ohne g ist er klein und führt zur Karte.
  const SECHS = '<svg class="sechs" viewBox="0 0 108 114" aria-hidden="true"><path class="s0" d="M5 31L54 6l49 25v48L54 112 5 87z"/><path class="s1" d="M4 27v56l50 27 50-27V27z"/><path class="s2" d="M54 110l50-27V27L54 50z"/><path class="s3" d="M54 2l50 25v45L54 98 4 72V27z"/><path class="s4" d="M5 71V27.500L54 3l49 24.500"/></svg>';
  const gross = g => { const T = g && g.hap ? 'div' : 'button', hoch = g ? 'hoch' : '', x = g || { a: 'v:karte', i: 'karte', t: 'Karte' }; /* nur das Symbol, der Text ist für die Sprachausgabe */ return `<${T} ${T === 'button' ? 'type="button"' : 'role="button" tabindex="0"'} class="gross ${hoch} ${x.eile ? 'eil' : ''} ${x.aus ? 'zu' : ''} ${x.eile && eile ? 'an' : ''}" ${x.eile ? 'data-eile' : `data-a="${x.a}"`} aria-label="${x.t}" ${x.aus ? 'disabled' : ''}>${SECHS}<span>${ic(x.i, 'currentColor', g ? 46 : 32)}</span>${x.hap ? HAP : ''}</${T}>`; };
  const nav = (g, ruht) => { if (!S.frei.karte) return unterzeile();
    const p = ([v, i, t]) => `<button type="button" data-a="v:${v}" ${ruht ? 'disabled' : ''} class="${V === v || (v === 'schmiede' && (V === 'um' || V === 'hart' || V === 'lootfilter')) || (v === 'rift' && V.startsWith('raid')) ? 'an' : ''}">${ic(i, 'currentColor', 24)}${t}${v === 'talente' && !ruht && E.punkte(S) > 0 ? `<i class="frei" aria-label="${E.punkte(S)} frei">${E.punkte(S)}</i>` : ''}</button>`;
    return `<nav class="nav ${ruht ? 'ruht' : ''}"><div>${[['ausruestung', 'brust', 'Ausrüstung'], ...(S.frei.schmiede ? [['schmiede', 'schmiede', 'Schmiede']] : [])].map(p).join('')}</div>${ruht && !g ? '<i class="gross"></i>' : gross(g)}<div>${[...(E.talentpunkte(S) ? [['talente', 'stern', 'Talente']] : []), ...(E.riftOffen(S) ? [['rift', 'portal', E.raidOffen(S) ? 'Rift, Raid' : 'Rifts']] : [])].map(p).join('')}</div></nav>`; };
  // Zeile über der Leiste: links und rechts ein Knopf, dazwischen ragt der große herein
  const haupt = (g, links = '', rechts = '') => (S.frei.karte ? `<div class="fuss seiten">${links || '<i></i>'}<i></i>${rechts || '<i></i>'}</div>${nav(g)}` : `<div class="fuss">${links}${btn(g.a, g.t, links ? 'h' : 'h breit', g.aus ? 'disabled' : '')}</div>${nav()}`);
  const KAMPF = { a: 'kampf', i: 'schwert', t: 'Kampf' };
  const NEU = {
    karte: ['Die Karte', 'Du wählst selbst, welches Feld du als Nächstes eroberst.'], schmiede: ['Die Schmiede', 'Zerlege, was du nicht brauchst, und verstärke mit den Splittern dein Lieblingsteil.'],
    filter: ['Der Lootfilter', 'Gewöhnliche Teile werden ab jetzt sofort zu Splittern, außer sie verbessern dein Set. In der Schmiede stellst du das ein.'], lfm: ['Lootfilter: Mindestmacht', 'Der Filter kann jetzt auch alles zerlegen, was zu weit unter der Macht deines Sets liegt. Du stellst das in der Schmiede ein.'], lfe: ['Lootfilter: Elemente', 'Der Filter kann jetzt auch Beute nach Element zerlegen. In der Schmiede tippst du an, welche Elemente du nicht mehr willst.'], set2: ['Ein zweites Set', 'Du hast jetzt Platz für eine zweite Ausrüstung. Das neue Set ist noch leer. Du wechselst mit einem Druck.'],
    turm: ['Der Spähturm', 'Du siehst jetzt alles im Umkreis von drei Feldern.'], burg: ['Die Burg ist offen', () => `${E.BOSS.burg.n} wartet.`],
    element: ['Du hast ein Element', () => `Dein ganzer Schaden ist jetzt <strong style="color:${EF[E.stats(S).el] || 'inherit'}">${E.ELEMENTE[E.stats(S).el] || 'elementar'}</strong>. Das Element mit der höchsten Meisterschaft auf deiner Ausrüstung bestimmt ihn. Auf den nächsten Inseln fallen die Bosse nur mit einem bestimmten Element.`],
    eile: ['Schneller kämpfen', `Halte im Kampf den großen Knopf gedrückt, dann läuft alles ${EILE}-mal so schnell. Am Ergebnis ändert das nichts.`],
    eff: ['Elemente wirken jetzt', 'Feuer verbrennt, Gift stapelt sich, Blutung reißt bei Krits Wunden, Blitz schlägt nach, Wasser bremst, Schatten heilt dich, Heilig gibt dir einen Schutzschild und Pflanze gibt dir Dornen. Je mehr Meisterschaft, desto stärker. Auch dein Nebenelement wirkt ein wenig.'],
    um: ['Umschmieden', 'In der Schmiede kannst du jetzt an einem Teil einen Wert gegen einen anderen tauschen. Du bekommst zwei Vorschläge und darfst auch beim alten bleiben.'],
    stern: ['Meisterwerte', 'Sechs Endbosse sind besiegt. Ab jetzt liegt bei manchen Teilen ein Wert weit über dem Üblichen. Du erkennst ihn am goldenen Stern.'],
    leg: ['Ein legendäres Teil', 'Legendäre Teile haben zusätzlich eine Kraft, die im Kampf von selbst wirkt. Ihre Zahl steht am Teil. Kraft und Meisterschaft verstärken Schaden, der dort steht.'],
    rift: ['Die Rifts sind offen', 'Unten in der Leiste findest du jetzt die Rifts: zehn Kämpfe und ein Wächter auf Zeit. Die Stufe wählst du selbst, und nur dort gibt es Riftkerne.'],
    raid: ['Der Raid ist offen', 'Der Wandler hat drei Gestalten, und jede fällt nur mit einem anderen Element. Du brauchst also drei Sets. Den Schlüssel machst du aus Essenz und Riftkernen. Besiegst du ihn, bekommst du ein zufälliges Artefakt. Du findest ihn unten bei den Rifts.'],
    drachen: ['Die Drachen erwachen', 'Alle acht Elementinseln gehören dir. Hinter jeder liegt jetzt eine Dracheninsel mit 24 Feldern und 6 Siegen je Feld. Jeder Drache gibt dir eine Schuppe und ein legendäres Teil, das es nur bei ihm gibt. Acht Schuppen rufen den Urdrachen.'],
    schuppe: [() => `${E.schuppen(S)} von 8 Schuppen`, () => `${E.DRACHEN[E.HIER].n} ist gefallen. Du hast seine Schuppe und kannst <strong class="r3">${E.DRACHEN[E.HIER].teil}</strong> ab jetzt in der Schmiede herstellen.`],
    ur: ['Der Urdrache ist wach', 'Alle acht Schuppen gehören dir. Er wartet in der Mitte der Weltkarte und hat acht Köpfe. Jeder fällt mit einem anderen Element, du brauchst also alle deine Sets.'],
    hart: ['Härten', () => `In der Schmiede kannst du jetzt einen Wert deiner Wahl zum Meisterwert machen, je Teil einmal. Das kostet ${E.HART.kerne} Riftkerne.`],
    arte: ['Dein erstes Artefakt', 'Artefakte sind rot und brechen eine Regel des Spiels, haben aber auch einen Preis. Dafür öffnet sich jetzt ein eigener Platz in deiner Ausrüstung, für immer genau ein Artefakt.'],
    rezept: [() => (S.rez.length < 2 ? 'Dein erstes Rezept' : 'Ein neues Rezept')],
    talent: [() => `Level ${E.level(S)}`, () => `Du hast einen Talentpunkt bekommen. Du verteilst ihn unten in der Leiste unter Talente. Den nächsten gibt es mit Level ${(E.talentpunkte(S) + 1) * E.XP.je}.`], serie: ['Der Autokampf', 'Auf eroberten Feldern kannst du jetzt 5 Kämpfe von selbst laufen lassen. Jeder weitere Endboss verlängert die Serie um 5.'], set: ['Ein weiteres Set', () => `Du hast jetzt Platz für ${S.sets.length} Sets. Das neue ist noch leer. So bekommt jedes Element seine eigene Ausrüstung.`]
  };

  // ---- Bosse ----
  const PAL = { feuer: ['#2e1512', '#7a2a18', '#d8602e', '#a8431f', '#6a2a18'], gift: ['#18240f', '#3f5a22', '#8fb648', '#668a34', '#3f5a26'], blutung: ['#2c1014', '#6e2028', '#c04a50', '#8e3038', '#591c24'], schatten: ['#17132a', '#43327a', '#8a74c8', '#65509e', '#3c2f66'], blitz: ['#2a2710', '#6a5c1c', '#d9bf48', '#a68e30', '#63551e'], wasser: ['#0f1f30', '#23557e', '#62a8d8', '#417fac', '#274f70'], heilig: ['#2b261c', '#75684a', '#e8dcb8', '#b8a878', '#73664a'], pflanze: ['#0c2419', '#1c5a3d', '#3da877', '#2a7a57', '#1a4a35'] };
  const LAND = { feuer: ['#f0b592', '#9c6650', '#7c4334'], gift: ['#cfe39a', '#7f9458', '#4d6a35'], blutung: ['#eaa9a6', '#99605f', '#74383c'], schatten: ['#c9bdf0', '#7d72a6', '#54477e'], blitz: ['#f0e2a0', '#9c9058', '#756628'], wasser: ['#a9d3ee', '#64889f', '#35607c'], heilig: ['#f7eed6', '#a99d80', '#7f7558'], pflanze: ['#a3e3c4', '#5c9a7d', '#2b6b4d'] };
  const inselN = k => (E.istDrache(k) ? E.DRACHEN[E.elVon(k)].insel : E.INSEL[k].n), inselName = () => (E.HIER ? inselN(S.insel) : 'Startinsel');
  // Drache von vorn: Flügel, Körper, Hals und gehörnter Kopf in den Farben des Elements
  const drache = (a, b, c) => `<path d="M150 150L96 60 14 34 34 96 8 128 40 150 34 196 74 192 84 236 134 214z" fill="${c}"/><path d="M230 150l54-90 82-26-20 62 26 32-32 22 6 46-40-4-10 44-50-22z" fill="${c}"/><path d="M96 60l34 154M34 96l96 100M40 150l90 56M284 60l-34 154M346 96l-96 100M340 150l-90 56" fill="none" opacity=".6"/><path d="M232 286c60 22 104 2 98-46l22-12-20-26-22 26 6 14c2 26-30 30-74 12z" fill="${b}"/><path d="M130 262l-22 58h52l6-34zM250 262l22 58h-52l-6-34z" fill="${b}"/><path d="M142 168q48-34 96 0l20 88-34 56h-68l-34-56z" fill="${a}"/><path d="M190 152q26 2 48 16l20 88-34 56h-34z" fill="${b}"/><path d="M166 182h48l10 74-34 44-34-44z" fill="#e8dcb8"/><path d="M162 204h56M159 228h62M164 254h52M176 278h28" fill="none"/><path d="M164 186l6-80h40l6 80-26 14z" fill="${a}"/><path d="M190 106h20l6 80-26 14z" fill="${b}"/><path d="M160 40L122-4l50 26zM220 40l38-44-50 26z" fill="#efe7d8"/><path d="M146 58l24-34h40l24 34-14 38-16 38h-28l-16-38z" fill="${a}"/><path d="M190 24h20l24 34-14 38-16 38h-14z" fill="${b}"/><path d="M156 62l26 12-6 10-20-8zM224 62l-26 12 6 10 20-8z" fill="#ffd27a"/><path d="M180 112l4 7M200 112l-4 7M176 126h28" fill="none"/>`;
  function figur(id, g = .58, land = E.HIER, t = E.HIER && id !== 'burg' && E.BOSS[id].t, drach = E.DRACHE && id === 'burg' && !lauf) {
    const F = { m1: ['#2f1c18', '#6d3b2a', '#a4583a', '#7c3f2c', '#4d2a22'], m2: ['#1e2418', '#4b5638', '#d9cfae', '#a59a78', '#6a614a'], m3: ['#1b2230', '#41516a', '#8292a8', '#5b6a80', '#3a4558'], burg: ['#251a33', '#56397a', '#8b7a4a', '#5a4a72', '#372a4c'] }[id];
    if (t) id = { dornen: 'm1', schild: 'm1', hart: 'm2', regen: 'm2', tor: 'm3' }[t];
    const [d, h, a, b, c] = land ? PAL[land] : F, st = 'stroke="#120d17" stroke-width="3" stroke-linejoin="round"';
    const koerper = { m1: `<path d="M140 200l-20 120h46l14-60h20l14 60h46l-20-120z" fill="${c}"/><path d="M130 120l60-18 60 18 14 80-30 54H146l-30-54z" fill="${a}"/><path d="M190 102l60 18 14 80-30 54h-44z" fill="${b}"/><path d="M86 118l50-16 8 40-40 22z" fill="${a}"/><path d="M294 118l-50-16-8 40 40 22z" fill="${c}"/><path d="M158 46l32-18 32 18 4 48-20 20h-32l-20-20z" fill="${a}"/><path d="M190 28l32 18 4 48-20 20h-16z" fill="${b}"/><path d="M166 70h48v9h-48z" fill="#120d17"/><path d="M186 79h8v28h-8z" fill="#120d17"/><path d="M288 150l12 0 6-124-12-18-12 18z" fill="#b9a99b"/><path d="M270 150h48v10h-48z" fill="${c}"/><path d="M288 160h12v34h-12z" fill="#3a2620"/>`,
      m2: `<path d="M120 210l-10 112h56l16-52h18l16 52h56l-10-112z" fill="${c}"/><path d="M104 118l86-26 88 26 16 76-46 50H132l-46-50z" fill="${b}"/><path d="M190 92l88 26 16 76-46 50h-58z" fill="${c}"/><path d="M140 140h100M134 164h112M140 188h100" fill="none"/><path d="M150 40c0-26 80-26 80 0v36l-14 12v20h-52V88l-14-12z" fill="${a}"/><path d="M162 56l20 2-2 16-18-2zM218 56l-20 2 2 16 18-2zM186 80h8l-4-10z" fill="#120d17"/><path d="M174 92v14M184 92v16M196 92v16M206 92v14" fill="none"/><path d="M60 214l22-8 28-128-34-8z" fill="#7a6244"/><path d="M58 72c-10-34 14-56 44-48s34 40 18 66c-20 16-52 12-62-18z" fill="${a}"/><path d="M62 40l-18-12 8 26zM118 44l18-14-10 28z" fill="${a}"/>`,
      m3: `<path d="M134 220h112v100H134z" fill="${c}"/><path d="M96 92h188v142H96z" fill="${b}"/><path d="M190 92h94v142h-94z" fill="${c}"/><path d="M152 34h76v66h-76z" fill="${a}"/><path d="M152 34h15v-14h14v14h18v-14h14v14h15v14h-76z" fill="${a}"/><path d="M164 64h52v10h-52z" fill="#ffb84a"/><path d="M52 118h108v176l-54 26-54-26z" fill="${a}"/><path d="M106 118h54v176l-54 26z" fill="${b}"/><path d="M106 146v132M70 190h72" stroke="#ffd27a" stroke-width="7" fill="none"/><path d="M286 40h12v270h-12z" fill="#6b563c"/><path d="M292 0l18 42-18 16-18-16z" fill="#c4ced9"/>`,
      burg: `<path d="M118 110l-50 206h244l-50-206z" fill="${h}"/><path d="M190 110h72l50 206H190z" fill="${c}"/><path d="M142 118l48-16 48 16 6 92-20 44h-68l-20-44z" fill="${a}"/><path d="M190 102l48 16 6 92-20 44h-34z" fill="#655635"/><path d="M160 46h60v42l-14 26h-32l-14-26z" fill="#d6cfc0"/><path d="M168 62l16 3-2 12-14-2zM212 62l-16 3 2 12 14-2z" fill="#c98bff"/><path d="M152 50l-6-40 24 16 20-26 20 26 24-16-6 40z" fill="#ffd27a"/><path d="M280 176h12l5-128-11-22-11 22z" fill="#cfc4dd"/><path d="M262 176h48v10h-48z" fill="#ffd27a"/><path d="M281 186h10v34h-10z" fill="#372a4c"/>` }[id];
    return `<svg viewBox="0 0 390 372" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Boss"><rect width="390" height="372" fill="${d}"/><circle cx="195" cy="160" r="150" fill="${h}" opacity=".55"/><path d="M0 210l40-60 30 40 34-90 40 110 90 0 36-96 40 70 30-30 50 80v140H0z" fill="${d}" opacity=".75"/><path d="M0 330q195-40 390 0v42H0z" fill="#120d17"/><ellipse cx="195" cy="344" rx="130" ry="14" fill="#000" opacity=".5"/><g class="fig" id="fig"><g><g transform="translate(${195 - 190 * g} ${337 - 320 * g}) scale(${g})" ${st}>${drach ? drache(a, b, c) : koerper}</g></g></g></svg>`;
  }

  // Schlichtes Bild eines normalen Gegners
  function gegnerbild(n, land = lauf ? lauf.el : E.HIER) {
    const [, , a, b, c] = land ? PAL[land] : ['', '', '#a8a290', '#7d7868', '#565247'], k = Object.keys(KOERPER_VON).find(k => KOERPER_VON[k].includes(n)) || 'mann';
    return `<svg class="gb" viewBox="0 0 200 170" aria-hidden="true"><ellipse cx="100" cy="160" rx="78" ry="8" fill="#000" opacity=".35"/><g id="gb" stroke="#120d17" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${KOERPER[k]({ a, b, c, x: land === 'blitz' ? '#fff' : '#ffd27a' })}</g></svg>`;
  }

  // ---- Ansichten ----
  const xpBalken = () => `<i class="xpb" role="img" aria-label="${Math.floor(E.xpTeil(S) * 100)} % bis Level ${E.level(S) + 1}"><i style="width:${E.xpTeil(S) * 100}%"></i></i>`;
  const panzer = n => (n ? `<span class="platten" id="platten">${'<i></i>'.repeat(n)}</span>` : '');
  const bar = (id, k, v, m, n = 0) => `<div class="bar ${k}" id="${id}"><i style="width:${Math.max(0, v / m * 100)}%"></i>${k ? `<u id="schild"></u>` : ''}${panzer(n)}<b>${z(v)} von ${z(m)}</b></div>`;
  // Schlagbalken: füllt sich bis zum nächsten Schlag
  const schwung = (id, wer) => `<div class="sw ${id}" id="${id}" role="presentation"><i></i>${ic(id === 'sd' ? (w => (w ? E.art(w).i : 'hand'))(S.items[((out && out.gear) || S.gear).waffe]) : 'mini', 'currentColor', 17)}</div>`;
  // Name des Spielers: steht im Spielstand (name), leer = bewusst ohne Namen, fehlt = noch nie gefragt
  const NAMELANG = 12, rein = n => (typeof n === 'string' ? Array.from(n.replace(/[<>"&\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim()).slice(0, NAMELANG).join('').trim() : '');
  const nam = i => { let n = ''; if (i === wer) n = S.name; else try { n = (imKopf[i] || JSON.parse(localStorage.getItem(KEYS[i])) || {}).name; } catch (e) { /* dann eben die Nummer */ } return rein(n) || `Spieler ${i + 1}`; }, ich = () => rein(S.name) || 'Du';
  let danach = '';
  function vName() {
    return `<div class="kopf"><h1>Wie heißt du?</h1><p class="mu">Dein Name steht im Kampf über deinem Lebensbalken. Er bleibt auf diesem Gerät.</p></div><div class="mitte"><input id="nameein" type="text" maxlength="${NAMELANG}" value="${rein(S.name)}" placeholder="Dein Name" aria-label="Dein Name" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done">${btn('namefertig', danach === 'kampf' ? 'Weiter zum Kampf' : 'Speichern', 'h')}<button type="button" class="lk standlk" data-a="nameohne">Ohne Namen spielen</button></div>`;
  }
  // ---- Einführung und Hilfe ----
  const zeileHilfe = (i, t, x) => `<div class="hz">${ic(i, 'var(--gold)', 34)}<span><strong>${t}</strong>${x}</span></div>`;
  const vIntro = () => `<div class="kopf"><h1>So geht es</h1></div><div class="mitte">${zeileHilfe('schwert', 'Kämpfen', 'Du startest den Kampf, der Rest läuft von selbst.')}${zeileHilfe('truhe', 'Beute sammeln', 'Nach jedem Kampf bekommst du ein Teil und vergleichst es mit deinem.')}${zeileHilfe('stern', 'Stärker werden', 'Die Macht zeigt, wie stark ein Teil ist. Grün ist besser, Rot ist schlechter.')}${zeileHilfe('karte', 'Inseln erobern', 'Mit besserer Ausrüstung schaffst du die Bosse. Jeder Endboss schaltet etwas Neues frei.')}</div><div class="fuss">${btn('introfertig', 'Kampf starten', 'h breit')}</div>${unterzeile()}`;
  // [Schlüssel, Symbol, Name, offen?, wann es aufgeht, Erklärung]
  const endb = n => `Nach dem ${n}. Endboss`;
  const HILFE = [
    ['kampf', 'schwert', 'Kampf', () => 1, '', 'Der Kampf läuft von selbst. Dein Leben ist jedes Mal wieder voll. Verlierst du gegen einen normalen Gegner, bekommst du trotzdem ein Teil. Bei Bossen läuft die Zeit mit, und eine Niederlage bringt nichts.'],
    ['macht', 'stern', 'Macht', () => 1, '', 'Die große Zahl an jedem Teil. Mehr Macht heißt höhere Werte. Trotzdem kann ein Teil mit weniger Macht besser passen, wenn seine Werte oder sein Element zu dir gehören.'],
    ['beute', 'truhe', 'Beute', () => 1, '', () => `${E.RAR.map((r, i) => `<strong class="r${i}">${r.n}</strong>: ${['ein Wert', 'zwei oder drei Werte', 'drei oder vier Werte', 'dazu eine eigene Kraft', 'bricht eine Regel des Spiels'][i]}`).join('<br>')}<br>Nach einem Fund tippst du auf die Karte, die du tragen willst, die andere kommt ins Lager. Willst du ein Teil gleich zerlegen, drücke unten auf den Hammer und halte dann die Karte, die weg soll.<br>Jeder Endboss hebt an, wie viel Macht deine Beute höchstens haben kann.`],
    ['vergleich', 'brust', 'Vergleichen und Lager', () => 1, '', () => `Links steht dein altes Teil, rechts das neue. Grün ist besser, Rot schlechter. Was du nicht trägst, liegt im Lager, dort ist Platz für ${E.LAGER} Teile. Mit dem Schloss schützt du ein Teil vor dem Zerlegen.${S.frei.schmiede ? ' Hältst du ein Teil in der Liste gedrückt, wird es zerlegt. Teile aus deinen Sets sind davor sicher.' : ''}`],
    ['werte', 'ring', 'Werte', () => 1, '', 'Angriffskraft verstärkt Blutung, Gift, Schatten, Pflanze und Schaden ohne Element. Zauberkraft verstärkt Feuer, Blitz, Wasser und Heilig. Krit-Chance und Krit-Multiplikator machen Treffer härter, Angriffstempo macht sie schneller. Meisterschaft hebt deinen Schaden mit ihrem Element und stärkt dessen Effekt. In der Ausrüstung unter „Alle Werte“ ist jeder Wert erklärt, und du siehst, was zehn Punkte davon deinem Set bringen.'],
    ['puppe', 'puppe', 'Trainingspuppe', S => S.frei.karte, 'Mit deinem ersten Feld', 'Mit „Testen“ misst du, wie viel Schaden pro Sekunde dein Set macht. Den Knopf findest du in der Ausrüstung und in jedem Vergleich, dort misst er das neue Teil gegen dein altes. Leben und Schutz zählt die Puppe nicht.'],
    ['karte', 'karte', 'Karte und Felder', S => S.frei.karte, 'Mit deinem ersten Feld', 'Helle Felder kannst du angreifen. Auf jeder Insel verstecken sich drei Minibosse. Hast du sie besiegt und genug Felder erobert, öffnet sich die Burg mit dem Endboss. Der Turm deckt Felder auf, der Schrein schenkt dir einen zufälligen Segen für 20 Kämpfe und beim Schatz suchst du dir ein Teil aus.'],
    ['schmiede', 'schmiede', 'Schmiede', S => S.frei.schmiede, 'Nach dem 1. Miniboss der Startinsel', 'Zerlege Teile, die du nicht brauchst. Mit den Splittern verstärkst du die Teile, die du trägst.'],
    ['filter', 'filter', 'Lootfilter', S => S.frei.filter, 'Nach dem 2. Miniboss der Startinsel', () => `Er macht unerwünschte Beute sofort zu Splittern. In der Schmiede stellst du ein, bis zu welcher Seltenheit. Nach dem ${E.LF.macht}. Endboss kommt eine Mindestmacht dazu, nach dem ${E.LF.element}. kannst du auch nach Elementen aussortieren. Legendäres, Meisterwerte, Teile mit Schloss und Verbesserungen für dein Set bleiben immer.`],
    ['sets', 'brust', 'Sets', S => S.frei.set2, 'Nach dem 3. Miniboss der Startinsel', 'Ein Set merkt sich deine ganze Ausrüstung. Du wechselst mit einem Druck, ein neues Set ist am Anfang leer. Am besten hast du für jedes Element eines. Jeder Endboss auf einer Elementinsel gibt dir einen weiteren Platz, bis es acht sind.'],
    ['bosse', 'mini', 'Bosse und ihre Fähigkeiten', S => S.siege.length, endb(1), () => `Jeder Boss auf einer Elementinsel hat ein zufälliges Merkmal und die Fähigkeit seiner Insel. Minibosse haben sie in klein. Fällt ein Endboss unter halbes Leben, wird er wütend und seine Fähigkeit stärker. Vor jedem Kampf steht, was dich erwartet.${bossHilfe()}`],
    ['element', 'tausch', 'Elemente', S => S.frei.eff, 'Mit der ersten Meisterschaft', 'Die höchste Meisterschaft auf deiner Ausrüstung bestimmt dein Element. Bei Bossen auf Elementinseln zählt nur das passende, sonst machst du 80 % weniger Schaden. Bei normalen Gegnern ist es egal. Jedes Element hat dazu einen eigenen Effekt, den findest du in der Ausrüstung bei den Meisterschaften. Im Kampf zeigen kleine Zeichen, was gerade wirkt, zum Beispiel die Zahl deiner Giftstapel.'],
    ['welt', 'welt', 'Weltkarte', S => S.siege.length, endb(1), 'Du wählst die Reihenfolge der acht Elementinseln selbst. Jede nächste ist stärker. Eroberte Inseln wachsen mit, dort lohnt sich Beute also weiterhin.'],
    ['um', 'schmiede', 'Umschmieden', S => S.siege.length, endb(1), 'Tausche in der Schmiede einen Wert gegen einen anderen. Du bekommst zwei Vorschläge und darfst beim alten bleiben. Danach lässt sich an diesem Teil nur noch dieselbe Stelle ändern.'],
    ['auto', 'schwert', 'Autokampf', S => S.siege.length, endb(1), 'Auf eroberten Feldern laufen mehrere Kämpfe von selbst. Jeder Endboss verlängert die Serie um 5.'],
    ['wunsch', 'wunsch', 'Quelle und Wunschschrein', S => S.siege.length, endb(1), () => `Beide findest du auf den Elementinseln. An der Quelle fällt nur Beute mit dem Element, das du gegen die Bosse der Insel brauchst. Am Schrein wählst du einen Platz und bekommst nach ${E.WUNSCH.siege} Siegen ein Teil dafür.`],
    ['talente', 'stern', 'Level und Talente', S => E.talentpunkte(S), () => `Mit Level ${E.XP.je}`, () => `Siege geben Erfahrung, Bosse mehr, viel zu schwache Gegner kaum etwas. Alle ${E.XP.je} Level bekommst du einen Talentpunkt. Tippe auf einen Punkt im Baum, um zu sehen, was er bringt. Du kannst jederzeit alles neu verteilen.`],
    ['leg', 'krone', 'Legendäre Teile', S => S.frei.leg, 'Mit dem ersten Fund auf einer Elementinsel', 'Sie haben eine Kraft, die im Kampf von selbst wirkt. Sie sind selten, aber spätestens nach vielen Kämpfen ohne Fund kommt eines sicher.'],
    ['rift', 'portal', 'Rifts', S => E.riftOffen(S), () => endb(E.RIFT.ab), () => `${E.RIFT.kaempfe} Kämpfe und ein Wächter in ${E.RIFT.zeit} Sekunden. Dein Leben füllt sich zwischendurch nicht auf. Die Stufe wählst du selbst. Nur hier gibt es Riftkerne.`],
    ['rez', 'karte', 'Rezepte', S => S.frei.rez, 'Mit dem ersten Fund auf Elementinseln oder in Rifts', 'Damit stellst du legendäre Teile in der Schmiede her. Du brauchst Essenz von der passenden Insel und Riftkerne. Die Werte sind jedes Mal neu gewürfelt.'],
    ['eile', 'schwert', `Kampf in ${EILE}-fachem Tempo`, S => E.eilOffen(S), () => endb(E.EILAB), 'Halte im Kampf den großen Knopf gedrückt. Am Ergebnis ändert das nichts.'],
    ['raid', 'krone', 'Raid und Artefakte', S => E.raidOffen(S), () => endb(E.RAID.ab), 'Der Wandler hat drei Gestalten, jede braucht ein anderes Element. Du trittst also mit drei Sets an. Der Schlüssel kostet Essenz und Riftkerne. Beim Sieg bekommst du ein zufälliges Artefakt. Tragen kannst du immer nur eines.'],
    ['hart', 'schmiede', 'Meisterwerte und Härten', S => E.hartOffen(S), endb(6), () => `Ein Wert mit goldenem Stern liegt weit über dem Üblichen. Manche Teile haben ihn schon beim Fund. Für ${E.HART.kerne} Riftkerne machst du einen Wert deiner Wahl dazu, je Teil einmal.`],
    ['drachen', 'welt', 'Dracheninseln', S => S.frei.drachen, 'Nach allen acht Elementinseln', 'Hinter jeder Elementinsel liegt eine Dracheninsel mit 6 Siegen je Feld. Jeder Drache gibt eine Schuppe und ein legendäres Teil, das es nur bei ihm gibt.'],
    ['ur', 'krone', 'Der Urdrache', S => E.urOffen(S), 'Mit allen acht Schuppen', 'Er wartet in der Mitte der Weltkarte. Jeder seiner acht Köpfe fällt mit einem anderen Element.']
  ];
  let hilfe = '', hilfeVon = '';
  const wutText = k => E.WUT[k].replace(/^./, c => c.toUpperCase()) + '.';
  // Übersicht der Boss-Fähigkeiten: nur Inseln, die man schon betreten hat
  const bossHilfe = () => E.ELKEYS.map(k => { const da = E.HIER === k || S.inseln[k] || S.siege.includes(k); return `<span class="bh ${da ? '' : 'mu'}">${ic(da ? k : 'lock', da ? EF[k] : 'currentColor', 26)}<span><strong ${da ? `style="color:${EF[k]}"` : ''}>${E.INSEL[k].n}${da ? `: ${E.KRAFTNAME[k]}` : ''}</strong>${da ? `<span><b>Minibosse:</b> ${E.KLEIN[k]}</span><span><b>Endboss:</b> ${E.INSEL[k].kraft}</span><span><b class="bad">In Wut:</b> ${wutText(k)}</span>` : '<span>Noch unbekannt</span>'}</span></span>`; }).join('');
  function vHilfe() {
    const f = x => (typeof x === 'function' ? x(S) : x), auf = HILFE.filter(h => h[3](S)), zu = HILFE.filter(h => !h[3](S));
    return `<div class="kopf"><div class="zw"><h1>Hilfe</h1><button type="button" class="lk" data-a="hilfezu">Fertig</button></div><p class="mu">Tippe auf ein Thema.</p></div><div class="mitte rollt hilfe">${auf.map(([k, i, n, , , x]) => `<button type="button" class="zeile hk ${hilfe === k ? 'an' : ''}" data-a="hilfe:${k}" aria-expanded="${hilfe === k}">${ic(i, 'var(--gold)', 26)}<strong>${n}</strong><span class="mu">${hilfe === k ? '▲' : '▼'}</span></button>${hilfe === k ? `<div class="ht">${f(x)}</div>` : ''}`).join('')}${zu.length ? `<h2>Kommt noch</h2>${zu.map(([, , n, , w]) => `<div class="hs mu">${ic('lock', 'currentColor', 20)}<span><strong>${n}</strong><small>${f(w)}</small></span></div>`).join('')}` : ''}</div>${nav()}`;
  }
  const spielerWahl = () => `<div class="wer"><small>Spielstand</small><div class="seg">${[0, 1].map(i => `<button type="button" class="${wer === i ? 'an' : ''}" data-a="spieler:${i}" aria-pressed="${wer === i}"><span class="wn">${nam(i)}</span></button>`).join('')}</div></div><button type="button" class="lk standlk" data-a="stand">Spielstand sichern oder laden</button>`;
  function vKampf() {
    const o = out; if (!o) return `<div class="kopf" style="background:#3a3a34;flex:1;justify-content:flex-end;padding-bottom:28px"><h1 class="titel"><img src="logo.svg" alt="Riftscale" width="2783" height="1034"></h1><h2>Die Startinsel</h2><p style="font-size:20px">${S.kampf ? (n => `Noch ${n} ${n === 1 ? 'Sieg' : 'Siege'}, dann gehört dir das erste Feld.`)(E.FELD_KAEMPFE - (S.fort.f1 || 0)) : 'Du hast ein Schwert. Mehr brauchst du nicht.'}</p>${S.kampf ? pips('f1') : ''}</div><div class="mitte" style="flex:none;padding-bottom:0">${spielerWahl()}</div><div class="fuss">${btn('kampf', 'Kampf starten', 'h breit')}</div>${unterzeile()}`;
    const e = o.e, T = E.TILE[o.id];
    return `<div class="arena" id="szene"><div class="zw"><strong>${lauf ? `Rift ${lauf.stufe}` : `${inselName()}, Stufe ${T.L}`}</strong><strong>${e.t ? E.TRAIT[e.t].n : ''}</strong></div><h1 id="gegner">${e.n}</h1>${bar('bb', '', e.hp, e.hp, E.platten(e))}${schwung('sg', 'Gegner')}
${lauf ? riftZeile() : serie ? `<p class="sz">Autokampf <strong>${serie.nr} von ${serie.max}</strong>${serie.letzt ? `<span>${serie.letzt}</span>` : ''}</p>` : ''}<div class="zst" id="zg"></div>${gegnerbild(e.n)}<div class="log" id="log"></div><div id="du"><div class="zw"><strong class="wn">${ich()}</strong><span class="zst ich" id="zd"></span><span>${o.s.w || 'Ohne Waffe'}</span></div>${bar('db', 'du', o.hp0 || o.s.hp, o.s.hp)}${schwung('sd', 'Du')}</div></div>${kampfFuss()}`;
  }
  // ---- Beute: verdeckte Karte, umdrehen, vergleichen ----
  const pips = id => (E.BOSS[id] || S.kampf === 0 ? '' : `<div class="pips">${Array.from({ length: E.FELD_KAEMPFE }, (_, i) => `<i class="${i < (S.fort[id] || 0) ? 'v' : ''}"></i>`).join('')}</div>`);
  const WEITER = 'Tippe zum Vergleichen', UMDREHEN = 600; // so lange dreht sich die Karte, ein Doppeltipp überspringt sie nicht
  function vBeute() {
    const o = out, it = o.it, k = `<div class="kopf" style="background:${o.k.win ? '#26352a' : '#43262a'}"><div class="zw"><h1 class="${o.k.win ? 'ok' : 'bad'}">${o.werk ? (o.werk === 1 ? 'Hergestellt' : 'Dein Artefakt') : o.k.win ? 'Gewonnen' : 'Verloren'}</h1><strong>${o.erobert ? (o.id === 'burg' ? 'Endboss besiegt' : E.BOSS[o.id] ? `Miniboss ${E.minis(S)} von 3` : 'Feld erobert') : ''}${o.ess ? `<span class="ess" aria-label="${o.ess} ${E.essenz(E.HIER)}">+${o.ess}${wz(E.HIER, 22)}</span>` : ''}</strong></div>${o.erobert && o.id === 'burg' ? `<p class="gold">Beute fällt jetzt bis Macht ${E.grenze(S)}</p>` : o.werk ? '' : pips(o.id)}${o.level ? `<p class="gold"><strong>Level ${o.level} erreicht</strong></p>` : ''}</div>${o.werk ? '' : `<div class="xpk">${xpBalken()}</div>`}`;
    if (o.auto) return `${k}<div class="mitte" style="align-items:center;justify-content:center;text-align:center">${kachel(it, 76)}<h2>${E.name(it)}</h2><p class="mu">Der Lootfilter hat es zerlegt${o.grund ? `: ${o.grund}` : ''}.</p><p style="font-size:20px"><strong class="gold vorr">${wz('spl', 24)} +${o.auto} Splitter</strong></p><i class="selbst"><i></i></i></div>${haupt(o.erobert ? { a: 'weiter', i: 'karte', t: 'Weiter' } : { a: 'weiter', i: 'schwert', t: 'Weiter' }, '', o.erobert ? '' : btn('raus', 'Karte'))}`;
    return `<div class="tippe" data-a="karte" role="button" tabindex="0" aria-label="${o.offen ? 'Vergleichen' : 'Karte aufdecken'}">${k}<div class="buehne r${it.r}"><span class="strahl s${it.r} ${o.offen ? 'los' : ''}" id="strahl"></span><span class="kk ${o.offen ? 'um' : 'faellt'}" id="kk"><span class="seite rueck"><span class="raute">${ic('truhe', 'currentColor', 58)}</span><span class="fr">Neuer Gegenstand</span></span>
<span class="seite vorn">${teilkarte([it], { s: E.stats(S) })}</span></span></div><p class="tz" id="tipp">${o.offen ? WEITER : 'Tippe zum Aufdecken'}</p>${HAP}</div>${nav({ a: 'karte', i: o.offen ? 'tausch' : 'truhe', t: o.offen ? 'Vergleichen' : 'Aufdecken', hap: 1 })}`;
  }
  // Bei Ringen wählst du, mit welchem der beiden Plätze verglichen wird
  const ringe = (p, a) => `<div class="seg ringe">${['ring1', 'ring2'].map(r => { const i = S.items[S.gear[r]]; return `<button type="button" class="${p === r ? 'an' : ''}" data-a="${a}:${r}">${E.SLOT_NAME[r]}${i ? ` (${E.macht(i)})` : ', leer'}</button>`; }).join('')}</div>`;
  // Schatz und Königswaffen: erst vergleichen, dann nehmen. Bis dahin ist nichts entschieden.
  const angebot = n => ({ ...(S.wahl.items ? S.wahl.items[n] : E.koenigswaffe(n)), id: -1 });
  function alsProbe(it, f) { S.items[-1] = it; try { return f(); } finally { delete S.items[-1]; } }
  function vProbe() {
    if (!S.wahl) { V = 'karte'; return vKarte(); }
    const it = angebot(probe.n);
    return alsProbe(it, () => { const x = auswahl({ it, p: probe.platz, ringe: 'probeplatz', oben: '<button type="button" class="lk nb" data-a="v:wahl">Zurück</button>', alt: 'nehmen:alt', neu: 'nehmen:neu', altz: 'nehmen:altz', neuz: 'nehmen:neuz' }); return x.mitte + unterzeile(x.knoepfe, 'haelften'); });
  }
  // Zwei Teile zur Wahl, nach einem Fund, beim Schatz und im Lager: Die Karten selbst sind die Knöpfe. Antippen heißt tragen, das andere Teil kommt ins Lager.
  // Mit dem Hammer hält man die Karte, die zerlegt werden soll, das andere Teil wird getragen. Er gilt nur für diesen einen Fund, im Lager bis man es verlässt.
  // Die Karten raten nichts: Blaugrau heißt immer behalten, Gold heißt immer anlegen.
  let hammer = null; // wofür der Hammer an ist
  const wofuer = () => (V === 'platz' ? 'lager' : V === 'probe' ? probe : out);
  // o: it, p = Platz, alt/neu = was ein Tipp links/rechts tut, neuz/altz = Halten links (altes weg) und rechts (neues weg), oben = Knöpfe in der Kopfzeile, lager
  function auswahl(o) {
    const { it, p } = o, alt = S.items[S.gear[p]], G = E.mit(S, it, p), hat = alt || (p === 'neben' && E.beidhaendig(S, S.gear)), an = S.frei.schmiede && hammer === wofuer(), paar = G && ((p === 'waffe' && G.neben !== S.gear.neben) || (p === 'neben' && G.waffe !== S.gear.waffe));
    const fremd = x => S.sets.some((g, i) => g && i !== S.set && Object.values(g).includes(x.id)), was = paar ? `${E.SLOT_NAME[p]} zerlegen` : 'zerlegen', weg = (a, x) => ({ a, halt: 1, art: 'zerl', tun: `${paar ? '' : ic('hammer', 'currentColor', 18)}<b>Halten: ${was}</b><small>${preis('spl', wertvoll(x), '+')}</small>` }), nein = (x, y) => ({ art: 'nein', tun: `<b>${x}</b><small>${y}</small>` });
    const links = !an ? { a: o.alt, art: 'beh', tun: `<b>${hat ? 'Behalten' : 'Nicht anlegen'}</b>` } : !alt ? nein('Nichts da', 'zum Zerlegen') : alt.lock ? nein('Geschützt', 'durch das Schloss') : fremd(alt) ? nein('Bleibt', 'steckt in einem anderen Set') : !G ? nein('Bleibt', 'das andere passt nicht dazu') : weg(o.neuz, alt);
    const rechts = an ? (it.lock ? nein('Geschützt', 'durch das Schloss') : fremd(it) ? nein('Bleibt', 'steckt in einem anderen Set') : Object.values(S.gear).includes(it.id) ? nein('Bleibt', 'trägst du schon') : weg(o.altz, it)) : G ? { a: o.neu, art: 'wech', tun: '<b>Anlegen</b>' } : nein('Passt nicht', 'zu deiner Waffe');
    const d = duell(alt, it, p, links, rechts);
    return { mitte: `<div class="mitte eng fundv ${o.oben ? 'kopfoben' : ''}"><div class="zw">${E.slotOf(it).length > 1 ? ringe(p, o.ringe) : `<h2>${E.SLOT_NAME[p]}</h2>`}${o.oben ? `<span class="rechts">${o.oben}</span>` : ''}</div>${o.lager ? d.replace('>Neu<', '>Lager<') : d}<p class="vh">${an ? '<strong class="bad">Halte das Teil, das du zerlegen willst.</strong> Das andere trägst du dann.' : `Tippe auf das Teil, das du tragen willst. Das andere ${o.lager ? 'liegt dann im' : 'kommt ins'} Lager.`}</p></div>`,
      knoepfe: `${S.frei.karte ? btn('puppe', `${ic('puppe', 'currentColor', 22)}Testen`, 'vk') : ''}${S.frei.schmiede ? `<button type="button" class="b vk ${an ? 'heiss' : ''}" data-a="hammer" aria-pressed="${an}">${ic('hammer', 'currentColor', 22)}${an ? (o.lager ? 'Fertig' : 'Abbrechen') : 'Zerlegen'}</button>` : ''}` };
  }
  function vVergleich() { const x = auswahl({ it: out.it, p: out.platz, ringe: 'ring', alt: 'nimm:alt', neu: 'nimm:neu', altz: 'nimm:altz', neuz: 'nimm:neuz' }); return x.mitte + unterzeile(x.knoepfe, 'haelften'); }
  function vRezeptNeu() {
    const k = out.rezept, q = E.LEG[k], Z = E.REZEPT, M = E.rezeptMacht(S).max, it = { leg: k, s: q.s, a: q.a, r: 3, L: M, up: 0, q: 1, lq: 1, at: [] };
    const teil = (a, n, wo) => `<div class="rzk">${wz(a, 56)}<strong><b>${n}</b> ${wn(a, n)}</strong><small>${wo}</small></div>`;
    return `<div class="mitte erschein rzn"><h1>${NEU.rezept[0]()}</h1>${kachel(it, 104)}<div><strong class="r3 rzt">${q.n}</strong><p class="mu">${E.SLOT_NAME[q.s === 'ring' ? 'ring1' : q.s].replace(/ \d/, '')}, ${el(E.ELEMENTE[q.el])}</p></div><div class="kasten">${kraft(it)}<small class="mu">Bestwert bei Macht ${M}</small></div><h2>Das brauchst du in der Schmiede</h2><div class="rzz">${teil(q.el, Z.essenz, inselN(q.drache ? q.el + '2' : q.el))}${teil('kern', Z.kerne, 'Rift-Wächter')}</div></div><div class="fuss" style="background:#3a3114">${btn('weiter', 'Weiter', 'h breit')}</div>${unterzeile('', '', 'background:#3a3114')}`;
  }
  function vNeu() { if (out.neu[0] === 'rezept') return vRezeptNeu(); const [t, x] = NEU[out.neu[0]], i = { karte: 'karte', schmiede: 'schmiede', filter: 'filter', lfm: 'filter', lfe: 'filter', set2: 'brust', turm: 'turm', burg: 'krone', talent: 'stern', set: 'brust', leg: 'krone', rift: 'portal', arte: 'krone', um: 'schmiede', stern: 'stern', eff: 'tausch', element: 'tausch', eile: 'schwert', rezept: 'karte', serie: 'schwert', raid: 'krone', hart: 'stern', drachen: 'welt', schuppe: 'neben', ur: 'krone' }[out.neu[0]]; return `<div class="mitte erschein" style="align-items:center;justify-content:center;text-align:center;background:#3a3114;gap:18px">${ic(i, 'var(--gold)', 110)}<h1 style="font-size:42px">${typeof t === 'function' ? t() : t}</h1><p style="font-size:20px;max-width:300px">${typeof x === 'function' ? x() : x}</p></div><div class="fuss" style="background:#3a3114">${btn('weiter', 'Weiter', 'h breit')}</div>${unterzeile('', '', 'background:#3a3114')}`; }
  function logZeilen(l) {
    return l.filter(x => !x.tick).slice(out.e.boss ? (innerHeight < 635 ? -2 : innerHeight < 700 ? -3 : -4) : innerHeight < 700 ? -4 : -6).map(x => `<div><i>${z(x.t, 1)} s</i><span>${x.leg ? (x.was || x.leg) : x.me ? (x.ruf ? `${x.crit ? 'Kritisch, ' : ''}${x.ruf}` : x.aus ? (x.aus === 'rinde' ? 'Die Rinde fängt den Schlag ab' : 'Er weicht aus') : x.block ? (x.platten ? (x.platte > 1 ? 'Zwei Platten zerbrechen' : 'Eine Platte zerbricht') : 'Die Rüstung ist zerstört') : x.crit ? 'Du triffst kritisch' : 'Du triffst') : x.was || 'Du wirst getroffen'}</span><strong ${x.leg && !x.d ? 'class="ok"' : x.me || x.leg ? `style="color:${farbe(out.s.el)}"${x.crit ? ' class="kr"' : ''}` : 'class="ab"'}>${x.schild ? `Schild ${z(x.schild)}` : x.leg && x.heil ? `+${z(x.heil)}` : x.d == null || (x.me && x.block) ? '' : (x.me || x.leg ? '' : '−') + z(x.d)}</strong></div>`).join('');
  }
  function vKarte() {
    const LA = LAND[E.HIER], R = 33, W = 28.6, H = 49.6; let h = ''; const box = [999, 999, 0, 0]; // Ausschnitt: so groß, wie die Insel ist
    // Blick schräg von der Seite: hinten schmaler, stark gestaucht, jede Kachel ein Block mit Kante nach vorn. Verborgene Felder liegen tiefer.
    const P = (x, y) => { const g = .87 + .2 * y / 430; return [195 + (x - 195) * g, y * .58 + y * y * .00018, g]; }, dunkel = (c, f) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(c.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
    const T = E.TILE[S.ziel], fertig = S.done.includes(S.ziel), b = E.BOSS[S.ziel], zu = S.ziel === 'burg' && !E.burgOffen(S), ER = E.elVon(E.HIER || 'start'), drachen = E.istDrache(S.insel), SOCKEL = 15, TIEFER = 8; let ufer = '';
    for (const t of [...E.MAP].sort((a, b) => a.y - b.y || a.x - b.x)) {
      const x0 = 195 + (t.x - .5) * W, y0 = 44 + (t.y + 1) * H, s = E.sicht(S, t), d = S.done.includes(t.id), w = E.waehlbar(S, t.id), an = t.id === S.ziel, n = S.fort[t.id] || 0, offen = s === 2 || d || t.id === 'burg', ab = offen ? 0 : TIEFER, [x, yp, g] = P(x0, y0), y = yp + ab;
      const ring = r => [0, 1, 2, 3, 4, 5].map(k => P(x0 + r * Math.sin(Math.PI / 3 * k), y0 - r * Math.cos(Math.PI / 3 * k))), E6 = ring(R - 1.6), pt = (l, d = ab) => l.map(q => `${q[0].toFixed(1)},${(q[1] + d).toFixed(1)}`).join(' '), p = pt(E6);
      box[0] = Math.min(box[0], E6[4][0]); box[1] = Math.min(box[1], E6[0][1] - (t.id === 'burg' ? 24 : 0)); box[2] = Math.max(box[2], E6[2][0]); box[3] = Math.max(box[3], E6[3][1] + SOCKEL);
      ufer += `<polygon points="${pt(ring(R + 8), SOCKEL - 1)}"/>`;
      const f = t.typ === 'start' ? '#efe7d8' : d ? (LA ? LA[2] : '#4d6a4c') : t.id === 'burg' ? '#8a3540' : w ? (LA ? LA[0] : '#d6dcb4') : s === 2 ? (LA ? LA[1] : '#7f8a6c') : ER === 'start' ? '#22302a' : dunkel(PAL[ER][0], 1.25);
      const txt = (s2, dy, z, c, rand) => `<text x="${x.toFixed(1)}" y="${(y + dy * g).toFixed(1)}" text-anchor="middle" font-size="${(z * g).toFixed(1)}" font-weight="800" fill="${c}" ${rand ? 'stroke="#0d0a10" stroke-width="3" stroke-linejoin="round" paint-order="stroke"' : ''}>${s2}</text>`;
      const steht = (m, dx, dy, z = 1, o = 1) => `<g transform="translate(${(x + dx * g).toFixed(1)} ${(y + dy * g).toFixed(1)}) scale(${(z * g).toFixed(3)})" ${o < 1 ? `opacity="${o}"` : ''}><ellipse cx="2" cy="1" rx="13" ry="4" fill="#000" opacity=".22"/>${m}</g>`;
      const fahne = (dx, dy) => `<g transform="translate(${(x + dx * g).toFixed(1)} ${(y + dy * g).toFixed(1)}) scale(${g.toFixed(3)})"><path d="M0 0v-17" stroke="#2a2018" stroke-width="2" stroke-linecap="round"/><path d="M1-17l11 4-11 4z" fill="#b9e08a"/></g>`;
      const typ = { mini: 'Miniboss', turm: 'Turm', schrein: 'Schrein', schatz: 'Schatz', wunsch: 'Wunsch', riss: 'Quelle', burg: 'Endboss' }[t.typ], siege = E.FELD_KAEMPFE;
      let c = '';
      if (t.typ === 'start') c = steht(AUFBAU.start(), 0, 1, .85) + txt('Start', 14, 13, '#151a12');
      else if (d) c = typ ? steht(AUFBAU[t.typ](ER === 'heilig' ? '#f2b93b' : EF[ER] || '#b9e08a'), 0, 1, .9) + txt(t.typ === 'wunsch' && E.wunsch(S) ? `${E.WUNSCH.siege - E.wunsch(S).n}/${E.WUNSCH.siege}` : typ, 14, 12, '#ffd27a', 1) : (Math.abs(t.x + 2 * t.y) % 4 < 2 ? steht(ZIERDE[ER], 0, 5) : fahne(-3, 6));
      else if (s === 1) c = steht(AUFBAU.mini(), 0, 9, .95, .55);
      else if (offen && typ) c = steht(AUFBAU[t.typ](ER === 'heilig' ? '#f2b93b' : EF[ER] || '#b9e08a'), 0, 1, t.id === 'burg' ? 1 : .95) + txt(typ, n && !E.BOSS[t.id] ? 11 : 13, 12, t.id === 'burg' ? '#fff' : '#151a12', t.id === 'burg') + (n && !E.BOSS[t.id] ? Array.from({ length: siege }, (_, i) => `<circle cx="${(x + (i - (siege - 1) / 2) * 5 * g).toFixed(1)}" cy="${(y + 15.500 * g).toFixed(1)}" r="1.700" fill="#151a12" opacity="${i < n ? 1 : .28}"/>`).join('') : '');
      else if (n) c = txt(`${n}/${siege}`, 7, 20, '#151a12');
      h += `<g ${d || w || t.id === 'burg' ? `data-a="ziel:${t.id}" role="button" aria-label="${typ || 'Feld'}${d ? ', erobert' : ''}"` : ''}><polygon points="${pt(E6.slice(2, 5))} ${pt(E6.slice(2, 5).reverse(), SOCKEL)}" fill="${dunkel(f, .46)}"/><polygon points="${pt(E6.slice(3, 5))} ${pt(E6.slice(3, 5).reverse(), SOCKEL)}" fill="${dunkel(f, .64)}"/><polygon points="${p}" fill="${f}" stroke="${dunkel(f, offen ? .82 : 1.5)}" stroke-width="1" stroke-linejoin="round"/>${offen ? `<polyline points="${pt([E6[4], E6[5], E6[0], E6[1]])}" fill="none" stroke="#fff" stroke-width="1.500" opacity=".28" stroke-linejoin="round"/>` : ''}${an ? `<polygon points="${p}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>` : ''}<g ${t.id === 'burg' ? '' : 'pointer-events="none"'}>${c}</g></g>`;
    }
    h = `<g fill="${drachen ? '#ff6a3a' : '#9fe0ee'}" opacity="${drachen ? .16 : .2}">${ufer}</g>${h}`;
    // Beschreibung zu einem Feld. Wie auf der Weltkarte liegen alle übereinander, damit die Insel beim Antippen gleich groß bleibt.
    // Bosse zählen immer mit, auch verborgene und besiegte, sonst spränge die Größe im Lauf der Insel.
    const wu = E.wunsch(S), text = (z, messen) => {
    const T = E.TILE[z], b = E.BOSS[z], fertig = S.done.includes(z) && !(messen && b), zu = z === 'burg' && !messen && !E.burgOffen(S), amSchrein = T.typ === 'wunsch' && fertig; let u;
    if (z === 'start') u = '<h2>Wähle ein Feld</h2><p class="mu">Helle Felder kannst du angreifen.</p>';
    else if (zu) u = `<h2>Burg verschlossen</h2><p class="mu">Noch ${3 - E.minis(S)} Minibosse und ${Math.max(0, E.burgFelder() - E.erobert(S))} Felder.</p>`;
    else if (b && !fertig) u = `<h2 class="gold">${b.n}</h2><p class="mu">${z === 'burg' ? 'Endboss' : 'Miniboss'}, empfohlene Macht ${E.empfohlen(z)}, ${E.TRAIT[b.t].n}</p>${brauch(b)}`;
    else if (fertig) u = `<h2>Erobertes Feld</h2><p class="mu">Stufe ${T.L}. ${z === 'riss' ? `Meisterschaften sind hier immer ${E.ELEMENTE[E.brauchVon(E.HIER)]}.` : 'Hier kannst du weiter Beute sammeln.'}</p>`;
    else { const n = S.fort[z] || 0, r = E.FELD_KAEMPFE - n; u = `<h2 class="gold">Noch ${r} ${r === 1 ? 'Sieg' : 'Siege'}</h2><p class="mu">Gegner Stufe ${T.L}. ${z === 'riss' ? `Meisterschaften sind hier immer ${E.ELEMENTE[E.brauchVon(E.HIER)]}, genau das brauchst du gegen die Bosse.` : T.typ === 'wunsch' ? 'Danach darfst du dir am Schrein ein Teil wünschen.' : 'Danach gehört dir das Feld.'}</p><div class="pips">${Array.from({ length: E.FELD_KAEMPFE }, (_, i) => `<i class="${i < n ? 'v' : ''}"></i>`).join('')}</div>`; }
    if (amSchrein && !wu) u = '<h2 class="gold">Wunschschrein</h2><p class="mu">Nach 20 Siegen hier bekommst du ein Teil deiner Wahl.</p>';
    return amSchrein && E.serie(S) ? u.replace(/<\/p>$/, ` <button type="button" class="lk" data-a="v:wunsch">${wu ? 'Wunsch ändern' : 'Etwas wünschen'}</button></p>`) : u; };
    const amSchrein = T.typ === 'wunsch' && fertig, alle = new Set(E.MAP.filter(t => t.id !== S.ziel && (E.BOSS[t.id] || S.done.includes(t.id) || E.waehlbar(S, t.id))).map(t => text(t.id, 1)));
    // Segen und Wunsch als kleine Marken rechts neben der Überschrift. Sie brauchen keine eigene Zeile, die Karte bleibt also gleich groß. Ein Tipp erklärt sie.
    const marke = (a, i, c, t, l) => `<button type="button" data-a="${a}" aria-label="${l}" style="color:${c}">${ic(i, 'currentColor', 20)}<b>${t}</b></button>`;
    const marken = (S.segen && S.segen.n > 0 ? marke('marke:segen', SEGEN[S.segen.k][1], '#c9a6ff', S.segen.n, `Segen, noch ${S.segen.n}`) : '') + (wu ? marke('marke:wunsch', 'wunsch', 'var(--gold)', wu.n, `Wunsch, noch ${wu.n}`) : E.HIER && S.done.includes(E.wunschfeld().id) ? marke('v:wunsch', 'wunsch', 'var(--gold)', 'frei', 'Wunschschrein ist frei') : '');
    const burg = S.done.includes('burg') ? `Die ${inselName()} gehört dir` : E.burgOffen(S) ? '<strong class="gold">Die Burg ist offen</strong>' : `Burg öffnen: <strong>${E.minis(S)} von 3</strong> Minibossen, <strong>${Math.min(E.erobert(S), E.burgFelder())} von ${E.burgFelder()}</strong> Feldern`;
    const kannst = !zu && S.ziel !== 'start' && !(b && fertig), auto = kannst && !b ? E.serie(S) : 0;
    return `<div class="karte-kopf ${drachen ? 'glutmeer' : 'meer'}"><div class="kopf"><div class="zw"><h1>${inselName()}</h1><span class="rechts">${S.frei.welt ? btn('v:welt', `${ic('welt', 'currentColor', 20)} Weltkarte`, 'mini') : '<strong>Stufe 1 bis 10</strong>'}<button type="button" class="b mini frage" data-a="hilfeauf" aria-label="Hilfe">?</button></span></div><p>${burg}</p><p class="mu xpz"><strong>Level ${E.level(S)}</strong>${xpBalken()}<span>Beute bis Macht ${E.grenze(S)}</span></p></div><svg class="karte" viewBox="${(([a, b, c, d], w = Math.max(c - a + 12, 270)) => `${(a + c - w) / 2} ${b - 5} ${w} ${d - b + 11}`)(box)}" preserveAspectRatio="xMidYMid meet" font-family="Alegreya Sans, sans-serif">${h}</svg></div>
<div class="unten ${marken ? 'mitmarken' : ''}">${marken ? `<div class="marken">${marken}</div>` : ''}<div class="tafel eben"><div>${text(S.ziel)}</div>${[...alle].map(x => `<div aria-hidden="true">${x.replace(/data-a=/g, 'data-x=')}</div>`).join('')}</div></div>${haupt(b && !fertig ? { a: 'v:boss', i: S.ziel === 'burg' ? 'krone' : 'mini', t: 'Boss', aus: !kannst } : { ...KAMPF, aus: !kannst }, amSchrein && !auto ? btn('v:wunsch', 'Wunsch') : auto ? btn('serie', `Auto<small>${auto}-mal</small>`) : '', setChip())}`;
  }
  // Welches Element ein Boss verlangt und ob du es gerade hast
  const brauch = (b, s = E.stats(S)) => (!b.brauch ? '' : `<p class="wechsel einz">${ic(b.brauch, EF[b.brauch], 22)}<span>Braucht <strong style="color:${EF[b.brauch]}">${E.ELEMENTE[b.brauch]}</strong></span>${E.fuer(s, b).el === b.brauch ? '<span class="passt ok">Dein Set passt</span>' : `<span class="passt bad" role="img" aria-label="Dein Schaden ist ${elNamen(s, 'ohne Element')}: ${Math.round(100 - E.FALSCH * 100)} % weniger">${elBilder(s, 20)}−${Math.round(100 - E.FALSCH * 100)} % Schaden</span>`}</p>`);
  // ---- Rifts ----
  const waechter = (l, g) => { const e = l.raid ? out.e : l.kaempfe[l.kaempfe.length - 1].e; return figur('burg', g, l.raid ? e.kraft : l.el, !l.ur && e.t, !!l.ur); };
  const riftZeile = () => `<p class="sz">Kampf <strong>${lauf.i + 1} von ${E.RIFT.kaempfe}</strong><span id="uhr">Noch ${Math.ceil(out.uhr)} Sekunden</span></p><i class="wb zb"><i id="zb" style="width:${out.uhr / E.RIFT.zeit * 100}%"></i></i>`;
  const portalbild = el => `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="122" rx="44" ry="6" fill="#000" opacity=".4"/><ellipse cx="60" cy="64" rx="42" ry="56" fill="${PAL[el][0]}" stroke="${PAL[el][3]}" stroke-width="7"/><g fill="none" stroke="${EF[el]}" stroke-linecap="round"><ellipse cx="60" cy="64" rx="36" ry="50" stroke-width="2.5"/><g class="wirbel"><path d="M60 64c6-12 20-4 14 10s-32 12-32-10 26-38 42-20" stroke-width="5"/><path d="M60 64c-6 12-20 4-14-10s32-12 32 10-26 38-42 20" stroke-width="3" opacity=".6"/></g></g></svg>`;
  const setMacht = g => E.setMacht(S, g);
  // Grobe Orientierung statt Vorhersage: empfohlene Macht neben der Macht des angelegten Sets
  const empfZeile = m => { const d = setMacht(S.gear); return `<div class="zw empf"><span>Empfohlene Macht <strong>${m}</strong></span><span class="mu">Dein Set <strong class="${d >= m ? 'ok' : 'bad'}">${d}</strong></span></div>`; };
  // Beide Karten: welches Set du gerade trägst, Tippen führt zur Ausrüstung
  const setChip = () => { const e = E.stats(S), m = setMacht(S.gear), n = S.frei.set2 ? `Set ${S.set + 1}` : 'Dein Set'; return `<button type="button" class="setchip" data-a="v:ausruestung" aria-label="Du trägst: ${n}, ${elNamen(e, 'ohne Element')}, Macht ${m}"><small>${n}</small>${elBilder(e, 20)}<b>${m}</b></button>`; };
  const setSeg = () => (S.frei.set2 ? `<div class="seg sets">${S.sets.map((g0, i) => { const g = (i === S.set ? S.gear : g0) || {}, e = E.stats(S, g), m = setMacht(g), an = S.set === i; return `<button type="button" class="${an ? 'an' : ''}" data-a="set:${i}" aria-pressed="${an}" aria-label="Set ${i + 1}, ${e.el ? elNamen(e) + ', ' : ''}im Schnitt Macht ${m}"><small>${S.sets.length < 5 ? 'Set ' : ''}${i + 1}</small><span>${elBilder(e, 19, an ? 'currentColor' : '')}${Object.values(g).some(Boolean) ? `<b>${m}</b>` : '<b class="leerset">leer</b>'}</span></button>`; }).join('')}</div>` : '');
  function vRift() {
    if (!E.riftOffen(S)) { V = 'karte'; return vKarte(); }
    const R = E.riftStand(S), P = R.portale[R.wahl], b = E.riftBoss(S), B = E.riftBeute(S), pf = (n, t, l) => `<button type="button" class="b" data-a="stufe:${n}" aria-label="${l}" ${n < 1 || n > R.max ? 'disabled' : ''}>${t}</button>`; E.riftBlick(b.L); const s = E.stats(S), br = brauch(b, s); E.riftBlick(null);
    return `<div class="kopf rk"><div class="zw">${riftTabs() || '<h1>Rifts</h1>'}<span class="mu nb">Höchste Stufe <strong>${R.max}</strong></span></div><p class="mu">${E.RIFT.kaempfe} Kämpfe und ein Wächter in ${E.RIFT.zeit} Sekunden. Leben und Schild füllen sich dazwischen nicht auf.</p></div><div class="mitte eng rm"><div class="portale">${R.portale.map((p, i) => { const q = E.INSEL[p.el].brauch; return `<button type="button" class="portal ${R.wahl === i ? 'an' : ''}" style="--e:${EF[p.el]}" data-a="portal:${i}" aria-pressed="${R.wahl === i}">${portalbild(p.el)}<strong style="color:${EF[p.el]}">${E.ELEMENTE[p.el]}</strong><span>Braucht <b style="color:${EF[q]}">${E.ELEMENTE[q]}</b></span><small>${E.TRAIT[p.t].n}</small></button>`; }).join('')}</div>
<div class="blatt stufe">${pf(R.stufe - 1, '‹', 'Eine Stufe tiefer')}<span><small class="mu">Stufe</small><b>${R.stufe}</b></span>${pf(R.stufe + 1, '›', 'Eine Stufe höher')}</div>
<div class="kasten">${br}<div class="mu messung-info">${E.TRAIT[P.t].t}</div></div><div class="kasten">${empfZeile(E.riftEmpfohlen(R.stufe))}</div><div class="kasten lohn"><span role="img" aria-label="Beute: ${E.RIFT.teile} Teile, Macht ${B.min < B.max ? `${B.min} bis ` : ''}${B.max}">${ic('truhe', 'var(--gold)', 26)}<b>${E.RIFT.teile}</b><small>Macht ${B.min < B.max ? `${B.min} bis ` : ''}${B.max}</small></span>${menge('kern', E.riftKerne(R.stufe), 26)}</div>${setSeg()}</div>${haupt({ a: 'rift', i: 'portal', t: 'Betreten' }, '', btn('v:karte', 'Karte'))}`;
  }
  const riftTabs = () => (E.raidOffen(S) ? `<div class="seg rtab">${[['rift', 'Rifts'], ['raid', 'Raid']].map(([v, n]) => `<button type="button" class="${V === v ? 'an' : ''}" data-a="v:${v}">${n}</button>`).join('')}</div>` : '');
  // ---- Raid ----
  const zutat = (i, h, n) => `<span class="${h >= n ? 'ok' : ''}">${wz(i, 23)}<b>${Math.min(h, 999)}</b>/ ${n}</span>`;
  function vRaid() {
    if (!E.raidOffen(S)) { V = 'karte'; return vKarte(); } if (S.artewahl) return vArtewahl();
    const R = E.raidStand(S), P = E.raidPreis(R.stufe), sets = E.raidSets(S), L = E.raidL(R.stufe), m = E.raidEmpfohlen(R.stufe), pf = (n, t, l) => `<button type="button" class="b" data-a="raidstufe:${n}" aria-label="${l}" ${n < 1 || n > R.max ? 'disabled' : ''}>${t}</button>`;
    const reihe = (p, i) => { const e = E.raidBoss(S, i), q = e.brauch, g = E.setGear(S, sets[i]), s = E.mitStufe(L, () => E.stats(S, g)), ok = E.fuer(s, e).el === q, w = setMacht(g); return `<div class="zeile gest" style="border-color:${EF[p.el]}"><span class="gb2" style="background:${PAL[p.el][1]}">${ic(p.el, EF[p.el], 30)}</span><span><strong style="color:${EF[p.el]}">${E.ELEMENTE[p.el]}</strong><small>Braucht <b style="color:${EF[q]}">${E.ELEMENTE[q]}</b>. ${E.TRAIT[p.t].n}</small></span><button type="button" class="b setk ${ok ? '' : 'falsch'}" data-a="raidset:${i}" aria-label="Set ${sets[i] + 1}, ${elNamen(s)}, Macht ${w}. Tippen für das nächste Set"><small>Set ${sets[i] + 1}</small><span>${elBilder(s, 19)}<b class="${w >= m ? 'ok' : 'bad'}">${w}</b></span></button></div>`; };
    const bereit = E.raidBereit(S);
    return `<div class="kopf rk"><div class="zw">${riftTabs()}<span class="mu nb">Siege <strong>${R.siege}</strong></span></div><p class="mu">Der Wandler hat drei Gestalten, für jede wechselst du von selbst das Set. Du hast zusammen ${E.RAID.zeit} Sekunden.</p></div><div class="mitte eng rm">
<div class="blatt stufe">${pf(R.stufe - 1, '‹', 'Eine Stufe tiefer')}<span><small class="mu">Stufe</small><b>${R.stufe}</b></span>${pf(R.stufe + 1, '›', 'Eine Stufe höher')}</div>${R.drei.map(reihe).join('')}
<div class="kasten"><div class="zw"><span>Empfohlene Macht je Set</span><strong>${m}</strong></div><div class="zw"><span class="r4">Ein zufälliges Artefakt</span><strong>Macht ${E.raidMacht(R.stufe)}</strong></div></div><div class="kasten"><div class="zw"><strong>Schlüssel</strong><span class="mu">erst beim Sieg verbraucht</span></div><div class="zut">${R.drei.map(p => zutat(p.el, S.ess[p.el], P.ess)).join('')}${zutat('kern', S.kern, P.kerne)}</div></div></div>${haupt({ a: 'raid', i: 'krone', t: 'Raid', aus: !bereit }, bereit ? '' : '<small class="mu sf">Schlüssel fehlt</small>', btn('v:karte', 'Karte'))}`;
  }
  function vRaidende() {
    if (!lauf || !lauf.raid) { V = 'raid'; return vRaid(); }
    const l = lauf, n = l.kaempfe.length, o = l.kaempfe[n - 1], el = o.e.brauch;
    if (l.win && l.ur) return `<div class="kopf" style="background:#3a3114"><h1 class="gold">Der Urdrache ist gefallen</h1><p>${z(l.rest)} Sekunden übrig.</p></div><div class="mitte erschein" style="align-items:center;justify-content:center;text-align:center">${ic('krone', 'var(--gold)', 120)}<h2>${l.neu ? 'Du hast den schwersten Kampf des Spiels gewonnen' : `Sieg Nummer ${S.ur}`}</h2><p style="font-size:20px">${l.neu ? `Er hinterlässt dir ein Artefakt mit Macht ${E.UR.macht}. Rifts und Raids gehen weiter, so weit du kommst.` : 'Er steht wieder auf, wann immer du willst.'}</p></div><div class="fuss">${l.neu ? btn('v:raid', 'Artefakt aussuchen', 'h breit') : btn('v:welt', 'Zur Weltkarte', 'h breit')}</div>${nav()}`;
    if (l.win) return `<div class="kopf" style="background:#26352a"><h1 class="ok">Der Wandler ist besiegt</h1><p>Raidstufe ${l.stufe}, ${z(l.rest)} Sekunden übrig. ${l.neu ? `<strong class="gold">Stufe ${S.raid.max} ist jetzt offen.</strong>` : ''}</p></div><div class="mitte erschein" style="align-items:center;justify-content:center;text-align:center">${ic('krone', 'var(--r4)', 110)}<h2>Ein Artefakt gehört dir</h2><p style="font-size:20px">Macht ${S.artewahl ? S.artewahl.L : E.raidMacht(l.stufe)}. Welches, zeigt sich gleich.</p></div>${haupt(DECKAUF)}`;
    return `<div class="kopf" style="background:#43262a"><h1 class="bad">${o.k.why === 'zeit' ? 'Zeit abgelaufen' : 'Du bist gefallen'}</h1><p>${l.ur ? 'Der Urdrache, Kopf' : `Raidstufe ${l.stufe}, Gestalt`} ${n} von ${l.phasen}</p></div><div class="mitte">${l.kaempfe.map((x, i) => `<div class="zw"><span style="color:${EF[x.e.kraft]}"><strong>${E.ELEMENTE[x.e.kraft]}</strong></span><strong class="${x.k.win ? 'ok' : 'bad'}">${x.k.win ? `besiegt in ${z(x.k.t)} s` : `noch ${Math.max(1, Math.round(x.k.rest * 100))} % Leben`}</strong></div>`).join('')}<p style="font-size:20px">${o.k.f < 1 ? `${l.ur ? 'Dieser Kopf' : 'Diese Gestalt'} fällt nur mit <strong style="color:${EF[el]}">${E.ELEMENTE[el]}</strong>. Set ${o.set + 1} macht ${elNamen(o.s, 'physischen Schaden')}.` : o.k.why === 'zeit' ? `Set ${o.set + 1} braucht mehr Schaden, oder ${l.ur ? 'die ersten Köpfe' : 'die ersten Gestalten'} müssen schneller fallen.` : `Set ${o.set + 1} braucht mehr Leben und Verteidigung.`}</p><p class="mu">${l.ur ? 'Eine Niederlage kostet nichts.' : 'Dein Schlüssel ist noch da. Du kannst es sofort wieder versuchen.'}</p></div><div class="fuss">${btn('v:ausruestung', 'Umrüsten')}${l.ur ? btn('v:ur', 'Zum Urdrachen', 'h') : btn('v:raid', 'Zum Raid', 'h')}</div>${nav()}`;
  }
  function vUr() {
    if (!E.urOffen(S)) { V = 'welt'; return vWelt(); } if (S.artewahl) return vArtewahl();
    const K = E.urKoepfe(), sets = E.urSets(S);
    return `<div class="kopf" style="background:#3a3114"><div class="zw"><h1>Der Urdrache</h1><span class="mu nb">${S.ur ? `${S.ur} ${S.ur === 1 ? 'Sieg' : 'Siege'}` : 'Noch unbesiegt'}</span></div><p class="mu">Acht Köpfe in ${E.UR.zeit} Sekunden. Für jeden wechselst du von selbst zum besten Set.</p></div><div class="mitte eng rm"><div class="koepfe">${K.map((e, i) => { const g = E.setGear(S, sets[i]), s = E.mitStufe(E.UR.L, () => E.fuer(E.stats(S, g), e)), w = setMacht(g), ok = s.el === e.brauch; return `<div class="kopfz" style="border-color:${EF[e.kraft]}">${ic(e.kraft, EF[e.kraft], 26)}<span><strong style="color:${EF[e.kraft]}">${E.ELEMENTE[e.kraft]}</strong><small>${ok ? `Set ${sets[i] + 1}, Macht <b class="${w >= E.UR.empf ? 'ok' : 'bad'}">${w}</b>` : `<b class="bad">Braucht ${E.ELEMENTE[e.brauch]}</b>`}</small></span></div>`; }).join('')}</div><div class="kasten"><div class="zw"><span>Empfohlene Macht je Set</span><strong>${E.UR.empf}</strong></div>${S.ur ? '' : `<div class="zw"><span class="r4">Artefakt deiner Wahl</span><strong>Macht ${E.UR.macht}</strong></div>`}<p class="mu messung-info">Jeder Kopf hat Drachenatem. ${ATEMTEXT}</p></div></div>${haupt({ ...KAMPF, a: 'ur' }, setChip(), btn('v:karte', 'Karte'))}`;
  }
  // Nach dem Urdrachen: eines der acht Artefakte aussuchen. Nach dem Raid ist es schon gezogen und wird nur aufgedeckt.
  const DECKAUF = { a: 'artenimm', i: 'truhe', t: 'Artefakt aufdecken' };
  function vArtewahl() {
    const L = S.artewahl.L;
    if (S.artewahl.k) return `<div class="kopf" style="background:#43161c"><h1>Dein Artefakt wartet</h1></div><div class="mitte erschein" style="align-items:center;justify-content:center;text-align:center">${ic('krone', 'var(--r4)', 110)}<h2>Ein Artefakt gehört dir</h2><p style="font-size:20px">Macht ${L}. Welches, zeigt sich gleich.</p></div>${haupt(DECKAUF)}`; // nach dem Raid geschlossen, bevor es aufgedeckt war
    return `<div class="kopf" style="background:#43161c"><h1>Wähle ein Artefakt</h1><p>Macht ${L}. Die übrigen Werte sind jedes Mal neu gewürfelt.</p></div><div class="mitte eng rollt">${E.ROTKEYS.map(k => { const q = E.LEG[k], it = { leg: k, s: q.s, a: q.a, r: 4, L, up: 0, q: 1, lq: 1, at: [] }, hat = Object.values(S.items).filter(i => i.leg === k).map(E.macht), an = arte === k; return `<button type="button" class="zeile rez ${an ? 'an' : ''}" data-a="arte:${k}" aria-pressed="${an}">${kachel(it, 44)}<span><strong class="r4">${q.n}</strong><small><b style="color:${EF[q.el]}">${E.ELEMENTE[q.el]}</b>${hat.length ? `. Du hast es mit Macht ${Math.max(...hat)}` : ''}</small><span class="lg rot kl">${E.legende(it).t}</span></span></button>`; }).join('')}</div><div class="fuss">${btn('artenimm', arte ? `${E.LEG[arte].n} nehmen` : 'Wähle ein Artefakt', 'h breit', arte ? '' : 'disabled')}</div>${nav()}`;
  }
  // Angelegte Beute verschwindet aus der Liste nach dem Rift, zerlegte fehlt dort ohnehin
  function verteilt(i) { if (zurueck && lauf) { lauf.beute = lauf.beute.filter(x => x !== +i); lauf.fertig = true; } }
  function vRiftende() {
    if (!lauf) { V = 'rift'; return vRift(); }
    const l = lauf, o = l.kaempfe[l.kaempfe.length - 1], n = l.kaempfe.length, zeit = o.k.why === 'zeit', boss = n > E.RIFT.kaempfe, da = l.win ? l.beute.map(i => S.items[i]).filter(Boolean) : [];
    if (l.win) return `<div class="kopf" style="background:#26352a"><h1 class="ok">Rift ${l.stufe} geschafft</h1><p>${z(l.rest)} Sekunden übrig. ${l.neu ? `<strong class="gold">Stufe ${S.rift.max} ist jetzt offen.</strong>` : ''}</p><p><strong class="kerne">${wz('kern', 22)} +${l.kerne} ${wn('kern', l.kerne)}</strong>, du hast ${S.kern}${l.level ? `. <strong class="gold">Level ${l.level} erreicht</strong>` : ''}</p></div><div class="mitte eng">${da.map((i, k) => `<button type="button" class="zeile rf f${i.r}" style="min-height:92px;animation-delay:${k * .15}s" data-a="beute:${i.id}">${kachel(i, 48)}<span><strong class="r${i.r}" style="font-size:20px">${E.name(i)}</strong><small>${E.getragen(S).includes(i.id) ? `${mz(i)}, angelegt` : unter(i)}. ${(a => (E.getragen(S).includes(i.id) ? '' : a ? `Du trägst Macht ${E.macht(a)}` : 'Platz ist leer'))(S.items[S.gear[E.zielplatz(S, i)]])}</small>${kraft(i, 'kl') || `<span style="font-size:15px">${kurz(i)}</span>`}</span></button>`).join('')}${da.length ? '' : `<div class="fertig">${ic('krone', 'var(--gold)', 72)}<h2>Beute verteilt</h2></div>`}<p class="mu">${!da.length ? '' : da.length < l.beute.length || l.fertig ? 'Noch nicht verteilt, liegt im Lager. Tippe zum Vergleichen.' : 'Alles liegt im Lager. Tippe zum Vergleichen.'}${l.voll ? ` Dein Lager war voll: ${l.voll === 1 ? 'Das schwächste Teil wurde' : `Die ${l.voll} schwächsten Teile wurden`} zerlegt.` : ''}</p></div><div class="fuss">${btn('v:rift', 'Weiter zu den Portalen', 'h breit')}</div>${nav()}`;
    return `<div class="kopf" style="background:#43262a"><h1 class="bad">${zeit ? 'Zeit abgelaufen' : 'Du bist gefallen'}</h1><p>Rift ${l.stufe}, ${boss ? 'beim Wächter' : `Kampf ${n} von ${E.RIFT.kaempfe}`}</p></div><div class="mitte"><p style="font-size:20px">${boss && o.k.f < 1 ? `Der Wächter fällt nur mit <strong style="color:${EF[o.e.brauch]}">${E.ELEMENTE[o.e.brauch]}</strong>. Dein Schaden war ${elNamen(o.s)} und dadurch ${Math.round(100 - E.FALSCH * 100)} % schwächer.` : zeit ? 'Dir fehlt Schaden. Versuche eine Stufe tiefer oder verbessere deine Ausrüstung.' : 'Dir fehlen Leben und Verteidigung. Versuche eine Stufe tiefer oder verbessere deine Ausrüstung.'}</p>${boss ? `<div class="zw"><span>Der Wächter hatte noch</span><strong>${Math.max(1, Math.round(o.k.rest * 100))} % Leben</strong></div>` : ''}<p class="mu">Eine Niederlage kostet nichts. Die Portale bleiben offen.</p></div><div class="fuss">${btn('v:ausruestung', 'Umrüsten')}${btn('v:rift', 'Zu den Portalen', 'h')}</div>${nav()}`;
  }
  const ATEMTEXT = `Alle ${E.ATEM.alle} Sekunden nimmt er dir ${Math.round(E.ATEM.teil * 100)} % deines Lebens. Verteidigung hilft nicht, nur ein Schutzschild fängt ihn ab. Heilung gleicht ihn aus.`;
  const TRAITBILD = { dornen: 'krit', schild: 'neben', hart: 'schwert', regen: 'herz', tor: 'turm' };
  const bossZeile = (i, c, art, n, t) => `<div class="bfz">${ic(i, c, 28)}<span><small style="color:${c}">${art}</small><strong>${n}</strong><span>${t.replace(/ %/g, '\u00a0%')}</span></span></div>`;
  function vBoss() {
    const b = E.BOSS[S.ziel];
    return `<div class="szene">${figur(S.ziel)}<div class="oben"><span>${S.ziel === 'burg' ? 'Endboss' : 'Miniboss'}</span><span>Stufe ${b.L}</span></div></div><div class="mitte"><h1>${b.n}</h1><div class="bfs">${bossZeile(TRAITBILD[b.t] || 'stern', 'var(--gold)', 'Merkmal', E.TRAIT[b.t].n, E.TRAIT[b.t].t)}${b.kraft ? bossZeile(b.kraft, EF[b.kraft], 'Fähigkeit', E.KRAFTNAME[b.kraft], E.kraftText(b)) : ''}${b.wut ? bossZeile('krone', 'var(--bad)', 'Wut', 'Unter halbem Leben', wutText(b.kraft)) : ''}${b.atem ? bossZeile('feuer', 'var(--gold)', 'Drache', 'Drachenatem', ATEMTEXT) : ''}</div>${brauch(b)}<div class="kasten">${empfZeile(E.empfohlen(S.ziel))}</div></div>
${haupt(KAMPF, btn('v:ausruestung', 'Umrüsten'), btn('v:karte', 'Karte'))}`;
  }
  const tipp = (e, s) => E.lager(S).filter(i => i.s === 'waffe' && E.macht(i) >= setMacht(S.gear) - 10 && (e.t === 'dornen' ? E.art(i).rate < 1 && s.rate > 1 : e.t === 'schild' && E.art(i).rate > 2 && s.rate < 2)).sort((a, b) => E.macht(b) - E.macht(a))[0]; // viel schwächere Waffen helfen nicht
  function vBosskampf() {
    const o = out, e = o.e;
    if (!spiel) { // nur nach einer Niederlage, ein Sieg führt direkt zur Beute
      const v = Math.round((o.k.verl || 0) * 100), r = Math.max(1, Math.round(o.k.rest * 100));
      return `<div class="szene" style="height:min(24vh,200px)">${figur(o.id, .4)}<div class="oben"><span>Noch ${r} % Leben</span><span>${z(o.k.t, 1)} s</span></div></div><div class="mitte erschein"><h1 class="bad">${o.k.why === 'zeit' ? 'Zeit abgelaufen' : 'Du bist gefallen'}</h1><p style="font-size:20px">${o.k.f < 1 ? `Hier zählt nur <strong style="color:${EF[e.brauch]}">${E.ELEMENTE[e.brauch]}</strong>. Dein Schaden war ${elNamen(o.s)} und dadurch ${Math.round(100 - E.FALSCH * 100)} % schwächer. Lege Teile mit ${E.ATTR[e.brauch].n} an${E.TILE.riss ? ', an der Quelle dieser Insel fallen nur solche' : ''}.` : o.k.why === 'zeit' ? 'Die Zeit ist um. Du brauchst mehr Schaden.' : e.t === 'dornen' && v >= 25 ? `Die Dornen haben dich <strong class="bad">${v} %</strong> deines Lebens gekostet. Wer seltener und härter zuschlägt, verletzt sich weniger.` : e.t === 'schild' && o.s.rate < 2 ? 'Jeder Treffer zerstört nur eine Platte seiner Rüstung. Mit einer schnellen Waffe ist sie früher weg.' : 'Mehr Leben und Verteidigung halten dich länger auf den Beinen.'}</p>${(t => (t ? `<div class="kasten" style="flex-direction:row;align-items:center">${ic(E.art(t).i, 'var(--gold)', 30)}<span>In deinem Lager liegt: ${E.name(t)}, Macht ${E.macht(t)}</span></div>` : ''))(tipp(e, o.s))}<p class="mu">Eine Niederlage kostet nichts.</p></div>${haupt({ ...KAMPF, t: 'Nochmal' }, btn('v:ausruestung', 'Umrüsten'), btn('v:karte', 'Karte'))}`;
    }
    return `<div class="szene" id="szene">${lauf ? waechter(lauf) : figur(o.id)}<div class="oben"><span>${lauf && lauf.raid ? `${lauf.ur ? 'Kopf' : 'Gestalt'} ${lauf.i + 1} von ${lauf.phasen}, ` : ''}${E.TRAIT[e.t].n}${e.kraft && !(lauf && lauf.raid) ? `, ${E.KRAFTNAME[e.kraft]}` : ''}</span><span id="uhr">Noch ${Math.ceil(o.uhr || E.zeit(e, o.s))} Sekunden</span></div><div class="zst imbild" id="zg"></div></div><div class="mitte" id="du"><h1>${e.n}</h1>${bar('bb', '', e.hp, e.hp, E.platten(e))}${schwung('sg', 'Gegner')}<div class="zw" style="margin-top:8px"><strong class="wn">${ich()}</strong><span class="zst ich" id="zd"></span><span class="mu">${o.s.w || 'Ohne Waffe'}</span></div>${bar('db', 'du', o.hp0 || o.s.hp, o.s.hp)}${schwung('sd', 'Du')}<div class="log" id="log"></div></div>${kampfFuss()}`;
  }
  const zielBoss = () => { const b = bosse(); return b.includes(S.ziel) ? S.ziel : b[0]; };
  // Das Inventar: alle Teile aus dem Lager, auf Wunsch nur ein Platz, ein Element oder eine Seltenheit
  const platzVon = i => (slot && E.slotOf(i).includes(slot) ? slot : E.zielplatz(S, i));
  function liste() {
    const an = new Set(Object.values(S.gear)), m = zielBoss();
    const L = Object.values(S.items).filter(i => !an.has(i.id) && (!slot || E.slotOf(i).includes(slot)) && (filt.r === '' || i.r === +filt.r) && (!filt.el || (filt.el === 'ohne' ? !E.element(E.itemStats(i)) : E.itemStats(i)[filt.el] > 0)));
    const nutzen = i => { const [a, b] = E.vergleich(S, i, platzVon(i)); return m ? E.note(plan(m, b)) / Math.max(1e-9, E.note(plan(m, a))) + E.wert(b) / E.wert(a) * 1e-3 : E.wert(b) / E.wert(a); };
    const wert = { macht: E.macht, neu: i => i.id, nutzen }[filt.sort];
    return L.map(i => [wert(i), i]).sort((a, b) => b[0] - a[0] || b[1].id - a[1].id).map(x => x[1]);
  }
  // Grüner Punkt: Im Lager liegt etwas mit höherer Macht als das getragene Teil
  function punkt(x) { const a = S.items[S.gear[x]], an = new Set(Object.values(S.gear)); if (x === 'neben' && !a && E.beidhaendig(S, S.gear)) return false; return Object.values(S.items).some(i => !an.has(i.id) && E.slotOf(i).includes(x) && (!a || E.macht(i) > E.macht(a))); }
  const aufr = () => { const w = Object.values(S.items).filter(i => E.unnuetz(S, i)); return S.frei.schmiede && w.length ? halt('aufraeumen', `${w.length} schwächere Doppelte zerlegen`, w.reduce((n, i) => n + wertvoll(i), 0), 'breit') : ''; };
  const wahl = (k, t, o) => `<select data-filter="${k}" aria-label="${t}" class="${filt[k] && k !== 'sort' ? 'an' : ''}">${o.map(([v, n]) => `<option value="${v}" ${String(filt[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  // Rauten für die Seltenheit: gewöhnlich eine, Artefakt fünf
  const rauten = r => `<svg class="rt" role="img" aria-label="${E.RAR[r].n}" width="${(r + 1) * 7}" height="8" viewBox="0 0 ${(r + 1) * 7} 8" fill="${RC[r]}">${Array.from({ length: r + 1 }, (_, k) => `<path d="M${k * 7 + 3.5} .8l3.1 3.2-3.1 3.2-3.1-3.2z"/>`).join('')}</svg>`;
  const schloss = i => `<button type="button" class="b sl ${i.lock ? 'zu' : ''}" data-a="schloss:${i.id}" aria-pressed="${!!i.lock}" aria-label="${i.lock ? 'Schutz aufheben' : 'Vor dem Zerlegen schützen'}">${ic(i.lock ? 'lock' : 'offen', 'currentColor', 24)}</button>`;
  // Eine Zeile im Inventar: Macht, Unterschied zum getragenen Teil und alle Werte
  function zeileTeil(i, an) {
    const a = an ? null : S.items[S.gear[platzVon(i)]], d = a ? E.macht(i) - E.macht(a) : 0, set = an ? -1 : S.sets.findIndex((g, n) => g && n !== S.set && Object.values(g).includes(i.id)), T = an ? 'div' : 'button';
    return `<${T} ${an ? '' : `type="button" data-a="teil:${i.id}" ${S.frei.schmiede ? `data-lang="${i.id}" style="--h:${HALTEN - VORLAUF}ms"` : ''}`} class="zeile inv ${an || !S.frei.schmiede ? '' : 'halt lang'} ${an ? 'fest' : ''}">${an ? '' : '<i></i>'}<span class="lm"><b>${E.macht(i)}</b>${an ? '<small>trägst du</small>' : !a ? '<small class="ok">Platz frei</small>' : `<small class="${d > 0 ? 'ok' : d < 0 ? 'bad' : ''}">${d ? `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}` : 'gleich'}</small>`}</span>${BED.zeichen ? `<span class="zs">${ic(E.art(i).i, RC[i.r], 28)}${rauten(i.r)}</span>` : ic(E.art(i).i, RC[i.r], 28)}<span><strong class="r${i.r}">${E.name(i)}</strong>${!an && BED.schloss && i.lock ? `<i class="zu" role="img" aria-label="geschützt">${ic('lock', 'currentColor', 17)}</i>` : ''}${set >= 0 ? ` <em class="im">Set ${set + 1}</em>` : ''}<small>${knapp(i)}</small>${kraft(i, 'kl')}</span>${an && BED.schloss ? schloss(i) : ''}</${T}>`;
  }
  // Der Platz für ein Artefakt öffnet sich mit dem ersten Fund
  const artePlatz = () => { const i = S.items[S.gear.arte]; return !i && !Object.values(S.items).some(x => x.r === 4) ? '' : `<button type="button" class="slot arte ${slot === 'arte' ? 'an' : ''} ${i ? 'voll' : ''}" data-a="slot:arte" aria-pressed="${slot === 'arte'}" aria-label="Artefakt${punkt('arte') ? ', höhere Macht im Lager' : ''}">${punkt('arte') ? '<i class="pkt"></i>' : ''}${ic(i ? E.art(i).i : 'krone', i ? RC[4] : '#7a5a60', 24)}<span>${i ? `<strong class="r4">${E.name(i)}</strong>` : '<span class="mu">Platz für ein Artefakt</span>'}</span>${i ? `<b>${E.macht(i)}</b>` : ''}</button>`; };
  function vAusruestung() {
    const s = E.stats(S), m = zielBoss(), L = liste(), an = slot && S.items[S.gear[slot]], lager = E.lager(S).length, frei = filt.el || filt.r !== '' || slot, zahl = (filt.el ? 1 : 0) + (filt.r !== '' ? 1 : 0);
    const wahlen = `<div class="wahlen">${wahl('el', 'Element', [['', 'Element'], ...E.ELKEYS.map(k => [k, E.ELEMENTE[k]]), ['ohne', 'Ohne Element']])}${wahl('r', 'Seltenheit', [['', 'Seltenheit'], ...E.RAR.map((r, i) => [i, r.n + (BED.zeichen ? ' ' + '◆'.repeat(i + 1) : '')])])}${wahl('sort', 'Sortierung', [['macht', 'Macht'], ['neu', 'Neueste'], ['nutzen', m ? 'Gegen Boss' : 'Beste']])}</div>`;
    const text = frei ? `${slot ? E.SLOT_NAME[slot] : 'Treffer'}: ${L.length} ${L.length === 1 ? 'Teil' : 'Teile'}` : BED.filterKnopf ? `Lager: ${lager} von ${E.LAGER}` : `Lager: ${lager} von ${E.LAGER} Plätzen belegt`;
    const leiste = BED.filterKnopf ? `<div class="lgk"><div class="zw mu"><span>${text}${S.frei.schmiede && L.length ? '<small class="hz">Halten zerlegt</small>' : ''}</span><span class="rechts">${frei ? btn('alles', 'Alle', 'mini') : ''}<button type="button" class="b mini ${zahl ? 'akt' : ''} ${filtAuf ? 'auf' : ''}" data-a="filtauf" aria-expanded="${filtAuf}">${ic('filter', 'currentColor', 20)}Filter${zahl ? ` (${zahl})` : ''}</button></span></div>${filtAuf ? wahlen : ''}</div>` : '';
    return `<div class="kopf inv-kopf ${BED.filterKnopf ? 'gr' : ''}"><div class="zw"><h1>Ausrüstung</h1><span class="rechts">${BED.filterKnopf ? btn('v:werte', 'Alle Werte', 'mini') : '<button type="button" class="lk nb" data-a="v:werte">Alle Werte</button>'}${m && S.ziel === m ? btn('v:boss', 'Zum Boss', 'h mini') : ''}</span></div>${BED.setsUnten ? '' : setSeg()}
<div class="zw kz"><span><small>Schaden</small> <strong>${z(s.show, 1)}</strong></span><span><small>Leben</small> <strong>${z(s.hp)}</strong></span><span><small>Verteid.</small> <strong>${z(s.arm)}</strong></span>${testKnopf(innerWidth < 380)}</div>
${meisterReihe(s)}${m ? `<p class="gegen">${E.BOSS[m].brauch ? `Gegen ${den(m)} ${E.fuer(s, E.BOSS[m]).el === E.BOSS[m].brauch ? '<span class="ok">passt das Element</span>' : `<span class="bad">brauchst du ${E.ELEMENTE[E.BOSS[m].brauch]}</span>`}` : `Als Nächstes: ${E.BOSS[m].n}`}</p>` : ''}
<div class="slots">${E.SLOTS.filter(x => x !== 'arte').map(x => { const i = S.items[S.gear[x]]; return `<button type="button" class="slot ${slot === x ? 'an' : ''}" style="${i ? `border-color:${RC[i.r]}` : ''}" data-a="slot:${x}" aria-pressed="${slot === x}" aria-label="${E.SLOT_NAME[x]}${punkt(x) ? ', höhere Macht im Lager' : ''}">${punkt(x) ? '<i class="pkt"></i>' : ''}${ic(i ? E.art(i).i : E.ARTEN[x.replace(/\d/, '')][0].i, i ? RC[i.r] : '#5a5066', 26)}${i ? `<b>${E.macht(i)}</b>` : `<span class="mu">${x === 'neben' && E.beidhaendig(S, S.gear) ? 'belegt' : 'leer'}</span>`}</button>`; }).join('')}</div>${artePlatz()}
${BED.filterKnopf ? '' : wahlen}</div>
${leiste}<div class="liste" id="liste">${BED.filterKnopf ? '' : `<div class="zw mu lz"><span>${text}</span>${frei ? '<button type="button" class="lk" data-a="alles">Alle zeigen</button>' : ''}</div>`}${an ? zeileTeil(an, 1) : ''}${L.map(i => zeileTeil(i)).join('') || `<p class="mu" style="padding:10px 0">${lager ? 'Dazu passt nichts in deinem Lager.' : 'Dein Lager ist noch leer.'}</p>`}</div>${BED.setsUnten && S.frei.set2 ? `<div class="setfuss">${setSeg()}</div>` : ''}${nav()}`;
  }
  // Meisterschaften: nach Punkten sortiert, das höchste Element bestimmt die Schadensart
  const rang = s => E.ELKEYS.map((k, i) => [k, s.pkt[k] || 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]);
  const istEl = (s, k) => [s, s.alt].some(x => x && x.el === k);
  const meisterReihe = s => { const L = rang(s).filter(x => x[1] > 0), H = L.filter(x => istEl(s, x[0])).length; return `<button type="button" class="mreihe" data-a="v:meister" aria-label="Meisterschaften ansehen">${L.slice(0, L.length > 5 ? 4 : 5).map(([k, p]) => (istEl(s, k) ? `<span class="haupt" style="color:${EF[k]}">${ic(k, EF[k], 18)}${H < 2 || L.length < 4 ? `${E.ELEMENTE[k]} ` : ''}<b>${z(p)}</b></span>` : `<span>${ic(k, EF[k], 16)}<b>${z(p)}</b></span>`)).join('') || '<span class="haupt">Physisch, noch keine Meisterschaft</span>'}${L.length > 5 ? `<span>+${L.length - 4}</span>` : ''}${s.el && L.length < 4 && H < 2 ? `<span class="mehr">${z(s.meister)} % mehr Schaden</span>` : ''}<i>›</i></button>`; };
  function vMeister() {
    const s = E.stats(S), L = rang(s), top = L[0][1], hy = S.tal.hybrid && top > 0, zwei = hy && s.alt ? L[1] : null;
    const fehlt = (p, halb) => { const n = halb ? Math.ceil(p) : Math.floor(p) + 1; return `Noch ${z(n)} ${n === 1 ? 'Punkt' : 'Punkte'}`; };
    const zeile = ([k, p], i) => {
      const an = istEl(s, k), x = [s, s.alt].find(y => y && y.el === k), pr = x ? x.meister : s[k];
      const text = !top ? 'Schon der erste Punkt macht es zu deinem Element' : !i ? `${hy ? 'Dein stärkstes Element' : 'Dein Element'}, ${z(top - L[1][1])} Punkte Vorsprung` : an ? 'Dein zweites Element' : hy ? `${zwei ? fehlt(zwei[1] - p) : fehlt(top * E.HYBRID.anteil - p, 1)} bis zum zweiten Element` : `${fehlt(top - p)} bis zum Wechsel`;
      return `<div class="mz6 ${an ? 'an' : ''}"><div class="zw"><span style="color:${EF[k]}">${ic(k, EF[k], 20)}<strong>${E.ELEMENTE[k]}</strong></span><span><b>${z(p)}</b><small class="${an ? 'ok' : 'mu'}">${p ? `${an ? '+' : 'wären +'}${z(pr, 1)} % Schaden` : ''}</small></span></div><div class="mbalken"><i style="width:${top ? p / top * 100 : 0}%;background:${EF[k]}"></i></div><small class="${an ? '' : 'mu'}">${text}</small>${s.eff[k] > 0 ? `<small class="mu">${E.EFFTEXT[k](s.eff[k])}</small>` : ''}</div>`;
    };
    return `<div class="kopf"><div class="zw"><h1>Meisterschaft</h1><button type="button" class="lk" data-a="v:ausruestung">Fertig</button></div><p class="mu">${hy ? 'Deine zwei stärksten Elemente bestimmen Schadensart und Bonus.' : 'Das Element mit den meisten Punkten bestimmt Schadensart und Bonus.'} Die anderen bringen nur ihren Effekt mit.</p></div><div class="mitte eng rollt">${L.map(zeile).join('')}</div>${nav()}`;
  }
  // Alle Werte: was jeder Wert tut, wie viel du davon hast und was zehn Punkte mehr mit dem jetzigen Set bringen
  let wertAuf = '';
  function vWerte() {
    const s = E.stats(S), N = 150, hp = s.show * E.PUPPE.zeit, basis = E.puppe(s, hp, N).dps, plus = k => { if (!basis) return '–'; const v = (E.puppe(E.mitPlus(S, k, 10), hp, N).dps / basis - 1) * 100; return Math.abs(v) < .05 ? '0 %' : `${v > 0 ? '+' : '−'}${z(Math.abs(v), 1)} %`; }, max = { cc: 75, as: 100, ls: 10 };
    const mag = 'Feuer, Blitz, Wasser und Heilig', ang = 'Blutung, Gift, Schatten, Pflanze und Schaden ohne Element', M = E.ELKEYS.filter(k => k === s.el || (s.alt && s.alt.el === k));
    const D = { // Name, kurz, lang
      dps: ['Grundschaden', 'Kommt vor allem von der Waffe', 'Fast alle anderen Angriffswerte verstärken ihn. Er lohnt sich also umso mehr, je besser der Rest ist.'],
      kraft: ['', 'Mehr Schaden mit Angriffs-Elementen', `Zählt für ${ang}. Mit ${mag} bringt sie nichts.`],
      zauber: ['', 'Mehr Schaden mit Magie-Elementen', `Zählt für ${mag}. Mit ${ang} bringt sie nichts.`],
      cc: ['', 'Wie oft ein Treffer kritisch ist', 'Höchstens 75 %. Stark zusammen mit Krit-Multiplikator. Mit Blutung reißt jeder Krit eine Wunde.'],
      cd: ['', 'Wie viel härter ein Krit trifft', 'Bringt nur bei Krits etwas. Je höher deine Krit-Chance, desto mehr lohnt er sich.'],
      as: ['', 'Mehr Schläge pro Sekunde', 'Höchstens 100 %. Hilft allem, was pro Treffer wirkt: Gift, Blitz, Heilung und dem Zerschlagen von Rüstungsplatten.'],
      fremd: ['Andere Meisterschaften', 'Geben nur ihren kleinen Effekt', 'Sie heben deinen Schaden nicht direkt, bringen aber ihren Effekt ein wenig mit, etwa Brand oder Gift. Wird eine davon höher als dein jetziges Element, wechselt dein Element.'],
      hp: ['Leben', 'So viel Schaden hältst du aus', 'Mit Regeneration, Schutzschild und Heilung hältst du noch länger durch.'],
      arm: ['Verteidigung', 'Macht jeden Schlag schwächer', 'Rechts steht, wie viel schwächer dich Gegner dieser Insel treffen. Jeder weitere Punkt bringt etwas weniger als der davor, und auf späteren Inseln brauchst du mehr.'],
      ls: ['', 'Ein Teil deines Schadens heilt dich', 'Höchstens 10 %. Je mehr Schaden du machst, desto mehr heilst du.'],
      reg: ['Regeneration', 'Leben pro Sekunde', 'Hilft am meisten in langen Kämpfen.'],
      sch: ['Schutzschild', 'Fängt zu Beginn jedes Kampfes Schaden ab, im Rift nur einmal', 'Hilft am meisten in kurzen Kämpfen. Hält auch Drachenatem ab.'],
      dor: ['Dornen', 'Schaden, wenn dich ein Schlag trifft', 'Sie wachsen mit deinem Schaden. Solange der Gegner Rüstungsplatten hat, wirken sie nicht.']
    };
    for (const k of M) D[k] = ['', 'Mehr Schaden und ein stärkerer Effekt', `Dein höchstes Element bestimmt, welchen Schaden du machst, und seine Meisterschaft hebt den ganzen Schaden. Dazu kommt der Effekt: ${E.EFFTEXT[k](s.eff[k])}.`];
    const zeile = (k, b, c = '', aus = false) => { const [n, kurz, lang] = D[k], an = wertAuf === k, p = E.PROZENT.includes(k); return `<button type="button" class="wert ${aus ? 'mu' : ''} ${an ? 'an' : ''}" data-a="wert:${k}" aria-expanded="${an}"><span><strong>${n || el(E.ATTR[k].n)}</strong><small class="mu">${aus ? 'Wirkt gerade nicht' : kurz}</small></span><b>${b}</b><b class="${aus || c === '0 %' || c === '–' ? 'mu' : 'ok'}">${c}</b></button>${an ? `<p class="wtx">${lang}${p ? `<br><span class="mu">Du hast ${z(s.pkt[k])} Punkte. Auf dieser Insel sind ${n1(E.proPunkt(k))} Punkte 1 %.</span>` : ''}</p>` : ''}`; };
    const pr = k => zeile(k, `${z(Math.min(s[k], max[k] || 1e9), 1)} %`, k === 'ls' ? '' : plus(k), tot(E.ATTR[k].n, s)), weniger = (1 - E.schutz({ L: E.stufe() }, s)) * 100;
    return `<div class="kopf"><div class="zw"><h1>Alle Werte</h1><button type="button" class="lk" data-a="v:ausruestung">Fertig</button></div>${spielerWahl()}</div><div class="mitte eng rollt wts">${meisterReihe(s)}<p class="mu">Tippe auf einen Wert, um zu lesen, was er bringt. Ganz rechts steht, wie viel mehr Schaden zehn Punkte davon deinem jetzigen Set bringen.</p>
<div class="wert kz2"><h2>Angriff</h2><b class="mu">Du hast</b><b class="mu">+10 Punkte</b></div>${zeile('dps', z(s.dps, 1))}${M.map(k => zeile(k, `${z(s[k], 1)} %`, plus(k))).join('')}${['zauber', 'kraft', 'cc', 'cd', 'as'].map(pr).join('')}${zeile('fremd', '')}
<div class="wert kz2"><h2>Schutz</h2><b class="mu">Du hast</b><b></b></div>${zeile('hp', z(s.hp))}${zeile('arm', z(s.arm), `−${z(weniger)} %`)}${pr('ls')}${zeile('reg', z(s.reg, 1))}${zeile('sch', z(s.sch))}${zeile('dor', z(E.stacheln(s), 1))}
${E.SLOTS.map(x => S.items[S.gear[x]]).filter(i => i && i.leg).map(i => `<p class="lz2"><small class="mu">${E.name(i)}</small>${kraft(i)}</p>`).join('')}<p class="mu">5 % Krit-Chance und 50 % Krit-Multiplikator hast du immer.</p></div>${nav()}`;
  }
  let vglPlatz = '';
  function vPlatz() { // Vergleich aus dem Inventar: getragenes Teil links, gewähltes rechts, Blättern in der Reihenfolge der Liste
    const L = zurueck ? lauf.beute.map(i => S.items[i]).filter(Boolean) : liste(), n = L.findIndex(i => i.id === teil), it = L[n]; if (!it) { V = zurueck || 'ausruestung'; zurueck = ''; return ANS[V](); }
    if (!E.slotOf(it).includes(vglPlatz)) vglPlatz = platzVon(it);
    const p = vglPlatz, raus = zurueck ? 'v:riftende' : 'v:ausruestung', b = (x, t, l) => `<button type="button" class="b" data-a="teil:${x ? x.id : 0}" aria-label="${l}" ${x ? '' : 'disabled'}>${t}</button>`;
    const x = auswahl({ it, p, lager: 1, ringe: 'vglplatz', oben: `${BED.schloss ? schloss(it) : ''}<button type="button" class="lk nb" data-a="${raus}">${zurueck ? 'Zur Beute' : 'Zur Liste'}</button>`, alt: raus, neu: `anlegen:${it.id}:${p}`, altz: `zerlege:${it.id}`, neuz: `tausche:${it.id}:${p}` });
    return `${x.mitte}<div class="fuss"><div class="blatt breit">${b(L[n - 1], '‹', 'Vorheriges Teil')}<span>${n + 1} von ${L.length}</span>${b(L[n + 1], '›', 'Nächstes Teil')}</div>${x.knoepfe}</div>${nav()}`;
  }
  // ---- Trainingspuppe: der Spieler startet sie selbst, im Vergleich steht nie von allein eine Bewertung ----
  let pup = null; // { von, neu: Teil oder null, platz, vor/jetzt: { set, dps, el } }
  const PTEIL = { treffer: 'Normale Treffer', krit: 'Kritische Treffer', feuer: 'Brand', gift: 'Gift', blutung: 'Wunde', blitz: 'Blitz', wasser: 'Wasser', schatten: 'Schatten', heilig: 'Heilig', pflanze: 'Dornen', legende: 'Legendäre Kräfte' };
  const testKnopf = (kurz = 0) => (S.frei.karte ? `<button type="button" class="b mini tst" data-a="puppe" aria-label="An der Trainingspuppe testen">${ic('puppe', 'currentColor', 20)}${kurz ? '' : 'Testen'}</button>` : '');
  // Teile aus einer Auswahl liegen noch nicht im Lager und werden nur für die Messung hineingelegt
  const mitTeil = (it, f) => (S.items[it.id] ? f(it) : alsProbe({ ...it, id: -1 }, () => f(S.items[-1])));
  function vPuppe() {
    if (!pup) { V = 'ausruestung'; return vAusruestung(); }
    const s = E.stats(S), it = pup.neu; let a = null, b = null, n = null;
    if (it) mitTeil(it, x => { const G = E.mit(S, x, pup.platz); if (G) { n = E.stats(S, G); const hp = Math.max(s.show, n.show) * E.PUPPE.zeit; a = E.puppe(s, hp); b = E.puppe(n, hp); } });
    a = a || E.puppe(s); if (!it) { if (pup.jetzt && pup.jetzt.set !== S.set) pup.vor = pup.jetzt; pup.jetzt = { set: S.set, dps: a.dps, s }; }
    const feld = (t, x, e) => `<div class="pf"><small>${t}</small><b>${z(x.dps, 1)}</b><em>Schaden pro Sekunde</em><span>${elemente(e).map(k => `<i>${ic(k, EF[k], 18)}${E.ELEMENTE[k]}</i>`).join('') || 'ohne Element'}</span></div>`, setN = i => (S.frei.set2 ? `Set ${i + 1}` : 'Dein Set');
    const d = b && a.dps > 0 ? (b.dps / a.dps - 1) * 100 : 0, w = b || a, v = !it && pup.vor && pup.vor.set !== S.set ? pup.vor : null, pz = x => (x ? `${z(x * 100)} %` : '–'), T = Object.keys(PTEIL).filter(k => Math.max(a.teile[k] || 0, w.teile[k] || 0) >= .005);
    const oben = it ? `<h2>${E.SLOT_NAME[pup.platz]}</h2><div class="pfs">${feld('Angelegt', a, s)}${b ? feld('Mit neuem Teil', b, n) : ''}</div><p class="pd">${!b ? 'Dafür brauchst du zuerst eine Waffe für eine Hand.' : !a.dps && b.dps ? 'Ohne das neue Teil machst du keinen Schaden.' : Math.abs(d) < .5 ? 'Kein spürbarer Unterschied' : `<strong class="${d > 0 ? 'ok' : 'bad'}">${d > 0 ? '+' : '−'}${z(Math.abs(d), 1)} %</strong> Schaden mit dem neuen Teil`}</p>`
      : `<div class="pfs">${feld(setN(S.set), a, s)}${v ? feld(`Zuvor ${setN(v.set)}`, v, v.s) : `<div class="pf bild">${ic('puppe', 'var(--gold)', 76)}</div>`}</div>`;
    return `<div class="kopf" style="background:#2f3a26"><div class="zw"><h1>Trainingspuppe</h1>${it ? '' : '<button type="button" class="lk nb" data-a="puppezu">Zurück</button>'}</div><p>Gemessen in ${E.PUPPE.n} schnellen Kämpfen.</p></div><div class="mitte eng rollt pup">${oben}<h2>Woher er kommt</h2><div class="pts">${b ? '<div class="pt mu"><span></span><i class="leer0"></i><b>Jetzt</b><b>Neu</b></div>' : ''}${T.map(k => `<div class="pt"><span>${PTEIL[k]}</span><i><i style="width:${(w.teile[k] || 0) * 100}%;background:${EF[k] || 'var(--gold)'}"></i></i>${b ? `<b class="mu">${pz(a.teile[k])}</b>` : ''}<b>${pz(w.teile[k])}</b></div>`).join('')}</div>
<p class="mu">Leben, Verteidigung, Heilung und Schilde zählen hier nicht mit. Gegen Bosse muss außerdem dein Element passen.${S.segen && S.segen.n > 0 ? ' Dein Segen ist eingerechnet.' : ''}</p></div>${it ? `<div class="fuss">${btn('puppezu', 'Zurück zum Vergleich', 'h breit')}</div>${pup.von === 'platz' ? nav() : unterzeile()}` : `${S.frei.set2 ? `<div class="setfuss">${setSeg()}</div>` : ''}${nav()}`}`;
  }
  // ---- Lootfilter ----
  const LFR = ['Nichts', 'Gewöhnlich', 'Selten', 'Episch'], LFE = [...E.ELKEYS, 'ohne'];
  const lfKurz = () => { const F = S.lf, L = [F.r >= 0 ? `bis ${LFR[F.r + 1]}` : '', E.lfMacht(S) && F.m >= 0 ? `Macht unter ${setMacht(S.gear) - F.m}` : '', E.lfElement(S) && F.el ? (w => w.length > 2 ? `${w.length} Elemente` : w.map(k => (k === 'ohne' ? 'ohne Element' : E.ELEMENTE[k])).join(', '))(LFE.filter(k => !F.el.includes(k))) : ''].filter(Boolean); return L.length ? L.join(', ') : 'ausgeschaltet'; };
  function vLootfilter() {
    const F = S.lf, seg = (a, L, an) => `<div class="seg ${a}">${L.map(([v, t]) => `<button type="button" class="${an === v ? 'an' : ''}" ${a === 'lfr' && v >= 0 ? `style="border-color:var(--r${v})"` : ''} data-a="${a}:${v}" aria-pressed="${an === v}">${t}</button>`).join('')}</div>`, zu = (n, t) => `<div class="hs mu">${ic('lock', 'currentColor', 20)}<span><strong>${t}</strong><small>Nach dem ${n}. Endboss</small></span></div>`, mein = setMacht(S.gear);
    return `<div class="kopf" style="background:#3a2320"><div class="zw"><h1>Lootfilter</h1><button type="button" class="lk" data-a="v:schmiede">Fertig</button></div><p>Was zutrifft, wird nach dem Kampf sofort zu Splittern.</p></div><div class="mitte rollt lf"><h2>Seltenheit</h2><p class="mu">Zerlegt alles bis zu dieser Stufe.</p>${seg('lfr', LFR.map((t, i) => [i - 1, t]), F.r)}
${E.lfMacht(S) ? `<h2>Mindestmacht</h2><p class="mu">${F.m < 0 ? `Dein Set hat Macht ${mein}. Wie weit darf ein Teil darunter liegen?` : `Dein Set hat Macht ${mein}. Zerlegt alles unter <strong class="gold">${Math.max(0, mein - F.m)}</strong>.`}</p>${seg('lfm', E.LF.stufen.map(v => [v, v < 0 ? 'Aus' : v ? '−' + v : '0']), F.m)}` : zu(E.LF.macht, 'Mindestmacht')}
${E.lfElement(S) ? `<h2>Elemente</h2><p class="mu">Tippe an, was zerlegt werden soll.</p><div class="lfe">${LFE.map(k => { const an = !F.el || F.el.includes(k); return `<button type="button" class="b ${an ? '' : 'elweg'}" data-a="lfe:${k}" aria-pressed="${!an}" aria-label="${k === 'ohne' ? 'Ohne Element' : E.ELEMENTE[k]} ${an ? 'behalten' : 'zerlegen'}">${k === 'ohne' ? '' : ic(k, an ? EF[k] : 'currentColor', 18)}<span>${k === 'ohne' ? 'Ohne' : E.ELEMENTE[k]}</span></button>`; }).join('')}</div>` : zu(E.LF.element, 'Elemente')}
<p class="mu">Immer sicher sind Beute von Bossen, legendäre Teile, Artefakte, Meisterwerte, Teile mit Schloss und alles, was dein angelegtes Set verbessert.</p></div>${nav()}`;
  }
  function vSchmiede() {
    const wahlUm = E.umOffen(S) ? `<div class="seg">${['Verstärken', 'Umschmieden', S.rez.length ? 'Rezepte' : '', E.hartOffen(S) ? 'Härten' : ''].map((t, i) => (!t ? '' : `<button type="button" class="${+um.an === i ? 'an' : ''}" data-a="schmart:${i}">${t}</button>`)).join('')}</div>` : '';
    if (wahlUm && +um.an === 2 && S.rez.length) return vRezepte(wahlUm);
    if (wahlUm && +um.an === 3 && E.hartOffen(S)) return `${schmKopf()}<div class="mitte eng">${wahlUm}<p class="mu">Mach einen Wert zum Meisterwert, je Teil einmal. Kostet ${menge('kern', E.HART.kerne)}</p><div class="amboss">${E.SLOTS.filter(s => S.gear[s]).map(s => { const i = S.items[S.gear[s]]; return `<button type="button" class="zeile" data-a="hartteil:${i.id}">${ic(E.art(i).i, RC[i.r], 28)}<span><strong>${E.SLOT_NAME[s].replace(/ \d/, '')} ${E.macht(i)}</strong><small class="${i.hart ? 'gold' : ''}">${i.hart ? 'gehärtet' : E.stern(i) ? 'hat einen Meisterwert' : `${i.at.length} ${i.at.length === 1 ? 'Wert' : 'Werte'}`}</small></span></button>`; }).join('')}</div><p class="mu">Teile aus dem Lager legst du dafür zuerst an.</p></div>${nav()}`;
    if (wahlUm && um.an) return `${schmKopf()}<div class="mitte eng">${wahlUm}<p class="mu">Wähle ein Teil. Einer seiner Werte weicht einem anderen.</p><div class="amboss">${E.SLOTS.filter(s => S.gear[s]).map(s => { const i = S.items[S.gear[s]]; return `<button type="button" class="zeile" data-a="umteil:${i.id}">${ic(E.art(i).i, RC[i.r], 28)}<span><strong>${E.SLOT_NAME[s].replace(/ \d/, '')} ${E.macht(i)}</strong><small class="${i.um && i.um.da ? 'gold' : ''}">${i.um && i.um.da ? 'wartet auf dich' : `${i.at.length} ${i.at.length === 1 ? 'Wert' : 'Werte'}`}</small></span><b class="gold">${i.um && i.um.da ? '' : menge('spl', E.umKosten(i))}</b></button>`; }).join('')}</div><p class="mu">Teile aus dem Lager legst du dafür zuerst an.</p></div>${nav()}`;
    return `${schmKopf('Verstärken hebt die Macht um 2 und damit alle Werte, höchstens fünfmal.')}<div class="mitte eng">${wahlUm}<div class="amboss">${E.SLOTS.filter(s => S.gear[s]).map(s => {
      const i = S.items[S.gear[s]], c = E.kosten(i); let info = 'voll verstärkt';
      if (c != null) { const a = E.itemStats(i), b = E.itemStats({ ...i, up: i.up + 1 }); info = b.dps - a.dps > .04 ? '+' + z(b.dps - a.dps, 1) + ' Schaden' : b.hp - a.hp > .4 ? '+' + z(b.hp - a.hp) + ' Leben' : '+' + z(b.arm - a.arm, 1) + ' Verteid.'; }
      return `<button type="button" class="zeile" data-a="hoch:${i.id}" ${c == null || S.spl < c ? 'disabled' : ''}>${ic(E.art(i).i, RC[i.r], 28)}<span><strong>${E.SLOT_NAME[s].replace(/ \d/, '')} ${E.macht(i)}</strong><small>${info}</small></span><b class="gold">${c == null ? '' : menge('spl', c)}</b></button>`;
    }).join('')}</div>${aufr() ? '' : '<p class="mu">Splitter bekommst du, wenn du Beute zerlegst.</p>'}${S.frei.filter ? `<button type="button" class="zeile lfz" data-a="v:lootfilter">${ic('filter', 'var(--gold)', 26)}<span><strong>Lootfilter</strong><small>${lfKurz()}</small></span><b class="mu">›</b></button>` : ''}</div>${aufr() ? `<div class="fuss">${aufr()}</div>` : ''}${nav()}`;
  }
  // Rezepte: Vorräte oben, darunter alle bekannten Rezepte, was fertig ist zuerst
  // Alle Vorräte oben in der Schmiede, in jedem Reiter gleich. Vor dem ersten Fund von Essenz oder Kernen reichen die Splitter.
  const zeigtEss = () => S.siege.length > 0 || S.kern > 0 || E.ELKEYS.some(k => S.ess[k] > 0);
  const kurzZahl = n => (n > 9999 ? `${Math.floor(n / 1000)}k` : n);
  const vorratKnopf = (k, n, g) => `<button type="button" class="${n ? '' : 'null'}" data-a="vorrat:${k}" aria-label="${n} ${wn(k, n)}">${wz(k, g)}<b>${kurzZahl(n)}</b></button>`;
  const schmKopf = (text = '') => `<div class="kopf schmk" style="background:#3a2320"><div class="zw"><h1>Schmiede</h1><span class="vk2">${vorratKnopf('spl', S.spl, 24)}${zeigtEss() ? vorratKnopf('kern', S.kern, 24) : ''}</span></div>${zeigtEss() ? `<div class="vorrat">${E.ELKEYS.map(k => vorratKnopf(k, S.ess[k], 24)).join('')}</div>` : text ? `<p>${text}</p>` : ''}</div>`;
  function vRezepte(tabs) {
    const Z = E.REZEPT, anteil = k => Math.min(1, S.ess[E.LEG[k].el] / Z.essenz) + Math.min(1, S.kern / Z.kerne), L = [...S.rez].sort((a, b) => anteil(b) - anteil(a) || E.ELKEYS.indexOf(E.LEG[a].el) - E.ELKEYS.indexOf(E.LEG[b].el)), B = E.rezeptMacht(S), D = E.LEG[rezept], offen = E.LEGKEYS.filter(k => !S.rez.includes(k)).length;
    const zahl = (i, h, n) => `<span class="${h >= n ? 'ok' : ''}">${wz(i, 21)}<b>${Math.min(h, 999)}</b> von ${n}</span>`;
    const reihe = k => { const q = E.LEG[k], an = rezept === k, it = { leg: k, s: q.s, a: q.a, r: 3, L: B.max, up: 0, q: 1, lq: 1, at: [] }; return `<button type="button" class="zeile rez ${an ? 'an' : ''}" data-a="rezept:${k}" aria-pressed="${an}">${kachel(it, 44)}<span><strong class="r3">${q.n}</strong><small>${E.SLOT_NAME[q.s === 'ring' ? 'ring1' : q.s].replace(/ \d/, '')}</small>${an ? kraft(it, 'kl') : ''}<span class="zut">${zahl(q.el, S.ess[q.el], Z.essenz)}${zahl('kern', S.kern, Z.kerne)}</span></span></button>`; };
    const fehlt = D && [S.ess[D.el] < Z.essenz ? preis(D.el, Z.essenz - S.ess[D.el]) : '', S.kern < Z.kerne ? preis('kern', Z.kerne - S.kern) : ''].filter(Boolean).join(' ');
    return `${schmKopf()}<div class="mitte eng rollt">${tabs}${L.map(reihe).join('')}<p class="mu">${offen ? `${offen} ${offen === 1 ? 'Rezept fehlt' : 'Rezepte fehlen'} dir noch. Auf jeder Elementinsel liegt eines versteckt, die anderen findest du in Rifts.` : 'Du kennst alle Rezepte.'} Essenz geben die Gegner der passenden Insel, stärkere geben mehr. Riftkerne geben die Wächter der Rifts.</p></div><div class="fuss">${btn('herstellen', !D ? 'Wähle ein Rezept' : fehlt ? `Herstellen<small>Noch ${fehlt}</small>` : `Herstellen<small>Macht ${B.min} bis ${B.max}, Werte zufällig</small>`, 'h breit', !D || fehlt ? 'disabled' : '')}</div>${nav()}`;
  }
  // Härten: eine Stelle wählen, sie wird zum Meisterwert
  function vHart() {
    const it = S.items[um.id]; if (!it) { V = 'schmiede'; return vSchmiede(); }
    const w = (k, v) => z(E.attrWert(it, k, v), k === 'reg' || k === 'dor' ? 1 : 0), n = it.hart ? null : um.i, geht = E.kannHaerten(S, it, n), fehlt = E.HART.kerne - S.kern;
    return `<div class="kopf" style="background:#3a2320"><div class="zw"><h1>Härten</h1><strong class="kerne">${wz('kern', 22)} ${S.kern}</strong></div></div><div class="mitte eng"><div class="teil">${kachel(it, 52)}<span><strong class="r${it.r}" style="font-size:20px">${E.name(it)}</strong><br>${unter(it)}</span></div><h2>${it.hart ? 'Dieses Teil ist gehärtet' : 'Welcher Wert soll es sein?'}</h2>${it.at.map((x, i) => `<button type="button" class="zeile umz ${n === i ? 'an' : ''}" data-a="hartstelle:${i}" aria-pressed="${n === i}" ${it.hart || x[2] ? 'disabled' : ''}><span><strong>${el(E.ATTR[x[0]].n)}${x[2] ? '<em class="stern">★</em>' : ''}</strong><small>${x[2] ? 'Schon ein Meisterwert' : `Jetzt ${w(x[0], x[1])}`}</small></span><b class="${x[2] ? 'gold' : 'ok'}">${x[2] ? w(x[0], x[1]) : it.hart ? w(x[0], x[1]) : w(x[0], E.hartWert(x[0]))}</b></button>`).join('')}${kraft(it)}<p class="mu">${it.um && it.um.da ? 'Schließe zuerst das Umschmieden ab.' : it.hart ? 'Jedes Teil lässt sich nur einmal härten.' : 'Die grüne Zahl ist der Wert nach dem Härten. Diese Stelle lässt sich danach nicht mehr umschmieden.'}</p></div><div class="fuss lauf">${btn('v:schmiede', 'Zurück', 'kl')}${it.hart ? '' : btn('haerten', `Härten<small>${fehlt > 0 ? `Noch ${preis('kern', fehlt)}` : preis('kern', E.HART.kerne)}</small>`, 'h', geht ? '' : 'disabled')}</div>${nav()}`;
  }
  // Umschmieden: erst die Stelle wählen, dann zwischen dem alten Wert und zwei neuen
  function vUm() {
    const it = S.items[um.id]; if (!it) { V = 'schmiede'; return vSchmiede(); }
    const U = it.um, da = U && U.da, w = (k, v) => z(E.attrWert(it, k, v), k === 'reg' || k === 'dor' ? 1 : 0), kopf = `<div class="kopf" style="background:#3a2320"><div class="zw"><h1>Umschmieden</h1><strong class="gold vorr">${wz('spl', 22)} ${S.spl} Splitter</strong></div></div><div class="mitte eng"><div class="teil">${kachel(it, 52)}<span><strong class="r${it.r}" style="font-size:20px">${E.name(it)}</strong><br>${unter(it)}</span></div>`;
    const reihe = (a, an, k, v, s2, info, x = '') => `<button type="button" class="zeile umz ${an ? 'an' : ''}" data-a="${a}" aria-pressed="${an}" ${x}><span><strong>${el(E.ATTR[k].n)}${s2 ? '<em class="stern">★</em>' : ''}</strong><small>${info}</small></span><b class="${s2 ? 'gold' : ''}">${w(k, v)}</b></button>`, spanne = k => `${E.schutzwert(k) ? 'Schutzwert' : 'Angriffswert'}, möglich sind ${w(k, E.ATTR[k].a)} bis ${w(k, E.ATTR[k].b)}`;
    if (da) {
      const s = E.stats(S), wirkt = n => { if (!n) return 'So ist es jetzt'; const alt = it.at[U.i]; it.at[U.i] = n; const t = E.stats(S); it.at[U.i] = alt; const d = [['Schaden', t.show - s.show, 1], ['Leben', t.hp - s.hp, 0], ['Verteidigung', t.arm - s.arm, 0]].filter(([, v, d]) => Math.abs(v) >= (d ? .05 : .5)).map(([n, v, d]) => `<span class="${v > 0 ? 'ok' : 'bad'} nb">${v > 0 ? '+' : '−'}${z(Math.abs(v), d)} ${n}</span>`); if (Math.abs(t.reg - s.reg) >= .05) d.push(`<span class="${t.reg > s.reg ? 'ok' : 'bad'} nb">${t.reg > s.reg ? '+' : '−'}${z(Math.abs(t.reg - s.reg), 1)} Leben pro Sekunde</span>`); if (Math.abs(t.sch - s.sch) >= .5) d.push(`<span class="${t.sch > s.sch ? 'ok' : 'bad'} nb">${t.sch > s.sch ? '+' : '−'}${z(Math.abs(t.sch - s.sch))} Schild</span>`); if (t.el !== s.el) d.push(`<span class="gold nb">Element: ${t.el ? E.ELEMENTE[t.el] : 'Physisch'}</span>`); return d.join(', ') || 'Ändert Schaden und Leben nicht'; };
      return `${kopf}<h2>Welcher ${E.schutzwert(it.at[U.i][0]) ? 'Schutzwert' : 'Angriffswert'} soll bleiben?</h2>${[it.at[U.i], ...da].map((x, n) => reihe('umwert:' + n, um.w === n, x[0], x[1], x[2], (n ? '' : 'Alter Wert. ') + wirkt(n ? x : null))).join('')}</div><div class="fuss">${btn('umnehmen', um.w == null ? 'Wähle einen Wert' : um.w ? 'Neuen Wert nehmen' : 'Alten Wert behalten', 'h breit', um.w == null ? 'disabled' : '')}</div>${nav()}`;
    }
    const c = E.umKosten(it), i = U ? U.i : um.i;
    return `${kopf}<h2>${U ? 'Diese Stelle ist offen' : 'Welcher Wert soll weg?'}</h2>${it.at.map((x, n) => reihe('umstelle:' + n, i === n, x[0], x[1], x[2], spanne(x[0]), (U && n !== U.i) || it.hart === n + 1 ? 'disabled' : '')).join('')}${kraft(it)}<p class="mu">${U ? 'Nur diese Stelle kannst du an diesem Teil neu schmieden, dafür so oft du willst.' : 'Ein Angriffswert wird wieder ein Angriffswert, ein Schutzwert wieder ein Schutzwert. Danach lässt sich an diesem Teil nur noch diese Stelle neu schmieden.'}</p></div><div class="fuss lauf">${btn('v:schmiede', 'Zurück', 'kl')}${btn('umschmieden', `Umschmieden<small>${preis('spl', c)}</small>`, 'h', i == null || S.spl < c || it.hart === i + 1 ? 'disabled' : '')}</div>${nav()}`;
  }
  const SG = E.SEGEN, SEGEN = { // Text, Symbol, Farbe
    schaden: ['20 % mehr Schaden', 'schwert'], leben: ['20 % mehr Leben', 'brust'], krit: [`+${SG.krit} % Krit-Chance`, 'krit'], multi: [`+${SG.multi} % Krit-Multiplikator`, 'krit'], tempo: [`+${SG.tempo} % Angriffstempo`, 'tempo'], reg: [`Heilt ${z(SG.reg * 100, 1)} % Leben je Sekunde`, 'herz'], schild: [`Schutzschild so groß wie ${SG.schild * 100} % deines Lebens`, 'neben'], effekt: ['Dein Element-Effekt wirkt 2,5-mal so stark', 'tausch'],
    glueck: ['Doppelt so oft gute Beute', 'ring'], essenz: ['Doppelte Essenz je Sieg', 'trank'], erfahrung: ['Doppelte Erfahrung je Sieg', 'stern'], splitter: ['Doppelte Splitter beim Zerlegen', 'schmiede'] };
  const WAFFEN = [['stab', 'blitz', 'Donnerstab', 'schlägt hart', 'Wasserinsel'], ['schwert', 'blutung', 'Blutschwert', 'ausgewogen', 'Lichtinsel'], ['dolch', 'schatten', 'Nachtdolch', 'schlägt schnell', 'Blitzinsel']];
  // Kleine Kachel rechts in einer Auswahl: was du auf diesem Platz gerade trägst
  const traegt = i => { const a = alsProbe({ ...i, id: -1 }, () => S.items[S.gear[E.zielplatz(S, i)]]), e = a && E.element(E.itemStats(a)); return `<span class="trg ${a ? '' : 'nix'}"><small>${a ? 'Du trägst' : 'Platz leer'}</small>${a ? kachel(a, 40) : `<div class="ik" style="width:40px;height:40px">${ic(E.art(i).i, 'currentColor', 26)}</div>`}<b>${a ? E.macht(a) : ''}${e ? ic(e, EF[e], 18) : ''}</b></span>`; };
  function vWahl() {
    const w = S.wahl; if (!w) { V = 'karte'; return vKarte(); }
    if (w.art === 'schrein') { const k = (w.k ||= E.segenZiehen(S)), [n, i] = SEGEN[k]; return `<div class="kopf" style="background:#4a2c66"><h1>Ein alter Schrein</h1><p>Er schenkt dir einen Segen.</p></div><div class="mitte erschein" style="align-items:center;justify-content:center;text-align:center;gap:16px">${ic(i, 'var(--gold)', 110)}<h2 style="font-size:28px">${n}</h2><p class="mu" style="font-size:18px">Gilt für deine nächsten ${SG.n} Kämpfe.</p></div><div class="fuss">${btn('segen', 'Weiter', 'h breit')}</div>`; }
    if (w.art === 'wunsch' && !w.da) return vWunsch();
    if (w.art !== 'waffe') return `<div class="kopf" style="background:#4a3a18"><h1>${w.da ? 'Dein Wunsch ist erfüllt' : 'Ein Schatz'}</h1><p>${w.da ? 'Der Schrein hat dir ein Teil gebracht. Tippe zum Vergleichen.' : 'Drei Teile, eines darfst du behalten. Tippe zum Vergleichen.'}</p></div><div class="mitte ${w.da ? 'eins' : ''}">${w.items.map((i, n) => `<button type="button" class="zeile rf f${i.r}" style="min-height:104px" data-a="probe:${n}">${kachel(i, 52)}<span><strong class="r${i.r}" style="font-size:20px">${E.name(i)}</strong><small>${unter(i)}</small><span style="font-size:15px">${kurz(i)}</span>${kraft(i, 'kl')}</span>${traegt(i)}</button>`).join('')}</div>`;
    return `<div class="kopf" style="background:#4a2c66"><strong>Startinsel geschafft</strong><h1>Der vergessene König ist gefallen</h1></div><div class="mitte"><p style="font-size:19px">Nimm eine Waffe mit. Deine höchste Meisterschaft bestimmt dein Element. Die Bosse jeder Insel fallen nur mit einem bestimmten Element.</p>${WAFFEN.map(([i, c, n, a, o], k) => `<button type="button" class="zeile" style="min-height:96px" data-a="probe:${k}">${ic(i, EF[c], 46)}<span><strong class="r2" style="font-size:21px">${n}</strong><small>${(w => `${unter(w)}, ${a}<br>${z(E.itemStats(w)[c])} ${el(E.ATTR[c].n)}`)(E.koenigswaffe(k))}</small>Bricht die Bosse der <strong>${o}</strong></span>${traegt(E.koenigswaffe(k))}</button>`).join('')}</div>`;
  }
  function vWunsch() {
    if (!E.HIER || !S.done.includes(E.wunschfeld().id)) { V = 'karte'; return vKarte(); }
    const w = E.wunsch(S), e = E.brauchVon(E.HIER);
    return `<div class="kopf" style="background:#1f4a4a"><h1>Wunschschrein</h1><p>Wofür brauchst du ein Teil? ${w && w.n < E.WUNSCH.siege ? `Noch ${w.n} ${w.n === 1 ? 'Sieg' : 'Siege'} auf dieser Insel, dann ist es da` : `Nach ${E.WUNSCH.siege} Siegen auf dieser Insel ist es da`}: mindestens episch, manchmal legendär, mit <strong style="color:${EF[e]}">${E.ELEMENTE[e]}</strong> gegen die Bosse hier.</p></div><div class="mitte eng"><div class="amboss">${E.WUNSCHPLATZ.map(s => { const g = (s === 'ring' ? ['ring1', 'ring2'] : [s]).map(x => S.items[S.gear[x]]), i = g[0]; return `<button type="button" class="zeile ${w && w.s === s ? 'an' : ''}" data-a="wunsch:${s}">${ic(i ? E.art(i).i : E.ARTEN[s][0].i, i ? RC[i.r] : '#8a8096', 28)}<span><strong>${E.SLOT_NAME[s]}</strong><small>${g.some(Boolean) ? `Macht ${g.map(i => (i ? E.macht(i) : 'leer')).join(' und ')}` : s === 'neben' && E.beidhaendig(S, S.gear) ? 'belegt' : 'leer'}</small></span></button>`; }).join('')}</div></div><div class="fuss">${btn('v:karte', w ? 'Zurück' : 'Später wünschen', 'breit')}</div>`;
  }
  const KREIS = ['feuer', 'pflanze', 'gift', 'blutung', 'heilig', 'schatten', 'blitz', 'wasser'];
  // Die Inseln liegen im Kreis, seitlich etwas weiter auseinander, damit die Seewege dazwischen Platz haben
  const LAGE = [[195, 44], [305, 86], [339, 190], [305, 294], [195, 336], [85, 294], [51, 190], [85, 86]];
  // Stufe, auf der eine Insel beginnt: eroberte wachsen mit
  const inselStufe = k => (S.siege.includes(k) ? E.inselBase(S, k) : S.inseln[k] ? S.inseln[k].base : 10 * S.siege.length);
  const schuppe = (c, g) => `<svg aria-hidden="true" width="${g}" height="${g}" viewBox="-13 -28 26 30"><path d="M0-26q11 4 11 13 0 9-11 15-11-6-11-15 0-9 11-13z" fill="${c}"/><path d="M0-26q11 4 11 13 0 9-11 15z" fill="#000" opacity=".25"/></svg>`;
  function vWelt() {
    const alle = KREIS.every(k => S.siege.includes(k)), I = E.INSEL[E.elVon(welt)], R2 = alle && runde ? '2' : '', dr = E.istDrache(welt), da = S.inseln[welt], hier = S.insel === welt, fertig = S.siege.includes(welt);
    const txt = (x, y, t, g, c) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${g}" font-weight="800" fill="${c}" stroke="#0d0a10" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
    // Das Boot zeigt, wo du bist. Es liegt auf der Seite zur Mitte, dort verdeckt es keinen Seeweg.
    const anlegen = (x, y) => { const L = Math.hypot(195 - x, 186 - y), q = Math.abs(195 - x) / L; return [x + (195 - x) / L * 58, y + (186 - y) / L * (56 - 8 * q) + 10]; };
    const boot = (x, y) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="boot"><path d="M-10 3h20q-2 7-6 7h-8q-4 0-6-7z" fill="#8a5a34" stroke="#120d17"/><path d="M0 2v-19" stroke="#120d17" stroke-width="2"/><path d="M1-17q12 7 10 17H1z" fill="#ffd27a" stroke="#120d17"/><path d="M-1-13q-7 6-8 13h8z" fill="#e0a94a" stroke="#120d17"/></g></g>`;
    // Seeweg von einer Insel zur nächsten, sichtbar nur zwischen den beiden Rändern
    const frei = (x, y) => Math.abs(x) > 45 || y < -42 || y > 36;
    const weg = (k, i) => { const [x, y] = LAGE[i], [u, v] = LAGE[(i + 1) % 8]; let p = 0, q = 1; while (p < .5 && !frei((u - x) * p, (v - y) * p)) p += .01; while (q > .5 && !frei((u - x) * (q - 1), (v - y) * (q - 1))) q -= .01; const a = [x + (u - x) * p, y + (v - y) * p], b = [x + (u - x) * q, y + (v - y) * q], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.atan2(v - y, u - x) * 180 / Math.PI, d = `M${-L} 0H-3M-9-6L0 0l-9 6`; return `<g transform="translate(${b[0].toFixed(1)} ${b[1].toFixed(1)}) rotate(${w.toFixed(1)})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#0d0a10" stroke-width="6.500" opacity=".55"/><path d="${d}" stroke="${EF[k]}" stroke-width="3"/></g>`; };
    let h = '';
    const dunk = (c, f) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(c.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
    // Jede Insel besteht aus denselben Blöcken wie die Inselkarten: hell = noch offen, dunkel mit Fahne = erobert
    const FORM = { start: [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [-1, 1]], feuer: [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [0, 1]], pflanze: [[0, 0], [1, 0], [-1, 0], [0, -1], [-1, 1], [0, 1]], gift: [[0, 0], [1, 0], [-1, 0], [1, -1], [-1, 1], [0, 1]], blutung: [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1]], heilig: [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, 1]], schatten: [[0, 0], [1, 0], [-1, 0], [0, -1], [-1, 1], [0, 1]], blitz: [[0, 0], [1, 0], [-1, 0], [1, -1], [0, 1], [-1, 1]], wasser: [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, 1]] };
    const insel = (k, x, y, r, f, an, dinge, hoch = 9) => { const T = FORM[k].map(([q, z]) => [x + (q + z / 2) * r * 1.732, y + z * r * 1.5 * .6, q, z]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), hx = (X, Y, R, d = 0) => [0, 1, 2, 3, 4, 5].map(n => `${(X + R * Math.sin(Math.PI / 3 * n)).toFixed(1)},${(Y + d - R * Math.cos(Math.PI / 3 * n) * .6).toFixed(1)}`);
      return `<g fill="${R2 ? '#ff6a3a' : '#9fe0ee'}" opacity=".16">${T.map(([X, Y]) => `<polygon points="${hx(X, Y, r + 6, hoch - 1).join(' ')}"/>`).join('')}</g>${an ? `<g fill="#fff">${T.map(([X, Y]) => `<polygon points="${hx(X, Y, r + 2.600).join(' ')}"/><polygon points="${hx(X, Y, r + 2.600, hoch).join(' ')}"/>`).join('')}</g>` : ''}${T.map(([X, Y, q, z]) => { const a = hx(X, Y, r - .6), b = hx(X, Y, r - .6, hoch), F = dunk(f, 1 + ((q * 3 + z * 5 + 20) % 3 - 1) * .05); return `<polygon points="${[...a.slice(2, 5), ...b.slice(2, 5).reverse()].join(' ')}" fill="${dunk(f, .46)}"/><polygon points="${[...a.slice(3, 5), ...b.slice(3, 5).reverse()].join(' ')}" fill="${dunk(f, .64)}"/><polygon points="${a.join(' ')}" fill="${F}" stroke="${dunk(f, .8)}" stroke-width=".8"/><polyline points="${[a[4], a[5], a[0], a[1]].join(' ')}" fill="none" stroke="#fff" stroke-width="1" opacity=".25"/>${dinge(q, z) ? `<g transform="translate(${X.toFixed(1)} ${(Y + 3).toFixed(1)})">${dinge(q, z)}</g>` : ''}`; }).join('')}`; };
    const gr = (s, m) => `<g transform="scale(${s})"><ellipse cx="2" cy="1" rx="13" ry="4" fill="#000" opacity=".22"/>${m}</g>`;
    h = KREIS.map(weg).join('');
    KREIS.map((k, i) => [k, ...LAGE[i]]).sort((a, b) => a[2] - b[2]).forEach(([k, x, y]) => { const kk = k + R2, an = welt === kk, d = S.siege.includes(kk), P = PAL[k];
      const ding = (q, z) => R2 ? (q || z ? '' : d ? gr(.9, `<path d="M0-26q11 4 11 13 0 9-11 15-11-6-11-15 0-9 11-13z" fill="${EF[k]}"/><path d="M0-26q11 4 11 13 0 9-11 15z" fill="#000" opacity=".25"/>`) : `<g transform="translate(-22 -38) scale(.118)" stroke="#120d17" stroke-width="10" stroke-linejoin="round">${drache(P[2], P[3], P[4])}</g>`)
        : !q && !z ? (d ? gr(.95, '<path d="M0 0v-21" stroke="#2a2018" stroke-width="2" stroke-linecap="round"/><path d="M1-21l13 4.500-13 4.500z" fill="#b9e08a"/>') : gr(.72, AUFBAU.burg())) : (q === -1 && !z) || (q === 1 && !z) ? gr(.72, ZIERDE[k]) : '';
      h += `<g data-a="insel:${kk}" role="button" aria-label="${inselN(kk)}${d ? ', erobert' : ''}">${insel(k, x, y - 8, 15, R2 ? (d ? '#3a2e38' : '#4a3540') : d ? LAND[k][2] : LAND[k][1], an, ding)}${txt(x, y + 30, E.ELEMENTE[k], 13.5, an ? '#fff' : EF[k])}${S.insel === kk ? boot(...anlegen(x, y)) : ''}</g>`; });
    if (R2) h += `<g ${E.urOffen(S) ? 'data-a="v:ur" role="button"' : ''} aria-label="Urdrache">${insel('start', 195, 190, 23, '#4a3a2c', false, (q, z) => q || z ? '' : `<g transform="translate(-36 -66) scale(.19)" stroke="#120d17" stroke-width="8" stroke-linejoin="round" opacity="${E.urOffen(S) ? 1 : .6}">${drache('#ffd27a', '#c8963a', '#7a5a20')}</g>`, 13)}${txt(195, 226, 'Urdrache', 15, '#fff')}${txt(195, 242, `${E.schuppen(S)} von 8`, 13, '#ffd27a')}</g>`;
    else h += `<g data-a="insel:start" role="button" aria-label="Startinsel">${insel('start', 195, 180, 19, '#4d6a4c', welt === 'start', (q, z) => !q && !z ? gr(1, AUFBAU.start()) : (q === -1 && !z) || (q === 1 && z === -1) ? gr(.9, ZIERDE.start) : '', 11)}${txt(195, 228, 'Start', 14.5, '#efe7d8')}${S.insel === 'start' ? boot(128, 210) : ''}</g>`;
    // Alle Beschreibungen liegen unsichtbar übereinander, damit die längste die Höhe bestimmt und die Karte darüber immer gleich groß bleibt
    const text = welt => {
      const I = E.INSEL[E.elVon(welt)], dr = E.istDrache(welt), el1 = E.elVon(welt), br = I && (dr ? I.brauch : E.brauchVon(welt)), fertig = S.siege.includes(welt), L = inselStufe(welt), D = dr && E.DRACHEN[el1];
      const zelle = (n, x) => `<span><small>${n}</small><b>${x}</b></span>`;
      return !I ? `<h2>Startinsel</h2><div class="wzl">${zelle('Stufe', '1–10')}</div>` : `<h2 style="color:${EF[el1]}">${inselN(welt)}</h2><button type="button" class="wzl" data-a="inselinfo" aria-label="Braucht ${E.ELEMENTE[br]}, Stufe ${L + 1} bis ${L + 10}, Beute vor allem ${E.ELEMENTE[br]} und ${E.ELEMENTE[el1]}${dr && !fertig ? `, der Drache gibt eine Schuppe und ${D.teil}` : ''}. Tippen für mehr">${zelle('Braucht', ic(br, EF[br], 24) + (dr && !fertig ? '' : `<em style="color:${EF[br]}">${E.ELEMENTE[br]}</em>`))}${zelle('Stufe', `${L + 1}–${L + 10}`)}${zelle('Beute', ic(br, EF[br], 24) + ic(el1, EF[el1], 20))}${dr && !fertig ? zelle('Drache', schuppe(EF[el1], 22) + kachel({ s: D.s, a: D.a, r: 3 }, 30)) : ''}</button>`;
    };
    const u = `<div class="tafel">${[...KREIS.map(k => k + R2), ...(R2 ? [] : ['start'])].map(k => `<div ${k === welt ? '' : 'aria-hidden="true"'}>${text(k)}</div>`).join('')}</div>`;
    return `<div class="karte-kopf ${R2 ? 'glutmeer' : 'nachtmeer'}"><div class="kopf"><div class="zw"><h1>Weltkarte</h1>${alle ? `<div class="seg wseg">${['Elemente', 'Drachen'].map((n, i) => `<button type="button" class="${runde === i ? 'an' : ''}" data-a="runde:${i}">${n}</button>`).join('')}</div>` : ''}</div>${alle ? '' : '<p class="mu">Die Pfeile zeigen, wo ein Element hilft.</p>'}</div><svg class="karte" viewBox="${R2 ? '4 -16 382 392' : '4 -4 382 380'}" preserveAspectRatio="xMidYMid meet" font-family="Alegreya Sans, sans-serif">${h}</svg></div><div class="unten mitset">${setChip()}${u}</div><div class="fuss">${btn('reise:' + welt, hier ? 'Zur Inselkarte' : da ? 'Weiterreisen' : 'Hinreisen', 'h breit')}</div>${nav()}`;
  }
  // Drei Linien von oben nach unten, darunter Hybrid. Tippen zeigt nur, was ein Punkt bringt, vergeben wird mit dem Knopf.
  let talWahl = null;
  function vTalente() {
    const n = E.punkte(S), weg = E.vergeben(S), K = Object.keys(E.TALENT); let [k, i] = talWahl || (x => [x, Math.min(5, S.tal[x])])([...K].sort((a, b) => (S.tal[b] % 6) - (S.tal[a] % 6))[0]);
    const hy = k === 'hybrid', T = E.TALENT[k], hat = hy ? !!S.tal.hybrid : i < S.tal[k], dran = hy ? !hat && weg >= E.HYBRID.ab : i === S.tal[k];
    const punktT = (x, j, kurz, da, naechst) => `<button type="button" class="tp ${da ? 'da' : naechst ? 'dran' : ''} ${k === x && i === j ? 'an' : ''}" data-a="talwahl:${x}:${j}" aria-pressed="${k === x && i === j}"><i>${da ? '✓' : x === 'hybrid' ? '' : j + 1}</i><span>${kurz}</span></button>`;
    return `<div class="kopf" style="background:#2b2146"><div class="zw"><h1>Talente</h1><strong class="${n ? 'gold' : 'mu'}">${n} ${n === 1 ? 'Punkt' : 'Punkte'} frei</strong></div><p class="xpz"><strong>Level ${E.level(S)}</strong>${xpBalken()}<span class="mu">Nächster Punkt mit Level ${(E.talentpunkte(S) + 1) * E.XP.je}</span></p></div>
<div class="mitte eng baumm"><div class="baum">${K.map(x => `<div class="ast"><strong>${ic(E.TALENT[x].i, 'var(--gold)', 18)}${E.TALENT[x].n}</strong>${E.TALENT[x].k.map((t, j) => punktT(x, j, t, j < S.tal[x], j === S.tal[x])).join('')}</div>`).join('')}</div><div class="hybz">${punktT('hybrid', 0, 'Hybrid', S.tal.hybrid, weg >= E.HYBRID.ab)}</div></div>
<div class="talinfo"><div class="zw"><strong class="gold">${hy ? 'Hybrid' : `${T.n}, Stufe ${i + 1} von 6`}</strong>${weg ? '<button type="button" class="lk nb" data-a="talentweg">Neu verteilen</button>' : ''}</div><p>${hy ? E.HYBRID.t : T.t[i] + '.'}</p>${hat ? '<p class="ok">Schon aktiv</p>' : dran && n ? '' : `<p class="mu">${!dran ? (hy ? `Geht ab ${E.HYBRID.ab} vergebenen Punkten.` : `Zuerst brauchst du Stufe ${i}.`) : 'Gerade ist kein Punkt frei.'}</p>`}</div><div class="fuss">${btn('talent:' + k, 'Punkt vergeben<small>dazu 4 % Schaden und Leben</small>', 'h breit', !hat && dran && n ? '' : 'disabled')}</div>${nav()}`;
  }
  // Nach den Autokämpfen: was passiert ist und was sie gebracht haben
  function vSerie() {
    const s = serie || { siege: 0, teile: [], weg: 0, spl: 0, max: 0, nr: 0 }, da = s.teile.map(i => S.items[i]).filter(Boolean).sort((a, b) => b.r - a.r || E.macht(b) - E.macht(a)), n = E.RAR.map((r, i) => [r.n, da.filter(x => x.r === i).length, i]).reverse().filter(x => x[1]);
    return `<div class="kopf" style="background:#26352a"><h1>Autokämpfe vorbei</h1><p>${s.grund || ''}</p></div><div class="mitte"><div class="zw" style="font-size:20px"><span>Gewonnen</span><strong class="ok">${s.siege} von ${s.nr}</strong></div>${s.ess ? `<div class="zw" style="font-size:20px"><span class="vorr">${wz(E.HIER, 22)} ${E.essenz(E.HIER)}</span><strong>+${s.ess}, du hast ${S.ess[E.HIER]}</strong></div>` : ''}${s.level ? `<div class="zw" style="font-size:20px"><span>Aufgestiegen</span><strong class="gold">Level ${s.level}</strong></div>` : ''}${s.weg ? `<div class="zw" style="font-size:20px"><span>Vom Lootfilter zerlegt</span><strong class="gold">${s.weg}, ${menge('spl', s.spl, 20, null, '+')}</strong></div>` : ''}${n.length ? `<h2>Neu im Lager</h2>${n.map(([t, k, r]) => `<div class="zw" style="font-size:19px"><span class="r${r}">${t}</span><strong>${k}</strong></div>`).join('')}` : '<p class="mu">Nichts Neues im Lager.</p>'}</div><div class="fuss">${btn('v:ausruestung', 'Ausrüstung')}${btn('v:karte', 'Zur Karte', 'h')}</div>${nav()}`;
  }
  // ---- Spielstand sichern und laden ----
  // Der ganze Spielstand als kurzer Text: gepackt und mit Prüfsumme, damit ein unvollständig kopierter Text auffällt
  const PACK = 'RIFTSCALE1:', b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); }, strom = (daten, um) => new Response(new Blob([daten]).stream().pipeThrough(um)).arrayBuffer();
  const packe = async T => PACK + b64(new Uint8Array(await strom(new TextEncoder().encode(JSON.stringify(T)), new CompressionStream('gzip'))));
  const sauber = (k, v) => { if (/[<>"&]/.test(k) || (typeof v === 'string' && /[<>"&]/.test(v))) throw new Error('Zeichen'); return v; }; // ein Spielstand enthält nie HTML
  async function entpacke(text) {
    const roh = text.replace(/\s+/g, ''), i = roh.indexOf(PACK); if (i < 0) throw new Error('fremd');
    const T = JSON.parse(new TextDecoder().decode(await strom(Uint8Array.from(atob(roh.slice(i + PACK.length).match(/^[A-Za-z0-9+/=]*/)[0]), c => c.charCodeAt(0)), new DecompressionStream('gzip'))), sauber);
    if (!T || T.v !== 1 || !T.items || !T.gear) throw new Error('fremd');
    const alt = S; try { E.lade(T); S = T; vAusruestung(); vWerte(); S.frei.karte && vKarte(); } finally { S = alt; E.lade(S); } // passt er wirklich? Danach gilt wieder der eigene.
    return T;
  }
  let stand = {};
  const kurzStand = T => { const n = T.siege.length, m = Object.keys(T.items).length; return `Level ${E.level(T)}, ${n} ${n === 1 ? 'Insel' : 'Inseln'} erobert, ${m} ${m === 1 ? 'Teil' : 'Teile'}`; };
  function vStand() {
    const kopf = `<div class="kopf"><div class="zw"><h1>Spielstand</h1><button type="button" class="lk" data-a="standzu">Fertig</button></div><p class="mu">${nam(wer)}: ${kurzStand(S)}</p><button type="button" class="lk namlk" data-a="name">Name ändern</button></div>`;
    if (stand.neu) return `${kopf}<div class="mitte"><h2>Wirklich ersetzen?</h2><div class="zeile stz"><span><small class="mu">Jetzt bei ${nam(wer)}</small><strong>${kurzStand(S)}</strong></span></div><div class="zeile stz"><span><small class="mu">Aus der Sicherung</small><strong>${kurzStand(stand.neu)}</strong></span></div><p>Der jetzige Stand von ${nam(wer)} geht dabei verloren.</p></div><div class="fuss">${btn('standnein', 'Abbrechen')}${btn('standja', 'Ersetzen', 'h')}</div>${nachStand()}`;
    return `${kopf}<div class="mitte rollt"><h2>Sichern</h2><p>Kopiere den Text und bewahre ihn auf, zum Beispiel in deinen Notizen.</p>${btn('standkopie', stand.text ? 'Text kopieren' : stand.fehlt ? 'Geht in diesem Browser nicht' : 'Einen Moment …', 'h', stand.text ? '' : 'disabled')}<p class="ok" id="standok" role="status">${stand.ok || ''}</p>${stand.hand ? `<textarea id="standaus" readonly rows="3" aria-label="Dein Spielstand als Text">${stand.text}</textarea>` : ''}<h2>Laden</h2><p>Füge hier einen gesicherten Text ein. Er ersetzt den Stand von ${nam(wer)}.</p><textarea id="standein" rows="3" placeholder="Text einfügen" aria-label="Gesicherten Text einfügen" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>${btn('standlesen', 'Weiter')}<p class="bad" id="standweh" role="alert"></p></div>${nachStand()}`;
  }
  const nachStand = () => (self.RIFT_VERSION ? `<p class="mu version">Version ${self.RIFT_VERSION}</p>` : '');
  function frisch() { out = null; slot = ''; probe = null; serie = null; lauf = null; teil = 0; rolle = 0; nullen = true; sicher = false; welt = 'start'; zurueck = ''; talWahl = null; filt = { el: '', r: '', sort: 'macht' }; filtAuf = false; zuletzt = Date.now(); vorher = ''; }
  const ANS = { puppe: vPuppe, lootfilter: vLootfilter, name: vName, intro: vIntro, hilfe: vHilfe, stand: vStand, um: vUm, rift: vRift, riftende: vRiftende, raid: vRaid, ur: vUr, raidende: vRaidende, hart: vHart, serie: vSerie, kampf: vKampf, karte: vKarte, boss: vBoss, bosskampf: vBosskampf, beute: vBeute, vergleich: vVergleich, probe: vProbe, neu: vNeu, platz: vPlatz, werte: vWerte, meister: vMeister, ausruestung: vAusruestung, schmiede: vSchmiede, wahl: vWahl, wunsch: vWunsch, welt: vWelt, talente: vTalente };
  function zeige(halte) { app.classList.remove('nacht'); clearTimeout(selbstUhr); zaehle(); const neuDa = V !== vorher; if (V !== vorher) { vorher = V; seit = Date.now(); } const m = app.querySelector('.mitte'), y = halte && m ? m.scrollTop : 0; const l0 = document.getElementById('liste'); if (l0) rolle = l0.scrollTop; if (nullen) { rolle = 0; nullen = false; } app.innerHTML = ANS[V](); const l1 = document.getElementById('liste'); if (l1) l1.scrollTop = rolle; const n = app.querySelector('.mitte'); if (n) { for (const k of ['dicht', 'dichter', 'dichtest']) if (!n.classList.contains('rollt') && n.scrollHeight > n.clientHeight + 1) n.classList.add(k); n.scrollTop = y; } if (neuDa) schwebe(); if (V === 'beute' && out.auto) selbstUhr = setTimeout(vonSelbst, SELBST); }
  // Hat der Lootfilter die Beute zerlegt, geht es ohne Tippen weiter: nach einem Sieg mit dem nächsten Kampf, sonst zur Karte.
  // Ohne einen einzigen Tipp höchstens so oft wie ein Autokampf, damit das Spiel nicht endlos allein weiterläuft.
  const SELBST = 2000; let selbstUhr = 0, allein = 0;
  function vonSelbst() {
    if (V !== 'beute' || !out.auto || spiel) return; if (document.hidden) { selbstUhr = setTimeout(vonSelbst, SELBST); return; }
    if (out.erobert) return weiter(); if (!out.k.win || ++allein > Math.max(5, E.serie(S))) { allein = 0; return weiter(true); } weiter();
  }
  // Was Kämpfe an Essenzen, Splittern und Kernen gebracht haben, schwebt beim nächsten Besuch der Karte als Pille nach oben
  const FLUSS = ['kampf', 'bosskampf', 'beute', 'vergleich', 'neu', 'serie', 'riftende', 'raidende'];
  let bestand = null, gewinn = {};
  function zaehle() {
    const jetzt = { spl: S.spl || 0, kern: S.kern || 0, ...S.ess }; if (!bestand || bestand.S !== S) { bestand = { S, v: jetzt }; gewinn = {}; return; }
    if (lauf || FLUSS.includes(V) || FLUSS.includes(vorher)) for (const k in jetzt) { const d = jetzt[k] - (bestand.v[k] || 0); if (d > 0) gewinn[k] = (gewinn[k] || 0) + d; }
    bestand.v = jetzt;
  }
  function schwebe() {
    document.querySelector('.schwebt')?.remove(); if (V !== 'karte' && V !== 'welt') return;
    const L = Object.keys(gewinn).sort((a, b) => (a === 'spl') - (b === 'spl')); if (!L.length) return;
    const d = document.createElement('div'); d.className = 'schwebt'; d.setAttribute('role', 'status'); d.innerHTML = L.map(k => menge(k, gewinn[k], 24, null, '+')).join(''); gewinn = {}; document.body.appendChild(d); setTimeout(() => d.remove(), 3400);
  }

  // ---- Kampf abspielen ----
  function starte() {
    if (spiel) return; // Doppeltipp
    if (E.TILE[S.ziel].typ === 'start') return;
    const b = !!E.BOSS[S.ziel]; if (b && (S.done.includes(S.ziel) || !bosse().includes(S.ziel))) return;
    out = E.kaempfe(S, Math.random, !!serie); speichern(); V = b ? 'bosskampf' : 'kampf';
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    spiel = { i: 0, t: 0, v: 1, /* jeder Kampf läuft in echter Zeit, damit das Angriffstempo überall gleich aussieht */ last: performance.now(), b };
    zeige(); if (ruhig && !b) return fertig(); requestAnimationFrame(tick);
  }
  // Ein Rift läuft in einem Stück: Der Ausgang steht fest, die Kämpfe werden nacheinander gezeigt
  function riftZeigen() {
    out = lauf.kaempfe[lauf.i]; const b = !!out.e.boss; V = b ? 'bosskampf' : 'kampf'; spiel = { i: 0, t: 0, v: 1, last: performance.now(), b, rift: 1 }; zeige(); schildBalken(out.sg0 || 0); requestAnimationFrame(tick);
  }
  // Der Schutzschild liegt als heller Streifen über deinem Lebensbalken, daneben steht seine Größe
  // Zeichen im Kampf: was gerade auf dem Gegner liegt und was dir hilft. Dein Element mit Namen, die übrigen nur als Bild.
  const chip = (k, wort, zahl = '', haupt = 0, i = k) => `<span class="zch" id="z_${k}" style="color:${EF[k]};border-color:${EF[k]}" aria-label="${wort} ${zahl}">${ic(i, EF[k], 17)}${haupt ? `<b>${wort}</b>` : ''}${zahl !== '' ? `<b>${zahl}</b>` : ''}</span>`;
  function zeichen(x, t, puls = []) {
    const F = out.s.eff, H = k => istEl(out.s, k), [brand, wunde, n] = x.zu || [-1, -1, 0], g = document.getElementById('zg'), d = document.getElementById('zd');
    const G = [brand >= t && ['feuer', 'Brand'], n > 0 && F.gift > 0 && ['gift', 'Gift', n], wunde >= t && ['blutung', 'Wunde'], F.blitz > 0 && n > 0 && ['blitz', 'Blitz', `${n % 3 || 3}/3`], F.wasser > 0 && ['wasser', 'Gebremst']];
    const D = [F.schatten > 0 && ['schatten', 'Heilung'], F.heilig > 0 ? ['heilig', 'Schild', z(x.sg || 0)] : x.sg >= .5 && ['heilig', 'Schild', z(x.sg), 0, 'neben'], F.pflanze > 0 && ['pflanze', 'Dornen']];
    for (const [e, L] of [[g, G], [d, D]]) { if (!e) continue; const h = L.filter(Boolean).map(([k, w, v, , i]) => chip(k, w, v, H(k), i)).join(''); if (e.alt !== h) { e.alt = h; e.innerHTML = h; } }
    for (const k of puls) spiele(document.getElementById('z_' + k), 'puls');
  }
  function schildBalken(v = 0) { const u = document.getElementById('schild'); if (!u) return; u.style.width = Math.min(100, v / out.s.hp * 100) + '%'; u.textContent = v >= .5 ? z(v) : ''; }
  function tick(j) {
    if (!spiel) return; const p = spiel, L = out.k.log; if (j < p.steh) { p.last = j; return requestAnimationFrame(tick); } const mal = eile ? EILE : 1; // bei einem Krit steht das Bild ganz kurz
    p.t += Math.min(.1, (j - p.last) / 1000) * p.v * mal; p.last = j; let neu = false;
    while (p.i < L.length && L[p.i].t <= p.t) { const x = L[p.i]; neu = true; treffer(x); p.i++; if (x.me && ((x.crit && !x.block && j - (p.steh || -1e9) > 400) || (p.b && !x.eh))) p.steh = j + (p.b && !x.eh ? 200 : 85) / mal; }
    { const x = L[p.i - 1] || { sg: 0 }; zeichen(x, p.t, neu ? [...(x.fx || []).map(f => f[0]), ...(x.blitz > 0 ? ['blitz'] : []), ...(x.me && x.heil > 0 ? ['schatten'] : []), ...(x.stich > 0 ? ['pflanze'] : [])] : []); }
    if (neu) { const l = document.getElementById('log'); if (l) l.innerHTML = logZeilen(L.slice(0, p.i)); }
    if (p.rift) { const v = Math.max(0, out.uhr - p.t), u = document.getElementById('uhr'), w = document.getElementById('zb'); if (u) u.textContent = `Noch ${Math.ceil(v)} Sekunden`; if (w) w.style.width = v / E.RIFT.zeit * 100 + '%'; } else if (p.b) { const u = document.getElementById('uhr'); if (u) u.textContent = `Noch ${Math.max(0, Math.ceil(E.zeit(out.e, out.s) - p.t))} Sekunden`; }
    if (p.t <= out.k.t) schwinge(p);
    if (p.t >= out.k.t + (p.b ? .8 : .45 * p.v)) return fertig();
    if (!p.tod && out.k.win && p.i >= L.length) { p.tod = 1; if (!p.rift || p.b) TON.spiel(p.b ? 'boss' : 'sieg'); for (const i of p.b ? ['fig'] : ['gegner', 'gb']) document.getElementById(i)?.classList.add(p.b ? 'tod' : 'weg'); }
    requestAnimationFrame(tick);
  }
  // Die Zeitpunkte aller Schläge stehen im Kampfprotokoll. Folgen sie zu dicht, bleibt der Balken ruhig statt zu flackern.
  const schlaege = (k, s) => [1, 0].map(m => { const L = [0, ...k.log.filter(x => x.me === m).map(x => x.t)], d = m ? 1 / s.rate : 1.6; return { L, i: 0, d }; });
  function schwinge(p) {
    if (!p.sw) p.sw = schlaege(out.k, out.s);
    p.sw.forEach((w, n) => { const e = document.getElementById(n ? 'sg' : 'sd'); if (!e) return; while (w.i < w.L.length - 1 && w.L[w.i + 1] <= p.t) { w.i++; w.neu = 1; } const a = w.L[w.i], b = w.i + 1 < w.L.length ? w.L[w.i + 1] : a + w.d, dicht = (b - a) / (p.v * (eile ? EILE : 1)) < .16; e.firstElementChild.style.transform = `scaleX(${dicht ? 1 : Math.min(1, Math.max(0, (p.t - a) / Math.max(.01, b - a)))})`; if (w.neu) { w.neu = 0; if (!dicht) spiele(e, 'zack'); } });
  }
  const spiele = (el, k) => { if (!el) return; el.classList.remove(k); void el.getBoundingClientRect(); el.classList.add(k); };
  const wucht = () => Math.min(1, Math.max(0, (2.2 - out.s.rate) / 1.5)); // schwere Waffen klingen dumpfer
  function klang(x) {
    if (x.leg) { if (x.schild || x.heil) TON.spiel('schild', 0, 200); else if (x.gross) TON.spiel('kraft', 0, 120); return; }
    if (x.d == null) return; if (!x.me) return x.d >= .5 && TON.spiel('getroffen'); if (x.block) return x.aus || TON.spiel('platte'); TON.spiel(x.crit ? 'krit' : 'treffer', wucht());
  }
  function treffer(x) {
    klang(x);
    const set = (id, v, m) => { const e = document.getElementById(id); if (!e) return; e.firstElementChild.style.width = Math.max(0, v / m * 100) + '%'; e.lastElementChild.textContent = `${z(v)} von ${z(m)}`; };
    set('bb', x.eh, out.e.hp); set('db', x.hp, out.s.hp); schildBalken(x.sg); const f = document.getElementById('fig')?.firstElementChild, s = document.getElementById('szene');
    const pop = (t, k, l, o, c) => { const n = document.createElement('div'); if (c) n.style.color = c; else if (!k || k === 'k' || k === 'tick') n.style.color = farbe(out.s.el); n.className = 'zahl ' + k + (x.falsch && (!k || k === 'k') ? ' matt' : ''); n.innerHTML = t; n.style.left = l + '%'; if (o) n.style.top = o + '%'; s?.append(n); setTimeout(() => n.remove(), k.includes('k') ? 900 : 650); };
    // Effekte der Elemente: jede Zahl in der Farbe ihres Elements
    if (x.fx) { x.fx.forEach(([k, d], i) => pop(ic(k, EF[k], 20) + z(d), 'tick fx', 10 + i * 17 + Math.random() * 6, 31 + i * 5, EF[k])); return; }
    if (x.leg) { // legendäre Kräfte: kleiner als Treffer, große Auslösungen mit Namen
      if (x.schild) pop(`Schild ${z(x.schild)}`, 'bl leg', 26, 60); else if (x.heil) pop(`+${z(x.heil)}`, 'hl', 14, 66); else if (x.was) pop(x.was, 'was', 50, 12); else if (x.gross) pop(`<small>${x.leg}</small>${z(x.d)}`, 'k', 50); else pop(z(x.d), 'tick', 18 + Math.random() * 16);
      return;
    }
    if (x.wut) { if (s) { const n = document.createElement('div'); n.className = 'wutband'; n.innerHTML = `Wut!<small>${E.KRAFTNAME[out.e.kraft]} wird stärker</small>`; s.append(n); setTimeout(() => n.remove(), 2200); } s?.classList.add('wuetend'); spiele(s, 'beben'); return; }
    if (x.was) pop(x.was, 'was', 50, 12);
    if (x.d == null) return;
    if (x.me && x.block && !x.aus) { const p = document.getElementById('platten'); if (p) for (let i = 0; i < x.platte; i++) p.children[x.platten + i]?.classList.add('ab'); spiele(document.getElementById('bb'), 'klirr'); }
    if (x.me) {
      spiele(f || document.getElementById('gb'), 'trifft');
      if (x.crit && !x.block) { pop(`<small>${x.ruf || 'Kritisch'}</small>${z(x.d)}`, 'k', 50); spiele(s, 'beben'); } else if (x.block) { if (x.aus || !x.platten) pop(x.aus === 'rinde' ? 'Rinde' : x.aus ? 'Ausgewichen' : 'Rüstung zerstört', 'was', 50, 22); } else if (x.ruf) pop(`<small>${x.ruf}</small>${z(x.d)}`, 'k', 50); else pop(z(x.d), '', 58 + Math.random() * 22);
      if (x.blitz > 0) setTimeout(() => { pop(ic('blitz', EF.blitz, 30) + z(x.blitz), 'nach', 60, 40, EF.blitz); spiele(document.getElementById('fig')?.firstElementChild || document.getElementById('gb'), 'trifft'); }, 110);
      if (x.heil >= .5) pop('+' + z(x.heil), 'hl', 14, 66, null, out.s.eff.schatten > out.s.ls / 100 ? EF.schatten : ''); if (x.dorn) pop('Dornen −' + z(x.dorn), 'dn', 12, 66);
    } else { f?.classList.remove('trifft'); spiele(f, 'schlag'); if (x.stich > 0) pop(`<small>Dornen</small>${z(x.stich)}`, 'tick st', 62); if (x.reg >= .5) pop('+' + z(x.reg), 'hl', 14, 66); spiele(document.getElementById('db'), 'wackel'); }
  }
  // Gute Beute (besser als dein Teil oder legendär) und Niederlagen halten die Autokämpfe an
  function nachKampf() {
    const it = out.it, gut = it && !out.auto && (it.leg || out.besser); serie.siege += out.k.win ? 1 : 0; serie.ess += out.ess || 0; if (out.level) serie.level = out.level;
    if (out.auto) { serie.weg++; serie.spl += out.auto; } else if (it) serie.teile.push(it.id);
    serie.letzt = !it ? '' : `<span class="r${it.r}">${E.name(it)} ${E.macht(it)}</span> ${out.auto ? 'zerlegt' : 'ins Lager'}`;
    if (!out.k.win) { ende('Du hast einen Kampf verloren.'); return true; }
    if (gut) return false; // erst ansehen, danach geht es weiter
    weiter(); return true;
  }
  function ende(grund) { eile = false; serie.grund = grund; V = 'serie'; zeige(); }
  function fertig() {
    spiel = null; if (!out.k.win) TON.spiel('nieder'); if (lauf) { if (++lauf.i < lauf.kaempfe.length) return riftZeigen(); eile = false; V = lauf.raid ? 'raidende' : 'riftende'; if (lauf.raid && lauf.win) { TON.spiel('stern'); if (lauf.level) out.level = lauf.level; } if (lauf.arte || lauf.rezept || lauf.talent) { out = { neu: [...(lauf.talent ? ['talent'] : []), ...(lauf.arte ? ['arte'] : []), ...(lauf.rezept ? ['rezept'] : [])], rezept: lauf.rezept, rift: 1 }; V = 'neu'; } zeige(); return; } if (serie && nachKampf()) return; eile = false; seit = Date.now(); if (out.it) { V = 'beute'; out.offen = false; if (out.level) TON.spiel('stern'); if (!out.auto) out.platz = E.zielplatz(S, out.it); } zeige();
  }
  // Nach der Entscheidung über die Beute: Neuigkeit, Fund, Karte oder gleich der nächste Kampf
  function weiter(raus) {
    if (V === 'neu') out.neu.shift();
    if (out.neu.length) { V = 'neu'; zeige(); return; }
    if (out.rift) { V = lauf && lauf.raid ? 'raidende' : 'riftende'; zeige(); return; }
    if (out.werk) { V = out.werk === 1 ? 'schmiede' : out.werk; zeige(); return; }
    if (S.wahl) { V = 'wahl'; zeige(); return; }
    if (out.erobert && out.id === 'burg') { A.v('welt'); return; }
    if (serie && raus !== true) { // der nächste Autokampf auf demselben Feld
      if (serie.aus) return ende('Du hast sie angehalten.'); if (serie.nr >= serie.max) return ende('Alle Kämpfe sind gemacht.');
      serie.nr++; starte(); return;
    }
    serie = null;
    if (raus !== true && V === 'beute' && out.auto && !out.erobert) return starte(); // der Lootfilter hat schon entschieden
    if (out.erobert) naechstes(); if (S.frei.karte) V = 'karte'; else { out = null; V = 'kampf'; } zeige();
  }

  // ---- Eingaben ----
  function naechstes() { // nach einer Eroberung ein sinnvolles Nachbarfeld vorschlagen
    if (!S.done.includes(S.ziel)) return; const a = E.MAP.filter(t => E.waehlbar(S, t.id) && (t.id !== 'burg' || E.burgOffen(S))), v = E.TILE[S.ziel];
    if (E.burgOffen(S) && a.some(t => t.id === 'burg')) { S.ziel = 'burg'; return; }
    const n = a.sort((x, y) => E.dist(x, v) - E.dist(y, v) || x.L - y.L)[0]; if (n) S.ziel = n.id;
  }
  const A = {
    rift() { serie = null; lauf = E.rift(S); lauf.i = 0; speichern(); riftZeigen(); },
    ur() { serie = null; const l = E.ur(S); if (!l) return; lauf = l; lauf.i = 0; speichern(); riftZeigen(); }, runde(n) { runde = +n; welt = runde ? (E.elVon(welt) === 'start' ? 'feuer2' : E.elVon(welt) + '2') : E.elVon(welt); zeige(); },
    raid() { serie = null; const l = E.raid(S); if (!l) return; lauf = l; lauf.i = 0; speichern(); riftZeigen(); }, raidstufe(n) { S.raid.stufe = +n; zeige(true); },
    raidset(i) { const w = E.raidSets(S); S.raid.sets[i] = (w[i] + 1) % S.sets.length; zeige(true); }, arte(k) { arte = arte === k ? '' : k; zeige(true); },
    artenimm() { const erst = !Object.values(S.items).some(i => i.r === 4), it = E.nimmArtefakt(S, arte); if (!it) return; arte = ''; lauf = null; out = { it, k: { win: true }, neu: erst ? ['arte'] : [], id: '', werk: 'raid', offen: false, platz: 'arte' }; V = 'beute'; zeige(); },
    portal(i) { S.rift.wahl = +i; zeige(); }, stufe(n) { S.rift.stufe = +n; zeige(true); }, beute(i) { zurueck = 'riftende'; A.teil(i); },
    spieler(n) { // erst sichern, dann den anderen Spielstand öffnen
      if (+n === wer || spiel) return; speichern(); imKopf[wer] = S; wer = +n; try { localStorage.setItem(WER, String(wer)); } catch (e) { /* gilt dann nur bis zum Schließen */ }
      frisch(); laden(imKopf[wer]); zeige();
    },
    stand(von) {
      if (spiel) return; speichern(); const s = stand = { von: von || V }; V = 'stand'; zeige(); // der Text entsteht schon jetzt, weil das iPhone nur direkt beim Tippen kopieren lässt
      const da = () => { if (V === 'stand' && stand === s && !s.neu) { const b = app.querySelector('[data-a=standkopie]'); if (b) b.outerHTML = btn('standkopie', s.text ? 'Text kopieren' : 'Geht in diesem Browser nicht', 'h', s.text ? '' : 'disabled'); } };
      (async () => packe(S))().then(t => { s.text = t; }, () => { s.fehlt = true; }).then(da);
    },
    standzu() { V = stand.von; stand = {}; zeige(); },
    standkopie() {
      const s = stand, ja = () => { if (stand !== s) return; const p = document.getElementById('standok'); if (p) p.textContent = 'Kopiert.'; }, nein = () => { if (stand !== s || s.neu) return; s.hand = true; s.ok = 'Bitte den Text antippen und selbst kopieren.'; zeige(true); const a = document.getElementById('standaus'); a.focus(); a.select(); };
      try { navigator.clipboard.writeText(s.text).then(ja, nein); } catch (e) { nein(); }
    },
    standlesen() {
      const s = stand, text = document.getElementById('standein').value, weh = t => { const p = document.getElementById('standweh'); if (p) p.textContent = t; }; if (!text.trim()) return weh('Füge zuerst einen gesicherten Text ein.');
      entpacke(text).then(T => { if (stand !== s || V !== 'stand') return; s.neu = T; seit = Date.now(); zeige(); }, () => { if (stand === s) weh('Das ist kein vollständiger Riftscale-Spielstand. Kopiere den Text bitte noch einmal ganz.'); });
    },
    standnein() { stand.neu = null; stand.ok = ''; zeige(); },
    standja() { const T = stand.neu; if (!T) return; stand = {}; frisch(); laden(null, T); zeige(); },
    ton() { S.ton = tonAn() ? 0 : 1; TON.an(tonAn()); for (const b of app.querySelectorAll('.ton')) b.outerHTML = tonKnopf(); setTimeout(() => TON.spiel('beute', 1), 80); speichern(); },
    kampf() { if (S.name == null) { danach = 'kampf'; V = 'name'; zeige(); document.getElementById('nameein').focus(); return; } if (!S.kampf && !S.frei.karte && !S.frei.intro) { V = 'intro'; zeige(); return; } lauf = null; serie = null; starte(); },
    introfertig() { S.frei.intro = 1; V = 'kampf'; A.kampf(); }, wert(k) { wertAuf = wertAuf === k ? '' : k; zeige(true); }, puppe() { const p = V === 'vergleich' ? { neu: out.it, platz: out.platz } : V === 'platz' ? { neu: S.items[teil], platz: vglPlatz } : V === 'probe' ? { neu: { ...angebot(probe.n) }, platz: probe.platz } : { neu: null }; if (p.neu && S.gear[p.platz] === p.neu.id) p.neu = null; pup = { von: V, ...p }; V = 'puppe'; zeige(); }, puppezu() { V = pup ? pup.von : 'ausruestung'; pup = null; zeige(); }, hilfeauf() { hilfeVon = V; hilfe = ''; V = 'hilfe'; zeige(); }, hilfe(k) { hilfe = hilfe === k ? '' : k; zeige(true); app.querySelector('.hk.an')?.nextElementSibling.scrollIntoView({ block: 'nearest' }); }, hilfezu() { V = hilfeVon || 'karte'; zeige(); },
    name() { danach = 'stand'; V = 'name'; zeige(); document.getElementById('nameein').focus(); },
    namefertig() { S.name = rein(document.getElementById('nameein').value); const d = danach; danach = ''; if (d === 'stand') return A.stand(stand.von); speichern(); if (d === 'kampf') { V = 'kampf'; return A.kampf(); } anfang(); zeige(); },
    nameohne() { document.getElementById('nameein').value = ''; A.namefertig(); }, serie() { lauf = null; if (E.BOSS[S.ziel] || !E.serie(S)) return; serie = { nr: 1, max: E.serie(S), siege: 0, teile: [], weg: 0, spl: 0, ess: 0 }; starte(); }, serieaus() { serie.aus = true; const b = app.querySelector('[data-a=serieaus]'); if (b) { b.textContent = S.frei.karte ? 'Endet' : 'Endet nach diesem Kampf'; b.disabled = true; } }, weiter, raus: () => weiter(true),
    karte() { // erst umdrehen, dann vergleichen. Vor Legendärem und Artefakten wird es kurz dunkel und still.
      const o = out, r = o.it.r, ich = () => V === 'beute' && out === o; if (o.offen) { if (Date.now() - (o.auf || 0) < UMDREHEN) return; V = 'vergleich'; zeige(); return; } if (o.wartet) return; o.wartet = true;
      const auf = () => {
        if (!ich()) return; o.offen = true; o.auf = Date.now(); app.classList.remove('nacht'); const k = document.getElementById('kk'); k.classList.remove('faellt', 'zittert'); k.classList.add('um'); document.getElementById('strahl').classList.add('los'); document.getElementById('tipp').textContent = WEITER; app.querySelector('.tippe').setAttribute('aria-label', 'Vergleichen'); const gb = app.querySelector('.gross'); if (gb) { gb.setAttribute('aria-label', 'Vergleichen'); gb.querySelector('span').innerHTML = ic('tausch', 'currentColor', 46); }
        ruettle([[18], [25], [30, 40, 45], [50, 50, 60, 50, 160], [80, 40, 80, 40, 240]][r]); TON.spiel('karte'); setTimeout(() => TON.spiel('beute', r), 180); if (E.stern(o.it)) setTimeout(() => TON.spiel('stern'), 650);
      };
      if (r < 3) return auf(); app.classList.add('nacht'); document.getElementById('kk').classList.add('zittert'); TON.stille(1000); setTimeout(auf, 1000);
    },
    rezept(k) { rezept = rezept === k ? '' : k; zeige(true); }, herstellen() { const it = E.herstellen(S, rezept); if (!it) return; TON.spiel('schmiede'); out = { it, k: { win: true }, neu: [], id: '', werk: 1, offen: false, platz: E.zielplatz(S, it) }; V = 'beute'; zeige(); },
    schmart(i) { um.an = +i; zeige(); }, hartteil(i) { um = { an: 3, id: +i }; V = 'hart'; zeige(); }, hartstelle(i) { um.i = +i; zeige(true); }, haerten() { if (E.haerten(S, um.id, um.i)) { TON.spiel('schmiede'); setTimeout(() => TON.spiel('stern'), 300); um.i = null; } zeige(); },
    umteil(i) { um = { an: 1, id: +i }; V = 'um'; zeige(); }, umstelle(i) { um.i = +i; zeige(true); }, umwert(i) { um.w = +i; zeige(true); },
    umschmieden() { const it = S.items[um.id]; um.w = null; if (E.umschmieden(S, um.id, it.um ? it.um.i : um.i)) { TON.spiel('schmiede'); seit = Date.now(); } zeige(); }, umnehmen() { E.umNehmen(S, um.id, um.w); um.w = null; zeige(); },
    ring(p) { out.platz = p; zeige(); },
    hammer() { hammer = hammer === wofuer() ? null : wofuer(); zeige(); },
    nimm(w) { const it = out.it, p = out.platz, alt = S.gear[p]; if (w.startsWith('neu')) { E.anlegen(S, it.id, p); if (w === 'neuz' && alt) E.zerlege(S, alt); } else if (w === 'altz') E.zerlege(S, it.id); weiter(); },
    v(v) { serie = null; if (v !== 'riftende') { zurueck = ''; lauf = null; } if (S.wahl && S.wahl.art === 'wunsch' && !S.wahl.da && v !== 'wahl') S.wahl = null; if (v === 'karte' && (V === 'kampf' || V === 'bosskampf' || V === 'wahl' || V === 'probe') && (!out || out.erobert)) naechstes(); if (v === 'ausruestung' && !['platz', 'werte', 'ausruestung'].includes(V)) { slot = ''; nullen = true; } V = v; sicher = false; if (v === 'welt') { welt = S.insel; runde = E.drachenOffen(S) ? 1 : 0; if (runde && (!E.istDrache(welt) || S.siege.includes(welt))) { const i0 = Math.max(0, KREIS.indexOf(E.elVon(welt))); welt = [1, 2, 3, 4, 5, 6, 7, 8].map(i => KREIS[(i0 + i) % 8] + '2').find(k => !S.siege.includes(k)) || E.elVon(welt) + '2'; if (!E.INSEL[E.elVon(welt)]) welt = 'feuer2'; } else if (S.siege.includes(welt)) { const ins = i => KREIS.find(k => E.brauchVon(k) === E.element(E.itemStats(i))), w = E.lager(S).concat(E.getragen(S).map(i => S.items[i])).find(i => i.n && ins(i) && !S.siege.includes(ins(i))); welt = S.insel === 'start' ? (w ? ins(w) : 'wasser') : KREIS[(KREIS.indexOf(S.insel) + 1) % KREIS.length]; } } zeige(); },
    ziel(id) { S.ziel = id; zeige(); }, slot(s) { slot = slot === s ? '' : s; nullen = true; zeige(); }, alles() { slot = ''; filt.el = filt.r = ''; nullen = true; zeige(); },
    teil(i) { if (V !== 'platz') { vglPlatz = ''; hammer = null; } teil = +i; V = 'platz'; zeige(); }, vglplatz(p) { vglPlatz = p; zeige(); },
    tausche(i, p) { const alt = S.gear[p]; E.anlegen(S, +i, p); if (alt) E.zerlege(S, alt); verteilt(i); V = zurueck || 'ausruestung'; zurueck = ''; zeige(); },
    anlegen(i, p) { E.anlegen(S, +i, p); verteilt(i); V = zurueck || 'ausruestung'; zurueck = ''; zeige(); }, zerlege(i) { if (zurueck) { E.zerlege(S, +i); V = zurueck; zurueck = ''; zeige(); return; } const L = liste(), n = L.findIndex(x => x.id === +i); E.zerlege(S, +i); teil = (L[n + 1] || L[n - 1] || { id: 0 }).id; zeige(true); },
    filtauf() { filtAuf = !filtAuf; zeige(); }, vorrat(k) { const n = k === 'spl' ? S.spl : k === 'kern' ? S.kern : S.ess[k]; kurzMeldung(`${wz(k, 24)}<span>${n} ${wn(k, n)}<small>${k === 'spl' ? 'vom Zerlegen' : k === 'kern' ? 'von den Wächtern der Rifts' : `von der ${inselN(k)}`}</small></span>`); }, schloss(i) { const x = S.items[i]; if (x.lock) delete x.lock; else x.lock = 1; zeige(true); },
    aufraeumen() { let x; while ((x = Object.values(S.items).find(i => E.unnuetz(S, i)))) E.zerlege(S, x.id); zeige(true); },
    hoch(i) { E.verstaerke(S, +i); zeige(true); }, lfr(v) { S.lf.r = +v; zeige(true); }, lfm(v) { S.lf.m = +v; zeige(true); }, lfe(k) { const a = S.lf.el || LFE, n = a.includes(k) ? a.filter(x => x !== k) : [...a, k]; if (n.length) S.lf.el = n.length === LFE.length ? null : n; zeige(true); if (!n.length) kurzMeldung('Ein Element muss übrig bleiben'); }, set(i) { if (+i !== S.set) E.wechselSet(S, +i); zeige(true); },
    segen() { S.segen = { k: S.wahl.k, n: SG.n }; S.wahl = null; A.v('karte'); }, probe(n) { const it = angebot(+n); probe = { n: +n, platz: alsProbe(it, () => E.zielplatz(S, it)) }; V = 'probe'; zeige(); }, probeplatz(p) { probe.platz = p; zeige(); },
    nehmen(w) { // erst hier ist die Wahl entschieden
      const schatz = !!S.wahl.items, it = schatz ? E.add(S, { ...S.wahl.items[probe.n] }) : E.nimmWaffe(S, probe.n); S.wahl = null; const alt = S.gear[probe.platz]; if (w === 'altz') E.zerlege(S, it.id); else if (w !== 'alt') { E.anlegen(S, it.id, probe.platz); if (w === 'neuz' && alt) E.zerlege(S, alt); }
      A.v(schatz ? 'karte' : 'welt');
    },
    wunsch(s) { E.wuensche(S, s); A.v('karte'); },
    inselinfo() {
      const k = E.elVon(welt), I = E.INSEL[k]; if (!I) return; const dr = E.istDrache(welt), br = dr ? I.brauch : E.brauchVon(welt), n = KREIS[(KREIS.indexOf(k) + 1) % 8], f = S.siege.includes(welt), D = E.DRACHEN[k];
      kurzMeldung(`<span class="infob">Die Bosse fallen nur mit ${E.ELEMENTE[br]}. ${dr ? I.bild : E.bildVon(welt)}.${dr && !f ? `<small>${D.n} gibt dir eine Schuppe und ${D.teil}.</small>` : ''}<small>Beute: vor allem ${E.ELEMENTE[br]}, dazu ${E.ELEMENTE[k]}${E.brauchVon(n) === k ? ` für die ${E.INSEL[n].n}` : ''}.</small><small>${f ? 'Erobert, die Gegner wachsen mit dir.' : `1 % kostet dort ${n1(E.proPunkt('kraft', inselStufe(welt) + 5))} Punkte.`}</small></span>`, 6000);
    },
    marke(k) { const w = E.wunsch(S), n = k === 'segen' ? S.segen.n : w.n; kurzMeldung(k === 'segen' ? `${ic(SEGEN[S.segen.k][1], '#c9a6ff', 24)}<span>${SEGEN[S.segen.k][0]}<small>Segen, noch ${n} ${n === 1 ? 'Kampf' : 'Kämpfe'}</small></span>` : `${ic('wunsch', 'var(--gold)', 24)}<span>Wunsch: ${E.SLOT_NAME[w.s]}<small>${n ? `noch ${n} ${n === 1 ? 'Sieg' : 'Siege'} auf dieser Insel` : 'kommt beim nächsten Sieg'}</small></span>`, 3000); },
    insel(k) { welt = k; zeige(); }, reise(k) { E.reise(S, k); naechstes(); V = 'karte'; zeige(); },
    talent(k) { if (E.punkte(S) > 0 && S.tal[k] < (k === 'hybrid' ? 1 : 6) && (k !== 'hybrid' || E.vergeben(S) >= E.HYBRID.ab)) { S.tal[k]++; talWahl = [k, k === 'hybrid' ? 0 : Math.min(5, S.tal[k])]; } zeige(); }, talwahl(k, i) { talWahl = [k, +i]; zeige(true); }, talentweg() { talWahl = null; S.tal = { magie: 0, angriff: 0, leben: 0, hybrid: 0 }; zeige(); },
    neu() { if (!sicher) { sicher = true; zeige(); return; } S = E.neu(); out = null; V = 'kampf'; sicher = false; slot = ''; zeige(); }
  };
  // Zerlegen: Der Knopf füllt sich, solange du ihn hältst. Loslassen oder Wegrutschen bricht ab.
  let griff = null, satt = false, abZeit = 0; // abZeit: wann der Finger aufgesetzt hat
  const los = () => { if (eile) { eile = false; app.querySelector('[data-eile]')?.classList.remove('an'); } if (!griff) return; clearTimeout(griff.uhr); if (griff.eng && Date.now() - griff.ab > 450) satt = true; /* losgelassen, bevor es voll war: abgebrochen, nicht getippt */ griff.t.classList.remove('voll'); griff = null; };
  // Welcher Knopf wie klingt. Alles andere bekommt ein leises Tippen.
  const KLANG = { karte: '', ton: '', kampf: '', serie: '', rift: 'portal', raid: 'portal', ur: 'portal', haerten: '', hoch: 'schmiede', umschmieden: '', herstellen: '', umnehmen: 'anlegen', zerlege: 'zerlegen', aufraeumen: 'zerlegen', anlegen: 'anlegen', tausche: 'zerlegen', talent: 'schild' };
  // Ein neues Set ist leer: Ohne Waffe beginnt kein Kampf, stattdessen geht es zur Ausrüstung
  const ohneWaffe = a => ['kampf', 'serie', 'rift'].includes(a) && !S.gear.waffe && Object.values(S.items).some(i => i.s === 'waffe');
  const tu = t => { allein = 0; const [a, ...p] = t.dataset.a.split(':'); if (ohneWaffe(a)) { serie = null; TON.spiel('tipp'); slot = 'waffe'; nullen = true; V = 'ausruestung'; zeige(); kurzMeldung(`${ic('schwert', 'currentColor', 18)}Lege zuerst eine Waffe an`); return; } const k = a === 'nimm' || a === 'nehmen' ? (p[0].endsWith('z') ? 'zerlegen' : p[0] === 'neu' ? 'anlegen' : 'tipp') : KLANG[a] ?? 'tipp'; if (k) TON.spiel(k); A[a](...p); if (a !== 'kampf' && a !== 'serie' && a !== 'rift' && a !== 'raid' && a !== 'ur') speichern(); };
  // Eine Zeile im Lager lange drücken zerlegt das Teil. Geschützte Teile sagen stattdessen, warum es nicht geht.
  function langDruck(t, ev) {
    const i = S.items[t.dataset.lang], set = i ? S.sets.findIndex((g, n) => g && n !== S.set && Object.values(g).includes(i.id)) : -1; if (!i) return;
    const nein = i.lock ? 'Mit dem Schloss geschützt' : set >= 0 ? `Gehört zu Set ${set + 1}` : '';
    griff = { t, x: ev.clientX, y: ev.clientY, eng: 12, ab: Date.now(), uhr: setTimeout(() => {
      if (nein) { griff = null; satt = true; return kurzMeldung(`${ic(i.lock ? 'lock' : 'brust', 'currentColor', 18)}${nein}`); }
      t.classList.add('voll'); griff.uhr = setTimeout(() => { griff = null; satt = true; const n = wertvoll(i); TON.spiel('zerlegen'); E.zerlege(S, i.id); speichern(); zeige(true); kurzMeldung(`${menge('spl', n, 20, null, '+')}<span>${E.name(i)} zerlegt</span>`); }, HALTEN - VORLAUF);
    }, nein ? 450 : VORLAUF) };
  }
  let meldUhr = 0;
  function kurzMeldung(h, ms = 1600) { clearTimeout(meldUhr); document.querySelector('.kmeld')?.remove(); const d = document.createElement('div'); d.className = 'kmeld'; d.setAttribute('role', 'status'); d.innerHTML = h; d.style.animationDuration = ms + 'ms'; app.appendChild(d); meldUhr = setTimeout(() => d.remove(), ms); }
  app.addEventListener('pointerdown', ev => {
    abZeit = Date.now(); los(); satt = false; if (spiel && ev.target.closest('[data-eile]')) { eile = true; ev.target.closest('[data-eile]').classList.add('an'); } const t = ev.target.closest('[data-halt]'), zl = ev.target.closest('[data-lang]'); if (zl && !spiel && !ev.button) return langDruck(zl, ev); if (!t || t.disabled || spiel || ev.button) return;
    t.classList.add('voll'); griff = { t, x: ev.clientX, y: ev.clientY, uhr: setTimeout(() => { griff = null; satt = true; tu(t); }, HALTEN) };
  });
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, los);
  addEventListener('pointermove', ev => { if (griff && Math.hypot(ev.clientX - griff.x, ev.clientY - griff.y) > (griff.eng || 40)) los(); });
  app.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-halt], [data-lang], [data-eile], .hap')) ev.preventDefault(); });
  // Knöpfe leuchten unter dem Finger und nach dem Loslassen kurz nach, auch wenn der Bildschirm neu gezeichnet wurde
  const KNOPF = 'button[data-a]:not([data-halt]), .gross[data-a], .kt[data-a]:not([data-halt])', dunkel = () => app.querySelectorAll('.druck').forEach(x => x.classList.remove('druck'));
  if (BED.leuchten) {
    app.addEventListener('pointerdown', ev => { dunkel(); const t = ev.target.closest(KNOPF); if (t && !t.disabled && !ev.button) t.classList.add('druck'); });
    for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, dunkel);
  }
  const glimm = a => { if (!BED.leuchten || !a) return; const t = [...app.querySelectorAll(KNOPF)].find(x => x.dataset.a === a); if (!t || t.disabled) return; t.classList.add('glimm'); setTimeout(() => t.classList.remove('glimm'), 320); };
  const RUHE = 380; // so lange nimmt ein neuer Bildschirm keinen Tipper an, damit ein Doppeltipp nichts anlegt oder zerlegt
  app.addEventListener('keydown', ev => { if (ev.target.id === 'nameein' && ev.key === 'Enter') { ev.preventDefault(); tu(app.querySelector('[data-a=namefertig]')); return; } if (ev.target.matches('div[data-a], .kt[data-a]') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tu(ev.target); } });
  app.addEventListener('click', ev => {
    if (ev.target.matches('.hap input')) return; // der Schalter für die Vibration, der Tipper selbst ist schon angekommen
    if (ev.detail && abZeit && abZeit < seit) { satt = false; return; } // Finger lag schon vor dem Bildschirmwechsel auf, etwa beim Halten für 2x
    if (ev.detail && Date.now() - seit < (V === 'vergleich' || V === 'probe' ? 520 : RUHE)) { satt = false; return; }
    if (satt) { satt = false; return; } // das Loslassen nach dem Zerlegen soll auf dem nächsten Bildschirm nichts auslösen
    const t = ev.target.closest('[data-a]'); if (!t || t.disabled || (t.dataset.halt != null && ev.detail)) return; /* Tastatur und Bedienhilfen haben detail 0 */ if (spiel && !/^(serieaus|ton)/.test(t.dataset.a)) return; const a = t.dataset.a; tu(t); glimm(a);
  });
  app.addEventListener('change', ev => { const k = ev.target.dataset.filter; if (!k) return; filt[k] = ev.target.value; nullen = true; zeige(); });
  addEventListener('visibilitychange', () => { zuletzt = Date.now(); if (spiel) spiel.last = performance.now(); });

  function laden(ersatz, neu) {
    S = neu || null; if (!neu) try { S = JSON.parse(localStorage.getItem(KEYS[wer])); } catch (e) { S = null; }
    if (!S) S = ersatz; try { if (S) E.lade(S); } catch (e) { S = null; }
    if (!S || S.v !== 1) S = E.neu();
    delete S.tempo; // früher gab es ein dauerhaftes Tempo
    if (S.name != null) S.name = rein(S.name);
    TON.an(tonAn()); if (S.name == null && (S.kampf || S.frei.karte)) { danach = ''; V = 'name'; } else anfang(); // wer schon spielt, wird einmal gefragt, neue Spieler vor dem ersten Kampf
  }
  function anfang() { V = 'kampf'; if (S.wahl) V = 'wahl'; else if (S.frei.karte) { V = 'karte'; naechstes(); } }
  function start(d) {
    try { wer = localStorage.getItem(WER) === '1' ? 1 : 0; } catch (e) { wer = 0; }
    laden(d && d.S && (d.wer || 0) === wer ? d.S : null);
    auftakt(d); zeige(); window.SPIEL = { get S() { return S; }, get V() { return V; }, get out() { return out; }, get ruhe() { return !spiel && !lauf && !serie && ['karte', 'ausruestung', 'welt', 'schmiede', 'talente', ...(out ? [] : ['kampf'])].includes(V); }, speichern };
  }
  // Auftakt mit dem Logo: liegt kurz über dem fertigen Spiel, ein Tipp schließt ihn sofort. Nach einer Aktualisierung mitten im Spiel entfällt er.
  const auftakt = d => { const a = document.getElementById('auftakt'); if (!a) return; if (d && d.S) return a.remove(); const weg = () => { a.classList.add('weg'); setTimeout(() => a.remove(), 260); }; a.addEventListener('click', weg); setTimeout(weg, Math.max(300, 1300 - performance.now())); };
  window.claude?.hot?.snapshot?.(() => ({ S, wer }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
})();
