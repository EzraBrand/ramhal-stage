/* The page: subtitles, controls, the list of lines. */
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
const heb = (tag, text, cls = 'he') => { const x = el(tag, cls, text); x.lang = 'he'; x.dir = 'rtl'; return x; };
let T = 0, playing = false, rate = 1, resume = null, shown = null, last = 0, dirty = true, words = [], refsOn = false, wasT = -1;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let motion = !mq.matches;
const SCENES = [['Prison', c => c.type === 'stage'], ['Feast', c => c.row != null && ROWS[c.row].scene === 7], ['Pillars', c => c.type === 'spoken'], ['Fall', c => c.type === 'collapse']].map(([name, f]) => ({ name, c: CUES.find(f) }));
/* a jump while the play is paused shows the line in the middle of its gesture; "Play" then starts at its first word */
const still = c => c.type === 'open' ? c.t0 : c.t0 + (c.type === 'collapse' ? 3.5 : c.dur * .72);
const picture = () => { if (motion) return T; const c = cueAt(T), d = T - c.t0; return c.type === 'open' ? (d < 2.5 ? 0 : c.t0 + c.dur) : c.type === 'collapse' ? c.t0 + (d < 3 ? 1.6 : d < 10 ? 3.5 : 16.5) : c.type === 'end' ? c.t0 + (d < 3 ? 0 : c.dur) : c.type === 'change' ? c.t0 + (d < 4 ? 0 : c.dur) : c.type === 'stage' && ROWS[c.row].scene === 6 ? c.t0 + 4 : still(c); };

function subtitle(c) {
  shown = c; words = []; const he = $('he'), en = $('en'), who = $('who'), refs = $('refs'), r = c.row != null ? ROWS[c.row] : null;
  he.replaceChildren(); en.replaceChildren(); who.replaceChildren(); refs.replaceChildren(); $('book').className = 'book' + (!r ? ' ours' : r.kind === 'stage' ? ' stage' : '');
  if (!r) { who.textContent = 'On the stage'; en.textContent = c.note; }
  else {
    if (r.speaker) { who.append(r.speaker.en, heb('span', r.speaker.he)); }
    if (r.dirHe) { he.append(heb('span', r.dirHe + ' ', 'dir')); en.append(el('i', 'dir', r.dirEn + ' ')); }
    if (r.kind === 'stage') { he.textContent = r.he; en.textContent = r.en; }
    else { const parts = r.he.split(/\s+/), n = parts.map(w => letters(w) + .8), sum = n.reduce((a, b) => a + b); let k = 0; parts.forEach((w, i) => { const s = el('span', 'w', w); he.append(s, i < parts.length - 1 ? ' ' : ''); words.push({ s, a: c.t0 + .2 + c.dur * .8 * k / sum, b: c.t0 + .2 + c.dur * .8 * (k + n[i]) / sum }); k += n[i]; }); en.append(r.en); }
    refs.textContent = r.refs.join(' · '); if (r.note) refs.append(el('span', 'note', r.note));
  }
  refs.hidden = !refsOn || !refs.childNodes.length;
  for (const b of document.querySelectorAll('.script [aria-current]')) b.removeAttribute('aria-current');
  const b = document.querySelector(`.script [data-cue="${c.i}"]`); if (b) { b.setAttribute('aria-current', 'true'); const box = $('script'), top = b.offsetTop - box.clientHeight * .4; box.scrollTo({ top, behavior: motion && playing ? 'smooth' : 'auto' }); }
  let k = 0; SCENES.forEach((s, i) => { if (c.t0 >= s.c.t0) k = i; }); [...$('scenes').children].forEach((x, i) => x.setAttribute('aria-current', i === k));
}
function draw() {
  const c = cueAt(T); if (c !== shown) subtitle(c);
  for (const w of words) { const full = !playing && resume != null; w.s.className = 'w' + (full || T >= w.b ? ' on' : T >= w.a ? ' now' : ''); }
  $('seek').value = Math.round(T / TOTAL * 1000); $('begin').hidden = playing || T > 0;
  const p = picture(); if (dirty || p !== wasT) { Stage.reduced = !motion; Stage.render(p); wasT = p; } dirty = false;
}
let quality = 1, slow = 0, frames = 0;                       // a slow machine gets a picture with fewer points
function watch(ms) { if (ms > 200) return; frames++; if (ms > 45) slow++; if (frames >= 60) { if (slow > 36 && quality > .5) { quality -= .25; layout(); } frames = slow = 0; } }
function frame(now) { if (!playing) return; watch(now - last); const dt = Math.min(.25, (now - last) / 1000); last = now; T += dt * rate; if (T >= TOTAL) { T = TOTAL; setPlay(false); } Sound.tick(T, rate); draw(); if (playing) requestAnimationFrame(frame); }
function setPlay(p) {
  if (p && T >= TOTAL) T = 0; if (p && resume != null) { T = resume; } resume = null; if (p === playing) return; playing = p; $('play').textContent = p ? 'Pause' : 'Play'; Sound.reset(); if (p) { last = performance.now(); requestAnimationFrame(frame); } else draw();
}
function go(c) { ready(c); if (playing) { T = c.t0; resume = null; } else { T = still(c); resume = c.t0; } Sound.reset(); dirty = true; draw(); }
const step = d => { const c = cueAt(T); go(CUES[clamp(c.i + d, 0, CUES.length - 1)]); };
function toggleRefs() { refsOn = !refsOn; $('sources').setAttribute('aria-pressed', refsOn); subtitle(shown); draw(); }
function toggleSound() { $('sound').setAttribute('aria-pressed', Sound.toggle()); }
/* draw the cards of the later scenes in idle moments, so that no picture waits for them */
let warming = 0;
const people = [BOY, ENVOY, ...GUESTS].flatMap(p => [p.body, p.head, p.upper, p.fore, p.thigh, p.shin, p.foot]), FEAST = [SET.feastWall, SET.feastFloor, SET.dagon, SET.feastWing, ...SET.drums, SET.capital, SET.pbase, ...SET.gallery, SET.table, ...people, GOBLET, STAFF], FALL = [SET.night, ...SHARD.map(s => s.spr), ...BANKS, PUFF, SET.rubble, SET.cuff, BEAM.moon, BEAM.moonAir];
const cards = () => [...new Set([...Object.values(SAM), ...Object.values(SH), BEAM.cell, BEAM.cellAir, ...FEAST, ...FALL, ...Object.values(SET).flat()])];
/* before a jump into the feast or the fall, its cards are made ready at once */
function ready(c) { if (c.scene === 7) for (const s of [...FEAST, ...(c.t0 >= at(70) ? FALL : [])]) s.get(); }
function warm() { const all = cards(), me = ++warming, idle = window.requestIdleCallback || (f => setTimeout(f, 30)); const next = () => { if (me !== warming || !all.length) return; all.shift().get(); idle(next); }; idle(next); }
function layout() { const h = $('house').getBoundingClientRect(); if (h.width < 10) return; const H = h.height, w = Math.min(h.width, H * 1.95); $('cv').style.width = w + 'px'; $('cv').style.margin = '0 auto'; Stage.resize($('cv'), w, H, Math.min(devicePixelRatio || 1, 2.5) * quality); warm(); dirty = true; draw(); }

{ // the list of lines
  const box = $('script'); let who = null;
  for (const c of CUES) { if (c.row == null) { if (c.type === 'collapse') { box.append(el('h2', '', 'After the text')); const b = el('button', 'dirrow'); b.type = 'button'; b.dataset.cue = c.i; b.append(el('span', 'no', ''), el('span', 'e', 'The fall of the house (Judges 16:30), without words')); b.onclick = () => go(c); box.append(b); } continue; }
    const r = ROWS[c.row]; if (c.row && ROWS[c.row - 1].kind === 'scene') { const s = ROWS[c.row - 1], h = el('h2', '', s.en + ' '); box.append(h); who = null; }
    if (r.speaker && (ROWS[c.row - 1].kind === 'speaker')) { const h = el('h3'); h.append(el('span', '', r.speaker.en), heb('span', r.speaker.he)); box.append(h); }
    const b = el('button', r.kind === 'stage' ? 'dirrow' : ''); b.type = 'button'; b.dataset.cue = c.i; b.append(el('span', 'no', r.n || ''), heb('span', (r.dirHe ? r.dirHe + ' ' : '') + r.he), el('span', 'e', (r.dirEn ? r.dirEn + ' ' : '') + r.en)); b.onclick = () => go(c); box.append(b); }
  for (const s of SCENES) { const b = el('button', '', s.name); b.type = 'button'; b.onclick = () => go(s.c); $('scenes').append(b); }
}
$('begin').onclick = () => setPlay(true); $('play').onclick = () => setPlay(!playing); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('speed').onchange = e => { rate = +e.target.value; Sound.reset(); }; $('seek').oninput = e => { T = e.target.value / 1000 * TOTAL; resume = null; Sound.reset(); draw(); };
$('sources').onclick = toggleRefs; $('sound').onclick = toggleSound; $('motion').onclick = () => { motion = !motion; $('motion').setAttribute('aria-pressed', motion); dirty = true; draw(); }; $('motion').setAttribute('aria-pressed', motion);
$('about-open').onclick = () => { setPlay(false); $('about').showModal(); };
addEventListener('keydown', e => { if ($('about').open || e.ctrlKey || e.metaKey || e.altKey) return; const tag = e.target.tagName, k = e.key; if (tag === 'SELECT' || (tag === 'INPUT' && /^(Arrow|Home|End|Page)/.test(k))) return;
  if (k === ' ') { if (tag === 'BUTTON' && !e.target.closest('.script') && e.target.id !== 'play') return; e.preventDefault(); if (!e.repeat) setPlay(!playing); } else if (k === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (k === 'ArrowRight') { e.preventDefault(); step(1); } else if (/^[1-4]$/.test(k)) go(SCENES[k - 1].c); else if (k === 's' || k === 'S') toggleRefs(); else if (k === 'm' || k === 'M') toggleSound(); });
addEventListener('keyup', e => { if (e.key === ' ' && e.target.id === 'play') e.preventDefault(); });
let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(layout, 90); }).observe($('house')); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlay(false); });
document.fonts.load('600 40px "Stage Hebrew"', 'מ').finally(() => { layout(); const m = /^#line-(\d+)$/.exec(location.hash); if (m && cue(+m[1])) go(cue(+m[1])); });
