'use strict';
/* Die Pupse: jeder wird frisch ausgerechnet, darum klingt keiner genau wie der andere. Eine flatternde Pulsfolge läuft durch zwei Resonanzen,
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
  const KARACHO = { d: 2.5, f: [52, 74, 60, 118, 86, 150, 96, 190, 120, 240, 140, 90, 60, 42], zitt: .3, flat: [17, .75], res: [330, 860], luft: .55, nass: 2.4, laut: 1.5, wah: .7 }, GRUMMEL = { d: .8, f: [46, 62, 40, 70, 38], zitt: .12, flat: [6, .8], res: [180, 380], luft: .02, nass: .5, laut: 1.1 };
  function rechnen(a, hoch = 1) {
    const w = .9 + Math.random() * .2, n = Math.floor(a.d * w * SR), x = new Float32Array(n), f = a.f.map(v => v * hoch * (.93 + Math.random() * .14)), ton = a.ton === undefined ? 1 : a.ton; let ph = 0, zit = 1, ziel = 1, lz = 0, r1 = 0, r2 = 0, s1 = 0, s2 = 0, blase = 0, bf = 0, bp = 0, tief = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, q = i / n, p = q * (f.length - 1), k = Math.min(f.length - 2, Math.floor(p)), u = p - k; let F = a.stufig ? f[Math.min(f.length - 1, Math.floor(q * f.length))] : f[k] + (f[k + 1] - f[k]) * u;
      if (--lz <= 0) { lz = SR * (.008 + Math.random() * .02); ziel = 1 + (Math.random() * 2 - 1) * a.zitt; } zit += (ziel - zit) * .006; F *= zit; ph += F / SR; if (ph >= 1) ph -= 1;
      /* Puls: Klappe schnappt auf und fällt langsam zu */
      let y = (ph < .28 ? Math.sin(ph / .28 * Math.PI) : -.32 * Math.sin((ph - .28) / .72 * Math.PI)) * ton; y += (Math.random() * 2 - 1) * a.luft * (.35 + .65 * (ph < .4 ? 1 : .3)) * .45;
      let g = Math.min(1, t / .008) * Math.min(1, (n - i) / SR / (a.d > 1 ? .22 : .05)); if (a.flat[0]) g *= 1 - a.flat[1] * (.5 + .5 * Math.sin(6.283 * a.flat[0] * hoch ** .3 * t + Math.sin(t * 9) * 1.500)); if (a.tor && (t * a.tor[0]) % 1 > 1 - a.tor[1]) g *= .02;
      if (a.nass) { if (blase <= 0 && Math.random() < a.nass * 14 / SR) { blase = 1; bf = 240 + Math.random() * 620; bp = 0; } if (blase > 0) { blase -= 26 / SR; bf += 900 / SR * 8; bp += bf / SR; y += Math.sin(bp * 6.283) * Math.max(0, blase) * .8 * a.nass ** .4; } }
      const m = a.wah ? 1 + a.wah * .7 * Math.sin(t * 13) : 1, c1 = 2 * Math.sin(Math.PI * Math.min(.22, a.res[0] * m * hoch ** .5 / SR)), c2 = 2 * Math.sin(Math.PI * Math.min(.22, a.res[1] * m * hoch ** .5 / SR)); s1 += c1 * r1; r1 += c1 * (y - s1 - .32 * r1); s2 += c2 * r2; r2 += c2 * (y - s2 - .3 * r2); tief += (y - tief) * .05; x[i] = Math.tanh((r1 * 1.100 + r2 * .55 + tief * .3 + y * .2) * g * 1.700);
    }
    let sp = 0, e = 0; for (const v of x) { sp = Math.max(sp, Math.abs(v)); e += v * v; } const mass = Math.min(.9 / (sp || 1), .3 / Math.sqrt(e / n || 1)) * Math.min(1.500, a.laut || 1) * .72; for (let i = 0; i < n; i++) x[i] *= mass; return x;
  }
  function spielen(x, laut = 1, wann = 0) { if (!Ton.wach()) return; const ac = Ton.ac, b = ac.createBuffer(1, x.length, SR), q = ac.createBufferSource(), g = ac.createGain(); b.getChannelData(0).set(x); q.buffer = b; g.gain.value = laut * .85; q.connect(g); g.connect(Ton.ziel); q.start(ac.currentTime + wann); return q; }
  let beutel = []; const HOCH = { avi: .78, kaya: 1.05, maja: 1.6 };
  /* reihum aus dem Beutel, damit sich nichts sofort wiederholt; liefert den Namen des Werks */
  function eins(art = 'kaya', laut = 1) { if (!beutel.length) { beutel = ARTEN.map((_, i) => i); for (let i = beutel.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [beutel[i], beutel[j]] = [beutel[j], beutel[i]]; } } const a = ARTEN[beutel.pop()]; if (Ton.an) spielen(rechnen(a, HOCH[art] || 1), laut); return a.n; }
  return { ARTEN, KARACHO, GRUMMEL, SR, rechnen, eins, grummel(art) { if (Ton.an) spielen(rechnen(GRUMMEL, HOCH[art] ** .6)); }, karacho(art, wann = 0) { if (Ton.an) spielen(rechnen(KARACHO, HOCH[art] ** .6), 1.150, wann); } };
})();
