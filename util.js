// Matemática, construtor de geometria mesclada e modelador orgânico (SDF -> malha)
import * as THREE from './three.js';
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let seed = 7;
export const srand = s => { seed = s; };
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = (seed - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
export const rr = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const col = h => new THREE.Color(h);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const G = {
  box: (w, h, d) => memo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w, h, d, r = .06, s = 1) => r <= .05 && s === 1 ? G.box(w, h, d) : memo(`r${w},${h},${d},${r},${s}`, () => roundBox(w, h, d, r, s)),
  sph: (r, a = 12, b = 8) => memo(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b)),
  cyl: (r1, r2, h, n = 12, open = false, a = 0, l = TAU) => memo(`c${r1},${r2},${h},${n},${open},${a},${l}`, () => new THREE.CylinderGeometry(r1, r2, h, n, 1, open, a, l)),
  cap: (r, l, n = 10) => memo(`p${r},${l},${n}`, () => new THREE.CapsuleGeometry(r, l, 4, n)),
  tor: (R, r, n = 8, m = 20, arc = TAU) => memo(`t${R},${r},${n},${m},${arc}`, () => new THREE.TorusGeometry(R, r, n, m, arc)),
  cone: (r, h, n = 12) => memo(`o${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)),
  plane: (w, h) => memo(`l${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
  lathe: (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n)
};
function roundBox(w, h, d, r, s) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal;
  const v = V(), q = V(), half = .5 / n, b = V(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); q.copy(v);
    q.x -= Math.sign(q.x) * half; q.y -= Math.sign(q.y) * half; q.z -= Math.sign(q.z) * half; q.normalize();
    P.setXYZ(i, b.x * Math.sign(v.x) + q.x * r, b.y * Math.sign(v.y) + q.y * r, b.z * Math.sign(v.z) + q.z * r);
    N.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}

// Junta muitas peças em uma malha só (poucas chamadas de desenho = celular feliz)
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.s = []; this.base = new THREE.Matrix4(); this.count = 0; }
  // o: p posição, r rotação, s escala, c cor, c2 cor na base, glow brilho noturno, part osso
  add(geo, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, m = new THREE.Matrix4();
    const s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
    m.compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]), o.ord || 'XYZ')), V(...s));
    if (o.m) m.premultiply(o.m);
    m.premultiply(this.base);
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = V(), c1 = o.c && o.c.isColor ? o.c : col(o.c ?? '#fff');
    const c2 = o.c2 ? (o.c2.isColor ? o.c2 : col(o.c2)) : null, k = this.count;
    let y0 = 0, y1 = 1; if (c2) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = geo.boundingBox.max.y; }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const t = c2 ? clamp((v.y - y0) / (y1 - y0)) : 1;
      v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      if (o.n) this.n.push(...o.n); else { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); }
      if (c2) this.c.push(lerp(c2.r, c1.r, t), lerp(c2.g, c1.g, t), lerp(c2.b, c1.b, t)); else this.c.push(c1.r, c1.g, c1.b);
      this.g.push(o.glow || 0); this.s.push(o.part || 0);
    }
    const flip = m.determinant() < 0, I = geo.index;
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = k + (I ? I.getX(i) : i), b = k + (I ? I.getX(i + 1) : i + 1), c = k + (I ? I.getX(i + 2) : i + 2);
      flip ? this.i.push(a, c, b) : this.i.push(a, b, c);
    }
    this.count += P.count; return this;
  }
  build(skinned = false) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aGlow', f(this.g, 1));
    if (skinned) {
      const si = new Uint16Array(this.count * 4), sw = new Float32Array(this.count * 4);
      this.s.forEach((b, i) => { si[i * 4] = b; sw[i * 4] = 1; });
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

// Divide o mundo em blocos: longe some, miudeza some antes, sombra só de perto
const suaves = new Map(), hs = { h: 0, s: 0, l: 0 };
export const suave = c => { const k = c.isColor ? c.getHexString() : c; let v = suaves.get(k); if (!v) { v = c.isColor ? c.clone() : new THREE.Color(c); v.getHSL(hs, THREE.SRGBColorSpace); const verde = hs.h > .2 && hs.h < .45; v.setHSL(hs.h, hs.s * (verde ? .62 : .66), hs.l < .4 ? hs.l : hs.l + (1 - hs.l) * .16, THREE.SRGBColorSpace); suaves.set(k, v); } return v; };
export class Chunks {
  constructor(cell = 34) { this.cell = cell; this.m = new Map(); this.base = new THREE.Matrix4(); this.fixo = null; this.list = []; this.k = 1; this.v = new THREE.Vector3(); }
  add(geo, o = {}) {
    if (!(o.glow > 1)) { o = { ...o, c: suave(o.c ?? '#ffffff') }; if (o.c2) o.c2 = suave(o.c2); }
    if (this.fixo) { this.fixo.base = this.base; this.fixo.add(geo, o); return this; }
    const p = o.p || [0, 0, 0], v = this.v.set(p[0], p[1], p[2]).applyMatrix4(this.base); if (!geo.boundingSphere) geo.computeBoundingSphere(); const s = o.s === undefined ? 1 : Array.isArray(o.s) ? Math.max(...o.s) : o.s, tam = o.glow > 1 ? 9 : geo.boundingSphere.radius * s, mini = tam < .27 ? 1 : tam < .74 ? 2 : 0;
    const k = Math.floor(v.x / this.cell) + ',' + Math.floor(v.z / this.cell) + 'abc'[mini]; let b = this.m.get(k); if (!b) this.m.set(k, b = Object.assign(new Builder(), { mini })); b.base = this.base; b.add(geo, o); return this;
  }
  build(scene, mat, terra) { for (const b of this.m.values()) { const m = new THREE.Mesh(b.build(), mat); m.castShadow = b.mini !== 1; m.receiveShadow = true; scene.add(m); this.list.push({ m, c: m.geometry.boundingSphere.center, r: m.geometry.boundingSphere.radius, max: [84, 28, 46][b.mini], terra }); } this.m.clear(); }
  update(x, z) { for (const q of this.list) { if (q.terra && !q.terra.on) { q.m.visible = false; continue; } q.m.visible = Math.hypot(q.c.x - x, q.c.z - z) - q.r < q.max * this.k + (q.m.visible ? 3 : 0); } }
}
// ---- Modelagem orgânica: funções de distância misturadas viram malha macia ----
export const sEll = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k0 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
export const sMin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const sMax = (a, b, k) => -sMin(-a, -b, k);
export function sdfMesh(f, min, max, res) {
  const nx = Math.ceil((max[0] - min[0]) / res) + 1, ny = Math.ceil((max[1] - min[1]) / res) + 1, nz = Math.ceil((max[2] - min[2]) / res) + 1;
  const val = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) val[id(x, y, z)] = f(min[0] + x * res, min[1] + y * res, min[2] + z * res);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = []; let m = 0;
    for (let k = 0; k < 8; k++) { const v = val[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; c.push(v); if (v < 0) m |= 1 << k; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); n++;
    }
    vid[id(x, y, z)] = pos.length / 3; pos.push(min[0] + (x + sx / n) * res, min[1] + (y + sy / n) * res, min[2] + (z + sz / n) * res);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = val[id(x, y, z)] < 0;
    if (s !== val[id(x + 1, y, z)] < 0) quad(vid[id(x, y - 1, z - 1)], vid[id(x, y, z - 1)], vid[id(x, y, z)], vid[id(x, y - 1, z)], s);
    if (s !== val[id(x, y + 1, z)] < 0) quad(vid[id(x - 1, y, z - 1)], vid[id(x - 1, y, z)], vid[id(x, y, z)], vid[id(x, y, z - 1)], s);
    if (s !== val[id(x, y, z + 1)] < 0) quad(vid[id(x - 1, y - 1, z)], vid[id(x, y - 1, z)], vid[id(x, y, z)], vid[id(x - 1, y, z)], s);
  }
  const nor = new Float32Array(pos.length), e = .004;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1;
    nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = d => { d(x, w, h); t.needsUpdate = true; }; return t;
}
