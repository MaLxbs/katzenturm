'use strict';
/* Alle fünf Meter eine Station: Wissensfrage oder Minispiel. Wer es schafft, sucht sich einen Boost aus. Das Spiel steht so lange. */
const Station = (() => {
  const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  const BOOST = {
    xxl: ['XXL-Katze', 'Die nächste ist riesig und breit', '<path d="M8 40c-4-14 2-24 16-24s20 10 16 24z"/><path d="M10 20 8 6l10 8zM38 20l2-14-10 8z"/><circle cx="18" cy="26" r="2.6" fill="#0d2b33"/><circle cx="30" cy="26" r="2.6" fill="#0d2b33"/>'],
    zeit: ['Zeitlupe', 'Der Kran schläft fast ein', '<circle cx="24" cy="25" r="17"/><path d="M24 14v12l8 5" fill="none" stroke="#0d2b33" stroke-width="4" stroke-linecap="round"/>'],
    kleber: ['Klebepfoten', 'Vier Katzen rutschen in die Mitte', '<ellipse cx="24" cy="31" rx="13" ry="10"/><circle cx="9" cy="21" r="5"/><circle cx="18" cy="12" r="5.500"/><circle cx="30" cy="12" r="5.500"/><circle cx="39" cy="21" r="5"/>'],
    leben: ['Extraleben', 'Ein Herz mehr', '<path d="M24 42C-4 24 8 4 24 15 40 4 52 24 24 42z"/>'],
    express: ['Express-Lieferung', 'Drei Katzen landen von selbst', '<path d="M24 3c9 8 10 20 6 31H18C14 23 15 11 24 3z"/><path d="M17 25 8 36l9-1zM31 25l9 11-9-1zM20 37l4 9 4-9z"/><circle cx="24" cy="18" r="4" fill="#0d2b33"/>'],
    minze: ['Katzenminze', 'Sofort in den Rausch', '<path d="M24 45V20" stroke="#ffcf2b" stroke-width="4"/><path d="M24 24C8 24 6 12 6 6c12 0 18 6 18 18zM24 34c14 0 18-9 18-16-11 0-18 5-18 16z"/>'],
  };
  let offen = false, plan = [], ende = null, art = 0;
  const bald = (ms, f) => plan.push(setTimeout(f, ms)), weg = () => { plan.forEach(clearTimeout); plan = []; }, bild = (n, k = 'figur') => { const i = el('img', k); i.src = `katzen/${n}.webp`; i.alt = ''; return i; };
  const misch = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function karte(titel, katze) { const k = el('div', 'stkarte'); k.append(bild(katze), el('p', 'sttitel', titel)); $('station').replaceChildren(k); return k; }
  function uhr(k, s, aus) { const u = el('div', 'uhr'), b = el('i'); u.append(b); k.append(u); b.style.animationDuration = s + 's'; bald(s * 1000, aus); return u; }
  function start(meter, leben, fertig) { offen = true; ende = fertig; $('station').hidden = false; art++; const quiz = art % 2 === 1; Ton.tusch(); (quiz ? frage : [maus, becher, gurke][Math.floor(art / 2) % 3])(meter, leben); }
  function schluss(b) { weg(); offen = false; $('station').hidden = true; $('station').replaceChildren(); Stimme.still(); const f = ende; ende = null; if (f) f(b); }

  function frage(meter, leben) {
    const da = Liste.merk.fragen || []; let frei = FRAGEN.map((_, i) => i).filter(i => !da.includes(i)); if (!frei.length) { frei = FRAGEN.map((_, i) => i); Liste.merk.fragen = []; } const nr = frei[Math.floor(Math.random() * frei.length)], [f, r, a, b] = FRAGEN[nr]; Liste.merk.fragen = [...(Liste.merk.fragen || []), nr]; Liste.sichern(); Stimme.holen('f' + nr);
    const k = karte(`Wissensfrage bei ${meter} m`, 'avi-koch'); k.append(el('h2', '', f)); const l = el('div', 'antworten'); let zu = false;
    const auf = (knopf, ok) => { if (zu) return; zu = true; weg(); for (const x of l.children) { x.disabled = true; if (x.textContent === r) x.classList.add('ja'); } if (knopf && !ok) knopf.classList.add('nein'); u.classList.add('halt'); ok ? geschafft(k, leben) : daneben(k, knopf ? 'falsch' : 'zeit'); };
    for (const t of misch([r, a, b])) { const x = el('button', 'antwort', t); x.type = 'button'; x.onclick = () => auf(x, t === r); l.append(x); } k.append(l); const u = uhr(k, 16, () => auf(null, false)); Stimme.sag('ansager', 'frage', () => { if (!zu) Stimme.sag('avi', 'f' + nr); });
  }
  function daneben(k, ton) { k.classList.add('zitter'); Ton.troete(); bald(250, () => Stimme.sag('ansager', ton)); const p = el('p', 'stfolge', ton === 'falsch' ? 'Leider falsch. Kein Boost, weiter geht’s!' : ton === 'zeit' ? 'Zu langsam. Kein Boost, weiter geht’s!' : 'Das war wohl nix. Weiter geht’s!'); k.append(p); bald(2300, () => schluss('')); }
  function geschafft(k, leben, ton = 'richtig') {
    Ton.jubel(); bald(200, () => Stimme.sag('ansager', ton)); k.classList.add('jubel'); bald(1250, () => {
      const l = misch(Object.keys(BOOST).filter(b => b !== 'leben' || leben < 3)).slice(0, 3); if (leben < 3 && !l.includes('leben') && leben === 1) l[0] = 'leben'; const n = karte('Such dir einen Boost aus', 'maja-super'), w = el('div', 'boosts');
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
  return { start, schluss, BOOST, get offen() { return offen; }, test: a => { art = a; } };
})();
