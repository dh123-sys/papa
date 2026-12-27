// Level layout: every surface, climbable, hazard, checkpoint and objective.
export const P = (id, x0, x1, y, kind, extra = {}) => ({ id, x0, x1, y, kind, bx: x0, by: y, ...extra });
export function createLevel() {
  const platforms = [
    P('deskL', -6, 27, 0, 'desk', { solid: true }),
    P('deskM', 31, 54, 0, 'desk', { solid: true }),
    P('case', 56.5, 82, 0, 'case', { solid: true }),
    P('deskR', 85, 97, 0, 'desk', { solid: true }),
    // keyboard route
    P('k1', 9, 12, 2.2, 'key', { label: 'W' }), P('k2', 13.5, 16.5, 4, 'key', { label: 'A' }),
    P('k3', 19, 24, 5.6, 'key', { label: 'SPACE' }), P('k4', 14, 17, 7.8, 'key', { label: 'ESC' }),
    P('k5', 26.5, 29.5, 3.4, 'key', { label: 'S', move: { ax: 0, ay: 1.2, w: 1.3 } }),
    // mouse, monitor ledges, outer route
    P('mouse', 32, 36.5, 2.2, 'mouse'),
    P('m1', 38, 41.5, 4.4, 'ledge'), P('m2', 43, 46, 6.8, 'ledge'), P('m3', 38, 41, 8.4, 'ledge'),
    P('m4', 43.5, 49, 9.6, 'shelf'), P('m5', 50.5, 54.6, 11.4, 'ledge'),
    P('io', 56.5, 60, 13, 'pcb'),
    // inside the cabinet
    P('psu', 60, 68, 2.5, 'psu'), P('c1', 70, 75, 4.8, 'pcb'), P('c2', 77, 81.5, 7, 'pcb'),
    P('gpu', 61, 72, 9, 'gpu'), P('c3', 73.5, 77, 11, 'pcb', { slippery: true }),
    P('ram1', 66, 70, 12.6, 'ram'), P('ram2', 71.5, 74.5, 14.5, 'ram'), P('c4', 76.5, 81.5, 16.5, 'pcb'),
    P('hs', 61, 65, 15.2, 'heatsink'), P('cool', 66.5, 72, 17.6, 'heatsink', { slippery: true }),
    P('c5', 68, 71, 20.1, 'ram'), P('mv', 63, 66, 20.6, 'mover', { move: { ax: 0, ay: 1.4, w: 1.1 } }),
    P('c6', 58.5, 62, 22.4, 'pcb'), P('c7', 66, 70, 23.8, 'ram'),
    P('mv2', 71, 74, 24.4, 'mover', { move: { ax: 1.0, ay: 0, w: 1.4 } }),
    P('c8', 75, 79, 25.6, 'pcb'),
    P('roof', 56.5, 82, 28.2, 'roof'),
  ];
  const climbs = [
    { x: 53.6, y0: 0, y1: 11.4, kind: 'usb', top: 'm5', bottom: 'deskM' },
    { x: 7, y0: 0, y1: 7, kind: 'wire', top: null, bottom: 'deskL' },
    { x: 80, y0: 16.5, y1: 28.2, kind: 'ladder', top: 'roof', bottom: 'c4' },
    { x: 60, y0: 22.4, y1: 28.2, kind: 'wire', top: 'roof', bottom: 'c6' },
    { x: 62.5, y0: 2.5, y1: 9, kind: 'ladder', top: 'gpu', bottom: 'psu' },
  ];
  // the desk wire gets its own perch
  platforms.push(P('perch', 5.5, 8.5, 7, 'ledge'));
  climbs[1].top = 'perch';
  const cables = [
    { id: 'power', name: 'Power', color: 0xffc400, start: { x: 35, y: 0 }, port: { x: 58.2, y: 1.1 } },
    { id: 'hdmi', name: 'HDMI', color: 0x8b5cf6, start: { x: 47.5, y: 9.6 }, port: { x: 69.5, y: 9.7 } },
    { id: 'usb', name: 'USB', color: 0x2196ff, start: { x: 21.5, y: 5.6 }, port: { x: 57.4, y: 14 } },
    { id: 'eth', name: 'Ethernet', color: 0x22d46b, start: { x: 93, y: 0 }, port: { x: 79.6, y: 17.4 } },
  ];
  const checkpoints = [
    { x: 0, y: 0 }, { x: 33.5, y: 2.2 }, { x: 45, y: 9.6 }, { x: 72, y: 0 }, { x: 87, y: 0 },
    { x: 63, y: 9 }, { x: 79, y: 16.5 }, { x: 68, y: 23.8 },
  ];
  const hazards = {
    fans: [{ x: 66, y: 6, r: 1.15 }, { x: 76, y: 21.5, r: 1.3 }],
    swings: [{ x: 29, y: 10, len: 7.2, w: 1.7, amp: 0.9 }, { x: 53, y: 20, len: 7, w: 1.4, amp: 0.8 }],
    drops: [{ x: 74, top: 27, period: 4.2 }, { x: 24.5, top: 16, period: 5.3 }, { x: 64, top: 27, period: 6.1 }],
    mouseCable: { x: 40, y: 0.35, w: 0.9 },
  };
  const upgrade = { x: 15.5, y: 8.6 };
  const button = { x: 77.5, y: 28.2 };
  return { platforms, climbs, cables, checkpoints, hazards, upgrade, button, minX: -5.5, maxX: 96.5 };
}
export function movePlatforms(level, t) {
  for (const p of level.platforms) {
    if (!p.move) continue;
    const s = Math.sin(t * p.move.w), w = p.x1 - p.x0;
    const nx = p.bx + p.move.ax * s, ny = p.by + p.move.ay * s;
    p.dx = nx - p.x0; p.dy = ny - p.y; p.x0 = nx; p.x1 = nx + w; p.y = ny;
  }
}
export function platformAt(p, t) {
  const w = p.x1 - p.x0;
  if (!p.move) return { x0: p.x0, y: p.y, w };
  const s = Math.sin(t * p.move.w);
  return { x0: p.bx + p.move.ax * s, y: p.by + p.move.ay * s, w };
}
