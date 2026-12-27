// Turns keyboard / touch state into the same intent the AI produces.
export function playerInput(c) {
  const mx = (c.down('right') ? 1 : 0) - (c.down('left') ? 1 : 0);
  return {
    mx, run: c.down('sprint') || c.autoRun(),
    jump: c.pressed('jump'), up: c.down('up'), down: c.down('down'),
    drop: c.pressed('down'), interact: c.pressed('interact'),
  };
}
