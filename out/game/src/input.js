// Keyboard shortcuts for the tools and the simulation controls.
// One-shot presses are queued as bit flags and taken once by the loop.
export const ACTION_PAUSE = 1;
export const ACTION_UNDO = 2;
export const ACTION_CLEAR = 4;

export function createInput(world) {
  let actions = 0;
  const toolKeys = { Digit1: 'select', Digit2: 'beam', Digit3: 'metal', Digit4: 'wheel', Digit5: 'ball', Digit6: 'rope', Digit7: 'spring', Digit8: 'weight', Digit9: 'wreck', Digit0: 'bomb' };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') { if (!event.repeat) actions |= ACTION_PAUSE; event.preventDefault(); return; }
    if ((event.metaKey || event.ctrlKey) && event.code === 'KeyZ') { if (!event.repeat) actions |= ACTION_UNDO; event.preventDefault(); return; }
    if (toolKeys[event.code]) { world.state.tool = toolKeys[event.code]; return; }
    if (event.code === 'KeyX') { world.state.tool = 'erase'; return; }
    if (event.code === 'KeyG') { world.state.gravityOn = !world.state.gravityOn; return; }
    if (event.code === 'KeyC') { if (!event.repeat) actions |= ACTION_CLEAR; }
  });
  window.addEventListener('blur', () => { actions = 0; });

  return {
    takeActions() { const t = actions; actions = 0; return t; },
  };
}
