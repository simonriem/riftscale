// Spielregeln der Startinsel. Läuft im Browser und in Node (für den Testspieler in test.js).
(function (root) {
  const SLOTS = ['waffe', 'neben', 'helm', 'brust', 'hand', 'guertel', 'stiefel', 'amulett', 'ring1', 'ring2', 'arte'];
  const SLOT_NAME = { waffe: 'Waffe', neben: 'Nebenhand', helm: 'Helm', brust: 'Brust', hand: 'Handschuhe', guertel: 'Gürtel', stiefel: 'Stiefel', amulett: 'Amulett', ring1: 'Ring 1', ring2: 'Ring 2', ring: 'Ring', arte: 'Artefakt' };
  // Waffen bringen eine Meisterschaft ihrer Schule mit, alle anderen Teile eine beliebige
  const ANGRIFF = ['blutung', 'gift', 'schatten', 'pflanze'], MAGIE = ['feuer', 'blitz', 'wasser', 'heilig'];
  // Grundwerte bei Machtstufe 0: dps = Schaden pro Sekunde, hp = Leben, arm = Verteidigung
  const ARTEN = {
    waffe: [{ n: 'Dolch', i: 'dolch', dps: 14, rate: 2.2, w: 'viele schnelle Treffer', el: ANGRIFF }, { n: 'Schwert', i: 'schwert', dps: 14, rate: 1.25, zwei: 0.5, n2: 'Großschwert', w: 'ausgewogen', el: ANGRIFF }, { n: 'Hammer', i: 'hammer', dps: 14, rate: 0.7, zwei: 0.5, n2: 'Großhammer', w: 'wenige harte Treffer', el: ANGRIFF },
      { n: 'Zauberstab', i: 'zauberstab', dps: 14, rate: 2.2, w: 'viele schnelle Treffer', el: MAGIE }, { n: 'Stab', i: 'stab', dps: 14, rate: 0.7, zwei: 1, w: 'wenige harte Treffer', el: MAGIE }],
    neben: [{ n: 'Schild', i: 'neben', arm: 14 }, { n: 'Fokus', i: 'fokus', dps: 2.8 }],
    helm: [{ n: 'Kapuze', i: 'helm', hp: 18 }, { n: 'Helm', i: 'helm', hp: 12, arm: 4.6 }],
    brust: [{ n: 'Robe', i: 'brust', hp: 36.5 }, { n: 'Harnisch', i: 'brust', hp: 28, arm: 8 }],
    hand: [{ n: 'Wickel', i: 'hand', dps: 3.9 }, { n: 'Panzerfäuste', i: 'hand', dps: 1.6, arm: 11.9 }],
    guertel: [{ n: 'Schärpe', i: 'guertel', hp: 14 }, { n: 'Plattengurt', i: 'guertel', hp: 8, arm: 4.6 }],
    stiefel: [{ n: 'Läufer', i: 'stiefel', hp: 7.5 }, { n: 'Beinschienen', i: 'stiefel', arm: 6 }],
    amulett: [{ n: 'Anhänger', i: 'amulett', dps: 2.8 }, { n: 'Talisman', i: 'amulett', hp: 16 }],
    ring: [{ n: 'Reif', i: 'ring', dps: 2.8 }, { n: 'Siegelring', i: 'ring', hp: 16 }]
  };
  // zwei = Anteil der Zweihänder unter dieser Art. Zweihänder sperren die Nebenhand,
  // dafür zählen ihre Attribute doppelt, und der Grundschaden steigt um den Wert eines Fokus.
  const ZWEI = { attr: 2, dps: 1.2 };
  const zweihand = it => it.s === 'waffe' && (it.h ? it.h === 2 : ARTEN.waffe[it.a].zwei === 1);
  // Attribute: Name, Spanne bei Machtstufe 0 (flach) oder Spanne in Prozent, wenn Macht und Stufe der Insel gleich sind.
  // Am Teil stehen dafür Punkte: Sie wachsen mit der Macht, und jede stärkere Insel verlangt mehr Punkte für 1 %.
  // rate = Punkte für 1 % auf der Startinsel
  const ATTR = {
    kraft: { n: 'Angriffskraft', a: 4.8, b: 8.4 }, zauber: { n: 'Zauberkraft', a: 4.8, b: 8.4 }, cc: { n: 'Krit-Chance', a: 2.6, b: 5 }, cd: { n: 'Krit-Multiplikator', a: 10.8, b: 21.6 },
    as: { n: 'Angriffstempo', a: 2.4, b: 4.8 }, ls: { n: 'Lebensraub', a: 0.5, b: 1, rate: 8 },
    hp: { n: 'Leben', a: 8, b: 14, flach: 1 }, arm: { n: 'Verteidigung', a: 3, b: 6, flach: 1 },
    reg: { n: 'Regeneration', a: 0.9, b: 1.5, flach: 1 }, dor: { n: 'Dornen', a: 1.1, b: 1.9, flach: 1 }, sch: { n: 'Schutzschild', a: 10, b: 17, flach: 1 }
  };
  // Zwei Sorten: Schutzwerte und Angriffswerte (alles andere, auch die Meisterschaften). Jedes Teil hat höchstens so viele davon.
  const SCHUTZ = ['hp', 'arm', 'ls', 'reg', 'dor', 'sch'], GRENZEN = { angriff: 4, schutz: 2 }, schutzwert = k => SCHUTZ.includes(k);
  // Meisterschaften: das Element mit der höchsten Summe bestimmt die Schadensart des ganzen Charakters, nur diese Summe zählt
  const ELEMENTE = { feuer: 'Feuer', gift: 'Gift', blutung: 'Blutung', schatten: 'Schatten', blitz: 'Blitz', wasser: 'Wasser', heilig: 'Heilig', pflanze: 'Pflanze' }, ELKEYS = Object.keys(ELEMENTE), MEISTER = { a: 9, b: 15, chance: 0.45 };
  const FUGE = k => (k === 'blutung' ? 's' : k === 'pflanze' ? 'n' : ''), essenz = k => `${ELEMENTE[k]}${FUGE(k)}essenz`;
  for (const k of ELKEYS) ATTR[k] = { n: ELEMENTE[k] + FUGE(k) + 'meisterschaft', a: MEISTER.a, b: MEISTER.b };
  // Jedes Element hat einen eigenen Effekt. Er wächst mit der eigenen Meisterschaft, also wirken auch Nebenelemente ein wenig.
  // Schadensart und Schadensbonus kommen weiter nur vom höchsten Element. Zahl = Stärke bei 100 % Meisterschaft.
  const EFF = { feuer: 0.2, gift: 0.04, blutung: 0.45, blitz: 0.7, wasser: 0.24, schatten: 0.028, heilig: 0.028, pflanze: 0.36 }, EFFDAUER = 3, EFFMAX = { wasser: 0.35, schatten: 0.06, heilig: 0.08 }, SCHILDMAX = 0.2;
  const effekte = o => { const m = k => Math.min(EFF[k] * o[k] / 100, EFFMAX[k] || 1e9), B = o.hit * o.rate; return { feuer: B * m('feuer'), gift: o.hit * m('gift'), blutung: B * m('blutung'), blitz: m('blitz'), wasser: m('wasser'), schatten: m('schatten'), heilig: m('heilig'), pflanze: B * m('pflanze') }; };
  const heilt = s => Math.min(s.ls, 10) / 100 + s.eff.schatten; // Lebensraub und Schatten zusammen
  const schuetzt = s => heilt(s) + s.eff.heilig; // für Schätzungen: Heilung und Schutzschild aus Treffern
  const stacheln = s => (s.dorn + s.eff.pflanze + (s.leg ? s.leg.blutdorn : 0)) * (s.leg && s.leg.weltenbaum ? 2 : 1); // alle Dornen zusammen
  const zahl1 = v => (Math.round(v * 10) / 10).toLocaleString('de-DE'), zahl = v => (v < 20 ? zahl1(v) : zahl1(Math.round(v)));
  const EFFTEXT = {
    feuer: v => `Treffer setzen den Gegner ${EFFDAUER} Sekunden in Brand: ${zahl(v)} Schaden pro Sekunde`, gift: v => `Jeder Treffer vergiftet: ${v < 1 ? (Math.round(v * 100) / 100).toLocaleString('de-DE') : zahl(v)} Schaden pro Sekunde, stapelt sich bis zum Kampfende`,
    blutung: v => `Krits reißen ${EFFDAUER} Sekunden lang eine Wunde: ${zahl(v)} Schaden pro Sekunde`, blitz: v => `Jeder dritte Treffer schlägt noch einmal mit ${zahl1(v * 100)} % Stärke ein`,
    wasser: v => `Der Gegner greift ${zahl1(v * 100)} % langsamer an`, schatten: v => `${zahl1(v * 100)} % deines Schadens heilen dich`,
    heilig: v => `${zahl1(v * 100)} % deines Schadens werden zu Schutzschild`, pflanze: v => `Ranken geben dir ${zahl(v)} Dornen: So viel Schaden nimmt der Gegner, wenn er dich trifft`
  };
  const element = x => { let el = null; for (const k of ELKEYS) if (x[k] > (el ? x[el] : 0)) el = k; return el; };
  const POOL = {
    waffe: ['kraft', 'cc', 'cd', 'as'], neben: ['kraft', 'as', 'cc', 'arm', 'hp', 'sch', 'dor'], helm: ['cc', 'cd', 'kraft', 'hp', 'arm', 'reg', 'sch'], brust: ['cc', 'cd', 'kraft', 'hp', 'arm', 'ls', 'reg', 'sch'],
    hand: ['as', 'cc', 'cd', 'kraft', 'arm', 'dor', 'ls', 'hp'], guertel: ['kraft', 'as', 'cd', 'hp', 'ls', 'arm', 'reg'], stiefel: ['as', 'cc', 'kraft', 'ls', 'hp', 'arm', 'reg'], amulett: ['cc', 'cd', 'kraft', 'ls', 'hp', 'reg', 'sch'], ring: ['kraft', 'cc', 'cd', 'ls', 'dor', 'sch', 'reg']
  };
  const RAR = [{ n: 'Gewöhnlich', pre: '' }, { n: 'Selten', pre: 'Eisen' }, { n: 'Episch', pre: 'Ahnen' }, { n: 'Legendär', pre: '' }, { n: 'Artefakt', pre: '' }];
  const SPLITTER = [1, 3, 8, 20, 60], KOSTEN = [5, 10, 15, 20, 25];
  // Dracheninseln: die zweite Runde, eine hinter jeder Elementinsel. Jeder Drache gibt eine Schuppe und ein Teil, das es nur bei ihm gibt.
  // Sein Teil trägt eine bekannte legendäre Kraft (wie) an einem anderen Platz, etwas stärker, und beide zählen zusammen.
  const DRACHEN = {
    feuer: { insel: 'Lavainsel', n: 'Der Glutdrache', key: 'd_feuer', teil: 'Panzer des Glutdrachen', s: 'brust', a: 1, wie: 'asche' },
    pflanze: { insel: 'Urwaldinsel', n: 'Der Walddrache', key: 'd_pflanze', teil: 'Schuppenschild des Walddrachen', s: 'neben', a: 0, wie: 'blutdorn' },
    gift: { insel: 'Pestinsel', n: 'Der Pestdrache', key: 'd_gift', teil: 'Klauen des Pestdrachen', s: 'hand', a: 0, wie: 'natter' },
    blutung: { insel: 'Knocheninsel', n: 'Der Blutdrache', key: 'd_blutung', teil: 'Schwingen des Blutdrachen', s: 'stiefel', a: 0, wie: 'rudel' },
    heilig: { insel: 'Himmelsinsel', n: 'Der Lichtdrache', key: 'd_heilig', teil: 'Herz des Lichtdrachen', s: 'amulett', a: 0, wie: 'strafe' },
    schatten: { insel: 'Nachtinsel', n: 'Der Nachtdrache', key: 'd_schatten', teil: 'Auge des Nachtdrachen', s: 'ring', a: 0, wie: 'seelen' },
    blitz: { insel: 'Sturminsel', n: 'Der Sturmdrache', key: 'd_blitz', teil: 'Gurt des Sturmdrachen', s: 'guertel', a: 0, wie: 'himmel' },
    wasser: { insel: 'Gletscherinsel', n: 'Der Frostdrache', key: 'd_wasser', teil: 'Krone des Frostdrachen', s: 'helm', a: 1, wie: 'gezeiten' }
  }, DRACHENMINI = ['Der Drachenpriester', 'Der Drachenreiter', 'Die Drachenbrut'], DRACHE_V = 1.15, ATEM = { alle: 7, teil: 0.2 };
  // Legendäre Teile. v = Wert bei Machtstufe 0 mit bestem Wurf: feste Zahl, bei pkt der Wert in Prozent (oder Sekunden mal je), der am Teil als Punkte steht.
  // Feste Schadenszahlen zählen wie Grundschaden: Kraft und Meisterschaft verstärken sie. attr = wirkt wie ein normales Attribut.
  const P = x => `(${x} Punkte)`;
  const LEG = {
    schmied: { n: 'Faust des Schmieds', el: 'feuer', s: 'hand', a: 1, k: 'Feuerfaust', v: 22.8, t: x => `Alle 4 Sekunden macht ein Treffer ${x} Zusatzschaden` },
    vulkan: { n: 'Vulkansiegel', el: 'feuer', s: 'ring', a: 0, k: 'Vulkan', v: 80, pkt: 1, attr: 'cd', t: x => `+${x} Krit-Multiplikator` },
    zunder: { n: 'Zunderbeißer', el: 'feuer', s: 'waffe', a: 3, k: 'Zunder', v: 4.56, d: 1, t: x => `Deine Treffer setzen den Gegner in Brand: ${x} Schaden pro Sekunde` },
    asche: { n: 'Aschenkrone', el: 'feuer', s: 'helm', a: 0, k: 'Lauffeuer', v: 3.65, d: 1, t: x => `Krits setzen den Gegner 4 Sekunden in Brand: ${x} Schaden pro Sekunde, bis zu dreimal stapelbar` },
    geladen: { n: 'Blitzfänger', el: 'blitz', s: 'helm', a: 1, k: 'Geladen', v: 20, pkt: 1, attr: 'cc', t: x => `+${x} Krit-Chance` },
    himmel: { n: 'Himmelsspalter', el: 'blitz', s: 'waffe', a: 4, k: 'Überschlag', v: 13.7, t: x => `Jeder Krit macht ${x} Zusatzschaden` },
    donner: { n: 'Donnerherz', el: 'blitz', s: 'amulett', a: 0, k: 'Donnerschlag', v: 11.4, t: x => `Alle 5 Sekunden ${x} Schaden und eine halbe Sekunde Betäubung` },
    laehm: { n: 'Lähmgriff', el: 'blitz', s: 'hand', a: 0, k: 'Lähmung', v: 8, pkt: 1, je: 10, max: 2, t: (x, w) => `Alle 6 Sekunden ist der Gegner ${w} s betäubt ${P(x)}` },
    frost: { n: 'Gletscherbrecher', el: 'wasser', s: 'waffe', a: 4, k: 'Frostgriff', v: 11, pkt: 1, max: 50, t: (x, w) => `Der Gegner greift ${w} % langsamer an ${P(x)}` },
    winter: { n: 'Maske des Winters', el: 'wasser', s: 'helm', a: 1, k: 'Eiszeit', v: 25, pkt: 1, je: 10, max: 5, t: (x, w) => `Der Gegner ist die ersten ${w} s eingefroren ${P(x)}` },
    eis: { n: 'Tiefenharnisch', el: 'wasser', s: 'brust', a: 1, k: 'Eispanzer', v: 21.7, t: x => `Du startest mit einem Schild von ${x}` },
    gezeiten: { n: 'Gezeitenwall', el: 'wasser', s: 'neben', a: 0, k: 'Gezeiten', v: 7.3, t: x => `Alle 5 Sekunden ein Schild von ${x}` },
    natter: { n: 'Natternzahn', el: 'gift', s: 'waffe', a: 0, k: 'Giftzahn', v: 0.41, d: 1, t: x => `Jeder Treffer vergiftet für ${x} Schaden pro Sekunde, stapelt bis zum Kampfende` },
    sporen: { n: 'Sporenbeutel', el: 'gift', s: 'guertel', a: 0, k: 'Schleichgift', v: 0.57, d: 1, t: x => `Der Gegner ist von Anfang an vergiftet, jede Sekunde ${x} Schaden mehr` },
    seuche: { n: 'Ring der Seuche', el: 'gift', s: 'ring', a: 0, k: 'Pestbeule', v: 41, t: x => `Jeder zehnte Treffer lässt das Gift ausbrechen: ${x} Schaden` },
    phiole: { n: 'Phiole der Natternkönigin', el: 'gift', s: 'neben', a: 1, k: 'Überdosis', v: 59, t: x => `Fällt der Gegner unter 30 % Leben, trifft ihn einmal Gift für ${x} Schaden` },
    reisser: { n: 'Reißer', el: 'blutung', s: 'waffe', a: 1, k: 'Offene Wunde', v: 15, pkt: 1, max: 100, t: (x, w) => `Der Gegner erleidet ${w} % mehr Schaden ${P(x)}` },
    rudel: { n: 'Gurt des Rudelkönigs', el: 'blutung', s: 'guertel', a: 1, k: 'Klaffende Wunde', v: 6.8, d: 1, t: x => `Jeder Krit lässt den Gegner 3 Sekunden bluten: ${x} Schaden pro Sekunde` },
    taenzer: { n: 'Sohlen des Tänzers', el: 'blutung', s: 'stiefel', a: 0, k: 'Klingentanz', v: 14, pkt: 1, attr: 'as', t: x => `+${x} Angriffstempo` },
    krallen: { n: 'Krallen der Bestie', el: 'blutung', s: 'hand', a: 0, k: 'Tausend Schnitte', v: 3.4, d: 1, t: x => `Jeder Treffer macht ${x} Zusatzschaden` },
    graefin: { n: 'Mantel der Blutgräfin', el: 'schatten', s: 'brust', a: 0, k: 'Nachtmahl', v: 5.5, pkt: 1, attr: 'ls', t: x => `+${x} Lebensraub` },
    pakt: { n: 'Blutpakt', el: 'schatten', s: 'amulett', a: 1, k: 'Dunkler Pakt', v: 20.5, t: x => `Fällst du unter 30 % Leben, heilst du einmal ${x}` },
    henker: { n: 'Schritte des Henkers', el: 'schatten', s: 'stiefel', a: 1, k: 'Todesurteil', v: 90, pkt: 1, max: 200, t: (x, w) => `Gegner unter 30 % Leben erleiden ${w} % mehr Schaden ${P(x)}` },
    seelen: { n: 'Seelenernter', el: 'schatten', s: 'waffe', a: 2, k: 'Seelenernte', v: 11.4, t: x => `Gegen Gegner unter halbem Leben macht jeder Treffer ${x} Zusatzschaden` },
    vergelt: { n: 'Schild des Erzengels', el: 'heilig', s: 'neben', a: 0, k: 'Vergeltung', v: 24, t: x => `Zerbricht dein Schutzschild, trifft er den Gegner für ${x} Schaden, höchstens alle 4 Sekunden` },
    gebet: { n: 'Gebetsperlen', el: 'heilig', s: 'amulett', a: 1, k: 'Gebet', v: 6, t: x => `Alle 4 Sekunden wächst dein Schutzschild um ${x}` },
    strafe: { n: 'Morgenlicht', el: 'heilig', s: 'waffe', a: 3, k: 'Heiliger Zorn', v: 4, t: x => `Solange dein Schutzschild hält, macht jeder Treffer ${x} Zusatzschaden` },
    aureole: { n: 'Ring des Lichts', el: 'heilig', s: 'ring', a: 1, k: 'Aureole', v: 26, t: x => `Fällst du unter halbes Leben, bekommst du einmal einen Schutzschild von ${x}` },
    blutdorn: { n: 'Dornenkrone', el: 'pflanze', s: 'helm', a: 0, k: 'Blutdorn', v: 6, d: 1, t: x => `+${x} Dornen, und deine Dornen können kritisch treffen` },
    ranke: { n: 'Rankenpeitsche', el: 'pflanze', s: 'waffe', a: 1, k: 'Peitsche', v: 50, pkt: 1, max: 150, t: (x, w) => `Jeder Treffer macht zusätzlich ${w} % deiner Dornen als Schaden ${P(x)}` },
    rinde: { n: 'Rindenpanzer', el: 'pflanze', s: 'brust', a: 0, k: 'Borke', v: 1.6, d: 1, t: x => `Du regenerierst ${x} Leben pro Sekunde` },
    wurzel: { n: 'Wurzeltreter', el: 'pflanze', s: 'stiefel', a: 0, k: 'Wurzelgriff', v: 11.4, t: x => `Alle 5 Sekunden packen Wurzeln den Gegner: ${x} Schaden und eine halbe Sekunde Betäubung` },
    // Artefakte (rot): brechen eine Regel, haben einen Preis und gibt es nur im Raid. Du trägst höchstens eines.
    vulkanherz: { n: 'Vulkanherz', el: 'feuer', s: 'amulett', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => `Dein Schaden sammelt sich und entlädt sich ${Math.round(ARTE.vulkan * 100 - 100)} % stärker: alle 3 Sekunden oder sobald es zum Töten reicht. Dazwischen machst du keinen Schaden` },
    sturmkern: { n: 'Sturmkern', el: 'blitz', s: 'ring', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => `Jeder Treffer ist kritisch. Dafür ${Math.round(100 - ARTE.sturm * 100)} % weniger Krit-Multiplikator` },
    gletscher: { n: 'Gletscherherz', el: 'wasser', s: 'brust', a: 1, rot: 1, k: 'Artefakt', v: 10.3, t: x => `Alle 5 Sekunden ein Schild von ${x}. Zerbricht er, trifft er den Gegner mit dem ${ARTE.eis}-Fachen` },
    pestkelch: { n: 'Pestkelch', el: 'gift', s: 'guertel', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => `Dein ganzer Schaden wirkt als Gift über 3 Sekunden und ist ${ARTE.pest.toLocaleString('de-DE')}-mal so hoch. Dafür triffst du nie kritisch` },
    blutdurst: { n: 'Blutdurst', el: 'blutung', s: 'hand', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => `Jeder Treffer macht dich ${Math.round(ARTE.durst * 100)} % schneller, bis du doppelt so schnell bist. Dafür 10 % weniger Leben` },
    fessel: { n: 'Seelenfessel', el: 'schatten', s: 'stiefel', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => 'Fällst du, stehst du einmal mit halbem Leben und 50 % mehr Schaden wieder auf. Dafür 25 % weniger Leben' },
    lichtkern: { n: 'Lichtkern', el: 'heilig', s: 'amulett', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => `Deine Treffer geben doppelt so viel Schutzschild, und solange er hält, machst du ${Math.round(ARTE.licht * 100)} % mehr Schaden. Dafür 10 % weniger Leben` },
    weltenbaum: { n: 'Herz des Weltenbaums', el: 'pflanze', s: 'brust', a: 0, rot: 1, k: 'Artefakt', v: 1, t: () => 'Deine Dornen sind doppelt so stark und treffen den Gegner zusätzlich jede Sekunde von selbst. Dafür greifst du 20 % langsamer an' }
  }, ARTE = { vulkan: 1.45, sturm: 0.75, eis: 3, pest: 1.9, durst: 0.06, licht: 0.5 };
  for (const el in DRACHEN) { const D = DRACHEN[el], B = LEG[D.wie]; LEG[D.key] = { ...B, n: D.teil, s: D.s, a: D.a, v: B.v * DRACHE_V, wie: D.wie, drache: 1 }; }
  const ALLEKEYS = Object.keys(LEG), LEGKEYS = ALLEKEYS.filter(k => !LEG[k].rot && !LEG[k].drache), ROTKEYS = ALLEKEYS.filter(k => LEG[k].rot), LNULL = Object.fromEntries(ALLEKEYS.map(k => [k, 0]));
  const LEGCHANCE = 0.03, LEGSICHER = 80; // Chance je Kampf auf einer Elementinsel, spätestens nach so vielen Teilen
  const TRAIT = {
    dornen: { n: 'Dornen', t: 'Jeder deiner Treffer verletzt dich. Wenige harte Treffer sind hier besser.' },
    schild: { n: 'Gepanzert', t: 'Seine Rüstung hat 8 Platten. Jeder Treffer zerstört eine, egal wie hart. Erst dann verliert er Leben, schnelle Waffen sind hier besser.' }, regen: { n: 'Regeneration', t: 'Heilt 1,2 % Leben pro Sekunde.' },
    tor: { n: 'Torwächter', t: 'Sehr viel Leben, schwache Schläge.' }, hart: { n: 'Harte Schläge', t: 'Schlägt viel härter zu. Deine Verteidigung wirkt dafür doppelt.' }
  };
  const BOSS_START = {
    m1: { n: 'Der Rostritter', L: 3, t: 'dornen', hp: 2.7, dps: 0.4, dorn: 5 }, m2: { n: 'Der Knochenbrecher', L: 6, t: 'hart', hp: 3, dps: 2.5 },
    m3: { n: 'Der Torwächter', L: 9, t: 'tor', hp: 5.6, dps: 0.6 }, burg: { n: 'Der vergessene König', L: 10, t: 'schild', hp: 6.5, dps: 1.5 }
  };
  // Elementinseln. brauch = nur dieses Element macht bei Minibossen und Endboss vollen Schaden
  const INSEL = {
    feuer: { n: 'Feuerinsel', brauch: 'wasser', bild: 'Wasser löscht Feuer', fam: 'Dämonen', vor: ['Glut', 'Inferno'], feinde: ['Glutwicht', 'Aschenteufel', 'Feuerhund', 'Schlackengeist', 'Flammenknecht'], minis: ['Der Höllenhund', 'Der Schlackeriese', 'Der Brandstifter'], boss: 'Der Glutfürst', kraft: 'Alle 5 Sekunden trifft dich eine Feuerwelle mit doppeltem Schaden.' },
    gift: { n: 'Giftinsel', brauch: 'pflanze', bild: 'Heilpflanzen brechen das Gift', fam: 'Schlangen und Spinnen', vor: ['Moor', 'Pest'], feinde: ['Giftspinne', 'Sumpfnatter', 'Stachelskorpion', 'Warzenkröte', 'Pestschwarm'], minis: ['Die Spinnenmutter', 'Der Basilisk', 'Der Skorpionkönig'], boss: 'Die Natternkönigin', kraft: 'Ihr Gift wird mit jedem Treffer stärker.' },
    pflanze: { n: 'Pflanzeninsel', brauch: 'feuer', bild: 'Feuer verbrennt Pflanzen', fam: 'Pflanzen', vor: ['Ranken', 'Wurzel'], feinde: ['Sporenpilz', 'Schlingranke', 'Moorblüte', 'Dornbusch', 'Fauler Baum'], minis: ['Der Rankenwürger', 'Der Pilzvater', 'Der Moorkriecher'], boss: 'Die Dornenmutter', kraft: 'Alle 5 Sekunden wächst ihr eine Rinde, die deinen nächsten Treffer abfängt.' },
    heilig: { n: 'Lichtinsel', brauch: 'blutung', bild: 'Klingen durchdringen das Licht', fam: 'Himmelswächter', vor: ['Licht', 'Engels'], feinde: ['Tempelwache', 'Lichtgeist', 'Büßer', 'Goldener Greif', 'Ordensritter'], minis: ['Der Großinquisitor', 'Der Seraph', 'Der Tempelwächter'], boss: 'Der Erzrichter', kraft: 'Fällt er unter halbes Leben, heilt er sich einmal um 15 %.' },
    blutung: { n: 'Blutinsel', brauch: 'gift', bild: 'Gift schwächt Bestien', fam: 'Bestien', vor: ['Krallen', 'Wolfs'], feinde: ['Räudiger Wolf', 'Keiler', 'Blutkrähe', 'Höhlenbär', 'Hyäne'], minis: ['Der Säbelzahn', 'Der Blutbär', 'Der Knochenhirsch'], boss: 'Der Rudelkönig', kraft: 'Unter halbem Leben greift er doppelt so schnell an.' },
    schatten: { n: 'Schatteninsel', brauch: 'heilig', bild: 'Heiliges Licht vertreibt die Schatten', fam: 'Untote', vor: ['Nebel', 'Nacht'], feinde: ['Ghul', 'Blasser Diener', 'Fledermausschwarm', 'Klagegeist', 'Gruftwache'], minis: ['Der Grabwächter', 'Der Nachtalb', 'Der Leichenfürst'], boss: 'Die Blutgräfin', kraft: 'Sie heilt sich mit jedem Treffer.' },
    blitz: { n: 'Blitzinsel', brauch: 'schatten', bild: 'Dunkelheit verschluckt Blitze', fam: 'Sturmwesen', vor: ['Funken', 'Donner'], feinde: ['Funkenwicht', 'Sturmkrähe', 'Wolkengeist', 'Donnerechse', 'Blitzkäfer'], minis: ['Der Donnervogel', 'Der Sturmriese', 'Der Funkenspeier'], boss: 'Der Sturmherold', kraft: 'Er weicht jedem vierten Treffer aus.' },
    wasser: { n: 'Wasserinsel', brauch: 'blitz', bild: 'Wasser leitet Blitze', fam: 'Eiswesen', vor: ['Frost', 'Gletscher'], feinde: ['Eiswicht', 'Tiefenkrabbe', 'Frostwolf', 'Ertrunkener', 'Schneegeist'], minis: ['Der Frostritter', 'Der Tiefenkrake', 'Der Eiskoloss'], boss: 'Der Eiswächter', kraft: 'Alle 6 Sekunden friert er dich für 1 Sekunde ein.' }
  };
  // Der Kreis der Elemente ist am 29.12.2026 von sechs auf acht gewachsen. Angefangene Inseln behalten das Element, mit dem man sie begonnen hat.
  const FRUEHER = { gift: ['feuer', 'Feuer reinigt das Gift'], schatten: ['blutung', 'Klingen treffen Vampire'] };
  let ALTE = {}; const brauchVon = k => ALTE[k] || INSEL[k].brauch, bildVon = k => (ALTE[k] ? FRUEHER[k][1] : INSEL[k].bild);
  const rund = S => S.siege.length > ELKEYS.length || !!S.frei.alle; // alle Inseln erobert
  // Bosse der Elementinseln (31.12.2026): mehr Leben und Schaden, Minibosse mit kleiner Fähigkeit, Endbosse werden unter halbem Leben wütend
  // Werte bei Stufe 20, 60 und 90, dazwischen gleichmäßig. el gleicht aus, dass manche Fähigkeiten schwächer sind. Dracheninseln bleiben ohne diese Werte.
  const HART_BOSS = { zeit: 40, hp: [1.6, 1.35, 1.45], dps: [1.8, 1.45, 1.6], mhp: [1.4, 1.2, 1.3], mdps: [1.7, 1.4, 1.6], el: { pflanze: 1.15, heilig: 1.2, schatten: 1.15, blitz: 1.05, gift: 0.95 } };
  const zwischen = (v, L) => (L <= 60 ? v[0] + (v[1] - v[0]) * Math.max(0, (L - 20) / 40) : v[1] + (v[2] - v[1]) * Math.min(1, (L - 60) / 30));
  // [normal, in Wut, Miniboss]
  const KRAFT = { feuer: [5, 3, 8], gift: [0.04, 0.07, 0.02], pflanze: [5, 3, 8], heilig: [0.15, 0.15, 0.08], blutung: [0.5, 0.5, 0.3], schatten: [0.01, 0.02, 0.005], blitz: [4, 3, 6], wasser: [6, 4, 9] };
  const KLEIN = { feuer: 'Alle 8 Sekunden trifft dich eine Feuerwelle mit doppeltem Schaden.', gift: 'Das Gift wird mit jedem Treffer etwas stärker.', pflanze: 'Alle 8 Sekunden wächst eine Rinde, die deinen nächsten Treffer abfängt.', heilig: 'Unter halbem Leben heilt sich dieser Gegner einmal um 8 %.', blutung: 'Unter 30 % Leben greift dieser Gegner doppelt so schnell an.', schatten: 'Dieser Gegner heilt sich mit jedem Treffer ein wenig.', blitz: 'Dieser Gegner weicht jedem sechsten Treffer aus.', wasser: 'Alle 9 Sekunden friert er dich für 1 Sekunde ein.' };
  const WUT = { feuer: 'die Feuerwelle kommt alle 3 Sekunden', gift: 'das Gift wird fast doppelt so schnell stärker', pflanze: 'die Rinde wächst alle 3 Sekunden', heilig: 'bei einem Viertel Leben heilt er sich noch einmal um 15 %', blutung: 'er schlägt dazu 25 % härter zu', schatten: 'die Heilung ist doppelt so stark', blitz: 'er weicht jedem dritten Treffer aus', wasser: 'er friert dich alle 4 Sekunden ein' };
  const KRAFTNAME = { feuer: 'Feuerwelle', gift: 'Steigendes Gift', pflanze: 'Rinde', heilig: 'Heilung', blutung: 'Raserei', schatten: 'Bluttrank', blitz: 'Ausweichen', wasser: 'Frost' };
  const kraftText = b => (!b.kraft ? '' : b.klein ? KLEIN[b.kraft] : INSEL[b.kraft].kraft);
  const FALSCH = 0.2; // Schaden gegen Bosse einer Elementinsel ohne das passende Element (80 % weniger)
  // Vorlagen für Bosse nach Merkmal
  const VORLAGE = { dornen: { hp: 2.7, dps: 0.5, dorn: 4 }, hart: { hp: 3, dps: 2.3 }, tor: { hp: 5, dps: 0.6 }, schild: { hp: 4.5, dps: 1.2 }, regen: { hp: 3.4, dps: 1.2 } };
  // Karte: x in halben Feldbreiten, y in Reihen. Nachbarn liegen 2 daneben oder 1 schräg darüber/darunter.
  const MAP_START = [
    ['start', 0, 6, 'start', 0], ['f1', 1, 5, '', 1], ['f2', 0, 4, '', 2], ['m1', 1, 3, 'mini', 3], ['a', 3, 3, '', 4],
    ['b', -2, 2, '', 4], ['turm', 0, 2, 'turm', 4], ['c', 2, 2, '', 4], ['d', 4, 2, '', 5],
    ['m2', -3, 1, 'mini', 6], ['e', -1, 1, '', 5], ['f', 1, 1, '', 5], ['schrein', 3, 1, 'schrein', 6],
    ['g', -2, 0, '', 7], ['h', 0, 0, '', 8], ['i', 2, 0, '', 8], ['m3', 4, 0, 'mini', 9],
    ['schatz', -1, -1, 'schatz', 8], ['burg', 1, -1, 'burg', 10], ['j', 3, -1, '', 9]
  ].map(([id, x, y, typ, L]) => ({ id, x, y, typ, L }));
  const tiles = m => Object.fromEntries(m.map(t => [t.id, t]));
  let MAP = MAP_START, TILE = tiles(MAP), BOSS = BOSS_START, HIER = null, DRACHE = false; // HIER = Element der Insel, DRACHE = es ist die Dracheninsel dieses Elements (Name im Spielstand: Element mit einer 2)
  const dist = (a, b) => { const dy = Math.abs(a.y - b.y), dx = Math.abs(a.x - b.x); return dy + Math.max(0, (dx - dy) / 2); };
  const near = (a, b) => dist(a, b) === 1;
  const FEST = [['helm', 1, 0], ['brust', 1, 0], ['neben', 0, 0], ['ring', 0, 1], ['stiefel', 1, 0], ['waffe', 2, 0], ['neben', 1, 0], ['hand', 0, 0], ['hand', 1, 0]];
  const NAMEN = ['Hungrige Ratte', 'Grabräuber', 'Knochenhund', 'Klapperndes Skelett', 'Irrlicht', 'Rostige Rüstung', 'Kellerspinne', 'Verirrter Söldner'];
  const feldKaempfe = () => (DRACHE ? 6 : 3), elVon = k => k.replace(/2$/, ''), istDrache = k => /2$/.test(k), LAGER = 60, LIMIT = 30;

  const burgFelder = () => (HIER ? 12 : 10);
  const zufall = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const DRACHENDPS = 1; // der Atem kommt dazu, dafür schlagen Drachen selbst schwächer zu
  // Baut eine Insel aus ihrer Zufallszahl: 24 Felder, davon Start, Burg, 3 Minibosse, Turm, Schrein, Schatz und Riss
  function baueInsel(el, { seed, base, brauch = INSEL[el].brauch, drache }) {
    const r = zufall(seed), I = { ...INSEL[el], brauch, ...(drache ? { minis: DRACHENMINI, boss: DRACHEN[el].n } : {}) };
    for (;;) {
      const F = [{ x: 0, y: 6, D: 0 }], hat = (x, y) => F.find(t => t.x === x && t.y === y);
      for (let n = 0; F.length < 24 && n < 4000; n++) {
        const t = pick(r, F), [dx, dy] = pick(r, [[1, -1], [-1, -1], [2, 0], [-2, 0], [1, 1], [-1, 1]]), x = t.x + dx, y = t.y + dy;
        if (y < -1 || y > 6 || x < -4 || x > 5 || hat(x, y) || (dy >= 0 && r() < 0.55)) continue; F.push({ x, y, D: 99 });
      }
      for (let k = 0; k < 24; k++) for (const a of F) for (const b of F) if (near(a, b) && b.D > a.D + 1) b.D = a.D + 1;
      const max = Math.max(...F.map(t => t.D)); if (max < 6 || F.length < 24) continue;
      const frei = f => { const a = F.filter(t => t.D && !t.id && f(t)); return a.length ? pick(r, a) : null; }, weit = (t, d) => F.every(o => !o.id || !/^m|burg/.test(o.id) || dist(o, t) >= d);
      F[0].id = 'start'; F[0].typ = 'start'; let ok = true;
      const setze = (id, typ, f) => { const t = frei(f); if (t) { t.id = id; t.typ = typ; } else ok = false; };
      setze('burg', 'burg', t => t.D === max); setze('riss', 'riss', t => t.D <= 2);
      setze('m1', 'mini', t => (t.D === 2 || t.D === 3) && weit(t, 3)); setze('m2', 'mini', t => (t.D === 4 || t.D === 5) && weit(t, 3)); setze('m3', 'mini', t => t.D >= 4 && weit(t, 2));
      setze('turm', 'turm', t => t.D === 2 || t.D === 3); setze('schrein', 'schrein', t => t.D >= 3); setze('schatz', 'schatz', t => t.D >= 3);
      if (!ok) continue;
      let n = 0; for (const t of F) { if (!t.id) { t.id = 'z' + ++n; t.typ = ''; } t.L = t.D ? base + 1 + Math.round((t.D - 1) / (max - 1) * 8) : 0; }
      const M = Object.keys(VORLAGE).sort(() => r() - 0.5), B = {}, T = tiles(F);
      T.m1.L = base + 3; T.m2.L = base + 6; T.m3.L = base + 9; T.burg.L = base + 10;
      const namen = I.minis.slice().sort(() => r() - 0.5);
      ['m1', 'm2', 'm3'].forEach((m, i) => { B[m] = { n: namen[i], L: T[m].L, t: M[i], ...VORLAGE[M[i]], brauch: I.brauch, ...(drache ? {} : { kraft: el, klein: 1 }) }; });
      B.burg = { n: I.boss, L: base + 10, t: M[3], ...VORLAGE[M[3]], brauch: I.brauch, kraft: el }; B.burg.hp *= 1.1; B.burg.dps *= 1.1; if (!drache) B.burg.wut = 1; if (drache) { B.burg.atem = 1; B.burg.hp *= 1.3; B.burg.dps *= DRACHENDPS; }
      // Der Wunschschrein bekommt ein leeres Feld nahe am Start, mit eigenem Zufall, damit schon begonnene Inseln gleich bleiben
      const w = zufall(seed + 7), leer = F.filter(t => !t.typ && t.D >= 1), nah = Math.min(...leer.map(t => Math.abs(t.D - 2))); pick(w, leer.filter(t => Math.abs(t.D - 2) === nah)).typ = 'wunsch';
      // Auf einem unscheinbaren Feld liegt ein Rezept der Insel, ebenfalls mit eigenem Zufall
      const z = zufall(seed + 11), still = F.filter(t => !t.typ && t.D >= 1), tief = still.filter(t => t.D >= 3); pick(z, tief.length ? tief : still).rez = pick(z, LEGKEYS.filter(k => LEG[k].el === el));
      return { MAP: F, TILE: T, BOSS: B };
    }
  }
  // Eine eroberte Insel wächst mit: Ihre Gegner sind so stark wie die der zuletzt eroberten. So geben sie auch später gute Beute und mehr Essenz.
  const inselBase = (S, k) => { const b = S.inseln[k] ? S.inseln[k].base : 10 * S.siege.length; return S.siege.includes(k) ? Math.max(b, 10 * (S.siege.length - 1)) : b; };
  const drachenOffen = S => ELKEYS.every(k => S.siege.includes(k)), schuppen = S => S.siege.filter(istDrache).length;
  // Stellt Karte und Bosse auf die Insel des Spielstands um
  function lande(S) {
    HIER = S.insel === 'start' ? null : elVon(S.insel); DRACHE = istDrache(S.insel); ALTE = {}; for (const k in S.inseln) if (S.inseln[k].brauch) ALTE[k] = S.inseln[k].brauch; if (DRACHE) delete ALTE[HIER];
    if (!HIER) { MAP = MAP_START; TILE = tiles(MAP); BOSS = BOSS_START; } else ({ MAP, TILE, BOSS } = baueInsel(HIER, { ...S.inseln[S.insel], base: inselBase(S, S.insel), drache: DRACHE }));
  }
  function reise(S, ziel) {
    if (ziel === S.insel) return; const { done, fort, versuche } = S; S.inseln[S.insel] = { ...S.inseln[S.insel], done, fort, versuche, ziel: S.ziel };
    if (!S.inseln[ziel]) S.inseln[ziel] = { seed: 1 + Math.floor(Math.random() * 1e9), base: 10 * S.siege.length, done: ['start'], fort: {}, versuche: {}, ziel: 'start' };
    const n = S.inseln[ziel]; S.insel = ziel; S.done = n.done; S.fort = n.fort; S.versuche = n.versuche; S.ziel = n.ziel; lande(S);
  }
  const rnd = Math.random;
  const g = L => Math.pow(1.03, L), eg = L => Math.pow(1.04, L);
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const macht = it => it.L + 2 * it.up;
  const slotOf = it => (it.r === 4 ? ['arte'] : it.s === 'ring' ? ['ring1', 'ring2'] : [it.s]);
  const art = it => ARTEN[it.s][it.a];
  function name(it) {
    if (it.leg) return LEG[it.leg].n; if (it.n) return it.n; const n = zweihand(it) && art(it).n2 || art(it).n, p = it.el && it.r ? INSEL[it.el].vor[it.r - 1] : RAR[it.r].pre;
    if (n === 'Helm' && !p) return 'Eisenhelm';
    return p ? p + n.toLowerCase() : n;
  }
  const BEUTE = { brauch: 0.4, hier: 0.3 }; // Meisterschaften auf einer Elementinsel: gegen ihre Bosse, ihr eigenes Element, sonst eines der anderen vier
  const SCHULTREUE = 0.7;
  const PROZENT = ['kraft', 'zauber', 'cc', 'cd', 'as', 'ls', ...ELKEYS], RATE = 2;
  let RIFTL = null; // Stufe des Rifts, solange du eines ansiehst oder darin kämpfst
  const stufe = () => (RIFTL || TILE.burg.L) - 5; // gerechnet wird mit der mittleren Stufe der Insel
  const proPunkt = (k, L = stufe()) => (ATTR[k].rate || RATE) * eg(L - 5); // so viele Punkte sind 1 %
  const punkteVon = (k, v, m) => Math.max(1, Math.round(v * proPunkt(k, m)));
  // Die legendäre Kraft eines Teils: Zahl am Teil und Wirkung auf dieser Insel. Zweihänder zählen doppelt.
  function legende(it) {
    const D = LEG[it.leg]; if (!D) return null; const f = it.lq * (zweihand(it) ? ZWEI.attr : 1), n = v => (Math.round(v * 10) / 10).toLocaleString('de-DE');
    if (!D.pkt) { const x = D.v * g(macht(it)) * f; return { key: it.leg, k: D.k, el: D.el, rot: D.rot, x, w: x, t: D.t(D.d && x < 20 ? n(x) : n(Math.round(x))) }; }
    const a = D.attr || 'cc', x = punkteVon(a, D.v * it.lq, macht(it)) * (zweihand(it) ? ZWEI.attr : 1), w = Math.min(x / proPunkt(a) / (D.je || 1), D.max || 1e9); return { key: it.leg, k: D.k, el: D.el, x, w, t: D.t(n(x), D.je ? n(w) : Math.round(w)) };
  }
  // Sucht ein legendäres Teil aus: auf Wunsch für einen Platz, sonst nach den Elementen der Insel
  function waehleLeg(r, o) {
    if (o.s) { const a = LEGKEYS.filter(k => LEG[k].s === o.s), b = a.filter(k => LEG[k].el === o.nurEl); return pick(r, b.length ? b : a); }
    const x = r(), e = !o.el ? pick(r, ELKEYS) : x < BEUTE.brauch || o.el.riss ? o.el.brauch : x < BEUTE.brauch + BEUTE.hier ? o.el.hier : pick(r, ELKEYS.filter(k => k !== o.el.brauch && k !== o.el.hier)); return pick(r, LEGKEYS.filter(k => LEG[k].el === e));
  }
  function makeItem(r, L, o = {}) {
    if (o.r >= 3) { const leg = o.leg || waehleLeg(r, o); o = { ...o, leg, s: LEG[leg].s, a: LEG[leg].a, nurEl: o.nurEl || LEG[leg].el }; }
    const s = o.s || pick(r, ['waffe', 'neben', 'helm', 'brust', 'hand', 'guertel', 'stiefel', 'amulett', 'ring', 'ring']);
    // el = Gewichte der Elemente auf dieser Insel
    const mst = o.nurEl && o.r >= 3 && o.m ? true : o.m && (s === 'waffe' || r() < (o.m === true ? MEISTER.chance : o.m)), schule = k => (ANGRIFF.includes(k) ? ANGRIFF : MAGIE); let el = null;
    if (mst && o.nurEl) el = o.nurEl;
    else if (mst && o.el) { const x = r(); el = x < BEUTE.brauch || o.el.riss ? o.el.brauch : x < BEUTE.brauch + BEUTE.hier ? o.el.hier : pick(r, ELKEYS.filter(k => k !== o.el.brauch && k !== o.el.hier)); }
    else if (mst) el = pick(r, ELKEYS);
    // Jede Waffe kann jedes Element tragen, zu 70 % passt sie aber zu dessen Schule
    if (el && s === 'waffe' && !o.leg) { const treu = r() < SCHULTREUE; if (o.a == null) o = { ...o, a: pick(r, (schule(el) === ANGRIFF) === treu ? [0, 1, 2] : [3, 4]) }; else if (!o.el && !o.nurEl) el = pick(r, treu ? ARTEN.waffe[o.a].el : ARTEN.waffe[o.a].el === ANGRIFF ? MAGIE : ANGRIFF); }
    const a = o.a != null ? o.a : Math.floor(r() * ARTEN[s].length);
    const x = r(), rar = o.r != null ? o.r : x < 0.12 ? 2 : x < 0.45 ? 1 : 0;
    const n = rar === 0 ? 1 : rar === 1 ? 2 + (r() < 0.5) : 3 + (r() < 0.5); // Legendäres und Artefakte haben so viele Werte wie Episches, dazu ihre Kraft
    const pool = POOL[s].slice(), at = [];
    while (at.length < n && pool.length) {
      const k = pool.splice(Math.floor(r() * pool.length), 1)[0], A = ATTR[k], art = schutzwert(k); if (at.filter(x => schutzwert(x[0]) === art).length >= (art ? GRENZEN.schutz : GRENZEN.angriff)) continue;
      at.push([k, A.a + (A.b - A.a) * r()]);
    }
    if (mst) at[at.length < n ? at.length : at.length - 1] = [el, MEISTER.a + (MEISTER.b - MEISTER.a) * r()];
    // Zwei Meisterschaften: die zweite ersetzt einen anderen Angriffswert und ist so wahrscheinlich wie jeder andere, der dort stehen könnte. Auf der Startinsel, an der Quelle und beim Wunsch gibt es sie nicht.
    const ang = at.map((x, n) => n).filter(n => at[n][0] !== el && !schutzwert(at[n][0]));
    if (mst && (o.el ? !o.el.riss : o.leg) && r() < ang.length / (POOL[s].filter(k => !schutzwert(k)).length + 1)) {
      const paar = o.el ? [o.el.brauch, o.el.hier].filter(k => k !== el) : [];
      at[pick(r, ang)] = [paar.length && r() < 0.5 ? pick(r, paar) : pick(r, ELKEYS.filter(k => k !== el)), MEISTER.a + (MEISTER.b - MEISTER.a) * r()];
    }
    // Angriffs- oder Zauberkraft ist unabhängig von der Meisterschaft, bei Waffen zu 70 % die ihrer Schule
    const magisch = o.m ? r() < (s === 'waffe' ? (ARTEN.waffe[a].el === MAGIE ? SCHULTREUE : 1 - SCHULTREUE) : 0.5) : false;
    if (magisch) for (const x of at) if (x[0] === 'kraft') x[0] = 'zauber';
    return { id: 0, s, a, r: rar, L: Math.max(1, L), q: o.q || 0.75 + 0.25 * r(), up: 0, at, ...(o.el && el ? { el } : {}), ...(o.leg ? { leg: o.leg, lq: 0.75 + 0.25 * r() } : {}), ...(s === 'waffe' && o.h !== 1 && ARTEN[s][a].zwei ? { h: o.h || (r() < ARTEN[s][a].zwei ? 2 : 1) } : {}) };
  }
  // Meisterwert: selten liegt ein Wert weit über seiner Spanne. Erst nach sechs besiegten Endbossen. Ein solcher Wert trägt eine 1 an dritter Stelle.
  const STERN = { ab: 6, chance: 0.08, mal: 1.5 };
  function meistern(S, it, r) { if (S.siege.length >= STERN.ab && r() < STERN.chance) { const x = pick(r, it.at); x[1] = ATTR[x[0]].b * STERN.mal; x[2] = 1; } return it; }
  const stern = it => it.at.some(x => x[2]);
  const NULL = Object.fromEntries(ELKEYS.map(k => [k, 0]));
  const attrWert = (it, a, v) => (ATTR[a].flach ? v * g(macht(it)) * it.q : punkteVon(a, v, macht(it))) * (zweihand(it) ? ZWEI.attr : 1);
  // Werte eines einzelnen Teils bei seiner jetzigen Machtstufe, Attribute in Punkten
  function itemStats(it) {
    const k = g(macht(it)), b = art(it), z = zweihand(it), o = { dps: (b.dps || 0) * k * it.q * (z ? ZWEI.dps : 1), hp: (b.hp || 0) * k * it.q, arm: (b.arm || 0) * k * it.q, kraft: 0, zauber: 0, cc: 0, cd: 0, as: 0, ls: 0, reg: 0, dor: 0, sch: 0, ...NULL };
    for (const [a, v] of it.at) o[a] += attrWert(it, a, v);
    return o;
  }
  const beidhaendig = (S, G) => !!(S.items[G.waffe] && zweihand(S.items[G.waffe]));
  // Talente: drei Zweige, von oben nach unten. Jeder Punkt gibt dazu 4 % Schaden und Leben.
  const WUCHT = { je: 4, mal: 1.5, s: 0.01, max: 0.15 }; // Magie, Stufe 3 und 6: jeder vierte Treffer stärker, Schaden steigt im Lauf des Kampfes
  const TALENT = {
    magie: { n: 'Magie', i: 'blitz', k: ['+10 % Schaden', '+15 % Meister\u00adschaft', '4. Treffer stärker', '+30 % Krit-Multi', 'Effekte doppelt', 'Immer stärker'], t: ['10 % mehr Schaden mit Feuer, Blitz, Wasser und Heilig', 'Deine Meisterschaft zählt 15 % mehr', 'Jeder vierte Treffer macht 50 % mehr Schaden', '30 % mehr Krit-Multiplikator', 'Deine Element-Effekte sind doppelt so stark', 'Dein Schaden steigt im Kampf jede Sekunde um 1 %, höchstens um 15 %'] },
    angriff: { n: 'Angriff', i: 'schwert', k: ['+10 % Schaden', '+8 % Tempo', '2 Platten je Treffer', 'Krit macht schneller', 'Starkes Ende', 'Doppelter Krit'], t: ['10 % mehr Schaden mit Blutung, Gift, Schatten und Pflanze', '8 % mehr Angriffstempo', 'Jeder Treffer zerstört zwei Rüstungsplatten statt einer', 'Krits verkürzen den nächsten Schlag um 30 %', '20 % mehr Schaden gegen Gegner unter halbem Leben', 'Nach einem Krit ist auch der nächste Treffer kritisch, höchstens alle 5 Sekunden'] },
    leben: { n: 'Überleben', i: 'neben', k: ['+10 % Leben', '+25 % Schutz\u00adwerte', '1. Schlag verfehlt', 'Heilung doppelt', '+3 Sek. bei Bossen', 'Einmal überleben'], t: ['10 % mehr Leben', 'Regeneration, Dornen und Schutzschild wirken 25 % stärker', 'Der erste Schlag des Gegners verfehlt dich', 'Jede Heilung wirkt unter halbem Leben doppelt', '3 Sekunden mehr Zeit bei Bossen', 'Der erste tödliche Treffer lässt dich mit 1 Leben stehen'] }
  };
  // Hybrid steht allen Zweigen offen: Das zweite Element zählt mit, wenn es mindestens halb so stark ist wie das erste
  const HYBRID = { ab: 3, anteil: 0.5, t: 'Deine zwei stärksten Elemente zählen, das zweite ab halber Stärke des ersten.' };
  const vergeben = S => S.tal.magie + S.tal.angriff + S.tal.leben + S.tal.hybrid;
  // Erfahrung: Jeder Sieg zählt 1, Bosse mehr. Gegner weit unter deinem Level bringen kaum noch etwas. Alle 3 Level gibt es einen Talentpunkt, das Level selbst gibt keine Werte.
  const XP = { level: 15, je: 3, stufe: 3.4, mini: 3, burg: 10, rift: 10, frei: 6, abfall: 15, min: 0.05 };
  const level = S => 1 + Math.floor(S.xp / XP.level + 1e-9), xpTeil = S => S.xp / XP.level - level(S) + 1;
  const talentpunkte = S => Math.floor(level(S) / XP.je), punkte = S => talentpunkte(S) - vergeben(S);
  function erfahre(S, L, n, out) { // L = Stufe des Gegners, n = wie viel er zählt
    const a = level(S), p = talentpunkte(S), f = Math.max(XP.min, Math.min(1, 1 - (XP.stufe * (a - 1) - XP.frei - L) / XP.abfall));
    S.xp += n * f; out.xp = (out.xp || 0) + n * f; const b = level(S); if (b > a) out.level = b; if (talentpunkte(S) > p) { out.talent = talentpunkte(S) - p; if (out.neu) out.neu.push('talent'); }
  }
  function stats(S, gear) {
    const s = werte(S, gear); if (!S.tal.hybrid || !s.el) return s;
    const e2 = element({ ...s, [s.el]: 0 }); if (!e2 || s[e2] < s[s.el] * HYBRID.anteil) return s;
    const t = werte(S, gear, e2), [a, b] = t.show > s.show ? [t, s] : [s, t]; a.alt = b; return a;
  }
  // Mit dem Hybrid-Talent wirkt gegen einen Boss von selbst das passende Element
  const fuer = (s, e) => (s.alt && e.brauch && s.el !== e.brauch && s.alt.el === e.brauch ? s.alt : s);
  const krit = s => Math.min(s.cc, s.immer ? 100 : 75);
  // Segen vom Schrein, je 20 Kämpfe: Zahlen in Prozent, reg und schild als Teil des Lebens
  const SEGEN = { n: 20, krit: 25, multi: 80, tempo: 25, effekt: 2.5, reg: 0.015, schild: 0.25, KAMPF: ['schaden', 'leben', 'krit', 'multi', 'tempo', 'reg', 'schild', 'effekt'], BEUTE: ['glueck', 'essenz', 'erfahrung', 'splitter'], min: 1.1 };
  const segen = (S, k) => !!(S.segen && S.segen.n > 0 && S.segen.k === k);
  const segenAb = S => { if (S.segen && S.segen.n > 0) S.segen.n--; }; // ein Rift oder Raid zählt als ein Kampf
  // Der Schrein zieht einen Segen, ohne Auswahl. Im Topf sind nur solche, die gerade etwas bringen: Kampfsegen müssen dem jetzigen Set wirklich helfen.
  function segenZiehen(S, r = rnd) {
    const alt = S.segen, mit = k => { S.segen = k ? { k, n: 1 } : null; const w = wert(stats(S)); S.segen = alt; return w; }, w0 = mit('');
    return pick(r, [...SEGEN.KAMPF.filter(k => mit(k) >= w0 * SEGEN.min), ...SEGEN.BEUTE.filter(k => (k !== 'essenz' || HIER) && (k !== 'splitter' || S.frei.schmiede))]);
  }
  let PLUS = null; // Probe: Was wäre mit ein paar Punkten mehr? [Wert, Punkte]
  const mitPlus = (S, k, n) => { PLUS = [k, n]; try { return stats(S); } finally { PLUS = null; } };
  function werte(S, gear, wahl) {
    const o = { dps: 0, hp: 60, arm: 0, kraft: 0, zauber: 0, cc: 0, cd: 0, as: 0, ls: 0, reg: 0, dor: 0, sch: 0, rate: 1.25, w: null, ...NULL }, K = { ...LNULL }; let hatLeg = false;
    const G = gear || S.gear, zwei = beidhaendig(S, G);
    for (const s of SLOTS) {
      const it = S.items[G[s]]; if (!it || (s === 'neben' && zwei)) continue;
      const x = itemStats(it); for (const k in x) o[k] += x[k];
      if (it.leg) { hatLeg = true; const l = legende(it), D = LEG[it.leg]; if (D.attr) o[D.attr] += l.x; else K[D.wie || it.leg] = Math.min(K[D.wie || it.leg] + l.w, D.max || 1e9); }
      if (s === 'waffe') { o.rate = art(it).rate; o.w = art(it).n; }
    }
    if (PLUS) o[PLUS[0]] += PLUS[1];
    o.pkt = {}; for (const k of PROZENT) { o.pkt[k] = o[k]; o[k] /= proPunkt(k); } o.cc += 5; o.cd += 50;
    const d0 = o.dps, h0 = o.hp;
    const SG = S.segen && S.segen.n > 0 ? S.segen.k : ''; if (SG === 'schaden') o.dps *= 1.2; if (SG === 'leben') o.hp *= 1.2; if (SG === 'krit') o.cc += SEGEN.krit; if (SG === 'multi') o.cd += SEGEN.multi; if (SG === 'tempo') o.as += SEGEN.tempo;
    const T = o.tal = S.tal, tp = vergeben(S);
    o.el = wahl || element(o); o.meister = o.el ? o[o.el] * (T.magie > 1 ? 1.15 : 1) : 0;
    o.dps *= 1 + 0.04 * tp; o.hp *= (1 + 0.04 * tp) * (T.leben > 0 ? 1.1 : 1); if (T.leben > 1) for (const k of ['reg', 'dor', 'sch']) o[k] *= 1.25; if (T.magie > 3) o.cd += 30; if (T.angriff > 1) o.as += 8;
    if ((T.magie && MAGIE.includes(o.el)) || (T.angriff && ANGRIFF.includes(o.el))) o.dps *= 1.1;
    if (K.sturmkern) { o.cc = 100; o.immer = true; o.cd *= ARTE.sturm; } if (K.pestkelch) o.cc = 0; if (K.blutdurst) o.hp *= 0.9; if (K.fessel) o.hp *= 0.75; if (K.lichtkern) o.hp *= 0.9;
    const staerke = (1 + (MAGIE.includes(o.el) ? o.zauber : o.kraft) / 100) * (1 + o.meister / 100);
    o.hit = o.dps / o.rate * staerke;
    o.rate *= (1 + Math.min(o.as, 100) / 100) * (K.weltenbaum ? 0.8 : 1);
    o.avg = o.hit * (1 + krit(o) / 100 * o.cd / 100);
    o.show = o.avg * o.rate; // Schaden pro Sekunde für die Anzeige
    // Schutzwerte: Heilung und Schild wachsen mit den Talenten für Leben, Dornen mit deinem Schaden
    o.eff = effekte(o); if (T.magie > 4) { for (const k of ELKEYS) o.eff[k] *= 2; o.eff.wasser = Math.min(0.5, o.eff.wasser); } if (SG === 'effekt') { for (const k of ELKEYS) o.eff[k] *= SEGEN.effekt; o.eff.wasser = Math.min(0.6, o.eff.wasser); } if (K.lichtkern) o.eff.heilig *= 2; o.reg *= o.hp / h0; o.sch *= o.hp / h0; if (SG === 'reg') o.reg += o.hp * SEGEN.reg; if (SG === 'schild') o.sch += o.hp * SEGEN.schild; o.dorn = o.dor * (d0 ? o.dps / d0 : 1) * staerke;
    if (hatLeg) { // feste Zahlen der legendären Kräfte wachsen wie der Grundschaden und das Leben
      const md = (d0 ? o.dps / d0 : 1) * staerke, mh = o.hp / h0;
      if (K.gletscher) o.eisSchlag = K.gletscher * md * ARTE.eis;
      for (const k of LEGKEYS.concat('gletscher')) if (K[k] && !LEG[k].pkt) K[k] *= ['eis', 'gezeiten', 'pakt', 'gletscher', 'gebet', 'aureole', 'rinde'].includes(k) ? mh : md;
      o.leg = K; o.reg += K.rinde;
    }
    { const x = zusatz(o); o.show = (o.show * (K.blutdurst ? 1 + Math.min(0.6, o.rate * 0.35) : 1) * x.blitz + x.D + x.R * 6 + x.einmal / 12) * x.f / x.rest * x.mal; }
    o.show += o.dorn / TAKT; o.barriere = o.hp * SCHILDMAX + o.sch; // so groß kann der Schild aus Treffern werden
    return o;
  }
  // Legendäre Kräfte im Schnitt: D = Schaden pro Sekunde, R = Zuwachs je Sekunde, einmal = Einzelschaden, f und rest = Verstärkung
  function zusatz(s) {
    const K = s.leg || LNULL, F = s.eff, h = s.rate, c = krit(s) / 100, N = stacheln(s), kd = K.blutdorn ? 1 + c * s.cd / 100 : 1, voll = s.sch || F.heilig ? 0.6 : K.gebet || K.eis || K.gezeiten || K.aureole ? 0.4 : 0;
    return { blitz: 1 + F.blitz / 3, D: F.feuer + F.blutung * (1 - Math.exp(-h * c * EFFDAUER)) + K.schmied / 4 + K.zunder + K.asche * Math.min(3, h * c * 4) + K.himmel * h * c + K.donner / 5 + K.seuche * h / 10 + K.rudel * (1 - Math.exp(-h * c * 3)) + K.krallen * h + K.seelen * h / 2 + (s.eisSchlag || 0) / 6
        + (N * kd - s.dorn) / TAKT + K.ranke / 100 * N * h + (K.weltenbaum ? N * kd : 0) + K.wurzel / 5 + K.strafe * h * voll + (voll ? K.vergelt / 7 : 0),
      R: (F.gift + K.natter) * h + K.sporen, einmal: K.phiole, mal: (K.vulkanherz ? ARTE.vulkan : 1) * (K.pestkelch ? ARTE.pest : 1) * (K.fessel ? 1.1 : 1) * (K.lichtkern ? 1 + ARTE.licht * 0.7 : 1), warte: K.vulkanherz ? 1.5 : K.pestkelch ? 1.5 : 0, f: 1 + K.reisser / 100, rest: 0.7 + 0.3 / (1 + K.henker / 100), ruhe: (1 - F.wasser) * (1 - K.frost / 100) * (1 - K.laehm / 6) * (K.donner || K.wurzel ? 0.9 : 1) };
  }
  // Normale Gegner auf den Elementinseln halten mit steigender Stufe mehr aus, damit sie nicht mit einem Treffer fallen. Gerüstete dauern ohnehin länger.
  const FELDHP = { von: 1.3, bis: 2.4, L0: 10, L1: 70 };
  const feldHp = (L, t) => { const f = FELDHP.von + (FELDHP.bis - FELDHP.von) * Math.max(0, Math.min(1, (L - FELDHP.L0) / (FELDHP.L1 - FELDHP.L0))); return t === 'schild' ? 1 : t === 'tor' ? 1.6 * (1 + (f - 1) / 2) : f; };
  function enemy(id, r) {
    // Bosse lassen weniger nach als normale Gegner, weil legendäre Kräfte dazukommen
    const ab = HIER ? Math.max(0, TILE[id].L - 10) : 0, K = HIER ? 1.35 * Math.pow(BOSS[id] ? 0.9985 : 0.996, ab) : 1, KD = HIER ? 1.05 * Math.pow(BOSS[id] ? 0.993 : 0.99, ab) : 1;
    if (BOSS[id]) { const b = BOSS[id], k = eg(b.L), H = HART_BOSS, hart = b.klein || b.wut, el = H.el[b.kraft] || 1, XH = hart ? zwischen(b.klein ? H.mhp : H.hp, b.L) : 1, XD = hart ? zwischen(b.klein ? H.mdps : H.dps, b.L) * (b.klein ? (1 + el) / 2 : el) : 1; return { id, boss: 1, klein: b.klein, wut: b.wut, lim: hart ? H.zeit : 0, n: b.n, L: b.L, t: b.t, dorn: b.dorn, brauch: b.brauch, kraft: b.kraft, atem: b.atem, hp: XH * 95 * k * K * b.hp * (b.t === 'tor' ? 1.6 : 1), dps: XD * 7.5 * k * KD * b.dps * (b.t === 'tor' ? 0.4 : 1) }; }
    const L = TILE[id].L, k = eg(L), t = L < 4 ? null : pick(r, Object.keys(TRAIT));
    return { id, n: pick(r, HIER ? INSEL[HIER].feinde : NAMEN), L, t, hp: 95 * k * K * 0.65 * (HIER ? feldHp(L, t) : t === 'tor' ? 1.6 : 1), dps: 7.5 * k * KD * (L < 2 ? 0.9 : 1.55) * (t === 'tor' ? 0.4 : 1) };
  }
  const dornen = e => (e.t === 'dornen' ? 0.81 * eg(e.L) * (e.dorn || 1) : 0), PLATTEN = { boss: 8, feld: 5 }, // Platten der Rüstung: Bosse und normale Gegner
    platten = e => (e.t !== 'schild' ? 0 : e.boss ? PLATTEN.boss : PLATTEN.feld);
  const schutz = (e, s) => { const a = s.arm * (e.t === 'hart' ? 2 : 1); return 1 - a / (a + 30 * eg(e.L)); };
  const passt = (e, s) => (!e.brauch || s.el === e.brauch ? 1 : FALSCH);
  const zeit = (e, s) => ((e && e.lim) || LIMIT) + (s.tal.leben > 4 ? 3 : 0);
  // Schätzung vor dem Kampf: wie lange brauchst du, wie lange hältst du durch
  function schaetze(s, e) {
    s = fuer(s, e);
    const M = s.tal.magie, A = s.tal.angriff;
    let dps = s.avg * s.rate * passt(e, s) * (M > 2 ? 1 + (WUCHT.mal - 1) / WUCHT.je : 1) * (M > 5 ? 1.08 : 1) * (A > 3 ? 1 + 0.3 * krit(s) / 100 : 1) * (A > 4 ? 1.1 : 1) * (e.kraft === 'blitz' ? 0.75 : e.kraft === 'wasser' ? 0.86 : e.kraft === 'pflanze' ? 1 - Math.min(0.3, 0.2 / s.rate) : 1); const X = zusatz(s), K = s.leg || LNULL, pa = passt(e, s), roh = dps * X.blitz; dps = roh;
    if (K.blutdurst) dps *= 1 + Math.min(0.6, s.rate * 0.35); X.f *= X.mal;
    dps = (dps + (X.D + s.dorn / TAKT) * pa) * X.f; const R = X.R * pa * X.f, EH = Math.max(1, e.hp * (e.kraft === 'heilig' ? 1.15 : 1) * X.rest - X.einmal * pa * X.f);
    if (e.t === 'regen') dps -= e.hp * 0.012; if (e.kraft === 'schatten') dps -= e.hp * 0.01 / TAKT;
    const T0 = R > 0 ? (-dps + Math.sqrt(dps * dps + 2 * R * EH)) / R : dps <= 0 ? 999 : EH / dps;
    const T = T0 >= 999 ? 999 : Math.max(0.5, T0 + X.warte + Math.ceil(platten(e) / (A > 2 ? 2 : 1)) / s.rate);
    const hm = s.tal.leben > 3 ? 1.4 : 1; // Heilung zählt unter halbem Leben doppelt
    let inc = e.dps * (e.t === 'hart' ? 1.25 : 1) * schutz(e, s) * (e.kraft === 'feuer' ? 1.3 : e.kraft === 'blutung' ? 1.4 : e.kraft === 'gift' ? 1 + 0.04 * Math.min(T, 40) / TAKT / 2 : 1) * X.ruhe - (heilt(s) * hm + s.eff.heilig) * roh - (K.gezeiten + K.gletscher) / 5 - K.gebet / 4;
    inc += dornen(e) * s.rate - s.reg * hm + (e.atem ? s.hp * ATEM.teil / ATEM.alle : 0);
    return { T, halt: inc <= 0 ? 999 : (s.hp * (K.fessel ? 1.7 : 1) + K.eis + K.pakt + K.aureole + s.sch) / inc + (s.tal.leben > 2 ? TAKT : 0) + K.winter };
  }
  const note = z => Math.min(z.halt, LIMIT) / z.T; // ab 1 sollte es klappen
  const TAKT = 1.6;
  // von = { hp, max, einmal } für Rifts: mitgenommenes Leben, restliche Zeit und verbrauchte Rettungen
  function fight(s, e, r, von = {}) {
    s = fuer(s, e); const KR = KRAFT[e.kraft], stark = () => KR[e.klein ? 2 : wuetend ? 1 : 0]; let wuetend = false, rast = e.kraft === 'blutung' && !e.wut; // Fähigkeit des Bosses: normal, in Wut oder klein
    const log = []; log.push = o => { o.sg = schild; o.zu = [F.feuer ? brandBis : -1, F.blutung ? wunde : -1, landet]; /* für die Zeichen im Kampf: Brand bis, Wunde bis, Treffer mit Wirkung */ return Array.prototype.push.call(log, o); }; const M = s.tal.magie, A = s.tal.angriff, U = s.tal.leben, f = passt(e, s);
    const einmal = von.einmal || {}; let hp = von.hp || s.hp, eh = e.hp, t1 = 1 / s.rate * 0.8, t2 = TAKT, shield = platten(e), verl = 0, last = 0, t = 0, nr = 0, schlag = 0, welle = 5, frost = 6, sicher = false, serie = -9, zaeh = U > 5 && !einmal.zaeh;
    const F = s.eff, K0 = s.leg || LNULL; const N = stacheln(s), stich0 = () => N * (K.blutdorn && r() * 100 < krit(s) ? 1 + s.cd / 100 : 1); let rache = 0, borke = 5, zweite = e.kraft === 'heilig', dritte = zweite && e.wut, aureole = K0.aureole, brandBis = -1, wunde = -1, giftig = 0, landet = 0;
    const K = s.leg || LNULL, W = K ? 1 + K.reisser / 100 : 1, brand = []; let takt = 1, faust = 4, natter = 0, blut = -1, brennt = false, phiole = K && K.phiole, pakt = K && K.pakt, schild = von.schild == null ? (K ? K.eis : 0) + s.sch : von.schild, geheilt = 0; // im Rift bleibt vom Schild nur, was der letzte Kampf übrig ließ
    if (K && K.winter) { t2 += K.winter; log.push({ t: 0, leg: LEG.winter.k, was: `${LEG.winter.k}: eingefroren`, eh, hp }); }
    if (schild && von.schild == null) log.push({ t: 0, leg: K && K.eis ? LEG.eis.k : ATTR.sch.n, schild, eh, hp });
    // Artefakte: gesammelter Schaden, Gift statt Treffern, Eisschild, Wiederaufstehen
    let topf = 0, wut = 1, eis = 0, fessel = K && K.fessel && !einmal.fessel; const kelch = [], still = !!(K && (K.vulkanherz || K.pestkelch));
    const entlade = () => { if (topf > 0) { eh -= topf; log.push({ t, leg: LEG.vulkanherz.n, d: topf, gross: 1, eh: Math.max(0, eh), hp }); topf = 0; } };
    const tut = d => { if (still && K.vulkanherz) topf += d * ARTE.vulkan; else if (still) kelch.push({ d: d * ARTE.pest / 3, n: 3 }); else eh -= d; };
    const ziel = () => (K ? wut * W * (K.lichtkern && schild > 0 ? 1 + ARTE.licht : 1) * (eh < e.hp * 0.3 ? 1 + K.henker / 100 : 1) : 1);
    const mehr = () => (U > 3 && hp < s.hp / 2 ? 2 : 1); // Talent: Heilung wirkt unter halbem Leben doppelt
    const danach = () => { // Kräfte, die bei wenig Leben auslösen
      if (phiole && eh > 0 && eh < e.hp * 0.3) { const d = phiole * f * ziel(); phiole = 0; tut(d); log.push({ t, leg: LEG.phiole.k, d, eh: Math.max(0, eh), hp: Math.max(0, hp) }); }
      if (pakt && hp > 0 && hp < s.hp * 0.3) { const heil = Math.min(pakt * mehr(), s.hp - hp); pakt = 0; hp += heil; log.push({ t, leg: LEG.pakt.k, heil, eh: Math.max(0, eh), hp }); }
      if (aureole && hp > 0 && hp < s.hp / 2) { schild += aureole; log.push({ t, leg: LEG.aureole.k, schild: aureole, eh: Math.max(0, eh), hp }); aureole = 0; }
      if (e.wut && !wuetend && eh > 0 && eh < e.hp / 2) { wuetend = true; log.push({ t, wut: 1, was: 'Der Endboss wird wütend', eh, hp: Math.max(0, hp) }); }
      if (rast && eh > 0 && eh < e.hp * stark()) { rast = false; log.push({ t, was: 'Raserei', eh, hp: Math.max(0, hp) }); }
      if (dritte && !zweite && eh > 0 && eh < e.hp / 4) { dritte = false; eh += e.hp * 0.15; log.push({ t, was: 'Er heilt sich', eh, hp: Math.max(0, hp) }); }
      if (zweite && eh > 0 && eh < e.hp / 2) { zweite = false; eh += e.hp * stark(); log.push({ t, was: 'Er heilt sich', eh, hp: Math.max(0, hp) }); }
    };
    const max = von.max || (e.boss ? zeit(e, s) : 60), ende = o => ({ t, log, hp: Math.max(0, hp), schild: Math.max(0, schild), rest: Math.max(0, eh) / e.hp, verl: verl / s.hp, f, ...o });
    for (;;) {
      if (e.kraft === 'wasser' && t1 > frost) { t1 = Math.max(t1, frost + 1); log.push({ t: frost, was: 'Du bist eingefroren', eh: Math.max(0, eh), hp }); frost += stark(); }
      const tick = takt < Math.min(t1, t2), me = t1 <= t2; t = tick ? takt : me ? t1 : t2;
      if (t > max) { t = max; break; }
      if (e.t === 'regen') { eh = Math.min(e.hp, eh + e.hp * 0.012 * (t - last)); } if (s.reg) { const x = Math.min(s.hp - hp, s.reg * mehr() * (t - last)); hp += x; geheilt += x; } last = t;
      if (tick) { // jede Sekunde: Brand, Gift, Blutung und alles, was in festen Abständen auslöst
        if (e.atem && Math.round(t) % ATEM.alle === 0 && eh > 0) { // trifft einen festen Teil des Lebens, nur Schilde fangen ihn ab
          let d = s.hp * ATEM.teil; if (eis > 0) { const x = Math.min(eis, d); eis -= x; d -= x; } const fang = Math.min(schild, d); schild -= fang; d -= fang; hp -= d; log.push({ t, me: 0, d, was: d < 0.5 ? 'Dein Schild hält den Atem ab' : 'Drachenatem', atem: 1, eh: Math.max(0, eh), hp: Math.max(0, hp) }); }
        takt++; const j = Math.round(t), aktiv = [], fx = []; let d = 0; const plus = (k, v) => { if (v > 0) { d += v; aktiv.push([v, LEG[k].k]); fx.push([LEG[k].el, v]); } }, wirkt = (k, v) => { if (v > 0) { d += v; aktiv.push([v, ELEMENTE[k]]); fx.push([k, v]); } };
        if (brandBis >= t) wirkt('feuer', F.feuer); wirkt('gift', giftig); if (wunde >= t) wirkt('blutung', F.blutung);
        if (brennt) plus('zunder', K.zunder); plus('asche', K.asche * brand.filter(x => x >= t).length); plus('natter', natter); plus('sporen', K.sporen * j); if (blut >= t) plus('rudel', K.rudel);
        if (d) { const m = f * ziel(); d *= m; tut(d); log.push({ t, tick: 1, fx: still ? null : fx.map(x => [x[0], x[1] * m]), leg: aktiv.sort((a, b) => b[0] - a[0])[0][1], d, eh: Math.max(0, eh), hp }); }
        if (K.donner && j % 5 === 0 && eh > 0) { const x = K.donner * f * ziel(); tut(x); t2 += 0.5; log.push({ t, leg: LEG.donner.k, d: x, gross: 1, eh: Math.max(0, eh), hp }); }
        if (K.laehm && j % 6 === 0) { t2 = Math.max(t2, t) + K.laehm; log.push({ t, leg: LEG.laehm.k, was: 'Gegner betäubt', eh: Math.max(0, eh), hp }); }
        if (K.gezeiten && j % 5 === 0) { schild = Math.max(schild, K.gezeiten); log.push({ t, leg: LEG.gezeiten.k, schild: K.gezeiten, eh: Math.max(0, eh), hp }); }
        if (K.wurzel && j % 5 === 0 && eh > 0) { const x = K.wurzel * f * ziel(); tut(x); t2 += 0.5; log.push({ t, leg: LEG.wurzel.k, d: x, gross: 1, eh: Math.max(0, eh), hp }); }
        if (K.gebet && j % 4 === 0) { schild += K.gebet; log.push({ t, leg: LEG.gebet.k, schild: K.gebet, eh: Math.max(0, eh), hp }); }
        if (K.weltenbaum && shield <= 0 && eh > 0) { const x = stich0() * f * ziel(); tut(x); log.push({ t, tick: 1, fx: [['pflanze', x]], leg: LEG.weltenbaum.n, d: x, eh: Math.max(0, eh), hp }); }
        if (j % 3 === 0) entlade();
        if (kelch.length) { let x = 0; for (const g of kelch) { x += g.d; g.n--; } while (kelch.length && !kelch[0].n) kelch.shift(); eh -= x; log.push({ t, leg: LEG.pestkelch.n, d: x, eh: Math.max(0, eh), hp }); }
        if (K.gletscher && j % 5 === 0) { eis = K.gletscher; log.push({ t, leg: LEG.gletscher.n, schild: eis, eh: Math.max(0, eh), hp }); }
        danach();
      } else if (me) {
        const crit = sicher || r() * 100 < krit(s); nr++; sicher = false;
        if (crit && A > 5 && t - serie >= 5) { sicher = true; serie = t; }
        t1 += 1 / s.rate / (K && K.blutdurst ? Math.min(2, 1 + ARTE.durst * nr) : 1) * (crit && A > 3 ? 0.7 : 1);
        let d = s.hit * (0.92 + 0.16 * r()) * (crit ? 1 + s.cd / 100 : 1) * f, aus = e.kraft === 'blitz' && nr % stark() === 0;
        if (M > 2 && (landet + 1) % WUCHT.je === 0) d *= WUCHT.mal; if (M > 5) d *= 1 + Math.min(WUCHT.max, WUCHT.s * t); if (A > 4 && eh < e.hp / 2) d *= 1.2;
        let ex = 0, ruf = '', platte = 0;
        if (shield > 0) { platte = Math.min(shield, A > 2 ? 2 : 1); shield -= platte; d = 0; aus = false; } else if (e.kraft === 'pflanze' && t >= borke) { borke += stark(); d = 0; aus = 'rinde'; } else if (aus) d = 0;
        else if (K) { // Zusatzschaden legendärer Kräfte bei diesem Treffer
          const plus = (k, v) => { ex += v; if (v > 0) ruf = LEG[k].k; };
          if (K.krallen) ex += K.krallen; if (K.seelen && eh < e.hp / 2) plus('seelen', K.seelen); if (K.himmel && crit) plus('himmel', K.himmel);
          if (schild > 0) plus('strafe', K.strafe); ex += N * K.ranke / 100; if (K.schmied && t >= faust) { plus('schmied', K.schmied); faust = t + 4; } if (K.seuche && nr % 10 === 0) plus('seuche', K.seuche);
          d = (d + ex * f) * ziel(); brennt = true; natter += K.natter; if (crit) { blut = t + 3; brand.push(t + 4); if (brand.length > 3) brand.shift(); }
        }
        let blitz = 0; if (d) { giftig += F.gift; brandBis = t + EFFDAUER; if (crit) wunde = t + EFFDAUER; if (++landet % 3 === 0 && F.blitz) { blitz = d * F.blitz; d += blitz; } }
        const echt = Math.min(d, Math.max(0, eh)), heil = Math.min(s.hp - hp, echt * heilt(s) * mehr()), dorn = dornen(e); verl += dorn; tut(d); hp += heil - dorn; if (F.heilig && echt > 0 && schild < s.barriere) schild = Math.min(s.barriere, schild + echt * F.heilig); // der letzte Schlag heilt nur so viel, wie der Gegner noch hatte
        log.push({ t, me: 1, d: d - blitz, blitz: still ? 0 : blitz, ruf, still, heil, dorn, crit, block: !d, aus, platten: shield, platte, falsch: f < 1, eh: Math.max(0, eh), hp: Math.max(0, hp) }); danach();
      } else {
        t2 += (e.kraft === 'blutung' && eh < e.hp * stark() ? TAKT / 2 : TAKT) / (1 - K.frost / 100) / (1 - F.wasser); schlag++;
        let d = e.dps * TAKT * (e.t === 'hart' ? 1.25 : 1) * schutz(e, s) * (0.9 + 0.2 * r()), was = '';
        if (e.kraft === 'feuer' && t >= welle) { d *= 2; welle += stark(); was = 'Feuerwelle'; } if (e.kraft === 'gift') { d *= 1 + stark() * (schlag - 1); if (schlag % 5 === 0) was = 'Das Gift wird stärker'; } if (e.kraft === 'blutung' && wuetend) d *= 1.25;
        if (U > 2 && schlag === 1) { d = 0; was = 'Der Schlag verfehlt dich'; }
        if (e.kraft === 'schatten' && d) { eh = Math.min(e.hp, eh + e.hp * stark()); was = 'Trinkt dein Blut'; }
        if (eis > 0) { const x = Math.min(eis, d); eis -= x; d -= x; if (eis <= 0) { const b = s.eisSchlag * f * ziel(); tut(b); log.push({ t, leg: LEG.gletscher.n, d: b, gross: 1, eh: Math.max(0, eh), hp }); } else if (!was) was = 'Dein Schild hält'; }
        const fang = Math.min(schild, d); schild -= fang; d -= fang; if (fang && !was) was = d < 0.5 ? 'Dein Schild hält' : 'Dein Schild bricht'; const bruch = K.vergelt && fang && schild <= 0 && t >= rache;
        let stich = 0; if (N && was !== 'Der Schlag verfehlt dich' && shield <= 0) { stich = stich0() * f * ziel(); tut(stich); } // Dornen: Wer dich trifft, verletzt sich
        const reg = geheilt; geheilt = 0; hp -= d; log.push({ t, me: 0, d, was, stich, reg, eh: Math.max(0, eh), hp: Math.max(0, hp) }); if (bruch) { rache = t + 4; const b = K.vergelt * f * ziel(); tut(b); log.push({ t, leg: LEG.vergelt.k, d: b, gross: 1, eh: Math.max(0, eh), hp: Math.max(0, hp) }); } danach();
      }
      if (topf > 0 && topf >= eh) entlade();
      if (hp <= 0 && eh > 0 && fessel) { fessel = false; einmal.fessel = 1; hp = s.hp / 2; wut = 1.5; log.push({ t, leg: LEG.fessel.n, heil: hp, eh, hp }); }
      if (hp <= 0 && eh > 0 && zaeh) { zaeh = false; einmal.zaeh = 1; hp = 1; log[log.length - 1].hp = 1; }
      if (eh <= 0) return ende({ win: true });
      if (hp <= 0) return ende({ win: false, why: 'tot' });
    }
    return ende({ win: false, why: 'zeit' });
  }

  // ---- Spielstand ----
  function neu(r = rnd) {
    const S = { v: 1, pkt: 1, krit: 1, acht: 1, nid: 1, items: {}, gear: {}, sets: [{}, null], set: 0, spl: 0, fort: {}, done: ['start'], ziel: 'f1', beute: 0, kampf: 0, nieder: 0, versuche: {}, segen: null, lf: { r: -1, m: -1, el: null }, frei: {}, weg: 0, zeit: 0, xp: 0, rez: [], kern: 0, ess: Object.fromEntries(ELKEYS.map(k => [k, 0])), wahl: null, insel: 'start', inseln: {}, siege: [], tal: { magie: 0, angriff: 0, leben: 0, hybrid: 0 } }; lande(S);
    const sw = add(S, { ...makeItem(r, 1, { s: 'waffe', a: 1, r: 0, q: 0.92, h: 1 }), at: [['cc', 3]] }); S.gear.waffe = sw.id; return S;
  }
  const alle = S => [...Object.values(S.items), ...((S.wahl && S.wahl.items) || [])];
  // Macht alte Spielstände passend: Durchdringung wird Kraft, Zweihänder räumen die Nebenhand, wer den König schon besiegt hat, darf auf die Inseln
  function lade(S) {
    for (const it of alle(S)) it.at = it.at.map(([k, v, ...m]) => (k === 'pen' ? ['kraft', v * 0.7] : [k, v, ...m]));
    // Krit-Werte würfeln seit dem 29.12. höher: vorhandene Teile ziehen mit
    if (!S.krit) { for (const it of alle(S)) for (const x of [...it.at, ...((it.um && it.um.da) || [])]) { if (x[0] === 'cd') x[1] *= 1.5; if (x[0] === 'cc') x[1] *= 1.4; } S.krit = 1; }
    if (!S.inseln) {
      S.insel = 'start'; S.inseln = {}; S.siege = S.done.includes('burg') ? ['start'] : []; S.tal = { magie: 0, angriff: 0, leben: 0, hybrid: 0 }; if (S.ende) { nimmWaffe(S, S.ende.w); delete S.ende; } }
    // Artefakte haben einen eigenen Platz: Ein getragenes zieht um, seinen alten Platz füllt das stärkste passende Teil aus dem Lager
    for (const g of [S.gear, ...S.sets]) if (g) for (const x of SLOTS) { const it = S.items[g[x]]; if (x === 'arte' || !it || it.r !== 4) continue;
      if (!g.arte) g.arte = it.id; delete g[x]; const an = Object.values(g), n = Object.values(S.items).filter(i => slotOf(i).includes(x) && !an.includes(i.id)).sort((a, b) => macht(b) - macht(a))[0]; if (n) g[x] = n.id; }
    for (const g of [S.gear, ...S.sets]) if (g && beidhaendig(S, g)) delete g.neben;
    if (S.ohneLeg == null && S.siege.length) S.ohneLeg = LEGSICHER; // ältere Spielstände finden gleich ihr erstes legendäres Teil
    if (S.xp == null) S.xp = XP.level * Math.max(0, XP.je * S.siege.length - 1); // bisher gab es je Endboss einen Talentpunkt, die bleiben
    if (!S.acht) { // seit dem 29.12. acht statt sechs Elemente
      for (const k in FRUEHER) if (S.inseln[k] && !S.siege.includes(k)) S.inseln[k].brauch = FRUEHER[k][0];
      if (S.siege.length > 6) S.frei.alle = 1; if (S.ess) for (const k of ELKEYS) S.ess[k] = S.ess[k] || 0; S.acht = 1; if (S.rift) portale(S, rnd);
    }
    if (eilOffen(S)) S.frei.eile = 1; // wer schon so weit ist, kennt es
    if (!S.lf) S.lf = { r: (S.filter || 0) - 1, m: -1, el: null }; // früher drei feste Stufen: Alles, Aufgeräumt, Streng
    if (!S.rez) nachholen(S);
    lande(S);
    if (raidOffen(S)) raidStand(S);
    if (!S.pkt) { // Prozentwerte werden Punkte: Auf deiner stärksten Insel bleibt jeder Wert mindestens so groß wie vorher
      const hoch = Math.max(5, ...Object.values(S.inseln).map(i => (i.base || 0) + 5));
      for (const it of alle(S)) { const f = eg(Math.max(0, hoch - macht(it))); it.at = it.at.map(([k, v]) => [k, ATTR[k].flach ? v : v * f]); } S.pkt = 1; }
    return S;
  }
  // Die drei Waffen des Königs: sehr viel Meisterschaft im Element, das auf einer Insel alle Bosse bricht
  const KOENIG = [{ n: 'Donnerstab', a: 4, el: 'blitz' }, { n: 'Blutschwert', a: 1, el: 'blutung' }, { n: 'Nachtdolch', a: 0, el: 'schatten' }];
  const KOENIGSWERT = 40;
  function koenigswaffe(k) { const w = KOENIG[k], z = ARTEN.waffe[w.a].zwei === 1 ? ZWEI.attr : 1; return { id: 0, s: 'waffe', a: w.a, r: 2, L: 12, q: 1, up: 0, h: z, n: w.n, el: w.el, at: [[w.el, KOENIGSWERT / z], [MAGIE.includes(w.el) ? 'zauber' : 'kraft', 7], ['cc', 3]] }; }
  function nimmWaffe(S, k) { S.frei.welt = 1; S.wahl = null; return add(S, koenigswaffe(k)); }
  function add(S, it) { it.id = S.nid++; S.items[it.id] = it; return it; }
  const lager = S => { const on = new Set(getragen(S)); return Object.values(S.items).filter(i => !on.has(i.id)); };
  function getragen(S) { const a = Object.values(S.gear); S.sets.forEach((x, i) => { if (x && i !== S.set) a.push(...Object.values(x)); }); return a.filter(Boolean); }
  function zielplatz(S, it) { // Ring: freier Platz, sonst der schwächere
    const sl = slotOf(it); if (sl.length === 1) return sl[0];
    for (const x of sl) if (!S.gear[x]) return x;
    const w = x => { const g2 = { ...S.gear }; delete g2[x]; return wert(stats(S, g2)); };
    return w('ring1') >= w('ring2') ? 'ring1' : 'ring2';
  }
  const wert = s => { const K = s.leg || LNULL; return s.show * (s.hp * (K.fessel ? 1.7 : 1) + s.show * schuetzt(s) * 20 /* Lebensraub über 20 Sekunden */ + K.eis + K.pakt + K.aureole + K.gebet * 2.5 + (K.gezeiten + K.gletscher) * 2 + s.sch + s.reg * 12) * (1 + s.arm / 35) / zusatz(s).ruhe * (1 + K.winter / 15); };
  // Ausrüstung mit einem neuen Teil. Waffe und Nebenhand gehören zusammen: Ein Zweihänder räumt die Nebenhand,
  // beim Wechsel zurück kommt das beste passende Gegenstück aus dem Lager dazu. null = geht nicht.
  function mit(S, it, platz, gear = S.gear) {
    const p = platz || zielplatz(S, it), G = { ...gear, [p]: it.id }, bestes = (sl, f) => { let b = null, w = -1; for (const i of Object.values(S.items)) if (slotOf(i).includes(sl) && f(i)) { const v = wert(stats(S, { ...G, [sl]: i.id })); if (v > w) { w = v; b = i.id; } } return b; };
    if (p === 'waffe') { if (zweihand(it)) delete G.neben; else if (!G.neben) { const n = bestes('neben', () => true); if (n) G.neben = n; } }
    if (p === 'neben' && beidhaendig(S, G)) { const w = bestes('waffe', i => !zweihand(i)); if (!w) return null; G.waffe = w; }
    return G;
  }
  function anlegen(S, id, platz) { const G = mit(S, S.items[id], platz); if (G) S.gear = G; return !!G; }
  function vergleich(S, it, platz) { const G = mit(S, it, platz); return [stats(S), stats(S, G || S.gear)]; }
  // Besser heißt: mindestens 2 % mehr aus Schaden und Überleben zusammen, sonst ist es ein Gleichstand
  const besser = (S, it, platz) => { const [a, b] = vergleich(S, it, platz); return wert(b) > wert(a) * 1.02; };
  function zerlege(S, id) { const it = S.items[id]; if (!it || it.lock || getragen(S).includes(id)) return 0; let n = SPLITTER[it.r] * (segen(S, 'splitter') ? 2 : 1); for (let i = 0; i < it.up; i++) n += Math.floor(KOSTEN[i] / 2); delete S.items[id]; S.spl += n; return n; }
  // Von jeder Art bleibt das beste Teil geschützt, damit die Antwort auf den nächsten Boss nicht im Schmelzofen landet.
  const meister = x => (element(x) ? x[element(x)] : 0);
  const guete = it => { const x = itemStats(it); for (const k of PROZENT) x[k] /= proPunkt(k); return x.dps * (1 + (x.kraft + x.zauber) / 100 + x.cc * 0.006 + x.cd * 0.0007 + x.as / 100 + meister(x) / 100) + x.hp / 8 + x.arm / 4 + x.ls * 0.5 + x.sch / 10 + x.reg + x.dor + (x.dps ? 0 : (x.kraft + x.zauber + x.as + x.cc * 0.7 + meister(x)) / 6); };
  // Teile mit Meisterschaft werden nur mit demselben Element verglichen, sonst ginge das Set für die nächste Insel verloren.
  const behalten = i => macht(i) + [0, 2, 5, 12, 30][i.r] + (stern(i) ? 8 : 0) + (i.um ? 8 : 0); // ist das Lager voll, geht das Teil mit dem kleinsten Wert zuerst
  // Volles Lager: das schwächste Teil geht. Geschützte bleiben immer, dann darf das Lager auch einmal überlaufen.
  function platzmachen(S, nicht = []) { const L = lager(S); if (L.length <= LAGER) return false; const x = L.filter(i => !i.lock && !nicht.includes(i.id)).sort((a, c) => behalten(a) - behalten(c))[0]; if (!x) return false; zerlege(S, x.id); return true; }
  // Durchschnittliche Macht eines Sets: leere Plätze zählen als 0, der Artefaktplatz und eine vom Zweihänder gesperrte Nebenhand gar nicht
  const setMacht = (S, g) => { const P = SLOTS.filter(x => x !== 'arte' && !(x === 'neben' && beidhaendig(S, g))); return Math.round(P.reduce((n, x) => n + (S.items[g[x]] ? macht(S.items[g[x]]) : 0), 0) / P.length); };
  // Lootfilter, wächst mit den Endbossen. lf.r = zerlegt bis zu dieser Seltenheit (-1 = aus), lf.m = zerlegt, was mehr als m unter dem Set liegt (-1 = aus),
  // lf.el = nur diese Elemente behalten ('ohne' = Teile ohne Meisterschaft, null = alle). Es genügt, wenn eine Regel zutrifft.
  const LF = { macht: 2, element: 5, stufen: [-1, 0, 5, 10, 20] }, lfMacht = S => !!S.frei.filter && S.siege.length >= LF.macht, lfElement = S => !!S.frei.filter && S.siege.length >= LF.element;
  function filtert(S, it) { // gibt den Grund zurück oder ''
    if (!S.frei.filter || it.r > 2 || it.leg || it.lock || it.um || it.hart || stern(it) || getragen(S).includes(it.id)) return '';
    const F = S.lf, e = it.at.map(a => a[0]).filter(k => ELKEYS.includes(k));
    if (it.r <= F.r) return 'Seltenheit'; if (lfMacht(S) && F.m >= 0 && macht(it) < setMacht(S, S.gear) - F.m) return 'zu wenig Macht';
    return lfElement(S) && F.el && !(e.length ? e : ['ohne']).some(k => F.el.includes(k)) ? 'falsches Element' : '';
  }
  const meisterVon = it => it.at.map(x => x[0]).filter(k => ELKEYS.includes(k));
  function unnuetz(S, it) { if (it.leg || it.um || it.hart || stern(it)) return false; const el = element(itemStats(it)); return !getragen(S).includes(it.id) && !it.lock && Object.values(S.items).filter(o => o.id !== it.id && o.s === it.s && o.a === it.a && (!el || (S.tal.hybrid && meisterVon(it).length > 1 ? meisterVon(it).every(k => meisterVon(o).includes(k)) : element(itemStats(o)) === el)) && guete(o) >= guete(it)).length >= (it.s === 'ring' ? 2 : 1); }
  const kosten = it => (it.up < 5 ? KOSTEN[it.up] : null);
  function verstaerke(S, id) { const it = S.items[id], k = kosten(it); if (k == null || S.spl < k) return false; S.spl -= k; it.up++; return true; }
  // Umschmieden: Du wählst einen Wert, der Schmied schlägt zwei andere derselben Sorte für diese Stelle vor, du darfst auch den alten behalten.
  // Jedes Teil hat nur eine solche Stelle, sie darf aber beliebig oft neu geschmiedet werden. it.um = { i: Stelle, n: wie oft, da: Vorschläge }
  const UM = { ab: 1, kosten: 10, max: 50, meister: 1 / 3 };
  const umKosten = it => Math.min(UM.max, UM.kosten * (1 + (it.um ? it.um.n : 0))), umOffen = S => S.siege.length >= UM.ab;
  function umschmieden(S, id, i, r = rnd) {
    const it = S.items[id]; if (!it || !it.at[i] || !umOffen(S) || it.hart === i + 1 || (it.um && (it.um.da || it.um.i !== i)) || S.spl < umKosten(it)) return false;
    S.spl -= umKosten(it); const da = [], hat = it.at.map(x => x[0]), art = schutzwert(hat[i]), schon = it.at.filter((x, n) => n !== i && ELKEYS.includes(x[0])).length, frei = !art && schon < 2; // höchstens zwei Meisterschaften
    const pool = POOL[it.s].flatMap(k => (k === 'kraft' ? ['kraft', 'zauber'] : [k])).filter(k => !hat.includes(k) && schutzwert(k) === art), els = ELKEYS.filter(k => !hat.includes(k));
    while (da.length < 2) { const P = frei && (r() < UM.meister || !pool.length) ? els : pool, k = P.length ? P.splice(Math.floor(r() * P.length), 1)[0] : hat[i]; da.push([k, ATTR[k].a + (ATTR[k].b - ATTR[k].a) * r()]); }
    it.um = { i, n: (it.um ? it.um.n : 0) + 1, da }; return true;
  }
  function umNehmen(S, id, w) { // w = 0 behält den alten Wert, 1 und 2 sind die Vorschläge
    const it = S.items[id]; if (!it || !it.um || !it.um.da) return false; const neu = it.um.da[w - 1]; delete it.um.da;
    if (neu) { it.at[it.um.i] = neu; const M = meisterVon(it), e = M.includes(it.el) ? it.el : M[0]; if (it.el && !it.n) { if (e) it.el = e; else delete it.el; } } return true;
  }
  const erobert = S => S.done.length - 1;
  const minis = S => ['m1', 'm2', 'm3'].filter(m => S.done.includes(m)).length;
  const burgOffen = S => minis(S) === 3 && erobert(S) >= burgFelder();
  const waehlbar = (S, id) => !S.done.includes(id) && MAP.some(t => S.done.includes(t.id) && near(t, TILE[id]));
  function sicht(S, t) { // 2 = klar, 1 = Leuchten im Nebel, 0 = Nebel
    if (S.done.includes(t.id) || waehlbar(S, t.id) || t.id === 'burg' || t.id === 'riss') return 2;
    if (S.done.includes('turm') && dist(t, TILE.turm) <= 3) return 2;
    if (t.typ === 'mini' && MAP.some(d => S.done.includes(d.id) && dist(d, t) <= 2)) return 1;
    return 0;
  }
  const elemente = id => ({ hier: HIER, brauch: brauchVon(HIER), riss: id === 'riss' });
  // Höchste Machtstufe der Beute: gilt überall und steigt nur mit besiegten Endbossen. Je stärker das Feld, desto öfter fallen hohe Stufen.
  const GRENZE = { start: 11, burg: 10 };
  const grenze = S => GRENZE.start + GRENZE.burg * S.siege.length;
  function beuteMacht(S, L, r, kind) {
    const max = grenze(S) + (kind === 'burg' && !S.done.includes('burg') ? GRENZE.burg : 0), min = Math.min(kind ? L + 1 : L - 2, max);
    return min + Math.floor((max - min + 1) * Math.pow(r(), 2.5));
  }
  function beute(S, L, r, kind) {
    let it;
    if (!HIER && !kind && S.beute < FEST.length) { const [s, a, q] = FEST[S.beute]; it = makeItem(r, Math.max(1, L), { s, a, h: 1, r: q, q: s === 'waffe' ? 0.86 : s === 'neben' || s === 'hand' ? 0.95 : 0 });
      if (s === 'waffe') it.at = [['cd', 10]]; } // der Hammer ist im Alltag schwächer als das Schwert, gegen den Rostritter aber besser
    else {
      const o = { m: kind === 'm1' ? 1 : HIER || S.frei.schmiede ? true : 0, ...(HIER ? { el: elemente(S.ziel) } : {}) }, x = r(), gl = S.segen && S.segen.n > 0 && S.segen.k === 'glueck';
      if (kind === 'm3' || kind === 'burg') o.r = 2; else if (kind) o.r = x < 0.35 ? 2 : 1;
      if (kind === 'm3' && !HIER) { o.s = 'waffe'; o.a = pick(r, [0, 3]); } // eine schnelle Waffe ist die Antwort auf den Schild des Königs
      if (!kind && gl) o.r = x < 0.2 ? 2 : x < 0.75 ? 1 : 0;
      if (HIER) { // Legendäres gibt es nur auf Elementinseln. Der erste Endboss dort gibt sicher eines.
        S.ohneLeg = (S.ohneLeg || 0) + 1;
        if (S.ohneLeg >= LEGSICHER || r() < (kind === 'burg' ? (S.siege.length === 1 ? 1 : 0.25) : LEGCHANCE * (gl ? 2 : 1))) { o.r = 3; S.ohneLeg = 0; }
      }
      if (DRACHE && kind === 'burg') { o.r = 3; o.leg = DRACHEN[HIER].key; }
      it = meistern(S, makeItem(r, beuteMacht(S, L, r, kind), o), r);
    }
    if (!kind) S.beute++;
    return add(S, it);
  }
  // Wunschschrein: Du wählst einen Platz, nach 20 Siegen auf dieser Insel kommt ein Teil dafür, mit dem Element gegen ihre Bosse
  const WUNSCH = { siege: 20, leg: 0.25 }, WUNSCHPLATZ = ['waffe', 'neben', 'helm', 'brust', 'hand', 'guertel', 'stiefel', 'amulett', 'ring'];
  const wunsch = S => (HIER && S.wunsch && S.wunsch[S.insel]) || null, wunschfeld = () => MAP.find(t => t.typ === 'wunsch');
  function wuensche(S, s) { if (!HIER || !WUNSCHPLATZ.includes(s)) return false; const w = wunsch(S); S.wunsch = { ...S.wunsch, [S.insel]: { s, n: w ? w.n : WUNSCH.siege } }; if (S.wahl && S.wahl.art === 'wunsch') S.wahl = null; return true; }
  function erfuelle(S, r) {
    const s = S.wunsch[S.insel].s, leg = r() < WUNSCH.leg, el = brauchVon(HIER), L = Math.max(TILE.burg.L - 2, beuteMacht(S, TILE.burg.L - 2, r, 'wunsch')); delete S.wunsch[S.insel];
    const o = { s, r: leg ? 3 : 2, m: 1, el: elemente('riss'), nurEl: el }; S.wahl = { art: 'wunsch', da: 1, items: [meistern(S, makeItem(r, Math.min(L, grenze(S)), o), r)] };
  }
  // Rezepte: legendäre Teile gezielt herstellen. Essenzen geben die Gegner der Elementinseln, Riftkerne die Riftwächter.
  const REZEPT = { essenz: 30, kerne: 3, chance: 0.45, spanne: 3, mini: 3, burg: 10 };
  // Essenz gibt es nur auf Inseln, stärkere Gegner geben mehr. Eroberte Inseln wachsen mit dir (siehe lande), leichte zu farmen lohnt sich also nie.
  const ESSENZ = { je: 40, max: 5 }, essenzWert = L => Math.min(ESSENZ.max, 1 + Math.floor(L / ESSENZ.je));
  const riftKerne = n => 1 + Math.floor(n / 5);
  const rezeptMacht = S => { const max = Math.max(grenze(S), rund(S) && S.rift ? riftM(S.rift.max) + 4 : 0); return { min: max - REZEPT.spanne, max }; };
  const kannHerstellen = (S, k) => S.rez.includes(k) && S.ess[LEG[k].el] >= REZEPT.essenz && S.kern >= REZEPT.kerne;
  function lerne(S, k) { if (!k || S.rez.includes(k)) return null; S.rez.push(k); return k; }
  function herstellen(S, k, r = rnd) {
    if (!kannHerstellen(S, k)) return null; S.ess[LEG[k].el] -= REZEPT.essenz; S.kern -= REZEPT.kerne;
    const B = rezeptMacht(S), it = add(S, meistern(S, makeItem(r, B.min + Math.floor((B.max - B.min + 1) * r()), { r: 3, leg: k, m: true }), r)); S.frei.leg = 1;
    platzmachen(S, [it.id]); return it;
  }
  // Ältere Spielstände bekommen Essenzen, Kerne und Rezepte für alles, was sie schon geschafft haben
  function nachholen(S) {
    S.rez = []; S.kern = S.rift ? S.rift.siege : 0; S.ess = Object.fromEntries(ELKEYS.map(k => [k, 0]));
    for (const k of ELKEYS) if (S.inseln[k]) {
      const M = baueInsel(k, S.inseln[k]).MAP, { done, fort } = S.insel === k ? S : S.inseln[k];
      for (const t of M) { S.ess[k] += t.typ === 'burg' ? (done.includes(t.id) ? REZEPT.burg : 0) : t.typ === 'mini' ? (done.includes(t.id) ? REZEPT.mini : 0) : fort[t.id] || 0; if (t.rez && done.includes(t.id)) lerne(S, t.rez); }
    }
  }
  // Ein Kampf auf dem gewählten Feld. Gibt alles zurück, was die Anzeige braucht.
  // auto = Autokampf: bringt Beute und zählt für den Wunschschrein, erobert aber kein Feld
  function kaempfe(S, r = rnd, auto = false) {
    const id = S.ziel, T = TILE[id], b = BOSS[id], e = enemy(id, r), s = fuer(stats(S), e), k = fight(s, e, r), out = { e, s, k, id, neu: [] };
    S.kampf++; if (b) S.versuche[id] = (S.versuche[id] || 0) + 1;
    const ges = S.segen && S.segen.n > 0;
    if (!k.win) S.nieder++;
    if (k.win || !b) { // nur eine Niederlage gegen einen Boss bringt nichts
      const it = beute(S, k.win ? T.L : T.L - 1, r, b && (!HIER || id === 'burg') ? id : null); out.it = it; if (it.leg && !S.frei.leg) { S.frei.leg = 1; out.neu.push('leg'); } out.besser = besser(S, it);
      const weg = !b && !out.besser && filtert(S, it); if (weg) { out.grund = weg; out.auto = zerlege(S, it.id); S.weg++; }
      platzmachen(S, out.it ? [out.it.id] : []);
    }
    if (k.win) erfahre(S, T.L, (b ? (id === 'burg' ? XP.burg : XP.mini) : 1) * (segen(S, 'erfahrung') ? 2 : 1), out);
    if (k.win && HIER) { out.ess = essenzWert(T.L) * (b ? (id === 'burg' ? REZEPT.burg : REZEPT.mini) : 1) * (segen(S, 'essenz') ? 2 : 1); S.ess[HIER] += out.ess; }
    if (ges) segenAb(S);
    if (k.win && !auto && !S.done.includes(id)) {
      S.fort[id] = (S.fort[id] || 0) + 1;
      if (b || S.fort[id] >= feldKaempfe()) {
        S.done.push(id); out.erobert = true; out.rezept = lerne(S, DRACHE && id === 'burg' ? DRACHEN[HIER].key : T.rez); if (out.rezept) out.neu.push('rezept');
        if (HIER) { /* Freischaltungen gibt es auf Elementinseln nur vom Endboss */ } else if (id === 'f1') { S.frei.karte = 1; out.neu.push('karte'); }
        else if (id === 'm1') { S.frei.schmiede = 1; out.neu.push('schmiede'); }
        else if (id === 'm2') { S.frei.filter = 1; S.lf.r = Math.max(0, S.lf.r); out.neu.push('filter'); }
        else if (id === 'm3') { S.frei.set2 = 1; S.sets[1] = {}; out.neu.push('set2'); }
        if (T.typ === 'turm') out.neu.push('turm');
        if (T.typ === 'schrein') S.wahl = { art: 'schrein', k: segenZiehen(S, r) };
        if (T.typ === 'wunsch') S.wahl = { art: 'wunsch' };
        if (T.typ === 'schatz') S.wahl = { art: 'schatz', items: [0, 1, 2].map(() => meistern(S, makeItem(r, T.L + 1, { r: HIER && r() < 0.1 ? 3 : r() < 0.4 ? 2 : 1, m: 1, ...(HIER ? { el: elemente('') } : {}) }), r)) };
        if (id === 'burg') {
          S.siege.push(S.insel); if (S.siege.length === 1) out.neu.push('serie'); if (S.siege.length === RIFT.ab) out.neu.push('rift');
          if (!HIER) S.wahl = { art: 'waffe' }; else if (S.sets.length < ELKEYS.length) { S.sets.push({}); out.neu.push('set'); }
          if (DRACHE) { out.neu.unshift('schuppe'); if (urOffen(S)) out.neu.push('ur'); } else if (drachenOffen(S) && !S.frei.drachen) { S.frei.drachen = 1; out.neu.push('drachen'); }
        }
        if (!S.done.includes('burg') && id !== 'burg' && burgOffen(S) && !S.fort.burgOffen) { S.fort.burgOffen = 1; out.neu.push('burg'); }
      }
    }
    if (s.el && S.frei.schmiede && !S.frei.eff) { S.frei.eff = 1; out.neu.push('element', 'eff'); }
    if (lfMacht(S) && !S.frei.lfm) { S.frei.lfm = 1; out.neu.push('lfm'); } if (lfElement(S) && !S.frei.lfe) { S.frei.lfe = 1; out.neu.push('lfe'); }
    if (eilOffen(S) && !S.frei.eile) { S.frei.eile = 1; out.neu.push('eile'); }
    if (S.rez.length && !S.frei.rez) { S.frei.rez = 1; if (!out.rezept) { out.rezept = S.rez[0]; out.neu.push('rezept'); } }
    if (umOffen(S) && !S.frei.um) { S.frei.um = 1; out.neu.push('um'); } if (raidOffen(S) && !S.frei.raid) { S.frei.raid = 1; raidStand(S, r); out.neu.push('raid'); } if (hartOffen(S) && !S.frei.hart) { S.frei.hart = 1; out.neu.push('hart'); } if (S.siege.length >= STERN.ab && !S.frei.stern) { S.frei.stern = 1; out.neu.push('stern'); }
    const W = wunsch(S); if (k.win && W) { W.n = Math.max(0, W.n - 1); if (!W.n && !S.wahl) erfuelle(S, r); }
    return out;
  }
  // ---- Rifts: zwei Portale, Stufe selbst gewählt, 10 Kämpfe und ein Boss auf Zeit. Dein Leben nimmst du mit. ----
  const RIFT = { ab: 2, kaempfe: 10, zeit: 60, teile: 3 };
  // Empfohlene Macht im Schnitt über das Set. Gemessen am 29.12.2026 mit den jeweils stärksten Teilen nach Macht und dem passenden Element: damit gewinnt der Testspieler etwa 8 von 10 Mal.
  const EMPF = { startmini: -3, start: -8, mini: -6, burg: -4, drache: -3, rift: 9, raid: -8 }, empfohlen = id => Math.max(1, BOSS[id].L + (id !== 'burg' ? (HIER ? EMPF.mini : EMPF.startmini) : !HIER ? EMPF.start : DRACHE ? EMPF.drache : EMPF.burg)), riftEmpfohlen = n => riftL(n) + EMPF.rift, raidEmpfohlen = n => raidL(n) + EMPF.raid;
  const riftOffen = S => S.siege.length >= RIFT.ab, riftL = n => 14 + 2 * n, riftM = n => 12 + 2 * n;
  function riftStand(S, r = rnd) { if (!S.rift) { S.rift = { max: 1, stufe: 1, wahl: 0, ohne: 0, siege: 0, rot: 0 }; portale(S, r); } return S.rift; }
  function portale(S, r) { // eines der beiden Portale verlangt möglichst ein Element, von dem du schon einige Teile hast
    const n = {}; for (const i of Object.values(S.items)) { const e = element(itemStats(i)); if (e) n[e] = (n[e] || 0) + 1; }
    const kann = ELKEYS.filter(k => n[INSEL[k].brauch] >= 4), a = pick(r, kann.length ? kann : ELKEYS), b = pick(r, ELKEYS.filter(k => k !== a)); S.rift.portale = [a, b].map(el => ({ el, t: pick(r, Object.keys(VORLAGE)) })); S.rift.wahl = 0; }
  const riftBlick = L => { RIFTL = L; };
  function riftBoss(S) {
    const R = riftStand(S), P = R.portale[R.wahl], L = riftL(R.stufe), k = eg(L), V = VORLAGE[P.t];
    return { id: 'rift', boss: 1, n: 'Der Riftwächter', L, t: P.t, dorn: V.dorn, brauch: INSEL[P.el].brauch, kraft: P.el, hp: 95 * k * 1.25 * V.hp * RB.hp * (P.t === 'tor' ? 1.6 : 1), dps: 7.5 * k * 1.05 * V.dps * RB.dps * (P.t === 'tor' ? 0.4 : 1) };
  }
  const RB = { hp: 3.25, dps: 0.5, mhp: 0.97, mdps: 0.5 }; // Stärke von Boss und normalen Gegnern im Rift
  function riftGegner(S, r) {
    const R = S.rift, P = R.portale[R.wahl], L = riftL(R.stufe), k = eg(L), t = r() < 0.4 ? pick(r, ['dornen', 'regen', 'tor', 'hart']) : null;
    return { id: 'rift', n: pick(r, INSEL[P.el].feinde), L, t, hp: 95 * k * 1.25 * RB.mhp * (t === 'tor' ? 1.5 : 1), dps: 7.5 * k * 1.05 * RB.mdps * (t === 'tor' ? 0.5 : 1) };
  }
  function riftKampf(S, r) { // ein ganzer Lauf, ohne Folgen
    const R = riftStand(S), alt = RIFTL; RIFTL = riftL(R.stufe); const s0 = stats(S), kaempfe = [], einmal = {}; let hp = null, schild = null, rest = RIFT.zeit + (S.tal.leben > 4 ? 3 : 0), win = false;
    for (let i = 0; i <= RIFT.kaempfe; i++) {
      const e = i < RIFT.kaempfe ? riftGegner(S, r) : riftBoss(S), s = fuer(s0, e), hp0 = hp == null ? s.hp : Math.max(1, Math.min(hp, s.hp)), sg0 = schild, k = fight(s, e, r, { hp: hp0, schild, max: rest, einmal });
      kaempfe.push({ e, s, k, id: 'rift', hp0, sg0, uhr: rest, neu: [] }); hp = k.hp; schild = k.schild; rest -= k.t; if (!k.win) break; win = i === RIFT.kaempfe;
    }
    RIFTL = alt; return { kaempfe, win, rest: Math.max(0, rest), stufe: R.stufe, el: R.portale[R.wahl].el };
  }
  const riftChance = (S, n = 40) => { const r = zufall(S.rift.stufe * 97 + S.kampf); let w = 0; for (let i = 0; i < n; i++) w += riftKampf(S, r).win; return w / n; };
  // Beute: Macht nach Stufe. Bis alle Inseln erobert sind, gilt auch hier die Höchststufe deiner Bosssiege.
  function riftBeute(S, n = S.rift.stufe) { const M = riftM(n), max = rund(S) ? M + 4 : Math.min(M + 4, grenze(S)); return { min: Math.min(M, max), max, leg: Math.min(0.4, 0.1 + 0.015 * n) }; }
  function rift(S, r = rnd) {
    const R = riftStand(S), l = riftKampf(S, r); S.kampf++; segenAb(S); l.beute = []; l.auf = 0; if (!l.win) { S.nieder++; return l; }
    const B = riftBeute(S), el = { hier: l.el, brauch: INSEL[l.el].brauch }, gib = o => { const it = add(S, meistern(S, makeItem(r, B.min + Math.floor((B.max - B.min + 1) * r()), { m: true, el, ...o }), r)); l.beute.push(it.id); if (it.leg && it.r === 3) S.frei.leg = 1; };
    erfahre(S, riftL(R.stufe), RIFT.kaempfe + XP.rift, l);
    l.kerne = riftKerne(R.stufe); S.kern += l.kerne;
    const fehlt = LEGKEYS.filter(k => !S.rez.includes(k)), hier = fehlt.filter(k => LEG[k].el === l.el); if (fehlt.length && (!R.rez || r() < REZEPT.chance)) { l.rezept = lerne(S, pick(r, hier.length ? hier : fehlt)); R.rez = 1; S.frei.rez = 1; }
    R.siege++;
    while (l.beute.length < RIFT.teile) gib({ r: r() < B.leg ? 3 : 2 });
    l.auf = R.stufe + (l.rest > RIFT.zeit * 0.5 ? 3 : l.rest > RIFT.zeit * 0.25 ? 2 : 1); l.neu = Math.max(0, l.auf - R.max); if (R.stufe === R.max || l.neu) { R.max = Math.max(R.max, l.auf); R.stufe = R.max; }
    while (platzmachen(S, l.beute)) l.voll = (l.voll || 0) + 1;
    portale(S, r); return l;
  }
  // ---- Raid: ein Boss mit drei Gestalten. Jede verlangt ein anderes Element, also ein eigenes Set. Artefakte gibt es nur hier. ----
  const RAID = { ab: 4, zeit: 90, L0: 36, je: 8, hp: 0.72, dps: 0.68, ess: 30, essJe: 10, essMax: 100, kerne: 10, kerneJe: 2, kerneMax: 30, macht: 6 };
  const raidOffen = S => S.siege.length >= RAID.ab, raidL = n => RAID.L0 + RAID.je * n, raidMacht = n => raidL(n) + RAID.macht, raidPreis = n => ({ ess: Math.min(RAID.essMax, RAID.ess + RAID.essJe * (n - 1)), kerne: Math.min(RAID.kerneMax, RAID.kerne + RAID.kerneJe * (n - 1)) });
  function gestalten(S, r) { // drei verschiedene Elemente von Inseln, die dir schon gehören, mit drei verschiedenen Merkmalen
    const E0 = ELKEYS.filter(k => S.siege.includes(k)), M = Object.keys(VORLAGE), zieh = a => a.splice(Math.floor(r() * a.length), 1)[0]; return [0, 1, 2].map(() => ({ el: zieh(E0), t: zieh(M) })); }
  function raidStand(S, r = rnd) { if (!S.raid) S.raid = { max: 1, stufe: 1, siege: 0, sets: [null, null, null], drei: gestalten(S, r) }; return S.raid; }
  function raidBoss(S, i) {
    const P = S.raid.drei[i], L = raidL(S.raid.stufe), k = eg(L), V = VORLAGE[P.t], ab = L - 10;
    return { id: 'raid', boss: 1, n: 'Der Wandler', L, t: P.t, dorn: V.dorn, brauch: INSEL[P.el].brauch, kraft: P.el, hp: 95 * k * 1.35 * Math.pow(0.9985, ab) * V.hp * RAID.hp * (P.t === 'tor' ? 1.6 : 1), dps: 7.5 * k * 1.05 * Math.pow(0.993, ab) * V.dps * RAID.dps * (P.t === 'tor' ? 0.4 : 1) };
  }
  // Trainingspuppe: viele Kämpfe auf einmal gegen einen Gegner ohne Schwäche und ohne Kraft. Seine Schläge tun nicht weh, lösen aber Dornen aus.
  // Beide Seiten eines Vergleichs bekommen dieselben Zufallszahlen und dasselbe Leben, damit nur die Ausrüstung den Unterschied macht.
  const PUPPE = { zeit: 20, n: 300 };
  function puppe(s, hp = s.show * PUPPE.zeit, n = PUPPE.n) {
    const e = { n: 'Trainingspuppe', t: '', L: stufe(), hp: Math.max(1, hp), dps: 0 }, teile = {}; let zeit = 0, schaden = 0, summe = 0; const plus = (k, v) => { if (v > 0) { teile[k] = (teile[k] || 0) + v; summe += v; } };
    for (let i = 0; i < n; i++) {
      const k = fight(s, e, zufall(i * 7919 + 11), { max: 120 }); zeit += k.t; schaden += e.hp * (1 - k.rest);
      for (const o of k.log) { if (o.me === 1) { if (!o.still) { plus(o.crit ? 'krit' : 'treffer', o.d); plus('blitz', o.blitz); } } else if (o.tick) { for (const [x, v] of o.fx || []) plus(x, v); } else if (o.me === 0) plus('pflanze', o.stich); else if (o.leg) plus('legende', o.d); }
    }
    for (const k in teile) teile[k] /= summe; return { dps: s.show > 0 ? schaden / zeit : 0, teile };
  }
  const setGear = (S, i) => (i === S.set ? S.gear : S.sets[i]) || {}, mitStufe = (L, f) => { const alt = RIFTL; RIFTL = L; try { return f(); } finally { RIFTL = alt; } };
  // Für jede Gestalt das beste Set: erst das Element, dann die Stärke. Von Hand gewählte Sets bleiben.
  const setFuer = (S, e, L) => mitStufe(L, () => S.sets.map((_, i) => { const s = fuer(stats(S, setGear(S, i)), e); return [wert(s) * (passt(e, s) === 1 ? 1e6 : 1), i]; }).sort((a, b) => b[0] - a[0])[0][1]);
  const raidSets = S => [0, 1, 2].map(i => { const w = S.raid.sets[i]; return w != null && w < S.sets.length ? w : setFuer(S, raidBoss(S, i), raidL(S.raid.stufe)); });
  const raidBereit = S => { const R = S.raid, P = raidPreis(R.stufe); return S.kern >= P.kerne && R.drei.every(p => S.ess[p.el] >= P.ess); };
  // Mehrere Gestalten nacheinander, jede mit eigenem Set und vollem Leben, alle in einer gemeinsamen Zeit
  function phasen(S, L, bosse, sets, zeitMax, r) { return mitStufe(L, () => {
    const kaempfe = []; let rest = zeitMax + (S.tal.leben > 4 ? 3 : 0), win = false;
    for (let i = 0; i < bosse.length; i++) { const e = bosse[i], gear = setGear(S, sets[i]), s = fuer(stats(S, gear), e), k = fight(s, e, r, { max: rest }); kaempfe.push({ e, s, k, id: 'raid', gear, set: sets[i], hp0: s.hp, uhr: rest, neu: [] }); rest -= k.t; if (!k.win) break; win = i === bosse.length - 1; }
    return { kaempfe, win, rest: Math.max(0, rest), phasen: bosse.length, zeit: zeitMax, raid: 1 };
  }); }
  const raidKampf = (S, r) => ({ ...phasen(S, raidL(S.raid.stufe), [0, 1, 2].map(i => raidBoss(S, i)), raidSets(S), RAID.zeit, r), stufe: S.raid.stufe });
  // Der Schlüssel ist erst beim Sieg verbraucht. Danach wartet ein zufälliges Artefakt (S.artewahl.k); ohne k darfst du wählen: beim Urdrachen und in alten Spielständen, und der Wandler nimmt neue Gestalten an.
  function raid(S, r = rnd) {
    const R = raidStand(S, r); if (S.artewahl || !raidBereit(S)) return null; const l = raidKampf(S, r); S.kampf++; segenAb(S); if (!l.win) { S.nieder++; return l; }
    const P = raidPreis(R.stufe); S.kern -= P.kerne; for (const p of R.drei) S.ess[p.el] -= P.ess; S.artewahl = { L: raidMacht(R.stufe), k: pick(r, ROTKEYS) }; R.siege++;
    erfahre(S, raidL(R.stufe), XP.rift, l); if (R.stufe === R.max) { R.max++; R.stufe++; l.neu = 1; } R.drei = gestalten(S, r); R.sets = [null, null, null]; return l;
  }
  // ---- Der Urdrache: Acht Schuppen rufen ihn. Er hat acht Köpfe, jeder fällt mit einem anderen Element. ----
  const UR = { zeit: 120, L: 178, hp: 0.42, dps: 0.5, macht: 190, empf: 170 }, urOffen = S => schuppen(S) === ELKEYS.length;
  const URKREIS = ['feuer', 'pflanze', 'gift', 'blutung', 'heilig', 'schatten', 'blitz', 'wasser'], URT = ['hart', 'dornen', 'regen', 'schild'];
  const urBoss = i => { const el = URKREIS[i], t = URT[i % 4], V = VORLAGE[t], k = eg(UR.L), ab = UR.L - 10; return { id: 'ur', boss: 1, n: 'Der Urdrache', L: UR.L, t, dorn: V.dorn, brauch: INSEL[el].brauch, kraft: el, atem: 1, hp: 95 * k * 1.35 * Math.pow(0.9985, ab) * V.hp * UR.hp, dps: 7.5 * k * 1.05 * Math.pow(0.993, ab) * V.dps * UR.dps }; };
  const urKoepfe = () => URKREIS.map((_, i) => urBoss(i)), urSets = S => urKoepfe().map(e => setFuer(S, e, UR.L));
  const urKampf = (S, r) => ({ ...phasen(S, UR.L, urKoepfe(), urSets(S), UR.zeit, r), ur: 1 });
  function ur(S, r = rnd) {
    if (!urOffen(S) || S.artewahl) return null; const l = urKampf(S, r); S.kampf++; segenAb(S); if (!l.win) { S.nieder++; return l; }
    if (!S.ur) { S.artewahl = { L: UR.macht }; l.neu = 1; } S.ur = (S.ur || 0) + 1; erfahre(S, UR.L, XP.rift, l); return l;
  }
  function nimmArtefakt(S, k, r = rnd) {
    if (S.artewahl && S.artewahl.k) k = S.artewahl.k; if (!S.artewahl || !ROTKEYS.includes(k)) return null; const it = add(S, meistern(S, makeItem(r, S.artewahl.L, { r: 4, leg: k, m: true }), r)); delete S.artewahl; platzmachen(S, [it.id]); return it;
  }
  // Härten: ein Wert deiner Wahl wird zum Meisterwert, je Teil einmal. it.hart = Stelle + 1
  const HART = { kerne: 30 }, hartOffen = S => S.siege.length >= STERN.ab, hartWert = k => ATTR[k].b * STERN.mal;
  const kannHaerten = (S, it, i) => !!(it && hartOffen(S) && !it.hart && it.at[i] && !it.at[i][2] && S.kern >= HART.kerne && !(it.um && it.um.da));
  function haerten(S, id, i) { const it = S.items[id]; if (!kannHaerten(S, it, i)) return false; S.kern -= HART.kerne; it.at[i] = [it.at[i][0], hartWert(it.at[i][0]), 1]; it.hart = i + 1; return true; }
  // Autokämpfe: Jeder besiegte Endboss verlängert die Serie dauerhaft um so viele Kämpfe
  const EILAB = 3, eilOffen = S => S.siege.length >= EILAB; // Halten für 2x erst ab so vielen Endbossen
  const SERIE = 5, serie = S => SERIE * S.siege.length;
  function wechselSet(S, i) { S.sets[S.set] = { ...S.gear }; S.set = i; S.gear = { ...S.sets[i] }; }

  const E = { kraftText, KRAFTNAME, KLEIN, WUT, PUPPE, puppe, mitPlus, schutz, stufe, SEGEN, segenZiehen, LF, lfMacht, lfElement, filtert, setMacht, EILAB, eilOffen, inselBase, raidEmpfohlen, ESSENZ, essenzWert, RAID, raidOffen, raidL, raidMacht, raidPreis, raidStand, raidBoss, raidSets, raidBereit, raidKampf, raid, setGear, mitStufe, nimmArtefakt, HART, hartOffen, hartWert, kannHaerten, haerten, empfohlen, riftEmpfohlen, essenz, brauchVon, bildVon, rund, stacheln, SCHILDMAX, XP, level, xpTeil, talentpunkte, REZEPT, rezeptMacht, riftKerne, kannHerstellen, herstellen, EFF, EFFTEXT, effekte, SCHUTZ, GRENZEN, schutzwert, POOL, STERN, stern, meistern, attrWert, UM, umKosten, umOffen, umschmieden, umNehmen, RIFT, RB, ARTE, ROTKEYS, riftOffen, riftL, riftStand, riftBlick, riftBoss, riftKampf, riftChance, riftBeute, rift, SERIE, serie, platten, WUNSCH, WUNSCHPLATZ, wunsch, wunschfeld, wuensche, LEG, LEGKEYS, legende, ELEMENTE, ELKEYS, element, SLOTS, SLOT_NAME, ARTEN, ATTR, RAR, SPLITTER, KOSTEN, TRAIT, get BOSS() { return BOSS; }, get MAP() { return MAP; }, get TILE() { return TILE; }, get HIER() { return HIER; }, get DRACHE() { return DRACHE; }, DRACHEN, ATEM, elVon, istDrache, drachenOffen, schuppen, UR, urOffen, urKoepfe, urSets, urKampf, ur, INSEL, PROZENT, stufe, proPunkt, HYBRID, vergeben, fuer, FALSCH, BEUTE, GRENZE, grenze, zweihand, TALENT, KOENIG, MAGIE, punkte, zeit, passt, burgFelder, reise, lande, nimmWaffe, koenigswaffe, mit, beidhaendig, get FELD_KAEMPFE() { return feldKaempfe(); }, LAGER, LIMIT, near, dist, macht, art, name, g, makeItem, itemStats, stats, enemy, schaetze, note, fight, neu, lade, add, lager, getragen, zielplatz, wert, anlegen, vergleich, besser, unnuetz, zerlege, kosten, verstaerke, erobert, minis, burgOffen, waehlbar, sicht, kaempfe, wechselSet, slotOf };
  if (typeof module !== 'undefined') module.exports = E; else root.E = E;
})(this);
