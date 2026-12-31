'use strict';
/* Gemeinsame Bestenliste in einer Firebase Realtime Database, ohne Anmeldung.
   rekorde/r<Runde>-<schluessel> = {name, cm, katzen, am}, sprueche/r<Runde>-<schluessel> = {text, cm}, angriffe/r<Runde>-<schluessel>-<cm> = Anzahl,
   spieler/<schluessel> = Katzensticks und Kleidung (laden.js). Die Regeln in firebase-regeln.json lassen nur höhere Türme durch.
   Ohne Verbindung zählt vorübergehend nur dieses Gerät, das Ergebnis wird später nachgetragen. */
const Liste = (() => {
  /* Unter /test/ liegt die Probefassung: eigener Merkzettel, eigene Einträge, das echte Spiel sieht davon nichts */
  const TEST = location.pathname.includes('/test/'), MERK = TEST ? 'katzenturm.test' : 'katzenturm.v1';
  const DATENBANK = 'https://katzenturm-f30cd-default-rtdb.europe-west1.firebasedatabase.app';   // Adresse der Datenbank, nicht geheim
  const API = DATENBANK.replace(/\/+$/, '');
  /* Neue Runde: Zahl erhöhen, dann beginnt die Bestenliste bei null. Alte Türme bleiben in der Datenbank, zählen aber nicht mehr.
     Katzensticks und Kleidung hängen nicht an der Runde. */
  const RUNDE = 2, FLUGRUNDE = 1, VOR = { turm: `${TEST ? 't' : 'r'}${RUNDE}-`, katapult: `${TEST ? 'tk' : 'k'}${FLUGRUNDE}-` }, KONTO = TEST ? '_t-' : '';
  let spiel = 'turm';
  let sprueche = {}, angriffe = {}, spieler = {};
  let zustand = 'laedt', fern = { turm: [], katapult: [] }, melde = () => {};

  const sauber = (x, n = 16) => [...String(x ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();

  function schluessel(name) {
    const n = sauber(name).normalize('NFC').toLocaleLowerCase('de');
    let h = 5381; for (const z of n) h = (Math.imul(h, 33) ^ z.codePointAt(0)) >>> 0;
    const kurz = n.normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 20);
    return (kurz || 'x') + '-' + h.toString(36);
  }

  /* ---- Merkzettel dieses Geräts: letzter Name, Namen zum Antippen, eigene Bestwerte, noch nicht geteilte Ergebnisse, Ton ---- */
  let merk = { name: '', namen: [], beste: {}, offen: {}, laut: true, thron: '' };
  try { merk = Object.assign(merk, JSON.parse(localStorage.getItem(MERK) || '{}')); } catch { /* gesperrt */ }
  if (merk.runde !== RUNDE) Object.assign(merk, { beste: {}, offen: {}, thron: '', runde: RUNDE });
  if (!merk.flug || merk.flug.runde !== FLUGRUNDE) merk.flug = { beste: {}, offen: {}, thron: '', runde: FLUGRUNDE };
  const eigen = (sp = spiel) => sp === 'katapult' ? merk.flug : merk;      // eigene Bestwerte je Spiel
  const sichern = () => { try { localStorage.setItem(MERK, JSON.stringify(merk)); } catch { /* gesperrt */ } };

  const putzen = (id, v) => {
    const name = sauber(v && v.name), cm = Math.round(Number(v && v.cm));
    return name && cm > 0 && cm < 1e6 ? { id, name, cm, katzen: Math.max(0, Math.round(Number(v.katzen)) || 0), am: Number(v.am) || 0 } : null;
  };
  const ordnung = (a, b) => b.cm - a.cm || a.am - b.am;
  const hier = sp => Object.entries(eigen(sp).beste).map(([id, v]) => putzen(id, v)).filter(Boolean).sort(ordnung);
  /* Nur in der Probefassung: Beispielwerte, damit es beim Katapult schon jemanden zu überholen gibt. Sie werden nirgends gespeichert. */
  let beispiele = [], misch = { l: null, r: null };
  const erfunden = r => { const n = new Set(merk.namen.map(schluessel)); beispiele = [...Object.entries(r).filter(([k]) => /^r\d+-/.test(k)).map(([, v]) => v).filter(v => v && v.name && v.cm), { name: 'Oma Resi', cm: 640 }, { name: 'Postbote', cm: 1180 }, { name: 'Nachbars Hund', cm: 1970 }].map(v => ({ id: schluessel(v.name), name: sauber(v.name), cm: Math.round(v.cm), katzen: 9, am: Date.now() - 864e5, beispiel: 1 })).filter(z => !n.has(z.id)); };
  const zeilen = (sp = spiel) => { const l = zustand === 'live' ? fern[sp] : hier(sp); if (!TEST || sp !== 'katapult' || !beispiele.length) return l; if (misch.l === l) return misch.r; const da = new Set(l.map(z => z.id)); misch = { l, r: [...l, ...beispiele.filter(z => !da.has(z.id))].sort(ordnung) }; return misch.r; };

  const hol = async pfad => { const r = await fetch(`${API}/${pfad}.json`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json() || {}; };
  const setz = (pfad, wert) => fetch(`${API}/${pfad}.json`, { method: 'PUT', body: JSON.stringify(wert) });
  const flick = (pfad, wert) => fetch(`${API}/${pfad}.json`, { method: 'PATCH', body: JSON.stringify(wert) });
  async function lesen() {
    const [r, s, a, p] = await Promise.all([hol('rekorde'), hol('sprueche').catch(() => sprueche), hol('angriffe').catch(() => angriffe), hol('spieler').catch(() => spieler)]);
    sprueche = s; angriffe = a; spieler = KONTO ? Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith(KONTO)).map(([k, v]) => [k.slice(KONTO.length), v])) : p; if (TEST) { erfunden(r); for (const z of beispiele) if (!spieler[z.id] && p[z.id]) spieler[z.id] = p[z.id]; misch.l = null; } uebernehmen(r);
  }
  async function schreiben(e, sp) {
    if (!DATENBANK) return 'lokal';
    const id = schluessel(e.name), besser = () => { const z = fern[sp].find(x => x.id === id); return !z || z.cm < e.cm; };
    for (let versuch = 0; versuch < 2; versuch++) {
      try {
        await lesen(); if (!besser()) return 'schonda';
        const r = await setz('rekorde/' + VOR[sp] + id, { name: e.name, cm: e.cm, katzen: e.katzen, am: { '.sv': 'timestamp' } });
        if (r.ok) { await lesen(); return 'geteilt'; }
      } catch { /* kein Netz */ }
      await new Promise(w => setTimeout(w, 400 + Math.random() * 700));
    }
    return 'fehler';
  }

  /* Antwort: geteilt | schonda | nurlesen | lokal | fehler. Verglichen wird immer mit der gemeinsamen Liste,
     damit nach dem Löschen eines Eintrags auch ein niedrigerer neuer Turm wieder zählt. */
  async function speichern(e, sp = spiel) {
    const id = schluessel(e.name), m = eigen(sp), alt = m.beste[id];
    if (!alt || alt.cm < e.cm) { m.beste[id] = e; sichern(); }
    const da = zustand === 'live' && fern[sp].find(z => z.id === id);
    if (da && da.cm >= e.cm) return 'schonda';
    const erg = await schreiben(e, sp);
    if (erg === 'fehler' || erg === 'lokal') { const o = m.offen[id]; if (!o || o.cm < e.cm) m.offen[id] = e; } else delete m.offen[id];
    sichern(); return erg;
  }

  async function nachtragen() { for (const sp of ['turm', 'katapult']) for (const e of Object.values(eigen(sp).offen)) await speichern(e, sp); }

  function uebernehmen(r) {
    for (const sp in VOR) fern[sp] = Object.entries(r).filter(([k]) => k.startsWith(VOR[sp])).map(([, v]) => putzen(schluessel(v && v.name), v)).filter(Boolean).sort(ordnung);
    const neu = zustand !== 'live'; zustand = 'live'; if (neu) nachtragen(); melde();
  }
  async function holen() {
    try { if (!DATENBANK) throw 0; await lesen(); }
    catch { if (zustand === 'laedt') { zustand = 'weg'; melde(); } }
  }
  function start(beiAenderung) {
    melde = beiAenderung; melde(); holen();
    setInterval(() => { if (!document.hidden) holen(); }, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) holen(); });
  }

  /* Wer oben steht, sitzt auf dem Thron: Spruch gilt nur für genau diesen Rekord */
  function koenig(sp = spiel) {
    const k = zeilen(sp)[0]; if (!k) return null; const s = sprueche[VOR[sp] + k.id], a = Number(angriffe[VOR[sp] + k.id + '-' + k.cm]);
    return { ...k, spruch: zustand === 'live' && s && Number(s.cm) === k.cm ? sauber(s.text, 60) : '', abgewehrt: zustand === 'live' && a > 0 ? Math.floor(a) : 0 };
  }
  const angriff = k => { if (zustand === 'live' && k && !k.beispiel) setz(`angriffe/${VOR[spiel]}${k.id}-${k.cm}`, { '.sv': { increment: 1 } }).then(lesen).catch(() => {}); };
  async function spruch(name, cm, text) { const t = sauber(text, 60); if (!t) return false; try { const r = await setz('sprueche/' + VOR[spiel] + schluessel(name), { text: t, cm }); if (r.ok) await lesen(); return r.ok; } catch { return false; } }

  return {
    TEST, KONTO, get spiel() { return spiel; }, set spiel(x) { spiel = x; }, get eigen() { return eigen(); },
    fern: { hol, flick }, get spieler() { return spieler; }, koenig, angriff, spruch, start, zeilen, speichern, sauber, schluessel, sichern, merk,
    bestwert: name => { const id = schluessel(name), f = fern[spiel].find(z => z.id === id), l = eigen().beste[id]; return zustand === 'live' ? (f ? f.cm : 0) : Math.max(f ? f.cm : 0, l ? l.cm : 0); },
    get zustand() { return zustand; }, darf: true, darfOrdnen: false,
  };
})();
