'use strict';
/* Mäusealarm, nur das Rechnen: Türme, Gegner, Wellen, Joker. Feste Schritte von 1/30 s, kein Bildschirm, damit auch der Autospieler damit rechnen kann.
   Maße in Feldern (eine Katze steht auf einem Feld). Grundregel für alles: Gleiche Farbe = doppelter Schaden. */
const Alarmkern = (() => {
  const DT = 1 / 30, LEBEN = 20, START = 170, ENDE = 30, NEUTRAL = '';

  /* =============== Türme: drei Stufen, dann ein Weg mit zwei weiteren =============== */
  /* s Schaden, r Reichweite, t Sekunden zwischen zwei Aktionen, preis der Stufe */
  const TURM = {
    kratz: { katze: 'kaya', farbe: 'rot', name: 'Kratzbaum', kurz: 'Kratzt alles, was nah vorbeikommt.', luft: 0, st: [{ preis: 60, s: 13, r: 1.6, t: .5 }, { preis: 50, s: 21, r: 1.65, t: .47 }, { preis: 90, s: 34, r: 1.7, t: .44 }],
      wege: { a: { name: 'Wirbelwind', text: 'Trifft alle rundherum auf einmal.', farbe: 'gelb', st: [{ preis: 190, s: 42, r: 1.8, t: .46 }, { preis: 420, s: 86, r: 1.95, t: .42 }] }, b: { name: 'Pranke', text: 'Ein Riesenhieb, jeder dritte betäubt.', farbe: '', st: [{ preis: 200, s: 150, r: 1.75, t: .8 }, { preis: 450, s: 360, r: 1.85, t: .76 }] } } },
    moerser: { katze: 'kaya', farbe: 'gelb', name: 'Haarball-Mörser', kurz: 'Schießt weit und trifft eine ganze Gruppe.', luft: 0, st: [{ preis: 90, s: 15, r: 3.1, t: 1.7, w: .9 }, { preis: 70, s: 24, r: 3.25, t: 1.6, w: .95 }, { preis: 120, s: 39, r: 3.4, t: 1.5, w: 1 }],
      wege: { a: { name: 'Klebehaarball', text: 'Lässt eine Pfütze liegen, in der alle langsam werden.', farbe: 'blau', st: [{ preis: 210, s: 58, r: 3.5, t: 1.45, w: 1.1 }, { preis: 430, s: 112, r: 3.7, t: 1.35, w: 1.2 }] }, b: { name: 'Riesenhaarball', text: 'Doppelt so groß und viel mehr Wucht.', farbe: 'rot', st: [{ preis: 260, s: 92, r: 3.5, t: 1.6, w: 1.45 }, { preis: 520, s: 205, r: 3.7, t: 1.5, w: 1.7 }] } } },
    wasser: { katze: 'avi', farbe: 'blau', name: 'Wasserspritze', kurz: 'Macht nass und langsam.', luft: 1, st: [{ preis: 70, s: 7, r: 2.3, t: .7, l: .42 }, { preis: 55, s: 12, r: 2.4, t: .65, l: .46 }, { preis: 95, s: 20, r: 2.5, t: .6, l: .5 }],
      wege: { a: { name: 'Eiszeit', text: 'Friert alle im Umkreis immer wieder kurz ein.', farbe: 'gelb', st: [{ preis: 220, s: 30, r: 2.5, t: .6, l: .55, e: 1.1 }, { preis: 440, s: 58, r: 2.7, t: .55, l: .6, e: 1.5 }] }, b: { name: 'Hochdruck', text: 'Schiebt zurück und knackt sogar Panzer.', farbe: 'gruen', st: [{ preis: 210, s: 44, r: 2.6, t: .6, l: .5, z: .32 }, { preis: 450, s: 96, r: 2.8, t: .55, l: .55, z: .42 }] } } },
    laser: { katze: 'avi', farbe: 'pink', name: 'Laserpointer', kurz: 'Trifft sehr weit und immer genau.', luft: 1, st: [{ preis: 85, s: 11, r: 3.5, t: .55 }, { preis: 65, s: 18, r: 3.7, t: .52 }, { preis: 115, s: 29, r: 3.9, t: .5 }],
      wege: { a: { name: 'Dauerstrahl', text: 'Bleibt am selben Gegner und wird immer stärker.', farbe: 'rot', st: [{ preis: 240, s: 26, r: 4, t: .3 }, { preis: 500, s: 55, r: 4.3, t: .28 }] }, b: { name: 'Discokugel', text: 'Trifft vier Gegner gleichzeitig.', farbe: 'gelb', st: [{ preis: 230, s: 38, r: 3.9, t: .5, n: 4 }, { preis: 470, s: 76, r: 4.1, t: .46, n: 5 }] } } },
    pups: { katze: 'maja', farbe: 'gruen', name: 'Pupswolke', kurz: 'Das Gift zieht durch jeden Panzer.', luft: 1, st: [{ preis: 75, s: 8, r: 2, t: 1.9, w: .8, d: 3 }, { preis: 60, s: 13, r: 2.1, t: 1.8, w: .85, d: 3 }, { preis: 100, s: 21, r: 2.2, t: 1.7, w: .9, d: 3.2 }],
      wege: { a: { name: 'Dauergestank', text: 'Das Gift wirkt länger und wird mit jeder Wolke stärker.', farbe: 'rot', st: [{ preis: 210, s: 26, r: 2.3, t: 1.6, w: 1, d: 6, n: 4 }, { preis: 440, s: 46, r: 2.5, t: 1.5, w: 1.1, d: 7, n: 5 }] }, b: { name: 'Knallgas', text: 'Wer vergiftet umfällt, explodiert und reißt andere mit.', farbe: 'gelb', st: [{ preis: 220, s: 32, r: 2.3, t: 1.6, w: 1, d: 3.5, k: .3 }, { preis: 450, s: 62, r: 2.5, t: 1.45, w: 1.1, d: 3.5, k: .45 }] } } },
    nacht: { katze: 'maja', farbe: 'lila', name: 'Nachtjägerin', kurz: 'Sieht Verstecktes und landet Glückstreffer.', luft: 1, st: [{ preis: 65, s: 11, r: 2.1, t: .72 }, { preis: 55, s: 18, r: 2.2, t: .68 }, { preis: 95, s: 29, r: 2.3, t: .64 }],
      wege: { a: { name: 'Ninja', text: 'Springt über den halben Garten und holt auch Tauben.', farbe: 'pink', st: [{ preis: 210, s: 52, r: 3.6, t: .62 }, { preis: 450, s: 112, r: 4.1, t: .57 }] }, b: { name: 'Taschendiebin', text: 'Klaut Leckerlis: mehr Geld für jeden Gegner und jede Welle.', farbe: '', st: [{ preis: 170, s: 40, r: 2.4, t: .62, g: 18 }, { preis: 340, s: 74, r: 2.5, t: .58, g: 36 }] } } },
  };
  const ARTEN = Object.keys(TURM), FARBNAME = { rot: 'Rot', gelb: 'Gelb', blau: 'Blau', pink: 'Pink', gruen: 'Grün', lila: 'Lila' }, FUER = Object.fromEntries(ARTEN.map(a => [TURM[a].farbe, a]));

  /* =============== Gegner: v Felder je Sekunde, geld Leckerlis, weh verlorene Leben =============== */
  const GEGNER = {
    maus: { name: 'Maus', farbe: NEUTRAL, hp: 28, v: 1.25, geld: 5, weh: 1, text: 'Eine ganz normale Maus. Jeder Turm hilft.' },
    schwarm: { name: 'Mäuseschwarm', farbe: 'gelb', hp: 13, v: 1.45, geld: 2, weh: 1, text: 'Klein, aber unglaublich viele auf einmal.' },
    hamster: { name: 'Rennhamster', farbe: 'blau', hp: 34, v: 2.7, geld: 5, weh: 1, text: 'Flitzt an allem vorbei, wenn ihn niemand bremst.' },
    taube: { name: 'Taube', farbe: 'pink', hp: 42, v: 1.55, geld: 6, weh: 1, luft: 1, text: 'Fliegt. Kayas Türme kommen nicht an sie ran.' },
    ratte: { name: 'Topf-Ratte', farbe: 'gruen', hp: 62, v: 1.05, geld: 8, weh: 1, panzer: .3, text: 'Trägt einen Kochtopf. Fast alles prallt ab.' },
    maulwurf: { name: 'Maulwurf', farbe: 'lila', hp: 58, v: 1.1, geld: 8, weh: 1, tief: 1, text: 'Gräbt sich durch. Nur die Nachtjägerin entdeckt ihn, dann treffen ihn alle.' },
    dick: { name: 'Waschbär', farbe: 'rot', hp: 260, v: .8, geld: 18, weh: 3, text: 'Dick und zäh. Kostet drei Leben, wenn er durchkommt.' },
    sauger: { name: 'Der Staubsauger', farbe: 'rot', hp: 900, v: .62, geld: 90, weh: 5, boss: 1, text: 'Boss! Saugt Türme in der Nähe kurz lahm.' },
    wanne: { name: 'Die Badewanne', farbe: 'rot', hp: 950, v: .6, geld: 110, weh: 5, boss: 1, glatt: 1, text: 'Boss! Wird nie langsam. Und kippt sie um, kommen Mäuse raus.' },
    arzt: { name: 'Der Tierarzt', farbe: 'rot', hp: 1000, v: .64, geld: 130, weh: 5, boss: 1, text: 'Boss! Gibt Türmen in der Nähe eine Spritze, dann schlafen sie.' },
  };

  /* =============== Karten: Weg durch die Feldmitten, zu = Felder, auf denen schon etwas steht =============== */
  const KARTEN = [
    { nr: 1, name: 'Garten', art: 'garten', B: 8, H: 11, weg: [[1, -1], [1, 2], [6, 2], [6, 5], [1, 5], [1, 8], [5, 8], [5, 10]], zu: [[0, 0], [7, 0], [3, 0], [0, 10], [1, 10], [7, 7], [7, 10]] },
  ];
  function karteBauen(k) {
    const teile = []; let l = 0; for (let i = 1; i < k.weg.length; i++) { const [a, b] = k.weg[i - 1], [c, d] = k.weg[i], n = Math.abs(c - a) + Math.abs(d - b); teile.push({ x: a, y: b, dx: Math.sign(c - a), dy: Math.sign(d - b), von: l, n }); l += n; }
    const besetzt = new Set(k.zu.map(([x, y]) => x + ',' + y)); for (const t of teile) for (let i = 0; i <= t.n; i++) besetzt.add((t.x + t.dx * i) + ',' + (t.y + t.dy * i));
    const ort = s => { let t = teile[0]; for (const q of teile) if (s >= q.von) t = q; const u = Math.min(t.n, s - t.von); return [t.x + t.dx * u, t.y + t.dy * u, t.dx, t.dy]; };
    return { ...k, k, teile, lang: l, ort, besetzt, frei: (x, y) => x >= 0 && y >= 0 && x < k.B && y < k.H && !besetzt.has(x + ',' + y) };
  }

  /* =============== Wellen: für alle gleich. [Gegner, Anzahl, Abstand in s, Beginn in s] =============== */
  const PLAN = [null,
    [['maus', 7, 1.1, 0]], [['maus', 11, .9, 0]], [['schwarm', 18, .28, 0]], [['maus', 8, .9, 0], ['hamster', 4, 1, 5]], [['hamster', 9, .8, 0], ['schwarm', 10, .3, 5]],
    [['maus', 8, .8, 0], ['taube', 5, 1.1, 4]], [['ratte', 6, 1.5, 0], ['maus', 6, .8, 6]], [['schwarm', 24, .24, 0], ['taube', 6, .9, 5]], [['dick', 3, 3.2, 0], ['maus', 10, .7, 3]], [['sauger', 1, 1, 0], ['schwarm', 14, .3, 9]],
    [['maus', 10, .7, 0], ['maulwurf', 4, 1.5, 3]], [['hamster', 18, .55, 0]], [['ratte', 9, 1.2, 0], ['taube', 7, .9, 6]], [['maulwurf', 7, 1.1, 0], ['schwarm', 24, .24, 4]], [['dick', 6, 2.2, 0], ['hamster', 8, .6, 8]],
    [['taube', 18, .6, 0]], [['ratte', 10, 1, 0], ['maulwurf', 7, 1, 6]], [['schwarm', 48, .18, 0]], [['hamster', 14, .5, 0], ['dick', 5, 2, 4]], [['wanne', 1, 1, 0], ['taube', 12, .7, 8]],
    [['ratte', 18, .8, 0]], [['maulwurf', 13, .8, 0], ['hamster', 12, .5, 7]], [['taube', 20, .5, 0], ['schwarm', 30, .2, 6]], [['dick', 10, 1.6, 0], ['ratte', 8, 1, 9]], [['hamster', 26, .36, 0], ['maulwurf', 9, .9, 5]],
    [['schwarm', 56, .15, 0], ['dick', 7, 1.8, 4]], [['taube', 22, .45, 0], ['ratte', 14, .8, 7]], [['maulwurf', 18, .6, 0], ['dick', 8, 1.6, 6]], [['hamster', 14, .45, 0], ['taube', 12, .6, 5], ['ratte', 12, .8, 9], ['schwarm', 24, .2, 14]], [['arzt', 1, 1, 0], ['sauger', 1, 1, 7], ['schwarm', 36, .2, 12]]];
  const REIHE = ['hamster', 'ratte', 'taube', 'schwarm', 'maulwurf', 'dick'], GROB = { hamster: 24, ratte: 16, taube: 20, schwarm: 52, maulwurf: 16, dick: 9 }, ENG = { hamster: .36, ratte: .75, taube: .45, schwarm: .15, maulwurf: .65, dick: 1.5 };
  function welle(w) {
    if (w <= ENDE) return PLAN[w]; const i = w - ENDE, m = 1 + i * .03, g = (a, f, ab) => [a, Math.max(2, Math.round(GROB[a] * f * m)), ENG[a], ab];
    if (w % 10 === 0) { const b = ['sauger', 'wanne', 'arzt'], n = Math.min(5, 1 + Math.floor(i / 20)); return [...Array(n + 1)].map((_, j) => [b[(j + i / 10) % 3], 1, 1, j * 5]).concat([g(REIHE[i / 10 % 6], .8, 10)]); }
    const a = REIHE[i % 6], b = REIHE[(i * 2 + 1 + Math.floor(i / 6)) % 6]; return a === b ? [g(a, 1.3, 0)] : [g(a, .8, 0), g(b, .7, 6)];
  }
  /* So viel zäher werden sie von Welle zu Welle */
  const haerte = w => (1 + .09 * (w - 1)) * 1.1 ** (w - 1) * (w > ENDE ? 1.035 ** (w - ENDE) : 1);
  const farbenDer = w => [...new Set(welle(w).map(([a]) => GEGNER[a].farbe).filter(Boolean))], artenDer = w => [...new Set(welle(w).map(([a]) => a))];

  /* =============== Joker: nach jeder fünften Welle einer von dreien =============== */
  const JOKER = {
    minze: { name: 'Katzenminze', text: 'Zum Aufheben: Alle Türme sind 10 Sekunden doppelt so schnell.', los: 1 }, schlaf: { name: 'Mittagsschlaf', text: 'Zum Aufheben: Alle Gegner schlafen 5 Sekunden ein.', los: 1 }, topf: { name: 'Blumentopf', text: 'Zum Aufheben: Fällt vom Balkon auf die vordersten Gegner.', los: 1 },
    kaya: { name: 'Frisch gewetzte Krallen', text: 'Kayas Türme machen 25 % mehr Schaden.' }, avi: { name: 'Zielwasser', text: 'Avis Türme machen 25 % mehr Schaden.' }, maja: { name: 'Bohneneintopf', text: 'Majas Türme machen 25 % mehr Schaden.' },
    hoch: { name: 'Hochsitz', text: 'Alle Türme reichen 12 % weiter.' }, karte: { name: 'Treuekarte', text: 'Bauen und Aufrüsten kostet 12 % weniger.' }, zins: { name: 'Sparschwein', text: 'Nach jeder Welle 8 % Zinsen auf deine Leckerlis.' }, dose: { name: 'Dosenöffner', text: 'Sofort eine große Portion Leckerlis.', gleich: 1 }, napf: { name: 'Nachschlag', text: 'Sofort 4 Leben zurück.', gleich: 1 },
  };
  const gleichung = z => z.w * 12 + 60;
  function jokerWahl(z, zufall = Math.random) { const l = Object.keys(JOKER).filter(j => !(j === 'napf' && z.leben >= LEBEN) && (z.boni[j] || 0) < 3), los = l.filter(j => JOKER[j].los), r = [], nimm = a => { const x = a.filter(j => !r.includes(j)); if (x.length) r.push(x[Math.floor(zufall() * x.length)]); }; nimm(los); nimm(l); nimm(l); return r.sort(() => zufall() - .5); }
  function jokerNehmen(z, j) { const J = JOKER[j]; if (J.los) z.vorrat.push(j); else if (j === 'dose') z.geld += gleichung(z); else if (j === 'napf') z.leben = Math.min(LEBEN + 4, z.leben + 4); else z.boni[j] = (z.boni[j] || 0) + 1; }
  function jokerLos(z, j, e) { const i = z.vorrat.indexOf(j); if (i < 0) return false; if (j === 'topf' && !vorderste(z)) return false; z.vorrat.splice(i, 1); if (j === 'minze') z.minze = 10; else if (j === 'schlaf') for (const g of z.gegner) g.schlaf = GEGNER[g.art].boss ? 2 : 5; else { const g = vorderste(z); z.toepfe.push({ x: g.x, y: g.y, t: .9 }); } if (e) e.push(['joker', j]); return true; }
  const vorderste = z => z.gegner.reduce((a, g) => !a || g.s > a.s ? g : a, null);

  /* =============== Spielstand =============== */
  const neu = (karte = 1) => ({ karte, w: 0, lauf: false, geld: START, leben: LEBEN, tuerme: [], gegner: [], kommen: [], kugeln: [], wolken: [], pfuetzen: [], toepfe: [], t: 0, minze: 0, vorrat: [], boni: {}, nr: 1, tot: false, besiegt: 0, wert: [0, 0] });
  /* zum Aufheben zwischen zwei Besuchen: nur was zwischen den Wellen zählt */
  const packen = z => ({ karte: z.karte, w: z.lauf ? z.w - 1 : z.w, geld: z.lauf ? z.geld0 : z.geld, leben: z.leben, tuerme: (z.lauf ? z.tuerme0 : z.tuerme).map(t => [t.art, t.x, t.y, t.st, t.weg, t.wert, t.ziel]), vorrat: [...(z.lauf ? z.vorrat0 : z.vorrat)], boni: { ...z.boni }, besiegt: z.besiegt, wahl: z.wahl || null });
  const auspacken = p => { const z = neu(p.karte); Object.assign(z, { w: p.w, geld: p.geld, leben: p.leben, vorrat: p.vorrat || [], boni: p.boni || {}, besiegt: p.besiegt || 0, wahl: p.wahl || null }); for (const [art, x, y, st, weg, wert, ziel] of p.tuerme) if (TURM[art]) z.tuerme.push({ nr: z.nr++, art, x, y, st, weg, wert, ziel, cd: 0, n: 0, aus: 0, hitze: 0 }); return z; };

  const werte = t => { const T = TURM[t.art]; return t.st <= 3 ? T.st[t.st - 1] : T.wege[t.weg].st[t.st - 4]; };
  const farben = t => { const T = TURM[t.art], w = t.st > 3 && T.wege[t.weg].farbe; return w ? [T.farbe, w] : [T.farbe]; };
  const weite = (z, t) => werte(t).r * (1 + .12 * (z.boni.hoch || 0)), rabatt = z => 1 - .12 * (z.boni.karte || 0);
  const preis = (z, art) => Math.round(TURM[art].st[0].preis * rabatt(z) / 5) * 5;
  const ausbau = (z, t, weg = t.weg) => { if (t.st >= 5) return null; const T = TURM[t.art], n = t.st < 3 ? T.st[t.st] : weg ? T.wege[weg].st[t.st - 3] : null; return n && { ...n, preis: Math.round(n.preis * rabatt(z) / 5) * 5 }; };
  const erloes = t => Math.floor(t.wert * .7 / 5) * 5;
  function bauen(z, k, art, x, y) { const p = preis(z, art); if (z.geld < p || !k.frei(x, y) || z.tuerme.some(t => t.x === x && t.y === y)) return null; z.geld -= p; const t = { nr: z.nr++, art, x, y, st: 1, weg: '', wert: p, ziel: 'vorn', cd: .2, n: 0, aus: 0, hitze: 0 }; z.tuerme.push(t); return t; }
  function aufwerten(z, t, weg) { const n = ausbau(z, t, weg); if (!n || z.geld < n.preis) return false; z.geld -= n.preis; t.wert += n.preis; t.st++; if (t.st === 4) t.weg = weg; t.cd = Math.min(t.cd, .2); return true; }
  function verkaufen(z, t) { z.geld += erloes(t); z.tuerme = z.tuerme.filter(x => x !== t); }

  /* =============== Welle starten, auch früher =============== */
  const darfLos = z => !z.tot && !z.wahl && !z.kommen.length && (!z.lauf || z.gegner.length > 0);
  const fruehgeld = z => z.lauf ? Math.min(60, 4 * z.gegner.length + z.w) : 0;
  function los(z, k) {
    if (!darfLos(z) || (z.lauf && z.w % 5 === 0)) return false; z.geld += fruehgeld(z); z.w++; z.lauf = true; z.geld0 = z.geld; z.tuerme0 = z.tuerme.map(t => ({ ...t })); z.vorrat0 = [...z.vorrat]; z.t = 0; z.soll = 0; z.weg2 = 0;
    const h = haerte(z.w); for (const [art, n, ab, von] of welle(z.w)) for (let i = 0; i < n; i++) z.kommen.push({ art, t: von + i * ab, hp: Math.round(GEGNER[art].hp * (GEGNER[art].boss ? h ** .87 : h)), w: z.w }); z.kommen.sort((a, b) => a.t - b.t); z.soll = z.kommen.length + z.gegner.length; return true;
  }
  const anteil = z => !z.lauf || !z.soll ? 0 : Math.max(0, Math.min(99, Math.floor(100 * (z.soll - z.kommen.length - z.gegner.length - z.weg2) / z.soll)));

  /* =============== Treffer =============== */
  function treffen(z, g, s, t, e, art = '') {
    if (g.hp <= 0) return; const G = GEGNER[g.art], F = t ? farben(t) : [], gut = G.farbe && F.includes(G.farbe); let d = s * (gut ? 2 : 1) * (t && z.boni[TURM[t.art].katze] ? 1 + .25 * z.boni[TURM[t.art].katze] : 1); const ab = G.panzer && !gut && art !== 'topf'; if (ab) d *= G.panzer; if (g.tief && !g.licht && art !== 'topf') return;
    g.hp -= d; g.weh = .12; if (t) t.leistung = (t.leistung || 0) + Math.min(d, d + g.hp); if (art !== 'gift') e.push(['treffer', g, t, gut ? 2 : ab ? 0 : 1, d]); if (g.hp <= 0) umfallen(z, g, t, e);
  }
  function umfallen(z, g, t, e) {
    const G = GEGNER[g.art]; let geld = G.geld * (g.w > ENDE ? 1 + (g.w - ENDE) * .01 : 1); if (t && t.art === 'nacht' && t.weg === 'b') geld *= t.st > 4 ? 1.8 : 1.5; geld = Math.round(geld); z.geld += geld; z.besiegt++; z.wert[0]++; e.push(['tot', g, t, geld]);
    if (g.art === 'wanne') for (let i = 0; i < 8; i++) z.gegner.push(gegner(z, 'maus', Math.max(0, g.s - .15 - i * .22), Math.round(GEGNER.maus.hp * haerte(g.w) * .7), g.w));
    if (g.knall && g.giftT > 0) { const [anteil_, turm] = g.knall; e.push(['knall', g.x, g.y, 1.05]); for (const q of z.gegner) if (q !== g && q.hp > 0 && Math.hypot(q.x - g.x, q.y - g.y) < 1.05) { q.warte = (q.warte || 0) + g.max * anteil_ * (GEGNER[q.art].farbe === 'gelb' || GEGNER[q.art].farbe === 'gruen' ? 2 : 1); q.warteT = turm; } }
  }
  const gegner = (z, art, s, hp, w) => ({ nr: z.nr++, art, s, hp, max: hp, w, x: 0, y: 0, dx: 0, dy: 1, seit: (z.nr * 37 % 11 - 5) * .028, langsam: 0, lT: 0, eis: 0, giftT: 0, gift: 0, stapel: 0, weh: 0, tief: !!GEGNER[art].tief, licht: 0, schlaf: 0, kraft: 0, alt: 0 });

  /* =============== Ein Schritt =============== */
  const siehtMan = g => !g.tief || g.licht > 0, kann = (T, g) => (T.luft || !GEGNER[g.art].luft);
  function ziele(z, t, n = 1) { const T = TURM[t.art], r = weite(z, t) + .15, l = []; for (const g of z.gegner) if (g.hp > 0 && g.s > .3 && siehtMan(g) && kann(T, g) && (g.x - t.x) ** 2 + (g.y - t.y) ** 2 <= r * r) l.push(g); if (n >= l.length && n > 1) return l; l.sort(t.ziel === 'stark' ? (a, b) => b.hp - a.hp || b.s - a.s : (a, b) => b.s - a.s); return n === 1 ? l.slice(0, 1) : l.slice(0, n); }
  function bremsen(g, l, d) { if (GEGNER[g.art].glatt) return; if (GEGNER[g.art].boss) l *= .5; if (l >= g.langsam || g.lT <= 0) g.langsam = l; g.lT = Math.max(g.lT, d); }
  /* nach dem Auftauen ist jeder eine Weile frostfest, sonst käme keiner mehr vom Fleck */
  function frieren(g, d) { if (GEGNER[g.art].glatt || g.warm > 0) return; if (GEGNER[g.art].boss) d *= .35; g.eis = Math.max(g.eis, d); g.warm = d + 2.4; }
  function handeln(z, k, t, e) {
    const q = werte(t), T = TURM[t.art];
    if (t.art === 'kratz') {
      if (t.weg === 'a') { const l = ziele(z, t, 99); if (!l.length) return false; for (const g of l) treffen(z, g, q.s, t, e); e.push(['wirbel', t]); return true; }
      const [g] = ziele(z, t); if (!g) return false; t.n++; e.push(['kralle', t, g]); treffen(z, g, q.s, t, e); if (t.weg === 'b' && t.n % 3 === 0) frieren(g, .9); return true;
    }
    if (t.art === 'moerser') { const [g] = ziele(z, t); if (!g) return false; const d = .35 + Math.hypot(g.x - t.x, g.y - t.y) * .13, s = g.eis > 0 || g.schlaf > 0 ? g.s : g.s + tempo(g) * d, o = k.ort(Math.min(k.lang, s)); z.kugeln.push({ x0: t.x, y0: t.y, x: o[0], y: o[1], t: 0, d, turm: t, q }); e.push(['wurf', t, o[0], o[1]]); return true; }
    if (t.art === 'wasser') {
      const [g] = ziele(z, t); if (q.e) { t.uhr = (t.uhr || 0) + q.t; if (t.uhr >= 4) { const l = ziele(z, t, 99); if (l.length) { t.uhr = 0; for (const x of l) { frieren(x, q.e); treffen(z, x, q.s, t, e, 'eis'); } e.push(['eis', t]); } } }
      if (!g) return false; e.push(['wasser', t, g]); for (const x of z.gegner) if (x.hp > 0 && siehtMan(x) && Math.hypot(x.x - g.x, x.y - g.y) < (x === g ? 9 : .45)) { if (x !== g && Math.hypot(x.x - g.x, x.y - g.y) >= .45) continue; treffen(z, x, x === g ? q.s : q.s * .5, t, e); bremsen(x, q.l, 1.6); if (q.z && !GEGNER[x.art].boss && !(x.halt > 0)) { x.schub = (x.schub || 0) + 1; x.s = Math.max(.3, x.s - q.z * 2.2 * .8 ** (x.schub - 1)); x.halt = 2.6; } } return true;
    }
    if (t.art === 'laser') {
      if (t.weg === 'a') { let g = t.fest && z.gegner.find(x => x.nr === t.fest && x.hp > 0 && siehtMan(x) && Math.hypot(x.x - t.x, x.y - t.y) <= weite(z, t) + .3); if (!g) { [g] = ziele(z, { ...t, ziel: 'stark' }); t.hitze = 0; } if (!g) { t.fest = 0; return false; } t.fest = g.nr; t.hitze = Math.min(1, t.hitze + .045); e.push(['strahl', t, g, t.hitze]); treffen(z, g, q.s * (1 + t.hitze * 3), t, e); return true; }
      const l = ziele(z, t, q.n || 1); if (!l.length) return false; for (const g of l) { e.push(['laser', t, g]); treffen(z, g, q.s, t, e); } return true;
    }
    if (t.art === 'pups') { const [g] = ziele(z, t); if (!g) return false; z.wolken.push({ x: g.x, y: g.y, r: q.w, t: 0, d: 1.5, turm: t, q, drin: new Set() }); e.push(['pups', t, g.x, g.y]); return true; }
    const [g] = ziele(z, t); if (!g) return false; t.n++; const gluck = t.n % 4 === 0; e.push(['sprung', t, g, gluck]); treffen(z, g, q.s * (gluck ? 3 : 1), t, e); return true;
  }
  const tempo = g => { const G = GEGNER[g.art]; return g.eis > 0 || g.schlaf > 0 ? 0 : G.v * (g.lT > 0 ? 1 - g.langsam : 1); };
  function schritt(z, k, e) {
    if (z.tot) return; if (z.minze > 0) z.minze = Math.max(0, z.minze - DT);
    if (z.lauf) { z.t += DT; while (z.kommen.length && z.kommen[0].t <= z.t) { const q = z.kommen.shift(); z.gegner.push(gegner(z, q.art, 0, q.hp, q.w)); } }
    /* Nachtjägerinnen leuchten Verstecktes an */
    const jaeger = z.tuerme.filter(t => t.art === 'nacht' && t.aus <= 0);
    for (const g of z.gegner) {
      if (g.hp <= 0) continue; const G = GEGNER[g.art]; g.alt += DT; g.weh = Math.max(0, g.weh - DT); if (g.licht > 0) g.licht -= DT; if (g.warm > 0) g.warm -= DT; if (g.halt > 0) g.halt -= DT; if (g.warte) { const w = g.warte, t = g.warteT; g.warte = 0; g.hp -= w; e.push(['treffer', g, t, 2, w]); if (g.hp <= 0) { umfallen(z, g, t, e); continue; } }
      if (g.giftT > 0) { g.giftT -= DT; g.uhr = (g.uhr || 0) + DT; if (g.uhr >= .5) { g.uhr -= .5; treffen(z, g, g.gift * g.stapel * .5, g.giftTurm, e, 'gift'); e.push(['gift', g]); if (g.hp <= 0) continue; } if (g.giftT <= 0) { g.stapel = 0; g.knall = null; } }
      g.s += tempo(g) * DT; if (g.eis > 0) g.eis -= DT; if (g.schlaf > 0) g.schlaf -= DT; if (g.lT > 0) g.lT -= DT; const o = k.ort(g.s); g.dx = o[2]; g.dy = o[3]; g.x = o[0] - o[3] * g.seit; g.y = o[1] + o[2] * g.seit;
      if (g.tief) for (const t of jaeger) if (Math.hypot(g.x - t.x, g.y - t.y) <= weite(z, t) + .5) { if (g.licht <= 0) e.push(['entdeckt', g, t]); g.licht = .6; break; }
      if (G.boss && g.art !== 'wanne') { g.kraft += DT; if (g.kraft >= 5.5) { const l = z.tuerme.filter(t => Math.hypot(t.x - g.x, t.y - g.y) < 2.3 && t.aus <= 0).sort((a, b) => b.wert - a.wert).slice(0, g.art === 'arzt' ? 2 : 3); if (l.length) { g.kraft = 0; for (const t of l) t.aus = g.art === 'arzt' ? 3.5 : 2.2; e.push(['lahm', g, l]); } } }
      if (g.s >= k.lang) { g.hp = -1; g.durch = 1; z.leben -= G.weh; z.weg2++; e.push(['durch', g, G.weh]); if (z.leben <= 0) { z.leben = 0; z.ergebnis = { w: z.w - 1, p: anteil(z) }; z.tot = true; e.push(['ende']); return; } }
    }
    for (const t of z.tuerme) { if (t.aus > 0) { t.aus -= DT; continue; } t.cd -= DT * (z.minze > 0 ? 2 : 1); if (t.cd <= 0) t.cd = handeln(z, k, t, e) ? werte(t).t : .08; }
    for (const q of z.kugeln) { q.t += DT; if (q.t >= q.d) { q.fertig = 1; e.push(['platz', q.x, q.y, q.q.w, q.turm]); for (const g of z.gegner) if (g.hp > 0 && !GEGNER[g.art].luft && Math.hypot(g.x - q.x, g.y - q.y) < q.q.w + .1) treffen(z, g, q.q.s, q.turm, e); if (q.turm.weg === 'a') z.pfuetzen.push({ x: q.x, y: q.y, r: q.q.w, t: 3.5, l: q.turm.st > 4 ? .6 : .5 }); } }
    for (const w of z.wolken) { w.t += DT; if (w.t > .15 && w.t < w.d) for (const g of z.gegner) if (g.hp > 0 && !w.drin.has(g.nr) && (!g.tief || g.licht > 0) && Math.hypot(g.x - w.x, g.y - w.y) < w.r + .1) { w.drin.add(g.nr); const s = w.q.s * 1; g.gift = Math.max(g.giftT > 0 ? g.gift : 0, s); g.giftT = Math.max(g.giftT, w.q.d); g.stapel = Math.min(w.q.n || 1, g.stapel + 1) || 1; g.giftTurm = w.turm; if (w.q.k) g.knall = [w.q.k, w.turm]; treffen(z, g, s * .5, w.turm, e); } }
    for (const p of z.pfuetzen) { p.t -= DT; for (const g of z.gegner) if (g.hp > 0 && !GEGNER[g.art].luft && Math.hypot(g.x - p.x, g.y - p.y) < p.r) bremsen(g, p.l, .25); }
    for (const p of z.toepfe) { p.t -= DT; if (p.t <= 0) { p.fertig = 1; e.push(['topf', p.x, p.y]); const s = 90 * haerte(z.w) + 40; for (const g of z.gegner) if (g.hp > 0 && Math.hypot(g.x - p.x, g.y - p.y) < 1.5) treffen(z, g, s, null, e, 'topf'); } }
    z.kugeln = z.kugeln.filter(q => !q.fertig); z.wolken = z.wolken.filter(w => w.t < w.d); z.pfuetzen = z.pfuetzen.filter(p => p.t > 0); z.toepfe = z.toepfe.filter(p => !p.fertig); z.gegner = z.gegner.filter(g => g.hp > 0);
    if (z.lauf && !z.kommen.length && !z.gegner.length) {
      z.lauf = false; let plus = 18 + z.w * 2; for (const t of z.tuerme) if (t.art === 'nacht' && t.weg === 'b') plus += werte(t).g; const zins = z.boni.zins ? Math.min(80, Math.floor(z.geld * .08 * z.boni.zins)) : 0; z.geld += plus + zins; if (z.w % 5 === 0) z.wahl = jokerWahl(z); e.push(['geschafft', z.w, plus + zins]);
    }
  }
  return { DT, LEBEN, ENDE, TURM, ARTEN, GEGNER, KARTEN, JOKER, FARBNAME, FUER, karteBauen, welle, haerte, farbenDer, artenDer, neu, packen, auspacken, werte, farben, weite, preis, ausbau, erloes, bauen, aufwerten, verkaufen, los, darfLos: z => darfLos(z) && !(z.lauf && z.w % 5 === 0), fruehgeld, anteil, schritt, ziele, kann, jokerWahl, jokerNehmen, jokerLos, tempo, gleichung };
})();
if (typeof module !== 'undefined') module.exports = Alarmkern;
