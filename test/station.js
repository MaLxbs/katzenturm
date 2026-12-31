'use strict';
/* Alle fünf Meter eine Station: per Zufall Wissensfrage oder eins von sieben Minispielen. Wer es schafft, sucht sich einen Boost aus,
   wer nicht, dreht am Sabotage-Rad. Das Spiel steht so lange. */
const Station = (() => {
  const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  const BOOST = {
    xxl: ['XXL-Katze', 'Riesig, breit und zählt doppelt', '<path d="M8 40c-4-14 2-24 16-24s20 10 16 24z"/><path d="M10 20 8 6l10 8zM38 20l2-14-10 8z"/><circle cx="18" cy="26" r="2.6" fill="#0d2b33"/><circle cx="30" cy="26" r="2.6" fill="#0d2b33"/>'],
    zeit: ['Zeitlupe', 'Der Kran schläft fast ein', '<circle cx="24" cy="25" r="17"/><path d="M24 14v12l8 5" fill="none" stroke="#0d2b33" stroke-width="4" stroke-linecap="round"/>'],
    kleber: ['Klebepfoten', 'Vier Katzen rutschen in die Mitte', '<ellipse cx="24" cy="31" rx="13" ry="10"/><circle cx="9" cy="21" r="5"/><circle cx="18" cy="12" r="5.500"/><circle cx="30" cy="12" r="5.500"/><circle cx="39" cy="21" r="5"/>'],
    leben: ['Extraleben', 'Ein Herz mehr', '<path d="M24 42C-4 24 8 4 24 15 40 4 52 24 24 42z"/>'],
    express: ['Express-Lieferung', 'Drei Katzen landen von selbst', '<path d="M24 3c9 8 10 20 6 31H18C14 23 15 11 24 3z"/><path d="M17 25 8 36l9-1zM31 25l9 11-9-1zM20 37l4 9 4-9z"/><circle cx="24" cy="18" r="4" fill="#0d2b33"/>'],
    minze: ['Katzenminze', 'Sofort in den Rausch', '<path d="M24 45V20" stroke="#ffcf2b" stroke-width="4"/><path d="M24 24C8 24 6 12 6 6c12 0 18 6 18 18zM24 34c14 0 18-9 18-16-11 0-18 5-18 16z"/>'],
    zwilling: ['Zwillinge', 'Drei Katzen lang kommt jede im Doppelpack', '<path d="M3 38C-1 24 4 17 14 17s14 7 11 21z"/><path d="M5 19 4 7l8 6zM22 18l2-11-8 6z"/><path d="M25 42c-4-14 1-21 10-21s14 7 11 21z" stroke="#ffcf2b" stroke-width="2"/><path d="M27 23l-1-12 8 6zM43 22l2-11-8 6z"/><g fill="#0d2b33"><circle cx="10" cy="26" r="2.200"/><circle cx="18" cy="26" r="2.200"/><circle cx="31" cy="30" r="2.200"/><circle cx="40" cy="30" r="2.200"/></g>'],
    gold: ['Goldrausch', 'Fünf goldene Katzen. Jede bringt 5 bis 10 Sticks', '<g fill="none" stroke-linecap="round"><path d="M10 40 30 14M22 43l17-23M6 28 20 9" stroke="#a8461f" stroke-width="8"/><path d="M11 35l5 4M18 26l5 4M25 17l5 4M25 36l5 4M32 27l5 4M8 21l5 4M14 13l5 4" stroke="#0d2b33" stroke-width="2.500"/></g><path d="M40 2l2.500 6.500L49 11l-6.500 2.500L40 20l-2.500-6.500L31 11l6.500-2.500z" fill="#fffdf8"/>'],
    navi: ['Katzen-Navi', 'Vier Katzen lang: Wird die Linie grün, tippen!', '<path d="M24 46C13 33 8 26 8 19a16 16 0 0 1 32 0c0 7-5 14-16 27z"/><path d="M10 14 9 2l10 6zM38 14l1-12-10 6z"/><circle cx="24" cy="19" r="9" fill="#fffdf8"/><circle cx="24" cy="19" r="4" fill="#0d2b33"/>'],
    stramm: ['Strammstehen', 'Feldwebel Maja brüllt, bis der Turm gerade steht', '<path d="M6 19h9L38 7v34L15 29H6z"/><path d="M11 30h8l3 13h-8z"/><path d="M42 17c4 4 4 10 0 14" fill="none" stroke="#0d2b33" stroke-width="3.500" stroke-linecap="round"/>'],
    tuete: ['Wundertüte', 'Zwei Boosts auf einmal. Welche? Tja.', '<path d="M7 16h34l-4 29H11z"/><path d="M7 16l5-8 6 6 6-8 6 8 6-6 5 8z" fill="#a82517"/><path d="M19 26c0-7 11-7 11 0 0 4-5.500 4-5.500 8" fill="none" stroke="#fffdf8" stroke-width="3.500" stroke-linecap="round"/><circle cx="24.500" cy="39" r="2.300" fill="#fffdf8"/>'],
  };
  /* Sabotage: [Name, Erklärung, Farbe, Zeichen, Katzen lang] */
  const SAB = {
    turbo: ['Kaffee-Kran', 'Drei Katzen lang schwingt der Kran wie verrückt.', '#e8412f', '☕', 3], nebel: ['Nebel', 'Drei Katzen lang siehst du fast nichts.', '#7f9bb0', '🌫️', 3], kopf: ['Kopfstand', 'Zwei Katzen lang steht alles auf dem Kopf.', '#8a4fb0', '🙃', 2],
    seife: ['Seifenpfoten', 'Drei Katzen lang rutscht jede beim Landen weiter.', '#2f7fd6', '🧼', 3], mini: ['Winzling', 'Als Nächstes kommt ein Winzling. Darauf ist kaum Platz.', '#46a072', '🐜', 1], dunkel: ['Licht aus', 'Drei Katzen lang hast du nur eine Taschenlampe.', '#1c2440', '🔦', 3],
  };
  const EIGEN = { BOOST, SAB, vorn: '' }; let W = EIGEN;      // jedes Spiel bringt eigene Boosts und Sabotagen mit
  let offen = false, plan = [], ende = null, art = -1, letzte = [], boostAlt = [], hilfe = 0, benutzt = false;
  const bald = (ms, f) => plan.push(setTimeout(f, ms)), weg = () => { plan.forEach(clearTimeout); plan = []; }, bild = (n, k = 'figur') => { const i = el('img', k); i.src = `katzen/${n}.webp`; i.alt = ''; return i; };
  const misch = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function karte(titel, katze) { const k = el('div', 'stkarte'); k.append(bild(katze), el('p', 'sttitel', titel)); $('station').replaceChildren(k); return k; }
  function uhr(k, s, aus) { const u = el('div', 'uhr'), b = el('i'); u.append(b); k.append(u); b.style.animationDuration = s + 's'; bald(s * 1000, aus); return u; }
  const SPIELE = { maus, becher, gurke, suche, schnurren, melodie, stopp };
  /* fj: Frage-Joker übrig; fertig(boost, sabotage, jokerBenutzt) */
  function start(meter, leben, fj, fertig, eigene = EIGEN) {
    W = eigene; offen = true; ende = fertig; hilfe = fj; benutzt = false; $('station').hidden = false; Ton.tusch(); if (W.flug) { const n = art === -1 ? Flugspiele.naechstes() : art; art = -1; Flugspiele.starten(n, { el, karte, uhr, bald, weg, bild, misch, joker: jokerknopf, geschafft: (k, t) => geschafft(k, leben, t), daneben }); return; } const alle = ['frage', 'frage', 'frage', 'frage', ...Object.keys(SPIELE)].filter(n => n === 'frage' ? letzte[0] !== 'frage' || letzte[1] !== 'frage' : !letzte.slice(0, 3).includes(n)); const n = art === -1 ? alle[Math.floor(Math.random() * alle.length)] : art; art = -1; letzte.unshift(n); letzte.length = Math.min(4, letzte.length); (n === 'frage' ? frage : SPIELE[n])(meter, leben);
  }
  function schluss(b, sab = '') { weg(); offen = false; $('station').hidden = true; $('station').replaceChildren(); Stimme.still(); const f = ende; ende = null; if (f) f(b, sab, benutzt); }

  function frage(meter, leben) {
    const da = Liste.merk.fragen || []; let frei = FRAGEN.map((_, i) => i).filter(i => !da.includes(i)); if (!frei.length) { frei = FRAGEN.map((_, i) => i); Liste.merk.fragen = []; } const nr = frei[Math.floor(Math.random() * frei.length)], [f, r, a, b] = FRAGEN[nr]; Liste.merk.fragen = [...(Liste.merk.fragen || []), nr]; Liste.sichern(); Stimme.holen('f' + nr);
    const k = karte(`Wissensfrage bei ${meter} m`, 'avi-koch'); k.append(el('h2', '', f)); const l = el('div', 'antworten'); let zu = false;
    const auf = (knopf, ok) => { if (zu) return; zu = true; weg(); for (const x of l.children) { x.disabled = true; if (x.textContent === r) x.classList.add('ja'); } if (knopf && !ok) knopf.classList.add('nein'); u.classList.add('halt'); ok ? geschafft(k, leben) : daneben(k, knopf ? 'falsch' : 'zeit'); };
    for (const t of misch([r, a, b])) { const x = el('button', 'antwort', t); x.type = 'button'; x.onclick = () => auf(x, t === r); l.append(x); } k.append(l);
    if (hilfe) { const j = el('button', 'fjoker'); j.type = 'button'; j.append(Joker.bild('frage'), el('span', '', 'Joker: Maja fragen')); j.onclick = () => { if (zu) return; hilfe = 0; benutzt = true; weg(); u.classList.add('halt'); j.disabled = true; const m = bild('maja', 'schubser'); k.append(m); Ton.flitz(); Stimme.sag('station', 'fjoker'); [...l.children].filter(x => x.textContent !== r).forEach((x, i) => bald(520 + i * 520, () => { x.disabled = true; x.classList.add('runter'); Ton.zisch(); bald(330, () => Ton.plumps(.6)); })); bald(1900, () => { m.classList.add('fertig'); }); }; k.append(j); }
    const u = uhr(k, 16, () => auf(null, false)); Stimme.sag('ansager', 'frage', () => { if (!zu) Stimme.sag('avi', 'f' + nr); });
  }
  /* Frage-Joker: Maja kommt ins Bild geschossen; was sie dann anstellt, sagt die Frage selbst */
  function jokerknopf(k, tun) {
    if (!hilfe) return; const j = el('button', 'fjoker'); j.type = 'button'; j.append(Joker.bild('frage'), el('span', '', 'Joker: Maja fragen')); j.onclick = () => { hilfe = 0; benutzt = true; weg(); j.disabled = true; const m = bild('maja', 'schubser'); k.append(m); Ton.flitz(); Stimme.sag('station', 'fjoker'); tun(); bald(1900, () => m.classList.add('fertig')); }; k.append(j);
  }
  function daneben(k, ton) { k.classList.add('zitter'); Ton.troete(); bald(250, () => Stimme.sag('ansager', ton)); k.append(el('p', 'stfolge', ton === 'falsch' ? 'Leider falsch!' : ton === 'zeit' ? 'Zu langsam!' : 'Das war wohl nix!')); bald(ton === 'falsch' ? 1900 : 1500, rad); }
  /* Verloren: Das Glücksrad sucht die Sabotage aus */
  function rad() {
    const SAB = W.SAB, l = Object.keys(SAB), n = Math.floor(Math.random() * l.length), id = l[n], k = karte('Du wirst sabotiert!', 'kaya-pirat'), w = el('div', 'rad'), d = el('div', 'scheibe'); k.classList.add('sabotage'); d.style.background = `conic-gradient(${l.map((x, i) => `${SAB[x][2]} ${i * 60}deg ${(i + 1) * 60}deg`).join(',')})`; l.forEach((x, i) => { const z = el('span', '', SAB[x][3]); z.style.transform = `rotate(${i * 60 + 30}deg) translateY(-84px)`; d.append(z); }); w.append(d, el('i', 'zeiger')); k.append(w); const h = el('h2', '', 'Das Rad dreht sich …'), p = el('p', 'stfolge', '\u00a0'); k.append(h, p); Stimme.sag('ansager', 'sabotage');
    const ziel = 360 * 5 - (n * 60 + 30) + (Math.random() - .5) * 36; requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = `rotate(${ziel}deg)`; })); for (let i = 0, t = 0; i < 26; i++) { t += 40 + i * i * .34; bald(t, () => Ton.tick(1.3)); }
    bald(2700, () => { h.textContent = SAB[id][0] + '!'; p.textContent = SAB[id][1]; k.classList.add('zitter'); Ton.duester(); bald(350, () => Stimme.sag('ansager', W.vorn + 's_' + id, () => { if (offen) bald(150, () => Stimme.sag('station', 'verirrt')); })); const b = el('button', 'knopf', 'Na gut'); b.type = 'button'; b.onclick = () => schluss('', id); k.append(b); bald(6500, () => schluss('', id)); });
  }
  function geschafft(k, leben, ton = 'richtig') {
    Ton.jubel(); bald(200, () => Stimme.sag('ansager', ton)); k.classList.add('jubel'); bald(1250, () => {
      /* Drei von elf, und nie einer, den es schon beim letzten Mal gab. Ausnahme: das Herz, wenn nur noch eins da ist. */
      const BOOST = W.BOOST, l = misch(Object.keys(BOOST).filter(b => !boostAlt.includes(b) && (b !== 'leben' || leben < 3))).slice(0, 3); if (leben === 1 && BOOST.leben && !l.includes('leben')) l[Math.floor(Math.random() * 3)] = 'leben'; boostAlt = [...l]; for (const b of l) for (const v of { xxl: [], minze: [], navi: ['navi_start', 'navi_ziel', 'navi_neu', 'navi_wenden'], stramm: ['stramm'] }[W.vorn ? '' : b] || [W.vorn + 'b_' + b]) Stimme.holen(v); if (l.includes('tuete') && !W.vorn) Stimme.holen('stramm'); const n = karte('Such dir einen Boost aus', 'maja-super'), w = el('div', 'boosts');
      l.forEach((b, i) => { const x = el('button', 'boost'); x.type = 'button'; x.style.animationDelay = i * .09 + 's'; x.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${BOOST[b][2]}</svg>`; x.append(el('b', '', BOOST[b][0]), el('span', '', BOOST[b][1])); x.onclick = () => { Ton.held(); [...w.children].forEach(y => { y.disabled = true; y.classList.toggle('blass', y !== x); }); x.classList.add('gewaehlt'); bald(520, () => schluss(b)); }; w.append(x); }); n.append(w); Stimme.sag('ansager', 'waehle');
    });
  }
  const spielkarte = (meter, was, katze) => { const k = karte(`Minispiel bei ${meter} m`, katze); k.append(el('h2', '', was)); const f = el('div', 'feld'); k.append(f); Stimme.sag('ansager', 'spiel'); return [k, f]; };
  const fassen = (e, f) => { const los = x => { x.preventDefault(); x.stopPropagation(); f(x); }; e.addEventListener('pointerdown', los); e.addEventListener('click', x => { if (x.detail === 0) los(x); }); };

  /* 1: Mäuse fangen */
  function maus(meter, leben) {
    const [k, f] = spielkarte(meter, 'Fang 7 Mäuse!', 'kaya-loewe'), z = el('p', 'stand', '0 von 7'); let n = 0, zu = false; k.append(z); const u = uhr(k, 9, () => { if (!zu) { zu = true; f.replaceChildren(); daneben(k, 'schade'); } });
    const neu = () => { if (zu) return; const m = el('button', 'maus'); m.type = 'button'; m.setAttribute('aria-label', 'Maus'); m.innerHTML = '<svg viewBox="0 0 60 44"><path d="M50 32c9 0 9-14 2-14" fill="none" stroke="#e89aa5" stroke-width="3.500" stroke-linecap="round"/><path d="M4 32C6 18 18 10 32 12c12 2 20 10 19 20z" fill="#8b98a3"/><circle cx="22" cy="13" r="8" fill="#a8b4be"/><circle cx="22" cy="13" r="4.500" fill="#e89aa5"/><circle cx="12" cy="25" r="2.600" fill="#0d2b33"/><circle cx="4" cy="31" r="3" fill="#e8412f"/></svg>'; m.style.left = 4 + Math.random() * 72 + '%'; m.style.top = 4 + Math.random() * 66 + '%'; if (Math.random() < .5) m.style.scale = '-1 1';
      const t = setTimeout(() => { if (m.isConnected) { m.remove(); neu(); } }, 1150); plan.push(t); fassen(m, () => { clearTimeout(t); if (zu || !m.isConnected) return; Ton.quiek(); try { navigator.vibrate && navigator.vibrate(12); } catch { /* egal */ } m.classList.add('platt'); setTimeout(() => m.remove(), 160); z.textContent = `${++n} von 7`; if (n >= 7) { zu = true; weg(); u.classList.add('halt'); geschafft(k, leben, 'geschafft'); } else neu(); }); f.append(m); };
    bald(500, () => { neu(); neu(); });
  }
  /* 2: Hütchenspiel: Unter welchem Becher sitzt Maja? */
  function becher(meter, leben) {
    const [k, f] = spielkarte(meter, 'Wo ist Maja?', 'maja'); f.classList.add('tisch'); const l = [0, 1, 2].map(i => { const b = el('button', 'becher'); b.type = 'button'; b.setAttribute('aria-label', 'Becher'); b.innerHTML = '<svg viewBox="0 0 80 96"><path d="M16 6h48l14 84H2z" fill="#e8412f"/><path d="M12 32h56l4 22H8z" fill="#fffdf8"/><path d="M0 84h80v10H0z" fill="#b62e1f"/><path d="M22 6h12L26 84H8z" fill="#fff" opacity=".18"/></svg>'; b.platz = i; b.style.setProperty('--p', i); f.append(b); return b; });
    const ziel = l[Math.floor(Math.random() * 3)], m = bild('maja', 'versteck'); m.style.setProperty('--p', ziel.platz); f.prepend(m); let bereit = false, zu = false; ziel.classList.add('hoch'); bald(1100, () => { ziel.classList.remove('hoch'); Ton.plumps(.5); });
    const n = 7, dauer = Math.max(210, 380 - meter * 5); f.style.setProperty('--d', dauer + 'ms'); for (let i = 0; i < n; i++) bald(1700 + i * (dauer + 40), () => { m.style.opacity = 0; const [a, b] = misch([...l]); [a.platz, b.platz] = [b.platz, a.platz]; for (const x of l) x.style.setProperty('--p', x.platz); Ton.zisch(); });
    bald(1750 + n * (dauer + 40), () => { bereit = true; k.querySelector('h2').textContent = 'Tipp auf den Becher!'; f.classList.add('waehl'); });
    for (const b of l) b.onclick = () => { if (!bereit || zu) return; zu = true; weg(); m.style.setProperty('--p', ziel.platz); m.style.opacity = 1; ziel.classList.add('hoch'); if (b !== ziel) b.classList.add('hoch'); Ton.miau('maja', b === ziel ? 'froh' : 'kurz'); bald(500, () => b === ziel ? geschafft(k, leben, 'geschafft') : daneben(k, 'schade')); };
  }
  /* 3: Reaktion: tippen, sobald die Gurke auftaucht */
  function gurke(meter, leben) {
    const [k, f] = spielkarte(meter, 'Warte auf die Gurke …', 'kaya-pirat'); f.classList.add('warte'); const b = el('button', 'flaeche', 'Noch nicht!'); b.type = 'button'; f.append(b); let t0 = 0, zu = false;
    bald(1700 + Math.random() * 2600, () => { t0 = performance.now(); f.classList.add('jetzt'); b.innerHTML = '<svg viewBox="0 0 120 60"><path d="M6 36C4 14 34 6 66 10c30 4 50 10 48 26-2 14-32 18-62 18S8 54 6 36z" fill="#2f8a4a"/><path d="M14 30c4-12 28-16 52-13 22 3 38 8 40 14-24-8-66-9-92-1z" fill="#5cb872"/><circle cx="52" cy="30" r="4" fill="#0d2b33"/><circle cx="72" cy="30" r="4" fill="#0d2b33"/><path d="M54 41q8 6 16 0" fill="none" stroke="#0d2b33" stroke-width="3" stroke-linecap="round"/></svg>JETZT!'; Ton.alarm(); bald(1200, () => fertig(false, 'Eingeschlafen?')); });
    const fertig = (ok, t) => { if (zu) return; zu = true; weg(); k.querySelector('h2').textContent = t; bald(250, () => ok ? geschafft(k, leben, 'geschafft') : daneben(k, 'schade')); }; fassen(b, () => { if (!t0) return fertig(false, 'Zu früh!'); const ms = Math.round(performance.now() - t0); fertig(ms <= 620, `${ms} Millisekunden${ms <= 620 ? '!' : ', zu langsam'}`); });
  }
  /* 4: Eine von zwölf ist anders */
  function suche(meter, leben) {
    const [k, f] = spielkarte(meter, 'Finde die falsche Katze!', 'avi-astronaut'), [a, b] = [['avi', 'avi-cool'], ['kaya', 'kaya-pirat'], ['maja', 'maja-taucher'], ['avi', 'avi-koch'], ['kaya', 'kaya-loewe'], ['maja', 'maja-biene']][Math.floor(Math.random() * 6)], n = Math.floor(Math.random() * 12); let zu = false; f.classList.add('gitter'); const u = uhr(k, Math.max(3.500, 7 - meter * .1), () => { if (!zu) { zu = true; f.children[n].classList.add('treffer'); daneben(k, 'schade'); } });
    for (let i = 0; i < 12; i++) { const x = el('button', 'kachel'); x.type = 'button'; x.setAttribute('aria-label', i === n ? 'Katze mit Kostüm' : 'Katze'); const m = bild(i === n ? b : a, ''); m.style.transform = `rotate(${(Math.random() - .5) * 50}deg) scale(${Math.random() < .5 ? -1 : 1},1)`; x.append(m); fassen(x, () => { if (zu) return; zu = true; weg(); u.classList.add('halt'); f.children[n].classList.add('treffer'); bald(300, () => i === n ? geschafft(k, leben, 'geschafft') : daneben(k, 'schade')); }); f.append(x); }
  }
  /* 5: streicheln, bis sie schnurrt */
  function schnurren(meter, leben) {
    const [k, f] = spielkarte(meter, 'Streichle Kaya, so schnell du kannst!', 'maja'), b = bild('nah-kaya-base', 'streichel'), l = el('div', 'laune'), z = el('i'); l.append(z); f.classList.add('decke'); f.append(b, l); let p = 0, zu = false, x0 = null, wann = 0; const u = uhr(k, 6.500, () => { if (!zu) { zu = true; daneben(k, 'schade'); } });
    const mehr = d => { if (zu) return; p = Math.min(1, p + d); z.style.transform = `scaleX(${p})`; b.style.transform = `scale(${1 + p * .06}) rotate(${Math.sin(p * 40) * 2}deg)`; if (performance.now() - wann > 420) { wann = performance.now(); Ton.schnurren(.5); const h = el('span', 'herzchen', '❤'); h.style.left = 20 + Math.random() * 60 + '%'; f.append(h); setTimeout(() => h.remove(), 800); } if (p >= 1) { zu = true; weg(); u.classList.add('halt'); geschafft(k, leben, 'geschafft'); } };
    f.addEventListener('pointerdown', e => { e.preventDefault(); x0 = [e.clientX, e.clientY]; mehr(.045); }); f.addEventListener('pointermove', e => { if (x0 && (e.buttons || e.pointerType === 'touch')) { const d = Math.hypot(e.clientX - x0[0], e.clientY - x0[1]); x0 = [e.clientX, e.clientY]; mehr(Math.min(.05, d / 3600)); } });
  }
  /* 6: Katzen-Melodie nachspielen */
  function melodie(meter, leben) {
    const [k, f] = spielkarte(meter, 'Hör zu und mach es nach!', 'kaya-einhorn'), l = ['avi', 'kaya', 'maja'], folge = Array.from({ length: Math.min(6, 3 + Math.floor(meter / 10)) }, () => l[Math.floor(Math.random() * 3)]), z = el('p', 'stand', 'Erst zuhören …'); let dran = -1, zu = false; f.classList.add('band'); k.append(z);
    const kn = {}, sing = n => { Ton.miau(n, 'kurz', 0, 1.300, { avi: .7, kaya: 1, maja: 1.300 }[n]); kn[n].classList.remove('singt'); void kn[n].offsetWidth; kn[n].classList.add('singt'); }; for (const n of l) { const b = kn[n] = el('button', 'saenger'); b.type = 'button'; b.setAttribute('aria-label', n); b.append(bild(n, '')); fassen(b, () => { if (dran < 0 || zu) return; sing(n); if (n !== folge[dran]) { zu = true; weg(); bald(450, () => daneben(k, 'schade')); return; } z.textContent = `${++dran} von ${folge.length}`; if (dran >= folge.length) { zu = true; weg(); bald(500, () => geschafft(k, leben, 'geschafft')); } }); f.append(b); }
    folge.forEach((n, i) => bald(1500 + i * 620, () => sing(n))); bald(1500 + folge.length * 620, () => { dran = 0; z.textContent = 'Jetzt du!'; f.classList.add('dran'); uhr(k, 9, () => { if (!zu) { zu = true; daneben(k, 'schade'); } }); });
  }
  /* 7: im grünen Bereich anhalten, dreimal */
  function stopp(meter, leben) {
    const [k, f] = spielkarte(meter, 'Triff dreimal das Futter!', 'avi-koch'), g = el('div', 'gruen'), m = bild('maja', 'laeufer'), z = el('p', 'stand', '0 von 3'); f.classList.add('bahn'); f.append(g, m); k.append(z); let n = 0, zu = false, t0 = performance.now(), breite = 24, wo = 0; const neu = () => { breite = [26, 21, 17][n]; wo = 8 + Math.random() * (84 - breite); g.style.left = wo + '%'; g.style.width = breite + '%'; }, ort = () => { const q = ((performance.now() - t0) / 1000 * (.62 + n * .14 + meter * .008)) % 2; return 6 + 88 * (q < 1 ? q : 2 - q); }; neu(); const lauf = () => { if (zu || !m.isConnected) return; m.style.left = ort() + '%'; requestAnimationFrame(lauf); }; lauf(); const u = uhr(k, 10, () => { if (!zu) { zu = true; daneben(k, 'schade'); } });
    fassen(f, () => { if (zu) return; const x = ort(); if (x >= wo - 1.500 && x <= wo + breite + 1.500) { n++; z.textContent = `${n} von 3`; Ton.genau(n); g.classList.remove('gut'); void g.offsetWidth; g.classList.add('gut'); if (n >= 3) { zu = true; weg(); u.classList.add('halt'); bald(250, () => geschafft(k, leben, 'geschafft')); } else neu(); } else { zu = true; weg(); u.classList.add('halt'); m.style.left = x + '%'; bald(300, () => daneben(k, 'schade')); } });
  }
  return { start, schluss, BOOST, SAB, rad, get offen() { return offen; }, test: a => { art = a; } };
})();
