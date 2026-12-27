// Waypoint navigation built automatically from the level, plus four personalities.
import { G } from './physics.js';
import { platformAt } from './platforming.js';

export const PERSONA = {
  eve:   { speed: 0.88, think: 0.15, miss: 0.03, shove: 0.2, style: 'Fast and competitive' },
  dhruv: { speed: 0.80, think: 0.3,  miss: 0.0,  shove: 0.05, style: 'Strategic and intelligent' },
  satya: { speed: 0.80, think: 0.45, miss: 0.03, shove: 0.1, style: 'Balanced' },
  hyper: { speed: 0.90, think: 0.25, miss: 0.10, shove: 0.8, style: 'Aggressive and unpredictable' },
};

function arc(x, y, tx, ty, max = 8.8) {
  const rise = ty - y, apex = Math.max(rise, 0) + (rise > 1 ? 0.7 : 1.1);
  if (rise > 3.3) return null;
  const vy = Math.sqrt(2 * G * apex), T = vy / G + Math.sqrt(2 * (apex - rise) / G);
  const vx = (tx - x) / T;
  return Math.abs(vx) <= max ? { vx, vy, T } : null;
}
function blocked(level, x, y, j, target) {
  // would another surface catch the jumper before the target?
  for (let t = j.vy / G; t < j.T - 0.03; t += 0.03) {
    const px = x + j.vx * t, py = y + j.vy * t - G * t * t / 2, ny = y + j.vy * (t + 0.03) - G * (t + 0.03) ** 2 / 2;
    for (const p of level.platforms)
      if (p !== target && py >= p.y && ny < p.y && px > p.x0 - 0.3 && px < p.x1 + 0.3) return true;
  }
  return false;
}

export function buildGraph(level) {
  const nodes = [], byPlat = new Map();
  const add = (p, x) => {
    x = Math.max(p.x0 + 0.35, Math.min(p.x1 - 0.35, x));
    let list = byPlat.get(p); if (!list) byPlat.set(p, list = []);
    let n = list.find(m => Math.abs(m.x - x) < 0.3);
    if (!n) { n = { i: nodes.length, p, x, off: x - p.x0, edges: [] }; nodes.push(n); list.push(n); }
    return n;
  };
  const plat = id => level.platforms.find(p => p.id === id);
  for (const p of level.platforms) {
    add(p, p.x0); add(p, p.x1);
    for (let x = p.x0 + 3; x < p.x1 - 1; x += 3) add(p, x);
  }
  // take-off spots underneath and beside every other surface
  for (const a of level.platforms) for (const b of level.platforms) {
    if (a === b || a.x1 - a.x0 < 5) continue;
    for (const x of [b.x0 - 2.2, b.x1 + 2.2, b.x0 + 0.8, b.x1 - 0.8]) if (x > a.x0 && x < a.x1) add(a, x);
  }
  for (const c of level.climbs) {
    const lo = add(plat(c.bottom), c.x), hi = add(plat(c.top), c.x);
    lo.edges.push({ to: hi, type: 'climb', c, cost: (c.y1 - c.y0) / 5 });
    hi.edges.push({ to: lo, type: 'climb', c, cost: (c.y1 - c.y0) / 5 });
  }
  for (const c of level.cables) c.node = add(nearestPlatform(level, c.start.x, c.start.y), c.start.x);
  const buttonNode = add(plat('roof'), level.button.x);
  for (const list of byPlat.values()) {
    list.sort((a, b) => a.x - b.x);
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i], cost = (b.x - a.x) / 8;
      a.edges.push({ to: b, type: 'walk', cost }); b.edges.push({ to: a, type: 'walk', cost });
    }
  }
  for (const a of nodes) for (const b of nodes) {
    if (a.p === b.p || Math.abs(a.x - b.x) > 7.5 || b.p.y - a.p.y > 3.3) continue;
    const j = arc(a.x, a.p.y, b.x, b.p.y);
    if (!j || blocked(level, a.x, a.p.y, j, b.p)) continue;
    a.edges.push({ to: b, type: 'jump', cost: j.T + 0.25 + (a.p.move || b.p.move ? 0.6 : 0) });
  }
  return { nodes, byPlat, buttonNode };
}
export function nearestPlatform(level, x, y) {
  let best, bd = 1e9;
  for (const p of level.platforms) {
    const d = Math.abs(p.y - y) * 3 + Math.max(0, p.x0 - x, x - p.x1);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Dijkstra from wherever the actor is standing.
export function route(graph, a, target, jitter = 0) {
  const n = graph.nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n), done = new Array(n);
  for (const s of graph.byPlat.get(a.ground) || []) dist[s.i] = Math.abs(s.x - a.x) / 8;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) return { cost: Infinity, path: [] };
    if (u === target.i) break;
    done[u] = true;
    for (const e of graph.nodes[u].edges) {
      const d = dist[u] + e.cost * (1 + Math.random() * jitter);
      if (d < dist[e.to.i]) { dist[e.to.i] = d; prev[e.to.i] = { from: u, e }; }
    }
  }
  const path = [];
  let i = target.i;
  while (prev[i]) { path.unshift(prev[i].e); i = prev[i].from; }
  path.unshift({ type: 'walk', to: graph.nodes[i] });
  return { cost: dist[target.i], path };
}

export function createBrain(id, level, graph) {
  const persona = PERSONA[id];
  let path = [], goal = null, wait = 0.3 + Math.random() * 0.5, stuck = 0, lastX = 0, lastY = 0, replan = 0;
  function chooseGoal(a, world) {
    const open = level.cables.filter(c => c.state === 'free');
    if (!open.length) {
      if (world.ready()) return { node: graph.buttonNode, button: true };
      return null;
    }
    let best = null, score = Infinity;
    for (const c of open) {
      let s = route(graph, a, c.node).cost;
      const claimed = world.claims(c.id, a);
      if (id === 'dhruv') s += claimed * 6;                 // splits from rivals
      else if (id === 'hyper') s += Math.random() * 9 - claimed * 2; // contests them
      else if (id === 'eve') s += claimed * 1.5;
      else s += claimed * 3 + Math.random() * 2;
      if (s < score) { score = s; best = c; }
    }
    return { node: best.node, cable: best };
  }
  return {
    persona,
    get goalId() { return goal?.cable?.id; },
    reset() { path = []; goal = null; },
    think(a, world, dt) {
      const input = { mx: 0, run: true };
      if (a.state === 'ko' || a.busy > 0 || a.stun > 0) { path = []; return input; }
      if (a.state === 'climb') {
        const e = path[0];
        if (e?.type === 'climb') { if (e.to.p.y > e.c.y0 + 0.5) input.up = true; else input.down = true; }
        else input.up = true;
        return input;
      }
      if (a.state === 'hang') { input.up = true; return input; }
      if (a.state !== 'ground') { if (!a.ballistic) input.mx = a.face; return input; }
      if (wait > 0) { wait -= dt; return input; }

      replan -= dt;
      const goalGone = goal?.cable && goal.cable.state !== 'free';
      stuck += dt;
      if (Math.abs(a.x - lastX) + Math.abs(a.y - lastY) > 0.8) { stuck = 0; lastX = a.x; lastY = a.y; }
      const e0 = path[0];
      const lost = e0 && e0.type === 'walk' && e0.to.p !== a.ground;
      if (!path.length || goalGone || lost || stuck > 3 || replan <= 0) {
        goal = chooseGoal(a, world);
        if (!goal) { // nothing to do: close in on the roof while the last cable lands
          goal = { node: graph.byPlat.get(level.platforms.find(p => p.id === 'c8'))[1] };
        }
        path = route(graph, a, goal.node, stuck > 3 ? 1.2 : id === 'hyper' ? 0.5 : 0.08).path;
        stuck = 0; replan = 5;
      }
      // goal reached?
      if (goal.cable && goal.cable.state === 'free' && a.ground === goal.node.p && Math.abs(a.x - goal.cable.start.x) < 1.2) {
        input.interact = true; path = []; wait = persona.think; return input;
      }
      const e = path[0];
      if (!e) return input;
      if (e.type === 'walk') {
        if (e.to.p !== a.ground) { path = []; return input; }
        const tx = e.to.p.x0 + e.to.off, dx = tx - a.x;
        if (Math.abs(dx) < 0.25) { path.shift(); replan = Math.max(replan, 2); }
        else input.mx = Math.sign(dx) * Math.min(1, Math.abs(dx) + 0.3);
        return input;
      }
      // jumps and climbs start from the previous node, where we are now standing
      if (e.type === 'climb') {
        const dx = e.c.x - a.x;
        if (Math.abs(dx) > 0.4) input.mx = Math.sign(dx) * 0.6;
        else { a.climbCool = 0; if (e.to.p.y > a.y) input.up = true; else input.down = true; }
        if (Math.abs(a.y - e.to.p.y) < 0.2 && a.ground === e.to.p) path.shift();
        return input;
      }
      if (a.ground === e.to.p) { path.shift(); return input; }
      // predict where a moving target will be on landing
      let T = 0.7, j = null, tx = 0;
      for (let k = 0; k < 3; k++) {
        const q = platformAt(e.to.p, world.time + T);
        tx = q.x0 + e.to.off; j = arc(a.x, a.y, tx, q.y, 10.5);
        if (!j) break; T = j.T;
      }
      if (!j) { if (stuck > 2) path = []; return input; }
      const sloppy = Math.random() < persona.miss ? (Math.random() - 0.5) * 3 : 0;
      Object.assign(a, { vx: j.vx + sloppy, vy: j.vy, state: 'air', ground: null, ballistic: true, apex: a.y, face: Math.sign(j.vx) || a.face });
      a.events.push('jump');
      path.shift(); wait = persona.think * (a.speedMul < 0.6 ? 3 : a.speedMul < 0.75 ? 1.8 : 0.5);
      return input;
    },
  };
}
