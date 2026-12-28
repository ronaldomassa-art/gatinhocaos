// Guia do jogador: UMA missão por vez, um alvo por vez, e um rastro de patinhas mostrando o caminho
import * as THREE from './three.js';
import { G, V, clamp, damp, dist2, pick, canvasTex, TAU, PI } from './util.js';
import { U } from './materials.js';
const EXTRAS = ['rato1', 'pombos', 'hid1', 'sinfonia', 'luz2', 'caixa', 'tintas', 'usina'];
const VIA = { usina: [-14.7, -43], caixa: [-41.6, 16.2], reg1: [-10.4, -15.4] };
const FAZ = { enchente: 'Dê patadas até a água jorrar!', ratos: 'Dê patadas na trava da gaiola!', luz: 'Dê patadas para apagar a luz!', fogo: 'Dê patadas nos botões!', casa: 'Entre pela portinha!' };
const TXT = { final: ['aspira', 'O Grande Final', ''], fonte: ['onda', 'Enchente na praça', 'Gire 3 registros, um de cada vez. As patinhas mostram o caminho!'], sinfonia: ['nota', 'Bônus: Sinfonia dos Alarmes', 'Pule em cima de 3 carros parados!'], pombos: ['pombo', 'Bônus: Invasão de Pombos', 'Dê uma patada em um saco de pão!'] };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), S = V();
export class Guia {
  constructor(g) {
    this.g = g; this.atual = null; this.livre = false; this.esp = 1.5; this.t = 0; this.N = 15; this.fonte = { id: 'fonte', tipo: 'enchente', nome: 'Fonte da Praça', x: 0, y: .12, z: 0, cd: 0 }; this.ped = [];
    const tx = canvasTex(128, 128, x => { for (const [c, k] of [['#ffffff', 7], ['#ff2f62', 0]]) { x.fillStyle = c; const e = (a, b, r, s, q = 0) => { x.beginPath(); x.ellipse(a * 2, b * 2, r * 2 + k, s * 2 + k, q, 0, TAU); x.fill(); }; e(32, 41, 14, 11); e(13, 28, 5.5, 7.5, -.4); e(24, 16, 6, 8.5, -.1); e(40, 16, 6, 8.5, .1); e(51, 28, 5.5, 7.5, .4); } });
    this.tr = new THREE.InstancedMesh(new THREE.PlaneGeometry(.86, .86).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, fog: false }), this.N); this.tr.frustumCulled = false; this.tr.renderOrder = 7; this.tr.count = 0; g.scene.add(this.tr);
    this.fx = new THREE.Mesh(G.cyl(.42, .42, 5, 20, true), g.chaos.fxm); this.fx.visible = false; this.fx.renderOrder = 8; g.scene.add(this.fx);
  }
  // ---------- qual é a missão da vez ----------
  get site() { return this.atual?.s; }
  proxima() { const F = this.g.save.feitos, L = this.g.sites.L; if (this.g.hist.pend) return; let id = this.g.hist.id || EXTRAS.find(k => !F[k]) || L.filter(s => !F[s.id]).sort((a, b) => dist2(a, this.g.cat.pos) - dist2(b, this.g.cat.pos))[0]?.id; if (!id) id = pick(['fonte', ...EXTRAS, ...L.map(s => s.id)].filter(k => k !== this.ult)); this.define(id); }
  define(id) {
    const g = this.g, s = g.sites.L.find(q => q.id === id); this.ult = id; this.livre = false; this.atual = { id, s }; if (s) s.cd = 0; g.sites.bonus = null; if (id === 'sinfonia' || id === 'pombos') { g.sites.bonus = { t: id, f: 120 }; g.sites.som = []; if (id === 'pombos' && !g.sites.sac.some(q => q.on)) g.sites.sac.forEach(q => q.t = 0); } if (id === 'fonte' && g.chaos.fase === 'livre') g.chaos.abre();
    const T = g.sites.tipos, t = s ? T[s.tipo] : null, c = TXT[id] || [t[0], t[1], t[2]]; g.ui.cartao(c[0], s ? s.nome : 'Nova missão', id === g.hist.id ? `Missão ${g.hist.n + 1} de 12: ${s && id !== 'casa0' ? s.nome : c[1]}` : c[1], c[2], s ? t[3] : id === 'fonte' ? undefined : '#ff6fa5'); this.t = 0;
  }
  solta() { this.atual = null; this.livre = true; this.g.sites.bonus = null; }
  concluiu(id) { this.g.save.feitos[id] = this.g.save.feitos[id] || 1; if (!this.g.hist.passou(id)) this.g.jornal.nova(id); if (this.atual?.id === id) { this.atual = null; this.esp = 6; } }
  // ---------- o que mostrar agora (uma coisa só) ----------
  calc() {
    const g = this.g, c = g.cat, p = c.pos; if (!g.on || g.cam.cine || c.levado || g.jail.on) return null; if (g.zona === 'cadeia') return g.jail.guia(); if (g.zona === 'casa') return g.casa.guia(); if (c.locked) return null; const f = g.chaos.fase;
    if (f === 'foge') return { txt: c.hidden ? 'Shhh… fique quietinho!' : 'Fuja até o tempo acabar!', n: Math.ceil(Math.max(0, g.chaos.fT)), p: 1 - g.chaos.fT / g.chaos.fD, urg: 1 }; if (f === 'kabum' || f === 'fim') return null;
    if (this.fug > .7) { if (c.hidden) return { txt: 'Shhh… fique quietinho!', urg: 1 }; if (p.y > 3) return { txt: 'Fique aqui no alto até eles desistirem!', urg: 1 }; let b = null, m = 1e9; for (const h of g.city.hides) { if (h.type === 'arbusto' || h.z > 100) continue; let d = dist2(h, p); if (d > 60) continue; for (const n of g.ai.n) if (n.on && n.zona === 'cidade' && n.st === 'caca' && dist2(n.p, h) < 6) d += 14; if (h === this.hx) d -= 5; if (d < m) { m = d; b = h; } } this.hx = b; if (!b) return { txt: 'Fuja! Suba em um telhado!', urg: 1 }; const w = b.type === 'caixa' ? 'na caixa' : 'no bueiro'; return dist2(b, p) < 1.6 ? { txt: 'Aperte ESCONDER agora!', urg: 1, bt: 'esc' } : { txt: `Fuja! Se esconda ${w}!`, alvo: { x: b.x, y: .1, z: b.z }, urg: 1, ic: 'caixa' }; }
    if (!g.save.tuto || !this.atual) return null; const { id, s } = this.atual; if (g.final.on) return g.final.guia(); if (id === 'final') { if (Math.hypot(p.x, p.z - 6) < 8 && c.grounded && !g.hist.pend) { g.final.comeca(); return null; } return { txt: 'Volte para a praça. Tem um barulho estranho lá…', alvo: { x: 0, y: .1, z: 8.6, tipo: 'final' } }; } if (['praia', 'fazenda', 'diversao', 'neve', 'farol'].includes(id)) return g.pass.guia(id);
    if (id === 'fonte') { if (f === 'pato') return p.y > 1.6 && Math.hypot(p.x, p.z) < 2.6 ? { txt: 'Dê uma patada no Patão!', alvo: { x: 0, y: 3.5, z: 0 } } : { txt: 'Suba na fonte!', alvo: { x: 0, y: 3.5, z: 0 } }; const i = g.chaos.reg.findIndex(r => !r.done), r = g.chaos.reg[i], n = g.chaos.reg.filter(q => q.done).length; if (!r) return null; const d = dist2(r, p), perto = d < 2.4 && Math.abs(p.y - r.y) < 1.5; return { txt: perto ? 'Dê 3 patadas para girar!' : ['Vá até o registro da praça', p.y > 2 ? 'O registro está aqui no telhado' : 'Suba pelos caixotes até o telhado', 'Vá até o registro da Prefeitura'][i] + ` (${n + 1} de 3)`, alvo: { ...r, x: r.x, y: r.y, z: r.z, via: i === 1 && p.y < 2 ? VIA.reg1 : null }, p: n / 3 }; }
    if (id === 'sinfonia' || id === 'pombos') { const L = id === 'pombos' ? g.sites.sac.filter(q => q.on) : g.chaos.car.filter(q => !q.mov && q.t <= 0 && !g.sites.som.some(w => w[0] === q)); const q = L.sort((a, b) => dist2(a, p) - dist2(b, p))[0], b = g.sites.bonus; return { txt: id === 'pombos' ? 'Dê uma patada no saco de pão' : `Pule em cima do carro: ${Math.min(3, g.sites.som.length + 1)} de 3`, alvo: q && { x: q.x, y: q.y ?? .8, z: q.z }, n: b && b.f < 30 ? Math.ceil(b.f) : undefined, p: g.sites.som.length / 3, ic: id === 'pombos' ? 'pombo' : 'nota' }; }
    const d = dist2(s, p), alvo = { x: s.x, y: s.y, z: s.z, tipo: s.tipo, via: p.y < s.y - 2 ? VIA[id] : null };
    if (id === 'prefeito') { const E = g.sites; return E.fase === 1 ? { txt: 'Chegue perto e roube o caderno com a patada!', alvo, p: 1 } : E.eu ? { txt: 'Continue atrás dele, agachado…', p: E.ep } : d < 9 ? { txt: g.cat.crouch ? 'Fique atrás dele, sem ele te ver' : 'Aperte ESCONDER para agachar', alvo, bt: g.cat.crouch ? '' : 'esc' } : { txt: 'Encontre o Prefeito', alvo }; }
    if (id === 'tintas' || id === 'feira') { const L = id === 'tintas' ? E2(g.sites.bal) : E2(g.sites.bar), q = L.on.sort((a, b) => dist2(a, p) - dist2(b, p))[0]; return d > 14 ? { txt: 'Vá até: ' + s.nome, alvo } : { txt: id === 'tintas' ? `Derrube os baldes: ${L.off} de 4` : `Derrube as barracas: ${L.off} de 4`, alvo: q && { x: q.x, y: .3, z: q.z, tipo: s.tipo }, p: L.off / 4 }; }
    return d < 2.6 && Math.abs(p.y - s.y) < 1.6 ? { txt: FAZ[s.tipo], alvo } : { txt: s.y > 3 ? (p.y > 3 ? 'Está aqui em cima!' : 'Suba até: ' + s.nome) : 'Vá até: ' + s.nome, alvo };
  }
  update(dt) {
    const g = this.g, c = g.cat; this.t -= dt; this.fug = g.on && g.zona === 'cidade' && g.ai.cacando() ? (this.fug || 0) + dt : Math.max(0, Math.min(this.fug || 0, 1.6) - dt); const b = g.sites.bonus; if (b && g.zona === 'cidade' && (b.f -= dt) < 0) { g.sites.bonus = null; this.atual = null; this.esp = 4; }
    if (g.on && g.zona === 'cidade' && g.save.tuto && !this.atual && !this.livre && !this.fug && !g.jail.on && !c.locked && !g.cam.cine && (g.chaos.fase === 'livre' || g.chaos.fase === 'registros' || g.chaos.fase === 'pato') && g.ui.quieto && (this.esp -= dt) < 0) this.proxima();
    if (this.t <= 0) { this.t = .12; const G1 = this.G = this.calc(); g.alvo = G1?.alvo || null; g.ui.pilula(G1); g.ui.urgente(!!G1?.urg || g.zona !== 'cidade' || g.jail.on); this.caminho(); }
    const a = g.alvo; this.fx.visible = !!a; if (a) this.fx.position.set(a.x, a.y + 2.5, a.z); this.desenha();
  }
  // ---------- rastro de patinhas ----------
  caminho() {
    const g = this.g, a = g.alvo, c = g.cat, nav = g.city.nav; this.ped.length = 0; if (!a || c.pos.y > 2.2 && g.zona === 'cidade') return; const tx = a.via ? a.via[0] : a.x, tz = a.via ? a.via[1] : a.z; if (this.kx === undefined || Math.hypot(this.kx - tx, this.kz - tz) > 1.2 || this.kn !== nav || this.kv !== nav.v) { this.kx = tx; this.kz = tz; this.kn = nav; this.kv = nav.v; this.C = nav.campo(tx, tz); }
    let x = c.pos.x, z = c.pos.z, ox = x, oz = z; const pts = [[x, z]]; for (let i = 0; i < 34; i++) { const d = Math.hypot(tx - x, tz - z); if (d < 1.3) break; const s = nav.desce(this.C, x, z); if (!s) break; if (s.d <= 1 && d < 3) { x += (tx - x) / d; z += (tz - z) / d; } else { x = s.x; z = s.z; } pts.push([x, z]); } for (let k = 0; k < 2; k++) for (let i = 1; i < pts.length - 1; i++) { pts[i] = [(pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4]; } this.ped = pts;
  }
  desenha() {
    const g = this.g, L = this.ped; let n = 0; if (L.length > 2) { const and = (g.time * 1.4) % 1.5; let falta = 1.3 + and, k = 0; for (let i = 1; i < L.length && n < this.N; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], d = Math.hypot(bx - ax, bz - az); let u = falta; while (u < d && n < this.N) { const t = u / d, a = Math.atan2(bx - ax, bz - az), s = (k++ % 2 ? .16 : -.16), x = ax + (bx - ax) * t + Math.cos(a) * s, z = az + (bz - az) * t - Math.sin(a) * s; E.set(0, a + PI, 0); Q.setFromEuler(E); const f = Math.min(1, n * .8 + and * .6, (this.N - n) / 4); M4.compose(P.set(x, g.city.groundAt(x, z, g.cat.pos.y + .6, 0) + .05 + g.chaos.aguaEm(x, z), z), Q, S.setScalar(Math.max(.01, f))); this.tr.setMatrixAt(n++, M4); u += 1.5; } falta = u - d; } } this.tr.count = n; if (n) this.tr.instanceMatrix.needsUpdate = true;
  }
  // câmera mostra rapidinho onde fica uma coisa
  mostra(a, txt, ang = 0, dur = 2.6, lon = 6) { const g = this.g, c = g.cat; c.locked = true; g.ui.legenda(txt, dur); g.cam.scene(dur, (t, P0, L) => { P0.set(a.x + Math.sin(ang) * lon, a.y + 3.4 - t * .6, a.z + Math.cos(ang) * lon); L.set(a.x, a.y + .5, a.z); }, () => { c.locked = false; }); }
}
const E2 = L => ({ on: L.filter(q => q.on), off: L.filter(q => !q.on).length });
