'use strict';
/* Minigolf, nur die Physik: keine Grafik, keine Töne. Läuft genauso im Prüfprogramm, das jede Bahn tausendfach durchspielt.
   Maße: Das Feld ist 100 breit und 140 hoch (lange Bahnen haben ein eigenes hoch), der Ball hat Radius 1.9. Ein Schritt ist immer 1/240 Sekunde,
   darum rollt der gleiche Stoß auf jedem Handy gleich. */
const Golfkern = (() => {
  const B = 100, H = 140, R = 1.9, LOCH = 2.8, DT = 1 / 240, VMAX = 236, FANG = 64;
  /* Untergründe: mu bremst gleichmäßig, k bremst mit dem Tempo */
  const BODEN = {
    gras: { mu: 22, k: .35 }, sand: { mu: 175, k: 2.2 }, kleber: { mu: 620, k: 9 }, eis: { mu: 2.2, k: .035 },
    hang: { mu: 13, k: .3 }, turbo: { mu: 0, k: 0 }, wasser: { mu: 60, k: 3 }, lava: { mu: 60, k: 3 },
  };
  /* Banden: e Rückprall, r Reibung längs, stoss: Mindesttempo nach dem Abprall */
  const BANDE = { holz: { e: .8, r: .985 }, stahl: { e: .985, r: .998 }, gummi: { e: 1.2, r: 1, stoss: 122 }, klebrig: { e: .12, r: .45 } };
  const rund = x => Math.round(x * 1e6) / 1e6, sin = w => rund(Math.sin(w)), cos = w => rund(Math.cos(w)), RAD = Math.PI / 180;
  const kraft = p => rund(13 + 223 * Math.pow(Math.max(0, Math.min(100, p)) / 100, 1.3));      // Stoßkraft 0 bis 100 in Tempo

  const drin = (f, x, y) => { let q = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) if (f[i][1] > y !== f[j][1] > y && x < (f[j][0] - f[i][0]) * (y - f[i][1]) / (f[j][1] - f[i][1]) + f[i][0]) q = !q; return q; };
  const formDrin = (z, x, y) => z.kreis ? (x - z.kreis[0]) ** 2 + (y - z.kreis[1]) ** 2 < z.kreis[2] ** 2 && !(z.kreis[3] && (x - z.kreis[0]) ** 2 + (y - z.kreis[1]) ** 2 < z.kreis[3] ** 2) : z.feld ? x >= z.feld[0] && y >= z.feld[1] && x < z.feld[0] + z.feld[2] && y < z.feld[1] + z.feld[3] : drin(z.form, x, y);
  const ecken = f => [[f[0], f[1]], [f[0] + f[2], f[1]], [f[0] + f[2], f[1] + f[3]], [f[0], f[1] + f[3]]];

  /* Aus dem Bauplan wird eine spielbare Bahn: Kanten in einem Raster, Untergrund als Karte */
  function bauen(b) {
    const kanten = [], kante = (p, q, art, von) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); if (l > .01) kanten.push({ x: p[0], y: p[1], dx: x, dy: y, l2: x * x + y * y, m: BANDE[art || 'holz'], art: art || 'holz', von }); };
    const vieleck = (f, art, von, arten) => f.forEach((p, i) => kante(p, f[(i + 1) % f.length], arten && arten[i] || art, von));
    vieleck(b.rand, 'holz', null, b.randart);
    (b.block || []).forEach(z => vieleck(z.form || ecken(z.feld), z.art, null));
    (b.zaun || []).forEach(z => { kante(z.von, z.bis, z.art); });
    const karton = (b.karton || []).map(z => ({ ...z, form: z.form || ecken(z.feld), hp: z.hp || 1 })); karton.forEach((z, i) => vieleck(z.form, 'holz', i));
    const klappe = (b.klappe || []).map(z => { const x = z.bis[0] - z.von[0], y = z.bis[1] - z.von[1], l = Math.hypot(x, y), s = z.auf || 1; return { x: z.von[0], y: z.von[1], dx: x, dy: y, l2: x * x + y * y, nx: -y / l * s, ny: x / l * s, m: BANDE.holz }; });   // n: Richtung, in der sie aufgeht
    const hoch = b.hoch || H, G = 10, RX = B / G, RY = Math.ceil(hoch / G), raster = Array.from({ length: RX * RY }, () => []); for (const k of kanten) for (let gy = 0; gy < RY; gy++) for (let gx = 0; gx < RX; gx++) { const mx = gx * G + 5, my = gy * G + 5, t = Math.max(0, Math.min(1, ((mx - k.x) * k.dx + (my - k.y) * k.dy) / k.l2)), d = Math.hypot(k.x + k.dx * t - mx, k.y + k.dy * t - my); if (d < 7.2 + R + 1.2) raster[gy * RX + gx].push(k); }
    const Z = b.boden || [], F = 2, karte = new Uint8Array(B * F * hoch * F); for (let y = 0; y < hoch * F; y++) for (let x = 0; x < B * F; x++) { const px = (x + .5) / F, py = (y + .5) / F; for (let i = Z.length - 1; i >= 0; i--) if (formDrin(Z[i], px, py)) { karte[y * B * F + x] = i + 1; break; } }
    return { b, hoch, RY, kanten, karton, klappe, raster, karte, zonen: Z, tee: b.tee, loch: b.loch, pfosten: (b.pfosten || []).map(p => ({ x: p[0], y: p[1], r: p[2], m: BANDE[p[3] || 'holz'], art: p[3] || 'holz' })), tunnel: b.tunnel || [], mine: b.mine || [], magnet: b.magnet || [], dreh: b.dreh || [], lauf: b.lauf || [] };
  }
  const RX = B / 10;
  /* Bewegliches an der Stelle t (Schritte): drehende Balken und pendelnde Klötze */
  const drehlage = (d, t) => { const w = (d.start || 0) * RAD + d.tempo * RAD * t * DT; return { c: cos(w), s: sin(w), w: d.tempo * RAD }; };
  const lauflage = (l, t) => { const w = 6.283185 * (t * DT / l.dauer + (l.start || 0)), q = .5 - .5 * cos(w); return { x: l.von[0] + (l.bis[0] - l.von[0]) * q, y: l.von[1] + (l.bis[1] - l.von[1]) * q, vx: (l.bis[0] - l.von[0]) * .5 * sin(w) * 6.283185 / l.dauer, vy: (l.bis[1] - l.von[1]) * .5 * sin(w) * 6.283185 / l.dauer }; };

  /* Spielstand einer Bahn: Ball, Uhr der beweglichen Teile, was schon kaputt ist */
  const neu = b => ({ x: b.tee[0], y: b.tee[1], vx: 0, vy: 0, t: 0, n: 0, hp: b.karton.map(k => k.hp), mine: b.mine.map(() => 1), sperre: 0, ruhe: true, drin: false, ax: b.tee[0], ay: b.tee[1] });
  function stoss(z, winkel, p) { const v = kraft(p); z.vx = v * cos(winkel * RAD); z.vy = v * sin(winkel * RAD); z.ruhe = false; z.ax = z.x; z.ay = z.y; z.n = 0; z.sperre = 0; z.gu = 0; }

  function abprall(z, nx, ny, m, wx, wy) {      // n zeigt von der Bande zum Ball, w: Eigentempo der Bande
    const rx = z.vx - wx, ry = z.vy - wy, vn = rx * nx + ry * ny; if (vn >= 0) return 0; const tx = rx - vn * nx, ty = ry - vn * ny; let aus = -vn * m.e; if (m.stoss) { const f = Math.pow(.87, z.gu || 0), s = m.stoss * f; z.gu = (z.gu || 0) + 1; aus = -vn * Math.max(.72, m.e * f); if (aus < s) aus = Math.min(s, 34 * f - vn * 2.6); }
    z.vx = tx * m.r + nx * aus + wx; z.vy = ty * m.r + ny * aus + wy; return -vn;
  }
  function amStrich(z, k, r) { const t = Math.max(0, Math.min(1, ((z.x - k.x) * k.dx + (z.y - k.y) * k.dy) / k.l2)), dx = z.x - k.x - k.dx * t, dy = z.y - k.y - k.dy * t, d2 = dx * dx + dy * dy; if (d2 >= r * r) return null; const d = Math.sqrt(d2) || 1e-9; return [dx / d, dy / d, d]; }

  /* Ein Schritt. e: hier kommen Ereignisse hinein (für Töne und Funken) */
  function schritt(b, z, e) {
    z.t++; z.n++; if (z.ruhe) return;
    const zi = b.karte[(Math.min(b.hoch * 2 - 1, Math.max(0, Math.floor(z.y * 2)))) * B * 2 + Math.min(B * 2 - 1, Math.max(0, Math.floor(z.x * 2)))], zone = zi ? b.zonen[zi - 1] : null, art = zone ? zone.art : 'gras', bo = BODEN[art];
    if (art === 'wasser' || art === 'lava') { z.tief = (z.tief || 0) + 1; if (z.tief > 9) { if (e) e.push([art, z.x, z.y]); z.vx = z.vy = 0; z.ruhe = true; z.tief = 0; z.zurueck = art; if (art === 'lava' && b.hoch <= H) { z.x = b.tee[0]; z.y = b.tee[1]; } else { z.x = z.ax; z.y = z.ay; } return; } } else z.tief = 0;
    let ax = 0, ay = 0; if (art === 'hang') { if (zone.mitte) { const hx = zone.mitte[0] - z.x, hy = zone.mitte[1] - z.y, hd = Math.sqrt(hx * hx + hy * hy); if (hd > .4) { ax = hx / hd * zone.zug; ay = hy / hd * zone.zug; } } else { ax = zone.zug[0]; ay = zone.zug[1]; } }
    if (art === 'turbo') { const l = Math.hypot(zone.zug[0], zone.zug[1]), nx = zone.zug[0] / l, ny = zone.zug[1] / l, v = z.vx * nx + z.vy * ny; if (v < l) { ax = nx * 900; ay = ny * 900; } const q = z.vx * -ny + z.vy * nx; ax += ny * q * 5; ay -= nx * q * 5; if (e && !z.tu) e.push(['turbo', z.x, z.y]); z.tu = 1; } else z.tu = 0;
    for (const m of b.magnet) { const dx = m.ort[0] - z.x, dy = m.ort[1] - z.y, d = Math.sqrt(dx * dx + dy * dy); if (d < m.weite && d > .5) { const s = m.zug * (1 - d / m.weite) / d; ax += dx * s; ay += dy * s; } }
    /* Loch: langsam genug fällt er hinein, zu schnell kratzt er an der Kante vorbei */
    const lx = b.loch[0] - z.x, ly = b.loch[1] - z.y, ld = Math.sqrt(lx * lx + ly * ly); let v = Math.sqrt(z.vx * z.vx + z.vy * z.vy);
    if (ld < LOCH) { if (v < FANG * (1 - .45 * ld / LOCH)) { z.drin = true; z.ruhe = true; z.vx = z.vy = 0; z.x = b.loch[0]; z.y = b.loch[1]; if (e) e.push(['loch', z.x, z.y, v]); return; } ax += lx / ld * 1500; ay += ly / ld * 1500; if (e && !z.kante) { e.push(['kante', z.x, z.y, v]); } z.kante = 1; } else z.kante = 0;
    z.vx += ax * DT; z.vy += ay * DT; v = Math.sqrt(z.vx * z.vx + z.vy * z.vy);
    const br = (bo.mu + bo.k * v) * DT; if (v <= br || v < .35) { z.vx = z.vy = 0; if (ax * ax + ay * ay <= bo.mu * bo.mu || v < br && ax * ax + ay * ay < 1) { let frei = true; for (const l of b.lauf) { const q = lauflage(l, z.t); if ((q.x - z.x) ** 2 + (q.y - z.y) ** 2 < (l.r + R + .05) ** 2) frei = false; } if (frei) { z.ruhe = true; return; } } } else { const f = 1 - br / v; z.vx *= f; z.vy *= f; v *= f; } if (v > 300) { z.vx *= 300 / v; z.vy *= 300 / v; }
    z.x += z.vx * DT; z.y += z.vy * DT;
    /* Klemmt der Ball in einer Ecke (Hang oder Turbo drückt weiter), gilt er nach einer halben Sekunde als liegen geblieben */
    if (z.n % 120 === 0) { if (z.n > 120 && (z.x - z.px) ** 2 + (z.y - z.py) ** 2 < .3) { z.klemmt = (z.klemmt || 0) + 1; } else z.klemmt = 0; z.px = z.x; z.py = z.y; if (z.klemmt > 0) { z.klemmt = 0; z.vx = z.vy = 0; z.ruhe = true; return; } }
    /* Banden */
    const nah = b.raster[Math.min(b.RY - 1, Math.max(0, Math.floor(z.y / 10))) * RX + Math.min(9, Math.max(0, Math.floor(z.x / 10)))];
    for (const k of nah) { if (k.von !== null && k.von !== undefined && z.hp[k.von] <= 0) continue; const n = amStrich(z, k, R); if (!n) continue;
      /* letzter Schlag gegen einen Karton: Er zerbricht, der Ball fliegt gebremst hindurch */
      if (k.von !== null && k.von !== undefined) { const an = -(z.vx * n[0] + z.vy * n[1]); if (an > 12 && z.hp[k.von] === 1) { z.hp[k.von] = 0; z.vx *= .72; z.vy *= .72; if (e) e.push(['kaputt', z.x, z.y, an, k.von]); continue; } }
      z.x += n[0] * (R - n[2]); z.y += n[1] * (R - n[2]); const w = abprall(z, n[0], n[1], k.m, 0, 0); if (w > 0) { if (k.von !== null && k.von !== undefined && w > 12) { z.hp[k.von]--; if (e) e.push([z.hp[k.von] > 0 ? 'karton' : 'kaputt', z.x, z.y, w, k.von]); } else if (e && w > 3) e.push([k.art, z.x - n[0] * R, z.y - n[1] * R, w]); } }
    for (const p of b.pfosten) { const dx = z.x - p.x, dy = z.y - p.y, d2 = dx * dx + dy * dy, r = p.r + R; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || 1e-9; z.x = p.x + dx / d * r; z.y = p.y + dy / d * r; const w = abprall(z, dx / d, dy / d, p.m, 0, 0); if (e && w > 3) e.push([p.art === 'holz' ? 'pfosten' : p.art, z.x, z.y, w, p]); }
    for (const k of b.klappe) { if (z.vx * k.nx + z.vy * k.ny >= 0) { if (e && amStrich(z, k, R)) { if (!k.offen) e.push(['klappe', z.x, z.y]); k.offen = 12; } else if (k.offen) k.offen--; continue; } const n = amStrich(z, k, R); if (!n || (z.x - k.x) * k.nx + (z.y - k.y) * k.ny < 0) continue; z.x += n[0] * (R - n[2]); z.y += n[1] * (R - n[2]); const w = abprall(z, n[0], n[1], k.m, 0, 0); if (e && w > 3) e.push(['holz', z.x, z.y, w]); }
    for (const l of b.lauf) { const q = lauflage(l, z.t), dx = z.x - q.x, dy = z.y - q.y, r = l.r + R, d2 = dx * dx + dy * dy; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || 1e-9; z.x = q.x + dx / d * r; z.y = q.y + dy / d * r; const w = abprall(z, dx / d, dy / d, BANDE.holz, q.vx, q.vy); if (e && w > 3) e.push(['lauf', z.x, z.y, w]); }
    for (const d of b.dreh) { const q = drehlage(d, z.t), dx = z.x - d.ort[0], dy = z.y - d.ort[1], arme = d.arme || 2; if (dx * dx + dy * dy > (d.lang + R + 2) ** 2) continue; for (let i = 0; i < arme; i++) { const w0 = 6.283185 * i / arme, c = q.c * cos(w0) - q.s * sin(w0), s = q.s * cos(w0) + q.c * sin(w0), u = Math.max(0, Math.min(d.lang, dx * c + dy * s)), ex = dx - c * u, ey = dy - s * u, r = (d.dick || 1.3) + R, d2 = ex * ex + ey * ey; if (d2 >= r * r) continue; const l = Math.sqrt(d2) || 1e-9; z.x += ex / l * (r - l); z.y += ey / l * (r - l); const w = abprall(z, ex / l, ey / l, BANDE.holz, -s * u * q.w, c * u * q.w); if (e && w > 3) e.push(['dreh', z.x, z.y, w]); } }
    b.mine.forEach((m, i) => { if (!z.mine[i]) return; const dx = z.x - m[0], dy = z.y - m[1], d = Math.sqrt(dx * dx + dy * dy); if (d > R + 1.7) return; z.mine[i] = 0; const s = m[2] || 150; z.vx = dx / (d || 1) * s; z.vy = dy / (d || 1) * s; if (e) e.push(['mine', m[0], m[1]]); });
    if (z.sperre > 0) z.sperre--; else for (const u of b.tunnel) { if ((z.x - u.rein[0]) ** 2 + (z.y - u.rein[1]) ** 2 > 7) continue; if (e) e.push(['tunnel', u.rein[0], u.rein[1], u.raus[0], u.raus[1], u.farbe]); let v2 = Math.sqrt(z.vx * z.vx + z.vy * z.vy); z.x = u.raus[0]; z.y = u.raus[1]; if (u.dreh !== undefined) { v2 = Math.max(v2, u.tempo || 0); z.vx = v2 * cos(u.dreh * RAD); z.vy = v2 * sin(u.dreh * RAD); } z.sperre = 60; break; }
    if (z.x < -5 || z.y < -5 || z.x > B + 5 || z.y > b.hoch + 5 || z.n > 240 * 25) { z.x = z.ax; z.y = z.ay; z.vx = z.vy = 0; z.ruhe = true; }
  }
  const rollen = (b, z, e, max = 240 * 26) => { let n = 0; while (!z.ruhe && n++ < max) schritt(b, z, e); return z; };
  const kopie = z => ({ ...z, hp: z.hp.slice(), mine: z.mine.slice() });
  return { B, H, R, LOCH, DT, BODEN, BANDE, bauen, neu, stoss, schritt, rollen, kopie, kraft, drehlage, lauflage, drin, ecken, sin, cos };
})();
if (typeof module !== 'undefined') module.exports = Golfkern;
