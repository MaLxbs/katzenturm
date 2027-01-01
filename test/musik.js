'use strict';
/* Die Lieder, selbst komponiert und gespielt; die beiden Titellieder singen die Katzen (musik/*.mp3).
   Jedes Lied hat Spuren, die gleichauf laufen: Grundspur, volle Besetzung und meist Gesang. Je mehr los ist, desto mehr Orchester.
   Die Dateien sind über die Naht hinaus periodisch, darum springt die Schleife unhörbar. */
const Musik = (() => {
  const VOR = .3, takte = (n, bpm) => n * 240 / bpm;
  const STUECKE = {
    turm: { name: 'Stapel, stapel, Katzenturm', takt: 120, l: 64, ref: 32, sp: ['basis', 'voll', 'gesang'] },
    /* Aufbau: 0-8 gepfiffen fürs Zielen, 8-16 Refrain, 16-24 Strophe, 24-32 Refrain mit anderem Text. drop: Einsätze, in die der Abschuss springt */
    flug: { name: 'Einmal noch', takt: 130, l: takte(32, 130), ref: takte(8, 130), drop: [takte(8, 130), takte(24, 130)], sp: ['kata-a', 'kata-b', 'kata-g'], laut: 1.120, redet: .27 },
    golf: { name: 'Eine Bahn noch', takt: 108, l: takte(32, 108), ref: takte(8, 108), sp: ['golf-a', 'golf-b', 'golf-g'], laut: 1.1, redet: .2, fest: 1 },
    /* Vier Spuren über denselben Akkorden: schleichen, Welle, Gedränge, Boss. Das Spiel mischt sie selbst (mische) */
    alarm: { name: 'Auf leisen Pfoten', takt: 132, l: takte(32, 132), ref: takte(8, 132), sp: ['alarm-a', 'alarm-b', 'alarm-c', 'alarm-d'], laut: 1.1, redet: .2, misch: 1 },
    bande: { name: 'Bandentanz', takt: 150, l: takte(24, 150), ref: 0, sp: ['bande-a', 'bande-b'], laut: 1.1, redet: .2, fest: 1 }, disco: { name: 'Rasenmäher-Disco', takt: 124, l: takte(32, 124), ref: takte(8, 124), sp: ['disco-a', 'disco-b'], laut: 1.1, redet: .2, fest: 1 }, insel: { name: 'Inselhüpfer', takt: 116, l: takte(24, 116), ref: 0, sp: ['insel-a', 'insel-b'], laut: 1.1, redet: .2, fest: 1 },
    menue: { name: 'Avi, Kaya, Maja', takt: 126, l: takte(24, 126), ref: 0, sp: ['menue-a', 'menue-b', 'menue-g'], laut: 1.12 },
    s1: { takt: 152, l: takte(16, 152), ref: 0, sp: ['bit-a', 'bit-b'], laut: .72 }, s2: { takt: 172, l: takte(24, 172), ref: 0, sp: ['surf-a', 'surf-b'], laut: .85 },
    s3: { takt: 134, l: takte(16, 134), ref: 0, sp: ['techno-a', 'techno-b'], laut: .85 }, s4: { takt: 112, l: takte(16, 112), ref: 0, sp: ['jazz-a', 'jazz-b'], laut: .85 },
  };
  const roh = {}, G = [], Q = []; let pegel = [1, 0, 0, 0], tempo = 1, stk = 'turm', puffer = [], ac = null, aus = null, sieb = null, still = true, bereit = false, marke = 0, start = 0, rate = 1, lage = 0, stufe = 0, rausch = false, finale = false, zeitlupe = false, leise = false, uhr = 0, probt = null, wecker = 0, spann = 0, einsatz = 0, platzBis = 0, platzTief = 1, blende = 0;
  const holen = n => roh[n] || (roh[n] = fetch(`musik/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { roh[n] = null; return null; })), laden = (id = stk) => Promise.all(STUECKE[id].sp.map(holen));
  async function dekodieren(ab = 0) {
    const meins = ++marke, l = await laden(stk); if (meins !== marke) return false;
    const p = await Promise.all(l.map(b => b && new Promise(ok => { try { const q = ac.decodeAudioData(b.slice(0), ok, () => ok(null)); if (q && q.catch) q.catch(() => ok(null)); } catch { ok(null); } }))); if (meins !== marke) return false;
    puffer = p; bereit = !!p[0]; if (bereit && !still) spielen(ab); return bereit;
  }
  function spielen(ab) { stoppen(); start = ac.currentTime + .05; lage = ab; rate = 1; uhr = ac.currentTime; const l = STUECKE[stk].l; puffer.forEach((p, i) => { if (!p) return; const q = Q[i] = ac.createBufferSource(); q.buffer = p; q.loop = true; q.loopStart = VOR / 2; q.loopEnd = VOR / 2 + l; q.connect(G[i]); q.start(start, VOR + ab); }); }
  const stoppen = () => { for (const q of Q) { try { q && q.stop(); } catch { /* lief nicht */ } } Q.length = 0; };
  const setz = (p, z, t = .12) => p.setTargetAtTime(z, ac.currentTime, t);
  function lauf() {
    if (!ac || ac.state !== 'running') return; const redet = Stimme.spricht || Meme.voll, laut = (still || blende ? 0 : probt ? .6 : leise ? .16 : redet ? STUECKE[stk].redet || .13 : rausch ? .62 : .46) * (STUECKE[stk].laut || 1) * (ac.currentTime < platzBis ? platzTief : 1); setz(aus.gain, laut, still ? .18 : redet ? .06 : .2); if (!bereit || still || !Q[0]) { if (still && Q[0] && aus.gain.value < .004) stoppen(); return; }
    if (STUECKE[stk].misch && !probt) pegel.forEach((p, i) => setz(G[i].gain, p, frisch() ? .02 : p > G[i].gain.value ? .22 : .7)); else { setz(G[3].gain, 0); setz(G[0].gain, 1); setz(G[1].gain, (probt ? 1 : rausch ? 1.15 : [0, .45, .8, 1][stufe]) * (1 - spann * .7), spann ? .08 : frisch() ? .02 : .5); setz(G[2].gain, 1.05); } setz(sieb.frequency, finale && !probt ? 420 : 18000 * .022 ** spann, finale ? .5 : spann ? .07 : .03);
    const r = probt || STUECKE[stk].fest ? 1 : STUECKE[stk].misch ? tempo : zeitlupe ? .42 : rausch ? 1.12 : 1 + Math.min(.09, stufe * .03), t = ac.currentTime; lage = (lage + (t - uhr) * rate) % STUECKE[stk].l; uhr = t; if (Math.abs(r - rate) > .002) { rate += (r - rate) * (zeitlupe ? .5 : .22); for (const q of Q) if (q) q.playbackRate.setValueAtTime(rate, t); }
  }
  const frisch = () => ac.currentTime - start < 1;
  /* anderes Lied auflegen; das alte wird aus dem Speicher geworfen */
  function waehle(id, ab = 0) { if (!STUECKE[id] || id === stk) return; stk = id; marke++; bereit = false; puffer = []; if (!ac) return; stoppen(); aus.gain.cancelScheduledValues(ac.currentTime); aus.gain.value = 0; if (!still) dekodieren(ab); }
  /* weich auf ein anderes Lied wechseln: erst laden, dann kurz ausblenden */
  function wechsel(id) { if (!STUECKE[id] || id === stk || probt) return; if (!ac || still || !Q[0]) { waehle(id); return; } const m = ++wunsch; laden(id).then(() => { if (m !== wunsch || probt || still) return; blende = 1; setTimeout(() => { blende = 0; if (m === wunsch && !probt) waehle(id); }, 420); }); }
  let wunsch = 0;
  function bauen() { if (ac) return; ac = Ton.ac; aus = ac.createGain(); aus.gain.value = 0; sieb = ac.createBiquadFilter(); sieb.type = 'lowpass'; sieb.frequency.value = 18000; sieb.connect(aus); aus.connect(Ton.ziel); for (let i = 0; i < 4; i++) { G[i] = ac.createGain(); G[i].gain.value = i % 2 ? 0 : 1; G[i].connect(sieb); } setInterval(lauf, 60); }
  function probeEnde() { clearTimeout(wecker); const p = probt; probt = null; if (!p) return; if (p.still) still = true; waehle(p.vor); p.fertig(); }
  return {
    STUECKE, laden, waehle(id, ab) { wunsch++; waehle(id, ab); }, wechsel, get stueck() { return stk; },
    an(z = 0, ab) { if (!Ton.wach()) return; bauen(); if (probt) probeEnde(); leise = false; const neu = still; still = false; stufe = z; rausch = finale = zeitlupe = false; if (!bereit) dekodieren(ab || 0); else if (neu || !Q[0] || ab !== undefined) spielen(ab || 0); },
    /* Shop und Startseite: dasselbe Lied, nur leise */
    leise(an) { leise = an; }, aus() { if (probt) probeEnde(); still = true; rausch = finale = false; },
    /* Lautstärke je Spur und ein Hauch mehr Tempo, für Lieder mit misch */
    mische(p, t = 1) { pegel = p; tempo = t; }, get pegel() { return pegel; },
    setze(z, r, f, l) { stufe = z; rausch = r; finale = f; zeitlupe = l; },
    /* gleich beim Refrain einsteigen, zum Beispiel beim neuen Rekord */
    refrain() { if (bereit && !still && Q[0] && !(STUECKE[stk].drop && STUECKE[stk].drop.some(d => lage > d - .3 && lage < d + 9))) spielen(STUECKE[stk].ref); },
    /* Katzapult: Beim Ziehen wird die Musik dumpf (p von 0 bis 1), beim Loslassen springt sie voll in den Refrain, abwechselnd in den einen und den anderen */
    platz(s, tief) { if (ac) { platzBis = ac.currentTime + s; platzTief = tief; } },
    spannen(p) { spann = Math.max(0, Math.min(1, p)); },
    drop() { spann = 0; const d = STUECKE[stk].drop; if (!d || !bereit || still || probt || !Q[0]) return; einsatz = (einsatz + 1) % d.length; sieb.frequency.cancelScheduledValues(ac.currentTime); sieb.frequency.value = 18000; spielen(d[einsatz] - .1); },
    /* zurück zum ruhigen Teil fürs nächste Zielen; das Spulgeräusch deckt den Sprung zu */
    ruhig() { spann = 0; if (STUECKE[stk].drop && bereit && !still && !probt && Q[0] && lage > 3) spielen(0); },
    /* Hörprobe im Laden: ein paar Sekunden vom Ohrwurm, dann läuft wieder, was vorher lief */
    probe(id, s = 9, fertig = () => {}) { if (!Ton.wach()) return false; bauen(); const vor = probt ? probt.vor : stk, war = probt ? probt.still : still, alt = probt; clearTimeout(wecker); probt = { id, vor, still: war, fertig }; if (alt) alt.fertig(); still = false; const ref = STUECKE[id].ref, los = () => { if (probt && probt.id === id) wecker = setTimeout(probeEnde, s * 1000); }; if (id === stk && bereit) { spielen(ref); los(); } else { stk = id; bereit = false; puffer = []; stoppen(); aus.gain.value = 0; dekodieren(ref).then(ok => { if (ok) los(); else if (probt && probt.id === id && stk === id) probeEnde(); }); } return true; },
    stop: probeEnde, get probt() { return probt ? probt.id : ''; }, get spielt() { return !!probt && bereit; },
    /* 1 auf dem Schlag, fällt bis zum nächsten auf 0: zum Mitwippen */
    get puls() { if (still || !bereit || !ac || !Q[0]) return 0; const p = ((lage + (ac.currentTime - uhr) * rate) * STUECKE[stk].takt / 60) % 1; return Math.max(0, 1 - p * 2.2); }, get laeuft() { return !still; },
  };
})();
