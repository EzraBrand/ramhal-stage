/* Samson's attitudes, in the order of the play. x to the side he faces, y up from the floor (negative). */
const KN = { py: -124, fx: -108, fy: -50, fa: 1.22, gx: 54, gy: -17, px: -2 };                       // one knee down
const PIL_ = { sw: 1, pt: 0, sh: 0, hf: 2, kl: 1, dl: -1, fx: -46, gx: 46, lb: -1, rb: 1, lt: 1, rt: -1, HL: HO, HR: HO, lw: -.2, rw: .2 }; // between the pillars
const POSE = {
  stand: base,
  grind: pose({ px: -30, py: -211, pt: .2, t: .62, h: -.1, hf: 9, lx: 88, ly: -200, lb: 1, rx: 108, ry: -194, rb: 1, lw: -.7, rw: -.7, HL: HF, HR: HF, up: 6 }),
  // rage at Desire
  accuse: pose({ px: 10, py: -215, pt: .02, t: .16, h: -.2, hf: 12, sh: -.1, rx: 226, ry: -372, rb: 1, rw: 0, HR: HP, rt: 1, lx: -74, ly: -214, lb: 1, lw: -.3, HL: HF, fx: -72, fa: .12, gx: 54, up: 2 }),
  press: pose({ px: 14, py: -210, pt: .06, t: .26, h: .06, hf: 13, rx: 196, ry: -222, rb: 1, rw: .1, HR: HP, lx: -66, ly: -218, lb: 1, HL: HF, fx: -74, fa: .12, gx: 58 }),
  wind: pose({ px: -12, py: -217, pt: -.08, t: -.2, h: -.1, hf: 4, sh: -.16, rx: 60, ry: -500, rb: 1, rw: .1, HR: HF, lx: -90, ly: -250, lb: 1, HL: HF, fx: -58, gx: 48, up: 8 }),
  strike: pose({ px: 20, py: -190, pt: .12, t: .44, h: -.08, hf: 14, rx: 206, ry: -238, rb: 1, rw: 0, HR: HF, lx: -58, ly: -212, lb: 1, HL: HF, fx: -84, fa: .2, gx: 70 }),
  spent: pose({ px: 0, py: -216, pt: .02, t: .2, h: .32, hf: 12, rx: 92, ry: -196, lx: -40, ly: -190, sh: .06, up: -9 }),
  day: pose({ px: -6, py: -219, pt: -.06, t: -.04, h: .12, hf: 4, rx: 104, ry: -398, rb: 1, rw: -1.25, rt: 1, HR: HO, lx: -76, ly: -214, HL: HF, fx: -50, gx: 34, up: 2 }),
  // contempt for Delilah
  wide: pose({ px: 0, py: -216, pt: 0, t: 0, h: -.24, hf: 8, sw: .95, rx: 184, ry: -302, rb: 1, rw: .5, HR: HO, rt: -1, lx: -166, ly: -272, lb: -1, lw: -.3, HL: HO, fx: -62, gx: 50, up: 3 }),
  spurn: pose({ px: -16, py: -218, pt: -.1, t: -.17, h: -.16, hf: 0, sh: -.06, rx: 186, ry: -254, rb: 1, rw: .5, HR: HO, rt: -1, lx: -92, ly: -218, lb: 1, HL: HF, fx: -56, gx: 40 }),
  drawn: pose({ px: 16, py: -214, pt: .06, t: .22, h: -.12, hf: 13, rx: 212, ry: -312, rb: 1, rw: -.15, HR: HO, rt: -1, lx: -34, ly: -214, lb: 1, fx: -70, fa: .15, gx: 52, up: -4 }),
  recoil: pose({ px: -24, py: -214, pt: -.12, t: -.24, h: .1, hf: 2, sh: .08, rx: 132, ry: -326, rb: 1, rw: -.75, HR: HO, rt: 1, lx: -112, ly: -240, lb: 1, HL: HO, fx: -66, gx: 34, up: 4 }),
  heart: pose({ px: -4, py: -216, pt: 0, t: .12, h: .3, hf: 9, rx: 26, ry: -262, rb: -1, rw: .5, HR: HF, lx: -72, ly: -204, lb: 1, HL: HF, fx: -46, gx: 32, up: -4 }),
  // shame
  told: pose({ px: -4, py: -213, pt: .05, t: .26, h: .46, hf: 14, rx: 112, ry: -206, rb: -1, rw: .1, HR: HO, rt: -1, lx: -36, ly: -188, sh: .1, up: -12 }),
  sink: pose({ ...KN, py: -132, pt: .1, t: .34, h: .5, hf: 14, rx: 88, ry: -138, rb: -1, lx: -30, ly: -122, up: -13, sh: .08 }),
  sinned: pose({ ...KN, pt: .02, t: .14, h: .34, hf: 9, rx: 22, ry: -178, rb: -1, rw: .6, HR: HO, lx: -76, ly: -122, lb: 1, up: -8 }),
  rock: pose({ ...KN, pt: -.04, t: -.1, h: -.46, hf: 2, rx: 124, ry: -196, rb: 1, rw: -.5, HR: HO, rt: -1, lx: -104, ly: -164, lb: 1, lw: .4, HL: HO, sw: .92 }),
  forgot: pose({ ...KN, py: -121, pt: .1, t: .32, h: .52, hf: 13, rx: 80, ry: -128, rb: -1, lx: -40, ly: -116, up: -12 }),
  rejoice: pose({ ...KN, pt: -.02, t: 0, h: -.18, hf: 6, rx: 168, ry: -258, rb: -1, rw: .2, HR: HO, rt: -1, lx: -72, ly: -124, up: 0 }),
  broken: pose({ ...KN, pt: .04, t: .17, h: .4, hf: 10, rx: 122, ry: -150, rb: -1, rw: -.2, HR: HC, lx: 62, ly: -140, lb: 1, lw: -.3, up: -8 }),
  fist: pose({ ...KN, py: -130, pt: -.06, t: -.12, h: -.26, hf: 4, sh: -.14, rx: 128, ry: -402, rb: 1, rw: 0, HR: HF, lx: -86, ly: -148, lb: 1, HL: HF, up: 6 }),
  // despair
  breast: pose({ ...KN, pt: .02, t: .1, h: .22, hf: 8, rx: 18, ry: -186, rb: -1, rw: .7, HR: HF, lx: -74, ly: -124, up: -5 }),
  low: pose({ px: -44, py: -112, fx: -112, fy: -50, fa: 1.25, gx: -84, gy: -50, ga: 1.25, pt: .5, t: .98, h: .62, hf: 16, rx: 96, ry: -34, rb: -1, rw: -.9, HR: HO, lx: 44, ly: -30, lb: 1, lw: -.9, HL: HO, up: 2 }),
  why: pose({ px: -40, py: -116, fx: -110, fy: -50, fa: 1.25, gx: -80, gy: -50, ga: 1.25, pt: .22, t: .3, h: -.2, hf: 9, rx: 88, ry: -72, rb: -1, HR: HO, rw: -.4, lx: -16, ly: -76, lb: 1, up: -6 }),
  // the feast: led in, broken
  led: pose({ py: -214, pt: .08, t: .3, h: .3, hf: 13, rx: 148, ry: -250, rb: 1, rw: .1, HR: HO, rt: -1, lx: -40, ly: -190, up: -10, sh: .05 }),
  between: pose({ ...PIL_, py: -213, t: .1, h: .34, hf: 10, lx: -78, ly: -194, rx: 82, ry: -194, lb: 1, rb: -1, HL: HC, HR: HC, lw: 0, rw: 0, lt: -1, rt: 1, up: -11, fx: -36, gx: 36 }),
  feelR: pose({ ...PIL_, py: -213, t: .1, h: .22, hf: 9, lx: -78, ly: -194, lb: 1, HL: HC, lt: -1, lw: 0, rx: 158, ry: -318, up: -6, fx: -38, gx: 40 }),
  lean: pose({ ...PIL_, py: -214, t: .05, h: .34, hf: 8, lx: -154, ly: -322, rx: 158, ry: -322, up: -7, fx: -42, gx: 42 }),
  pray: pose({ ...PIL_, py: -219, t: -.03, h: -.5, hf: 0, lx: -156, ly: -346, rx: 156, ry: -346, up: -1, fx: -42, gx: 42 }),
  sunk: pose({ ...PIL_, py: -207, t: .1, h: .56, hf: 12, lx: -156, ly: -296, rx: 158, ry: -296, up: -13, fx: -46, gx: 46 }),
  rise: pose({ ...PIL_, py: -222, t: 0, h: .04, hf: 3, lx: -158, ly: -352, rx: 158, ry: -352, up: 2, fx: -50, gx: 50 }),
  set: pose({ ...PIL_, py: -215, t: 0, h: -.12, hf: 1, lx: -160, ly: -362, rx: 160, ry: -362, up: 5, fx: -66, gx: 66 }),
  push: pose({ ...PIL_, py: -184, t: .02, h: .3, hf: 6, lx: -172, ly: -334, rx: 172, ry: -334, up: 7, fx: -92, gx: 92 }),
  last: pose({ ...PIL_, py: -204, t: -.02, h: -.48, hf: -1, lx: -178, ly: -354, rx: 178, ry: -354, up: 7, fx: -88, gx: 88 }),
  bow: pose({ ...PIL_, py: -158, pt: .12, t: .5, h: .3, hf: 10, lx: -160, ly: -250, rx: 176, ry: -230, fx: -92, gx: 92 }),
  down: pose({ px: -10, py: -118, pt: .4, t: .86, h: .4, hf: 14, fx: -112, fy: -48, fa: 1.2, gx: 78, lx: -96, ly: -60, lb: 1, rx: 132, ry: -46, rb: -1, HL: HO, HR: HO }),
};
