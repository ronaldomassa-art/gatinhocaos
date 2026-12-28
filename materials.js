// Visual de desenho animado: luz em rampa suave, contorno de luz, pincelada e lâmpadas quentes à noite
import * as THREE from './three.js';
import { col } from './util.js';
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uLampPow: { value: 1 }, uRim: { value: col('#ffd9a8') }, uRimK: { value: .5 },
  uLuz: { value: null }, uLuzR: { value: new THREE.Vector4() }, uDark: { value: new THREE.Vector4(0, 0, 1, 0) }, uWind: { value: 1 }
};
const ramp = (() => {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), s = Math.min(1, Math.max(0, (t - .46) / .24)), v = Math.min(1, (s * s * (3 - 2 * s)) * .86 + t * .14) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
/* opções: glow (atributo aGlow), brush (textura de pincel), vHead/vBody/fHead/fColor/fEnd (trechos GLSL), u (uniformes), flatN (normais fixas p/ folhas) */
export function toon(p = {}, o = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...p });
  const key = JSON.stringify([o.key, !!o.glow, !!o.brush, !!o.flatN, o.rim ?? 1]);
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; uniform float uTime,uWind; ${o.glow ? 'attribute float aGlow; varying float vGlow;' : ''} ${o.vHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=position; ${o.glow ? 'vGlow=aGlow;' : ''} ${o.vBody || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vW=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; uniform float uTime,uNight,uLampPow,uRimK; uniform vec3 uRim; uniform sampler2D uLuz; uniform vec4 uLuzR,uDark; ${o.glow ? 'varying float vGlow;' : ''} ${NOISE} ${o.fHead || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${o.brush ? 'diffuseColor.rgb*=.9+.13*vn(vW*vec3(1.7,2.6,1.7))+.09*vn(vW*vec3(9.,5.,9.));' : ''} ${o.fColor || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float L=texture2D(uLuz,(vW.xz-uLuzR.xy)*uLuzR.zw).r*1.6*exp(-(vW.y-3.4)*(vW.y-3.4)*.009); float pw=uLampPow*(1.-uDark.w*(1.-smoothstep(uDark.z*.85,uDark.z,distance(vW.xz,uDark.xy)))); 
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.68,.36)*min(L,1.2)*uNight*pw*1.2;
        ${o.glow ? 'float gN=min(vGlow,1.); totalEmissiveRadiance+=vec3(1.,.66,.27)*(.75+.5*diffuseColor.g)*gN*uNight*pw+diffuseColor.rgb*max(vGlow-1.,0.)*pw;' : ''} }`)
      .replace('#include <opaque_fragment>', `
      { float fr=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.); float r=smoothstep(.62,1.,fr)*uRimK*${(o.rim ?? 1).toFixed(2)};
        outgoingLight+=uRim*r*(.25+.75*clamp(normal.y*.6+.5,0.,1.))*(diffuseColor.rgb*.7+.3); } ${o.fEnd || ''}
      #include <opaque_fragment>`);
    if (o.flatN) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  };
  return m;
}
const contornos = {};
export function contorno(m, w = .014, cor = '#2b1838') {
  const mat = contornos[w + cor] ||= (() => { const q = new THREE.MeshBasicMaterial({ color: cor, side: THREE.BackSide }); q.customProgramCacheKey = () => 'cont'; q.onBeforeCompile = s => { s.uniforms.uW = { value: w }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <begin_vertex>', 'vec3 transformed=position+normalize(normal+vec3(1e-5))*uW;'); }; return q; })(); let k;
  if (m.isSkinnedMesh) { k = new THREE.SkinnedMesh(m.geometry, mat); k.bind(m.skeleton, m.bindMatrix); k.frustumCulled = false; } else if (m.isInstancedMesh) { k = new THREE.InstancedMesh(m.geometry, mat, m.count); k.instanceMatrix = m.instanceMatrix; k.frustumCulled = false; } else k = new THREE.Mesh(m.geometry, mat); m.add(k); return k;
}
export const mats = {
  world: toon({ vertexColors: true }, { key: 'w', glow: 1, brush: 1, rim: .35 }),
  prop: toon({ vertexColors: true }, { key: 'p', glow: 1, rim: .8 }),
  person: toon({ vertexColors: true }, { key: 'n', glow: 1, rim: 1.1 })
};
