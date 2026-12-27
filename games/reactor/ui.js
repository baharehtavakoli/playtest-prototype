// ─────────────────────────────────────────────────────────────
// ui.js — everything HTML: HUD, the tool tray, the three tool
// gestures, the floating badges, and the start / end screens.
//
// The tool buttons are always at the bottom. Pressing one opens its
// gesture right above them (the game picks the most urgent pump):
//   COOL → press and HOLD, the lever climbs (water sprays while held)
//   VENT → TURN the wheel
//   FIX  → SWING the wrench left and right (tapping works too)
// The whole panel listens, so the thumb never has to cover the control.
// ─────────────────────────────────────────────────────────────

import { CONFIG, TROUBLES, TOOL_VERB } from './config.js?v=2';

// ── Icons (simple line icons, color = currentColor) ──────────

const svg = (body) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  cool: svg('<path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z"/>'),
  vent: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 4.5V10M12 14v5.5M4.5 12H10M14 12h5.5"/>'),
  fix: svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5l3 3 5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.3-.6-.6-2.3z"/>'),
  boom: svg('<path d="M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>'),
};

// The moving part of each panel
const ROTORS = {
  cool: ICONS.cool,
  vent: `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="26" stroke="#b9fff0" stroke-width="9.500"/><circle cx="32" cy="32" r="26" stroke="#14a08c" stroke-width="7"/><path d="M32 8v48M8 32h48" stroke="#7a4c22" stroke-width="8"/><path d="M32 8v48M8 32h48" stroke="#e2b673" stroke-width="5"/><circle cx="32" cy="6" r="4.500" fill="#fff1c4" stroke="#7a4c22" stroke-width="1.500"/><circle cx="32" cy="32" r="9" fill="#ffe5ae" stroke="#775028" stroke-width="3"/><circle cx="32" cy="32" r="4" fill="#655142"/></svg>`,
  fix: `<svg viewBox="0 0 64 64" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M32 34V8" stroke="#5f3a18" stroke-width="15"/><path d="M32 34V8" stroke="#ffc877" stroke-width="10"/><path d="M29.500 30V9" stroke="#fff0c9" stroke-width="2.500"/><circle cx="32" cy="38" r="15" fill="#ee9a3c" stroke="#5f3a18" stroke-width="3"/><path d="m32 29 8 4.500v9L32 47l-8-4.500v-9z" fill="#ffe3ab" stroke="#5f3a18" stroke-width="2"/></svg>`,
};
const TIPS = { cool: 'Hold', vent: 'Turn', fix: 'Swing' };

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
    gesture.className = `gesture gesture--${tool} idle`;
    toolsEl.querySelector(`[data-tool="${tool}"]`).classList.add('active');
    g = { tool, progress: 0, holding: false, angle: 0, turned: 0, clicks: 0, moved: 0, last: 0 };
    gesture.innerHTML = `<p class="g-title">${TOOL_VERB[tool]} ${pumpName}</p>
      <span class="g-lamp"></span>
      <div class="g-well"><div class="g-rotor">${ROTORS[tool]}</div></div>
      <p class="g-tip">${ICONS[tool]}${TIPS[tool]}</p>
      <span class="g-bar"><i></i></span>`;
    el.rotor = gesture.querySelector('.g-rotor');
    el.bar = gesture.querySelector('.g-bar i');
  }

  // Finger angle around the middle of the wheel, in degrees
  const angleAt = (e) => {
    const r = el.rotor.parentNode.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const done = () => {
    g.progress = 1;
    g.finishIn = 0.1; // let the lamp turn green (counted on the game clock, in update())
    gesture.classList.add('done');
  };
  // The wrench clicks each time a quarter of the work is done
  const wrench = (p) => {
    g.progress = Math.min(1, p);
    while (g.clicks < CONFIG.fixClicks && g.progress >= (g.clicks + 1) / CONFIG.fixClicks - 1e-6) {
      g.clicks++;
      handlers.onTap();
    }
    if (g.progress >= 1) done();
  };

  gesture.addEventListener('pointerdown', (e) => {
    if (!g || g.finishIn != null || g.holding) return;
    try { gesture.setPointerCapture(e.pointerId); } catch {}
    gesture.classList.remove('idle');
    g.holding = true;
    g.pointer = e.pointerId;
    g.moved = 0;
    g.last = g.tool === 'vent' ? angleAt(e) : e.clientX;
  });
  gesture.addEventListener('pointermove', (e) => {
    if (!g?.holding || g.finishIn != null || e.pointerId !== g.pointer) return;
    if (g.tool === 'vent') {
      const a = angleAt(e);
      const d = ((a - g.last + 540) % 360) - 180;
      g.last = a;
      g.turned += d;
      g.angle = g.turned;
      g.progress = Math.min(1, Math.abs(g.turned) / CONFIG.ventTurn); // either direction is fine
      if (g.progress >= 1) done();
    }
    if (g.tool === 'fix') {
      const dx = e.clientX - g.last;
      g.last = e.clientX;
      g.moved += Math.abs(dx);
      const before = g.angle;
      g.angle = Math.max(-55, Math.min(55, g.angle + dx * 1.15));
      wrench(g.progress + Math.abs(g.angle - before) / CONFIG.fixSwing);
    }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    gesture.addEventListener(ev, (e) => {
      if (!g?.holding || e.pointerId !== g.pointer) return;
      g.holding = false;
      // A plain tap swings the wrench once
      if (g.tool === 'fix' && ev === 'pointerup' && g.moved < 8 && g.finishIn == null) {
        g.angle = g.angle > 0 ? -45 : 45;
        wrench((g.clicks + 1) / CONFIG.fixClicks);
      }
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
    if (g.tool === 'cool') el.rotor.style.transform = `translateY(${-g.progress * 100}%)`;
    else if (!gesture.classList.contains('idle')) el.rotor.style.transform = `rotate(${g.angle}deg)`;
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
