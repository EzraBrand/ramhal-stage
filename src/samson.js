/* Samson, drawn as one body. The outline of each limb is computed from the angles of its joints, so that the contour
   runs through the shoulder, the elbow and the knee; the hatching follows the round of the limb. A pose gives the places
   of the wrists and the ankles; everything between them is computed. */
const SK = { skin: '#d3a279', light: 'rgba(255,226,182,.34)', dark: 'rgba(120,58,28,.24)', deep: 'rgba(70,28,12,.36)' };
const BODY = { up: 86, fo: 82, th: 106, sh: 102 };
const prof = pts => s => { let i = 1; while (i < pts.length - 1 && s > pts[i][0]) i++; const [a, x, y] = pts[i - 1], [b, X, Y] = pts[i], k = ease((s - a) / (b - a)); return [x + (X - x) * k, y + (Y - y) * k]; };
/* half-widths along a limb: at the front (biceps, shin side), at the back (triceps, calf) */
const ARMW = prof([[0, 24, 27], [.22, 26, 28], [.42, 22, 23], [.62, 25, 21], [.86, 18, 17], [1, 17, 17], [1.2, 22, 19], [1.4, 20, 17], [1.72, 13, 12.5], [2, 11, 10.5]]);
const LEGW = prof([[0, 38, 38], [.3, 41, 37], [.62, 34, 29], [.86, 25, 22], [1, 24, 20], [1.12, 20, 21], [1.38, 17, 26], [1.62, 14, 20], [1.86, 11, 11.5], [2, 11, 12]]);
const TRUNK = prof([[0, 41, 41], [.5, 42, 42], [1, 42, 42], [1.25, 47, 47], [1.5, 55, 55], [1.72, 63, 63], [1.86, 64, 64], [2, 54, 54]]);

/* a limb of two bones S-E-H with a rounded joint; at(s,u): s 0..2 along it, u -1..1 across it */
function tube(S, E, H, W, front, r = .24) {
  const d1 = [E[0] - S[0], E[1] - S[1]], d2 = [H[0] - E[0], H[1] - E[1]], f = (front + 1) / 2, turn = (d1[0] * d2[1] - d1[1] * d2[0]) / (Math.hypot(...d1) * Math.hypot(...d2) || 1);
  const mid = s => { if (s <= 1 - r) return [S[0] + d1[0] * s, S[1] + d1[1] * s, d1[0], d1[1]]; if (s >= 1 + r) return [E[0] + d2[0] * (s - 1), E[1] + d2[1] * (s - 1), d2[0], d2[1]];
    const k = (s - 1 + r) / (2 * r), a = [E[0] - d1[0] * r, E[1] - d1[1] * r], b = [E[0] + d2[0] * r, E[1] + d2[1] * r], i = 1 - k; return [i * i * a[0] + 2 * i * k * E[0] + k * k * b[0], i * i * a[1] + 2 * i * k * E[1] + k * k * b[1], lerp(d1[0], d2[0], k), lerp(d1[1], d2[1], k)]; };
  const at = (s, u) => { const [x, y, tx, ty] = mid(s), L = Math.hypot(tx, ty) || 1, [a, b] = W(s), w = (u > 0 ? lerp(b, a, f) : lerp(a, b, f)) * (u * turn > 0 ? 1 - .46 * Math.min(1, Math.abs(turn)) * Math.exp(-Math.pow((s - 1) / .27, 2)) : 1); return [x - ty / L * w * u, y + tx / L * w * u]; };
  const nrm = s => { const m = mid(s), L = Math.hypot(m[2], m[3]) || 1; return [-m[3] / L, m[2] / L]; };
  return { at, nrm };
}
const curve = (p, q, first = true) => { const n = q.length; first ? p.moveTo(q[0][0], q[0][1]) : p.lineTo(q[0][0], q[0][1]); for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); p.lineTo(q[n - 1][0], q[n - 1][1]); };
const side = (tb, u, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => tb.at(a + (b - a) * i / n, u));
function tubePath(tb, a = 0, b = 2, cap = 0) { const p = new Path2D(), A = side(tb, 1, a, b), B = side(tb, -1, b, a); curve(p, A); if (cap) { p.lineTo(...B[0]); } curve(p, B, false); if (cap) { const m = [(A[0][0] + B[18][0]) / 2, (A[0][1] + B[18][1]) / 2], n = tb.nrm(a), k = cap; p.bezierCurveTo(B[18][0] + n[1] * -k, B[18][1] + n[0] * k, A[0][0] + n[1] * -k, A[0][1] + n[0] * k, ...A[0]); } p.closePath(); return p; }
/* strokes across the round of the limb, longest on the side turned from the light */
function round(p, tb, a, b, step, r, L = [.55, .83], len = 1) {
  for (let s = a; s < b; s += step) { const n = tb.nrm(s); for (const u of [1, -1]) { const k = (n[0] * L[0] + n[1] * L[1]) * u; if (k < -.35) continue; const d = clamp(.3 + k * .95, .16, 1.05) * len * (.66 + .34 * r()), w = .5 + 1.2 * clamp(k + .3);
    const P0 = tb.at(s, u * .985), P1 = tb.at(s + .035, u * (1 - d * .5)), P2 = tb.at(s + .03, u * (1 - d)), q = w * .9; p.moveTo(P0[0], P0[1]); p.quadraticCurveTo(P1[0], P1[1], P2[0], P2[1]); p.quadraticCurveTo(P1[0] + n[1] * q, P1[1] - n[0] * q, P0[0] + n[1] * w * 1.5, P0[1] - n[0] * w * 1.5); } }
}
const strokes = (g, tb, list, w = 1.5) => { const p = new Path2D(); for (const l of list) curve(p, l.map(q => tb.at(q[0], q[1]))); g.lineWidth = w; g.strokeStyle = INK; g.stroke(p); };
const band = (tb, a, b, o = 1.12) => { const p = new Path2D(), bulge = .045; curve(p, [tb.at(a, o), tb.at(a + bulge, .5), tb.at(a + bulge * 1.3, 0), tb.at(a + bulge, -.5), tb.at(a, -o)]); curve(p, [tb.at(b, -o), tb.at(b + bulge, -.5), tb.at(b + bulge * 1.3, 0), tb.at(b + bulge, .5), tb.at(b, o)], false); p.closePath(); return p; };
const tone = (g, tb, a, b, L, col, edge) => { for (const u of [1, -1]) { const n = tb.nrm((a + b) / 2), k = (n[0] * L[0] + n[1] * L[1]) * u; if (k < .12) continue; const p = new Path2D(); curve(p, side(tb, u, a, b, 12)); curve(p, side(tb, u * lerp(1, edge, clamp(k * 1.4)), b, a, 12), false); p.closePath(); g.fillStyle = col; g.fill(p); } };

const HANDS = {   // from the wrist (0,0) down +y; the thumb at -x
  o: ['M-10.5,-5C-12,4 -14,9 -14,14C-20,13 -28,18 -32,26C-34,32 -28,35 -25,31C-21,26 -17,25 -14,28L-15.5,47C-16,55 -8,56 -7.4,48L-5.6,33L-4.4,53C-4,61 4.2,61 4,53L4,33L8,49C9.6,56.5 16.5,54 15,46.5L12.4,30L17.4,40C20.5,46 26.5,42.5 24,36L17.5,20C17,10 12,4 10.5,-5Z',
    ['M-5.6,33L-5,24', 'M4,33L3.4,24', 'M12.4,30L10.4,22', 'M-13.6,28C-11,24 -10,20 -11,15', 'M-3,6C-5,12 -5,16 -4,21', 'M6,6C8,12 8,16 7.6,20']],
  c: ['M-10,-5C-14,6 -15,13 -14,20C-20,24 -21,33 -17,40C-14,43 -10,40 -11,35L-10,30L-8,43C-7,50 -1,50 0,45C2,51 8,50 9,44.5C12,47 16,43 15,37C18,34 18,28 16,22C15,12 12,4 10,-5Z',
    ['M-10,30C-9,24 -9,20 -10,16', 'M0,45L-1,31', 'M9,44L8,30', 'M15,37L13,27', 'M-8,32C0,28 8,27 14,28']],
  f: ['M-10,-5C-17,4 -19,14 -18,23C-17,34 -9,38 0,38C10,38 18,33 18,22C18,12 14,4 10,-5Z', ['M-17,17C-7,11 8,11 17,17', 'M-9,15L-9,36', 'M0,14L0,38', 'M9,14L9,36', 'M-18,22C-8,27 3,26 7,19C4,14 -6,15 -14,13']],
  p: ['M-10,-5C-15,6 -15,15 -14,23L-13,58C-13,66 -4.4,66 -4.4,58L-3.4,34C1,39 6,38 8,35C13,36 17,31 16,25C18,18 13,6 10,-5Z', ['M-3.4,34L-3,24C2,21 8,21 14,24', 'M4,36L4,25', 'M10,34L10,25', 'M-13,26C-6,31 2,29 4,23']],
};
for (const k in HANDS) HANDS[k] = { p: P(HANDS[k][0]), l: P(HANDS[k][1].join('')) };
const FOOT = P('M-12,-12C-15,-3 -23,4 -22,13C-21,18.5 -14,18.5 -7,17.5C5,14 16,16.5 28,18L56,18C64.5,18 66,9 58,6.5C46,3 32,-1 23,-6C16,-9 13,-11 12.5,-13Z'), FOOTL = P('M49,17.5C48,13 50,10 53,9M42,18C41,14 42,11 45,9.5M35.5,18C34.5,15 35,12 37.5,10.5M-6,-3C-4,-7 2,-7 3,-3M6,-6C16,-3 26,2 36,5M-18,8C-14,10 -12,14 -13,17');
const SKULL = 'M-16,8C-21,-6 -28,-17 -30,-37C-32,-61 -13,-77 7,-76C23,-75 31,-64 31,-50L31,-44C31,-41 32,-39 34,-36L43,-23C42,-19 37,-19.5 34,-19.5L36,-15L33,-12L35,-8L32,-4C32,6 24,14 13,16C2,18 -10,16 -16,8Z';
const SKULLP = P(SKULL), BEARD = 'M-10,-25C-3,-21 3,-15 10,-15C18,-19 27,-21 33,-18C29,-14 25,-13 23,-10L35,-9C38,0 41,12 35,25C31,36 26,42 19,47C18,40 14,41 10,43C9,35 3,35 -2,31C0,23 -7,19 -10,12C-6,8 -12,2 -13,-4C-8,-9 -13,-18 -10,-25Z', BEARDP = P(BEARD);
SAM.face = new Sprite(-66, -92, 126, 150, g => {
  const r = rng(4), sk = SKULLP; g.fillStyle = SK.skin; g.fill(sk); g.save(); g.clip(sk); g.fillStyle = SK.light; g.fill(P('M2,-78C34,-78 38,-50 46,-24L30,2L12,-10C26,-40 18,-62 2,-78Z')); g.fillStyle = SK.dark; g.fill(P('M-34,-50C-22,-40 -18,-20 -8,20L-40,20Z')); g.restore();
  hatch(g, sk, [-31, -46, -15, 10, 17, 5, 2.8, 1.8, -3], r); hatch(g, sk, [38, -20, 30, -25, -9, 1, 2.2, 1], r); hatch(g, sk, [22, -36, 30, -18, 5, 5, 2.6, 1], r);
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke(P('M-16,8C-21,-6 -28,-17 -30,-37C-32,-61 -13,-77 7,-76C23,-75 31,-64 31,-50L31,-44C31,-41 32,-39 34,-36L43,-23C42,-19 37,-19.5 34,-19.5L36,-15L33,-12L35,-8'));
  g.lineWidth = 1.4; g.stroke(P('M-9,-36C-16,-41 -19,-30 -13,-25C-9,-22 -5,-26 -7,-31M-11,-33C-13,-31 -12,-28 -10,-28M37,-20.5C34,-24 31,-22 31.5,-19M20,-33C24,-28 25,-24 24,-20'));
  g.fillStyle = C.hair; g.fill(BEARDP); g.lineWidth = 1.7; g.stroke(BEARDP); g.strokeStyle = '#94694a'; g.lineWidth = 1.05; for (const d of ['M-7,-17C2,-6 -1,6 5,18C6,24 5,28 8,34', 'M2,-11C9,-2 8,12 13,24C14,30 15,34 17,40', 'M12,-11C20,0 18,14 21,26C22,32 20,38 21,42', 'M22,-7C29,4 27,14 27,26C26,32 25,34 24,38', 'M-9,-5C-3,4 -2,10 2,20', 'M30,-7C35,4 33,14 31,26', 'M-9,4C-5,10 -2,16 2,26', 'M7,-13C14,-4 13,8 17,20', 'M17,-9C24,0 23,14 24,24']) g.stroke(P(d));
  g.save(); const cap = P('M-30,-41C-31,-63 -13,-77 7,-76C21,-75 29,-67 30,-55C12,-56 -10,-52 -21,-39Z'); g.clip(cap); g.fillStyle = 'rgba(61,38,26,.36)'; g.fill(cap); g.strokeStyle = INK; g.lineWidth = 1.1; for (let i = 0; i < 120; i++) { const x = -31 + 64 * r(), y = -78 + 42 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.4, y - 2.6); g.stroke(); } g.restore();
  card(g, [{ d: 'M-28,-40C-37,-35 -43,-24 -53,-19L-44,-11C-37,-19 -30,-28 -26,-32Z', fill: C.linen, h: [[-50, -17, -28, -37, 6, 3, 3, 1]] }, { d: 'M-27,-34C-33,-25 -34,-12 -42,-2L-31,1C-26,-12 -23,-24 -22,-32Z', fill: C.linen, h: [[-39, -3, -27, -32, 6, 2, 3, 1]] },
    { d: 'M-31,-48C-12,-55 14,-58 32,-55L34.5,-37C14,-41 -8,-38 -28,-29Z', fill: C.linen, h: [[-29, -30, 31, -38, 3, -8, 3.6, 1.2]], l: ['M-30,-42C-10,-49 12,-51 33,-48', 'M-29,-35.5C-8,-43.5 14,-45.5 33,-42.5'] }], 21, 1.6);
});

const HC = { o: 0, c: 1, f: 0, p: 0 }, HO = { o: 1, c: 0, f: 0, p: 0 }, HF = { o: 0, c: 0, f: 1, p: 0 }, HP = { o: 0, c: 0, f: 0, p: 1 };
const handOf = w => Object.keys(w).reduce((a, b) => w[b] > w[a] ? b : a);
/* pt tilt of the hips; t lean of the chest; h bend of the head; hf head forward; sw 1 = chest seen from the front;
   sh slope of the shoulders; up raised shoulders; l/r wrists, elbow bend, turn of the hand, thumb; f/g ankles; kl/kr knees;
   fa/ga angle of the foot; dl/dr direction of the foot; lk 1 = the left arm is behind the body */
const base = { px: 14, py: -221, pt: -.05, t: .07, h: .2, hf: 5, sw: .84, sh: .04, up: -3, lx: -52, ly: -196, lb: 1, lw: .1, lt: -1, HL: HC, rx: 58, ry: -192, rb: 1, rw: -.1, rt: 1, HR: HC,
  fx: -42, fy: -17, gx: 34, gy: -17, kl: -1, kr: -1, fa: 0, ga: 0, dl: 1, dr: 1, lk: 0 };
const pose = o => ({ ...base, ...o });

/* The figure is drawn on a sheet of its own and drawn again only when the pose or the breath has changed: his pose moves
   in steps of 1/14 s (see STEP in stage.js), as a hand-moved figure does. The sheet depends on its key alone. */
const SHEET = { c: document.createElement('canvas'), key: '', x: -270, y: -600, w: 580, h: 650 };
function samson(g, x, z, face, p, T, linked, idle) {
  const s = fz(z), br = idle * Math.round(Math.sin(T * 1.5) * 5) / 5, b2 = idle * Math.round(Math.sin(T * .75 + 1) * 3) / 3, q = SCALE * 1.12, sg = Math.sign(face || 1), key = JSON.stringify([p, br, b2, linked, sg, q]), S = SHEET;
  if (key !== S.key) { S.key = key; const w = Math.ceil(S.w * q), h = Math.ceil(S.h * q); if (S.c.width !== w || S.c.height !== h) { S.c.width = w; S.c.height = h; } const k = S.c.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(q, 0, 0, q, -S.x * q, -S.y * q); figure(k, sg, p, br, b2, linked); }
  g.save(); g.translate(x, yz(z)); g.scale(faceX(face) * s, s); g.drawImage(S.c, S.x, S.y, Math.ceil(S.w * q) / q, Math.ceil(S.h * q) / q); g.restore();
  return { x: x + faceX(face) * s * p.fx, y: yz(z) + s * p.fy };
}
function figure(g, face, p, br, b2, linked) {
  const D = BODY; g.save(); g.fillStyle = 'rgba(20,8,2,.38)'; g.beginPath(); g.ellipse((p.fx + p.gx) / 2, 2, 64 + Math.abs(p.fx - p.gx) * .5, 13, 0, 0, TAU); g.fill();
  const LT = [.55, .83], rot = (a, X, Y) => [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a)], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const t = p.t + br * .009, Pv = [p.px + b2 * .8, p.py], Wa = add(Pv, rot(p.pt, 0, -46)), N = add(Wa, rot(t, 0, -108 - br * 1.6)), F = (X, Y) => add(N, rot(t, X, Y));
  const spread = 66 * lerp(.72, 1, p.sw), wk = lerp(.86, 1, p.sw) * (1 + br * .008), tk = tube(Pv, Wa, N, q => { const [a] = TRUNK(q), w = a * (q > 1 ? wk : lerp(.95, 1, p.sw)); return [w + (1 - p.sw) * (q > 1.2 ? 9 : 5), w]; }, 1, .5);
  // hips and legs
  const legs = [[-1, p.fx, p.fy, p.kl, p.fa, p.dl], [1, p.gx, p.gy, p.kr, p.ga, p.dr]].map(([o, X, Y, k, a, d], i) => { const S = add(Pv, rot(p.pt, o * 19, 0)), q = ik(S[0], S[1], X, Y, D.th, D.sh, k), tb = tube(S, [q.ex, q.ey], [q.hx, q.hy], LEGW, k); return { S, E: [q.ex, q.ey], tb, path: tubePath(tb), hx: q.hx, hy: q.hy, a, d: d < 0 ? -1 : 1, k, i }; });
  const footM = l => new DOMMatrix().translate(l.hx, l.hy + 1).rotate(l.a * 57.3).scale(l.d, 1);
  // shoulders follow the hands a little: a raised arm lifts its shoulder
  const arms = [[-1, p.lx, p.ly, p.lb, p.lw, p.lt, p.HL], [1, p.rx, p.ry, p.rb, p.rw, p.rt, p.HR]].map(([o, X, Y, bd, w, th, H]) => { let S = add(N, rot(t + p.sh, o * spread, 16 - p.up - br * 1.6)); const dx = X - S[0], dy = Y - S[1], d = Math.hypot(dx, dy) || 1, rise = clamp((-dy / d + .1) * .9); S = add(S, [dx / d * 7 * clamp(d / 160) - o * rise * 9, -rise * 15]);
    const q = ik(S[0], S[1], X, Y, D.up, D.fo, bd), E = [q.ex, q.ey], cr = (E[0] - S[0]) * (q.hy - E[1]) - (E[1] - S[1]) * (q.hx - E[0]), tb = tube(S, E, [q.hx, q.hy], ARMW, clamp(cr / (D.up * D.fo) * 2.6, -1, 1)); return { o, S, E, tb, path: tubePath(tb, 0, 2, 22), hx: q.hx, hy: q.hy, M: new DOMMatrix().translate(q.hx, q.hy).rotate((q.a2 + w) * 57.3).scale(th < 0 ? 1 : -1, 1).scale(1.12), hand: HANDS[handOf(H)] }; });
  // neck and the slope of the shoulders
  const hb = F(3 + p.hf, -17), ha = t * .55 + p.h + br * .008, Q = (X, Y) => add(hb, rot(ha, X, Y)), neck = new Path2D(), sl = arms[0].S, sr = arms[1].S;
  curve(neck, [F(-10, 40), add(sl, rot(t, 2, -22)), F(-37 * wk, -10), F(-24, -20), Q(-19, -14), Q(-14, -26), Q(16, -22), Q(17, 4), F(24, -10), F(38 * wk, -5), add(sr, rot(t, -2, -22)), F(10, 40)]); neck.closePath();
  const trunk = tubePath(tk), headM = new DOMMatrix().translate(...hb).rotate(ha * 57.3);
  // the kilt hangs from the belt over both thighs
  const kilt = new Path2D(), hem = [], [lA, lB] = legs, off = (l, m, w) => { const a = l.tb.nrm(.5), q = l.tb.at(m, 0); return [q[0] + a[0] * w, q[1] + a[1] * w]; };
  { const wl = tk.at(.34, -1.05), wr = tk.at(.34, 1.05), A = off(lA, .72, 40), A2 = off(lA, .78, -30), B2 = off(lB, .78, 30), B = off(lB, .72, -40), low = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 10 * Math.sin(k * Math.PI)], r = rng(17), n = 7;
    const pts = []; for (let i = 0; i < n; i++) pts.push(low(A, A2, i / n)); const open = (B2[0] - A2[0]) * (B[0] - A[0]) + (B2[1] - A2[1]) * (B[1] - A[1]) > 0; if (!open) { pts.length = 0; for (let i = 0; i < 12; i++) pts.push(low(A, B, i / 12)); } else for (let i = 0; i < 5; i++) pts.push(low(A2, B2, i / 5)); if (open) for (let i = 0; i <= n; i++) pts.push(low(B2, B, i / n));
    kilt.moveTo(...wl); kilt.bezierCurveTo(...off(lA, .04, 47), ...off(lA, .34, 43), ...A); pts.forEach((q, i) => { const j = i % 2 ? 9 + r() * 8 : -r() * 5; const e = [q[0], q[1] + j]; hem.push(e); kilt.lineTo(...e); }); kilt.lineTo(...B); kilt.bezierCurveTo(...off(lB, .34, -43), ...off(lB, .04, -47), ...wr); kilt.closePath(); }
  // ---- 1 the cut edge of the whole figure, 2 the ink round it
  const all = new Path2D(); for (const q of [trunk, neck, kilt, ...legs.map(l => l.path), ...arms.map(a => a.path)]) all.addPath(q); for (const l of legs) all.addPath(FOOT, footM(l)); for (const a of arms) all.addPath(a.hand.p, a.M); all.addPath(SKULLP, headM); all.addPath(BEARDP, headM);
  g.lineJoin = g.lineCap = 'round'; g.save(); g.translate(5 * Math.sign(face || 1), 6); g.strokeStyle = 'rgba(15,6,2,.34)'; g.lineWidth = 9; g.stroke(all); g.restore(); g.strokeStyle = EDGE; g.lineWidth = 9; g.stroke(all); g.strokeStyle = INK; g.lineWidth = 4.2; g.stroke(all);
  const fillAll = q => { g.fillStyle = SK.skin; g.fill(q); };
  // ---- legs
  const drawLeg = l => { const r = rng(31 + l.i), f = -l.k > 0 ? -1 : 1, foot = new Path2D(); foot.addPath(FOOT, footM(l)); const fl = new Path2D(); fl.addPath(FOOTL, footM(l)); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(foot); g.stroke(l.path); fillAll(foot); fillAll(l.path); tone(g, l.tb, .1, 1.98, [-LT[0], -LT[1] * .4], SK.light, .35); tone(g, l.tb, .1, 1.98, LT, SK.dark, .3);
    g.lineWidth = 1.4; g.stroke(fl); const p2 = new Path2D(); round(p2, l.tb, .55, .92, .042, r); round(p2, l.tb, 1.12, 1.84, .04, r); g.save(); g.fillStyle = INK; g.globalAlpha *= .78; g.fill(p2); g.restore();
    strokes(g, l.tb, [[[.5, f * .3], [.72, f * .15], [.9, f * .3]], [[.88, f * .72], [.95, f * .25], [1.06, f * .3], [1.12, f * .8]], [[.9, f * -.1], [1, f * -.3], [1.1, f * -.05]], [[1.14, f * .1], [1.4, f * .28], [1.75, f * .2]], [[1.2, f * -.9], [1.42, f * -.42], [1.62, f * -.3], [1.72, f * -.62]]]);
    const cu = band(l.tb, 1.79, 1.92, 1.28); g.fillStyle = C.bronze; g.fill(cu); g.lineWidth = 1.8; g.stroke(cu); strokes(g, l.tb, [[[1.84, 1.1], [1.885, 0], [1.84, -1.1]]], 1.1); };
  // ---- arms: open at the shoulder, so that they grow out of the chest
  const drawArm = (a, over) => { const r = rng(41 + a.o), tb = a.tb, outer = a.o > 0 ? -1 : 1, hand = new Path2D(), hl = new Path2D(); hand.addPath(a.hand.p, a.M); hl.addPath(a.hand.l, a.M); const dn = tb.nrm(.3), hang = clamp(-dn[0] * -1);
    g.strokeStyle = INK; g.lineWidth = 4; g.stroke(hand); if (over) { g.save(); g.strokeStyle = SK.deep; g.lineWidth = 9; const q = new Path2D(); curve(q, side(tb, 1, .5, 1.95)); curve(q, side(tb, -1, .5, 1.95)); g.stroke(q); g.restore(); }
    fillAll(a.path); fillAll(hand); tone(g, tb, .02, 1.98, [-LT[0], -LT[1] * .6], SK.light, .3); tone(g, tb, .16, 1.98, LT, SK.dark, .28);
    const q = new Path2D(); curve(q, side(tb, outer, .1, 2)); curve(q, side(tb, -outer, .42, 2)); g.strokeStyle = INK; g.lineWidth = 2.1; g.stroke(q); g.lineWidth = 1.35; g.stroke(hl); g.stroke(hand);
    const p2 = new Path2D(); round(p2, tb, .16, .95, .042, r); round(p2, tb, 1.05, 1.68, .04, r); g.save(); g.fillStyle = INK; g.globalAlpha *= .78; g.fill(p2); g.restore(); const f = tb.nrm(1)[0] * 0 + (tb.front || 1);
    strokes(g, tb, [[[.12, outer * -.62], [.3, outer * -.5], [.47, outer * .12], [.4, outer * .62], [.3, outer * .85]], [[.5, outer * -.15], [.68, outer * -.34], [.86, outer * -.2]], [[1.02, .7], [1.06, .1], [1.0, -.5]], [[1.12, outer * .35], [1.36, outer * .1], [1.66, outer * .15]], [[1.16, outer * -.5], [1.34, outer * -.38], [1.5, outer * -.5]]]);
    const cu = band(tb, 1.72, 1.9, 1.24); g.fillStyle = C.bronze; g.fill(cu); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(cu); const hi = band(tb, 1.72, 1.9, .5); g.fillStyle = 'rgba(236,190,110,.5)'; g.fill(hi); strokes(g, tb, [[[1.78, 1.1], [1.82, 0], [1.78, -1.1]], [[1.84, 1.1], [1.88, 0], [1.84, -1.1]]], 1.1); };
  const far = p.lk > .5; if (far) drawArm(arms[0], false);
  legs.forEach(drawLeg);
  // ---- the trunk
  g.strokeStyle = INK; g.lineWidth = 4; g.stroke(trunk); fillAll(trunk); g.stroke(neck); fillAll(neck); fillAll(trunk);
  { const r = rng(51), m = (1 - p.sw) * .5, X = (s, u) => [s, clamp(u * (1 - Math.abs(m) * .35) + m, -1, 1)], ln = (...a) => a.map(q => X(...q)); tone(g, tk, .3, 1.96, [-LT[0] * 1.6, 0], SK.light, .2); tone(g, tk, .3, 1.9, [LT[0] * 1.6, 0], SK.dark, .34);
    const pecs = new Path2D(); curve(pecs, ln([1.46, 0], [1.4, .3], [1.44, .66], [1.6, .92]).map(q => tk.at(...q))); curve(pecs, ln([1.3, .96], [1.3, .5], [1.32, .06]).map(q => tk.at(...q)), false); g.fillStyle = SK.dark; g.fill(pecs); const pl = new Path2D(); curve(pl, ln([1.46, 0], [1.4, -.3], [1.44, -.66], [1.6, -.92]).map(q => tk.at(...q))); curve(pl, ln([1.33, -.9], [1.33, -.5], [1.35, -.04]).map(q => tk.at(...q)), false); g.fill(pl);
    const p2 = new Path2D(); round(p2, tk, .42, 1.74, .03, r, [1, 0], .5); for (let i = 0; i < 17; i++) for (const sd of [-1, 1]) { const u = sd * (.06 + i * .05), y = 1.4 + Math.pow(Math.abs(u) - .4, 2) * .35, a = tk.at(...X(y, u)), b = tk.at(...X(y + (.1 + .06 * r()) * (sd > 0 ? 1.25 : .8), u + sd * .05)); p2.moveTo(...a); p2.lineTo(...b); p2.lineTo(a[0] + 1.8, a[1]); } // under the breast
    for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const u = sd * (.1 + i * .055), y = 1.23 - j * .19, a = tk.at(...X(y, u)), b = tk.at(...X(y - .055 - .03 * r(), u + sd * .02)); p2.moveTo(...a); p2.lineTo(...b); p2.lineTo(a[0] + 1.5, a[1]); } g.save(); g.fillStyle = INK; g.globalAlpha *= .72; g.fill(p2); g.restore();
    strokes(g, tk, [ln([1.95, .02], [1.7, 0], [1.46, 0]), ln([1.46, 0], [1.4, .3], [1.44, .66], [1.62, .95]), ln([1.46, 0], [1.4, -.3], [1.44, -.66], [1.62, -.95]), ln([1.38, 0], [1.1, .01], [.8, 0], [.45, 0])], 1.8);
    strokes(g, tk, [ln([1.24, .05], [1.21, .24], [1.25, .4]), ln([1.24, -.05], [1.21, -.24], [1.25, -.4]), ln([1.05, .05], [1.02, .24], [1.06, .4]), ln([1.05, -.05], [1.02, -.24], [1.06, -.4]), ln([.84, .05], [.82, .22], [.86, .36]), ln([.84, -.05], [.82, -.22], [.86, -.36]), ln([1.3, .42], [1.05, .46], [.7, .4], [.5, .2]), ln([1.3, -.42], [1.05, -.46], [.7, -.4], [.5, -.2]),
      ln([1.38, .62], [1.3, .7], [1.26, .9]), ln([1.27, .6], [1.19, .7], [1.15, .92]), ln([1.38, -.62], [1.3, -.7], [1.26, -.9]), ln([1.27, -.6], [1.19, -.7], [1.15, -.92]), ln([1.91, .08], [1.95, .4], [1.9, .82]), ln([1.91, -.08], [1.95, -.4], [1.9, -.82]), ln([1.53, .5], [1.51, .53], [1.53, .56]), ln([1.53, -.5], [1.51, -.53], [1.53, -.56])], 1.3);
    const nk = new Path2D(); curve(nk, [Q(-10, 10), F(-12, -6), F(-4, 8)]); curve(nk, [Q(12, 10), F(14, -4), F(5, 9)]); curve(nk, [Q(-16, 2), F(-25, -14), F(-42 * wk, -4), F(-54 * wk, 4)]); g.lineWidth = 1.5; g.stroke(nk); const h2 = new Path2D(); for (let i = 0; i < 9; i++) { const k = i / 9, a = [lerp(Q(-17, 0)[0], F(-44, -5)[0], k), lerp(Q(-17, 0)[1], F(-44, -5)[1], k)]; h2.moveTo(...a); h2.lineTo(a[0] + 9, a[1] + 11 + 4 * r()); h2.lineTo(a[0] + 2, a[1] + 1); } g.fillStyle = INK; g.save(); g.globalAlpha *= .6; g.fill(h2); g.restore(); }
  // ---- the kilt
  { const r = rng(61); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(kilt); g.fillStyle = C.cloth; g.fill(kilt); const fold = new Path2D(), sh = new Path2D(), n = hem.length; for (let i = 1; i < n - 1; i++) { const k = i / (n - 1), a = tk.at(.34, lerp(-.95, .95, k)), b = hem[i], m = [lerp(a[0], b[0], .5) + (k - .5) * 16, lerp(a[1], b[1], .45)]; if (i % 2) { fold.moveTo(...a); fold.quadraticCurveTo(...m, ...b); }
      for (let j = 0; j < 9; j++) { const v = .1 + j * .1, q = [(1 - v) * (1 - v) * a[0] + 2 * v * (1 - v) * m[0] + v * v * b[0], (1 - v) * (1 - v) * a[1] + 2 * v * (1 - v) * m[1] + v * v * b[1]], w = (3 + 9 * k) * (.6 + .5 * r()) * (i % 2 ? 1 : .55); sh.moveTo(q[0], q[1]); sh.lineTo(q[0] - w, q[1] + 3); sh.lineTo(q[0], q[1] + 1.7); } } g.save(); g.fillStyle = INK; g.globalAlpha *= .7; g.fill(sh); g.restore(); g.lineWidth = 1.5; g.stroke(fold);
    const be = band(tk, .5, .28, 1.09); g.fillStyle = '#6b4f2f'; g.fill(be); g.lineWidth = 1.9; g.stroke(be); strokes(g, tk, [[[.44, -1], [.485, 0], [.44, 1]], [[.34, -1], [.385, 0], [.34, 1]]], 1); }
  // ---- head and arms
  g.save(); g.translate(...hb); g.rotate(ha); SAM.face.paint(g); g.restore();
  if (!far) drawArm(arms[0], true); drawArm(arms[1], true);
  const cf = a => a.tb.at(1.86, .2); if (linked) { const a = cf(arms[0]), b = cf(arms[1]); chain(g, a[0], a[1], b[0], b[1], Math.max(8, 70 - Math.hypot(a[0] - b[0], a[1] - b[1]) * .3)); } else for (const m of arms) { const a = cf(m); chain(g, a[0], a[1] + 4, a[0] + 5 + br * 2, a[1] + 44, 0); }
  g.restore();
}
