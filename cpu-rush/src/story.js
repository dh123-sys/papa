// Opening cinematic: Eve's stream, the roasting, and the shrink into the setup.
import * as THREE from 'three';
import { createCharacter, CAST } from './characters.js';
import { animate } from './animations.js';

// text = subtitle, voice = Devanagari so a Hindi voice pronounces it properly, dur = shortest time on screen
export const LINES = [
  { who: 'eve', text: 'Jaldi se like & subscriber kar do!', voice: 'जल्दी से लाइक और सब्सक्राइब कर दो!', dur: 3.5, shot: 'eve' },
  { who: 'dhruv', text: 'Behen game khel rahi hai ya sirf like maang rahi hai?', voice: 'बहन गेम खेल रही है या सिर्फ़ लाइक मांग रही है?', dur: 4.5, shot: 'dhruv' },
  { who: 'satya', text: 'Eve behen, pehle match jeet ke dikha!', voice: 'ईव बहन, पहले मैच जीत के दिखा!', dur: 4, shot: 'satya' },
  { who: 'hyper', text: 'Behen tera gameplay dekh ke computer bhi hang ho jayega!', voice: 'बहन तेरा गेमप्ले देख के कंप्यूटर भी हैंग हो जाएगा!', dur: 5, shot: 'hyper' },
  { who: null, text: '😂😂😂', dur: 2.8, shot: 'laugh' },
  { who: 'eve', text: 'Abe tum teeno chup raho! Aaj tumhari khair nahi!', voice: 'अबे तुम तीनों चुप रहो! आज तुम्हारी ख़ैर नहीं!', dur: 4.5, shot: 'eve', angry: true },
  { who: null, text: 'Achanak… sab chhote ho gaye!', dur: 3.8, shot: 'shrink' },
  { who: null, text: 'PC on karo: 4 cables jodo aur POWER button dabao!', dur: 4, shot: 'dive' },
];

export function createStory({ scene, room, camera, audio, ui, onEnd }) {
  const actors = {
    eve: createCharacter('eve'), dhruv: createCharacter('dhruv'), satya: createCharacter('satya'), hyper: createCharacter('hyper'),
  };
  const place = { eve: [-0.55, 0.35, 0, -0.35], dhruv: [room.corners[0], 0.25, 0, -1.25], satya: [room.corners[1], 0.25, 0, -1.25], hyper: [room.corners[2], 0.25, 0, -1.9] };
  for (const [id, a] of Object.entries(actors)) { a.scale.setScalar(1.45); room.group.add(a); }
  const sparks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0x9ff7ff, size: 0.14, transparent: true }));
  const pos = new Float32Array(600 * 3); sparks.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); room.group.add(sparks);
  let i = -1, t = 0, total = 0, speech = null, quiet = 0;
  const cam = new THREE.Vector3(), look = new THREE.Vector3(), curLook = new THREE.Vector3();
  function next() {
    i++; t = 0; speech = null; quiet = 0;
    if (i >= LINES.length) return api.end();
    const l = LINES[i];
    ui.subtitle(l.who, l.text);
    if (l.who) { speech = audio.say(l, l.who); ui.chat(l.who, l.who === 'eve' ? null : l.text); }
    if (l.shot === 'shrink') audio.play('poof');
  }
  const api = {
    active: false,
    start() {
      api.active = true; i = -1; total = 0; room.group.visible = true;
      for (const [id, a] of Object.entries(actors)) { const p = place[id]; a.position.set(p[0], p[1], p[2]); a.rotation.y = p[3]; a.scale.setScalar(1.45); a.visible = true; }
      sparks.visible = false; ui.story(true);
      camera.position.set(6, -76, 14); curLook.set(0, -78, 0); next();
    },
    end() {
      if (!api.active) return;
      api.active = false; room.group.visible = false; audio.hush(); ui.story(false); onEnd();
    },
    update(dt) {
      if (!api.active) return;
      t += dt; total += dt; room.update(total);
      const l = LINES[i];
      for (const [id, a] of Object.entries(actors)) {
        const talking = l.who === id && (speech?.started ? !speech.done : t < l.dur - 0.8);
        animate(a, id === 'eve' && i < 6 ? (talking && l.angry ? 'sit' : 'type') : i >= 6 ? 'fall' : 'sit', dt, { talk: talking, angry: l.angry && talking, laugh: l.shot === 'laugh' });
      }
      const Y = -80, narrow = camera.aspect < 1 ? 1.6 : 1;
      const shots = {
        eve: [[2.4, 2.9, 5.6], [0.3, 1.9, 0]], dhruv: [[place.dhruv[0] + 1.2, 2.4, 5], [place.dhruv[0], 1.7, 0]],
        satya: [[place.satya[0] + 1.2, 2.4, 5], [place.satya[0], 1.7, 0]], hyper: [[place.hyper[0] - 1.2, 2.4, 5], [place.hyper[0], 1.7, 0]],
        laugh: [[-1.5, 5, 22], [-1.5, 1.8, 0]], shrink: [[0, 4, 14 - t], [0, 1.5, 0]], dive: [[2.1, 2.4, 6 - t * 1.6], [2.1, 2.3, -0.6]],
      }[l.shot];
      cam.set(shots[0][0], shots[0][1] + Y, shots[0][2] * narrow); look.set(shots[1][0], shots[1][1] + Y, shots[1][2]);
      const k = 1 - Math.exp(-dt * 3.5);
      camera.position.lerp(cam, k); curLook.lerp(look, k); camera.lookAt(curLook);
      if (l.shot === 'shrink') {
        const u = Math.min(1, t / 2.4);
        Object.values(actors).forEach((a, n) => {
          const p = place[['eve', 'dhruv', 'satya', 'hyper'][n]], ang = n * Math.PI / 2 + u * 9, r = Math.sin(u * Math.PI) * 3;
          a.position.set(p[0] + (n - 1.5 - p[0]) * u + Math.cos(ang) * r * 0.3, p[1] + Math.sin(u * Math.PI) * 2.5, 1.5 * u);
          a.scale.setScalar(1.45 - u * 1.0); a.rotation.y = u * 14 - 1.57 * u;
        });
        sparks.visible = true;
        for (let s = 0; s < 600; s++) { const ang = s * 2.39 + t * 4, r = (1 - u) * 6 + 0.5 + (s % 13) * 0.1; pos[s * 3] = Math.cos(ang) * r; pos[s * 3 + 1] = (s % 37) * 0.13; pos[s * 3 + 2] = Math.sin(ang) * r * 0.5 + 1; }
        sparks.geometry.attributes.position.needsUpdate = true;
      }
      if (l.shot === 'dive') Object.values(actors).forEach((a, n) => { a.position.lerp(new THREE.Vector3(2.1 - 0.6 + n * 0.4, 2, -0.5), k * 0.5); a.scale.multiplyScalar(1 - dt * 0.6); });
      // never cut a line off: wait for the voice to finish, then a short pause
      const speaking = speech && speech.started && !speech.done;
      const starting = speech && !speech.started && !speech.done && t < 2.5;
      quiet = speaking || starting ? 0 : quiet + dt;
      if ((t >= l.dur && quiet > 0.9) || t > l.dur + 9) next();
    },
    skipLine() { if (api.active) next(); },
    get index() { return i; },
    speaker: () => CAST[LINES[i]?.who],
  };
  room.group.visible = false;
  return api;
}
