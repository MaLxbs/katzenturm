'use strict';
/* Wer ist gerade da? Jeder Spieler mit Namen meldet sich, solange die Seite offen ist, in der gemeinsamen Datenbank: rekorde/z1-<schluessel> = {name, cm, katzen, am}. Mit ?still in der Adresse schaut man nur zu und meldet sich nicht.
   Die Regeln dort lassen nur höhere cm durch, darum zählt cm einfach die Meldungen mit. In katzen steckt, was gespielt wird: 300 + Spiel * 100 + Stand (Bahn, Welle, Meter), 1000 heißt gegangen.
   Wer sich gut anderthalb Minuten nicht gemeldet hat, ist weg. Die Uhrzeit kommt vom Server, darum stören falsch gehende Handys nicht. */
const Online = (() => {
  const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };
  const VOR = Liste.TEST ? 'tz1-' : 'z1-', STILL = /[?&]still\b/.test(location.search), TAKT = 40000, WEG = 100000, SPIELE = ['menue', 'turm', 'katapult', 'golf', 'alarm', 'laden'];
  let leute = [], versatz = 0, wo = () => ['menue', 0], stand = '', zuletzt = 0, zahl = 0, sendet = false, gelesen = 0, da = null, neuer = '', neuBis = 0, ab = false, geh = () => {}, erster = true;
  const ich = () => Liste.merk.name ? Liste.schluessel(Liste.merk.name) : '', jetzt = () => Date.now() + versatz;
  async function lesen() {
    gelesen = Date.now(); let r; try { r = await Liste.fern.spanne(VOR, VOR + '~'); } catch { return; } const id = ich(), eigen = r[VOR + id]; if (eigen) zahl = Math.max(zahl, Number(eigen.cm) || 0);
    leute = Object.entries(r).map(([k, v]) => { const n = Number(v.katzen) || 1000, s = Math.floor((n - 300) / 100); return { id: k.slice(VOR.length), name: Liste.sauber(v.name), am: Number(v.am) || 0, fort: n >= 1000, spiel: SPIELE[s] || 'menue', wert: (n - 300) % 100 }; }).filter(z => z.name); const neu = new Set(anwesend().map(z => z.id)); if (da) for (const z of anwesend()) if (!da.has(z.id) && z.id !== id) { neuer = z.name; neuBis = Date.now() + 6000; } da = neu; zeigen();
  }
  const anwesend = () => leute.filter(z => !z.fort && jetzt() - z.am < WEG).sort((a, b) => (b.id === ich()) - (a.id === ich()) || b.am - a.am);
  /* Meldung abschicken; geht das schief, weil ein zweites Gerät schneller war, wird nachgelesen und beim nächsten Mal weitergezählt */
  async function melden(fort = false) {
    const id = ich(); if (!id || sendet || STILL) return; const [spiel, wert] = wo(), n = fort ? 1000 : 300 + Math.max(0, SPIELE.indexOf(spiel)) * 100 + Math.max(0, Math.min(99, Math.floor(wert) || 0)); if (!zahl) { await lesen(); } zahl = Math.min(30000, zahl + 1); zuletzt = Date.now(); stand = id + spiel; sendet = true;
    try { const r = await fetch(`${Liste.fern.API}/rekorde/${VOR}${id}.json`, { method: 'PUT', keepalive: true, body: JSON.stringify({ name: Liste.merk.name.slice(0, 16), cm: zahl, katzen: n, am: { '.sv': 'timestamp' } }) }); if (r.ok) { const q = await r.json(); if (q && Number(q.am) > 1e12) versatz = Number(q.am) - Date.now(); const z = leute.find(x => x.id === id), e = { id, name: Liste.merk.name, am: jetzt(), fort, spiel, wert }; if (z) Object.assign(z, e); else leute.push(e); } else if (r.status === 401) await lesen(); } catch { /* später wieder */ } finally { sendet = false; }
  }
  /* Takt: melden, wenn sich das Spiel geändert hat oder die Zeit um ist; lesen nur, wenn die Anzeige zu sehen ist */
  function takt() {
    if (document.hidden || Liste.zustand === 'laedt') return; const t = Date.now(), id = ich(), [spiel] = wo(); if (id && (t - zuletzt > TAKT || (stand !== id + spiel && t - zuletzt > 3500))) melden().then(() => { if (erster) { erster = false; lesen(); } }); const offen = !$('onlinekarte').hidden; if ((spiel === 'menue' || offen) && t - gelesen > (offen ? 8000 : 15000)) lesen(); if (neuBis && t > neuBis) { neuBis = 0; zeigen(); }
  }
  const TEXT = { menue: () => 'schaut sich im Menü um', turm: w => w ? `baut am Katzenturm, schon ${w} m hoch` : 'baut am Katzenturm', katapult: () => 'schießt beim Katzapult', golf: w => w ? `spielt Minigolf, Bahn ${w}` : 'spielt Minigolf', alarm: w => w ? `bewacht den Napf, Welle ${w}` : 'bewacht den Napf', laden: () => 'stöbert im Katzenladen' }, KURZ = { menue: '', turm: 'Katzenturm', katapult: 'Katzapult', golf: 'Minigolf', alarm: 'Mäusealarm', laden: 'im Laden' };
  const vor = ms => { const m = Math.floor(ms / 6e4); return m < 60 ? `vor ${Math.max(2, m)} Minuten` : m < 120 ? 'vor einer Stunde' : m < 1440 ? `vor ${Math.floor(m / 60)} Stunden` : m < 2880 ? 'gestern' : `vor ${Math.floor(m / 1440)} Tagen`; };
  function zeigen() {
    const b = $('online'), l = anwesend(), andere = l.filter(z => z.id !== ich()); b.hidden = Liste.zustand !== 'live' || (!l.length && !leute.length); b.classList.toggle('da', l.length > 0); b.classList.toggle('wer', andere.length > 0); b.classList.toggle('neu', neuBis > 0); const s = el('span'); s.append(el('b', '', neuBis ? `${neuer} ist jetzt da!` : `${l.length} online`)); if (!neuBis) { const t = andere.length ? andere.slice(0, 2).map(z => KURZ[z.spiel] ? `${z.name} (${KURZ[z.spiel]})` : z.name).join(', ') + (andere.length > 2 ? ` und ${andere.length - 2} mehr` : '') : l.length ? 'nur du' : 'gerade niemand'; s.append(el('small', '', t)); } b.replaceChildren(el('i'), s); if (!$('onlinekarte').hidden) karte();
  }
  function karte() {
    const d = el('div', 'stkarte okarte'), ol = el('ul'), l = anwesend(), id = ich(), alt = leute.filter(z => !l.includes(z) && jetzt() - z.am < 7 * 864e5).sort((a, b) => b.am - a.am).slice(0, 5), zu = el('button', 'knopf', 'Schließen'); zu.onclick = schliessen;
    for (const z of l) { const li = el('li'), t = el('span'), du = z.id === id, geht = !du && $('menue').querySelector(`.karte[data-sp="${z.spiel}"]`); t.append(el('b', '', du ? `${z.name} (du)` : z.name), el('small', '', TEXT[z.spiel](z.wert))); li.append(el('i'), t); if (geht) { const b = el('button', 'omit', 'Auch!'); b.setAttribute('aria-label', `${z.name} spielt mit: gleiches Spiel öffnen`); b.onclick = () => { schliessen(); geh(z.spiel); }; li.append(b); } ol.append(li); } if (!l.length) ol.append(el('li', 'oleer', id ? 'Gerade ist niemand da.' : 'Gerade ist niemand da. Dich sieht man, sobald du einmal mit Namen gespielt hast.'));
    d.append(el('h2', '', l.length === 1 ? 'Gerade online: 1' : `Gerade online: ${l.length}`), ol); if (alt.length) { const o2 = el('ul', 'oalt'); for (const z of alt) { const li = el('li'), t = el('span'); t.append(el('b', '', z.name), el('small', '', `zuletzt da ${vor(jetzt() - z.am)}`)); li.append(el('i'), t); o2.append(li); } d.append(el('h3', '', 'Vorhin da'), o2); } d.append(zu); const h = $('onlinekarte'); h.replaceChildren(d); return zu;
  }
  function auf() { Ton.klick(); $('onlinekarte').hidden = false; karte().focus({ preventScroll: true }); lesen(); }
  function schliessen() { $('onlinekarte').hidden = true; $('online').focus({ preventScroll: true }); }
  /* wohin: liefert [Spiel, Stand]; oeffnen: startet ein Spiel aus der Liste heraus */
  function start(wohin, oeffnen) {
    if (ab) return; ab = true; wo = wohin; geh = oeffnen; $('online').onclick = auf; $('onlinekarte').onclick = e => { if (e.target === $('onlinekarte')) schliessen(); }; $('onlinekarte').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); schliessen(); } }); setInterval(takt, 1500);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (zuletzt) melden(true); } else { zuletzt = 0; gelesen = 0; takt(); } }); addEventListener('pagehide', () => { if (zuletzt && !document.hidden) melden(true); });
  }
  return { start, lesen, zeigen, get leute() { return anwesend(); }, get offen() { return !$('onlinekarte').hidden; } };
})();
