// Placement tools: turn pointer drags into parts. A drag with the beam,
// metal, rope or spring tool draws a ghost preview on a snap grid and
// places the part on release; wheel, ball, weight, wrecking ball and bomb
// place on a click; erase and move act on the nearest point.
import { FIELD, GRID } from './config.js';

export function snap(v) { return Math.round(v / GRID) * GRID; }

export function createTools(world) {
  const state = world.state;
  let drag = null; // { x1, y1, x, y, point }
  let moved = null;

  function toField(clientX, clientY, rect) {
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
  }

  function pointerDown(x, y) {
    const tool = state.tool;
    if (tool === 'select') {
      moved = world.nearestPoint(x, y, 40);
      if (moved && moved.pinned) moved = null;
      return;
    }
    if (tool === 'erase') { world.eraseAt(x, y); return; }
    if (tool === 'wheel') { world.addWheel(snap(x), snap(y)); return; }
    if (tool === 'ball') { world.addBall(snap(x), snap(y), 'ball', 18, 1); return; }
    if (tool === 'weight') { world.addBall(snap(x), snap(y), 'weight', 20, 3.2); return; }
    if (tool === 'bomb') { world.addBall(snap(x), snap(y), 'bomb', 16, 1); return; }
    if (tool === 'wreck') { world.addWreckingBall(snap(x), Math.max(200, snap(y))); return; }
    drag = { x1: snap(x), y1: snap(y), x: snap(x), y: snap(y) };
  }

  function pointerMove(x, y, dragging) {
    if (drag) { drag.x = snap(x); drag.y = snap(y); }
    if (moved && dragging) {
      moved.x = x; moved.y = y; moved.px = x; moved.py = y;
    }
  }

  function pointerUp(x, y) {
    if (moved) { moved = null; return; }
    if (!drag) return;
    const d = drag;
    drag = null;
    const len = Math.hypot(snap(x) - d.x1, snap(y) - d.y1);
    if (len < 24) return;
    const x2 = snap(x);
    const y2 = snap(y);
    if (state.tool === 'beam') world.addBeam(d.x1, d.y1, x2, y2, 'wood');
    else if (state.tool === 'metal') world.addBeam(d.x1, d.y1, x2, y2, 'metal');
    else if (state.tool === 'rope') world.addRope(d.x1, d.y1, x2, y2);
    else if (state.tool === 'spring') world.addSpring(d.x1, d.y1, x2, y2);
  }

  function ghost() { return drag; }

  return { toField, pointerDown, pointerMove, pointerUp, ghost };
}
