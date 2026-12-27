import { tryStartClimb, stepClimb, tryLedgeGrab, stepHang } from './climbing.js';
export const G = 32, JUMP_V = 13.6, WALK = 5.5, RUN = 9.2;

export function createActor(id, x, y) {
  return { id, x, y, vx: 0, vy: 0, face: 1, state: 'ground', ground: null, apex: y, climb: null, climbDir: 0,
    climbCool: 0, coyote: 0, busy: 0, ko: 0, stun: 0, invuln: 0, land: 0, ballistic: false, dropThrough: null, dropT: 0,
    speedMul: 1, canDouble: false, usedDouble: false, checkpoint: { x, y }, connected: 0, events: [] };
}
export function respawn(a) {
  Object.assign(a, { x: a.checkpoint.x, y: a.checkpoint.y + 0.05, vx: 0, vy: 0, state: 'air', ground: null, ballistic: false, apex: a.checkpoint.y, invuln: 1.6, stun: 0 });
}
export function knock(a, vx, vy) {
  if (a.invuln > 0 || a.ko > 0) return false;
  Object.assign(a, { vx, vy, state: 'air', ground: null, ballistic: false, stun: 0.45, invuln: 1.3, apex: a.y, busy: 0 });
  a.events.push('hit'); return true;
}
function knockOut(a, time) { a.ko = time; a.vx = a.vy = 0; a.state = 'ko'; a.events.push('ko'); }

export function stepActor(a, level, input, dt) {
  a.climbCool -= dt; a.invuln -= dt; a.land -= dt; a.stun -= dt;
  if (a.dropT > 0 && (a.dropT -= dt) <= 0) a.dropThrough = null;
  if (a.ko > 0) { if ((a.ko -= dt) <= 0) respawn(a); return; }
  if (a.busy > 0) { a.busy -= dt; return; }
  if (a.stun > 0) input = { mx: 0 };
  if (a.ground && a.ground.move && (a.state === 'ground')) { a.x += a.ground.dx || 0; a.y = a.ground.y; }
  if (a.state === 'climb') return stepClimb(a, level, input, dt);
  if (a.state === 'hang') return stepHang(a, input, dt);
  if (tryStartClimb(a, level, input)) return;

  const grounded = a.state === 'ground';
  if (grounded) { a.coyote = 0.1; a.usedDouble = false; } else a.coyote -= dt;
  if (!a.ballistic) {
    const target = input.mx * (input.run ? RUN : WALK) * a.speedMul;
    const accel = grounded ? (a.ground?.slippery ? 9 : 70) : (a.stun > 0 ? 2 : 34);
    a.vx += Math.max(-accel * dt, Math.min(accel * dt, target - a.vx));
  }
  if (Math.abs(a.vx) > 0.2 && a.stun <= 0) a.face = Math.sign(a.vx);

  if (grounded && input.down && !a.ground.solid && input.drop) {
    a.dropThrough = a.ground; a.dropT = 0.35; a.state = 'air'; a.ground = null; a.apex = a.y;
  } else if (input.jump) {
    if (a.coyote > 0) { a.vy = JUMP_V; a.coyote = 0; a.state = 'air'; a.ground = null; a.apex = a.y; a.events.push('jump'); }
    else if (a.canDouble && !a.usedDouble) { a.vy = JUMP_V * 0.85; a.usedDouble = true; a.apex = a.y; a.events.push('jump'); }
  }
  if (a.state === 'ground') {
    const p = a.ground;
    if (a.x < p.x0 - 0.25 || a.x > p.x1 + 0.25) { a.state = 'air'; a.ground = null; a.apex = a.y; a.vy = 0; }
  }
  a.x = Math.max(level.minX, Math.min(level.maxX, a.x + a.vx * dt));
  if (a.state === 'ground') return;

  const prevY = a.y, wasFalling = a.apex - a.y;
  a.vy = Math.max(-26, a.vy - G * dt);
  a.y += a.vy * dt;
  a.apex = Math.max(a.apex, a.y);
  if (wasFalling < 7 && a.apex - a.y >= 7) a.events.push('fall');
  if (a.vy <= 0) {
    let best = null;
    for (const p of level.platforms) {
      if (p === a.dropThrough) continue;
      const prevTop = p.y - (p.dy || 0);
      if (prevY >= prevTop - 0.02 && a.y <= p.y && a.x > p.x0 - 0.3 && a.x < p.x1 + 0.3 && (!best || p.y > best.y)) best = p;
    }
    if (best) {
      const drop = a.apex - best.y;
      a.y = best.y; a.vy = 0; a.state = 'ground'; a.ground = best; a.land = 0.18; a.ballistic = false; a.dropThrough = null;
      if (drop > 0.8) a.events.push('land');
      if (drop > 15) knockOut(a, 1.1);
      return;
    }
    if (tryLedgeGrab(a, level)) return;
  }
  if (a.y < -9) knockOut(a, 0.6);
}
