// Renderer, lighting, the giant gaming setup, and the streaming room for the intro.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const M = (color, rough = 0.6, metal = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const glow = (color, power = 2) => M(0x111111, 0.4, 0, { emissive: color, emissiveIntensity: power });

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.canvas = c;
  return t;
}
function box(parent, w, h, d, m, x, y, z, r = 0.08) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
function cyl(parent, r, h, m, x, y, z, seg = 24) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
}
export function tube(parent, pts, r, m) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const o = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 8), m); o.castShadow = true; parent.add(o); return o;
}
function label(text, w, h, color = '#fff', bg = null) {
  const tex = canvasTexture(256, Math.round(256 * h / w), (g, W, H) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = H * 0.7; g.font = `800 ${s}px sans-serif`;
    while (g.measureText(text).width > W * 0.9) g.font = `800 ${--s}px sans-serif`;
    g.fillText(text, W / 2, H / 2);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0a18); scene.fog = new THREE.Fog(0x0b0a18, 45, 110);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 300);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.1);
  sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -18, near: 1, far: 70 });
  scene.add(sun, sun.target, new THREE.HemisphereLight(0x8fa6ff, 0x241a30, 0.7));
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.35, 0.95);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  const gfx = {
    renderer, scene, camera, sun, quality: 'medium',
    setQuality(q) {
      gfx.quality = q;
      renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'low' ? 0.85 : q === 'medium' ? 1.4 : 2));
      sun.castShadow = q !== 'low';
      const size = q === 'high' ? 2048 : 1024;
      sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null;
      gfx.resize();
    },
    resize() {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    },
    focus(x, y) { sun.position.set(x - 9, y + 18, 16); sun.target.position.set(x, y, 0); },
    render() { if (gfx.quality === 'high') composer.render(); else renderer.render(scene, camera); },
  };
  return gfx;
}

export function buildWorld(scene, level) {
  const world = new THREE.Group(); scene.add(world);
  const anim = [];
  const wood = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#5a3a28'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${i % 2 ? '30,15,8' : '150,100,65'},.25)`; g.lineWidth = 1 + (i % 4); const y = (i * 97) % h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 14, w * .6, y - 14, w, y); g.stroke(); }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(5, 1);
  const pcb = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#0c2b26'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d6a55'; g.fillStyle = '#c9a54a'; g.lineWidth = 3;
    for (let i = 0; i < 90; i++) { const x = (i * 131) % w, y = (i * 71) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 70, y + 30); g.lineTo(x + 70, y + 70); g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  });
  const desk = M(0xffffff, 0.55, 0.05, { map: wood }), black = M(0x15161c, 0.45, 0.6), steel = M(0x9aa0ad, 0.3, 0.9), board = M(0xffffff, 0.6, 0.3, { map: pcb });
  const rgb = [0x00e5ff, 0xff2bd6, 0x7c4dff, 0x39ff88];

  // desk surfaces and edges
  for (const p of level.platforms.filter(p => p.kind === 'desk')) {
    const w = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2;
    box(world, w, 1.6, 9, desk, cx, -0.8, -1.5);
    box(world, w - 0.3, 0.09, 0.09, glow(0x7c4dff), cx, -0.3, 3.02, 0);
  }
  // back wall with neon strips
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(220, 90), M(0x15132a, 0.95, 0));
  wall.position.set(45, 20, -16); world.add(wall);
  for (let i = 0; i < 9; i++) box(world, 0.25, 8 + (i % 3) * 5, 0.2, glow(rgb[i % 4], 1.4), -8 + i * 14, 12 + (i % 4) * 5, -15.7, 0);

  // giant monitor, behind the middle of the route
  box(world, 24, 13.5, 0.8, black, 31, 18, -8.5, 0.3);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(22.8, 12.4), new THREE.MeshBasicMaterial({ map: gameScreen(), color: 0x999999 }));
  screen.position.set(31, 18.1, -8.05); world.add(screen);
  box(world, 1.6, 11, 1, steel, 31, 5.5, -8.8); box(world, 9, 0.5, 4, steel, 31, 0.25, -8);
  anim.push(t => drawGame(screen.material.map, t));

  // keyboard base, headphones, mug
  box(world, 24, 0.5, 5.5, black, 17, 0.02 - 0.25, -1.8, 0.2);
  for (let i = 0; i < 40; i++) {
    const x = 6.5 + (i % 13) * 1.75, row = Math.floor(i / 13);
    box(world, 1.4, 0.55, 1.1, M(0x23242e, 0.5, 0.2), x, 0.3, -2.2 - row * 1.3, 0.18);
    box(world, 1.1, 0.04, 0.06, glow(rgb[i % 4], 1.3), x, 0.05, -1.6 - row * 1.3, 0);
  }
  const hp = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 12, 40, Math.PI), black); hp.position.set(-1, 4.5, -7); world.add(hp);
  for (const x of [-4, 2]) box(world, 1.6, 3, 1.4, M(0x22232c, 0.4, 0.5), x, 3.5, -7, 0.6);
  cyl(world, 1.6, 3.4, M(0xd8323c, 0.3, 0.2), 50, 1.7, -5.5);

  // CPU cabinet shell (cut away towards the camera)
  const cw = 26.5, cx = 69.4;
  box(world, cw, 29.5, 0.5, black, cx, 14.4, -5);
  const mobo = new THREE.Mesh(new THREE.PlaneGeometry(22, 23), board); mobo.position.set(69.5, 15, -4.7); mobo.receiveShadow = true; world.add(mobo);
  for (const x of [56.3, 82.6]) for (const z of [-4.6, 2.2]) box(world, 0.45, 29.5, 0.45, steel, x, 14.2, z);
  for (const y of [-0.3, 28.6]) box(world, cw, 0.3, 0.45, steel, cx, y, 2.2);
  box(world, cw - 1, 0.1, 0.1, glow(0x00e5ff), cx, 27.6, 2.1, 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(cw, 28), new THREE.MeshPhysicalMaterial({ color: 0x88bbff, transparent: true, opacity: 0.05, roughness: 0.02, metalness: 0, depthWrite: false }));
  glass.position.set(cx, 14.2, 2.45); world.add(glass);
  const chip = box(world, 4, 4, 0.6, steel, 70, 22, -4.4); const chipText = label('CPU', 2.6, 1.3, '#1b1d25'); chipText.position.z = 0.32; chip.add(chipText);
  for (let i = 0; i < 4; i++) { box(world, 0.35, 9, 0.9, black, 74.5 + i * 0.8, 22, -4.2); box(world, 0.36, 0.3, 0.92, glow(rgb[i]), 74.5 + i * 0.8, 26.7, -4.2, 0); }
  // decorative and hazard fans
  const fan = (x, y, z, r, color, speed) => {
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.09, 10, 48), glow(color, 1.8)));
    const rotor = new THREE.Group(); g.add(rotor);
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.82, r * 0.32, 0.06), M(0x2b2d3a, 0.35, 0.5)); const a = i / 7 * Math.PI * 2; b.position.set(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 0); b.rotation.set(0.45, 0, a + 0.25); rotor.add(b); }
    rotor.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 16, 12), steel));
    anim.push(t => (rotor.rotation.z = -t * speed));
  };
  for (let i = 0; i < 3; i++) fan(60.5, 6 + i * 8.3, -4.2, 2.6, rgb[i], 5);
  for (const f of level.hazards.fans) fan(f.x, f.y, -0.1, f.r, 0xff3b3b, 9);

  // platforms
  const movers = [];
  for (const p of level.platforms) {
    if (p.solid) continue;
    const g = new THREE.Group(), w = p.x1 - p.x0; g.position.set((p.x0 + p.x1) / 2, p.y, 0); world.add(g);
    if (p.kind === 'key') {
      box(g, w, 0.9, 2, M(0x30323f, 0.45, 0.25), 0, -0.45, 0, 0.3);
      const l = label(p.label, Math.min(w * 0.8, 2.4), 0.6, '#7ff6ff'); l.position.set(0, -0.45, 1.02); g.add(l);
      if (!p.move) box(g, 0.25, p.y, 0.25, black, 0, -p.y / 2 - 0.4, -0.8, 0);
    } else if (p.kind === 'mouse') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0x1d1e27, 0.25, 0.5));
      m.scale.set(w / 2 + 0.3, 2.2, 1.8); m.position.y = -2.2; m.castShadow = true; g.add(m);
      box(g, w, 0.18, 1.6, black, 0, -0.09, 0); box(g, 0.3, 0.3, 0.6, glow(0xff2bd6), 0.6, 0.05, -0.2);
    } else if (p.kind === 'gpu') {
      box(g, w, 1.5, 2.4, M(0x24262f, 0.3, 0.75), 0, -0.75, -0.5, 0.25); box(g, w - 0.6, 0.12, 0.1, glow(0x39ff88), 0, -0.25, 0.72, 0);
      const l = label('GRAPHICS CARD', 6, 0.7, '#e8ecff'); l.position.set(-1.5, -0.85, 0.72); g.add(l);
      for (const x of [2.2, 4.2]) fan(p.x0 + w / 2 + x, p.y - 0.8, 0.8, 0.62, 0x39ff88, 12);
    } else if (p.kind === 'ram') {
      box(g, w, 0.45, 1.5, M(0x12141b, 0.35, 0.6), 0, -0.22, 0);
      for (let i = 0; i < w * 2 - 1; i++) box(g, 0.3, 0.12, 0.05, glow(rgb[i % 4], 1.5), -w / 2 + 0.4 + i * 0.48, -0.2, 0.77, 0);
    } else if (p.kind === 'heatsink' || p.kind === 'psu') {
      const ps = p.kind === 'psu';
      box(g, w, 0.3, 2, ps ? black : M(p.slippery ? 0xbfeaff : 0xaab0bd, p.slippery ? 0.05 : 0.3, 0.9), 0, -0.15, 0);
      for (let i = 0; i < w * 2; i++) box(g, 0.14, 0.8, 1.7, ps ? black : steel, -w / 2 + 0.25 + i * 0.5, -0.65, -0.1, 0);
      if (ps) { const l = label('PSU 750W', 4, 0.8, '#ffd54a'); l.position.set(0, -0.7, 0.9); g.add(l); }
    } else if (p.kind === 'roof') {
      box(g, w, 0.55, 7, black, 0, -0.28, -1.4); box(g, w - 0.4, 0.08, 0.08, glow(0xff2bd6), 0, -0.28, 2.15, 0);
    } else {
      const col = p.kind === 'mover' ? M(0x4350a8, 0.35, 0.6) : p.kind === 'pcb' ? board : p.kind === 'shelf' ? desk : M(0x3a3d4d, 0.4, 0.7);
      box(g, w, 0.4, 1.9, col, 0, -0.2, -0.1);
      box(g, w - 0.2, 0.06, 0.06, glow(p.slippery ? 0xbfeaff : p.kind === 'mover' ? 0xffc400 : 0x00e5ff, 1.3), 0, -0.2, 0.9, 0);
      if (p.slippery) box(g, w - 0.3, 0.05, 1.6, M(0xd8f4ff, 0.02, 0.9), 0, 0.01, -0.1, 0);
    }
    if (p.move) movers.push([p, g]);
  }
  anim.push(() => movers.forEach(([p, g]) => g.position.set((p.x0 + p.x1) / 2, p.y, 0)));

  // climbables
  for (const c of level.climbs) {
    const h = c.y1 - c.y0;
    if (c.kind === 'ladder') {
      for (const dx of [-0.45, 0.45]) box(world, 0.12, h + 0.6, 0.12, steel, c.x + dx, c.y0 + h / 2 + 0.3, -0.55, 0);
      for (let y = c.y0 + 0.4; y < c.y1 + 0.4; y += 0.6) box(world, 0.9, 0.1, 0.1, steel, c.x, y, -0.55, 0);
    } else {
      const col = M(c.kind === 'usb' ? 0x2b59c3 : 0xd9772b, 0.5, 0.2);
      const pts = []; for (let i = 0; i <= 10; i++) pts.push([c.x + Math.sin(i * 1.7) * 0.12, c.y0 + h * i / 10 + (i === 10 ? 0.5 : 0), -0.45]);
      tube(world, pts, 0.17, col);
      for (let y = c.y0 + 0.7; y < c.y1; y += 1.1) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16), black); r.position.set(c.x, y, -0.45); r.rotation.x = Math.PI / 2; world.add(r); }
    }
  }
  // mouse cable hump
  const mc = level.hazards.mouseCable;
  tube(world, [[36, 0.3, -1], [38.5, 0.15, -0.3], [mc.x, mc.y + 0.25, 0.3], [41.5, 0.15, 0], [44, 0.15, -3], [48, 0.15, -4]], 0.24, M(0x22232b, 0.6, 0.2));

  // checkpoints
  const flags = level.checkpoints.map(cp => {
    cyl(world, 0.05, 1.8, steel, cp.x, cp.y + 0.9, -0.9, 8);
    const m = glow(0x555555, 1); box(world, 0.7, 0.4, 0.06, m, cp.x + 0.38, cp.y + 1.55, -0.9, 0); return m;
  });
  // upgrade chip
  const up = box(world, 0.8, 0.8, 0.2, glow(0xffd21f, 2.2), level.upgrade.x, level.upgrade.y, 0);
  const upl = label('x2', 0.6, 0.45, '#3a2a00'); upl.position.z = 0.12; up.add(upl);
  anim.push(t => { up.rotation.y = t * 2; up.position.y = level.upgrade.y + Math.sin(t * 3) * 0.15; });

  // swinging cables and falling screws
  const swings = level.hazards.swings.map(s => {
    const g = new THREE.Group(); g.position.set(s.x, s.y, 0); world.add(g);
    cyl(g, 0.1, s.len, M(0x777b88, 0.4, 0.8), 0, -s.len / 2, 0, 8);
    box(g, 0.9, 1.1, 0.8, M(0xc7cbd6, 0.25, 0.95), 0, -s.len - 0.2, 0, 0.2);
    box(g, 0.5, 0.3, 0.5, glow(0xff5030), 0, -s.len - 0.85, 0, 0);
    return g;
  });
  const screws = level.hazards.drops.map(() => {
    const g = new THREE.Group(); world.add(g);
    cyl(g, 0.45, 0.25, steel, 0, 0.3, 0, 6); cyl(g, 0.16, 0.8, steel, 0, -0.2, 0, 10); return g;
  });

  // power button
  const b = level.button;
  cyl(world, 1.7, 0.3, steel, b.x, b.y + 0.15, -1.2, 48);
  const btnMat = glow(0xff3030, 2);
  const btn = cyl(world, 1.3, 0.45, btnMat, b.x, b.y + 0.35, -1.2, 48);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 10, 48), btnMat); ring.position.set(b.x, b.y + 0.32, -1.2); ring.rotation.x = Math.PI / 2; world.add(ring);
  const sign = label('⏻ POWER', 4, 0.9, '#fff', 'rgba(20,10,40,.85)'); sign.position.set(b.x, b.y + 4.3, -1.5); world.add(sign);
  const caseLight = new THREE.PointLight(0x7c4dff, 60, 26); caseLight.position.set(69, 14, 2); world.add(caseLight);

  // loose decoration for depth
  for (let i = 0; i < 26; i++) {
    const x = -4 + i * 4;
    if (x > 54 && x < 84) continue;
    box(world, 0.8 + (i % 3) * 0.4, 0.5 + (i % 5) * 0.35, 0.8, M([0x2d2f3d, 0x44316b, 0x1f4a57][i % 3], 0.4, 0.5), x, 0.3, -4.5 - (i % 4), 0.15);
  }

  return {
    group: world, btn, btnMat, caseLight,
    update(t, state) {
      anim.forEach(f => f(t));
      swings.forEach((g, i) => { const s = level.hazards.swings[i]; g.rotation.z = Math.sin(t * s.w) * s.amp; });
      screws.forEach((g, i) => { const h = state.screws[i]; g.position.set(h.x, h.y, 0); g.rotation.y = t * 6; g.visible = h.on; });
      flags.forEach((m, i) => m.emissive.setHex(state.flagged.has(i) ? 0x39ff88 : 0x666666));
      up.visible = !state.upgradeTaken;
      btnMat.emissive.setHex(state.on ? 0x39ff88 : state.ready ? 0xffc400 : 0xff3030);
      btnMat.emissiveIntensity = state.on ? 0.8 : 2;
      btn.position.y = b.y + (state.on ? 0.22 : 0.35);
      caseLight.color.setHex(state.on ? 0x39ff88 : 0x7c4dff);
      caseLight.intensity = state.on ? 140 + Math.sin(t * 12) * 40 : 60;
    },
  };
}

// An original battle-royale style scene for the monitors.
function gameScreen() { const t = canvasTexture(320, 180, () => {}); drawGame(t, 0); return t; }
export function drawGame(tex, time) {
  const step = Math.floor(time * 10);
  if (tex.userData.step === step) return; tex.userData.step = step;
  const g = tex.userData.canvas.getContext('2d');
  g.fillStyle = '#6db6e8'; g.fillRect(0, 0, 320, 100); g.fillStyle = '#6a9a4a'; g.fillRect(0, 100, 320, 80);
  g.fillStyle = '#4c6b7a'; for (let i = 0; i < 5; i++) { const x = ((i * 90 - time * 18) % 450 + 450) % 450 - 60; g.fillRect(x, 70, 40, 35); }
  g.fillStyle = '#e0562f'; const ex = 200 + Math.sin(time * 2) * 60; g.fillRect(ex, 95, 10, 24);
  g.fillStyle = '#2c3340'; g.fillRect(70, 120, 24, 45); g.beginPath(); g.arc(82, 112, 11, 0, 7); g.fill(); g.fillRect(90, 126, 40, 7);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(ex + 5, 105, 14, 0, 7); g.stroke();
  if (step % 4 === 0) { g.strokeStyle = '#ffe27a'; g.beginPath(); g.moveTo(130, 129); g.lineTo(ex, 105); g.stroke(); }
  g.fillStyle = '#0009'; g.fillRect(6, 6, 108, 18); g.fillRect(230, 6, 84, 18);
  g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText('● LIVE  FREE FIRE', 11, 19); g.fillText('ALIVE: 12', 238, 19);
  g.fillStyle = '#37e06c'; g.fillRect(100, 165, 90 + Math.sin(time) * 20, 7);
  tex.needsUpdate = true;
}

export function buildRoom(scene) {
  const room = new THREE.Group(); room.position.set(0, -80, 0); scene.add(room);
  const floor = box(room, 34, 0.4, 14, M(0x221c34, 0.8, 0.1), 0, -0.2, 0, 0);
  floor.castShadow = false;
  box(room, 34, 14, 0.3, M(0x191530, 0.9, 0), 0, 7, -5, 0);
  // Eve's desk, monitor and PC
  box(room, 4.6, 0.15, 2.2, M(0x4a3020, 0.5, 0.1), 1.9, 1.25, -0.2);
  for (const x of [-0.1, 3.9]) box(room, 0.15, 1.2, 1.8, M(0x111111, 0.4, 0.7), x, 0.6, -0.2);
  const mon = new THREE.Group(); mon.position.set(2.1, 2.3, -0.6); mon.rotation.y = -0.65; room.add(mon);
  box(mon, 2.3, 1.4, 0.1, M(0x0c0c10, 0.3, 0.6), 0, 0, 0);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.24), new THREE.MeshBasicMaterial({ map: gameScreen() })); scr.position.z = 0.06; mon.add(scr);
  box(mon, 0.15, 0.6, 0.1, M(0x333333, 0.3, 0.8), 0, -0.85, -0.05);
  box(room, 1.1, 0.08, 0.45, M(0x1b1c24, 0.4, 0.4), 1.1, 1.38, 0.2);
  for (let i = 0; i < 9; i++) box(room, 0.09, 0.02, 0.3, glow([0x00e5ff, 0xff2bd6, 0x39ff88][i % 3]), 0.68 + i * 0.105, 1.43, 0.2, 0);
  box(room, 0.22, 0.1, 0.32, M(0x22232c, 0.3, 0.5), 1.95, 1.39, 0.35, 0.05);
  box(room, 0.8, 1.5, 1.4, M(0x14151b, 0.3, 0.7), 3.5, 2.08, -0.4);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 24), glow([0x00e5ff, 0xff2bd6, 0x7c4dff][i])); r.position.set(3.5, 1.65 + i * 0.43, 0.32); room.add(r); }
  cyl(room, 0.03, 1, M(0x888888, 0.3, 0.9), 0.5, 1.8, 0.5, 8);
  cyl(room, 0.12, 0.34, M(0x222222, 0.4, 0.8), 0.5, 2.35, 0.5);
  // gaming chair
  const chair = M(0x8c1d40, 0.5, 0.2);
  box(room, 0.9, 0.18, 1, chair, -0.5, 0.62, 0); box(room, 0.22, 1.8, 0.95, chair, -1.02, 1.55, 0, 0.1);
  cyl(room, 0.08, 0.6, M(0x999999, 0.3, 0.9), -0.5, 0.3, 0, 10); box(room, 1, 0.08, 1, M(0x111111, 0.4, 0.8), -0.5, 0.05, 0);
  for (let i = 0; i < 3; i++) box(room, 0.1, 3 + i, 0.1, glow([0xff2bd6, 0x00e5ff, 0x7c4dff][i]), -4 + i * 4.2, 6, -4.8, 0);
  const sign = label('EVE IS LIVE', 4, 0.9, '#ff5f7a'); sign.position.set(0.6, 5, -4.7); room.add(sign);
  // headphones hanging by the desk
  const hp = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24, Math.PI), M(0x222222, 0.4, 0.7)); hp.position.set(2.9, 1.65, 0.6); room.add(hp);
  for (const x of [2.6, 3.2]) box(room, 0.18, 0.32, 0.18, M(0x222222, 0.4, 0.6), x, 1.55, 0.6);
  // one corner per friend, each with a phone and cushion
  const corners = [-8, -12, 9];
  corners.forEach((x, i) => {
    box(room, 3.2, 3.6, 0.2, M([0x123a52, 0x153f2b, 0x4a1d46][i], 0.9, 0), x, 1.8, -1.6);
    cyl(room, 0.7, 0.25, M(0x2b2b38, 0.9, 0), x, 0.12, 0);
  });
  const light = new THREE.PointLight(0x9a7bff, 30, 30); light.position.set(0, 4, 3); room.add(light);
  return { group: room, corners, update: t => drawGame(scr.material.map, t) };
}
