// Ciclo do dia: tarde dourada -> entardecer -> noite estrelada -> amanhecer
import * as THREE from './three.js';
import { col, lerp, clamp, V, damp } from './util.js';
import { U, mats } from './materials.js';
const K = [
  { t: 0, top: '#3a93ec', mid: '#97d2f8', hor: '#ffe6c0', sun: '#ffdca6', i: 3.5, hs: '#b4ceff', hg: '#eaa98c', hi: 2.15, el: .82, az: -.75, n: 0, cl: '#ffffff', rim: '#ffe0b0' },
  { t: .36, top: '#4d86df', mid: '#f3cdb8', hor: '#ffc07a', sun: '#ffbe78', i: 3.5, hs: '#b9bdf5', hg: '#ef9a78', hi: 2.05, el: .5, az: -.95, n: 0, cl: '#ffe6cc', rim: '#ffc98a' },
  { t: .5, top: '#5a4fa8', mid: '#e8799b', hor: '#ff9450', sun: '#ff8d55', i: 2.5, hs: '#a68fe0', hg: '#d9788a', hi: 1.8, el: .27, az: -1.05, n: .45, cl: '#ffb3a0', rim: '#ff9f7a' },
  { t: .58, top: '#1d2468', mid: '#54469e', hor: '#c06a96', sun: '#8f9cff', i: .5, hs: '#6f74d8', hg: '#6a4a90', hi: 1.45, el: .6, az: -.7, n: .95, cl: '#7a6ab5', rim: '#9fb0ff' },
  { t: .66, top: '#101747', mid: '#27357f', hor: '#5a5cad', sun: '#a3b8ff', i: 1.35, hs: '#5f74dc', hg: '#51408a', hi: 1.45, el: .85, az: .5, n: 1, cl: '#5563a8', rim: '#a9bcff' },
  { t: .9, top: '#101747', mid: '#2c3b8a', hor: '#6a66b4', sun: '#a3b8ff', i: 1.2, hs: '#5f74dc', hg: '#51408a', hi: 1.45, el: .7, az: .5, n: 1, cl: '#5563a8', rim: '#a9bcff' },
  { t: .95, top: '#5f78cf', mid: '#f3a6bb', hor: '#ffce98', sun: '#ffbf98', i: 1.6, hs: '#b0a6ea', hg: '#d99088', hi: 1.6, el: .4, az: -.6, n: .25, cl: '#ffd0c8', rim: '#ffd0b0' }
];
K.push({ ...K[0], t: 1 });
for (const k of K) for (const n of ['top', 'mid', 'hor', 'sun', 'hs', 'hg', 'cl', 'rim']) k[n] = col(k[n]);
const RED = col('#ff4b4b');
export class Atmosphere {
  constructor(scene, city) {
    this.city = city; this.scene = scene; this.breu = 0; this.t = .06; this.len = 540; this.power = 1; this.blackout = 0;
    this.sun = new THREE.DirectionalLight('#fff', 3); const s = this.sun.shadow; scene.background = col('#2b1a3d'); this.sun.castShadow = true; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 110; s.bias = -.0006; s.normalBias = .05; s.radius = 3; this.setShadow(23);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1.5); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.Fog('#ffe3b8', 55, 330); this.dir = V();
  }
  setShadow(r) { const c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); this.r = r; }
  escuro(x, z) { if (this.dentro) return this.breu > 0; const d = U.uDark.value; return this.night > .4 && (this.power < .4 || d.w > .5 && Math.hypot(x - d.x, z - d.y) < d.z); }
  // apagão: geral (sem raio) ou de um bairro; se for dia, a noite chega correndo
  apaga(t, x, z, r) { if (r) { this.db = t; U.uDark.value.set(x, z, r, 0); } else this.blackout = t; if (this.t < .6 || this.t > .93) this.pressa = 1; }
  update(dt, focus, parado) {
    U.uTime.value += dt; if (this.dentro) return this.interior(dt, focus); if (!parado) this.t = (this.t + dt / this.len) % 1; if (this.pressa) { this.t = (this.t + dt * .16) % 1; if (this.t > .62 && this.t < .93) this.pressa = 0; }
    const D = U.uDark.value; if (this.db > 0) { this.db -= dt; const pisca = this.db < 1.6 && Math.sin(this.db * 34) > 0 ? .2 : 1; D.w = damp(D.w, this.db > 0 ? pisca : 0, 9, dt); } else D.w = damp(D.w, 0, 9, dt);
    let i = 0; while (i < K.length - 2 && K[i + 1].t <= this.t) i++; const a = K[i], b = K[i + 1], f = clamp((this.t - a.t) / (b.t - a.t)), S = this.city.sky, mx = (n, o) => o.lerpColors(a[n], b[n], f), m = n => lerp(a[n], b[n], f);
    mx('top', S.top.value); mx('mid', S.mid.value); mx('hor', S.hor.value); mx('sun', this.sun.color); S.sunC.value.copy(this.sun.color); mx('hs', this.hemi.color); mx('hg', this.hemi.groundColor); mx('cl', this.city.cloudMat.color); mx('rim', U.uRim.value);
    this.sun.intensity = m('i'); this.hemi.intensity = m('hi') + (1 - this.power) * .55; U.uNight.value = m('n'); this.night = m('n'); this.scene.fog.color.copy(S.hor.value).lerp(S.mid.value, .35);
    const el = m('el'), az = m('az'); this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); S.sun.value.copy(this.dir);
    this.blackout = Math.max(0, this.blackout - dt); this.power = damp(this.power, this.blackout > 0 ? (this.blackout < 1.6 && Math.sin(this.blackout * 34) > 0 ? .8 : 0) : 1, 9, dt); U.uLampPow.value = this.power; this.city.haloMat.opacity = this.night * .55 * this.power;
    this.foco(focus);
    this.city.clouds.rotation.y += dt * .004; this.city.skyMesh.position.set(focus.x, 0, focus.z);
    this.tl = (this.tl || 0) - dt; if (this.tl < 0) { this.tl = .5; this.city.B.update(focus.x, focus.z); const L = this.city.lamps, H = this.city.halos; L.forEach(l => l.d = (l.x - focus.x) ** 2 + (l.z - focus.z) ** 2); const S = [...L].sort((a, b) => a.d - b.d); H.forEach((h, i) => { h.visible = this.night > .05 && S[i].d < 3600; h.position.set(S[i].x, S[i].y + .35, S[i].z); }); }
  }
  interior(dt, focus) { const a = this.alarme || 0, p = a ? .5 + .35 * Math.sin(U.uTime.value * 2.6) : 0, e = this.breu > 0 ? (this.breu -= dt, .3) : 1; this.kb = damp(this.kb ?? 1, e, 6, dt); this.sun.color.set('#ffe2b8').lerp(RED, p * .7); this.sun.intensity = 2.5 * this.kb; this.hemi.color.set('#cfc6ff').lerp(RED, p * .5); this.hemi.groundColor.set('#e0a08c'); this.hemi.intensity = 1.9 * (.3 + .7 * this.kb); U.uNight.value = .3; U.uLampPow.value = 1; U.uRim.value.set('#ffd9b0'); this.night = 0; this.scene.fog.color.set('#2b1a3d'); this.dir.set(-.35, .85, .4).normalize(); this.foco(focus); }
  foco(focus) {
    const q = this.r * 2 / 2048 * 8, fx = Math.round(focus.x / q) * q, fz = Math.round(focus.z / q) * q; this.sun.target.position.set(fx, 0, fz); this.sun.position.set(fx, 0, fz).addScaledVector(this.dir, 55);
  }
}
