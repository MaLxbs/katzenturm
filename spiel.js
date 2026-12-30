'use strict';
{
const $ = id => document.getElementById(id);
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)'), MAUS = matchMedia('(pointer: fine)').matches;
const TINTE = '#0d2b33', ROT = '#e8412f', GELB = '#ffcf2b', PAPIER = '#fffdf8';
const GROSS = '"Lilita One","Arial Black",Impact,sans-serif', KLEIN = 'Nunito,"Trebuchet MS",sans-serif';

/* =============== Regeln (alles in cm) ===============
   h: so viel wächst der Turm, halt: halbe Breite, auf der die nächste Katze noch sitzen kann, kg: Gewicht für die Balance,
   oben: Scheitel über dem Sitzpunkt, gurt: Kranschlaufe [links x,y, rechts x,y, Mitte y] */
const ART = {
  avi:  { name: 'Avi',  h: 34, halt: 15, kg: 1,    oben: 49.5, gurt: [-20, 19, 16.5, 18, 8] },
  kaya: { name: 'Kaya', h: 38, halt: 15, kg: 1.15, oben: 50,   gurt: [-20, 16, 20, 16, 7] },
  maja: { name: 'Maja', h: 18, halt: 8,  kg: .35,  oben: 25.6, gurt: [-5.8, 10.5, 8.7, 10.5, 6] },   // halb so groß
};
const KISSEN_HALT = 20, AUSSCHLAG = 42, FALLHOEHE = 55, G = 850, GENAU = 3, FLAUSCH = .06;
const periode = n => .95 + 2.15 * Math.exp(-n / 32);               // Sekunden je Schwung, wird schneller
const schwanken = n => Math.min(15, Math.max(0, (n - 5) * .3));   // Ausschlag der Turmspitze

/* Schwächste Stelle: Liegt der Schwerpunkt aller Katzen darüber noch auf der unteren? r > 1 heißt: Der Turm kippt. */
function lage(turm) {
  let m = 0, mx = 0, b = { r: 0, j: -1, c: 0, halt: 25 };
  for (let i = turm.length - 1; i >= 0; i--) {
    const q = turm[i], u = turm[i - 1], kg = ART[q.art].kg * q.f * q.f; m += kg; mx += kg * q.x;
    const halt = u ? ART[u.art].halt * u.f * (u.art === 'maja' ? 2.1 : 1.45) : 25, c = mx / m - (u ? u.x : 0), r = Math.abs(c) / halt;
    if (r > b.r) b = { r, j: i - 1, c, halt };
  }
  return b;
}
/* d: Abstand zur Mitte der obersten Katze im Moment der Landung */
function aufsetzen(turm, art, d, kombi) {
  const o = turm[turm.length - 1], halt = o ? ART[o.art].halt * o.f : KISSEN_HALT, x0 = o ? o.x : 0;
  if (Math.abs(d) > halt) return { daneben: true };
  if (Math.abs(d) <= GENAU * (art === 'maja' || (o && o.art === 'maja') ? .85 : 1)) return { genau: true, x: x0, kombi: kombi + 1, f: 1 + Math.min(kombi + 1, 6) * FLAUSCH };
  return { x: x0 + d, kombi: 0, f: 1, knapp: Math.abs(d) > halt * .7 };
}
function ziehen() {   // sechs Große und eine Maja je Runde, nie zwei Majas hintereinander, nie als Erste
  if (!S.tuete.length) { S.tuete = ['avi', 'avi', 'avi', 'kaya', 'kaya', 'kaya', 'maja']; for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.tuete[i], S.tuete[j]] = [S.tuete[j], S.tuete[i]]; } }
  let k = 0; if (S.letzte === 'maja' || S.turm.length < 2) k = Math.max(0, S.tuete.findIndex(a => a !== 'maja'));
  return S.letzte = S.tuete.splice(k, 1)[0];
}
const VERGLEICH = [[35, 'ein Gartenzwerg'], [80, 'ein Küchentisch'], [185, 'ein Kühlschrank'], [250, 'eine Zimmerdecke'], [320, 'ein Elefant'], [550, 'eine Giraffe'], [850, 'ein Einfamilienhaus'], [1000, 'der Zehner im Freibad'], [1500, 'ein fünfstöckiges Haus'], [2600, 'das Brandenburger Tor'], [4600, 'die Freiheitsstatue ohne Sockel'], [5600, 'der Schiefe Turm von Pisa'], [9800, 'die Frauenkirche in München'], [15700, 'der Kölner Dom']];
const meter = cm => (cm / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m';
const katzen = n => n === 1 ? '1 Katze' : n + ' Katzen';

/* =============== Zustand =============== */
const S = { bild: 'start', name: '', zeit: 0, pause: false };
const neuerStand = () => Object.assign(S, { turm: [], leben: 3, kombi: 0, genau: 0, hoehe: 0, anzahl: 0, phase: Math.random() * 6, seil: 0, art: null, flip: false, fall: null, weg: [], boden: [], schwank: 0, wackel: 0, lage: lage([]), tuete: [], letzte: '', vorbei: new Set(), rekord: false, ziele: [], plan: [], teile: [], worte: [], ruck: 0, kipp: null, schwenk: null, eile: false, vogelAb: 0, tippBis: 0, gesagt: {} });
const setzen = (art, x, f, flip) => ({ art, x, xd: x, f, fd: f, fv: 0, s: 0, v: 0, flip, dreh: 0, drehZ: 0, saat: Math.random() * 4, froh: 0 });
const spaeter = (s, fn) => S.plan.push([S.zeit + s, fn]);
const spitze = () => Liste.zeilen()[0] || null;

/* =============== Bühne und Kamera =============== */
const cv = $('buehne'), c = cv.getContext('2d');
const V = { W: 0, H: 0, dpr: 1, k: 3, fy: 400, cx: 195, oben: 64 };
const F = { k: 0, fy: 400, cx: 195, kam: 0, W: 0, H: 0 };         // was gerade gezeichnet wird, läuft V weich hinterher
let Z = null;
function messen() {
  const r = $('spiel').getBoundingClientRect(); if (!r.width || !r.height) return;
  V.W = F.W = r.width; V.H = F.H = r.height; V.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(V.W * V.dpr), h = Math.round(V.H * V.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const rand = V.W >= 980 ? 320 : 0; V.oben = $('kopf').offsetHeight;
  V.k = Math.min((V.W - rand) / 132, (V.H - V.oben) / 215, 4.4); V.cx = (V.W - rand) / 2; V.fy = Math.max(V.oben + 122 * V.k, V.H * .58);
  figuren(); einstellen();
}
function einstellen() {
  Z = { k: V.k, fy: V.fy, cx: V.cx };
  if (S.bild === 'start' || S.bild === 'ende') {       // Turm in die Fläche setzen, die Titel und Blatt frei lassen
    const blatt = $(S.bild).getBoundingClientRect(), neben = blatt.right < V.W * .75, oben = S.bild === 'start' ? $('schild').getBoundingClientRect().bottom : 4;
    const unten = neben ? V.H - 26 : blatt.top - 4, k = Math.max(.9, Math.min(V.k * 1.15, (unten - oben) / 130)); Z = { k, fy: unten - 24 * k, cx: neben ? (blatt.right + V.W - (V.W >= 980 ? 320 : 0)) / 2 : V.W / 2 };
  }
  if (!F.k) Object.assign(F, Z);
}
const X = x => F.cx + x * F.k, Y = y => F.fy - (y - F.kam) * F.k;

/* Sticker in passender Größe vorrechnen: je Katze normal, große Pupillen, Augen zu */
const BILD = {}, FIG = {}; let figR = 0;
const laden = () => Promise.all(Object.keys(MASSE).flatMap(a => (a === 'schwanz' ? [['base', 'avi-schwanz']] : [['base', a], ['gross', a + '-gross'], ['zu', a + '-zu']]).map(([v, datei]) => new Promise((ok, nein) => { const i = new Image(); i.onload = () => { (BILD[a] = BILD[a] || {})[v] = i; ok(); }; i.onerror = nein; i.src = `katzen/${datei}.webp`; }))));
function figuren() {
  const R = V.k * V.dpr * 1.25; if (!BILD.maja || !BILD.maja.zu || Math.abs(R - figR) < figR * .04) return; figR = R;
  for (const a in MASSE) { const m = MASSE[a], r = Math.min(R, a === 'maja' ? 17 : 12.5); FIG[a] = {};
    for (const v in BILD[a]) { const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = Math.ceil(m.w * r); k.height = Math.ceil(m.h * r); g.imageSmoothingQuality = 'high'; g.drawImage(BILD[a].base, 0, 0, m.w * r, m.h * r); if (v !== 'base') { const [x, y, w, h] = m[v]; g.drawImage(BILD[a][v], x * r, y * r, w * r, h * r); } FIG[a][v] = k; } }
}
function sticker(art, augen, x, y, o = {}) {
  if (!FIG[art]) return; const m = MASSE[art], k = F.k, f = o.f || 1;
  c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale((o.flip ? -1 : 1) * f * (o.sx || 1), f * (o.sy || 1));
  if (art === 'avi') { const s = MASSE.schwanz; c.save(); c.translate(-16.35 * k, -6.8 * k); c.rotate(Math.sin(S.zeit * 1.9 + (o.saat || 0) * 3) * .11); c.drawImage(FIG.schwanz.base, -s.ax * k, -s.ay * k, s.w * k, s.h * k); c.restore(); }
  c.drawImage(FIG[art][augen] || FIG[art].base, -m.ax * k, -m.ay * k, m.w * k, m.h * k); c.restore();
}
const text = (t, x, y, px, farbe, o = {}) => { c.font = `${o.fett || 400} ${px}px ${o.klein ? KLEIN : GROSS}`; c.textAlign = o.an || 'center'; c.textBaseline = 'middle'; if (o.rand) { c.lineJoin = 'round'; c.strokeStyle = o.randFarbe || PAPIER; c.lineWidth = o.rand; c.strokeText(t, x, y); } c.fillStyle = farbe; c.fillText(t, x, y); };
const kasten = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

/* =============== Ablauf =============== */
function bild(b) { S.bild = b; $('spiel').dataset.bild = b === 'start' || b === 'ende' ? b : 'spiel'; einstellen(); }
function startbild() {
  neuerStand(); S.turm = [setzen('kaya', 0, 1, false), setzen('avi', 0, 1, true), setzen('maja', -1, 1, false)]; F.kam = 0; S.pause = false; $('pause').hidden = true;
  $('name').value = S.name || Liste.merk.name || ''; anzeigen(); bild('start');
}
function losgehts() {
  const alt = S.bild === 'start' ? S.turm : []; let y = 0; neuerStand();
  for (const [i, q] of alt.entries()) { S.weg.push({ art: q.art, flip: q.flip, x: q.x, y, vx: [-150, 165, -190][i], vy: 150 + i * 30, dreh: 0, w: [-1.5, 1.5, -3][i], t: 0, sprung: true }); y += ART[q.art].h; }
  if (alt.length) Ton.miau('maja', 'kurz');
  S.ziele = Liste.zeilen().map(z => z.id); F.kam = 0; S.pause = false; $('pause').hidden = true; bild('spiel'); kopf();
  spaeter(alt.length ? .45 : .15, naechste); sagen(`${MAUS ? 'Klicke' : 'Tippe'}, wenn die Katze über dem Kissen hängt.`, 6);
}
function naechste() {
  if (S.bild !== 'spiel') return; S.art = ziehen(); S.flip = Math.random() < .5; S.seil = 0;
  if (S.art === 'maja' && !S.gesagt.maja) { S.gesagt.maja = 1; sagen('Maja ist halb so groß. Triffst du genau, gibt es ein Leben zurück.', 4.5); }
}
function loslassen() {
  Ton.wach();
  if (S.pause) return; if (S.bild === 'kippt' || S.bild === 'schwenk') { S.eile = true; return; }
  if (S.bild !== 'spiel' || !S.art || S.fall || S.seil < .72) return;
  S.fall = { art: S.art, x: kranX(), y: oben() + FALLHOEHE, vy: 0, dreh: kranNeigung(), flip: S.flip }; S.art = null; S.seilHoch = S.zeit; Ton.los(); if (S.turm.length) S.tippBis = 0;
}
const kranX = () => AUSSCHLAG * Math.sin(S.phase);
const katzeX = () => AUSSCHLAG * .9 * Math.sin(S.phase + .28);              // die Laufkatze fährt voraus
const kranNeigung = () => (kranX() - katzeX()) * .011;
const oben = () => S.turm.reduce((h, q) => h + ART[q.art].h * q.f, 0);
/* Wo Katze i gerade zu sehen ist: Ruhelage + Schwanken + Wackeln an der schwachen Stelle */
function anzeigeX(i) {
  if (i < 0) return 0; const q = S.turm[i], rel = (i + 1) / S.turm.length;
  return q.xd + S.schwank * rel ** 1.5 + (i > S.lage.j ? Math.sin(S.zeit * 7.5) * S.wackel * 1.5 * (i - S.lage.j) / Math.max(1, S.turm.length - 1 - S.lage.j) : 0);
}

function landen() {
  const a = S.fall, n = S.turm.length, d = a.x - anzeigeX(n - 1), e = aufsetzen(S.turm, a.art, d, S.kombi); S.fall = null;
  if (e.daneben) return daneben(a, d);
  const q = setzen(a.art, e.x, e.f, a.flip), xs = a.x, y = oben(); q.xd = e.x + (e.genau ? d : 0); q.fd = 1; q.dreh = a.dreh; q.v = -5.5; S.turm.push(q);
  for (let i = n - 1, s = 3.6; i >= 0 && s > .25; i--, s *= .68) { const t = S.turm[i], st = s; spaeter((n - i) * .028, () => { t.v -= st; }); }
  S.ruck = RUHIG.matches ? 0 : 5; S.kombi = e.kombi; Ton.plumps(a.art === 'maja' ? .55 : 1); try { navigator.vibrate && navigator.vibrate(e.genau ? [12, 30, 18] : 14); } catch { /* egal */ }
  fell(a.art, xs, y, e.genau ? 16 : 9);
  if (e.genau) {
    S.genau++; q.froh = S.zeit + 1.5; for (const t of S.turm) t.x *= .92; S.turm.slice(-3).forEach(t => { t.froh = S.zeit + 1.1; });
    Ton.genau(S.kombi); if (S.kombi > 1) Ton.schnurren(.9); else Ton.miau(a.art, 'kurz', .05, .7);
    wort(['Schnurrfekt!', 'Flauschig!', 'Extraflauschig!', 'Superflausch!', 'Megaflausch!', 'Flauschalarm!'][Math.min(S.kombi, 6) - 1] + (S.kombi > 1 ? ' ×' + S.kombi : ''), xs, y + ART[a.art].oben + 14, 25 + Math.min(S.kombi, 6) * 1.500, ROT);
    herzen(xs, y + ART[a.art].h * .6, 5 + S.kombi);
    if (a.art === 'maja' && S.leben < 3) { S.leben++; Ton.herz(); wort('+1 Leben', xs, y + 62, 24, TINTE); }
  } else { q.drehZ = Math.max(-.1, Math.min(.1, d * .0055)); if (e.knapp) wort('Krallen raus!', xs, y + ART[a.art].oben + 14, 22, TINTE); if (e.knapp || Math.random() < .4) Ton.miau(a.art, 'kurz', .04, .6); }
  S.lage = lage(S.turm);
  if (S.lage.r > 1) return kippen();
  S.hoehe += ART[a.art].h * q.f; S.anzahl++; kopf(); ueberholt();
  if (S.lage.r > .62) { Ton.knarz(); if (!S.gesagt.schief) { S.gesagt.schief = 1; sagen(`Der Turm wird schief. Setz die nächste Katze weiter nach ${S.lage.c > 0 ? 'links' : 'rechts'}, da wo die Blase ist.`, 5); } }
  if (S.hoehe > 830 && !S.vogelAb) { S.vogelAb = S.zeit; }
  spaeter(.12, naechste);
}
function ueberholt() {
  const ich = Liste.schluessel(S.name); let neu = null, erster = spitze();
  for (const z of Liste.zeilen()) if (z.cm < S.hoehe && !S.vorbei.has(z.id)) { S.vorbei.add(z.id); if (!neu) neu = z; }
  if (erster && S.hoehe > erster.cm && !S.rekord) { S.rekord = true; Ton.rekord(); konfetti(); wort('Neuer Rekord!', 0, S.hoehe - 48, 38, ROT, 2.200); kopf(); }
  else if (neu && !S.rekord) { Ton.vorbei(); wort(neu.id === ich ? 'Eigener Bestwert!' : `An ${neu.name} vorbei!`, 0, S.hoehe - 46, 25, TINTE, 1.700); }
}
function daneben(a, d) {
  const s = Math.sign(d) || 1, streift = Math.abs(d) < 34; S.kombi = 0; S.leben--; kopf(); Ton.rutsch(); Ton.miau(a.art, 'fall', .06, .9); spaeter(.24, () => Ton.schirm());
  S.weg.push({ art: a.art, flip: a.flip, x: a.x, y: a.y, vx: streift ? s * 70 : s * 12, vy: streift ? 105 : -a.vy * .45, dreh: a.dreh, w: streift ? s * 3.4 : s * 1.2, t: 0 });
  wort(S.leben ? ['Daneben!', 'Abgerutscht!', 'Hoppla!'][Math.floor(Math.random() * 3)] : 'Letztes Leben weg!', a.x * .6, a.y + 34, 25, TINTE); try { navigator.vibrate && navigator.vibrate(60); } catch { /* egal */ }
  if (S.leben > 0) spaeter(.5, naechste); else spaeter(.9, () => { S.schwenk = { t: 0, von: F.kam, dauer: Math.min(2.200, .8 + F.kam / 1300) }; S.bild = 'schwenk'; });
}
/* Der Teil über der schwachen Stelle kippt weg. Katzen landen auf den Pfoten. */
function kippen() {
  const l = S.lage, s = Math.sign(l.c) || 1, pos = S.turm.map((q, i) => anzeigeX(i)); let y = 0; const ys = S.turm.map(q => { const v = y; y += ART[q.art].h * q.f; return v; });
  const j = l.j, py = j < 0 ? 0 : ys[j + 1], px = (j < 0 ? 0 : pos[j]) + s * l.halt * .8, weg = S.turm.splice(j + 1);
  S.kipp = { t: 0, dauer: .6, s, px, py, max: Math.min(.5, 62 / (y - py + 30)), stuecke: weg.map((q, i) => ({ q, x0: pos[j + 1 + i], y0: ys[j + 1 + i], x: 0, y: 0, dreh: 0, frei: false, da: false })) };
  S.bild = 'kippt'; S.lage = lage(S.turm); S.wackel = 0; S.art = null; S.kombi = 0; Ton.knarz(); wort('Der Turm kippt!', 0, y + 22, 31, ROT, 1.600);
  weg.slice(-4).forEach((q, i) => Ton.miau(q.art, 'fall', .15 + i * .16, .65)); try { navigator.vibrate && navigator.vibrate([40, 40, 90]); } catch { /* egal */ }
}
function kippSchritt(dt) {
  const K = S.kipp; K.t += dt; let hoch = 0, alle = true;
  if (K.t < K.dauer) { const w = K.s * K.max * (K.t / K.dauer) ** 2.200; for (const p of K.stuecke) { const dx = p.x0 - K.px, dy = p.y0 - K.py; p.x = K.px + dx * Math.cos(w) + dy * Math.sin(w); p.y = K.py + dy * Math.cos(w) - dx * Math.sin(w); p.dreh = w; hoch = Math.max(hoch, p.y); } F.kam += (Math.max(0, hoch) - F.kam) * (1 - Math.exp(-6 * dt)); return; }
  K.stuecke.forEach((p, i) => {
    if (!p.frei) { p.frei = true; p.reihe = i % 4; p.ziel = -15 - p.reihe * 9; p.dauer = Math.sqrt(2 * Math.max(10, p.y - p.ziel) / 981); p.t = 0; p.ya = p.y; p.xa = p.x; p.xz = (((i * 37 + 11) % 100) / 100 - .5) * 2 * Math.min(56, V.W / 2 / F.k - 12); p.da0 = p.dreh; p.runden = p.y > 500 ? 2 : p.y > 60 ? 1 : 0; }
    p.t += dt; const t = Math.min(1, p.t / p.dauer);
    if (!p.da) { p.x = p.xa + (p.xz - p.xa) * t; p.y = p.ya - (p.ya - p.ziel) * t * t; p.dreh = p.da0 * (1 - t) + K.s * 6.283 * p.runden * t; if (t >= 1) { p.da = true; p.dreh = 0; p.q.v = -7; p.q.flip = p.xz > 0 !== (p.q.art === 'maja'); fell(p.q.art, p.x, p.y, 5); if (i < 5) { Ton.plumps(.4); Ton.miau(p.q.art, 'kurz', .1 + i * .08, .5); } } else alle = false; }
    feder(p.q, dt); hoch = Math.max(hoch, p.y);
  });
  F.kam += (Math.max(0, hoch) - F.kam) * (1 - Math.exp(-14 * dt));
  if (alle && F.kam < 3) { S.boden = K.stuecke; S.kipp = null; spaeter(.5, ende); S.bild = 'ruhe'; }
}

const feder = (q, dt) => { q.v += (-210 * q.s - 15 * q.v) * dt; q.s = Math.max(-.34, Math.min(.2, q.s + q.v * dt)); };
function schritt(dt) {
  S.zeit += dt; const T = S.zeit, n = S.turm.length;
  for (let i = S.plan.length - 1; i >= 0; i--) if (S.plan[i][0] <= T) { const fn = S.plan[i][1]; S.plan.splice(i, 1); fn(); }
  S.phase += dt * 6.2832 / periode(n); S.seil = Math.min(1, S.seil + (S.art ? dt / .3 : 0));
  const amp = S.bild === 'start' ? .7 : schwanken(n); S.schwankA = (S.schwankA || 0) + (amp - (S.schwankA || 0)) * dt * 1.500; S.schwank = S.schwankA * Math.sin(T * 1.430);
  const wz = S.bild === 'spiel' ? Math.max(0, Math.min(1, (S.lage.r - .62) / .38)) : 0; S.wackel += (wz - S.wackel) * dt * 5;
  for (const q of S.turm) { q.xd += (q.x - q.xd) * (1 - Math.exp(-11 * dt)); q.dreh += (q.drehZ - q.dreh) * (1 - Math.exp(-12 * dt)); q.fv += ((q.f - q.fd) * 260 - q.fv * 17) * dt; q.fd += q.fv * dt; feder(q, dt); }
  for (const p of S.boden) feder(p.q, dt);
  if (S.fall) { const a = S.fall; a.vy += G * dt; a.y -= a.vy * dt; a.dreh *= Math.exp(-7 * dt); if (a.y <= oben()) { a.y = oben(); landen(); } }
  for (const w of S.weg) {
    w.t += dt;
    if (!w.sprung && w.t > .24) { w.auf = Math.min(1, (w.auf || 0) + dt * 6); w.vy += (-54 - w.vy) * dt * 7; w.vx += (Math.max(-46, Math.min(46, w.x)) - w.x + Math.sin(T * 1.500) * 9 - w.vx) * dt * 3; w.dreh += (Math.sin(w.t * 2.600) * .13 - w.dreh) * dt * 6; }
    else { w.vy -= 620 * dt; w.dreh += w.w * dt; }
    w.x += w.vx * dt; w.y += w.vy * dt;
  }
  S.weg = S.weg.filter(w => w.y > F.kam - 230 && w.t < 9);
  for (const p of S.teile) { p.t += dt; p.vy -= p.g * dt; p.vx *= 1 - p.l * dt; p.vy *= 1 - p.l * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.w * dt; } S.teile = S.teile.filter(p => p.t < p.lang);
  S.worte = S.worte.filter(w => T - w.t0 < w.lang);
  S.ruck *= Math.exp(-13 * dt);
  if (S.bild === 'spiel') F.kam += (oben() - F.kam) * (1 - Math.exp(-7.500 * dt));
  else if (S.bild === 'kippt') kippSchritt(dt);
  else if (S.bild === 'schwenk') { const w = S.schwenk; w.t += dt; const t = Math.min(1, w.t / w.dauer); F.kam = w.von * (1 - (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)); if (t >= 1) { S.schwenk = null; S.bild = 'ruhe'; ende(); } }
  else F.kam += -F.kam * (1 - Math.exp(-8 * dt));
}

/* ---- Teilchen und Worte ---- */
const zufall = (a, b) => a + Math.random() * (b - a);
const HAAR = { avi: ['#ffffff', '#f3ede2'], kaya: ['#ecd7b8', '#cfae88', '#fffdf8'], maja: ['#4a4c58', '#fffdf8'] };
const teil = o => { if (S.teile.length < 170) S.teile.push({ t: 0, g: 0, l: 0, d: zufall(0, 6), w: zufall(-2, 2), lang: 1, ...o }); };
const fell = (art, x, y, n) => { if (RUHIG.matches) return; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; teil({ art: 'fell', x: x + s * zufall(8, 20), y: y + zufall(-1, 5), vx: s * zufall(25, 120), vy: zufall(8, 70), g: 45, l: 2.600, r: zufall(1.300, 2.900), f: HAAR[art][i % HAAR[art].length], lang: zufall(.5, 1) }); } };
const herzen = (x, y, n) => { if (RUHIG.matches) n = 2; for (let i = 0; i < n; i++) teil({ art: 'herz', x: x + zufall(-20, 20), y: y + zufall(-6, 16), vx: zufall(-24, 24), vy: zufall(30, 85), l: .8, r: zufall(2.500, 4.600), f: ROT, w: 0, d: zufall(-.3, .3), lang: zufall(.7, 1.200) }); };
const konfetti = () => { if (RUHIG.matches) return; for (let i = 0; i < 90; i++) teil({ art: 'zettel', x: zufall(-60, 60), y: F.kam + zufall(70, 150), vx: zufall(-40, 40), vy: zufall(-30, 60), g: 90, l: .9, r: zufall(2, 3.600), f: [ROT, GELB, PAPIER, '#7ccac6'][i % 4], lang: zufall(1.600, 3) }); };
const wort = (t, x, y, px, farbe, lang = 1.050) => S.worte.push({ t, x, y, px, farbe, lang, t0: S.zeit, d: zufall(-.06, .06) });
function sagen(t, s) { $('tipp').textContent = t; $('tipp').classList.remove('aus'); S.tippBis = S.zeit + s; }

/* =============== Malen =============== */
function malen() {
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); if (S.ruck > .05) c.translate(0, S.ruck * Math.sin(S.zeit * 60) * .6 + S.ruck * .4);
  const T = S.zeit, spiel = S.bild !== 'start' && S.bild !== 'ende';
  Kulisse.hinten(c, F, T, S); zollstock(); if (spiel) fahnen();
  turmMalen(T);
  for (const p of [...(S.kipp ? S.kipp.stuecke : S.boden)].sort((a, b) => (a.reihe || 0) - (b.reihe || 0))) sticker(p.q.art, p.da ? ((T + p.q.saat) % 3.7 < .14 ? 'zu' : 'base') : 'gross', X(p.x), Y(p.y), { f: p.q.f, dreh: p.dreh, flip: p.q.flip, sy: 1 + p.q.s, sx: 1 - p.q.s * .6, saat: p.q.saat });
  if (S.fall) sticker(S.fall.art, 'gross', X(S.fall.x), Y(S.fall.y), { dreh: S.fall.dreh, flip: S.fall.flip, sy: 1.050, sx: .97 });
  if (S.bild === 'spiel') kran();
  for (const w of S.weg) schirmkatze(w);
  Kulisse.vorne(c, F);
  for (const p of S.teile) { const a = Math.min(1, (p.lang - p.t) / p.lang * 2.200), r = p.r * F.k; c.save(); c.globalAlpha = a; c.translate(X(p.x), Y(p.y)); c.rotate(p.d); c.fillStyle = p.f;
    if (p.art === 'herz') herz(r); else if (p.art === 'zettel') { c.scale(1, Math.cos(p.t * 9 + p.r * 5)); c.fillRect(-r * .6, -r * .35, r * 1.200, r * .7); } else { const g = r * (.6 + p.t * 1.300); c.globalAlpha = a * .85; c.beginPath(); for (const [u, v, q] of [[-.7, .1, .62], [.1, -.35, .8], [.75, .15, .55]]) { c.moveTo(u * g + q * g, v * g); c.arc(u * g, v * g, q * g, 0, 7); } c.fill(); } c.restore(); }
  for (const w of S.worte) { const t = (T - w.t0) / w.lang, p = Math.min(1, (T - w.t0) * 7), g = p < 1 ? p * (1.700 - .7 * p) : 1; c.save(); c.globalAlpha = Math.min(1, (1 - t) * 5); c.font = `400 ${w.px}px ${GROSS}`; const b = c.measureText(w.t).width / 2 + 12; c.translate(Math.max(b, Math.min(V.W - b, X(w.x))), Math.max(V.oben + 34, Y(w.y) - t * 24)); c.rotate(w.d); c.scale(g, g); text(w.t, 0, 0, w.px, w.farbe, { rand: w.px * .3 }); c.restore(); }
  if (S.bild === 'spiel') waage();
}
function herz(r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.500, -r * .1, -r * .8, -r * 1.200, 0, -r * .4); c.bezierCurveTo(r * .8, -r * 1.200, r * 1.500, -r * .1, 0, r * .9); c.fill(); }
function turmMalen(T) {
  let y = 0; const k = F.k, p = S.turm.map((q, i) => { const v = [X(anzeigeX(i)), Y(y)]; y += ART[q.art].h * q.fd * (1 + q.s); return v; });
  for (let i = S.turm.length - 1; i >= 0; i--) {           // von oben nach unten: Köpfe liegen vor der Katze darüber
    const q = S.turm[i], [x, yy] = p[i]; if (yy < -20 * k || yy > V.H + 75 * k * q.fd) continue;
    const augen = q.froh > T ? 'zu' : S.wackel > .1 && i > S.lage.j ? 'gross' : (T + q.saat) % 3.9 < .13 ? 'zu' : 'base';
    sticker(q.art, augen, x, yy, { f: q.fd, dreh: q.dreh + (S.wackel && i > S.lage.j ? Math.sin(T * 7.500 - .3) * S.wackel * .025 : 0), flip: q.flip, sy: 1 + q.s, sx: 1 - q.s * .6, saat: q.saat });
  }
  if (F.kam < 200) Kulisse.bei(c, F, 0, 0, 1, () => Kulisse.male(c, Kulisse.KISSEN));
  if (S.bild === 'start') [['Kaya', 24, 25, 1], ['Avi', -25, 62, -1], ['Maja', 13, 88, 1]].forEach(([n, x, h, s]) => schildchen(n, X(x), Y(h), s));
}
function schildchen(t, x, y, seite) { c.font = `400 17px ${GROSS}`; const b = c.measureText(t).width + 20; c.save(); c.translate(x, y); c.rotate(seite * .04); c.fillStyle = 'rgba(13,43,51,.25)'; kasten(seite > 0 ? 0 : -b, -11, b, 27, 8); c.fill(); c.fillStyle = PAPIER; kasten(seite > 0 ? 0 : -b, -14, b, 27, 8); c.fill(); text(t, seite * b / 2, .5, 17, TINTE); c.restore(); }
function kran() {
  const k = F.k, hoch = S.art ? 0 : Math.min(1, (S.zeit - (S.seilHoch || 0)) * 5), art = S.art, a = art ? ART[art] : null, t = S.seil, auf = art ? 1 - (1 - t) ** 3 * (1 - t * 1.200) : 0;
  const lx = X(katzeX()), ly = V.oben - 1, x = X(kranX()), basis = Y(oben() + FALLHOEHE) - (art ? (1 - auf) * 95 * k : 0), kopfY = art ? basis - a.oben * k : Y(oben() + FALLHOEHE + 50), hy = art ? Math.max(ly + 16, kopfY - 9 * k) : ly + 16 + (kopfY - ly - 40) * (1 - hoch) * .8;
  c.strokeStyle = TINTE; c.lineWidth = 2.600; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, hy); c.stroke();
  if (art) {
    const w = kranNeigung(), g = a.gurt, m = S.flip ? -1 : 1, P = (u, v) => [x + (u * m * Math.cos(w) + v * Math.sin(w)) * k, basis + (u * m * Math.sin(w) - v * Math.cos(w)) * k], l = P(g[0], g[1]), r = P(g[2], g[3]), u = P((g[0] + g[2]) / 2, g[4] * 2 - (g[1] + g[3]) / 2);
    if (S.turm.length < 7) { c.save(); c.globalAlpha = .55 * auf; c.strokeStyle = PAPIER; c.lineWidth = 2.500; c.setLineDash([3, 9]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, basis + 6); c.lineTo(x, Y(oben()) - 4); c.stroke(); c.restore(); }
    c.lineWidth = Math.max(3, 1.300 * k); c.strokeStyle = '#a82517'; c.lineCap = 'round'; c.beginPath(); c.moveTo(...l); c.lineTo(x, hy + 4); c.lineTo(...r); c.stroke();
    sticker(art, 'gross', x, basis, { dreh: w, flip: S.flip });
    for (const [b, f] of [[2.700, '#a82517'], [1.900, ROT]]) { c.lineWidth = b * k; c.strokeStyle = f; c.beginPath(); c.moveTo(...l); c.quadraticCurveTo(...u, ...r); c.stroke(); } c.lineCap = 'butt';
  }
  c.fillStyle = TINTE; kasten(lx - 21, ly, 42, 9, 3); c.fill(); c.fillStyle = PAPIER; for (const d of [-13, 13]) { c.beginPath(); c.arc(lx + d, ly + 3, 3, 0, 7); c.fill(); }
  c.fillStyle = GELB; c.strokeStyle = TINTE; c.lineWidth = 2.500; kasten(x - 10, hy - 9, 20, 15, 4); c.fill(); c.stroke(); c.fillStyle = TINTE; c.fillRect(x - 3, hy - 8, 6, 13);
  if (art) { c.font = `400 15px ${GROSS}`; const b = c.measureText(a.name).width + 14, xs = x > V.cx + 12 ? x - 13 - b : x + 13; c.fillStyle = PAPIER; kasten(xs, hy - 14, b, 22, 7); c.fill(); text(a.name, xs + b / 2, hy - 2.500, 15, TINTE); }
}
function schirmkatze(w) {
  if (w.auf) { const a = ART[w.art], k = F.k; c.save(); c.translate(X(w.x), Y(w.y)); c.rotate(w.dreh); c.translate(0, -(a.oben + 17) * k); c.strokeStyle = PAPIER; c.lineWidth = 1.600; c.beginPath(); for (const u of [-25, -9, 9, 25]) { c.moveTo(u * k * w.auf, 0); c.lineTo(u * .3 * k, 24 * k); } c.stroke(); c.scale(k * w.auf, k * w.auf); Kulisse.male(c, Kulisse.SCHIRM); c.restore(); }
  sticker(w.art, 'gross', X(w.x), Y(w.y), { dreh: w.dreh, flip: w.flip, saat: 1 });
}
function zollstock() {
  const k = F.k, x = X(-64.500), b = 7.600 * k, u = Math.min(V.H + 5, Y(-15)); if (u < -5) return;
  c.fillStyle = 'rgba(13,43,51,.16)'; c.fillRect(x + b, -5, 1.200 * k, u + 5); c.fillStyle = GELB; c.fillRect(x, -5, b, u + 5); c.fillStyle = '#e3ae12'; c.fillRect(x + b * .88, -5, b * .12, u + 5);
  const von = Math.max(0, Math.floor((F.kam - (V.H - F.fy) / k) / 10) * 10), bis = F.kam + F.fy / k + 10;
  for (let h = von; h <= bis; h += 10) { const y = Y(h), m = h % 100 === 0; c.fillStyle = m ? '#a82517' : TINTE; c.fillRect(x, y - (m ? 1.500 : .8), b * (m ? 1 : h % 50 ? .3 : .55), m ? 3 : 1.600); if (m && h) text(String(h / 100), x + b * .46, y - Math.max(9, 3.200 * k), Math.min(17, 5.400 * k), TINTE); }
}
function fahnen() {
  const zeilen = Liste.zeilen(), ich = Liste.schluessel(S.name), x = X(-56.500); let letzte = -1e9;
  zeilen.forEach((z, i) => {
    const y = Y(z.cm); if (y < -40 || y > V.H + 40 || (i && y - letzte < 40)) return; letzte = y; const erst = i === 0, vorbei = z.cm < S.hoehe;
    c.save(); if (vorbei) c.globalAlpha = .6;
    if (erst) { c.fillStyle = 'rgba(13,43,51,.22)'; c.fillRect(x, y + 1, V.W, 5); c.fillStyle = ROT; c.fillRect(x, y - 3, V.W, 6); c.fillStyle = PAPIER; for (let u = x + 4; u < V.W; u += 24) c.fillRect(u, y - 3, 11, 6); }
    const oben = erst ? (Liste.zustand === 'weg' ? 'Bestwert: ' : 'Rekord: ') + z.name : z.name; c.font = `800 14px ${KLEIN}`; const b1 = c.measureText(oben).width; c.font = `400 17px ${GROSS}`; const b = Math.max(b1, c.measureText(meter(z.cm)).width) + 26;
    c.translate(x, y); if (vorbei) c.rotate(.12); c.fillStyle = 'rgba(13,43,51,.24)'; tafel(b, 3); c.fillStyle = erst ? ROT : z.id === ich ? GELB : PAPIER; tafel(b, 0); const f = erst ? '#fff' : TINTE;
    text(oben, 15, -8, 14, f, { klein: 1, fett: 800, an: 'left' }); text(meter(z.cm), 15, 9, 17, f, { an: 'left' }); c.restore();
  });
}
const tafel = (b, d) => { c.beginPath(); c.moveTo(0, d); c.lineTo(10, -19 + d); c.lineTo(b, -19 + d); c.lineTo(b, 19 + d); c.lineTo(10, 19 + d); c.closePath(); c.fill(); };
/* Wasserwaage: Die Blase wandert auf die höhere Seite, genau dahin gehört die nächste Katze. */
function waage() {
  const b = Math.min(230, V.W * .56), x = V.cx - b / 2, y = V.H - 46, r = Math.min(1, S.lage.r) * -Math.sign(S.lage.c || 1); S.blase = (S.blase || 0) + (r - (S.blase || 0)) * .12; const eng = Math.abs(S.blase) > .62, rb = b * .3;
  c.fillStyle = 'rgba(13,43,51,.3)'; kasten(x, y + 4, b, 32, 8); c.fill(); c.fillStyle = GELB; kasten(x, y, b, 32, 8); c.fill(); c.fillStyle = TINTE; kasten(x, y, 11, 32, [8, 0, 0, 8]); c.fill(); kasten(x + b - 11, y, 11, 32, [0, 8, 8, 0]); c.fill();
  c.fillStyle = eng ? '#ff9a86' : '#d9f27c'; kasten(V.cx - rb, y + 6, rb * 2, 20, 10); c.fill(); c.strokeStyle = TINTE; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(V.cx + S.blase * (rb - 15), y + 16, 13, 7, 0, 0, 7); c.fill(); c.lineWidth = 1.500; c.stroke(); c.fillStyle = TINTE; c.fillRect(V.cx - 19, y + 6, 2, 20); c.fillRect(V.cx + 17, y + 6, 2, 20);
}

let vorher = 0, rest = 0;
function laufen(t) {
  requestAnimationFrame(laufen); const dt = Math.min(.06, Math.max(0, (t - vorher) / 1000)); vorher = t; if (!V.W || !Z) return;
  if (!S.pause) { rest += dt * (S.eile ? 3 : 1); while (rest >= 1 / 120) { schritt(1 / 120); rest -= 1 / 120; } }
  const e = 1 - Math.exp(-7 * dt); for (const a of ['k', 'fy', 'cx']) F[a] += (Z[a] - F[a]) * e;
  if (S.tippBis < S.zeit) $('tipp').classList.add('aus'); malen();
}

/* =============== Oberfläche =============== */
$('leben').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-4 11 4 0 12 7C20 0 28 11 12 21Z"/></svg>'.repeat(3);
const setze = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function kopf() {
  setze($('hoehe').firstElementChild, meter(S.hoehe)); setze($('hoehe').lastElementChild, katzen(S.anzahl));
  [...$('leben').children].forEach((h, i) => h.classList.toggle('weg', i >= S.leben)); $('leben').setAttribute('aria-label', `${Math.max(0, S.leben)} Leben`);
  const s = spitze(), [oben, unten] = $('rekord').children;
  if (S.rekord) { setze(oben, 'Neuer Rekord: ' + S.name); setze(unten, meter(S.hoehe)); } else if (s) { setze(oben, (Liste.zustand === 'weg' ? 'Bestwert: ' : 'Rekord: ') + s.name); setze(unten, meter(s.cm)); } else { setze(oben, 'Rekord'); setze(unten, { laedt: '…', live: 'noch frei', weg: '–' }[Liste.zustand]); }
}
function anzeigen() {      // alles, was von Bestenliste und Namen abhängt
  const s = spitze(), z = Liste.zeilen(), schild = $('schild'), n = Liste.sauber($('name').value); schild.textContent = '';
  if (s) { const b = document.createElement('b'); b.textContent = meter(s.cm); schild.append(Liste.zustand === 'weg' ? 'Bestwert hier: ' : 'Zu knacken: ', b, ` von ${s.name}`); } else schild.textContent = { laedt: 'Rekord wird geladen …', live: 'Noch kein Rekord. Setz den ersten!', weg: 'Rekord gerade nicht abrufbar' }[Liste.zustand];
  const best = n && Liste.bestwert(n); if (n || !$('namehinweis').dataset.fehlt) { $('namehinweis').textContent = best ? `Bestwert von ${n}: ${meter(best)}` : ''; delete $('namehinweis').dataset.fehlt; }
  const namen = Liste.merk.namen; $('namen').hidden = namen.length < 2; $('namen').replaceChildren(...(namen.length < 2 ? [] : namen).map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.setAttribute('aria-pressed', x === n); b.onclick = () => { $('name').value = x; anzeigen(); }; return b; }));
  $('stand').textContent = { laedt: 'Wird geladen …', live: Liste.darf === false ? 'Live für alle. Eintragen können sich nur eingeladene Mitspieler.' : 'Live für alle, die das Spiel öffnen.', weg: 'Die gemeinsame Liste ist gerade nicht erreichbar. Bis dahin zählt nur dieses Gerät.' }[Liste.zustand];
  $('leer').hidden = !!z.length || Liste.zustand === 'laedt'; reihen($('rangliste'), z.slice(0, 50).map((e, i) => [i, e]), true); $('ordnen').hidden = !Liste.darfOrdnen || !z.length; if (!Liste.darfOrdnen || !z.length) ordnen = false;
  $('ordnen').textContent = ordnen ? 'Fertig' : 'Einträge löschen'; if (S.bild === 'ende') auszug(); if (S.bild === 'spiel') kopf();
}
let ordnen = false, sicher = '';
function reihen(ol, paare, voll) {
  const ich = Liste.schluessel(S.name || $('name').value);
  ol.replaceChildren(...paare.map(([i, e]) => {
    const li = document.createElement('li'), [p, w, h] = ['platz', 'wer', 'wie'].map(k => { const s = document.createElement('span'); s.className = k; li.append(s); return s; }); p.textContent = i + 1; w.textContent = e.name; h.textContent = meter(e.cm); if (e.id === ich) li.className = 'ich';
    if (voll && ordnen) { const b = document.createElement('button'); b.type = 'button'; b.textContent = sicher === e.id ? 'Wirklich?' : 'Löschen'; b.setAttribute('aria-label', `${e.name} löschen`); b.onclick = () => { if (sicher !== e.id) { sicher = e.id; anzeigen(); return; } sicher = ''; b.disabled = true; Liste.loeschen(e.id).catch(() => { $('stand').textContent = 'Löschen hat nicht geklappt. Versuch es gleich noch einmal.'; }); }; li.append(b); }
    return li;
  }));
}
function auszug() { const z = Liste.zeilen(), ich = z.findIndex(e => e.id === Liste.schluessel(S.name)), eng = V.H < 700 ? 3 : 5, p = z.slice(0, eng).map((e, i) => [i, e]); if (ich >= eng) p.splice(eng - 1, 1, [ich, z[ich]]); reihen($('auszug'), p, false); }

function ende() {
  const cm = Math.round(S.hoehe), vorherErster = spitze(), alt = Liste.bestwert(S.name), ich = Liste.schluessel(S.name); $('tipp').classList.add('aus');
  $('endhoehe').textContent = meter(cm); $('endzahlen').textContent = `${S.name}: ${katzen(S.anzahl)}${S.genau ? `, ${S.genau}-mal genau getroffen` : ''}`;
  const v = VERGLEICH.filter(x => x[0] <= cm).pop(), hoch = v ? `Höher als ${v[1]}. ` : '';
  let u; if (cm > 0 && (!vorherErster || cm > vorherErster.cm)) { u = `Neuer Rekord! ${hoch}`; if (!S.rekord) { Ton.rekord(); konfetti(); } }
  else if (vorherErster) { const f = Math.max(1, vorherErster.cm - cm); u = vorherErster.id === ich ? `${hoch}Dein eigener Rekord liegt ${meter(f)} höher.` : `${hoch}Auf ${vorherErster.name} fehlen dir noch ${meter(f)}.`; if (cm > alt && alt) u = `Neuer eigener Bestwert! Auf ${vorherErster.name} fehlen noch ${meter(f)}.`; } else u = 'Das geht höher. Gleich nochmal?';
  if (Liste.zustand === 'weg' && u.startsWith('Neuer Rekord')) u = `Neuer Bestwert auf diesem Gerät! ${hoch}`;
  if (Liste.darf === false && u.startsWith('Neuer Rekord')) u = `Damit hättest du den Rekord geknackt! ${hoch}`;
  $('urteil').textContent = u.trim(); $('gespeichert').textContent = ''; bild('ende'); auszug(); einstellen();
  if (cm > 0) { $('gespeichert').textContent = 'Wird gespeichert …'; Liste.speichern({ name: S.name, cm, katzen: S.anzahl, genau: S.genau, am: Date.now() }).then(a => { $('gespeichert').textContent = { geteilt: 'Eingetragen. Alle Mitspieler sehen deinen Turm.', schonda: `Dein Bestwert bleibt bei ${meter(Math.max(alt, cm))}.`, nurlesen: 'Dein Turm zählt nur auf diesem Gerät: Eintragen können sich eingeladene Mitspieler.', lokal: 'Gespeichert auf diesem Gerät. Die gemeinsame Liste ist hier nicht erreichbar.', fehler: 'Gerade keine Verbindung zur Liste. Dein Turm wird beim nächsten Öffnen nachgetragen.' }[a]; anzeigen(); }); }
  $('nochmal').focus({ preventScroll: true });
}
function anmelden(e) {
  if (e) e.preventDefault(); const n = Liste.sauber($('name').value); Ton.wach();
  if (!n) { $('namehinweis').textContent = 'Erst dein Name, dann die Katzen: So steht er später beim Rekord.'; $('namehinweis').dataset.fehlt = 1; $('name').focus(); return; }
  S.name = Liste.merk.name = n; Liste.merk.namen = [n, ...Liste.merk.namen.filter(x => Liste.schluessel(x) !== Liste.schluessel(n))].slice(0, 5); Liste.sichern(); $('name').blur(); losgehts();
}
function pausieren(an) { if (an && S.bild !== 'spiel') return; S.pause = an; $('pause').hidden = !an; if (an) $('weiter').focus({ preventScroll: true }); }
const listeZeigen = an => { $('liste').hidden = !an; if (an) { ordnen = false; sicher = ''; anzeigen(); $('listezu').focus({ preventScroll: true }); } };

$('anmelden').addEventListener('submit', anmelden); $('name').addEventListener('input', anzeigen);
$('nochmal').onclick = () => { Ton.wach(); losgehts(); }; $('wechsel').onclick = () => { S.name = ''; startbild(); $('name').value = ''; anzeigen(); $('name').focus(); };
$('schild').onclick = () => { if (V.W < 980) listeZeigen(true); }; document.querySelectorAll('[data-liste]').forEach(b => { b.onclick = () => listeZeigen(true); }); $('listezu').onclick = () => listeZeigen(false);
$('ordnen').onclick = () => { ordnen = !ordnen; sicher = ''; anzeigen(); };
$('pauseknopf').onclick = () => pausieren(true); $('weiter').onclick = () => pausieren(false); $('aufhoeren').onclick = () => { S.pause = false; $('pause').hidden = true; if (S.hoehe > 0) { S.plan = []; S.art = S.fall = null; S.bild = 'ruhe'; ende(); } else startbild(); };
const tonStellen = () => { const an = Liste.merk.laut; Ton.an = an; $('tonknopf').setAttribute('aria-pressed', an); $('tonknopf').setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten'); $('tonpause').textContent = an ? 'Ton ausschalten' : 'Ton einschalten'; };
$('tonknopf').onclick = $('tonpause').onclick = () => { Liste.merk.laut = !Liste.merk.laut; Liste.sichern(); tonStellen(); Ton.klick(); };
const whatsapp = t => { const l = document.createElement('a'); l.href = 'https://wa.me/?text=' + encodeURIComponent(`${t} ${location.origin + location.pathname}`); l.target = '_blank'; l.rel = 'noopener'; l.click(); };
$('einladen').onclick = () => { const s = spitze(); whatsapp(s ? `Der Rekord beim Katzenturm liegt bei ${meter(s.cm)} (${s.name}). Schaffst du mehr?` : 'Staple Avi, Kaya und Maja beim Katzenturm. Wie hoch kommst du?'); };
$('fordern').onclick = () => whatsapp(`Mein Katzenturm ist ${meter(Math.round(S.hoehe))} hoch, mit ${katzen(S.anzahl)}. Schaffst du mehr?`);
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (document.activeElement === $('name')) $('name').blur(); loslassen(); });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('liste').hidden) listeZeigen(false); else pausieren(!S.pause); return; }
  if (e.target.closest && e.target.closest('input,button,a')) { if (!(S.bild === 'spiel' && !S.pause && e.target.closest('button'))) return; }
  if ([' ', 'Enter', 'ArrowDown'].includes(e.key)) { e.preventDefault(); if (!e.repeat) loslassen(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausieren(true); });
new ResizeObserver(messen).observe($('spiel')); const blattwaechter = new ResizeObserver(einstellen); for (const id of ['start', 'ende', 'schild']) blattwaechter.observe($(id));

/* =============== Start =============== */
function los() {
  S.name = ''; tonStellen(); startbild();
  Liste.start(anzeigen);
  laden().then(() => {
    figR = 0; messen();
  });
  messen(); requestAnimationFrame(laufen);
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('400 20px "Lilita One"'), document.fonts.load('800 14px Nunito')]).then(messen, () => {});
  if (MAUS) { $('regel').textContent = $('regel').textContent.replace('Tippe, und die Katze am Kran fällt.', 'Ein Klick oder die Leertaste lässt die Katze am Kran fallen.'); if (!$('name').value) $('name').focus(); }
}
los();
}
