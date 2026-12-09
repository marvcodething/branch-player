const CLUSTERS = [
  ['kb1', ['Digit1', 'Digit2', 'Digit3', 'Digit4']],
  ['kb2', ['KeyQ', 'KeyW', 'KeyE', 'KeyR']],
  ['kb3', ['KeyA', 'KeyS', 'KeyD', 'KeyF']],
  ['kb4', ['KeyZ', 'KeyX', 'KeyC', 'KeyV']],
  ['kb5', ['Digit7', 'Digit8', 'Digit9', 'Digit0']],
  ['kb6', ['KeyU', 'KeyI', 'KeyO', 'KeyP']],
  ['kb7', ['KeyJ', 'KeyK', 'KeyL', 'Semicolon']]
];

export function createVoters(vote, render) {
  const known = new Set();
  const previous = new Map();
  let active = true;
  const down = e => {
    if (!active || e.repeat || e.target.closest?.('input, select, textarea')) return;
    for (const [id, keys] of CLUSTERS) {
      const index = keys.indexOf(e.code);
      if (index !== -1) { if (vote(id, index)) known.add(id); render([...known]); return; }
    }
  };
  const connected = e => { if (e.gamepad.index < 4) { known.add(`pad${e.gamepad.index}`); render([...known]); } };
  const disconnected = e => { known.delete(`pad${e.gamepad.index}`); render([...known]); };
  document.addEventListener('keydown', down);
  window.addEventListener('gamepadconnected', connected);
  window.addEventListener('gamepaddisconnected', disconnected);
  function poll() {
    if (!active) return;
    for (const pad of navigator.getGamepads?.() || []) {
      if (!pad || pad.index >= 4) continue;
      const id = `pad${pad.index}`;
      const was = previous.get(id) || [false, false, false, false];
      for (let i = 0; i < 4; i++) {
        const pressed = !!pad.buttons[i]?.pressed;
        if (pressed && !was[i] && vote(id, i)) known.add(id);
        was[i] = pressed;
      }
      previous.set(id, was);
    }
    render([...known]);
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
  return {
    click: (i) => { if (vote('screen', i)) { known.add('screen'); render([...known]); } },
    stop: () => { active = false; document.removeEventListener('keydown', down); window.removeEventListener('gamepadconnected', connected); window.removeEventListener('gamepaddisconnected', disconnected); }
  };
}
