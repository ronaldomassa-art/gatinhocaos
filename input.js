// Toque (dois polegares ao mesmo tempo), mouse e teclado
import { clamp } from './util.js';
import { tela } from './tela.js';
export class Input {
  constructor(layer, joy) {
    this.mx = 0; this.my = 0; this.cx = 0; this.cy = 0; this.hit = {}; this.sprintHold = false; this.keys = {}; this.drag = 0; this.on = false; this.joy = joy; this.knob = joy.firstElementChild; this.jid = null; this.cid = null; this.touchUsed = false;
    const R = 56;
    layer.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); const q = tela.p(e); try { layer.setPointerCapture(e.pointerId); } catch {} if (this.on && e.pointerType !== 'mouse' && q.x < tela.w * .45 && this.jid === null) { this.jid = e.pointerId; this.jx = q.x; this.jy = q.y; joy.style.left = q.x + 'px'; joy.style.top = q.y + 'px'; joy.classList.add('on'); this.touchUsed = true; } else if (this.cid === null) { this.cid = e.pointerId; this.px = q.x; this.py = q.y; } });
    const move = e => { const q = tela.p(e); if (e.pointerId === this.jid) { let dx = q.x - this.jx, dy = q.y - this.jy; const d = Math.hypot(dx, dy); if (d > R) { this.jx += dx * (1 - R / d) * .5; this.jy += dy * (1 - R / d) * .5; dx *= R / d; dy *= R / d; } this.mx = dx / R; this.my = -dy / R; this.knob.style.transform = `translate(${dx}px,${dy}px)`; } else if (e.pointerId === this.cid) { this.cx += q.x - this.px; this.cy += q.y - this.py; this.px = q.x; this.py = q.y; this.drag = performance.now(); } };
    const up = e => { if (e.pointerId === this.jid) { this.jid = null; this.mx = this.my = 0; this.knob.style.transform = ''; joy.classList.remove('on'); joy.style.left = joy.style.top = ''; } if (e.pointerId === this.cid) this.cid = null; };
    layer.addEventListener('pointermove', move); layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up); layer.addEventListener('lostpointercapture', up);
    layer.addEventListener('wheel', e => { this.zoom = (this.zoom || 0) + Math.sign(e.deltaY); }, { passive: true });
    const K = { Space: 'pular', KeyE: 'patada', KeyF: 'fofa', KeyC: 'esconder' };
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !this.on) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; this.keys[e.code] = 1; if (K[e.code]) this.hit[K[e.code]] = 1; if (e.code.startsWith('Shift')) this.sprintHold = true; if (e.code === 'Escape' || e.code === 'KeyP') this.hit.pausa = 1; });
    addEventListener('keyup', e => { this.keys[e.code] = 0; if (e.code.startsWith('Shift')) this.sprintHold = false; }); addEventListener('blur', () => { this.keys = {}; this.sprintHold = false; });
    for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
  }
  button(el, name) { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.hit[name] = 1; el.classList.add('ap'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => el.classList.remove('ap')); }
  move() { const k = this.keys; let x = this.mx + (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), y = this.my + (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0); const l = Math.hypot(x, y); if (l < .14) return { x: 0, y: 0, l: 0 }; const m = Math.min(1, (l - .1) / .72); return { x: x / l * m, y: y / l * m, l: m }; }
  look(dt) { const k = this.keys, s = 260 * dt; if (k.ArrowLeft) this.cx += s; if (k.ArrowRight) this.cx -= s; if (k.ArrowUp) this.cy += s * .6; if (k.ArrowDown) this.cy -= s * .6; if (k.ArrowLeft || k.ArrowRight) this.drag = performance.now(); const r = [this.cx, this.cy]; this.cx = this.cy = 0; return r; }
  take(n) { const v = this.hit[n]; this.hit[n] = 0; return !!v; }
  clear() { this.hit = {}; }
}
