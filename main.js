// Maestro: monta os sistemas, guarda o progresso e roda o laço do jogo
import * as THREE from './three.js';
import { V, clamp, damp, lerp, G, Builder, TAU, PI, dist2 } from './util.js';
import { U, mats } from './materials.js';
import { City } from './city.js';
import { Atmosphere } from './sky.js';
import { PADRAO } from './cat.js';
import { CatController } from './catcontroller.js';
import { CameraRig } from './camera.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Fx } from './particles.js';
import { Chaos } from './chaos.js';
import { Bounty } from './bounty.js';
import { Jail } from './jail.js';
import { AI } from './ai.js';
import { UI } from './ui.js';
import { Trafego } from './trafego.js';
import { Sites } from './sites.js';
import { Casa } from './casa.js';
import { Guia } from './guia.js';
import { tela } from './tela.js';
import { Nav } from './city.js';
import { ZONAS } from './districts.js';
import { Historia, HIST } from './historia.js';
import { Passeios } from './passeios.js';
import { Final } from './final.js';
import { Jornal } from './jornal.js';
import { Mimos } from './mimos.js';
import { escolheJogo, grava } from './salvos.js';
const $ = s => document.querySelector(s);
const load = s => ({ peixes: 0, nivel: 1, conq: [], tem: [], mudo: false, tuto: 0, hist: 0, ng: 0, seg: 0, ...s, cfg: { ...PADRAO, ...(s?.cfg || {}) } });
const espera = () => new Promise(r => setTimeout(r, 0));
class Game {
  constructor() { this.audio = new Sound(); }
  async boot(jogo, slot) {
    const pr = (v, t) => { $('#cbar').style.transform = `scaleX(${v})`; $('#ctx').textContent = t; return espera(); }; this.save = load(jogo); this.slot = slot; this.time = 0; this.on = false; this.slow = 1; this.slowT = 0; this.tasks = []; this.cb = { n: 0, m: 1, t: 0 }; self.claude?.hot?.snapshot?.(() => ({ save: this.save, slot }));
    const R = this.r = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; this.dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.75 : 2);
    this.scene = new THREE.Scene(); await pr(.25, 'Pintando as casinhas…'); this.mundo = new THREE.Group(); this.scene.add(this.mundo); this.zona = 'cidade'; this.vis = []; this.city = new City(this.mundo); this.atm = new Atmosphere(this.scene, this.city); this.atm.t = .05; await pr(.5, 'Escovando o gatinho…'); this.audio.on = !this.save.mudo; if (this.audio.master) this.audio.mute(this.save.mudo); this.inp = new Input($('#toque-area'), $('#joy')); this.cam = new CameraRig(this.city); this.fx = new Fx(this.scene);
    this.ui = new UI(this); this.cat = new CatController(this, this.save.cfg); await pr(.7, 'Enchendo a fonte…'); this.chaos = new Chaos(this); this.bounty = new Bounty(this); await pr(.78, 'Acordando o Prefeito…'); this.ai = new AI(this); this.traf = new Trafego(this); await pr(.86, 'Escondendo os ratinhos…'); new Jornal(this); new Historia(this); new Sites(this); await pr(.9, 'Montando a praia e o parque…'); new Passeios(this); new Final(this); new Mimos(this); await pr(.95, 'Trancando a cadeia…'); this.jail = new Jail(this); this.jail.guardas(); this.casa = new Casa(this); this.casa.donos(); this.guia = new Guia(this); this.navs = { cidade: new Nav(this.city, -162, -136, 324, 250), cadeia: this.jail.S.nav, casa: this.casa.S.nav }; this.city.setNav(this.navs.cidade); this.ui.mapaBase(); this.puff();
    for (const [id, n] of [['#bPulo', 'pular'], ['#bPat', 'patada'], ['#bFofa', 'fofa'], ['#bRap', 'rapidez'], ['#bEsc', 'esconder']]) this.inp.button($(id), n);
    tela.ouvir = () => this.size(); tela.mede(); document.fonts?.load('40px Chango').then(() => { this.city.repaintSigns(); this.bounty.last = null; }).catch(() => {}); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.persist(); this.audio.x?.suspend?.(); if (this.on && !this.paus) this.ui.pausa(true); } else this.audio.x?.resume?.(); });
    this.criador(); this.step(.016); await pr(1, 'Miau!'); this.render(); $('#carrega').classList.add('fora'); if (!self.__teste && this.save.tuto) this.jogar(); this.last = performance.now(); if (!self.__teste) requestAnimationFrame(t => this.loop(t)); this.pronto = true;
  }
  ver(m, x, z, r = 46) { const o = { m, x, z, r }; this.vis.push(o); return o; }
  barulho(v) { this.interior?.barulho?.(v); }
  // troca de ambiente: cidade, cadeia ou casa
  entra(z, x, y, zz, yaw, cy) {
    const c = this.cat, d = z !== 'cidade'; this.zona = z; this.troca = this.time + 2.5; this.interior = z === 'cadeia' ? this.jail : z === 'casa' ? this.casa : null; this.city.setNav(this.navs[z]); this.mundo.visible = !d; this.jail.S.grp.visible = z === 'cadeia'; this.casa.S.grp.visible = z === 'casa'; this.atm.dentro = d; this.atm.tl = -1; this.atm.setShadow(d ? 15 : 23); this.ai.limpa(); if (!d) { this.jail.am.forEach(a => { if (!a.solto) a.m.g.visible = false; }); this.atm.alarme = 0; } if (z === 'casa') this.jail.am.forEach(a => a.m.g.visible = false);
    for (const n of this.ai.n) { const v = n.on && n.zona === z; n.m.g.visible = v; n.em.visible = false; if (n.cone) n.cone.visible = v; } c.pos.set(x, y, zz); c.v.set(0, 0, 0); c.yaw = c.m.root.rotation.y = yaw; c.last.copy(c.pos); c.grounded = true; this.cam.yaw = cy; this.cam.pitch = d ? .8 : .37; this.cam.sobe = 0; this.cam.tgt.set(x, y + 1, zz); this.cam.cur = 3; this.ai.ft = 0; this.fr = 0; this.visT = 0; document.body.classList.toggle('dentro', d); if (z !== 'cadeia') this.ui.cadeado(false); document.body.classList.toggle('presa', z === 'cadeia'); this.alvo = null; this.guia.t = 0; this.guia.fug = 0;
  }
  get nome() { return this.save.cfg.nome; }
  size() { const w = tela.w, h = tela.h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.resize(w, h); this.offCria(); }
  offCria() { const p = this.cam.port; this.cam.off = this.cria ? (p ? { x: 0, y: .2 } : { x: .2, y: 0 }) : { x: 0, y: 0 }; }
  puff() { const b = new Builder().add(G.lathe([[0, 0], [.62, .02], [.74, .12], [.74, .24], [.64, .34], [.3, .37], [0, .33]], 30), { c: '#ff6b8f', c2: '#c93a6e' }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.add(G.sph(.05, 7, 5), { p: [Math.cos(a) * .75, .18, Math.sin(a) * .75], c: '#ffd23f' }); } this.pf = new THREE.Mesh(b.build(), mats.prop); this.pf.castShadow = this.pf.receiveShadow = true; this.scene.add(this.pf); }
  // ---------- criador ----------
  criador(volta) {
    const c = this.cat; this.on = this.inp.on = false; this.cria = true; this.volta = volta; c.unhide?.(false); c.locked = true; c.v.set(0, 0, 0); c.sprinting = c.crouch = false; c.speed = 0; c.grounded = true; c.inv = 0; this.ai.limpa(); this.atm.tl = -1; if (volta) { this.ant = { p: c.pos.clone(), yaw: c.yaw, cy: this.cam.yaw }; this.dono = this.ai.n.map(n => n.st); } c.pos.set(0, .45, 8.3); this.pf.position.set(0, .12, 8.3); this.pf.visible = true; this.cy = 0.25; this.vy = 0; c.yaw = .25; c.m.root.rotation.y = .25; c.pose = {}; this.offCria(); this.ui.criador(this.save.cfg, true, volta); this.atm.setShadow(9);
    this.cam.scene(1e9, (t, P, L) => { const d = this.cam.port ? 5.6 : 3.35; P.set(Math.sin(this.time * .25) * .18, 1.35, 8.3 + d); L.set(0, this.cam.port ? 1.12 : .98, 8.3); }); this.cam.cine.hold = true; this.cam.cineFov = this.cam.port ? 24 : 14;
  }
  reage() { this.audio.sfx('pop'); this.audio.meow(1 + Math.random() * .4, .32); this.cat.m.meow = .45; this.cat.m.squash = 1; this.cat.pose = { happy: 1 }; clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.cria) this.cat.pose = {}; }, 650); this.fx.burst('spark', V(0, 1.1, 8.3), 14, { c: ['#ffe45c', '#ff9dc4', '#9fe8ff'], spread: .7, vel: 1.2, up: 1, size: .22, life: .8 }); }
  jogar() {
    const c = this.cat; this.retrato(); this.cria = false; this.on = this.inp.on = true; this.persist(); this.ui.criador(this.save.cfg, false); this.offCria(); this.cam.cine = null; this.cam.cineFov = 0; this.audio.sfx('plim'); this.audio.meow(1.15, .5); this.fx.confetti(V(0, 1, 8.3), 40); this.fx.poof(V(0, .3, 8.3), 14); this.pf.visible = false; this.atm.setShadow(23); this.bounty.last = null; c.pose = {}; c.locked = false; this.inp.clear(); this.atm.tl = -1;
    this.cam.yaw = 0; this.cam.pitch = .3; this.cam.cur = 2.6; this.cam.tgt.set(0, 1.2, 8.3); c.yaw = PI; c.v.set(0, 7.5, 0); c.grounded = false; c.inv = 2; this.graca = this.time + 7; if (this.volta && this.ant) { c.pos.copy(this.ant.p); c.yaw = this.ant.yaw; this.cam.yaw = this.ant.cy; this.cam.tgt.copy(c.pos); } if (!this.volta) this.after(1.2, () => this.bounty.fala(`Bom dia, Vila Bigode! Cuidado com um tal de ${this.nome}…`));
  }
  retrato() { try { const c = this.cat, k = new THREE.PerspectiveCamera(27, tela.w / tela.h, .1, 300), y = c.m.root.rotation.y, p = c.pos; for (let i = 0; i < 12; i++) c.m.update(.05, {}); c.m.eyeU.forEach(u => u.lid.value = 0); const f = tela.w < tela.h ? 4.7 : 2.15; k.position.set(p.x + Math.sin(y + .3) * f, p.y + 1.02, p.z + Math.cos(y + .3) * f); k.lookAt(p.x + Math.sin(y) * .25, p.y + .86, p.z + Math.cos(y) * .25); this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, k); const S = this.r.domElement, q = document.createElement('canvas'); q.width = 270; q.height = 240; const s = Math.min(S.width / 270, S.height / 240) * .98; q.getContext('2d').drawImage(S, (S.width - 270 * s) / 2, (S.height - 240 * s) / 2, 270 * s, 240 * s, 0, 0, 270, 240); this.foto = q.toDataURL('image/jpeg', .85); { const k = document.createElement('canvas'); k.width = 150; k.height = 133; k.getContext('2d').drawImage(q, 0, 0, 150, 133); this.save.foto = k.toDataURL('image/jpeg', .72); } this.bounty.img = q; } catch (e) { console.warn(e); } }
  // ---------- recompensas ----------
  pontos(n, txt, p) { const c = this.cb; c.n++; c.t = 1; const m = Math.min(8, 1 + Math.floor(c.n / 2)); if (m !== c.m) this.audio.sfx('combo', m); c.m = m; this.ui.combo(c.n, m); this.ui.solta('+' + n * m, p || this.cat.pos, m > 3 ? 'top' : ''); this.bounty.add(n * m * .5); this.cat.fofaCd = Math.max(0, this.cat.fofaCd - 1.5); if (m > 2) this.cam.shake = Math.max(this.cam.shake, .15); }
  peixes(n) { this.save.peixes += n; this.ui.peixe(); this.persist(); }
  persist() { this.save.data = Date.now(); this.save.nome = this.save.cfg.nome; grava(this.slot, this.save); this.pT = 25; }
  after(s, f) { this.tasks.push({ t: s, f }); }
  rumble(s) { try { navigator.vibrate?.(s * 160); } catch {} }
  limites() { const c = this.cat; if (this.zona !== 'cidade' || this.final.on || !this.hist.fora(c.pos) || this.lim || c.levado) return; this.lim = true; c.locked = true; c.v.set(0, 0, 0); this.audio.sfx('escorrega'); this.ui.grito('SAIU DOS LIMITES!'); this.ui.cortina(() => { this.bounty.zera(); c.pos.set(0, 5, 12.5); c.v.set(0, 0, 0); c.grounded = false; c.yaw = PI; this.cam.yaw = 0; this.cam.tgt.set(0, 2, 12.5); this.atm.tl = -1; c.locked = false; c.inv = 2.5; this.lim = false; this.ui.conquista('turista'); this.bounty.fala('Ele foi embora? Ufa! Recompensa zerada… Ei, ESPERA AÍ!'); }); }
  // ---------- laço ----------
  step(dt0) {
    if (this.paus) return; if (this.slowT > 0) { this.slowT -= dt0; if (this.slowT <= 0) this.slow = 1; } const dt = dt0 * (this.slowT > 0 ? this.slow : 1), c = this.cat; this.time += dt; for (let i = this.tasks.length - 1; i >= 0; i--) { const t = this.tasks[i]; t.t -= dt; if (t.t <= 0) { this.tasks.splice(i, 1); t.f(); } }
    if (this.inp.take('pausa') && this.on) this.ui.pausa(true);
    if (this.cria) { const [dx] = this.inp.look(dt); this.vy = damp(this.vy, dx ? dx * .6 : 0, 6, dt); this.cy += this.vy * dt + dx * .011; c.yaw = this.cy; c.m.root.rotation.y = this.cy; c.m.root.position.copy(c.pos); c.m.look.x = Math.sin(this.time * .6) * .3; c.m.update(dt, { sit: 1, ...c.pose }); } else { c.m.look.x = 0; c.update(dt, this.inp, this.cam.yaw); this.limites(); if (c.sprintDist > 300) this.ui.conquista('skate'); }
    if ((this.visT = (this.visT || 0) - dt0) < 0) { this.visT = .4; const p = this.foco || c.pos; for (const o of this.vis) o.m.visible = !o.off && Math.hypot(o.x - p.x, o.z - p.z) < o.r * this.city.B.k; if (this.on && this.zona === 'cidade') this.bairro(); }
    if (this.zona === 'cidade') { this.chaos.update(dt); this.traf.update(dt); this.sites.update(dt); this.pass.update(dt); this.final.update(dt); this.mimos.update(dt); } this.hist.update(dt); if (this.on) { this.save.seg += dt0; if ((this.pT = (this.pT || 25) - dt0) < 0) this.persist(); } this.casa.update(dt); this.guia.update(dt); this.ai.update(this.fxFreeze(dt)); this.jail.update(dt); if (c.levado) c.prende(); this.bounty.update(dt); this.fx.update(dt, this.r.domElement.height); this.cam.update(dt0, c, this.inp, { dentro: this.zona !== 'cidade', perigo: this.guia.fug > .5 || this.chaos.fase === 'foge' }); this.atm.update(dt, this.foco || c.pos, !this.on); if (this.cb.t > 0) { this.cb.t -= dt / 4.2; this.ui.comboT(this.cb.t); if (this.cb.t <= 0) { this.cb.n = 0; this.cb.m = 1; } } this.ui.update(dt);
    if (this.on && this.chaos.fase !== 'foge' && this.chaos.fase !== 'fim' && this.chaos.fase !== 'kabum' && !this.final.on && !this.foco) this.audio.mode = this.mimos.festa > 0 ? 'festa' : this.zona !== 'cidade' && !this.ai.cacando() ? 'espia' : this.ai.cacando() ? 'corre' : c.crouch || c.hidden ? 'espia' : 'calma'; this.audio.tick();
  }
  bairro() { const p = this.cat.pos, z = ZONAS.find(([n, a, b, d, e]) => p.x >= a && p.x < b && p.z >= d && p.z < e); if (!z || z[0] === this.bai) return; const v = this.save.vis ||= []; if (this.bai || !v.length) this.ui.bairro(z[0]); this.bai = z[0]; if (!v.includes(z[0])) { v.push(z[0]); this.persist(); if (v.length === ZONAS.length) this.ui.conquista('explora'); } }
  fxFreeze(dt) { return this.cat.fofaT > .1 ? dt * .25 : dt; }
  render() { this.fr = (this.fr | 0) + 1; this.r.shadowMap.needsUpdate = !!this.cam.cine || this.cat.levado || this.fr % 2 === 0 || this.fr < 4; this.r.render(this.scene, this.cam.cam); }
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); const raw = (t - this.last) / 1000; this.last = t; if (raw <= 0) return; let d = Math.min(raw, .1); while (d > 0) { const s = Math.min(d, .034); this.step(s); d -= s; } 
    // qualidade automática: muda ANTES de desenhar (mudar depois apaga a tela por um quadro) e nunca no meio de uma cena
    const quieto = this.cam.cine || this.cat.levado || this.jail.on || this.paus || this.troca > this.time; if (quieto) this.ac = this.an = 0; else if (raw < .25) { this.ac = (this.ac || 0) + raw; this.an = (this.an || 0) + 1; if (this.an >= 60) { const m = this.ac / this.an; this.ac = this.an = 0; const lo = Math.min(1, devicePixelRatio || 1) * .8; if (m > .0235 && this.dpr > lo) { this.dpr = Math.max(lo, this.dpr * .82); this.leve = this.dpr < 1.2; this.size(); this.troca = this.time + 2; } else if (m > .028 && this.city.B.k > .6) this.city.B.k -= .12; } }
    this.render();
  }
}
const g = window.__jogo = new Game();
const go = async d => { try { const e = await escolheJogo(d, g.audio); await g.boot(e.save, e.slot); } catch (e) { console.error(e); $('#carrega').classList.remove('fora'); $('#ctx').textContent = 'Não deu para abrir o 3D neste aparelho. Tente pelo Chrome ou Safari atualizado.'; } };
self.claude?.hot?.ready ? self.claude.hot.ready(go) : go(self.claude?.hot?.data);
