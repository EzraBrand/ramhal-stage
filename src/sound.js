/* Quiet synthesized sound, off until it is asked for. The notes are a function of the time T, like the picture:
   a slow falling bass (D C B-flat A) under the prison and the monologue, a small dance at the feast, a low noise at the fall. */
const Sound = (() => {
  let ac = null, out = null, on = false, bus = null, next = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), BAR = 4;
  const dance = T => T > T_.feast - 1 && T < T_.bring + 4, falling = T => T >= T_.fall && T < T_.fall + 9, mute = T => T < 1 || T >= T_.fall || (T > T_.change - .5 && T < T_.feast - 1);
  function events(a, b) {                                     // the notes that begin between a and b
    const ev = [];
    for (let n = Math.ceil(a / .5); n * .5 < b; n++) { const t = n * .5; if (mute(t)) continue;
      if (dance(t)) { const k = n % 6, bar = Math.floor(n / 6) % 4, root = [50, 55, 57, 50][bar], tune = [[74, 0, 77, 76, 74, 73], [74, 0, 70, 72, 74, 0], [73, 0, 76, 74, 73, 71], [74, 69, 66, 62, 0, 0]][bar]; if (k % 2 === 0) ev.push([t, k ? root + 12 : root, .5, k ? .05 : .09, 'pluck']); if (tune[k]) ev.push([t, tune[k], .5, .05, 'pluck']); if (k === 0 || k === 4) ev.push([t, 0, .08, .025, 'tap']); }
      else { const step = n % (2 * BAR), bar = Math.floor(n / (2 * BAR)) % 4, root = [50, 48, 46, 45][bar], ch = [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64]][bar]; if (step === 0) ev.push([t, root - 12, BAR * 1.05, .075, 'bow'], [t, root, BAR * 1.05, .04, 'bow']); if (step >= 2 && step <= 6 && step % 2 === 0) ev.push([t, ch[step / 2 - 1], 1.8, .028, 'pluck']); } }
    if (a <= T_.fall && b > T_.fall) ev.push([T_.fall, 0, 10, .5, 'rumble']);
    return ev;
  }
  function voice(when, m, dur, vol, kind) {
    const g = ac.createGain(); g.connect(bus);
    if (kind === 'tap' || kind === 'rumble') { const len = kind === 'tap' ? .1 : dur, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0), r = rng(5); let y = 0; for (let i = 0; i < d.length; i++) { y = kind === 'tap' ? r() * 2 - 1 : y * .985 + (r() * 2 - 1) * .09; d[i] = y; } const s = ac.createBufferSource(); s.buffer = buf; s.connect(g); if (kind === 'tap') { g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(.0005, when + .09); } else { g.gain.setValueAtTime(.001, when); g.gain.linearRampToValueAtTime(vol, when + 3); g.gain.exponentialRampToValueAtTime(.001, when + dur); } s.start(when); return; }
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.connect(g); f.frequency.value = kind === 'bow' ? 520 : 2600;
    for (const de of kind === 'bow' ? [-4, 4] : [0]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = de; o.connect(f); o.start(when); o.stop(when + dur + .5); }
    if (kind === 'bow') { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .8); g.gain.setValueAtTime(vol, when + dur - .7); g.gain.linearRampToValueAtTime(0, when + dur + .4); } else { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .008); g.gain.exponentialRampToValueAtTime(.0004, when + dur * 1.2 + .3); f.frequency.setValueAtTime(2800, when); f.frequency.exponentialRampToValueAtTime(500, when + dur); }
  }
  const cut = () => { if (!ac) return; const old = bus; if (old) { old.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => old.disconnect(), 400); } bus = ac.createGain(); bus.connect(out); next = -1; };
  return {
    toggle() { on = !on; if (on && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); } if (ac) { on ? ac.resume() : 0; cut(); } return on; },
    reset: () => cut(),                                       // after a jump, a pause or a change of speed
    tick(T, rate) { if (!on || !ac) return; if (next < T || next > T + 2) next = T; const b = T + .35 * rate; if (b <= next) return; for (const [t, m, d, v, k] of events(next, b)) voice(ac.currentTime + Math.max(0, t - T) / rate, m, d / rate, v, k); next = b; },
    events, get on() { return on; },
  };
})();
