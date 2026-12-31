'use strict';
/* Das Schmankerl-Album: zwölf bayerische Fundstücke, die unterwegs in der Luft hängen. Gesammelt wird je Spielername, es steht im Konto neben den Jokern. */
const Album = (() => {
  const { fl, st, kr, breze, krug, rauten } = Welten, $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  /* gemalt in einem Feld von etwa 48 mal 48 um den Nullpunkt */
  const TEILE = {
    a1: ['Breze', 'Frisch. Bis Avi draufsitzt.', () => breze(0, 2, .5, '#b5651d')],
    a2: ['Weißwurst', 'Nur bis zum Zwölfeläuten.', () => { c().rotate(-.5); st('#d9d2c0', 17, 'M-14 4Q0-6 14 4'); st('#f4eee0', 13, 'M-14 4Q0-6 14 4'); for (const x of [-7, 0, 7]) kr('#7fae5a', x, -1 + Math.abs(x) * .25, 1.100); st('#c9c0aa', 2.500, 'M-22 7l-4 2M22 7l4 2'); }],
    a3: ['Lebkuchenherz', 'Aufschrift: „I mog di. Vielleicht.“', () => { st('#e8412f', 2.500, 'M-12-14Q0-34 12-14'); fl('#8a4a1a', 'M0 22Q-26 4-22-9-15-22 0-10 15-22 22-9 26 4 0 22z'); st('#fff', 2, 'M0 17Q-21 3-18-7-13-16 0-6 13-16 18-7 21 3 0 17z'); text('Miau', 0, 2, 9, '#ff9ac0'); }],
    a4: ['Kuhglocke', 'Bitte nicht nachts um drei.', () => { st('#7a4a2a', 5, 'M-10-16q10-10 20 0'); fl('#ffcf2b', 'M-10-14H10l7 26h-34z'); fl('#d99a08', 'M-18 10h36v5h-36z'); kr('#a87400', 0, 18, 4.500); fl('#e8412f', 'M-3-4h6v4h4v6h-4v4h-6v-4h-4V0h4z'); }],
    a5: ['Hut mit Gamsbart', 'Der Bart ist nicht von Kaya. Angeblich.', () => { fl('#3f6b48', 'M-15 6q-2-24 9-22 6 4 12 0 11 0 9 22z'); fl('#2f5538', 'M-25 6q25-6 50 0 0 7-25 7T-25 6z'); fl('#e8412f', 'M-15 1q15-3 30 0v5q-15-3-30 0z'); st('#8a5a2a', 2, 'M13-2q5-12 4-20M13-2q9-10 10-17M13-2q1-12-3-20'); }],
    a6: ['Radi', 'Macht scharf. Und hinten laut.', () => { c().rotate(.5); fl('#fffaf0', 'M-9-8Q0-14 9-8 13 8 1 26-1 26-1 26-13 8-9-8z'); st('#d9d2c0', 1.500, 'M-7 0q7 3 14 0M-6 7q6 3 11 0M-4 13q4 2 7 0'); st('#46a072', 4, 'M0-10Q-3-20-10-23M0-10Q2-22 0-26M0-10Q4-19 11-21'); }],
    a7: ['Knödel', 'Fliegt ohne Katapult.', () => { fl('#9a5a2a', 'M-23 8q23 16 46 0-4 14-23 14T-23 8z'); kr('#f4dfa8', 0, -1, 17, 15.500); kr('#fff3d0', -5, -7, 6, 4); for (const [x, y] of [[-8, 2], [6, -6], [8, 5], [0, 8], [-2, -11]]) kr('#6fae4a', x, y, 1.500); }],
    a8: ['Leberkassemmel', 'Die wichtigste Mahlzeit. Alle zwei Stunden.', () => { fl('#e0a24a', 'M-21-3q2-17 21-17t21 17z'); fl('#e58a7a', 'M-24-3h48v9h-48z'); st('#a8502f', 2, 'M-24-3H24'); st('#ffcf2b', 3.500, 'M-16-4q4 6 8 0 4 6 8 0 4 6 8 0 4 6 7 0'); fl('#d9953a', 'M-21 6h42q-2 12-12 12h-18q-10 0-12-12z'); }],
    a9: ['Edelweiß', 'Von Maja gepflückt. Und angeknabbert.', () => { for (let i = 0; i < 9; i++) { c().save(); c().rotate(i * .698); fl(i % 2 ? '#fffdf8' : '#e9efe6', 'M-4.500-5Q0-27 4.500-5z'); c().restore(); } for (let i = 0; i < 6; i++) kr('#ffcf2b', Math.cos(i * 1.047) * 4.500, Math.sin(i * 1.047) * 4.500, 3); kr('#e0ac1a', 0, 0, 3); }],
    b1: ['Spezi im Maßkrug', 'Sieht aus wie Bier. Ist aber Katzenminze.', () => krug(-2, 20, 1.700)],
    b2: ['Lederhose', 'Kneift. Aber fesch.', () => { fl('#8a5a2a', 'M-16-6h32l3 26H3L0 4l-3 16h-16z'); st('#5f8a4a', 3, 'M-10-6V-22M10-6V-22M-10-15H10'); st('#d9b36a', 1.500, 'M-8-3h16v9H-8z'); kr('#fffdf8', -10, -8, 1.700); kr('#fffdf8', 10, -8, 1.700); }],
    b3: ['Wolpertinger', 'Gibt es nicht. Hier ist er.', () => { st('#c9a86a', 3, 'M-7-13q-7-4-7-12M-12-19l-6 1M7-13q7-4 7-12M12-19l6 1'); fl('#a8784a', 'M-20 4q-12-12-4-15 7 0 9 9zM20 4q12-12 4-15-7 0-9 9z'); kr('#a8784a', 0, 7, 15, 14); kr('#a8784a', 0, -7, 11, 9.500); fl('#8a5f38', 'M-9-13q-6-14-1-15 5 1 5 13zM9-13q6-14 1-15-5 1-5 13z'); kr('#e6c9a0', 0, 10, 8, 9); kr('#fff', -4, -8, 3); kr('#fff', 4, -8, 3); kr('#0d2b33', -3.500, -7.500, 1.600); kr('#0d2b33', 3.500, -7.500, 1.600); fl('#fff', 'M-2-1h4v5h-1.500v-2h-1v2H-2z'); kr('#e8412f', 0, -3, 1.600); }],
  };
  let g = null; const c = () => g, text = (t, x, y, px, f) => { g.fillStyle = f; g.font = `700 ${px}px "Comic Sans MS","Comic Neue",cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const IDS = Object.keys(TEILE), male = (ctx, id) => { g = ctx; ctx.save(); Welten.mit(ctx, TEILE[id][2]); ctx.restore(); };
  const hat = n => n ? Konto.von(n).z.filter(x => TEILE[x]) : [];
  /* was als Nächstes auftaucht: lieber etwas, das noch fehlt; der Wolpertinger ist selten */
  function auslosen(n, weit) { const da = hat(n), fehlt = IDS.filter(x => !da.includes(x) && (x !== 'b3' || weit)), l = fehlt.length && Math.random() < .8 ? fehlt : IDS.filter(x => x !== 'b3' || weit); return l[Math.floor(Math.random() * l.length)]; }
  function zeigen(n) {
    const da = hat(n), k = $('album'), d = el('div', 'stkarte'), l = el('div', 'albumfeld'); d.append(el('p', 'sttitel', `Schmankerl-Album: ${da.length} von ${IDS.length}`));
    for (const id of IDS) { const h = da.includes(id), f = el('div', 'schmankerl' + (h ? ' da' : '')), v = el('canvas'); v.width = v.height = 132; const x = v.getContext('2d'); x.translate(66, 68); x.scale(2.250, 2.250); male(x, id); if (!h) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#b9c4c6'; x.fillRect(0, 0, 132, 132); } f.append(v, el('b', '', h ? TEILE[id][0] : '? ? ?')); f.title = h ? TEILE[id][1] : ''; l.append(f); f.onclick = () => { if (!h) { Ton.tick(.5); return; } Ton.genau(3); hin.textContent = `${TEILE[id][0]}: ${TEILE[id][1]}`; }; }
    const hin = el('p', 'jokerhinweis', da.length === IDS.length ? 'Alles gefunden. Du bist jetzt Ehrenbayer!' : 'Die Schmankerl hängen beim Katzapult in der Luft. Sind alle zwölf da, gibt es 1.500 Katzensticks.'), b = el('button', 'knopf', 'Schließen'); b.type = 'button'; b.onclick = () => { k.hidden = true; k.replaceChildren(); Ton.klick(); }; d.append(l, hin, b); k.replaceChildren(d); k.hidden = false; b.focus({ preventScroll: true });
  }
  return { TEILE, IDS, male, hat, auslosen, zeigen, PREIS: 1500 };
})();
