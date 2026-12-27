// Boot, main loop and the flow between menu, intro, race and results.
import * as THREE from 'three';
import { createRenderer, buildWorld, buildRoom } from './scene.js';
import { createCamera } from './camera.js';
import { createLevel, movePlatforms } from './platforming.js';
import { createCables } from './cables.js';
import { createGame } from './game.js';
import { createCharacter, CAST, IDS } from './characters.js';
import { animate } from './animations.js';
import { createAudio } from './audio.js';
import { createStory } from './story.js';
import { createControls } from './controls.js';
import { createMobileControls, isTouchDevice } from './mobile-controls.js';
import { createUI } from './ui.js';
import { createMinimap } from './minimap.js';

const root = document.getElementById('game');
const canvas = document.getElementById('view');
const touch = isTouchDevice();
const settings = { hero: 'eve', master: 0.8, music: 0.5, sfx: 0.9, mute: false, quality: touch ? (navigator.hardwareConcurrency <= 4 ? 'low' : 'medium') : 'high', difficulty: 'normal' };
try { Object.assign(settings, JSON.parse(localStorage.getItem('cpurush') || '{}')); } catch {}
const save = () => { try { localStorage.setItem('cpurush', JSON.stringify(settings)); } catch {} };

let gfx;
try { gfx = createRenderer(canvas); } catch (e) { root.innerHTML = '<p style="color:#fff;padding:2em">This browser could not start 3D graphics (WebGL).</p>'; throw e; }
const level = createLevel();
const world = buildWorld(gfx.scene, level);
const room = buildRoom(gfx.scene);
const cables = createCables(gfx.scene, level);
const controls = createControls(); controls.useTouch(touch);
const audio = createAudio(settings);
const cam = createCamera(gfx.camera);
const mobile = createMobileControls(root, controls);
const game = createGame(level, cables, controls, onGame);
const ui = createUI(root, level, settings, onUI);
const map = createMinimap(root, level);
const story = createStory({ scene: gfx.scene, room, camera: gfx.camera, audio, ui, onEnd: () => { mode = 'select'; ui.select(true); } });

const models = {};
for (const id of IDS) {
  models[id] = createCharacter(id); gfx.scene.add(models[id]);
  const tag = document.createElement('canvas'); tag.width = 192; tag.height = 56;
  const g = tag.getContext('2d'); g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#000b'; g.strokeText(CAST[id].name, 96, 40); g.fillStyle = CAST[id].tag; g.fillText(CAST[id].name, 96, 40);
  const tex = new THREE.CanvasTexture(tag); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(1.5, 0.44, 1); s.position.y = 2.35; models[id].add(s);
  models[id].userData.tag = s;
}

let mode = 'menu', clock = 0, zoomT = 0, zoomAt = null, endT = 0, seenIntro = false;
function setMode(m) {
  mode = m;
  const playing = m === 'race';
  ui.hud(playing); map.el.classList.toggle('hidden', !playing); mobile.show(playing && touch);
  if (!playing) { audio.setRunning(false); ui.prompt(''); }
  controls.clear();
}
function begin() {
  seenIntro = true; audio.stopFall(); audio.hush();
  game.start(settings.hero, settings.difficulty);
  zoomT = 0; endT = 0; ui.hide(); setMode('race');
  cam.snap(game.me.actor.x, 4, 24);
  ui.toast('🏁 RACE START! Cables jodo, phir POWER dabao', 3);
}
function onUI(action, back) {
  audio.wake();
  if (!action.startsWith('setting')) audio.play('click');
  if (action === 'play') { if (seenIntro) { setMode('select'); ui.select(true); } else { setMode('story'); ui.hide(); story.start(); } }
  else if (action === 'select') { setMode('select'); ui.select(false); }
  else if (action.startsWith('pick:')) { const from = !!document.querySelector('[data-do="go"]'); settings.hero = action.slice(5); save(); ui.select(from); }
  else if (action === 'go' || action === 'restart') begin();
  else if (action === 'main') { setMode('menu'); ui.main(); }
  else if (action === 'settings') ui.settings('main');
  else if (action === 'psettings') ui.settings('pause');
  else if (action === 'back') { if (back === 'pause') ui.pause(); else ui.main(); }
  else if (action === 'controls') ui.controls();
  else if (action === 'credits') ui.credits();
  else if (action === 'pause' && mode === 'race') { setMode('pause'); ui.pause(); }
  else if (action === 'resume') { ui.hide(); setMode('race'); }
  else if (action === 'next') story.skipLine();
  else if (action === 'skip') story.end();
  else if (action.startsWith('setting:')) { audio.apply(); if (action === 'setting:quality') gfx.setQuality(settings.quality); save(); }
}
function onGame(type, r, arg) {
  const mine = r && r === game.me;
  if (type === 'actor') {
    if (!mine) return;
    if (arg === 'jump') audio.play('jump');
    if (arg === 'land') { audio.stopFall(); audio.play('land'); }
    if (arg === 'fall' || arg === 'ko') { audio.play('fall'); if (arg === 'ko') cam.shake(0.5); }
    if (arg === 'hit') { audio.play('hit'); cam.shake(0.6); }
  }
  if (type === 'grab') { audio.play('plug'); if (mine) { zoomT = 1.8; zoomAt = 17; } }
  if (type === 'connected') { audio.play('cable'); ui.toast(`🔌 <b>${r?.name ?? ''}</b> ne ${arg.name} cable connect kar di`); }
  if (type === 'ready') ui.toast('⚡ SYSTEM READY! Power button tak bhaago!', 3, 'good');
  if (type === 'notready') {
    if (mine) { audio.play('error'); ui.toast(`<b>SYSTEM NOT READY!</b><br>Missing: ${arg.join(', ')}`, 3, 'bad'); }
    else ui.toast(`${r.name} button tak ${r.id === 'eve' ? 'pahunchi' : 'pahuncha'}… SYSTEM NOT READY!`);
  }
  if (type === 'checkpoint') { audio.play('check'); ui.toast('🚩 Checkpoint', 1.2); }
  if (type === 'upgrade' && mine) { audio.play('cable'); ui.toast('⭐ Double jump unlocked!', 2.5, 'good'); }
  if (type === 'shove' && arg === game.me) ui.toast(`💥 ${r.name} ne dhakka maara!`, 1.5, 'bad');
  if (type === 'win') {
    setMode('ending'); endT = 0;
    audio.stopFall(); audio.play('power'); audio.play(mine ? 'victory' : 'defeat');
    ui.toast(`<b>${r.name}</b> — SYSTEM ONLINE! 🖥️`, 3.5, 'good');
  }
}

function poseFor(a) {
  if (a.ko > 0) return 'ko';
  if (a.busy > 0) return 'interact';
  if (a.state === 'climb') return 'climb';
  if (a.state === 'hang') return 'hang';
  if (a.state === 'air') return a.vy > 0 ? 'jump' : 'fall';
  if (a.land > 0) return 'land';
  const v = Math.abs(a.vx);
  return v > 6 ? 'run' : v > 0.6 ? 'walk' : 'idle';
}
function drawRacers(dt) {
  const racing = mode === 'race' || mode === 'pause' || mode === 'ending';
  for (const r of game.state.racers) {
    const m = models[r.id], a = r.actor, rig = m.userData.rig;
    m.visible = racing; m.userData.tag.visible = true;
    const slot = r === game.me ? 0.25 : -0.05 - IDS.indexOf(r.id) * 0.1;
    m.position.set(a.x, a.y, slot); m.scale.setScalar(1);
    const winner = game.state.winner;
    const pose = winner ? (winner === r ? 'victory' : 'defeat') : poseFor(a);
    let yaw = a.face > 0 ? -0.3 : -Math.PI + 0.3;
    if (pose === 'climb' || pose === 'hang' && false) yaw = Math.PI / 2;
    if (pose === 'victory' || pose === 'idle') yaw = -Math.PI / 2 + a.face * 0.7;
    rig.yaw += Math.atan2(Math.sin(yaw - rig.yaw), Math.cos(yaw - rig.yaw)) * Math.min(1, dt * 14);
    m.rotation.y = rig.yaw;
    m.visible = racing && !(a.invuln > 0 && a.stun <= 0 && Math.floor(a.invuln * 12) % 2);
    if (mode !== 'pause') animate(m, pose, dt, { rate: pose === 'climb' && !a.climbDir ? 0 : 1 });
  }
}
function showcase(dt) {
  // menu and character-select: the four friends on top of the cabinet
  IDS.forEach((id, i) => {
    const m = models[id], sel = id === settings.hero;
    m.visible = true; m.userData.tag.visible = mode === 'select';
    m.position.set(64.5 + i * 2.4, level.button.y, sel && mode === 'select' ? 1.4 : 0.4);
    m.scale.setScalar(sel && mode === 'select' ? 1.55 : 1.3);
    m.rotation.y = -Math.PI / 2 + Math.sin(clock * 0.8 + i) * 0.35;
    animate(m, sel && mode === 'select' ? 'victory' : 'idle', dt);
  });
  const wide = gfx.camera.aspect > 1.2;
  const y = level.button.y + (mode === 'select' ? (wide ? -0.6 : -2) : 1.8);
  cam.move(mode === 'select' ? 68 : wide ? 64.5 : 68, y, mode === 'select' ? (wide ? 15 : 24) : (wide ? 17 : 26), dt, 4);
}

const STEP = 1 / 60;
let acc = 0, previous = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - previous) / 1000); previous = now; clock += dt;
  if (controls.pressed('pause')) { if (mode === 'race') onUI('pause'); else if (mode === 'pause') onUI('resume'); else if (mode === 'story') story.end(); controls.endStep(); }
  if (mode === 'race') {
    acc += dt; controls.tick(dt);
    while (acc >= STEP && mode === 'race') { game.step(STEP); controls.endStep(); acc -= STEP; }
  } else { acc = 0; controls.endStep(); }

  const s = game.state;
  if (mode === 'story') { story.update(dt); IDS.forEach(id => (models[id].visible = false)); gfx.focus(0, -80); gfx.sun.position.set(6, -68, 12); }
  else if (mode === 'menu' || mode === 'select') { movePlatforms(level, clock); showcase(dt); gfx.focus(69, 28); }
  else {
    drawRacers(dt);
    const a = game.me.actor;
    if (mode === 'race') {
      const near = game.nearCable(game.me);
      ui.prompt(near ? (touch ? `Tap E (INTERACT) TO CONNECT ${near.name}` : `PRESS E TO CONNECT ${near.name.toUpperCase()}`) : '');
      zoomT -= dt;
      const nearButton = Math.hypot(a.x - level.button.x, a.y - level.button.y) < 9;
      cam.follow(a, zoomT > 0 ? zoomAt : nearButton ? 27 : 22, dt);
      const running = a.state === 'ground' && a.ko <= 0 && a.busy <= 0 && Math.abs(a.vx) > 1.5;
      audio.setRunning(running, Math.abs(a.vx) > 6 ? 1.1 : 0.8);
      if (a.state === 'climb' && a.climbDir) audio.play('climb');
      ui.update(game, dt); map.draw(s, game.me);
      gfx.focus(a.x, a.y);
    } else if (mode === 'ending') {
      endT += dt; ui.update(game, dt);
      const w = s.winner.actor;
      cam.move(w.x, w.y + 1.6, endT < 2 ? 10 : 30, dt, 3); gfx.focus(w.x, w.y);
      if (endT > 4) {
        const place = game.ranking().indexOf(game.me);
        setMode('over');
        ui.result({ won: s.winner === game.me, winner: s.winner.id, place, time: s.time, connected: 4, mine: game.me.actor.connected });
      }
    }
  }
  gfx.sun.intensity = mode === 'story' ? 1.1 : 2.1; gfx.scene.environmentIntensity = mode === 'story' ? 0.25 : 0.45;
  world.update(mode === 'menu' || mode === 'select' ? clock : s.time, s.screws.length ? s : { ...s, screws: level.hazards.drops.map(d => ({ x: d.x, y: d.top, on: false })) });
  if (mode !== 'race' && mode !== 'ending') cables.update(0, clock);
  audio.tick(dt, mode === 'race' ? (s.ready ? 'final' : 'race') : mode === 'menu' || mode === 'select' ? 'race' : 'off');
  gfx.render();
}

addEventListener('resize', () => gfx.resize());
addEventListener('pointerdown', () => audio.wake(), { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'race') onUI('pause'); });
cables.reset();
gfx.setQuality(settings.quality);
setMode('menu'); ui.main();
cam.snap(64.5, 30, 17);
requestAnimationFrame(frame);
window.__rush = { game, level, gfx, story, audio, settings, begin, get mode() { return mode; } };
