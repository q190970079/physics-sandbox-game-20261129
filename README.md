# Tinkerfall — Junkyard Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/q190970079/physics-sandbox-game-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/q190970079/physics-sandbox-game-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Build structures and vehicles from wooden planks, metal bars, wheels,
balls, ropes, springs, weights and a wrecking ball, then test them against
gravity, impacts and challenges in a 2D junkyard.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
open http://localhost:8080). No network request, no build step.

- **Build toolbar:** Move, Wood beam, Metal bar, Wheel, Ball, Rope,
  Spring, Weight, Wrecking ball, Bomb, Erase. Drag beams, bars, ropes and
  springs between two points on a snap grid — a ghost preview shows the
  length. Click to place wheels, balls and weights.
- **Simulation:** Play/pause, gravity on/off, wind, slow motion, undo,
  clear. Joints break under too much stress, shown with cracks, dust and
  a snap sound.
- **Challenges:** Span the gap (bridge it and drive the cart across),
  Tower trial (tallest tower that survives the quake), Launch (farthest
  rolling or flying vehicle). Each shows a live result in the status bar.
- **Keyboard:** 1–0 pick tools, X erase, Space pause, Ctrl/⌘-Z undo,
  G gravity, C clear.

## Physics

Hand-written 2D verlet point-and-constraint physics in plain JavaScript
modules, no external library: `game/src/physics.js` (points, sticks,
ropes, springs, breaking, collisions), `game/src/world.js` (parts,
challenges, particles, undo), `game/src/render.js` (textured materials,
dust, impact flashes), plus `tools.js`, `input.js`, `hud.js`, `audio.js`,
`config.js`, `random.js`, `shots.js` and `main.js`, one clear job each.

## Screenshots

Four real renders of the game's own code, staged deterministically with
`?shot=title|build|collapse|flight&seed=7`:

1. `1-title.jpg` — title screen, tower and bridge standing.
2. `2-build.jpg` — mid-build, ghost preview and toolbar visible.
3. `3-collapse.jpg` — tower mid-collapse in the quake, joints snapping.
4. `4-flight.jpg` — launcher vehicle mid-flight with the distance result.

## License

MIT — see LICENSE.
