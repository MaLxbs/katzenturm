'use strict';
/* Bekannte Sprüche und Meme-Formate, gespielt von Avi, Kaya und Maja. Bilder und Töne sind selbst gemacht.
   voll: großes Bild, das Spiel hält kurz an, Tippen überspringt. Sonst: Karte unten, das Spiel läuft weiter. */
const Meme = (() => {
  const TINTE = '#0d2b33', PAPIER = '#fffdf8', ROT = '#e8412f', GELB = '#ffcf2b', FETT = 'Impact,Anton,"Arial Narrow Bold","Arial Black",sans-serif', TEXT = 'Nunito,"Trebuchet MS",sans-serif';
  const DATEI = ['nah-kaya-base', 'nah-kaya-gross', 'nah-maja-base', 'nah-maja-gross', 'kaya', 'avi', 'maja', 'avi-cool', 'avi-koenig', 'kaya-koenigin', 'maja-koenigin', 'maja-super'], B = {};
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
  function bild(c, n, x, y, w, o = {}) { const i = B[n]; if (!i) return 0; const h = w * i.height / i.width; c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); c.drawImage(i, -w / 2, -h, w, h); c.restore(); return h; }
  function strahlen(c, R, a, b, t) { c.fillStyle = a; c.fillRect(0, 0, R.W, R.H); c.fillStyle = b; const r = R.W + R.H; for (let i = 0; i < 12; i++) { const w = i * .5236 + t * .15; c.beginPath(); c.moveTo(R.x, R.my); c.arc(R.x, R.my, r, w, w + .2618); c.fill(); } }
  function grau(c, R, a = 1) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = a; c.fillStyle = '#808080'; c.fillRect(0, 0, R.W, R.H); c.restore(); }
  function dunkel(c, R, a) { c.fillStyle = `rgba(8,20,25,${a})`; c.fillRect(0, 0, R.W, R.H); }

  /* ---- Die Memes. R: Fläche {W, H, oben, x, my, b}, t: Sekunden, d: Angaben ---- */
  const ALLE = {
    /* ---- Auftakt: Kaya und Maja vor der Wand ---- */
    waswird: { voll: 1, lang: 3.9, braucht: ['nah-kaya-base', 'nah-maja-base', 'nah-maja-gross'], ton: { .1: 'wirfreuen', 1.05: 'schauen', 2.65: 'waswird' }, male(c, R, t) {
      c.fillStyle = '#b5654a'; c.fillRect(0, 0, R.W, R.H); const z = 22, b = 54; c.fillStyle = '#c97b5d'; for (let y = R.oben - 4, i = 0; y < R.H; y += z, i++) for (let x = R.x % b - b * 2 + (i % 2 ? b / 2 : 0); x < R.W; x += b) if ((x * 7 + i * 13 | 0) % 5) c.fillRect(x + 1.5, y + 1.5, b - 3, z - 3); const g = c.createRadialGradient(R.x, R.my - 40, 40, R.x, R.my, R.H * .62); g.addColorStop(0, 'rgba(255,232,180,.38)'); g.addColorStop(1, 'rgba(50,16,10,.5)'); c.fillStyle = g; c.fillRect(0, 0, R.W, R.H);
      const huepf = (von, bis) => t > von && t < bis && !RUHIG.matches ? Math.abs(Math.sin((t - von) * 14)) : 0, k = huepf(.1, .75), m = huepf(1.05, 2.05) || huepf(2.65, 3.15), nah = t > 2.55 ? 1.16 : 1; c.save(); c.translate(-R.b * .5 * (nah - 1), 0);
      const sy = R.oben + 150; feld(c, R.x - R.b * .31, sy, R.b * .62, 44, 6); c.fillStyle = '#5b2b1c'; c.fill(); c.strokeStyle = '#ffd97a'; c.lineWidth = 3; c.stroke(); klein(c, 'Leckerli für Rares', R.x, sy + 23, Math.min(20, R.b * .056), '#ffd97a', 'center', 900);
      bild(c, 'nah-kaya-base', R.x - R.b * .2, R.H, R.b * .88, { sy: 1 + k * .035 }); bild(c, t > 2.55 ? 'nah-maja-gross' : 'nah-maja-base', R.x + R.b * .3, R.H, R.b * .82 * nah, { sy: 1 + m * .05 }); c.restore();
      if (t < .98) schrift(c, 'Wir freuen uns.', R.x, R.oben + 76, R.b * .88, 60); else if (t < 2.55) schrift(c, 'Schauen wir mal,\nwas wird.', R.x, R.oben + 76, R.b * .9, 56); else if (t > 2.65) schrift(c, 'Was wird.', R.x, R.oben + 76, R.b * .9, 84);
    } },
    /* ---- daneben, erstes Mal ---- */
    erlauben: { voll: 1, lang: 1.9, braucht: ['nah-kaya-base'], ton: { 0: 'boom', .38: 'boom', .76: 'boom' }, male(c, R, t, d) {
      const z = RUHIG.matches ? 1.2 : [1, 1.25, 1.62][Math.min(2, Math.floor(t / .38))], f = (t % .38) / .38, ruck = t < 1.14 && !RUHIG.matches ? (1 - f) * 7 : 0; strahlen(c, R, '#c92f20', '#e8412f', 0);
      c.save(); c.translate(Math.sin(t * 90) * ruck, 0); bild(c, 'nah-kaya-base', R.x, R.H + (z - 1) * R.b * .2, R.b * 1.02 * z); c.restore(); schrift(c, 'Was erlauben', R.x, R.oben + 46, R.b * .88, 52); if (t > .36) schrift(c, `${d.name || 'Mensch'}?!`, R.x, R.oben + 118, R.b * .92, 80);
    } },
    bruder: { lang: 2.1, ton: { 0: 'boom' }, karte: '#e8412f', male(c, w, h, t, d) { faellt(c, w, h, t, d, w * .8); schrift(c, 'Bruder\nmuss los.', w * .31, h * .5, w * .54, 50); } },
    ruediger: { lang: 2.3, ton: { 0: 'flitz' }, karte: '#5fb4cf', male(c, w, h, t, d) { const n = d.art || 'avi', b = h * (n === 'maja' ? .34 : .56), x = w * .82 + Math.sin(t * 2.4) * 6, y = h * .42 + (RUHIG.matches ? 0 : t * h * .3); c.strokeStyle = PAPIER; c.lineWidth = 1.6; c.beginPath(); for (const u of [-1, -.35, .35, 1]) { c.moveTo(x + u * h * .3, y - h * .44); c.lineTo(x + u * h * .08, y - h * .14); } c.stroke(); c.fillStyle = ROT; c.beginPath(); c.ellipse(x, y - h * .43, h * .31, h * .27, 0, Math.PI, 0); c.fill(); c.fillStyle = PAPIER; c.beginPath(); c.ellipse(x, y - h * .43, h * .1, h * .27, 0, Math.PI, 0); c.fill(); bild(c, n, x, y + b * .75, b); schrift(c, 'Nicht so\ntief, Rüdiger!', w * .335, h * .5, w * .6, 46); } },
    kante: { lang: 2.9, ton: { 0: 'rutsch', .4: 'boom' }, karte: '#28506b', male(c, w, h, t, d) { faellt(c, w, h, t, d, w * .84); schrift(c, `Alter, er hat mich\nvon ’ner ${d.hoch || '5 m'}\nhohen Kante\nruntergeworfen!`, w * .355, h * .5, w * .64, 29); } },

    /* ---- letztes Leben ---- */
    saxophon: { voll: 1, lang: 3.3, braucht: ['nah-maja-gross'], ton: { 0: 'saxophon' }, male(c, R, t) {
      const z = RUHIG.matches ? 1.2 : 1 + (t / 3.3) ** 2 * .75, r = Math.min(1, t / 2.4); strahlen(c, R, `rgb(${18 + 150 * r},${50 - 20 * r},${59 - 30 * r})`, `rgb(${23 + 190 * r},${61 - 10 * r},${71 - 30 * r})`, t * r * 5); const q = r > .7 && !RUHIG.matches ? Math.sin(t * 60) * 3 : 0;
      bild(c, 'nah-maja-gross', R.x + R.b * .27 * z + q, R.H + (z - 1) * R.b * .5, R.b * 1.25 * z); schrift(c, 'Moment mal …', R.x, R.oben + 48, R.b * .86, 52); if (t > 1.7) schrift(c, 'Letztes Leben!', R.x, R.H - 62, R.b * .92, 66);
    } },
    panik: { voll: 1, lang: 2.7, braucht: ['nah-maja-gross', 'nah-maja-base'], ton: { 0: 'boom', .75: 'ding', 1.5: 'boom' }, male(c, R, t) {
      dunkel(c, R, .8); const h = (R.H - R.oben) / 3, l = [['nah-maja-gross', '#e8412f', '#ff7a5c', 'Panik', 'Schon wieder daneben!'], ['nah-maja-base', '#2a86a8', '#5fb4cf', 'Ruhig', 'Ein Leben ist ja noch da.'], ['nah-maja-gross', '#b3180b', '#ff4630', 'Panik', 'Es ist das letzte!']];
      l.forEach(([n, f1, f2, a, b], i) => { const s = (t - i * .75) / .16; if (s < 0) return; const y = R.oben + i * h, x0 = R.x - R.b / 2, off = (1 - spring(s)) * R.b * (i % 2 ? 1 : -1); c.save(); c.translate(off, 0); feld(c, x0, y + 3, R.b, h - 6); c.clip(); const g = c.createLinearGradient(x0, 0, x0 + R.b, 0); g.addColorStop(0, f1); g.addColorStop(1, f2); c.fillStyle = g; c.fillRect(x0, y, R.b, h);
        const w = Math.min(R.b * .48, h * 1.1) * (i === 2 ? 1.12 : 1), zit = i !== 1 && !RUHIG.matches ? Math.sin(t * 70) * 2 : 0; bild(c, n, x0 + w * .54 + zit, y + h, w); const tx = x0 + R.b * .76; schrift(c, a, tx, y + h * .4, R.b * .42, 54); klein(c, b, tx, y + h * .4 + 48, Math.min(16, R.b * .04), '#fff', 'center', 900); c.restore(); });
    } },
    losmit: { voll: 1, lang: 2.7, ton: { 0: 'duester' }, male(c, R, t, d) {
      const n = d.art || 'avi', s = Math.min(1, t / .5), b = R.b * (n === 'maja' ? .5 : .8); strahlen(c, R, '#12323b', '#173d47', t); c.save(); c.translate(R.x, R.my + b * .2); c.rotate((n === 'avi' ? 1 : -1) * 1.5 * s * s * (RUHIG.matches ? .6 : 1)); bild(c, n, 0, b * .5, b); c.restore();
      schrift(c, `Was ist denn mit\n${{ avi: 'Avi', kaya: 'Kaya', maja: 'Maja' }[n]} los?`, R.x, R.oben + 74, R.b * .86, 50); if (t > 1.1) schrift(c, 'Das sieht ja\ngar nicht gut aus.', R.x, R.H - 84, R.b * .9, 46);
    } },

    /* ---- Turm kippt: Standbild ---- */
    kranplatz: { voll: 1, lang: 2.9, braucht: ['nah-kaya-base'], ton: { 0: 'kratzer', .3: 'boom' }, male(c, R, t) {
      grau(c, R, .8); dunkel(c, R, .3); const s = spring((t - .2) / .3), b = R.b * .92; c.save(); c.translate(0, (1 - s) * b); const h = bild(c, 'nah-kaya-base', R.x, R.H, b); if (h) { c.save(); c.translate(R.x - b * .025, R.H - h * .635); c.rotate(-.03); helm(c, b * .33); c.restore(); } c.restore();
      schrift(c, 'Kranplätze', R.x, R.oben + 48, R.b * .9, 66); if (t > .55) schrift(c, 'müssen verdichtet\nsein!', R.x, R.oben + 142, R.b * .92, 54);
    } },
    komisch: { voll: 1, lang: 2.9, ton: { 0: 'kratzer', 1.1: 'grille' }, male(c, R, t, d) { grau(c, R); dunkel(c, R, .18); kringel(c, R, t, d); schrift(c, 'Das ist ja komisch.', R.x, R.oben + 46, R.b * .88, 50); if (t > 1) schrift(c, 'Wie kann das\ndenn sein?', R.x, R.H - 92, R.b * .9, 60); } },
    dasbinich: { voll: 1, lang: 3, ton: { 0: 'kratzer' }, male(c, R, t, d) { grau(c, R); dunkel(c, R, .18); kringel(c, R, t, d); schrift(c, 'Ja, das bin ich.', R.x, R.oben + 44, R.b * .86, 46); if (t > .95) schrift(c, 'Du fragst dich sicher,\nwie ich hier gelandet bin.', R.x, R.H - 92, R.b * .92, 42); } },
    verkatzt: { voll: 1, lang: 2.2, tempo: .1, ton: { 0: 'absturz' }, male(c, R, t) {
      grau(c, R, Math.min(1, t * 3)); dunkel(c, R, Math.min(.3, t)); if (t < .45) return; const s = Math.min(1, (t - .45) / .2), h = 104; c.fillStyle = `rgba(0,0,0,${.72 * s})`; c.fillRect(0, R.my - h / 2, R.W, h); c.save(); c.globalAlpha = s; c.translate(R.x, R.my); c.scale(1.35 - .35 * s, 1.35 - .35 * s); schrift(c, 'Verkatzt', 0, 2, R.b * .8, 76, { farbe: '#d8321f' }); c.restore();
    } },

    /* ---- Rundenende ---- */
    pinguin: { voll: 1, lang: 4, braucht: ['maja'], ton: { 0: 'orgel' }, male(c, R, t) {
      const g = c.createLinearGradient(0, R.oben, 0, R.H); g.addColorStop(0, '#8fb3c7'); g.addColorStop(.55, '#e6eef1'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, R.W, R.H); const y0 = R.oben + (R.H - R.oben) * .56;
      for (const [f, l, k] of [['#7f9bb0', [[-.6, 0], [-.3, .5], [-.1, .28], [.16, .78], [.36, .38], [.58, .6], [.9, 0]], 1], ['#a9bfcd', [[-.8, 0], [-.45, .3], [-.18, .12], [.06, .34], [.3, .1], [.62, .36], [1, 0]], 1]]) { c.fillStyle = f; c.beginPath(); l.forEach(([u, v]) => c.lineTo(R.x + u * Math.max(R.b, R.W * .7), y0 - v * R.b * .5 * k)); c.fill(); }
      c.fillStyle = '#fff'; const p = [R.x + .16 * Math.max(R.b, R.W * .7), y0 - .78 * R.b * .5]; c.beginPath(); c.moveTo(...p); c.lineTo(p[0] - R.b * .06, p[1] + R.b * .1); c.lineTo(p[0], p[1] + R.b * .07); c.lineTo(p[0] + R.b * .05, p[1] + R.b * .11); c.fill(); c.fillStyle = '#f4f8f9'; c.fillRect(0, y0, R.W, R.H);
      const q = Math.min(1, t / 4), x = R.x - R.b * .3 + q * R.b * .4, y = R.H - (R.H - y0) * (.12 + q * .55), b = R.b * (.27 - q * .13); c.fillStyle = 'rgba(90,120,140,.25)'; for (let i = 1; i < 12; i++) { const r = q - i * .045; if (r < 0) break; c.beginPath(); c.ellipse(R.x - R.b * .3 + r * R.b * .4 + (i % 2 ? 4 : -4), R.H - (R.H - y0) * (.12 + r * .55) + 2, 4, 2, 0, 0, 7); c.fill(); }
      bild(c, 'maja', x, y - Math.abs(Math.sin(t * 6)) * 4, b, { flip: 1, dreh: RUHIG.matches ? 0 : Math.sin(t * 6) * .1 }); if (t > 1.5) schrift(c, 'Aber warum?', R.x, R.oben + 62, R.b * .84, 60);
    } },
    erwartung: { voll: 1, lang: 3, braucht: ['kaya', 'avi', 'maja', 'kaya-koenigin'], ton: { 0: 'glanz', 1.05: 'troete' }, male(c, R, t) {
      const h = (R.H - R.oben) / 2, x0 = R.x - R.b / 2; dunkel(c, R, .85); c.save(); feld(c, x0, R.oben, R.b, h - 3); c.clip(); c.save(); c.translate(0, R.oben + h * .55 - R.my); strahlen(c, R, '#2fa7aa', '#58c3c0', t); c.restore();
      const w = h * .34, y = R.oben + h + 8, st = w * .64, x = R.x + R.b * .2; bild(c, 'kaya-koenigin', x, y - 3 * st + w * .1, w * .94); bild(c, 'kaya', x, y - 2 * st + w * .1, w); bild(c, 'avi', x, y - st, w, { flip: 1 }); bild(c, 'avi', x, y, w);
      schrift(c, 'Erwartung', R.x - R.b * .2, R.oben + h * .5, R.b * .5, 44); c.restore(); if (t < 1.05) return;
      c.save(); feld(c, x0, R.oben + h + 3, R.b, h - 3); c.clip(); c.fillStyle = '#6d7f84'; c.fillRect(x0, R.oben + h, R.b, h); c.fillStyle = '#58696e'; c.fillRect(x0, R.H - h * .22, R.b, h); const k = h * .52; c.save(); c.translate(R.x + R.b * .02, R.H - h * .33); c.rotate(-1.57); bild(c, 'kaya', 0, k * .68, k); c.restore();
      for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; c.fillStyle = GELB; c.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? 4 : 9, v = j * .628; c.lineTo(R.x - R.b * .2 + Math.cos(a) * 40 + Math.cos(v) * q, R.H - h * .6 + Math.sin(a) * 11 + Math.sin(v) * q); } c.fill(); }
      schrift(c, 'Realität', R.x + R.b * .2, R.oben + h + 46, R.b * .5, 44); c.restore();
    } },
    jelegen: { voll: 1, lang: 2.7, braucht: ['nah-kaya-base'], ton: { 0: 'grille' }, male(c, R, t) { strahlen(c, R, '#3f7d4b', '#4a8f57', 0); const z = RUHIG.matches ? 1 : 1 + t * .05; bild(c, 'nah-kaya-base', R.x, R.H, R.b * .96 * z); for (let i = 0; i < 3; i++) if (t > .3 + i * .3) schrift(c, '?', R.x + (i - 1) * R.b * .3, R.H - R.b * (i === 1 ? .98 : .9) + Math.sin(t * 3 + i) * 5, 60, 52, { farbe: GELB }); schrift(c, 'Woran hat et', R.x, R.oben + 46, R.b * .86, 54); if (t > .8) schrift(c, 'jelegen?', R.x, R.oben + 122, R.b * .9, 76); } },
    fertig: { voll: 1, lang: 2.2, braucht: ['nah-maja-base'], ton: { 0: 'boom', .7: 'tusch' }, male(c, R, t) { strahlen(c, R, '#7d1d2a', '#93283a', 0); const z = t > .7 && !RUHIG.matches ? 1.2 : 1; bild(c, 'nah-maja-base', R.x + R.b * .26 * z, R.H + (z - 1) * R.b * .5, R.b * 1.22 * z); schrift(c, 'Ich habe', R.x, R.oben + 50, R.b * .8, 58); if (t > .7) schrift(c, 'fertig!', R.x, R.H - 64, R.b * .9, 88); } },
    tuersteher: { voll: 1, lang: 2.7, braucht: ['avi-cool'], ton: { 0: 'boom', .8: 'boom' }, male(c, R, t) { strahlen(c, R, '#1c2140', '#262d55', 0); const w = R.b * .9, h = (R.H - R.oben) * .78; c.fillStyle = '#a82517'; feld(c, R.x - w * .32, R.H - h, w * .64, h + 20, 14); c.fill(); c.strokeStyle = GELB; c.lineWidth = 8; c.stroke(); bild(c, 'avi-cool', R.x - R.b * .06, R.H + 6, R.b * 1.12); c.strokeStyle = GELB; c.fillStyle = GELB; c.lineWidth = 7; const y = R.H - 128; c.beginPath(); c.moveTo(R.x - w * .5, y); c.quadraticCurveTo(R.x, y + 74, R.x + w * .5, y); c.strokeStyle = '#e8412f'; c.stroke(); for (const s of [-1, 1]) { c.fillRect(R.x + s * w * .5 - 5, y - 8, 10, 160); c.beginPath(); c.arc(R.x + s * w * .5, y - 12, 11, 0, 7); c.fill(); }
      schrift(c, 'Du kommst hier', R.x, R.oben + 48, R.b * .88, 52); if (t > .8) schrift(c, 'net rein!', R.x, R.H - 58, R.b * .88, 78); } },
    ragebait: { voll: 1, lang: 2.6, braucht: ['nah-maja-gross'], ton: { 0: 'boom', .8: 'boom' }, male(c, R, t, d) { strahlen(c, R, '#28304d', '#323c60', t); const z = t > .8 && !RUHIG.matches ? 1.3 : 1; bild(c, 'nah-maja-gross', R.x + R.b * .24 * z, R.H + (z - 1) * R.b * .22, R.b * 1.2 * z); schrift(c, `Nur ${d.cm || 9} cm.`, R.x, R.oben + 50, R.b * .8, 60); if (t > .8) schrift(c, 'Das ist doch\nRagebait!', R.x, R.H - 74, R.b * .9, 58); } },
    fehler: { voll: 1, lang: 2.4, ton: { 0: 'ding', .22: 'ding', .44: 'ding', .66: 'ding' }, male(c, R, t) {
      dunkel(c, R, .62); const w = Math.min(R.b * .8, 320), h = 156, n = Math.min(4, Math.floor(t / .22) + 1);
      for (let i = 0; i < n; i++) { const x = R.x - w / 2 + (i - 1.5) * 16, y = R.my - h / 2 + (i - 1.5) * 26; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 5, y + 6, w, h); c.fillStyle = '#d5dadb'; c.fillRect(x, y, w, h); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 1, y + h); c.lineTo(x + 1, y + 1); c.lineTo(x + w, y + 1); c.stroke(); c.strokeStyle = '#5b666a'; c.beginPath(); c.moveTo(x + w - 1, y); c.lineTo(x + w - 1, y + h - 1); c.lineTo(x, y + h - 1); c.stroke();
        c.fillStyle = '#1f7f86'; c.fillRect(x + 4, y + 4, w - 8, 26); klein(c, 'katzenturm.exe', x + 13, y + 18, 15, '#fff'); c.fillStyle = '#d5dadb'; c.fillRect(x + w - 28, y + 8, 19, 18); klein(c, '×', x + w - 18.5, y + 17, 17, TINTE, 'center', 900);
        c.fillStyle = ROT; c.beginPath(); c.arc(x + 36, y + 70, 17, 0, 7); c.fill(); klein(c, '×', x + 36, y + 70, 27, '#fff', 'center', 900); klein(c, 'Aufgabe erfolgreich', x + 66, y + 61, 16); klein(c, 'gescheitert.', x + 66, y + 82, 16); c.fillStyle = '#eef1f1'; c.fillRect(x + w / 2 - 44, y + h - 45, 88, 30); c.strokeStyle = TINTE; c.lineWidth = 1.5; c.strokeRect(x + w / 2 - 44, y + h - 45, 88, 30); klein(c, 'Miau', x + w / 2, y + h - 29, 15, TINTE, 'center'); }
    } },
    koenig: { voll: 1, lang: 2.4, ton: { .1: 'hupe' }, male(c, R, t, d) { strahlen(c, R, '#f0b400', '#ffcf2b', t * 2); const n = d.wer || 'avi-koenig', w = R.b * (n[0] === 'm' ? .56 : .82), s = spring(t / .35); bild(c, n, R.x, R.H - 74 + (1 - s) * R.H * .6, w, { flip: n[0] === 'a' }); schrift(c, 'Ich bin jetzt König.', R.x, R.oben + 48, R.b * .88, 54); if (t > .75) schrift(c, 'Weisste Bescheid.', R.x, R.H - 50, R.b * .92, 60); } },

    /* ---- Karten im laufenden Spiel: Fläche w × h ---- */
    einfach: { lang: 2.3, braucht: ['avi', 'avi-cool'], ton: { .75: 'hupe' }, karte: '#1f9296', male(c, w, h, t) {
      const b = h * .98, x = w * .72; if (t < .75) { bild(c, 'avi', x + b * .04, h + 8, b * .787, {}); const y = -20 + (t / .75) ** 2 * (h * .3 + 14), g = x + b * .235, p = h / 46; c.fillStyle = '#0b0b0b'; c.fillRect(g - 9 * p, y, 18 * p, 2 * p); c.fillRect(g - 7 * p, y + 2 * p, 6 * p, 3 * p); c.fillRect(g + p, y + 2 * p, 6 * p, 3 * p); c.fillStyle = '#fff'; c.fillRect(g - 5 * p, y + 2 * p, p, p); c.fillRect(g + 3 * p, y + 2 * p, p, p); } else bild(c, 'avi-cool', x, h + 8, b);
      schrift(c, 'Das ist ja', w * .25, h * .32, w * .42, 34); if (t > .75) schrift(c, 'einfach!', w * .25, h * .64, w * .43, 46);
    } },
    haltstop: { lang: 2.6, braucht: ['nah-maja-base'], ton: { 0: 'boom', .8: 'boom' }, karte: '#8a4fb0', male(c, w, h, t) { const z = t > .8 && !RUHIG.matches ? 1.15 : 1; bild(c, 'nah-maja-base', w * .8, h + (z - 1) * 40, w * .5 * z); schrift(c, 'Halt, stop!', w * .3, h * .3, w * .52, 46); if (t > .8) schrift(c, 'Jetzt rede ich!', w * .3, h * .7, w * .53, 38); } },
    gesamt: { lang: 3, braucht: ['nah-kaya-base', 'avi'], ton: { 0: 'knarz', 1.2: 'knarz' }, karte: '#46a072', male(c, w, h, t) { const q = RUHIG.matches ? 0 : Math.sin(t * 5) * .03; bild(c, 'avi', w * .81, h * .42, h * .74); bild(c, 'nah-kaya-base', w * .79, h, h * .98, { sy: .68 + q, sx: 1.08 - q }); schrift(c, 'Ich bin mit der\nGesamtsituation\nunzufrieden.', w * .29, h * .5, w * .52, 36); } },
    raus: { lang: 2.2, braucht: ['avi'], ton: { .55: 'flitz', 0: 'alarm' }, karte: '#8fd67a', male(c, w, h, t) { const f = Math.max(0, t - .55); bild(c, 'avi', w * .28 + f * f * w * 3.2 + (f ? 0 : Math.sin(t * 60) * 2), h + 6, h * .95, { dreh: f ? -.12 : 0 }); if (f) { c.fillStyle = 'rgba(255,253,248,.8)'; for (let i = 0; i < 4; i++) c.fillRect(w * .05 + i * 9, h * (.3 + i * .14), w * .3 * Math.min(1, f * 5), 4); } schrift(c, 'Ich muss\nhier raus!', w * (f ? .5 : .7), h * .5, w * (f ? .8 : .52), f ? 56 : 44); } },
    sechssieben: { lang: 2.4, braucht: ['avi', 'kaya'], ton: { 0: 'glanz' }, karte: '#f0b400', male(c, w, h, t) { const s = RUHIG.matches ? 0 : Math.sin(t * 9) * h * .12; bild(c, 'kaya', w * .17, h * 1.18 + s, h * .72); bild(c, 'avi', w * .84, h * 1.12 - s, h * .8, { flip: 1 }); schrift(c, 'Six', w * .42, h * .4 + s * .5, w * .22, 60); schrift(c, 'seven!', w * .55, h * .76 - s * .5, w * .32, 50); } },
    mittwoch: { lang: 3, braucht: ['nah-kaya-gross'], ton: { 1.5: 'schrei' }, karte: '#5b8fd6', male(c, w, h, t) { const z = t > 1.5 && !RUHIG.matches ? 1.12 + Math.sin(t * 60) * .012 : 1; bild(c, 'nah-kaya-gross', w * .76, h + (z - 1) * 30, w * .5 * z); schrift(c, 'Es ist\nMittwoch,', w * .27, h * .33, w * .46, 36); if (t > .8) schrift(c, 'meine Kater.', w * .27, h * .76, w * .46, 36); } },
  };
  /* Katze purzelt aus dem Bild */
  function faellt(c, w, h, t, d, x) { const n = d.art || 'avi', k = n === 'maja', f = RUHIG.matches ? 0 : t; bild(c, n, x + f * 2, h * (k ? .74 : .96) + f * f * 3, h * (k ? .5 : .78), { dreh: .1 + f * .1, flip: n === 'avi' }); }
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
    gezeigt.add(n); m = { n, x, d, t: 0, fertig, toene: new Set() }; zuletzt = uhr; const l = Liste.merk.memes = [n, ...(Liste.merk.memes || []).filter(k => k !== n)].slice(0, 30); Liste.sichern(); return l.length > 0;
  }
  /* Von mehreren passenden das, das auf diesem Gerät am längsten nicht dran war */
  const wahl = l => { const a = Liste.merk.memes || [], alt = n => { const i = a.indexOf(n); return i < 0 ? 99 + Math.random() : i; }; return [...l].sort((p, q) => alt(q) - alt(p))[0]; };
  const schluss = () => { const f = m && m.fertig; m = null; zuletzt = uhr; if (f) f(); };
  function schritt(dt, frei) {
    uhr += dt; if (wartet && !m) { if (uhr > wartet.bis) wartet = null; else if (frei && uhr - zuletzt > 4) { const w = wartet; wartet = null; zeig(w.n, w.d); } }
    if (!m) return; for (const s in m.x.ton || {}) if (m.t >= Number(s) && !m.toene.has(s)) { m.toene.add(s); Ton[m.x.ton[s]](); } m.t += dt; if (m.t >= m.x.lang) schluss();
  }
  function malen(c, V) {
    if (!m) return; const x = m.x, t = m.t, k = Math.min(1, (V.H - V.oben) / 470), R = { k, W: V.W / k, H: V.H / k, oben: V.oben / k, x: V.cx / k, my: (V.oben + V.H) / 2 / k };   // auf flachen Bildschirmen alles verkleinert
    R.b = Math.min(R.W, 600, (R.H - R.oben) * .8); c.save(); if (x.voll) { c.scale(k, k); const a = Math.min(1, t * 12, (x.lang - t) * 8); c.globalAlpha = Math.max(0, a); if (x.tempo === undefined && a < 1) c.globalAlpha = Math.max(0, a); x.male(c, R, t, m.d); c.restore(); return; }
    const w = Math.min(V.W - 40, 340), h = w * .5, g = Math.min(1, V.H * .26 / h), s = spring(t / .3) * Math.min(1, Math.max(0, (x.lang - t) / .18)), y = V.H - 62 - h * g; c.translate(V.cx, y + h * g / 2 + (1 - s) * 60); c.rotate(-.03); c.scale(g * (.5 + .5 * s), g * (.5 + .5 * s)); c.globalAlpha = Math.min(1, s * 1.5); c.translate(-w / 2, -h / 2);
    c.fillStyle = 'rgba(13,43,51,.35)'; feld(c, -5, 0, w + 10, h + 10, 16); c.fill(); c.fillStyle = PAPIER; feld(c, -5, -5, w + 10, h + 10, 16); c.fill(); feld(c, 0, 0, w, h, 11); c.save(); c.clip(); c.fillStyle = x.karte; c.fillRect(0, 0, w, h); x.male(c, w, h, t, m.d); c.restore(); c.restore();
  }
  return {
    laden, zeig, wahl, schritt, malen, ALLE,
    bald(n, d) { if (!gezeigt.has(n) && !wartet) wartet = { n, d, bis: uhr + 4 }; },
    runde() { gezeigt = new Set(); wartet = null; m = null; zuletzt = uhr - 3; },
    tippen() { if (m && m.x.voll && m.t > .45) schluss(); },
    get voll() { return !!(m && m.x.voll); }, get karte() { return !!(m && !m.x.voll); }, get tempo() { return m && m.x.voll ? m.x.tempo || 0 : 1; }, get ruheSeit() { return uhr - zuletzt; },
  };
})();
