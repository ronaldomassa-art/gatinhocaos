// Modelo do gatinho: corpo macio por SDF, pelagem por shader, animação procedural, acessórios
import * as THREE from './three.js';
import { G, Builder, V, col, clamp, lerp, damp, smooth, sdfMesh, sEll, sMin, sMax, TAU, PI, angDiff } from './util.js';
import { toon, mats, U, contorno } from './materials.js';

export const OPCOES = {
  cor: [['Laranja', '#f58a2c'], ['Preto', '#3b3645'], ['Branco', '#fff4e6'], ['Cinza', '#9a98ab'], ['Creme', '#ffdba6'], ['Chocolate', '#8a5138'], ['Caramelo', '#cf8443'], ['Azulado', '#7487b3'], ['Algodão-doce', '#ff9ecb', 25], ['Menta', '#7fdcb8', 25], ['Uva', '#a97fee', 40]],
  pelo: [['Liso', 0], ['Tigrado', 1], ['Frajola', 2], ['Siamês', 3], ['Vaquinha', 4], ['Tricolor', 5]],
  olho: [['Verde', '#5fdc6a', '#5fdc6a'], ['Âmbar', '#ffb524', '#ffb524'], ['Azul', '#4fb4ff', '#4fb4ff'], ['Um de cada', '#4fb4ff', '#ffb524'], ['Violeta', '#c58bff', '#c58bff']],
  orelha: [['Em pé', 0], ['Dobradinha', 1], ['Pontuda', 2]],
  rabo: [['Longo', 0], ['Fofão', 1], ['Curtinho', 2], ['Enrolado', 3]],
  item: [['Nada', 0], ['Coleira', 1], ['Lacinho', 2], ['Bandana', 3], ['Óculos', 4], ['Chapéu', 5], ['Coroa', 6, 30], ['Boné hélice', 7, 45], ['Capa de herói', 8, 60]]
};
export const PADRAO = { nome: 'Paçoca', cor: 0, pelo: 1, olho: 0, orelha: 0, rabo: 0, item: 3 };

const sCap = (x, y, z, y0, y1, r0, r1) => { const t = clamp((y - y0) / (y1 - y0)); return Math.hypot(x, y - lerp(y0, y1, t), z) - lerp(r0, r1, t); };
const FUR = part => `
  vec3 o=vO; vec3 W=vec3(1.,.93,.83); vec3 K=cA*.34; float lum=dot(cA,vec3(.33)); if(lum<.09) K=cA*2.6; vec3 fur=cA;
  float ns=vn(o*9.+3.); float belly=0.,mask=0.;
  ${part === 0 ? 'belly=smoothstep(-.03,-.13,o.y+.05*ns); float st=smoothstep(.15,.45,sin(o.z*36.+4.*ns+abs(o.x)*7.))*smoothstep(-.08,.02,o.y);' : ''}
  ${part === 1 ? 'float mz=1.-smoothstep(.09,.125,length((o-vec3(0.,-.115,.23))*vec3(.85,1.15,.8))); belly=mz; float st=smoothstep(.1,.4,sin(abs(o.x)*62.-1.2))*smoothstep(.09,.13,o.y)*(1.-smoothstep(.115,.14,abs(o.x)))*step(-.12,o.z); st=max(st,smoothstep(.2,.5,sin(o.y*48.+abs(o.x)*18.+1.))*smoothstep(.2,.235,abs(o.x))*step(-.2,o.z)*smoothstep(.09,.05,o.y)); st=max(st,smoothstep(.2,.5,sin(o.y*40.+2.*ns))*smoothstep(-.06,-.12,o.z));' : ''}
  ${part === 2 ? 'float st=0.;' : ''}
  ${part === 3 ? 'float yy=o.y+uOff; belly=smoothstep(-.235,-.26,yy); float st=smoothstep(.2,.5,sin(yy*58.+3.*ns))*smoothstep(-.24,-.2,yy);' : ''}
  ${part === 4 ? 'belly=smoothstep(.8,.86,o.z); float st=smoothstep(.0,.35,sin(o.z*24.));' : ''}
  float pA=smoothstep(.5,.54,vn(o*${part === 1 ? '6.4+vec3(1.7,4.1,2.2)' : part === 0 ? '5.6+vec3(.4,2.,7.6)' : '6.+vec3(4.,3.,9.)'}));
  if(pat==0) fur=mix(fur,mix(fur,W,.45),belly*${part === 3 || part === 4 ? '.0' : '1.'});
  else if(pat==1) fur=mix(mix(fur,K,st*.86),mix(fur,W,.85),belly*${part === 4 ? '0.' : '1.'});
  else if(pat==2) { float w=belly; ${part === 0 ? 'w=max(w,smoothstep(.17,.22,o.z-.25*o.y+.02*ns));' : ''}${part === 1 ? 'w=max(mz,1.-smoothstep(.0,.02,abs(o.x)-(.035+.75*max(0.,-.02-o.y))+.004)); w*=step(0.,o.z);' : ''} fur=mix(fur,W,w); }
  else if(pat==3) { float m=${part === 0 ? '0.12*smoothstep(-.05,-.35,o.z)' : part === 1 ? '(1.-smoothstep(.12,.25,length((o-vec3(0.,-.05,.24))*vec3(.9,.85,.7))))*.95' : part === 2 ? '.95' : part === 3 ? 'smoothstep(-.08,-.22,yy)*.95' : 'smoothstep(.1,.45,o.z)*.95'}; vec3 cr=mix(cA,vec3(1.,.89,.74),.82); vec3 pt=lum>.5?vec3(.3,.17,.12):cA*.55; fur=mix(cr,pt,m); }
  else if(pat==4) { vec3 pt=lum>.6?vec3(.1,.08,.12):cA; fur=mix(W,pt,pA*(1.-belly*.9)); }
  else { float pB=smoothstep(.5,.54,vn(o*7.+vec3(9.,1.,5.))); vec3 pt=lum>.6?vec3(.93,.45,.12):cA; fur=mix(W,pt,pA); fur=mix(fur,vec3(.09,.07,.1),pB*(1.-belly)); fur=mix(fur,W,belly*.9); }
  ${part === 2 ? 'float inr=step(.012,o.z)*(1.-smoothstep(.052,.066,abs(o.x)/(1.-clamp(o.y/.235,0.,.92))*.78))*smoothstep(-.01,.03,o.y)*(1.-smoothstep(.13,.17,o.y)); fur=mix(fur,vec3(1.,.42,.44),inr*.85);' : ''}
  ${part === 1 ? 'float bl=1.-smoothstep(.02,.055,length(vec2(abs(o.x)-.185,(o.y+.075)*1.3))); fur=mix(fur,vec3(1.,.36,.4),bl*step(.0,o.z)*(.28+.45*uCute));' : ''}
  fur*=.94+.1*vn(o*vec3(70.,34.,70.)); diffuseColor.rgb=fur;`;

const earGeo = memoEar();
function memoEar() {
  const c = {}; return tipo => c[tipo] ||= sdfMesh((x, y, z) => {
    const h = tipo === 2 ? .27 : .2, zz = z * 2.1, t = clamp(y / h), r = lerp(.105, tipo === 2 ? .012 : .026, Math.pow(t, .85)); const a = Math.hypot(x, y - clamp(y, 0, h), zz) - r;
    return sMax(a * .7, -sEll(x, y, z, 0, .06, .075, .068, .12, .05), .025);
  }, [-.15, -.13, -.09], [.15, .33, .09], .0165);
}
let partGeos = null;
function geos() {
  if (partGeos) return partGeos;
  const torso = sdfMesh((x, y, z) => { let d = sEll(x, y, z, 0, 0, .17, .165, .185, .19); d = sMin(d, sEll(x, y, z, 0, -.02, -.03, .178, .172, .22), .1); d = sMin(d, sEll(x, y, z, 0, .0, -.2, .183, .185, .18), .1); d = sMin(d, sEll(x, y, z, 0, .14, .26, .12, .13, .11), .1); return sMin(d, sEll(x, y, z, 0, .02, .33, .08, .1, .06), .08); }, [-.26, -.27, -.46], [.26, .34, .46], .027);
  const head = sdfMesh((x, y, z) => { const X = Math.abs(x); let d = sEll(x, y, z, 0, .01, 0, .285, .24, .245); d = sMin(d, sEll(X, y, z, .165, -.085, .06, .135, .105, .125), .09); d = sMin(d, sEll(X, y, z, .047, -.1, .215, .07, .053, .058), .045); d = sMin(d, sEll(x, y, z, 0, -.15, .185, .055, .035, .045), .04); return d; }, [-.36, -.3, -.3], [.36, .32, .34], .0235);
  const up = r => sdfMesh((x, y, z) => sMin(sCap(x, y, z, 0, -.15, r, .066), sEll(x, y, z, 0, .02, 0, r, r * 1.1, r * 1.25), .05), [-.18, -.26, -.18], [.18, .18, .18], .024);
  const low = sdfMesh((x, y, z) => { const a = sCap(x, y, z, 0, -.12, .063, .054); return sMin(a, sEll(x, y, z, 0, -.147, .03, .074, .05, .09), .04); }, [-.12, -.23, -.12], [.12, .1, .17], .02);
  return partGeos = { torso, head, upF: up(.082), upB: up(.112), low };
}

export class CatModel {
  constructor(cfg) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.head = new THREE.Group(); this.S = 1.22; this.scale = new THREE.Group(); this.scale.scale.setScalar(this.S); this.root.add(this.scale); this.scale.add(this.body); this.body.position.y = .4; this.body.add(this.head); this.head.position.set(0, .17, .27);
    this.u = { cA: { value: col('#f80') }, pat: { value: 0 }, uCute: { value: 0 } };
    const g = geos(), M = (part, off = 0) => toon({}, { key: 'fur' + part, rim: 1.25, u: { ...this.u, uOff: { value: off } }, fHead: 'uniform vec3 cA; uniform int pat; uniform float uCute,uOff;', fColor: FUR(part), ...(part === 4 ? { vHead: 'attribute float aL;', vBody: 'vO=vec3(0.,0.,aL);' } : {}) });
    const mesh = (geo, m, p) => { const q = new THREE.Mesh(geo, m); q.castShadow = true; q.receiveShadow = true; p.add(q); q.cont = contorno(q, .0125); return q; };
    mesh(g.torso, M(0), this.body); this.skull = new THREE.Group(); this.skull.position.set(0, .15, .07); this.head.add(this.skull); mesh(g.head, M(1), this.skull);
    this.earM = M(2); this.ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .165, .165, -.01); this.skull.add(e); const m = mesh(earGeo(0), this.earM, e); return { e, m, s }; });
    const mu = M(3, 0), ml = M(3, -.155); this.legs = [[-.1, .19, 0], [.1, .19, 0], [-.112, -.2, 1], [.112, -.2, 1]].map(([x, z, b]) => { const h = new THREE.Group(); h.position.set(x, -.05, z); this.body.add(h); mesh(b ? g.upB : g.upF, mu, h); const k = new THREE.Group(); k.position.y = -.155; h.add(k); mesh(g.low, ml, k); return { h, k, b }; });
    this.olhos(); this.rosto();
    this.tailM = M(4); this.tail = null; this.acc = new THREE.Group(); this.accH = new THREE.Group(); this.body.add(this.acc); this.skull.add(this.accH);
    this.P = { y: .4, pitch: 0, roll: 0, hp: 0, hy: 0, hr: 0, h: [0, 0, 0, 0], k: [0, 0, 0, 0], hz: [0, 0, 0, 0], tb: 1, tc: .6, sx: 1, sy: 1, sz: 1, ear: 0 };
    this.ph = 0; this.t = 0; this.blink = 2; this.lid = 0; this.idle = 0; this.swipe = 0; this.squash = 0; this.meow = 0; this.turn = 0; this.look = { x: 0, y: 0 }; this.apply(cfg);
  }
  olhos() {
    this.eyeU = [0, 1].map(i => ({ iris: { value: col('#5d6') }, pup: { value: .42 }, lid: { value: 0 }, cute: this.u.uCute, fur: { value: col('#fa8') }, look: { value: new THREE.Vector2() }, side: { value: i ? 1 : -1 }, uNight: U.uNight, happy: { value: 0 }, uTime: U.uTime }));
    this.eyes = [-1, 1].map((s, i) => {
      const m = new THREE.Mesh(G.sph(1, 26, 18), new THREE.ShaderMaterial({ uniforms: this.eyeU[i], vertexShader: 'varying vec3 p;varying vec3 n;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
        varying vec3 p;varying vec3 n;uniform vec3 iris,fur;uniform float pup,lid,cute,side,uNight,happy,uTime;uniform vec2 look;
        float el(vec2 q,vec2 c,vec2 r){return length((q-c)/r);}
        void main(){vec2 q=p.xy;float d=length(q);float a=.035;vec2 e=q-look*.16;
          vec3 c=mix(iris*1.25+.08,iris*.42,smoothstep(-.7,.75,e.y));c+=iris*.35*smoothstep(.75,.5,length(e-vec2(0.,-.2)));
          float pw=mix(pup,.7,cute);float pu=1.-smoothstep(1.-a*2.,1.+a,el(e,vec2(0.,.0),vec2(pw,mix(.7,.78,cute))));c=mix(c,vec3(.035,.02,.05),pu);
          c=mix(c,iris*.75+.18,pu*cute*smoothstep(.1,-.75,e.y)*.8);
          c=mix(c,vec3(.07,.03,.07),smoothstep(.86,.93,d));
          float h=1.-smoothstep(1.-.15,1.,el(q,vec2(-.28,.36),vec2(.25,.27)*(1.+.25*cute)));h=max(h,1.-smoothstep(.8,1.,el(q,vec2(.3,-.32),vec2(.13)*(1.+.5*cute))));h=max(h,cute*(1.-smoothstep(.8,1.,el(q,vec2(.32,.2+.04*sin(uTime*6.)),vec2(.1)))));c=mix(c,vec3(1.),h);
          float top=mix(1.25,-.55,lid)-.25*q.x*q.x+q.x*side*-.12;float L=smoothstep(top-.03,top+.03,q.y);vec3 f=fur*.92;f=mix(f,vec3(.07,.03,.07),1.-smoothstep(.05,.13,abs(q.y-top)));
          c=mix(c,f,L);
          if(happy>.5){c=fur*.95;float y=.25-q.x*q.x*.95;c=mix(c,vec3(.09,.04,.08),(1.-smoothstep(.09,.17,abs(q.y-y)))*step(abs(q.x),.8));}
          if(p.z<.12)c=vec3(.07,.03,.07); c*=1.-.22*uNight;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` })); m.scale.set(.079, .092, .062); m.position.set(s * .119, .0, .196); m.rotation.set(-.04, s * .33, 0); this.skull.add(m); return m;
    });
  }
  rosto() {
    const b = new Builder(); b.add(G.sph(1, 12, 9), { p: [0, -.058, .272], s: [.03, .021, .02], c: '#ff7f92' }); b.add(G.sph(1, 8, 6), { p: [-.009, -.05, .288], s: [.007, .005, .004], c: '#ffd5da' });
    for (const s of [-1, 1]) b.add(G.tor(.024, .0048, 5, 10, PI), { p: [s * .0235, -.094, .272], r: [0, s * .15, PI], c: '#5a2c38' }); b.add(G.cyl(.0045, .0045, .022, 5), { p: [0, -.084, .276], c: '#5a2c38' });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(G.cyl(.0012, .0034, .25, 4), { p: [s * .215, -.09 - i * .02 + .02, .2 - i * .012], r: [0, s * .28, s * (-PI / 2 + .16 - i * .16)], c: '#fffaf0' });
    const m = new THREE.Mesh(b.build(), mats.prop); this.skull.add(m);
    this.mouth = new THREE.Mesh(new Builder().add(G.sph(1, 12, 9), { s: [.036, .04, .02], c: '#8c2436' }).add(G.sph(1, 8, 6), { p: [0, -.018, .008], s: [.024, .018, .016], c: '#ff8a96' }).build(), mats.prop); this.mouth.position.set(0, -.125, .255); this.mouth.scale.setScalar(.001); this.skull.add(this.mouth);
  }
  apply(cfg) {
    this.cfg = { ...cfg }; const O = OPCOES; this.u.cA.value.set(O.cor[cfg.cor][1]); this.u.pat.value = O.pelo[cfg.pelo][1]; const e = O.olho[cfg.olho]; this.eyeU[0].iris.value.set(e[2]); this.eyeU[1].iris.value.set(e[1]);
    const c = this.u.cA.value.clone(); if (cfg.pelo === 3) c.lerp(col('#5a3a30'), .7); if (cfg.pelo >= 4) c.set('#f3e4d2'); this.eyeU.forEach(u => u.fur.value.copy(c).multiplyScalar(.9));
    const t = O.orelha[cfg.orelha][1]; this.ears.forEach(({ e, m, s }) => { m.geometry = m.cont.geometry = earGeo(t === 2 ? 2 : 0); m.rotation.set(t === 1 ? 1.15 : .05, s * .35, -s * (t === 1 ? .35 : .3)); m.scale.set(1.12, t === 1 ? .72 : 1.05, 1.1); });
    this.rabo(O.rabo[cfg.rabo][1]); this.item(O.item[cfg.item][1]);
  }
  rabo(tipo) {
    if (this.tail) { this.body.remove(this.tail); this.tail.geometry.dispose(); } const n = this.tn = 15, k = 8, L = this.tL = [.62, .6, .2, .62][tipo], R = this.tR = t => [.043 * (1 - t * .1), lerp(.05, .1, smooth(0, .7, t)), .06, .046][tipo] * (t > .9 ? Math.sqrt(Math.max(0.02, 1 - ((t - .9) / .1) ** 2)) : 1); this.tk = k; this.tipo = tipo;
    const g = new THREE.BufferGeometry(), al = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) al.push(i / n); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(al.length * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(al.length * 3), 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(), 2);
    this.tail = new THREE.Mesh(g, this.tailM); this.tail.castShadow = true; contorno(this.tail, .0125).frustumCulled = false; this.tail.position.set(0, .06, -.34); this.body.add(this.tail);
  }
  updTail() {
    const P = this.tail.geometry.attributes.position, N = this.tail.geometry.attributes.normal, n = this.tn, k = this.tk, p = V(), t = this.t, curl = this.tipo === 3 ? 6.2 : this.P.tc, sg = this.tL / n; let q = 0;
    for (let i = 0; i <= n; i++) {
      const f = i / n, a = this.P.tb + curl * (this.tipo === 3 ? smooth(.1, 1, f) : f) + Math.sin(t * 2.6 - f * 3) * .16 * f, y = Math.sin(t * 1.9 - f * 2.6) * .42 * f - this.turn * f * .5;
      const dx = Math.sin(y) * .8, dy = Math.sin(a), dz = -Math.cos(a), l = Math.hypot(dx, dy, dz), T = V(dx / l, dy / l, dz / l), X = V(1, 0, 0).addScaledVector(T, -T.x).normalize(), Y = V().crossVectors(T, X), r = this.tR(f);
      for (let j = 0; j <= k; j++) { const b = j / k * TAU, c = Math.cos(b), s = Math.sin(b), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s; P.setXYZ(q, p.x + nx * r, p.y + ny * r, p.z + nz * r); N.setXYZ(q, nx, ny, nz); q++; }
      p.addScaledVector(T, sg);
    } P.needsUpdate = N.needsUpdate = true;
  }
  // disfarce de guarda: quepe e bigodão
  fantasia(v) { if (!this.fan) { if (!v) return; this.fan = new THREE.Group(); const b = new Builder().add(G.cyl(.215, .175, .1, 24), { p: [0, .275, -.01], c: '#3a66c8', c2: '#27407e' }).add(G.cyl(.178, .182, .05, 24), { p: [0, .215, -.01], c: '#1f2f5e' }).add(G.sph(1, 14, 8), { p: [0, .205, .15], s: [.15, .018, .1], c: '#1b1b2e' }).add(G.sph(.035, 10, 8), { p: [0, .285, .19], c: '#ffd23f' }); for (const s of [-1, 1]) b.add(G.sph(1, 12, 8), { p: [s * .07, -.083, .3], r: [0, s * .3, s * -.25], s: [.085, .034, .03], c: '#5a3018' }).add(G.sph(1, 9, 7), { p: [s * .155, -.068, .275], r: [0, 0, s * .8], s: [.045, .02, .02], c: '#5a3018' }); const m = new THREE.Mesh(b.build(), mats.prop); m.castShadow = true; this.fan.add(m); this.skull.add(this.fan); } this.fan.visible = v; this.accH.visible = !v; }
  item(id) {
    for (const g of [this.acc, this.accH]) while (g.children.length) g.remove(g.children[0]); this.prop = null; const add = (b, g, m = mats.prop) => { const q = new THREE.Mesh(b.build(), m); q.castShadow = true; g.add(q); return q; };
    const nk = [0, .165, .275], nr = [PI / 2 + .55, 0, 0];
    if (id === 1 || id === 6 || id === 7) add(new Builder().add(G.tor(.148, .021, 8, 26), { p: nk, r: nr, c: id === 1 ? '#e8364f' : '#3f7fd0' }).add(G.sph(.036, 12, 9), { p: [0, .055, .405], c: '#ffd23f' }).add(G.box(.044, .006, .01), { p: [0, .048, .438], c: '#a8741c' }), this.acc);
    if (id === 3) { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-.13, .1, .3, .13, .1, .3, 0, .09, .425, 0, -.09, .4], 3)); t.setIndex([0, 3, 2, 2, 3, 1]); t.computeVertexNormals(); const b = new Builder().add(G.tor(.15, .025, 8, 26), { p: nk, r: nr, c: '#e8364f' }).add(t, { c: '#f0445c' }); for (const [x, y, z] of [[-.05, .055, .395], [.05, .055, .395], [0, 0, .425], [0, .07, .428]]) b.add(G.sph(.012, 6, 5), { p: [x, y, z], c: '#fff6e6' }); add(b, this.acc); }
    if (id === 2) { const b = new Builder(); for (const s of [-1, 1]) b.add(G.sph(1, 12, 9), { p: [.13 + s * .07, .255, .05], r: [0, 0, s * .45 - .35], s: [.075, .052, .035], c: '#ff5d9e', c2: '#e03a80' }); b.add(G.sph(.03, 10, 8), { p: [.13, .258, .062], c: '#ffb3d3' }); add(b, this.accH); }
    if (id === 4) { const b = new Builder(); for (const s of [-1, 1]) { b.add(G.cyl(.088, .088, .022, 22), { p: [s * .118, .005, .262], r: [PI / 2, 0, -s * .0], s: [1.1, 1, .92], c: '#ffcf3f' }); b.add(G.cyl(.076, .076, .026, 22), { p: [s * .118, .005, .265], r: [PI / 2, 0, 0], s: [1.1, 1, .92], c: '#1d1b33' }); b.add(G.box(.05, .012, .004), { p: [s * .118 - .015, .035, .28], r: [0, 0, .6], c: '#8fa8ff' }); b.add(G.box(.012, .02, .26), { p: [s * .235, .02, .13], r: [0, s * .2, 0], c: '#ffcf3f' }); } b.add(G.box(.06, .016, .016), { p: [0, .02, .268], c: '#ffcf3f' }); add(b, this.accH); }
    if (id === 5) { const b = new Builder().add(G.cyl(.25, .28, .022, 26), { p: [0, .22, 0], r: [.05, 0, 0], c: '#f6cf7a', c2: '#d9a24e' }).add(G.lathe([[.155, 0], [.15, .1], [.1, .15], [0, .165]], 22), { p: [0, .225, 0], c: '#ffdd90', c2: '#e6b25c' }).add(G.cyl(.158, .16, .035, 22), { p: [0, .25, 0], c: '#e8364f' }); const m = add(b, this.accH); m.rotation.z = -.08; }
    if (id === 6) { const b = new Builder().add(G.cyl(.12, .11, .055, 18, true), { p: [0, .25, 0], c: '#ffcb30' }).add(G.cyl(.105, .1, .05, 18), { p: [0, .245, 0], c: '#c23a5e' }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(G.cone(.036, .085, 6), { p: [Math.sin(a) * .11, .31, Math.cos(a) * .11], c: '#ffcb30' }); b.add(G.sph(.016, 7, 6), { p: [Math.sin(a) * .112, .357, Math.cos(a) * .112], c: i % 2 ? '#ff5d8f' : '#5fd0ff' }); } add(b, this.accH).rotation.z = -.1; }
    if (id === 7) { const b = new Builder().add(G.lathe([[.175, 0], [.165, .07], [.1, .13], [0, .15]], 22), { p: [0, .185, -.01], c: '#ff5a5f', c2: '#d93a4c' }).add(G.sph(1, 12, 8), { p: [0, .2, .16], s: [.13, .018, .1], c: '#3f7fd0' }).add(G.cyl(.012, .012, .08, 6), { p: [0, .36, -.01], c: '#fff' }); add(b, this.accH); this.prop = add(new Builder().add(G.box(.3, .012, .05), { r: [.25, 0, 0], c: '#ffd23f' }).add(G.sph(.022, 8, 6), { c: '#fff' }), this.accH); this.prop.position.set(0, .405, -.01); }
    if (id === 8) { const g = new THREE.PlaneGeometry(.36, .62, 6, 8); g.rotateX(-PI / 2); g.translate(0, .0, -.31); const m = new THREE.Mesh(g, toon({ color: '#e5304f', side: THREE.DoubleSide }, { key: 'capa', rim: 1, vBody: 'float cz=-position.z; transformed.x*=1.+cz*.9; transformed.y+=-cz*cz*.42+.03-abs(position.x)*abs(position.x)*2.2+sin(uTime*7.+cz*9.)*.05*cz;' })); m.position.set(0, .215, .24); m.castShadow = true; this.acc.add(m); add(new Builder().add(G.tor(.15, .025, 8, 26), { p: nk, r: nr, c: '#ffcb30' }).add(G.sph(.034, 10, 8), { p: [0, .06, .405], c: '#ffcb30' }), this.acc); }
  }
  // s: {speed, air, vy, crouch, sprint, cute, sit, caged, turn, climb, happy, scared}
  update(dt, s = {}) {
    const P = this.P, T = { y: .4, pitch: 0, roll: 0, hp: 0, hy: 0, hr: 0, h: [0, 0, 0, 0], k: [0, 0, 0, 0], hz: [0, 0, 0, 0], tb: 1.05, tc: .5, sx: 1, sy: 1, sz: 1, ear: 0 }; this.t += dt; let K = 16; const sp = s.speed || 0, t = this.t; this.idle = sp > .3 || s.air || s.cute || s.crouch ? 0 : this.idle + dt; this.turn = damp(this.turn, s.turn || 0, 8, dt);
    if (s.cute) { T.pitch = -.78; T.y = .37; T.hp = .52; T.hr = Math.sin(t * 3) * .16; T.h = [-.95, -.95, -.72, -.72]; T.k = [1.25, 1.25, 1.5, 1.5]; T.hz = [.28, -.28, .2, -.2]; T.tb = .75; T.tc = 1.7; T.ear = .12; T.sy = 1 + Math.sin(t * 6) * .02; }
    else if (s.air) { const u = clamp((s.vy || 0) / 9, -1, 1); T.pitch = -u * .42; T.h = u > 0 ? [-1.0, -.9, .85, .95] : [-.75, -.6, -.35, -.2]; T.k = u > 0 ? [.25, .2, .3, .25] : [.3, .3, .9, .9]; T.sz = 1 + Math.abs(u) * .07; T.sy = 1 - Math.abs(u) * .04; T.tb = u > 0 ? .2 : 1.4; T.hp = u * .25; T.ear = u < 0 ? .3 : -.25; if (s.climb) { this.ph += dt * 20; const w = Math.sin(this.ph); T.pitch = -1.25; T.h = [-1.2 + w * .6, -1.2 - w * .6, -.4 - w * .6, -.4 + w * .6]; T.hp = .5; } K = 20; }
    else if (sp > .35) {
      const run = smooth(5.8, 9, sp); this.ph += dt * (sp < 3 ? 3 + sp * 2.7 : 7.2 + sp * .92); const p = this.ph, w = o => Math.sin(p + o), c = o => Math.max(0, Math.cos(p + o)), A = lerp(.42 + sp * .05, 1.02, run);
      const o = [0, lerp(PI, .5, run), lerp(PI, PI * .95, run), lerp(0, PI * .95 + .45, run)]; T.h = o.map(q => -w(q) * A); T.k = o.map((q, i) => c(q) * lerp(.85, 1.05, run) + .06); T.y = .4 + Math.abs(Math.sin(p + (run ? .4 : 0))) * lerp(.022, .06, run); T.pitch = lerp(Math.sin(p * 2) * .02, Math.sin(p + .7) * .16, run); T.roll = lerp(Math.sin(p) * .045, 0, run) + clamp((s.turn || 0) * .05, -.22, .22); T.hp = -T.pitch * .7; T.hy = clamp((s.turn || 0) * .1, -.4, .4); T.sz = 1 + run * Math.sin(p + .7) * .07; T.tb = lerp(1.05, .25, run); T.tc = lerp(.6, .5, run); T.ear = run * .45; K = 30;
      if (s.crouch) { T.y -= .1; T.k = T.k.map(q => q + .75); T.h = T.h.map((q, i) => q * .7 - .42); T.tb = -.05; T.tc = .7; T.hp = .02; T.ear = .3; }
    } else if (s.crouch) { T.y = .27; T.h = [-.75, -.75, -.8, -.8]; T.k = [1.35, 1.35, 1.6, 1.6]; T.tb = -.1; T.tc = .9; T.ear = .3; T.hp = -.05; T.hy = Math.sin(t * 1.4) * .3; T.roll = Math.sin(t * 9) * .03; }
    else if (s.sit || this.idle > 3.2) { T.pitch = -.74; T.y = .365; T.hp = .62; T.h = [.62, .62, -.82, -.82]; T.k = [.12, .12, 1.52, 1.52]; T.hz = [.02, -.02, .22, -.22]; T.tb = .5; T.tc = 1.1; T.hy = Math.sin(t * .7) * .32 * (s.sit ? .35 : 1); T.hr = Math.sin(t * .9) * .09; T.sy = 1 + Math.sin(t * 2.4) * .012; K = 9; }
    else { T.sy = 1 + Math.sin(t * 2.4) * .014; T.hy = Math.sin(t * .8) * .2; T.tb = 1.15; T.tc = .7; }
    if (this.swipe > 0) { this.swipe -= dt * 3.6; const w = Math.sin(clamp(1 - this.swipe) * PI); T.h[1] = -1.75 * w; T.k[1] = .5 * (1 - w); T.hz[1] = -.5 * w; T.pitch -= .22 * w; T.hp += .1; K = 34; }
    if (this.squash > 0) { this.squash -= dt * 4; const w = Math.sin(clamp(this.squash) * PI); T.sy *= 1 - .2 * w; T.sx *= 1 + .13 * w; T.y -= .05 * w; K = 30; }
    if (s.scared) { T.sx *= 1.14; T.sy *= 1.12; T.tb = 1.35; T.tc = .1; T.roll += Math.sin(t * 50) * .03; T.ear = .5; }
    for (const n in T) if (Array.isArray(T[n])) for (let i = 0; i < 4; i++) P[n][i] = damp(P[n][i], T[n][i], K, dt); else P[n] = damp(P[n], T[n], K, dt);
    this.body.position.y = P.y; this.body.rotation.set(P.pitch, 0, P.roll); this.body.scale.set(P.sx, P.sy, P.sz); this.head.rotation.set(P.hp, P.hy, P.hr); this.legs.forEach((l, i) => { l.h.rotation.set(P.h[i], 0, P.hz[i]); l.k.rotation.x = P.k[i]; });
    this.ears.forEach(({ e, s: d }, i) => { const f = Math.sin(t * 1.7 + i * 2) > .97 ? Math.sin(t * 40) * .15 : 0; e.rotation.set(-P.ear * .6, 0, -d * P.ear * .9 + f); });
    this.blink -= dt; if (this.blink < -.16) this.blink = 1.5 + Math.random() * 3; const bl = this.blink < 0 ? Math.sin(-this.blink / .16 * PI) : 0; const cu = damp(this.u.uCute.value, s.cute ? 1 : 0, 10, dt); this.u.uCute.value = cu; this.lid = s.cute ? 0 : Math.max(bl, s.crouch ? .22 : s.sprint ? .2 : 0);
    this.eyeU.forEach(u => { u.lid.value = this.lid; u.pup.value = damp(u.pup.value, s.scared ? .16 : s.crouch ? .66 : lerp(.36, .56, U.uNight.value), 6, dt); u.happy.value = s.happy ? 1 : 0; u.look.value.set(this.look.x, this.look.y); }); const es = 1 + cu * .24; this.eyes.forEach(e => e.scale.set(.079 * es, .092 * es, .062 * (1 + cu * .1)));
    this.meow = Math.max(0, this.meow - dt); const mo = Math.max(Math.sin(clamp(this.meow / .45) * PI), s.sprint ? .35 : 0, s.scared ? .8 : 0, s.happy ? .6 : 0); this.mouth.scale.set(Math.max(.001, .6 + mo * .5) * (mo > .02 ? 1 : .001), Math.max(.001, mo), mo > .02 ? 1 : .001);
    if (this.cfg.item === 4) { this.accH.position.y = cu * .15; this.accH.position.z = -cu * .06; this.accH.rotation.x = -cu * .35; } else { this.accH.position.set(0, 0, 0); this.accH.rotation.x = 0; }
    if (this.prop) this.prop.rotation.y += dt * (4 + sp * 3); this.updTail();
  }
}
