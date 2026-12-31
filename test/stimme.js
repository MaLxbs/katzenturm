'use strict';
/* Die Katzen und der Ansager sprechen: fertige Aufnahmen aus stimmen/, künstlich erzeugt (Supertonic 3, MIT).
   Zu jeder Aufnahme einer Katze gehört in stimmen/lippen.js die Mundform je 40 ms, berechnet aus den Lauten des Satzes. */
const Stimme = (() => {
  const roh = new Map(), klang = new Map(); let aus = null, mess = null, daten = null, lauf = 0, danach = null, quelle = null, wer = '', datei = '', bis = 0, offen = 0, breit = .5, nicken = 0, blind = 0, beginn = 0, zuletzt = 0, mundbild = { o: 0, b: .5, n: 0 };
  const KERN = 'was1 was2 gegen stapelt schwerkraft herausforderer k1 k2 k3 k4 k6 m5 m10 ruediger1 ruediger2 erlauben erlauben_strunz bruder1_avi bruder1_kaya bruder2_avi bruder2_kaya kante2_avi kante2_kaya los_avi los_kaya los_maja losmit2 moment panik1 panik2 panik3 raus1 raus2 kran1 kran2 komisch1 komisch2 komisch3 frage spiel richtig falsch waehle joker supermaja panzertape gerettet retten1 retten2 tape_avi tape_kaya tape_maja sabotage noe haeh'.split(' ');
  const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const holen = n => { if (n.includes('+')) return Promise.all(n.split('+').map(holen)); if (!n || n.startsWith('tts:')) return Promise.resolve(null); if (!roh.has(n)) roh.set(n, fetch(`stimmen/${n}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { roh.delete(n); return null; })); return roh.get(n); };
  async function bereit(n) {
    if (klang.has(n)) return klang.get(n); const ac = Ton.ac; if (!ac) return null; const b = await holen(n); if (!b) return null; if (klang.has(n)) return klang.get(n);
    return new Promise(ok => { const f = k => { klang.set(n, k); ok(k); }; try { const p = ac.decodeAudioData(b.slice(0), f, () => ok(null)); if (p && p.then) p.then(f, () => ok(null)); } catch { ok(null); } });
  }
  function bus() { const ac = Ton.ac; if (aus || !ac) return; aus = ac.createGain(); aus.gain.value = 1.55; mess = ac.createAnalyser(); mess.fftSize = 512; daten = new Uint8Array(512); aus.connect(mess); mess.connect(Ton.ziel || ac.destination); }
  /* Wer unterbrochen wird, gilt als fertig, sonst wartet ein Meme ewig auf das letzte Wort */
  const still = () => { lauf++; if (rede) { rede = null; try { speechSynthesis.cancel(); } catch { /* gibt es hier nicht */ } } const f = danach; danach = null; if (f) setTimeout(f, 0); if (quelle) { try { quelle.onended = null; quelle.stop(); } catch { /* schon zu Ende */ } } quelle = null; wer = ''; };
  /* ---- Namen, für die es keine Aufnahme gibt, spricht das Gerät selbst (Sprachausgabe des Browsers, kostenlos) ---- */
  let rede = null, kette = 0, defekt = 0, wecker = false; const geraet = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function' && defekt < 2, MANN = /-de[bg]-|(^|[^e])male|männ|stefan|conrad|markus|martin|yannick|viktor|helge|daniel|thomas/i;
  const stimmen = () => { try { return speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)); } catch { return []; } };
  /* iPhones erlauben die Sprachausgabe erst nach einem Fingertipp, der sie selbst anstößt */
  const wecken = () => { if (wecker || !geraet()) return; wecker = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'de-DE'; speechSynthesis.speak(u); } catch { defekt = 2; } };
  addEventListener('click', () => { if (wecker || !geraet() || typeof Liste === 'undefined') return; const f = document.getElementById('name'), l = Liste.zeilen().map(z => z.name); if (f) l.push(f.value); if (l.some(x => x && Stimme.name(x).startsWith('tts:'))) wecken(); }, true); if (geraet()) stimmen();
  function sprich(k, text, id, ende) {
    const s = speechSynthesis, u = rede = new SpeechSynthesisUtterance(text), l = stimmen(), v = k === 'ansager' ? l.find(x => MANN.test(x.name + ' ' + x.voiceURI)) || l[0] : l.find(x => !MANN.test(x.name + ' ' + x.voiceURI)) || l[0]; let an = false, aus = false;
    const zu = () => { if (aus) return; aus = true; if (rede === u) rede = null; if (id === lauf) ende(); }; if (v) u.voice = v; u.lang = v ? v.lang : 'de-DE'; u.pitch = { ansager: MANN.test(v ? v.name + ' ' + v.voiceURI : '') ? .75 : .5, kaya: 1.2 }[k] || 1; u.rate = k === 'ansager' ? .85 : 1; u.volume = 1;
    u.onstart = () => { an = true; defekt = 0; if (id === lauf) beginn = performance.now(); }; u.onend = zu; u.onerror = () => { if (!an && id === lauf) defekt++; zu(); };
    try { if (s.paused) s.resume(); s.speak(u); } catch { defekt = 2; return zu(); }
    setTimeout(() => { if (!an && !aus) { defekt++; try { s.cancel(); } catch { /* egal */ } zu(); } }, 1800); setTimeout(zu, 5000);
  }
  /* Mehrere Aufnahmen hintereinander: 'n_mama+n_marina'. Wird unterbrochen, gilt alles als gesagt. */
  function sag(k, n, fertig = () => {}) {
    const [erst, ...rest] = String(n).split('+'); if (!rest.length) return einzeln(k, n, fertig);
    einzeln(k, erst, () => { if (lauf !== meins) { if (kette === meins) kette = 0; return fertig(); } sag(k, rest.join('+'), fertig); if (rest.length < 2) kette = lauf; }); const meins = kette = lauf;
  }
  /* Spielt eine Aufnahme; fertig() kommt nach dem letzten Wort. Ohne Ton oder Datei läuft nur die Zeit. */
  function einzeln(k, n, fertig) {
    still(); const id = lauf; let los = false; wer = k; datei = n; beginn = 0; blind = 0; danach = fertig; const ende = () => { if (id !== lauf) return; quelle = null; wer = ''; danach = null; fertig(); };
    const stumm = s => { if (los || id !== lauf) return; los = true; blind = 1; beginn = performance.now(); bis = beginn + s * 1000; setTimeout(ende, s * 1000); };
    if (!Ton.an || !Ton.wach()) { const b = klang.get(n); stumm(b ? b.duration : 1.3); return; }
    if (n.startsWith('tts:')) return sprich(k, n.slice(4), id, ende);
    bus(); bereit(n).then(b => {
      if (los || id !== lauf) return; if (!b) return stumm(1.2); los = true; const s = Ton.ac.createBufferSource(); s.buffer = b; s.connect(aus); const knapp = k === 'ansager' ? .4 : 0; if (!knapp) s.onended = ende; quelle = s; bis = performance.now() + b.duration * 1000; s.start(); beginn = performance.now() + ((Ton.ac.outputLatency || Ton.ac.baseLatency || 0) * 1000); setTimeout(() => { if (quelle === s) ende(); }, (b.duration - knapp) * 1000 + (knapp ? 0 : 400));      // der Ansager hallt nach, während es schon weitergeht
    }); setTimeout(() => stumm(1.2), 2500);
  }
  /* ---- Welcher Name ist gemeint? ---- */
  const namen = new Map(), DA = new Set(typeof NAMEN !== 'undefined' ? NAMEN : []), KDA = new Set(typeof KNAMEN !== 'undefined' ? KNAMEN : []);
  const glatt = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ø/g, 'oe').replace(/đ/g, 'd').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const ziffern = w => w.replace(/([a-z])([013457])(?=[a-z])/g, (_, v, z) => v + { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }[z]).replace(/[0-9]+/g, '').replace(/([a-z])\1{2,}/g, '$1');
  /* klingt gleich, wird nur anders geschrieben */
  const klingt = w => w.replace(/ph/g, 'f').replace(/th|dt/g, 't').replace(/ck/g, 'k').replace(/sch|sh/g, 'S').replace(/chr/g, 'kr').replace(/c(?![heiy])/g, 'k').replace(/(ai|ay|ey|ei|aj)/g, '1').replace(/ie|ih|ee(?=$)/g, 'i').replace(/y/g, 'i').replace(/([aeou])h/g, '$1').replace(/([a-zS])\1/g, '$1').replace(/w/g, 'v');
  let klang2 = null; const gleich = w => { if (!klang2) { klang2 = new Map(); for (const x of [...KDA, ...DA]) { const q = klingt(x); if (!klang2.has(q)) klang2.set(q, x); } } return klang2.get(klingt(w)) || ''; };
  const fern = (a, b) => { let v = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) z[j] = Math.min(z[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = z; } return v[b.length]; };
  const FUELL = new Set('der die das den dem ein eine von vom und the la le el de da di mr mrs dr herr frau'.split(' '));
  function suchen(n, art) {
    const alle = glatt(n).split(/[^a-z0-9]+/).filter(Boolean), nur = alle.filter(x => /[a-z]/.test(x) && !/^x+$/.test(x)), w = nur.length ? nur : alle, sauber = n.replace(/[^\p{L}\p{N}' -]+/gu, ' ').replace(/(\p{L})[0-9]+(?=\s|$)/gu, '$1').replace(/([\p{L}])\1{2,}/gu, '$1').replace(/(^|\s)x+(?=\s|$)/gi, ' ').replace(/(\p{L}\s+)[0-9]+$/u, '$1').replace(/\s+/g, ' ').trim();
    const treffer = x => { const z = ziffern(x); return DA.has(x) ? x : DA.has(z) ? z : z.length > 2 ? gleich(z) : ''; }, l = w.map(treffer), kaya = art === 'k' && l.every(x => !x || KDA.has(x)), ruf = x => (kaya && KDA.has(x) ? 'k_' : 'n_') + x;
    if (l.length && l.length < 4 && l.every(Boolean)) return l.map(ruf).join('+'); if (geraet() && sauber) return 'tts:' + sauber;
    /* ohne Sprachausgabe: bekannte Teile, notfalls der ähnlichste Name */
    const teil = l.filter((x, i) => x && !FUELL.has(w[i])); if (teil.length) return ruf(teil[0]); for (const x of w) { const z = ziffern(x); if (z.length > 3) for (const q of DA) if (q.length > 3 && q[0].replace('z', 's') === z[0].replace('z', 's') && fern(q, z) < 2) return ruf(q); } return '';
  }
  return {
    sag, still, holen, bereit,
    /* Zwischenruf des Ansagers: fällt aus, wenn gerade jemand Wichtigeres spricht */
    ruf(n, wichtig = false, k = 'ansager') { if (wer && (!wichtig || Meme.spricht || kette === lauf)) return false; sag(k, n); return true; },
    laden() { let i = 0; const l = [...KERN], w = () => { if (i < l.length) { const n = l[i++]; holen(n).then(() => (Ton.ac ? bereit(n) : null)).then(w, w); } }; for (let j = 0; j < 4; j++) w(); },
    get wer() { return wer; }, get datei() { return datei; }, get spricht() { return !!wer; },
    /* o: wie weit der Mund offen steht (0 bis 1), b: gerundet (0) bis breit (1), n: Nicken bei betonten Silben */
    mund() {
      const jetzt = performance.now(); if (jetzt - zuletzt < 5) return mundbild; zuletzt = jetzt; let z = 0, q = .5; const l = typeof LIPPEN !== 'undefined' && LIPPEN[datei];
      if (wer && beginn && l) { const p = (performance.now() - beginn) / 40, i = Math.floor(p), f = p - i, w = j => { const x = j < 0 || j >= l.length ? -1 : ZEICHEN.indexOf(l[j]); return x < 0 ? [0, 3.5] : [x >> 3, x & 7]; }, [a, b] = w(i), [d, e] = w(i + 1); z = (a + (d - a) * f) / 7; q = (b + (e - b) * f) / 7; offen = z; breit = q; }
      else if (rede && beginn) { const p = (performance.now() - beginn) / 1000; z = Math.max(0, Math.sin(p * 21)) * .75; offen += (z - offen) * .5; breit = .5 + Math.sin(p * 9) * .3; }
      else { if (wer && !blind && mess) { mess.getByteTimeDomainData(daten); let s = 0; for (const x of daten) s += (x - 128) ** 2; z = Math.min(1, Math.sqrt(s / daten.length) / 24); } offen += (z - offen) * (z > offen ? .6 : .3); breit += (.5 - breit) * .1; }
      nicken += (offen - nicken) * .14; return mundbild = { o: offen, b: breit, n: nicken };
    },
    /* Zu jedem Namen etwas Sprechbares: eigene Aufnahme (auch bei anderer Schreibweise: Zabine1, Marcoo, Günter), sonst liest das Gerät ihn vor.
       '' nur, wenn beides nicht geht. art 'k': Kaya sagt ihn, sonst der Ansager. */
    name(n, art = 'n') {
      const k = art + '|' + n + '|' + geraet(); if (!namen.has(k)) namen.set(k, suchen(String(n || ''), art)); return namen.get(k);
    },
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
