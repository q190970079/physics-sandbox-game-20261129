// The screenshot scenes behind ?shot=title|build|collapse|flight.
// Each one builds with the real part tools, then plays the real physics
// forward for a fixed number of steps, so the frame is what the game
// really looks like and the same seed always gives the same frame.
import { FIELD, GAP, STEP } from './config.js';
import { SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function buildTower(world) {
  // A tall wooden tower on the left platform, with a metal cross-brace.
  const x = 320;
  let y = FIELD.groundY;
  for (let level = 0; level < 4; level += 1) {
    world.addBeam(x - 50, y, x + 50, y, 'wood');
    world.addBeam(x - 50, y, x - 50, y - 62, 'wood');
    world.addBeam(x + 50, y, x + 50, y - 62, 'wood');
    world.addBeam(x - 50, y - 62, x + 50, y - 62, 'wood');
    world.addBeam(x - 50, y, x + 50, y - 62, 'metal');
    y -= 62;
  }
  world.addBall(x, y - 20, 'weight', 20, 3.2);
}

function buildBridge(world) {
  // Planks across the gap, a rope handrail, and the cart waiting on it.
  const y = FIELD.groundY - 6;
  for (let x = GAP.x1 - 30; x < GAP.x2 + 10; x += 58) {
    world.addBeam(x, y, x + 62, y, 'wood');
  }
  world.addBeam(GAP.x1 - 20, y, GAP.x1 + 60, y - 40, 'rope');
  world.addRope(GAP.x1 + 10, y - 70, GAP.x2 - 10, y - 70);
  // Support posts from the pit floor hold the span up.
  world.addBeam(600, GAP.floorY, 600, y, 'wood');
  world.addBeam(740, GAP.floorY, 740, y, 'wood');
  world.spawnCart();
  world.state.tool = 'beam';
}

function buildVehicle(world) {
  // A springy cart with a wrecking ball swinging behind it.
  world.addBeam(150, FIELD.groundY - 60, 320, FIELD.groundY - 60, 'metal');
  world.addSpring(170, FIELD.groundY - 60, 170, FIELD.groundY - 26);
  world.addSpring(300, FIELD.groundY - 60, 300, FIELD.groundY - 26);
  world.addWheel(170, FIELD.groundY - 26);
  world.addWheel(300, FIELD.groundY - 26);
  world.addBall(235, FIELD.groundY - 90, 'weight', 20, 3.2);
  world.addWreckingBall(430, 320);
  world.state.tool = 'wheel';
}

export function stageShot(name, world) {
  world.reset();
  const st = world.state;
  if (name === 'build') {
    buildTower(world);
    buildBridge(world);
    st.tool = 'beam';
    st.result = 'Bridge half-built — drag a beam to finish the span.';
    for (let i = 0; i < 30; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY, ghost: { x1: 700, y1: 614, x: 820, y: 614 } };
  }
  if (name === 'collapse') {
    buildTower(world);
    buildBridge(world);
    world.startQuake();
    world.state.quakeT = 4.0;
    // A bomb at the tower's foot breaks its base joints, then the quake
    // brings the rest down — a real collapse, not a still-standing tower.
    const bomb = world.addBall(320, 580, 'bomb', 16, 1);
    for (let i = 0; i < 60; i += 1) world.step(STEP);
    world.explode(bomb);
    for (let i = 0; i < 200; i += 1) world.step(STEP);
    st.result = 'Quake! The tower is coming down — joints snapping.';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'flight') {
    // A ramp, a springy launcher vehicle and a swinging wrecking ball.
    world.addBeam(80, FIELD.groundY, 320, FIELD.groundY - 90, 'wood');
    world.addWreckingBall(560, 320);
    world.spawnLauncher();
    world.launchVehicle();
    for (let i = 0; i < 240; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY };
  }
  // title (default): a standing tower, a bridge, a cart, all at rest.
  buildTower(world);
  buildBridge(world);
  for (let i = 0; i < 20; i += 1) world.step(STEP);
  st.result = 'Build it. Break it. Build it better.';
  return { screen: SCREEN_TITLE };
}
