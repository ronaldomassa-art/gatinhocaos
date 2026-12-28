// Vila Bigode: praça, casario colonial, prefeitura, telhados, fronteira. Modular: cada zona é um método.
import * as THREE from './three.js';
import { G, Builder, Chunks, suave, V, col, rnd, srand, clamp, lerp, smooth, canvasTex, TAU, PI } from './util.js';
import { toon, mats, U } from './materials.js';
import { distritos } from './districts.js';
import { montaTerras } from './terras.js';
import { COLIS } from './colisoes.js';

const PX = -164, PZ = -138, PW = 656, PH = 504, VAZIO = [];
// Malha de navegação com campo de fluxo (uma para a cidade, uma para cada interior)
export class Nav {
  constructor(city, x0, z0, w, h) { Object.assign(this, { city, x0, z0, w, h }); this.ok = new Uint8Array(w * h); this.d = new Int16Array(w * h).fill(-1); this.q = new Int32Array(w * h); this.refaz(); }
  // distância de todo lugar até o alvo, para guiar o jogador (e o guarda que atende chamado)
  campo(tx, tz) { const { w, h, ok } = this, d = new Int16Array(w * h).fill(-1), q = new Int32Array(w * h); let ci = clamp(Math.round(tx - this.x0), 0, w - 1), cj = clamp(Math.round(tz - this.z0), 0, h - 1); if (!ok[cj * w + ci]) { let m = 1e9, bi = ci, bj = cj; for (let j = Math.max(0, cj - 9); j < Math.min(h, cj + 10); j++) for (let i = Math.max(0, ci - 9); i < Math.min(w, ci + 10); i++) if (ok[j * w + i]) { const e = (this.x0 + i - tx) ** 2 + (this.z0 + j - tz) ** 2; if (e < m) { m = e; bi = i; bj = j; } } ci = bi; cj = bj; } let n = 1; q[0] = cj * w + ci; d[q[0]] = 0; const K = [1, -1, w, -w]; for (let a = 0; a < n; a++) { const c = q[a], x = c % w; for (let k = 0; k < 4; k++) { if (k === 0 && x === w - 1 || k === 1 && x === 0) continue; const m = c + K[k]; if (m < 0 || m >= d.length || d[m] >= 0 || !ok[m]) continue; d[m] = d[c] + 1; q[n++] = m; } } return d; }
  desce(d, x, z) { const { w, h, ok } = this, ci = clamp(Math.round(x - this.x0), 1, w - 2), cj = clamp(Math.round(z - this.z0), 1, h - 2), v0 = d[cj * w + ci]; let m = v0 < 0 ? 1e9 : v0, b = null; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const v = d[(cj + j) * w + ci + i]; if (v < 0 || i && j && (!ok[cj * w + ci + i] || !ok[(cj + j) * w + ci])) continue; const e = v + (i && j ? .3 : 0); if (e < m) { m = e; b = { x: this.x0 + ci + i, z: this.z0 + cj + j, d: v }; } } return b; }
  refaz() { this.v = (this.v || 0) + 1; const { x0, z0, w, h, ok } = this; ok.fill(1); for (const s of this.city.solids) { if (s.off || s.oneWay || s.y0 >= 1.2 || s.y1 <= .5 || s.x1 < x0 - 1 || s.x0 > x0 + w + 1 || s.z1 < z0 - 1 || s.z0 > z0 + h + 1) continue; for (let j = Math.max(0, Math.ceil(s.z0 - .45 - z0)); j <= Math.min(h - 1, s.z1 + .45 - z0); j++) for (let i = Math.max(0, Math.ceil(s.x0 - .45 - x0)); i <= Math.min(w - 1, s.x1 + .45 - x0); i++) if (!s.r || Math.hypot(x0 + i - s.cx, z0 + j - s.cz) < s.r + .5) ok[j * w + i] = 0; } }
  livre(x, z) { const i = Math.round(x - this.x0), j = Math.round(z - this.z0); return i > 0 && j > 0 && i < this.w - 1 && j < this.h - 1 && this.ok[j * this.w + i] === 1; }
  flow(tx, tz) {
    const { w, h, ok, d, q } = this; d.fill(-1); let ci = clamp(Math.round(tx - this.x0), 0, w - 1), cj = clamp(Math.round(tz - this.z0), 0, h - 1);
    if (!ok[cj * w + ci]) { let best = 1e9, bi = ci, bj = cj; for (let j = Math.max(0, cj - 7); j < Math.min(h, cj + 8); j++) for (let i = Math.max(0, ci - 7); i < Math.min(w, ci + 8); i++) if (ok[j * w + i]) { const e = (i - ci) ** 2 + (j - cj) ** 2; if (e < best) { best = e; bi = i; bj = j; } } ci = bi; cj = bj; }
    let n = 1; q[0] = cj * w + ci; d[q[0]] = 0; const K = [1, -1, w, -w]; for (let a = 0; a < n; a++) { const c = q[a], x = c % w, v = d[c]; if (v > 120) break; for (let k = 0; k < 4; k++) { if (k === 0 && x === w - 1 || k === 1 && x === 0) continue; const m = c + K[k]; if (m < 0 || m >= d.length || d[m] >= 0 || !ok[m]) continue; d[m] = v + 1; q[n++] = m; } }
  }
  // linha reta livre de bancos, canteiros e carros? (olha a malha, não só as paredes)
  reta(ax, az, bx, bz) { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / .4), px = -(bz - az) / (L || 1) * .3, pz = (bx - ax) / (L || 1) * .3, ok = (x, z) => this.ok[clamp(Math.round(z), 0, this.h - 1) * this.w + clamp(Math.round(x), 0, this.w - 1)]; for (let i = 1; i < n; i++) { const t = i / n, e = t * L; if (e < .7 || L - e < .9) continue; const x = ax + (bx - ax) * t - this.x0, z = az + (bz - az) * t - this.z0; if (!ok(x + px, z + pz) || !ok(x - px, z - pz)) return false; } return true; }
  perto(x, z) { let b = null, m = 1e9; const ci = Math.round(x - this.x0), cj = Math.round(z - this.z0); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const I = ci + i, J = cj + j; if (I < 1 || J < 1 || I >= this.w - 1 || J >= this.h - 1) continue; const k = J * this.w + I; if (!this.ok[k] || this.d[k] < 0) continue; const e = (this.x0 + I - x) ** 2 + (this.z0 + J - z) ** 2; if (e < m) { m = e; b = { x: this.x0 + I, z: this.z0 + J, d: this.d[k] }; } } return b; }
  // próximo ponto do caminho: o mais longe que dá para ver andando reto
  rumo(x, z) { let q = this.perto(x, z), b = q; if (!q) return null; for (let k = 0; k < 8; k++) { const s = this.desce(this.d, q.x, q.z); if (!s) break; q = s; if (k === 0 && Math.hypot(b.x - x, b.z - z) < .55 || this.reta(x, z, q.x, q.z)) b = q; } return b; }
  steer(x, z) {
    const { w, h, ok, d } = this, ci = clamp(Math.round(x - this.x0), 1, w - 2), cj = clamp(Math.round(z - this.z0), 1, h - 2); let best = 1e9, bx = 0, bz = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = d[(cj + j) * w + ci + i]; if (v < 0) continue; if (i && j && (!ok[cj * w + ci + i] || !ok[(cj + j) * w + ci])) continue; const e = v + (i && j ? .4 : 0); if (e < best) { best = e; bx = this.x0 + ci + i - x; bz = this.z0 + cj + j - z; } }
    const l = Math.hypot(bx, bz) || 1; return { x: bx / l, z: bz / l, d: best };
  }
}
const TERRA = ['#e88a62', '#d97a58', '#f09a70', '#e0825a', '#cc6d50'];
const FLOR = ['#ff5a7a', '#ffd23f', '#ff8ad1', '#ffffff', '#ff7a3d'];
export const PLAZA = { x: 13, z: 11 }, WALK = { x: 17.5, z: 15.5 }, EDGE = { x: 19.5, z: 17.5 };

export class City {
  constructor(scene) {
    srand(41); this.scene = scene; this.solids = []; this.dyn = []; this.hash = new Map(); this.slabs = []; this.mapa = []; this.lamps = []; this.hides = []; this.fishSpots = []; this.varandas = []; this.B = new Chunks(); this.leafs = new Map(); this.grs = new Map(); this.piso = new Uint8Array(PW * PH);
    const S = this.signs = [], ps = S.push.bind(S); S.push = o => ps(Object.assign(o, { terra: this.terra })); this.anim = [];
    this.ground(); this.fountain(); this.gardens(); this.casario(); this.prefeitura(); this.portal(); this.rua(); this.bandeirinhas(); distritos(this); this.fundo(); this.ceu(); this.lajes(); montaTerras(this); for (const [a, b, c, d, h] of COLIS.mundo) this.solid(a, b, c, d, 0, h, { thin: 1 });
    this.B.build(scene, mats.world); this.folhagem(); this.petalas(); this.mapaDeLuz();
  }
  // ---------- colisão ----------
  solid(x0, x1, z0, z1, y0, y1, o = {}) { const s = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, ...o }; return this.reg(s); }
  reg(s) { if (s.dyn) { this.dyn.push(s); return s; } this.solids.push(s); for (let i = Math.floor((s.x0 - 1) / 6); i <= Math.floor((s.x1 + 1) / 6); i++) for (let j = Math.floor((s.z0 - 1) / 6); j <= Math.floor((s.z1 + 1) / 6); j++) { const k = (i + 500) * 2000 + j + 500; let b = this.hash.get(k); if (!b) this.hash.set(k, b = []); b.push(s); } return s; }
  near(x, z) { return this.hash.get((Math.floor(x / 6) + 500) * 2000 + Math.floor(z / 6) + 500) || VAZIO; }
  round(cx, cz, r, y0, y1, o = {}) { const s = { cx, cz, r, x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, y0, y1, ...o }; return this.reg(s); }
  static top(s, x, z) { return s.top ? s.top(x, z) : s.y1; }
  floor(x, z) { const i = Math.floor((x - PX) * 2), j = Math.floor((z - PZ) * 2); return i < 0 || j < 0 || i >= PW || j >= PH ? 0 : this.piso[j * PW + i] ? .12 : 0; }
  laje(x0, x1, z0, z1, tipo = 'calcada') { this.slabs.push([x0, x1, z0, z1, tipo]); for (let j = Math.floor((z0 - PZ) * 2); j < (z1 - PZ) * 2; j++) for (let i = Math.floor((x0 - PX) * 2); i < (x1 - PX) * 2; i++) if (i >= 0 && j >= 0 && i < PW && j < PH) this.piso[j * PW + i] = 1; }
  // altura do chão mais alto que dá para pisar estando em y
  groundAt(x, z, y, pad = .12) {
    let g = this.floor(x, z); this.pisou = null;
    const L = this.near(x, z), n = L.length, D = this.dyn; for (let q = 0; q < n + D.length; q++) { const s = q < n ? L[q] : D[q - n];
      if (s.off || x < s.x0 - pad || x > s.x1 + pad || z < s.z0 - pad || z > s.z1 + pad) continue;
      if (s.r && Math.hypot(x - s.cx, z - s.cz) > s.r + pad) continue;
      const t = City.top(s, clamp(x, s.x0, s.x1), clamp(z, s.z0, s.z1)); if (t <= y && t > g) { g = t; this.pisou = s; }
    }
    return g;
  }
  // empurra um círculo para fora das paredes; devolve a parede tocada
  push(p, r, h, step) {
    let hit = null; const L = this.near(p.x, p.z), n = L.length, D = this.dyn;
    for (let q = 0; q < n + D.length; q++) { const s = q < n ? L[q] : D[q - n];
      if (s.off || s.oneWay || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue;
      if (p.y + h < s.y0) continue;
      if (s.r) {
        const dx = p.x - s.cx, dz = p.z - s.cz, d = Math.hypot(dx, dz); if (d > s.r + r) continue;
        const k = Math.min(1, s.r / (d || 1)), t = City.top(s, s.cx + dx * k * .98, s.cz + dz * k * .98); if (t <= p.y + step) continue;
        if (d < s.r - r * 1.5 && s.top) continue;
        const q = (s.r + r) / (d || 1); p.x = s.cx + (d ? dx : 1) * q; p.z = s.cz + dz * q; hit = { s, nx: dx / (d || 1), nz: dz / (d || 1), top: t }; continue;
      }
      const nx = clamp(p.x, s.x0, s.x1), nz = clamp(p.z, s.z0, s.z1), t = City.top(s, nx, nz); if (t <= p.y + step) continue;
      let dx = p.x - nx, dz = p.z - nz; const d = Math.hypot(dx, dz);
      if (d > r) continue;
      if (d > 1e-5) { dx /= d; dz /= d; p.x = nx + dx * r; p.z = nz + dz * r; }
      else {
        const a = p.x - s.x0, b = s.x1 - p.x, c = p.z - s.z0, e = s.z1 - p.z, m = Math.min(a, b, c, e); dx = dz = 0;
        if (m === a) { p.x = s.x0 - r; dx = -1; } else if (m === b) { p.x = s.x1 + r; dx = 1; } else if (m === c) { p.z = s.z0 - r; dz = -1; } else { p.z = s.z1 + r; dz = 1; }
      }
      hit = { s, nx: dx, nz: dz, top: t };
    }
    return hit;
  }
  blocked(x, y, z, cam) {
    for (const s of this.near(x, z)) { if (s.off || s.thin || cam && s.nocam || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || y < s.y0) continue; if (s.r && Math.hypot(x - s.cx, z - s.cz) > s.r) continue; if (y < City.top(s, x, z)) return true; }
    return false;
  }
  sight(ax, ay, az, bx, by, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .6); for (let i = 1; i < n; i++) { const t = i / n; if (this.blocked(lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t))) return false; } return true; }
  freeSpot(o, r0 = 4, r1 = 15) { const N = this.nav; for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, r = lerp(r0, r1, Math.random()), x = Math.round(o.x + Math.sin(a) * r), z = Math.round(o.z + Math.cos(a) * r); if (N.livre(x, z) && N.d[(z - N.z0) * N.w + x - N.x0] >= 0) return { x, z }; } return null; }
  setNav(n) { this.nav = n; }
  // peças que só existem enquanto o lugar novo ainda está fechado
  antes(id) { const A = this.ant ||= {}; return A[id] ||= new Chunks(); }

  // ---------- chão ----------
  ground() {
    const road = toon({ color: '#c9b3a3' }, { key: 'road', rim: 0, fColor: `
      vec2 g=vW.xz*vec2(2.1,2.5); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),f=fract(g)-.5; float j=h21(id),fw=max(fwidth(g.x),fwidth(g.y));
      float s=length(max(abs(f)-.26,0.)); float st=1.-smoothstep(.1,.2+fw,s); vec3 c=mix(vec3(.40,.39,.46),vec3(.52,.50,.56),j); c=mix(c,vec3(.44,.46,.56),step(.8,h21(id+7.)));
      c*=1.+.12*(f.y*-1.); diffuseColor.rgb=mix(vec3(.27,.26,.33),c,mix(st,.82,smoothstep(.25,.9,fw)))*(.88+.2*vn(vW*.6));
      float zx=step(abs(vW.x),3.2)*step(11.4,abs(vW.z))*step(abs(vW.z),15.1); float bar=smoothstep(.0,.04,abs(fract(vW.x/1.28+.5)-.5)-.24); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.93,.88)*(.86+.14*st),zx*(1.-bar)*.92);` });
    const praca = toon({ color: '#fff' }, { key: 'praca', rim: 0, fColor: `
      vec2 p=vW.xz; float r=length(p); vec2 g=p*4.6; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),f=fract(g)-.5; float fw=max(fwidth(g.x),fwidth(g.y)); float jo=smoothstep(.36,.5,max(abs(f.x),abs(f.y)))*(1.-smoothstep(.2,.7,fw));
      float q=(p.y+.62*sin(p.x*1.208))/2.1; float ww=fract(q),a=fwidth(q)*1.2+.012; float band=smoothstep(0.,a,ww)*(1.-smoothstep(.5,.5+a,ww));
      float rg=r/1.0; float rb=smoothstep(.5-.03,.5+.03,abs(fract(rg)-.5)*2.); float inner=1.-smoothstep(5.55,5.65,r); band=mix(band,rb,inner);
      band*=1.-smoothstep(0.,.05,abs(r-5.75)-.12)*0.; float edge=max(step(12.1,abs(p.x)),step(10.1,abs(p.y))); band=mix(band,.0,edge);
      vec3 c=mix(vec3(.90,.84,.73),vec3(.36,.40,.53),band*.86); c=mix(c,vec3(.58,.42,.40),edge); c*=.9+.16*h21(id); diffuseColor.rgb=c*(1.-.3*jo)*(.92+.14*vn(vW*.8));` });
    const calcada = toon({ color: '#fff' }, { key: 'calc', rim: 0, fColor: `
      vec2 g=vW.xz*1.05; vec2 id=floor(g),f=fract(g)-.5; float fw=max(fwidth(g.x),fwidth(g.y)); float jo=smoothstep(.45,.49,max(abs(f.x),abs(f.y)))*(1.-smoothstep(.1,.5,fw));
      vec3 c=mix(vec3(.86,.79,.69),vec3(.80,.72,.62),mod(id.x+id.y,2.)); diffuseColor.rgb=c*(.93+.12*h21(id))*(1.-.25*jo)*(.9+.18*vn(vW*.9));` });
    const grama = toon({ color: '#7cc65a' }, { key: 'grama', rim: 0, fColor: 'diffuseColor.rgb=mix(vec3(.30,.62,.20),vec3(.42,.74,.25),vn(vW*vec3(.7,1.,.7)))*(.9+.16*vn(vW*vec3(6.,1.,6.)));' }), patio = toon({ color: '#fff' }, { key: 'patio', rim: 0, fColor: `vec2 g=vW.xz*.5;vec2 f=fract(g)-.5;float fw=max(fwidth(g.x),fwidth(g.y));float jo=smoothstep(.465,.49,max(abs(f.x),abs(f.y)))*(1.-smoothstep(.1,.5,fw));diffuseColor.rgb=mix(vec3(.62,.60,.68),vec3(.70,.66,.70),h21(floor(g)))*(1.-.25*jo)*(.9+.16*vn(vW*.8));` });
    this.pisoMat = { calcada, praca, grama, patio }; const rp = new THREE.PlaneGeometry(150, 88); rp.rotateX(-PI / 2); const q = new THREE.Mesh(rp, road); q.position.set(0, 0, -18); q.receiveShadow = true; this.scene.add(q);
    this.laje(-PLAZA.x, PLAZA.x, -PLAZA.z, PLAZA.z, 'praca'); this.laje(-28.2, 28.2, -26.4, -15.5); this.laje(-28.2, 28.2, 15.5, 25.6); this.laje(-28.2, -17.5, -15.5, 2); this.laje(-28.2, -17.5, 7.2, 15.5); this.laje(17.5, 28.2, -15.5, 3); this.laje(17.5, 28.2, 8.2, 15.5);
  }
  lajes() {
    const por = {}; const slab = (x, z, r) => { const s = new THREE.Shape(); s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); return s; };
    for (const [x0, x1, z0, z1, t] of this.slabs) { const g = new THREE.ExtrudeGeometry(slab((x1 - x0) / 2, (z1 - z0) / 2, Math.min(t === 'praca' ? 2 : .7, (x1 - x0) / 3, (z1 - z0) / 3)), { depth: .12, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-PI / 2); (por[t] ||= new Builder()).add(g, { p: [(x0 + x1) / 2, 0, (z0 + z1) / 2] }); }
    for (const t in por) { const m = new THREE.Mesh(por[t].build(), this.pisoMat[t]); m.receiveShadow = true; this.scene.add(m); }
  }
  mapaDeLuz() { const W = 1024, H = 787, sx = W / 328, t = canvasTex(W, H, x => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; for (const l of this.lamps) { const X = (l.x - PX) * sx, Y = (l.z - PZ) * sx, R = 10 * sx, g = x.createRadialGradient(X, Y, 0, X, Y, R); for (let i = 0; i <= 8; i++) { const r = i / 8 * 10; g.addColorStop(i / 8, `rgba(${Math.exp(-r * r * .04) * 160 * (i === 8 ? 0 : 1) | 0},0,0,1)`); } x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill(); } }); t.colorSpace = THREE.NoColorSpace; t.flipY = false; U.uLuz.value = t; U.uLuzR.value.set(PX, PZ, 1 / 328, 1 / 252); }
  // ---------- fonte ----------
  fountain() {
    const B = this.B, st = '#f3dcc0', sh = '#c99f8c';
    const prof = (pts, y, c = st, c2 = sh) => B.add(G.lathe(pts, 32), { p: [0, y, 0], c, c2 });
    prof([[3.1, .05], [3.72, .05], [3.72, .18], [3.55, .24], [3.5, .5], [3.62, .58], [3.68, .66], [3.62, .74], [3.2, .74], [3.12, .68], [3.1, .1]], .1);
    B.add(G.cyl(3.15, 3.15, .1, 32), { p: [0, .17, 0], c: '#2aa7b8' });
    prof([[0, 0], [1.1, 0], [1.05, .2], [.7, .35], [.5, .7], [.55, 1.25], [.9, 1.45], [1.7, 1.62], [2.0, 1.85], [2.04, 1.97], [1.9, 2.0], [1.75, 1.88], [0, 1.8]], .15);
    prof([[0, 1.8], [.42, 1.85], [.3, 2.1], [.26, 2.6], [.34, 2.95], [.8, 3.1], [1.08, 3.3], [1.1, 3.42], [1.0, 3.42], [.85, 3.32], [0, 3.3]], .15);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.add(G.sph(.13, 8, 6), { p: [Math.cos(a) * 3.55, .52, Math.sin(a) * 3.55], c: '#ffcf5a' }); B.add(G.sph(.1, 8, 6), { p: [Math.cos(a) * 1.98, 1.98, Math.sin(a) * 1.98], c: '#ffcf5a' }); }
    this.round(0, 0, 3.68, 0, .8, { top: (x, z) => Math.hypot(x, z) > 3.05 ? .84 : .42, thin: 1 });
    this.round(0, 0, .8, 0, 1.9, {}); this.round(0, 0, 2.02, 1.7, 2.12, { oneWay: 1, thin: 1 }); this.round(0, 0, 1.08, 3.2, 3.55, { oneWay: 1, thin: 1 });
  }
  // ---------- plantas ----------
  bloco(m, x, z) { const k = Math.floor(x / 34) + ',' + Math.floor(z / 34) + (this.terra?.id || ''); let b = m.get(k); if (!b) m.set(k, b = { p: [], n: [], c: [], u: [], i: [], terra: this.terra }); return b; }
  capim(x0, x1, z0, z1, y, n) { for (let k = 0; k < n; k++) { const X = rnd(x0, x1), Z = rnd(z0, z1), g = this.bloco(this.grs, X, Z), h = rnd(.12, .3), a = rnd(TAU), w = .035, q = g.p.length / 3, c = col(['#8fd84f', '#5fb545', '#a9e35c'][k % 3]), d = col('#4a9a40'); g.p.push(X - Math.cos(a) * w, y, Z - Math.sin(a) * w, X + Math.cos(a) * w, y, Z + Math.sin(a) * w, X + rnd(-.07, .07), y + h, Z + rnd(-.07, .07)); for (let i = 0; i < 3; i++) { g.n.push(0, 1, 0); const e = i < 2 ? d : c; g.c.push(e.r, e.g, e.b); } g.i.push(q, q + 1, q + 2); } }
  flores(x0, x1, z0, z1, y, n) { for (let k = 0; k < n; k++) { const X = rnd(x0, x1), Z = rnd(z0, z1), c = FLOR[Math.floor(rnd(5))]; this.B.add(G.cyl(.012, .012, .3, 4), { p: [X, y + .11, Z], c: '#4a9a40' }); for (let q = 0; q < 5; q++) this.B.add(G.sph(.05, 5, 4), { p: [X + Math.cos(q * 1.257) * .06, y + .27, Z + Math.sin(q * 1.257) * .06], c }); this.B.add(G.sph(.04, 5, 4), { p: [X, y + .29, Z], c: '#ffcf3f' }); } }
  quadLeaf(x, y, z, nx, ny, nz, s, c, sway) {
    const L = this.bloco(this.leafs, x, z), n = V(nx, ny, nz).normalize(), a = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize(), f = n.clone().addScaledVector(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .55).normalize(), t = a.cross(f).normalize(), b = f.clone().cross(t).normalize(), k = L.p.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = V(x, y, z).addScaledVector(t, (u - .5) * s).addScaledVector(b, (v - .5) * s); L.p.push(p.x, p.y, p.z); L.n.push(n.x, n.y, n.z); L.c.push(...suave(c).toArray()); L.u.push(u, v); }
    L.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  canopy(x, y, z, r, c, dark, n) {
    const blobs = [[0, .1, 0, 1]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rnd(.8); blobs.push([Math.cos(a) * .72, rnd(-.25, .2), Math.sin(a) * .72, rnd(.55, .72)]); } blobs.push([.15, .62, .1, .62]);
    const hi = col(c), lo = col(dark);
    for (const [bx, by, bz, br] of blobs) {
      const q = br * r * .62; this.B.add(G.sph(1, 9, 7), { p: [x + bx * r * .75, y + by * r * .75, z + bz * r * .75], s: q * .86, c: lo.clone().lerp(hi, .35), c2: lo });
      const m = Math.round(n * br * br / 3.2);
      for (let i = 0; i < m; i++) {
        const u = rnd(-.55, 1), a = rnd(TAU), h = Math.sqrt(1 - u * u), nx = Math.cos(a) * h, nz = Math.sin(a) * h;
        const py = y + by * r * .75 + u * q, t = clamp((py - (y - r * .7)) / (r * 1.7)); const cc = lo.clone().lerp(hi, clamp(t * .95 + rnd(-.12, .2)));
        this.quadLeaf(x + bx * r * .75 + nx * q, py, z + bz * r * .75 + nz * q, nx + bx * .5, u + .25 + by * .3, nz + bz * .5, rnd(.7, 1.05) * Math.min(1, r * .5), cc);
      }
    }
  }
  tree(x, z, h, r, c, dark, n = 300, y = .1) {
    const B = this.B, bend = rnd(-.3, .3), k = 5; let px = x, pz = z;
    for (let i = 0; i < k; i++) { const t0 = i / k, r0 = lerp(.3, .14, t0), hh = h / k, nx = x + Math.sin((i + 1) / k * 2) * bend; B.add(G.cyl(.86, 1, 1, 8), { p: [(px + nx) / 2, y + hh * (i + .5), pz], r: [0, 0, -Math.atan2(nx - px, hh)], s: [r0, hh * 1.08, r0], c: '#9a6247', c2: '#7a4838' }); px = nx; }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .5; B.add(G.cyl(.06, .12, 1.3, 6), { p: [px + Math.cos(a) * .42, y + h + .28, pz + Math.sin(a) * .42], r: [Math.sin(a) * .75, 0, -Math.cos(a) * .75], c: '#8a5540' }); }
    this.canopy(px, y + h + r * .72, z, r, c, dark, n); this.round(x, z, .3, 0, h + 1, { thin: 1 });
  }
  bush(x, z, r, y = .1, hide = true) {
    const c = '#6fc24a', d = '#2b7a4b';
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(1), q = r * rnd(.55, .7), X = x + Math.cos(a) * r * .5, Z = z + Math.sin(a) * r * .5; this.B.add(G.sph(1, 9, 7), { p: [X, y + q * .6, Z], s: q * .9, c: '#4c9d45', c2: d }); for (let k = 0; k < 22; k++) { const u = rnd(-.1, 1), b = rnd(TAU), h = Math.sqrt(1 - u * u); this.quadLeaf(X + Math.cos(b) * h * q, y + q * .6 + u * q, Z + Math.sin(b) * h * q, Math.cos(b) * h, u + .3, Math.sin(b) * h, .5, col(d).lerp(col(c), clamp(u + rnd(.3)))); } if (i % 2) this.B.add(G.sph(.09, 6, 5), { p: [X + rnd(-.2, .2), y + q * 1.5, Z + rnd(-.2, .2)], c: FLOR[Math.floor(rnd(5))] }); }
    if (hide) this.hides.push({ x, z, r: r + .35, type: 'arbusto' });
  }
  palm(x, z, h) {
    const B = this.B; for (let i = 0; i < 9; i++) B.add(G.cyl(.17, .21, h / 9, 8), { p: [x, .1 + h / 9 * (i + .5), z], c: i % 2 ? '#cbb09a' : '#dcc4ab' });
    B.add(G.cyl(.12, .2, 1, 8), { p: [x, h + .5, z], c: '#7fc25a' });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, g = new THREE.PlaneGeometry(.62, 2.7, 2, 7), P = g.attributes.position; g.translate(0, 1.35, 0); for (let k = 0; k < P.count; k++) { const t = P.getY(k) / 2.7, w = Math.sin(Math.min(1, t * 1.05 + .08) * PI) + .1, X = P.getX(k) * w; P.setXYZ(k, X, .3 + t * 1.5 - t * t * 2.7 * (1 + i % 3 * .16) - Math.abs(X) * .5, t * 2.5); } g.computeVertexNormals(); B.add(g, { p: [x, h + .85, z], r: [0, a, 0], c: i % 2 ? '#5fb84d' : '#48a34a', n: [0, 1, 0] }); B.add(g, { p: [x, h + .84, z], r: [0, a, 0], s: [-1, 1, 1], c: '#2f8046', n: [0, 1, 0] }); }
    this.round(x, z, .22, 0, h, { thin: 1 });
  }
  gardens() {
    const B = this.B, cores = [['#ffcb30', '#e88c22'], ['#ff94c6', '#d6569a'], ['#cf9af8', '#9058cc'], ['#ffcb30', '#e88c22']];
    [[-9.3, -7.6], [9.3, -7.6], [-9.3, 7.4], [9.3, 7.4]].forEach(([x, z], i) => {
      B.add(G.rbox(5, .4, 4.2, .12), { p: [x, .25, z], c: '#f1d8bd', c2: '#c9a08c' }); B.add(G.rbox(4.5, .2, 3.7, .08), { p: [x, .4, z], c: '#6bbf4b' });
      this.solid(x - 2.5, x + 2.5, z - 2.1, z + 2.1, 0, .5, { thin: 1 });
      this.tree(x + Math.sign(x) * .7, z + Math.sign(z) * .3, 2.5, 2.35, ...cores[i], 460, .45);
      this.bush(x - Math.sign(x) * 1.6, z - Math.sign(z) * 1.1, .7, .45);
      this.capim(x - 2.2, x + 2.2, z - 1.8, z + 1.8, .49, 420); this.flores(x - 2.1, x + 2.1, z - 1.7, z + 1.7, .49, 14);
    });
  }
  // ---------- casa colonial paramétrica ----------
  casa(o) {
    const B = this.B, { x, z, k, w, d, h, c, trim = '#fff6e6', shut = '#2f8f9d', roof = 'gable' } = o, a = k * PI / 2;
    B.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, .1, z); { const W = k % 2 ? d : w, D = k % 2 ? w : d; this.mapa.push([x - W / 2, x + W / 2, z - D / 2, z + D / 2, c]); }
    const loc = (lx, lz) => [x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)];
    const sol = (x0, x1, z0, z1, y0, y1, e) => { const p = loc(x0, z0), q = loc(x1, z1); return this.solid(p[0], q[0], p[1], q[1], y0, y1, e); };
    const f = d / 2, dk = col(c).multiplyScalar(.72).lerp(col('#8a4a5a'), .25);
    B.add(G.rbox(w, h, d, .08), { p: [0, h / 2, 0], c, c2: dk });
    B.add(G.rbox(w + .12, .55, d + .12, .06), { p: [0, .28, 0], c: '#d8b8a4', c2: '#a57f78' });
    for (const s of [-1, 1]) B.add(G.rbox(.34, h, .2, .05), { p: [s * (w / 2 - .12), h / 2, f], c: trim, c2: '#d9bcae' });
    B.add(G.rbox(w + .4, .28, d + .4, .1), { p: [0, h, 0], c: trim }); B.add(G.rbox(w + .2, .14, d + .2, .05), { p: [0, h - .24, 0], c: trim });
    const fl = Math.round(h / 2.9), fh = h / fl, n = Math.max(2, Math.round(w / 2.1)), sp = w / n, door = o.door ?? Math.floor(n / 2);
    for (let j = 0; j < fl; j++) {
      if (j) B.add(G.rbox(w - .3, .12, .14, .04), { p: [0, fh * j + .02, f], c: trim });
      for (let i = 0; i < n; i++) {
        const X = -w / 2 + sp * (i + .5);
        if (j === 0 && i === door) { this.porta(X, f, o.portaC || shut, trim); continue; }
        if (j === 0 && o.vitrine) { this.vitrine(X, f, sp, trim, o.vitrine); continue; }
        if (o.placa && j === 1 && Math.abs(X) < Math.min(w - 1, o.placa.length * .42 + 1) / 2 + .75) continue;
        this.janela(X, fh * j + fh * .5, f, trim, shut, !o.grade && (j > 0 || rnd() > .5), rnd() > .3, o.grade);
      }
    }
    // laterais com janelas simples
    if (o.lados !== 0) { const b0 = B.base; for (const s of [-1, 1]) { B.base = b0.clone().multiply(new THREE.Matrix4().makeRotationY(s * PI / 2)); for (const e of [-1.7, 1.7]) for (let j = 0; j < fl; j++) if (j || rnd() > .45) this.janela(e, fh * j + fh * .5, w / 2 + .02, trim, shut, false, false, false, 1); } B.base = b0; }
    if (o.balcao) {
      const X = -w / 2 + sp * (o.balcao + .5), y = fh + .05; B.add(G.rbox(1.9, .16, .95, .05), { p: [X, y, f + .45], c: trim });
      for (let i = 0; i <= 8; i++) B.add(G.cyl(.028, .028, .7, 5), { p: [X - .88 + i * .22, y + .42, f + .88], c: '#3d3550' }); B.add(G.rbox(1.95, .08, .1, .03), { p: [X, y + .8, f + .88], c: '#3d3550' });
      for (const s of [-1, 1]) { B.add(G.rbox(.08, .08, .9, .03), { p: [X + s * .92, y + .8, f + .45], c: '#3d3550' }); B.add(G.box(.2, .5, .2), { p: [X + s * .6, y - .3, f + .12], c: trim }); }
      sol(X - .95, X + .95, f, f + .92, y, y + .2, { oneWay: 1, thin: 1 }); const q = loc(X, f + .5); this.fishSpots.push([q[0], y + .75, q[1]]); this.varandas.push({ x: q[0], y: y + .3, z: q[1], k });
    }
    if (o.toldo) {
      const [tc, tw, ty] = o.toldo, m = Math.round(tw / .5), sw = tw / m;
      for (let i = 0; i < m; i++) { const cc = i % 2 ? '#fff4e2' : tc, X = -tw / 2 + sw * (i + .5); B.add(G.box(sw, .06, 1.75), { p: [X, ty, f + .84], r: [.24, 0, 0], c: cc }); B.add(G.cyl(sw / 2, sw / 2, .05, 10, false, 0, PI), { p: [X, ty - .2, f + 1.68], r: [PI / 2, PI / 2, 0], c: cc }); B.add(G.box(sw, .08, .05), { p: [X, ty - .19, f + 1.68], c: cc }); }
      sol(-tw / 2, tw / 2, f, f + 1.65, ty - .1, ty + .12, { oneWay: 1, thin: 1, bounce: 1 }); const q = loc(0, f + .9); this.fishSpots.push([q[0], ty + .75, q[1]]);
    }
    if (o.placa) { const q = loc(0, f + .16), pw = Math.min(w - 1, o.placa.length * .42 + 1); B.add(G.rbox(pw + .2, .95, .14, .1), { p: [0, o.placaY || fh + .1, f + .08], c: o.placaC || '#3a2450' }); this.signs.push({ t: o.placa, x: q[0], y: (o.placaY || fh + .1) + .1, z: q[1], r: a, w: pw, h: .8 }); }
    if (roof === 'gable') {
      const rh = d * .27, ang = Math.atan2(rh, f), L = Math.hypot(rh, f) + .45, nc = Math.round((w + .5) / .36), cw = (w + .5) / nc, seg = 4;
      const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -f, 0, 0, f, 0, rh, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); tri.setIndex([0, 2, 1]);
      B.add(tri, { p: [w / 2, h + .1, 0], c }); B.add(tri, { p: [-w / 2, h + .1, 0], s: [-1, 1, 1], c });
      for (const s of [-1, 1]) {
        B.add(G.box(w + .5, .1, L), { p: [0, h + .1 + rh / 2 - .06, s * f / 2 + s * .08], r: [s * ang, 0, 0], c: '#d97a55' });
        for (let i = 0; i < nc; i++) for (let q = 0; q < seg; q++) { const t = (q + .5) / seg, l = L / seg, D = t * L; B.add(G.cyl(.15, .185, 1, 5, true, -PI / 2, PI), { p: [-(w + .5) / 2 + cw * (i + .5), h + .14 + rh - Math.sin(ang) * D, s * Math.cos(ang) * D], r: [-PI / 2 + s * ang, 0, 0], s: [1, l * 1.12, 1], c: TERRA[(i * 7 + q * 3 + (rnd(3) | 0)) % 5] }); }
      }
      for (let i = 0; i < w / .5; i++) B.add(G.cyl(.17, .2, .56, 7), { p: [-w / 2 + i * .5 + .2, h + .2 + rh, 0], r: [0, 0, PI / 2], c: TERRA[i % 3] });
      const wx = k % 2 === 0; sol(-w / 2 - .2, w / 2 + .2, -f - .2, f + .2, 0, h + rh + .3, { top: wx ? (X, Z) => h + .4 + rh * (1 - Math.min(1, Math.abs(Z - z) / f)) : (X, Z) => h + .4 + rh * (1 - Math.min(1, Math.abs(X - x) / f)) });
      B.add(G.rbox(.7, 1.3, .7, .06), { p: [w * .28, h + rh + .3, -f * .4], c: '#f0d3bd', c2: '#c78f7c' }); B.add(G.rbox(.9, .18, .9, .05), { p: [w * .28, h + rh + 1, -f * .4], c: TERRA[0] });
      const q = loc(-w * .22, 0); this.fishSpots.push([q[0], h + rh + 1, q[1]]);
    } else {
      B.add(G.box(w - .4, .1, d - .4), { p: [0, h + .12, 0], c: '#e08a5e' }); sol(-w / 2 - .1, w / 2 + .1, -f - .1, f + .1, 0, h + .28);
      for (const [px, pz, pw, pd] of [[0, -f + .1, w, .25], [-w / 2 + .1, 0, .25, d], [w / 2 - .1, 0, .25, d]]) B.add(G.rbox(pw, .8, pd, .08), { p: [px, h + .5, pz], c: trim, c2: '#dcbba6' });
      sol(-w / 2 - .1, w / 2 + .1, -f - .1, -f + .25, h, h + 1); 
    }
    B.base = new THREE.Matrix4(); return { loc, sol, f };
  }
  janela(x, y, f, trim, shut, flor, open, grade, simples) {
    const B = this.B; B.add(G.rbox(1.06, 1.42, .16, .05), { p: [x, y, f], c: trim }); B.add(G.cyl(.53, .53, .16, 14), { p: [x, y + .68, f], r: [PI / 2, 0, 0], c: trim });
    const g = rnd() > .25 ? 1 : .25; B.add(G.box(.8, 1.3, .06), { p: [x, y + .02, f + .07], c: '#6fb7d6', c2: '#3d6f9e', glow: g }); B.add(G.cyl(.4, .4, .06, 14), { p: [x, y + .66, f + .07], r: [PI / 2, 0, 0], c: '#8fd0e6', glow: g });
    B.add(G.box(.06, 1.7, .05), { p: [x, y + .2, f + .11], c: trim }); B.add(G.box(.8, .06, .05), { p: [x, y + .1, f + .11], c: trim }); B.add(G.box(.8, .06, .05), { p: [x, y + .62, f + .11], c: trim });
    if (grade) for (let i = 0; i < 5; i++) B.add(G.cyl(.03, .03, 1.75, 6), { p: [x - .34 + i * .17, y + .18, f + .15], c: '#4b4668' });
    else if (!simples) for (const s of [-1, 1]) { const r = open ? s * .35 : 0, W = .44; B.add(G.rbox(W, 1.34, .07, .03), { p: [x + s * .78, y, f + .1 + (open ? .07 : 0)], r: [0, r, 0], c: shut }); for (let i = 0; i < 5; i++) B.add(G.box(W - .12, .1, .09), { p: [x + s * .78, y - .48 + i * .24, f + .11 + (open ? .07 : 0)], r: [0, r, 0], c: col(shut).multiplyScalar(1.25) }); }
    B.add(G.rbox(1.3, .12, .3, .04), { p: [x, y - .74, f + .12], c: trim });
    if (flor) { B.add(G.rbox(1.05, .24, .28, .05), { p: [x, y - .58, f + .28], c: '#b9583c' }); for (let i = 0; i < 7; i++) { B.add(G.sph(.12, 6, 5), { p: [x - .45 + i * .15, y - .42 + rnd(.06), f + .28 + rnd(-.05, .08)], c: '#4fa84a' }); B.add(G.sph(.075, 6, 5), { p: [x - .45 + i * .15 + rnd(-.04, .04), y - .32 + rnd(.1), f + .34 + rnd(.06)], c: FLOR[(i + (x * 3 | 0) + 40) % 5] }); } }
  }
  porta(x, f, c, trim) {
    const B = this.B; B.add(G.rbox(1.5, 2.3, .2, .05), { p: [x, 1.15, f], c: trim }); B.add(G.cyl(.75, .75, .2, 16), { p: [x, 2.28, f], r: [PI / 2, 0, 0], c: trim }); B.add(G.cyl(.56, .56, .1, 16), { p: [x, 2.26, f + .08], r: [PI / 2, 0, 0], c: '#ffd98a', glow: 1 });
    for (const s of [-1, 1]) { B.add(G.rbox(.55, 2.1, .1, .03), { p: [x + s * .285, 1.1, f + .1], c, c2: col(c).multiplyScalar(.75) }); for (const y of [.65, 1.5]) B.add(G.rbox(.36, .6, .06, .03), { p: [x + s * .285, y, f + .15], c: col(c).multiplyScalar(1.3) }); } B.add(G.sph(.05, 6, 5), { p: [x + .09, 1.1, f + .2], c: '#ffd05a' });
    B.add(G.rbox(1.8, .16, .7, .05), { p: [x, .06, f + .3], c: '#e6c9b2' });
    B.add(G.sph(.13, 8, 6), { p: [x + 1.0, 2.3, f + .22], c: '#ffe6a8', glow: 2.2 }); B.add(G.box(.06, .06, .2), { p: [x + 1.0, 2.45, f + .1], c: '#3d3550' });
  }
  vitrine(x, f, sp, trim, tipo) {
    const B = this.B, w = Math.min(1.9, sp - .25); B.add(G.rbox(w, 1.7, .16, .06), { p: [x, 1.45, f], c: trim }); B.add(G.box(w - .24, 1.45, .06), { p: [x, 1.45, f + .07], c: '#ffd9a0', c2: '#e89a62', glow: 1 });
    B.add(G.rbox(w + .1, .14, .4, .04), { p: [x, .62, f + .16], c: '#9a5a3c' });
    for (let j = 0; j < 2; j++) { B.add(G.box(w - .24, .05, .14), { p: [x, .85 + j * .62, f + .14], c: '#9a5a3c' }); for (let i = 0; i < 4; i++) { const X = x - w / 2 + .32 + i * (w - .6) / 3, Y = .98 + j * .62; if (tipo === 'pao') i % 2 ? B.add(G.sph(.14, 8, 6), { p: [X, Y, f + .16], s: [1.25, .8, .8], c: '#e2a050', c2: '#b5682c' }) : B.add(G.tor(.1, .05, 6, 12), { p: [X, Y + .02, f + .17], c: j ? '#ff8ab5' : '#c77b3c' }); else B.add(G.cyl(.15, .15, .16, 10, false, 0, i % 2 ? TAU : 4.8), { p: [X, Y, f + .16], c: i % 2 ? '#ffce3f' : '#ffe08a' }); } }
  }
  casario() {
    // Norte: padaria (telhado plano com registro) e queijaria
    const p = this.casa({ x: -14.2, z: -21, k: 0, w: 10, d: 7, h: 5.2, c: '#ff9d7a', shut: '#c2413f', roof: 'flat', door: 2, vitrine: 'pao', toldo: ['#f0524f', 8.4, 2.95], placa: 'PADARIA PÃO FOFO', placaY: 3.95, placaC: '#7a2d35' });
    // caixotes para subir no toldo
    [[-9.75, 0, 1], [-9.75, 1, .85], [-10.9, 0, .8]].forEach(([x, l, s], i) => { const y = .12 + (l ? 1 : 0) + s / 2, z = -16.75; this.B.add(G.rbox(s, s, s, .04), { p: [x, y, z], r: [0, 0, 0], c: '#d99a58', c2: '#a8683a' }); for (const q of [-1, 1]) { this.B.add(G.box(s + .05, .11, s + .05), { p: [x, y + q * s * .4, z], c: '#b87840' }); this.B.add(G.box(.1, s * .95, .04), { p: [x, y, z + s / 2 + .01], r: [0, 0, q * .7], c: '#b87840' }); } if (!l || i === 1) this.solid(x - s / 2, x + s / 2, z - s / 2, z + s / 2, 0, y + s / 2, { thin: 1 }); });
    this.terraco();
    this.casa({ x: 14.2, z: -21, k: 0, w: 10, d: 7, h: 5.6, c: '#7fd4b8', shut: '#2a6f8f', door: 2, vitrine: 'queijo', toldo: ['#ffb52e', 6.4, 3.0], placa: 'QUEIJARIA', placaY: 4.15, placaC: '#23506b' });
    // Oeste
    this.casa({ x: -23, z: -12.6, k: 1, w: 9.4, d: 7, h: 6, c: '#ffd45e', shut: '#3a7fc4', balcao: 1 });
    this.casa({ x: -23, z: -3.6, k: 1, w: 8, d: 7, h: 7.4, c: '#5fb0ea', shut: '#fff0d8', portaC: '#ff7a59', balcao: 2 });
    this.casa({ x: -23, z: 13.2, k: 1, w: 8.8, d: 7, h: 6.4, c: '#b49af0', shut: '#ffcf4a', balcao: 1 });
    // Leste (com bequinho)
    this.casa({ x: 23, z: -12.8, k: -1, w: 9, d: 7, h: 6.6, c: '#ff8468', shut: '#2f6fa8', balcao: 2 });
    this.casa({ x: 23, z: -3.9, k: -1, w: 8, d: 7, h: 5.4, c: '#a5dd72', shut: '#e2574c', toldo: ['#2fa6a0', 4.8, 2.95], placa: 'FLORES', placaY: 4.05, placaC: '#1f6b58' });
    this.casa({ x: 23, z: 14.3, k: -1, w: 6.6, d: 7, h: 5.6, c: '#79c8f0', shut: '#ff7a59' });
    // Sul
    this.casa({ x: -12.4, z: 21, k: 2, w: 13, d: 7, h: 5.8, c: '#ffe08f', shut: '#d6506e', balcao: 1 });
    this.casa({ x: 12.4, z: 21, k: 2, w: 13, d: 7, h: 6.2, c: '#f59ac4', shut: '#3578b8', balcao: 4 });
    for (const [x, z] of [[-24, -21], [24, -21], [-24, 21], [24, 21]]) { this.solid(x - 3.8, x + 3.8, z - 3.4, z + 3.4, 0, 9); this.tree(x - Math.sign(x) * 1.6, z - Math.sign(z) * 1.4, 4.2, 3, '#86cf55', '#2f7d4c', 300); }
  }
  terraco() {
    // terraço da padaria: vasos, varal, caixa d'água
    const B = this.B, y = 5.42; for (const [x, z] of [[-18.5, -23.6], [-9.9, -23.5], [-18.6, -18.4]]) { B.add(G.cyl(.34, .24, .5, 10), { p: [x, y + .25, z], c: '#c4623f' }); this.canopy(x, y + .95, z, .62, '#8fd85a', '#2f8a4c', 60); }
    B.add(G.cyl(.85, .85, 1.3, 16), { p: [-17, y + 1.15, -21.8], c: '#4d9be0', c2: '#2e64ad' }); B.add(G.cyl(.1, .92, .3, 16), { p: [-17, y + 1.95, -21.8], c: '#6cb5f0' }); B.add(G.rbox(1.6, .5, 1.6, .06), { p: [-17, y + .25, -21.8], c: '#d9b09a' }); this.round(-17, -21.8, .9, y, y + 1.95);
    for (const x of [-14.6, -10.4]) B.add(G.cyl(.05, .05, 2, 6), { p: [x, y + 1, -22.8], c: '#8a5540' }); B.add(G.box(4.2, .025, .025), { p: [-12.5, y + 1.9, -22.8], c: '#fff' });
    [['#ff6b6b', .7], ['#ffffff', .9], ['#ffd23f', .6], ['#4ecdc4', .8]].forEach(([c, w], i) => B.add(G.box(w, .85, .03), { p: [-14 + i * 1, y + 1.45, -22.8], c }));
  }
  prefeitura() {
    const B = this.B, z = -21.2, c = '#fff1da', bl = '#3f7fd0'; B.base = new THREE.Matrix4().setPosition(0, .1, z);
    B.add(G.rbox(15.4, 7, 7.4, .1), { p: [0, 3.5, 0], c, c2: '#e0b7a4' }); B.add(G.rbox(15.7, .7, 7.7, .08), { p: [0, .35, 0], c: '#c9a3a0', c2: '#9a7480' }); B.add(G.rbox(16, .4, 8, .12), { p: [0, 7, 0], c: '#fffaf0' }); B.add(G.rbox(15.7, .16, 7.7, .05), { p: [0, 3.6, 0], c: '#ffd36a' });
    for (const x of [-7.4, -4.2, 4.2, 7.4]) { B.add(G.rbox(.5, 7, .3, .06), { p: [x, 3.5, 3.72], c: bl, c2: '#2c5a9c' }); }
    for (const x of [-5.8, 5.8]) for (const y of [1.95, 5.2]) this.janela(x, y, 3.72, '#fffaf0', bl, true, false);
    // pórtico
    B.add(G.rbox(7.2, .55, 2.6, .06), { p: [0, .28, 4.4], c: '#f0d6c0', c2: '#c9a08c' }); for (let i = 0; i < 2; i++) B.add(G.rbox(5.4, .28 - i * .0, .5, .04), { p: [0, .14, 5.9 + i * .0], c: '#f6e2cd' });
    for (const x of [-3, -1.25, 1.25, 3]) { B.add(G.cyl(.23, .28, 3.1, 14), { p: [x, 2.1, 5.2], c: '#fffaf0', c2: '#e3c3b2' }); B.add(G.rbox(.72, .2, .72, .05), { p: [x, .62, 5.2], c: '#ffd36a' }); B.add(G.rbox(.7, .22, .7, .05), { p: [x, 3.7, 5.2], c: '#ffd36a' }); this.round(x, z + 5.2, .26, 0, 3.7, { thin: 1 }); }
    B.add(G.rbox(7.4, .4, 2.5, .08), { p: [0, 4, 4.5], c: '#fffaf0' }); for (let i = 0; i <= 16; i++) B.add(G.cyl(.06, .08, .55, 6), { p: [-3.5 + i * .4375, 4.45, 5.6], c: '#fffaf0' }); B.add(G.rbox(7.4, .14, .22, .05), { p: [0, 4.78, 5.6], c: '#ffd36a' });
    for (const x of [-1.7, 0, 1.7]) this.porta(x, 3.75, '#a14b3b', '#fffaf0'); for (const x of [-2.2, 2.2]) this.janela(x, 5.45, 3.72, '#fffaf0', bl, false, false);
    // frontão e torre do relógio
    B.add(G.rbox(4.6, 3, 4, .1), { p: [0, 8.2, 1.4], c, c2: '#ecc9b4' }); B.add(G.rbox(5, .3, 4.4, .1), { p: [0, 9.7, 1.4], c: '#fffaf0' }); B.add(G.cyl(.95, .95, .2, 24), { p: [0, 8.45, 3.42], r: [PI / 2, 0, 0], c: '#ffd36a' }); B.add(G.cyl(.8, .8, .12, 24), { p: [0, 8.45, 3.5], r: [PI / 2, 0, 0], c: '#fffdf4', glow: 1.0 });
    for (let i = 0; i < 12; i++) B.add(G.box(.05, .13, .04), { p: [Math.sin(i / 12 * TAU) * .66, 8.45 + Math.cos(i / 12 * TAU) * .66, 3.57], r: [0, 0, -i / 12 * TAU], c: '#3a2450' }); B.add(G.box(.07, .5, .04), { p: [.12, 8.62, 3.58], r: [0, 0, -.6], c: '#3a2450' }); B.add(G.box(.05, .62, .04), { p: [-.2, 8.6, 3.59], r: [0, 0, .9], c: '#e0484a' });
    B.add(G.lathe([[2.0, 0], [2.1, .3], [1.9, 1.1], [1.2, 1.9], [.5, 2.4], [.3, 2.8], [.34, 3.1], [0, 3.5]], 24), { p: [0, 9.8, 1.4], c: '#4a8ee0', c2: '#2f62b5' }); B.add(G.sph(.22, 10, 8), { p: [0, 13.3, 1.4], c: '#ffd36a' }); B.add(G.cyl(.03, .03, 1.6, 6), { p: [0, 14, 1.4], c: '#ffd36a' });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { B.add(G.rbox(1.1, .7, 1.1, .08), { p: [s * (4.4 + i * 2.7), 7.4, 3.1], c: '#fffaf0' }); B.add(G.sph(.42, 12, 9), { p: [s * (4.4 + i * 2.7), 8.1, 3.1], c: '#ffd36a' }); }
    B.add(G.box(15, .1, 7), { p: [0, 7.2, 0], c: '#d98b62' });
    B.base = new THREE.Matrix4(); this.signs.push({ t: 'PREFEITURA DE VILA BIGODE', x: 0, y: 4.12, z: z + 5.78, r: 0, w: 6.6, h: .5, plain: '#7a3b2e' });
    this.solid(-7.8, 7.8, z - 3.8, z + 3.8, 0, 7.4); this.solid(-3.6, 3.6, z + 3.7, z + 5.7, 0, .66, { thin: 1 }); this.solid(-2.7, 2.7, z + 5.7, z + 6.15, 0, .38, { thin: 1 }); this.solid(-3.7, 3.7, z + 3.7, z + 5.75, 3.8, 4.3, { oneWay: 1, thin: 1 }); this.solid(-2.4, 2.4, z - .7, z + 3.5, 7, 9.95);
    this.fishSpots.push([0, 5.1, z + 4.7], [-5.5, 8.2, z], [5.5, 8.2, z], [0, 10.6, z + 3.0]); this.palm(-8.6, -16.4, 6.4); this.palm(8.6, -16.4, 6.4); this.relogio = V(0, 8.5, z + 3.6);
  }
  portal() {
    const B = this.B, z = 19; for (const s of [-1, 1]) { B.add(G.rbox(1.5, 5, 1.8, .12), { p: [s * 4.2, 2.5, z], c: '#fff1da', c2: '#d9ab9c' }); B.add(G.rbox(1.9, .35, 2.2, .1), { p: [s * 4.2, 5, z], c: '#ffd36a' }); B.add(G.cone(1.15, 1.5, 4), { p: [s * 4.2, 5.9, z], r: [0, PI / 4, 0], c: '#d9683f' }); B.add(G.sph(.2, 8, 6), { p: [s * 4.2, 6.75, z], c: '#ffd36a' }); this.solid(s * 4.2 - .75, s * 4.2 + .75, z - .9, z + .9, 0, 5.2); this.solid(s * 5.2 - .5, s * 5.2 + .5, z - 1.5, z + 6, 0, 9); }
    const arc = new THREE.TorusGeometry(3.45, .38, 6, 18, PI); arc.scale(1, .55, 1.6); B.add(arc, { p: [0, 4.3, z], c: '#fff1da' }); B.add(G.rbox(5.6, 1.1, .4, .14), { p: [0, 6.5, z], c: '#2f8f9d' }); this.signs.push({ t: 'VILA BIGODE', x: 0, y: 6.6, z: z - .24, r: PI, w: 5, h: .85 });
    // ponte e mar
    B.add(G.rbox(7.4, .3, 6, .05), { p: [0, -.12, 25], c: '#e3bfa3' }); for (const s of [-1, 1]) this.solid(s * 3.5 - .18, s * 3.5 + .18, 22.4, 26.6, 0, 1, { thin: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 1; i++) { B.add(G.rbox(.35, 1, .35, .05), { p: [s * 3.5, .45, 23.5 + i * 2.8], c: '#fff1da' }); B.add(G.rbox(.16, .16, 2.8, .04), { p: [s * 3.5, .85, 24.9 + i * 2.8], c: '#ffd36a' }); }
    const mar = toon({ color: '#2fb6c9' }, { key: 'mar', rim: 0, fColor: `float w=vn(vec3(vW.xz*.35,uTime*.35)),w2=vn(vec3(vW.xz*.9+3.,uTime*.6)); diffuseColor.rgb=mix(vec3(.03,.36,.52),vec3(.12,.66,.68),w); diffuseColor.rgb+=smoothstep(.76,.8,w2)*vec3(.8,.75,.6)*.6;` });
    const g = new THREE.PlaneGeometry(620, 260); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, mar); m.position.set(0, -1.2, 156); this.scene.add(m); this.mar = m; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.add(G.box(26, 1.6, .6), { p: [s * (16.8 + i * 26), -.75, 25.6], c: '#c79a86' });
  }
  rua() {
    const B = this.B;
    for (const [x, z] of [[-6, -10.1], [6, -10.1], [-12.1, 0], [12.1, 0], [-6, 10.1], [6, 10.1], [-18.6, 9.4], [18.6, -8.4]]) {
      B.add(G.cyl(.16, .24, .4, 8), { p: [x, .3, z], c: '#33415e' }); B.add(G.cyl(.06, .08, 3.2, 8), { p: [x, 1.9, z], c: '#3d4d70' }); B.add(G.tor(.16, .035, 6, 12), { p: [x, 2.9, z], c: '#3d4d70' });
      B.add(G.cyl(.24, .15, .5, 6), { p: [x, 3.75, z], c: '#ffe9b5', glow: 2.0 }); B.add(G.cone(.34, .3, 6), { p: [x, 4.14, z], c: '#33415e' }); B.add(G.sph(.06, 6, 5), { p: [x, 4.33, z], c: '#ffd36a' }); B.add(G.cyl(.26, .2, .07, 6), { p: [x, 3.48, z], c: '#33415e' });
      this.lamps.push(V(x, 3.4, z)); this.round(x, z, .14, 0, 3.6, { thin: 1 });
    }
    // bancos
    for (const [x, z, r] of [[-3.6, 8.8, PI], [3.6, 8.8, PI], [-3.6, -8.8, 0], [3.6, -8.8, 0], [-8.4, .9, PI / 2], [8.4, .9, -PI / 2]]) {
      B.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, .12, z); for (let i = 0; i < 3; i++) { B.add(G.rbox(1.9, .08, .16, .03), { p: [0, .5, -.18 + i * .19], c: '#e08a4a' }); if (i < 2) B.add(G.rbox(1.9, .16, .07, .03), { p: [0, .75 + i * .22, -.32 - i * .04], r: [-.12, 0, 0], c: '#e08a4a' }); } for (const s of [-1, 1]) { B.add(G.rbox(.09, .5, .5, .03), { p: [s * .8, .25, 0], c: '#2f7f86' }); B.add(G.rbox(.09, .6, .08, .03), { p: [s * .8, .75, -.36], r: [-.12, 0, 0], c: '#2f7f86' }); } B.base = new THREE.Matrix4();
      const w = Math.abs(Math.sin(r)) > .5; this.solid(x - (w ? .35 : .95), x + (w ? .35 : .95), z - (w ? .95 : .35), z + (w ? .95 : .35), 0, .68, { thin: 1 });
    }
    // barraca de frutas
    B.base = new THREE.Matrix4().setPosition(-16.6, 0, -12.9); B.base = new THREE.Matrix4();
  }
  bandeirinhas() {
    const pts = [[[-6, 4.1, -10.1], [6, 4.1, 10.1]], [[6, 4.1, -10.1], [-6, 4.1, 10.1]], [[-12.1, 4.1, 0], [-19.4, 6, -6]], [[12.1, 4.1, 0], [19.4, 5.4, -6]], [[-6, 4.1, 10.1], [-12, 5.6, 17.4]], [[6, 4.1, 10.1], [12, 6, 17.4]], [[-6, 4.1, -10.1], [-12, 5, -17.4]], [[6, 4.1, -10.1], [12, 5.4, -17.4]], [[-12.1, 4.1, 0], [-6, 4.1, -10.1]], [[12.1, 4.1, 0], [6, 4.1, -10.1]], [[-12.1, 4.1, 0], [-6, 4.1, 10.1]], [[12.1, 4.1, 0], [6, 4.1, 10.1]]];
    const c = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#ff8ad1', '#5fa8ff', '#fff4e0'], g = new Builder(), tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-.17, 0, 0, .17, 0, 0, .17, -.44, 0, 0, -.3, 0, -.17, -.44, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, .4, 1, 0, .4, 1, 0, .4, 1, 0, .4, 1, 0, .4, 1], 3)); tri.setIndex([0, 3, 1, 1, 3, 2, 0, 4, 3]);
    pts.forEach(([a, b], j) => { const A = V(...a), Bv = V(...b), L = A.distanceTo(Bv), n = Math.round(L / .5), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); let pv = null; for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(Bv, t); p.y -= Math.sin(t * PI) * L * .055; if (pv) { const m = pv.clone().add(p).multiplyScalar(.5), d = p.clone().sub(pv); g.add(G.box(1, .02, .02), { p: m.toArray(), r: [0, yaw, Math.atan2(d.y, Math.hypot(d.x, d.z))], ord: 'YZX', s: [d.length(), 1, 1], c: '#6a5570' }); } if (i % 5 === 2) g.add(G.sph(.075, 6, 5), { p: [p.x, p.y - .06, p.z], c: '#fff0c0', glow: 2.2 }); else g.add(tri, { p: p.toArray(), r: [0, yaw, 0], c: c[(i + j) % 6] }); pv = p; } });
    const m = new THREE.Mesh(g.build(), toon({ vertexColors: true, side: THREE.DoubleSide }, { key: 'band', glow: 1, flatN: 1, rim: 0, vBody: 'transformed.z+=sin(uTime*2.+position.x*1.7+position.z)*.07; transformed.x+=cos(uTime*1.6+position.z*1.3)*.05;' })); this.scene.add(m);
  }
  fundo() {
    const F = this.B.fixo = new Builder(), B = this.B, hill = (x, z, rx, ry, rz, c, c2) => B.add(G.sph(1, 22, 14), { p: [x, -2, z], s: [rx, ry, rz], c, c2 });
    const chao = new THREE.PlaneGeometry(700, 330); chao.rotateX(-PI / 2); const cm = new THREE.Mesh(chao, toon({ color: '#7cc65a' }, { key: 'chao', rim: 0, brush: 1 })); cm.position.set(0, -.3, -139.4); this.scene.add(cm);
    const H = [[-150, -150, 62, 40, 46], [-66, -182, 62, 38, 38], [48, -186, 64, 42, 40], [150, -146, 60, 38, 46], [-200, -40, 44, 34, 60], [202, -30, 46, 32, 60], [-196, 60, 42, 22, 40], [198, 66, 42, 24, 40]];
    H.forEach((h, i) => hill(...h, i % 2 ? '#79c465' : '#8ccf62', '#3f9a68')); hill(14, -262, 34, 88, 26, '#8a86c8', '#7fa7c9'); hill(74, -266, 60, 56, 26, '#8f8fd0', '#86b0cc'); hill(-96, -268, 84, 62, 26, '#8a8fcb', '#86b0cc'); hill(-262, 90, 54, 46, 34, '#8a8fcb', '#86b0cc');
    const cc = ['#ffb35c', '#ff7f6e', '#ffe08a', '#7ed0c4', '#8db8f5', '#f59ac4', '#fff1da'];
    for (let i = 0; i < 260; i++) { const h = H[i % 6], a = rnd(TAU), t = rnd(.35, .95), X = Math.cos(a) * t, Z = Math.sin(a) * t, y = Math.sqrt(1 - t * t) * h[3] - 2, x = h[0] + X * h[2], z = h[1] + Z * h[4]; if (Math.abs(x) < 158 && z > -138) continue; const s = rnd(2, 3.4); B.add(G.box(s, s * 1.3, s), { p: [x, y + .3, z], r: [0, rnd(1), 0], c: cc[i % 7], c2: '#b57f80', glow: rnd() > .55 ? .5 : 0 }); B.add(G.cone(s * .85, s * .5, 4), { p: [x, y + .3 + s * .9, z], r: [0, PI / 4, 0], c: TERRA[i % 5] }); }
    for (let i = 0; i < 74; i++) { const s = rnd(2.4, 4.2); let x, z; if (i < 40) { x = -84 + i * 4.3; z = -67 - rnd(6); } else { x = (i % 2 ? 1 : -1) * rnd(80, 86); z = -64 + (i - 40) * 2.5; } const at = z < -60 && x > -44 && x < 66 ? 'neve' : z > -36 ? (x < 0 ? 'fazenda' : 'diversao') : ''; (at ? this.antes(at) : B).add(G.sph(1, 9, 7), { p: [x, s * .8, z], s: [s, s * 1.15, s], c: i % 5 ? '#7cc957' : '#ffc436', c2: i % 5 ? '#2f7d4c' : '#d07a22' }); }
    this.fundoM = new THREE.Mesh(F.build(), mats.world); this.fundoM.receiveShadow = false; this.scene.add(this.fundoM); this.fora = [this.fundoM, cm]; B.fixo = null;
  }
  ceu() {
    this.sky = { top: { value: col('#3f97ec') }, mid: { value: col('#9fd4f7') }, hor: { value: col('#ffe3b8') }, sun: { value: V(0, 1, 0) }, sunC: { value: col('#fff2c8') }, uNight: U.uNight, uTime: U.uTime };
    const m = new THREE.ShaderMaterial({ uniforms: this.sky, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,sun,sunC;uniform float uNight,uTime; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.7,y));float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,6.)*.16+pow(s,90.)*.35)+sunC*smoothstep(.9975,.9982,s)*mix(1.,.8,uNight);
      vec2 g=vec2(atan(v.z,v.x)*26.,v.y*34.);vec2 i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+3.),h(i+9.))-.5;float st=step(.78,r)*smoothstep(.09,.0,length(f-o*.7))*(.6+.4*sin(uTime*2.+r*60.));c+=st*uNight*smoothstep(.06,.3,v.y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
    const s = this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), m); s.renderOrder = -10; this.scene.add(s);
    // nuvens pintadas
    this.cloudMat = new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (x, w, h) => { const b = []; for (let i = 0; i < 26; i++) { const t = i / 25; b.push([70 + t * 372, 165 - Math.sin(t * PI) * (50 + rnd(45)), 26 + Math.sin(t * PI) * rnd(22, 46)]); } for (const [dy, c] of [[10, '#cdb9e6'], [2, '#eadff5'], [-6, '#fff6ea'], [-12, '#ffffff']]) { x.fillStyle = c; for (const [X, Y, R] of b) { x.beginPath(); x.arc(X, Y + dy, R * (1 + dy * .012), 0, TAU); x.fill(); } } x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, 175, 0, 215); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 170, w, 90); }), transparent: true, depthWrite: false, fog: false });
    this.clouds = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd(.4), q = new THREE.Mesh(G.plane(1, .5), this.cloudMat), s2 = rnd(80, 140); q.scale.set(s2, s2, 1); q.position.set(Math.cos(a) * 320, rnd(80, 150), Math.sin(a) * 320); q.lookAt(0, 20, 0); q.renderOrder = -5; this.clouds.add(q); } this.scene.add(this.clouds);
  }
  folhagem() {
    const f = (a, n) => new THREE.Float32BufferAttribute(a, n), geo = L => { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(L.p, 3)); g.setAttribute('normal', f(L.n, 3)); g.setAttribute('color', f(L.c, 3)); if (L.u.length) g.setAttribute('uv', f(L.u, 2)); g.setIndex(L.i); g.computeBoundingSphere(); return g; }, poe = (map, mat, sh, max) => { for (const L of map.values()) { const g = geo(L), m = new THREE.Mesh(g, mat); m.castShadow = sh; m.receiveShadow = true; this.scene.add(m); this.B.list.push({ m, c: g.boundingSphere.center, r: g.boundingSphere.radius, max, terra: L.terra }); } map.clear(); };
    const tex = canvasTex(128, 128, x => { x.clearRect(0, 0, 128, 128); for (let i = 0; i < 15; i++) { const a = rnd(TAU), r = rnd(6, 40), v = 215 + rnd(40) | 0; x.save(); x.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.rotate(a + rnd(-.6, .6)); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(0, 0, 19, 11.5, 0, 0, TAU); x.fill(); x.restore(); } });
    poe(this.leafs, toon({ vertexColors: true, map: tex, alphaTest: .5, side: THREE.DoubleSide }, { key: 'leaf', flatN: 1, rim: .25, fColor: 'float lz=length(vViewPosition); if(lz<5.5&&h21(floor(gl_FragCoord.xy))>smoothstep(2.4,5.5,lz)) discard;', vBody: 'transformed+=vec3(sin(uTime*1.3+position.x*.8+position.z),sin(uTime*2.1+position.x*2.)*.4,cos(uTime*1.1+position.z*.9))*.05*uWind*smoothstep(1.,4.,position.y);' }), true, 80);
    poe(this.grs, toon({ vertexColors: true, side: THREE.DoubleSide }, { key: 'grass', flatN: 1, rim: 0, vBody: 'transformed.x+=sin(uTime*2.+position.x*2.+position.z*1.5)*.06*min(1.,position.y);' }), false, 30);
    // placas pintadas em um atlas só
    const n = Math.ceil(this.signs.length / 2), at = canvasTex(2048, 128 * n, () => {}); const pint = x => { x.clearRect(0, 0, 2048, 128 * n); this.signs.forEach((s, i) => { x.font = '96px Chango, "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const W = 1024, sc = Math.min(1, (W - 40) / x.measureText(s.t).width); x.save(); x.translate(512 + (i % 2) * 1024, (i >> 1) * 128 + 68); const asp = s.w / s.h / 8; x.scale(sc / 1 * Math.min(1, 1 / asp), 1); x.fillStyle = s.plain || '#fff3d6'; x.fillText(s.t, 0, 0, W); x.restore(); }); }; at.redraw(pint); this.repaintSigns = () => at.redraw(pint);
    const sm = toon({ map: at, transparent: true }, { key: 'sign', rim: 0, fEnd: 'outgoingLight+=diffuseColor.rgb*.35*uNight*uLampPow;' }), gr = new Map(); this.signs.forEach((s, i) => { let b = gr.get(s.terra); if (!b) gr.set(s.terra, b = { p: [], n: [], u: [], i: [] }); const k = b.p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const lx = (u - .5) * s.w; b.p.push(s.x + lx * Math.cos(s.r), s.y + (v - .5) * s.h, s.z - lx * Math.sin(s.r)); b.n.push(Math.sin(s.r), .3, Math.cos(s.r)); b.u.push((u + i % 2) / 2, 1 - ((i >> 1) + 1 - v) / n); } b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    for (const [t, b] of gr) { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', f(b.p, 3)); sg.setAttribute('normal', f(b.n, 3)); sg.setAttribute('uv', f(b.u, 2)); sg.setIndex(b.i); const m = new THREE.Mesh(sg, sm); this.scene.add(m); if (t) t.obj.push(m); }
    // luz no chão e halo dos postes
    const gl = canvasTex(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.35, 'rgba(255,180,90,.35)'); r.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
    this.haloMat = new THREE.SpriteMaterial({ map: gl, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }); this.halos = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(this.haloMat); s.scale.setScalar(3); s.visible = false; this.scene.add(s); return s; });
  }
  petalas() { // pétalas de ipê voando pela praça
    const n = 90, g = new THREE.InstancedBufferGeometry(), q = G.plane(.13, .1); g.index = q.index; g.attributes.position = q.attributes.position; const o = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.set([rnd(-18, 18), rnd(6), rnd(-15, 15), rnd(TAU)], i * 4); const k = col(['#ffcf3a', '#ff9cc9', '#d6a5fa'][i % 3]); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('cc', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight }, vertexShader: `attribute vec4 o;attribute vec3 cc;varying vec3 c;uniform float uTime;void main(){c=cc;float t=uTime*.45+o.w;vec3 p=position;float a=uTime*2.+o.w*5.;p=vec3(p.x*cos(a),p.y*cos(a*.7)+p.x*sin(a)*.4,p.x*sin(a)+p.y*sin(a*.7));vec3 w=vec3(o.x+sin(t+o.w)*1.4+t*.9,mod(o.y-uTime*.42,6.),o.z+cos(t*1.3)*1.2);w.x=mod(w.x+18.,36.)-18.;gl_Position=projectionMatrix*viewMatrix*vec4(p+w,1.);}`, fragmentShader: `varying vec3 c;uniform float uNight;void main(){gl_FragColor=vec4(c*mix(1.,.45,uNight),1.);
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; this.scene.add(m);
  }
}
