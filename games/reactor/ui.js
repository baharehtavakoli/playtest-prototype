// ─────────────────────────────────────────────────────────────
// ui.js — everything HTML: HUD, the tool tray, the three tool
// gestures, the floating badges, and the start / end screens.
//
// The tool buttons are always at the bottom. Pressing one opens its
// gesture right above them (the game picks the most urgent pump):
//   COOL → press and HOLD until the ring is full (water sprays while held)
//   VENT → DRAG the lever all the way up
//   FIX  → TAP four times, one bolt per tap
// The whole panel listens, so the thumb never has to cover the control.
// ─────────────────────────────────────────────────────────────

import { CONFIG, TROUBLES, TOOL_VERB } from './config.js?v=3';

// ── Icons (simple line icons, color = currentColor) ──────────

const svg = (body) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  cool: svg('<path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z"/>'),
  vent: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 4.5V10M12 14v5.5M4.5 12H10M14 12h5.5"/>'),
  fix: svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5l3 3 5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.3-.6-.6-2.3z"/>'),
  boom: svg('<path d="M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>'),
};

// A bolt seen from above: hex head with a cross slot (rotates when tightened)
const BOLT = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25z" fill="currentColor" stroke="#0b1220" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="16" cy="16" r="7.5" fill="rgb(0 0 0 / 0.18)"/>
  <path d="M16 10.5v11M10.5 16h11" stroke="#0b1220" stroke-width="3" stroke-linecap="round"/>
</svg>`;

// The control in the middle of each panel
const CONTROLS = {
  cool: `<div class="g-hold"><div>${ICONS.cool}HOLD</div></div>`,
  vent: `<div class="g-lever"><span class="g-arrow">▲</span><div class="g-handle">${ICONS.vent}</div></div>`,
  fix: `<div class="g-tap">${`<i class="bolt">${BOLT}</i>`.repeat(CONFIG.fixTaps)}</div>`,
};
const TIPS = { cool: 'Hold', vent: 'Drag up', fix: 'Tap' };

export const TOOLS = [
  { id: 'cool', label: 'COOL', fixes: 'heat' },
  { id: 'vent', label: 'VENT', fixes: 'pressure' },
  { id: 'fix', label: 'FIX', fixes: 'clog' },
];
const toolOf = (trouble) => TOOLS.find((t) => t.id === TROUBLES[trouble].tool);

const $ = (id) => document.getElementById(id);
// Touch the page only when something changed: writing the same text every frame costs time
const put = (el, t) => el._t !== t && (el.textContent = el._t = t);
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Little tool "chip" — a mini version of the tool button
const chip = (t) => `<span class="badge__tool badge__tool--${t.id}">${ICONS[t.id]}${t.label}</span>`;

export function createUI(handlers) {
  // handlers: onStart, onRestart, onTool(tool), onGestureDone(), onSpray(), onTap()
  const tray = $('tray');
  const gesture = $('gesture');
  const toolsEl = $('tools');

  // ── Static parts built once ────────────────────────────────

  toolsEl.innerHTML = TOOLS.map(
    (t) => `<button class="tool tool--${t.id}" data-tool="${t.id}"><span class="face">${ICONS[t.id]}${t.label}</span></button>`
  ).join('');
  // pointerdown (not click) so the button reacts the instant a finger lands
  toolsEl.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-tool]');
    if (b && !toolsEl.classList.contains('locked')) {
      if (g?.finishIn != null) finish(); // that repair was already done: count it
      handlers.onTool(b.dataset.tool);
    }
  });

  $('howto').innerHTML = TOOLS.map(
    (t) => `<li>${chip(t)}
      <span class="howto__text"><b>${TROUBLES[t.fixes].label}</b>${TROUBLES[t.fixes].hint}</span>
    </li>`
  ).join('');

  $('btn-start').addEventListener('click', () => handlers.onStart('daily'));
  $('btn-practice').addEventListener('click', () => handlers.onStart('practice'));
  $('btn-again').addEventListener('click', () => handlers.onRestart());
  $('btn-share').addEventListener('click', async () => shareNote(await handlers.onShare()));
  $('btn-image').addEventListener('click', () => handlers.onSaveImage());

  // Today's challenge number on the start button
  function setDaily(day) {
    $('btn-start').textContent = `Start tonight's shift`;
  }

  // ── Screens ────────────────────────────────────────────────

  function showScreen(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
    tray.hidden = id !== null; // tools only during a shift
  }

  // End screen: rank, the result card image (it holds score + stats), best of today
  function showOver(r, cardUrl) {
    $('over-title').textContent = r.stationDown ? 'Engine room down' : 'Shift complete';
    shareNote('');
    $('over-rank').textContent = r.rank;
    const card = $('over-card');
    card.src = cardUrl;
    card.alt = `Score ${r.score}, ${r.saves} pumps saved, ${r.explosions} explosions, best combo x${r.bestCombo}`;
    // The details live here, not on the shared image
    $('over-stats').innerHTML = [
      ['Saved', r.saves],
      ['Booms', `${r.explosions}/${CONFIG.maxExplosions}`],
      ['Score', r.score.toLocaleString('en-US')],
      ['Combo', `x${r.bestCombo}`],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join('');
    $('over-best').textContent =
      r.mode === 'daily'
        ? r.score >= r.best
          ? 'Your best tonight.'
          : `Your best tonight: ${r.best.toLocaleString('en-US')}`
        : 'Practice shift. Tonight\'s shift is the same for everyone.';
    showScreen('screen-over');
  }

  // ── HUD ────────────────────────────────────────────────────

  $('h-lives').innerHTML = Array.from({ length: CONFIG.maxExplosions }, () => `<i>${ICONS.boom}</i>`).join('');

  const H = { time: $('h-time'), box: $('hud-time'), score: $('h-score'), combo: $('h-combo'), lives: [...$('h-lives').children] };
  function setHud({ timeLeft, score, combo, explosions }) {
    put(H.time, fmtTime(Math.ceil(timeLeft)));
    H.box.classList.toggle('hurry', timeLeft <= 10);
    put(H.score, String(score).replace(/\B(?=(\d{3})+$)/g, ','));
    put(H.combo, combo > 1 ? `x${Math.min(combo, CONFIG.maxCombo)}` : '');
    H.lives.forEach((el, i) => el.classList.toggle('used', i < explosions));
  }

  // Short message just above the tool buttons. Only ONE at a time:
  // a new message replaces the old one, so they never pile up.
  function toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = `toast toast--${kind}`;
    el.textContent = text;
    $('toasts').replaceChildren(el);
    setTimeout(() => el.remove(), 1700);
  }

  // Message under the share buttons on the end screen
  function shareNote(text) {
    $('share-note').textContent = text || '';
  }

  // Button feedback: shake = "no", pulse = "this one!"
  function flashTool(tool, kind) {
    const b = toolsEl.querySelector(`[data-tool="${tool}"]`);
    b.classList.remove('shake', 'pulse');
    void b.offsetWidth; // restart the animation
    b.classList.add(kind);
  }

  function lockTools(seconds) {
    toolsEl.classList.add('locked');
    clearTimeout(lockTools.timer);
    lockTools.timer = setTimeout(() => toolsEl.classList.remove('locked'), seconds * 1000);
  }

  // ── Gestures ───────────────────────────────────────────────

  let g = null; // current gesture state
  const el = {}; // the moving parts of the open panel

  function startGesture(tool, pumpName) {
    cancelGesture();
    $('toasts').replaceChildren(); // the hint has done its job
    gesture.hidden = false;
    gesture.className = `gesture gesture--${tool}`;
    toolsEl.querySelector(`[data-tool="${tool}"]`).classList.add('active');
    g = { tool, progress: 0, holding: false, taps: 0 };
    gesture.innerHTML = `<p class="g-title">${TOOL_VERB[tool]} ${pumpName}</p>
      <span class="g-lamp"></span>
      ${CONTROLS[tool]}
      <p class="g-tip">${ICONS[tool]}${TIPS[tool]}</p>
      <span class="g-bar"><i></i></span>`;
    el.main = gesture.children[2];
    el.handle = gesture.querySelector('.g-handle');
    el.bolts = [...gesture.querySelectorAll('.bolt')];
    el.bolts[0]?.classList.add('next');
    el.bar = gesture.querySelector('.g-bar i');
  }

  const done = () => {
    g.progress = 1;
    g.finishIn = 0.1; // let the lamp turn green (counted on the game clock, in update())
    gesture.classList.add('done');
  };
  // The lever moves as far as the finger does, wherever it landed on the panel
  const pull = (y) => {
    g.progress = Math.min(1, Math.max(0, (g.from - y) / (el.main.clientHeight - el.handle.offsetHeight)));
    if (g.progress >= 0.95) done();
  };

  gesture.addEventListener('pointerdown', (e) => {
    if (!g || g.finishIn != null) return;
    if (g.tool === 'fix') {
      // One bolt per tap: each tap spins the next bolt and drives it in
      g.taps++;
      handlers.onTap();
      el.main.classList.remove('hit');
      void el.main.offsetWidth;
      el.main.classList.add('hit'); // little squash on every tap
      el.bolts.forEach((b, i) => {
        b.classList.toggle('tight', i < g.taps);
        b.classList.toggle('next', i === g.taps);
      });
      g.progress = g.taps / CONFIG.fixTaps;
      if (g.taps >= CONFIG.fixTaps) done();
      return;
    }
    if (g.holding) return;
    try { gesture.setPointerCapture(e.pointerId); } catch {}
    g.holding = true;
    g.pointer = e.pointerId;
    g.from = e.clientY;
  });
  gesture.addEventListener('pointermove', (e) => {
    if (g?.tool === 'vent' && g.holding && g.finishIn == null && e.pointerId === g.pointer) pull(e.clientY);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    gesture.addEventListener(ev, (e) => {
      if (!g?.holding || e.pointerId !== g.pointer) return;
      g.holding = false;
      if (g.tool === 'vent' && g.finishIn == null) g.progress = 0; // the lever springs back
    });

  function finish() {
    g = null;
    handlers.onGestureDone();
  }

  function cancelGesture() {
    g = null;
    gesture.hidden = true;
    gesture.innerHTML = '';
    toolsEl.querySelectorAll('.active').forEach((b) => b.classList.remove('active'));
  }

  // Called every frame: HOLD progress, then the moving parts
  function update(dt) {
    if (!g) return;
    if (g.finishIn != null) {
      draw();
      g.finishIn -= dt;
      if (g.finishIn <= 0) finish();
      return;
    }
    if (g.tool === 'cool') {
      if (g.holding) {
        g.progress += dt / CONFIG.coolHoldSeconds;
        handlers.onSpray();
      } else {
        g.progress = Math.max(0, g.progress - dt * 0.8);
      }
      if (g.progress >= 1) done();
    }
    draw();
  }

  function draw() {
    el.bar.style.transform = `scaleX(${g.progress})`;
    if (g.tool === 'cool') el.main.style.setProperty('--p', g.progress);
    if (g.tool === 'vent') el.handle.style.transform = `translateY(${-g.progress * (el.main.clientHeight - el.handle.offsetHeight)}px)`;
  }

  // ── Floating badge above a pump ────────────────────────────

  function setBadge(el, s) {
    const mode = s.broken > 0 ? 'out' : s.trouble ?? 'none';
    if (el.dataset.mode !== mode) {
      el.dataset.mode = mode;
      el._x = el._bar = null; el._w = -1;
      el.className = `badge badge--${mode}`;
      // The badge shows the TOOL the pump needs — same icon, name and
      // color as the button below — so it is obvious which button to press.
      el.innerHTML =
        mode === 'out'
          ? `${ICONS.boom}<span class="badge__text"></span>`
          : mode === 'none'
            ? ''
            : `${chip(toolOf(mode))}<span class="badge__bar"><i></i></span>`;
    }
    if (mode === 'out') put((el._x ??= el.querySelector('.badge__text')), `${Math.ceil(s.broken)}s`);
    if (s.trouble && mode !== 'out') {
      const w = Math.round(s.danger);
      if (el._w !== w) (el._bar ??= el.querySelector('.badge__bar i')).style.transform = `scaleX(${(el._w = w) / 100})`;
      el.classList.toggle('critical', s.danger > 70);
      el.classList.toggle('working', !!s.working);
    }
    return mode !== 'none';
  }

  const work = () => g && { tool: g.tool, holding: g.holding, progress: g.progress };
  return { work, setDaily, showScreen, showOver, setHud, toast, shareNote, flashTool, lockTools, startGesture, cancelGesture, update, setBadge };
}
