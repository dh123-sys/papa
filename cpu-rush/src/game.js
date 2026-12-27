// Race rules: racers, cables, hazards, checkpoints, power button, winner.
import { createActor, stepActor, respawn, knock } from './physics.js';
import { createLevel, movePlatforms } from './platforming.js';
import { buildGraph, createBrain, route } from './ai.js';
import { IDS, CAST } from './characters.js';
import { playerInput } from './player.js';

export const DIFFICULTY = { easy: 0.68, normal: 0.8, hard: 0.98 };

export function createGame(level, cables, controls, emit) {
  const graph = buildGraph(level);
  const state = { racers: [], time: 0, ready: false, on: false, winner: null, flagged: new Set([0]), upgradeTaken: false, screws: [] };
  let me = null;
  const world = {
    get time() { return state.time; },
    ready: () => state.ready,
    claims: (id, self) => state.racers.filter(r => r.actor !== self && r.brain?.goalId === id).length,
  };
  function start(playerId, difficulty = 'normal') {
    const others = IDS.filter(i => i !== playerId);
    state.racers = [playerId, ...others].map((id, n) => {
      const actor = createActor(id, 1 - n * 1.1 + 2.5, 0);
      actor.x = [4.5, 3, 1.2, -0.6][n]; actor.ground = level.platforms[0]; actor.checkpoint = { x: actor.x, y: 0 };
      const brain = n ? createBrain(id, level, graph) : null;
      if (brain) actor.speedMul = brain.persona.speed * DIFFICULTY[difficulty];
      return { id, actor, brain, name: CAST[id].name, shoveT: 2, notReady: false, inZone: false };
    });
    me = state.racers[0];
    Object.assign(state, { time: 0, ready: false, on: false, winner: null, upgradeTaken: false });
    state.flagged = new Set([0]);
    state.screws = level.hazards.drops.map(d => ({ x: d.x, y: d.top, on: false }));
    cables.reset();
    return me;
  }
  function hazards(dt) {
    const t = state.time;
    level.hazards.drops.forEach((d, i) => {
      const s = state.screws[i], u = (t + i * 1.3) % d.period;
      s.on = u < 2.2; s.y = d.top - 6 * u * u;
    });
    for (const r of state.racers) {
      const a = r.actor;
      if (a.ko > 0) continue;
      const cx = a.x, cy = a.y + 0.9;
      for (const f of level.hazards.fans)
        if (Math.hypot(cx - f.x, cy - f.y) < f.r + 0.25) knock(a, (cx < f.x ? -1 : 1) * 10, 8);
      for (const s of level.hazards.swings) {
        const ang = Math.sin(t * s.w) * s.amp, bx = s.x + Math.sin(ang) * (s.len + 0.3), by = s.y - Math.cos(ang) * (s.len + 0.3);
        if (Math.hypot(cx - bx, cy - by) < 0.95) knock(a, Math.cos(t * s.w) > 0 ? 9 : -9, 7);
      }
      for (const s of state.screws) if (s.on && Math.abs(cx - s.x) < 0.7 && Math.abs(cy - s.y) < 0.9) knock(a, (cx < s.x ? -1 : 1) * 6, 3);
      const mc = level.hazards.mouseCable;
      // tripping: walking or running straight into the mouse cable
      if (a.state === 'ground' && a.ground?.id === 'deskM' && Math.abs(a.x - mc.x) < 0.4 && Math.abs(a.vx) > 6) {
        if (r === me) knock(a, a.vx * 0.5, 5); else a.vy = 0;
      }
      if (a.state === 'ground') {
        level.checkpoints.forEach((c, i) => {
          if (Math.abs(a.x - c.x) < 1.6 && Math.abs(a.y - c.y) < 0.5 && (a.checkpoint.x !== c.x || a.checkpoint.y !== c.y)) {
            a.checkpoint = { x: c.x, y: c.y };
            if (r === me) { state.flagged.add(i); emit('checkpoint'); }
          }
        });
      }
      if (!state.upgradeTaken && Math.hypot(cx - level.upgrade.x, cy - level.upgrade.y) < 1.2) {
        state.upgradeTaken = true; a.canDouble = true; emit('upgrade', r);
      }
    }
  }
  function shoves(dt) {
    for (const r of state.racers) {
      if (!r.brain) continue;
      r.shoveT -= dt;
      if (r.shoveT > 0) continue;
      const a = r.actor;
      const o = state.racers.find(o => o !== r && a.state === 'ground' && o.actor.state === 'ground' && Math.abs(o.actor.x - a.x) < 1 && Math.abs(o.actor.y - a.y) < 0.6 && o.actor.busy <= 0);
      if (o && state.time > 6) {
        r.shoveT = 7;
        if (Math.random() < r.brain.persona.shove && knock(o.actor, Math.sign(o.actor.x - a.x || 1) * 7, 6)) emit('shove', r, o);
      }
    }
  }
  function button() {
    const b = level.button;
    for (const r of state.racers) {
      const a = r.actor;
      const zone = a.state === 'ground' && a.ground?.id === 'roof' && Math.abs(a.x - b.x) < 1.5;
      if (zone && state.ready) { win(r); return; }
      if (zone && !r.inZone) {
        const missing = level.cables.filter(c => c.state !== 'done').map(c => c.name);
        emit('notready', r, missing);
        // the button throws early arrivals back down, so nobody can camp on it
        a.dropThrough = a.ground; a.dropT = 0.4; a.invuln = 0; knock(a, -8, 6); r.brain?.reset();
      }
      r.inZone = zone;
    }
  }
  function win(r) {
    state.on = true; state.winner = r;
    for (const o of state.racers) { o.actor.vx = o.actor.vy = 0; o.actor.busy = 0; }
    r.actor.x = level.button.x;
    emit('win', r);
  }
  function progress(r) {
    const a = r.actor;
    if (state.winner === r) return 1e9;
    if (state.ready) return 1000 - Math.hypot((level.button.x - a.x) * 0.5, (level.button.y - a.y) * 2);
    return a.connected * 100 + a.y * 2 + a.x * 0.2;
  }
  return {
    state, graph, start, progress,
    get me() { return me; },
    ranking: () => [...state.racers].sort((x, y) => progress(y) - progress(x)),
    nearCable: r => level.cables.find(c => c.state === 'free' && r.actor.state === 'ground' && Math.abs(r.actor.x - c.start.x) < 1.5 && Math.abs(r.actor.y - c.start.y) < 0.8),
    step(dt, autoplay) {
      if (state.on) return;
      state.time += dt;
      movePlatforms(level, state.time);
      for (const r of state.racers) {
        let input = r.brain ? r.brain.think(r.actor, world, dt) : (autoplay ? { mx: 0 } : playerInput(controls));
        stepActor(r.actor, level, input, dt);
        if (input.interact && r.actor.state === 'ground' && r.actor.busy <= 0) {
          const c = this.nearCable(r);
          if (c) { c.state = 'moving'; c.t = 0; c.by = r; r.actor.busy = 1.1; r.actor.vx = 0; r.actor.face = Math.sign(c.port.x - r.actor.x) || 1; emit('grab', r, c); }
        }
      }
      hazards(dt); shoves(dt);
      for (const c of cables.update(dt, state.time)) {
        if (c.by) c.by.actor.connected++;
        state.ready = level.cables.every(k => k.state === 'done');
        emit('connected', c.by, c);
        if (state.ready) { emit('ready'); state.racers.forEach(r => { r.brain?.reset(); r.inZone = false; }); }
      }
      button();
      for (const r of state.racers) {
        for (const e of r.actor.events) emit('actor', r, e);
        r.actor.events.length = 0;
      }
    },
  };
}
