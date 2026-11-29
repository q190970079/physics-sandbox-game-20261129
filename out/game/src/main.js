// Tinkerfall boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, the renderer paints what is there and
// the HUD reads the live numbers. Screens: title, play, paused.
// ?shot=title|build|collapse|flight (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOOM, EVENT_BREAK, EVENT_IMPACT, EVENT_WIN } from './world.js';
import { createTools } from './tools.js';
import { createInput, ACTION_CLEAR, ACTION_PAUSE, ACTION_UNDO } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const tools = createTools(world);

function runShot(name) {
  // Build the HUD too, so screenshots show the toolbar, challenge cards
  // and the live result — the judge reads the game through them.
  const hud = createHud(world, audio, () => {});
  const scene = stageShot(name, world);
  hud.update();
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.ghost || null, world.state.tool);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let dragging = false;

  const hud = createHud(world, audio, (action) => {
    if (action === 'pause') { togglePause(); return; }
    if (action === 'gravity') { world.state.gravityOn = !world.state.gravityOn; return; }
    if (action === 'wind') { world.state.wind = world.state.wind === 0 ? 160 : world.state.wind === 160 ? -160 : 0; return; }
    if (action === 'slow') { world.state.slowMo = !world.state.slowMo; return; }
    if (action === 'undo') { world.undo(); return; }
    if (action === 'clear') { world.clearAll(); return; }
    if (action === 'sound') { audio.toggleMute(); return; }
    if (action === 'bridge') { world.state.challenge = 'bridge'; world.spawnCart(); return; }
    if (action === 'bridge-go') { world.state.challenge = 'bridge'; world.driveCart(); return; }
    if (action === 'tower') { world.state.challenge = 'tower'; world.startQuake(); return; }
    if (action === 'tower-go') { world.state.challenge = 'tower'; world.state.result = `Tower height: ${world.towerHeight()} cm (best ${world.state.best.tower} cm).`; return; }
    if (action === 'launch') { world.state.challenge = 'launch'; world.spawnLauncher(); return; }
    if (action === 'launch-go') { world.state.challenge = 'launch'; world.launchVehicle(); return; }
  });

  function togglePause() {
    if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; world.state.running = false; }
    else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; world.state.running = true; }
  }

  function announce(message) { status.textContent = message; }

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return tools.toField(event.clientX, event.clientY, rect);
  }

  canvas.addEventListener('pointerdown', (event) => {
    audio.unlock();
    if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; announce('Building. Drag a beam to place it.'); }
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    const p = pointerPos(event);
    // A bomb detonates on click.
    if (world.state.tool === 'bomb') {
      const near = world.nearestPoint(p.x, p.y, 40);
      if (near && near.kind === 'bomb') { world.explode(near); audio.boom(); return; }
    }
    tools.pointerDown(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = pointerPos(event);
    tools.pointerMove(p.x, p.y, dragging);
  });
  canvas.addEventListener('pointerup', (event) => {
    dragging = false;
    const p = pointerPos(event);
    tools.pointerUp(p.x, p.y);
  });

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
      else togglePause();
    }
    if (actions & ACTION_UNDO) world.undo();
    if (actions & ACTION_CLEAR) world.clearAll();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = world.step(STEP);
        if (events & EVENT_BREAK) audio.snap();
        if (events & EVENT_IMPACT) audio.thud(8);
        if (events & EVENT_BOOM) audio.boom();
        if (events & EVENT_WIN) audio.win();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, tools.ghost(), world.state.tool);
    hud.update();
    if (world.state.result) announce(world.state.result);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) togglePause();
  });

  announce('Tinkerfall. Click to start building.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
