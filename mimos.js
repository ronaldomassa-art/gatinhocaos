// Presentes surpresa: de tempos em tempos aparece uma caixa brilhante perto do gato, com um poder divertido
import * as THREE from './three.js';
import { G, Builder, V, damp, dist2, rr, pick, TAU, PI } from './util.js';
import { mats } from './materials.js';
import { CONF } from './particles.js';
const PODER = {
  gigante: ['GATO GIGANTE!', '🦁', 14], ima: ['ÍMÃ DE PEIXINHOS!', '🧲', 18], chuva: ['CHUVA DE PEIXINHOS!', '🐟', 5], mola: ['SUPERPULO!', '🐸', 18], turbo: ['TURBO ARCO-ÍRIS!', '🌈', 14], festa: ['HORA DA FESTA!', '🪩', 10]
};
export class Mimos {
  constructor(g) {
    this.g = g; g.mimos = this; this.t = 22; this.on = false; this.saco = []; this.p = V(); for (const k in PODER) this[k] = 0;
    const b = new Builder().add(G.rbox(.9, .7, .9, .08), { p: [0, .35, 0], c: '#ff4f86', c2: '#d42f6a' }).add(G.rbox(1, .22, 1, .06), { p: [0, .78, 0], c: '#ff7aa6' }).add(G.box(.2, .74, .94), { p: [0, .36, 0], c: '#ffd23f' }).add(G.box(.94, .74, .2), { p: [0, .36, 0], c: '#ffd23f' }).add(G.box(.2, .24, 1.03), { p: [0, .78, 0], c: '#ffd23f' }).add(G.box(1.03, .24, .2), { p: [0, .78, 0], c: '#ffd23f' }); for (const s of [-1, 1]) b.add(G.tor(.19, .06, 8, 18), { p: [s * .2, 1.04, 0], r: [0, 0, s * .5], c: '#ffd23f' }); b.add(G.sph(.1, 10, 8), { p: [0, .96, 0], c: '#ffb01f' });
    this.m = new THREE.Mesh(b.build(), mats.prop); this.m.castShadow = true; this.m.visible = false; g.mundo.add(this.m);
    this.luz = new THREE.Mesh(new THREE.CylinderGeometry(.75, .55, 7, 20, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){float a=(1.-h)*(1.-h)*.5;gl_FragColor=vec4(vec3(1.,.82,.3)*a,a);}' })); this.luz.visible = false; this.luz.renderOrder = 8; g.mundo.add(this.luz);
  }
  para() { for (const k in PODER) this[k] = 0; this.some(); this.t = Math.max(this.t, 15); this.g.ui.mimo(''); }
  some() { this.on = false; this.m.visible = this.luz.visible = false; }
  livre() { const g = this.g; return g.on && g.zona === 'cidade' && !g.jail.on && !g.final.on && !g.cam.cine && !g.hist.pend && g.chaos.fase !== 'foge' && !g.cat.locked && g.save.tuto; }
  poe() { const g = this.g, s = g.city.freeSpot(g.cat.pos, 8, 17); if (!s) { this.t = 1; return; } this.on = true; this.v = 45; this.p.set(s.x, g.city.floor(s.x, s.z), s.z); this.m.position.copy(this.p); this.luz.position.copy(this.p); this.m.visible = this.luz.visible = true; this.m.scale.setScalar(.01); g.audio.sfx('plim'); g.fx.confetti(this.p.clone().setY(this.p.y + 1), 24); g.ui.recado('Um presente apareceu!', 2.6); }
  abre() {
    const g = this.g, c = g.cat; if (!this.saco.length) this.saco = Object.keys(PODER).sort(() => Math.random() - .5); let k = this.saco.pop(); if (k === 'gigante' && c.pos.y > 1.5) { this.saco.unshift(k); k = this.saco.pop(); } const [t, em, d] = PODER[k]; this.some(); this.t = rr(45, 65); this[k] = d; this.d = d; this.k = k; g.save.mimos = (g.save.mimos || 0) + 1; if (g.save.mimos >= 10) g.ui.conquista('mimado'); const p = c.pos.clone().setY(c.pos.y + 1.2);
    g.audio.sfx('fanfarra'); g.fx.burst('conf', p, 110, { c: CONF, vel: 6, up: 8, g: 9, size: .28, life: 2.6 }); g.fx.burst('ring', p, 3, { c: '#ffe27a', vel: 0, up: 0, spread: .02, size: .5, grow: 12, life: .7, rot: 0 }); g.cam.shake = .35; g.rumble?.(.2); g.ui.grito(t, 1); g.ui.mimo(em, 1); if (k === 'chuva') g.chaos.peixesBonus(p, 15); if (k === 'festa') { g.audio.sfx('sinfonia'); g.ai.n.forEach(n => { if (n.on && n.zona === 'cidade' && dist2(n.p, c.pos) < 30) { n.st = 'livre'; n.al = 0; n.reage = d; n.rm = pick(['scare', 'rage']); n.emote('nota', d); } }); } if (k === 'gigante') { g.audio.meow(.55, 1); }
  }
  update(dt) {
    const g = this.g, c = g.cat, T = g.time; if (this.on) { this.v -= dt; this.m.scale.setScalar(damp(this.m.scale.x, 1 + Math.sin(T * 5) * .05, 9, dt)); this.m.position.y = this.p.y + .12 + Math.abs(Math.sin(T * 3)) * .22; this.m.rotation.y += dt * 1.6; if (Math.random() < dt * 9) g.fx.emit('spark', { x: this.p.x + rr(-.7, .7), y: this.p.y + rr(.3, 1.6), z: this.p.z + rr(-.7, .7) }, { c: ['#ffd23f', '#fff4c2'], size: .24, life: .8, up: 1, vel: .3 }); if (dist2(this.p, c.pos) < 1.25 && Math.abs(c.pos.y - this.p.y) < 1.4 && !c.locked && !c.oculto) this.abre(); else if (this.v < 0 || dist2(this.p, c.pos) > 60 || g.final.on || g.jail.on) { this.some(); this.t = 18; } } else if (this.livre() && !this.ativo && (this.t -= dt) <= 0) this.poe();
    if (this.k) { const r = this[this.k] = Math.max(0, this[this.k] - dt); g.ui.mimo(PODER[this.k][1], r / this.d); if (!r) { if (this.k === 'gigante') g.audio.sfx('pop'); this.k = null; g.ui.mimo(''); } }
    if (this.turbo > 0 && c.speed > 4) for (let i = 0; i < 3; i++) g.fx.emit('spark', { x: c.pos.x + rr(-.2, .2), y: c.pos.y + .2 + i * .18, z: c.pos.z + rr(-.2, .2) }, { c: ['#ff5a6e', '#ffd23f', '#5fd0ff'][i], size: .34, life: .9, vel: .1, up: .1, drag: 0 }); if (this.gigante > 0 && c.grounded && c.speed > 3 && Math.random() < dt * 5) { g.cam.shake = Math.max(g.cam.shake, .16); g.fx.poof(c.pos, 5); }
    if (this.festa > 0 && Math.random() < dt * 14) g.fx.emit(pick(['note', 'conf']), { x: c.pos.x + rr(-8, 8), y: c.pos.y + rr(2, 5), z: c.pos.z + rr(-8, 8) }, { c: CONF, vel: 1, up: .4, g: 1, size: .34, life: 2 }); if (this.chuva > 0 && Math.random() < dt * 30) g.fx.emit('spark', { x: c.pos.x + rr(-4, 4), y: c.pos.y + 6, z: c.pos.z + rr(-4, 4) }, { c: '#ffb21f', vel: .4, up: -3, g: 8, size: .4, life: 1.1 });
  }
  get ativo() { return !!this.k; }
}
