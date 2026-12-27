// Audio map: your three recordings are used exactly; everything else is synthesised.
import runUrl from '../assets/audio/run.mp3';
import jumpUrl from '../assets/audio/jump.mp3';
import fallUrl from '../assets/audio/falling.mp3';

// To swap in your own file for another event, import it above and add it here.
export const FILES = { run: runUrl, jump: jumpUrl, fall: fallUrl };

export function createAudio(settings) {
  let ctx, master, sfx, music, buffers = {}, running = null, fallSrc = null, jumpSrc = null, musicTimer = 0, beat = 0;
  const last = {};
  let current = null;
  const gain = (to) => { const g = ctx.createGain(); g.connect(to); return g; };
  async function load() {
    for (const [name, url] of Object.entries(FILES)) {
      try {
        const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0));
        buffers[name] = await ctx.decodeAudioData(bytes.buffer);
      } catch (e) { console.warn('audio failed', name, e); }
    }
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, out = sfx, slide = 1) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = gain(out), t = ctx.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); o.start(t); o.stop(t + dur + 0.02);
  }
  const clip = (name, vol, offset = 0, dur) => {
    if (!ctx || !buffers[name]) return null;
    const s = ctx.createBufferSource(), g = gain(sfx); s.buffer = buffers[name]; g.gain.value = vol; s.connect(g); s.start(0, offset, dur); return s;
  };
  const stop = s => { try { s?.stop(); } catch {} };
  const synth = {
    land: () => tone(140, 0.16, 'triangle', 0.3, 0, sfx, 0.4),
    climb: () => tone(330, 0.07, 'square', 0.05, 0, sfx, 0.8),
    cable: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, i * 0.08)),
    plug: () => tone(220, 0.12, 'square', 0.12, 0, sfx, 2),
    power: () => { tone(60, 1.6, 'sawtooth', 0.2, 0, sfx, 6); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, 'sine', 0.14, 0.7 + i * 0.1)); },
    victory: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.1, 1.2 + i * 0.16)),
    defeat: () => [392, 370, 349, 262].forEach((f, i) => tone(f, 0.45, 'sawtooth', 0.09, 0.3 + i * 0.35)),
    error: () => { tone(150, 0.2, 'square', 0.15); tone(110, 0.3, 'square', 0.15, 0.22); },
    hit: () => tone(200, 0.25, 'sawtooth', 0.2, 0, sfx, 0.3),
    click: () => tone(880, 0.05, 'triangle', 0.12),
    check: () => { tone(660, 0.1, 'sine', 0.15); tone(990, 0.15, 'sine', 0.15, 0.1); },
    poof: () => tone(200, 1.2, 'sine', 0.2, 0, sfx, 8),
  };
  const cooldown = { land: 0.2, climb: 0.28, hit: 0.3, error: 1.5, jump: 0.18, fall: 2, check: 0.5 };
  const api = {
    buffers,
    wake() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = new AC(); master = gain(ctx.destination); sfx = gain(master); music = gain(master); api.apply(); load();
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    apply() {
      if (master) { master.gain.value = settings.mute ? 0 : settings.master; sfx.gain.value = settings.sfx; music.gain.value = settings.music; }
      if (settings.mute) speechSynthesis?.cancel();
    },
    play(name) {
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - (last[name] ?? -9) < (cooldown[name] || 0.05)) return;
      last[name] = now;
      if (name === 'jump') { stop(jumpSrc); jumpSrc = clip('jump', 1.8, 0, 1.15); }
      else if (name === 'fall') { stop(fallSrc); fallSrc = clip('fall', 0.8); }
      else synth[name]?.();
    },
    stopFall() { stop(fallSrc); fallSrc = null; },
    setRunning(on, rate = 1) {
      if (!ctx) return;
      if (on && !running && buffers.run) {
        const s = ctx.createBufferSource(), g = gain(sfx); s.buffer = buffers.run; s.loop = true; s.loopStart = 0.15; s.loopEnd = buffers.run.duration - 0.05;
        g.gain.value = 0.4; s.connect(g); s.start(0, 0.15); running = { s, g };
      }
      if (running) {
        running.s.playbackRate.value = rate;
        if (!on) { const r = running; running = null; r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); r.s.stop(ctx.currentTime + 0.15); }
      }
    },
    tick(dt, mood) {
      if (!ctx || mood === 'off') return;
      musicTimer -= dt; if (musicTimer > 0) return;
      const fast = mood === 'final'; musicTimer = fast ? 0.17 : 0.24;
      const bass = [110, 110, 131, 98][Math.floor(beat / 8) % 4], mel = [1, 1.5, 2, 1.5, 2.4, 2, 1.5, 1.2];
      if (beat % 4 === 0) tone(bass, 0.3, 'triangle', 0.16, 0, music);
      if (beat % 2 === 0) tone(bass * 2 * mel[(beat / 2) % 8], 0.14, 'square', 0.028, 0, music);
      if (fast && beat % 2) tone(3000, 0.03, 'square', 0.015, 0, music);
      beat++;
    },
    // Spoken dialogue through the browser's voice; returns a handle so the intro can wait for it.
    say(line, who) {
      const synthVoice = window.speechSynthesis;
      if (settings.mute || !synthVoice) return null;
      if (synthVoice.speaking || synthVoice.pending) synthVoice.cancel();
      const hindi = synthVoice.getVoices().find(v => /^hi/i.test(v.lang));
      const u = new SpeechSynthesisUtterance(hindi ? line.voice : line.text);
      if (hindi) u.voice = hindi;
      u.lang = hindi ? hindi.lang : 'en-IN';
      u.pitch = { eve: 1.35, dhruv: 0.8, satya: 1, hyper: 1.1 }[who] || 1; u.rate = 0.95; u.volume = settings.master;
      const handle = { started: false, done: false, u };
      u.onstart = () => (handle.started = true);
      u.onend = u.onerror = () => (handle.done = true);
      current = handle; // keeps the utterance alive until it has finished
      synthVoice.speak(u);
      return handle;
    },
    hush() { window.speechSynthesis?.cancel(); },
  };
  return api;
}
