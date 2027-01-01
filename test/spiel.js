'use strict';
{
const $ = id => document.getElementById(id);
const kat = () => Liste.spiel === 'katapult', golf = () => Liste.spiel === 'golf', alarm = () => Liste.spiel === 'alarm', AUSSEN = ['start', 'ende', 'menue', 'golf', 'alarm'];      // zweites Spiel: katapult.js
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
    const q = turm[i], u = turm[i - 1], kg = ART[q.art].kg * q.f * q.f * (q.leicht ? .4 : 1); m += kg; mx += kg * q.x;
    const halt = u ? ART[u.art].halt * u.f * (u.art === 'maja' ? 2.1 : 1.45) : 25, c = mx / m - (u ? u.x : 0), r = Math.abs(c) / halt;
    if (r > b.r) b = { r, j: i - 1, c, halt };
  }
  return b;
}
/* d: Abstand zur Mitte der obersten Katze im Moment der Landung */
function aufsetzen(turm, art, d, kombi, hilfe = {}) {      // hilfe: Boosts, weit = größeres Trefferfenster, klebt = rutscht in die Mitte
  const o = turm[turm.length - 1], halt = (o ? ART[o.art].halt * o.f * (o.breit || 1) : KISSEN_HALT) * (hilfe.klebt ? 1.35 : 1), x0 = o ? o.x : 0;
  if (Math.abs(d) > halt) return { daneben: true };
  if (Math.abs(d) <= GENAU * (art === 'maja' || (o && o.art === 'maja') ? .85 : 1) * (hilfe.weit || 1)) return { genau: true, x: x0, kombi: kombi + 1, f: 1 + Math.min(kombi + 1, 6) * FLAUSCH };
  if (hilfe.klebt) return { x: x0 + d * .18, kombi: 0, f: 1 };
  return { x: x0 + d, kombi: 0, f: 1, knapp: Math.abs(d) > halt * .7 };
}
function ziehen() {   // sechs Große und eine Maja je Runde, nie zwei Majas hintereinander, nie als Erste
  if (!S.tuete.length) { S.tuete = ['avi', 'avi', 'avi', 'kaya', 'kaya', 'kaya', 'maja']; for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.tuete[i], S.tuete[j]] = [S.tuete[j], S.tuete[i]]; } }
  let k = 0; if (S.letzte === 'maja' || S.turm.length < 2) k = Math.max(0, S.tuete.findIndex(a => a !== 'maja'));
  return S.letzte = S.tuete.splice(k, 1)[0];
}
/* Verkleidete Katzen: selten, jede mit eigener Fähigkeit */
const KOST = {
  'kaya-wikingerin': { name: 'Wikinger-Kaya', ruf: 'Wikinger-Kaya!', tipp: 'Wikinger-Kaya: Sitzt sie, wackelt drei Katzen lang nichts.' },
  'avi-cool': { name: 'Coole Avi', ruf: 'Avi, zu cool!', tipp: 'Coole Avi: Sitzt sie, wird sie doppelt so groß und zählt doppelt.' },
  'maja-super': { name: 'Supermaja', ruf: 'Supermaja!', tipp: 'Supermaja: Sitzt sie, rückt sie den schiefen Turm gerade.' },
  'kaya-loewe': { name: 'Löwen-Kaya', ruf: 'Löwen-Kaya!', tipp: 'Löwen-Kaya: Sitzt sie, traut sich zwei Katzen lang nichts zu wackeln.' },
  'kaya-toast': { name: 'Toast-Kaya', ruf: 'Toast-Kaya!', tipp: 'Toast-Kaya: Auf ihr ist besonders viel Platz.' },
  'kaya-einhorn': { name: 'Einhorn-Kaya', ruf: 'Einhorn-Kaya!', tipp: 'Einhorn-Kaya: Sitzt sie, bricht der Katzenminze-Rausch aus.' },
  'maja-biene': { name: 'Bienen-Maja', ruf: 'Summ, summ!', tipp: 'Maja im Bienenkostüm: Honig klebt. Zwei Katzen rutschen in die Mitte.' },
  'avi-koch': { name: 'Chef-Avi', ruf: 'Chef-Avi!', tipp: 'Chef-Avi: Sitzt sie, wird der Kran drei Katzen lang gemütlich.' },
  'avi-astronaut': { name: 'Astro-Avi', ruf: 'Astro-Avi!' }, 'avi-schneemann': { name: 'Schnee-Avi', ruf: 'Schnee-Avi!' }, 'avi-sushi': { name: 'Sushi-Avi', ruf: 'Sushi-Avi!' },
  'kaya-pirat': { name: 'Piraten-Kaya', ruf: 'Piraten-Kaya!' }, 'maja-taucher': { name: 'Tauch-Maja', ruf: 'Tauch-Maja!' }, 'avi-party': { name: 'Party-Avi', ruf: 'Party-Avi!' },
};
/* Etwa jede dritte Katze ist verkleidet, die mit Fähigkeiten sind seltener */
function verkleiden(art) {
  if (S.seitKost++ < 1 || S.anzahl < 2 || Math.random() > (art === 'maja' ? .7 : .42)) return '';
  const l = Object.keys(KOST).filter(k => k.startsWith(art) && !S.kostAlt.includes(k) && !(KOST[k].tipp && (S.anzahl < 5 || S.stoer || S.seitKraft < 4))); if (!l.length) return '';
  const k = Gaeste.SILVESTER && l.includes('avi-party') && Math.random() < .4 ? 'avi-party' : l[Math.floor(Math.random() * l.length)]; S.seitKost = 0; S.kostAlt = [k, ...S.kostAlt].slice(0, 5); return k;
}
const TITEL = [[4000, 'Mondkatze'], [2500, 'Dosenöffner-Legende'], [1500, 'Schnurrmeister'], [900, 'Dachkatze'], [500, 'Kratzbaum-Kletterer'], [200, 'Leckerli-Praktikant'], [0, 'Fußmatte']];
const titel = cm => alarm() ? Alarm.titel(Math.floor(cm / 100)) : (golf() ? Golf.TITEL : kat() ? Katapult.TITEL : TITEL).find(t => cm >= t[0])[1];
const STOER = { wind: 'Achtung, Windböe!', robo: 'Achtung, Saugroboter!', gurke: 'Gurkenalarm!', laser: 'Achtung, Laserpointer!' };
const VERGLEICH = [[35, 'ein Gartenzwerg'], [80, 'ein Küchentisch'], [185, 'ein Kühlschrank'], [250, 'eine Zimmerdecke'], [320, 'ein Elefant'], [550, 'eine Giraffe'], [850, 'ein Einfamilienhaus'], [1000, 'der Zehner im Freibad'], [1500, 'ein fünfstöckiges Haus'], [2600, 'das Brandenburger Tor'], [4600, 'die Freiheitsstatue ohne Sockel'], [5600, 'der Schiefe Turm von Pisa'], [9800, 'die Frauenkirche in München'], [15700, 'der Kölner Dom']];
const meter = cm => alarm() ? Alarm.punkte(Math.floor(cm / 100)) : golf() ? Golf.punkte(cm) : kat() ? Katapult.zeigM(cm / 10) : (cm / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m';
const katzen = n => n === 1 ? '1 Katze' : n + ' Katzen';

/* =============== Zustand =============== */
const S = { bild: 'start', name: '', zeit: 0, pause: false };
const neuerStand = () => Object.assign(S, { turm: [], leben: 3, kombi: 0, genau: 0, hoehe: 0, anzahl: 0, phase: Math.random() * 6, seil: 0, art: null, flip: false, fall: null, weg: [], boden: [], schwank: 0, wackel: 0, lage: lage([]), tuete: [], letzte: '', vorbei: new Set(), rekord: false, ziele: [], plan: [], teile: [], worte: [], ruck: 0, kipp: null, schwenk: null, eile: false, hof: null, abflug: null, kost: '', seitKost: 1, seitKraft: 0, kostAlt: [], xxl: 0, langsam: 0, kleber: 0, zwilling: 0, doppel: null, goldig: 0, navi: 0, stramm: null, express: 0, rausch: 0, station: 1, ringe: [], blitz: 0, zoom: 0, stopp: 0, laser: null, ruhig: 0, retter: 0, wind: 0, windZiel: 0, ruettel: null, tempo: 1, stoer: null, stoerAb: 0, stoerAlt: '', verlust: -9, krone: null, pulsAb: 0, puls: 0, finale: false, vogelAb: 0, tippBis: 0, gesagt: {}, rettung: null, wunder: null, sab: null, mini: 0, sticks: 0, flug: [], maus: null, gold: false, ufo: null, nacht: 0, kopfW: 0, nachholen: null, halt: false, joker: { ...(kat() ? { schubs: 1, nochmal: 1 } : { maja: 1, tape: 1 }), frage: 1, ...(S.name ? Object.fromEntries(Konto.GEHEIM.map(x => [x, Math.min(1, Konto.von(S.name).j[x] || 0)])) : {}) } });
const setzen = (art, x, f, flip, kost = '') => ({ art, kost, leicht: kost === 'avi-cool', breit: kost === 'kaya-toast' ? 1.5 : 1, x, xd: x, f, fd: f, fv: 0, s: 0, v: 0, flip, dreh: 0, drehZ: 0, saat: Math.random() * 4, froh: 0 });
const ichId = () => S.ich || (S.ich = Liste.schluessel(S.name || Liste.merk.name || ''));
const spaeter = (s, fn) => S.plan.push([S.zeit + s, fn]);
const spitze = () => Liste.zeilen()[0] || null;
const hoeher = z => Math.round(S.hoehe) > z.cm;
const REIHE = ['kaya', 'avi', 'maja'], KOENIG = { kaya: 'kaya-koenigin', avi: 'avi-koenig', maja: 'maja-koenigin' };
const wappen = z => Konto.wappen(z.id);
const THRON = { x: 45, s: .54 };                                   // so steht der Thron oben auf der Rekordlinie

/* =============== Bühne und Kamera =============== */
const cv = $('buehne'), c = cv.getContext('2d');
const V = { W: 0, H: 0, dpr: 1, k: 3, fy: 400, cx: 195, oben: 64 };
const F = { k: 0, fy: 400, cx: 195, kam: 0, kx: 0, W: 0, H: 0 };         // was gerade gezeichnet wird, läuft V weich hinterher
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
    const start = S.bild === 'start', unten = neben ? V.H - (start ? 62 : 26) : blatt.top - (start ? 46 : 4), frei = neben ? V.W - (V.W >= 980 ? 320 : 0) - blatt.right : V.W, k = Math.max(.9, Math.min(V.k * 1.15, start ? frei / 158 : kat() ? frei / 190 : 9, (unten - oben) / (start ? 119 : 130))); Z = { k, fy: unten - (start ? 41 : 24) * k, cx: neben ? (blatt.right + V.W - (V.W >= 980 ? 320 : 0)) / 2 : V.W / 2 };
  }
  if (!F.k) Object.assign(F, Z);
  if (S.bild === 'start') { const u = $('start').getBoundingClientRect(), neben = u.right < V.W * .75; $('schau').style.left = (neben ? Z.cx : V.W / 2) + 'px'; $('schau').style.bottom = (neben ? 14 : V.H - u.top + 8) + 'px'; }
  const sp = $('spruch'); if (S.bild === 'start' && !sp.hidden) { const rechts = V.W - (V.W >= 980 ? 330 : 0) - 10; const ab = $('schild').getBoundingClientRect().bottom + 8; sp.style.maxWidth = ''; const lang = ab + sp.offsetHeight > Z.fy - 48 * Z.k; if (lang) sp.style.maxWidth = Math.max(110, rechts - Z.cx - 25 * Z.k) + 'px'; sp.style.left = Math.max(10, Math.min(rechts - sp.offsetWidth, Z.cx + (lang ? 25 : 17) * Z.k)) + 'px'; sp.style.top = Math.max(ab, Z.fy - 62 * Z.k - sp.offsetHeight) + 'px'; }
}
const X = x => F.cx + (x - F.kx) * F.k, Y = y => F.fy - (y - F.kam) * F.k;

/* Sticker in passender Größe vorrechnen: je Katze normal, große Pupillen, Augen zu */
const BILD = {}, FIG = {}; let figR = 0;
const laden = () => Promise.all(Object.keys(MASSE).flatMap(a => (a === 'schwanz' ? [['base', 'avi-schwanz']] : [['base', a], ['gross', a + '-gross'], ['zu', a + '-zu']]).map(([v, datei]) => new Promise((ok, nein) => { const i = new Image(); i.onload = () => { (BILD[a] = BILD[a] || {})[v] = i; ok(); }; i.onerror = nein; i.src = `katzen/${datei}.webp`; }))));
/* Kostüme, Thron und Krone kommen nach, das Spiel wartet nicht darauf */
const MASZ = { ...KOSTUEME, thron: { w: 70, h: 94.1, ax: 35, ay: 94.1 } }, BILDK = {}, FIGK = {}, RAND = {};
const ladenKost = () => Object.keys(MASZ).forEach(n => { const i = new Image(); i.onload = () => { BILDK[n] = i; figurK(n); }; i.src = `katzen/${n}.webp`; });
function figurK(n) { const i = BILDK[n], m = MASZ[n]; if (!i || !figR) return; const r = Math.min(figR * (n === 'avi-cool' ? 1.5 : 1), i.width / m.w), k = FIGK[n] = document.createElement('canvas'), g = k.getContext('2d'); k.width = Math.ceil(m.w * r); k.height = Math.ceil(m.h * r); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, m.w * r, m.h * r); goldrand(n, k); }
function goldrand(n, b) { const k = RAND[n] = document.createElement('canvas'), g = k.getContext('2d'); k.width = Math.ceil(b.width / 3); k.height = Math.ceil(b.height / 3); g.drawImage(b, 0, 0, k.width, k.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffc400'; g.fillRect(0, 0, k.width, k.height); }
function figuren() {
  const R = V.k * V.dpr * 1.25; if (!BILD.maja || !BILD.maja.zu || Math.abs(R - figR) < figR * .04) return; figR = R;
  for (const a in MASSE) { const m = MASSE[a], r = Math.min(R, a === 'maja' ? 17 : 12.5); FIG[a] = {};
    for (const v in BILD[a]) { const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = Math.ceil(m.w * r); k.height = Math.ceil(m.h * r); g.imageSmoothingQuality = 'high'; g.drawImage(BILD[a].base, 0, 0, m.w * r, m.h * r); if (v !== 'base') { const [x, y, w, h] = m[v]; g.drawImage(BILD[a][v], x * r, y * r, w * r, h * r); } FIG[a][v] = k; if (v === 'base') goldrand(a, k); } }
  for (const n in BILDK) figurK(n);
}
function sticker(art, augen, x, y, o = {}) {
  if (!FIG[art]) return; const tr = Konto.tracht(o.id || ichId(), art), krone = tr && Object.values(tr).some(Boolean) && o.kost && o.kost.includes('-koenig') && FIGK.krone, kost = !krone && FIGK[o.kost] && o.kost, m = kost ? MASZ[kost] : MASSE[art], k = F.k, f = o.f || 1, malRand = (n, m) => { const g = 2.1 / f; c.drawImage(RAND[n], (-m.ax - g) * k, (-m.ay - g) * k, (m.w + 2 * g) * k, (m.h + 2 * g) * k); };
  c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale((o.flip ? -1 : 1) * f * (o.sx || 1), f * (o.sy || 1));
  if (kost) { if (o.gold) malRand(kost, m); c.drawImage(FIGK[kost], -m.ax * k, -m.ay * k, m.w * k, m.h * k); if (o.mund) reden(FIGK[kost], art, m, k, o.mund); if (kost.includes('-koenig')) { if (tr) outfit(art, tr, k, o.flip, 'hk'); } c.restore(); return; }
  if (o.gold && RAND[art]) malRand(art, m);
  if (art === 'avi') { const s = MASSE.schwanz; c.save(); c.translate(-16.35 * k, -6.8 * k); c.rotate(Math.sin(S.zeit * 1.9 + (o.saat || 0) * 3) * .11); c.drawImage(FIG.schwanz.base, -s.ax * k, -s.ay * k, s.w * k, s.h * k); if (tr && tr.k) Tracht.kostuem(c, 'schwanz', tr.k, -s.ax * k, -s.ay * k, s.w * k, s.h * k); c.restore(); }
  c.drawImage(FIG[art][augen] || FIG[art].base, -m.ax * k, -m.ay * k, m.w * k, m.h * k); if (o.mund) reden(FIG[art][augen] || FIG[art].base, art, m, k, o.mund); if (tr) { if (Object.values(tr).some(Boolean)) outfit(art, tr, k, o.flip, ''); if (krone) { const [a, b0, s] = KRONE[art], b = b0 + (Tracht.HOCH[tr.h] || 0) * Tracht.ANKER[art].kb / 20, q = MASZ.krone, z = k * s * 1.050; c.drawImage(krone, a * k - q.ax * z, -b * k - q.ay * z, q.w * z, q.h * z); } } c.restore();
}
/* Das ganze Outfit einer Katze einmal zusammengesetzt, damit im Turm nur noch ein Bild je Katze dazukommt */
const trachten = new Map(), TB = 42, TH = 74, TU = 14;
function outfit(art, tr, k, flip, ohne) {
  const s = art + (flip ? 'S' : '') + ohne + figR.toFixed(1) + JSON.stringify(tr); let b = trachten.get(s); if (!b) { const R = Math.min(figR, 11); b = document.createElement('canvas'); b.width = Math.ceil(TB * 2 * R); b.height = Math.ceil((TH + TU) * R); const g = b.getContext('2d'), m = MASSE[art]; g.imageSmoothingQuality = 'high'; g.translate(TB * R, TH * R); const da = ohne === 'hk' || Tracht.kostuem(g, art, tr.k, -m.ax * R, -m.ay * R, m.w * R, m.h * R, flip); Tracht.anziehen(g, art, tr, R, 1, ohne === 'hk' ? 'h' : ohne, flip); if (da) { if (trachten.size > 24) trachten.clear(); trachten.set(s, b); } }
  c.drawImage(b, -TB * k, -TH * k, TB * 2 * k, (TH + TU) * k);
}
/* Doppelt so schwer: Aus dem Bauch wird eine Kugel. Jede Bildzeile wird auf die Breite der Kugel gezogen, Kopf und Pfoten bleiben. Beim Malen schwabbelt alles. */
const DICK = new Map(), KUGEL = { avi: [-1, .36, .48, 38], kaya: [0, .35, .47, 40], maja: [1.500, .39, .5, 21.500] }, GESICHT = { avi: [15.700, -37, 12.500, 13.500], kaya: [0, -27, 18, 20], maja: [-5.700, -19, 7.500, 8] }, DB2 = 66;      // Mitte x, Mitte und Halbhöhe (Anteil der Größe), Halbbreite in cm
function dickBauen(art, tr, id) {
  const R = art === 'maja' ? 12 : 6.5, q = document.createElement('canvas'), z = document.createElement('canvas'), H = MASSE[art].ay, [mx, hc, hr, rb] = KUGEL[art]; q.width = z.width = Math.round(DB2 * 2 * R); q.height = z.height = Math.round((TH + TU) * R); const g = q.getContext('2d'), d = z.getContext('2d'); g.imageSmoothingQuality = 'high'; if (!Laden.figur(g, art, DB2 * R, TH * R, R, id, { flip: false })) return null;
  let bild; try { bild = g.getImageData(0, 0, q.width, q.height).data; } catch { return z; } const W = q.width;
  for (let y = 0; y < q.height; y++) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (bild[(y * W + x) * 4 + 3] > 40) { if (l < 0) l = x; r = x; } if (l < 0) continue; const h = (TH * R - y) / R / H, u = (h - hc) / hr, T = Math.abs(u) < 1 ? rb * Math.sqrt(1 - u * u) * R : 0, b = (r - l + 1) / 2, c0 = l + b; if (T <= b) { d.drawImage(q, 0, y, W, 1, 0, y, W, 1); continue; } const w = Math.min(1, (T - b) / (T * .35)), m = c0 + (DB2 * R + mx * R - c0) * w; d.drawImage(q, l, y, r - l + 1, 1, m - T, y, T * 2, 1.300); }
  /* Glanz und Schatten machen die Kugel rund */
  d.globalCompositeOperation = 'source-atop'; const kx = (DB2 + mx) * R, ky = (TH - hc * H) * R, v = d.createRadialGradient(kx - rb * .3 * R, ky - hr * H * .4 * R, 2, kx, ky, rb * 1.050 * R); v.addColorStop(0, 'rgba(255,255,255,.32)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(20,10,30,.34)'); d.fillStyle = v; d.beginPath(); d.ellipse(kx, ky, rb * .97 * R, hr * H * .97 * R, 0, 0, 7); d.fill();
  /* Das Gesicht kommt unverzerrt wieder obendrauf, mit weichem Rand */
  const [fx, fy, rx, ry] = GESICHT[art]; g.globalCompositeOperation = 'destination-in'; g.save(); g.translate((DB2 + fx) * R, (TH + fy) * R); g.scale(rx * R, ry * R); const w = g.createRadialGradient(0, 0, 0, 0, 0, 1); w.addColorStop(0, '#000'); w.addColorStop(.72, '#000'); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(-9, -9, 18, 18); g.restore(); d.globalCompositeOperation = 'source-over'; d.drawImage(q, 0, 0); return z;
}
function dick(art, x, y, o = {}) {
  const id = o.id || ichId(), tr = Konto.tracht(id, art) || {}, s = art + JSON.stringify(tr); let b = DICK.get(s); if (!b) { b = dickBauen(art, tr, id); if (!b) return sticker(art, 'gross', x, y, { ...o, sx: 1.400 }); if (DICK.size > 8) DICK.clear(); DICK.set(s, b); }
  const k = F.k, H = MASSE[art].ay, N = 34, dv = (TH + TU) / N, sh = b.height / N, px = KUGEL[art][0], z = .010 + Math.min(.08, Math.abs(o.zitter || 0) * .010); c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale((o.flip ? -1 : 1) * (o.f || 1) * (o.sx || 1) * k, (o.f || 1) * (o.sy || 1) * k);
  if (art === 'avi' && FIG.schwanz) { const q = MASSE.schwanz; c.save(); c.translate(-37, -10); c.rotate(Math.sin(S.zeit * 4) * .16); c.drawImage(FIG.schwanz.base, -q.ax, -q.ay, q.w, q.h); c.restore(); }
  for (let i = 0; i < N; i++) { const v = i * dv - TH, h = -v / H, w = 1 + Math.sin(S.zeit * 14 - h * 5) * z * (h > .6 ? .3 : 1); c.drawImage(b, 0, i * sh, b.width, Math.min(sh + 1, b.height - i * sh), px + (-DB2 - px) * w, v, DB2 * 2 * w, dv + .16); } c.restore();
}
const MUND = { kaya: [.2, -17.4, 4.2, 5.2], avi: [16.35, -33.1, 2.9, 2.7], maja: [-6.2, -17.3, 1.8, 1] };      // Mundpunkt je Katze in cm
function reden(b, art, m, k, offen) { const p = MUND[art]; c.save(); c.translate(-m.ax * k, -m.ay * k); mundMalen(c, b, m.w * k, m.h * k, [(m.ax + p[0]) / m.w, (m.ay + p[1]) / m.h, p[2] / m.w, p[3] / m.h], offen); c.restore(); }
const ding = (n, x, y, s = 1, dreh = 0) => { const i = FIGK[n], m = MASZ[n], k = F.k * s; if (!i) return; c.save(); c.translate(x, y); if (dreh) c.rotate(dreh); c.drawImage(i, -m.ax * k, -m.ay * k, m.w * k, m.h * k); c.restore(); };
const text = (t, x, y, px, farbe, o = {}) => { c.font = `${o.fett || 400} ${px}px ${o.klein ? KLEIN : GROSS}`; c.textAlign = o.an || 'center'; c.textBaseline = 'middle'; if (o.rand) { c.lineJoin = 'round'; c.strokeStyle = o.randFarbe || PAPIER; c.lineWidth = o.rand; c.strokeText(t, x, y); } c.fillStyle = farbe; c.fillText(t, x, y); };
const kasten = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

/* =============== Ablauf =============== */
function bild(b) { S.bild = b; $('spiel').dataset.bild = AUSSEN.includes(b) ? b : 'spiel'; einstellen(); }
/* Thronsaal: Der Rekordhalter thront als gekrönte Katze, die anderen beiden stehen daneben */
function hofstaat() {
  const k = spitze(), art = k ? wappen(k) : '', rest = REIHE.filter(a => a !== art), alt = S.hof; if (alt && alt.id === (k ? k.id : '')) return;
  S.hof = { id: k ? k.id : '', art, seite: (art ? [[rest[0] === 'avi' ? 'maja' : rest[0], -1], [rest[0] === 'avi' ? 'avi' : rest[1], 1]] : [['kaya', -1], ['avi', 1], ['maja', 0]]).map(([a, s]) => ({ art: a, x: s * (a === 'maja' ? 45 : 50), y: s ? -27 : -30, flip: s > 0 ? a === 'avi' : a === 'maja' && s < 0, saat: Math.random() * 4 })), blitze: [], licht: 0 };
}
function startbild() {
  neuerStand(); S.ich = ''; Katapult.weg(); S.hof = null; hofstaat(); F.kam = F.kx = 0; S.pause = false; if (!Musik.laeuft) Musik.waehle(stueck()); Musik.laden(stueck()); beschriften(); schauplan = []; schauBau = -1; if (Musik.laeuft) Musik.leise(true); $('pause').hidden = true; $('noch').hidden = true;
  $('name').value = S.name || Liste.merk.name || ''; bild('start'); anzeigen(); einstellen();
}
/* Musik und Kulisse: was im Laden gewählt wurde, sonst was zum Spiel passt */
const stueck = () => Konto.extra(S.name || Liste.merk.name, 's') || (alarm() ? 'alarm' : golf() ? 'golf' : kat() ? 'flug' : 'turm');
/* Minigolf hat seine eigene Leinwand (golf.js); hier bleibt nur der Thronsaal davor */
function golfen(liste) { neuerStand(); Musik.waehle(stueck()); Musik.an(1); Musik.leise(false); $('spruchform').hidden = true; bild('golf'); Golf.start(S.name, () => { startbild(); }, liste); }
/* Mäusealarm läuft ebenfalls auf eigener Leinwand (alarm.js) */
function wachen() { neuerStand(); Musik.waehle(stueck()); Musik.an(1); Musik.leise(false); $('spruchform').hidden = true; bild('alarm'); Alarm.start(S.name, () => { startbild(); }); }
function losgehts() {
  if (alarm()) return wachen(); if (golf()) return golfen(false);
  const hof = S.bild === 'start' ? S.hof : null; neuerStand(); Musik.waehle(stueck());
  if (kat()) { S.hof = null; S.blitz = 1; S.runde = hof ? 1 : (S.runde || 1) + 1; if (hof) Ton.miau(hof.art || 'maja', 'froh'); }
  else if (hof) { S.abflug = { t: 0, art: hof.art, id: hof.id }; for (const q of hof.seite) S.weg.push({ art: q.art, id: hof.id || undefined, flip: q.flip, x: q.x, y: q.y, vx: (Math.sign(q.x) || 1) * 110, vy: 190, dreh: 0, w: (Math.sign(q.x) || 1) * 1.6, t: 0, sprung: true }); Ton.miau(hof.art || 'maja', hof.art ? 'froh' : 'kurz'); S.runde = 1; } else S.runde = (S.runde || 1) + 1;
  Meme.runde(); Gaeste.neu(); Musik.an(0); if (new Date().getDay() === 3 && Liste.merk.mittwoch !== new Date().toDateString()) { Liste.merk.mittwoch = new Date().toDateString(); spaeter(6.5, () => Meme.bald('mittwoch')); }
  if (REIHE.some(x => (Konto.tracht(ichId(), x) || {}).k === 'k1')) spaeter(hof ? 1.6 : 1.3, () => { Stimme.ruf('fischhaut'); wort('Peter Fischhaut ist da!', 0, 60, 30, '#2a7de0', 2); });
  S.ziele = Liste.zeilen().map(z => z.id); F.kam = F.kx = 0; if (kat()) Katapult.start(); S.pause = false; $('pause').hidden = true; $('noch').hidden = true; bild('spiel'); kopf();
  const k = Liste.koenig(), fremd = k && k.id !== Liste.schluessel(S.name), vs = { name: S.name, katze: REIHE[Math.floor(Math.random() * 3)], koenig: fremd ? k.name : '', wer: k ? KOENIG[wappen(k)] : '', koenigId: k ? k.id : '', hoch: k ? meter(k.cm) : '', flug: kat() }; if (vs.koenig) { Stimme.holen(Stimme.name(k.name) || 'gegen'); if (vs.wer.startsWith(vs.katze)) vs.katze = REIHE.find(a => !vs.wer.startsWith(a)); } if (Stimme.name(S.name)) Stimme.holen(Stimme.name(S.name));
  /* Einleitung und Kampfansage nur beim Einstieg, danach gibt es kurze Rundenrufe */
  const erkl = () => { if (S.bild === 'spiel') Regeln.zeig({ kurz: true, fertig: () => { Liste.merk[jm] = 1; Liste.sichern(); S.halt = false; } }); else S.halt = false; }, jm = kat() ? 'regelnK' : 'regelnT'; S.halt = !Liste.merk[jm]; Joker.film.leer(); Konto.abgleich(S.name); if (!hof && S.halt) spaeter(.3, erkl);
  if (hof) spaeter(.62, () => { const v = () => { if (!Meme.zeig('versus', vs, S.halt ? erkl : undefined) && S.halt) erkl(); }; if (!Meme.zeig('waswird', {}, v)) v(); }); else spaeter(.1, () => { Stimme.ruf('runde' + Math.min(5, S.runde), true); wort(`Runde ${S.runde}`, 0, 72, 46, ROT, 1.4); Ton.knall(); S.ruck = 6; });
  if (kat()) { const los = () => { if (S.bild !== 'spiel') return; if (Meme.voll || S.halt) return spaeter(.2, los); Katapult.ansage(); }; spaeter(hof ? .75 : 1.2, los); return; }
  spaeter(hof ? .7 : .5, naechste); sagen(`${MAUS ? 'Klicke' : 'Tippe'}, wenn die Katze über dem Kissen hängt.`, 6);
}
function naechste() {
  if (S.bild !== 'spiel') return; if (Station.offen || Meme.voll || S.halt) return spaeter(.2, naechste);
  if (S.express > 0) { S.express--; const art = S.turm.length && S.turm[S.turm.length - 1].art === 'avi' ? 'kaya' : 'avi'; S.fall = { art, kost: '', x: anzeigeX(S.turm.length - 1), y: oben() + (S.ufo ? 84 : 150), vy: 260, dreh: 0, flip: Math.random() < .5, express: true }; if (S.ufo) Ton.kostuem(); else Ton.zisch(); return; }
  if (S.doppel) { const d = S.doppel; S.doppel = null; S.fall = { art: d.art, kost: d.kost, x: anzeigeX(S.turm.length - 1), y: oben() + 150, vy: 260, dreh: 0, flip: d.flip, express: true }; wort('Zwilling!', d.x, S.hoehe + 60, 24, '#2f7fd6', 1); Ton.zisch(); return; }
  if (S.ufo && !S.ufo.weg) { S.ufo.weg = S.zeit; Ton.strahl(.8); }
  if (S.hoehe >= S.station * 500) return zurStation();
  S.art = S.xxl ? (Math.random() < .5 ? 'kaya' : 'avi') : ziehen(); S.flip = Math.random() < .5; S.seil = 0; S.kost = S.xxl ? '' : verkleiden(S.art); S.seitKraft++;
  if (S.xxl) { wort('XXL-Katze!', 0, S.hoehe - 40, 34, ROT, 1.6); Stimme.ruf('xxl_' + S.art, true, 'kran'); Ton.beben(.7); S.ruck = 9; return; }
  if (S.sab && S.sab.art === 'mini') { S.mini = 1; S.kost = ''; wort('Winzling!', 0, S.hoehe - 40, 28, ROT, 1.4); Ton.quiek(); return; }
  if (S.goldig) { S.gold = true; Ton.glanz(); } else if (!S.kost && S.anzahl > 3 && Math.random() < .075) { S.gold = true; wort('Goldkatze!', 0, S.hoehe - 40, 32, '#b87a00', 1.5); Ton.glanz(); Stimme.ruf('gold'); }
  if (!S.maus && S.anzahl > 3 && !S.sab && Math.random() < .13) { S.maus = { t: 0, auf: S.turm.length }; Ton.quiek(); }
  if (S.kost === 'avi-party') S.flip = false;      // sonst steht die Jahreszahl spiegelverkehrt
  if (S.kost) { const v = KOST[S.kost]; if (v.tipp) S.seitKraft = 0; Ton.kostuem(); wort(v.ruf, 0, S.hoehe - 40, 30, ROT, 1.3); if (!Stimme.ruf('c_' + S.kost, false, 'kran')) Stimme.holen('c_' + S.kost); if (v.tipp && !S.gesagt[S.kost]) { S.gesagt[S.kost] = 1; sagen(v.tipp, 4); } return; }
  if (S.art === 'maja' && !S.gesagt.maja) { S.gesagt.maja = 1; sagen('Maja ist halb so groß. Triffst du genau, gibt es ein Leben zurück.', 4.5); }
}
/* Alle fünf Meter: Frage oder Minispiel, danach der Boost */
function zurStation() {
  const m = Math.floor(S.hoehe / 500) * 5; S.station = Math.floor(S.hoehe / 500) + 1; S.stoer = null; S.stoerAb = S.zeit + 9; S.tippBis = 0; $('ecke').hidden = true;
  Station.start(m, S.leben, S.joker.frage, (b, sab, benutzt) => {
    $('ecke').hidden = false; vorher = performance.now(); if (benutzt) S.joker.frage--; if (sab) { S.sab = { art: sab, n: Station.SAB[sab][4] }; S.ruck = 8; Ton.boom(); wort(Station.SAB[sab][0] + '!', 0, S.hoehe - 44, 32, ROT, 1.6); }
    if (b) { stick(5, 0, S.hoehe - 20); if (Math.random() < .4) Meme.bald(Meme.wahl(['happy', 'klavier']));
      const l = b === 'tuete' ? wundertuete() : [b], still = b === 'minze'; l.forEach(boosten); if (!still) { const t = l.map(x => Station.BOOST[x][0]).join(' + ') + '!'; wort(t, 0, S.hoehe - 44, Math.min(34, 620 / t.length), ROT, l.length > 1 ? 2.6 : 1.6); } S.blitz = .7; S.zoom = .09; Ton.knall(); ring(0, S.hoehe, GELB, 2.2);
      if (b === 'navi') Stimme.ruf('navi_start', true, 'navi'); else if (!still && b !== 'xxl' && b !== 'stramm') Stimme.ruf('b_' + b, true); }
    spaeter(S.stramm ? 2.6 : .55, naechste);
  });
}
/* Dieselben Fragen und Minispiele fürs Katapult, mit eigenen Boosts und Sabotagen */
function katStation(m, art, BOOST, SAB, fertig) {
  $('ecke').hidden = true; S.tippBis = 0;
  Station.start(m, 3, S.joker.frage, (b, sab, benutzt) => {
    $('ecke').hidden = false; vorher = performance.now(); if (benutzt) S.joker.frage--; let l = b ? [b] : []; if (b === 'tuete') { const a = Object.keys(BOOST).filter(x => x !== 'tuete'), n = Math.floor(Math.random() * a.length); l = [a.splice(n, 1)[0], a[Math.floor(Math.random() * a.length)]]; }
    if (b) { stick(5, F.kx, 60); S.blitz = .7; Ton.knall(); const t = l.map(x => BOOST[x][0]).join(' + ') + '!'; wort(t, F.kx, 170, Math.min(34, 620 / t.length), ROT, l.length > 1 ? 2.6 : 1.8); Stimme.ruf('f_b_' + b, true); }
    if (sab) { S.ruck = 8; Ton.boom(); wort(SAB[sab][0] + '!', F.kx, 170, 32, ROT, 1.8); } kopf(); fertig(l, sab || '');
  }, { BOOST, SAB, vorn: 'f_', flug: true });
}
function boosten(b) {
  if (b === 'xxl') S.xxl = 1; if (b === 'zeit') S.langsam = 6; if (b === 'kleber') S.kleber = 4; if (b === 'express') S.express = 3; if (b === 'minze') rausch(7); if (b === 'leben') { S.leben = Math.min(3, S.leben + 1); Ton.herz(); kopf(); }
  if (b === 'zwilling') S.zwilling = 3; if (b === 'gold') { S.goldig = 5; Ton.kasse(); } if (b === 'navi') S.navi = 4; if (b === 'stramm') S.stramm = { t: 0 };
}
const wundertuete = () => { const l = ['xxl', 'zeit', 'kleber', 'express', 'zwilling', 'gold', 'navi', 'stramm']; if (S.leben < 3) l.push('leben'); const a = l.splice(Math.floor(Math.random() * l.length), 1)[0]; return [a, l[Math.floor(Math.random() * l.length)]]; };
/* Strammstehen: Maja kommt ins Bild und brüllt, dann richtet sich der Turm auf */
function strammSchritt(dt) {
  const w = S.stramm, v = w.t; w.t += dt; const los = t => v < t && w.t >= t; if (los(.3)) { Ton.troete(); if (!Stimme.ruf('stramm', true, 'feldwebel')) Stimme.sag('feldwebel', 'stramm'); }
  if (los(1)) { aufrichten(0); S.ruhig = Math.max(S.ruhig, 3); S.ruck = 11; S.zoom = .1; Ton.rums(); ring(0, oben() - 20, ROT, 2); S.turm.forEach((t, i) => spaeter((S.turm.length - i) * .025, () => { t.v = 5; })); }
  if (w.t > 3.7) S.stramm = null;
}
function strammMalen(T) {
  const w = S.stramm, k = F.k, q = Math.min(1, w.t / .35), z = Math.max(0, Math.min(1, (w.t - 3.2) / .4)), x = X(48 + 60 * (1 - q * (2 - q)) + 60 * z * z), y = Y(oben() - 34), M = Stimme.wer === 'feldwebel' ? Stimme.mund() : 0, b = M ? M.o : 0, f = 1.45; c.save(); c.fillStyle = 'rgba(13,43,51,.2)'; c.beginPath(); c.ellipse(x, y + 2 * k, 21 * k, 4 * k, 0, 0, 7); c.fill(); c.fillStyle = '#c98a4b'; c.strokeStyle = PAPIER; c.lineWidth = 3; kasten(x - 19 * k, y - 1 * k, 38 * k, 12 * k, 3); c.stroke(); c.fill(); c.fillStyle = '#8a5a2a'; c.fillRect(x - 19 * k, y + 4 * k, 38 * k, 1.2 * k); c.restore();
  sticker('maja', 'gross', x, y + 1.500 * k, { f, dreh: b * .05, mund: M });
  c.save(); c.translate(x - 13.500 * k, y - 23 * k); c.rotate(.12 + b * .08); c.scale(k, k); c.lineJoin = 'round'; for (const m of [1, 0]) { c.beginPath(); c.moveTo(1, -2.200); c.lineTo(-11, -8.500); c.lineTo(-11, 8.500); c.lineTo(1, 2.200); c.closePath(); if (m) { c.strokeStyle = PAPIER; c.lineWidth = 2.200; c.stroke(); } c.fillStyle = ROT; c.fill(); } c.fillStyle = '#a82517'; c.beginPath(); c.ellipse(-11, 0, 2.200, 8.500, 0, 0, 7); c.fill(); c.fillStyle = PAPIER; c.fillRect(-2, -2.600, 1.500, 5.200);
  if (b > .12) { c.strokeStyle = PAPIER; c.lineWidth = 1.700; c.lineCap = 'round'; for (const [r, a] of [[16, .5], [21, .55], [26, .6]]) { c.globalAlpha = b; c.beginPath(); c.arc(-4, 0, r + (T * 30) % 5, Math.PI - a, Math.PI + a); c.stroke(); } } c.restore();
}
/* Katzen-Navi: Die Linie wird grün, kurz bevor der Kran richtig steht, damit die Zeit zum Tippen reicht */
function naviMalen(T) {
  if (!S.art || S.fall || S.seil < .72) return; const n = S.turm.length, z = anzeigeX(n - 1), a = kranX(), v = AUSSCHLAG * Math.cos(S.phase) * 6.2832 / periode(n) * S.tempo, t = (z - a) / (v || 1), jetzt = t > -.03 && t < .22, x = X(a), xz = X(z), y0 = Y(oben() + FALLHOEHE) + 5, y1 = Y(oben()), f = jetzt ? '#37d67a' : '#ff4b3a'; c.save(); c.lineCap = 'round';
  for (const [b, w] of [['rgba(255,253,248,.9)', 9], [f, 5]]) { c.strokeStyle = b; c.lineWidth = w; c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x, y0 + (y1 - y0) * .55, xz, y0 + (y1 - y0) * .35, xz, y1 - 8); c.stroke(); }
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([2, 11]); c.lineDashOffset = -T * 60; c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x, y0 + (y1 - y0) * .55, xz, y0 + (y1 - y0) * .35, xz, y1 - 8); c.stroke(); c.setLineDash([]);
  const p = 1 + (jetzt ? .25 : Math.sin(T * 6) * .06); c.translate(xz, y1 - 4); c.scale(p * F.k * .42, p * F.k * .42); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-12, -14, -16, -20, -16, -28); c.arc(0, -28, 16, Math.PI, 0); c.bezierCurveTo(16, -20, 12, -14, 0, 0); c.strokeStyle = PAPIER; c.lineWidth = 6; c.stroke(); c.fillStyle = f; c.fill(); c.fillStyle = PAPIER; c.beginPath(); c.arc(0, -28, 7, 0, 7); c.fill(); c.restore();
}
function rausch(n) { if (S.rausch <= 0) { Stimme.ruf('minze', true); Ton.anlauf(.5); S.blitz = .8; S.zoom = .12; wort('Katzenminze-Rausch!', 0, S.hoehe - 52, 34, ROT, 2); } S.rausch = Math.max(S.rausch, n); }
const ring = (x, y, f, g = 1) => S.ringe.push({ x, y, f, g, t: 0 });
/* kleine Feier alle fünf Katzen, große alle zehn */
function meilenstein(n) {
  const gross = n % 10 === 0; Gaeste.meile(n, gross); stick(gross ? 5 : 2, 0, S.hoehe - 10); const ruf = 'm' + n; if (n <= 50 || n === 60) Stimme.ruf(ruf, gross); if (!gross) { Ton.kostuem(); S.zoom = .05; for (let i = 0; i < 14; i++) teil({ art: 'stern', x: zufall(-55, 55), y: S.hoehe + zufall(-60, 60), vx: 0, vy: zufall(10, 60), r: zufall(2.5, 5), f: GELB, w: 3, lang: zufall(.7, 1.3) }); return; }
  Ton.chor(); Ton.jubel(); S.blitz = .85; S.zoom = .14; S.ruck = 9; konfetti(); if (!RUHIG.matches) Gaeste.rakete(V, 6); S.turm.forEach((t, i) => spaeter((S.turm.length - i) * .03, () => { t.v = 6.5; t.froh = S.zeit + 1.8; }));
}
function loslassen(e) {
  Ton.wach();
  if (kat() && S.bild === 'spiel') { if (S.pause || Station.offen || Joker.fragt) return; if (Meme.voll) { Meme.tippen(); return; } if (!S.halt) e ? Katapult.druck(e) : Katapult.taste(true); return; }
  if (S.pause || Station.offen) return; if (Meme.voll) { Meme.tippen(); return; } if (S.bild === 'kippt' || S.bild === 'schwenk') { S.eile = true; return; }
  if (S.bild !== 'spiel' || !S.art || S.fall || S.seil < .72) return;
  S.fall = { art: S.art, kost: S.kost, x: kranX(), y: oben() + FALLHOEHE, vy: 0, dreh: kranNeigung(), flip: S.flip, xxl: S.xxl, mini: S.mini, gold: S.gold }; S.xxl = S.mini = 0; S.gold = false; S.art = null; S.kost = ''; S.seilHoch = S.zeit; Ton.los(); if (S.turm.length) S.tippBis = 0;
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
  const a = S.fall, n = S.turm.length, d = a.x - anzeigeX(n - 1), e = a.express ? { genau: true, x: n ? S.turm[n - 1].x : 0, kombi: S.kombi, f: 1.1 } : aufsetzen(S.turm, a.art, d, S.kombi, { weit: S.rausch > 0 ? 2.1 : S.navi > 0 ? 1.8 : 1, klebt: S.kleber > 0 }), navi = S.navi > 0 && !a.express; S.fall = null; if (!a.express) { if (S.navi) S.navi--; if (S.goldig && a.gold) S.goldig--; if (S.kleber) S.kleber--; if (S.langsam) S.langsam--; if (S.rausch) S.rausch--; }
  if (navi) Stimme.ruf(e.daneben ? 'navi_wenden' : e.genau ? 'navi_ziel' : 'navi_neu', true, 'navi');
  if (e.daneben) return daneben(a, d);
  if (S.sab && !a.express) { if (S.sab.art === 'seife' && !e.genau) { const g = (n ? ART[S.turm[n - 1].art].halt * S.turm[n - 1].f : KISSEN_HALT) * .96, x0 = n ? S.turm[n - 1].x : 0; e.x = x0 + Math.max(-g, Math.min(g, (e.x - x0) * 1.55 + Math.sign(d) * 1.5)); Ton.rutsch(); wort('Flutsch!', a.x, oben() + 60, 24, '#2f7fd6'); } sabWeniger(); }
  const q = setzen(a.art, e.x, e.f * (a.kost === 'avi-cool' || a.xxl ? 2 : 1) * (a.mini ? .5 : 1) * (S.rausch > 0 ? 1.12 : 1), a.flip, a.kost), xs = a.x, y = oben(); q.xd = e.x + (e.genau ? d : 0); q.fd = 1; q.dreh = a.dreh; q.v = -5.5; q.gold = a.gold; if (a.xxl) { q.leicht = true; Ton.knall(); S.ruck = 12; S.stopp = .1; S.blitz = .6; } S.turm.push(q);
  for (let i = n - 1, s = 3.6; i >= 0 && s > .25; i--, s *= .68) { const t = S.turm[i], st = s; spaeter((n - i) * .028, () => { t.v -= st; }); }
  S.ruck = RUHIG.matches ? 0 : a.xxl ? 13 : 5; S.kombi = e.kombi; Ton.plumps(a.art === 'maja' ? .55 : 1); try { navigator.vibrate && navigator.vibrate(e.genau ? [12, 30, 18] : 14); } catch { /* egal */ }
  fell(a.art, xs, y, e.genau ? 16 : 9);
  if (e.genau) {
    S.genau++; if (!a.express) stick(1, xs, y + 20); q.froh = S.zeit + 1.5; for (const t of S.turm) t.x *= .92; S.turm.slice(-3).forEach(t => { t.froh = S.zeit + 1.1; });
    Ton.genau(S.kombi); if (S.kombi > 1) Ton.schnurren(.9); else Ton.miau(a.art, 'kurz', .05, .7);
    if (!a.express) { wort(['Sitzt!', 'Passt!', 'Wackelt!', 'Und hat Luft!', 'Einfach!', 'Unmenschlich!', 'Ehrenkatze!', 'Zauberei!'][Math.min(S.kombi, 8) - 1] + (S.kombi > 4 ? ' ×' + S.kombi : ''), xs, y + ART[a.art].oben + 14, 27 + Math.min(S.kombi, 6) * 3, ROT); const fisch = (Konto.tracht(ichId(), a.art) || {}).k === 'k1' && !a.kost; if (fisch && Math.random() < .5) { wort('BÄDA!', xs * .5, y + 84, 44, '#2a7de0', 1.3); Stimme.ruf('baeda', true); for (let i = 0; i < 9; i++) teil({ art: 'blase', x: xs + zufall(-20, 20), y: y + zufall(5, 45), vx: zufall(-20, 20), vy: zufall(30, 80), r: zufall(1.500, 4.500), f: '#fff', w: 0, lang: 1.300 }); } else if (S.kombi !== 5 && !navi) Stimme.ruf('k' + Math.min(8, S.kombi), S.kombi < 5); }
    S.stopp = Math.max(S.stopp, .05 + Math.min(S.kombi, 6) * .008); S.zoom = Math.max(S.zoom, .025 + Math.min(S.kombi, 6) * .008); ring(xs, y, S.rausch > 0 ? '#ff8ad0' : GELB, 1 + Math.min(S.kombi, 6) * .15); Ton.zisch();
    herzen(xs, y + ART[a.art].h * .6, 5 + S.kombi);
    if (a.art === 'maja' && S.leben < 3) { S.leben++; Ton.herz(); wort('+1 Leben', xs, y + 62, 24, TINTE); }
  } else { q.drehZ = Math.max(-.1, Math.min(.1, d * .0055)); if (e.knapp) wort('Krallen raus!', xs, y + ART[a.art].oben + 14, 22, TINTE); if (e.knapp || Math.random() < .4) Ton.miau(a.art, 'kurz', .04, .6); }
  if (S.ruhig) S.ruhig--;
  if (a.kost) {
    q.froh = S.zeit + 1.6; const k = a.kost; if (KOST[k].tipp) { Ton.held(); ring(xs, y + 20, ROT, 1.6); }
    if (k === 'kaya-wikingerin') S.ruhig = 3; if (k === 'kaya-loewe') S.ruhig = 2; if (k === 'avi-cool') wort('Doppelt hoch!', xs, y + 88, 27, TINTE, 1.4); if (k === 'maja-super') { for (const t of S.turm) t.x *= .35; Ton.genau(2); wort('Turm gerade!', xs, y + 70, 27, TINTE, 1.4); } if (k === 'kaya-einhorn') rausch(4); if (k === 'maja-biene') S.kleber = Math.max(S.kleber, 2); if (k === 'avi-koch') S.langsam = Math.max(S.langsam, 3); if (k === 'avi-party') Gaeste.rakete(V, 3); }
  if (a.gold) { stick(e.genau ? 10 : 5, xs, y + 20); ring(xs, y + 15, GELB, 2); Ton.kasse(); }
  if (S.maus && !a.express && S.maus.auf === n) { const gut = a.art !== 'kaya'; if (gut) { stick(10, xs, y + 10); Ton.quiek(); wort('Mäusejagd!', xs, y + 74, 32, ROT, 1.6); ring(xs, y, ROT, 1.4); S.maus = null; } else S.maus.weg = S.zeit; spaeter(.12, () => Stimme.ruf('maus_' + a.art, true, 'oben')); }
  S.lage = lage(S.turm);
  if (S.lage.r > 1) { S.nachholen = { h: ART[a.art].h * q.f, a }; return kippen(); }
  const rang = titel(S.hoehe); S.hoehe += ART[a.art].h * q.f; S.anzahl++; kopf(); ueberholt(); if (S.anzahl % 5 === 0) meilenstein(S.anzahl); if (S.kombi === 4 && !a.express) rausch(6);
  if (titel(S.hoehe) !== rang && !S.rekord) sagen(`Neuer Rang: ${titel(S.hoehe)}`, 2.6);
  if (S.lage.r > .62) { Ton.knarz(); if (S.lage.r > .85 && !a.express) { wort('Um ein Haar!', xs, y + 50, 24, TINTE, 1.2); Stimme.ruf('knapp'); } if (!S.gesagt.schief) { S.gesagt.schief = 1; sagen(`Der Turm wird schief. Setz die nächste Katze weiter nach ${S.lage.c > 0 ? 'links' : 'rechts'}, da wo die Blase ist.`, 5); } }
  if (S.hoehe >= 670 && S.hoehe < 680) Meme.bald('sechssieben'); if (S.anzahl === 14 && !S.gesagt.lang) { S.gesagt.lang = 1; Meme.bald('lang', {}, true); } if (S.kombi === 3 && !a.express) Meme.bald('oiia'); if (S.hoehe > 780 && !S.gesagt.wow) { S.gesagt.wow = 1; Meme.bald('wow'); } if (S.anzahl > 6 && Math.random() < .05) Meme.bald('zoomies'); if (S.kombi === 5) Meme.bald('einfach'); else if (a.art === 'maja' && !a.kost && !S.gesagt.statik && Math.random() < .6) { S.gesagt.statik = 1; Meme.bald('haltstop'); } else if (S.hoehe > 380 && !S.gesagt.pov && Math.random() < .5) { S.gesagt.pov = 1; Meme.bald('gesamt'); }
  if (S.hoehe > 830 && !S.vogelAb) { S.vogelAb = S.zeit; }
  if (S.zwilling && !a.express) { S.zwilling--; S.doppel = { art: a.art, kost: a.kost, flip: !a.flip, x: xs }; }
  spaeter(a.express || S.doppel ? .08 : S.hoehe >= S.station * 500 ? .9 : .12, naechste);
}
function ueberholt() {
  const ich = Liste.schluessel(S.name); let neu = null, erster = spitze();
  for (const z of Liste.zeilen()) if (hoeher(z) && !S.vorbei.has(z.id)) { S.vorbei.add(z.id); if (!neu) neu = z; }
  if (erster && hoeher(erster) && !S.rekord) { S.rekord = true; stuerzen(erster); Ton.rekord(); konfetti(); Gaeste.rakete(V, 7); S.blitz = .9; S.zoom = .16; { const n = erster.id !== ich && Stimme.name(erster.name); Stimme.ruf('rekord' + (n ? '+servus+' + n : ''), true); } Musik.refrain(); wort('Neuer Rekord!', 0, S.hoehe - 48, 38, ROT, 2.200); kopf(); }
  else if (neu && !S.rekord) { Ton.vorbei(); wort(neu.id === ich ? 'Eigener Bestwert!' : `An ${neu.name} vorbei!`, 0, S.hoehe - 46, 25, TINTE, 1.700); const n = neu.id !== ich && Stimme.name(neu.name); if (n) Stimme.ruf('vorbei+' + n, true); }
}
/* Finale: Die Krone fliegt vom Thron auf die oberste Katze, der alte König nimmt den Fallschirm */
function stuerzen(k) {
  const art = wappen(k), y = k.cm + 10.5 * THRON.s; S.krone = { t: 0, x: THRON.x, y: y + 30, sx: THRON.x, sy: y + 30, dreh: 0, s: .5 };
  S.weg.push({ art, id: k.id, flip: art === 'avi', x: THRON.x, y, vx: 40, vy: 120, dreh: 0, w: 2, t: 0, f: THRON.s }); for (const a of REIHE.filter(q => q !== art)) S.weg.push({ art: a, id: k.id, flip: a === 'avi', x: THRON.x + (a === 'avi' ? 14 : -14), y: k.cm + 4, vx: a === 'avi' ? 75 : -30, vy: a === 'avi' ? 150 : 175, dreh: 0, w: 3, t: 0, f: .42 }); Ton.miau(art, 'fall', .3, .7); $('noch').hidden = true;
}
/* Wo die Krone sitzt: [x, y, Größe] je Katze, wie bei den Königen gezeichnet */
const KRONE = { kaya: [-.3, 40.5, 1.15], avi: [15.5, 46, .8], maja: [-6, 24.5, .5] };
function kronenziel() {
  if (kat()) return Katapult.an ? Katapult.kronenziel() : null;
  const auf = (q, x, y, dreh = 0) => { const [u, v, s] = KRONE[q.art], a = u * (q.flip ? -1 : 1) * q.fd, b = v * q.fd * (1 + q.s); return { x: x + a * Math.cos(dreh) + b * Math.sin(dreh), y: y + b * Math.cos(dreh) - a * Math.sin(dreh), s: s * q.fd, dreh }; };
  const l = S.kipp ? S.kipp.stuecke : S.boden; if (l.length) { const p = l[l.length - 1]; return auf(p.q, p.x, p.y, p.dreh); }
  const n = S.turm.length, i = S.bild === 'ende' ? 0 : n - 1; if (i < 0 || !n) return null; if (S.turm[i].riese) return { x: 0, y: S.bild === 'ende' ? 70 : 300, s: 2.4, dreh: 0 }; let y = 0; for (let j = 0; j < i; j++) y += ART[S.turm[j].art].h * S.turm[j].fd * (1 + S.turm[j].s); return auf(S.turm[i], anzeigeX(i), y, S.turm[i].dreh);
}
function kroneSchritt(dt) {
  const r = S.krone, z = kronenziel(); r.t += dt; if (!z) return; const t = Math.min(1, r.t / 1.1), e = t * t * (3 - 2 * t);
  if (t < 1) { r.x = r.sx + (z.x - r.sx) * e; r.y = r.sy + (z.y - r.sy) * e + Math.sin(Math.PI * t) * 34; r.dreh = -12.566 * (1 - e) + z.dreh; r.s = .5 + (z.s - .5) * e; }
  else { const g = 1 - Math.exp(-13 * dt); r.x += (z.x - r.x) * g; r.y += (z.y - r.y) * g; r.s += (z.s - r.s) * g; r.dreh += (z.dreh - r.dreh) * g; }
}
/* Herzklopfen auf dem letzten Meter */
function finaleSchritt(dt) {
  const k = spitze(), fehlt = k ? k.cm - Math.round(S.hoehe) + 1 : 0, an = S.bild === 'spiel' && !S.rekord && k && k.cm >= 150 && fehlt <= 100 && fehlt > 0; S.puls *= Math.exp(-5 * dt);
  if (an !== S.finale) { S.finale = an; $('noch').hidden = !an; if (an) Stimme.ruf('finale', true); }
  if (!an) return; setze($('noch'), `Noch ${fehlt} cm!`);
  if (S.zeit > S.pulsAb) { S.pulsAb = S.zeit + .5 + fehlt / 100 * .6; S.puls = 1; Ton.puls(); }
}
/* Störungen ab 5 m: eine Sekunde vorher angesagt, nie zwei zugleich, nie kurz nach einem verlorenen Leben */
function stoerSchritt(dt) {
  const T = S.zeit, m = S.ruhig ? 0 : 1; let o = S.stoer;
  if (!o && S.bild === 'spiel' && S.hoehe > 420 && !S.finale && !Gaeste.da) {
    if (!S.stoerAb) S.stoerAb = T + zufall(2, 6);
    if (T > S.stoerAb && T - S.verlust > 4 && !Meme.karte && S.tippBis < T && !S.worte.some(w => w.lang > 1.2)) { const l = Object.keys(STOER).filter(a => a !== S.stoerAlt), art = S.stoerTest || l[Math.floor(Math.random() * l.length)]; o = S.stoer = { art, t: 0, s: Math.random() < .5 ? 1 : -1 }; S.stoerAlt = art; wort(STOER[art], 0, S.hoehe - 46, 29, ROT, 1.7); Stimme.ruf({ wind: 'windboe' }[art] || art); if (art === 'gurke') { Ton.alarm(); if (Math.random() < .6) spaeter(1.6, () => Meme.bald('doch')); } else if (art === 'robo') Ton.robo(); }
  }
  S.windZiel = 0; let tempo = S.langsam > 0 ? .5 : 1; if (S.sab && S.sab.art === 'turbo') tempo *= 1.75;
  if (o) {
    const vor = o.t; o.t += dt; const los = vor < 1 && o.t >= 1;
    if (los && !m) wort('Wikinger-Kaya hält dagegen!', 0, S.hoehe - 46, 23, TINTE, 1.7);
    if (o.art === 'wind') { if (los) Ton.wind(); if (o.t > 1 && o.t < 4) { S.windZiel = o.s * 11 * m * (.75 + .25 * Math.sin(o.t * 5)); if (!RUHIG.matches && Math.random() < dt * 26) teil({ art: Math.random() < .5 ? 'blatt' : 'zug', x: -o.s * 90, y: F.kam + zufall(-90, 110), vx: o.s * zufall(170, 280), vy: zufall(-18, 18), r: zufall(2.4, 4), f: '#46a072', w: zufall(-6, 6), lang: 1.2 }); } }
    if (o.art === 'robo' && los) { S.ruettel = { t: 0, s: o.s, m }; Ton.rums(); S.ruck = RUHIG.matches ? 0 : 6; }
    if (o.art === 'gurke' && o.t > 1 && o.t < 4.6) tempo = 1.6;
    if (o.art === 'laser' && o.t > 1 && o.t < 4.6) { o.x = Math.sin(o.t * 2.3 + o.s) * 52; o.y = S.hoehe - 30 + Math.sin(o.t * 3.7) * 34; S.windZiel = o.x * .22 * m; }
    if (o.t > (o.art === 'robo' ? 3.2 : 4.8) || (S.bild !== 'spiel' && o.t < 1)) { S.stoer = null; S.stoerAb = T + zufall(12, 20); }
  }
  S.wind += (S.windZiel - S.wind) * (1 - Math.exp(-2.6 * dt)); S.tempo += (tempo - S.tempo) * (1 - Math.exp(-4 * dt));
  const r = S.ruettel; S.stoss = 0; if (r) { r.t += dt; S.stoss = -r.s * r.m * 10 * Math.exp(-1.25 * r.t) * Math.sin(r.t * 9.5); if (r.t > 3.2) S.ruettel = null; }
}
function daneben(a, d) {
  if (S.ruhig) S.ruhig--;
  if (!a.gefragt && inNot('fall', a, d)) return;
  if (S.sab) sabWeniger();
  const s = Math.sign(d) || 1, streift = Math.abs(d) < 34; S.kombi = 0; S.leben--; S.verlust = S.zeit; kopf(); Ton.rutsch(); Ton.miau(a.art, 'fall', .06, .9); spaeter(.24, () => Ton.schirm());
  S.weg.push({ art: a.art, kost: a.kost, flip: a.flip, x: a.x, y: a.y, vx: streift ? s * 70 : s * 12, vy: streift ? 105 : -a.vy * .45, dreh: a.dreh, w: streift ? s * 3.4 : s * 1.2, t: 0 });
  wort(S.leben ? ['Daneben!', 'Abgerutscht!', 'Hoppla!'][Math.floor(Math.random() * 3)] : 'Letztes Leben weg!', a.x * .6, a.y + 34, 25, TINTE); try { navigator.vibrate && navigator.vibrate(60); } catch { /* egal */ }
  if (S.leben > 0) spaeter(.5, naechste);
  if (S.leben > 0 && Math.random() < .85) spaeter(.32, () => { const n = Meme.wahl(S.leben === 1 ? ['losmit', 'saxophon', 'traurig', 'panik', 'allesgut', 'schoen'] : ['schoen', 'noe', 'ruediger', 'haeh', 'erlauben', 'kante', 'bruder']); $('tipp').classList.add('aus'); S.tippBis = 0; Meme.zeig(n, { art: a.art, name: S.name, hoch: meter(S.hoehe), cm: S.hoehe }); });
  if (S.leben <= 0) spaeter(.9, () => { S.schwenk = { t: 0, von: F.kam, dauer: Math.min(2.200, .8 + F.kam / 1300) }; S.bild = 'schwenk'; });
}
/* Der Teil über der schwachen Stelle kippt weg. Katzen landen auf den Pfoten. */
function kippen() {
  const l = S.lage, s = Math.sign(l.c) || 1, pos = S.turm.map((q, i) => anzeigeX(i)); let y = 0; const ys = S.turm.map(q => { const v = y; y += ART[q.art].h * q.f; return v; });
  const j = l.j, py = j < 0 ? 0 : ys[j + 1], px = (j < 0 ? 0 : pos[j]) + s * l.halt * .8, weg = S.turm.splice(j + 1);
  S.kipp = { t: 0, dauer: .6, s, px, py, max: Math.min(.5, 62 / (y - py + 30)), stuecke: weg.map((q, i) => ({ q, x0: pos[j + 1 + i], y0: ys[j + 1 + i], x: 0, y: 0, dreh: 0, frei: false, da: false })) };
  S.bild = 'kippt'; S.lage = lage(S.turm); S.wackel = 0; S.art = null; S.kombi = 0; Ton.knarz(); wort('Der Turm kippt!', 0, y + 22, 31, ROT, 1.600);
  if (inNot('kipp')) S.worte.pop(); if (Math.random() < .85) spaeter(.4, () => { if (!S.kipp || S.rettung) return; const oberste = S.kipp && S.kipp.stuecke[S.kipp.stuecke.length - 1]; Meme.zeig(Meme.wahl(['raus', 'kranplatz', 'salat', 'komisch', 'dasbinich', 'verkatzt']), { punkt: () => oberste && { x: X(oberste.x), y: Y(oberste.y) - 22 * F.k, r: 34 * F.k * oberste.q.fd } }); });
  weg.slice(-4).forEach((q, i) => Ton.miau(q.art, 'fall', .15 + i * .16, .65)); try { navigator.vibrate && navigator.vibrate([40, 40, 90]); } catch { /* egal */ }
}
/* Zum Schluss passt je nach Ausgang noch ein Meme, aber nicht zwei direkt hintereinander */
function schluss() {
  if (kat()) return katSchluss();
  const cm = Math.round(S.hoehe), k = spitze(), fehlt = k ? k.cm - cm + 1 : 0; let n = '', d = {};
  if (Gaeste.SILVESTER && S.runde > 1 && !S.rekord && Liste.merk.silvester !== new Date().toDateString()) { n = 'silvester'; Liste.merk.silvester = new Date().toDateString(); } else if (S.rekord || (cm > 0 && !k)) { n = 'koenig'; d = { wer: KOENIG[wappen({ id: Liste.schluessel(S.name) })] }; } else if (k && fehlt <= 60 && cm > 150) { n = 'ragebait'; d = { cm: fehlt }; } else if (cm < 300) n = Meme.wahl(['pinguin', 'erwartung', 'haeh', 'jelegen', 'noe']); else if (Math.random() < .7) n = Meme.wahl(k && k.id !== Liste.schluessel(S.name) ? ['tuersteher', 'jelegen', 'fertig', 'fehler'] : ['jelegen', 'fertig', 'fehler', 'allesgut']);
  if (!n || (Meme.ruheSeit < 5 && !['koenig', 'ragebait', 'silvester'].includes(n)) || !Meme.zeig(n, d, ende)) ende();
}
function katSchluss() {
  const cm = Math.round(S.hoehe), k = spitze(), fehlt = k ? (k.cm - cm + 1) / 10 : 0; let n = '', d = { flug: 1 };
  if (S.rekord || (cm > 0 && !k)) { n = 'koenig'; d.wer = KOENIG[wappen({ id: Liste.schluessel(S.name) })]; } else if (k && fehlt <= 15 && cm > 300) { n = 'ragebait'; d.text = `Nur ${Katapult.zeigM(fehlt)}.`; } else if (Math.random() > .45) n = ''; else if (cm < 1200) n = Meme.wahl(['pinguin', 'erwartung', 'jelegen', 'noe']); else n = Meme.wahl(k && k.id !== Liste.schluessel(S.name) ? ['tuersteher', 'jelegen', 'fertig', 'fehler'] : ['jelegen', 'fertig', 'fehler', 'allesgut']);
  if (!n || (Meme.ruheSeit < 5 && !['koenig', 'ragebait'].includes(n)) || !Meme.zeig(n, d, ende)) ende();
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
  if (alle && F.kam < 3) { S.boden = K.stuecke; S.kipp = null; spaeter(.5, schluss); S.bild = 'ruhe'; }
}

/* =============== Rettung in Zeitlupe, Wunder der Geheimjoker, Sabotage, Katzensticks =============== */
const nahBild = {}, nah = n => { if (!nahBild[n]) { nahBild[n] = new Image(); nahBild[n].src = `katzen/${n}.webp`; } return nahBild[n]; };
const stick = (n, x, y) => { S.sticks += n; for (let i = 0; i < Math.min(n, 7); i++) S.flug.push({ x: x + zufall(-14, 14), y: y + zufall(-8, 12), t: -i * .07 }); kopf(); };
const sabWeniger = () => { if (S.sab && --S.sab.n <= 0) S.sab = null; };
function rettbar(was) { const j = S.joker, l = []; if (was === 'fall' && j.maja) l.push('maja'); if (was === 'kipp' && j.tape) l.push('tape'); return [...l, ...Konto.GEHEIM.filter(x => j[x] > 0)]; }
/* Hat der Spieler einen passenden Joker, bleibt die Zeit fast stehen. Ohne Antwort passiert, was passieren muss. */
function inNot(was, a, d) {
  const l = rettbar(was); if (!l.length) return false; if (Meme.karte) Meme.weg(); S.rettung = { was, a, s: Math.sign(d) || 1 }; $('tipp').classList.add('aus'); S.tippBis = 0; Ton.anlauf(.4); Stimme.ruf('joker', true);
  Joker.frage(was === 'fall' ? 'Rette sie!' : 'Der Turm kippt!', l, Liste.merk.gerettet ? 2.9 : 6, k => { S.rettung = null; if (k) return einsetzen(k, was, a, d); if (was === 'fall') { a.gefragt = true; daneben(a, d); } });
  return true;
}
function einsetzen(k, was, a, d) {
  S.joker[k]--; Liste.merk.gerettet = 1; Liste.sichern(); if (Konto.GEHEIM.includes(k)) { Konto.joker(S.name, k, -1); Konto.enthuellt(S.name, k); } S.kombi = 0; S.stoer = S.maus = null; S.bild = 'wunder'; kopf();
  S.wunder = { art: k, was, a, t: 0, s: Math.sign(d) || 1, von: a ? [a.x, a.y] : null, dauer: { maja: 1.05, tape: 1.300, zeit: 1.900, ufo: 2.900, riese: 6.700 }[k] };
  if (k === 'maja') { Ton.held(); Ton.flitz(); Stimme.ruf(Math.random() < .5 ? 'retten1' : 'retten2', true, 'retter'); wort('Supermaja!', 0, S.hoehe - 46, 36, ROT, 1.500); }
  if (k === 'tape') { Ton.kleben(); Stimme.ruf('panzertape', true); wort('Panzertape!', 0, S.hoehe - 50, 36, ROT, 1.500); }
  if (k === 'zeit') { Ton.spulen(1.600); Stimme.ruf('j_zeit', true); }
  if (k === 'ufo') { Ton.strahl(2.800); Stimme.ruf('j_ufo', true); S.ufo = { x: 0, h: 230, t: 0, weg: 0 }; }
  if (k === 'riese') { Ton.beben(1.500); Stimme.ruf('j_riese', true); nah('nah-maja-gross'); nah('nah-maja-base'); }
}
/* Der gekippte Teil steht wieder, alle rücken zur Mitte, bis nichts mehr wackelt */
function aufrichten(f) {
  const K = S.kipp; if (K) { for (const p of K.stuecke) { p.q.xd = p.x || p.x0; p.q.dreh = p.dreh; S.turm.push(p.q); } S.kipp = null; }
  for (const q of S.turm) { q.x *= f; q.drehZ = 0; q.v -= 3; } S.lage = lage(S.turm); for (let i = 0; i < 20 && S.lage.r > .5; i++) { for (const q of S.turm) q.x *= .7; S.lage = lage(S.turm); }
  const h = S.nachholen; S.nachholen = null; if (h) { S.hoehe += h.h; S.anzahl++; kopf(); ueberholt(); if (S.anzahl % 5 === 0) meilenstein(S.anzahl); }
}
function wunderSchritt(dt) {
  const w = S.wunder, v = w.t, a = w.a; w.t += dt; const los = t => v < t && w.t >= t, q = Math.min(1, w.t / w.dauer), top = S.turm.length - 1;
  if (w.art === 'maja') { const e = q * q * (3 - 2 * q), zx = anzeigeX(top), zy = oben() + 16; a.x = w.von[0] + (zx - w.von[0]) * e + Math.sin(q * Math.PI) * w.s * 26; a.y = w.von[1] + (zy - w.von[1]) * e + Math.sin(q * Math.PI) * 40; a.dreh *= Math.exp(-6 * dt); if (Math.random() < dt * 40) teil({ art: 'stern', x: a.x + zufall(-14, 14), y: a.y + 40, vx: 0, vy: -20, r: zufall(2, 4), f: GELB, w: 3, lang: .6 }); }
  if (w.art === 'tape') { if (los(.25)) { aufrichten(.3); S.turm.forEach((t, i) => { t.tape = S.zeit + i * .04; }); S.ruck = 11; S.zoom = .1; ring(0, oben() - 20, '#c9d6da', 2); Ton.schnurren(.4); } if (los(.95)) Stimme.ruf('tape_' + S.turm[S.turm.length - 1].art, true, 'oben'); }
  if (w.art === 'zeit' && los(1)) { S.blitz = .5; if (w.was === 'kipp') { const h = S.nachholen; S.nachholen = null; if (S.kipp) S.kipp.stuecke.pop(); w.a = h && h.a; aufrichten(.55); } }
  if (w.art === 'ufo') { if (los(1)) { Stimme.ruf('alien', true, 'alien'); aufrichten(.15); S.ruck = 6; } if (a && w.t > .9) { const u = Math.min(1, (w.t - .9) / 1.300), e = u * u; a.x = w.von[0] + (S.ufo.x - w.von[0]) * Math.min(1, u * 1.600); a.y = w.von[1] + (oben() + S.ufo.h - 12 - w.von[1]) * e; a.dreh += dt * 4; a.klein = 1 - e * .75; } }
  if (w.art === 'riese') {
    if (w.t < 3.300 && Math.floor(v / .55) !== Math.floor(w.t / .55)) { S.ruck = 10; Ton.beben(.5); } S.nacht += ((w.t < 3.300 ? .72 : 0) - S.nacht) * (1 - Math.exp(-3.500 * dt)); w.hoch = Math.max(0, Math.min(1, (w.t - .8) / 1.100)); if (los(1.950)) Stimme.sag('riese', 'riese1');
    if (los(3.300)) { const g = setzen('maja', 0, 16.7, false); g.riese = 1; g.xd = 0; g.saat = 0; if (S.kipp) aufrichten(.25); else for (const t of S.turm) t.x *= .25; S.turm.unshift(g); S.lage = lage(S.turm); S.hoehe += 300.6; S.anzahl++; F.kam += 300.6; if (a) { a.y += 300.6; } S.blitz = 1; S.ruck = 16; S.zoom = .2; Ton.knall(); Ton.beben(1); Ton.chor(); konfetti(); kopf(); ueberholt(); wort('+3 Meter!', 0, S.hoehe - 40, 46, ROT, 2.200); w.lage = 1; }
    if (los(4.700)) Stimme.sag('riese', 'riese2'); if (w.lage) F.kam += ((w.t < 5.600 ? 268 : oben()) - F.kam) * (1 - Math.exp(-(w.t < 5.600 ? 6.500 : 7) * dt));
  }
  if (w.art !== 'riese') F.kam += (oben() - F.kam) * (1 - Math.exp(-5 * dt));
  if (q < 1) return; S.wunder = null; S.bild = 'spiel'; S.nacht = 0; S.kipp = null;
  if (w.art === 'zeit') { const k = w.a || { art: 'avi', kost: '' }; S.art = k.art; S.kost = k.kost || ''; S.flip = !!k.flip; S.xxl = k.xxl || 0; S.mini = k.mini || 0; S.gold = !!k.gold; S.seil = 0; S.langsam = Math.max(S.langsam, 3); wort('Ist nie passiert.', 0, S.hoehe - 40, 28, TINTE, 1.500); return; }
  if (w.art === 'ufo') { S.express = 5; return spaeter(.05, naechste); }
  if (a) { S.fall = { ...a, gefragt: false, xxl: a.xxl, x: anzeigeX(S.turm.length - 1), y: oben() + 16, vy: 90, dreh: 0, express: true }; return; }
  spaeter(.3, naechste);
}
function notSchritt(dt) {
  const r = S.rettung; if (r && r.a) { const a = r.a; a.vy = Math.min(a.vy + 200 * dt, 150); a.y -= a.vy * dt; a.x += r.s * 42 * dt; a.dreh += r.s * 1.600 * dt; }
  S.kopfW += ((S.sab && S.sab.art === 'kopf' ? Math.PI : 0) - S.kopfW) * (1 - Math.exp(-6 * dt)); if (S.kopfW < .002) S.kopfW = 0;
  for (const f of S.flug) { const v = f.t; f.t += dt; if (v < .7 && f.t >= .7) Ton.tick(1.600); } S.flug = S.flug.filter(f => f.t < .72);
  if (S.maus) { S.maus.t += dt; if (S.maus.weg && S.zeit - S.maus.weg > 1.300) S.maus = null; }
  const u = S.ufo; if (u) { u.t += dt; u.x = Math.sin(u.t * 1.700) * 7; u.h += ((u.weg ? 420 : 96) - u.h) * (1 - Math.exp(-(u.weg ? 2.200 : 3) * dt)); if (u.weg) { u.x += (S.zeit - u.weg) ** 2 * 160; if (S.zeit - u.weg > 1.400) S.ufo = null; } }
}
/* ---- Bilder dazu ---- */
function band(q, x, y, i) {
  const p = Math.max(0, Math.min(1, (S.zeit - q.tape) * 7)), k = F.k * q.fd, b = ART[q.art].halt * 2.500 * k * p, h = 4.600 * k; if (!p) return; c.save(); c.translate(x, y - ART[q.art].h * .3 * k); c.rotate(i % 2 ? .2 : -.17); c.fillStyle = 'rgba(13,43,51,.25)'; c.fillRect(-b / 2, -h / 2 + 2, b, h); c.fillStyle = '#b7c4c9'; c.fillRect(-b / 2, -h / 2, b, h); c.fillStyle = '#dde6e9'; c.fillRect(-b / 2, -h / 2 + h * .16, b, h * .16); c.fillStyle = '#93a3a9'; for (let j = 0; j < 7; j++) c.fillRect(-b / 2 + b * (j + .5) / 7, -h / 2, 1, h); c.restore();
}
function riesin(x, y, q) {
  const k = F.k * q.fd / 16.7 * (1 + q.s * .3), i = nah('nah-maja-base'), w = 330 * k, l = x - .285 * w, o = y - 306 * k - .185 * w, h = w * .818, u = o + h - 8 * k; c.save(); c.lineJoin = 'round'; c.fillStyle = '#17181d'; c.strokeStyle = PAPIER; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(l + w * .15, u); c.quadraticCurveTo(l + w * .06, y - 30 * k, l + w * .02, y + 4 * k); c.lineTo(l + w * 1.020, y + 4 * k); c.lineTo(l + w * .985, u); c.stroke(); c.fill(); if (i.complete && i.width) { c.drawImage(i, l, o, w, h); if (Stimme.wer === 'riese' && S.wunder && S.wunder.lage) mundMalen(c, i, w, h, [.245, .64, .058, .036], Stimme.mund()); const t = Konto.tracht(ichId(), 'maja'); if (t) { c.translate(l, o); Tracht.anziehen(c, 'nah-maja', t, w, 1, 'h'); c.translate(-l, -o); } } c.fillStyle = PAPIER; for (const p of [.14, .36]) { c.beginPath(); c.ellipse(l + w * p, y - 3 * k, 24 * k, 13 * k, 0, 0, 7); c.fill(); } c.restore();
}
/* Riesen-Maja geht hinter dem Turm auf wie ein Mond */
function riesinHinten() {
  const w = S.wunder; if (S.nacht > .01) { c.fillStyle = `rgba(10,6,26,${S.nacht})`; c.fillRect(-60, -60, V.W + 120, V.H + 120); } if (w.lage || !w.hoch) return; const e = w.hoch * w.hoch * (3 - 2 * w.hoch), i = nah('nah-maja-gross'), b = Math.min(V.W * 1.550, 820, (V.H - V.oben) * .95), h = b * .818, x = V.cx - .27 * b, y = V.H + 30 - e * (V.H + 30 - V.oben + b * .04); if (!i.width) return; c.save(); c.shadowColor = '#dff27a'; c.shadowBlur = 40 * e; c.drawImage(i, x, y, b, h); c.restore(); c.fillStyle = '#17181d'; c.strokeStyle = PAPIER; c.lineWidth = b * .03; c.beginPath(); c.moveTo(x + b * .165, y + h - 3); c.quadraticCurveTo(x + b * .13, y + h * 1.300, x + b * .02, V.H + 40); c.lineTo(x + b * 1.100, V.H + 40); c.lineTo(x + b * .99, y + h - 3); c.stroke(); c.fill(); if (Stimme.wer === 'riese') { c.save(); c.translate(x, y); mundMalen(c, i, b, h, [.245, .64, .058, .036], Stimme.mund()); c.restore(); }
}
function mausMalen(T) {
  const m = S.maus; if (!m || !S.turm.length || (S.bild !== 'spiel' && !m.weg)) return; const p = Math.min(1, m.t * 5), s = 15 * F.k / 40 * p, n = S.turm.length - 1; if (!m.weg) return Laden.mausMalen(c, X(anzeigeX(n) + Math.sin(T * 1.300) * 3), Y(oben()) + 2, s, Math.sin(T * 1.300) > 0 ? 1 : -1, T * 9);
  const u = T - m.weg; Laden.mausMalen(c, X(anzeigeX(n) + 18 + u * 90), Y(oben() + 24 * u - 110 * u * u), s, 1, T * 40);
}
function ufoMalen(T) {
  const u = S.ufo, k = F.k * 1.250, x = X(u.x), y = Y(oben() + u.h), a = u.weg ? 0 : Math.min(1, u.t * 1.200); c.save(); if (a) { const h = (u.h + 34) * F.k, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(180,255,170,${.75 * a})`); g.addColorStop(1, 'rgba(180,255,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 10 * k, y + 4 * k); c.lineTo(x + 10 * k, y + 4 * k); c.lineTo(x + 36 * k, y + h); c.lineTo(x - 36 * k, y + h); c.fill(); }
  c.translate(x, y); c.rotate(Math.sin(T * 2.300) * .06); c.scale(k, k); c.lineWidth = 3.500; c.strokeStyle = PAPIER; c.fillStyle = 'rgba(190,240,245,.9)'; c.beginPath(); c.moveTo(-14, -4); c.bezierCurveTo(-14, -22, 14, -22, 14, -4); c.closePath(); c.stroke(); c.fill(); for (const [q, f] of [[-5, '#7ad05a'], [6, '#9be564']]) { c.fillStyle = f; c.beginPath(); c.ellipse(q, -8, 4, 5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(q - 4, -11); c.lineTo(q - 3, -16); c.lineTo(q, -12.500); c.lineTo(q + 3, -16); c.lineTo(q + 4, -11); c.fill(); c.fillStyle = TINTE; for (const v of [-1.500, 1.500]) { c.beginPath(); c.ellipse(q + v, -9, 1.200, 1.800, 0, 0, 7); c.fill(); } }
  c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-29, -9, 29, -9, 34, 0); c.bezierCurveTo(27, 9, -27, 9, -34, 0); c.fillStyle = '#9fb2b8'; c.stroke(); c.fill(); for (let i = -2; i < 3; i++) { c.fillStyle = (Math.floor(T * 9) + i) % 2 ? GELB : ROT; c.beginPath(); c.arc(i * 11, 1, 2.300, 0, 7); c.fill(); } c.restore();
}
function notMalen(T) {
  const r = S.rettung, w = S.wunder; if (S.ufo) ufoMalen(T); if (r && r.a) sticker(r.a.art, 'gross', X(r.a.x), Y(r.a.y), { kost: r.a.kost, dreh: r.a.dreh, flip: r.a.flip, f: r.a.mini ? .5 : 1, gold: true });
  if (!w) return; const a = w.a; if (a && w.was === 'fall' && w.art !== 'zeit' && !(w.art === 'ufo' && w.t > 2.200)) sticker(a.art, 'gross', X(a.x), Y(a.y + (w.art === 'riese' ? Math.sin(T * 9) * 2 : 0)), { kost: a.kost, dreh: a.dreh, flip: a.flip, f: (a.klein || 1) * (a.mini ? .5 : 1) });
  if (w.art === 'maja') sticker('maja', 'gross', X(a.x - w.s * 5), Y(a.y + ART[a.art].oben * (a.mini ? .5 : 1) - 5), { kost: 'maja-super', flip: w.s < 0, dreh: -w.s * .3 * (1 - w.t / w.dauer), f: 1.250, mund: Stimme.wer === 'retter' ? Stimme.mund() : 0 });
  if (w.art === 'tape' && w.t < 1.100) { const q = w.t / 1.100, y = Y(Math.max(0, oben() - 120) + 120 * q), x = X(Math.cos(q * 25) * 24), s = F.k * 7; c.fillStyle = '#93a3a9'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = PAPIER; c.stroke(); c.fillStyle = PAPIER; c.beginPath(); c.arc(x, y, s * .45, 0, 7); c.fill(); }
}
function sabMalen(T) {
  const s = S.sab; if (!s || (S.bild !== 'spiel' && S.bild !== 'kippt')) return; const y = Y(oben()), k = F.k;
  if (s.art === 'nebel') { for (let i = 0; i < 34; i++) { const x = ((i * 83 + T * (14 + i % 5 * 7)) % (V.W + 220)) - 110, v = y + ((i * 59) % 100 - 58) * k * .8, r = (18 + i * 7 % 15) * k, g = c.createRadialGradient(x, v, 0, x, v, r); g.addColorStop(0, 'rgba(236,243,246,.9)'); g.addColorStop(1, 'rgba(236,243,246,0)'); c.fillStyle = g; c.fillRect(x - r, v - r, r * 2, r * 2); } }
  if (s.art === 'dunkel') { const a = S.art ? [X(kranX()), Y(oben() + FALLHOEHE) - 20 * k] : S.fall ? [X(S.fall.x), Y(S.fall.y) - 18 * k] : [V.cx, y], g = c.createRadialGradient(a[0], a[1], 26 * k, a[0], a[1], 46 * k); g.addColorStop(0, 'rgba(4,8,18,0)'); g.addColorStop(1, 'rgba(4,8,18,.955)'); c.fillStyle = g; c.fillRect(-60, -60, V.W + 120, V.H + 120); const n = S.turm.length; for (let i = Math.max(0, n - 3); i < n; i++) { const q = S.turm[i], p = Tracht.ANKER[q.art]; if (!p || q.riese || (T + q.saat) % 3.900 < .13) continue; let h = 0; for (let j = 0; j < i; j++) h += ART[S.turm[j].art].h * S.turm[j].fd; for (const z of [-1, 1]) { c.fillStyle = '#d8f07a'; c.beginPath(); c.ellipse(X(anzeigeX(i)) + (p.a[0] * (q.flip ? -1 : 1) + z * p.d / 2) * k * q.fd, Y(h) + p.a[1] * k * q.fd, p.d * .2 * k * q.fd, p.d * .15 * k * q.fd, 0, 0, 7); c.fill(); } } }
  if (s.art === 'seife' && Math.random() < .3 && !RUHIG.matches) teil({ art: 'blase', x: anzeigeX(S.turm.length - 1) + zufall(-18, 18), y: oben() - 4, vx: zufall(-14, 14), vy: zufall(14, 40), r: zufall(1.500, 4), f: 'rgba(255,255,255,.7)', w: 0, lang: 1.100 });
}
function stickMalen() { if (!S.flug.length) return; const z = $('vorrat').lastElementChild, r = z && z.getBoundingClientRect(), zx = r && r.width ? r.left + 14 : V.W - 40, zy = r && r.width ? r.top + 14 : V.oben + 60; for (const f of S.flug) { if (f.t < 0) continue; const q = Math.min(1, f.t / .7), e = q * q; Laden.stick(c, X(f.x) + (zx - X(f.x)) * e, Y(f.y) - Math.sin(q * Math.PI) * 60 + (zy - Y(f.y)) * e, 1.500 - .5 * q, q * 9); } }


const feder = (q, dt) => { q.v += (-210 * q.s - 15 * q.v) * dt; q.s = Math.max(-.34, Math.min(.2, q.s + q.v * dt)); };
function schritt(dt) {
  S.zeit += dt; const T = S.zeit, n = S.turm.length;
  for (let i = S.plan.length - 1; i >= 0; i--) if (S.plan[i][0] <= T) { const fn = S.plan[i][1]; S.plan.splice(i, 1); fn(); }
  S.phase += dt * 6.2832 / periode(n) * S.tempo; S.seil = Math.min(1, S.seil + (S.art ? dt / .3 : 0));
  const amp = S.ruhig ? 0 : schwanken(n); S.schwankA = (S.schwankA || 0) + (amp - (S.schwankA || 0)) * dt * 1.500; S.schwank = S.schwankA * Math.sin(T * 1.430) + S.wind + (S.stoss || 0);
  const wz = S.bild === 'spiel' ? Math.max(0, Math.min(1, (S.lage.r - .62) / .38)) : 0; S.wackel += (wz - S.wackel) * dt * 5;
  for (const q of S.turm) { q.xd += (q.x - q.xd) * (1 - Math.exp(-11 * dt)); q.dreh += (q.drehZ - q.dreh) * (1 - Math.exp(-12 * dt)); q.fv += ((q.f - q.fd) * 260 - q.fv * 17) * dt; q.fd += q.fv * dt; feder(q, dt); }
  for (const p of S.boden) feder(p.q, dt);
  if (!kat()) { stoerSchritt(dt); finaleSchritt(dt); } if (S.krone) kroneSchritt(dt); if (S.abflug && (S.abflug.t += dt) > 1.2) S.abflug = null;
  if (S.hof && S.hof.art && !RUHIG.matches && Math.random() < dt * 5) teil({ art: 'zettel', x: zufall(-72, 72), y: 105, vx: zufall(-8, 8), vy: -20, g: 22, l: .5, r: zufall(1.6, 2.6), f: [ROT, GELB, PAPIER, '#2a71a8'][Math.floor(zufall(0, 4))], lang: 5 });
  if (S.rekord && S.bild === 'spiel' && !kat() && !RUHIG.matches && Math.random() < dt * 9) teil({ art: 'stern', x: anzeigeX(n - 1) + zufall(-24, 24), y: oben() - zufall(-20, 110), vx: 0, vy: 9, r: zufall(1.6, 3.2), f: '#fff3b0', w: 1.5, lang: .9 });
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
  S.ruck *= Math.exp(-13 * dt); for (const r of S.ringe) r.t += dt; S.ringe = S.ringe.filter(r => r.t < .6);
  if (S.rausch > 0 && !RUHIG.matches && Math.random() < dt * 12) teil({ art: 'blatt', x: zufall(-75, 75), y: F.kam + 110, vx: zufall(-20, 20), vy: -40, g: 20, l: .3, r: zufall(3, 5), f: '#46a072', w: zufall(-5, 5), lang: 4 });
  if (S.goldig && S.bild === 'spiel' && !RUHIG.matches && Math.random() < dt * 14) teil({ art: 'stern', x: zufall(-75, 75), y: F.kam + 115, vx: zufall(-8, 8), vy: -45, g: 40, l: .2, r: zufall(2, 4.200), f: Math.random() < .6 ? GELB : '#fff3b0', w: zufall(-4, 4), lang: 3.500 });
  if (S.stramm) strammSchritt(dt);
  notSchritt(dt); if (kat() && Katapult.an) { Katapult.schritt(dt); return; } if (S.bild === 'wunder') { wunderSchritt(dt); return; }
  if (S.bild === 'spiel') F.kam += (oben() - F.kam) * (1 - Math.exp(-7.500 * dt));
  else if (S.bild === 'kippt') kippSchritt(dt);
  else if (S.bild === 'schwenk') { const w = S.schwenk; w.t += dt; const t = Math.min(1, w.t / w.dauer); F.kam = w.von * (1 - (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)); if (t >= 1) { S.schwenk = null; S.bild = 'ruhe'; schluss(); } }
  else F.kam += -F.kam * (1 - Math.exp(-8 * dt));
}

/* ---- Teilchen und Worte ---- */
const zufall = (a, b) => a + Math.random() * (b - a);
const HAAR = { avi: ['#ffffff', '#f3ede2'], kaya: ['#ecd7b8', '#cfae88', '#fffdf8'], maja: ['#4a4c58', '#fffdf8'] };
const teil = o => { if (S.teile.length < 170) S.teile.push({ t: 0, g: 0, l: 0, d: zufall(0, 6), w: zufall(-2, 2), lang: 1, ...o }); };
const fell = (art, x, y, n) => { if (RUHIG.matches) return; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; teil({ art: 'fell', x: x + s * zufall(8, 20), y: y + zufall(-1, 5), vx: s * zufall(25, 120), vy: zufall(8, 70), g: 45, l: 2.600, r: zufall(1.300, 2.900), f: HAAR[art][i % HAAR[art].length], lang: zufall(.5, 1) }); } };
const herzen = (x, y, n) => { if (RUHIG.matches) n = 2; for (let i = 0; i < n; i++) teil({ art: 'herz', x: x + zufall(-20, 20), y: y + zufall(-6, 16), vx: zufall(-24, 24), vy: zufall(30, 85), l: .8, r: zufall(2.500, 4.600), f: ROT, w: 0, d: zufall(-.3, .3), lang: zufall(.7, 1.200) }); };
const konfetti = () => { if (RUHIG.matches) return; for (let i = 0; i < 90; i++) teil({ art: 'zettel', x: F.kx + zufall(-60, 60) * V.k / F.k, y: F.kam + zufall(70, 150) * V.k / F.k, vx: zufall(-40, 40), vy: zufall(-30, 60), g: 90, l: .9, r: zufall(2, 3.600), f: [ROT, GELB, PAPIER, '#7ccac6'][i % 4], lang: zufall(1.600, 3) }); };
/* Beim Katapult fliegen die Worte mit der Kamera mit, sonst wären sie sofort aus dem Bild */
const wort = (t, x, y, px, farbe, lang = 1.050) => { if (kat()) { if (Katapult.oben && Y(y) < V.oben + 150) y -= 165; x -= F.kx; y -= F.kam; if (/^\d+er-Kette$/.test(t)) S.worte = S.worte.filter(w => !/er-Kette$/.test(w.t)); if (S.worte.length > 2) S.worte.splice(0, S.worte.length - 2); for (let i = 0; i < 5 && S.worte.some(w => Math.abs(w.y - y) < 26 && S.zeit - w.t0 < w.lang * .8); i++) y -= 28; S.worte.push({ t, x, y, px, farbe, lang, t0: S.zeit, d: zufall(-.06, .06), mit: 1 }); return; } for (let i = 0; i < 4 && S.worte.some(w => Math.abs(w.y - y) < 13 && S.zeit - w.t0 < w.lang * .8); i++) y -= 14; S.worte.push({ t, x, y, px, farbe, lang, t0: S.zeit, d: zufall(-.06, .06) }); };
function sagen(t, s) { $('tipp').textContent = t; $('tipp').classList.remove('aus'); S.tippBis = S.zeit + s; }

/* =============== Malen =============== */
const ringeMalen = () => { for (const r of S.ringe) { const q = r.t / .6, a = 1 - q; c.globalAlpha = a; c.strokeStyle = r.f; c.lineWidth = 12 * a * r.g; c.beginPath(); c.ellipse(X(r.x), Y(r.y), (14 + 95 * (1 - a * a)) * F.k * .62 * r.g, (5 + 36 * (1 - a * a)) * F.k * .62 * r.g, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; };
function malen() {
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); if (S.ruck > .05) c.translate(0, S.ruck * Math.sin(S.zeit * 60) * .6 + S.ruck * .4); if (S.zoom > .002) { const z = 1 + S.zoom, y = Math.min(V.H, F.fy); c.translate(F.cx, y); c.scale(z, z); c.translate(-F.cx, -y); }
  if (S.kopfW > .002) { c.fillStyle = '#1f9296'; c.fillRect(-V.W, -V.H, V.W * 3, V.H * 3); c.translate(V.W / 2, V.H / 2); c.rotate(S.kopfW); c.translate(-V.W / 2, -V.H / 2); }
  const T = S.zeit, takt = Musik.puls, spiel = !AUSSEN.includes(S.bild), flug = kat() && Katapult.an && S.bild !== 'start', kul = S.bild === 'start' ? S.hof && S.hof.id ? Konto.extraVon(S.hof.id, 'w') : '' : Katapult.kunst();
  if (S.bild === 'menue') menueHinten(T); else if (flug) { Katapult.malen(T); ringeMalen(); if (S.krone) ding('krone', X(S.krone.x), Y(S.krone.y), S.krone.s * 1.05, S.krone.dreh); } else {
  if (kat()) Katapult.kulisse(T); else if (kul) Welten.malen(c, { W: V.W, H: V.H, k: F.k, kb: F.k * .6, cx: F.cx, fy: F.fy, kx: 0, kam: F.kam, grund: -24, T: RUHIG.matches ? 0 : T, m: 0, puls: takt }, kul); else Kulisse.hinten(c, F, T, S);
  Gaeste.hinten(c, S, V, F.k, X, Y, takt); if (S.hof) thronsaal(T); else { zollstock(); if (spiel) { hochthron(T); fahnen(); } if (S.stoer && S.stoer.art !== 'laser') stoerMalen(T); }
  if (S.abflug) { const y = Y(-14 + 620 * S.abflug.t ** 2); ding('thron', X(0), y); if (S.abflug.art) sticker(S.abflug.art, 'gross', X(0), y - 10.5 * F.k, { kost: KOENIG[S.abflug.art], id: S.abflug.id, flip: S.abflug.art === 'avi' }); }
  if (!flug) ringeMalen();
  if (S.wunder && S.wunder.art === 'riese') riesinHinten(T); turmMalen(T); mausMalen(T);
  for (const p of [...(S.kipp ? S.kipp.stuecke : S.boden)].sort((a, b) => (a.reihe || 0) - (b.reihe || 0))) sticker(p.q.art, p.da ? ((T + p.q.saat) % 3.7 < .14 ? 'zu' : 'base') : 'gross', X(p.x), Y(p.y), { kost: p.q.kost, gold: S.rekord, f: p.q.f, dreh: p.dreh, flip: p.q.flip, sy: 1 + p.q.s, sx: 1 - p.q.s * .6, saat: p.q.saat });
  if (S.fall) sticker(S.fall.art, 'gross', X(S.fall.x), Y(S.fall.y), { kost: S.fall.kost, dreh: S.fall.dreh, flip: S.fall.flip, sy: 1.050, sx: .97, f: S.fall.mini ? .5 : 1, gold: S.fall.gold });
  notMalen(T);
  if (S.stoer && S.stoer.art === 'laser') stoerMalen(T);
  if (S.stramm) strammMalen(T); if (S.navi && S.bild === 'spiel') naviMalen(T);
  if (S.bild === 'spiel') kran();
  for (const w of S.weg) schirmkatze(w);
  sabMalen(T); if (S.krone) ding('krone', X(S.krone.x), Y(S.krone.y), S.krone.s * 1.05, S.krone.dreh);
  if (!kul && !kat()) Kulisse.vorne(c, F);
  }
  for (const p of S.teile) { const a = Math.min(1, (p.lang - p.t) / p.lang * 2.200), r = p.r * F.k; c.save(); c.globalAlpha = a; c.translate(X(p.x), Y(p.y)); c.rotate(p.d); c.fillStyle = p.f;
    if (p.art === 'blase') { c.globalAlpha = a * .8; c.strokeStyle = '#fff'; c.lineWidth = 1.500; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = 'rgba(200,235,255,.35)'; c.fill(); c.stroke(); } else if (p.art === 'herz') herz(r); else if (p.art === 'stern') { c.beginPath(); for (let i = 0; i < 8; i++) { const w = i * .7854, q = i % 2 ? r * .32 : r; c.lineTo(Math.cos(w) * q, Math.sin(w) * q); } c.fill(); } else if (p.art === 'blatt') { c.scale(r * .28, r * .28); Kulisse.male(c, Kulisse.BLATT); } else if (p.art === 'zug') { c.rotate(-p.d); c.globalAlpha = a * .6; c.fillStyle = PAPIER; c.fillRect(-r * 5, -1, r * 10, 2); } else if (p.art === 'tropfen') { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } else if (p.art === 'zettel') { c.scale(1, Math.cos(p.t * 9 + p.r * 5)); c.fillRect(-r * .6, -r * .35, r * 1.200, r * .7); } else { const g = r * (.6 + p.t * 1.300); c.globalAlpha = a * .85; c.beginPath(); for (const [u, v, q] of [[-.7, .1, .62], [.1, -.35, .8], [.75, .15, .55]]) { c.moveTo(u * g + q * g, v * g); c.arc(u * g, v * g, q * g, 0, 7); } c.fill(); } c.restore(); }
  for (const w of S.worte) { const t = (T - w.t0) / w.lang, p = Math.min(1, (T - w.t0) * 7), g = p < 1 ? p * (1.700 - .7 * p) : 1; c.save(); c.globalAlpha = Math.min(1, (1 - t) * 5); c.font = `400 ${w.px}px ${GROSS}`; const b = c.measureText(w.t).width / 2 + 12; c.translate(Math.max(b, Math.min(V.W - b, X(w.mit ? w.x + F.kx : w.x))), Math.max(V.oben + (w.mit && Katapult.oben ? 150 : 34), Y(w.mit ? w.y + F.kam : w.y) - t * 24)); c.rotate(w.d); c.scale(g, g); text(w.t, 0, 0, w.px, w.farbe, { rand: w.px * .3 }); c.restore(); }
  if (S.bild === 'spiel') { if (flug) Katapult.vorne(); else { waage(); marken(); } } stickMalen();
  if (S.blitz > .02) { c.fillStyle = `rgba(255,255,255,${S.blitz * .75})`; c.fillRect(-60, -60, V.W + 120, V.H + 120); }
  if (S.puls > .02) { const v = c.createRadialGradient(V.W / 2, V.H / 2, Math.min(V.W, V.H) * .42, V.W / 2, V.H / 2, Math.max(V.W, V.H) * .62); v.addColorStop(0, 'rgba(232,65,47,0)'); v.addColorStop(1, `rgba(232,65,47,${.42 * S.puls})`); c.fillStyle = v; c.fillRect(0, 0, V.W, V.H); $('noch').style.transform = `scale(${1 + .12 * S.puls})`; }
}
/* Die Startseite gehört dem Rekordhalter: Seine drei Katzen stehen angezogen im Scheinwerferlicht, die Mäuse verneigen sich */
function thronsaal(T) {
  const h = S.hof, x = X(0), y = Y(-14), k = F.k, id = h.id || undefined, ruhig = RUHIG.matches; Kulisse.bei(c, F, 0, -14, 1, () => Kulisse.pracht(c, ruhig ? 0 : T, (V.H - y) / k + 5));
  const ziel = h.id ? schauZiel() : null; if (h.id) {
    c.fillStyle = 'rgba(18,12,52,.5)'; c.fillRect(-60, -60, V.W + 120, V.H + 120); h.licht += ((ziel ? ziel.x : 0) - h.licht) * .07; const zx = X(h.licht), zy = Y(-30); c.save(); c.globalCompositeOperation = 'lighter';
    for (const [q, d] of [[.03, 0], [.97, 0], [.5, 1]]) { const sx = V.W * q, w = 30 * k, bx = d ? x + Math.sin(T * .7) * 26 * k : zx, g = c.createLinearGradient(sx, 0, bx, zy); g.addColorStop(0, 'rgba(255,226,140,.46)'); g.addColorStop(1, 'rgba(255,226,140,.06)'); c.fillStyle = g; c.beginPath(); c.moveTo(sx - 9, -10); c.lineTo(sx + 9, -10); c.lineTo(bx + w, zy); c.lineTo(bx - w, zy); c.fill(); }
    c.fillStyle = 'rgba(255,226,140,.3)'; c.beginPath(); c.ellipse(zx, zy + 2 * k, 30 * k, 6 * k, 0, 0, 7); c.fill(); c.restore();
  }
  ding('thron', x, y); const redet = Stimme.wer === 'hof', jubelt = !ruhig && T - (h.jubel || -9) < 3.2; if (h.art) sticker(h.art, redet ? 'base' : 'zu', x, y - 10.5 * k, { kost: KOENIG[h.art], id, mund: redet ? Stimme.mund() : 0, flip: h.art === 'avi', sy: 1 + Math.sin(T * 1.8) * .008 }); else ding('krone', x, y - (26 + Math.sin(T * 2) * 1.5) * k, 1.3, Math.sin(T * 1.3) * .06);
  for (const q of h.seite) { const dran = ziel && ziel.art === q.art && !ruhig ? Math.abs(Math.sin(T * 3.4)) * 2.2 : 0; sticker(q.art, (T + q.saat) % 3.9 < .13 ? 'zu' : (T + q.saat) % 9 < 2 ? 'gross' : 'base', X(q.x), Y(q.y + dran), { id, flip: q.flip, saat: q.saat, sy: 1 + Math.sin(T * 2.2 + q.saat) * .008 }); }
  if (!h.id) return; const n = (Liste.koenig() || {}).name || '';
  for (let i = 0; i < 6; i++) { const mx = [-68, -43, -20, 20, 43, 68][i], tief = ruhig || jubelt ? 0 : Math.max(0, Math.sin(T * 1.9 - Math.abs(i - 2.5) * .35)) ** 2 * .5, f = mx < 0 ? 1 : -1, px = X(mx), py = Y(-37 - (i % 2) * 2 + (jubelt ? Math.abs(Math.sin(T * 9 + i * 1.7)) * 7 : 0)); c.save(); c.translate(px, py); if (i === 2 || i === 3) { const w = Math.sin(T * 3 + i) * .08; c.save(); c.rotate(w); c.fillStyle = '#8a5a34'; c.fillRect(-1, -17 * k, 2, 15 * k); c.font = `400 ${5.4 * k}px ${GROSS}`; const eng = Math.min(1, 27 * k / c.measureText(n).width), b = c.measureText(n).width * eng + 4 * k; c.fillStyle = PAPIER; c.strokeStyle = TINTE; c.lineWidth = 1.5; kasten(-b / 2, -24 * k, b, 8.500 * k, 3); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#a82517'; c.translate(0, -19.6 * k); c.scale(eng, eng); c.fillText(n, 0, 0); c.restore(); } c.rotate(tief * f); Laden.mausMalen(c, 0, 0, 11 * k / 40, f, 0); c.restore(); }
  if (!ruhig) { if (Math.random() < .035) h.blitze.push({ x: Math.random() < .5 ? zufall(.02, .3) : zufall(.7, .98), y: zufall(.34, .62), t: T }); h.blitze = h.blitze.filter(b => T - b.t < .22); for (const b of h.blitze) { const q = (T - b.t) / .22, l = (14 + 34 * (1 - q)), bx = V.W * b.x, by = V.H * b.y; c.globalAlpha = 1 - q; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const w = i * .7854, d = i % 2 ? l * .2 : l; c.lineTo(bx + Math.cos(w) * d, by + Math.sin(w) * d); } c.fill(); c.globalAlpha = 1; } }
}
/* Tippt jemand auf die Bühne, wird gehuldigt: Ansager ruft den Namen, die Mäuse springen, die Thronkatze gibt ihren Senf dazu */
let huldNr = 0;
function huldigen() {
  const h = S.hof, k = Liste.koenig(); if (S.bild !== 'start' || !h || !h.id || !k || !$('liste').hidden && V.W < 980) return; Ton.wach(); if (S.zeit - (h.jubel || -9) < 1.2) return; h.jubel = S.zeit; konfetti(); Ton.jubel(); const n = Stimme.name(k.name), noch = () => { if (S.bild === 'start') Stimme.sag('hof', { avi: 'klein', kaya: 'thronkaya', maja: 'neid' }[h.art]); };
  if (n) Stimme.holen(n); Stimme.sag('ansager', n ? ['hul1', 'hul2'][huldNr++ % 2] : 'hul3', () => { if (S.bild !== 'start') return; if (n) Stimme.sag('ansager', n, noch); else noch(); });
}
cv.addEventListener('click', huldigen);
/* Modenschau: reihum, wer was trägt. Zum Schluss die Versuchung für den, der davorsitzt. */
const NAMEN3 = { avi: 'Avi', kaya: 'Kaya', maja: 'Maja' };
let schauplan = [], schauNr = -1, schauBau = 0;
function schauBauen() {
  const h = S.hof, l = [], bin = h.id === ichId(), ich = Liste.sauber($('name').value); let nackt = 0;
  for (const a of [h.art, ...h.seite.map(q => q.art)]) { const t = Konto.teile(h.id, a); if (!t.length) { l.push([a, [`${NAMEN3[a]} trägt gar nichts. Skandal!`, `${NAMEN3[a]} hat nichts anzuziehen.`, `Auch ${NAMEN3[a]} steht nackt da.`][nackt++ % 3], 0]); continue; } for (const x of t.slice(0, 3)) l.push([a, `${NAMEN3[a]} trägt: ${Tracht.TEILE[x].name}`, Tracht.TEILE[x].preis]); }
  const k = Liste.koenig(), fehlt = k ? k.cm + 1 - (ich && Liste.bestwert(ich) || 0) : 0;
  const lock = bin ? ['Das sehen gerade alle. Zieh sie an!', `Alle verneigen sich vor ${k.name}.`, 'Irgendwer übt gerade heimlich.'] : ich ? [`${ich}, hier könnten deine Katzen stehen!`, `Nur noch ${meter(fehlt)}, ${ich}. Nur noch.`, `Die Mäuse würden auch ${ich} zujubeln.`, `${k.name} fühlt sich sehr sicher.`] : ['Hier könnten deine Katzen stehen!', `${k.name} fühlt sich sehr sicher.`];
  l.push(['', lock[Math.floor(schauBau / (l.length + 1)) % lock.length], 0]); return l;
}
const schauZiel = () => { const z = schauplan[schauNr]; if (!z || !z[0]) return { art: '', x: 0 }; const q = S.hof.seite.find(q => q.art === z[0]); return { art: z[0], x: q ? q.x : 0 }; };
function schauSchritt(T) {
  const b = $('schau'); if (!S.hof || !S.hof.id) { b.hidden = true; return; } b.hidden = false; const n = Math.floor(T / 2.700); if (n === schauBau && schauplan.length) return; schauBau = n; schauplan = schauBauen(); schauNr = n % schauplan.length; const [, t, p] = schauplan[schauNr];
  b.replaceChildren(t); if (p) { const s = document.createElement('span'); s.innerHTML = Laden.STICK; s.append(p.toLocaleString('de-DE')); b.append(s); } b.classList.remove('neu'); void b.offsetWidth; b.classList.add('neu');
  /* Ab und zu flackert der Name des Herausforderers auf dem Goldschild auf */
  const k = Liste.koenig(), ich = Liste.sauber($('name').value); if (k && ich && Liste.schluessel(ich) !== k.id && schauNr === schauplan.length - 1) { const s2 = $('s2'); namensschild(ich + '?'); s2.classList.add('flacker'); setTimeout(() => { s2.classList.remove('flacker'); const z = Liste.koenig(); if (z) namensschild(z.name); }, 1500); }
}
const namensschild = t => { const e = $('s2'); setze(e, t); e.style.fontSize = Math.min(46, 430 / Math.max(5, t.length)) + 'px'; };
/* Oben auf der Rekordlinie wartet der Thron samt König */
function hochthron(T) {
  const k = spitze(); if (!k) return; const y = Y(k.cm), x = X(THRON.x), s = THRON.s; if (y < -20 || y > V.H + 100 * F.k) return; ding('thron', x, y, s);
  if (!S.rekord) for (const [a, d, f] of REIHE.filter(a => a !== wappen(k)).map((a, i) => [a, i ? 17 : -17, a === 'maja' ? .5 : .4])) sticker(a, (T + d) % 4 < .14 ? 'zu' : 'base', X(THRON.x + d), y - 1 * F.k, { id: k.id, f, flip: d > 0 === (a === 'avi') });
  if (!S.rekord) sticker(wappen(k), 'zu', x, y - 10.5 * s * F.k, { kost: KOENIG[wappen(k)], id: k.id, flip: wappen(k) === 'avi', f: s, dreh: S.finale ? Math.sin(T * 22) * .03 : 0 });
}
function stoerMalen(T) {
  const o = S.stoer, t = o.t;
  if (o.art === 'laser' && o.x !== undefined && t < 4.6) { const x = X(o.x), y = Y(o.y); c.strokeStyle = 'rgba(255,40,40,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(V.W, V.oben); c.lineTo(x, y); c.stroke(); for (const [r, f] of [[17, 'rgba(255,40,40,.25)'], [9, 'rgba(255,40,40,.6)'], [4.5, '#fff']]) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r + Math.sin(T * 30), 0, 7); c.fill(); } }
  if (o.art === 'robo') { const x = t < 1 ? 96 - 66 * t * t : 30 + (t - 1) * 46, y = oben() - 58 + Math.sin(t * 7) * 2 + (t > 1 ? (t - 1) * 14 : 0); Kulisse.bei(c, F, o.s * x, y, 1, () => { c.rotate(o.s * (t < 1 ? -.14 : .2)); c.strokeStyle = TINTE; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, -15); c.stroke(); c.fillStyle = 'rgba(255,253,248,.85)'; const w = 15 * Math.abs(Math.cos(T * 31)) + 3; c.beginPath(); c.ellipse(0, -15, w, 1.8, 0, 0, 7); c.fill(); Kulisse.male(c, Kulisse.ROBOTER); }); }
  if (o.art === 'gurke') { const x = -92 + 184 * Math.min(1, t / 4.6), y = oben() - 62 + Math.abs(Math.sin(t * 3.4)) * 34; Kulisse.bei(c, F, o.s * x, y, 1, () => { c.rotate(o.s * t * 3.2); Kulisse.male(c, Kulisse.GURKE); }, 1.15); }
}
/* Kleine Marken rechts: was gerade hilft */
function marken() {
  const l = []; if (S.ruhig) l.push(`Wackelschutz: ${S.ruhig}`); if (S.sab) l.push(`${Station.SAB[S.sab.art][0]}: ${S.sab.n}`); if (S.rausch > 0) l.push(`Rausch: ${S.rausch}`); if (S.kleber) l.push(`Klebepfoten: ${S.kleber}`); if (S.langsam) l.push(`Zeitlupe: ${S.langsam}`); if (S.zwilling) l.push(`Zwillinge: ${S.zwilling}`); if (S.goldig) l.push(`Goldrausch: ${S.goldig}`); if (S.navi) l.push(`Katzen-Navi: ${S.navi}`); let y = V.oben + 84; const r = V.W - (V.W >= 980 ? 332 : 10);
  for (const t of l) { c.font = `800 14px ${KLEIN}`; const b = c.measureText(t).width + 20; c.fillStyle = 'rgba(13,43,51,.28)'; kasten(r - b, y - 11, b, 28, 9); c.fill(); c.fillStyle = PAPIER; kasten(r - b, y - 14, b, 28, 9); c.fill(); text(t, r - b / 2, y + .5, 14, TINTE, { klein: 1, fett: 800 }); y += 34; }
}
function herz(r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.500, -r * .1, -r * .8, -r * 1.200, 0, -r * .4); c.bezierCurveTo(r * .8, -r * 1.200, r * 1.500, -r * .1, 0, r * .9); c.fill(); }
function turmMalen(T) {
  const wipp = RUHIG.matches ? 0 : Musik.puls * (S.rausch > 0 ? .085 : S.hoehe > 200 ? .022 : 0);      // alle wippen im Takt
  let y = 0; const k = F.k, p = S.turm.map((q, i) => { const v = [X(anzeigeX(i)), Y(y)]; y += ART[q.art].h * q.fd * (1 + q.s); return v; });
  for (let i = S.turm.length - 1; i >= 0; i--) {           // von oben nach unten: Köpfe liegen vor der Katze darüber
    const q = S.turm[i], [x, yy] = p[i]; if (yy < -20 * k || yy > V.H + 75 * k * q.fd) continue;
    const augen = S.rausch > 0 ? ((i + Math.floor(T * 3)) % 3 ? 'gross' : 'zu') : q.froh > T ? 'zu' : (S.wackel > .1 && i > S.lage.j) || (S.stoer && S.stoer.t > .5) || (S.stramm && S.stramm.t > .4) ? 'gross' : (T + q.saat) % 3.9 < .13 ? 'zu' : 'base';
    if (q.riese) { riesin(x, yy, q); continue; }
    sticker(q.art, augen, x, yy, { kost: q.kost, gold: S.rekord || q.gold, mund: i === S.turm.length - 1 && Stimme.wer === 'oben' ? Stimme.mund() : 0, f: q.fd, dreh: q.dreh + (S.wackel && i > S.lage.j ? Math.sin(T * 7.500 - .3) * S.wackel * .025 : 0), flip: q.flip, sy: 1 + q.s + wipp * (i % 2 ? 1 : -.6), sx: 1 - q.s * .6 - wipp * .4, saat: q.saat }); if (q.tape) band(q, x, yy, i);
  }
  if (F.kam < 200 && !S.hof) Kulisse.bei(c, F, 0, 0, 1, () => Kulisse.male(c, Kulisse.KISSEN));
}
function kran() {
  const k = F.k, hoch = S.art ? 0 : Math.min(1, (S.zeit - (S.seilHoch || 0)) * 5), art = S.art, a = art ? ART[art] : null, scheitel = art ? (S.kost ? MASZ[S.kost].ay - (S.kost === 'kaya-wikingerin' ? 8 : 3) : a.oben) : 0, t = S.seil, auf = art ? 1 - (1 - t) ** 3 * (1 - t * 1.200) : 0;
  const lx = X(katzeX()), ly = V.oben - 1, x = X(kranX()), basis = Y(oben() + FALLHOEHE) - (art ? (1 - auf) * 95 * k : 0), kopfY = art ? basis - scheitel * k : Y(oben() + FALLHOEHE + 50), hy = art ? Math.max(ly + 16, kopfY - 9 * k) : ly + 16 + (kopfY - ly - 40) * (1 - hoch) * .8;
  c.strokeStyle = TINTE; c.lineWidth = 2.600; c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, hy); c.stroke();
  if (art) {
    const w = kranNeigung(), g = a.gurt, m = S.flip ? -1 : 1, P = (u, v) => [x + (u * m * Math.cos(w) + v * Math.sin(w)) * k, basis + (u * m * Math.sin(w) - v * Math.cos(w)) * k], l = P(g[0], g[1]), r = P(g[2], g[3]), u = P((g[0] + g[2]) / 2, g[4] * 2 - (g[1] + g[3]) / 2);
    if (S.turm.length < 7) { c.save(); c.globalAlpha = .55 * auf; c.strokeStyle = PAPIER; c.lineWidth = 2.500; c.setLineDash([3, 9]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, basis + 6); c.lineTo(x, Y(oben()) - 4); c.stroke(); c.restore(); }
    c.lineWidth = Math.max(3, 1.300 * k); c.strokeStyle = '#a82517'; c.lineCap = 'round'; c.beginPath(); c.moveTo(...l); c.lineTo(x, hy + 4); c.lineTo(...r); c.stroke();
    sticker(art, 'gross', x, basis, { kost: S.kost, dreh: w, flip: S.flip, gold: S.gold, f: S.xxl ? 1.3 + Math.sin(S.zeit * 9) * .07 : S.mini ? .5 : 1, mund: Stimme.wer === 'kran' ? Stimme.mund() : 0 });
    for (const [b, f] of [[2.700, '#a82517'], [1.900, ROT]]) { c.lineWidth = b * k; c.strokeStyle = f; c.beginPath(); c.moveTo(...l); c.quadraticCurveTo(...u, ...r); c.stroke(); } c.lineCap = 'butt';
  }
  c.fillStyle = TINTE; kasten(lx - 21, ly, 42, 9, 3); c.fill(); c.fillStyle = PAPIER; for (const d of [-13, 13]) { c.beginPath(); c.arc(lx + d, ly + 3, 3, 0, 7); c.fill(); }
  c.fillStyle = GELB; c.strokeStyle = TINTE; c.lineWidth = 2.500; kasten(x - 10, hy - 9, 20, 15, 4); c.fill(); c.stroke(); c.fillStyle = TINTE; c.fillRect(x - 3, hy - 8, 6, 13);
  if (art) { c.font = `400 15px ${GROSS}`; const n = S.kost ? KOST[S.kost].name : a.name, b = c.measureText(n).width + 14, xs = x > V.cx + 12 ? x - 13 - b : x + 13; c.fillStyle = PAPIER; kasten(xs, hy - 14, b, 22, 7); c.fill(); text(n, xs + b / 2, hy - 2.500, 15, TINTE); }
}
function schirmkatze(w) {
  if (w.auf) { const a = ART[w.art], k = F.k * (w.f || 1); c.save(); c.translate(X(w.x), Y(w.y)); c.rotate(w.dreh); c.translate(0, -(a.oben + 17) * k); c.strokeStyle = PAPIER; c.lineWidth = 1.600; c.beginPath(); for (const u of [-25, -9, 9, 25]) { c.moveTo(u * k * w.auf, 0); c.lineTo(u * .3 * k, 24 * k); } c.stroke(); c.scale(k * w.auf, k * w.auf); Kulisse.male(c, Kulisse.SCHIRM); c.restore(); }
  sticker(w.art, 'gross', X(w.x), Y(w.y), { kost: w.kost, id: w.id, f: w.f, dreh: w.dreh, flip: w.flip, saat: 1 });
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
    const y = Y(z.cm); if (y < -40 || y > V.H + 40 || (i && y - letzte < 40)) return; letzte = y; const erst = i === 0, vorbei = hoeher(z);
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
  S.zoom *= Math.exp(-6 * dt); S.blitz *= Math.exp(-7 * dt); if (S.stopp > 0) S.stopp -= dt;
  if (!S.pause && !Station.offen) { Meme.schritt(dt, S.bild === 'spiel' && !S.rettung && !S.finale && S.tippBis < S.zeit && (!kat() || Katapult.ruhig)); if (!Meme.voll && !kat()) Gaeste.schritt(dt, S, V); rest += dt * (Meme.voll ? Meme.tempo : S.rettung ? .13 : S.stopp > 0 ? .05 : S.eile ? 3 : 1); while (rest >= 1 / 120) { schritt(1 / 120); rest -= 1 / 120; } }
  if (S.bild === 'alarm') return;
  if (S.bild === 'golf') { if (Musik.laeuft) Musik.setze(Golf.schwung, false, false, false); return; }
  if (Musik.laeuft && S.bild === 'menue') Musik.setze(3, false, false, false); else if (Musik.laeuft && kat()) Musik.setze(AUSSEN.includes(S.bild) ? 1 : Katapult.stufe, Katapult.wild, S.finale, Katapult.zeitlupe); else if (Musik.laeuft) { Musik.setze(S.bild === 'start' || S.bild === 'ende' ? 1 : S.hoehe < 200 ? 0 : S.hoehe < 500 ? 1 : S.hoehe < 1000 ? 2 : 3, S.rausch > 0, S.finale, !!S.rettung); }
  const e = 1 - Math.exp(-7 * dt); for (const a of ['k', 'fy', 'cx']) F[a] += (Z[a] - (a === 'fy' && S.rettung ? V.H * .17 : 0) - F[a]) * e;
  if (S.tippBis < S.zeit) $('tipp').classList.add('aus'); if (S.bild === 'start') schauSchritt(S.zeit); malen(); if (S.bild === 'menue') menueKarten(S.zeit); if (S.bild === 'spiel' && !kat() && S.joker.zeit > 0 && !S.rettung) Joker.film.nimm(cv, S.zeit); if (S.wunder && S.wunder.art === 'zeit') { c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); Joker.spulen(c, V, Math.min(1, S.wunder.t / S.wunder.dauer), S.zeit); } if (Meme.voll !== $('spiel').classList.contains('meme')) $('spiel').classList.toggle('meme', Meme.voll);
  if (!AUSSEN.includes(S.bild)) { c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); Meme.malen(c, V); }
}

/* =============== Oberfläche =============== */
const HERZEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-4 11 4 0 12 7C20 0 28 11 12 21Z"/></svg>'.repeat(3);
const KOEPFE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4l5 4q4-1.500 8 0l5-4v10q-1 7-9 7t-9-7z"/></svg>'.repeat(3);
/* Alles, was je Spiel anders heißt */
function beschriften() {
  const k = kat(), t = $('titel').querySelector('text'); $('spiel').dataset.spiel = Liste.spiel; $('leben').innerHTML = k ? KOEPFE : HERZEN; const mg = golf(), ma = alarm(); $('unterzeile').hidden = !ma; setze(t, ma ? 'Mäusealarm' : mg ? 'Minigolf' : k ? 'Katzapult' : 'Katzenturm'); t.setAttribute('textLength', ma ? 350 : mg ? 268 : k ? 318 : 352); $('titel').firstElementChild.setAttribute('aria-label', ma ? 'Mäusealarm, Tower Defense' : mg ? 'Minigolf' : k ? 'Das Katzapult' : 'Der Katzenturm'); $('bahnknopf').hidden = !mg;
  $('regel').textContent = ma ? 'Mäuse wollen an den Futternapf. Stell deine Katzen an den Weg und rüste sie auf. Wie viele Wellen hältst du durch?' : mg ? 'Zieh nach hinten, stoß den Ball ins Loch. Je weniger Schläge, desto mehr Punkte. Jede Bahn hat ihre eigene Bestenliste.' : k ? 'Drei Katzen, drei Schüsse. Zieh sie nach hinten, lass los und pups sie weiter. Die Meter zählen zusammen.' : MAUS ? 'Ein Klick oder die Leertaste lässt die Katze am Kran fallen. Dreimal daneben oder Turm gekippt: Schluss.' : 'Tippe, und die Katze am Kran fällt. Dreimal daneben oder Turm gekippt: Schluss.';
  $('leer').textContent = ma ? 'Noch ist hier niemand. Die erste überstandene Welle ist automatisch der Rekord.' : mg ? 'Noch ist hier niemand. Die erste geschaffte Bahn ist automatisch der Rekord.' : k ? 'Noch ist hier niemand. Der erste Flug ist automatisch der Rekord.' : 'Noch ist hier niemand. Der erste Turm ist automatisch der Rekord.'; $('auftrag').hidden = true; setze($('listentitel'), ma ? 'Mäusealarm' : mg ? 'Minigolf' : k ? 'Katzapult' : 'Katzenturm');
}
const setze = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function kopf() {
  Joker.vorrat(S.joker, S.sticks);
  setze($('hoehe').firstElementChild, meter(S.hoehe)); setze($('hoehe').lastElementChild, kat() ? S.anzahl > 2 ? '3 Flüge' : `Flug ${S.anzahl + 1} von 3` : katzen(S.anzahl)); if (kat()) S.leben = 3 - S.anzahl;
  [...$('leben').children].forEach((h, i) => h.classList.toggle('weg', i >= S.leben)); $('leben').setAttribute('aria-label', kat() ? `Noch ${S.leben} Katzen` : `${Math.max(0, S.leben)} Leben`);
  const s = spitze(), [oben, unten] = $('rekord').children;
  if (S.rekord) { setze(oben, 'Neuer Rekord: ' + S.name); setze(unten, meter(S.hoehe)); } else if (s) { setze(oben, (Liste.zustand === 'weg' ? 'Bestwert: ' : 'Rekord: ') + s.name); setze(unten, meter(s.cm)); } else { setze(oben, 'Rekord'); setze(unten, { laedt: '…', live: 'noch frei', weg: '–' }[Liste.zustand]); }
}
const seit = am => { if (!am) return 'Auf dem Thron'; const tag = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5), n = tag(Date.now()) - tag(am); return n < 1 ? 'Seit heute auf dem Thron' : n === 1 ? 'Seit gestern auf dem Thron' : `Seit ${n} Tagen auf dem Thron`; };
function anzeigen() {      // alles, was von Bestenliste und Namen abhängt
  const s = spitze(), k = Liste.koenig(), z = Liste.zeilen(), n = Liste.sauber($('name').value), ich = n ? Liste.schluessel(n) : '', live = Liste.zustand === 'live';
  setze($('s1'), k ? alarm() ? 'Die meisten Wellen überstanden' : golf() ? 'Auf den meisten Bahnen vorn' : live ? seit(k.am) : 'Bestwert auf diesem Gerät' : ''); if (!$('s2').classList.contains('flacker')) namensschild(k ? k.name : { laedt: 'Rekord wird geladen …', live: 'Der Thron ist frei', weg: 'Rekord gerade nicht abrufbar' }[Liste.zustand]); setze($('s2b'), k ? meter(k.cm) : ''); $('schild').classList.toggle('gala', !!k);
  setze($('s3'), k && alarm() ? live ? seit(k.am) : '' : !k && live && alarm() ? 'Die erste Wache regiert.' : k && golf() ? `${Liste.gespielt(k.id)} von ${BAHNEN.length} Bahnen geschafft` : k ? live ? k.abgewehrt ? `${k.abgewehrt} ${k.abgewehrt === 1 ? 'Angriff' : 'Angriffe'} abgewehrt` : 'Noch kein Angriff abgewehrt' : '' : live ? golf() ? 'Die erste Bahn regiert.' : kat() ? 'Der erste Flug regiert.' : 'Der erste Turm regiert.' : '');
  $('spruch').hidden = !(k && k.spruch); setze($('spruch'), k && k.spruch ? `„${k.spruch}“` : '');
  setze($('frage'), !k ? 'Wer spielt?' : k.id === ich ? alarm() ? 'Dein Thron! Noch mehr Wellen?' : golf() ? 'Dein Thron! Noch mehr Bahnen?' : 'Dein Thron! Noch höher?' : `Wer stürzt ${k.name} vom Thron?`); setze($('los'), k && k.id !== ich ? 'Angreifen' : 'Los geht’s');
  const best = n && Liste.bestwert(n); if (n || !$('namehinweis').dataset.fehlt) { $('namehinweis').textContent = best ? `${golf() ? `${n} ist auf ${best === 1 ? 'einer Bahn' : meter(best)} vorn.` : `Bestwert von ${n}: ${meter(best)}.`}${k && k.id !== ich && k.cm >= best && !(alarm() && k.cm - best < 100) ? ` Es fehlen ${meter(k.cm - best + 1)}.` : ''}` : ''; delete $('namehinweis').dataset.fehlt; }
  albumText(); $('regel').hidden = !!Liste.merk.namen.length;      // wer schon gespielt hat, kennt die Regeln
  S.ich = S.bild === 'start' ? Liste.schluessel(n || Liste.merk.name || '') : ''; if (S.bild === 'start') { hofstaat(); if (live) thronwache(k); }
  if (S.bild === 'menue') menueFuellen(); const namen = Liste.merk.namen; $('namen').hidden = namen.length < 2; $('namen').replaceChildren(...(namen.length < 2 ? [] : namen).map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.setAttribute('aria-pressed', x === n); b.onclick = () => { $('name').value = x; anzeigen(); }; return b; }));
  $('stand').textContent = { laedt: 'Wird geladen …', live: Liste.TEST && kat() ? 'Probefassung: Die meisten Werte hier sind nur Beispiele.' : Liste.darf === false ? 'Live für alle. Eintragen können sich nur eingeladene Mitspieler.' : 'Live für alle, die das Spiel öffnen.', weg: 'Die gemeinsame Liste ist gerade nicht erreichbar. Bis dahin zählt nur dieses Gerät.' }[Liste.zustand];
  $('leer').hidden = !!z.length || Liste.zustand === 'laedt'; $('ehrung').hidden = !k; if (k) { setze($('ehrname'), `Es lebe ${k.name}!`); setze($('ehrwert'), `${meter(k.cm)}${golf() || alarm() ? '' : kat() ? ' weit' : ' hoch'}, Outfits im Wert von ${Konto.wert(k.id).toLocaleString('de-DE')} Katzensticks`); if (!$('liste').hidden) Laden.standbild($('ehrbild'), k.id, true); } reihen($('rangliste'), z.slice(0, 50).map((e, i) => [i, e]), true); $('ordnen').hidden = !Liste.darfOrdnen || !z.length; if (!Liste.darfOrdnen || !z.length) ordnen = false;
  $('ordnen').textContent = ordnen ? 'Fertig' : 'Einträge löschen'; if (S.bild === 'ende') auszug(); if (S.bild === 'spiel') kopf(); if (S.bild === 'golf') Golf.auffrischen(); if (S.bild === 'alarm') Alarm.auffrischen();
}
/* Merkt sich, ob jemand von diesem Gerät auf dem Thron saß, und meldet den Sturz genau einmal */
let gestuerzt = null;
function thronwache(k) {
  const m = Liste.merk, e = Liste.eigen, war = e.thron, hier = k && m.namen.some(n => Liste.schluessel(n) === k.id);
  if (war && war.id && k && k.id !== war.id && !hier && (golf() || k.cm > war.cm) && $('sturz').hidden) {
    gestuerzt = war; const mehrere = m.namen.length > 1; $('sturztext').textContent = `${k.name} hat ${mehrere ? war.name : 'dich'} vom ${alarm() ? 'Mäusealarm' : golf() ? 'Minigolf' : kat() ? 'Katzapult' : 'Katzenturm'}-Thron gestoßen!`; $('sturzhoehe').textContent = golf() ? `${meter(k.cm)} gegen ${meter(Liste.bestwert(war.name))}` : `${meter(k.cm)} statt ${meter(war.cm)}`; $('sturz').hidden = false; $('zurueck').focus({ preventScroll: true });
  }
  const neu = hier ? { id: k.id, name: k.name, cm: k.cm } : ''; if (JSON.stringify(neu) !== JSON.stringify(war)) { e.thron = neu; Liste.sichern(); }
}
let ordnen = false, sicher = '';
function reihen(ol, paare, voll) {
  const ich = Liste.schluessel(S.name || $('name').value);
  ol.replaceChildren(...paare.map(([i, e]) => {
    const li = document.createElement('li'), [p, w, h] = ['platz', 'wer', 'wie'].map(k => { const s = document.createElement('span'); s.className = k; li.append(s); return s; }); p.textContent = i + 1; w.textContent = e.name; if (voll) { const t = document.createElement('small'); t.textContent = titel(e.cm); w.append(t); } h.textContent = meter(e.cm); if (e.id === ich) li.className = 'ich'; if (voll && i && Konto.wert(e.id)) { const v = document.createElement('canvas'); v.className = 'trio'; w.append(v); requestAnimationFrame(() => Laden.standbild(v, e.id, false)); }
    if (voll && ordnen) { const b = document.createElement('button'); b.type = 'button'; b.textContent = sicher === e.id ? 'Wirklich?' : 'Löschen'; b.setAttribute('aria-label', `${e.name} löschen`); b.onclick = () => { if (sicher !== e.id) { sicher = e.id; anzeigen(); return; } sicher = ''; b.disabled = true; Liste.loeschen(e.id).catch(() => { $('stand').textContent = 'Löschen hat nicht geklappt. Versuch es gleich noch einmal.'; }); }; li.append(b); }
    return li;
  }));
}
function auszug() { const z = Liste.zeilen(), ich = z.findIndex(e => e.id === Liste.schluessel(S.name)), eng = V.H < 700 || !$('spruchform').hidden ? 3 : 5, p = z.slice(0, eng).map((e, i) => [i, e]); if (ich >= eng) p.splice(eng - 1, 1, [ich, z[ich]]); reihen($('auszug'), p, false); }

/* Endstand rattert hoch, dann knallt der Rang auf den Tisch */
function zaehlen(cm, geknackt) {
  const h = $('endhoehe'), r = $('rang'), t0 = performance.now(), d = RUHIG.matches ? 1 : Math.min(1500, 500 + cm * .8), TL = kat() ? Katapult.TITEL : TITEL, i = TL.length - 1 - TL.findIndex(t => cm >= t[0]); let v = -1; r.classList.remove('da'); r.textContent = titel(cm); Musik.leise(true);
  const f = () => { if (S.bild !== 'ende') return; const q = Math.min(1, (performance.now() - t0) / d), z = Math.round(cm * (1 - (1 - q) ** 3)); h.textContent = meter(z); const st = Math.floor(q * 22); if (st !== v) { v = st; if (cm) Ton.tick(1 + q * .6); } if (q < 1) return requestAnimationFrame(f);
    h.classList.remove('bumm'); void h.offsetWidth; h.classList.add('bumm'); if (!cm) return; Ton.knall(); r.classList.add('da'); if (geknackt) { konfetti(); Gaeste.rakete(V, 8); Stimme.sag('ansager', Stimme.name(S.name) ? 'neuerkoenig' : 'rekord', () => { const n = Stimme.name(S.name), dann = () => { if (S.bild === 'ende' && !$('endthron').hidden && $('laden').hidden) Konto.wert(Liste.schluessel(S.name)) ? Stimme.sag('avi', 'schick') : Stimme.sag('kaya', 'nackt'); }; if (n && S.bild === 'ende') Stimme.sag('ansager', n, dann); else dann(); }); } else { if (cm >= (kat() ? 3000 : 500)) konfetti(); Stimme.ruf((kat() ? 'f_r' : 'r') + i, true); } };
  h.textContent = meter(0); requestAnimationFrame(f);
}
function ende() {
  const flug = kat(), mind = flug ? 1000 : 100, cm = Math.round(S.hoehe), vorherErster = spitze(), alt = Liste.bestwert(S.name), ich = Liste.schluessel(S.name); $('tipp').classList.add('aus');
  const koenig = Liste.koenig(), geknackt = cm > 0 && (!vorherErster || cm > vorherErster.cm); $('noch').hidden = true; $('spruchform').hidden = true; S.stoer = null; S.rausch = 0; S.sab = S.ufo = S.maus = null; Gaeste.neu();
  zaehlen(cm, geknackt); $('endzahlen').textContent = flug ? `${S.name}, ${titel(cm)}` : `${S.name}, ${titel(cm)}: ${katzen(S.anzahl)}${S.genau ? `, ${S.genau}-mal genau getroffen` : ''}`; $('auftrag').hidden = !flug; if (flug) $('auftrag').textContent = Katapult.ziel();
  const v = (flug ? Katapult.VERGLEICH : VERGLEICH).filter(x => x[0] <= cm).pop(), hoch = v ? flug ? `Weiter, als ${v[1]}. ` : `Höher als ${v[1]}. ` : '';
  let u; if (geknackt) { u = vorherErster && vorherErster.id !== ich ? `Neuer Rekord! ${vorherErster.name} ist gestürzt, der Thron gehört dir. ` : `Neuer Rekord! ${hoch}`; if (!S.rekord) { Ton.rekord(); konfetti(); } }
  else if (vorherErster) { const f = Math.max(1, vorherErster.cm - cm); u = vorherErster.id === ich ? `${hoch}Dein eigener Rekord liegt ${meter(f)} ${flug ? 'weiter' : 'höher'}.` : `${hoch}Auf ${vorherErster.name} fehlen dir noch ${meter(f)}.`; if (cm > alt && alt) u = `Neuer eigener Bestwert! Auf ${vorherErster.name} fehlen noch ${meter(f)}.`; } else u = flug ? 'Das geht weiter. Gleich nochmal?' : 'Das geht höher. Gleich nochmal?';
  if (Liste.zustand === 'weg' && u.startsWith('Neuer Rekord')) u = `Neuer Bestwert auf diesem Gerät! ${hoch}`;
  if (Liste.darf === false && u.startsWith('Neuer Rekord')) u = `Damit hättest du den Rekord geknackt! ${hoch}`;
  if (koenig && koenig.id !== ich && !geknackt && S.anzahl > 0 && Liste.zustand === 'live') { Liste.angriff(koenig); const n = koenig.abgewehrt + 1; u += ` Damit hat ${koenig.name} ${n === 1 ? 'den ersten Angriff' : n + ' Angriffe'} abgewehrt.`; }
  if (geknackt && !S.krone && (flug || S.turm.length + S.boden.length)) S.krone = { t: 0, x: F.kx, y: 130, sx: F.kx, sy: 130, dreh: 0, s: .5 };
  const fuerHoehe = Math.floor(cm / (flug ? 120 : 50)), fuerRekord = geknackt && cm >= mind ? 25 : 0, alle = S.sticks + fuerHoehe + fuerRekord; if (alle) Konto.plus(S.name, alle); $('ausbeute').hidden = false; $('ausbeute1').innerHTML = Laden.STICK; $('ausbeute1').append(`+${alle.toLocaleString('de-DE')} Katzensticks`); $('ausbeute2').textContent = !Liste.merk.ladenErklaert ? `${Konto.stand(S.name).toLocaleString('de-DE')} Sticks sind unter „${S.name}“ gespeichert. Kleide damit deine Katzen ein!` : `Du hast jetzt ${Konto.stand(S.name).toLocaleString('de-DE')}.${geknackt && cm >= mind ? ' Mach was aus den dreien!' : ''}`; $('zumladen2').textContent = geknackt && cm >= mind ? 'Einkleiden' : 'Zum Laden'; $('zumladen2').dataset.r = geknackt && cm >= mind ? 'thron' : '';
  $('urteil').textContent = u.trim(); $('gespeichert').textContent = ''; bild('ende'); albumText(); auszug(); const ehre = geknackt && cm >= mind; $('endthron').hidden = !ehre; $('auszug').hidden = ehre; if (ehre) { setze($('endname'), `Es lebe ${S.name}!`); Laden.standbild($('endbild'), ich, true); } einstellen();
  if (cm > 0) { $('gespeichert').textContent = 'Wird gespeichert …'; Liste.speichern({ name: S.name, cm, katzen: flug ? Math.max(3, Math.ceil(cm / 100)) : S.anzahl, genau: S.genau, am: Date.now() }).then(a => { $('gespeichert').textContent = { geteilt: flug ? 'Eingetragen. Alle Mitspieler sehen deinen Flug.' : 'Eingetragen. Alle Mitspieler sehen deinen Turm.', schonda: `Dein Bestwert bleibt bei ${meter(Math.max(alt, cm))}.`, nurlesen: 'Das zählt nur auf diesem Gerät: Eintragen können sich eingeladene Mitspieler.', lokal: 'Gespeichert auf diesem Gerät. Die gemeinsame Liste ist hier nicht erreichbar.', fehler: 'Gerade keine Verbindung zur Liste. Dein Ergebnis wird beim nächsten Öffnen nachgetragen.' }[a]; if (a === 'geteilt' && geknackt && S.bild === 'ende') { const t = spitze(); if (t && t.id === ich) { Liste.eigen.thron = { id: t.id, name: t.name, cm: t.cm }; Liste.sichern(); $('spruchfeld').value = ''; $('spruchform').hidden = false; $('spruchform').dataset.cm = t.cm; } } anzeigen(); }); }
  const spiel_ = Liste.spiel, stand_ = cm / 100; $('endmeinung').replaceChildren(...(cm > 0 && !ehre ? [Meinung.einmal(spiel_, stand_)] : [])); document.querySelectorAll('[data-meinung]').forEach(b => { b.dataset.stand = stand_; });
  $('nochmal').focus({ preventScroll: true });
}
function anmelden(e) {
  if (e) e.preventDefault(); const n = Liste.sauber($('name').value); Ton.wach(); Stimme.laden();
  if (!n) { $('namehinweis').textContent = 'Erst dein Name, dann die Katzen: So steht er später beim Rekord.'; $('namehinweis').dataset.fehlt = 1; $('name').focus(); return; }
  S.name = Liste.merk.name = n; S.ich = ''; Liste.merk.namen = [n, ...Liste.merk.namen.filter(x => Liste.schluessel(x) !== Liste.schluessel(n))].slice(0, 5); Liste.sichern(); $('name').blur(); losgehts();
}
function pausieren(an) { if (an && S.bild !== 'spiel') return; if (an) { Meme.weg(); if (S.rettung || Joker.fragt) Joker.weg(null); } Musik.leise(an); S.pause = an; $('pause').hidden = !an; if (an) $('weiter').focus({ preventScroll: true }); }
const listeZeigen = an => { $('liste').hidden = !an; if (an) { ordnen = false; sicher = ''; anzeigen(); $('listezu').focus({ preventScroll: true }); } };

$('anmelden').addEventListener('submit', anmelden); $('name').addEventListener('input', anzeigen);
$('spruchform').addEventListener('submit', async e => {
  e.preventDefault(); const t = Liste.sauber($('spruchfeld').value, 60), f = $('spruchform'); if (!t) { $('spruchfeld').focus(); return; } $('spruchfeld').blur(); f.hidden = true; auszug();
  $('gespeichert').textContent = await Liste.spruch(S.name, Number(f.dataset.cm), t) ? `Dein Spruch hängt am Thron: „${t}“` : 'Der Spruch kam gerade nicht an. Der Rekord zählt trotzdem.';
});
$('spaeter').onclick = () => { $('sturz').hidden = true; };
$('zurueck').onclick = () => { $('sturz').hidden = true; if (gestuerzt) $('name').value = gestuerzt.name; anmelden(); };
$('nochmal').onclick = () => { Ton.wach(); Stimme.laden(); losgehts(); }; $('wechsel').onclick = () => { S.name = ''; startbild(); $('name').value = ''; anzeigen(); $('name').focus(); };
$('schild').onclick = () => { if (V.W < 980) listeZeigen(true); }; document.querySelectorAll('[data-liste]').forEach(b => { b.onclick = () => listeZeigen(true); }); $('listezu').onclick = () => listeZeigen(false);
const zumLaden = (n, f0, r) => { const lief = Musik.laeuft && S.bild !== 'menue', f = (...a) => { if (lief) { Musik.an(1); Musik.leise(true); } f0(...a); }; Ton.wach(); if (!n) { $('namehinweis').textContent = 'Erst dein Name: Die Katzensticks gehören zu ihm.'; $('namehinweis').dataset.fehlt = 1; $('name').focus(); return; } if (!Liste.merk.namen.some(x => Liste.schluessel(x) === Liste.schluessel(n))) { Liste.merk.namen = [n, ...Liste.merk.namen].slice(0, 5); } Liste.merk.name = n; Liste.sichern(); $('name').blur(); Laden.auf(n, f, r); };
/* Ins Hauptmenü geht es von überall. Mitten in der Runde wird vorher abgerechnet, damit Höhe und Sticks zählen */
const insMenue = Golf.menue = () => { Ton.klick(); if (S.bild === 'spiel' && S.hoehe > 0) { S.pause = false; S.plan = []; S.art = S.fall = null; S.bild = 'ruhe'; ende(); Stimme.still(); } startbild(); menueZeigen(); };
for (const k of ['', 1, 2, 3]) $('zurmenue' + k).onclick = insMenue;
$('zumladen').onclick = () => zumLaden(Liste.sauber($('name').value) || Liste.merk.name, anzeigen);
$('schau').onclick = () => { const n = Liste.sauber($('name').value) || Liste.merk.name, z = schauplan[schauNr]; zumLaden(n, anzeigen, z && z[0] || 'thron'); };
document.querySelectorAll('[data-meinung]').forEach(b => { b.onclick = () => { Ton.klick(); Meinung.auf(Liste.spiel, S.bild === 'ende' ? Number(b.dataset.stand) || 0 : 0); }; });
$('zumladen2').onclick = () => zumLaden(S.name, () => { $('ausbeute2').textContent = `Du hast jetzt ${Konto.stand(S.name).toLocaleString('de-DE')}.`; if (!$('endthron').hidden) Laden.standbild($('endbild'), Liste.schluessel(S.name), true); }, $('zumladen2').dataset.r);
$('ordnen').onclick = () => { ordnen = !ordnen; sicher = ''; anzeigen(); };
/* Fragezeichen: Regeln nachlesen. Mitten im Flug wartet danach die Pause, sonst geht es gleich weiter. */
const nachlesen = () => { Ton.klick(); const lief = !S.pause, mitten = kat() ? !Katapult.ruhig : !!S.fall; if (S.halt || Meme.voll) return; pausieren(true); Regeln.zeig({ fertig: () => { if (lief && !mitten && S.bild === 'spiel') pausieren(false); else $('weiter').focus({ preventScroll: true }); } }); };
$('frageknopf').onclick = $('regelpause').onclick = nachlesen; $('startfrage').onclick = () => { Ton.wach(); Ton.klick(); Regeln.zeig(); }; $('menuefrage').onclick = () => { Ton.wach(); Ton.klick(); Regeln.zeig({ spiel: 'katapult', wahl: true }); };
$('pauseknopf').onclick = () => pausieren(true); $('weiter').onclick = () => pausieren(false); $('aufhoeren').onclick = () => { S.pause = false; $('pause').hidden = true; if (S.hoehe > 0) { S.plan = []; S.art = S.fall = null; S.bild = 'ruhe'; ende(); } else startbild(); };
const tonStellen = () => { const an = Liste.merk.laut; Ton.an = an; $('tonknopf').setAttribute('aria-pressed', an); $('tonmenue').setAttribute('aria-pressed', an); $('tonmenue').setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten'); $('tonknopf').setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten'); $('tonpause').textContent = an ? 'Ton ausschalten' : 'Ton einschalten'; };
$('tonmenue').onclick = $('tonknopf').onclick = $('tonpause').onclick = () => { Liste.merk.laut = !Liste.merk.laut; Liste.sichern(); tonStellen(); Ton.klick(); if (Ton.an && S.bild === 'spiel') { Musik.an(0); Musik.leise(S.pause); } else if (Ton.an && S.bild === 'menue') { Ton.wach(); menuemusik(); } };
const whatsapp = Alarm.teilen = Golf.teilen = (t, bahn = '') => { const l = document.createElement('a'); l.href = 'https://wa.me/?text=' + encodeURIComponent(`${t} ${location.origin + location.pathname}${kat() ? '#katapult' : golf() ? '#minigolf' + bahn : alarm() ? '#maeusealarm' : ''}`); l.target = '_blank'; l.rel = 'noopener'; l.click(); };
$('einladen').onclick = () => { const s = spitze(); whatsapp(alarm() ? s ? `${s.name} hat im Mäusealarm ${meter(s.cm)} überstanden. Hältst du länger durch?` : 'Mäusealarm! Tower Defense mit Avi, Kaya und Maja. Wie viele Wellen hältst du durch?' : golf() ? s ? `${s.name} führt beim Katzen-Minigolf mit ${meter(s.cm)}. Holst du mehr Hole-in-Ones?` : 'Minigolf mit Avi, Kaya und Maja. Wer schafft die meisten Hole-in-Ones?' : kat() ? s ? `${s.name} hat Avi, Kaya und Maja ${meter(s.cm)} weit geschossen. Schaffst du mehr?` : 'Schieß Avi, Kaya und Maja mit dem Katzapult durch die Gegend. Wie weit kommst du?' : s ? `${s.name} sitzt mit ${meter(s.cm)} auf dem Katzenthron. Stürzt du ${s.name}?` : 'Staple Avi, Kaya und Maja beim Katzenturm. Wie hoch kommst du?'); };
$('fordern').onclick = () => { const s = spitze(); whatsapp(s && s.id === Liste.schluessel(S.name) ? `Ich sitze mit ${meter(s.cm)} auf dem Katzenthron. Trau dich!` : kat() ? `Meine Katzen sind ${meter(Math.round(S.hoehe))} weit geflogen. Schaffst du mehr?` : `Mein Katzenturm ist ${meter(Math.round(S.hoehe))} hoch, mit ${katzen(S.anzahl)}. Schaffst du mehr?`); };
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (document.activeElement === $('name')) $('name').blur(); loslassen(e); if (kat() && S.bild === 'spiel') try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } });
for (const [n, f] of [['pointermove', 'bewegt'], ['pointerup', 'los'], ['pointercancel', 'los']]) cv.addEventListener(n, e => { if (kat() && S.bild === 'spiel' && !S.pause && !S.halt) Katapult[f](e); });
addEventListener('keyup', e => { if (kat() && S.bild === 'spiel' && [' ', 'Enter', 'ArrowDown'].includes(e.key)) Katapult.taste(false); });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (['golf', 'alarm'].includes(S.bild) && !Regeln.offen && !Laden.offen) return;
  if (Regeln.offen) { if (e.key === 'Escape') Regeln.schliessen(); return; }
  if (Laden.offen) { if (e.key === 'Escape') Laden.zu(); return; }
  if (e.key === 'Escape') { if (!$('liste').hidden) listeZeigen(false); else pausieren(!S.pause); return; }
  if (e.target.closest && e.target.closest('input,button,a')) { if (!(S.bild === 'spiel' && !S.pause && e.target.closest('button'))) return; }
  if (kat() && S.bild === 'spiel' && ['k', 'K', 'ArrowUp'].includes(e.key)) { e.preventDefault(); if (!e.repeat && !S.pause && !Station.offen) Katapult.karacho(); return; }
  if ([' ', 'Enter', 'ArrowDown'].includes(e.key)) { e.preventDefault(); if (!e.repeat) loslassen(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausieren(true); Stimme.still(); if (Ton.ac) Ton.ac.suspend().catch(() => {}); } else { if (Ton.ac && Ton.an) Ton.ac.resume().catch(() => {}); auffrischen(); } });
new ResizeObserver(messen).observe($('spiel')); const blattwaechter = new ResizeObserver(einstellen); for (const id of ['start', 'ende', 'schild']) blattwaechter.observe($(id));

/* =============== Menü: beide Spiele mit ihren Rekordhaltern =============== */
function spielWaehlen(sp) { $('menue').classList.remove('vorhang'); Liste.spiel = sp; history.replaceState(null, '', location.pathname + location.search + (sp === 'katapult' ? '#katapult' : sp === 'golf' ? '#minigolf' : sp === 'alarm' ? '#maeusealarm' : '')); startbild(); if (sp === 'katapult') Musik.laden('flug'); if (sp === 'golf') Musik.laden('golf'); if (sp === 'alarm') Musik.laden('alarm'); }
/* Beim allerersten Mal ist der Vorhang zu: Erst nach einem Tippen darf der Browser Musik machen */
const menuemusik = () => { Musik.waehle('menue'); if (Ton.ac && Ton.an) Musik.an(3); };
function menueZeigen() { S.hof = null; bild('menue'); menuemusik(); history.replaceState(null, '', location.pathname + location.search); menueFuellen(); }
function menueFuellen() {
  for (const b of document.querySelectorAll('#menue .karte')) { if (b.dataset.sp === 'alarm') setze(b.querySelector('.kspiel'), Alarm.wartet ? `Weiter: Welle ${Alarm.wartet}` : 'Spielen'); const sp = b.dataset.sp, k = Liste.koenig(sp), ich = Liste.merk.namen.some(n => Liste.schluessel(n) === (k && k.id)); setze(b.querySelector('.kname'), k ? k.name : { laedt: '…', live: 'Noch frei', weg: 'Nicht abrufbar' }[Liste.zustand]); setze(b.querySelector('.kwert'), k ? sp === 'alarm' ? Alarm.punkte(Math.floor(k.cm / 100)) : sp === 'golf' ? Golf.punkte(k.cm) : sp === 'katapult' ? Katapult.zeigM(k.cm / 10) : (k.cm / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' m' : ''); setze(b.querySelector('.kwas'), sp === 'golf' ? k ? 'Auf den meisten Bahnen vorn' : 'Bester Spieler' : sp === 'alarm' ? k ? 'Die meisten Wellen' : 'Rekord' : k && ich ? 'Dein Rekord' : 'Rekord'); b.classList.toggle('dein', !!ich); }
}
$('antippen').onclick = () => { Ton.wach(); Stimme.laden(); $('menue').classList.remove('vorhang'); Ton.tusch(); S.blitz = .8; konfetti(); menuemusik(); for (const [a, s] of [['avi', .1], ['kaya', .35], ['maja', .6]]) Ton.miau(a, 'kurz', s, .8); };
for (const b of [$('albumknopf'), $('albumknopf2')]) b.onclick = () => { Ton.wach(); Ton.klick(); Album.zeigen(S.name || Liste.sauber($('name').value) || Liste.merk.name); };
const albumText = () => { const n = S.name || Liste.sauber($('name').value) || Liste.merk.name; for (const b of [$('albumknopf'), $('albumknopf2')]) { b.hidden = !kat(); b.textContent = `Album ${Album.hat(n).length}/${Album.IDS.length}`; } };
document.querySelectorAll('#menue .karte').forEach(b => { b.onclick = () => { Ton.wach(); Ton.held(); spielWaehlen(b.dataset.sp); }; });
$('bahnknopf').onclick = () => { const n = Liste.sauber($('name').value); Ton.wach(); if (!n) { $('namehinweis').textContent = 'Erst dein Name: Freigeschaltete Bahnen gehören zu ihm.'; $('namehinweis').dataset.fehlt = 1; $('name').focus(); return; } S.name = Liste.merk.name = n; S.ich = ''; Liste.merk.namen = [n, ...Liste.merk.namen.filter(x => Liste.schluessel(x) !== Liste.schluessel(n))].slice(0, 5); Liste.sichern(); $('name').blur(); golfen(true); };
$('menueladen').onclick = () => { const n = Liste.merk.name; if (!n) { spielWaehlen('turm'); zumLaden('', anzeigen); return; } zumLaden(n, () => { menueFuellen(); menuemusik(); }); };
function menueHinten(T) { const kb = Math.max(1.5, Katapult.grund()); Welten.malen(c, { W: V.W, H: V.H, k: kb, kb, cx: V.W / 2, fy: V.H * .82, kx: RUHIG.matches ? 60 : 60 + (T * 26) % 5600, kam: 0, T: RUHIG.matches ? 0 : T, m: RUHIG.matches ? 3 : (60 + (T * 26) % 5600) / 20, puls: Musik.puls }, '');
  /* Vorhang: die drei hüpfen auf der Wiese, bis jemand tippt */
  if ($('menue').classList.contains('vorhang')) { const k = Math.min(V.W / 158, V.H / 190), alt = [F.k, F.cx, F.fy, F.kam, F.kx]; Object.assign(F, { k, cx: V.W / 2, fy: V.H * .66, kam: 0, kx: 0 }); for (const [a, x, h, d] of [['kaya', -47, 0, 0], ['avi', 44, 0, 1.100], ['maja', 1, 0, 2.200]]) { const q = RUHIG.matches ? 0 : Math.abs(Math.sin(T * 3.600 + d)); c.fillStyle = `rgba(13,43,51,${.26 - q * .14})`; c.beginPath(); c.ellipse(X(x), Y(-2), 23 * k * (1 - q * .3), 5 * k, 0, 0, 7); c.fill(); sticker(a, q > .8 ? 'gross' : 'base', X(x), Y(q * (a === 'maja' ? 34 : 20)), { id: Liste.schluessel(Liste.merk.name || ''), flip: a === 'maja', saat: d, sy: 1 + (q - .5) * .08, sx: 1 - (q - .5) * .05, f: a === 'maja' ? 1.150 : 1 }); } [F.k, F.cx, F.fy, F.kam, F.kx] = alt; }
}
/* Bühnenbilder der beiden Karten: links wächst der Turm, rechts fliegt eine */
let kartenAb = 0;
function menueKarten(T) {
  if (performance.now() - kartenAb < 33) return; kartenAb = performance.now(); for (const v of document.querySelectorAll('#menue canvas')) {
    const d = Math.min(window.devicePixelRatio || 1, 2), W = v.clientWidth, H = v.clientHeight; if (!W || H < 2 || !BILD.maja) continue; if (v.width !== Math.round(W * d) || v.height !== Math.round(H * d)) { v.width = Math.round(W * d); v.height = Math.round(H * d); } const g = v.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const k = H / 128, t = RUHIG.matches ? 1.2 : T;
    const katze = (n, x, y, s, dreh = 0, flip = 0) => { const i = BILD[n] && BILD[n].base, m = MASSE[n]; if (!i) return; g.save(); g.translate(x, y - 22 * s); g.rotate(dreh); g.translate(0, 22 * s); g.scale(flip ? -s : s, s); if (n === 'avi' && BILD.schwanz) { const z = MASSE.schwanz; g.drawImage(BILD.schwanz.base, -16.35 - z.ax, -6.8 - z.ay, z.w, z.h); } g.drawImage(i, -m.ax, -m.ay, m.w, m.h); g.restore(); };
    if (v.dataset.sp === 'golf') Golf.menuekarte(g, W, H, t, katze); else if (v.dataset.sp === 'alarm') Alarm.menuekarte(g, W, H, t, katze);
    else if (v.dataset.sp === 'turm') {
      const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#1f9296'); f.addColorStop(1, '#9fe0d4'); g.fillStyle = f; g.fillRect(0, 0, W, H); Welten.wolke(g, W * .13 + t * 3 % 30, H * .26, 13 * k, '#fff', .8); Welten.wolke(g, W * .86 - t * 2 % 24, H * .5, 16 * k, '#fff', .8); g.fillStyle = '#4fae4e'; g.fillRect(0, H - 9 * k, W, 20 * k); g.fillStyle = '#ffcf2b'; g.fillRect(W * .5 - 62 * k, 0, 7 * k, H); g.fillStyle = '#0d2b33'; for (let y = 6; y < 128; y += 9) g.fillRect(W * .5 - 62 * k, y * k, (y % 2 ? 4 : 2.500) * k, 1.200 * k);
      const w = Math.sin(t * 1.400) * 2.400, s = k * .78; let y = H - 7 * k; for (const [n, h, i] of [['kaya', 38, 0], ['avi', 34, 1], ['maja', 18, 2]]) { katze(n, W * .5 + w * i * k, y, s, w * .008 * i, i % 2); y -= h * s; } const q = (t % 2.600) / 2.600, fy = Math.min(y, -44 * s + (y + 44 * s) * (q * 1.700) ** 2); katze('kaya', W * .5 + w * 3 * k, q > .85 ? y : fy, s * .92, 0, 1);
    } else {
      Welten.malen(g, { W, H, k: k * .74, kb: k * .74, cx: W * .2, fy: H - 13 * k, kx: 22, kam: 0, T: t, m: 2, puls: 0 }, ''); const s = k * .62, bx = W * .17, by = H - 13 * k; g.save(); g.translate(bx, by); g.scale(s, s); Welten.mit(g, () => { Welten.st('#5f3d1a', 8, 'M0 0V-26Q0-40 13-64'); Welten.st('#7a5232', 8, 'M0 0V-26Q0-40-13-64'); }); g.restore();
      const q = (t % 2.400) / 2.400, n = ['maja', 'avi', 'kaya'][Math.floor(t / 2.400) % 3], x = bx + q * W * .95, h = Math.sin(Math.min(1, q * 1.080) * Math.PI) * H * .62; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3 * k; g.lineCap = 'round'; g.setLineDash([1, 9 * k]); g.beginPath(); for (let i = 0; i <= 12; i++) { const u = q * i / 12; g.lineTo(bx + u * W * .95, by - 34 * s - Math.sin(Math.min(1, u * 1.080) * Math.PI) * H * .62); } g.stroke(); g.setLineDash([]); katze(n, x, by - 12 * s - h, s * 1.150, q * 5.500, n === 'maja');
    }
  }
}

/* =============== Start =============== */
/* Handys heben die Seite eine Weile auf: Gibt es inzwischen eine neuere Fassung, lädt die Startseite sie von selbst nach */
function auffrischen() {
  const nr = t => Number((String(t).match(/spiel\.js\?v=(\d+)/) || [])[1]) || 0, frei = () => ['start', 'menue'].includes(S.bild) && !Laden.offen && !Regeln.offen && $('liste').hidden && Liste.sauber($('name').value) === (Liste.merk.name || ''); if (!frei()) return;
  fetch(location.pathname, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => { const neu = nr(t), da = nr(document.querySelector('script[src*="spiel.js"]').src); if (da && neu > da && frei() && !location.search.includes('v=' + neu)) location.replace(`${location.pathname}?v=${neu}${location.hash}`); }).catch(() => { /* kein Netz */ });
}
Regeln.binden({ BILD, ruhig: RUHIG.matches });
Katapult.binden({ S, V, F, c, X, Y, cv, MAUS, RUHIG, TINTE, ROT, GELB, REIHE, KOENIG, KRONE, sticker, dick, ding, text, kasten, teil, fell, ring, wort, stick, spaeter, konfetti, sagen, kopf, setze, spitze, hoeher, wappen, nah, schluss, station: katStation, ziel: z => { Z = z; } });
function los() {
  const post = location.hash === '#feedback'; S.name = ''; tonStellen(); $('probe').hidden = !Liste.TEST; Laden.start(); { const m = location.hash.match(/minigolf-(\d+)/); if (m) Golf.einladung = Number(m[1]); } if (/katapult|turm|minigolf|maeusealarm/.test(location.hash)) spielWaehlen(location.hash.includes('katapult') ? 'katapult' : location.hash.includes('maeuse') ? 'alarm' : location.hash.includes('minigolf') ? 'golf' : 'turm'); else { startbild(); menueZeigen(); }
  Liste.start(() => { anzeigen(); Online.zeigen(); }); auffrischen();
  Online.start(() => Laden.offen ? ['laden', 0] : S.bild === 'menue' ? ['menue', 0] : S.bild === 'golf' ? ['golf', Golf.g ? Golf.g.nr : 0] : S.bild === 'alarm' ? ['alarm', Alarm.z ? Alarm.z.w : 0] : [Liste.spiel, kat() || S.bild === 'start' ? 0 : S.hoehe / 100], sp => { Ton.wach(); spielWaehlen(sp); });
  laden().then(() => {
    figR = 0; messen(); ladenKost(); Meme.laden(); Gaeste.laden(); setTimeout(() => { Stimme.laden(); Musik.laden(); }, 1200);
  });
  messen(); requestAnimationFrame(laufen); Meinung.start(); if (post) Meinung.zeigen();
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('400 20px "Lilita One"'), document.fonts.load('800 14px Nunito'), document.fonts.load('400 40px Anton')]).then(messen, () => {});
  if (MAUS && S.bild === 'start' && !$('name').value) $('name').focus();
}
los();
}
