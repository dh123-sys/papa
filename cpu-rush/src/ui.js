// Menus, HUD, subtitles and end screens.
import { CAST, IDS } from './characters.js';
import { PERSONA } from './ai.js';
import eveImg from '../assets/characters/eve/portrait.jpg';
import dhruvImg from '../assets/characters/dhruv/portrait.jpg';
import satyaImg from '../assets/characters/satya/portrait.jpg';
import hyperImg from '../assets/characters/hyper/portrait.jpg';
export const PHOTO = { eve: eveImg, dhruv: dhruvImg, satya: satyaImg, hyper: hyperImg };

const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const ORD = ['1st', '2nd', '3rd', '4th'];

export function createUI(root, level, settings, on) {
  const ui = document.createElement('div'); ui.id = 'ui'; root.appendChild(ui);
  ui.innerHTML = `
  <div id="screen" class="screen"></div>
  <div id="hud" class="hidden">
    <div id="top"><div id="place">1st</div><div id="timer">00:00.0</div></div>
    <div id="cables"></div>
    <div id="objective"></div>
    <ol id="ranks"></ol>
    <button id="pausebtn" aria-label="Pause">Ⅱ</button>
  </div>
  <div id="prompt" class="hidden"></div>
  <div id="toast" class="hidden"></div>
  <div id="story" class="hidden"><div id="chat"></div><div id="sub"></div><div class="row"><button data-do="next">Next ▸</button><button data-do="skip">Skip intro ⏭</button></div></div>
  <div id="rotate">📱↻ Phone ko landscape mein ghumao for the best view</div>`;
  const $ = id => ui.querySelector('#' + id);
  const screen = $('screen');
  let stack = 'main', toastT = 0;
  const panel = (cls, html) => { screen.className = 'screen ' + cls; screen.innerHTML = `<div class="panel">${html}</div>`; };
  const btn = (d, t, c = '') => `<button data-do="${d}" class="${c}">${t}</button>`;
  const api = {
    fmt,
    hide() { screen.className = 'screen hidden'; screen.innerHTML = ''; },
    main() {
      stack = 'main';
      panel('menu', `<h1>THE CPU RUSH<span>FOUR FRIENDS</span></h1>
        ${btn('play', '▶ Play', 'primary')}${btn('select', 'Character selection')}${btn('settings', 'Settings')}${btn('controls', 'Controls')}${btn('credits', 'Credits')}
        <p class="hint">Playing as <b>${CAST[settings.hero].name}</b></p>`);
    },
    select(fromPlay) {
      panel('select', `<h2>Choose your racer</h2><div class="cards">${IDS.map(id => `
        <button class="card ${id === settings.hero ? 'sel' : ''}" data-do="pick:${id}" style="--c:${CAST[id].tag}">
          <img src="${PHOTO[id]}" alt="${CAST[id].name}"><b>${CAST[id].name}</b><small>${PERSONA[id].style}</small></button>`).join('')}</div>
        <div class="row">${btn(fromPlay ? 'go' : 'main', fromPlay ? 'Select &amp; start race ▶' : 'Select', 'primary')}${btn('main', 'Back')}</div>`);
    },
    settings(back = 'main') {
      stack = back;
      const slider = (k, t) => `<label>${t}<input type="range" min="0" max="1" step="0.05" data-set="${k}" value="${settings[k]}"></label>`;
      const choice = (k, t, opts) => `<label>${t}<select data-set="${k}">${opts.map(o => `<option ${settings[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
      panel('', `<h2>Settings</h2>${slider('master', 'Master volume')}${slider('music', 'Music')}${slider('sfx', 'Sound effects')}
        <label>Mute everything<input type="checkbox" data-set="mute" ${settings.mute ? 'checked' : ''}></label>
        ${choice('quality', 'Graphics', ['low', 'medium', 'high'])}${choice('difficulty', 'AI difficulty (next race)', ['easy', 'normal', 'hard'])}
        ${btn('back', 'Done', 'primary')}`);
    },
    controls() {
      stack = 'main';
      panel('', `<h2>Controls</h2><table>
        <tr><td>A / ←, D / →</td><td>Move</td></tr><tr><td>Shift</td><td>Sprint</td></tr><tr><td>Space</td><td>Jump</td></tr>
        <tr><td>W / ↑</td><td>Climb up, pull up from a ledge</td></tr><tr><td>S / ↓</td><td>Climb down, drop</td></tr>
        <tr><td>E</td><td>Connect a cable</td></tr><tr><td>Esc</td><td>Pause</td></tr></table>
        <p>Touch: ◀ ▶ move (keep holding to sprint), plus Jump, Climb, Drop and Interact.</p>
        <p>Jump at a platform edge to grab it. The gold x2 chip gives a double jump. Cables are shared: once all four are in, the first to the power button wins.</p>${btn('main', 'Back', 'primary')}`);
    },
    credits() {
      stack = 'main';
      panel('', `<h2>Credits</h2><p>Starring Eve, Dhruv, Satya and Hyper.</p><p>Running, jumping and falling sounds: supplied by you. Other sounds and music are generated in the browser.</p><p>3D models and textures are built in code with Three.js.</p>${btn('main', 'Back', 'primary')}`);
    },
    pause() { panel('', `<h2>Paused</h2>${btn('resume', 'Resume', 'primary')}${btn('restart', 'Restart')}${btn('psettings', 'Settings')}${btn('main', 'Main menu')}`); },
    result({ won, winner, place, time, connected, mine }) {
      panel('result', `<h2 class="${won ? 'win' : 'lose'}">${won ? 'VICTORY!' : 'DEFEAT'}</h2>
        <img class="champ" src="${PHOTO[winner]}" alt="${CAST[winner].name}" style="--c:${CAST[winner].tag}">
        <p><b>${CAST[winner].name}</b> ne PC ON kar diya!</p>
        <table><tr><td>Your position</td><td>${ORD[place]}</td></tr><tr><td>Race time</td><td>${fmt(time)}</td></tr><tr><td>Cables connected</td><td>${connected}/4 (you: ${mine})</td></tr></table>
        <div class="row">${btn('restart', won ? 'Play again' : 'Retry', 'primary')}${btn('main', 'Main menu')}</div>`);
    },
    hud(v) { $('hud').classList.toggle('hidden', !v); if (!v) api.prompt(''); },
    update(game, dt) {
      const s = game.state, rank = game.ranking(), done = level.cables.filter(c => c.state === 'done').length;
      $('place').textContent = ORD[rank.indexOf(game.me)];
      $('timer').textContent = fmt(s.time);
      const html = level.cables.map(c => `<div class="${c.state}"><i style="background:#${c.color.toString(16).padStart(6, '0')}"></i>${c.name}<b>${c.state === 'done' ? '✓' : c.state === 'moving' ? '…' : '✗'}</b></div>`).join('');
      if ($('cables').innerHTML !== html) $('cables').innerHTML = html;
      const next = level.cables.filter(c => c.state === 'free').sort((a, b) => dist(a) - dist(b))[0];
      function dist(c) { return Math.hypot(c.start.x - game.me.actor.x, (c.start.y - game.me.actor.y) * 2); }
      let text;
      if (s.ready) text = '⚡ ALL CONNECTED! Power button tak bhaago!';
      else if (next) text = `Cables ${done}/4 · Nearest: ${next.name} ${next.start.x > game.me.actor.x + 1 ? '→' : next.start.x < game.me.actor.x - 1 ? '←' : ''}${next.start.y > game.me.actor.y + 1 ? ' ↑' : next.start.y < game.me.actor.y - 1 ? ' ↓' : ''}`;
      else text = 'Last cable connecting…';
      $('objective').textContent = text;
      const list = rank.map(r => `<li style="--c:${CAST[r.id].tag}" class="${r === game.me ? 'me' : ''}">${r.name}${r === game.me ? ' (you)' : ''}</li>`).join('');
      if ($('ranks').innerHTML !== list) $('ranks').innerHTML = list;
      if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.add('hidden');
    },
    prompt(t) { const p = $('prompt'); p.classList.toggle('hidden', !t); if (p.textContent !== t) p.textContent = t; },
    toast(html, time = 2.2, kind = '') { const t = $('toast'); t.innerHTML = html; t.className = kind; toastT = time; },
    story(v) { $('story').classList.toggle('hidden', !v); $('chat').innerHTML = ''; },
    subtitle(who, text) { $('sub').innerHTML = who ? `<img src="${PHOTO[who]}" alt=""><span><b style="color:${CAST[who].tag}">${CAST[who].name}</b>${text}</span>` : `<span class="narr">${text}</span>`; },
    chat(who, text) { if (text) $('chat').insertAdjacentHTML('beforeend', `<div><b style="color:${CAST[who].tag}">${CAST[who].name}:</b> ${text}</div>`); },
  };
  ui.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b) on(b.dataset.do, stack);
    if (e.target.closest('#pausebtn')) on('pause');
  });
  ui.addEventListener('input', e => { const k = e.target.dataset.set; if (!k) return; settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; on('setting:' + k); });
  return api;
}
