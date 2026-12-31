'use strict';
/* Das Katzenturm-Lied, selbst komponiert, gespielt und von den drei Katzen gesungen (musik/*.mp3).
   Drei Spuren laufen gleichauf: Grundspur, volle Besetzung, Gesang. Mit dem Turm wächst das Orchester.
   Die Dateien sind über die Naht hinaus periodisch, darum springt die Schleife unhörbar. */
const Musik = (() => {
  const TAKT = 120, SCHLEIFE = 64, VOR = .3, SPUR = { basis: null, voll: null, gesang: null }, roh = {}, G = {}, Q = {};
  let ac = null, aus = null, sieb = null, still = true, laedt = false, bereit = false, start = 0, rate = 1, lage = 0, stufe = 0, rausch = false, finale = false, zeitlupe = false, leise = false, uhr = 0, schlag = 0;
  const laden = () => { for (const n in SPUR) if (!roh[n]) roh[n] = fetch(`musik/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { roh[n] = null; return null; }); };
  async function dekodieren() {
    if (laedt || bereit) return; laedt = true; laden(); const l = await Promise.all(Object.keys(SPUR).map(n => roh[n] && roh[n].then(b => b && new Promise(ok => { try { const p = ac.decodeAudioData(b.slice(0), ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); } catch { ok(null); } }))));
    Object.keys(SPUR).forEach((n, i) => { SPUR[n] = l[i]; }); laedt = false; bereit = !!SPUR.basis; if (bereit && !still) spielen(0);
  }
  function spielen(ab) { stoppen(); start = ac.currentTime + .05; lage = ab; rate = 1; uhr = ac.currentTime; for (const n in SPUR) if (SPUR[n]) { const q = Q[n] = ac.createBufferSource(); q.buffer = SPUR[n]; q.loop = true; q.loopStart = VOR / 2; q.loopEnd = VOR / 2 + SCHLEIFE; q.connect(G[n]); q.start(start, VOR + ab); } }
  const stoppen = () => { for (const n in Q) { try { Q[n].stop(); } catch { /* lief nicht */ } delete Q[n]; } };
  const setz = (p, z, t = .12) => p.setTargetAtTime(z, ac.currentTime, t);
  function lauf() {
    if (!ac || ac.state !== 'running') return; const redet = Stimme.spricht || Meme.voll, laut = still ? 0 : leise ? .16 : redet ? .13 : rausch ? .62 : .46; setz(aus.gain, laut, still ? .18 : redet ? .06 : .2); if (!bereit || still || !Q.basis) { if (still && Q.basis && aus.gain.value < .004) stoppen(); return; }
    setz(G.basis.gain, 1); setz(G.voll.gain, rausch ? 1.15 : [0, .45, .8, 1][stufe], .5); setz(G.gesang.gain, 1.05); setz(sieb.frequency, finale ? 420 : 18000, finale ? .5 : .04);
    const r = zeitlupe ? .42 : rausch ? 1.12 : 1 + Math.min(.09, stufe * .03), t = ac.currentTime; lage = (lage + (t - uhr) * rate) % SCHLEIFE; uhr = t; if (Math.abs(r - rate) > .002) { rate += (r - rate) * (zeitlupe ? .5 : .22); for (const n in Q) Q[n].playbackRate.setValueAtTime(rate, t); }
  }
  return {
    laden,
    an(z = 0, ab) { if (!Ton.wach()) return; if (!ac) { ac = Ton.ac; aus = ac.createGain(); aus.gain.value = 0; sieb = ac.createBiquadFilter(); sieb.type = 'lowpass'; sieb.frequency.value = 18000; sieb.connect(aus); aus.connect(Ton.ziel); for (const n in SPUR) { G[n] = ac.createGain(); G[n].gain.value = n === 'voll' ? 0 : 1; G[n].connect(sieb); } setInterval(lauf, 60); } leise = false; const neu = still; still = false; stufe = z; rausch = finale = zeitlupe = false; if (!bereit) dekodieren(); else if (neu || !Q.basis || ab !== undefined) spielen(ab || 0); },
    /* Shop und Startseite: dasselbe Lied, nur leise */
    leise(an) { leise = an; }, aus() { still = true; rausch = finale = false; },
    setze(z, r, f, l) { stufe = z; rausch = r; finale = f; zeitlupe = l; },
    /* gleich beim Refrain einsteigen, zum Beispiel beim neuen Rekord */
    refrain() { if (bereit && !still && Q.basis) spielen(32); },
    /* 1 auf dem Schlag, fällt bis zum nächsten auf 0: zum Mitwippen */
    get puls() { if (still || !bereit || !ac || !Q.basis) return 0; const p = ((lage + (ac.currentTime - uhr) * rate) * TAKT / 60) % 1; return Math.max(0, 1 - p * 2.2); }, get laeuft() { return !still; },
  };
})();
