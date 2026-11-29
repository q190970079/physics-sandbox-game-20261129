// Tinkerfall: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const GRID = 20;

// The gap the bridge challenge must span, and the pit floor below it.
export const GAP = { x1: 470, x2: 810, floorY: 700 };
export const GROUND = [
  { x1: 0, x2: GAP.x1, y: FIELD.groundY },
  { x1: GAP.x2, x2: FIELD.width, y: FIELD.groundY },
  { x1: GAP.x1, x2: GAP.x2, y: GAP.floorY },
];

export const TOOLS = [
  { id: 'select', label: 'Move', key: '1', hint: 'Drag parts' },
  { id: 'beam', label: 'Wood beam', key: '2', hint: 'Drag to place' },
  { id: 'metal', label: 'Metal bar', key: '3', hint: 'Drag to place' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to place' },
  { id: 'ball', label: 'Ball', key: '5', hint: 'Click to place' },
  { id: 'rope', label: 'Rope', key: '6', hint: 'Drag to hang' },
  { id: 'spring', label: 'Spring', key: '7', hint: 'Drag to place' },
  { id: 'weight', label: 'Weight', key: '8', hint: 'Click to place' },
  { id: 'wreck', label: 'Wrecking ball', key: '9', hint: 'Click to hang' },
  { id: 'bomb', label: 'Bomb', key: '0', hint: 'Click, then boom' },
  { id: 'erase', label: 'Erase', key: 'X', hint: 'Click a part' },
];

export const CHALLENGES = [
  { id: 'bridge', label: 'Span the gap', detail: 'Bridge the gap, drive the cart across' },
  { id: 'tower', label: 'Tower trial', detail: 'Tallest tower that survives the quake' },
  { id: 'launch', label: 'Launch', detail: 'Farthest rolling or flying vehicle' },
];

export const PALETTE = {
  backdrop: '#141a24',
  skyTop: '#1d2b45',
  skyBottom: '#2c3e5e',
  ground: '#3a2f26',
  groundTop: '#5a4632',
  pit: '#0e1118',
  wood: '#b07a3f',
  woodDark: '#7d5426',
  woodLight: '#d9a05b',
  metal: '#9aa7b8',
  metalDark: '#5d6b7d',
  rope: '#c9b183',
  spring: '#e5534b',
  wheel: '#22262e',
  wheelHub: '#f2c94c',
  ball: '#e5534b',
  weight: '#3d4450',
  bomb: '#1c1f26',
  particle: '#d9c9a3',
  dust: '#a89880',
  text: '#f2ede3',
  muted: '#9aa7b8',
  panel: '#1e2635',
  panelEdge: '#3a4a63',
  accent: '#f2c94c',
  good: '#6fcf7a',
  bad: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'tinkerfall.best';
