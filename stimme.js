'use strict';
/* Die Katzen und der Ansager sprechen: fertige Aufnahmen aus stimmen/, erzeugt mit freien Stimmen (Thorsten-Voice und Kerstin, beide CC0).
   Lautstärke und Mundbewegung kommen aus demselben Signal. */
const Stimme = (() => {
  const roh = new Map(), klang = new Map(); let aus = null, mess = null, daten = null, lauf = 0, danach = null, quelle = null, wer = '', bis = 0, offen = 0, blind = 0;
  const KERN = 'was1 was2 gegen stapelt schwerkraft herausforderer k1 k2 k3 k4 k6 m5 m10 ruediger1 ruediger2 erlauben erlauben_strunz bruder1 bruder2 kante2 los_avi los_kaya los_maja losmit2 moment panik1 panik2 panik3 raus1 raus2 kran1 kran2 komisch1 komisch2 komisch3 frage spiel richtig falsch boost waehle'.split(' ');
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
    still(); const id = lauf; let los = false; wer = k; blind = 0; danach = fertig; const ende = () => { if (id !== lauf) return; quelle = null; wer = ''; danach = null; fertig(); };
    const stumm = s => { if (los || id !== lauf) return; los = true; blind = 1; bis = performance.now() + s * 1000; setTimeout(ende, s * 1000); };
    if (!Ton.an || !Ton.wach()) { const b = klang.get(n); stumm(b ? b.duration : 1.3); return; }
    bus(); bereit(n).then(b => {
      if (los || id !== lauf) return; if (!b) return stumm(1.2); los = true; const s = Ton.ac.createBufferSource(); s.buffer = b; s.connect(aus); const knapp = k === 'ansager' ? .4 : 0; if (!knapp) s.onended = ende; quelle = s; bis = performance.now() + b.duration * 1000; s.start(); setTimeout(() => { if (quelle === s) ende(); }, (b.duration - knapp) * 1000 + (knapp ? 0 : 400));      // der Ansager hallt nach, während es schon weitergeht
    }); setTimeout(() => stumm(1.2), 2500);
  }
  return {
    sag, still, holen, bereit,
    /* Zwischenruf des Ansagers: fällt aus, wenn gerade jemand Wichtigeres spricht */
    ruf(n, wichtig = false, k = 'ansager') { if (wer && (!wichtig || Meme.spricht)) return false; sag(k, n); return true; },
    laden() { let i = 0; const l = [...KERN], w = () => { if (i < l.length) { const n = l[i++]; holen(n).then(() => (Ton.ac ? bereit(n) : null)).then(w, w); } }; for (let j = 0; j < 4; j++) w(); },
    get wer() { return wer; }, get spricht() { return !!wer; },
    /* 0 bis 1: wie weit der Mund gerade offen steht */
    mund() { let z = 0; if (wer && !blind && mess) { mess.getByteTimeDomainData(daten); let s = 0; for (const x of daten) s += (x - 128) ** 2; z = Math.min(1, Math.sqrt(s / daten.length) / 24); } else if (wer) z = .35 + .35 * Math.sin(performance.now() / 55) * Math.sin(performance.now() / 131); offen += (z - offen) * (z > offen ? .6 : .3); return offen; },
    name: n => { const k = String(n || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é/g, 'e').split(/[^a-z0-9]+/)[0]; return typeof NAMEN !== 'undefined' && NAMEN.includes(k) ? 'n_' + k : ''; },
  };
})();
/* Klappt den Unterkiefer eines Katzenbilds herunter. m: Mundpunkt und Maße als Anteil am Bild: [x, y, halbe Breite, Kinnhöhe], w/h: gezeichnete Größe, Ursprung links oben */
function mundMalen(c, bild, w, h, m, offen) {
  if (offen < .06) return; const [fx, fy, fb, fk] = m, x = fx * w, y = fy * h, b = fb * w * (1 + offen * .15), k = fk * h, tief = offen * b * 1.5;
  c.save(); c.fillStyle = '#4a0c16'; c.beginPath(); c.moveTo(x - b, y); c.quadraticCurveTo(x, y - b * .35, x + b, y); c.quadraticCurveTo(x + b * .95, y + tief + b * .2, x, y + tief + b * .35); c.quadraticCurveTo(x - b * .95, y + tief + b * .2, x - b, y); c.fill();
  c.fillStyle = '#e57488'; c.beginPath(); c.ellipse(x, y + tief * .86, b * .55, Math.max(1, tief * .4), 0, 0, 7); c.fill(); c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * b * .68, y - b * .1); c.lineTo(x + s * b * .36, y - b * .16); c.lineTo(x + s * b * .5, y + Math.min(tief * .75, b * .5)); c.fill(); }
  c.translate(0, tief); c.beginPath(); c.moveTo(x - b * 1.12, y); c.quadraticCurveTo(x, y + b * .22, x + b * 1.12, y); c.quadraticCurveTo(x + b * 1.05, y + k * .95, x, y + k * 1.05); c.quadraticCurveTo(x - b * 1.05, y + k * .95, x - b * 1.12, y); c.clip(); c.drawImage(bild, 0, 0, w, h); c.restore();
}
