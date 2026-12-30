'use strict';
/* Gemalte Umgebung. Alles in cm, y nach unten, Ursprung am Fuß des Gegenstands.
   Fernes bewegt sich langsamer als der Turm (p < 1), so entsteht Tiefe. */
const Kulisse = (() => {
  const P = l => l.map(([f, d]) => [f, new Path2D(d)]);
  const E = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0Z`;
  const wuerfel = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const male = (c, l) => { for (const [f, p] of l) { c.fillStyle = f; c.fill(p); } };

  /* ---- Himmel: Farbe je Höhe in m ---- */
  const HIMMEL = [[-2, 255, 236, 186], [.2, 255, 226, 160], [.75, 214, 231, 193], [1.5, 134, 211, 200], [4, 82, 189, 187], [9, 43, 163, 168], [16, 24, 132, 144], [26, 17, 103, 123], [38, 14, 74, 99], [52, 15, 48, 73], [70, 16, 28, 52], [200, 8, 13, 28]];
  function himmelsfarbe(m) {
    let i = 1; while (i < HIMMEL.length - 1 && HIMMEL[i][0] < m) i++;
    const a = HIMMEL[i - 1], b = HIMMEL[i], t = Math.min(1, Math.max(0, (m - a[0]) / (b[0] - a[0])));
    return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * t)).join()})`;
  }

  /* ---- Garten ---- */
  const huegelFern = P([['#a5dac2', 'M-900 400V-30C-760 -66 -640 -60 -520 -34C-400 -8 -300 -70 -190 -62C-90 -54 -40 -22 40 -36C130 -52 200 -78 300 -60C390 -44 460 -20 570 -48C690 -78 800 -50 900 -34V400Z']]);
  const huegelNah = P([['#74c09f', 'M-900 400V-6C-760 -40 -600 -34 -460 -10C-330 10 -240 -36 -130 -32C-30 -28 40 -4 140 -14C240 -26 320 -46 430 -32C560 -14 720 -30 900 -12V400Z']]);
  const wieseFern = P([['#7cc683', 'M-900 2H900V400H-900Z']]);
  const HAUS = P([
    ['#f1a488', 'M-44 3V-92H44V3Z'], ['#dc8369', 'M24 3V-92H44V3Z'], ['#fff1d6', 'M-44 -5H44V3H-44Z'],
    ['#8f342f', 'M26 -108V-151H39V-96Z'], ['#fff1d6', 'M24 -155H41V-149H24Z'],
    ['#b8463d', 'M-57 -88L-5 -147H5L57 -88Z'], ['#96352e', 'M5 -147L57 -88H24Z'], ['#fff1d6', 'M-59 -90H59V-84H-59Z'],
    ['#fff1d6', E(-4, -112, 9)], ['#7ccac6', E(-4, -112, 6.4)], ['#fff1d6', 'M-4.800 -119H-3.200V-105H-4.800ZM-11 -112.800H3V-111.200H-11Z'],
    ['#fff1d6', 'M-37 -77H-10V-44H-37ZM9 -77H36V-44H9Z'], ['#7ccac6', 'M-34 -74H-24.500V-47H-34ZM-22.500 -74H-13V-47H-22.500Z'], ['#ffd97a', 'M12 -74H21.500V-47H12ZM23.500 -74H33V-47H23.500Z'],
    ['#2f8a54', 'M-40 -47C-36 -53 -31 -50 -27 -52C-22 -55 -16 -50 -12 -52C-9 -52 -7 -49 -7 -47ZM6 -47C10 -53 15 -50 19 -52C24 -55 30 -50 34 -52C37 -52 39 -49 39 -47Z'],
    ['#ef6f86', [-36, -30, -24, -17, -11, 10, 16, 22, 29, 35].map((x, i) => E(x, -50 - i % 3, 2)).join('')], ['#8a4f35', 'M-40 -47H-7V-41H-40ZM6 -47H39V-41H6Z'],
    ['#fff1d6', 'M-12 3V-31A12 12 0 0 1 12 -31V3Z'], ['#1f7f86', 'M-9 3V-30A9 9 0 0 1 9 -30V3Z'], ['#ffcf2b', E(5.4, -14, 1.5)], ['#cdece8', 'M-5 -26A5 5 0 0 1 5 -26Z'],
  ]);
  const BAUM = P([['#7a4a2e', 'M-5 3L-3.500 -50H3.500L5 3Z'], ['#3b9466', E(0, -78, 33, 36) + E(-20, -58, 20, 18) + E(20, -60, 21, 19)], ['#56ad77', E(-8, -88, 21, 20) + E(-24, -66, 12, 10)], ['#2c7d57', E(14, -50, 16, 9) + E(-10, -46, 13, 7)]]);
  const hecke = (() => {
    const r = wuerfel(5), k = [], l = [], d = [];
    for (let x = -640; x < 640; x += 13) { k.push(E(x, -31 - r() * 5, 10, 9)); if (r() < .75) l.push(E(x + r() * 8, -31 - r() * 7, 5.5, 4.2)); for (let i = 0; i < 2; i++) d.push(E(x + r() * 13, -22 + r() * 24, 3.4, 2.2)); }
    return P([['#2a7d5a', k.join('') + 'M-660 -31H660V300H-660Z'], ['#46a072', l.join('')], ['#226a4d', d.join('')]]);
  })();
  const wiese = (() => {
    const r = wuerfel(9), h = [], g = [], b = [];
    for (let x = -640; x < 640; x += 4.200) { const y = 9 + r() * 1.500, s = 4 + r() * 5; h.push(`M${x} ${y}l${1 + r() * 2 - 1} ${-s}l${2} ${s}Z`); }
    for (let i = 0; i < 190; i++) { const x = -640 + r() * 1280, y = 20 + r() * 90; g.push(`M${x} ${y}l1 -5l1.600 5ZM${x + 2.400} ${y}l1.800 -4l.8 4Z`); }
    for (let i = 0; i < 70; i++) b.push(E(-640 + r() * 1280, 18 + r() * 80, 1.300, 1));
    return P([['#86cf70', h.join('') + 'M-660 8H660V60H-660Z'], ['#69b95f', 'M-660 24C-400 17 -200 30 0 24C220 17 420 30 660 22V600H-660Z'], ['#57a857', 'M-660 66C-380 56 -180 74 60 64C260 56 440 72 660 62V600H-660Z'], ['#8fd67a', g.join('')], ['#fffdf8', b.join('')]]);
  })();
  const hortensie = (() => {
    const r = wuerfel(21), blatt = [], blatt2 = [], ball = [[-17, -30, 12], [6, -38, 13], [24, -24, 11], [-3, -17, 11]], tief = [], mitte = [], hell = [];
    for (let i = 0; i < 22; i++) { const x = -32 + r() * 68, y = -26 + r() * 30, s = 8 + r() * 5, w = (r() - .5) * 8; (i % 2 ? blatt : blatt2).push(`M${x} ${y}C${x + s * .6} ${y - 6} ${x + s * 1.300} ${y - 3 + w} ${x + s * 1.700} ${y + w}C${x + s} ${y + 5 + w} ${x + s * .4} ${y + 5} ${x} ${y}Z`); }
    for (const [x, y, s] of ball) { tief.push(E(x, y, s, s * .92)); for (let i = 0; i < 24; i++) { const a = i * 2.4, q = Math.sqrt(i / 24) * s * .92, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q * .92; (v < y - 1 && u < x + 3 ? hell : mitte).push(E(u, v, 2.500, 2.300)); } }
    return P([['#2f7f4f', 'M-34 40C-46 6 -34 -26 0 -30C34 -26 46 6 40 40Z'], ['#3c9a60', blatt.join('')], ['#59b377', blatt2.join('')], ['#c64f7f', tief.join('')], ['#e879a2', mitte.join('')], ['#ffb3cb', hell.join('')]]);
  })();
  const ZWERG = P([
    ['#3b2a20', E(-4, -1.500, 4.400, 2.200) + E(4.500, -1.500, 4.400, 2.200)], ['#2a71a8', 'M-8.500 -2C-10 -12 -6 -18 0 -18C6 -18 10 -12 8.500 -2Z'], ['#1f5a8a', 'M3 -17.500C7.500 -16 9.600 -11 8.500 -2H4Z'],
    ['#0d2b33', 'M-9 -7.600H9V-5H-9Z'], ['#ffcf2b', 'M-2 -8.200H2V-4.400H-2Z'], ['#fffdf8', 'M-6.800 -20C-8.500 -10 -3 -7 0 -5.600C3 -7 8.500 -10 6.800 -20Z'], ['#f4b995', E(0, -20.500, 5.600, 4.300)], ['#e38c6b', E(0, -19, 1.900, 1.500)],
    ['#0d2b33', E(-2.400, -21.200, .7) + E(2.400, -21.200, .7)], ['#e8412f', 'M-7.500 -22C-5.500 -31 -2 -38 4 -40C4.500 -34 6.500 -27 7.500 -22C3 -24 -3 -24 -7.500 -22Z'], ['#b62e1f', 'M4 -40C4.500 -34 6.500 -27 7.500 -22C5.500 -22.900 3.600 -23.300 1.600 -23.500C3.400 -28 4.200 -34 4 -40Z'],
  ]);
  const NAPF = P([['#b62e1f', 'M-11 0L-8.500 -7.500H8.500L11 0Z'], ['#e8412f', 'M-11 0L-8.500 -7.500H4L5 0Z'], ['#7a4a2e', E(0, -7.500, 8, 2.300)], ['#a8672f', E(-3, -8.400, 2, 1.200) + E(2, -8.200, 2, 1.200) + E(-.4, -9.200, 1.800, 1.100)]]);

  /* ---- Giraffe: Kopf auf 5,5 m ---- */
  const G = {
    fern: P([['#c98f3a', 'M8 0L12 -190H28L22 0ZM112 0L108 -184H127L123 0Z'], ['#5d3a22', 'M7.500 0L8 -9H22.300L22 0ZM112 0V-9H123.500L123 0Z']]),
    rumpf: new Path2D('M-8 0L-5 -205C-14 -300 -30 -400 -36 -500L-10 -514C0 -430 24 -330 46 -276C80 -290 134 -276 144 -232C147 -218 146 -206 143 -196L140 0H128L121 -190C90 -178 40 -178 17 -190L8 0Z'),
    hufe: P([['#5d3a22', 'M-8 0L-7.800 -10H8.500L8 0ZM128 0L127.600 -10H140.200L140 0Z']]),
    maehne: P([['#8a5226', 'M-14 -520C-2 -430 22 -330 45 -277L51 -281C30 -334 8 -424 -3 -520Z']]),
    kopf: P([['#8a5226', 'M-22 -540L-25 -557L-20 -558L-15 -541ZM-11 -541L-8 -558L-3 -557L-6 -540Z' + E(-22.600, -559, 3.600, 3.200) + E(-5.400, -559, 3.600, 3.200)], ['#dca048', 'M-2 -531C6 -541 18 -543 24 -538C19 -528 8 -521 -2 -522Z'], ['#f0a184', 'M3 -530C9 -536 16 -538 20 -536C16 -530 9 -526 3 -526Z'],
      ['#efb75c', 'M-10 -540C-22 -549 -38 -541 -47 -526C-58 -517 -72 -511 -75 -500C-76 -489 -65 -484 -52 -486C-36 -488 -20 -490 -9 -500C1 -510 0 -531 -10 -540Z'], ['#f9e2b8', 'M-58 -517C-68 -512 -75 -507 -75.500 -499C-76 -489 -65 -484 -52 -486C-47 -494 -50 -508 -58 -517Z'], ['#5d3a22', E(-69, -504, 1.600, 1.200) + E(-63.500, -508, 1.600, 1.200)]]),
    mund: new Path2D('M-73 -494C-66 -489 -58 -489 -52 -492'), zunge: P([['#6c5a8c', 'M-72 -491C-82 -490 -92 -492 -97 -499C-101 -504 -96 -509 -92 -505C-88 -499 -79 -498 -70 -496Z']]),
    flecken: (() => { const r = wuerfel(33), l = []; for (let y = -500; y < -40; y += 21) for (let x = -44; x < 150; x += 23) { const u = x + (r() - .5) * 8 + (y / 21 % 2 ? 11 : 0), v = y + (r() - .5) * 7, n = 6, s = 8.500 + r() * 2.400, a0 = r() * 6; let d = ''; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = s * (.82 + r() * .3); d += (i ? 'L' : 'M') + (u + Math.cos(a) * q).toFixed(1) + ' ' + (v + Math.sin(a) * q * .92).toFixed(1); } l.push(d + 'Z'); } return new Path2D(l.join('')); })(),
  };
  function giraffe(c, t, hoehe) {
    male(c, G.fern); c.fillStyle = '#efb75c'; c.fill(G.rumpf);
    c.save(); c.clip(G.rumpf); c.fillStyle = '#b5712c'; c.fill(G.flecken); c.fillStyle = 'rgba(93,58,34,.18)'; c.fillRect(-60, -200, 220, 26); c.restore();
    male(c, G.hufe); male(c, G.maehne);
    const nah = Math.max(0, 1 - Math.abs(hoehe - 520) / 70);
    if (nah > 0) { c.save(); c.translate(-70, -494); c.scale(nah * (.8 + .2 * Math.sin(t * 7)), 1); c.translate(70, 494); male(c, G.zunge); c.restore(); }
    male(c, G.kopf); c.strokeStyle = '#8a5226'; c.lineWidth = 1.500; c.lineCap = 'round'; c.stroke(G.mund);
    const zu = t % 4.600 < .14, auf = 4.600 + nah * 1.600;
    if (zu) { c.beginPath(); c.moveTo(-37, -525); c.quadraticCurveTo(-32, -521, -27, -525); c.stroke(); }
    else { c.fillStyle = '#fffdf8'; c.beginPath(); c.ellipse(-32, -525, auf, auf, 0, 0, 7); c.fill(); c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(-33.200, -524.600, 3, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-34.200, -525.800, 1, 0, 7); c.fill(); }
  }

  /* ---- Unterwegs nach oben ---- */
  const VOGEL = f => ({ koerper: P([[f[0], 'M-7 -5C-7 -11 0 -13 4 -11.500C8 -10.500 8.500 -6 7 -3.500C5 0 -2 .8 -6 -2L-13 .5L-12 -4Z' + E(5, -12, 4.300, 4)], [f[1], 'M2 -9C6 -10 8.600 -7 7 -3.500C5.600 -1 2 0 -1 -.6C1 -3 2.200 -6 2 -9Z'], ['#ffb02e', 'M8.800 -13L13 -11.600L8.800 -10.400Z'], ['#0d2b33', E(6.200, -12.800, .95)]]), fluegel: P([[f[2], 'M-8 -5C-5 -10 2 -9 3 -6C0 -2 -5 -1.600 -8 -5Z']]) });
  const VOEGEL = [[-31, VOGEL(['#4f8fc0', '#ffd84d', '#2f6a98'])], [-14, VOGEL(['#9a6a45', '#e8734a', '#74492c'])], [33, VOGEL(['#8a7a66', '#e9dcc4', '#5f5244'])]];
  const DRACHEN = P([['#e8412f', 'M0 -24L14 0L0 20L-14 0Z'], ['#ffcf2b', 'M0 -24L14 0H0ZM0 20L-14 0H0Z'], ['#0d2b33', E(-4, -5, 1.500) + E(4, -5, 1.500) + 'M-2 1H2L0 3.500Z']]);
  const BALLON = P([
    ['#e8412f', 'M0 -62C-25 -62 -31 -39 -25 -24C-20 -12 -9 -4 -6 2H6C9 -4 20 -12 25 -24C31 -39 25 -62 0 -62Z'], ['#fffdf8', 'M0 -62C-16 -60 -20 -38 -15 -23C-12 -12 -5 -4 -3.600 2H3.600C5 -4 12 -12 15 -23C20 -38 16 -60 0 -62Z'], ['#e8412f', 'M0 -62C-6 -60 -8 -38 -6 -23C-4 -12 -2 -4 -1.300 2H1.300C2 -4 4 -12 6 -23C8 -38 6 -60 0 -62Z'],
    ['rgba(13,43,51,.17)', 'M6 -61C25 -58 31 -39 25 -24C20 -12 9 -4 6 2H2C14 -12 21 -36 6 -61Z'], ['#0d2b33', 'M-5.800 2L-5.400 13H-4.800L-5.100 2ZM5.800 2L5.400 13H4.800L5.100 2Z'],
    ['#c98a4b', E(0, 9.500, 4.400, 4.600)], ['#7a4a22', 'M-3.800 6C-7.500 6 -7.500 11 -5.600 12.500C-4.400 11 -3.600 9 -3.800 6ZM3.800 6C7.500 6 7.500 11 5.600 12.500C4.400 11 3.600 9 3.800 6Z'], ['#0d2b33', E(-1.600, 8.800, .75) + E(1.600, 8.800, .75) + E(0, 10.900, 1.100, .8)],
    ['#a8672f', 'M-7.500 13H7.500L6 23H-6Z'], ['#84491f', 'M-8 12.500H8V15H-8Z'],
  ]);
  const WOLKE = new Path2D('M-32 0C-42 0 -42 -12 -31 -13C-31 -26 -12 -29 -7 -19C0 -30 21 -27 20 -13C33 -14 36 0 26 0Z');
  const WOLKEN = (() => { const r = wuerfel(77), l = []; for (let m = 7; m < 46; m += 1.700) l.push([(r() - .5) * 260, m * 100, .7 + r() * 1.100, .5 + r() * .4]); return l; })();
  const FLUGZEUG = P([['#fffdf8', 'M-24 0C-24 -8 -8 -10 14 -9C24 -8 29 -4 29 0C29 5 20 7 8 7C-8 7 -24 6 -24 0Z'], ['#e8412f', 'M-24 0L-31 -14H-22L-14 -7ZM-24 1C-8 5 12 5 28.500 1C27 5.600 20 7 8 7C-8 7 -24 6 -24 1Z'], ['#ffcf2b', 'M-6 0H10L2 12H-9Z'], ['#7ccac6', 'M12 -8.800C20 -8 25 -5 26 -2H13Z'], ['#0d2b33', 'M29 -1H33V1H29Z']]);
  const SATELLIT = P([['#2a71a8', 'M-34 -7H-9V7H-34ZM9 -7H34V7H9Z'], ['#7ccac6', 'M-32 -5H-22.500V-.7H-32ZM-20.500 -5H-11V-.7H-20.500ZM-32 .7H-22.500V5H-32ZM-20.500 .7H-11V5H-20.500ZM11 -5H20.500V-.7H11ZM22.500 -5H32V-.7H22.500ZM11 .7H20.500V5H11ZM22.500 .7H32V5H22.500Z'], ['#fffdf8', 'M-9 -10H9V10H-9Z'], ['#ffcf2b', 'M-9 -2H9V3H-9Z'], ['#0d2b33', 'M-1 -18H1V-10H-1Z'], ['#e8412f', E(0, -19, 2.600)]]);
  const UFO = P([['#9fe3dd', 'M-13 -5C-13 -22 13 -22 13 -5Z'], ['#46a072', E(0, -9, 5, 5.500)], ['#0d2b33', E(-1.900, -10, 1.200, 1.700) + E(1.900, -10, 1.200, 1.700)], ['#cfd9dc', E(0, 0, 30, 8.500)], ['#93a6ad', 'M-30 0A30 8.500 0 0 0 30 0C20 4 -20 4 -30 0Z'], ['#ffcf2b', [-19, -7, 7, 19].map(x => E(x, 2.800, 2.300, 1.800)).join('')]]);
  const MOND = P([['#fff3cf', 'M-27 -16L-25 -42L-8 -29ZM27 -16L8 -29L25 -42Z' + E(0, 0, 32)], ['#f3b8a0', 'M-23 -23L-22 -35L-13 -28ZM23 -23L22 -35L13 -28Z'], ['#ecd9a4', E(-15, 13, 5.500, 5) + E(17, 14, 4, 3.600) + E(7, 23, 5, 3.400) + E(-3, -22, 4, 3)], ['#e38c6b', 'M-3 3H3L0 6.500Z']]);
  const mondGesicht = new Path2D('M-15 -5C-13 -1 -8 -1 -6 -5M6 -5C8 -1 13 -1 15 -5M0 6.500C0 10 -5 11 -7 9M0 6.500C0 10 5 11 7 9M-12 5L-26 3M-12 8L-25 10M12 5L26 3M12 8L25 10');
  const STERNE = (() => { const r = wuerfel(4); return Array.from({ length: 90 }, () => [r(), r(), .6 + r() * 1.500, r() * 6]); })();

  /* bei(x cm, Höhe cm, Tiefe p): Ursprung dorthin legen, 1 Einheit = 1 cm */
  function bei(c, F, x, hoehe, p, fn, s = 1) {
    const y = F.fy - (hoehe - F.kam) * p * F.k; c.save(); c.translate(F.cx + x * F.k, y); c.scale(F.k * s, F.k * s); fn(c); c.restore();
  }
  const nah = (F, hoehe, p, r) => { const y = F.fy - (hoehe - F.kam) * p * F.k; return y > -r * F.k && y < F.H + r * F.k; };

  function hinten(c, F, t, S) {
    const v = c.createLinearGradient(0, 0, 0, F.H), m = y => (F.kam + (F.fy - y) / F.k) / 100;
    for (let i = 0; i <= 7; i++) v.addColorStop(i / 7, himmelsfarbe(m(F.H * i / 7))); c.fillStyle = v; c.fillRect(0, 0, F.W, F.H);
    const nacht = Math.min(1, Math.max(0, (F.kam - 2300) / 1500));
    if (nacht) for (const [x, y, r, ph] of STERNE) { c.globalAlpha = nacht * (.55 + .45 * Math.sin(t * 1.500 + ph)); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x * F.W, ((y * F.H * 1.200 + F.kam * .05 * F.k) % (F.H * 1.200)) - 10, r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    if (F.kam < 900) bei(c, F, -22, 55, .1, () => { c.fillStyle = 'rgba(255,250,226,.5)'; c.beginPath(); c.arc(0, 0, 36, 0, 7); c.fill(); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fill(); });
    if (nah(F, 6300, .2, 60)) bei(c, F, 26, 6300, .2, () => { male(c, MOND); c.strokeStyle = '#8a7340'; c.lineWidth = 1.300; c.lineCap = 'round'; c.stroke(mondGesicht); }, 1.100);
    if (F.kam < 1500) { bei(c, F, 0, 0, .2, () => male(c, huegelFern)); bei(c, F, 0, 0, .3, () => male(c, huegelNah)); }
    if (F.kam < 1100) { bei(c, F, 0, 0, .5, () => male(c, wieseFern)); for (const x of [-150, 118, -262, 236]) bei(c, F, x, 0, .5, () => male(c, BAUM), 1.200); bei(c, F, -24, 0, .5, () => male(c, HAUS), 1.050); }
    for (const [x, h, s, p] of WOLKEN) if (nah(F, h, p, 40)) bei(c, F, ((x + t * 1.500 * p + 200) % 400) - 200, h, p, () => { c.fillStyle = `rgba(223,247,243,${(.24 + p * .34) * (1 - nacht * .6)})`; c.fill(WOLKE); }, s);
    if (nah(F, 1120, .7, 60)) bei(c, F, -36 + Math.sin(t * .8) * 5, 1120, .7, () => { c.rotate(.25 + Math.sin(t * 1.300) * .1); c.strokeStyle = '#0d2b33'; c.lineWidth = .7; c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(8, 32, -8, 42, 4 + Math.sin(t * 3) * 3, 56); c.stroke(); male(c, DRACHEN); });
    if (nah(F, 1560, .5, 80)) bei(c, F, 34 + Math.sin(t * .35) * 7, 1560, .5, () => male(c, BALLON), 1.050);
    if (nah(F, 2250, .5, 40)) bei(c, F, (t * 16 % 420) - 180, 2250, .5, () => {
      c.strokeStyle = '#fffdf8'; c.lineWidth = .6; c.beginPath(); c.moveTo(-30, -4); c.lineTo(-44, -2); c.stroke();
      c.fillStyle = '#fffdf8'; c.beginPath(); c.moveTo(-44, -9); for (let i = 0; i <= 8; i++) c.lineTo(-44 - i * 9, -9 + Math.sin(t * 5 + i) * 1.600); for (let i = 8; i >= 0; i--) c.lineTo(-44 - i * 9, 7 + Math.sin(t * 5 + i) * 1.600); c.fill();
      c.fillStyle = '#e8412f'; c.font = '400 12px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MIAU MIAU', -80, -.5); male(c, FLUGZEUG);
    });
    if (nah(F, 3900, .6, 40)) bei(c, F, -34, 3900, .6, () => { c.rotate(-.35 + Math.sin(t * .4) * .1); male(c, SATELLIT); });
    if (nah(F, 4800, .6, 60)) bei(c, F, 30 + Math.sin(t * .9) * 14, 4800, .6, () => { c.fillStyle = 'rgba(255,226,120,.2)'; c.beginPath(); c.moveTo(-12, 6); c.lineTo(12, 6); c.lineTo(30, 80); c.lineTo(-30, 80); c.fill(); c.rotate(Math.sin(t * 1.800) * .08); male(c, UFO); });
    if (F.kam < 700) bei(c, F, 0, 0, .85, () => male(c, hecke));
    if (F.kam < 700) bei(c, F, 0, 0, 1, () => male(c, wiese));
    if (F.kam < 800) bei(c, F, 87, -12, 1, () => giraffe(c, t, S.hoehe));
    if (F.kam < 300 && !S.hof) { bei(c, F, -44, -15, 1, () => male(c, ZWERG)); bei(c, F, 41, -19, 1, () => male(c, NAPF)); }
    if (nah(F, 850, 1, 60)) {
      const ab = S.vogelAb ? t - S.vogelAb : 0;
      bei(c, F, 0, 850, 1, () => { c.strokeStyle = '#0d2b33'; c.lineWidth = .9; c.beginPath(); c.moveTo(-420, -40); c.quadraticCurveTo(0, 34, 420, -40); c.stroke(); });
      if (ab < 5) VOEGEL.forEach(([x, vo], i) => { const s = Math.max(0, ab - i * .16), y = -40 + 37 * (1 - (x / 420) ** 2);
        bei(c, F, x + (i ? 1 : -1) * s * s * 60, 850 - y + s * 90, 1, () => { if (!i && s) c.scale(-1, 1); male(c, vo.koerper); c.save(); c.translate(-2, -7); if (s) c.scale(1, Math.sin(t * 34 + i) * 1.700); c.translate(2, 7); male(c, vo.fluegel); c.restore(); if (!s) { c.strokeStyle = '#ffb02e'; c.lineWidth = .8; c.beginPath(); c.moveTo(-1, 0); c.lineTo(-1, 3); c.moveTo(2, 0); c.lineTo(2, 3); c.stroke(); } }); });
    }
  }
  function vorne(c, F) { if (F.kam < 260) for (const [x, h, s] of [[-66, -78, 1.150], [70, -82, 1.200], [-168, -74, 1.300], [176, -76, 1.150], [272, -80, 1.300], [-270, -80, 1.200]]) bei(c, F, x, h, 1.200, () => male(c, hortensie), s); }

  const KISSEN = P([['rgba(13,43,51,.2)', E(0, 15.500, 35, 3.400)], ['#ffcf2b', E(-33, 5, 3) + E(33, 5, 3)], ['#c23122', 'M-32 5C-32 -2 -23 -5.500 0 -5.500C23 -5.500 32 -2 32 5C32 13 23 16 0 16C-23 16 -32 13 -32 5Z'], ['#ea4a37', 'M-32 5C-32 -2 -23 -5.500 0 -5.500C23 -5.500 32 -2 32 5C24 9.500 12 10.500 0 10.500C-12 10.500 -24 9.500 -32 5Z'],
    ['#ff8f78', 'M-26 0C-20 -3.600 -8 -4.300 4 -4.200C-6 -2.600 -18 -.8 -26 0Z'], ['#ffcf2b', 'M-32 4.200C-24 8.900 -12 9.900 0 9.900C12 9.900 24 8.900 32 4.200V6C24 10.500 12 11.500 0 11.500C-12 11.500 -24 10.500 -32 6Z']]);
  const SCHIRM = P([['#e8412f', 'M-26 0C-26 -30 26 -30 26 0C21 -4 13 -4 9 0C5 -4 -5 -4 -9 0C-13 -4 -21 -4 -26 0Z'], ['#fffdf8', 'M-9 0C-9 -14 -5 -22 0 -22.500C5 -22 9 -14 9 0C5 -4 -5 -4 -9 0Z']]);
  const ROBOTER = P([['rgba(13,43,51,.25)', E(0, 9, 17, 3)], ['#0d2b33', E(-9, 7, 3.4, 3) + E(9, 7, 3.4, 3)], ['#cfd9dc', 'M-19 5C-19 -4 -13 -8 0 -8C13 -8 19 -4 19 5Z'], ['#93a6ad', 'M-19 5H19V7.500C10 9 -10 9 -19 7.500Z'], ['#1f7f86', 'M-10 -4.500C-6 -7 6 -7 10 -4.500C6 -2.500 -6 -2.500 -10 -4.500Z'], ['#e8412f', E(-5, 1, 1.700) + E(5, 1, 1.700)], ['#0d2b33', 'M-9 -2.500L-3 -.6L-3.400 .5L-9.400 -1.400ZM9 -2.500L3 -.6L3.400 .5L9.400 -1.400Z']]);
  const GURKE = P([['#1f6b3f', 'M-19 3C-20 -5 -10 -8 2 -7C13 -6 21 -4 20 2C19 7 9 8 -2 8C-12 8 -18 8 -19 3Z'], ['#3f9a57', 'M-17 0C-16 -5 -8 -6.500 2 -5.500C11 -5 18 -3 18 0C10 -2 -8 -2.500 -17 0Z'], ['#8fd67a', E(-10, 3, 1) + E(-3, 1, 1) + E(4, 4, 1) + E(11, 2, 1) + E(-6, 5.500, .8) + E(8, 5.500, .8)], ['#0d2b33', E(-4, -1, 1.100) + E(4, -1, 1.100)]]);
  const BLATT = P([['#46a072', 'M-5 0C-2 -4 3 -4 6 0C3 3 -2 3 -5 0Z']]);
  /* Thronsaal: Strahlen und Teppich hinter dem Thron, Ursprung am Fuß des Throns */
  function pracht(c, t, boden) {
    c.save(); c.globalAlpha = .3; c.fillStyle = '#fff3b0'; for (let i = 0; i < 16; i++) { const a = i * .3927 + t * .05; c.beginPath(); c.moveTo(0, -55); c.arc(0, -55, 420, a, a + .196); c.fill(); } c.restore();
    c.fillStyle = '#b62e1f'; c.beginPath(); c.moveTo(-16, -3); c.lineTo(-16 - boden * .5, boden); c.lineTo(16 + boden * .5, boden); c.lineTo(16, -3); c.fill();
    c.fillStyle = '#e8412f'; c.beginPath(); c.moveTo(-13.500, -3); c.lineTo(-13.500 - boden * .42, boden); c.lineTo(13.500 + boden * .42, boden); c.lineTo(13.500, -3); c.fill();
    c.strokeStyle = '#ffcf2b'; c.lineWidth = 1.300; c.beginPath(); c.moveTo(-16, -3); c.lineTo(-16 - boden * .5, boden); c.moveTo(16, -3); c.lineTo(16 + boden * .5, boden); c.stroke();
  }
  return { hinten, vorne, bei, male, pracht, KISSEN, SCHIRM, ROBOTER, GURKE, BLATT };
})();
