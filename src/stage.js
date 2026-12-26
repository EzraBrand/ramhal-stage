/* The timetable and the stage. Everything on the stage is computed from one number, the time T: no state is kept
   between two pictures, so a jump to any line, forward or back, gives the right picture. */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, TAU = Math.PI * 2;
const letters = s => (s.normalize('NFD').match(/[\u05D0-\u05EA]/g) || []).length;

/* ---------- cues ---------- */
const CUES = [];
{
  let t = 0; const add = (type, dur, o = {}) => { CUES.push({ type, t0: t, dur, i: CUES.length, ...o }); t += dur; };
  add('open', 5, { scene: 6, note: 'The curtain rises.' });
  ROWS.forEach((r, i) => {
    if (r.kind === 'scene') { if (r.scene === 7) add('change', 8.5, { scene: 7, note: 'The prison is drawn off; the house of the feast is drawn on.' }); }
    else if (r.kind === 'stage') add('stage', /יביאו/.test(r.he) ? 9 : r.scene === 6 ? 12 : 5, { scene: r.scene, row: i });
    else if (r.kind === 'verse' || r.kind === 'spoken') add(r.kind, Math.max(1.5 + letters(r.he) * .138, 1.3 + r.en.length * .055), { scene: r.scene, row: i, n: r.n });
  });
  add('collapse', 18, { scene: 7, note: 'Ramḥal’s text ends here. What follows on the stage, without words, is Judges 16:30.' });
  add('end', 6, { scene: 7, note: 'End of the play.' });
}
const TOTAL = CUES[CUES.length - 1].t0 + CUES[CUES.length - 1].dur;
const cueAt = T => { let k = 0; while (k < CUES.length - 1 && CUES[k + 1].t0 <= T) k++; return CUES[k]; };
const cue = key => typeof key === 'number' ? CUES.find(c => c.n === key) : CUES.find(key);
const at = (key, f = 0) => { const c = cue(key); return c.t0 + c.dur * f; };
const stageCue = k => CUES.filter(c => c.type === 'stage')[k];          // 0 prison, 1 feast, 2 bring, 3 feel, 4 turn
const T_ = { bring: stageCue(2).t0, feel: stageCue(3).t0, turn: stageCue(4).t0, spoken: at(c => c.type === 'spoken'), change: at(c => c.type === 'change'), feast: stageCue(1).t0, fall: at(c => c.type === 'collapse'), end: at(c => c.type === 'end'), prison: stageCue(0).t0 };

/* ---------- keys: a value moves to its next mark in `dur` seconds, always from the marks alone ---------- */
const TRACK = {};
const init = (name, v) => { TRACK[name] = { v0: v, keys: [] }; };
const K = (name, t, v, dur = 1.2) => TRACK[name].keys.push({ t, v, dur });
const mix = (a, b, k) => { if (typeof a === 'number') return lerp(a, b, k); const o = Array.isArray(a) ? [] : {}; for (const q in a) o[q] = lerp(a[q], b[q], k); return o; };
const val = (name, T) => { const tr = TRACK[name]; let v = tr.v0; for (const k of tr.keys) if (T > k.t) v = mix(v, k.v, ease((T - k.t) / k.dur)); return v; };

/* Samson's attitudes: pelvis px,py; torso t; head h; hands l,r (x,y, bend, wrist); feet l,r; knees */
const MX = 264, MZ = .34, STOP = Math.PI - .55;
init('curtain', 1); K('curtain', 1.2, 0, 3.6); K('curtain', T_.end, 1, 4);
init('mill', STOP - TAU * .92); TRACK.mill.linear = [0, T_.prison + 8.6];
init('sx', 0); init('sz', .62); init('face', 1); init('pose', POSE.grind);
const S = (n, p, f = 0, d = 1.3) => K('pose', at(n, f), POSE[p], d);
K('pose', T_.prison + 8.6, POSE.stand, .9); K('sx', T_.prison + 9, -212, 2.6); K('sz', T_.prison + 9, .62, 2.6); K('face', T_.prison + 11.3, 1, .5);
for (const [n, p, f, d] of [[1, 'accuse', -.1, 1.3], [4, 'press', .05, 1.7], [6, 'wind', -.08, 1.2], [6, 'strike', .5, .75], [7, 'spent', .5, 1.9], [9, 'day', .05, 1.6], [10, 'wide', .15, 1.8],      // rage
  [12, 'press', 0, 1.3], [13, 'spurn', .05, 1.2], [15, 'drawn', .1, 2.1], [18, 'recoil', .05, 1.3], [22, 'heart', 0, 1.7],                                        // contempt, and the old weakness
  [23, 'told', .05, 1.9], [24, 'sink', .3, 2.7], [26, 'sinned', .3, 1.7], [27, 'rock', .1, 2], [28, 'forgot', .15, 2], [29, 'rejoice', .05, 1.5], [30, 'broken', .1, 2],   // shame
  [31, 'fist', 0, 1.2], [32, 'forgot', .1, 1.9], [34, 'rock', .05, 1.9], [35, 'breast', .3, 1.8], [36, 'why', .15, 2.3], [38, 'low', .05, 2.7]]) S(n, p, f, d);       // despair
init('dA', 0); init('draw', .25); init('bowFall', 0); init('armBreak', 0); init('dSink', 0);
K('dA', at(1, .05), 1, 1.6); K('draw', at(1, .3), 1, 2.4); K('draw', at(6, .25), 0, .3); K('bowFall', at(6, .3), 1, 3); K('armBreak', at(7, .15), 1, 1.5); K('dSink', at(7, .55), 1, 3.6); K('dA', at(8, 0), 0, 2);
init('thorns', 0); K('thorns', at(10, .1), 1, 5); K('thorns', at(14), 0, 3);
init('lA', 0); init('lx', 200); init('beckon', 0); init('ember', 0); init('sink', 0);
K('lA', at(12, -.05), 1, 1.5); K('lx', at(12), 116, 5); K('beckon', at(15), 1, 2); K('beckon', at(18), .3, 2); K('beckon', at(20), 1, 1.6); K('ember', at(20, .3), 1, 1.8); K('ember', at(22, .6), 0, 2); K('lA', at(23, .55), 0, 1.6);
init('kA', 0); init('shears', 0); K('kA', at(24, -.05), 1, 1.6); K('shears', at(25, .25), 1, 2.6); K('kA', at(26, -.05), 0, 1.2);
init('lamp', .9); init('shaft', .24); init('amb', [.34, .30, .30]);
K('lamp', at(4), .52, 1.5); K('lamp', at(8), .85, 2); K('lamp', at(14), .5, 2); K('lamp', at(16), .9, 2); K('lamp', at(18), .45, 1.5); K('lamp', at(20), .9, 1.5); K('lamp', at(26, -.05), .12, 1.4);
K('shaft', at(1), .1, 2); K('shaft', at(26, .1), 1, 3); K('shaft', at(36), .55, 4); K('amb', at(26), [.21, .23, .29], 3); K('shaft', at(39, .7), 0, 2.4); K('lamp', at(39, .7), 0, 2.4); K('amb', at(39, .75), [.07, .07, .09], 1.4);
init('set', 0); K('set', T_.change + 1.1, 1, 6.2); init('warm', 0);
K('amb', T_.change + .55, [.74, .64, .55], 1.2); K('warm', T_.change + 2.6, 1, 3.4); K('amb', T_.change + 4.2, [.5, .43, .37], 2);
/* the feast */
/* the guests: marks for the whole company; each guest follows them a little later than the next one, and in his own measure */
init('gCup', .1); K('gCup', T_.feast + .6, .45, 1.2); K('gCup', at(40, .05), 1, .9); K('gCup', at(41, .5), .35, 1); K('gCup', at(44), .1, 1.2); K('gCup', at(45), .8, .8); K('gCup', T_.spoken, .1, 1.4);
init('gDrink', 0); K('gDrink', at(41, .6), 1, .7); K('gDrink', at(42, .9), 0, .8); init('gTurn', 0); K('gTurn', T_.bring + .2, 1, .5); K('gTurn', T_.bring + 4.6, 0, .7);
init('gLaugh', 0); K('gLaugh', at(43, .2), 1, .6); K('gLaugh', at(44), .1, .8); K('gLaugh', T_.bring + 1.6, 1, 1); K('gLaugh', T_.spoken, .5, 1); K('gLaugh', T_.feel, .8, 1); K('gLaugh', at(47), .12, 1.6); K('gLaugh', T_.turn + 1, .5, .8); K('gLaugh', at(53), 0, 2);
init('gPoint', 0); K('gPoint', T_.bring + 2, 1, .7); K('gPoint', T_.bring + 7, 0, .9); K('gPoint', at(45, -.1), 1, .5); K('gPoint', at(45, .95), 0, .9); K('gPoint', T_.feel + .6, 1, .6); K('gPoint', at(47), 0, 1);
init('gUneasy', 0); K('gUneasy', at(59), .35, 3); K('gUneasy', at(65), .7, 1.6); K('gUneasy', at(73, .3), 1, 2.4); init('gAlarm', 0); K('gAlarm', at(77, .55), .3, 1.4); K('gAlarm', T_.fall + .3, 1, .8);
const REACT = [{ d: .0, laugh: 1, point: 0 }, { d: .55, laugh: .55, point: 1 }, { d: .22, laugh: .8, point: 0 }, { d: .4, laugh: .7, point: 0 }, { d: .12, laugh: 1, point: .9 }, { d: .7, laugh: .35, point: 0 }];
init('ex', 860); init('ef', -1); K('ex', at(43, .55), 262, 2.4); K('ex', T_.bring + 5.5, 860, 3.4); K('ef', T_.bring + 5.2, 1, .5); init('ecall', 0); K('ecall', at(44), 1, .8); K('ecall', T_.bring + 1.5, 0, 1);
K('sx', T_.change + 2, -960, .1); K('sz', T_.change + 2, .5, .1); K('pose', T_.change + 2, POSE.led, .1); K('face', T_.change + 2, 1, .1);
init('walk', 0); K('walk', T_.bring + .1, 1, .6); K('walk', T_.bring + 8.2, 0, .8);
TRACK.sx.keys.push({ t: T_.bring + .2, v: 0, dur: 8.6 });
S(45, 'between', .1); K('pose', T_.spoken + .3, POSE.feelR, 1.6); S(46, 'feelR', 0); K('pose', T_.feel + 2, POSE.lean, 1.8);
S(47, 'pray', -.1, 2); S(49, 'rise', .1, 1.8); S(51, 'lean', .1, 1.6); K('face', T_.turn + .6, -1, .7); K('pose', T_.turn + .4, POSE.lean, 1);
for (const [n, p, f, d] of [[52, 'sunk', .1, 1.8], [54, 'pray', .2, 1.9], [55, 'sunk', .1, 2], [59, 'lean', .1, 1.8], [61, 'rise', .1, 1.7], [63, 'pray', .1, 2], [65, 'set', 0, .9], [66, 'lean', .1, 1.6], [67, 'rise', .1, 1.6],
  [68, 'pray', .2, 1.8], [70, 'sunk', .1, 2.2], [72, 'set', .1, 1.7], [73, 'push', .3, 2.3], [75, 'last', .1, 2.6], [76, 'push', .1, 1.8], [77, 'last', .1, 2.6]]) S(n, p, f, d);
K('pose', T_.fall + .1, POSE.push, 1.8); K('pose', T_.fall + 2, POSE.bow, 1); K('pose', T_.fall + 3.1, POSE.down, 1.3);
init('bx', -864); init('boyF', 1); init('hold', 1); TRACK.bx.keys.push({ t: T_.bring + .2, v: 92, dur: 8.6 }); init('guide', 0); K('guide', T_.spoken + .3, 1, 1.6); K('guide', T_.feel + 3.6, 0, 1.2); K('hold', at(45), 0, 1.2); K('boyF', at(45, .2), -1, .5); K('boyF', T_.turn, 1, .5); K('bx', T_.turn + .3, 860, 8); init('bwalk', 0); K('bwalk', T_.bring + .1, 1, .6); K('bwalk', T_.bring + 8.2, 0, .8); K('bwalk', T_.turn + .3, 1, .4);
init('push', 0); K('push', at(73, .3), .12, 2); K('push', at(75), .22, 3); K('push', at(77, .3), .5, 3); K('push', T_.fall, 1, 2.3);
init('cam', [0, 0, 1]); K('cam', at(1), [-40, 0, 1.06], 6); K('cam', at(12), [10, 0, 1.08], 6); K('cam', at(24), [0, 0, 1.1], 5); K('cam', at(26), [-120, 30, 1.2], 6); K('cam', at(31), [-130, 40, 1.27], 8); K('cam', at(38), [-70, 10, 1.08], 6); K('cam', T_.change, [0, 0, 1], 3);
K('cam', at(47), [0, -14, 1.08], 6); K('cam', at(52), [0, -26, 1.15], 8); K('cam', at(61), [0, -44, 1.21], 10); K('cam', at(72), [0, 0, 1.12], 8); K('cam', T_.fall, [0, -10, 1], 2.6); K('cam', T_.fall + 11, [0, 20, 1.1], 7);
K('warm', at(52), .72, 8); K('amb', at(52), [.38, .33, .34], 8); init('halo', 0); K('halo', at(47), .5, 3); K('halo', at(52), .9, 6);
K('warm', T_.fall + 2.4, 0, 3); K('halo', T_.fall + 2, 0, 1.5); K('amb', T_.fall + 2.4, [.60, .55, .52], 1.6); K('amb', T_.fall + 7, [.30, .32, .40], 5); init('moon', 0); K('moon', T_.fall + 8.5, 1, 5);
const millAngle = T => { const [a, b] = TRACK.mill.linear, u = clamp((T - a) / (b - a)); return lerp(TRACK.mill.v0, STOP, u < .9 ? u / .95 : .9 / .95 + (1 - .9 / .95) * (1 - Math.pow(1 - (u - .9) / .1, 2))); };

/* a change of attitude begins in the hips and the spine; the head and the arms follow, and each part draws back a
   little before it moves and settles after it. A foot that changes its place is lifted. */
const STEP = T => Math.floor(T * 14 + 1e-6) / 14;
const LAG = { h: .1, hf: .1, up: .06, sh: .06 }; for (const q of ['lx', 'ly', 'lb', 'rx', 'ry', 'rb']) LAG[q] = .14; for (const q of ['lw', 'rw', 'HL', 'HR', 'lt', 'rt']) LAG[q] = .24;
const swing = k => { k = clamp(k); return ease(k) - .17 * Math.sin(TAU * k) * Math.sin(Math.PI * k); };
function valPose(T) {
  let v = TRACK.pose.v0; for (const k of TRACK.pose.keys) { if (T <= k.t) break; const u = (T - k.t) / k.dur, o = {}; if (u >= 1.3) { v = k.v; continue; }
    for (const q in k.v) { const e = LAG[q] || 0, w = (u - e) / 1.02; o[q] = mix(v[q], k.v[q], q === 'fx' || q === 'gx' || q === 'fa' || q === 'ga' || typeof v[q] !== 'number' ? ease(w) : swing(w)); }
    for (const [q, r, a] of [['fx', 'fy', 0], ['gx', 'gy', .25]]) { const D = Math.abs(k.v[q] - v[q]); if (D > 4 && Math.abs(k.v[r] - v[r]) < 20) o[r] -= Math.min(12, D * .4) * Math.max(0, Math.sin(Math.PI * clamp((u - a) / .7))); } v = o; }
  return v;
}

/* ---------- figures ---------- */
const limb = (g, spr, x, y, a, dark, flip) => { g.save(); g.translate(x, y); g.rotate(a); if (flip) g.scale(-1, 1); spr.paint(g, dark); g.restore(); };
function ik(sx, sy, tx, ty, a, b, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 1, a + b - .5), q = Math.atan2(dy, dx), A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * bend;
  const ex = sx + a * Math.cos(q + A), ey = sy + a * Math.sin(q + A), r = Math.atan2(sy + d * Math.sin(q) - ey, sx + d * Math.cos(q) - ex);
  return { ex, ey, a1: q + A - Math.PI / 2, a2: r - Math.PI / 2, hx: ex + b * Math.cos(r), hy: ey + b * Math.sin(r) };
}
const stepFeet = (ph, w, st) => { const f = p => [Math.cos(p) * st, -Math.max(0, Math.sin(p)) * 26]; const [a, b] = f(ph), [c, d] = f(ph + Math.PI); return { fx: a, fy: -16 + b, gx: c, gy: -16 + d, w }; };
function chain(g, x0, y0, x1, y1, sag, s = 1) {
  const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + sag, L = Math.hypot(x1 - x0, y1 - y0) + sag * 1.2, n = Math.max(3, L / (11 * s) | 0); g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const p = u => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1], [a, b] = p(i / n), [c, d] = p((i + 1) / n), an = Math.atan2(d - b, c - a);
    g.beginPath(); g.ellipse((a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b) * .68, (i % 2 ? 1.6 : 4) * s, an, 0, TAU); g.lineWidth = 4.4 * s; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2 * s; g.strokeStyle = '#b98d4c'; g.stroke(); }
  g.restore();
}
const yz = z => 712 + z * 140, fz = z => .82 + .14 * z;
const faceX = f => Math.abs(f) < .08 ? (f < 0 ? -.08 : .08) : f;
function person(g, set, x, y, s, face, o, T, seat) {
  const D = PDIM, br = Math.sin(T * 1.9 + x), t = (o.t || 0) + br * .01; g.save(); g.translate(x, y); if (!seat) { g.fillStyle = 'rgba(20,8,2,.32)'; g.beginPath(); g.ellipse(0, 2, 62 * s, 9, 0, 0, TAU); g.fill(); } g.scale(faceX(face) * s, s); const py = o.py || -190;
  const c = Math.cos(t), n = Math.sin(t), R = (u, v) => [u * c - v * n, py + u * n + v * c];
  if (!seat) for (const [hx, fx, fy] of [[-D.hipx, o.fx, o.fy], [D.hipx, o.gx, o.gy]]) { const k = ik(hx, py, fx, fy, D.th, D.sh, -1); limb(g, set.shin, k.ex, k.ey, k.a2); limb(g, set.foot, k.hx, k.hy + 2, 0); limb(g, set.thigh, hx, py, k.a1); }
  const arm = (ox, h) => { const [ax, ay] = R(ox, D.shy), k = ik(ax, ay, h[0], h[1], D.up, D.fo, h[2] || 1); limb(g, set.fore, k.ex, k.ey, k.a2); if (h[3]) limb(g, h[3], k.hx + 2, k.hy - 12, h[4] || 0); limb(g, set.upper, ax, ay, k.a1); };
  arm(-D.shx + 6, o.l); limb(g, set.body, 0, py, t); const [nx, ny] = R(2, D.nk); { const f = faceX(o.hf === undefined ? 1 : o.hf); g.save(); g.translate(nx, ny); g.scale(f, 1); g.rotate((t * .5 + (o.h || 0) + br * .015) * Math.sign(f)); set.head.paint(g); g.restore(); } arm(D.shx - 6, o.r); g.restore();
}
const STAND = { fx: -20, fy: -14, gx: 20, gy: -14 };

/* ---------- the shadows on the prison wall ---------- */
function shadows(g, T) {
  const dA = val('dA', T), lA = val('lA', T), kA = val('kA', T), th = val('thorns', T), sway = Math.sin(T * 1.1) * 3 + Math.sin(T * 2.7) * 1.5;
  if (dA > .01) { g.save(); g.globalAlpha = dA; const sk = val('dSink', T), dr = val('draw', T), bf = val('bowFall', T), ab = val('armBreak', T), fl = Math.sin(T * 2.4) * (1 - sk);
    g.translate(178 + sway, 350 + sk * 380 + fl * 6); g.scale(-.97, .97); g.rotate(.34 + sk * .7);
    limb(g, SH.wing, -4, -2, -.62 + fl * .09 - sk * .5);
    let k = ik(6, 66, -78, 176, 80, 80, -.7); limb(g, SH.leg, 6, 66, k.a1); limb(g, SH.leg, k.ex, k.ey, k.a2); limb(g, SH.foot, k.hx, k.hy, 1.1); k = ik(2, 66, -34, 186, 80, 80, -1.1); limb(g, SH.leg, 2, 66, k.a1); limb(g, SH.leg, k.ex, k.ey, k.a2); limb(g, SH.foot, k.hx, k.hy, .9);
    SH.youth.paint(g); const bh = [lerp(128, 60, ab), lerp(-16, 118, ab)]; k = ik(4, -10, bh[0], bh[1], 74, 70, .4); limb(g, SH.arm, 4, -10, k.a1); limb(g, SH.arm, k.ex, k.ey, k.a2); limb(g, SH.hand, k.hx, k.hy, k.a2 + ab * .8);
    const sx = lerp(94, 26, dr), h2 = [lerp(sx, -34, Math.max(bf, ab)), lerp(-16, 104, Math.max(bf, ab))]; k = ik(-10, -8, h2[0], h2[1], 72, 68, 1); limb(g, SH.arm, -10, -8, k.a1); limb(g, SH.arm, k.ex, k.ey, k.a2); limb(g, SH.hand, k.hx, k.hy, k.a2);
    g.save(); g.translate(lerp(134, 150, bf), -16 + bf * bf * 330); g.rotate(bf * 2.2); SH.bow.paint(g); g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(-46, -104); g.lineTo(bf > 0 ? -40 : sx - 134, 0); g.lineTo(-46, 104); g.stroke(); g.restore();
    if (bf < .02) limb(g, SH.arrowA, sx - 4, -16, 0), limb(g, SH.arrowB, sx + 72, -16, 0); else { limb(g, SH.arrowA, 40 - bf * 20, -16 + bf * bf * 300, bf * 1.7); limb(g, SH.arrowB, 112 + bf * 30, -16 + bf * bf * 340, -bf * 2.3); } g.restore(); }
  if (th > .01) { g.save(); g.globalAlpha = Math.min(1, th * 1.4) * .9; g.translate(150, 566); g.scale(1.1, .25 + th * .95); SH.thorns.paint(g); g.restore(); }
  if (lA > .01) { g.save(); g.globalAlpha = lA; const b = val('beckon', T); g.translate(val('lx', T) + sway, 640); g.scale(-1.04, 1.04); g.rotate(Math.sin(T * .8) * .008); SH.gown.paint(g); limb(g, SH.ladyHead, 0, -298, .04 + b * .1 + Math.sin(T * .7) * .03);
    for (const [ox, tx, ty, bn] of [[-14, -58, -196, 1], [2, lerp(52, 112, b), lerp(-190, -286, b) + Math.sin(T * 1.3) * 5 * b, -1]]) { const k = ik(ox, -272, tx, ty, 68, 66, bn); g.save(); limb(g, SH.arm, ox, -272, k.a1); limb(g, SH.arm, k.ex, k.ey, k.a2); limb(g, SH.hand, k.hx, k.hy, k.a2 - (bn < 0 ? b * .7 : 0)); g.restore(); } g.restore(); }
  if (kA > .01) { g.save(); g.globalAlpha = kA; g.translate(24 + sway * .6, 580); g.scale(.97, .97); SH.seated.paint(g); SH.sleeper.paint(g); limb(g, SH.ladyHead, 0, -238, .34); const k = ik(4, -214, 104, -172, 62, 60, 1); limb(g, SH.arm, 4, -214, k.a1); limb(g, SH.arm, k.ex, k.ey, k.a2); limb(g, SH.hand, k.hx, k.hy, k.a2 - .6);
    const q = val('shears', T); g.translate(lerp(450, 246, q), lerp(-300, -188, q)); g.scale(-1, 1); g.rotate(-.55 + Math.sin(T * 5) * .02); SH.shears.paint(g); g.restore(); }
}

/* ---------- the fall of the house ---------- */
const fallTo = (c, t0, y0, y1, G = 1500) => { const d = c - t0; if (d <= 0) return [y0, 0]; const tf = Math.sqrt(Math.max(1, 2 * (y1 - y0) / G)); if (d < tf) return [y0 + G * d * d / 2, d / tf * .85]; const e = d - tf; return [y1 - Math.abs(Math.sin(e * 9)) * 16 * Math.exp(-e * 5), lerp(.85, 1, ease(e / .4))]; };
const SHARD = (() => { const r = rng(55), nx = 8, ny = 3, X = [], out = []; for (let j = 0; j <= ny; j++) { X.push([]); for (let i = 0; i <= nx; i++) X[j].push([-W2 + i * 2 * W2 / nx + (i && i < nx ? (r() - .5) * 90 : 0), 60 + j * 220 + (j && j < ny ? (r() - .5) * 90 : 0)]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i]], x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    out.push({ cx, cy, t: 3 + Math.abs(cx) / 800 + (2 - j) * .35 + r() * .5, rot: (r() - .5) * 1.6, spr: new Sprite(x0 - cx - 4, y0 - cy - 4, x1 - x0 + 8, y1 - y0 + 8, g => { g.translate(-cx, -cy); g.save(); g.clip(P(poly(q))); SET.feastWall.paint(g); g.restore(); g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(P(poly(q))); }) }); } return out; })();
const TRICKLE = (() => { const r = rng(67); return Array.from({ length: 60 }, () => ({ t: -9 + r() * 11.6, x: (r() < .5 ? -1 : 1) * (172 + (r() - .5) * 90) , s: 1 + r() * 3 })); })();
SET.night = new Sprite(-W2, 60, 2 * W2, 660, g => { const q = g.createLinearGradient(0, 60, 0, 700); q.addColorStop(0, '#22304a'); q.addColorStop(1, '#6f7c8c'); g.fillStyle = q; g.fillRect(-W2, 60, 2 * W2, 660); const r = rng(1); g.fillStyle = '#efe6cc'; for (let i = 0; i < 90; i++) { g.globalAlpha = .4 + r() * .6; g.fillRect(-W2 + 2 * W2 * r(), 80 + 380 * r(), 2.4, 2.4); } g.globalAlpha = 1; hatch(g, null, [-W2, 100, -W2, 560, 2 * W2, 0, 9, 1.4], r, .28);
  card(g, [{ d: `M${-W2},640C-700,590 -560,600 -420,628C-300,600 -160,610 -40,632C120,596 300,590 460,622C620,600 800,606 ${W2},630V720H${-W2}Z`, fill: '#3a4554', h: [[-W2, 700, W2, 700, 20, -60, 9, 1.8]] }], 3, 3); });

/* ---------- one picture ---------- */
const Stage = { W: 1600, H: 1000, canvas: null, reduced: false };
const LM = document.createElement('canvas'), SL = document.createElement('canvas');
Stage.resize = (canvas, cssW, cssH, dpr) => {
  Stage.canvas = canvas; canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr); Stage.W = 1000 * cssW / cssH; SCALE = canvas.height / 1000; Stage.hw = Stage.W / 2; Stage.pw = lerp(44, 128, clamp((Stage.W - 1000) / 600));
  Stage.pros = prosceniumSprite(Stage.hw, Stage.pw); Stage.curt = curtainSprite(Stage.hw); Stage.glow = glowSprite(Stage.hw - Stage.pw); LM.width = 200; LM.height = Math.round(200000 / Stage.W); SL.key = '';
};
function pool(g, x, y, rx, ry, col, a) { if (a <= 0) return; g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), c = k => `rgba(${col},${a * k})`; q.addColorStop(0, c(1)); q.addColorStop(.35, c(.62)); q.addColorStop(.7, c(.2)); q.addColorStop(1, c(0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
const ray = (g, spr, a) => { if (a < .004) return; g.save(); while (a > 0) { g.globalAlpha = Math.min(1, a); spr.paint(g); a -= 1; } g.restore(); };

Stage.render = T => {
  const cv = Stage.canvas, g = cv.getContext('2d'), W = Stage.W, hw = Stage.hw, live = Stage.reduced ? 0 : 1, TI = live ? T : 0;
  const c = T - T_.fall, set = val('set', T), out = ease(set * 1.3), inn = ease(set * 1.3 - .3), cam = val('cam', T), warm = val('warm', T);
  const narrow = clamp((1300 - W) / 300), zoom = 1 + (cam[2] - 1) * (1 + narrow * .4), shake = live && c > 0 && c < 8 ? 7 * Math.exp(-Math.pow((c - 3.4) / 1.7, 2)) : 0;
  const drift = live * Math.sin(T * .13) * 14, sx = Math.sin(T * 47) * shake, sy = Math.cos(T * 39) * shake;
  const layer = (d, fn, ctx = g) => { const z = 1 + (zoom - 1) * d; ctx.save(); ctx.translate(hw + sx * d, 560 + sy * d); ctx.scale(z, z); ctx.translate(-(cam[0] + drift) * d, -560 + cam[1] * -d * .6); fn(ctx); ctx.restore(); };
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#3a2c22'; g.fillRect(0, 0, W, 1000);
  const ih = hw - Stage.pw, far = ih - lerp(100, 34, narrow), near = ih - lerp(40, 8, narrow);
  const wings = (spr, x, off, y = 0, rot = 0) => { for (const s of [-1, 1]) { g.save(); g.scale(-s, 1); g.translate(-x - off, y); if (rot) { g.translate(-60, 862); g.rotate(-rot); g.translate(60, -862); } spr.paint(g); g.restore(); } };

  // the back scene is painted on two shutters, which part in the middle and slide off to the sides
  const halves = (d, spr, k) => layer(d, () => { if (!k) return spr.paint(g); for (const s of [-1, 1]) { g.save(); g.translate(s * k * 960, 0); g.beginPath(); g.rect(s < 0 ? -W2 : 0, 0, W2, 1000); g.clip(); spr.paint(g); g.fillStyle = 'rgba(15,6,2,.5)'; g.fillRect(s < 0 ? -9 : 0, spr.y, 9, spr.h); g.fillStyle = EDGE; g.fillRect(s < 0 ? -3 : 0, spr.y, 3, spr.h); g.restore(); } });
  const bank = (d, y, n, a, h, c) => { if (a > .01) layer(d, () => { g.globalAlpha = a; for (const s of [-1, 1]) { g.save(); g.translate(s * (c * 26 - 120), y); g.scale(s * 1.05, h * (.45 + .55 * ease((c - 2) / 3))); BANKS[n].paint(g); g.restore(); } }); };
  if (out > 0) {                                             // ---- the back of the house of the feast stands behind the prison
    layer(.7, () => { if (c > 2.6) { SET.night.paint(g); for (const s of SHARD) { const [y, k] = fallTo(c, s.t, s.cy, s.cy + 1000, 1100); if (y < s.cy + 700) limb(g, s.spr, s.cx, y, s.rot * k); } } else SET.feastWall.paint(g); });
    layer(.75, () => { const k = clamp((c - 3) / 1.1); g.translate(0, 664 + (k > 0 ? k * k * 40 : 0)); g.rotate(k * k * 1.5); if (k < 1) SET.dagon.paint(g); });
    layer(.8, () => SET.feastFloor.paint(g));
    if (c > 2.2) bank(.8, 700, 1, ease((c - 2.3) / 1.2) * (1 - ease((c - 6.5) / 4)) * .95, 1, c);   // light dust behind the figures: they stand dark before it
  }
  if (out < 1) {                                             // ---- the prison
    halves(.7, SET.prisonWall, out); 
    if (T < at(26, .5)) {                                  // the shadows have a small sheet of their own, drawn again 14 times a second
      const q = SCALE / 2.6, tq = live ? STEP(T) : Math.round(T), key = tq + '/' + q; if (key !== SL.key) { SL.key = key; const w = Math.ceil(1000 * q), h = Math.ceil(700 * q); if (SL.width !== w || SL.height !== h) { SL.width = w; SL.height = h; } const s = SL.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, w, h); s.setTransform(q, 0, 0, q, 420 * q, -60 * q); shadows(s, tq); }
      layer(.7, () => { g.beginPath(); g.rect(-W2, 0, 2 * W2, 716); g.clip(); g.globalAlpha = .8; g.globalCompositeOperation = 'multiply'; g.drawImage(SL, -420, 60, SL.width / q, SL.height / q); }); const em = val('ember', T) * val('lA', T); if (em > .01) layer(.7, () => { g.globalCompositeOperation = 'screen'; pool(g, val('lx', T) - 12, 372, 42, 48, '236,92,40', em * (.75 + .15 * Math.sin(T * 7) * live)); }); }
    halves(.8, SET.prisonFloor, out); layer(.8, () => { g.translate(0, -420 * out); SET.vault.paint(g); }); layer(.9, () => wings(SET.prisonWing, far, 520 * out));
    layer(1, () => {
      const a = millAngle(T), g2 = T_.prison + 9, onMill = T < g2, my = yz(MZ), ms = .82, mx = MX + out * 700;
      const beamAt = (b, front) => { if ((Math.sin(b) > 0) !== front) return; const x0 = mx + Math.cos(b) * 40, x1 = mx + Math.cos(b) * 206, y = my - 168 * ms, y0 = y + Math.sin(b) * 8, y1 = y + Math.sin(b) * 40; g.save(); g.lineCap = 'round'; for (const [w, col] of [[21, EDGE], [17, INK], [13, C.wood]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.lineWidth = 1.2; g.strokeStyle = INK; g.beginPath(); g.moveTo(x0, y0 + 3); g.lineTo(x1, y1 + 3); g.moveTo(x0, y0 - 2); g.lineTo(x1 - 40 * Math.cos(b), y1 - 5); g.stroke(); g.restore(); };
      const B = a + .34, u = ease((T - g2) / 2.6), walking = T > g2 && u < 1; let x = MX + 184 * Math.cos(a), z = MZ + .32 * Math.sin(a), f = clamp(-Math.sin(a) * 3.4, -1, 1), p = valPose(STEP(T));
      if (onMill) p = { ...p, ...stepFeet(-millAngle(STEP(T)) * 7.4, 0, 44), px: -14 }; else { x = lerp(x, -212, u); z = lerp(z, .64, u); f = lerp(-1, 1, ease((T - g2 - 2.5) / .55)); if (walking) p = { ...p, ...stepFeet(ease((STEP(T) - g2) / 2.6) * TAU * 1.5, 0, 40 * Math.sin(ease((STEP(T) - g2) / 2.6) * Math.PI)) }; }
      if (T > T_.change + .5) x -= 2000;
      const ch = () => { if (T > T_.change + .5) return; const s = fz(z); chain(g, x + faceX(f) * s * p.fx, yz(z) - 24, mx - 92, my + 6, 26, .95); }, me = () => { ch(); samson(g, x, z, f, p, TI, true, live); };
      const behind = z < MZ; g.save(); g.fillStyle = 'rgba(20,8,2,.35)'; g.beginPath(); g.ellipse(mx, my + 14, 130, 18, 0, 0, TAU); g.fill(); g.restore();
      beamAt(B, false); beamAt(B + Math.PI, false); if (behind) me();
      g.save(); g.translate(mx, my); g.scale(ms, ms); SET.mill.paint(g); g.strokeStyle = INK; for (let k = 0; k < 9; k++) { const q = B + k * TAU / 9, sn = Math.cos(q), cs = Math.sin(q); if (cs < .05) continue; g.lineWidth = 2.2 * cs + .4; g.beginPath(); g.moveTo(82 * sn, -262 + 14 * cs); g.quadraticCurveTo(66 * sn, -214, 46 * sn, -182 + 5 * cs); g.moveTo(46 * sn, -152 + 5 * cs); g.quadraticCurveTo(60 * sn, -112, 85 * sn, -78 + 14 * cs); g.stroke(); } g.restore();
      beamAt(B, true); beamAt(B + Math.PI, true); if (!behind) me();
      g.save(); g.translate(-342, 474 - out * 600); g.rotate(live * Math.sin(T * .9) * .02); SET.lamp.paint(g); const lp = val('lamp', T); if (lp > .02) { const fl = 1 + live * (.1 * Math.sin(T * 9) + .07 * Math.sin(T * 17)); g.globalAlpha = clamp(lp * 1.6); g.fillStyle = '#f6b64a'; g.beginPath(); g.moveTo(31, -15); g.quadraticCurveTo(22, -30 * fl, 33, -46 * fl * (.6 + lp * .4)); g.quadraticCurveTo(45, -28, 35, -15); g.fill(); g.fillStyle = '#fff0c0'; g.beginPath(); g.ellipse(33, -22, 3, 7, 0, 0, TAU); g.fill(); } g.restore();
    });
    layer(1.15, () => wings(SET.prisonWing, near + 22, 620 * out));
  }
  if (inn > 0) {                                             // ---- the house of the feast
    const up = -760 * (1 - inn), side = 640 * (1 - inn);
    layer(.9, () => wings(SET.feastWing, far + 14, side + ease((c - 4.4) / 2.6) * 60, 0, ease((c - 4) / 2.4) * -.16));
    layer(1, () => {
      const push = val('push', T), PX = 172;
      for (const s of [-1, 1]) {                               // the pillars
        const hd = (PIL.bot - PIL.top) / DRUMS; g.save(); g.translate(s * PX, up); const gone = c > 2.1;
        for (let i = DRUMS - 1; i >= 0; i--) { const y0 = PIL.top + hd * (i + .5), b = push * push * Math.sin(Math.PI * (i + .6) / DRUMS) * 40 * s, j = push > .15 ? ((i * 37 % 7) / 7 - .5) * push * 14 : 0; let x = b + j, y = y0, r = push * push * .12 * s * (i % 2 ? 1 : -.7);
          if (gone) { const [yy, k] = fallTo(c, 2.1 + (DRUMS - i) * .07 + (s > 0 ? .16 : 0), y0, 800 + (i % 3) * 16); y = yy; x += k * s * (40 + i * 46) * (i % 2 ? 1 : .35); r += k * s * (1.2 + i * .5); } if (c < 8) limb(g, SET.drums[i], x, y, r); }
        if (c < 8) { g.save(); g.translate(0, 762); SET.pbase.paint(g); g.restore(); if (!gone) { g.save(); g.translate(push * 5 * s, 354); SET.capital.paint(g); g.restore(); } } g.restore();
      }
      SET.gallery.forEach((q, i) => { const x0 = GAL.x + GAL.w * (i + .5), mid = i === 1 || i === 2, sag = push * push * (mid ? 9 : 3), [y, k] = fallTo(c, mid ? 2.35 + i * .08 : 2.9 + i * .1, 296 + sag, 770, 1300); if (c < 6.4) { g.save(); g.globalAlpha = 1 - ease((c - 5) / 1.2); g.translate(x0 + k * (x0 * .12), y + up + live * (val('gLaugh', T - i * .3) * Math.abs(Math.sin(T * 5.5 + i * 2)) * -3 + val('gAlarm', T - i * .15) * Math.sin(T * 17 + i) * 2)); g.rotate((mid ? (i === 1 ? .012 : -.012) * push * push * 4 : 0) + k * [.5, -.34, .4, -.55][i]); q.paint(g); g.restore(); } });
      const go = ease((c - 3) / 1.2);
      if (c < 5.4) for (const s of [-1, 1]) {                    // the tables
        const tx = s * (364 + side * 1.1), ty = yz(.42); g.save(); g.globalAlpha = 1 - ease((c - 4.8) / .6); g.translate(tx, ty); g.rotate(go * s * .22); g.translate(-tx, -ty + go * 60);
        [-88, 0, 88].forEach((o, i) => { const n = (s < 0 ? 0 : 3) + i, q = REACT[n], t = T - q.d, v = m => val(m, t), cup = v('gCup') * (1 - .25 * (n % 3 === 1)), dr = v('gDrink') * (n % 2 ? .9 : 1), lg = v('gLaugh') * q.laugh, pt = v('gPoint') * q.point, un = v('gUneasy'), al = v('gAlarm') * (.8 + .2 * (n % 2)), ha = live * Math.sin(T * (6.2 + n * .37) + n * 1.7) * lg, sway = live * Math.sin(T * (.8 + n * .07) + n * 2) * (1 - un);
          // the head: to the door when he is led in, to a neighbour in the last lines
          const door = s < 0 ? v('gTurn') : 0, side = n % 3 === 0 ? 0 : un * (1 - al), hf = lerp(lerp(1, -1, door), n % 3 === 1 ? -1 : 1, side), X = [lerp(62, 74, cup), lerp(-232, -346, cup)], D = [46, -352], A = [58 + 8 * (n % 2), -446 + live * Math.sin(T * 11 + n) * 10 * al];
          const rx = lerp(lerp(X[0], D[0], dr), A[0], al), ry = lerp(lerp(X[1], D[1], dr), A[1], al) + ha * 5 + un * 6, L = [34 + 6 * (n % 3), -214], q2 = [lerp(lerp(L[0], 122, pt), -52, al), lerp(lerp(L[1], -304, pt), -424, al)];
          person(g, GUESTS[n], tx + s * (o + un * 5 + al * 16), ty + 74 - Math.abs(ha) * 5 - al * 34, .82, -s, { py: -190, t: -.03 + sway * .025 - lg * .07 + ha * .025 - un * .1 - al * .2 + pt * .08, h: -.04 - lg * .16 + ha * .05 - dr * .22 + un * .1 - al * .12, hf, l: [q2[0], q2[1], pt > .5 ? -1 : 1], r: [rx, ry, 1, al > .45 ? null : GOBLET, -dr * 1.1 + ha * .1] }, TI + n, true); });
        g.save(); g.translate(tx, ty + 14); SET.table.paint(g); g.restore(); g.restore();
      }
      const p0 = valPose(STEP(T)), w = val('walk', STEP(T)), Sx = val('sx', T), feet = stepFeet((val('sx', STEP(T)) + 960) / 34, 0, 40), P2 = { ...p0 }; if (w > .01) for (const k of ['fx', 'fy', 'gx', 'gy']) P2[k] = lerp(p0[k], feet[k], w);
      const ph = val('push', STEP(T)) ** 2 * 40 * .9; if (ph > 1 && c < 2.1) { P2.lx -= ph * .8; P2.rx += ph * .8; }
      const ex = val('ex', T); if (ex < 850) { const v = Math.abs(ex - val('ex', T - .1)) > .4 ? 1 : 0, q = stepFeet(ex / 24, 0, 30), e = val('ecall', T); person(g, ENVOY, ex, yz(.8), .92, val('ef', T), { ...(v ? q : STAND), t: -.02, h: -e * .14, l: [lerp(24, 116, e), lerp(-200, -338, e), e > .5 ? -1 : 1], r: [58, -232, 1, STAFF, 0] }, TI); }
      const bx = val('bx', T), bv = val('bwalk', T), guide = val('guide', T), hold = val('hold', T), bz = lerp(.62, .86, clamp((bx - 92) / 90)), bs = .76, by = yz(bz);
      const boy = () => { if (bx > 850 || bx < -860 || c > 3) return; const q = stepFeet(bx / 22, 0, 26), fc = val('boyF', T), toL = (X, Y) => [(X - bx) / (bs * faceX(fc)), (Y - by) / bs]; const o = { t: .02, h: -.05 }; for (const k in STAND) o[k] = lerp(STAND[k], q[k], bv);
        const s = fz(.5), hand = [Sx + s * P2.rx, yz(.5) + s * (P2.ry - 8)], away = clamp((bx - 100) / 80), h = clamp(hold + guide) * (1 - away), A = toL(hand[0] + (guide > hold ? 10 : 8), hand[1] + 14); o.l = mix([-20, -168, 1], [A[0], A[1], 1], fc > 0 ? h : 0); o.r = mix([24, -172, 1], [A[0], A[1], 1], fc > 0 ? 0 : h); o.h = -.05 - guide * .2; person(g, BOY, bx, by, bs, fc, o, TI); };
      if (bz < .7 && guide < .5 && hold > .5) boy();
      if (c < 5.6 && T > T_.bring) { g.save(); g.globalAlpha = 1 - ease((c - 4.9) / .7); samson(g, Sx, .5, val('face', T), P2, TI, false, live); g.restore(); }
      if (!(bz < .7 && guide < .5 && hold > .5)) boy();
      if (c > 3.4) { const k = ease((c - 3.4) / 2.6); g.save(); g.translate(0, 812 + (1 - k) * 190); g.beginPath(); g.rect(-900, -700, 1800, 760 - (1 - k) * 190); g.clip(); g.scale(1, .55 + .45 * k); SET.rubble.paint(g); g.restore(); if (k > .8) { g.save(); g.globalAlpha = ease((k - .8) * 5); chain(g, -62, 648, 34, 716, 34, 1.5); limb(g, SET.cuff, 38, 726, -.5); g.restore(); } }
      g.fillStyle = '#d9c7a0'; for (const q of TRICKLE) { const d = c - q.t; if (d > 0 && d < .9 && live) { g.globalAlpha = .8 * (1 - d); g.fillRect(q.x, 340 + 700 * d * d, q.s, q.s * 2.2); } } g.globalAlpha = 1;
    });
    layer(1.15, () => wings(SET.feastWing, near + 40, side * 1.2 + ease((c - 4.8) / 2.6) * 90, 0, ease((c - 4.4) / 2.6) * -.1));
    if (c > 2.2) { const puff = (t, x, y, w) => { const d = c - t; if (d > 0 && d < 2.6) { const k = d / 2.6, q = w * (.4 + Math.sqrt(k)); g.globalAlpha = Math.min(1, d * 5) * (1 - k) * .8; g.drawImage(PUFF.get(), x - q, y - q * .7 - k * 40, 2 * q, 1.4 * q); } };
      layer(1.02, () => { puff(2.75, -190, 800, 150); puff(2.9, 200, 800, 150); puff(3.1, -70, 790, 170); puff(3.25, 90, 790, 170); puff(3.75, -390, 800, 170); puff(3.9, 390, 800, 170); g.globalAlpha = 1; });
      bank(1.05, 846, 0, ease((c - 2.6) / 1.4) * (1 - ease((c - 5.6) / 4)) * .8, .62, c); bank(1.12, 880, 1, ease((c - 3) / 1.6) * (1 - ease((c - 6.6) / 4.6)) * .55, .5, c + 2); }
  }
  // ---- light: a small picture of light and dark, multiplied over the stage
  { const L = LM.getContext('2d'), am = val('amb', T), k = LM.width / W, lp = val('lamp', T), fl = 1 + live * (.05 * Math.sin(T * 9) + .04 * Math.sin(T * 13.7)), sh = val('shaft', T), halo = val('halo', T), moon = val('moon', T); L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.fillStyle = `rgb(${am.map(v => v * 255 | 0)})`; L.fillRect(0, 0, LM.width, LM.height); L.globalCompositeOperation = 'lighter'; L.setTransform(k, 0, 0, k, 0, 0);
    layer(1, () => { if (out < 1) { const o = 1 - out; pool(L, -310, 450, 420 * fl, 420 * fl, '255,170,88', lp * .62 * o); pool(L, 170, 380, 480, 400, '255,190,120', lp * .72 * o); pool(L, -210, 640, 330, 330, '255,200,140', (.2 + lp * .22) * o * (T < at(39, .7) ? 1 : 1 - ease((T - at(39, .7)) / 2.4))); ray(L, BEAM.cell, sh * 1.15 * o); pool(L, -80, 250, 110, 120, '214,226,240', sh * .8 * o); }
      pool(L, 0, 520, 760, 520, '255,196,120', warm * .7); pool(L, -480, 620, 380, 420, '255,170,90', warm * .5); pool(L, 480, 620, 380, 420, '255,170,90', warm * .5); pool(L, 0, 560, 250, 360, '255,240,214', halo * .75); ray(L, BEAM.moon, moon * .95); pool(L, 0, 720, 460, 200, '200,215,245', moon * .45); }, L);
    pool(L, hw, 930, hw * 1.1, 330, '255,180,96', .42 * (1 - moon * .75)); g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(LM, 0, 0, W, 1000); g.restore();
    layer(1, () => { g.globalCompositeOperation = 'screen'; if (out < 1) { ray(g, BEAM.cellAir, sh * .3 * (1 - out)); pool(g, -309, 440, 90, 90, '255,170,70', lp * .55 * fl * (1 - out)); } ray(g, BEAM.moonAir, moon * .26);
      const mo = Math.max(moon, (1 - out) * sh); if (mo > .3) { g.fillStyle = '#fff3d8'; for (let i = 0; i < 26; i++) { const q = (i * .618 + TI * .011 * (1 + i % 3)) % 1, y = 300 + q * 500, x = (out < 1 ? -80 - (y - 250) * .26 : 120 - (y - 120) * .155) + Math.sin(i * 9 + TI * .3) * (30 + q * 110); g.globalAlpha = mo * .5 * Math.sin(q * Math.PI); g.fillRect(x, y, 2.2, 2.2); } } });
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const cu = val('curtain', T); if (cu > .002) { g.save(); g.translate(hw, -900 * (1 - cu)); Stage.curt.paint(g); g.restore(); }
  g.save(); g.translate(hw, 0); Stage.pros.paint(g); g.globalCompositeOperation = 'screen'; g.globalAlpha = (.92 + live * .08 * Math.sin(T * 6)) * (1 - val('moon', T) * .6); Stage.glow.paint(g); g.restore();
};
for (const k in TRACK) TRACK[k].keys.sort((a, b) => a.t - b.t);
