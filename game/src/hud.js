// The DOM chrome around the canvas: the build toolbar, the challenge
// cards and the status bar. The canvas shows the physics; this shows the
// tools, the goals and the live result, so a screenshot reads at a glance.
import { CHALLENGES, TOOLS } from './config.js';

export function createHud(world, audio, onAction) {
  const state = world.state;
  const toolbar = document.getElementById('toolbar');
  const challengesEl = document.getElementById('challenges');
  const resultEl = document.getElementById('result');
  const partsEl = document.getElementById('parts');
  const stressEl = document.getElementById('stress');
  const stressFill = document.getElementById('stress-fill');
  const bestEl = document.getElementById('best');

  for (const tool of TOOLS) {
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.tool = tool.id;
    b.textContent = `${tool.label} [${tool.key}]`;
    b.title = tool.hint;
    b.addEventListener('click', () => {
      state.tool = tool.id;
      audio.unlock();
      audio.click();
      syncTools();
    });
    toolbar.appendChild(b);
  }
  function syncTools() {
    for (const b of toolbar.querySelectorAll('.tool')) {
      b.classList.toggle('active', b.dataset.tool === state.tool);
    }
  }

  const controlDefs = [
    { id: 'play', label: '⏸ Pause', fn: () => onAction('pause') },
    { id: 'gravity', label: 'Gravity: ON', fn: () => onAction('gravity') },
    { id: 'wind', label: 'Wind: OFF', fn: () => onAction('wind') },
    { id: 'slow', label: 'Slow-mo: OFF', fn: () => onAction('slow') },
    { id: 'undo', label: '↩ Undo', fn: () => onAction('undo') },
    { id: 'clear', label: 'Clear', fn: () => onAction('clear') },
    { id: 'sound', label: '🔊 Sound', fn: () => onAction('sound') },
  ];
  const controls = {};
  for (const def of controlDefs) {
    const b = document.createElement('button');
    b.className = 'tool control';
    b.id = `ctl-${def.id}`;
    b.textContent = def.label;
    b.addEventListener('click', () => { audio.unlock(); def.fn(); syncControls(); });
    toolbar.appendChild(b);
    controls[def.id] = b;
  }
  function syncControls() {
    controls.play.textContent = state.running ? '⏸ Pause' : '▶ Play';
    controls.gravity.textContent = state.gravityOn ? 'Gravity: ON' : 'Gravity: OFF';
    controls.wind.textContent = state.wind ? `Wind: ${state.wind > 0 ? '→' : '←'}` : 'Wind: OFF';
    controls.slow.textContent = state.slowMo ? 'Slow-mo: ON' : 'Slow-mo: OFF';
    controls.sound.textContent = audio.muted ? '🔇 Muted' : '🔊 Sound';
  }

  for (const ch of CHALLENGES) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.challenge = ch.id;
    const h = document.createElement('div');
    h.className = 'card-title';
    h.textContent = ch.label;
    const d = document.createElement('div');
    d.className = 'card-detail';
    d.textContent = ch.detail;
    const btn = document.createElement('button');
    btn.className = 'card-btn';
    btn.textContent = ch.id === 'bridge' ? '🚗 Spawn cart' : ch.id === 'tower' ? '🌋 Quake!' : '🚀 Spawn vehicle';
    btn.addEventListener('click', () => { audio.unlock(); onAction(ch.id); });
    const test = document.createElement('button');
    test.className = 'card-btn test';
    test.textContent = ch.id === 'bridge' ? '▶ Drive' : ch.id === 'tower' ? '📏 Measure' : '💥 Launch';
    test.addEventListener('click', () => { audio.unlock(); onAction(`${ch.id}-go`); });
    card.append(h, d, btn, test);
    card.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      state.challenge = ch.id;
      syncCards();
    });
    challengesEl.appendChild(card);
  }
  function syncCards() {
    for (const c of challengesEl.querySelectorAll('.card')) {
      c.classList.toggle('active', c.dataset.challenge === state.challenge);
    }
  }

  function update() {
    syncTools();
    syncCards();
    syncControls();
    resultEl.textContent = state.result || 'Build with beams, wheels and ropes — then test it.';
    resultEl.className = state.resultGood ? 'good' : '';
    partsEl.textContent = `Parts ${state.parts} · Broken ${state.broken}`;
    const s = Math.round(world.stress() * 100);
    stressEl.textContent = `Stress ${s}%`;
    stressFill.style.width = `${s}%`;
    stressFill.style.background = s > 75 ? '#e5534b' : s > 45 ? '#f2c94c' : '#6fcf7a';
    bestEl.textContent = `Bridge ${state.best.bridge ? '✓ crossed' : '—'} · Tower ${state.best.tower} cm · Launch ${state.best.launch} m`;
  }

  update();
  return { update, syncTools };
}
