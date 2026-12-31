'use strict';
/* Joker: Vorrat, die Frage in Zeitlupe und die Erklärkarte. Was ein Joker im Spiel bewirkt, steht in spiel.js. */
const Joker = (() => {
  const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  const INFO = {
    maja: { name: 'Supermaja', kurz: 'fängt die Katze auf', lang: 'Fällt eine Katze daneben, fängt Maja sie und setzt sie genau in die Mitte.', bild: 'maja-super' },
    tape: { name: 'Panzertape', kurz: 'klebt den Turm fest', lang: 'Kippt der Turm, wird er festgeklebt und steht wieder gerade.', svg: '<circle cx="24" cy="24" r="17" fill="#9fb2b8"/><circle cx="24" cy="24" r="17" fill="none" stroke="#0d2b33" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="none" stroke="#c9d6da" stroke-width="2"/><circle cx="24" cy="24" r="7.500" fill="#fffdf8" stroke="#0d2b33" stroke-width="3"/><path d="M39 32l7 7-6 4-8-4" fill="#9fb2b8" stroke="#0d2b33" stroke-width="3" stroke-linejoin="round"/>' },
    frage: { name: 'Frage-Joker', kurz: 'Maja hilft', lang: 'Weißt du eine Antwort nicht, schubst Maja die falschen vom Tisch.', svg: '<path d="M24 4c12 0 20 7 20 17s-8 17-20 17c-2 0-4 0-6-.6L8 44l2-10C6 31 4 26 4 21 4 11 12 4 24 4z" fill="#ffcf2b" stroke="#0d2b33" stroke-width="3" stroke-linejoin="round"/><path d="M18 17c0-8 13-8 13 0 0 5-6 5-6 10" fill="none" stroke="#0d2b33" stroke-width="4" stroke-linecap="round"/><circle cx="25" cy="32" r="2.600" fill="#0d2b33"/>' },
    zeit: { name: 'Zurückspulen', kurz: 'ist nie passiert', svg: '<rect x="3" y="10" width="42" height="28" rx="4" fill="#23345f" stroke="#0d2b33" stroke-width="3"/><circle cx="15" cy="23" r="6" fill="#fffdf8"/><circle cx="33" cy="23" r="6" fill="#fffdf8"/><path d="M27 19l-6 4 6 4z" fill="#ff8ad0"/><path d="M12 33h24" stroke="#ffcf2b" stroke-width="3"/>' },
    ufo: { name: 'Ufo-Lieferung', kurz: 'liefert fünf Katzen', svg: '<path d="M16 26 8 46h32l-8-20z" fill="#b9ffae"/><path d="M13 19c0-14 22-14 22 0z" fill="#bfeff5" stroke="#0d2b33" stroke-width="3"/><path d="M3 23c4-7 38-7 42 0-5 7-37 7-42 0z" fill="#9fb2b8" stroke="#0d2b33" stroke-width="3"/><circle cx="14" cy="23.500" r="2" fill="#ffcf2b"/><circle cx="24" cy="24.500" r="2" fill="#e8412f"/><circle cx="34" cy="23.500" r="2" fill="#ffcf2b"/>' },
    riese: { name: 'Riesen-Maja', kurz: 'nimmt den Turm hoch', svg: '<path d="M8 46C2 26 6 14 9 3l11 9h9L40 3c3 11 6 24 0 43z" fill="#23252b" stroke="#0d2b33" stroke-width="3" stroke-linejoin="round"/><circle cx="17" cy="24" r="4" fill="#e4f27a"/><circle cx="32" cy="24" r="4" fill="#e4f27a"/><path d="M17 21v6M32 21v6" stroke="#000" stroke-width="1.800"/>' },
  };
  /* Geheimjoker bleiben geheim, bis sie zum ersten Mal eingesetzt wurden */
  const kennt = k => !Laden.GEHEIM[k] || Konto.von(Liste.merk.name || '').z.includes(k), GEHEIM = '<rect x="4" y="4" width="40" height="40" rx="10" fill="#3b2f6f" stroke="#0d2b33" stroke-width="3"/><path d="M17 19c0-9 15-9 15 0 0 6-7 5-7 11" fill="none" stroke="#ff8ad0" stroke-width="5" stroke-linecap="round"/><circle cx="25" cy="37" r="3" fill="#ff8ad0"/>';
  const bild = k => { const i = kennt(k) ? INFO[k] : { svg: GEHEIM }; if (i.bild) { const b = el('img'); b.src = `katzen/${i.bild}.webp`; b.alt = ''; return b; } const s = el('span', 'zeichen'); s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${i.svg}</svg>`; return s; };
  let uhr = 0, fertig = null;
  function vorrat(j, sticks) {
    const v = $('vorrat'), l = Object.keys(INFO).filter(k => k !== 'frage' ? j[k] || ['maja', 'tape'].includes(k) : true), sig = l.map(k => k + (j[k] || 0) + kennt(k)).join() + '|' + sticks; if (v.dataset.sig === sig) return; v.dataset.sig = sig;
    v.replaceChildren(...l.map(k => { const d = el('span', 'vor' + (j[k] ? '' : ' leer')); d.append(bild(k)); if (j[k] > 1) d.append(el('b', '', j[k])); return d; })); const s = el('span', 'sticks'); s.innerHTML = Laden.STICK; s.append(String(sticks)); v.append(s); v.setAttribute('aria-label', `Joker: ${l.filter(k => j[k]).map(k => kennt(k) ? INFO[k].name : 'Geheimjoker').join(', ') || 'keine'}. ${sticks} Katzensticks in dieser Runde.`);
  }
  /* Zeitlupe: Wer rechtzeitig tippt, ist gerettet */
  function frage(titel, arten, sekunden, f) {
    fertig = f; const r = $('rettung'); r.replaceChildren(el('p', 'rtitel', titel)); const w = el('div', 'rknoepfe'); arten.forEach((k, i) => { const b = el('button', 'rknopf'); b.type = 'button'; b.append(bild(k)); const q = el('span'); q.append(el('b', '', kennt(k) ? INFO[k].name : Laden.GEHEIM[k].titel), el('small', '', kennt(k) ? INFO[k].kurz : 'Was passiert wohl?')); b.append(q); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); weg(k); }); b.onclick = () => weg(k); b.style.animationDelay = i * .05 + 's'; w.append(b); });
    const u = el('div', 'uhr'), z = el('i'); u.append(z); z.style.animationDuration = sekunden + 's'; r.append(w, u); r.hidden = false; clearTimeout(uhr); uhr = setTimeout(() => weg(null), sekunden * 1000);
  }
  function weg(k) { clearTimeout(uhr); $('rettung').hidden = true; const f = fertig; fertig = null; if (f) f(k); }
  /* Erklärung vor der allerersten Runde */
  function erklaeren(f) {
    const k = $('erklaer'), d = el('div', 'stkarte'), l = el('ul', 'jokerliste'); d.append(el('p', 'sttitel', 'Deine drei Joker')); for (const x of ['maja', 'tape', 'frage']) { const li = el('li'); li.append(bild(x)); const t = el('span'); t.append(el('b', '', INFO[x].name), el('small', '', INFO[x].lang)); li.append(t); l.append(li); }
    const b = el('button', 'knopf', 'Alles klar'); b.type = 'button'; b.onclick = () => { k.hidden = true; Ton.klick(); f(); }; d.append(l, el('p', 'jokerhinweis', 'Jeder gilt einmal pro Runde. Wenn es brenzlig wird, läuft alles in Zeitlupe: Dann schnell antippen!'), b); k.replaceChildren(d); k.hidden = false; b.focus({ preventScroll: true });
  }
  /* ---- Film der letzten Sekunden, damit das Zurückspulen echt ist ---- */
  const film = { bilder: [], ab: 0, nimm(cv, t) { if (t - this.ab < .09) return; this.ab = t; let b = this.bilder.length > 24 ? this.bilder.shift() : document.createElement('canvas'); const w = 200, h = Math.round(200 * cv.height / cv.width); if (b.width !== w || b.height !== h) { b.width = w; b.height = h; } b.getContext('2d').drawImage(cv, 0, 0, w, h); this.bilder.push(b); }, leer() { this.bilder = []; } };
  function spulen(c, V, q, t) {
    const n = film.bilder.length; if (n) c.drawImage(film.bilder[Math.max(0, Math.min(n - 1, Math.floor((1 - q) * n)))], 0, 0, V.W, V.H); c.fillStyle = 'rgba(20,30,80,.22)'; c.fillRect(0, 0, V.W, V.H); c.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < V.H; y += 4) c.fillRect(0, y, V.W, 1.500);
    for (let i = 0; i < 3; i++) { const y = ((t * (260 + i * 130) + i * 190) % (V.H + 80)) - 40; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(0, y, V.W, 22 - i * 5); for (let j = 0; j < 14; j++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .8})`; c.fillRect(Math.random() * V.W, y + Math.random() * 20, 6 + Math.random() * 40, 2); } }
    c.fillStyle = '#fff'; c.font = '700 34px monospace'; c.textAlign = 'left'; c.textBaseline = 'middle'; if (t % .5 < .34) c.fillText('◀◀ ZURÜCK', 38, V.oben + 104); const s = Math.max(0, Math.floor((1 - q) * 240)); c.font = '700 22px monospace'; c.fillText(`-00:0${Math.floor(s / 100)}:${String(s % 100).padStart(2, '0')}`, 40, V.oben + 138);
  }
  return { INFO, bild, vorrat, frage, weg, erklaeren, film, spulen, get fragt() { return !!fertig; } };
})();
