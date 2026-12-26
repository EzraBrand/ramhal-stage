/* The paper and the ink: every piece of the theatre is drawn here once, as a cut-out card, and then only moved. */
const INK = '#2b1a12', EDGE = '#dccba4';
const C = { skin: '#cf9f76', skin2: '#d9ae88', madder: '#9d3a2a', wine: '#6a2320', gold: '#c4923c', green: '#567f70',
  blue: '#3b4a66', ochre: '#bf8542', stone: '#9b9180', stone2: '#857b6b', cloth: '#a08a62', linen: '#ddd0b2',
  bronze: '#8a6532', wood: '#7c5733', hair: '#3d261a' };

function rng(seed) { let a = seed * 7919 + 13; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = d => new Path2D(d);
let SCALE = 1;                                    // device pixels for one unit of the stage

class Sprite {
  constructor(x, y, w, h, draw) { Object.assign(this, { x, y, w, h, draw, s: 0, c: null, sil: null }); }
  get() {
    if (!this.c || this.s !== SCALE) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(this.w * SCALE)); c.height = Math.max(1, Math.ceil(this.h * SCALE));
      const g = c.getContext('2d'); g.scale(c.width / this.w, c.height / this.h); g.translate(-this.x, -this.y);
      g.lineJoin = g.lineCap = 'round'; this.draw(g); this.c = c; this.s = SCALE; this.sil = null;
    }
    return this.c;
  }
  shade() {
    const c = this.get();
    if (!this.sil) {
      const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d');
      g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, d.width, d.height); this.sil = d;
    }
    return this.sil;
  }
  paint(g, dark) { g.drawImage(dark ? this.shade() : this.get(), this.x, this.y, this.w, this.h); }
}

/* tapered strokes, thick at the shadow side: [x0,y0,x1,y1, dx,dy, gap, width, bulge] */
function hatch(g, clip, spec, r, alpha = .72) {
  const [x0, y0, x1, y1, dx, dy, gap = 4, w = 1.5, bulge = 0] = spec, n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / gap);
  const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.save(); if (clip) g.clip(clip); g.fillStyle = INK; g.globalAlpha *= alpha; g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = .6 + .4 * r(), sx = x0 + (x1 - x0) * t, sy = y0 + (y1 - y0) * t, ex = sx + dx * k, ey = sy + dy * k;
    const mx = (sx + ex) / 2 + nx * bulge, my = (sy + ey) / 2 + ny * bulge;
    g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, ex, ey); g.quadraticCurveTo(mx + nx * w * .6, my + ny * w * .6, sx + nx * w, sy + ny * w);
  }
  g.fill(); g.restore();
}
/* shapes: {d, fill, h:[hatch specs], l:[ink lines], w: outline} : cut margin and shadow first, then colour, hatching, ink */
function card(g, shapes, seed = 1, edge = 4.5) {
  const r = rng(seed); shapes = shapes.map(s => ({ ...s, p: P(s.d) }));
  if (edge) {
    g.save(); g.strokeStyle = g.fillStyle = EDGE; g.lineWidth = edge; g.shadowColor = 'rgba(15,6,2,.55)';
    g.shadowBlur = 7 * SCALE; g.shadowOffsetX = 2.5 * SCALE; g.shadowOffsetY = 3.5 * SCALE;
    for (const s of shapes) if (!s.flat) { g.fill(s.p); g.stroke(s.p); } g.restore();
  }
  for (const s of shapes) {
    if (s.fill) { g.fillStyle = s.fill; g.fill(s.p); }
    if (s.lit) { g.save(); g.clip(s.p); g.fillStyle = s.lit[1]; g.globalAlpha = s.lit[2] || .35; g.fill(P(s.lit[0])); g.restore(); }
    for (const h of s.h || []) hatch(g, s.p, h, r);
    g.strokeStyle = s.inkc || INK;
    if (s.w !== 0) { g.lineWidth = s.w || 1.7; g.stroke(s.p); }
    for (const l of s.l || []) { g.lineWidth = s.lw || 1.25; g.stroke(P(l)); }
  }
}
const poly = pts => 'M' + pts.map(p => p.map(v => +v.toFixed(1)).join(',')).join('L') + 'Z';
const ell = (x, y, a, b = a) => `M${x - a},${y}A${a},${b} 0 1 0 ${x + a},${y}A${a},${b} 0 1 0 ${x - a},${y}Z`;
const rect = (x, y, w, h) => `M${x},${y}h${w}v${h}h${-w}Z`;

const SAM = {};                                   // Samson's cards: samson.js

/* ---------- the other figures: one pattern, different cards ---------- */
const FACE = 'M-12,12C-13,-6 -20,-14 -21,-30C-22,-52 -8,-62 6,-61C17,-60 22,-52 22,-44L22,-39L30,-27C29,-24 26,-23.5 23.5,-23.5L25.5,-20L23,-17.5L24.5,-14.5L22,-12C23,-5 18,0 11,-1C8,0 9,6 11,12Z';
const FL = ['M11,-38C14,-41 18,-40 20,-37C17,-35 13,-35 11,-38', 'M16,-38l1.5,1.6', 'M8,-44Q15,-49 21,-44', 'M23,-17.5L16,-16.5', 'M25,-25C23,-27 21,-25 22,-23.5', 'M-4,-36C-10,-39 -11,-30 -7,-27C-4,-25 -2,-28 -3,-31'];
const plume = (x, y, s, lean) => `M${x},${y}C${x - 6 * s},${y - 26 * s} ${x - 30 * s + lean},${y - 46 * s} ${x - 52 * s + lean},${y - 34 * s}C${x - 66 * s + lean},${y - 26 * s} ${x - 62 * s + lean},${y - 6 * s} ${x - 50 * s + lean},${y - 2 * s}C${x - 52 * s + lean},${y - 16 * s} ${x - 40 * s + lean},${y - 22 * s} ${x - 30 * s + lean},${y - 16 * s}C${x - 18 * s},${y - 12 * s} ${x - 10 * s},${y - 4 * s} ${x},${y}Z`;
const barbs = (x, y, s, lean) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = x - 8 * s - 44 * s * t + lean * t, b = y - 14 * s - 24 * s * Math.sin(t * 2.6); return `M${a},${b}q${-3 * s},${7 * s} ${-9 * s},${9 * s}`; });
function headSprite(kind, tint, seed) {
  return new Sprite(-96, -128, 150, 150, g => {
    const face = { d: FACE, fill: C.skin2, l: FL, h: [[-20, -34, -10, 10, 13, 4, 3, 1.5, -2]] }, s = [];
    if (kind === 'helm') s.push({ d: plume(2, -66, 1, 0), fill: tint, l: barbs(2, -66, 1, 0), lw: 1 }, face,
      { d: 'M-24,-30C-28,-58 -10,-74 8,-72C24,-70 29,-56 28,-46C12,-50 0,-46 -4,-38C-6,-30 -4,-22 -2,-14L-12,-8C-18,-14 -22,-22 -24,-30Z', fill: C.gold, h: [[-24, -36, -10, -10, 14, 2, 3, 1.5], [-22, -50, 6, -72, 6, 9, 4, 1.2]], l: ['M-22,-46C-8,-58 12,-60 28,-52', 'M4,-72C-2,-68 -14,-62 -20,-52'] },
      { d: 'M6,-10C12,-14 20,-16 24,-14C22,-8 24,0 14,6C8,4 4,-2 6,-10Z', fill: C.hair, w: 1.2 });
    if (kind === 'turban') s.push({ d: plume(12, -74, .62, 6), fill: C.linen, l: barbs(12, -74, .62, 6), lw: .9 }, face,
      { d: 'M-26,-38C-36,-54 -22,-78 2,-80C26,-80 36,-60 26,-46C14,-52 -10,-48 -26,-38Z', fill: tint, h: [[-28, -46, -8, -78, 14, 4, 3.6, 1.4]], l: ['M-26,-42C-14,-62 8,-72 28,-62', 'M-30,-52C-16,-70 4,-78 18,-76', 'M-20,-40C-4,-56 14,-60 28,-52'] }, { d: ell(14, -62, 4.5), fill: C.gold, w: 1.2 },
      { d: 'M-8,-22C0,-14 8,-14 14,-18C20,-20 25,-18 25,-14C27,0 22,14 12,22C4,18 -4,8 -6,-4Z', fill: '#5a4030', w: 1.2, l: ['M0,-10C6,0 8,8 11,18', 'M10,-12C15,-2 16,6 15,16', 'M18,-14C22,-6 21,2 19,10'] });
    if (kind === 'wreath') s.push(face, { d: 'M-22,-30C-26,-56 -8,-68 8,-65C18,-64 22,-58 23,-52C8,-54 -4,-46 -8,-34C-10,-26 -10,-18 -12,-10C-18,-14 -21,-22 -22,-30Z', fill: seed % 2 ? '#6b5138' : '#473024', l: ['M-14,-52C-8,-46 -14,-36 -18,-28', 'M0,-62C-4,-54 -8,-48 -10,-38', 'M12,-64C8,-58 4,-54 2,-50'] },
      ...[0, 1, 2, 3, 4, 5].map(i => { const a = -2.75 + i * .43, x = 2 + 25 * Math.cos(a), y = -44 + 22 * Math.sin(a); return { d: `M${x - 7},${y + 3}Q${x},${y - 8} ${x + 8},${y - 3}Q${x + 2},${y + 6} ${x - 7},${y + 3}Z`, fill: C.green, w: 1.1 }; }));
    if (kind === 'boy') s.push(face, { d: 'M-24,-20C-32,-44 -18,-70 6,-69C22,-69 28,-56 24,-46C18,-52 14,-46 8,-50C4,-42 -2,-44 -5,-38C-4,-28 -8,-22 -8,-14C-14,-8 -22,-12 -24,-20Z', fill: '#5b3a24', l: ['M-16,-24C-10,-30 -18,-36 -14,-44', 'M-6,-58C-12,-54 -8,-48 -12,-42', 'M8,-64C2,-60 6,-54 0,-50', 'M18,-62C14,-58 16,-54 12,-52'] });
    card(g, s, seed, 4);
  });
}
function bodySprite(tint, trim, seed, long) {
  const hem = long ? 92 : 58;
  return new Sprite(-80, -185, 160, 185 + hem + 20, g => card(g, [
    { d: `M-14,-166L14,-166C24,-160 44,-156 50,-142C48,-112 36,-84 30,-60L30,-10C38,14 44,${hem - 26} 50,${hem}C20,${hem + 8} -20,${hem + 8} -50,${hem}C-44,${hem - 26} -38,14 -30,-10L-30,-60C-36,-84 -48,-112 -50,-142C-44,-156 -24,-160 -14,-166Z`, fill: tint,
      lit: ['M-48,-150L-8,-160L-14,70L-52,70Z', '#fff0cf', .22], h: [[50, -140, 48, hem, -36, 8, 3.8, 1.9, 4], [6, 4, 14, hem, 12, 2, 5, 1.3], [-22, 4, -30, hem, 10, 2, 5, 1.2]],
      l: [`M-16,0C-20,24 -26,${hem - 20} -28,${hem}`, `M0,2L-2,${hem + 4}`, `M16,0C20,24 26,${hem - 20} 28,${hem}`, 'M-26,-150C-14,-120 10,-90 26,-60', 'M-6,-162C6,-130 20,-110 32,-92'] },
    { d: `M-50,${hem - 9}C-20,${hem - 1} 20,${hem - 1} 48,${hem - 9}L50,${hem}C20,${hem + 8} -20,${hem + 8} -50,${hem}Z`, fill: trim, w: 1.2 },
    { d: 'M-31,-22C-10,-15 10,-15 31,-22L31,-8C10,-1 -10,-1 -31,-8Z', fill: trim, w: 1.3, h: [[30, -20, 30, -8, -20, 2, 3, 1.2]] },
    { d: 'M-15,-168C-6,-158 6,-158 15,-168L20,-158C8,-146 -8,-146 -20,-158Z', fill: trim, w: 1.3 },
  ], seed));
}
const mk = (x, y, w, h, shapes, seed, e = 4) => new Sprite(x, y, w, h, g => card(g, shapes, seed, e));
const sleeve = (tint, seed) => mk(-28, -28, 56, 125, [
  { d: 'M-11,30L11,30L10,80L-10,80Z', fill: C.skin2, h: [[10, 30, 9, 80, -11, 3, 3.4, 1.4]] },
  { d: 'M-17,-12C-8,-20 9,-20 17,-11C23,8 21,28 19,46C6,52 -8,52 -20,45C-22,26 -23,6 -17,-12Z', fill: tint, h: [[20, -6, 18, 46, -19, 4, 3.4, 1.7]], l: ['M-6,-4C-8,16 -8,30 -6,46', 'M6,0C8,18 8,30 7,46'] }], seed);
const foreS = mk(-22, -20, 44, 128, [{ d: 'M-10,-8C-3,-12 5,-12 10,-7C13,14 10,36 8,64C13,72 13,88 8,96C2,100 -6,99 -9,93C-13,84 -12,72 -8,64C-12,40 -14,12 -10,-8Z', fill: C.skin2, h: [[11, 0, 8, 94, -10, 3, 3.4, 1.3]], l: ['M7,80L1,97', 'M2,78L-4,97'] }], 31);
const legS = mk(-24, -20, 48, 130, [{ d: 'M-14,-8L14,-8C16,30 13,70 10,98L-10,98C-16,70 -18,30 -14,-8Z', fill: '#b98d68', h: [[-15, 0, -10, 98, 14, 3, 3.6, 1.6]] }], 33);
const shoeS = tint => mk(-22, -48, 66, 72, [{ d: 'M-10,-40L10,-40L11,-8C18,0 32,4 34,14L-13,14C-17,4 -13,-20 -10,-40Z', fill: tint, h: [[-13, -36, -13, 12, 12, 2, 3.4, 1.5]], l: ['M-10,-30L10,-26', 'M-11,-18L11,-14'] }], 35);
const PDIM = { up: 78, fo: 70, th: 92, sh: 88, shx: 38, shy: -140, nk: -164, hipx: 13 };
const mkPerson = (tint, trim, head, hatTint, seed, long) => ({ body: bodySprite(tint, trim, seed, long), head: headSprite(head, hatTint, seed), upper: sleeve(tint, seed), fore: foreS, thigh: legS, shin: legS, foot: shoeS(trim) });
const BOY = mkPerson('#7d8f86', C.linen, 'boy', '', 41, false);
const ENVOY = mkPerson(C.blue, C.gold, 'helm', C.madder, 43, false);
const GUESTS = [mkPerson(C.madder, C.gold, 'helm', C.linen, 51), mkPerson(C.green, C.linen, 'turban', C.wine, 53), mkPerson(C.ochre, C.wine, 'wreath', '', 55),
  mkPerson(C.blue, C.gold, 'wreath', '', 56), mkPerson('#7a4a5a', C.gold, 'helm', C.green, 57), mkPerson(C.wine, C.linen, 'turban', C.ochre, 59)];
const GOBLET = mk(-20, -36, 40, 66, [{ d: 'M-12,-26C-12,-8 -8,0 -2,2L-3,14L-10,19L10,19L3,14L2,2C8,0 12,-8 12,-26Z', fill: C.gold, h: [[12, -24, 4, 16, -12, 3, 3, 1.4]], l: ['M-12,-22C-4,-19 4,-19 12,-22', 'M-3,8L3,8'] }], 61, 3);
const STAFF = mk(-20, -260, 40, 440, [{ d: 'M-3.5,-226L3.5,-226L3.5,170L-3.5,170Z', fill: C.wood }, { d: 'M0,-256C10,-244 10,-234 4,-224L-4,-224C-10,-234 -10,-244 0,-256Z', fill: C.gold, h: [[8, -250, 6, -226, -8, 2, 3, 1.3]] }, { d: rect(-6, -226, 12, 6), fill: C.gold }], 63, 3);

/* ---------- shadows thrown on the wall ---------- */
const LADY = 'M-7,4C-8,-6 -12,-12 -14,-20C-30,-16 -42,-30 -36,-46C-42,-62 -22,-80 0,-74C16,-72 22,-58 20,-47C21,-43 21,-40 20,-38L27.5,-28C26.5,-26 23,-25.5 22,-25.5L24.5,-21.5L21.5,-19.5L23,-16.5L20,-13.5C21,-8 17,-5 10,-6C7,-5 6,0 7,6Z';
const flat = (x, y, w, h, ds) => new Sprite(x, y, w, h, g => { g.fillStyle = '#000'; for (const d of ds) g.fill(P(d)); });
const SH = {
  ladyHead: flat(-60, -95, 110, 135, [LADY, 'M-20,-24C-34,-8 -18,4 -30,26C-14,16 -10,-4 -10,-18Z', 'M-8,-74C-16,-88 -6,-94 2,-90C10,-92 14,-80 8,-72Z']),
  gown: flat(-130, -310, 230, 320, ['M-7,-302C-14,-292 -30,-290 -33,-276C-35,-250 -20,-232 -17,-214C-44,-192 -74,-120 -116,0L62,0C48,-80 36,-160 15,-212C20,-228 31,-243 29,-258C25,-276 12,-286 8,-302Z', 'M-20,-216C-52,-206 -78,-170 -84,-120C-60,-150 -40,-180 -10,-206Z']),
  seated: flat(-120, -260, 270, 270, ['M-7,-240C-14,-230 -32,-228 -35,-212C-36,-186 -24,-168 -24,-146C-40,-128 -52,-90 -86,0L132,0C130,-40 122,-78 116,-106C108,-124 80,-128 40,-128C30,-134 18,-142 15,-150C20,-166 31,-180 29,-196C25,-214 12,-224 8,-240Z', 'M-70,-104L-30,-120L-20,0L-76,0Z']),
  sleeper: flat(70, -190, 390, 200, ['M124,-146C138,-160 164,-162 184,-150C222,-128 262,-92 292,-74C322,-92 352,-90 366,-66C384,-40 408,-22 436,-16C446,-12 446,0 438,0L262,0C250,-20 232,-50 206,-74C186,-92 160,-106 128,-118Z',
    'M134,-122C112,-116 90,-122 84,-138C80,-150 86,-160 94,-164L98,-178L106,-166C112,-170 117,-174 122,-167L138,-158L136,-128Z', 'M112,-130C134,-134 142,-120 140,-104C136,-86 148,-76 142,-54C140,-42 136,-34 131,-28C136,-52 128,-70 131,-90C131,-104 124,-112 112,-114Z',
    'M120,-130C148,-132 159,-116 155,-98C151,-82 165,-70 159,-44C157,-32 152,-24 146,-20C152,-44 143,-64 147,-84C149,-102 138,-112 122,-116Z', 'M130,-128C164,-126 177,-108 172,-92C168,-78 181,-66 175,-47C172,-37 168,-31 163,-28C167,-50 160,-64 163,-80C165,-98 150,-108 130,-112Z']),
  shears: flat(-150, -70, 230, 130, ['M-150,-26L-40,-22C-16,-26 -4,-18 2,-8C-4,8 -20,14 -44,12L-150,22Z', 'M-6,-14C4,-26 16,-22 14,-12L74,-20L16,-4C8,2 -4,0 -6,-14Z', 'M-6,6C4,18 16,14 14,4L70,14L16,-4C8,-8 -4,-6 -6,6Z']),
  arm: flat(-12, -12, 24, 90, ['M-9,-6C-4,-11 5,-11 9,-5C10,24 8,50 5,76L-5,76C-8,50 -11,24 -9,-6Z']),
  hand: flat(-16, -10, 34, 62, ['M-6,-6L6,-6C10,6 9,16 7,24L6,46L2,30L0,48L-3,30L-7,42L-7,22C-13,16 -14,10 -13,4L-7,8Z']),
  wing: new Sprite(-215, -190, 235, 250, g => { g.fillStyle = '#000'; const q = (x, y, an, L, w) => { g.save(); g.translate(x, y); g.rotate(an); g.beginPath(); g.moveTo(0, -w * .5); g.quadraticCurveTo(L * .6, -w * .75, L, 0); g.quadraticCurveTo(L * .6, w * .7, 0, w * .5); g.fill(); g.restore(); };
    g.beginPath(); g.moveTo(6, -14); g.quadraticCurveTo(-26, -62, -66, -78); g.quadraticCurveTo(-84, -78, -80, -56); g.quadraticCurveTo(-50, -10, 4, 16); g.fill();
    for (let i = 0; i < 9; i++) q(-68 + i * 1.5, -66 + i * 2.5, -1.75 - i * .19, 116 - i * 3, 15); for (let i = 0; i < 7; i++) q(-60 + i * 9, -46 + i * 8, -3.36 - i * .1, 92 - i * 7, 17); }),
  youth: flat(-60, -110, 130, 215, ['M-12,-28C-26,-22 -26,0 -19,24L-20,44C-26,58 -34,72 -46,86L-22,78L-10,96L8,78L30,88C26,66 20,52 16,40L17,16C22,-4 20,-22 10,-28Z',
    'M-8,-22C-9,-34 -14,-38 -16,-50C-28,-52 -26,-66 -18,-70C-18,-82 -4,-88 4,-82C14,-86 24,-78 21,-68C24,-64 20,-58 20,-56L26,-47L21,-45L23,-41L20,-39L21,-36L17,-32C12,-30 8,-32 8,-22Z']),
  leg: flat(-16, -14, 32, 100, ['M-13,-8L12,-8C14,24 9,56 6,82L-6,82C-10,56 -16,24 -13,-8Z']),
  foot: flat(-10, -10, 50, 26, ['M-7,-8L7,-6C16,-2 28,2 36,6L-4,8Z']),
  bow: new Sprite(-60, -115, 90, 230, g => { g.strokeStyle = '#000'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(P('M-46,-104C-52,-92 -34,-84 -20,-66C-2,-40 2,-20 0,0C2,20 -2,40 -20,66C-34,84 -52,92 -46,104')); g.lineWidth = 10; g.stroke(P('M0,-14L0,14')); }),
  arrowA: flat(-10, -12, 90, 24, ['M0,-1.6L78,-1.6L78,1.6L0,1.6Z', 'M-8,-8L12,-2L12,2L-8,8L-2,0Z']),
  arrowB: flat(-4, -12, 90, 24, ['M0,-1.6L70,-1.6L70,1.6L0,1.6Z', 'M64,-9L84,0L64,9L70,0Z']),
  thorns: new Sprite(-260, -190, 520, 200, g => { const r = rng(8); g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { let x = -240 + i * 19 + 8 * r(), y = 6, a = -1.57 + (r() - .5) * .7, w = 5; const h = 5 + r() * 6 | 0;
      for (let k = 0; k < h; k++) { const nx = x + Math.cos(a) * 17, ny = y + Math.sin(a) * 17; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        for (const s of [-1, 1]) { const b = a + s * (.9 + .4 * r()), q = 9 + 9 * r(); g.beginPath(); g.moveTo(nx - Math.cos(a) * 4, ny - Math.sin(a) * 4); g.lineTo(nx + Math.cos(b) * q, ny + Math.sin(b) * q); g.lineTo(nx + Math.cos(a) * 3, ny + Math.sin(a) * 3); g.fill(); }
        x = nx; y = ny; a += (r() - .5) * .6; w *= .86; } } }),
};

/* ---------- scenery ---------- */
function masonry(g, x, y, w, h, course, tones, seed, opt = {}) {
  const r = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = tones[0]; g.fillRect(x, y, w, h);
  let row = 0;
  for (let yy = y; yy < y + h; yy += course, row++) {
    let xx = x - (row % 2 ? course * .9 : 0) - r() * 12;
    while (xx < x + w) {
      const bw = course * (1.5 + r() * .8), j = () => (r() - .5) * 3, d = poly([[xx + 2 + j(), yy + 2 + j()], [xx + bw - 2 + j(), yy + 2 + j()], [xx + bw - 2 + j(), yy + course - 2 + j()], [xx + 2 + j(), yy + course - 2 + j()]]);
      const p = P(d); g.fillStyle = tones[1 + (r() * (tones.length - 1) | 0)]; g.fill(p);
      g.strokeStyle = 'rgba(255,240,205,.28)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xx + 5, yy + course - 6); g.lineTo(xx + 5, yy + 5); g.lineTo(xx + bw - 6, yy + 5); g.stroke();
      const dens = opt.dens || 1;
      hatch(g, p, [xx + bw, yy + 2, xx + bw, yy + course, -bw * (.2 + .5 * r() * dens), 2, 4.4, 1.3, 1], r, .5);
      hatch(g, p, [xx, yy + course - 2, xx + bw, yy + course - 2, 4, -course * (.12 + .3 * r() * dens), 5, 1.2], r, .45);
      if (r() < .16) { g.strokeStyle = INK; g.globalAlpha = .55; g.lineWidth = 1; let cx = xx + bw * r(), cy = yy; g.beginPath(); g.moveTo(cx, cy); for (let i = 0; i < 4; i++) g.lineTo(cx += (r() - .5) * 14, cy += course / 4.5); g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = INK; g.lineWidth = 1.4; g.globalAlpha = .8; g.stroke(p); g.globalAlpha = 1; xx += bw;
    }
  }
  g.restore();
}
const W2 = 950;
const SET = {};
SET.prisonWall = new Sprite(-W2, 60, 2 * W2, 660, g => {
  masonry(g, -W2, 60, 2 * W2, 660, 74, ['#4d463c', '#8f8674', '#99907c', '#857c6c', '#a09783'], 5, { dens: .8 });
  // a blind arch, springing from two half-pillars
  g.save(); g.lineWidth = 34; g.strokeStyle = '#7b7262'; const arch = P('M-420,720L-420,430C-420,60 470,60 470,430L470,720'); g.stroke(arch); g.lineWidth = 2; g.strokeStyle = INK;
  for (const o of [-17, 17]) g.stroke(P(`M${-420 + o},720L${-420 + o},430C${-420 + o},${60 + o * 1.4} ${470 - o},${60 + o * 1.4} ${470 - o},430L${470 - o},720`)); g.restore();
  // grated window with night air behind it
  const win = 'M-128,330L-128,232C-128,176 -32,176 -32,232L-32,330Z';
  g.save(); const q = g.createLinearGradient(0, 180, 0, 330); q.addColorStop(0, '#9fb6c4'); q.addColorStop(1, '#e8e6d2'); g.lineWidth = 26; g.strokeStyle = '#6f6757'; g.stroke(P(win)); g.fillStyle = q; g.fill(P(win)); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(P(win)); g.stroke(P('M-142,344L-142,230C-142,158 -18,158 -18,230L-18,344Z'));
  g.lineWidth = 6; for (const x of [-108, -80, -52]) { g.stroke(P(`M${x},180L${x},332`)); } for (const y of [236, 286]) g.stroke(P(`M-128,${y}L-32,${y}`)); g.restore();
  card(g, [{ d: rect(-152, 330, 144, 16), fill: '#a89e89', h: [[-150, 345, -10, 345, 3, -9, 5, 1.3]] }], 4, 0);
});
SET.vault = new Sprite(-W2, 40, 2 * W2, 330, g => {
  const d = `M${-W2},40H${W2}V370C700,360 560,210 0,206C-560,210 -700,360 ${-W2},370Z`; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16 * SCALE; g.fillStyle = '#5d5548'; g.fill(P(d)); g.restore();
  g.save(); g.clip(P(d)); const r = rng(3); for (let i = -36; i <= 36; i++) { const a = i * .052, x = Math.sin(a) * 760, y = 206 + (1 - Math.cos(a)) * 300; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.35, y - 190); g.stroke(); hatch(g, null, [x, y, x * 1.12, y - 70, 24, 3, 5, 1.6], r, .7); } g.lineWidth = 2; g.stroke(P(`M${W2},300C700,290 560,140 0,136C-560,140 -700,290 ${-W2},300`)); g.restore(); g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(P(`M${W2},370C700,360 560,210 0,206C-560,210 -700,360 ${-W2},370`));
});
function floorSprite(base, line, tiles) {
  return new Sprite(-W2, 690, 2 * W2, 185, g => {
    const q = g.createLinearGradient(0, 690, 0, 870); q.addColorStop(0, base[0]); q.addColorStop(1, base[1]); g.fillStyle = q; g.fillRect(-W2, 690, 2 * W2, 185);
    const r = rng(12), ys = [690, 706, 726, 751, 783, 822, 868], X = (k, y) => k * (62 + (y - 690) * .19);
    for (let j = 0; j < 6; j++) for (let k = -17; k < 17; k++) { const o = tiles ? 0 : j % 2 * .5, p = P(poly([[X(k + o, ys[j]), ys[j]], [X(k + 1 + o, ys[j]), ys[j]], [X(k + 1 + o, ys[j + 1]), ys[j + 1]], [X(k + o, ys[j + 1]), ys[j + 1]]]));
      g.fillStyle = tiles ? ((j + k) & 1 ? tiles[0] : tiles[1]) : `rgba(${r() < .5 ? '20,10,5' : '255,235,200'},${r() * .16})`; g.fill(p); hatch(g, p, [X(k + o, ys[j + 1]), ys[j + 1], X(k + 1 + o, ys[j + 1]), ys[j + 1], 6, -(ys[j + 1] - ys[j]) * (.3 + r() * .4), 6, 1.2], r, .4); g.strokeStyle = line; g.lineWidth = 1.3; g.stroke(p); }
  });
}
SET.prisonFloor = floorSprite(['#6d6353', '#8f836d'], 'rgba(43,26,18,.75)');
SET.feastFloor = floorSprite(['#8d6a48', '#b98f60'], 'rgba(43,26,18,.7)', ['#a3603f', '#d9c397']);
/* wings stand at the left side; the right one is the same card turned over. Inner edge at x = 0 */
SET.prisonWing = new Sprite(-420, 40, 450, 830, g => {
  g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 18 * SCALE; g.shadowOffsetX = 5 * SCALE; const d = 'M-420,40H-6L-20,150L-4,190L-26,232L-26,700L-2,724L0,862H-420Z'; g.fillStyle = '#6f6656'; g.fill(P(d)); g.restore();
  g.save(); g.clip(P(d)); masonry(g, -420, 40, 420, 830, 78, ['#3f382f', '#7d7463', '#877d6b', '#716857'], 15, { dens: 1.4 }); hatch(g, null, [-28, 190, -28, 860, -70, 14, 5, 2.2, 3], rng(2), .7); g.restore(); g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(P('M-6,40L-20,150L-4,190L-26,232L-26,700L-2,724L0,862'));
  card(g, [{ d: 'M-420,186H2L-8,214H-420Z', fill: '#8d8370', h: [[-420, 212, 0, 212, 5, -14, 6, 1.6]] }, { d: 'M-420,706H0L4,734H-420Z', fill: '#8d8370', h: [[-420, 732, 0, 732, 5, -14, 6, 1.6]] }], 6, 3);
});
SET.lamp = mk(-44, -300, 88, 360, [{ d: 'M-1.5,-300H1.5V-26H-1.5Z', fill: INK, w: .8 }, { d: 'M-26,-4C-20,14 -8,20 0,20C8,20 20,14 26,-4C34,-8 36,-14 34,-16L14,-10L-14,-10L-34,-16C-36,-14 -34,-8 -26,-4Z', fill: C.bronze, h: [[26, -4, 6, 18, -16, 3, 3, 1.6]], l: ['M-24,-8L0,-30L24,-8'] }], 25, 3);
SET.mill = new Sprite(-160, -300, 320, 330, g => card(g, [
  { d: 'M-128,-52C-128,-72 128,-72 128,-52L122,4C80,26 -80,26 -122,4Z', fill: '#8b8170', lit: ['M-130,-70H-50L-60,30H-130Z', '#d8cbae', .4], h: [[126, -50, 120, 10, -90, 6, 4, 2.2, 6], [-124, -50, -120, 6, 30, 5, 5, 1.4]], l: ['M-127,-46C-80,-26 80,-26 127,-46', 'M-70,-34L-66,18', 'M-8,-30L-8,22', 'M62,-34L58,18', 'M-126,-24C-80,-4 80,-4 124,-24'] },
  { d: 'M-34,-150L34,-150L72,-52C40,-40 -40,-40 -72,-52Z', fill: '#6f6657', h: [[60, -90, 74, -50, -40, 6, 4, 1.8]] },
  { d: 'M-84,-262C-60,-276 60,-276 84,-262C80,-226 52,-196 46,-168C52,-140 82,-108 88,-74C50,-56 -50,-56 -88,-74C-82,-108 -52,-140 -46,-168C-52,-196 -80,-226 -84,-262Z', fill: '#9a907d', lit: ['M-84,-262H-30C-34,-200 -20,-170 -24,-160C-30,-120 -50,-90 -50,-60H-90C-60,-140 -50,-180 -84,-262Z', '#ded2b6', .45],
    h: [[84, -260, 47, -170, -58, 8, 4, 2.2, 6], [47, -166, 88, -76, -62, 8, 4, 2.2, 6], [-84, -258, -48, -172, 18, 4, 5, 1.3], [-50, -160, -86, -78, 18, 4, 5, 1.3]] },
  { d: ell(0, -262, 84, 15), fill: '#4b4338', h: [[-80, -262, 80, -262, 4, 10, 5, 1.6]] },
  { d: 'M-49,-184C-20,-176 20,-176 49,-184L49,-154C20,-146 -20,-146 -49,-154Z', fill: C.bronze, h: [[49, -182, 49, -156, -40, 3, 3.6, 1.7]], l: ['M-49,-176C-20,-168 20,-168 49,-176', 'M-49,-162C-20,-154 20,-154 49,-162'] },
], 27));

SET.cuff = mk(-34, -34, 68, 68, [{ d: 'M-8,-22C-26,-18 -28,14 -8,22C10,28 26,12 24,-6L15,-4C16,8 6,16 -4,13C-16,8 -14,-10 -4,-13Z', fill: C.bronze, h: [[24, -4, 0, 24, -10, -6, 3, 1.5]], l: ['M-18,-10L-10,-6'] }, { d: 'M14,-14L28,-12L26,0L12,-3Z', fill: '#b98d4c' }], 29, 3);

/* the house of the feast */
function fluted(g, x0, x1, y0, y1, w0, w1, tint) {   // a length of a pillar, drawn about x=0
  const d = `M${-w0},${y0}L${w0},${y0}L${w1},${y1}L${-w1},${y1}Z`; card(g, [{ d, fill: tint, lit: [`M${-w0},${y0}h${w0 * .7}L${-w1 * .3},${y1}H${-w1}Z`, '#fff2d0', .4], h: [[w0, y0, w1, y1, -w0 * .95, 3, 4, 2, 3]], l: [-.62, -.25, .15, .5, .78].map(k => `M${w0 * k},${y0 + 3}L${w1 * k},${y1 - 3}`) }], y0 | 0, 3);
}
const DRUMS = 6, PIL = { top: 336, bot: 748, w: 31, w2: 37 };
SET.drums = Array.from({ length: DRUMS }, (_, i) => { const h = (PIL.bot - PIL.top) / DRUMS, a = PIL.w + (PIL.w2 - PIL.w) * i / DRUMS, b = PIL.w + (PIL.w2 - PIL.w) * (i + 1) / DRUMS; return new Sprite(-46, -h / 2 - 8, 92, h + 16, g => fluted(g, 0, 0, -h / 2 - .5, h / 2 + .5, a, b, '#c9a36c')); });
SET.capital = mk(-66, -40, 132, 60, [{ d: 'M-32,14C-36,-4 -44,-14 -56,-18L-58,-32H58L56,-18C44,-14 36,-4 32,14Z', fill: C.gold, h: [[54, -30, 32, 12, -34, 3, 3.6, 1.8], [-30, 12, 30, 12, 2, -12, 6, 1.4]], l: ['M-56,-20H56', 'M-46,-16c-8,2 -8,12 0,12c5,0 5,-7 0,-7', 'M46,-16c8,2 8,12 0,12c-5,0 -5,-7 0,-7', 'M-14,12C-18,-2 -14,-12 0,-16C14,-12 18,-2 14,12'] }], 71, 3);
SET.pbase = mk(-66, -20, 132, 60, [{ d: 'M-40,-14H40C46,-8 46,0 42,4H54V30H-54V4H-42C-46,0 -46,-8 -40,-14Z', fill: '#b08d5c', h: [[52, -10, 52, 30, -50, 3, 3.6, 1.8]], l: ['M-54,4H54', 'M-44,-4H44'] }], 73, 3);
SET.feastWall = new Sprite(-W2, 60, 2 * W2, 660, g => {
  const q = g.createLinearGradient(0, 60, 0, 720); q.addColorStop(0, '#8a5a3c'); q.addColorStop(1, '#b98450'); g.fillStyle = q; g.fillRect(-W2, 60, 2 * W2, 660); const r = rng(31);
  for (let i = -5; i <= 5; i++) { if (!i) continue; const x = i * 168; // arches with evening sky
    const a = `M${x - 52},640V400C${x - 52},326 ${x + 52},326 ${x + 52},400V640Z`, sky = g.createLinearGradient(0, 340, 0, 640); sky.addColorStop(0, '#3f5068'); sky.addColorStop(.7, '#c98a58'); sky.addColorStop(1, '#e2b577'); g.fillStyle = sky; g.fill(P(a)); g.lineWidth = 14; g.strokeStyle = '#d2ad74'; g.stroke(P(a)); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(P(a)); g.stroke(P(`M${x - 60},640V398C${x - 60},316 ${x + 60},316 ${x + 60},398V640Z`)); hatch(g, P(a), [x - 50, 360, x - 50, 640, 22, 4, 6, 1.6], r, .5);
    card(g, [{ d: `M${x + 72},330H${x + 96}V640H${x + 72}Z`, fill: '#c39a63', h: [[x + 96, 330, x + 96, 640, -16, 2, 5, 1.5]] }, { d: rect(x + 66, 316, 36, 16), fill: C.gold }], 3, 0); }
  card(g, [{ d: rect(-W2, 640, 2 * W2, 80), fill: '#8c5f3c', h: [[-W2, 718, W2, 718, 4, -34, 8, 1.6]], l: [`M${-W2},656H${W2}`] }, { d: rect(-W2, 286, 2 * W2, 26), fill: '#d2ad74', h: [[-W2, 311, W2, 311, 4, -13, 7, 1.3]] }], 5, 0);
  // the niche of the idol
  const n = 'M-86,664V408C-86,300 86,300 86,408V664Z'; g.fillStyle = '#4a2a20'; g.fill(P(n)); hatch(g, P(n), [-86, 330, -86, 664, 70, 8, 5, 2], r, .8); g.lineWidth = 16; g.strokeStyle = C.gold; g.stroke(P(n)); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(P(n)); g.stroke(P('M-95,664V406C-95,288 95,288 95,406V664Z'));
});
SET.dagon = mk(-80, -270, 160, 290, [
  { d: 'M-50,4H50V-22H-50Z', fill: '#8e8474', h: [[48, -20, 48, 4, -50, 2, 4, 1.6]] },
  { d: 'M-24,-118C-32,-96 -34,-70 -20,-50C-6,-32 22,-30 30,-44C38,-58 26,-68 18,-60C22,-70 40,-74 46,-56C52,-34 30,-18 4,-18C-34,-18 -52,-50 -48,-84C-46,-100 -34,-112 -24,-118Z', fill: C.green, h: [[-46, -90, -10, -22, 24, 3, 4, 1.8]] },
  { d: 'M36,-58C52,-66 64,-84 60,-98C52,-90 44,-90 38,-96C36,-84 30,-72 28,-62Z', fill: C.green, l: ['M36,-62L54,-88', 'M34,-64L42,-86'] },
  { d: 'M-26,-120C-34,-96 -36,-78 -26,-60C0,-52 20,-60 26,-78C30,-94 28,-108 24,-120Z', fill: C.green, l: ['M-28,-104q7,8 14,0q7,8 14,0q7,8 14,0q7,8 12,0', 'M-31,-88q7,8 14,0q7,8 14,0q7,8 14,0q7,8 14,0', 'M-28,-72q7,8 14,0q7,8 14,0q7,8 14,0q5,6 9,0'], h: [[28, -116, 20, -64, -18, 3, 4, 1.6]] },
  { d: 'M-26,-116C-28,-138 -40,-156 -38,-174C-28,-184 -12,-184 0,-184C12,-184 28,-184 38,-174C40,-156 28,-138 26,-116C10,-110 -10,-110 -26,-116Z', fill: '#a99c74', h: [[38, -170, 26, -118, -28, 5, 3.6, 1.8]], l: ['M0,-178V-128', 'M-28,-152C-16,-144 -6,-146 0,-150C6,-146 16,-144 28,-152'] },
  { d: 'M-38,-174C-50,-160 -56,-140 -50,-122L-40,-124C-42,-138 -36,-150 -28,-160Z', fill: '#a99c74' }, { d: 'M36,-176C50,-184 58,-204 60,-222L50,-226C46,-208 38,-196 28,-188Z', fill: '#a99c74' }, { d: 'M53,-258L57,-258L61,-140L57,-140Z', fill: C.gold, w: 1 }, { d: 'M55,-268L66,-248L58,-250L58,-240H52L52,-250L44,-248Z', fill: C.gold, w: 1.2 },
  { d: 'M-16,-186C-24,-206 -20,-228 0,-230C20,-228 24,-206 16,-186C20,-172 10,-156 0,-152C-10,-156 -20,-172 -16,-186Z', fill: '#a99c74', l: ['M-10,-206h7M4,-206h7', 'M0,-206L-2,-195L3,-195', 'M-10,-188C-4,-192 4,-192 10,-188', 'M-8,-184C-6,-172 -4,-166 0,-156', 'M8,-184C6,-172 4,-166 2,-158', 'M0,-186V-160'], h: [[18, -210, 10, -160, -10, 3, 3, 1.5]] },
  { d: 'M-20,-224L-24,-244L-10,-234L0,-250L10,-234L24,-244L20,-224C8,-230 -8,-230 -20,-224Z', fill: C.gold }], 75, 4);
/* the gallery on the two pillars, in four lengths that can fall apart */
const GAL = { x: -452, y: 296, w: 226, h: 40 };
SET.gallery = [0, 1, 2, 3].map(i => new Sprite(-GAL.w / 2 - 12, -110, GAL.w + 24, 172, g => {
  const r = rng(80 + i), hw = GAL.w / 2;
  for (let k = 0; k < 4; k++) { const G = GUESTS[(i * 2 + k * 5 + 1) % 6], x = -hw + 28 + k * 56 + (r() - .5) * 8, y = -34 + r() * 10, f = (i < 2 ? 1 : -1); g.save(); g.translate(x, y); g.scale(.5 * f, .5); g.save(); g.translate(0, 162); G.body.paint(g); g.restore(); g.rotate(.18); G.head.paint(g); g.restore(); }
  const sw = `M${-hw},-4H${hw}`; card(g, [{ d: rect(-hw, -8, GAL.w, 12), fill: '#d9b778', h: [[-hw, 4, hw, 4, 3, -8, 6, 1.2]] }, ...Array.from({ length: 9 }, (_, k) => { const x = -hw + 12.5 + k * 25; return { d: `M${x - 4},4C${x - 9},12 ${x - 9},20 ${x - 3},26H${x + 3}C${x + 9},20 ${x + 9},12 ${x + 4},4Z`, fill: '#c9a36c', w: 1.2 }; }),
    { d: rect(-hw, 26, GAL.w, 34), fill: '#c2935a', h: [[-hw, 59, hw, 59, 4, -16, 6, 1.5]], l: [`M${-hw},36H${hw}`, `M${-hw},52H${hw}`, sw] }], 82 + i, 2.5);
  g.strokeStyle = C.green; g.lineWidth = 9; g.stroke(P(`M${-hw + 4},38Q${-hw / 2},74 0,38Q${hw / 2},74 ${hw - 4},38`)); g.strokeStyle = '#2f4a3e'; g.lineWidth = 1.2; for (let k = 0; k < 40; k++) { const u = k / 40, x = -hw + 4 + (GAL.w - 8) * u, y = 38 + 18 * Math.abs(Math.sin(u * 2 * Math.PI)); g.stroke(P(`M${x - 3},${y - 4}l6,8M${x + 3},${y - 4}l-5,8`)); }
}));
function drape(g, x, y, w, h, n, col, seed, hem = 0) {
  const r = rng(seed), f = w / n; for (let i = 0; i < n; i++) { const a = x + i * f, q = g.createLinearGradient(a, 0, a + f, 0); q.addColorStop(0, col[0]); q.addColorStop(.35, col[1]); q.addColorStop(.6, col[2]); q.addColorStop(1, col[0]); g.fillStyle = q; g.beginPath(); g.moveTo(a, y); g.lineTo(a + f + 1, y); g.lineTo(a + f + 1, y + h); g.quadraticCurveTo(a + f / 2, y + h + hem, a, y + h); g.fill();
    hatch(g, null, [a, y, a, y + h, f * .32, 3, 6, 1.7, 2], r, .5); hatch(g, null, [a + f, y, a + f, y + h, -f * .22, 3, 7, 1.3, -2], r, .4); }
}
SET.feastWing = new Sprite(-420, 40, 460, 830, g => {
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18 * SCALE; g.shadowOffsetX = 5 * SCALE; g.fillStyle = '#a77646'; g.fill(P('M-420,40H0V862H-420Z')); g.restore();
  g.save(); g.translate(-54, 0); fluted(g, 0, 0, 250, 780, 48, 54, '#bf8f58'); g.save(); g.scale(1.25, 1.25); g.translate(0, 180); SET.capital.paint(g); g.restore(); g.save(); g.translate(0, 800); g.scale(1.15, 1.6); SET.pbase.paint(g); g.restore(); g.restore();
  hatch(g, null, [-112, 40, -112, 862, -80, 10, 6, 2, 3], rng(5), .5);
  g.save(); const cl = P('M-420,40H20C22,120 10,210 -40,280C-80,340 -104,420 -112,560L-120,700H-420Z'); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12 * SCALE; g.fillStyle = C.wine; g.fill(cl); g.clip(cl); g.shadowColor = 'transparent'; drape(g, -420, 40, 440, 670, 9, ['#571a18', '#a03c2c', '#8a2e24'], 6); g.restore(); g.strokeStyle = C.gold; g.lineWidth = 7; const e = P('M20,40C22,120 10,210 -40,280C-80,340 -104,420 -112,560L-120,700'); g.stroke(e); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(e);
});
SET.table = new Sprite(-150, -150, 300, 170, g => {
  card(g, [{ d: 'M-136,-92C-60,-104 60,-104 136,-92L142,-84C142,-50 138,-20 140,6C100,14 -100,14 -140,6C-138,-20 -142,-50 -142,-84Z', fill: '#e0d2ae', h: [[140, -80, 138, 8, -60, 8, 4.4, 1.9, 5], [-120, -70, -124, 8, 18, 3, 6, 1.3], [-40, -74, -44, 10, 22, 3, 6, 1.3], [40, -74, 36, 10, 22, 3, 6, 1.3]], l: ['M-142,-84C-60,-72 60,-72 142,-84', 'M-100,-76Q-90,-30 -104,8', 'M-54,-74Q-40,-30 -58,11', 'M-6,-73Q6,-30 -8,12', 'M46,-74Q58,-30 40,11', 'M98,-77Q110,-30 92,9'] },
    { d: 'M-142,-6C-100,2 100,2 140,-6L140,6C100,14 -100,14 -140,6Z', fill: C.madder, w: 1.2 }], 91, 4);
  card(g, [{ d: 'M-104,-98C-104,-88 -44,-88 -44,-98C-54,-94 -94,-94 -104,-98Z', fill: C.gold }, { d: ell(-88, -104, 9), fill: C.madder }, { d: ell(-72, -106, 10), fill: C.ochre }, { d: ell(-57, -103, 8), fill: C.green }, { d: 'M12,-92C2,-108 6,-122 16,-126L14,-140H28L26,-126C36,-122 40,-108 30,-92Z', fill: '#8b6a3a', h: [[34, -122, 30, -94, -16, 3, 3, 1.5]] }, { d: 'M66,-94C64,-108 82,-116 96,-112C112,-110 116,-100 110,-92C96,-88 78,-88 66,-94Z', fill: '#a8693a', h: [[110, -106, 104, -90, -22, 4, 3.4, 1.5]] }], 93, 2.5);
});
/* rubble: blocks, drums, torn drapery */
SET.rubble = new Sprite(-620, -260, 1240, 330, g => {
  const r = rng(77), T = ['#a98a5e', '#8f7a5a', '#c2a06c', '#7c5a40', '#9a907d'], list = [];
  for (let i = 0; i < 95; i++) { const u = r() * 2 - 1, x = u * 560, top = -215 * Math.pow(1 - u * u, 1.4) - 10, y = top * r() + 22; list.push([x, y, 26 + r() * 48, r()]); }
  list.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k], i) => { const n = 4 + (r() * 3 | 0), a0 = r() * 6, pts = Array.from({ length: n }, (_, j) => { const a = a0 + j / n * 6.283 + (r() - .5) * .5, q = s * (.75 + r() * .35); return [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * .8]; });
    card(g, [{ d: poly(pts), fill: k < .1 ? C.wine : T[i % 5], h: [[x + s * 1.2, y - s, x + s * 1.2, y + s, -s * 1.5, 6, 4.4, 2, 3], [x - s, y + s * .8, x + s, y + s * .8, 4, -s * .6, 6, 1.4]] }], i, 3); });
  for (const [x, y, a] of [[-250, -30, 1.2], [190, -52, -1.0], [20, 8, 1.72]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(1.1, 1.1); SET.drums[4].paint(g); g.restore(); }
});
const PUFF = new Sprite(-100, -100, 200, 200, g => { const q = g.createRadialGradient(0, 0, 4, 0, 0, 98); q.addColorStop(0, 'rgba(206,184,148,.62)'); q.addColorStop(.5, 'rgba(180,156,122,.34)'); q.addColorStop(1, 'rgba(160,136,104,0)'); g.fillStyle = q; g.fillRect(-100, -100, 200, 200); });
/* a bank of dust, painted once; the fall draws a few of them in layers instead of many single clouds */
const BANKS = [[205, 184, 150], [150, 126, 98]].map((col, n) => new Sprite(-800, -330, 1600, 400, g => { const r = rng(90 + n); for (let i = 0; i < 90; i++) { const u = r() * 2 - 1, x = u * 700, h = r() * r(), y = 10 - h * 250 * (1 - Math.abs(u) * .4), q = 60 + r() * 70, f = g.createRadialGradient(x, y, 2, x, y, q), a = .34 * (1 - h * .75); f.addColorStop(0, `rgba(${col},${a})`); f.addColorStop(.55, `rgba(${col},${a * .45})`); f.addColorStop(1, `rgba(${col},0)`); g.fillStyle = f; g.fillRect(x - q, y - q, 2 * q, 2 * q); } }));
const TITLE_HE = 'מעשה שמשון';
/* front curtain and proscenium depend on the width of the view */
function curtainSprite(hw) {
  return new Sprite(-hw, 0, 2 * hw, 900, g => {
    drape(g, -hw, 0, 2 * hw, 858, Math.round(hw / 34), ['#4a1615', '#8f3226', '#76261e'], 14, 10); const y = 812;
    g.fillStyle = C.gold; g.fillRect(-hw, y, 2 * hw, 14); g.fillStyle = INK; g.fillRect(-hw, y, 2 * hw, 1.5); g.fillRect(-hw, y + 13, 2 * hw, 1.5); g.strokeStyle = '#d9ad58'; g.lineWidth = 2.4; for (let x = -hw + 4; x < hw; x += 6) g.stroke(P(`M${x},${y + 15}v30`));
  });
}
function prosceniumSprite(hw, pw) {
  return new Sprite(-hw, 0, 2 * hw, 1000, g => {
    const wood = '#3f5a55', wood2 = '#2c423f', gold = '#c4983f', r = rng(9), ih = hw - pw;
    const frame = P(`M${-hw},0H${hw}V1000H${-hw}Z M${-ih},862V236C${-ih},150 ${-ih + 90},118 ${-ih + 190},112H${ih - 190}C${ih - 90},118 ${ih},150 ${ih},236V862Z`);
    // swag behind the frame
    const n = Math.max(3, Math.round(ih / 170)) * 2 - 1, sw = 2 * ih / n;
    for (let i = 0; i < n; i++) { const x = -ih + i * sw, d = `M${x - 14},90H${x + sw + 14}V150Q${x + sw / 2},${232} ${x - 14},150Z`; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12 * SCALE; g.shadowOffsetY = 5 * SCALE; const q = g.createLinearGradient(0, 100, 0, 195); q.addColorStop(0, '#5a1b19'); q.addColorStop(.6, '#9b392a'); q.addColorStop(1, '#6c2420'); g.fillStyle = q; g.fill(P(d)); g.restore(); g.save(); g.clip(P(d)); g.strokeStyle = INK; for (let k = 0; k < 7; k++) { g.lineWidth = 1 + k % 2; g.globalAlpha = .65; g.stroke(P(`M${x},${70 + k * 13}Q${x + sw / 2},${120 + k * 19} ${x + sw},${70 + k * 13}`)); } g.restore(); g.strokeStyle = gold; g.lineWidth = 6; g.stroke(P(`M${x - 14},150Q${x + sw / 2},232 ${x + sw + 14},150`)); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(P(`M${x - 14},153Q${x + sw / 2},236 ${x + sw + 14},153`)); }
    g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 20 * SCALE; g.fillStyle = wood; g.fill(frame, 'evenodd'); g.restore();
    g.save(); g.clip(frame, 'evenodd'); const mar = g.createLinearGradient(0, 0, 0, 1000); mar.addColorStop(0, 'rgba(0,0,0,.45)'); mar.addColorStop(.5, 'rgba(0,0,0,.1)'); mar.addColorStop(.86, 'rgba(255,190,90,.22)'); mar.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = mar; g.fillRect(-hw, 0, 2 * hw, 1000); g.restore();
    g.strokeStyle = gold; g.lineWidth = 9; const inner = P(`M${-ih},862V236C${-ih},150 ${-ih + 90},118 ${-ih + 190},112H${ih - 190}C${ih - 90},118 ${ih},150 ${ih},236V862`); g.stroke(inner); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke(inner);
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); const x0 = ih + 12, x1 = hw - 10, w = x1 - x0; // panels of the pilasters
      if (w > 20) { card(g, [{ d: rect(x0, 262, w, 520), fill: wood2, inkc: gold, w: 2.4 }], 2, 0); hatch(g, null, [x1, 262, x1, 782, -w * .5, 6, 5, 1.8, 2], r, .55); const cx = (x0 + x1) / 2, a = Math.min(1, w / 84); g.strokeStyle = gold; g.lineWidth = 2.6 * a + .6; for (let y = 300; y < 750; y += 74) { g.stroke(P(`M${cx},${y}c${26 * a},8 ${30 * a},30 ${10 * a},36c${-14 * a},2 ${-14 * a},-16 ${-2 * a},-16M${cx},${y}c${-26 * a},8 ${-30 * a},30 ${-10 * a},36c${14 * a},2 ${14 * a},-16 ${2 * a},-16M${cx},${y - 12}V${y + 60}`)); }
        card(g, [{ d: rect(ih + 4, 228, hw - ih - 4, 24), fill: gold, h: [[ih, 250, hw, 250, 3, -12, 5, 1.3]] }, { d: rect(ih + 4, 796, hw - ih - 4, 26), fill: gold, h: [[ih, 820, hw, 820, 3, -12, 5, 1.3]] }], 4, 0); } g.restore(); }
    // apron
    card(g, [{ d: rect(-hw, 862, 2 * hw, 26), fill: '#8a6237', h: [[-hw, 886, hw, 886, 4, -12, 7, 1.4]] }, { d: rect(-hw, 888, 2 * hw, 112), fill: wood2 }], 5, 0);
    const pn = Math.round(hw / 160) * 2 + 1, q = 2 * hw / pn; for (let i = 0; i < pn; i++) { const x = -hw + i * q; card(g, [{ d: rect(x + 14, 908, q - 28, 74), fill: wood, inkc: gold, w: 2.2, h: [[x + 14, 980, x + q - 14, 980, 4, -26, 7, 1.5]] }], i, 0); const c = x + q / 2; g.strokeStyle = gold; g.lineWidth = 2; g.stroke(P(`M${c},930c30,-10 50,6 40,22c-8,10 -22,2 -14,-6M${c},930c-30,-10 -50,6 -40,22c8,10 22,2 14,-6M${c},926v34`)); }
    // cartouche
    const cw = Math.min(210, hw * .36); card(g, [{ d: `M${-cw},58C${-cw - 26},40 ${-cw - 20},14 ${-cw + 16},16C${-cw / 2},4 ${cw / 2},4 ${cw - 16},16C${cw + 20},14 ${cw + 26},40 ${cw},58C${cw + 26},76 ${cw + 20},104 ${cw - 16},100C${cw / 2},122 ${-cw / 2},122 ${-cw + 16},100C${-cw - 20},104 ${-cw - 26},76 ${-cw},58Z`, fill: gold }, { d: ell(0, 59, cw * .86, 38), fill: '#efe2c2' }], 6, 3);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = `600 ${Math.min(50, cw * .27)}px "Stage Hebrew", "Times New Roman", serif`; g.fillText(TITLE_HE, 0, 62);
    // shells of the footlights
    const m = Math.round(ih / 78); for (let i = -m; i <= m; i++) { const x = i * (ih - 36) / m; card(g, [{ d: `M${x - 20},884C${x - 26},862 ${x - 12},846 ${x},846C${x + 12},846 ${x + 26},862 ${x + 20},884Z`, fill: '#b98a3c', l: [-.6, -.3, 0, .3, .6].map(k => `M${x + k * 8},884L${x + k * 26},${850 + Math.abs(k) * 12}`) }], 8, 2); }
  });
}
/* the glow of the footlights, painted once for a width of view */
function glowSprite(ih) { return new Sprite(-ih - 60, 780, 2 * ih + 120, 132, g => { g.globalCompositeOperation = 'lighter'; const m = Math.round(ih / 78); for (let i = -m; i <= m; i++) { const x = i * (ih - 36) / m; g.save(); g.translate(x, 846); g.scale(74, 60); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,176,84,.55)'); q.addColorStop(.35, 'rgba(255,176,84,.34)'); q.addColorStop(.7, 'rgba(255,176,84,.11)'); q.addColorStop(1, 'rgba(255,176,84,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }); }
/* a beam of light, painted once with full strength */
const beamSprite = (x0, y0, w0, x1, y1, w1, col) => { const L = Math.min(x0 - w0, x1 - w1), Rr = Math.max(x0 + w0, x1 + w1); return new Sprite(L - 2, y0, Rr - L + 4, y1 - y0, g => { for (let i = 0; i < 14; i++) { const k = 1 - i * .058, q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, `rgba(${col},.11)`); q.addColorStop(1, `rgba(${col},.055)`); g.fillStyle = q; g.beginPath(); g.moveTo(x0 - w0 * k, y0); g.lineTo(x0 + w0 * k, y0); g.lineTo(x1 + w1 * k, y1); g.lineTo(x1 - w1 * k, y1); g.fill(); } }); };
const BEAM = { cell: beamSprite(-80, 250, 34, -235, 840, 190, '214,224,240'), cellAir: beamSprite(-80, 250, 30, -235, 830, 170, '170,200,235'), moon: beamSprite(120, 120, 30, 10, 830, 230, '205,222,255'), moonAir: beamSprite(120, 120, 26, 10, 820, 210, '170,195,235') };
