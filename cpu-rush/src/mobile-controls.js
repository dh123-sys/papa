// Multi-touch on-screen buttons, shown automatically on touch devices.
export function isTouchDevice() { return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches; }
export function createMobileControls(root, controls) {
  const el = document.createElement('div'); el.id = 'touch'; el.className = 'hidden';
  el.innerHTML = `<div class="pad left"><button data-a="left" aria-label="Move left">◀</button><button data-a="right" aria-label="Move right">▶</button></div>
  <div class="pad right"><button data-a="up" class="b-up">▲<small>Climb</small></button><button data-a="interact" class="b-int">E<small>Interact</small></button><button data-a="down" class="b-down">▼<small>Drop</small></button><button data-a="jump" class="b-jump">⤒<small>Jump</small></button></div>`;
  root.appendChild(el);
  for (const b of el.querySelectorAll('button')) {
    const a = b.dataset.a;
    const on = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); controls.set(a, 'p' + e.pointerId, true); b.classList.add('on'); };
    const off = e => { controls.set(a, 'p' + e.pointerId, false); b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off);
  }
  el.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
  return { show(v) { el.classList.toggle('hidden', !v); } };
}
