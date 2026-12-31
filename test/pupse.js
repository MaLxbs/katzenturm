'use strict';
/* Die Pupse: echte Aufnahmen, je Katze höher oder tiefer. Dazu ein Ersatz, der frisch ausgerechnet wird, solange die Aufnahmen noch laden. Eine flatternde Pulsfolge läuft durch drei Resonanzen,
   dazu Luft und bei Bedarf Blasen. Werte: d Dauer, f Tonhöhe über die Zeit, zitt Unruhe der Tonhöhe, flat [Hertz, Tiefe] Knattern,
   res Klangfarbe, luft Zischen, nass Blubbern, tor Pausen dazwischen */
const Pupse = (() => {
  const SR = 22050;
  const ARTEN = [
    { n: 'Moped!', d: .62, f: [105, 82, 96, 70], zitt: .1, flat: [23, .95], res: [420, 900], luft: .12 },
    { n: 'Quieeetsch!', d: .55, f: [340, 560, 760, 420, 300], zitt: .05, flat: [38, .35], res: [1100, 2100], luft: .06 },
    { n: 'Tröööt!', d: .58, f: [168, 196, 192, 186], zitt: .025, flat: [0, 0], res: [560, 1500], luft: .05 },
    { n: 'Pffffff…', d: .75, f: [90, 60], zitt: .3, flat: [16, .3], res: [700, 1600], luft: 1.4, ton: .06 },
    { n: 'Oh. Nass.', d: .6, f: [120, 88, 104, 64], zitt: .25, flat: [15, .8], res: [340, 780], luft: .3, nass: 1 },
    { n: 'Erdbeben!', d: .85, f: [58, 44, 50, 36], zitt: .12, flat: [11, .6], res: [360, 880], luft: .12, laut: 1.35 },
    { n: 'Rattatatata!', d: .56, f: [150, 140, 128], zitt: .06, flat: [0, 0], res: [520, 1200], luft: .15, tor: [15, .45] },
    { n: 'Pup?', d: .3, f: [120, 150, 240, 310], zitt: .03, flat: [26, .3], res: [620, 1300], luft: .05 },
    { n: 'Luftballon!', d: .8, f: [520, 430, 560, 330, 400, 210], zitt: .12, flat: [31, .5], res: [900, 1900], luft: .2 },
    { n: 'Pup-pup!', d: .42, f: [132, 118, 170, 150], zitt: .04, flat: [0, 0], res: [480, 1100], luft: .08, tor: [4.8, .55] },
    { n: 'Didgeridoo!', d: .9, f: [66, 62, 68, 60], zitt: .03, flat: [5.5, .5], res: [300, 900], wah: 1, luft: .05, laut: 1.2 },
    { n: 'Knaaaarz!', d: .7, f: [28, 40, 62, 90], zitt: .2, flat: [0, 0], res: [900, 2100], luft: .03, laut: 1.5 },
    { n: 'Holladihö!', d: .7, f: [150, 150, 300, 300, 200, 200, 400], stufig: 1, zitt: .02, flat: [28, .25], res: [620, 1400], luft: .05 },
    { n: 'Kaffee ist fertig!', d: .85, f: [84, 110, 72, 96], zitt: .4, flat: [9, .7], res: [380, 1000], luft: .5, nass: 1.6 },
    { n: 'Plopp!', d: .13, f: [380, 130], zitt: .02, flat: [0, 0], res: [700, 1400], luft: .1, laut: 1.3 },
    { n: 'Alphorn!', d: .95, f: [98, 98, 147, 147, 196, 147], stufig: 1, zitt: .015, flat: [6, .15], res: [330, 760], luft: .06, laut: 1.15 },
    { n: 'Kettensäge!', d: .7, f: [70, 128, 118, 135, 60], zitt: .07, flat: [47, .8], res: [820, 1700], luft: .25 },
    { n: 'Hatschi!', d: .4, f: [210, 260, 120, 84], zitt: .1, flat: [33, .5], res: [720, 1500], luft: .8, tor: [3.4, .2] },
  ];
  /* Der Super-Pups besteht aus vielen kleinen: erst der Knall, dann in wechselnder Reihenfolge der ganze Rest, am Ende geht die Luft aus */
  const KNALL = { d: .8, f: [70, 230, 165, 128, 98, 74], zitt: .14, flat: [21, .55], res: [520, 1250], luft: .55, laut: 1.45 },
    TEILE = [
      { d: .42, f: [128, 116, 140, 118], zitt: .06, flat: [0, 0], res: [540, 1300], luft: .2, tor: [13, .5], laut: 1.2 },
      { d: .4, f: [300, 540, 430, 700], zitt: .06, flat: [36, .4], res: [1000, 2000], luft: .1, laut: 1.05 },
      { d: .55, f: [98, 72, 112, 62], zitt: .3, flat: [16, .8], res: [420, 1000], luft: .5, nass: 2.4, laut: 1.25 },
      { d: .36, f: [176, 208, 200, 188], zitt: .03, flat: [0, 0], res: [620, 1500], luft: .08, laut: 1.15 },
      { d: .48, f: [74, 52, 62, 44], zitt: .14, flat: [12, .6], res: [440, 1050], luft: .2, laut: 1.35 },
      { d: .44, f: [92, 150, 118, 170, 96], zitt: .1, flat: [44, .8], res: [820, 1700], luft: .3, laut: 1.2 },
    ],
    AUSLAUF = { d: .65, f: [150, 104, 78, 56, 38], zitt: .2, flat: [10, .8], res: [460, 1150], luft: .4, nass: 1.8, laut: 1.15 },
    KARACHO = KNALL, GRUMMEL = { d: .75, f: [62, 84, 54, 96, 50], zitt: .14, flat: [7, .75], res: [320, 760], luft: .05, nass: 1.6, laut: .62 };
  /* Handylautsprecher geben unter 450 Hertz fast nichts her. Darum schnappt die Klappe hart auf (viele Obertöne), drei Resonanzen heben die Mitten,
     und die Lautstärke richtet sich nach dem, was vom Klang auf einem Handy übrig bleibt. */
  function rechnen(a, hoch = 1) {
    const w = .9 + Math.random() * .2, n = Math.floor(a.d * w * SR), x = new Float32Array(n), f = a.f.map(v => v * hoch * (.93 + Math.random() * .14)), ton = a.ton === undefined ? 1 : a.ton, h5 = hoch ** .5, h3 = hoch ** .3;
    let ph = 1, zit = 1, ziel = 1, lz = 0, r1 = 0, r2 = 0, r3 = 0, s1 = 0, s2 = 0, s3 = 0, blase = 0, bf = 0, bp = 0, stoss = 1, c1 = 0, c2 = 0, c3 = 0, g = 0, F = f[0], mittel = 0; const FEIN = 16, von = Math.min(1, a.d > 1 ? .22 : .06), koeff = r => 2 * Math.sin(Math.PI * Math.min(.2, r / SR));
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if (i % FEIN === 0) {
        const q = i / n, p = q * (f.length - 1), k = Math.min(f.length - 2, Math.floor(p)); F = a.stufig ? f[Math.min(f.length - 1, Math.floor(q * f.length))] : f[k] + (f[k + 1] - f[k]) * (p - k);
        lz -= FEIN; if (lz <= 0) { lz = SR * (.008 + Math.random() * .02); ziel = 1 + (Math.random() * 2 - 1) * a.zitt; } zit += (ziel - zit) * .1; F *= zit;
        g = Math.min(1, (t + .001) / .005) * Math.min(1, (n - i) / SR / von); if (a.flat[0]) g *= 1 - a.flat[1] * (.5 + .5 * Math.sin(6.283 * a.flat[0] * h3 * t + Math.sin(t * 9) * 1.500)); if (a.tor && (t * a.tor[0]) % 1 > 1 - a.tor[1]) g *= .02;
        const m = a.wah ? 1 + a.wah * .7 * Math.sin(t * 13) : 1; c1 = koeff(a.res[0] * 1.150 * m * h5); c2 = koeff(a.res[1] * 1.200 * m * h5); c3 = koeff(2700 * h3);
      }
      ph += F / SR; if (ph >= 1) { ph %= 1; stoss = Math.random() < a.zitt * .35 ? .25 : .78 + Math.random() * .3; }
      const auf = ph < .05 ? ph / .05 : Math.exp(-(ph - .05) * 6.500); let y = (auf - .19) * stoss * ton + (Math.random() * 2 - 1) * a.luft * (.12 + .88 * auf) * .6;
      if (a.nass) { if (blase <= 0 && Math.random() < a.nass * 14 / SR) { blase = 1; bf = 420 + Math.random() * 760; bp = 0; } if (blase > 0) { blase -= 26 / SR; bf += 900 / SR * 8; bp += bf / SR; y += Math.sin(bp * 6.283) * Math.max(0, blase) * .8 * a.nass ** .4; } }
      s1 += c1 * r1; r1 += c1 * (y - s1 - .34 * r1); s2 += c2 * r2; r2 += c2 * (y - s2 - .34 * r2); s3 += c3 * r3; r3 += c3 * (y - s3 - .6 * r3);
      const z = Math.tanh((r1 * .9 + r2 * .75 + r3 * .4 + y * .35) * 1.500) * g; mittel += (z - mittel) * .006; x[i] = z - mittel;
    }
    let e = 0, l1 = 0, l2 = 0, zahl = 0; for (let i = 0; i < n; i++) { l1 += (x[i] - l1) * .12; const u = x[i] - l1; l2 += (u - l2) * .12; const v = u - l2; if (v * v > 1e-5) { e += v * v; zahl++; } }
    const mass = ZIEL / Math.sqrt(e / (zahl || 1) + 1e-6) * (a.laut || 1); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * mass / .92) * .92; return x;
  }
  const ZIEL = .27;
  /* Knall, bunte Reihe, Auslauf: lückenlos aneinander, so lang wie das Karacho dauert */
  function strecke(hoch, dauer) {
    const l = [rechnen(KNALL, hoch)]; let sum = l[0].length, r = []; const schluss = rechnen(AUSLAUF, hoch), voll = (dauer + .25) * SR - schluss.length;
    while (sum < voll) { if (!r.length) { r = [...TEILE]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } } const y = rechnen(r.pop(), hoch * (.9 + Math.random() * .25)); l.push(y); sum += y.length - 900; } l.push(schluss);
    const x = new Float32Array(l.reduce((a, y) => a + y.length - 900, 900)); let p = 0; for (const y of l) { for (let i = 0; i < y.length; i++) x[p + i] = Math.max(-.95, Math.min(.95, x[p + i] + y[i])); p += y.length - 900; } return x;
  }
  /* Echte Aufnahmen (frei, CC0, Herkunft in pupse/QUELLEN.md). Bis sie geladen sind, springen die ausgerechneten ein. */
  const NAMEN = ['Der Klassiker!', 'Erst ganz leise …', 'Moped!', 'Oh. Nass.', 'Trööööt!', 'Pup-pup-pup!', 'Tropft noch nach …', 'Türscharnier!', 'Luft raus …', 'Hoppla!', 'Pup?', 'Rums!', 'Kettensäge!', 'Pfrt … prrrrt!', 'Zack, zack, zack!', 'Einer geht noch!', 'Nachschlag!', 'Quak quak!', 'Ratsch!', 'Presslufthammer!', 'Blubb-blubb!', 'Töff töff töff!', 'Erdbeben!', 'Kaffee ist fertig!', 'Bohneneintopf!'],
    KURZ = ['k0', 'k1', 'k2', 'k3'], LANG = ['l0', 'l1'], nr = i => 'p' + String(i).padStart(2, '0'), da = {}; let holt = false;
  async function holen(n) {
    try { const r = await fetch(`pupse/${n}.mp3`); if (!r.ok) return; const roh = await r.arrayBuffer(), b = await new Promise((ok, nein) => { const q = Ton.ac.decodeAudioData(roh, ok, nein); if (q && q.catch) q.catch(nein); });
      /* manche Browser lassen am Anfang ein paar Hundertstel Stille stehen */
      const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .015) i++; da[n] = { b, ab: i < x.length ? Math.max(0, i / b.sampleRate - .003) : 0 }; } catch { /* dann eben gerechnet */ }
  }
  async function laden() { if (holt || !Ton.wach()) return; holt = true; const l = ['oh', ...KURZ, ...NAMEN.map((_, i) => nr(i)), ...LANG]; await Promise.all([0, 1, 2, 3].map(async () => { while (l.length) await holen(l.shift()); })); }
  /* Pupse laufen an der Musik und am Begrenzer vorbei direkt zum Lautsprecher; der Rest macht solange Platz. x: Name einer Aufnahme oder gerechnete Werte */
  function spielen(x, laut = 1, wann = 0, tief = .42, tempo = 1) {
    if (!Ton.wach()) return; const ac = Ton.ac, q = ac.createBufferSource(), g = ac.createGain(), auf = typeof x === 'string' && da[x]; let ab = 0; if (auf) { q.buffer = auf.b; ab = auf.ab; q.playbackRate.value = tempo; } else { const b = q.buffer = ac.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); }
    g.gain.value = laut; q.connect(g); g.connect(ac.destination); q.start(ac.currentTime + wann, ab); if (tief < 1) Ton.platz(Math.min(.8, (q.buffer.duration - ab) / tempo), tief, wann); return g;
  }
  const HOCH = { avi: .78, kaya: 1.05, maja: 1.6 }, TEMPO = { avi: .87, kaya: 1, maja: 1.32 }, beutel = {}, leiern = () => .95 + Math.random() * .1;
  /* reihum aus dem Beutel, damit sich nichts sofort wiederholt */
  function ziehen(was, l) { let t = beutel[was]; if (!t || !t.length) { t = beutel[was] = [...l]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } } return t.pop(); }
  /* liefert den Namen des Werks */
  function eins(art = 'kaya', laut = 1) {
    const l = NAMEN.map((_, i) => i).filter(i => da[nr(i)]); if (l.length > 5) { const i = ziehen('echt' + l.length, l); if (Ton.an) spielen(nr(i), laut, 0, .42, TEMPO[art] * leiern()); return NAMEN[i]; }
    const a = ziehen('gerechnet', ARTEN); if (Ton.an) spielen(rechnen(a, HOCH[art] || 1), laut); return a.n;
  }
  const kar = art => HOCH[art] ** .6, NACH = [10, 11, 16]; let vorrat = null;
  return { ARTEN, KARACHO, GRUMMEL, SR, NAMEN, da, laden, rechnen, strecke, eins,
    /* Bauchgrummeln, und zwei Vorboten rutschen schon heraus */
    grummel(art, dauer = 2.100) { vorrat = null; if (!Ton.an) return; if (da.oh) spielen('oh', 1, 0, .6, TEMPO[art] ** .4); else spielen(rechnen(GRUMMEL, kar(art)), 1, 0, .7); if (!(dauer > 3 ? LANG : KURZ).some(n => da[n])) setTimeout(() => { vorrat = strecke(kar(art), dauer); }, 60); },
    /* Vollgas: Der Knall gehört ihm allein, danach darf die Ansagerin drüber reden, und das Nachtröpfeln läuft unter dem „Ahhh“ weiter */
    karacho(art, dauer = 2.100) {
      if (!Ton.an) return; const l = (dauer > 3 ? LANG : KURZ).filter(n => da[n]), g = l.length ? spielen(ziehen('kar' + dauer + l.length, l), 1, 0, .22, TEMPO[art] ** .5) : spielen(vorrat || strecke(kar(art), dauer), 1, 0, .22); vorrat = null; if (!g) return;
      const t = Ton.ac.currentTime; g.gain.setValueAtTime(1, t + .85); g.gain.linearRampToValueAtTime(.8, t + 1); g.gain.setValueAtTime(.8, t + 2); g.gain.linearRampToValueAtTime(dauer > 3 ? 1 : .7, t + 2.200); g.gain.setValueAtTime(dauer > 3 ? 1 : .7, t + dauer); g.gain.linearRampToValueAtTime(.55, t + dauer + .2); Musik.platz(dauer + .3, .4);
    },
    nachzuegler(art) { const l = NACH.filter(i => da[nr(i)]); if (!l.length) { if (Ton.an) spielen(rechnen(ARTEN[7], HOCH[art]), .8); return 'Pup?'; } const i = ziehen('nach' + l.length, l); if (Ton.an) spielen(nr(i), .85, 0, .42, TEMPO[art] * leiern()); return NAMEN[i]; } };
})();
