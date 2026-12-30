'use strict';
/* Alle Geräusche entstehen im Browser (Web Audio), es gibt keine Tondateien. */
const Ton = (() => {
  let ac = null, aus = null, rausch = null, an = true;
  const STIMME = { avi: [470, .5], kaya: [385, .44], maja: [730, .36] };

  function wach() {
    if (!an) return false;
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return false;
      ac = new K(); const enge = ac.createDynamicsCompressor(); enge.threshold.value = -16; enge.ratio.value = 5;
      aus = ac.createGain(); aus.gain.value = .6; aus.connect(enge); enge.connect(ac.destination);
      rausch = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rausch.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    return true;
  }
  /* Hüllkurve: [[Sekunde, Wert], ...] */
  const kurve = (p, punkte, t) => { p.setValueAtTime(punkte[0][1], t + punkte[0][0]); for (const [s, v] of punkte.slice(1)) p.linearRampToValueAtTime(v, t + s); };
  const ende = g => g[g.length - 1][0];
  function klang(form, f, g, wann = 0) {
    if (!wach()) return; const t = ac.currentTime + wann, o = ac.createOscillator(), v = ac.createGain();
    o.type = form; kurve(o.frequency, f, t); kurve(v.gain, g, t); o.connect(v); v.connect(aus); o.start(t); o.stop(t + ende(g) + .03);
  }
  function luft(typ, f, g, guete = 1, wann = 0) {
    if (!wach()) return; const t = ac.currentTime + wann, o = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain();
    o.buffer = rausch; o.loop = true; b.type = typ; b.Q.value = guete; kurve(b.frequency, f, t); kurve(v.gain, g, t);
    o.connect(b); b.connect(v); v.connect(aus); o.start(t, Math.random()); o.stop(t + ende(g) + .03);
  }
  /* Miau: Sägezahn durch zwei wandernde Formanten (i, a, u) */
  function miau(art, laune = 'froh', wann = 0, laut = 1) {
    if (!wach()) return; const [grund, lang] = STIMME[art], t = ac.currentTime + wann, r = .94 + Math.random() * .12;
    const d = lang * (laune === 'fall' ? 1.9 : laune === 'kurz' ? .5 : 1), h = grund * r;
    const hoehe = laune === 'fall' ? [[0, 1.05], [.12, 1.45], [.6, .95], [1, .5]] : laune === 'kurz' ? [[0, .72], [.6, 1.12], [1, 1.3]] : [[0, .82], [.3, 1.24], [.65, 1.05], [1, .74]];
    const q = ac.createOscillator(), q2 = ac.createOscillator(), v = ac.createGain(), zittern = ac.createOscillator(), tiefe = ac.createGain();
    q.type = 'sawtooth'; q2.type = 'triangle';
    for (const o of [q, q2]) kurve(o.frequency, hoehe.map(([s, w]) => [s * d, w * h]), t);
    zittern.frequency.value = laune === 'kurz' ? 27 : 7; tiefe.gain.value = h * (laune === 'kurz' ? .1 : .025); zittern.connect(tiefe); tiefe.connect(q.frequency); tiefe.connect(q2.frequency);
    for (const [F, g, guete] of [[[[0, 620], [.32 * d, 1500], [d, 680]], .9, 5], [[[0, 3100], [.32 * d, 2300], [d, 1250]], .55, 7], [[[0, 5200], [d, 4300]], .16, 6]]) {
      const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.Q.value = guete; kurve(b.frequency, F, t); bg.gain.value = g; q.connect(b); b.connect(bg); bg.connect(v);
    }
    const weich = ac.createGain(); weich.gain.value = .16; q2.connect(weich); weich.connect(v);
    kurve(v.gain, [[0, 0], [.05, 1.35 * laut], [d * .55, 1.1 * laut], [d, 0]], t); v.connect(aus);
    for (const o of [q, q2, zittern]) { o.start(t); o.stop(t + d + .04); }
  }
  function schnurren(d = 1) {
    if (!wach()) return; const t = ac.currentTime, o = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), p = ac.createOscillator(), pg = ac.createGain(), h = ac.createGain();
    o.buffer = rausch; o.loop = true; b.type = 'lowpass'; b.frequency.value = 230; p.frequency.value = 25; pg.gain.value = .5; v.gain.value = .5; p.connect(pg); pg.connect(v.gain);
    kurve(h.gain, [[0, 0], [.12, .9], [d * .7, .7], [d, 0]], t); o.connect(b); b.connect(v); v.connect(h); h.connect(aus); o.start(t); p.start(t); o.stop(t + d + .05); p.stop(t + d + .05);
  }
  const LEITER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
  const glocke = (f, wann = 0, laut = .22) => { klang('sine', [[0, f]], [[0, 0], [.008, laut], [.5, 0]], wann); klang('triangle', [[0, f * 2]], [[0, 0], [.006, laut * .4], [.22, 0]], wann); };
  return {
    get an() { return an; }, set an(x) { an = x; if (ac) (x ? ac.resume() : ac.suspend()).catch(() => {}); },
    wach, miau, schnurren,
    los() { luft('bandpass', [[0, 1500], [.28, 420]], [[0, 0], [.03, .42], [.28, 0]], 1.4); klang('square', [[0, 260], [.04, 180]], [[0, .06], [.05, 0]]); },
    plumps(kraft = 1) { klang('sine', [[0, 165], [.13, 52]], [[0, 0], [.005, .55 * kraft], [.17, 0]]); luft('lowpass', [[0, 900], [.09, 200]], [[0, .3 * kraft], [.1, 0]]); },
    genau(kombi) { const i = Math.min(kombi - 1, LEITER.length - 3); glocke(LEITER[i]); glocke(LEITER[i + 2], .07, .18); if (kombi > 2) glocke(LEITER[i] * 2, .14, .12); },
    herz() { [659.25, 830.6, 987.77].forEach((f, i) => glocke(f, i * .08, .2)); },
    vorbei() { klang('triangle', [[0, 700], [.07, 1050]], [[0, 0], [.01, .25], [.16, 0]]); klang('triangle', [[0, 1050], [.07, 1400]], [[0, 0], [.01, .22], [.2, 0]], .09); },
    rutsch() { klang('triangle', [[0, 880], [.42, 210]], [[0, 0], [.03, .2], [.42, 0]]); },
    schirm() { klang('sine', [[0, 260], [.09, 820]], [[0, 0], [.01, .3], [.12, 0]]); },
    knarz() { klang('sawtooth', [[0, 92], [.12, 118], [.3, 80]], [[0, 0], [.04, .13], [.3, 0]]); },
    rekord() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51].forEach((f, i) => { klang('square', [[0, f]], [[0, 0], [.01, .075], [.2, 0]], i * .1); glocke(f, i * .1, .14); }); },
    puls() { klang('sine', [[0, 78], [.1, 46]], [[0, 0], [.01, .7], [.13, 0]]); klang('sine', [[0, 70], [.1, 42]], [[0, 0], [.01, .5], [.14, 0]], .16); },
    wind() { luft('bandpass', [[0, 300], [1.2, 900], [3.2, 350]], [[0, 0], [.7, .5], [2.2, .4], [3.2, 0]], 2.5); },
    robo() { klang('sawtooth', [[0, 110], [.5, 190], [1.1, 170]], [[0, 0], [.2, .07], [1.1, 0]]); },
    rums() { klang('sine', [[0, 120], [.2, 38]], [[0, .8], [.25, 0]]); luft('lowpass', [[0, 1200], [.15, 200]], [[0, .5], [.16, 0]]); },
    alarm() { for (let i = 0; i < 3; i++) klang('square', [[0, 880], [.08, 660]], [[0, .07], [.1, 0]], i * .14); },
    kostuem() { [784, 988, 1175, 1568].forEach((f, i) => klang('triangle', [[0, f]], [[0, 0], [.01, .2], [.18, 0]], i * .06)); },
    held() { [392, 523, 659, 784].forEach((f, i) => klang('sawtooth', [[0, f]], [[0, 0], [.02, .09], [.22, 0]], i * .09)); },
    klick() { klang('triangle', [[0, 520], [.04, 700]], [[0, .16], [.06, 0]]); },
  };
})();
