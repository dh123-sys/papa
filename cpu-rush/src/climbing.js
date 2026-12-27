// Ladders, hanging cables and ledge grabbing.
export const CLIMB_SPEED = 5;
export function tryStartClimb(a, level, input) {
  if (a.climbCool > 0 || !(input.up || input.down)) return false;
  for (const c of level.climbs) {
    if (Math.abs(a.x - c.x) > 0.75) continue;
    const goUp = input.up && a.y < c.y1 - 0.3 && a.y > c.y0 - 0.8;
    const goDown = input.down && a.y > c.y0 + 0.3 && a.y < c.y1 + 0.3;
    if (goUp || goDown) { Object.assign(a, { state: 'climb', climb: c, x: c.x, vx: 0, vy: 0, ground: null, ballistic: false }); return true; }
  }
  return false;
}
export function stepClimb(a, level, input, dt) {
  const c = a.climb, dir = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  a.climbDir = dir;
  a.y += dir * CLIMB_SPEED * a.speedMul * dt;
  if (input.jump) { a.state = 'air'; a.vy = 10; a.vx = input.mx * 7; a.climbCool = 0.35; a.apex = a.y; a.events.push('jump'); return; }
  const end = (y, id) => { const p = level.platforms.find(q => q.id === id); a.y = y; a.state = 'ground'; a.ground = p; a.climbCool = 0.3; };
  if (a.y >= c.y1 && dir > 0) end(c.y1, c.top);
  else if (a.y <= c.y0 && dir < 0) end(c.y0, c.bottom);
}
export function tryLedgeGrab(a, level) {
  if (a.vy > -1 || a.ballistic || a.climbCool > 0) return false;
  for (const p of level.platforms) {
    if (p.solid || p === a.dropThrough) continue;
    const rise = p.y - a.y;
    if (rise < 0.8 || rise > 1.9) continue;
    const left = a.x < p.x0 && p.x0 - a.x < 0.75 && a.face > 0;
    const right = a.x > p.x1 && a.x - p.x1 < 0.75 && a.face < 0;
    if (left || right) {
      Object.assign(a, { state: 'hang', ground: p, x: left ? p.x0 - 0.3 : p.x1 + 0.3, y: p.y - 1.55, vx: 0, vy: 0, hangSide: left ? 1 : -1, hangT: 0 });
      return true;
    }
  }
  return false;
}
export function stepHang(a, input, dt) {
  const p = a.ground; a.hangT += dt;
  a.x = a.hangSide > 0 ? p.x0 - 0.3 : p.x1 + 0.3; a.y = p.y - 1.55;
  if (a.hangT > 0.12 && (input.up || input.jump)) { a.x += a.hangSide * 0.75; a.y = p.y; a.state = 'ground'; a.climbCool = 0.2; }
  else if (input.down) { a.state = 'air'; a.ground = null; a.climbCool = 0.35; a.apex = a.y; }
}
