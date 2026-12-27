// Four miniature characters built from primitives, styled after the reference photos.
import * as THREE from 'three';

export const CAST = {
  eve:   { name: 'Eve', look: 'longhair', skin: 0xe3ae8c, hair: 0x2a1712, shirt: 0x101013, pants: 0x4a5d86, accent: 0xd8ac3c, tag: '#ff7a1a' },
  dhruv: { name: 'Dhruv', look: 'moustache', skin: 0x9c6342, hair: 0x0d0b0b, shirt: 0x1b1b20, pants: 0x8a7a5e, accent: 0x55565e, tag: '#35c5ff' },
  satya: { name: 'Satya', look: 'spiky', skin: 0xb9774f, hair: 0x1c1716, shirt: 0xd9d6d8, pants: 0x3b3f4a, accent: 0x8a3b46, tag: '#42e37d' },
  hyper: { name: 'Hyper', look: 'tilak', skin: 0xbd7f55, hair: 0x14100f, shirt: 0x16171c, pants: 0x33456b, accent: 0xff7a1a, tag: '#ff5fc0' },
};
export const IDS = Object.keys(CAST);

const mats = new Map();
const mat = (color, rough = 0.7, metal = 0) => {
  const k = `${color}|${rough}|${metal}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return mats.get(k);
};
const SPHERE = new THREE.SphereGeometry(1, 20, 14);
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
}
const ball = (p, m, x, y, z, sx, sy = sx, sz = sx) => { const o = mesh(p, SPHERE, m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const cap = (p, m, r, len, x, y, z) => mesh(p, new THREE.CapsuleGeometry(r, len, 4, 10), m, x, y, z);
const joint = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

export function createCharacter(id) {
  const c = CAST[id], root = new THREE.Group(), body = joint(root, 0, 0, 0);
  const skin = mat(c.skin, 0.65), hair = mat(c.hair, 0.55), shirt = mat(c.shirt, 0.8), pants = mat(c.pants, 0.85);
  const hips = joint(body, 0, 0.62, 0);
  const legs = [-0.15, 0.15].map(z => {
    const leg = joint(hips, 0, 0, z); cap(leg, pants, 0.115, 0.18, 0, -0.18, 0);
    const knee = joint(leg, 0, -0.34, 0); cap(knee, pants, 0.1, 0.12, 0, -0.1, 0);
    ball(knee, mat(0xc9c9cf, 0.7), 0.07, -0.23, 0, 0.19, 0.1, 0.13);
    return { leg, knee };
  });
  const torso = joint(hips, 0, 0, 0);
  cap(torso, shirt, 0.24, 0.24, 0, 0.27, 0).scale.set(0.9, 1, 1.15);
  if (c.look === 'spiky') for (let i = 0; i < 22; i++) {
    const a = i * 2.4, y = 0.1 + (i % 7) * 0.06;
    ball(torso, mat(c.accent), Math.cos(a) * 0.22, y, Math.sin(a) * 0.28, 0.022);
  }
  if (c.look === 'tilak' || c.look === 'moustache') for (let i = 0; i < 3; i++) ball(torso, mat(0x999999, 0.3, 0.6), 0.222, 0.18 + i * 0.12, 0, 0.022);
  if (c.look === 'longhair') { const chain = mesh(torso, new THREE.TorusGeometry(0.14, 0.013, 6, 24), mat(c.accent, 0.3, 0.9), 0.07, 0.49, 0); chain.rotation.x = Math.PI / 2; chain.rotation.y = 0.5; }
  const arms = [-0.34, 0.34].map(z => {
    const arm = joint(torso, 0, 0.45, z); cap(arm, c.look === 'longhair' ? skin : shirt, 0.085, 0.16, 0, -0.13, 0);
    const elbow = joint(arm, 0, -0.27, 0); cap(elbow, skin, 0.072, 0.14, 0, -0.1, 0);
    ball(elbow, skin, 0, -0.23, 0, 0.095);
    return { arm, elbow };
  });

  // head, face looks along +x
  const head = joint(torso, 0, 0.62, 0);
  ball(head, skin, 0, 0.27, 0, 0.37, 0.4, 0.37);
  for (const z of [-0.36, 0.36]) ball(head, skin, -0.02, 0.24, z, 0.07, 0.1, 0.05);
  const eyes = [-0.13, 0.13].map(z => {
    const e = joint(head, 0.335, 0.31, z);
    ball(e, mat(0xffffff, 0.3), 0, 0, 0, 0.04, 0.062, 0.07);
    ball(e, mat(0x2a1608, 0.2), 0.035, 0, 0, 0.022, 0.038, 0.037);
    ball(e, mat(0xffffff, 0.1), 0.055, 0.015, 0.012, 0.008);
    return e;
  });
  const brows = [-0.13, 0.13].map(z => mesh(head, new THREE.BoxGeometry(0.04, 0.035, 0.14), hair, 0.355, 0.41, z));
  ball(head, skin, 0.37, 0.22, 0, 0.055, 0.07, 0.055);
  const mouth = ball(head, mat(c.look === 'longhair' ? 0xc04a5a : 0x5a2420, 0.5), 0.34, 0.095, 0, 0.03, 0.022, 0.085);
  const hairCap = (sx, sy, sz, x, y) => ball(head, hair, x, y, 0, sx, sy, sz);
  if (c.look === 'tilak') {
    hairCap(0.38, 0.24, 0.39, -0.05, 0.5);
    for (let i = 0; i < 7; i++) ball(head, hair, 0.2 - i * 0.04, 0.66 - Math.abs(i - 2) * 0.022, (i % 3 - 1) * 0.12, 0.17, 0.09, 0.13).rotation.z = 0.4;
    mesh(head, new THREE.BoxGeometry(0.02, 0.17, 0.04), mat(c.accent, 0.5), 0.357, 0.47, 0).rotation.z = 0.32;
  } else if (c.look === 'spiky') {
    hairCap(0.38, 0.23, 0.39, -0.05, 0.49);
    for (let i = 0; i < 34; i++) {
      const u = (i % 7) / 6 - 0.5, v = Math.floor(i / 7) / 4 - 0.5;
      const s = mesh(head, new THREE.ConeGeometry(0.075, 0.3, 6), hair, v * 0.46, 0.7 - u * u * 0.3 - v * v * 0.2, u * 0.56);
      s.rotation.set(u * 0.9, 0, -v * 0.7 - 0.25);
    }
    mesh(head, new THREE.BoxGeometry(0.02, 0.022, 0.17), hair, 0.375, 0.155, 0);
    ball(head, hair, 0.3, -0.035, 0, 0.06, 0.05, 0.1);
  } else if (c.look === 'moustache') {
    hairCap(0.39, 0.27, 0.4, -0.04, 0.5);
    ball(head, hair, 0.14, 0.58, 0.07, 0.24, 0.12, 0.3).rotation.x = 0.18;
    for (const z of [-0.065, 0.065]) ball(head, hair, 0.375, 0.15, z, 0.035, 0.036, 0.085).rotation.x = z * 3;
  } else {
    hairCap(0.39, 0.3, 0.405, -0.07, 0.47);
    ball(head, hair, -0.2, 0.2, 0, 0.27, 0.48, 0.41);
    ball(head, hair, -0.2, -0.17, 0, 0.19, 0.4, 0.37);
    for (const z of [-0.35, 0.35]) { cap(head, hair, 0.085, 0.52, 0.03, 0.04, z); cap(head, mat(0x6b3d24, 0.6), 0.045, 0.3, 0.07, -0.13, z * 1.04); }
    ball(head, mat(0x221012), 0.345, 0.2, 0.19, 0.014, 0.026, 0.026);
  }
  const blob = mesh(root, new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false }), 0, 0.02, 0);
  blob.rotation.x = -Math.PI / 2; blob.castShadow = false;
  root.userData.rig = { body, hips, torso, head, legs, arms, eyes, brows, mouth, t: Math.random() * 9, yaw: 0 };
  return root;
}
