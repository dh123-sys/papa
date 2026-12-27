// Side-view follow camera with look-ahead, zoom and shake.
export function createCamera(camera) {
  let x = 0, y = 3, d = 22, shake = 0, lead = 0;
  const api = {
    shake(v) { shake = Math.max(shake, v); },
    snap(tx, ty, dist) { x = tx; y = ty; d = dist; api.apply(0); },
    follow(a, zoom, dt) {
      const air = a.state === 'air' ? Math.max(-2.2, Math.min(1, a.vy * 0.11)) : 0;
      lead += ((a.face * Math.min(1, Math.abs(a.vx) / 6) * 2.4) - lead) * Math.min(1, dt * 2.5);
      // narrow screens pull back so enough of the route stays visible
      const fit = camera.aspect < 1.3 ? Math.min(1.7, 1.3 / camera.aspect) : 1;
      api.move(a.x + lead, Math.max(3.2, a.y + 2 + air), zoom * fit, dt, 6);
    },
    move(tx, ty, dist, dt, speed) {
      const k = 1 - Math.exp(-dt * speed);
      x += (tx - x) * k; y += (ty - y) * k; d += (dist - d) * (1 - Math.exp(-dt * 2.5));
      api.apply(dt);
    },
    apply(dt) {
      shake = Math.max(0, shake - dt * 2);
      const s = () => (Math.random() - 0.5) * shake;
      camera.position.set(x + s(), y + d * 0.08 + s(), d);
      camera.lookAt(x, y, 0);
    },
  };
  return api;
}
