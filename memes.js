'use strict';
/* Bekannte Sprüche und Meme-Formate, gespielt von Avi, Kaya und Maja. Bilder und Töne sind selbst gemacht.
   voll: großes Bild, das Spiel hält kurz an, Tippen überspringt. Sonst: Karte unten, das Spiel läuft weiter.
   Alles wird vorgelesen, und jedes Meme bleibt stehen, bis der Satz zu Ende ist. */
const Meme = (() => {
  const TINTE = '#0d2b33', PAPIER = '#fffdf8', ROT = '#e8412f', GELB = '#ffcf2b', FETT = 'Impact,Anton,"Arial Narrow Bold","Arial Black",sans-serif', TEXT = 'Nunito,"Trebuchet MS",sans-serif';
  const DATEI = ['nah-kaya-base', 'nah-kaya-gross', 'nah-maja-base', 'nah-maja-gross', 'kaya', 'avi', 'maja', 'avi-cool', 'avi-koenig', 'kaya-koenigin', 'maja-koenigin', 'maja-super', 'avi-party'], B = {};
  /* Mundpunkte je Katze in cm um den Sitzpunkt: [x, y, halbe Breite, Kinn] */
  const MUND = { kaya: [.2, -17.4, 3.9, 5.2], avi: [16.35, -33.1, 2.5, 2.7], maja: [-6.2, -17.3, 1.5, 1] }, NAH = { kaya: [.505, .775, .078, .1], maja: [.245, .64, .058, .036] };
  const mundVon = n => { if (n.startsWith('nah-')) return NAH[n.split('-')[1]]; const g = KOSTUEME[n] || MASSE[n], p = MUND[n.split('-')[0]]; return g && p ? [(g.ax + p[0]) / g.w, (g.ay + p[1]) / g.h, p[2] / g.w, p[3] / g.h] : null; };
  const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');
  let m = null, gezeigt = new Set(), zuletzt = -99, uhr = 0, wartet = null;

  const laden = () => DATEI.forEach(n => { const i = new Image(); i.onload = () => { B[n] = i; }; i.src = `katzen/${n}.webp`; });
  const da = (...n) => n.every(x => B[x]);
  const spring = t => { t = Math.min(1, Math.max(0, t)); return 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; };

  /* ---- Zeichenhilfen: c = Leinwand, alle Maße in Bildpunkten ---- */
  function schrift(c, t, x, y, breite, px, o = {}) {      // weiße Großbuchstaben mit schwarzem Rand, höchstens so breit wie erlaubt, y = Mitte
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const zeilen = t.toUpperCase().split('\n');
    c.font = `400 ${px}px ${FETT}`; const w = Math.max(...zeilen.map(z => c.measureText(z).width)); if (w > breite) { px *= breite / w; c.font = `400 ${px}px ${FETT}`; }
    zeilen.forEach((z, i) => { const v = y + (i - (zeilen.length - 1) / 2) * px * 1.14; c.lineWidth = px * .2; c.strokeStyle = o.rand || '#000'; c.strokeText(z, x, v); c.fillStyle = o.farbe || '#fff'; c.fillText(z, x, v); }); c.restore(); return px;
  }
  function klein(c, t, x, y, px, farbe = TINTE, an = 'left', fett = 800) { c.font = `${fett} ${px}px ${TEXT}`; c.textAlign = an; c.textBaseline = 'middle'; c.fillStyle = farbe; c.fillText(t, x, y); }
  const feld = (c, x, y, w, h, r = 0) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  /* Bild n, Breite w, unten Mitte auf (x, y) */
  function bild(c, n, x, y, w, o = {}) { const i = B[n]; if (!i) return 0; const h = w * i.height / i.width; c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); c.drawImage(i, -w / 2, -h, w, h); if (m && m.spricht && n.includes(m.spricht) && Stimme.spricht) { const q = mundVon(n); if (q) { c.translate(-w / 2, -h); mundMalen(c, i, w, h, q, Stimme.mund()); } } c.restore(); return h; }
  function strahlen(c, R, a, b, t) { c.fillStyle = a; c.fillRect(0, 0, R.W, R.H); c.fillStyle = b; const r = R.W + R.H; for (let i = 0; i < 12; i++) { const w = i * .5236 + t * .15; c.beginPath(); c.moveTo(R.x, R.my); c.arc(R.x, R.my, r, w, w + .2618); c.fill(); } }
  function grau(c, R, a = 1) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = a; c.fillStyle = '#808080'; c.fillRect(0, 0, R.W, R.H); c.restore(); }
  function dunkel(c, R, a) { c.fillStyle = `rgba(8,20,25,${a})`; c.fillRect(0, 0, R.W, R.H); }

  /* ---- Die Memes. R: Fläche {W, H, oben, x, my, b}, t: Sekunden, d: Angaben ---- */
  /* sagt: was vorgelesen wird, Stufe für Stufe: [Katze, [[Text, Tempo, Tonhöhe], ...], Pause danach]. Beim Malen ist s die Stufe, u die Zeit seit ihrem Beginn. */
  const NAME = { avi: 'Avi', kaya: 'Kaya', maja: 'Maja' };
  const ALLE = {
    /* ---- Einleitung: alle drei stehen da und schauen mal ---- */
    waswird: { voll: 1, vor: .7, nach: 1.9, frueh: 1.4, braucht: ['avi', 'kaya', 'maja'], sagt: () => [['avi', 'was1', .85], ['kaya', 'was2']], male(c, R, t, d, s, u, spricht) {
      const boden = R.H - R.b * .2, z0 = s > 0 ? 1.1 + .5 * spring(u / .9) * .9 : 1 + Math.min(1, t / 3.5) * .1, fx = s > 0 ? R.b * .25 * Math.min(1, u / .5) : -R.b * .1 * Math.min(1, t / 3), fy = R.H - R.b * .56, z = RUHIG.matches ? 1 : z0;
      c.fillStyle = '#b5654a'; c.fillRect(0, 0, R.W, R.H); c.save(); c.translate(R.x, fy); c.scale(z, z); c.translate(-R.x - fx, -fy); const h = 22, b = 54; c.fillStyle = '#c97b5d'; for (let y = boden - h * 40, i = 0; y < boden; y += h, i++) for (let x = R.x % b - b * 8 + (i % 2 ? b / 2 : 0); x < R.W + b * 6; x += b) if ((Math.abs(x * 7 + i * 13) | 0) % 5) c.fillRect(x + 1.5, y + 1.5, b - 3, h - 3);
      c.fillStyle = '#6b3a24'; c.fillRect(-R.W, boden, R.W * 3, R.H); c.fillStyle = '#7d4730'; for (let i = 0; i < 4; i++) c.fillRect(-R.W, boden + i * 26 + 3, R.W * 3, 2);
      const k = (n) => spricht === n && !RUHIG.matches ? Math.abs(Math.sin(u * 11)) : 0, atem = Math.sin(t * 2) * .006, unten = R.H - R.b * .1; bild(c, 'avi', R.x - R.b * .25, unten, R.b * .56, { sy: 1 + k('avi') * .045 + atem }); bild(c, 'kaya', R.x + R.b * .25, unten + 4, R.b * .52, { sy: 1 + k('kaya') * .045 - atem }); bild(c, 'maja', R.x + R.b * .015, unten + R.b * .06, R.b * .25, { sy: 1 + atem }); c.restore();
      const g = c.createRadialGradient(R.x, R.my + 60, R.b * .3, R.x, R.my + 60, R.H * .62); g.addColorStop(0, 'rgba(50,16,10,0)'); g.addColorStop(1, 'rgba(50,16,10,.55)'); c.fillStyle = g; c.fillRect(0, 0, R.W, R.H);
      if (s === 0) schrift(c, u > 1.25 ? 'Schauen wir mal,\nwas wird.' : 'Schauen wir mal,\n ', R.x, R.oben + 84, R.b * .92, 60); if (s > 0) schrift(c, 'Was wird.', R.x, R.oben + 84, R.b * .92, 92); if (t > 1.6) klein(c, 'Tippen zum Überspringen', R.x, R.H - 16, 14, 'rgba(255,253,248,.75)', 'center');
    } },

    /* ---- Herausforderer gegen König, wie im Kampfspiel ---- */
    versus: { voll: 1, vor: .35, nach: .7, frueh: .7, ton: { 0: 'anlauf', .32: 'knall' }, st: { 1: 'knall', 2: 'knall' }, sagt: d => [['ansager', Stimme.name(d.name) || 'herausforderer', .05], ['ansager', 'gegen', .05], d.koenig ? Stimme.name(d.koenig) && ['ansager', Stimme.name(d.koenig), .12] : ['ansager', 'schwerkraft', .12], ['ansager', 'stapelt']], male(c, R, t, d, s, u) {
      const H = R.H - R.oben, m = R.oben + H / 2, l = spring(t / .3), r = s > 0 || t > 1.2 ? 1 : 0, kipp = H * .09, ruck = s >= 0 && u < .22 && !RUHIG.matches ? (1 - u / .22) * 11 : 0; c.save(); c.translate(Math.sin(t * 97) * ruck, Math.cos(t * 83) * ruck);
      const halb = (oben, f1, f2) => { c.save(); c.beginPath(); if (oben) { c.moveTo(-20, -20); c.lineTo(R.W + 20, -20); c.lineTo(R.W + 20, m - kipp); c.lineTo(-20, m + kipp); } else { c.moveTo(-20, m + kipp); c.lineTo(R.W + 20, m - kipp); c.lineTo(R.W + 20, R.H + 20); c.lineTo(-20, R.H + 20); } c.clip(); c.fillStyle = f1; c.fillRect(-20, -20, R.W + 40, R.H + 40); c.fillStyle = f2; for (let i = 0; i < 16; i++) { const y = ((i * 71 + t * 900 * (oben ? 1 : -1)) % (R.W + 300) + R.W + 300) % (R.W + 300) - 150; c.fillRect(y, R.oben + (i * 47) % H, 130, 5 + i % 4 * 3); } };
      halb(true, '#b3261a', '#e8412f'); bild(c, d.katze || 'kaya', R.x + R.b * .24 + (1 - l) * R.b, m + H * .05, R.b * (d.katze === 'maja' ? .3 : .56), { flip: d.katze === 'avi' }); schrift(c, d.name || 'Du', R.x - R.b * .2 - (1 - l) * R.b, R.oben + H * .15, R.b * .5, 62, { farbe: GELB }); klein(c, 'Herausforderer', R.x - R.b * .2 - (1 - l) * R.b, R.oben + H * .15 + 46, 16, '#fff', 'center', 900); c.restore();
      halb(false, '#1c3f8a', '#2f63c4'); const e = s > 0 ? spring(u / .3 + (s > 1 ? 1 : 0)) : 0; if (e > 0) { if (d.koenig) { bild(c, d.wer, R.x - R.b * .23 - (1 - e) * R.b, R.H + 14, R.b * (d.wer[0] === 'm' ? .3 : .56), { flip: d.wer[0] === 'a' }); schrift(c, d.koenig, R.x + R.b * .22 + (1 - e) * R.b, R.H - H * .2, R.b * .5, 62, { farbe: GELB }); klein(c, `auf dem Thron: ${d.hoch}`, R.x + R.b * .22 + (1 - e) * R.b, R.H - H * .2 + 46, 16, '#fff', 'center', 900); }
        else { const y = R.H - H * .2; c.save(); c.translate(R.x - R.b * .24, y); c.fillStyle = '#5b8fd6'; c.beginPath(); c.arc(0, 0, R.b * .19 * e, 0, 7); c.fill(); c.fillStyle = '#69b95f'; for (const [x, z, q] of [[-.07, -.05, .07], [.06, .03, .08], [-.04, .1, .05]]) { c.beginPath(); c.arc(x * R.b, z * R.b, q * R.b * e, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * R.b * .06, -R.b * .02, R.b * .04, 0, 7); c.fill(); } c.fillStyle = '#000'; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * R.b * .055, -R.b * .01, R.b * .02, 0, 7); c.fill(); } c.restore(); schrift(c, 'Die\nSchwerkraft', R.x + R.b * .2, y, R.b * .54, 58, { farbe: GELB }); } } c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(-20, m + kipp); for (let i = 1; i < 9; i++) c.lineTo(i / 9 * R.W, m + kipp - i / 9 * 2 * kipp + (i % 2 ? 13 : -13)); c.lineTo(R.W + 20, m - kipp); c.stroke();
      const auf = s === 3 || (s === 2 && d.koenig && !Stimme.name(d.koenig)); if (s > 0 && !auf) { const q = s > 1 ? 1 : Math.min(1, u / .14), z = 2.6 - 1.6 * q; c.save(); c.translate(R.x, m); c.rotate(-.12); c.scale(z, z); c.globalAlpha *= q; schrift(c, 'VS', 0, 0, R.b * .5, 118, { farbe: '#fff', rand: '#e8412f' }); c.restore(); } if (s > 0 && s < 3 && u < .1) { c.fillStyle = `rgba(255,255,255,${.8 * (1 - u / .1)})`; c.fillRect(-20, -20, R.W + 40, R.H + 40); }
      if (auf) { const q = Math.min(1, u / .14), z = 2 - q; c.save(); c.translate(R.x, m); c.rotate(-.07); c.scale(z, z); schrift(c, 'Stapelt die\nKatzen!', 0, 0, R.b * .9, 74, { rand: '#e8412f' }); c.restore(); } c.restore();
    } },
    silvester: { voll: 1, vor: .4, nach: 1.5, braucht: ['avi-party'], ton: { 0: 'tusch' }, sagt: () => [['avi', 'silvester']], male(c, R, t) { strahlen(c, R, '#1c2140', '#2b3266', t); bild(c, 'avi-party', R.x + R.b * .02, R.H - 40, R.b * .98, { dreh: Math.sin(t * 2.2) * .04 }); schrift(c, 'The same procedure', R.x, R.oben + 48, R.b * .92, 54); if (t > 1.6) schrift(c, 'as every year,\nJames!', R.x, R.oben + 134, R.b * .9, 62); } },

    /* ---- daneben ---- */
    erlauben: { voll: 1, vor: .3, braucht: ['nah-kaya-base'], ton: { 0: 'boom' }, st: { 0: 'boom' }, sagt: d => [['kaya', 'erlauben', .02], ['kaya', Stimme.name(d.name) || 'erlauben_strunz']], male(c, R, t, d, s, u) {
      const z = RUHIG.matches ? 1.2 : s < 0 ? .94 : s < 1 ? 1.08 : 1.24, f = s < 0 ? t : u, ruck = !RUHIG.matches ? Math.max(0, 1 - f * 3) * 7 : 0; strahlen(c, R, '#c92f20', '#e8412f', 0);
      c.save(); c.translate(Math.sin(t * 90) * ruck, 0); bild(c, 'nah-kaya-base', R.x, R.H + z * R.b * .16, R.b * 1.02 * z); c.restore(); if (s >= 0) schrift(c, 'Was erlauben', R.x, R.oben + 46, R.b * .88, 54); if (s > 0) schrift(c, `${Stimme.name(d.name) ? d.name : 'Strunz'}?!`, R.x, R.oben + 118, R.b * .92, 84);
    } },
    bruder: { voll: 1, vor: .25, ton: { 0: 'boom' }, sagt: d => [[d.art || 'avi', 'bruder1', .2], [d.art || 'avi', 'bruder2']], male(c, R, t, d, s) { strahlen(c, R, '#c23a1e', '#e8572f', t); sturz(c, R, t, d, .2); if (s >= 0) schrift(c, 'Bruder,', R.x, R.oben + 58, R.b * .8, 78); if (s > 0) schrift(c, 'muss los.', R.x, R.H - 66, R.b * .9, 84); } },
    ruediger: { voll: 1, vor: .2, st: { 1: 'flitz' }, sagt: () => [['kaya', 'ruediger1', .08], ['kaya', 'ruediger2']], male(c, R, t, d, s, u) {
      const g = c.createLinearGradient(0, R.oben, 0, R.H); g.addColorStop(0, '#5fb4cf'); g.addColorStop(1, '#c9ecf2'); c.fillStyle = g; c.fillRect(0, 0, R.W, R.H); c.fillStyle = '#69b95f'; c.fillRect(0, R.H - R.b * .16, R.W, R.H); c.fillStyle = '#57a857'; c.fillRect(0, R.H - R.b * .16, R.W, 6);
      const n = d.art || 'avi', b = R.b * (n === 'maja' ? .28 : .46), f = Math.min(1, t / 3.4), x = R.x + Math.sin(t * 2.2) * R.b * .1, y = R.oben + R.b * 1.14 + f * Math.max(0, R.H - R.oben - R.b * 1.34), r = R.b * .33, o = y - b * 1.05; c.strokeStyle = PAPIER; c.lineWidth = 2.5; c.beginPath(); for (const v of [-1, -.35, .35, 1]) { c.moveTo(x + v * r, o); c.lineTo(x + v * r * .25, y - b * .5); } c.stroke();
      c.fillStyle = ROT; c.beginPath(); c.ellipse(x, o, r, r * .85, 0, Math.PI, 0); c.fill(); c.fillStyle = PAPIER; c.beginPath(); c.ellipse(x, o, r * .34, r * .85, 0, Math.PI, 0); c.fill(); bild(c, n, x, y, b, { dreh: Math.sin(t * 2.2) * .1 }); if (s === 0) schrift(c, 'Nicht so tief,\nRüdiger!', R.x, R.oben + 84, R.b * .92, 66); if (s > 0) schrift(c, 'Nicht so\ntief!!', R.x, R.oben + 108, R.b * .92, 82);
    } },
    kante: { voll: 1, vor: .2, ton: { 0: 'rutsch' }, st: { 1: 'boom' }, sagt: d => [[d.art || 'avi', `kante1_${Math.max(1, Math.min(30, Math.round((d.cm || 434) / 100)))}`, .01], [d.art || 'avi', 'kante2']], male(c, R, t, d, s) {
      strahlen(c, R, '#1d3f56', '#28506b', 0); c.fillStyle = '#8a4f35'; c.fillRect(0, R.my - R.b * .16, R.x - R.b * .2, R.H); c.fillStyle = '#a8672f'; c.fillRect(0, R.my - R.b * .16, R.x - R.b * .2, 12); sturz(c, R, t, d, .55, R.b * .16); if (s >= 0) schrift(c, `Alter! Er hat mich\nvon ’ner ${Math.max(1, Math.min(30, Math.round((d.cm || 434) / 100)))} Meter\nhohen Kante`, R.x, R.oben + 98, R.b * .92, 52); if (s > 0) schrift(c, 'runtergeworfen!', R.x, R.H - 58, R.b * .93, 70);
    } },

    /* ---- letztes Leben ---- */
    saxophon: { voll: 1, vor: .4, nach: 3.1, st: {}, braucht: ['nah-maja-gross'], sagt: () => [['maja', 'moment', 0]], male(c, R, t, d, s) {
      const z = RUHIG.matches ? 1.2 : 1 + Math.min(1, t / 4.6) ** 2 * .75, r = Math.min(1, t / 3.6); strahlen(c, R, `rgb(${18 + 150 * r},${50 - 20 * r},${59 - 30 * r})`, `rgb(${23 + 190 * r},${61 - 10 * r},${71 - 30 * r})`, t * r * 5); const q = r > .7 && !RUHIG.matches ? Math.sin(t * 60) * 3 : 0;
      bild(c, 'nah-maja-gross', R.x + R.b * .27 * z + q, R.H + (z - 1) * R.b * .5, R.b * 1.25 * z); if (s >= 0) schrift(c, 'Moment mal …', R.x, R.oben + 48, R.b * .88, 60); if (t > 2.7) schrift(c, 'Letztes Leben!', R.x, R.H - 62, R.b * .92, 70);
    } },
    panik: { voll: 1, vor: .1, nach: 1.3, braucht: ['nah-maja-gross', 'nah-maja-base'], st: { 0: 'boom', 2: 'boom' }, sagt: () => [['maja', 'panik1', .2], ['maja', 'panik2', .35], ['maja', 'panik3']], male(c, R, t, d, s, u) {
      dunkel(c, R, .8); const h = (R.H - R.oben) / 3, l = [['nah-maja-gross', '#e8412f', '#ff7a5c', 'Panik', 'Schon wieder daneben!'], ['nah-maja-base', '#2a86a8', '#5fb4cf', 'Ruhig', 'Ein Leben ist ja noch da.'], ['nah-maja-gross', '#b3180b', '#ff4630', 'Panik', 'Es ist das letzte!']];
      l.forEach(([n, f1, f2, a, b], i) => { if (i > s) return; const p = i < s ? 1 : spring(u / .16), y = R.oben + i * h, x0 = R.x - R.b / 2, off = (1 - p) * R.b * (i % 2 ? 1 : -1); c.save(); c.translate(off, 0); feld(c, x0, y + 3, R.b, h - 6); c.clip(); const g = c.createLinearGradient(x0, 0, x0 + R.b, 0); g.addColorStop(0, f1); g.addColorStop(1, f2); c.fillStyle = g; c.fillRect(x0, y, R.b, h);
        const w = Math.min(R.b * .48, h * 1.1) * (i === 2 ? 1.12 : 1), zit = i !== 1 && i === s && !RUHIG.matches ? Math.sin(t * 70) * 2.5 : 0; bild(c, n, x0 + w * .54 + zit, y + h, w); const tx = x0 + R.b * .76; schrift(c, a, tx, y + h * .4, R.b * .42, 58); klein(c, b, tx, y + h * .4 + 50, Math.min(16, R.b * .04), '#fff', 'center', 900); c.restore(); });
    } },
    losmit: { voll: 1, vor: .5, nach: 1.3, ton: { 0: 'duester' }, sagt: d => [['erz', 'los_' + (d.art || 'avi'), .25], ['erz', 'losmit2']], male(c, R, t, d, s) {
      const n = d.art || 'avi', k = Math.min(1, t / .5), b = R.b * (n === 'maja' ? .5 : .8); strahlen(c, R, '#12323b', '#173d47', t); c.save(); c.translate(R.x, R.my + b * .2); c.rotate((n === 'avi' ? 1 : -1) * 1.5 * k * k * (RUHIG.matches ? .6 : 1)); bild(c, n, 0, b * .5, b); c.restore();
      if (s >= 0) schrift(c, `Was ist denn mit\n${NAME[n]} los?`, R.x, R.oben + 76, R.b * .9, 58); if (s > 0) schrift(c, 'Das sieht ja\ngar nicht gut aus.', R.x, R.H - 86, R.b * .92, 52);
    } },

    /* ---- Turm stürzt ein ---- */
    raus: { voll: 1, vor: .15, nach: 1.2, braucht: ['nah-kaya-gross'], ton: { 0: 'kratzer' }, st: { 1: 'boom' }, sagt: () => [['kaya', 'raus1', .02], ['kaya', 'raus2']], male(c, R, t, d, s, u) {
      /* im Bus: Fenster mit vorbeiziehender Landschaft, Haltestangen, Knopf */
      const zit = !RUHIG.matches ? Math.sin(t * 47) * (s > 0 ? 5 : 2.5) : 0; c.save(); c.translate(0, zit * .4); c.fillStyle = '#4a5a78'; c.fillRect(0, -10, R.W, R.H + 20); const fh = (R.H - R.oben) * .56, fy = R.oben + 16; feld(c, R.x - R.b * .56, fy, R.b * 1.12, fh, 26); c.fillStyle = '#1b2438'; c.fill(); c.save(); feld(c, R.x - R.b * .56 + 9, fy + 9, R.b * 1.12 - 18, fh - 18, 19); c.clip(); c.fillStyle = '#9ad7e6'; c.fillRect(0, fy, R.W, fh); c.fillStyle = '#69b95f'; c.fillRect(0, fy + fh * .72, R.W, fh);
      for (let i = 0; i < 5; i++) { const x = R.x + R.b * .7 - ((t * 420 + i * R.b * .34) % (R.b * 1.7)); c.fillStyle = '#3b9466'; c.beginPath(); c.arc(x, fy + fh * .6, R.b * .09, 0, 7); c.fill(); c.fillStyle = '#7a4a2e'; c.fillRect(x - 4, fy + fh * .6, 8, fh * .2); } c.restore();
      c.fillStyle = GELB; c.fillRect(R.x - R.b * .44, R.oben - 10, 13, R.H); c.fillStyle = '#d9a90f'; c.fillRect(R.x - R.b * .44 + 9, R.oben - 10, 4, R.H); feld(c, R.x - R.b * .44 - 11, R.my - 10, 35, 48, 8); c.fillStyle = '#c23122'; c.fill(); c.fillStyle = '#ff8f78'; c.beginPath(); c.arc(R.x - R.b * .44 + 6.5, R.my + 14, 9, 0, 7); c.fill(); c.restore();
      const z = s > 0 ? 1.2 + spring(u / .2) * .22 : 1.02; bild(c, 'nah-kaya-gross', R.x + R.b * .06 + zit, R.H + (z - 1) * R.b * .22, R.b * .98 * z, { dreh: zit * .004 }); if (s === 0) schrift(c, 'Ich muss\nhier raus!', R.x + zit, R.oben + 100, R.b * .9, 72); if (s > 0) schrift(c, 'Ich muss\nhier RAUS!!', R.x + zit, R.oben + 114, R.b * .94, 88);
    } },
    kranplatz: { voll: 1, vor: .4, nach: 1.3, braucht: ['nah-kaya-base'], ton: { 0: 'kratzer', .3: 'boom' }, sagt: () => [['kaya', 'kran1', .02], ['kaya', 'kran2']], male(c, R, t, d, s, u) {
      grau(c, R, .8); dunkel(c, R, .3); const p = spring((t - .1) / .3), b = R.b * .92; c.save(); c.translate(0, (1 - p) * b); const h = bild(c, 'nah-kaya-base', R.x, R.H, b); if (h) { c.save(); c.translate(R.x - b * .025, R.H - h * .635); c.rotate(-.03); helm(c, b * .33); c.restore(); } c.restore();
      if (s >= 0) schrift(c, 'Kranplätze', R.x, R.oben + 50, R.b * .92, 74); if (s > 0) schrift(c, 'müssen verdichtet\nsein!', R.x, R.oben + 146, R.b * .92, 56);
    } },
    komisch: { voll: 1, vor: .5, ton: { 0: 'kratzer' }, sagt: () => [['erz', 'komisch1', .12], ['erz', 'komisch2', .12], ['erz', 'komisch3']], male(c, R, t, d, s) { grau(c, R); dunkel(c, R, .18); kringel(c, R, t, d); if (s >= 0) schrift(c, 'Das ist ja komisch.', R.x, R.oben + 48, R.b * .92, 56); if (s > 0) schrift(c, 'Wie kann das\ndenn sein?', R.x, R.H - 92, R.b * .92, 64); } },
    dasbinich: { voll: 1, vor: .5, ton: { 0: 'kratzer' }, sagt: () => [['erz', 'bin1', .25], ['erz', 'bin2']], male(c, R, t, d, s) { grau(c, R); dunkel(c, R, .18); kringel(c, R, t, d); if (s >= 0) schrift(c, 'Ja, das bin ich.', R.x, R.oben + 46, R.b * .88, 54); if (s > 0) schrift(c, 'Du fragst dich sicher,\nwie ich hier gelandet bin.', R.x, R.H - 92, R.b * .93, 44); } },
    verkatzt: { voll: 1, vor: .5, nach: 1.4, tempo: .08, ton: { 0: 'absturz' }, sagt: () => [['erz', 'verkatzt']], male(c, R, t, d, s, u) {
      grau(c, R, Math.min(1, t * 3)); dunkel(c, R, Math.min(.3, t)); if (s < 0) return; const p = Math.min(1, u / .2), h = 112; c.fillStyle = `rgba(0,0,0,${.72 * p})`; c.fillRect(0, R.my - h / 2, R.W, h); c.save(); c.globalAlpha *= p; c.translate(R.x, R.my); c.scale(1.35 - .35 * p, 1.35 - .35 * p); schrift(c, 'Verkatzt', 0, 2, R.b * .84, 84, { farbe: '#d8321f' }); c.restore();
    } },

    /* ---- Rundenende ---- */
    pinguin: { voll: 1, vor: 2, nach: 2, braucht: ['maja'], ton: { 0: 'orgel' }, sagt: () => [['erz', 'warum']], male(c, R, t, d, s) {
      const g = c.createLinearGradient(0, R.oben, 0, R.H); g.addColorStop(0, '#8fb3c7'); g.addColorStop(.55, '#e6eef1'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, R.W, R.H); const y0 = R.oben + (R.H - R.oben) * .56;
      for (const [f, l] of [['#7f9bb0', [[-.6, 0], [-.3, .5], [-.1, .28], [.16, .78], [.36, .38], [.58, .6], [.9, 0]]], ['#a9bfcd', [[-.8, 0], [-.45, .3], [-.18, .12], [.06, .34], [.3, .1], [.62, .36], [1, 0]]]]) { c.fillStyle = f; c.beginPath(); l.forEach(([u, v]) => c.lineTo(R.x + u * Math.max(R.b, R.W * .7), y0 - v * R.b * .5)); c.fill(); }
      c.fillStyle = '#fff'; const p = [R.x + .16 * Math.max(R.b, R.W * .7), y0 - .78 * R.b * .5]; c.beginPath(); c.moveTo(...p); c.lineTo(p[0] - R.b * .06, p[1] + R.b * .1); c.lineTo(p[0], p[1] + R.b * .07); c.lineTo(p[0] + R.b * .05, p[1] + R.b * .11); c.fill(); c.fillStyle = '#f4f8f9'; c.fillRect(0, y0, R.W, R.H);
      const q = Math.min(1, t / 6), x = R.x - R.b * .3 + q * R.b * .4, y = R.H - (R.H - y0) * (.12 + q * .55), b = R.b * (.3 - q * .14); c.fillStyle = 'rgba(90,120,140,.25)'; for (let i = 1; i < 12; i++) { const r = q - i * .045; if (r < 0) break; c.beginPath(); c.ellipse(R.x - R.b * .3 + r * R.b * .4 + (i % 2 ? 4 : -4), R.H - (R.H - y0) * (.12 + r * .55) + 2, 4, 2, 0, 0, 7); c.fill(); }
      bild(c, 'maja', x, y - Math.abs(Math.sin(t * 5)) * 4, b, { flip: 1, dreh: RUHIG.matches ? 0 : Math.sin(t * 5) * .1 }); if (s >= 0) schrift(c, 'Aber warum?', R.x, R.oben + 64, R.b * .88, 70);
    } },
    erwartung: { voll: 1, vor: .3, braucht: ['kaya', 'avi', 'kaya-koenigin'], ton: { 0: 'glanz' }, st: { 1: 'troete' }, sagt: () => [['erz', 'erwartung', .5], ['erz', 'realitaet']], nach: 1.8, male(c, R, t, d, s, u) {
      const h = (R.H - R.oben) / 2, x0 = R.x - R.b / 2; dunkel(c, R, .85); c.save(); feld(c, x0, R.oben, R.b, h - 3); c.clip(); c.save(); c.translate(0, R.oben + h * .55 - R.my); strahlen(c, R, '#2fa7aa', '#58c3c0', t); c.restore();
      const w = h * .34, y = R.oben + h + 8, st = w * .64, x = R.x + R.b * .2; bild(c, 'kaya-koenigin', x, y - 3 * st + w * .1, w * .94); bild(c, 'kaya', x, y - 2 * st + w * .1, w); bild(c, 'avi', x, y - st, w, { flip: 1 }); bild(c, 'avi', x, y, w);
      schrift(c, 'Erwartung', R.x - R.b * .2, R.oben + h * .5, R.b * .52, 48); c.restore(); if (s < 1) return;
      c.save(); feld(c, x0, R.oben + h + 3, R.b, h - 3); c.clip(); c.fillStyle = '#6d7f84'; c.fillRect(x0, R.oben + h, R.b, h); c.fillStyle = '#58696e'; c.fillRect(x0, R.H - h * .22, R.b, h); const k = h * .52, f = Math.min(1, u / .25); c.save(); c.translate(R.x + R.b * .02, R.H - h * .33 - (1 - f * f) * h); c.rotate(-1.57); bild(c, 'kaya', 0, k * .68, k); c.restore();
      for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; c.fillStyle = GELB; c.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? 4 : 9, v = j * .628; c.lineTo(R.x - R.b * .2 + Math.cos(a) * 40 + Math.cos(v) * q, R.H - h * .6 + Math.sin(a) * 11 + Math.sin(v) * q); } c.fill(); }
      schrift(c, 'Realität', R.x + R.b * .2, R.oben + h + 46, R.b * .52, 48); c.restore();
    } },
    jelegen: { voll: 1, vor: .5, braucht: ['nah-kaya-base'], ton: { 0: 'grille' }, sagt: () => [['kaya', 'jelegen1', .3], ['kaya', 'jelegen2']], male(c, R, t, d, s, u) { strahlen(c, R, '#3f7d4b', '#4a8f57', 0); const z = RUHIG.matches ? 1 : 1 + Math.min(4, t) * .03; bild(c, 'nah-kaya-base', R.x, R.H, R.b * .96 * z); for (let i = 0; i < 3; i++) if (t > .3 + i * .3) schrift(c, '?', R.x + (i - 1) * R.b * .3, R.H - R.b * (i === 1 ? .98 : .9) + Math.sin(t * 3 + i) * 5, 60, 52, { farbe: GELB }); if (s > 0 || (s === 0 && u > 1)) { schrift(c, 'Woran hat et', R.x, R.oben + 48, R.b * .9, 58); schrift(c, 'jelegen?', R.x, R.oben + 126, R.b * .92, 84); } } },
    fertig: { voll: 1, vor: .3, braucht: ['nah-maja-base'], ton: { 0: 'boom' }, st: { 1: 'tusch' }, sagt: () => [['maja', 'fertig1', .03], ['maja', 'fertig2']], male(c, R, t, d, s) { strahlen(c, R, '#7d1d2a', '#93283a', 0); const z = s > 0 && !RUHIG.matches ? 1.2 : 1; bild(c, 'nah-maja-base', R.x + R.b * .26 * z, R.H + (z - 1) * R.b * .5, R.b * 1.22 * z); if (s >= 0) schrift(c, 'Ich habe', R.x, R.oben + 52, R.b * .84, 66); if (s > 0) schrift(c, 'fertig!', R.x, R.H - 64, R.b * .9, 96); } },
    tuersteher: { voll: 1, vor: .4, braucht: ['avi-cool'], ton: { 0: 'boom' }, st: { 1: 'boom' }, sagt: () => [['avi', 'rein1', .02], ['avi', 'rein2']], male(c, R, t, d, s) { strahlen(c, R, '#1c2140', '#262d55', 0); const w = R.b * .9, h = (R.H - R.oben) * .72; c.fillStyle = '#a82517'; feld(c, R.x - w * .32, R.H - h, w * .64, h + 20, 14); c.fill(); c.strokeStyle = GELB; c.lineWidth = 8; c.stroke(); bild(c, 'avi-cool', R.x - R.b * .06, R.H + 6, R.b * 1.12); c.lineWidth = 7; const y = R.H - 128; c.beginPath(); c.moveTo(R.x - w * .5, y); c.quadraticCurveTo(R.x, y + 74, R.x + w * .5, y); c.strokeStyle = ROT; c.stroke(); c.fillStyle = GELB; for (const q of [-1, 1]) { c.fillRect(R.x + q * w * .5 - 5, y - 8, 10, 160); c.beginPath(); c.arc(R.x + q * w * .5, y - 12, 11, 0, 7); c.fill(); }
      if (s >= 0) schrift(c, 'Du kommst hier', R.x, R.oben + 50, R.b * .92, 58); if (s > 0) schrift(c, 'net rein!', R.x, R.H - 60, R.b * .9, 88); } },
    ragebait: { voll: 1, vor: .3, braucht: ['nah-maja-gross'], ton: { 0: 'boom' }, st: { 1: 'boom' }, sagt: d => [['maja', `rage1_${Math.max(1, Math.min(60, d.cm || 9))}`, .3], ['maja', 'rage2']], male(c, R, t, d, s) { strahlen(c, R, '#28304d', '#323c60', t); const z = s > 0 && !RUHIG.matches ? 1.3 : 1; bild(c, 'nah-maja-gross', R.x + R.b * .24 * z, R.H + (z - 1) * R.b * .22, R.b * 1.2 * z); if (s >= 0) schrift(c, `Nur ${d.cm || 9} cm.`, R.x, R.oben + 52, R.b * .84, 68); if (s > 0) schrift(c, 'Das ist doch\nRagebait!', R.x, R.H - 76, R.b * .92, 62); } },
    fehler: { voll: 1, vor: .9, ton: { 0: 'ding', .22: 'ding', .44: 'ding', .66: 'ding' }, sagt: () => [['erz', 'fehler']], male(c, R, t) {
      dunkel(c, R, .62); const w = Math.min(R.b * .84, 340), h = 156, n = Math.min(4, Math.floor(t / .22) + 1);
      for (let i = 0; i < n; i++) { const x = R.x - w / 2 + (i - 1.5) * 16, y = R.my - h / 2 + (i - 1.5) * 26; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 5, y + 6, w, h); c.fillStyle = '#d5dadb'; c.fillRect(x, y, w, h); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 1, y + h); c.lineTo(x + 1, y + 1); c.lineTo(x + w, y + 1); c.stroke(); c.strokeStyle = '#5b666a'; c.beginPath(); c.moveTo(x + w - 1, y); c.lineTo(x + w - 1, y + h - 1); c.lineTo(x, y + h - 1); c.stroke();
        c.fillStyle = '#1f7f86'; c.fillRect(x + 4, y + 4, w - 8, 26); klein(c, 'katzenturm.exe', x + 13, y + 18, 15, '#fff'); c.fillStyle = '#d5dadb'; c.fillRect(x + w - 28, y + 8, 19, 18); klein(c, '×', x + w - 18.5, y + 17, 17, TINTE, 'center', 900);
        c.fillStyle = ROT; c.beginPath(); c.arc(x + 36, y + 70, 17, 0, 7); c.fill(); klein(c, '×', x + 36, y + 70, 27, '#fff', 'center', 900); klein(c, 'Aufgabe erfolgreich', x + 66, y + 60, 18); klein(c, 'gescheitert.', x + 66, y + 83, 18); c.fillStyle = '#eef1f1'; c.fillRect(x + w / 2 - 44, y + h - 45, 88, 30); c.strokeStyle = TINTE; c.lineWidth = 1.5; c.strokeRect(x + w / 2 - 44, y + h - 45, 88, 30); klein(c, 'Miau', x + w / 2, y + h - 29, 15, TINTE, 'center'); }
    } },
    koenig: { voll: 1, vor: .7, nach: 1.4, ton: { .1: 'hupe' }, sagt: d => { const a = (d.wer || 'avi').split('-')[0]; return [[a, 'koenig1', .25], [a, 'koenig2']]; }, male(c, R, t, d, s) { strahlen(c, R, '#f0b400', '#ffcf2b', t * 2); const n = d.wer || 'avi-koenig', w = R.b * (n[0] === 'm' ? .56 : .82), p = spring(t / .35); bild(c, n, R.x, R.H - 74 + (1 - p) * R.H * .6, w, { flip: n[0] === 'a' }); if (s >= 0) schrift(c, 'Ich bin jetzt König.', R.x, R.oben + 48, R.b * .92, 58); if (s > 0) schrift(c, 'Weisste Bescheid.', R.x, R.H - 50, R.b * .92, 64); } },

    /* ---- Karten im laufenden Spiel: Fläche w × h ---- */
    einfach: { vor: .85, braucht: ['avi', 'avi-cool'], ton: { .75: 'hupe' }, karte: '#1f9296', sagt: () => [['avi', 'einfach']], male(c, w, h, t) {
      const b = h * .98, x = w * .72; if (t < .75) { bild(c, 'avi', x + b * .04, h + 8, b * .787, {}); const y = -20 + (t / .75) ** 2 * (h * .3 + 14), g = x + b * .235, p = h / 46; c.fillStyle = '#0b0b0b'; c.fillRect(g - 9 * p, y, 18 * p, 2 * p); c.fillRect(g - 7 * p, y + 2 * p, 6 * p, 3 * p); c.fillRect(g + p, y + 2 * p, 6 * p, 3 * p); c.fillStyle = '#fff'; c.fillRect(g - 5 * p, y + 2 * p, p, p); c.fillRect(g + 3 * p, y + 2 * p, p, p); } else bild(c, 'avi-cool', x, h + 8, b);
      schrift(c, 'Das ist ja', w * .25, h * .32, w * .42, 34); if (t > .85) schrift(c, 'einfach!', w * .25, h * .64, w * .43, 46);
    } },
    haltstop: { vor: .25, braucht: ['nah-maja-base'], ton: { 0: 'boom' }, st: { 1: 'boom' }, karte: '#8a4fb0', sagt: () => [['maja', 'halt1', .06], ['maja', 'halt2']], male(c, w, h, t, d, s) { const z = s > 0 && !RUHIG.matches ? 1.15 : 1; bild(c, 'nah-maja-base', w * .8, h + (z - 1) * 40, w * .5 * z); schrift(c, 'Halt, stop!', w * .3, h * .3, w * .52, 46); if (s > 0) schrift(c, 'Jetzt rede ich!', w * .3, h * .7, w * .53, 38); } },
    gesamt: { vor: .3, braucht: ['nah-kaya-base', 'avi'], ton: { 0: 'knarz' }, karte: '#46a072', sagt: () => [['kaya', 'gesamt']], male(c, w, h, t) { const q = RUHIG.matches ? 0 : Math.sin(t * 5) * .03; bild(c, 'avi', w * .81, h * .42, h * .74); bild(c, 'nah-kaya-base', w * .79, h, h * .98, { sy: .68 + q, sx: 1.08 - q }); schrift(c, 'Ich bin mit der\nGesamtsituation\nunzufrieden.', w * .29, h * .5, w * .52, 36); } },
    doch: { vor: .15, braucht: ['avi', 'nah-kaya-base', 'nah-maja-gross'], karte: '#2a71a8', sagt: () => [['avi', 'doch1', .08], ['kaya', 'doch2', .08], ['maja', 'doch3']], male(c, w, h, t, d, s) { const l = [['avi', '#e8412f', 'Nein!'], ['nah-kaya-base', '#1f9296', 'Doch!'], ['nah-maja-gross', '#8a4fb0', 'Ohh!']]; l.forEach(([n, f, a], i) => { const x = i * w / 3; c.save(); feld(c, x + 1, 0, w / 3 - 2, h); c.clip(); c.fillStyle = f; c.fillRect(x, 0, w / 3, h); if (i <= s) { bild(c, n, x + w / 6 + (i === 2 ? w * .06 : i ? 0 : -w * .05), h + 4, w * (i === 2 ? .38 : i ? .36 : .34)); schrift(c, a, x + w / 6, h * .2, w * .29, 36); } c.restore(); }); } },
    sechssieben: { vor: .2, braucht: ['avi', 'kaya'], ton: { 0: 'glanz' }, karte: '#f0b400', sagt: () => [['avi', 'six', .02], ['kaya', 'seven']], male(c, w, h, t) { const s = RUHIG.matches ? 0 : Math.sin(t * 9) * h * .12; bild(c, 'kaya', w * .17, h * 1.18 + s, h * .72); bild(c, 'avi', w * .84, h * 1.12 - s, h * .8, { flip: 1 }); schrift(c, 'Six', w * .42, h * .4 + s * .5, w * .22, 60); schrift(c, 'seven!', w * .55, h * .76 - s * .5, w * .32, 50); } },
    mittwoch: { vor: .3, braucht: ['nah-kaya-gross'], st: { 1: 'schrei' }, karte: '#5b8fd6', sagt: () => [['kaya', 'mittwoch', .15], ['', '', .6]], male(c, w, h, t, d, s) { const z = s > 0 && !RUHIG.matches ? 1.12 + Math.sin(t * 60) * .012 : 1; bild(c, 'nah-kaya-gross', w * .76, h + (z - 1) * 30, w * .5 * z); schrift(c, 'Es ist\nMittwoch,', w * .27, h * .33, w * .46, 36); if (t > 1.2) schrift(c, 'meine Kater.', w * .27, h * .76, w * .46, 36); } },
  };
  /* Katze purzelt groß durchs Bild */
  function sturz(c, R, t, d, tempo, dx = 0) { const n = d.art || 'avi', b = R.b * (n === 'maja' ? .4 : .68), f = RUHIG.matches ? 0 : t * tempo, y = R.my + b * .1 + Math.sin(t * 2) * 5; c.save(); c.translate(R.x + dx, y); c.rotate(.15 + f * 1.1); bild(c, n, 0, b * .55, b); c.restore(); c.fillStyle = 'rgba(255,253,248,.55)'; for (let i = 0; i < 7; i++) { const x = R.x + dx + (i - 3) * b * .2, l = 40 + (i * 37) % 50, v = R.my - b * .75 - ((t * 300 + i * 90) % (R.b * .4)); c.fillRect(x, v, 4, l); } }
  /* Bauhelm, Mitte unten, r = halbe Breite */
  function helm(c, r) {
    const schale = () => { c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r, -r * .75, -r * .55, -r * .98, 0, -r * .98); c.bezierCurveTo(r * .55, -r * .98, r, -r * .75, r, 0); c.closePath(); }, schirm = () => { c.beginPath(); c.moveTo(-r * 1.12, -r * .06); c.quadraticCurveTo(0, -r * .2, r * 1.12, -r * .06); c.quadraticCurveTo(r * 1.22, r * .16, r * .95, r * .15); c.quadraticCurveTo(0, r * .02, -r * .95, r * .15); c.quadraticCurveTo(-r * 1.22, r * .16, -r * 1.12, -r * .06); c.closePath(); };
    c.lineJoin = 'round'; c.strokeStyle = PAPIER; c.lineWidth = r * .16; schale(); c.stroke(); schirm(); c.stroke(); c.fillStyle = GELB; schale(); c.fill(); c.save(); schale(); c.clip(); c.fillStyle = '#e3ae12'; c.fillRect(r * .5, -r, r, r * 1.1); c.strokeStyle = '#d99a08'; c.lineWidth = r * .05; for (const u of [-.52, .52]) { c.beginPath(); c.moveTo(u * r * 1.15, 0); c.quadraticCurveTo(u * r * 1.05, -r * .62, u * r * .62, -r * .9); c.stroke(); } c.restore();
    c.fillStyle = '#ffdf6b'; feld(c, -r * .15, -r * 1.04, r * .3, r * .96, r * .12); c.fill(); c.strokeStyle = '#d99a08'; c.lineWidth = r * .035; c.stroke(); c.fillStyle = '#f2b90f'; schirm(); c.fill(); c.stroke();
  }
  /* Roter Kringel mit Pfeil um die oberste Katze */
  function kringel(c, R, t, d) {
    const o = d.punkt ? d.punkt() : null; if (!o || t < .25) return; const p = { x: o.x / R.k, y: o.y / R.k, r: o.r / R.k }; const s = Math.min(1, (t - .25) / .3); c.strokeStyle = ROT; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.12, p.r, -.12, -1.2, -1.2 + 6.6 * s); c.stroke(); if (s < 1) return;
    const l = p.x > R.x ? -1 : 1, x = p.x + l * p.r * 1.25, y = p.y + 14; c.beginPath(); c.moveTo(x + l * 62, y + 46); c.quadraticCurveTo(x + l * 42, y + 4, x, y); c.moveTo(x + l * 20, y - 14); c.lineTo(x, y); c.lineTo(x + l * 16, y + 18); c.stroke();
  }

  function zeig(n, d = {}, fertig) {
    const x = ALLE[n]; if (!x || m || gezeigt.has(n) || !da(...(x.braucht || []))) return false;
    gezeigt.add(n); m = { n, x, d, t: 0, fertig, toene: new Set(), sp: x.sagt(d).filter(z => z), s: -1, u: 0, warten: x.vor || .2, spricht: '', bis: 0, aus: 0 }; zuletzt = uhr; Liste.merk.memes = [n, ...(Liste.merk.memes || []).filter(k => k !== n)].slice(0, 40); Liste.sichern(); return true;
  }
  /* nächster Satz; ohne Rückmeldung der Sprachausgabe geht es nach der geschätzten Zeit weiter */
  function sagen() {
    const j = m; j.s++; j.u = 0; const [wer, datei, pause] = j.sp[j.s], ton = (j.x.st || {})[j.s]; if (ton) Ton[ton](); j.warten = Infinity;
    const weiter = () => { if (m !== j || j.warten !== Infinity) return; j.spricht = ''; j.warten = pause === undefined ? .3 : pause; }; j.spricht = wer; if (!wer) { j.warten = pause; return; } j.bis = 9; Stimme.sag(wer, datei, weiter);
  }
  /* Von mehreren passenden das, das auf diesem Gerät am längsten nicht dran war; neue zuerst in der angegebenen Reihenfolge */
  const wahl = l => { const a = Liste.merk.memes || [], alt = n => { const i = a.indexOf(n); return i < 0 ? 99 - l.indexOf(n) / 99 : i; }; return [...l].sort((p, q) => alt(q) - alt(p))[0]; };
  const schluss = () => { const f = m && m.fertig; m = null; zuletzt = uhr; Stimme.still(); if (f) f(); };
  function schritt(dt, frei) {
    uhr += dt; if (wartet && !m) { if (uhr > wartet.bis) wartet = null; else if (frei && uhr - zuletzt > 3) { const w = wartet; wartet = null; zeig(w.n, w.d); } }
    if (!m) return; for (const s in m.x.ton || {}) if (m.t >= Number(s) && !m.toene.has(s)) { m.toene.add(s); Ton[m.x.ton[s]](); }
    m.t += dt; m.u += dt; if (m.aus) { if (m.t >= m.aus) schluss(); return; }
    if (m.warten === Infinity) { if (m.u > m.bis) { m.spricht = ''; m.warten = 0; } return; }
    m.warten -= dt; if (m.warten > 0) return; if (m.s < m.sp.length - 1) sagen(); else m.aus = m.t + (m.x.nach || 1.6);      // steht nach dem letzten Wort noch kurz
  }
  function malen(c, V) {
    if (!m) return; const x = m.x, t = m.t, k = Math.min(1, (V.H - V.oben) / 470), R = { k, W: V.W / k, H: V.H / k, oben: V.oben / k, x: V.cx / k, my: (V.oben + V.H) / 2 / k };   // auf flachen Bildschirmen alles verkleinert
    R.b = Math.min(R.W, 600, (R.H - R.oben) * .8); c.save(); if (x.voll) { c.scale(k, k); c.globalAlpha = Math.max(0, Math.min(1, t * 12, m.aus ? (m.aus - t) * 8 : 1)); x.male(c, R, t, m.d, m.s, m.u, m.spricht); c.restore(); return; }
    const w = 340, h = 170, g = Math.min((V.W - 24) / 350, 1.25, V.H * .3 / h), s = spring(t / .3) * (m.aus ? Math.min(1, Math.max(0, (m.aus - t) / .18)) : 1), y = V.H - 62 - h * g; c.translate(V.cx, y + h * g / 2 + (1 - s) * 60); c.rotate(-.03); c.scale(g * (.5 + .5 * s), g * (.5 + .5 * s)); c.globalAlpha = Math.min(1, s * 1.5); c.translate(-w / 2, -h / 2);
    c.fillStyle = 'rgba(13,43,51,.35)'; feld(c, -5, 0, w + 10, h + 10, 16); c.fill(); c.fillStyle = PAPIER; feld(c, -5, -5, w + 10, h + 10, 16); c.fill(); feld(c, 0, 0, w, h, 11); c.save(); c.clip(); c.fillStyle = x.karte; c.fillRect(0, 0, w, h); x.male(c, w, h, t, m.d, m.s, m.u); c.restore(); c.restore();
  }
  return {
    laden, zeig, wahl, schritt, malen, ALLE,
    bald(n, d) { if (!gezeigt.has(n) && !wartet) wartet = { n, d, bis: uhr + 6 }; },
    runde() { gezeigt = new Set(); wartet = null; m = null; zuletzt = uhr - 3; Stimme.still(); },
    tippen() { if (m && m.x.voll && m.t > (m.x.frueh || .8)) schluss(); },
    weg() { if (m) { m.fertig = null; schluss(); } },
    get voll() { return !!(m && m.x.voll); }, get spricht() { return !!(m && m.spricht); }, get karte() { return !!(m && !m.x.voll); }, get tempo() { return m && m.x.voll ? m.x.tempo || 0 : 1; }, get ruheSeit() { return uhr - zuletzt; },
  };
})();
