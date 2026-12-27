// Procedural animation: one pose function for every state.
const lerp = (a, b, k) => a + (b - a) * k;
export function animate(char, mode, dt, opts = {}) {
  const r = char.userData.rig; r.t += dt * (opts.rate || 1);
  const t = r.t, k = Math.min(1, dt * 16);
  let legA = [0, 0], knee = [0, 0], armA = [0.05, 0.05], armX = [0.1, -0.1], elbow = [0.2, 0.2];
  let lean = 0, bob = 0, sq = 1, headZ = 0, headX = 0, mouth = 0.022, brow = 0, spin = null;
  const swing = (f, amp) => [Math.sin(t * f) * amp, -Math.sin(t * f) * amp];
  if (mode === 'idle') { bob = Math.sin(t * 2.4) * 0.015; headX = Math.sin(t * 0.8) * 0.06; }
  if (mode === 'walk' || mode === 'run') {
    const run = mode === 'run', f = run ? 13 : 9, amp = run ? 1.05 : 0.6;
    legA = swing(f, amp); knee = [-Math.max(0, -Math.cos(t * f)) * amp, -Math.max(0, Math.cos(t * f)) * amp];
    armA = swing(f, -amp); elbow = run ? [1.4, 1.4] : [0.3, 0.3]; lean = run ? -0.28 : -0.08; bob = Math.abs(Math.cos(t * f)) * (run ? 0.09 : 0.04);
  }
  if (mode === 'jump') { legA = [1.0, -0.2]; knee = [-1.3, -0.7]; armA = [2.5, 2.1]; lean = -0.1; sq = 1.08; mouth = 0.05; }
  if (mode === 'fall') { legA = swing(9, 0.5); armA = [2.7 + Math.sin(t * 15) * 0.5, 2.7 - Math.sin(t * 15) * 0.5]; armX = [0.8, -0.8]; mouth = 0.085; brow = 0.05; }
  if (mode === 'land') { legA = [0.8, -0.3]; knee = [-1.2, -1.0]; armA = [-0.4, -0.4]; sq = 0.84; lean = -0.2; }
  if (mode === 'climb') { const s = Math.sin(t * 9); armA = [2.6 + s * 0.45, 2.6 - s * 0.45]; elbow = [0.5, 0.5]; legA = [0.7 + s * 0.5, 0.7 - s * 0.5]; knee = [-1.1, -1.1]; }
  if (mode === 'hang') { armA = [3.0, 3.0]; elbow = [0.1, 0.1]; legA = swing(3, 0.15); }
  if (mode === 'interact') { armA = [1.5 + Math.sin(t * 14) * 0.2, 1.5 - Math.sin(t * 14) * 0.2]; elbow = [0.5, 0.5]; lean = -0.22; knee = [-0.3, -0.3]; legA = [0.3, -0.2]; }
  if (mode === 'victory') { bob = Math.abs(Math.sin(t * 6)) * 0.35; armA = [2.8, 2.8]; armX = [0.7 + Math.sin(t * 12) * 0.25, -0.7 - Math.sin(t * 12) * 0.25]; mouth = 0.09; knee = [-0.3, -0.3]; legA = [0.15, -0.15]; }
  if (mode === 'defeat') { lean = -0.45; headZ = -0.45; armA = [0.5, 0.5]; knee = [-0.25, -0.25]; legA = [0.2, 0.1]; brow = 0.04; headX = Math.sin(t * 3) * 0.2; }
  if (mode === 'ko') { lean = 1.4; armA = [2.2, 2.2]; legA = [1.3, 0.9]; spin = 0; mouth = 0.07; }
  if (mode === 'sit' || mode === 'type') { legA = [1.5, 1.5]; knee = [-1.5, -1.5]; armA = [0.8, 0.8]; elbow = [0.9 + Math.sin(t * 17) * (mode === 'type' ? 0.12 : 0), 0.9 + Math.cos(t * 19) * (mode === 'type' ? 0.12 : 0)]; }
  if (opts.talk) { mouth = 0.025 + Math.abs(Math.sin(t * 13)) * 0.075; headZ += Math.sin(t * 6) * 0.07; if (opts.angry) { brow = -0.035; armA[1] = 2.0 + Math.sin(t * 10) * 0.4; } }
  if (opts.laugh) { mouth = 0.07 + Math.abs(Math.sin(t * 16)) * 0.04; headZ = 0.22 + Math.sin(t * 16) * 0.1; bob = Math.abs(Math.sin(t * 16)) * 0.06; }
  r.legs.forEach((l, i) => { l.leg.rotation.z = lerp(l.leg.rotation.z, legA[i], k); l.knee.rotation.z = lerp(l.knee.rotation.z, knee[i], k); });
  r.arms.forEach((a, i) => { a.arm.rotation.z = lerp(a.arm.rotation.z, armA[i], k); a.arm.rotation.x = lerp(a.arm.rotation.x, armX[i], k); a.elbow.rotation.z = lerp(a.elbow.rotation.z, elbow[i], k); });
  r.torso.rotation.z = lerp(r.torso.rotation.z, lean, k);
  r.head.rotation.z = lerp(r.head.rotation.z, headZ - lean * 0.6, k); r.head.rotation.y = headX;
  r.hips.position.y = 0.62 + bob;
  r.body.scale.y = lerp(r.body.scale.y, sq, k * 1.5);
  r.mouth.scale.y = mouth; r.mouth.scale.z = opts.laugh ? 0.12 : 0.085;
  const blink = (t % 3.4) < 0.12 || opts.laugh ? 0.12 : 1;
  r.eyes.forEach(e => (e.scale.y = blink));
  r.brows.forEach((b, i) => (b.rotation.x = brow * (i ? 8 : -8)));
}
