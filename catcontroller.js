// Movimento do gato: corrida, pulo duplo, escalada, esconderijos, Rapidez e Carinha Fofa
import { V, clamp, lerp, damp, dampAng, angDiff, dist2 } from './util.js';
import { CatModel } from './cat.js';
export const FOFA = { dur: 20, cd: 34, alcance: 11 };
const GRAV = 25, R = .42, H = .8, STEP = .45;
export class CatController {
  constructor(g, cfg) { this.g = g; this.m = new CatModel(cfg); g.scene.add(this.m.root); this.pos = V(0, .12, 7.6); this.v = V(); this.yaw = 0; this.speed = 0; this.grounded = true; this.stam = 1; this.fofaCd = 0; this.fofaT = 0; this.coy = 0; this.buf = 0; this.jumps = 0; this.scr = .4; this.inv = 0; this.hidden = null; this.crouch = false; this.locked = true; this.pose = {}; this.face = 0; this.trail = 0; this.step = 0; this.airT = 0; this.sprintDist = 0; this.last = V(0, .12, 7.6); }
  get wet() { return this.g.chaos.aguaEm(this.pos.x, this.pos.z) > this.pos.y + .1; }
  unhide(pop = true) { const h = this.hidden; if (!h) return; this.hidden = null; this.oculto = false; this.inv = Math.max(this.inv, 1); if (h.type === 'caixa' || h.type === 'bueiro') { this.v.y = 6.5; this.grounded = false; this.jumps = 1; if (pop) this.g.fx.poof(this.pos, 8); this.g.audio.sfx('pop'); } this.m.root.visible = true; }
  tryHide() {
    const g = this.g; if (this.hidden) { if (this.hidden.type === 'bueiro' && this.hidden.link && !this.busy) return g.chaos.viajar(this); return this.unhide(); }
    let best = null, bd = 1e9; for (const h of g.city.hides) { const d = dist2(this.pos, h); if (d < Math.max(h.r, 1.5) && d < bd && Math.abs(this.pos.y - (h.y ?? .1)) < 1.3) { bd = d; best = h; } }
    if (best && best.type !== 'arbusto') { this.hidden = best; this.crouch = false; this.sprinting = false; this.v.set(0, 0, 0); this.hideT = 0; this.seen = g.ai.anySees(7.5); g.fx.poof(best, 8); g.audio.sfx('pop'); g.ui.conquista(best.type === 'caixa' ? 'caixa' : 'bueiro'); return; }
    this.crouch = !this.crouch; this.sprinting = false; g.audio.sfx('tic');
  }
  fofa() {
    const g = this.g; if (this.fofaCd > 0 || this.hidden) { g.audio.sfx('nope'); return; } this.fofaCd = FOFA.cd; this.fofaT = 1.5; this.sprinting = this.crouch = false; this.v.set(0, 0, 0); const n = g.ai.charm(this.pos, FOFA.alcance, FOFA.dur, g.cam.yaw); g.ui.flashFofa(this.g.save.cfg.nome, n); g.audio.sfx('fofa'); g.audio.meow(1.35, .7); g.rumble(.25);
    const y = g.cam.yaw; this.yaw = this.m.root.rotation.y = y; const p0 = this.pos.clone(); g.fx.burst('heart', { x: p0.x, y: p0.y + 1, z: p0.z }, 26, { c: ['#ff4f7a', '#ff8fb5', '#ffd1e0'], vel: 3, up: 2.4, size: .34, life: 1.6 }); g.fx.burst('ring', { x: p0.x, y: p0.y + .6, z: p0.z }, 3, { c: '#ffd1e6', vel: 0, up: 0, spread: .02, size: .5, grow: 13, life: .7, rot: 0 });
    g.cam.scene(1.55, (t, p, l) => { const a = y + lerp(-.2, .25, t), d = lerp(2.5, 2.05, t) * (g.cam.port ? 1.35 : 1); p.set(p0.x + Math.sin(a) * d, p0.y + .95, p0.z + Math.cos(a) * d); l.set(p0.x, p0.y + .86, p0.z); });
    if (n) g.pontos(20 * n, n > 1 ? `${n} hipnotizados!` : 'Que fofura!', this.pos); if (n >= 3) g.ui.conquista('hipnose');
  }
  update(dt, inp, cy) {
    this.oculto = !!this.hidden && !this.busy || this.crouch && this.g.zona === 'cidade' && this.g.city.hides.some(h => h.type === 'arbusto' && dist2(h, this.pos) < h.r + .3); if (this.levado) { this.speed = 0; this.visual(dt); return; }
    const g = this.g, c = g.city, P = this.pos; this.inv = Math.max(0, this.inv - dt); const cdMul = 1; this.fofaCd = Math.max(0, this.fofaCd - dt * cdMul); this.fofaT = Math.max(0, this.fofaT - dt);
    const mv = this.locked || this.fofaT > .15 ? { x: 0, y: 0, l: 0 } : inp.move();
    if (!this.locked && this.fofaT <= .15) {
      if (inp.take('esconder')) this.tryHide(); if (inp.take('fofa')) this.fofa(); if (inp.take('patada')) { if (this.hidden) this.unhide(); else { this.m.swipe = 1; g.chaos.patada(this); } }
      if (inp.take('pular')) { if (this.hidden) this.unhide(); else this.buf = .14; } if (inp.take('rapidez')) { if (this.sprinting) this.sprinting = false; else if (this.stam > .12) { this.sprinting = true; this.crouch = false; g.audio.sfx('vum'); g.fx.poof(P, 12); } else g.audio.sfx('nope'); }
      if (inp.sprintHold && this.stam > .1 && mv.l && !this.exaust) { if (!this.sprinting) { g.audio.sfx('vum'); g.fx.poof(P, 8); } this.sprinting = true; this.crouch = false; this.held = true; } else if (this.held && !inp.sprintHold) { this.held = false; this.sprinting = false; }
    }
    if (this.hidden) { this.hideT += dt; const h = this.hidden; P.x = damp(P.x, h.x, 14, dt); P.z = damp(P.z, h.z, 14, dt); this.speed = 0; if (mv.l > .75 && this.hideT > .55 && !this.busy) this.unhide(); this.visual(dt); return; }
    if (g.mimos?.turbo > 0) this.stam = 1; if (this.sprinting) { this.stam -= dt * (mv.l ? .24 : .05); if (this.stam <= 0) { this.stam = 0; this.sprinting = false; this.exaust = 1; } if (!mv.l) { this.stopT = (this.stopT || 0) + dt; if (this.stopT > .5) this.sprinting = false; } else this.stopT = 0; } else { this.stam = Math.min(1, this.stam + dt * .34); if (this.stam > .3) this.exaust = 0; }
    const top = (this.crouch ? 2.9 : this.sprinting ? 12.2 : 6.5) * (this.wet && this.grounded ? .8 : 1), sx = Math.sin(cy), cx = Math.cos(cy), dx = cx * mv.x - sx * mv.y, dz = -sx * mv.x - cx * mv.y, k = this.grounded ? (mv.l ? 11 : 13) : 5.5;
    const liso = this.grounded && g.zona === 'cidade' && g.pass.gelo(P), ks = liso ? 1.3 : k; this.v.x = damp(this.v.x, dx * top, ks, dt); this.v.z = damp(this.v.z, dz * top, ks, dt); const py = this.yaw; if (mv.l) this.yaw = dampAng(this.yaw, Math.atan2(dx, dz), this.sprinting ? 9 : 13, dt); this.turn = angDiff(py, this.yaw) / Math.max(dt, .001);
    // pulo, pulo duplo
    this.buf -= dt; this.coy = this.grounded ? .13 : this.coy - dt; if (this.buf > 0) { if (this.coy > 0) { this.v.y = (this.sprinting ? 10.6 : 10.2) * (g.mimos?.mola > 0 ? 1.55 : 1); this.jumps = 1; this.jump(); } else if (this.jumps < 2) { this.v.y = 9.2; this.jumps = 2; this.jump(); g.fx.burst('ring', P, 1, { c: '#fff', vel: 0, up: 0, spread: 0, size: .4, grow: 3, life: .3, rot: 0 }); } }
    if (!this.grounded) this.v.y -= GRAV * dt * (this.v.y < 0 ? 1.12 : 1); this.v.y = Math.max(this.v.y, this.plana > 0 ? -3 : -20); if (this.plana > 0) this.plana = this.grounded ? 0 : this.plana - dt;
    const n = Math.max(1, Math.ceil(Math.hypot(this.v.x, this.v.z) * dt / .2)); let hit = null;
    for (let i = 0; i < n; i++) { P.x += this.v.x * dt / n; P.z += this.v.z * dt / n; hit = c.push(P, R, H, STEP) || hit; }
    const NV = c.nav; P.x = clamp(P.x, NV.x0 + .5, NV.x0 + NV.w - 1.5); P.z = clamp(P.z, NV.z0 + .5, NV.z0 + NV.h - 1.5); P.y += this.v.y * dt; this.climb = false;
    if (hit) { const into = -(dx * hit.nx + dz * hit.nz), vn = this.v.x * hit.nx + this.v.z * hit.nz; if (vn < 0) { this.v.x -= vn * hit.nx; this.v.z -= vn * hit.nz; }
      if (!this.grounded && into > .3 && !hit.s.thin && this.scr > 0 && hit.top - P.y < 3.4 && !hit.s.liso) { this.scr -= dt; this.v.y = Math.max(this.v.y, 6); this.climb = true; if (Math.random() < .4) g.fx.emit('puff', P, { size: .16, life: .3, c: '#fff' }); } else if (!this.grounded && into > .3 && hit.top - P.y < 1.0 && this.v.y > -6) { this.v.y = Math.max(this.v.y, 5.5); this.climb = true; } }
    // chão
    const gr = c.groundAt(P.x, P.z, P.y + (this.grounded ? STEP : .3) + (this.v.y < 0 ? -this.v.y * dt : 0), .1), was = this.grounded;
    if (this.v.y <= .01 && P.y <= gr + (was ? .42 : .02)) { if (!was) this.land(gr); P.y = was ? damp(P.y, gr, 26, dt) : gr; if (P.y < gr) P.y = Math.max(P.y, gr - .12); this.v.y = 0; this.grounded = true; this.jumps = 0; this.scr = .42; this.airT = 0; } else { if (was && this.v.y <= 0) { this.v.y = 0; } this.grounded = false; this.airT += dt; }
    if (P.y < -4) { P.copy(this.last); this.v.set(0, 0, 0); } else if (this.grounded && Math.random() < .02) this.last.copy(P);
    this.speed = Math.hypot(this.v.x, this.v.z);
    if (this.sprinting && this.speed > 8) { this.sprintDist += this.speed * dt; this.trail -= dt; if (this.trail < 0) { this.trail = .035; g.fx.emit('puff', { x: P.x - this.v.x * .04, y: P.y + .15, z: P.z - this.v.z * .04 }, { c: ['#fff6e2', '#ffe9b8'], size: .28, life: .5, grow: .5, up: .5, a: .8 }); if (Math.random() < .5) g.fx.emit('spark', { x: P.x, y: P.y + .5, z: P.z }, { c: ['#ffe45c', '#7ff0ff'], size: .2, life: .5, up: .2, spread: .35 }); } }
    if (this.grounded && this.speed > 1) { this.step -= dt * this.speed; if (this.step < 0) { this.step = 1.5; if (this.wet) { g.fx.splash({ x: P.x, y: g.chaos.aguaEm(P.x, P.z), z: P.z }, 4, .7); g.audio.sfx('agua', .35); } else g.audio.sfx('passo', this.crouch ? .05 : .16); g.sites?.passo(this); } }
    this.visual(dt);
  }
  // quando o guarda ou o furgão carrega o gato, o desenho acompanha no MESMO quadro (senão ele treme e atravessa a grade)
  prende() { const r = this.m.root; r.visible = !this.engolido; r.position.copy(this.pos); r.rotation.y = this.yaw; }
  jump() { this.buf = 0; this.coy = 0; this.grounded = false; this.crouch = false; this.g.audio.sfx('pulo'); this.m.squash = .5; this.g.fx.poof(this.pos, 4); }
  land(y) { const f = this.airT; this.m.squash = 1; if (f > .35) { this.g.fx.poof({ x: this.pos.x, y: y + .05, z: this.pos.z }, 6); this.g.audio.sfx('cai'); } this.g.chaos.pousou(this, y, f); this.g.barulho?.(f > .5 ? .07 : .02); if (y > 4.8 && this.g.zona === 'cidade') this.g.ui.conquista('telhado'); }
  visual(dt) {
    const m = this.m, P = this.pos, h = this.hidden, inbox = h && h.type !== 'arbusto'; m.root.position.copy(P); m.root.rotation.y = dampAng(m.root.rotation.y, this.yaw, 18, dt); if (h?.type === 'bueiro') { m.root.position.y -= .62 + (this.busy ? 1 : 0); } if (h?.type === 'caixa') m.root.position.y -= .12 - Math.max(0, Math.sin(this.hideT * 2.2)) * .16;
    m.root.visible = !this.engolido; const tam = damp(m.root.scale.x, this.g.mimos?.gigante > 0 ? 2.3 : 1, 7, dt); m.root.scale.setScalar(Math.abs(tam - 1) < .004 ? 1 : tam);
    m.update(dt, { speed: this.speed, air: !this.grounded && !h, vy: this.v.y, crouch: this.crouch || inbox, sprint: this.sprinting && this.speed > 7, cute: this.fofaT > 0, turn: this.turn || 0, climb: this.climb, ...this.pose });
  }
}
