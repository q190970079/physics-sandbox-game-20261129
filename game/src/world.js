// The sandbox state: the physics engine, the parts the player builds,
// the three challenges, particles, undo and the score. No drawing here;
// render.js paints this state, hud.js reads its numbers.
import { FIELD, GAP, STEP } from './config.js';
import { createPhysics } from './physics.js';

export const EVENT_BREAK = 1;
export const EVENT_IMPACT = 2;
export const EVENT_BOOM = 4;
export const EVENT_WIN = 8;

export function createWorld(random) {
  const physics = createPhysics();
  const state = {
    time: 0,
    running: true,
    gravityOn: true,
    wind: 0,
    slowMo: false,
    quakeT: 0,
    tool: 'beam',
    parts: 0,
    broken: 0,
    challenge: 'bridge',
    result: '',
    resultGood: false,
    best: { bridge: false, tower: 0, launch: 0 },
    cart: null,
    launchV: null,
    particles: [],
    flashes: [],
    shake: 0,
  };
  let undoStack = [];

  function snapshot() {
    return JSON.stringify({
      points: physics.points.map((p) => [p.x, p.y, p.r, p.mass, p.pinned, p.kind]),
      cons: physics.constraints.map((c) => [c.a.id, c.b.id, c.type, c.broken]),
    });
  }
  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > 24) undoStack.shift();
  }
  function undo() {
    const snap = undoStack.pop();
    if (!snap) return;
    const data = JSON.parse(snap);
    physics.clear();
    const byOld = new Map();
    for (const [x, y, r, mass, pinned, kind] of data.points) {
      const p = physics.addPoint(x, y, { r, mass, pinned, kind });
      byOld.set(byOld.size + 1, p);
    }
    // Points were added in id order, so old id n maps to the nth new point.
    const pts = physics.points;
    for (const [ai, bi, type, broken] of data.cons) {
      const a = pts[ai - 1];
      const b = pts[bi - 1];
      if (!a || !b) continue;
      const c = physics.addConstraint(a, b, type);
      c.broken = broken;
    }
    state.cart = null;
    state.result = '';
    countParts();
  }

  function countParts() {
    state.parts = physics.liveConstraints().length + physics.livePoints().filter((p) => p.kind === 'ball' || p.kind === 'weight' || p.kind === 'wheel' || p.kind === 'bomb').length;
  }

  function burst(x, y, n, color, speed = 260) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = (0.3 + random() * 0.7) * speed;
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.5 + random() * 0.5, max: 1, color, size: 2 + random() * 4 });
    }
  }

  // Weld: a beam end placed near an existing joint reuses that joint,
  // so towers and bridges hold together instead of falling apart.
  function weldOrNew(x, y, type) {
    for (const p of physics.livePoints()) {
      if ((p.kind === 'wood' || p.kind === 'metal' || p.kind === 'spring') && p.r <= 6 && Math.hypot(p.x - x, p.y - y) < 16) return p;
    }
    return physics.addPoint(x, y, { r: 6, kind: type });
  }

  function addBeam(x1, y1, x2, y2, type) {
    pushUndo();
    const a = weldOrNew(x1, y1, type);
    const b = weldOrNew(x2, y2, type);
    if (a === b) return [a, b];
    physics.addConstraint(a, b, type);
    countParts();
    return [a, b];
  }

  function addRope(x1, y1, x2, y2) {
    pushUndo();
    const segs = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 26));
    let prev = physics.addPoint(x1, y1, { r: 3, kind: 'rope', pinned: true });
    for (let i = 1; i <= segs; i += 1) {
      const t = i / segs;
      const p = physics.addPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { r: 3, kind: 'rope' });
      physics.addConstraint(prev, p, 'rope');
      prev = p;
    }
    countParts();
    return prev;
  }

  function addSpring(x1, y1, x2, y2) {
    pushUndo();
    const a = weldOrNew(x1, y1, 'spring');
    const b = weldOrNew(x2, y2, 'spring');
    if (a === b) return [a, b];
    physics.addConstraint(a, b, 'spring');
    countParts();
    return [a, b];
  }

  function addBall(x, y, kind, r, mass) {
    pushUndo();
    const p = physics.addPoint(x, y, { r, mass, kind });
    countParts();
    return p;
  }

  function addWheel(x, y) {
    pushUndo();
    const p = physics.addPoint(x, y, { r: 26, mass: 1.4, kind: 'wheel' });
    countParts();
    return p;
  }

  function addWreckingBall(x, y) {
    pushUndo();
    const anchor = physics.addPoint(x, 96, { r: 4, kind: 'rope', pinned: true });
    let prev = anchor;
    const segs = 5;
    for (let i = 1; i <= segs; i += 1) {
      const p = physics.addPoint(x, 96 + ((y - 96) * i) / segs, { r: 3, kind: 'rope' });
      physics.addConstraint(prev, p, 'rope');
      prev = p;
    }
    const ball = physics.addPoint(x, y, { r: 34, mass: 6, kind: 'weight' });
    physics.addConstraint(prev, ball, 'rope');
    countParts();
    return ball;
  }

  function explode(p) {
    const x = p.x;
    const y = p.y;
    physics.removePoint(p);
    burst(x, y, 42, '#ff9a3c', 420);
    burst(x, y, 24, '#e5534b', 300);
    state.flashes.push({ x, y, life: 0.25, max: 0.25, r: 90 });
    state.shake = 10;
    for (const q of physics.livePoints()) {
      if (q === p) continue;
      const dx = q.x - x;
      const dy = q.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 260) {
        const f = (1 - d / 260) * 34;
        q.x += (dx / d) * f;
        q.y += (dy / d) * f - 6;
      }
    }
    for (const c of physics.constraints) {
      if (c.broken) continue;
      const mx = (c.a.x + c.b.x) / 2;
      const my = (c.a.y + c.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < 120) c.broken = true;
    }
    countParts();
    return EVENT_BOOM;
  }

  function eraseAt(x, y) {
    let best = null;
    let bestD = 30;
    for (const p of physics.livePoints()) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD + p.r) { bestD = d; best = p; }
    }
    if (!best) return false;
    pushUndo();
    physics.removePoint(best);
    countParts();
    return true;
  }

  function nearestPoint(x, y, maxD = 34) {
    let best = null;
    let bestD = maxD;
    for (const p of physics.livePoints()) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  // --- Challenges -------------------------------------------------------
  function spawnCart() {
    clearDynamic();
    const y = FIELD.groundY - 26;
    const w1 = physics.addPoint(170, y, { r: 24, mass: 1.2, kind: 'wheel' });
    const w2 = physics.addPoint(250, y, { r: 24, mass: 1.2, kind: 'wheel' });
    const a = physics.addPoint(170, y - 34, { r: 6, kind: 'metal' });
    const b = physics.addPoint(250, y - 34, { r: 6, kind: 'metal' });
    physics.addConstraint(w1, a, 'metal');
    physics.addConstraint(w2, b, 'metal');
    physics.addConstraint(a, b, 'metal');
    physics.addConstraint(w1, b, 'metal');
    physics.addConstraint(w2, a, 'metal');
    state.cart = { wheels: [w1, w2], startX: 210, launched: false };
    state.result = 'Cart ready — press DRIVE to test your bridge.';
    state.resultGood = false;
    countParts();
  }

  function driveCart() {
    if (!state.cart) spawnCart();
    state.cart.launched = true;
    for (const w of state.cart.wheels) { w.px -= 9; }
    state.result = 'Cart rolling…';
  }

  function spawnLauncher() {
    clearDynamic();
    const y = FIELD.groundY - 26;
    const w1 = physics.addPoint(150, y, { r: 24, mass: 1.2, kind: 'wheel' });
    const w2 = physics.addPoint(220, y, { r: 24, mass: 1.2, kind: 'wheel' });
    const a = physics.addPoint(150, y - 34, { r: 6, kind: 'metal' });
    const b = physics.addPoint(220, y - 34, { r: 6, kind: 'metal' });
    physics.addConstraint(w1, a, 'metal');
    physics.addConstraint(w2, b, 'metal');
    physics.addConstraint(a, b, 'metal');
    physics.addConstraint(w1, b, 'metal');
    physics.addConstraint(w2, a, 'metal');
    state.launchV = { wheels: [w1, w2], startX: 185, best: 0, launched: false };
    state.result = 'Vehicle ready — press LAUNCH for a big push.';
    state.resultGood = false;
    countParts();
  }

  function launchVehicle() {
    if (!state.launchV) spawnLauncher();
    state.launchV.launched = true;
    // A hard push up and to the right, so the vehicle arcs over the gap.
    for (const w of state.launchV.wheels) { w.px -= 18; w.py -= 8; }
    state.result = 'Launched! Watch the distance…';
  }

  function startQuake() {
    state.quakeT = 2.2;
    state.shake = 8;
    state.result = 'Quake! Hold together…';
    state.resultGood = false;
  }

  function towerHeight() {
    let top = FIELD.groundY;
    for (const p of physics.livePoints()) top = Math.min(top, p.y - p.r);
    return Math.max(0, Math.round((FIELD.groundY - top) / 10) * 10);
  }

  function clearDynamic() {
    // Keep the player's built parts; drop only the challenge vehicle.
    if (state.cart) {
      for (const w of state.cart.wheels) physics.removePoint(w);
      state.cart = null;
    }
    if (state.launchV) {
      for (const w of state.launchV.wheels) physics.removePoint(w);
      state.launchV = null;
    }
  }

  function clearAll() {
    pushUndo();
    physics.clear();
    state.cart = null;
    state.launchV = null;
    state.particles.length = 0;
    state.result = 'Yard cleared. Build something new.';
    state.resultGood = false;
    countParts();
  }

  function reset() {
    physics.clear();
    undoStack = [];
    state.time = 0;
    state.quakeT = 0;
    state.result = '';
    state.particles.length = 0;
    state.flashes.length = 0;
    state.cart = null;
    state.launchV = null;
    state.broken = 0;
    countParts();
  }

  function step(dt) {
    let events = 0;
    if (!state.running) return events;
    const scale = state.slowMo ? 0.35 : 1;
    const sdt = dt * scale;
    state.time += sdt;
    if (state.quakeT > 0) state.quakeT = Math.max(0, state.quakeT - sdt);
    const res = physics.step(sdt, {
      gravity: state.gravityOn ? 900 : 0,
      wind: state.wind,
      quake: state.quakeT > 0 ? 8 : 0,
    });
    if (res.broken.length) {
      state.broken += res.broken.length;
      events |= EVENT_BREAK;
      for (const c of res.broken) {
        burst((c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2, 6, '#d9a05b', 160);
      }
    }
    if (res.impact > 9) {
      events |= EVENT_IMPACT;
      state.shake = Math.max(state.shake, Math.min(6, res.impact * 0.2));
    }
    // Particles.
    for (const pt of state.particles) {
      pt.life -= sdt;
      pt.x += pt.vx * sdt;
      pt.y += pt.vy * sdt;
      pt.vy += 500 * sdt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.flashes) f.life -= sdt;
    state.flashes = state.flashes.filter((f) => f.life > 0);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - sdt * 22);
    // Challenge verdicts.
    if (state.cart?.launched) {
      const cx = (state.cart.wheels[0].x + state.cart.wheels[1].x) / 2;
      const cy = (state.cart.wheels[0].y + state.cart.wheels[1].y) / 2;
      if (cx > GAP.x2 + 40 && cy < FIELD.groundY + 10) {
        state.result = 'BRIDGE CROSSED! The cart made it over the gap.';
        state.resultGood = true;
        state.best.bridge = true;
        state.cart.launched = false;
        events |= EVENT_WIN;
      } else if (cy > GAP.floorY - 20 && cx > GAP.x1 && cx < GAP.x2) {
        state.result = 'Splash — the cart fell in the gap. Strengthen the bridge.';
        state.resultGood = false;
        state.cart.launched = false;
      }
    }
    if (state.launchV?.launched) {
      const cx = (state.launchV.wheels[0].x + state.launchV.wheels[1].x) / 2;
      const d = Math.max(0, Math.round(cx - state.launchV.startX));
      state.launchV.best = Math.max(state.launchV.best, d);
      state.best.launch = Math.max(state.best.launch, d);
      state.result = `Distance: ${state.launchV.best} m — best ${state.best.launch} m`;
      if (state.launchV.best > 0) state.resultGood = true;
    }
    if (state.quakeT === 0 && state.result === 'Quake! Hold together…') {
      const h = towerHeight();
      state.best.tower = Math.max(state.best.tower, h);
      state.result = `Quake over — tower held at ${h} cm tall (best ${state.best.tower} cm).`;
      state.resultGood = h >= 60;
    }
    return events;
  }

  function stress() {
    let s = 0;
    let n = 0;
    for (const c of physics.liveConstraints()) { s = Math.max(s, c.strain / c.breakAt); n += 1; }
    return n ? Math.min(1, s) : 0;
  }

  reset();
  return {
    state, physics, step, reset, clearAll, undo, pushUndo,
    addBeam, addRope, addSpring, addBall, addWheel, addWreckingBall,
    explode, eraseAt, nearestPoint, burst, countParts, stress,
    spawnCart, driveCart, spawnLauncher, launchVehicle, startQuake, towerHeight,
  };
}
