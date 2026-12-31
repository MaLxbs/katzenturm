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
  const RUNDE = 2, FLUGRUNDE = 1, GOLFRUNDE = 1, VOR = { turm: `${TEST ? 't' : 'r'}${RUNDE}-`, katapult: `${TEST ? 'tk' : 'k'}${FLUGRUNDE}-`, golf: `${TEST ? 'tg' : 'g'}${GOLFRUNDE}-` }, BAHN = `${TEST ? 'tgb' : 'gb'}${GOLFRUNDE}-`, KONTO = TEST ? '_t-' : '';
  let spiel = 'turm';
  let sprueche = {}, angriffe = {}, spieler = {};
  let zustand = 'laedt', fern = { turm: [], katapult: [], golf: [] }, bahnen = {}, versuche = {}, melde = () => {};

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
  if (!merk.golf || merk.golf.runde !== GOLFRUNDE) merk.golf = { beste: {}, offen: {}, thron: '', runde: GOLFRUNDE, b: {}, bo: {}, vo: [] };
  const eigen = (sp = spiel) => sp === 'katapult' ? merk.flug : sp === 'golf' ? merk.golf : merk;      // eigene Bestwerte je Spiel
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

  let traegtNach = false, sendet = null;
  async function nachtragen() {
    if (traegtNach) return; traegtNach = true;
    try { for (const sp of ['turm', 'katapult', 'golf']) for (const e of Object.values(eigen(sp).offen)) await speichern(e, sp); const g = merk.golf; if (g.vo.length || Object.keys(g.bo).length) { await bahnNachtragen(); await lesen(); for (const id in g.b) await gesamt(id); } } catch { /* naechster Abruf versucht es wieder */ } finally { traegtNach = false; }
  }

  function uebernehmen(r) {
    for (const sp in VOR) fern[sp] = Object.entries(r).filter(([k]) => k.startsWith(VOR[sp])).map(([, v]) => putzen(schluessel(v && v.name), v)).filter(Boolean).sort(ordnung); bahnenLesen(r);
    const neu = zustand !== 'live'; zustand = 'live'; if (neu || (!traegtNach && !sendet && (merk.golf.vo.length || Object.keys(merk.golf.bo).length))) nachtragen(); melde();
  }
  /* ---- Minigolf: je Bahn und Spieler ein Eintrag (cm = 8 minus Schläge, die Datenbank lässt nur Verbesserungen zu), dazu Strichlisten für den Durchschnitt ---- */
  const zwei = n => String(n).padStart(2, '0');
  const plan = nr => BAHNEN.find(b => b.nr === nr) || {}, maxS = nr => plan(nr).max || 7;
  /* Punkte: Wer den möglichen Bestwert schafft, bekommt 7, jeder Schlag mehr kostet einen, mindestens bleibt einer */
  const pkt = (nr, s) => Math.max(1, 7 - Math.max(0, s - (plan(nr).best || 1)));
  function bahnenLesen(r) {
    bahnen = {}; for (const [k, v] of Object.entries(r)) { if (!k.startsWith(BAHN) || !v) continue; const nr = Number(k.slice(BAHN.length, BAHN.length + 2)), s = maxS(nr) + 1 - Math.round(Number(v.cm)), name = sauber(v.name); if (!nr || !name || !(s >= 1 && s <= maxS(nr))) continue; (bahnen[nr] = bahnen[nr] || []).push({ id: schluessel(name), name, schlaege: s, versuch: Math.max(1, Math.round(Number(v.katzen)) || 1), am: Number(v.am) || 0 }); }
    versuche = {}; for (const [k, n] of Object.entries(angriffe)) { if (!k.startsWith(BAHN)) continue; const m = k.slice(BAHN.length).match(/^(\d\d)-(\d{1,2})$/); if (m && Number(n) > 0) (versuche[Number(m[1])] = versuche[Number(m[1])] || {})[m[2]] = Math.floor(Number(n)); }
  }
  /* Rangliste, Durchschnitt und Hole-in-One-Quote einer Bahn; eigene, noch nicht geteilte Ergebnisse zählen schon mit */
  function bahn(nr) {
    const l = [...(bahnen[nr] || [])]; for (const id in merk.golf.b) { const e = merk.golf.b[id][nr]; if (!e) continue; const da = l.find(z => z.id === id); if (!da) { if (zustand !== 'live' || merk.golf.bo[nr + '|' + id]) l.push({ id, name: e.name, schlaege: e.s, versuch: e.v, am: e.am }); } else if (e.s < da.schlaege && merk.golf.bo[nr + '|' + id]) Object.assign(da, { schlaege: e.s, versuch: e.v, am: e.am }); }
    l.sort((a, b) => a.schlaege - b.schlaege || a.am - b.am); const v = { ...(versuche[nr] || {}) }; for (const [n, s] of merk.golf.vo) if (n === nr) v[s] = (v[s] || 0) + 1; let n = 0, sum = 0; for (const s in v) { n += v[s]; sum += v[s] * s; }
    let top = 0; const ziel = l.length ? l[0].schlaege : 0; for (const s in v) if (Number(s) <= ziel) top += v[s];      // Anteil aller Runden, die den aktuellen Bestwert schaffen
     return { rang: l, n, schnitt: n ? sum / n : 0, quote: n ? top / n : 0 };
  }
  const bahnBest = (nr, id) => { const z = bahn(nr).rang.find(x => x.id === id), e = merk.golf.b[id] && merk.golf.b[id][nr]; return Math.min(z ? z.schlaege : 99, e && zustand !== 'live' ? e.s : 99); };
  const punkte = id => { let p = 0; for (const b of BAHNEN) { const s = bahnBest(b.nr, id); if (s < 99) p += pkt(b.nr, s); } return p; };
  const gespielt = (id, l = BAHNEN) => l.filter(b => bahnBest(b.nr, id) < 99).length;
  /* Gesamtpunkte aus den Bestwerten aller Bahnen; steigt nur */
  async function gesamt(id) { const b = merk.golf.b[id], name = b && (Object.values(b)[0] || {}).name, p = punkte(id), da = fern.golf.find(z => z.id === id); if (name && p > (da ? da.cm : 0)) await speichern({ name, cm: p, katzen: Math.max(1, Math.ceil(p / 100)), am: Date.now() }, 'golf'); }
  async function bahnNachtragen() { while (sendet) await sendet; sendet = bahnSenden(); try { await sendet; } finally { sendet = null; } }
  async function bahnSenden() {
    const g = merk.golf; for (const k of Object.keys(g.bo)) { const [nr, id] = k.split('|'), e = g.bo[k], da = (bahnen[nr] || []).find(z => z.id === id); if (da && da.schlaege <= e.s) { delete g.bo[k]; continue; } try { const r = await setz(`rekorde/${BAHN}${zwei(nr)}-${id}`, { name: e.name, cm: maxS(Number(nr)) + 1 - e.s, katzen: Math.min(1000, Math.max(1, e.v)), am: { '.sv': 'timestamp' } }); if (r.ok || r.status === 401) delete g.bo[k]; } catch { break; } }
    while (g.vo.length) { const [nr, s] = g.vo[0]; try { const r = await setz(`angriffe/${BAHN}${zwei(nr)}-${s}`, { '.sv': { increment: 1 } }); if (!r.ok && r.status !== 401) break; g.vo.shift(); } catch { break; } } sichern();
  }
  /* Eine Bahn ist fertig: Strichliste, eigener Bestwert, Gesamtpunkte. Ohne Netz bleibt alles vorgemerkt. */
  async function bahnFertig(nr, name, s, versuch, drin = true) {
    const id = schluessel(name), g = merk.golf, mein = g.b[id] = g.b[id] || {}, vorher = bahnBest(nr, id); g.vo.push([nr, s]); if (g.vo.length > 200) g.vo.shift(); if (drin && (!mein[nr] || s < mein[nr].s)) mein[nr] = { s, v: versuch, am: Date.now(), name }; if (drin && s < vorher) g.bo[nr + '|' + id] = { s, v: versuch, name }; sichern(); melde();
    if (zustand !== 'live') return; await bahnNachtragen(); try { await lesen(); } catch { return; } await gesamt(id);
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
    get zustand() { return zustand; }, bahn, bahnBest, pkt, bahnFertig, punkte, gespielt, darf: true, darfOrdnen: false,
  };
})();
