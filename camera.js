// Câmera atrás do gato: arraste livre, acompanha sozinha, não atravessa parede, cenas curtas
import * as THREE from './three.js';
import { V, clamp, lerp, damp, dampAng, angDiff, smooth } from './util.js';
import { tela } from './tela.js';
export class CameraRig {
  constructor(city) { this.city = city; this.cam = new THREE.PerspectiveCamera(56, 1, .1, 900); this.yaw = 0; this.pitch = .3; this.dist = 5.4; this.cur = 5.4; this.tgt = V(0, 1, 7.6); this.shake = 0; this.fov = 56; this.cine = null; this.mix = 0; this.pos = V(); this.look = V(); this.cp = V(); this.cl = V(); this.zoom = 1; this.off = { x: 0, y: 0 }; }
  resize(w, h) { this.port = h > w; this.cam.aspect = w / h; this.base = this.port ? 70 : 56; this.cam.updateProjectionMatrix(); }
  // f(t 0..1, pos, look) define a cena
  scene(dur, f, end) { this.cine = { t: 0, dur, f, end }; this.mix0 = this.mix; }
  update(dt, cat, inp, o = {}) {
    const [dx, dy] = inp.look(dt); if (!this.cine) { this.yaw -= dx * .0062; this.pitch = clamp(this.pitch + dy * .0046, -.12, 1.15); }
    if (inp.zoom) { this.zoom = clamp(this.zoom + inp.zoom * .08, .7, 1.5); inp.zoom = 0; }
    // acompanha sozinha: quanto mais o gato vira de lado, mais ela gira; voltando para a câmera, ela espera
    const solta = (performance.now() - inp.drag) / 1000, livre = inp.cid === null ? smooth(.45, 1.3, solta) : 0, d = angDiff(this.yaw, cat.yaw + Math.PI), sp = Math.min(1, cat.speed / 6.5);
    if (!this.cine && cat.speed > 1) { const q = Math.sin(d) * (Math.abs(d) < 1 ? 1 : .85); this.gy = damp(this.gy || 0, q * (cat.sprinting ? 2.4 : 1.7) * sp * livre, 7, dt); } else this.gy = damp(this.gy || 0, 0, 9, dt); if (!this.cine) this.yaw += this.gy * dt;
    if (livre > .5 && cat.speed > 1 && !this.cine) this.pitch = damp(this.pitch, o.dentro ? .8 : cat.pos.y > 3 ? .5 : .37, .9, dt);
    // olha um pouco à frente do gato
    const T = this.tgt, A = this.adi ||= V(), fr = o.dentro ? .12 : .2; const vx = cat.v.x * fr, vz = cat.v.z * fr, par = [.7, 1.4].some(k => this.city.blocked(cat.pos.x + vx * k + Math.sign(vx) * .3, cat.pos.y + 1, cat.pos.z + vz * k + Math.sign(vz) * .3, true)); A.x = damp(A.x, par ? 0 : vx * livre, par ? 14 : 2.6, dt); A.z = damp(A.z, par ? 0 : vz * livre, par ? 14 : 2.6, dt); T.x = damp(T.x, cat.pos.x + A.x, 13, dt); T.z = damp(T.z, cat.pos.z + A.z, 13, dt); T.y = damp(T.y, cat.pos.y + 1.05, cat.grounded ? 8 : 4, dt); if (Math.hypot(T.x - cat.pos.x, T.z - cat.pos.z) > 5) T.set(cat.pos.x, cat.pos.y + 1, cat.pos.z);
    this.zo = damp(this.zo || 0, (cat.sprinting ? .9 : 0) + (o.perigo ? 1 : 0) - (cat.crouch ? 1.1 : 0), 2.2, dt);
    const want = (o.dentro ? (this.port ? 6 : 5.6) : this.port ? 7.6 : 6.6) * this.zoom + this.zo;
    // se há parede no caminho, tenta primeiro subir e só depois aproximar
    const mede = (yaw, pit) => { const cp = Math.cos(pit), x = Math.sin(yaw) * cp, y = Math.sin(pit), z = Math.cos(yaw) * cp; for (let q = .5; q <= want + .3; q += .35) { const u = Math.min(1, q / 2), X = cat.pos.x + (T.x - cat.pos.x) * u + x * q, Y = T.y + y * q, Z = cat.pos.z + (T.z - cat.pos.z) * u + z * q; if (this.city.blocked(X, Y, Z, true) || Y < this.city.floor(X, Z) + .15) return Math.max(1, q - .55); } return want; };
    let free = mede(this.yaw, this.pitch), alto = 0; if (free < want * .75) for (const e of [.3, .6, .85]) { const p = Math.min(1.25, this.pitch + e), f = mede(this.yaw, p); if (f > free + .8) { free = f; alto = p - this.pitch; if (f > want * .8) break; } }
    this.sobe = damp(this.sobe || 0, alto, alto > (this.sobe || 0) ? 6 : 1.8, dt); const pit = this.pitch + this.sobe; free = mede(this.yaw, pit); if (this.gy && Math.abs(this.gy) > .3) free = Math.min(free, mede(this.yaw + Math.sign(this.gy) * .22, pit) + 1.2);
    // encurralada numa parede: escorrega para o lado mais aberto
    let des = 0; if (free < want * .5 && livre > .5 && !this.cine) { const a = Math.max(mede(this.yaw + .5, pit), mede(this.yaw + 1, pit)), b = Math.max(mede(this.yaw - .5, pit), mede(this.yaw - 1, pit)); if (Math.max(a, b) > free + .8) des = Math.abs(a - b) < .5 && this.des ? Math.sign(this.des) : a > b ? 1 : -1; } this.des = damp(this.des || 0, des, 5, dt); if (!this.cine) this.yaw += this.des * 1.7 * dt;
    const cp = Math.cos(pit), dir = V(Math.sin(this.yaw) * cp, Math.sin(pit), Math.cos(this.yaw) * cp); this.cur = free < this.cur ? damp(this.cur, free, 16, dt) : damp(this.cur, free, 4, dt); this.pos.copy(T).addScaledVector(dir, this.cur); this.pos.y = Math.max(this.pos.y, this.city.floor(this.pos.x, this.pos.z) + .25); this.look.copy(T); this.look.y += .2;
    let m = 0; if (this.cine) { const c = this.cine; c.t += dt; const t = Math.min(1, c.t / c.dur); c.f(t, this.cp, this.cl); m = c.hold ? 1 : smooth(0, .18, t) * (1 - smooth(.84, 1, t)); if (c.in0) m = 1 - smooth(.7, 1, t); if (c.t >= c.dur && !c.hold) { this.cine = null; c.end?.(); if (this.cine) m = 1; } } this.mix = m;
    const p = this.cam.position, l = V().copy(this.look); p.copy(this.pos); if (m > 0) { p.lerp(this.cp, m); l.lerp(this.cl, m); }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * this.shake * .4; p.x += (Math.random() - .5) * s; p.y += (Math.random() - .5) * s; p.z += (Math.random() - .5) * s; }
    this.cam.lookAt(l); this.fov = damp(this.fov, this.base + (cat.sprinting && cat.speed > 7 ? 11 : 0) - (m > .5 ? (this.cineFov || 0) : 0), 6, dt); this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
    if (this.off.x || this.off.y) { const w = tela.w, h = tela.h; this.cam.setViewOffset(w, h, this.off.x * w, this.off.y * h, w, h); } else if (this.cam.view?.enabled) this.cam.clearViewOffset();
  }
}
