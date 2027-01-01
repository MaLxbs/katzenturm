'use strict';
/* Geräusche entstehen im Browser (Web Audio), nur gesprochen wird aus Dateien (stimme.js). */
const Ton = (() => {
  let ac = null, aus = null, enge = null, haupt = null, rausch = null, an = true;
  const STIMME = { avi: [470, .5], kaya: [385, .44], maja: [730, .36] };

  function wach() {
    if (!an) return false;
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return false;
      ac = new K(); try { navigator.audioSession.type = 'playback'; } catch { /* nur neuere iPhones: Ton auch bei Stummschalter */ } enge = ac.createDynamicsCompressor(); enge.threshold.value = -16; enge.ratio.value = 5;
      aus = ac.createGain(); aus.gain.value = .6; aus.connect(enge); haupt = ac.createGain(); enge.connect(haupt); haupt.connect(ac.destination);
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
  function miau(art, laune = 'froh', wann = 0, laut = 1, hoch = 1) {
    if (!wach()) return; const [grund, lang] = STIMME[art], t = ac.currentTime + wann, r = .94 + Math.random() * .12;
    const d = lang * (laune === 'fall' ? 1.9 : laune === 'kurz' ? .5 : 1), h = grund * r * (.6 + .4 * hoch);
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
  /* Blechbläser: Sägezahn hinter einem Filter, der beim Anblasen aufgeht */
  function blech(f, d, wann = 0, laut = .25, zitter = 0, tiefe = .012) {
    if (!wach()) return; const t = ac.currentTime + wann, o = ac.createOscillator(), b = ac.createBiquadFilter(), v = ac.createGain(); o.type = 'sawtooth'; kurve(o.frequency, [[0, f * .96], [.05, f], [d, f * (tiefe > .02 ? .93 : 1)]], t);
    if (zitter) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = zitter; g.gain.value = f * tiefe; l.connect(g); g.connect(o.frequency); l.start(t + .15); l.stop(t + d + .05); }
    b.type = 'lowpass'; b.Q.value = 2; kurve(b.frequency, [[0, f * 1.5], [.06, f * 6], [d, f * 3]], t); kurve(v.gain, [[0, 0], [.03, laut], [d * .7, laut * .8], [d, 0]], t); o.connect(b); b.connect(v); v.connect(aus); o.start(t); o.stop(t + d + .05);
  }
  const LEITER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
  const glocke = (f, wann = 0, laut = .22) => { klang('sine', [[0, f]], [[0, 0], [.008, laut], [.5, 0]], wann); klang('triangle', [[0, f * 2]], [[0, 0], [.006, laut * .4], [.22, 0]], wann); };
  return {
    get an() { return an; }, set an(x) { an = x; if (!x && typeof Stimme !== 'undefined') Stimme.still(); if (ac) (x ? ac.resume() : ac.suspend()).catch(() => {}); },
    /* Für einen Pups macht alles andere kurz Platz: s Sekunden lang auf den Anteil tief */
    platz(s, tief = .42, wann = 0) { if (!haupt) return; const t = ac.currentTime + wann, p = haupt.gain; p.cancelScheduledValues(t); p.setTargetAtTime(tief, t, .012); p.setTargetAtTime(1, t + s, .12); },
    wach, miau, schnurren, get ac() { return ac; }, get ziel() { return enge; }, get rauschen() { return rausch; },
    los() { luft('bandpass', [[0, 1500], [.28, 420]], [[0, 0], [.03, .42], [.28, 0]], 1.4); klang('square', [[0, 260], [.04, 180]], [[0, .06], [.05, 0]]); },
    plumps(kraft = 1) { klang('sine', [[0, 165], [.13, 52]], [[0, 0], [.005, .55 * kraft], [.17, 0]]); luft('lowpass', [[0, 900], [.09, 200]], [[0, .3 * kraft], [.1, 0]]); },
    genau(kombi) { const i = Math.max(0, Math.min(kombi - 1, LEITER.length - 3)); glocke(LEITER[i]); glocke(LEITER[i + 2], .07, .18); if (kombi > 2) glocke(LEITER[i] * 2, .14, .12); },
    herz() { [659.25, 830.6, 987.77].forEach((f, i) => glocke(f, i * .08, .2)); },
    /* Dampfpfeife: zwei Töne, etwas Luft dazu, danach vier Auspuffschläge */
    zug() { for (const [f, g] of [[587, .2], [740, .16], [880, .1]]) for (const [a, d] of [[0, .16], [.24, .55]]) klang('triangle', [[0, f * .94], [.05, f], [d, f], [d + .08, f * .93]], [[0, 0], [.03, g], [d, g * .85], [d + .1, 0]], a); luft('bandpass', [[0, 2400], [.8, 2000]], [[0, .16], [.7, .1], [.85, 0]], 2); for (let i = 0; i < 4; i++) luft('lowpass', [[0, 900], [.1, 250]], [[0, .5], [.11, 0]], 1, .95 + i * (.17 - i * .015)); },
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
    /* ---- Töne für die Memes ---- */
    boom() { klang('sine', [[0, 150], [.09, 62], [.75, 34]], [[0, 0], [.006, 1.2], [.22, .75], [.75, 0]]); klang('triangle', [[0, 220], [.08, 70]], [[0, .5], [.12, 0]]); luft('lowpass', [[0, 700], [.3, 90]], [[0, .6], [.3, 0]]); },
    duester() { [[155.56, 0, .2], [146.83, .3, .2], [103.83, .62, 1.5]].forEach(([f, w, d]) => { for (const [v, l] of [[1, .2], [1.189, .13], [1.414, .13], [.5, .22]]) blech(f * v, d, w, l, d > 1 ? 6 : 0); klang('sine', [[0, 70], [.1, 40]], [[0, .8], [.2, 0]], w); }); },
    troete() { [[233.08, 0, .27], [220, .33, .27], [207.65, .66, .27], [196, .99, .95]].forEach(([f, w, d]) => blech(f, d, w, .3, d > .5 ? 5.5 : 0, d > .5 ? .035 : 0)); },
    kratzer() { luft('bandpass', [[0, 700], [.07, 3400], [.13, 900], [.2, 4200], [.34, 350]], [[0, 0], [.02, 1.1], [.11, .5], [.2, 1.2], [.34, 0]], 2.2); klang('sawtooth', [[0, 300], [.07, 1400], [.13, 380], [.2, 1700], [.34, 90]], [[0, 0], [.02, .16], [.2, .14], [.34, 0]]); },
    hupe() { for (const [w, d] of [[0, .11], [.16, .11], [.32, .11], [.48, .75]]) for (const v of [1, 1.007, .992, 1.26]) klang('sawtooth', [[0, 440 * v], [.04, 474 * v], [d, 466 * v]], [[0, 0], [.012, .085], [d * .8, .075], [d, 0]], w); },
    ding() { klang('triangle', [[0, 622]], [[0, 0], [.005, .3], [.3, 0]]); klang('sine', [[0, 415]], [[0, 0], [.005, .3], [.38, 0]], .02); },
    grille() { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) klang('sine', [[0, 4300], [.03, 4500]], [[0, 0], [.008, .12], [.032, 0]], .1 + i * .62 + j * .045); },
    tusch() { klang('sine', [[0, 190], [.1, 95]], [[0, .8], [.15, 0]]); klang('sine', [[0, 150], [.1, 70]], [[0, .8], [.16, 0]], .17); luft('highpass', [[0, 6500], [.7, 7500]], [[0, 0], [.004, .5], [.12, .22], [.7, 0]], .7, .38); klang('sine', [[0, 80], [.1, 42]], [[0, .7], [.16, 0]], .38); },
    glanz() { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => glocke(f, i * .07, .12)); },
    saxophon() { [[293.66, 0, .5], [349.23, .52, .22], [392, .76, .5], [349.23, 1.28, .2], [440, 1.5, .62], [523.25, 2.14, .2], [440, 2.36, .22], [587.33, 2.6, .75]].forEach(([f, w, d]) => { const l = .05 + (w / 2.6) ** 1.6 * .5; blech(f, d, w, l, 5.8, .014); blech(f * 1.004, d, w, l * .6, 5.2, .018); luft('bandpass', [[0, f * 3], [d, f * 3]], [[0, 0], [.03, l * .35], [d, 0]], 3, w); }); },
    orgel() { [[220, 261.63, 329.63, 110], [174.61, 220, 261.63, 87.31], [196, 246.94, 293.66, 98], [220, 261.63, 329.63, 110]].forEach((a, i) => { for (const f of a) for (const [k, l] of [[1, .075], [2, .05], [4, .018]]) klang('sine', [[0, f * k]], [[0, 0], [.05, l], [i > 2 ? 1.1 : .92, l * .9], [i > 2 ? 1.5 : 1.02, 0]], i * .92); }); },
    silbe(art, wann, hoehe = 1, letzte = false) { miau(art === 'avi' || art === 'maja' ? art : 'kaya', letzte ? 'froh' : 'kurz', wann, .75, hoehe); },
    knall() { klang('sine', [[0, 190], [.12, 48], [.5, 30]], [[0, 0], [.004, 1.3], [.18, .7], [.5, 0]]); luft('lowpass', [[0, 5200], [.35, 180]], [[0, .9], [.35, 0]]); luft('highpass', [[0, 3000], [.12, 7000]], [[0, .35], [.12, 0]]); },
    anlauf(d = 1) { luft('bandpass', [[0, 280], [d, 4200]], [[0, 0], [d * .9, .5], [d, 0]], 1.2); klang('sawtooth', [[0, 90], [d, 620]], [[0, 0], [d * .9, .09], [d, 0]]); },
    zisch() { luft('bandpass', [[0, 3800], [.22, 700]], [[0, 0], [.02, .6], [.22, 0]], 1.3); },
    rakete(w = 0) { klang('sine', [[0, 420], [.7, 1500]], [[0, 0], [.1, .09], [.7, 0]], w); luft('lowpass', [[0, 3200], [.6, 200]], [[0, .7], [.6, 0]], .8, w + .72); for (let i = 0; i < 7; i++) luft('highpass', [[0, 5200], [.05, 6500]], [[0, .22], [.05, 0]], 1, w + .85 + i * .06 + Math.random() * .04); },
    tick(h = 1) { klang('square', [[0, 1300 * h], [.02, 900 * h]], [[0, .09], [.03, 0]]); },
    quiek() { klang('triangle', [[0, 1700], [.05, 2700], [.12, 1900]], [[0, 0], [.01, .3], [.13, 0]]); },
    jubel() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { klang('sawtooth', [[0, f]], [[0, 0], [.02, .07], [.5, .05], [.8, 0]], i * .05); klang('square', [[0, f / 2]], [[0, 0], [.02, .05], [.7, 0]], i * .05); }); luft('bandpass', [[0, 1100], [1.6, 1500]], [[0, 0], [.2, .3], [1, .22], [1.7, 0]], .6); },
    muh() { klang('sawtooth', [[0, 118], [.35, 172], [1.1, 124]], [[0, 0], [.12, .16], [.8, .13], [1.2, 0]]); klang('triangle', [[0, 236], [.35, 344], [1.1, 248]], [[0, 0], [.12, .2], [1.1, 0]]); },
    chor() { [220, 277.18, 329.63, 440].forEach((f, i) => { blech(f, 1.1, .02 * i, .12, 5, .02); }); miau('avi', 'froh', 0, .9, .8); miau('kaya', 'froh', .03, .9, .7); miau('maja', 'froh', .06, .8, 1.1); },
    absturz() { klang('sawtooth', [[0, 196], [1.4, 41]], [[0, 0], [.05, .2], [1.1, .16], [1.6, 0]]); klang('sine', [[0, 98], [1.4, 32]], [[0, 0], [.05, .7], [1.6, 0]]); luft('lowpass', [[0, 1200], [1.2, 120]], [[0, .4], [1.4, 0]]); },
    flitz() { luft('bandpass', [[0, 500], [.3, 3600]], [[0, 0], [.08, .7], [.32, 0]], 1.6); klang('sine', [[0, 420], [.28, 1900]], [[0, 0], [.03, .16], [.28, 0]]); },
    schrei() { miau('kaya', 'fall', 0, 1.5); miau('avi', 'fall', .05, .8); },
    kasse() { [1568, 2093].forEach((f, i) => { klang('square', [[0, f]], [[0, 0], [.004, .1], [.12, 0]], i * .09); klang('sine', [[0, f * 1.5]], [[0, 0], [.004, .16], [.5, 0]], i * .09); }); luft('highpass', [[0, 5000], [.12, 8000]], [[0, .3], [.12, 0]], 1, .02); for (let i = 0; i < 6; i++) klang('triangle', [[0, 2300 + Math.random() * 1800]], [[0, 0], [.004, .1], [.09, 0]], .24 + i * .05); },
    klirr() { luft('highpass', [[0, 3200], [.3, 6800]], [[0, .7], [.06, .35], [.4, 0]]); for (let i = 0; i < 9; i++) klang('triangle', [[0, 2600 + Math.random() * 3800]], [[0, 0], [.003, .16], [.14 + Math.random() * .2, 0]], i * .03 + Math.random() * .04); },
    beben(d = 1) { klang('sine', [[0, 46], [d, 32]], [[0, 0], [.05, 1.1], [d * .7, .8], [d, 0]]); luft('lowpass', [[0, 140], [d, 90]], [[0, 0], [.05, .9], [d * .8, .6], [d, 0]]); },
    spulen(d = 1.4) { luft('bandpass', [[0, 900], [d * .5, 4200], [d, 1200]], [[0, 0], [.05, .5], [d * .9, .45], [d, 0]], 3); for (let i = 0; i < d * 26; i++) klang('sawtooth', [[0, 500 + Math.random() * 2200], [.03, 300 + Math.random() * 2600]], [[0, 0], [.004, .05], [.035, 0]], i / 26); },
    strahl(d = 2) { klang('sine', [[0, 320], [d * .5, 760], [d, 420]], [[0, 0], [.1, .14], [d * .8, .12], [d, 0]]); klang('sine', [[0, 324], [d * .5, 771], [d, 424]], [[0, 0], [.1, .14], [d * .8, .12], [d, 0]]); klang('triangle', [[0, 1200], [d, 1900]], [[0, 0], [.2, .04], [d, 0]]); },
    kleben() { for (let i = 0; i < 3; i++) luft('bandpass', [[0, 1300], [.16, 3600]], [[0, 0], [.01, 1], [.16, .3], [.18, 0]], 4, i * .2); klang('square', [[0, 140], [.05, 90]], [[0, .2], [.06, 0]], .62); },
    /* Parfümwerbung: weiches Saxofon über einem warmen Akkord */
    schmus() { [[392, .1, .95], [466.16, 1.1, .24], [440, 1.36, .3], [349.23, 1.7, 1.05], [392, 2.95, 1.7]].forEach(([f, w, d]) => { blech(f, d, w, .15, 5.2, .018); luft('bandpass', [[0, f * 3], [d, f * 3]], [[0, 0], [.05, .05], [d, 0]], 3, w); }); [98, 233.08, 293.66, 349.23].forEach((f, i) => klang('sine', [[0, f], [4.4, f]], [[0, 0], [.7, i ? .07 : .2], [3.2, i ? .05 : .15], [4.4, 0]])); },
    geige() { [[659.25, 0, .8], [622.25, .8, .4], [587.33, 1.2, .8], [523.25, 2, 1.500]].forEach(([f, w, d]) => blech(f, d, w, .13, 6.2, .02)); },
    klavier() { [523, 659, 784, 659, 880, 784, 659, 523, 587, 698, 587, 784, 659, 523].forEach((f, i) => { klang('triangle', [[0, f]], [[0, 0], [.004, .22], [.3, 0]], i * .125); klang('sine', [[0, f / 2]], [[0, 0], [.004, .16], [.22, 0]], i * .125); }); },
    /* ---- Katzapult ---- */
    boing(h = 1) { klang('sine', [[0, 150 * h], [.06, 420 * h], [.16, 260 * h], [.26, 380 * h], [.42, 300 * h]], [[0, 0], [.01, .5], [.2, .26], [.42, 0]]); klang('triangle', [[0, 300 * h], [.08, 840 * h], [.3, 520 * h]], [[0, 0], [.01, .16], [.3, 0]]); },
    pups(h = 1) { klang('sawtooth', [[0, 118 * h], [.05, 92 * h], [.12, 134 * h], [.2, 78 * h], [.34, 58 * h]], [[0, 0], [.012, .3], [.16, .24], [.34, 0]]); klang('square', [[0, 61 * h], [.16, 74 * h], [.3, 44 * h]], [[0, 0], [.02, .14], [.3, 0]]); luft('bandpass', [[0, 380], [.3, 190]], [[0, 0], [.02, .5], [.3, 0]], 1.6); },
    gummi(p) { klang('triangle', [[0, 170 + p * 240], [.07, 190 + p * 290]], [[0, 0], [.01, .1], [.08, 0]]); },
    schuss() { klang('triangle', [[0, 720], [.05, 180], [.2, 90]], [[0, .6], [.2, 0]]); luft('bandpass', [[0, 600], [.1, 3600], [.5, 700]], [[0, 0], [.03, .95], [.5, 0]], 1.1); klang('sine', [[0, 200], [.15, 60]], [[0, 1], [.2, 0]]); },
    schlitter() { luft('highpass', [[0, 1800], [.3, 900]], [[0, 0], [.03, .22], [.3, 0]], .8); },
    platsch() { luft('lowpass', [[0, 4800], [.2, 900], [.6, 300]], [[0, .95], [.18, .5], [.6, 0]]); for (let i = 0; i < 7; i++) klang('sine', [[0, 500 + Math.random() * 700], [.06, 1100 + Math.random() * 900]], [[0, 0], [.01, .11], [.07, 0]], .1 + i * .05); },
    /* Kettentreffer spielen den Refrain weiter, Ton für Ton: Wer trifft, hört das Lied */
    melodie(n) { const m = [76, 76, 79, 83, 83, 76, 76, 79, 84, 83, 83, 83, 81, 79, 81, 78, 74][(n - 1) % 17], f = 440 * 2 ** ((m - 69) / 12); glocke(f, 0, .27); glocke(f / 2, .01, .12); if (n > 4) klang('square', [[0, f / 2]], [[0, 0], [.01, .06], [.16, 0]], .03); },
    /* Ka-tza-pult! als Fanfare für den perfekten Abschuss */
    motiv() { [[76, 0, .1], [76, .115, .1], [79, .23, .42]].forEach(([m, w, d]) => { const f = 440 * 2 ** ((m - 69) / 12); klang('sawtooth', [[0, f]], [[0, 0], [.012, .11], [d, .07], [d + .12, 0]], w); klang('square', [[0, f / 2]], [[0, 0], [.012, .05], [d, .03], [d + .1, 0]], w); glocke(f * 2, w, .1); }); },
    kette(n) { const i = Math.min(n - 1, LEITER.length - 1); glocke(LEITER[i], 0, .26); if (n > 2) glocke(LEITER[Math.max(0, i - 2)], .05, .15); if (n > 4) klang('square', [[0, LEITER[i] / 2]], [[0, 0], [.01, .08], [.16, 0]], .03); },
    gurr() { klang('sine', [[0, 330], [.08, 430], [.2, 310], [.3, 420], [.42, 290]], [[0, 0], [.03, .3], [.16, .1], [.24, .3], [.42, 0]]); luft('bandpass', [[0, 2200], [.2, 3600]], [[0, .35], [.2, 0]]); },
    plopp() { klang('sine', [[0, 420], [.05, 1300]], [[0, .4], [.06, 0]]); luft('highpass', [[0, 3000], [.05, 6000]], [[0, .4], [.05, 0]]); },
    schlauch() { luft('bandpass', [[0, 260], [.35, 900], [.8, 300]], [[0, 0], [.08, .8], [.8, 0]], 3); klang('sawtooth', [[0, 90], [.3, 210], [.8, 80]], [[0, 0], [.05, .12], [.8, 0]]); },
    wuff() { for (const w of [0, .2]) { klang('sawtooth', [[0, 210], [.05, 330], [.14, 120]], [[0, 0], [.015, .3], [.15, 0]], w); luft('bandpass', [[0, 700], [.12, 400]], [[0, 0], [.02, .5], [.13, 0]], 1.4, w); } },
    /* Mäusealarm: viele kleine Töne, alle leise, weil oft mehrere Türme zugleich arbeiten */
    alarm2(art) {
      const h = .94 + Math.random() * .12; ({
        kralle() { luft('bandpass', [[0, 2600 * h], [.07, 5200]], [[0, 0], [.01, .2], [.08, 0]], 1.2); }, wurf() { klang('sine', [[0, 190 * h], [.1, 90]], [[0, 0], [.008, .3], [.13, 0]]); luft('lowpass', [[0, 900], [.1, 300]], [[0, .18], [.1, 0]]); },
        platz() { klang('sine', [[0, 130 * h], [.14, 55]], [[0, .34], [.18, 0]]); luft('lowpass', [[0, 1500], [.16, 260]], [[0, .26], [.17, 0]]); }, wasser() { luft('bandpass', [[0, 1300 * h], [.16, 2300]], [[0, 0], [.03, .14], [.19, 0]], .9); },
        eis() { [1760, 2349, 2960].forEach((f, i) => glocke(f * h, i * .05, .1)); }, laser() { klang('square', [[0, 1900 * h], [.09, 760]], [[0, .045], [.1, 0]]); }, strahl() { klang('sawtooth', [[0, 330 * h], [.3, 380]], [[0, 0], [.04, .035], [.3, 0]]); },
        pups() { klang('sawtooth', [[0, 104 * h], [.06, 84 * h], [.13, 120 * h], [.24, 62 * h]], [[0, 0], [.012, .17], [.2, .1], [.26, 0]]); }, sprung() { klang('triangle', [[0, 520 * h], [.07, 1050]], [[0, 0], [.01, .1], [.09, 0]]); }, quiek() { klang('triangle', [[0, 1500 * h], [.04, 2400 * h], [.09, 1500]], [[0, 0], [.008, .11], [.1, 0]]); },
        boss() { klang('sine', [[0, 150], [.12, 55], [.7, 32]], [[0, 0], [.006, 1], [.2, .6], [.7, 0]]); luft('lowpass', [[0, 3000], [.6, 200]], [[0, .7], [.6, 0]]); }, pling() { klang('sine', [[0, 2300 * h]], [[0, 0], [.002, .09], [.16, 0]]); klang('sine', [[0, 3710 * h]], [[0, 0], [.002, .05], [.1, 0]]); },
        durch() { klang('square', [[0, 330], [.1, 220], [.26, 150]], [[0, .13], [.27, 0]]); luft('lowpass', [[0, 1200], [.14, 250]], [[0, .4], [.15, 0]]); }, sog() { luft('bandpass', [[0, 300], [.5, 1700]], [[0, 0], [.2, .4], [.5, 0]], 2); }, knall() { klang('sine', [[0, 170 * h], [.16, 45]], [[0, .45], [.2, 0]]); luft('lowpass', [[0, 2600], [.18, 260]], [[0, .4], [.2, 0]]); },
        hoch() { [523, 659, 784, 1047].forEach((f, i) => klang('triangle', [[0, f]], [[0, 0], [.01, .2], [.17, 0]], i * .055)); }, nein() { klang('square', [[0, 196], [.12, 165]], [[0, .08], [.14, 0]]); }, los() { [392, 523].forEach((f, i) => blech(f, .16, i * .13, .12)); }, fertig() { [659, 784, 1047].forEach((f, i) => glocke(f, i * .09, .18)); }, neu() { [880, 740, 880].forEach((f, i) => klang('triangle', [[0, f]], [[0, 0], [.01, .16], [.14, 0]], i * .12)); }, biss() { klang('square', [[0, 300 * h], [.05, 170]], [[0, .07], [.07, 0]]); luft('bandpass', [[0, 1900], [.05, 900]], [[0, .16], [.06, 0]], 1.5); }, fauch() { for (const [q, o] of [[1, 0], [1.3, .05], [.75, .09]]) luft('bandpass', [[0, 2400 * q], [.16, 5200 * q], [.5, 1800 * q]], [[0, 0], [.05, .34], [.5, 0]], 1.1, o); klang('sawtooth', [[0, 190], [.4, 70]], [[0, 0], [.03, .13], [.45, 0]]); },
        lawine() { luft('lowpass', [[0, 260], [.5, 800], [1.3, 140]], [[0, 0], [.2, .6], [1.3, 0]]); klang('sine', [[0, 62], [1.1, 38]], [[0, 0], [.1, .5], [1.2, 0]]); }, mond() { [1568, 1319, 1047, 784].forEach((f, i) => glocke(f, i * .05, .14)); klang('sine', [[0, 1200], [.35, 110], [.6, 50]], [[0, 0], [.02, .3], [.6, 0]]); }, stink() { klang('sawtooth', [[0, 74], [.18, 52], [.36, 92], [.9, 36]], [[0, 0], [.02, .3], [.7, .18], [.95, 0]]); luft('lowpass', [[0, 700], [.8, 160]], [[0, .36], [.85, 0]]); }, regen() { [523, 587, 659, 784, 880, 1047, 1175].forEach((f, i) => glocke(f, i * .04, .15)); luft('bandpass', [[0, 800], [.5, 5200]], [[0, 0], [.2, .2], [.55, 0]], 1.4); },
        wolle() { luft('bandpass', [[0, 500], [.16, 1700]], [[0, 0], [.03, .22], [.18, 0]], 1.3); klang('sine', [[0, 300], [.14, 620]], [[0, 0], [.02, .16], [.17, 0]]); }, boing() { klang('triangle', [[0, 190], [.07, 420], [.16, 240], [.26, 330]], [[0, 0], [.01, .3], [.28, 0]]); }, fang() { [1047, 1319, 1568, 2093].forEach((f, i) => glocke(f, i * .045, .17)); },
        schlaf() { [784, 659, 523, 392].forEach((f, i) => glocke(f, i * .16, .14)); },
      })[art](); },
    /* Minigolf: Jeder Schläger klingt anders, p ist die Kraft von 0 bis 1 */
    golf(art, p) {
      const l = .35 + p * .65, h = .9 + Math.random() * .2; luft('bandpass', [[0, 900 + p * 1500], [.1, 500]], [[0, 0], [.012, .5 * l], [.11, 0]], 1);
      if (art === 'pfanne') { for (const [f, d, v] of [[620, .7, .3], [1490, .5, .16], [2380, .35, .1]]) klang('sine', [[0, f * h], [d, f * h * .99]], [[0, 0], [.004, v * l], [d, 0]]); klang('square', [[0, 210]], [[0, .2 * l], [.05, 0]]); }
      else if (art === 'quietsch') { klang('square', [[0, 900 * h], [.05, 1650 * h], [.13, 1100 * h]], [[0, 0], [.01, .16 * l], [.14, 0]]); klang('square', [[0, 1200 * h], [.08, 760 * h]], [[0, 0], [.01, .13 * l], [.1, 0]], .15); }
      else if (art === 'eis') { klang('triangle', [[0, 1900 * h], [.04, 1300 * h]], [[0, .35 * l], [.09, 0]]); klang('sine', [[0, 320]], [[0, .5 * l], [.08, 0]]); for (let i = 0; i < 4; i++) klang('sine', [[0, 2600 + Math.random() * 1500]], [[0, 0], [.003, .08], [.08, 0]], .03 + i * .03); }
      else if (art === 'nass') { luft('lowpass', [[0, 2600], [.16, 500]], [[0, .8 * l], [.17, 0]]); klang('sine', [[0, 260], [.09, 620]], [[0, 0], [.02, .25 * l], [.1, 0]], .02); }
      else if (art === 'saug') { luft('bandpass', [[0, 300], [.2, 1500], [.45, 500]], [[0, 0], [.04, .7 * l], [.45, 0]], 2.5); klang('sine', [[0, 150], [.1, 520]], [[0, .4 * l], [.12, 0]]); }
      else if (art === 'gitarre') { for (const [f, w] of [[110, 0], [165, .012], [220, .024], [277, .036], [330, .048]]) klang('sawtooth', [[0, f * (p > .6 ? 1.335 : 1)], [.6, f * (p > .6 ? 1.33 : .997)]], [[0, 0], [.006, .13 * l], [.7, 0]], w); }
      else if (art === 'laser') { klang('sawtooth', [[0, 1400 * h], [.22, 180]], [[0, 0], [.01, .2 * l], [.24, 0]]); klang('sine', [[0, 90], [.3, 130]], [[0, 0], [.05, .3 * l], [.32, 0]]); }
      else if (art === 'dumpf') { klang('sine', [[0, 210 * h], [.09, 90]], [[0, .9 * l], [.13, 0]]); luft('lowpass', [[0, 1200], [.08, 300]], [[0, .7 * l], [.09, 0]]); }
      else { klang('triangle', [[0, 760 * h], [.03, 420 * h]], [[0, .75 * l], [.07, 0]]); klang('sine', [[0, 240 * h], [.05, 150]], [[0, .6 * l], [.09, 0]]); }
    },
    golfBande(metall, s) { s = Math.min(1, s); const h = .92 + Math.random() * .16; if (metall) { klang('sine', [[0, 1760 * h]], [[0, 0], [.003, .2 * s + .04], [.3, 0]]); klang('sine', [[0, 2930 * h]], [[0, 0], [.003, .1 * s + .02], [.18, 0]]); } else { klang('triangle', [[0, 430 * h], [.03, 260 * h]], [[0, .4 * s + .06], [.06, 0]]); klang('sine', [[0, 170 * h]], [[0, .45 * s], [.07, 0]]); } },
    /* Ball fällt ins Loch: klack, klack, plopp, und eine kleine Belohnung */
    golfLoch() { for (const [f, w, v] of [[300, 0, .5], [240, .07, .4], [190, .13, .3]]) klang('triangle', [[0, f], [.03, f * .7]], [[0, v], [.05, 0]], w); klang('sine', [[0, 380], [.06, 880]], [[0, 0], [.01, .35], [.08, 0]], .19); [784, 988, 1319].forEach((f, i) => glocke(f, .26 + i * .075, .2)); },
    karton() { luft('lowpass', [[0, 1500], [.12, 300]], [[0, .9], [.13, 0]]); klang('square', [[0, 120], [.07, 70]], [[0, .16], [.08, 0]]); luft('lowpass', [[0, 900], [.1, 200]], [[0, .5], [.1, 0]], 1, .16); },
    klick() { klang('triangle', [[0, 520], [.04, 700]], [[0, .16], [.06, 0]]); },
  };
})();
