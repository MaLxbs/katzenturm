'use strict';
/* Die Katzen und der Ansager sprechen: fertige Aufnahmen aus stimmen/, künstlich erzeugt (Supertonic 3, MIT).
   Zu jeder Aufnahme einer Katze gehört in stimmen/lippen.js die Mundform je 40 ms, berechnet aus den Lauten des Satzes. */
const Stimme = (() => {
  const roh = new Map(), klang = new Map(); let aus = null, mess = null, daten = null, lauf = 0, danach = null, quelle = null, wer = '', datei = '', bis = 0, offen = 0, breit = .5, nicken = 0, blind = 0, beginn = 0, zuletzt = 0, mundbild = { o: 0, b: .5, n: 0 };
  const KERN = 'was1 was2 gegen stapelt schwerkraft herausforderer k1 k2 k3 k4 k6 m5 m10 ruediger1 ruediger2 erlauben erlauben_strunz bruder1_avi bruder1_kaya bruder2_avi bruder2_kaya kante2_avi kante2_kaya los_avi los_kaya los_maja losmit2 moment panik1 panik2 panik3 raus1 raus2 kran1 kran2 komisch1 komisch2 komisch3 frage spiel richtig falsch boost waehle joker supermaja panzertape gerettet retten1 retten2 tape_avi tape_kaya tape_maja sabotage noe haeh'.split(' ');
  const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const holen = n => { if (!roh.has(n)) roh.set(n, fetch(`stimmen/${n}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { roh.delete(n); return null; })); return roh.get(n); };
  async function bereit(n) {
    if (klang.has(n)) return klang.get(n); const ac = Ton.ac; if (!ac) return null; const b = await holen(n); if (!b) return null; if (klang.has(n)) return klang.get(n);
    return new Promise(ok => { const f = k => { klang.set(n, k); ok(k); }; try { const p = ac.decodeAudioData(b.slice(0), f, () => ok(null)); if (p && p.then) p.then(f, () => ok(null)); } catch { ok(null); } });
  }
  function bus() { const ac = Ton.ac; if (aus || !ac) return; aus = ac.createGain(); aus.gain.value = 1.55; mess = ac.createAnalyser(); mess.fftSize = 512; daten = new Uint8Array(512); aus.connect(mess); mess.connect(Ton.ziel || ac.destination); }
  /* Wer unterbrochen wird, gilt als fertig, sonst wartet ein Meme ewig auf das letzte Wort */
  const still = () => { lauf++; const f = danach; danach = null; if (f) setTimeout(f, 0); if (quelle) { try { quelle.onended = null; quelle.stop(); } catch { /* schon zu Ende */ } } quelle = null; wer = ''; };
  /* Spielt eine Aufnahme; fertig() kommt nach dem letzten Wort. Ohne Ton oder Datei läuft nur die Zeit. */
  function sag(k, n, fertig = () => {}) {
    still(); const id = lauf; let los = false; wer = k; datei = n; beginn = 0; blind = 0; danach = fertig; const ende = () => { if (id !== lauf) return; quelle = null; wer = ''; danach = null; fertig(); };
    const stumm = s => { if (los || id !== lauf) return; los = true; blind = 1; beginn = performance.now(); bis = beginn + s * 1000; setTimeout(ende, s * 1000); };
    if (!Ton.an || !Ton.wach()) { const b = klang.get(n); stumm(b ? b.duration : 1.3); return; }
    bus(); bereit(n).then(b => {
      if (los || id !== lauf) return; if (!b) return stumm(1.2); los = true; const s = Ton.ac.createBufferSource(); s.buffer = b; s.connect(aus); const knapp = k === 'ansager' ? .4 : 0; if (!knapp) s.onended = ende; quelle = s; bis = performance.now() + b.duration * 1000; s.start(); beginn = performance.now() + ((Ton.ac.outputLatency || Ton.ac.baseLatency || 0) * 1000); setTimeout(() => { if (quelle === s) ende(); }, (b.duration - knapp) * 1000 + (knapp ? 0 : 400));      // der Ansager hallt nach, während es schon weitergeht
    }); setTimeout(() => stumm(1.2), 2500);
  }
  return {
    sag, still, holen, bereit,
    /* Zwischenruf des Ansagers: fällt aus, wenn gerade jemand Wichtigeres spricht */
    ruf(n, wichtig = false, k = 'ansager') { if (wer && (!wichtig || Meme.spricht)) return false; sag(k, n); return true; },
    laden() { let i = 0; const l = [...KERN], w = () => { if (i < l.length) { const n = l[i++]; holen(n).then(() => (Ton.ac ? bereit(n) : null)).then(w, w); } }; for (let j = 0; j < 4; j++) w(); },
    get wer() { return wer; }, get spricht() { return !!wer; },
    /* o: wie weit der Mund offen steht (0 bis 1), b: gerundet (0) bis breit (1), n: Nicken bei betonten Silben */
    mund() {
      const jetzt = performance.now(); if (jetzt - zuletzt < 5) return mundbild; zuletzt = jetzt; let z = 0, q = .5; const l = typeof LIPPEN !== 'undefined' && LIPPEN[datei];
      if (wer && beginn && l) { const p = (performance.now() - beginn) / 40, i = Math.floor(p), f = p - i, w = j => { const x = j < 0 || j >= l.length ? -1 : ZEICHEN.indexOf(l[j]); return x < 0 ? [0, 3.5] : [x >> 3, x & 7]; }, [a, b] = w(i), [d, e] = w(i + 1); z = (a + (d - a) * f) / 7; q = (b + (e - b) * f) / 7; offen = z; breit = q; }
      else { if (wer && !blind && mess) { mess.getByteTimeDomainData(daten); let s = 0; for (const x of daten) s += (x - 128) ** 2; z = Math.min(1, Math.sqrt(s / daten.length) / 24); } offen += (z - offen) * (z > offen ? .6 : .3); breit += (.5 - breit) * .1; }
      nicken += (offen - nicken) * .14; return mundbild = { o: offen, b: breit, n: nicken };
    },
    name: n => { const k = String(n || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é/g, 'e').split(/[^a-z0-9]+/)[0]; return typeof NAMEN !== 'undefined' && NAMEN.includes(k) ? 'n_' + k : ''; },
  };
})();
/* Bewegt den Mund eines Katzenbilds: Der Unterkiefer wird Spalte für Spalte nach unten gezogen und läuft am Hals wieder aus, dahinter liegt die Mundhöhle.
   m: Mundpunkt und Maße als Anteil am Bild: [x, y, halbe Breite, Kinnhöhe], w/h: gezeichnete Größe, Ursprung links oben, M: {o, b} von Stimme.mund() */
function mundMalen(c, bild, w, h, m, M) {
  const o = M.o; if (!(o > .03)) return; const [fx, fy, fb, fk] = m, x = fx * w, y = fy * h, hb = fb * w, k = Math.max(fk * h, hb * .55), b = hb * (.56 + .56 * M.b), tief = o * hb * (1.32 - .42 * M.b), R = hb * 2.1, hals = k * 2.7, ex = bild.width / w, ey = bild.height / h, st = Math.max(.8, hb / 22);
  const lippe = u => { const q = 1 - (u / b) ** 2; return q > 0 ? tief * q ** .62 : 0; }, kiefer = u => tief * .86 * (.5 + .5 * Math.cos(Math.PI * Math.min(1, Math.abs(u) / R))), ende = Math.min(h, y + hals), kinn = Math.min(ende - 1, y + k);
  for (let u = -R; u < R; u += st) {
    const X = x + u, g = lippe(u + st / 2), j = Math.max(g * .9, kiefer(u + st / 2)), B = st + .7; if (X < 0 || X + B > w) continue;
    const mitte = Math.min(ende - .5, kinn + j); c.drawImage(bild, X * ex, kinn * ey, B * ex, (ende - kinn) * ey, X, mitte, B, ende - mitte); c.drawImage(bild, X * ex, y * ey, B * ex, (kinn - y) * ey, X, y + g, B, mitte - y - g + .5);
  }
  const rand = () => { c.beginPath(); c.moveTo(x - b, y); c.quadraticCurveTo(x - b * .5, y + b * .16, x, y - b * .06); c.quadraticCurveTo(x + b * .5, y + b * .16, x + b, y); for (let i = 11; i > -12; i--) { const u = b * Math.sin(i / 12 * Math.PI / 2); c.lineTo(x + u, y + lippe(u)); } c.closePath(); };
  c.save(); rand(); c.clip(); const v = c.createLinearGradient(0, y, 0, y + tief); v.addColorStop(0, '#22050a'); v.addColorStop(1, '#6b1622'); c.fillStyle = v; c.fillRect(x - b, y - b, b * 2, tief + b * 2);
  c.fillStyle = '#d96a7c'; c.beginPath(); c.ellipse(x, y + tief * 1.02, b * .66, Math.max(.5, tief * .42), 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,190,200,.45)'; c.beginPath(); c.ellipse(x, y + tief * .92, b * .3, Math.max(.4, tief * .16), 0, 0, 7); c.fill();
  if (o > .16) { c.fillStyle = '#fffaf0'; const z = Math.min(tief * .5, hb * .4); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * b * .74, y - 1); c.lineTo(x + s * b * .42, y - 1); c.lineTo(x + s * b * .57, y + z); c.fill(); } } c.restore();
  rand(); c.strokeStyle = 'rgba(30,8,10,.55)'; c.lineWidth = Math.max(.6, hb * .05); c.stroke();
}
