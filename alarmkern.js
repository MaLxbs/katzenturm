'use strict';
/* Mäusealarm, nur das Rechnen: Türme, Gegner, Wellen, Joker, Fusionen und die Heldin. Feste Schritte von 1/30 s, kein Bildschirm, damit auch der Autospieler damit rechnen kann.
   Maße in Feldern (eine Katze steht auf einem Feld). Grundregel für alles: Gleiche Farbe = doppelter Schaden.
   Ausbau: Stufe 1 bauen, Stufe 2 Richtung wählen, Stufe 3 und 4 je eine von zwei Varianten, dann fusionieren. */
const Alarmkern = (() => {
  const DT = 1 / 30, LEBEN = 20, START = 190, ENDE = 20, BOSSALLE = 5, FUSION = 240, SUPER = 1500, GLOCKEN = 3, SPEZ = 6.5, WOLLE = 18;

  /* =============== Türme. s Schaden, r Reichweite, t Sekunden je Aktion, w Trefferkreis. m: Malfaktoren, x: feste neue Werte =============== */
  const V = (name, text, m = {}, x = {}) => ({ name, text, m, x });
  const TURM = {
    kratz: { katze: 'kaya', farbe: 'rot', name: 'Kratzbaum', kurz: 'Kratzt alles, was nah vorbeikommt.', spruch: 'Krault auch Dicke. Mit Krallen.', stark: 'Waschbären und Bosse', schwach: 'kommt nicht an Tauben', luft: 0, g: { preis: 60, s: 13, r: 1.6, t: .5 }, wege: {
      a: { name: 'Wirbelwind', text: 'Dreht sich und trifft alle rundherum.', fuer: 'Gegen viele', farbe: 'gelb', m: { s: .78, r: 1.08 }, x: { rund: 1 }, v: [[V('Turbokrallen', 'Dreht sich viel schneller.', { t: .6 }), V('Lange Arme', 'Der Kreis wird viel größer.', { r: 1.32, s: 1.2 })], [V('Kreissäge', 'Jeder Treffer zählt doppelt.', {}, { mal: 2 }), V('Fellsturm', 'Fliegende Haare bremsen alle aus.', { s: 1.45 }, { l: .45 })]] },
      b: { name: 'Pranke', text: 'Ein Riesenhieb auf einen einzigen Gegner.', fuer: 'Gegen Dicke und Bosse', farbe: '', m: { s: 2.3, t: 1.5, r: 1.06 }, x: { gut: 2.6 }, v: [[V('Muckibude', 'Viel mehr Wucht in jedem Hieb.', { s: 1.55 }), V('Gute-Nacht-Hieb', 'Jeder dritte Hieb betäubt.', { s: 1.2 }, { b: 1 })], [V('Doppelwatschn', 'Links und rechts: haut zweimal zu.', {}, { mal: 2 }), V('Rausschmiss', 'Schleudert Gegner ein Stück zurück.', { s: 1.6 }, { z: .55 })]] } } },
    moerser: { katze: 'kaya', farbe: 'gelb', name: 'Haarball-Mörser', kurz: 'Schießt weit und trifft eine ganze Gruppe.', spruch: 'Hochgewürgt mit Liebe.', stark: 'Mäuseschwärme', schwach: 'kommt nicht an Tauben', luft: 0, g: { preis: 90, s: 15, r: 3.1, t: 1.6, w: .9 }, wege: {
      a: { name: 'Klebehaarball', text: 'Lässt eine Pfütze liegen, in der alle langsam werden.', fuer: 'Bremst ganze Gruppen', farbe: 'blau', m: { w: 1.12 }, x: { pl: .5, pd: 3.5 }, v: [[V('Doppelt klebrig', 'Die Pfütze klebt stärker und länger.', { s: 1.2 }, { pl: .66, pd: 6 }), V('Große Sauerei', 'Viel größerer Einschlag, viel größere Pfütze.', { w: 1.4, s: 1.15 })], [V('Magensäure', 'Die Pfütze ätzt jeden, der drinsteht.', { s: 1.15 }, { pa: .55 }), V('Dauerwürgen', 'Würgt fast doppelt so schnell.', { t: .55 })]] },
      b: { name: 'Riesenhaarball', text: 'Viel größer, viel mehr Wucht.', fuer: 'Gegen Gruppen und Dicke', farbe: 'rot', m: { s: 1.3, w: 1.35, t: 1.05 }, x: {}, v: [[V('Bowlingkugel', 'Noch schwerer: viel mehr Schaden.', { s: 1.55 }), V('Haarballregen', 'Drei kleinere Bälle statt einem.', { s: .62, w: .85 }, { n: 3 })], [V('Abrissbirne', 'Der Einschlag haut alle kurz um.', { s: 1.45, w: 1.15 }, { b: .7 }), V('Doppelwürger', 'Jedes Mal gleich die doppelte Ladung.', {}, { dop: 2 })]] } } },
    wasser: { katze: 'avi', farbe: 'blau', name: 'Wasserspritze', kurz: 'Macht nass und langsam.', spruch: 'Erst nass, dann langsam.', stark: 'Rennhamster', schwach: 'macht allein wenig Schaden', luft: 1, g: { preis: 70, s: 7, r: 2.25, t: .65, l: .42 }, wege: {
      a: { name: 'Eiszeit', text: 'Friert alle im Umkreis immer wieder ein.', fuer: 'Hält alle auf', farbe: 'gelb', m: { r: 1.08 }, x: { e: .8, ei: 4, ed: 2 }, v: [[V('Tiefkühltruhe', 'Wer friert, friert deutlich länger.', { s: 1.25 }, { e: 1.4 }), V('Schneesturm', 'Größerer Kreis und öfter Frost.', { r: 1.22 }, { ei: 2.9 })], [V('Eiszapfen', 'Wer friert, kassiert von allen Türmen mehr.', { s: 1.2 }, { bruch: 1.6 }), V('Gefrierbrand', 'Der Frost selbst macht richtig Schaden.', { s: 1.2 }, { ed: 9 })]] },
      b: { name: 'Hochdruck', text: 'Schiebt Gegner zurück und knackt Panzer.', fuer: 'Gegen Panzer', farbe: 'gruen', m: { s: 1.5 }, x: { z: .7 }, v: [[V('Feuerwehr', 'Mehr Druck, mehr Schaden.', { s: 1.6 }), V('Rückwärtsgang', 'Schiebt doppelt so weit zurück.', { s: 1.25 }, { z: 1.4 })], [V('Durchschuss', 'Der Strahl geht durch alle in einer Linie.', { s: 1.25, r: 1.15 }, { linie: 1 }), V('Zweite Düse', 'Spritzt zwei Gegner gleichzeitig nass.', { s: 1.3 }, { n: 2 })]] } } },
    laser: { katze: 'avi', farbe: 'pink', name: 'Laserpointer', kurz: 'Trifft sehr weit und immer genau.', spruch: 'Diesmal jagt der Punkt dich.', stark: 'Tauben', schwach: 'prallt an Topf-Ratten ab', luft: 1, g: { preis: 85, s: 11, r: 3.4, t: .5 }, wege: {
      a: { name: 'Dauerstrahl', text: 'Bleibt am selben Gegner und wird immer heißer.', fuer: 'Gegen Bosse', farbe: 'rot', m: { s: .56, t: .56, r: 1.06 }, x: { heiz: .045, hmax: 2.6 }, v: [[V('Brennglas', 'Wird viel schneller heiß.', { s: 1.25 }, { heiz: .13 }), V('Überhitzt', 'Wird am Ende noch viel heißer.', { s: 1.1 }, { hmax: 4.6 })], [V('Doppelstrahl', 'Zwei Strahlen auf einmal.', { s: 1.05 }, { n: 2 }), V('Grillfest', 'Steckt auch alle daneben in Brand.', { s: 1.35 }, { brand: .55 })]] },
      b: { name: 'Discokugel', text: 'Trifft mehrere Gegner gleichzeitig.', fuer: 'Gegen viele', farbe: 'gelb', m: { s: .82 }, x: { n: 3 }, v: [[V('Mehr Glitzer', 'Trifft sechs statt drei.', { s: 1.05 }, { n: 6 }), V('Schneller Beat', 'Blitzt viel schneller.', { t: .6 })], [V('Tanzfieber', 'Getroffene tanzen immer wieder auf der Stelle.', { s: 1.45 }, { tanz: .8 }), V('Glitzerbombe', 'Jeder Strahl trifft doppelt.', {}, { mal: 2 })]] } } },
    pups: { katze: 'maja', farbe: 'gruen', name: 'Pupswolke', kurz: 'Ihr Gift zieht durch jeden Panzer.', spruch: 'Dagegen hilft kein Topf.', stark: 'Topf-Ratten', schwach: 'reicht nicht weit', luft: 1, g: { preis: 75, s: 9, r: 2, t: 1.8, w: .8, d: 3, n: 1 }, wege: {
      a: { name: 'Dauergestank', text: 'Das Gift hält länger und wird mit jeder Wolke stärker.', fuer: 'Gegen Zähe und Bosse', farbe: 'rot', m: { s: .78 }, x: { d: 6, n: 4 }, v: [[V('Bohnenkur', 'Das Gift stapelt sich viel höher.', {}, { n: 8 }), V('Dicke Luft', 'Die Wolke wird viel größer.', { w: 1.45, r: 1.15, s: 1.15 })], [V('Ansteckend', 'Wer vergiftet umfällt, steckt die Nächsten an.', { s: 1.35 }, { ansteck: 1 }), V('Atemnot', 'Vergiftete schleichen nur noch.', { s: 1.3 }, { gl: .42 })]] },
      b: { name: 'Knallgas', text: 'Wer vergiftet umfällt, explodiert.', fuer: 'Gegen Gruppen', farbe: 'gelb', m: {}, x: { k: .28, kr: 1.05 }, v: [[V('Mehr Bumms', 'Viel größere Explosionen.', { s: 1.15 }, { k: .46, kr: 1.5 }), V('Doppelte Portion', 'Pupst fast doppelt so oft.', { t: .58 })], [V('Kettenreaktion', 'Explosionen vergiften die Nächsten.', { s: 1.25 }, { kette: 1 }), V('Streichholz', 'Die Wolke brennt: sofort richtig Schaden.', { s: 1.1 }, { sofort: 3.4 })]] } } },
    nacht: { katze: 'maja', farbe: 'lila', name: 'Nachtjägerin', kurz: 'Sieht Verstecktes und landet Glückstreffer.', spruch: 'Sieht alles. Verzeiht nichts.', stark: 'Maulwürfe', schwach: 'schwach gegen Schwärme', luft: 1, g: { preis: 65, s: 11, r: 2.15, t: .7, gs: 4 }, wege: {
      a: { name: 'Ninja', text: 'Springt weit und holt auch Tauben vom Himmel.', fuer: 'Gegen alles, was abhaut', farbe: 'pink', m: { r: 1.5, s: 1.12 }, x: {}, v: [[V('Doppelsprung', 'Springt gleich zum nächsten weiter.', {}, { n: 2 }), V('Glückspfote', 'Jeder zweite Treffer ist ein Glückstreffer.', { s: 1.1 }, { gs: 2 })], [V('Schattenklone', 'Zwei Schatten springen zusätzlich mit.', { s: .85 }, { plus: 2 }), V('Gnadenhieb', 'Wer schwach ist, fällt sofort um.', { s: 1.45 }, { tod: .28 })]] },
      b: { name: 'Taschendiebin', text: 'Klaut Leckerlis bei jedem Gegner und nach jeder Welle.', fuer: 'Für mehr Geld', farbe: '', m: { r: 1.1 }, x: { g: 14, gm: 1.4 }, v: [[V('Langfinger', 'Deutlich mehr Leckerlis pro Gegner.', { s: 1.25 }, { gm: 2.1 }), V('Sparstrumpf', 'Deutlich mehr Leckerlis pro Welle.', { s: 1.1 }, { g: 34 })], [V('Glückskatze', 'Glückstreffer werfen Leckerlis ab.', { s: 1.35 }, { ge: 3 }), V('Wegzoll', 'Wer an ihr vorbeiläuft, zahlt.', { s: 1.45 }, { zoll: 2 })]] } } },
  };
  const ARTEN = Object.keys(TURM), FARBNAME = { rot: 'Rot', gelb: 'Gelb', blau: 'Blau', pink: 'Pink', gruen: 'Grün', lila: 'Lila' }, ALLE = Object.keys(FARBNAME), FUER = Object.fromEntries(ARTEN.map(a => [TURM[a].farbe, a])), WUCHS = 1.5;
  const PAAR = { 'avi+kaya': { name: 'Schneelawine', text: 'Rollt einen riesigen Schneeball den Weg zurück, alles wird überfahren.' }, 'avi+maja': { name: 'Mondstrahl', text: 'Ein Strahl vom Himmel trifft den Stärksten, egal wo er steckt.' }, 'kaya+maja': { name: 'Stinkbombe', text: 'Eine Riesenwolke mitten ins Gedränge: betäubt und vergiftet.' } };

  /* =============== Gegner: v Felder je Sekunde, geld Leckerlis, weh verlorene Leben =============== */
  const GEGNER = {
    maus: { name: 'Maus', farbe: '', hp: 28, v: 1.25, geld: 6, weh: 1, text: 'Eine ganz normale Maus. Jeder Turm hilft.' },
    schwarm: { name: 'Mäuseschwarm', farbe: 'gelb', hp: 13, v: 1.45, geld: 3, weh: 1, text: 'Klein, aber unglaublich viele auf einmal.' },
    hamster: { name: 'Rennhamster', farbe: 'blau', hp: 34, v: 2.7, geld: 7, weh: 1, text: 'Flitzt an allem vorbei, wenn ihn niemand bremst.' },
    taube: { name: 'Taube', farbe: 'pink', hp: 42, v: 1.55, geld: 8, weh: 1, luft: 1, text: 'Fliegt. Kayas Türme kommen nicht an sie ran.' },
    ratte: { name: 'Topf-Ratte', farbe: 'gruen', hp: 62, v: 1.05, geld: 11, weh: 1, panzer: .3, text: 'Trägt einen Kochtopf. Fast alles prallt ab.' },
    maulwurf: { name: 'Maulwurf', farbe: 'lila', hp: 58, v: 1.1, geld: 11, weh: 1, tief: 1, text: 'Gräbt sich durch. Nur die Nachtjägerin entdeckt ihn, dann treffen ihn alle.' },
    dick: { name: 'Waschbär', farbe: 'rot', hp: 250, v: .8, geld: 26, weh: 3, text: 'Dick und zäh. Kostet drei Leben, wenn er durchkommt.' },
    sauger: { name: 'Der Staubsauger', farbe: 'rot', hp: 770, v: .62, geld: 90, weh: 5, boss: 1, text: 'Boss! Saugt Türme in der Nähe kurz lahm.' },
    wanne: { name: 'Die Badewanne', farbe: 'rot', hp: 810, v: .6, geld: 110, weh: 5, boss: 1, glatt: 1, text: 'Boss! Wird nie langsam. Und kippt sie um, kommen Mäuse raus.' },
    arzt: { name: 'Der Tierarzt', farbe: 'rot', hp: 850, v: .64, geld: 130, weh: 5, boss: 1, text: 'Boss! Gibt Türmen in der Nähe eine Spritze, dann schlafen sie.' },
  };

  /* =============== Karten: Weg durch die Feldmitten, zu = Felder, auf denen schon etwas steht =============== */
  const KARTEN = [
    { nr: 1, name: 'Garten', art: 'garten', B: 8, H: 11, weg: [[1, -1], [1, 2], [6, 2], [6, 5], [1, 5], [1, 8], [5, 8], [5, 10]], zu: [[0, 0], [7, 0], [3, 0], [0, 10], [1, 10], [7, 7], [7, 10], [6, 10]], held: [3.5, 5], hund: [6, 10] },
  ];
  function karteBauen(k) {
    const teile = []; let l = 0; for (let i = 1; i < k.weg.length; i++) { const [a, b] = k.weg[i - 1], [c, d] = k.weg[i], n = Math.abs(c - a) + Math.abs(d - b); teile.push({ x: a, y: b, dx: Math.sign(c - a), dy: Math.sign(d - b), von: l, n }); l += n; }
    const besetzt = new Set(k.zu.map(([x, y]) => x + ',' + y)); for (const t of teile) for (let i = 0; i <= t.n; i++) besetzt.add((t.x + t.dx * i) + ',' + (t.y + t.dy * i));
    const ort = s => { let t = teile[0]; for (const q of teile) if (s >= q.von) t = q; const u = Math.min(t.n, s - t.von); return [t.x + t.dx * u, t.y + t.dy * u, t.dx, t.dy]; };
    const naechst = (x, y) => { let b = 9e9, s = 0; for (let i = 1; i < l; i += .25) { const o = ort(i), d = (o[0] - x) ** 2 + (o[1] - y) ** 2; if (d < b) { b = d; s = i; } } return s; };
    return { ...k, k, teile, lang: l, ort, naechst, besetzt, frei: (x, y) => x >= 0 && y >= 0 && x < k.B && y < k.H && !besetzt.has(x + ',' + y) };
  }

  /* =============== Wellen: für alle gleich. [Gegner, Anzahl, Abstand in s, Beginn in s] =============== */
  const PLAN = [null,
    [['maus', 7, .9, 0]], [['schwarm', 16, .26, 0]], [['maus', 6, .7, 0], ['hamster', 5, .8, 3]], [['taube', 5, .9, 0], ['schwarm', 12, .26, 3]], [['sauger', 1, 1, 0], ['maus', 8, .7, 4]],
    [['ratte', 6, 1.1, 0], ['hamster', 6, .6, 5]], [['dick', 3, 2.2, 0], ['schwarm', 16, .24, 4]], [['maus', 8, .6, 0], ['maulwurf', 5, 1.1, 2]], [['taube', 10, .6, 0], ['ratte', 6, .9, 4]], [['wanne', 1, 1, 0], ['hamster', 12, .5, 5]],
    [['schwarm', 42, .16, 0]], [['ratte', 10, .8, 0], ['maulwurf', 7, .8, 5]], [['dick', 6, 1.6, 0], ['taube', 9, .6, 4]], [['hamster', 20, .38, 0], ['schwarm', 22, .2, 4]], [['arzt', 1, 1, 0], ['maulwurf', 9, .8, 4]],
    [['taube', 18, .42, 0], ['dick', 5, 1.5, 4]], [['ratte', 16, .6, 0], ['hamster', 14, .4, 6]], [['maulwurf', 14, .55, 0], ['schwarm', 34, .16, 4]], [['hamster', 10, .4, 0], ['taube', 10, .5, 3], ['ratte', 10, .6, 6], ['dick', 5, 1.4, 9]], [['sauger', 1, 1, 0], ['arzt', 1, 1, 5], ['schwarm', 30, .18, 8]]];
  const REIHE = ['hamster', 'ratte', 'taube', 'schwarm', 'maulwurf', 'dick'], GROB = { hamster: 22, ratte: 15, taube: 19, schwarm: 48, maulwurf: 15, dick: 8 }, ENG = { hamster: .34, ratte: .6, taube: .4, schwarm: .15, maulwurf: .55, dick: 1.3 };
  function welle(w) {
    if (w <= ENDE) return PLAN[w]; const i = w - ENDE, m = 1 + i * .03, g = (a, f, ab) => [a, Math.max(2, Math.round(GROB[a] * f * m)), ENG[a], ab];
    if (w % BOSSALLE === 0) { const b = ['wanne', 'arzt', 'sauger'], j0 = i / BOSSALLE, n = Math.min(4, 1 + Math.floor(i / 15)); return [...Array(n)].map((_, j) => [b[(j + j0) % 3], 1, 1, j * 4]).concat([g(REIHE[j0 % 6], .7, 6)]); }
    const a = REIHE[i % 6], b = REIHE[(i * 2 + 1 + Math.floor(i / 6)) % 6]; return a === b ? [g(a, 1.3, 0)] : [g(a, .8, 0), g(b, .7, 5)];
  }
  /* So viel zäher werden sie von Welle zu Welle */
  const haerte = w => (1 + .12 * (w - 1)) * 1.22 ** (w - 1);
  const farbenDer = w => [...new Set(welle(w).map(([a]) => GEGNER[a].farbe).filter(Boolean))], artenDer = w => [...new Set(welle(w).map(([a]) => a))];

  /* =============== Joker: nach jeder fünften Welle einer von dreien =============== */
  const JOKER = {
    minze: { name: 'Katzenminze', text: 'Zum Aufheben: Alle Türme sind 10 Sekunden doppelt so schnell.', los: 1 }, schlaf: { name: 'Mittagsschlaf', text: 'Zum Aufheben: Alle Gegner schlafen 5 Sekunden ein.', los: 1 }, topf: { name: 'Blumentopf', text: 'Zum Aufheben: Fällt vom Balkon auf die vordersten Gegner.', los: 1 },
    kaya: { name: 'Frisch gewetzte Krallen', text: 'Kayas Türme machen 25 % mehr Schaden.' }, avi: { name: 'Zielwasser', text: 'Avis Türme machen 25 % mehr Schaden.' }, maja: { name: 'Bohneneintopf', text: 'Majas Türme machen 25 % mehr Schaden.' },
    hoch: { name: 'Hochsitz', text: 'Alle Türme reichen 12 % weiter.' }, karte: { name: 'Treuekarte', text: 'Bauen und Aufrüsten kostet 12 % weniger.' }, zins: { name: 'Sparschwein', text: 'Nach jeder Welle 8 % Zinsen auf deine Leckerlis.' }, dose: { name: 'Dosenöffner', text: 'Sofort eine große Portion Leckerlis.', gleich: 1 }, napf: { name: 'Nachschlag', text: 'Sofort 4 Leben zurück.', gleich: 1 },
  };
  const gleichung = z => z.w * 14 + 80;
  function jokerWahl(z, zufall = Math.random) { const l = Object.keys(JOKER).filter(j => !(j === 'napf' && z.leben >= LEBEN) && (z.boni[j] || 0) < 3), los_ = l.filter(j => JOKER[j].los), r = [], nimm = a => { const x = a.filter(j => !r.includes(j)); if (x.length) r.push(x[Math.floor(zufall() * x.length)]); }; nimm(los_); nimm(l); nimm(l); return r.sort(() => zufall() - .5); }
  function jokerNehmen(z, j) { const J = JOKER[j]; if (J.los) z.vorrat.push(j); else if (j === 'dose') z.geld += gleichung(z); else if (j === 'napf') z.leben = Math.min(LEBEN + 4, z.leben + 4); else z.boni[j] = (z.boni[j] || 0) + 1; }
  function jokerLos(z, j, e) { const i = z.vorrat.indexOf(j); if (i < 0) return false; if (j === 'topf' && !vorderste(z)) return false; z.vorrat.splice(i, 1); if (j === 'minze') z.minze = 10; else if (j === 'schlaf') for (const g of z.gegner) g.schlaf = GEGNER[g.art].boss ? 2 : 5; else { const g = vorderste(z); z.toepfe.push({ x: g.x, y: g.y, t: .9 }); } if (e) e.push(['joker', j]); return true; }
  const vorderste = z => z.gegner.reduce((a, g) => !a || g.s > a.s ? g : a, null);

  /* =============== Spielstand =============== */
  const neuHeld = k => { const [x, y] = (KARTEN[k - 1] || KARTEN[0]).held; return { x, y, zx: x, zy: y, cd: 0, n: 0, fauch: 5, geht: false, blick: 1 }; };
  const neu = (karte = 1) => ({ karte, w: 0, lauf: false, geld: START, leben: LEBEN, glocken: 0, bosse: 0, superda: false, tuerme: [], gegner: [], kommen: [], kugeln: [], wolken: [], pfuetzen: [], toepfe: [], lawinen: [], held: neuHeld(karte), t: 0, minze: 0, vorrat: [], boni: {}, nr: 1, tot: false, besiegt: 0, hund: true, hundlauf: null, wolle: 0, knaeuel: [], schule: false });
  /* zum Aufheben zwischen zwei Besuchen: mitten in der Welle gilt der Stand vom Wellenbeginn, nur verlorene Leben bleiben verloren */
  const reihe = t => [t.art, t.x, t.y, t.st, t.weg, t.v3, t.v4, t.wert, t.ziel, t.glanz || 0, t.teile ? t.teile.map(p => [p.art, p.weg, p.v3, p.v4]) : 0];
  const stand = z => ({ geld: z.geld, tuerme: z.tuerme.map(reihe), vorrat: [...z.vorrat], glocken: z.glocken, bosse: z.bosse, superda: z.superda });
  const packen = z => ({ karte: z.karte, w: z.lauf ? z.w - 1 : z.w, leben: z.leben, ...(z.lauf ? z.davor : stand(z)), boni: { ...z.boni }, besiegt: z.besiegt, hund: z.hund, schule: z.schule, s3: z.s3, wahl: z.wahl || null, held: [z.held.zx, z.held.zy] });
  const auspacken = p => { const z = neu(p.karte); Object.assign(z, { w: p.w, geld: p.geld, leben: p.leben, glocken: p.glocken || 0, bosse: p.bosse || 0, superda: !!p.superda, vorrat: p.vorrat || [], boni: p.boni || {}, besiegt: p.besiegt || 0, hund: p.hund !== false, schule: !!p.schule, s3: !!p.s3, wahl: p.wahl || null }); if (p.held) { z.held.x = z.held.zx = p.held[0]; z.held.y = z.held.zy = p.held[1]; } for (const [art, x, y, st, weg, v3, v4, wert, ziel, glanz, teile] of p.tuerme) { const t = turm(z, art, x, y, wert); Object.assign(t, { st, weg, v3, v4, ziel, glanz }); if (teile) t.teile = teile.map(([a, b, c, d]) => teil(t, { art: a, weg: b, v3: c, v4: d })); z.tuerme.push(t); } return z; };
  const turm = (z, art, x, y, wert) => ({ nr: z.nr++, art, x, y, st: 1, weg: '', v3: '', v4: '', wert, ziel: 'vorn', cd: .2, n: 0, aus: 0, hitze: 0, glanz: 0, uhr: 0, leistung: 0 });
  const teil = (t, a) => ({ nr: t.nr, art: a.art, x: t.x, y: t.y, st: 4, weg: a.weg, v3: a.v3, v4: a.v4, eltern: t, cd: .3, n: 0, hitze: 0, uhr: 0 });

  /* =============== Werte eines Turms aus Stufe, Richtung und Varianten =============== */
  const deckung = (k, x, y, r) => { let n = 0; for (let s = .5; s < k.lang; s += .25) { const o = k.ort(s); if (Math.hypot(o[0] - x, o[1] - y) <= r) n++; } return n; };
  const ij = k => k === 'b' ? 1 : 0, lager = new Map();
  function werte(t) {
    if (t.art === 'super') return { s: 46 * 1.3 ** t.glanz, r: 4.2, t: .5, n: 5 }; if (t.art === 'fusion') return werte(t.teile[0]);
    const key = t.art + t.st + t.weg + t.v3 + t.v4; let q = lager.get(key); if (!q) { const T = TURM[t.art]; q = { ...T.g, s: T.g.s * WUCHS ** (t.st - 1), r: T.g.r * (1 + .03 * (t.st - 1)) }; const W = T.wege[t.weg], drauf = o => { for (const k in o.m) q[k] *= o.m[k]; Object.assign(q, o.x); }; if (t.st > 1) drauf(W); if (t.st > 2) drauf(W.v[0][ij(t.v3)]); if (t.st > 3) drauf(W.v[1][ij(t.v4)]); lager.set(key, q); }
    if (t.eltern) { const f = 1.7 * 1.3 ** t.eltern.glanz; return { ...q, s: q.s * f, r: Math.max(q.r * 1.12, 2.1) }; } return q;
  }
  const farben = t => { if (t.eltern) t = t.eltern; if (t.art === 'super') return ALLE; if (t.art === 'fusion') return [...new Set(t.teile.flatMap(p => [TURM[p.art].farbe, TURM[p.art].wege[p.weg].farbe]).filter(Boolean))]; const T = TURM[t.art], w = t.st > 1 && T.wege[t.weg].farbe; return w ? [T.farbe, w] : [T.farbe]; };
  const katzenVon = t => t.art === 'super' ? ['avi', 'kaya', 'maja'] : t.art === 'fusion' ? t.teile.map(p => TURM[p.art].katze) : [TURM[t.art].katze], paarVon = t => katzenVon(t).sort().join('+');
  const nameVon = t => t.art === 'super' ? 'Regenbogen-Superturm' : t.art === 'fusion' ? PAAR[paarVon(t)].name : t.st > 1 ? TURM[t.art].wege[t.weg].name : TURM[t.art].name;
  const weite = (z, t) => (t.art === 'fusion' ? Math.max(...t.teile.map(p => werte(p).r)) : werte(t).r) * (1 + .12 * (z.boni.hoch || 0)), rabatt = z => 1 - .12 * (z.boni.karte || 0), rund5 = n => Math.round(n / 5) * 5;
  const preis = (z, art) => art === 'super' ? rund5(SUPER * rabatt(z)) : rund5(TURM[art].g.preis * rabatt(z)), FAKTOR = [0, 1, 1.1, 1.8, 3.2];
  /* Was geht als Nächstes? Immer zwei Möglichkeiten, erst die Richtung, dann je zwei Varianten */
  function optionen(z, t) {
    if (t.art === 'super' || t.art === 'fusion') return [{ key: 'glanz', name: 'Veredeln', text: '30 % mehr Schaden. Geht immer wieder.', preis: rund5((t.art === 'super' ? 600 : 380) * 1.45 ** t.glanz * rabatt(z)) }]; if (t.st >= 4) return [];
    const T = TURM[t.art], p = rund5(T.g.preis * FAKTOR[t.st + 1] * rabatt(z)); return ['a', 'b'].map(key => { if (t.st === 1) { const W = T.wege[key]; return { key, name: W.name, text: W.text, fuer: W.fuer, farbe: W.farbe, preis: p, richtung: 1 }; } const q = T.wege[t.weg].v[t.st - 2][ij(key)]; return { key, name: q.name, text: q.text, preis: p }; });
  }
  const erloes = t => Math.floor(t.wert * .7 / 5) * 5;
  function bauen(z, k, art, x, y) { const p = preis(z, art), S = art === 'super'; if (z.geld < p || !k.frei(x, y) || z.tuerme.some(t => t.x === x && t.y === y) || (S && (z.superda || z.glocken < GLOCKEN))) return null; z.geld -= p; if (S) { z.glocken -= GLOCKEN; z.superda = true; } const t = turm(z, art, x, y, p); if (S) t.st = 5; z.tuerme.push(t); return t; }
  function aufwerten(z, t, key) { const o = optionen(z, t).find(o => o.key === key); if (!o || z.geld < o.preis) return false; z.geld -= o.preis; t.wert += o.preis; if (key === 'glanz') { t.glanz++; return true; } t.st++; if (t.st === 2) t.weg = key; else if (t.st === 3) t.v3 = key; else t.v4 = key; t.cd = Math.min(t.cd, .2); return true; }
  function verkaufen(z, t) { z.geld += erloes(t); if (t.art === 'super') z.superda = false; z.tuerme = z.tuerme.filter(x => x !== t); }
  /* Fusion: zwei fertige Türme verschiedener Katzen, ein Glöckchen */
  const fertig = t => t.st === 4 && TURM[t.art], partner = (z, t) => fertig(t) ? z.tuerme.filter(q => q !== t && fertig(q) && TURM[q.art].katze !== TURM[t.art].katze) : [], fusionspreis = z => rund5(FUSION * rabatt(z));
  function fusionieren(z, t, q) { const p = fusionspreis(z); if (z.glocken < 1 || z.geld < p || !partner(z, t).includes(q)) return null; z.geld -= p; z.glocken--; const f = turm(z, 'fusion', t.x, t.y, t.wert + q.wert + p); f.st = 5; f.leistung = (t.leistung || 0) + (q.leistung || 0); f.ziel = t.ziel; f.teile = [teil(f, t), teil(f, q)]; f.uhr = SPEZ - 1.5; z.tuerme = z.tuerme.filter(x => x !== t && x !== q); z.tuerme.push(f); return f; }

  /* =============== Welle starten, auch früher =============== */
  const darfLos = z => !z.tot && !z.wahl && !z.kommen.length && (!z.lauf || (z.gegner.length > 0 && z.w % BOSSALLE !== 0));
  const fruehgeld = z => z.lauf ? Math.min(60, 4 * z.gegner.length + z.w) : 0;
  function los(z) {
    if (!darfLos(z)) return false; z.geld += fruehgeld(z); z.w++; z.lauf = true; z.davor = stand(z); z.t = 0; z.weg2 = 0;
    const h = haerte(z.w); let glocke = z.w % BOSSALLE === 0; for (const [art, n, ab, von] of welle(z.w)) for (let i = 0; i < n; i++) { const B = GEGNER[art].boss; z.kommen.push({ art, t: von + i * ab, hp: Math.round(GEGNER[art].hp * (B ? h ** .86 : h)), w: z.w, glocke: B && glocke }); if (B) glocke = false; } z.kommen.sort((a, b) => a.t - b.t); z.soll = z.kommen.length + z.gegner.length; return true;
  }
  const anteil = z => !z.lauf || !z.soll ? 0 : Math.max(0, Math.min(99, Math.floor(100 * (z.soll - z.kommen.length - z.gegner.length - z.weg2) / z.soll)));

  /* =============== Treffer =============== */
  function treffen(z, g, s, t, e, art = '') {
    if (g.hp <= 0) return; const G = GEGNER[g.art], echt = t && (t.eltern || t), S = echt && echt.art === 'super', F = t && t !== z.held ? farben(t) : [], gut = S || (G.farbe && F.includes(G.farbe)); if (g.tief && !g.licht && art !== 'topf') return;
    let d = s; if (gut) d *= t.art === 'kratz' && t.weg === 'b' && G.farbe === 'rot' ? 2.6 : 2; if (t && TURM[t.art]) d *= 1 + .25 * (z.boni[TURM[t.art].katze] || 0); const ab = G.panzer && !gut && art !== 'topf'; if (ab) d *= t === z.held ? .55 : G.panzer; if (g.bruch > 0) d *= 1.6;
    g.hp -= d; g.weh = .12; if (echt) echt.leistung = (echt.leistung || 0) + Math.min(d, d + g.hp); if (art !== 'gift') e.push(['treffer', g, t, gut ? 2 : ab && t !== z.held ? 0 : 1, d]); if (g.hp <= 0) umfallen(z, g, t, e);
  }
  const vergiften = (g, s, d, n, t, q) => { g.gift = Math.max(g.giftT > 0 ? g.gift : 0, s); g.giftT = Math.max(g.giftT, d); g.stapel = Math.min(n, (g.stapel || 0) + 1); g.giftTurm = t; g.giftQ = q; };
  function umfallen(z, g, t, e) {
    const G = GEGNER[g.art], q = t && t.art === 'nacht' ? werte(t) : 0; let geld = G.geld * (g.w > ENDE ? 1 + (g.w - ENDE) * .015 : 1); if (q.gm) geld *= q.gm; geld = Math.round(geld); z.geld += geld; z.besiegt++; e.push(['tot', g, t, geld]); if (G.boss) { z.bosse++; if (g.glocke) { z.glocken++; e.push(['glocke', g]); } }
    if (g.art === 'wanne') for (let i = 0; i < 8; i++) z.gegner.push(gegner(z, 'maus', Math.max(0, g.s - .15 - i * .22), Math.round(GEGNER.maus.hp * haerte(g.w) * .6), g.w));
    const Q = g.giftT > 0 && g.giftQ; if (Q && Q.k) { const r = Q.kr; e.push(['knall', g.x, g.y, r, g.giftTurm]); for (const x of z.gegner) if (x !== g && x.hp > 0 && (!x.tief || x.licht > 0) && Math.hypot(x.x - g.x, x.y - g.y) < r) { x.warte = (x.warte || 0) + g.max * Q.k; x.warteT = g.giftTurm; if (Q.kette) vergiften(x, Q.s, Q.d, 1, g.giftTurm, Q); } }
    if (Q && Q.ansteck) { let n = 0; for (const x of z.gegner) if (n < 4 && x !== g && x.hp > 0 && (!x.tief || x.licht > 0) && Math.hypot(x.x - g.x, x.y - g.y) < 1.4) { n++; vergiften(x, g.gift, Q.d, Q.n, g.giftTurm, Q); x.stapel = Math.max(x.stapel, Math.ceil(g.stapel * .7)); } if (n) e.push(['ansteck', g]); }
  }
  const gegner = (z, art, s, hp, w, glocke) => ({ nr: z.nr++, art, s, hp, max: hp, w, glocke: !!glocke, x: 0, y: 0, dx: 0, dy: 1, seit: (z.nr * 37 % 11 - 5) * .028, langsam: 0, lT: 0, eis: 0, giftT: 0, gift: 0, stapel: 0, weh: 0, tief: !!GEGNER[art].tief, licht: 0, schlaf: 0, kraft: 0, alt: 0 });

  /* =============== Ein Schritt =============== */
  const siehtMan = g => !g.tief || g.licht > 0, luftig = t => t.art === 'super' || (t.eltern ? t.eltern.teile.some(p => TURM[p.art].luft) : TURM[t.art].luft), kann = (T, g) => T.luft || !GEGNER[g.art].luft;
  function ziele(z, t, n = 1, r = weite(z, t) + .15) { const L = luftig(t), l = [], ziel = (t.eltern || t).ziel; for (const g of z.gegner) if (g.hp > 0 && g.s > .3 && siehtMan(g) && (L || !GEGNER[g.art].luft) && (g.x - t.x) ** 2 + (g.y - t.y) ** 2 <= r * r) l.push(g); if (n >= l.length && n > 20) return l; l.sort(ziel === 'stark' ? (a, b) => b.hp - a.hp || b.s - a.s : (a, b) => b.s - a.s); return l.slice(0, n); }
  function bremsen(g, l, d) { if (GEGNER[g.art].glatt) return; if (GEGNER[g.art].boss) l *= .5; if (l >= g.langsam || g.lT <= 0) g.langsam = l; g.lT = Math.max(g.lT, d); }
  /* nach dem Auftauen ist jeder eine Weile frostfest, sonst käme keiner mehr vom Fleck */
  function frieren(g, d, tanz) { if (GEGNER[g.art].glatt || g.warm > 0) return false; if (GEGNER[g.art].boss) d *= .25; if (tanz) g.tanz = Math.max(g.tanz || 0, d); else g.eis = Math.max(g.eis, d); g.warm = d + 2.3; return true; }
  function schieben(g, z_) { if (GEGNER[g.art].boss || g.halt > 0) return; g.schub = (g.schub || 0) + 1; g.s = Math.max(.3, g.s - z_ * .8 ** (g.schub - 1)); g.halt = 2.4; }
  function handeln(z, k, t, e) {
    const q = werte(t), mal = q.mal || 1;
    if (t.art === 'kratz') {
      if (q.rund) { const l = ziele(z, t, 99); if (!l.length) return false; for (const g of l) for (let i = 0; i < mal; i++) { treffen(z, g, q.s, t, e); if (q.l) bremsen(g, q.l, 1.2); } e.push(['wirbel', t]); return true; }
      const [g] = ziele(z, t); if (!g) return false; t.n++; e.push(['kralle', t, g]); for (let i = 0; i < mal; i++) treffen(z, g, q.s, t, e); if (q.b && t.n % 3 === 0 && frieren(g, q.b, 1)) e.push(['umgehauen', g]); if (q.z && g.hp > 0) schieben(g, q.z); return true;
    }
    if (t.art === 'moerser') {
      const n = (q.n || 1) * (q.dop || 1), l = ziele(z, t, n); if (!l.length) return false; for (let i = 0; i < n; i++) { const g = l[i % l.length], d = .32 + Math.hypot(g.x - t.x, g.y - t.y) * .12, s = tempo(g) ? g.s + tempo(g) * d * 1 : g.s, o = k.ort(Math.min(k.lang, s)), v = i >= l.length ? .35 : 0; z.kugeln.push({ x0: t.x, y0: t.y, x: o[0] + Math.cos(i * 2.4) * v, y: o[1] + Math.sin(i * 2.4) * v, t: -i * .11, d, turm: t, q }); } e.push(['wurf', t, l[0].x, l[0].y]); return true;
    }
    if (t.art === 'wasser') {
      if (q.e) { t.uhr += q.t; if (t.uhr >= q.ei) { const l = ziele(z, t, 99); if (l.length) { t.uhr = 0; for (const x of l) { frieren(x, q.e); if (q.bruch) x.bruch = Math.max(x.bruch || 0, q.e + 1); treffen(z, x, q.s * q.ed, t, e, 'eis'); } e.push(['eis', t]); } } }
      const l = ziele(z, t, q.n || 1); if (!l.length) return false; for (const g of l) { e.push(['wasser', t, g, q.linie]); const lx = g.x - t.x, ly = g.y - t.y, ll = Math.hypot(lx, ly) || 1, R = weite(z, t) + .6; for (const x of z.gegner) { if (x.hp <= 0 || !siehtMan(x)) continue; const a = Math.hypot(x.x - g.x, x.y - g.y), u = ((x.x - t.x) * lx + (x.y - t.y) * ly) / ll, quer = Math.abs((x.x - t.x) * ly - (x.y - t.y) * lx) / ll, voll = x === g || (q.linie && u > 0 && u < R && quer < .42); if (!voll && a > .45) continue; treffen(z, x, voll ? q.s : q.s * .5, t, e); bremsen(x, q.l, 1.6); if (q.z && x.hp > 0) schieben(x, q.z * (voll ? 1 : .6)); } } return true;
    }
    if (t.art === 'laser') {
      if (q.heiz) { let g = t.fest && z.gegner.find(x => x.nr === t.fest && x.hp > 0 && siehtMan(x) && Math.hypot(x.x - t.x, x.y - t.y) <= weite(z, t) + .3); if (!g) { [g] = ziele(z, { ...t, eltern: t.eltern && { ...t.eltern, ziel: 'stark' }, ziel: 'stark' }); t.hitze = 0; } if (!g) { t.fest = 0; return false; } t.fest = g.nr; t.hitze = Math.min(1, t.hitze + q.heiz); const l = [g]; if (q.n > 1) l.push(...ziele(z, t, 3).filter(x => x !== g).slice(0, q.n - 1)); if (q.n > 1 && l.length < q.n) l.push(g); for (const x of l) { e.push(['strahl', t, x, t.hitze]); treffen(z, x, q.s * (1 + t.hitze * q.hmax), t, e); if (q.brand) { for (const y of z.gegner) if (y !== x && y.hp > 0 && siehtMan(y) && Math.hypot(y.x - x.x, y.y - x.y) < .95) treffen(z, y, q.s * (1 + t.hitze * q.hmax) * q.brand, t, e); } } return true; }
      const l = ziele(z, t, q.n || 1); if (!l.length) return false; t.n++; for (const g of l) { e.push(['laser', t, g]); for (let i = 0; i < mal; i++) treffen(z, g, q.s, t, e); if (q.tanz && t.n % 4 === 0) frieren(g, q.tanz, 1); } return true;
    }
    if (t.art === 'pups') { const [g] = ziele(z, t); if (!g) return false; z.wolken.push({ x: g.x, y: g.y, r: q.w, t: 0, d: 1.5, turm: t, q, drin: new Set() }); e.push(['pups', t, g.x, g.y]); return true; }
    if (t.art === 'super') { const l = ziele(z, t, 5); if (!l.length) return false; for (const g of l) { e.push(['regen', t, g]); treffen(z, g, q.s, t, e); } return true; }
    const l = ziele(z, t, (q.n || 1) + (q.plus || 0)); if (!l.length) return false; t.n++; const gluck = t.n % q.gs === 0; l.forEach((g, i) => { e.push(['sprung', t, g, gluck, i]); treffen(z, g, q.s * (gluck ? 3 : 1), t, e); if (q.tod && g.hp > 0 && !GEGNER[g.art].boss && g.hp < g.max * q.tod) { e.push(['gnade', g]); treffen(z, g, g.hp + 1, null, e, 'topf'); } }); if (gluck && q.ge) { z.geld += q.ge; e.push(['muenze', t, q.ge]); } return true;
  }
  /* Spezialangriff der fusionierten Türme und des Superturms */
  function spezial(z, k, t, e) {
    const s = t.art === 'super' ? werte(t).s * 4 : t.teile.reduce((a, p) => a + werte(p).s / Math.max(.3, werte(p).t), 0) * .9, p = t.art === 'super' ? 'super' : paarVon(t), v = z.gegner.filter(g => g.hp > 0 && g.s > .3); if (!v.length) return false;
    if (p === 'super') { const l = ziele(z, t, 99, weite(z, t) + .6); if (!l.length) return false; for (const g of l) { treffen(z, g, s, t, e); frieren(g, .6, 1); } e.push(['regenwelle', t]); return true; }
    if (p === 'avi+kaya') { const s0 = Math.min(k.lang - .5, k.naechst(t.x, t.y) + 2.5); if (!v.some(g => g.s < s0 && g.s > s0 - 11)) return false; z.lawinen.push({ s: s0, bis: Math.max(0, s0 - 11), d: s * 1.15, turm: t, drin: new Set(), x: 0, y: 0 }); e.push(['lawine', t]); return true; }
    if (p === 'avi+maja') { const g = v.reduce((a, b) => b.hp > a.hp ? b : a); for (const x of v) if (x.tief && Math.hypot(x.x - g.x, x.y - g.y) < 2) x.licht = 3; e.push(['mond', g.x, g.y, t]); for (const x of v) { const a = Math.hypot(x.x - g.x, x.y - g.y); if (a < .9) treffen(z, x, x === g ? s * 2.6 : s * 1.2, t, e); } return true; }
    const g = v.filter(siehtMan).map(g => [v.filter(x => Math.hypot(x.x - g.x, x.y - g.y) < 1.6).length, g]).sort((a, b) => b[0] - a[0])[0]; if (!g) return false; e.push(['stink', g[1].x, g[1].y, t]); const q = { k: 0 }; for (const x of v) if (siehtMan(x) && Math.hypot(x.x - g[1].x, x.y - g[1].y) < 1.7) { treffen(z, x, s, t, e); if (x.hp > 0) { frieren(x, 1, 1); vergiften(x, s * .35, 4, 3, t, q); } } return true;
  }
  /* Miauberus: drei Köpfe beißen reihum, bremst, wer direkt an ihr vorbeiwill, und faucht ab und zu alle an */
  const heldKraft = z => 8.5 * (1 + .32 * z.bosse) * 1.075 ** Math.max(0, z.w - 1);
  function heldSchritt(z, e) {
    const h = z.held, dx = h.zx - h.x, dy = h.zy - h.y, d = Math.hypot(dx, dy); h.geht = d > .04; if (h.geht) { const v = Math.min(d, 3.6 * DT); h.x += dx / d * v; h.y += dy / d * v; if (Math.abs(dx) > .05) h.blick = Math.sign(dx); }
    h.cd -= DT; h.fauch -= DT; const nah = z.gegner.filter(g => g.hp > 0 && siehtMan(g) && Math.hypot(g.x - h.x, g.y - h.y) < 1.75); if (!nah.length) return; for (const g of nah) if (!GEGNER[g.art].luft && Math.hypot(g.x - h.x, g.y - h.y) < .85) bremsen(g, .42, .25);
    if (h.geht) return; if (h.fauch <= 0 && nah.length > 1) { h.fauch = 9; e.push(['fauch', h]); for (const g of nah) { treffen(z, g, heldKraft(z) * 2.2, h, e); if (g.hp > 0) frieren(g, .9, 1); } return; }
    if (h.cd <= 0) { h.cd = .36; h.n++; const g = nah.reduce((a, b) => b.s > a.s ? b : a); if (Math.abs(g.x - h.x) > .1) h.blick = Math.sign(g.x - h.x); e.push(['biss', h, g, h.n % 3]); treffen(z, g, heldKraft(z), h, e); }
  }
  /* Wollknäuel: alle paar Sekunden einmal werfen, verheddert alle im Kreis, auch Verstecktes und Fliegendes */
  const werfen = (z, x, y) => { if (z.wolle > 0 || z.tot) return false; z.wolle = WOLLE; z.knaeuel.push({ x, y, t: 0, d: .42 }); return true; };
  const heldHin = (z, k, x, y) => { z.held.zx = Math.max(-.2, Math.min(k.B - .8, x)); z.held.zy = Math.max(-.2, Math.min(k.H - .8, y)); };
  const tempo = g => { const G = GEGNER[g.art]; return g.eis > 0 || g.schlaf > 0 || g.tanz > 0 ? 0 : G.v * (g.lT > 0 ? 1 - g.langsam : 1); };
  function schritt(z, k, e) {
    if (z.tot) return; if (z.minze > 0) z.minze = Math.max(0, z.minze - DT); if (z.wolle > 0) z.wolle = Math.max(0, z.wolle - DT);
    if (z.lauf) { z.t += DT; while (z.kommen.length && z.kommen[0].t <= z.t) { const q = z.kommen.shift(); z.gegner.push(gegner(z, q.art, 0, q.hp, q.w, q.glocke)); } }
    /* Nachtjägerinnen (auch in Fusionen) und der Superturm leuchten Verstecktes an */
    const jaeger = z.tuerme.filter(t => t.aus <= 0 && (t.art === 'nacht' || t.art === 'super' || (t.teile && t.teile.some(p => p.art === 'nacht')))), zoll = z.tuerme.filter(t => t.art === 'nacht' && t.v4 === 'b' && t.weg === 'b');
    for (const g of z.gegner) {
      if (g.hp <= 0) continue; const G = GEGNER[g.art]; g.alt += DT; g.weh = Math.max(0, g.weh - DT); for (const f of ['licht', 'warm', 'halt', 'bruch', 'eis', 'schlaf', 'tanz', 'lT', 'wolle']) if (g[f] > 0) g[f] -= DT; if (g.warte) { const w = g.warte, t = g.warteT; g.warte = 0; g.hp -= w * (farben(t).includes(G.farbe) ? 2 : 1); g.weh = .12; if (g.hp <= 0) { umfallen(z, g, t, e); continue; } }
      if (g.giftT > 0) { g.giftT -= DT; g.uhr = (g.uhr || 0) + DT; if (g.giftQ && g.giftQ.gl) bremsen(g, g.giftQ.gl, .2); if (g.uhr >= .5) { g.uhr -= .5; treffen(z, g, g.gift * g.stapel * .5, g.giftTurm, e, 'gift'); e.push(['gift', g]); if (g.hp <= 0) continue; } if (g.giftT <= 0) { g.stapel = 0; g.giftQ = null; } }
      g.s += tempo(g) * DT; const o = k.ort(g.s); g.dx = o[2]; g.dy = o[3]; g.x = o[0] - o[3] * g.seit; g.y = o[1] + o[2] * g.seit;
      if (g.tief) for (const t of jaeger) if (Math.hypot(g.x - t.x, g.y - t.y) <= weite(z, t) + .5) { if (g.licht <= 0) e.push(['entdeckt', g, t]); g.licht = .6; break; }
      if (!g.zoll) for (const t of zoll) if (Math.hypot(g.x - t.x, g.y - t.y) <= weite(z, t)) { g.zoll = 1; z.geld += 2; e.push(['muenze', t, 2]); break; }
      if (G.boss && g.art !== 'wanne') { g.kraft += DT; if (g.kraft >= 5) { const l = z.tuerme.filter(t => Math.hypot(t.x - g.x, t.y - g.y) < 2.3 && t.aus <= 0).sort((a, b) => b.wert - a.wert).slice(0, g.art === 'arzt' ? 2 : 3); if (l.length) { g.kraft = 0; for (const t of l) t.aus = g.art === 'arzt' ? 3.2 : 2; e.push(['lahm', g, l]); } } }
      if (g.s >= k.lang && z.hund) { z.hund = false; z.hundlauf = { s: k.lang, x: g.x, y: g.y, drin: new Set() }; g.s = k.lang - .05; e.push(['hund', g]); } else if (g.s >= k.lang && z.hundlauf) g.s = k.lang - .05; else if (g.s >= k.lang) { g.hp = -1; g.durch = 1; z.leben -= G.weh; z.weg2++; e.push(['durch', g, G.weh]); if (z.leben <= 0) { z.leben = 0; z.ergebnis = { w: z.w - 1, p: anteil(z) }; z.tot = true; e.push(['ende']); return; } }
    }
    heldSchritt(z, e);
    const flott = z.minze > 0 ? 2 : 1; for (const t of z.tuerme) { if (t.aus > 0) { t.aus -= DT; continue; } for (const p of t.teile || [t]) { p.cd -= DT * flott; if (p.cd <= 0) p.cd = handeln(z, k, p, e) ? werte(p).t : .08; } if (t.st === 5) { t.uhr += DT * flott; if (t.uhr >= SPEZ) t.uhr = spezial(z, k, t, e) ? 0 : SPEZ - .3; } }
    for (const q of z.kugeln) { q.t += DT; if (q.t >= q.d) { q.fertig = 1; e.push(['platz', q.x, q.y, q.q.w, q.turm]); for (const g of z.gegner) if (g.hp > 0 && (!GEGNER[g.art].luft || luftig(q.turm)) && Math.hypot(g.x - q.x, g.y - q.y) < q.q.w + .1) { treffen(z, g, q.q.s, q.turm, e); if (q.q.b && g.hp > 0) frieren(g, q.q.b, 1); } if (q.q.pl) z.pfuetzen.push({ x: q.x, y: q.y, r: q.q.w, t: q.q.pd, l: q.q.pl, a: q.q.pa ? q.q.s * q.q.pa : 0, turm: q.turm, uhr: 0 }); } }
    for (const w of z.wolken) { w.t += DT; if (w.t > .15 && w.t < w.d) for (const g of z.gegner) if (g.hp > 0 && !w.drin.has(g.nr) && siehtMan(g) && Math.hypot(g.x - w.x, g.y - w.y) < w.r + .1) { w.drin.add(g.nr); vergiften(g, w.q.s, w.q.d, w.q.n, w.turm, w.q); treffen(z, g, w.q.s * (w.q.sofort || .5), w.turm, e); } }
    for (const p of z.pfuetzen) { p.t -= DT; p.uhr += DT; const aetz = p.a && p.uhr >= .5; if (aetz) p.uhr = 0; for (const g of z.gegner) if (g.hp > 0 && !GEGNER[g.art].luft && Math.hypot(g.x - p.x, g.y - p.y) < p.r) { bremsen(g, p.l, .25); if (aetz) treffen(z, g, p.a * .5, p.turm, e, 'gift'); } }
    for (const l of z.lawinen) { l.s -= 7 * DT; const o = k.ort(Math.max(0, l.s)); l.x = o[0]; l.y = o[1]; for (const g of z.gegner) if (g.hp > 0 && !l.drin.has(g.nr) && Math.hypot(g.x - l.x, g.y - l.y) < .95) { l.drin.add(g.nr); g.licht = Math.max(g.licht, .3); treffen(z, g, l.d, l.turm, e); if (g.hp > 0) { bremsen(g, .5, 2); schieben(g, .6); } } }
    if (z.hundlauf) { const h = z.hundlauf; h.s -= 8.5 * DT; const o = k.ort(Math.max(0, h.s)); h.x = o[0]; h.y = o[1]; h.dx = -o[2]; h.dy = -o[3]; for (const g of z.gegner) if (g.hp > 0 && !h.drin.has(g.nr) && g.s >= h.s - .5) { h.drin.add(g.nr); const B = GEGNER[g.art].boss; e.push(['gebissen', g]); treffen(z, g, B ? g.max * .2 : g.hp + 1, null, e, 'topf'); if (B) g.s = Math.max(.3, g.s - 7); } if (h.s <= k.lang - 13) z.hundlauf = null; }
    for (const p of z.knaeuel) { p.t += DT; if (p.t >= p.d) { p.fertig = 1; let n = 0; const s = 22 * haerte(z.w); for (const g of z.gegner) if (g.hp > 0 && Math.hypot(g.x - p.x, g.y - p.y) < 1.3) { n++; g.licht = Math.max(g.licht, 3); treffen(z, g, s, null, e, 'topf'); if (g.hp > 0) { bremsen(g, .6, 3.2); g.wolle = 3.2; } } e.push(['wolle', p.x, p.y, n]); } } z.knaeuel = z.knaeuel.filter(p => !p.fertig);
    for (const p of z.toepfe) { p.t -= DT; if (p.t <= 0) { p.fertig = 1; e.push(['topf', p.x, p.y]); const s = 90 * haerte(z.w) + 40; for (const g of z.gegner) if (g.hp > 0 && Math.hypot(g.x - p.x, g.y - p.y) < 1.5) treffen(z, g, s, null, e, 'topf'); } }
    z.kugeln = z.kugeln.filter(q => !q.fertig); z.wolken = z.wolken.filter(w => w.t < w.d); z.pfuetzen = z.pfuetzen.filter(p => p.t > 0).slice(-14); z.lawinen = z.lawinen.filter(l => l.s > l.bis); z.toepfe = z.toepfe.filter(p => !p.fertig); z.gegner = z.gegner.filter(g => g.hp > 0);
    if (z.lauf && !z.kommen.length && !z.gegner.length) {
      z.lauf = false; let plus = 24 + z.w * 4; for (const t of z.tuerme) for (const p of t.teile || [t]) if (p.art === 'nacht' && p.weg === 'b') plus += werte(p).g; const zins = z.boni.zins ? Math.min(90, Math.floor(z.geld * .08 * z.boni.zins)) : 0; z.geld += plus + zins; if (z.w % 5 === 0) z.wahl = jokerWahl(z); e.push(['geschafft', z.w, plus + zins]);
    }
  }
  return { DT, LEBEN, ENDE, FUSION, SUPER, GLOCKEN, SPEZ, WOLLE, BOSSALLE, TURM, ARTEN, PAAR, GEGNER, KARTEN, JOKER, FARBNAME, ALLE, FUER, karteBauen, welle, haerte, farbenDer, artenDer, neu, packen, auspacken, werte, farben, weite, preis, optionen, erloes, bauen, aufwerten, verkaufen, partner, fusionieren, fusionspreis, katzenVon, paarVon, nameVon, los, darfLos, fruehgeld, anteil, schritt, ziele, kann, jokerWahl, jokerNehmen, jokerLos, tempo, gleichung, heldHin, heldKraft, werfen, deckung };
})();
if (typeof module !== 'undefined') module.exports = Alarmkern;
