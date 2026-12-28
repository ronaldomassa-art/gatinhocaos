// A história: 12 missões em ordem, cada uma abre um pedaço do mundo e deixa tudo um pouco mais difícil
import { V, lerp, smooth, dist2 } from './util.js';
import { TERRAS, terra } from './terras.js';
export const HIST = [['fonte', 'flores'], ['casa0', 'parque'], ['prefeito', 'centro'], ['fogo2', 'feira'], ['feira', 'comercio'], ['rato2', 'praia'], ['praia', 'fazenda'], ['fazenda', 'diversao'], ['diversao', 'neve'], ['neve', 'farol'], ['farol', null], ['final', null]];
export class Historia {
  constructor(g) { this.g = g; g.hist = this; this.pend = null; this.carrega(); }
  get n() { return this.g.save.hist || 0; }
  get id() { return HIST[this.n]?.[0]; }
  // 0 no começo, 11 na última; cada volta extra no jogo soma mais
  get dif() { return Math.min(11, this.n) + (this.g.save.ng || 0) * 5; }
  // ajuste fino: quem é pego várias vezes ganha folga, quem passa voando ganha um pouco mais de desafio
  get aj() { const s = this.g.save; return 1 - Math.min(.18, (s.cap || 0) * .06) + Math.min(.06, (s.seq || 0) * .015); }
  carrega() { const g = this.g, n = this.n; TERRAS.forEach(t => g.city.abre(t.id, HIST.slice(0, n).some(h => h[1] === t.id))); g.navs?.cidade.refaz(); }
  passou(id) {
    const g = this.g; if (id !== this.id || this.pend) return false; const s = g.save; s.hist = this.n + 1; s.cap ||= 0; this.pend = { id, abre: HIST[s.hist - 1][1], t: id === 'fonte' ? .9 : 2.6, tempo: Math.round(g.time - (this.t0 || 0)), cap: s.cap }; s.seq = s.cap ? 0 : (s.seq || 0) + 1; const est = s.cap === 0 ? 3 : s.cap === 1 ? 2 : 1; this.pend.est = est; (s.est ||= {})[id] = Math.max(est, s.est[id] || 0); s.cap = 0; g.jornal.nova(id); g.persist(); if (id !== 'fonte' && id !== 'final') { g.cat.inv = Math.max(g.cat.inv, 6); } if (id !== 'final') g.ai.calma(); if (id !== 'fonte') { g.cat.pose = { happy: 1 }; g.after(2.4, () => { if (!g.cat.levado) g.cat.pose = {}; }); } return true;
  }
  update(dt) {
    const g = this.g, P = this.pend, c = g.cat; if (!P || g.paus || (P.t -= dt) > 0) return; if (P.id !== 'fonte' && (g.zona !== 'cidade' || g.jail.on || g.cam.cine || c.locked || !c.grounded && P.t > -3)) return; this.pend = null; if (P.id === 'final') return;
    g.ui.fim(P, () => { if (P.id === 'fonte') g.chaos.recomeca(); g.guia.livre = false; if (P.abre) this.revela(P.abre); else { g.guia.esp = 1; this.respira(); } });
  }
  // missão nova começa em paz: ninguém procurando o gato, e a confusão cresce aos poucos
  respira() { const g = this.g; g.ai.calma(45); g.graca = Math.max(g.graca || 0, g.time + 9); }
  // câmera voa até as nuvens, elas somem e o lugar novo aparece
  revela(id) {
    const g = this.g, c = g.cat, t = terra(id), [x0, z0, x1, z1] = t.seg[0], a = V((x0 + x1) / 2, 2, (z0 + z1) / 2), [fx, fz, ang] = t.foco, D = Math.hypot(fx - a.x, fz - a.z) || 1, dx = (fx - a.x) / D, dz = (fz - a.z) / D; let foi = 0; c.unhide(false); c.locked = true; c.v.set(0, 0, 0); c.speed = 0; g.foco = V(a.x, 0, a.z); g.atm.tl = -1; g.visT = 0; g.ui.missaoOff(true); g.audio.mode = 'festa';
    g.cam.scene(6.4, (k, P, L) => {
      if (k > .2 && !foi) { foi = 1; g.audio.sfx('fanfarra'); g.audio.sfx('pop'); g.cam.shake = .5; for (const [x, y, z] of t.L) if (Math.random() < .5) g.fx.emit('puff', { x, y, z }, { c: ['#ffffff', '#e6defa'], vel: 4, up: 2.4, size: 1.3, life: 1.1, grow: 1, drag: 2, a: .9 }); g.fx.confetti(V(a.x, 4, a.z), 90); g.city.abre(id); g.navs.cidade.refaz(); g.foco.set(fx, 0, fz); g.atm.tl = -1; g.ui.mapaBase(); g.ui.grito('NOVO LUGAR: ' + t.nome.toUpperCase(), 1); }
      const q = smooth(.24, .8, k), s = Math.sin(ang + (k - .5) * .5), w = Math.cos(ang + (k - .5) * .5), T = t.tam; P.set(lerp(a.x - dx * 13, fx + s * T, q), lerp(5.5, T * .52, q), lerp(a.z - dz * 13, fz + w * T, q)); L.set(lerp(a.x, fx, q), lerp(2, .5, q), lerp(a.z, fz, q));
    }, () => { c.locked = false; g.foco = null; g.atm.tl = -1; g.visT = 0; g.ui.missaoOff(false); g.audio.mode = 'calma'; g.guia.esp = .6; this.t0 = g.time; this.respira(); });
  }
  // só do lado de fora da vila a recompensa zera
  fora(p) { const on = id => terra(id).on; return p.z > 21 && p.z < 26 && Math.abs(p.x) < 4.4 && !on('praia') || p.x < -72.4 && !on('fazenda') || p.x > 72.4 && !on('diversao') || Math.abs(p.x) > 152 && Math.abs(p.z - 4.6) < 4; }
  recomeca() { const s = this.g.save; s.ng = (s.ng || 0) + 1; s.hist = 0; s.feitos = {}; this.g.sites.ft = s.feitos; this.pend = null; this.carrega(); this.g.ui.mapaBase(); this.g.persist(); }
}
