// Hand-written 2D verlet physics: points and constraints, no library.
// A point is a small mass with a radius; a constraint is a stick, rope or
// spring between two points. Sticks break when their strain passes the
// material's limit, so structures visibly fail instead of passing through
// each other. Everything here is deterministic for a fixed step sequence.
import { FIELD, GROUND } from './config.js';

export const MAT = {
  wood: { breakAt: 0.22, width: 10 },
  metal: { breakAt: 0.10, width: 7 },
  rope: { breakAt: 0.55, width: 3 },
  spring: { breakAt: 0.90, width: 5 },
};

export function createPhysics() {
  const points = [];
  const constraints = [];
  let nextId = 1;

  function addPoint(x, y, opts = {}) {
    const p = {
      id: nextId++,
      x, y, px: x, py: y,
      r: opts.r ?? 6,
      mass: opts.mass ?? 1,
      pinned: !!opts.pinned,
      kind: opts.kind ?? 'wood',
      dead: false,
    };
    p.invM = p.pinned ? 0 : 1 / p.mass;
    points.push(p);
    return p;
  }

  function addConstraint(a, b, type) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const c = {
      id: nextId++,
      a, b, type,
      rest: Math.hypot(dx, dy) || 1,
      breakAt: MAT[type]?.breakAt ?? 0.25,
      strain: 0,
      broken: false,
    };
    constraints.push(c);
    return c;
  }

  function removePoint(p) {
    p.dead = true;
    for (const c of constraints) if (c.a === p || c.b === p) c.broken = true;
  }

  function livePoints() { return points.filter((p) => !p.dead); }
  function liveConstraints() { return constraints.filter((c) => !c.broken); }

  function collideGround(p) {
    for (const g of GROUND) {
      if (p.x < g.x1 - p.r || p.x > g.x2 + p.r) continue;
      if (p.y + p.r > g.y && p.y < g.y + 30) {
        p.y = g.y - p.r;
        // Friction: damp the horizontal velocity slightly on contact,
        // so carts keep rolling instead of stopping dead.
        const vx = p.x - p.px;
        p.px = p.x - vx * 0.985;
        if (Math.abs(p.py - p.y) > 2) return Math.abs(p.py - p.y);
      }
    }
    return 0;
  }

  function collideCircles() {
    const live = livePoints();
    let hard = 0;
    for (let i = 0; i < live.length; i += 1) {
      const a = live[i];
      for (let j = i + 1; j < live.length; j += 1) {
        const b = live[j];
        // Points joined by a live constraint already hold their distance.
        let joined = false;
        for (const c of constraints) {
          if (!c.broken && ((c.a === a && c.b === b) || (c.a === b && c.b === a))) { joined = true; break; }
        }
        if (joined) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        const w = a.invM + b.invM;
        if (w === 0) continue;
        const ax = dx * push * (a.invM / w);
        const ay = dy * push * (a.invM / w);
        const bx = dx * push * (b.invM / w);
        const by = dy * push * (b.invM / w);
        a.x -= ax; a.y -= ay;
        b.x += bx; b.y += by;
        hard = Math.max(hard, min - d);
      }
    }
    return hard;
  }

  // One fixed step. Returns { broken, impacts } for sound and particles.
  function step(dt, opts = {}) {
    const gravity = opts.gravity ?? 900;
    const wind = opts.wind ?? 0;
    const quake = opts.quake ?? 0;
    const broken = [];
    let impact = 0;
    const live = livePoints();
    for (const p of live) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * dt * dt * 60;
      p.y += vy + gravity * dt * dt;
      if (quake) p.x += (Math.random() - 0.5) * quake;
    }
    // Walls.
    for (const p of live) {
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > FIELD.width - p.r) { p.x = FIELD.width - p.r; }
      if (p.y < p.r) { p.y = p.r; }
      if (p.y > FIELD.height - p.r) { p.y = FIELD.height - p.r; p.py = p.y; }
    }
    // Constraints: springs pull softly, sticks hold hard, ropes only pull.
    for (let iter = 0; iter < 5; iter += 1) {
      for (const c of constraints) {
        if (c.broken) continue;
        const dx = c.b.x - c.a.x;
        const dy = c.b.y - c.a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - c.rest) / d;
        c.strain = Math.abs(d - c.rest) / c.rest;
        if (c.type === 'rope' && d < c.rest) continue;
        const stiff = c.type === 'spring' ? 0.12 : 0.9;
        const w = c.a.invM + c.b.invM;
        if (w === 0) continue;
        const ox = dx * diff * stiff;
        const oy = dy * diff * stiff;
        c.a.x += ox * (c.a.invM / w);
        c.a.y += oy * (c.a.invM / w);
        c.b.x -= ox * (c.b.invM / w);
        c.b.y -= oy * (c.b.invM / w);
      }
    }
    // Break over-strained sticks after the solve, so the snap is visible.
    for (const c of constraints) {
      if (!c.broken && c.strain > c.breakAt) {
        c.broken = true;
        broken.push(c);
      }
    }
    for (const p of live) {
      const hit = collideGround(p);
      if (hit > 6) impact = Math.max(impact, hit);
    }
    impact = Math.max(impact, collideCircles());
    return { broken, impact };
  }

  function clear() {
    points.length = 0;
    constraints.length = 0;
    nextId = 1;
  }

  return { points, constraints, addPoint, addConstraint, removePoint, livePoints, liveConstraints, step, clear };
}
