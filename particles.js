// Partículas fofas: corações, brilhos, poeira, gotas, confete, notas, pétalas
import * as THREE from './three.js';
import { V, col, TAU, rr, canvasTex, pick } from './util.js';
const T = { heart: 0, spark: 1, puff: 2, drop: 3, conf: 4, note: 5, ring: 6, bolt: 7 };
export const CONF = ['#ff5a5f', '#ffd23f', '#2ec4b6', '#ff8ad1', '#5fa8ff', '#ffffff'];
export class Fx {
  constructor(scene, n = 520) {
    this.n = n; this.p = Array.from({ length: n }, () => ({ l: 0 })); this.k = 0; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.d = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('cc', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('d', new THREE.BufferAttribute(this.d, 3));
    const S = 128, tex = canvasTex(S * 8, S, x => { x.fillStyle = '#fff'; const at = i => { x.setTransform(1, 0, 0, 1, i * S + S / 2, S / 2); x.beginPath(); };
      at(0); x.moveTo(0, 42); x.bezierCurveTo(-70, -6, -36, -58, 0, -22); x.bezierCurveTo(36, -58, 70, -6, 0, 42); x.fill(); at(1); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? 11 : 56; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); at(2); x.arc(0, 0, 44, 0, TAU); x.fill(); x.beginPath(); x.arc(-28, 14, 28, 0, TAU); x.fill(); x.beginPath(); x.arc(28, 12, 30, 0, TAU); x.fill();
      at(3); x.moveTo(0, -52); x.quadraticCurveTo(38, 4, 30, 24); x.arc(0, 20, 31, .1, Math.PI - .1); x.quadraticCurveTo(-38, 4, 0, -52); x.fill(); at(4); x.rect(-24, -38, 48, 76); x.fill(); at(5); x.ellipse(-14, 30, 20, 15, -.3, 0, TAU); x.fill(); x.fillRect(0, -44, 9, 76); x.beginPath(); x.moveTo(0, -46); x.quadraticCurveTo(40, -36, 34, 4); x.quadraticCurveTo(26, -16, 4, -16); x.fill(); at(6); x.lineWidth = 10; x.strokeStyle = '#fff'; x.arc(0, 0, 48, 0, TAU); x.stroke(); at(7); x.moveTo(10, -56); x.lineTo(-30, 8); x.lineTo(-2, 8); x.lineTo(-12, 56); x.lineTo(32, -10); x.lineTo(2, -10); x.fill(); });
    this.m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, h: { value: 400 } }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 cc;attribute vec3 d;varying vec4 c;varying vec2 r;uniform float h;void main(){c=cc;r=d.yz;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(256.,d.x*h*projectionMatrix[1][1]*.5/max(.1,-v.z));}', fragmentShader: `uniform sampler2D t;varying vec4 c;varying vec2 r;void main(){vec2 p=gl_PointCoord-.5;float s=sin(r.x),k=cos(r.x);p=vec2(p.x*k-p.y*s,p.x*s+p.y*k);if(abs(p.x)>.5||abs(p.y)>.5)discard;p+=.5;float a=texture2D(t,vec2((p.x+r.y)/8.,1.-p.y)).a;if(a*c.a<.02)discard;gl_FragColor=vec4(c.rgb,a*c.a);
    #include <colorspace_fragment>
    }` });
    this.pts = new THREE.Points(g, this.m); this.pts.frustumCulled = false; this.pts.renderOrder = 20; scene.add(this.pts);
  }
  emit(type, p, o = {}) {
    const q = this.p[this.k = (this.k + 1) % this.n], s = o.spread ?? .2, v = o.vel ?? 1; q.t = T[type]; q.x = p.x + rr(-s, s); q.y = p.y + rr(-s, s) * (o.sy ?? 1); q.z = p.z + rr(-s, s); const a = rr(0, TAU), e = rr(.3, 1) * v; q.vx = Math.cos(a) * e + (o.vx || 0); q.vz = Math.sin(a) * e + (o.vz || 0); q.vy = (o.up ?? 1) * rr(.6, 1.2); q.g = o.g ?? 0; q.L = q.l = (o.life ?? 1) * rr(.7, 1.2); q.s = (o.size ?? .2) * rr(.7, 1.25); q.gr = o.grow ?? 0; q.r = o.rot === 0 ? 0 : rr(0, TAU) * (type === 'heart' || type === 'note' ? .1 : 1); q.w = o.rot === 0 ? 0 : rr(-4, 4); q.dr = o.drag ?? 1; q.a = o.a ?? 1; q.c = col(Array.isArray(o.c) ? pick(o.c) : o.c || '#fff'); q.fl = o.floor ?? -9; return q;
  }
  burst(type, p, n, o) { for (let i = 0; i < n; i++) this.emit(type, p, o); }
  poof(p, n = 10, c = '#fff3df') { this.burst('puff', p, n, { c, vel: 2.2, up: 1, size: .34, life: .55, grow: .7, drag: 3, a: .85 }); }
  splash(p, n = 12, s = 1) { this.burst('drop', p, n, { c: ['#dff8ff', '#8fe3f5', '#ffffff'], vel: 2.2 * s, up: 3.6 * s, g: 11, size: .16 * s, life: .7, rot: 0 }); }
  confetti(p, n = 60) { this.burst('conf', p, n, { c: CONF, vel: 4.5, up: 7, g: 7, size: .17, life: 2.2, drag: 1.2 }); }
  update(dt, h) {
    this.m.uniforms.h.value = h; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.l <= 0) { this.d[i * 3] = 0; this.c[i * 4 + 3] = 0; this.pos[i * 3 + 1] = -50; continue; } q.l -= dt; const e = Math.exp(-q.dr * dt); q.vx *= e; q.vz *= e; q.vy = q.vy * (q.g ? 1 : e) - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.fl) { q.y = q.fl; q.vy *= -.3; } q.r += q.w * dt; q.s += q.gr * dt; const f = Math.min(1, q.l / q.L * 2.5), u = Math.min(1, (q.L - q.l) * 12); this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z; this.c[i * 4] = q.c.r; this.c[i * 4 + 1] = q.c.g; this.c[i * 4 + 2] = q.c.b; this.c[i * 4 + 3] = f * q.a; this.d[i * 3] = q.s * u * (q.t === 4 ? .6 + .4 * Math.abs(Math.sin(q.r * 2)) : 1); this.d[i * 3 + 1] = q.r; this.d[i * 3 + 2] = q.t; }
    this.g.attributes.position.needsUpdate = this.g.attributes.cc.needsUpdate = this.g.attributes.d.needsUpdate = true;
  }
}
