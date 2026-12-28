// Recompensa do Prefeito (só cresce) e calor da perseguição (zera a cada missão e sobe aos poucos)
import * as THREE from './three.js';
import { canvasTex, damp, G, PI, Builder } from './util.js';
import { toon, mats } from './materials.js';
export const dinheiro = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
export class Bounty {
  constructor(g) { this.g = g; this.v = 100; this.show = 100; this.calor = 0; this.tm = 0; this.qt = 9; this.nivel = 0; this.pt = 0; this.tex = canvasTex(256, 340, () => {}); this.cartazes(); this.img = null; }
  // quanto a vila está atrás do gato: depende do caos recente, do tempo desde a última missão e do ponto da história
  get humor() { const v = this.calor, d = this.g.hist?.dif || 0, teto = Math.min(d < 2 ? 1 : d < 5 ? 2 : d < 8 ? 3 : 4, 1 + Math.floor(this.tm / 45)); return Math.min(teto, v < 260 ? 0 : v < 800 ? 1 : v < 1700 ? 2 : v < 3000 ? 3 : 4); }
  esfria() { this.calor = 0; this.tm = 0; this.muda(); }
  muda() { const h = this.humor; if (h === this.nivel) return; const sobe = h > this.nivel; this.nivel = h; this.g.ui.humor(h); this.g.ai.nivel(); if (sobe) this.g.audio.sfx('hum'); }
  add(n, big, quiet) { this.v += n; this.calor = Math.min(4200, this.calor + Math.min(n, 110) * .8); this.qt = 0; if (big) this.g.audio.sfx('dinheiro'); this.muda(); if (!quiet) this.g.ui.pulsa('rec'); }
  fala(t) { this.g.ui.baixa('fala', t); }
  zera() { this.v = 100; this.esfria(); }
  update(dt) { const g = this.g; if (g.on && g.zona === 'cidade') { this.tm += dt; this.qt += dt; if (this.qt > 5) this.calor = Math.max(0, this.calor - dt * (g.cat.oculto ? 60 : g.ai.cacando() ? 0 : 22)); this.muda(); } this.show = damp(this.show, this.v, 5, dt); if (Math.abs(this.show - this.v) < 1) this.show = this.v; this.g.ui.recompensa(dinheiro(this.show)); this.pt -= dt; if (this.pt < 0 && this.last !== Math.round(this.show / 10)) { this.pt = .5; this.last = Math.round(this.show / 10); this.pinta(); } }
  pinta() {
    const nome = this.g.nome; this.tex.redraw((x, w, h) => { const f = 'Chango, "Baloo 2", sans-serif'; x.fillStyle = '#ffe9bf'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a4a2e'; x.lineWidth = 8; x.strokeRect(9, 9, w - 18, h - 18); x.textAlign = 'center'; x.fillStyle = '#c42f3f'; x.font = `32px ${f}`; x.fillText('PROCURADO', w / 2, 50, w - 36); x.fillStyle = '#ffb347'; x.fillRect(38, 64, 180, 160); if (this.img) x.drawImage(this.img, 38, 64, 180, 160); x.lineWidth = 4; x.strokeRect(38, 64, 180, 160); x.fillStyle = '#4a2430'; x.font = `30px ${f}`; x.fillText(nome, w / 2, 262, w - 40); x.fillStyle = '#1c8a5a'; x.font = `36px ${f}`; x.fillText(dinheiro(this.show), w / 2, 308, w - 36); });
  }
  cartazes() {
    const m = toon({ map: this.tex, side: THREE.DoubleSide }, { key: 'cartaz', rim: 0, fEnd: 'outgoingLight+=diffuseColor.rgb*.3*uNight*uLampPow;' }), add = (x, y, z, r, s) => { const q = new THREE.Mesh(G.plane(.75, 1), m); q.position.set(x, y, z); q.rotation.y = r; q.scale.setScalar(s); this.g.mundo.add(q); }; add(-6, 1.7, -9.92, 0, 1); add(6, 1.7, 9.92, PI, 1); add(12.28, 1.7, 0, PI / 2, 1); add(-6, 1.7, 10.28, 0, 1); add(18.45, 1.7, -8.25, -PI / 4, 1); for (const [x, z] of [[-28.9, -9], [28.9, -9], [-35.2, -2], [35.2, 1.4], [-64.9, 9.4], [64.9, 9], [-6, -33.4], [26, -33.4], [-46, -33.4], [47, -33.4]]) add(x, 1.7, z + .17, 0, 1);
    // telão da praça
    const b = new Builder(); b.add(G.rbox(2.7, 3.5, .22, .1), { p: [0, 2.7, 0], c: '#6a3b9c', c2: '#432466' }); for (const s of [-1, 1]) b.add(G.cyl(.1, .13, 1.1, 10), { p: [s * .95, .5, 0], c: '#ffd23f' }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.add(G.sph(.07, 7, 5), { p: [s * 1.28, 1.15 + i * .39, .1], c: '#fff0c0', glow: 2.1 }); b.add(G.rbox(2.9, .35, .3, .12), { p: [0, 4.5, 0], c: '#ffd23f' }); const q = new THREE.Mesh(b.build(), mats.prop); q.castShadow = true; q.position.set(-9.4, .12, -10.3); q.rotation.y = .35; this.g.mundo.add(q); this.g.city.solid(-10.6, -8.2, -10.7, -9.9, 0, 4.6, { thin: 1 }); add(-9.4 + Math.sin(.35) * .13, 2.82, -10.3 + Math.cos(.35) * .13, .35, 3.1);
  }
}
