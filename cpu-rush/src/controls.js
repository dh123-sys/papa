// Keyboard state shared with the touch buttons.
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyE: 'interact', ShiftLeft: 'sprint', ShiftRight: 'sprint', Escape: 'pause' };
export function createControls() {
  const held = new Map(), edge = new Set();
  let moveHeld = 0, touch = false;
  const api = {
    set(action, source, on) {
      let s = held.get(action); if (!s) held.set(action, s = new Set());
      if (on) { if (!s.size) edge.add(action); s.add(source); } else s.delete(source);
    },
    down: a => !!held.get(a)?.size,
    pressed: a => edge.has(a),
    endStep() { edge.clear(); },
    clear() { held.clear(); edge.clear(); moveHeld = 0; },
    tick(dt) { moveHeld = api.down('left') || api.down('right') ? moveHeld + dt : 0; },
    autoRun: () => touch && moveHeld > 0.35,
    useTouch(v) { touch = v; },
  };
  addEventListener('keydown', e => {
    const a = KEYS[e.code]; if (!a) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) api.set(a, e.code, true);
  });
  addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) api.set(a, e.code, false); });
  addEventListener('blur', () => api.clear());
  return api;
}
