// The four cables: loose plug, dashed guide, port, and the connection animation.
import * as THREE from 'three';
import { canvasTexture, tube } from './scene.js';

export const CONNECT_TIME = 1.4;
export function createCables(scene, level) {
  const views = level.cables.map(c => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.45, metalness: 0.2 });
    const lit = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c.color, emissiveIntensity: 0.35 });
    const port = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.5), lit); port.position.set(c.port.x, c.port.y, -0.9); g.add(port);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.1), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.position.z = 0.27; port.add(hole);
    const plug = new THREE.Group(); g.add(plug);
    plug.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.45), body));
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.25), new THREE.MeshStandardMaterial({ color: 0xd9dde6, roughness: 0.2, metalness: 1 })); tip.position.x = 0.62; plug.add(tip);
    const tag = canvasTexture(256, 72, (x) => { x.fillStyle = '#100c24e6'; x.fillRect(0, 0, 256, 72); x.fillStyle = '#' + c.color.toString(16).padStart(6, '0'); x.fillRect(0, 62, 256, 10); x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText(c.name.toUpperCase(), 128, 46); });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tag })); sprite.scale.set(2.2, 0.62, 1); g.add(sprite);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    g.add(beam);
    const anchor = [c.start.x - 1.6, c.start.y + 0.1, -2.6];
    return { c, g, plug, sprite, beam, lit, body, anchor, line: null, last: -1 };
  });
  const from = c => new THREE.Vector3(c.start.x, c.start.y + 0.55, 0);
  return {
    reset() { for (const c of level.cables) { c.state = 'free'; c.t = 0; c.by = null; } views.forEach(v => (v.last = -1)); },
    update(dt, time) {
      const done = [];
      for (const v of views) {
        const c = v.c;
        if (c.state === 'moving') { c.t = Math.min(1, c.t + dt / CONNECT_TIME); if (c.t >= 1) { c.state = 'done'; done.push(c); } }
        const u = c.state === 'done' ? 1 : c.t, e = u * u * (3 - 2 * u);
        const p = from(c).lerp(new THREE.Vector3(c.port.x - 0.3, c.port.y, -0.55), e);
        p.y += Math.sin(Math.PI * e) * 4;
        v.plug.position.copy(p);
        if (c.state === 'free') v.plug.position.y += Math.sin(time * 3) * 0.08;
        if (v.last !== e) {
          v.last = e;
          if (v.line) { v.g.remove(v.line); v.line.geometry.dispose(); }
          const mid = [(v.anchor[0] + p.x) / 2, Math.min(v.anchor[1], p.y) + 0.2 - e * 1.5, -2.8];
          v.line = tube(v.g, [v.anchor, mid, [p.x - 0.45, p.y, p.z]], 0.14, v.body);
        }
        v.sprite.position.set(p.x, p.y + 1.1, p.z);
        v.sprite.visible = c.state !== 'done';
        v.beam.visible = c.state === 'free'; v.beam.position.set(c.start.x, c.start.y + 2.5, -0.6);
        v.lit.emissiveIntensity = c.state === 'done' ? 3 : 0.35 + Math.sin(time * 4) * 0.2;
      }
      return done;
    },
  };
}
