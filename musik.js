'use strict';
/* Selbst gemachte Musik: Je höher der Turm, desto mehr Instrumente. Im Katzenminze-Rausch dreht sie durch. */
const Musik = (() => {
  let ac = null, aus = null, uhr = 0, pos = 0, takt = null, stufe = 0, rausch = false, still = true, tempo = 104, schlag = 0;
  const M = n => 440 * 2 ** ((n - 69) / 12), GRUND = [45, 41, 48, 43], AKKORD = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]];
  const LEAD = [76, 0, 0, 74, 0, 72, 0, 0, 74, 0, 76, 0, 72, 0, 69, 0, 72, 0, 0, 72, 0, 74, 0, 0, 77, 0, 76, 0, 74, 0, 72, 0, 79, 0, 0, 76, 0, 76, 0, 0, 74, 0, 72, 0, 74, 0, 76, 0, 74, 0, 0, 71, 0, 74, 0, 0, 79, 0, 0, 78, 0, 79, 81, 0];
  function ton(form, f, t, d, laut, lp, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = form; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(lp * 2.4, t); b.frequency.exponentialRampToValueAtTime(lp, t + d * .6); b.Q.value = 5; o.connect(b); b.connect(g); } else o.connect(g); g.connect(aus); o.start(t); o.stop(t + d + .02); }
  function luft(t, d, laut, typ, f) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = Ton.rauschen; b.type = typ; b.frequency.value = f; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(aus); s.start(t, Math.random() * .8); s.stop(t + d + .02); }
  /* singende Katze: Sägezahn, dessen Mund sich öffnet und schließt */
  function miau(f, t, d, laut) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), b2 = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .86, t); o.frequency.linearRampToValueAtTime(f, t + .06); o.frequency.setValueAtTime(f, t + d * .6); o.frequency.linearRampToValueAtTime(f * .93, t + d); for (const [x, a, m, e] of [[b, 520, 1450, 640], [b2, 2600, 2100, 1300]]) { x.type = 'bandpass'; x.Q.value = 5; x.frequency.setValueAtTime(a, t); x.frequency.linearRampToValueAtTime(m, t + d * .4); x.frequency.linearRampToValueAtTime(e, t + d); o.connect(x); x.connect(g); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + .03); g.gain.setValueAtTime(laut, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); g.connect(aus); o.start(t); o.stop(t + d + .02); }
  function spiele(p, t, s) {
    const i = p % 16, b = Math.floor(p / 16) % 4, g = GRUND[b], z = stufe + (rausch ? 3 : 0);
    if (i % 4 === 0 && (z > 0 || i === 0)) { ton('sine', 130, t, .22, z > 0 ? .85 : .4, 0, 42); schlag = t; }
    if (z > 1 && (i === 4 || i === 12)) { luft(t, .13, .3, 'bandpass', 1700); luft(t + .012, .1, .22, 'bandpass', 2300); }
    if (i % 4 === 2 || (z > 1 && i % 2 === 0) || rausch) luft(t, i % 4 === 2 ? .07 : .03, i % 4 === 2 ? .13 : .06, 'highpass', 8200);
    const bass = z > 0 ? [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0] : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]; if (bass[i]) ton('sawtooth', M(g + (i === 11 ? 12 : i === 13 ? 10 : 0) - 0), t, s * 2.2, .26, 300 + z * 110);
    if ([2, 5, 10, 13].includes(i)) for (const n of AKKORD[b]) ton('triangle', M(n + (z > 2 ? 12 : 0)), t, s * 1.6, .075);
    if (z > 1 && i % 2 === 1) ton('square', M(AKKORD[b][(p >> 1) % 3] + 24), t, s * .9, .022);
    if (z > 2 || (z > 0 && Math.floor(p / 64) % 2 === 1)) { const n = LEAD[p % 64]; if (n) miau(M(n - (rausch ? 0 : 12)), t, s * 2.3, .3); }
    if (rausch) ton('square', M(AKKORD[b][p % 3] + 12 + 12 * (p % 2)), t, s * .8, .035);
  }
  function lauf() {
    if (!ac || ac.state !== 'running') return; const ziel = still ? 0 : Stimme.spricht || Meme.voll ? .1 : rausch ? .4 : .3; aus.gain.setTargetAtTime(ziel, ac.currentTime, still ? .15 : .06); const t = ac.currentTime; if (uhr < t) uhr = t + .05;
    while (uhr < t + .16) { const s = 60 / (tempo + (rausch ? 26 : 0)) / 4; if (!still) spiele(pos, uhr + (pos % 2 ? s * .16 : 0), s); pos++; uhr += s; }
  }
  return {
    an(z = 0) { if (!Ton.wach()) return; if (!ac) { ac = Ton.ac; aus = ac.createGain(); aus.gain.value = 0; aus.connect(Ton.ziel); takt = setInterval(lauf, 45); } if (still) { pos = 0; uhr = 0; } still = false; stufe = z; },
    aus() { still = true; rausch = false; }, setze(z, n, r) { stufe = z; tempo = 104 + Math.min(34, n * .9); rausch = r; },
    /* 1 auf dem Schlag, fällt bis zum nächsten auf 0: zum Mitwippen */
    get puls() { return still || !ac ? 0 : Math.max(0, 1 - (ac.currentTime - schlag) * 4.5); }, get laeuft() { return !still; },
  };
})();
