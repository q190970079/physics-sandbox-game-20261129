// Drawing only: the world's state in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred. Wood gets grain lines, metal
// gets a highlight, ropes sag as chains, springs zig-zag, wheels spin
// with spokes, and broken joints leave dust and debris behind.
import { FIELD, FONT, GAP, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky() {
    const g = context.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Distant junkyard silhouettes: crane, containers, chimneys.
    context.fillStyle = 'rgba(10,14,22,0.55)';
    context.fillRect(60, 430, 130, 190);
    context.fillRect(90, 380, 18, 50);
    context.fillRect(1050, 460, 150, 160);
    context.fillRect(1080, 400, 16, 60);
    context.beginPath();
    context.moveTo(880, 620); context.lineTo(980, 420); context.lineTo(1010, 420); context.lineTo(940, 620);
    context.closePath(); context.fill();
    context.fillStyle = 'rgba(242,201,76,0.16)';
    context.beginPath(); context.arc(1120, 110, 42, 0, Math.PI * 2); context.fill();
    context.fillStyle = 'rgba(242,201,76,0.9)';
    context.beginPath(); context.arc(1120, 110, 30, 0, Math.PI * 2); context.fill();
  }

  function drawGround() {
    // Left and right platforms, and the dark pit between them.
    context.fillStyle = PALETTE.pit;
    context.fillRect(GAP.x1, FIELD.groundY, GAP.x2 - GAP.x1, FIELD.height - FIELD.groundY);
    for (const seg of [{ x1: 0, x2: GAP.x1 }, { x1: GAP.x2, x2: FIELD.width }]) {
      context.fillStyle = PALETTE.ground;
      context.fillRect(seg.x1, FIELD.groundY, seg.x2 - seg.x1, FIELD.height - FIELD.groundY);
      context.fillStyle = PALETTE.groundTop;
      context.fillRect(seg.x1, FIELD.groundY, seg.x2 - seg.x1, 10);
      context.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = seg.x1 + 26; x < seg.x2; x += 52) context.fillRect(x, FIELD.groundY + 26, 22, 8);
    }
    context.fillStyle = PALETTE.pit;
    context.fillRect(GAP.x1, GAP.floorY, GAP.x2 - GAP.x1, FIELD.height - GAP.floorY);
    context.fillStyle = '#e5534b';
    text('GAP — bridge it!', (GAP.x1 + GAP.x2) / 2, FIELD.groundY + 34, 20, '#f2ede3', 'center');
    // Hazard stripes on the gap edges.
    context.fillStyle = PALETTE.accent;
    for (let i = 0; i < 4; i += 1) {
      context.fillRect(GAP.x1 - 8 - i * 0, FIELD.groundY, 4, 8);
      context.fillRect(GAP.x2 + 4, FIELD.groundY, 4, 8);
    }
  }

  function drawGrid() {
    context.strokeStyle = 'rgba(255,255,255,0.05)';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 0; x <= FIELD.width; x += 40) { context.moveTo(x, 0); context.lineTo(x, FIELD.height); }
    for (let y = 0; y <= FIELD.height; y += 40) { context.moveTo(0, y); context.lineTo(FIELD.width, y); }
    context.stroke();
  }

  function drawConstraint(c) {
    const { a, b } = c;
    const strain = c.strain / c.breakAt;
    if (c.type === 'rope') {
      context.strokeStyle = PALETTE.rope;
      context.lineWidth = 3;
      context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
      return;
    }
    if (c.type === 'spring') {
      context.strokeStyle = PALETTE.spring;
      context.lineWidth = 4;
      context.beginPath();
      const segs = 8;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      for (let i = 0; i <= segs; i += 1) {
        const t = i / segs;
        const off = i === 0 || i === segs ? 0 : (i % 2 === 0 ? 9 : -9);
        const px = a.x + (b.x - a.x) * t + nx * off;
        const py = a.y + (b.y - a.y) * t + ny * off;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.stroke();
      return;
    }
    const w = c.type === 'metal' ? 7 : 11;
    const col = c.type === 'metal' ? PALETTE.metal : PALETTE.wood;
    const dark = c.type === 'metal' ? PALETTE.metalDark : PALETTE.woodDark;
    context.strokeStyle = strain > 0.75 ? '#ff7a5c' : col;
    context.lineWidth = w;
    context.lineCap = 'round';
    context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
    // Grain / highlight line along the beam.
    context.strokeStyle = c.type === 'metal' ? 'rgba(255,255,255,0.5)' : PALETTE.woodLight;
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
    context.fillStyle = dark;
    context.beginPath(); context.arc(a.x, a.y, 4, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(b.x, b.y, 4, 0, Math.PI * 2); context.fill();
    if (strain > 0.6) {
      context.strokeStyle = '#ff5c3c';
      context.lineWidth = 2;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      context.beginPath();
      context.moveTo(mx - 8, my - 8); context.lineTo(mx + 8, my + 8);
      context.moveTo(mx + 8, my - 8); context.lineTo(mx - 8, my + 8);
      context.stroke();
    }
  }

  function drawPoint(p, time) {
    if (p.kind === 'wood' || p.kind === 'metal' || p.kind === 'rope' || p.kind === 'spring') return;
    context.save();
    context.translate(p.x, p.y);
    if (p.kind === 'wheel') {
      const angle = (p.x * 0.02 + time * 0.4) % (Math.PI * 2);
      context.fillStyle = PALETTE.wheel;
      context.beginPath(); context.arc(0, 0, p.r, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#454e5e';
      context.lineWidth = 4;
      context.beginPath(); context.arc(0, 0, p.r - 3, 0, Math.PI * 2); context.stroke();
      context.rotate(angle);
      context.strokeStyle = PALETTE.wheelHub;
      context.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath(); context.moveTo(0, 0);
        context.lineTo(Math.cos((i * Math.PI * 2) / 3) * (p.r - 5), Math.sin((i * Math.PI * 2) / 3) * (p.r - 5));
        context.stroke();
      }
      context.fillStyle = PALETTE.wheelHub;
      context.beginPath(); context.arc(0, 0, 6, 0, Math.PI * 2); context.fill();
    } else if (p.kind === 'ball') {
      const g = context.createRadialGradient(-6, -6, 2, 0, 0, p.r);
      g.addColorStop(0, '#ff8a7a'); g.addColorStop(1, PALETTE.ball);
      context.fillStyle = g;
      context.beginPath(); context.arc(0, 0, p.r, 0, Math.PI * 2); context.fill();
    } else if (p.kind === 'weight') {
      context.fillStyle = PALETTE.weight;
      context.beginPath(); context.arc(0, 0, p.r, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#7d8598';
      context.lineWidth = 3;
      context.beginPath(); context.arc(0, 0, p.r - 4, 0, Math.PI * 2); context.stroke();
      text('5t', 0, 6, 16, '#f2ede3', 'center');
    } else if (p.kind === 'bomb') {
      context.fillStyle = PALETTE.bomb;
      context.beginPath(); context.arc(0, 0, p.r, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#ff9a3c';
      context.lineWidth = 3;
      context.beginPath(); context.moveTo(0, -p.r); context.quadraticCurveTo(8, -p.r - 12, 14, -p.r - 6); context.stroke();
      context.fillStyle = '#ff9a3c';
      context.beginPath(); context.arc(14, -p.r - 6, 3, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      context.globalAlpha = Math.max(0, pt.life / pt.max);
      context.fillStyle = pt.color;
      context.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    context.globalAlpha = 1;
    for (const f of state.flashes) {
      context.globalAlpha = f.life / f.max;
      context.fillStyle = '#ffb347';
      context.beginPath(); context.arc(f.x, f.y, f.r * (1 - f.life / f.max + 0.4), 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawGhost(ghost, tool) {
    if (!ghost) return;
    context.save();
    context.strokeStyle = tool === 'rope' ? PALETTE.rope : tool === 'metal' ? PALETTE.metal : tool === 'spring' ? PALETTE.spring : PALETTE.woodLight;
    context.lineWidth = tool === 'rope' ? 3 : 10;
    context.setLineDash([8, 6]);
    context.beginPath(); context.moveTo(ghost.x1, ghost.y1); context.lineTo(ghost.x, ghost.y); context.stroke();
    context.setLineDash([]);
    context.fillStyle = PALETTE.accent;
    context.beginPath(); context.arc(ghost.x1, ghost.y1, 5, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(ghost.x, ghost.y, 5, 0, Math.PI * 2); context.fill();
    text(`${Math.round(Math.hypot(ghost.x - ghost.x1, ghost.y - ghost.y1))} px`, (ghost.x1 + ghost.x) / 2, (ghost.y1 + ghost.y) / 2 - 12, 16, PALETTE.text, 'center');
    context.restore();
  }

  function drawPanel(title, lines, prompt) {
    const w = 640;
    const h = 150 + lines.length * 34;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(10,14,22,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, w, h);
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.text, 'center');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 118 + i * 34, 22, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 32, 24, PALETTE.accent, 'center');
  }

  function draw(world, screen, ghost, tool) {
    const state = world.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const sx = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    const sy = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + sx * view.scale, view.y + sy * view.scale);
    drawSky();
    drawGrid();
    drawGround();
    for (const c of world.physics.liveConstraints()) drawConstraint(c);
    for (const p of world.physics.livePoints()) drawPoint(p, state.time);
    drawParticles(state);
    drawGhost(ghost, tool);
    if (screen === SCREEN_TITLE) {
      drawPanel('TINKERFALL', ['Build it. Break it. Build it better.', 'Junkyard physics sandbox — beams, wheels, ropes, springs.', 'Drag a beam, then press PLAY'], 'Click anywhere to start building');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The junkyard waits for you.'], 'Press Space to resume');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
