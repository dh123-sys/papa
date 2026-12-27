// Live minimap: platforms, climbables, cables, checkpoints, button and racers.
import { CAST } from './characters.js';
export function createMinimap(root, level) {
  const wrap = document.createElement('div'); wrap.id = 'minimap';
  wrap.innerHTML = '<canvas width="330" height="140"></canvas><div class="mm-btns"><button data-m="size" aria-label="Resize map">⤢</button><button data-m="hide" aria-label="Collapse map">–</button></div>';
  root.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), g = cv.getContext('2d');
  wrap.addEventListener('click', e => {
    const m = e.target.dataset.m;
    if (m === 'size') wrap.classList.toggle('big');
    if (m === 'hide') { wrap.classList.toggle('min'); e.target.textContent = wrap.classList.contains('min') ? '🗺' : '–'; }
  });
  const X = x => (x + 6) / 104 * 330, Y = y => 132 - (y + 1) / 33 * 126;
  return {
    el: wrap,
    draw(state, me) {
      g.clearRect(0, 0, 330, 140);
      g.strokeStyle = '#5f6aa8'; g.lineWidth = 3;
      for (const p of level.platforms) { g.beginPath(); g.moveTo(X(p.x0), Y(p.y)); g.lineTo(X(p.x1), Y(p.y)); g.stroke(); }
      g.strokeStyle = '#a8763c'; g.lineWidth = 2;
      for (const c of level.climbs) { g.beginPath(); g.moveTo(X(c.x), Y(c.y0)); g.lineTo(X(c.x), Y(c.y1)); g.stroke(); }
      level.checkpoints.forEach((c, i) => { g.fillStyle = state.flagged.has(i) ? '#39ff88' : '#777'; g.fillRect(X(c.x) - 1.5, Y(c.y) - 9, 3, 8); });
      for (const c of level.cables) {
        g.fillStyle = g.strokeStyle = '#' + c.color.toString(16).padStart(6, '0');
        g.strokeRect(X(c.port.x) - 4, Y(c.port.y) - 4, 8, 8);
        if (c.state !== 'done') { g.beginPath(); g.moveTo(X(c.start.x), Y(c.start.y) - 12); g.lineTo(X(c.start.x) + 6, Y(c.start.y) - 6); g.lineTo(X(c.start.x), Y(c.start.y)); g.lineTo(X(c.start.x) - 6, Y(c.start.y) - 6); g.fill(); }
        else g.fillRect(X(c.port.x) - 3, Y(c.port.y) - 3, 6, 6);
      }
      g.fillStyle = state.ready ? '#ffc400' : '#ff4040'; g.beginPath(); g.arc(X(level.button.x), Y(level.button.y) - 6, 6, 0, 7); g.fill();
      for (const r of [...state.racers].sort((a, b) => (a === me) - (b === me))) {
        g.fillStyle = CAST[r.id].tag; g.beginPath(); g.arc(X(r.actor.x), Y(r.actor.y) - 5, r === me ? 7 : 4.5, 0, 7); g.fill();
        if (r === me) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      }
    },
  };
}
