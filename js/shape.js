// 재질과 모형 도구. 모든 물체는 여기서 매끈한 3D 애니메이션 느낌으로 만든다.
import * as THREE from 'three';

export const U = { time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, fogSun: { value: new THREE.Color(1, 0.8, 0.6) }, rim: { value: new THREE.Color(0.5, 0.6, 0.8) }, glow: { value: 1 }, bump: { value: 1 }, foc: { value: new THREE.Vector3(0, 0, -999) }, night: { value: 0 }, lamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, cover: { value: 0 }, spots: [], map: { value: null }, trail: { value: null }, trailC: { value: new THREE.Vector2(1e6, 0) }, burnt: { value: null }, vol: { value: null } };
{ const n = 32, D = new Uint8Array(n * n * n * 4); let s = 20261227; for (let i = 0; i < D.length; i++) { s = Math.imul(s ^ s >>> 15, 1 | s); s = (s + 0x6D2B79F5) | 0; D[i] = (s ^ s >>> 14) >>> 24; } const t = new THREE.Data3DTexture(D, n, n, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.vol.value = t; }
// 불빛이 나는 자리를 적어 둔다(모형, 그 안의 자리, 번짐의 크기, 세기)
export const spot = (o, x, y, z, r = 1.7, k = 1) => { U.spots.push([new WeakRef(o), new THREE.Vector3(x, y, z), r, k]); return o; };
export const uCave = { day: { value: new THREE.Color() }, inn: { value: 0 }, lamp: { value: 1 } }; // 광산 안의 빛: 입구 햇빛, 안에 있는 정도, 등불 흔들림
const ld = new THREE.TextureLoader(), url = n => new URL('../tex/' + n, import.meta.url).href; export const loading = [];
function tex(n, { srgb = false, wrap = true } = {}) { let ok; loading.push(new Promise(r => ok = r)); const t = ld.load(url(n), ok, undefined, ok); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
export const TEX = { grass: tex('grass.webp'), dirt: tex('dirt.webp'), clay: tex('clay.webp'), wood: tex('wood.webp'), leaves: tex('leaves.webp', { srgb: true, wrap: false }) };

// 공통 빛: 테두리 빛, 뒤에서 비치는 빛, 햇빛이 스민 안개
const COMMON = `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogSun; uniform vec3 uRim; uniform float uTime; uniform highp sampler3D uVol;
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// 무늬의 밑천: 제비뽑기 값을 미리 적어 둔 32칸짜리 입체 그림(uVol). 점마다 여덟 번 계산하던 것을 한 번 읽는 것으로 끝낸다
float vn(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return textureLod(uVol, (i + f + .5) * .03125, 0.).r; }
// 바위 덩어리: 가까운 두 칸까지의 거리와 그 칸의 제비뽑기 값(xy 거리, zw 값). 가벼우려고 여덟 칸만 본다
vec4 blocks(vec3 p, out vec3 rd){ vec3 b = floor(p - .5), f = p - b; float a = 9., c = 9.; vec3 id = vec3(0.); ivec3 ib = ivec3(b); for (int i = 0; i < 8; i++) { ivec3 o = ivec3(i & 1, (i >> 1) & 1, (i >> 2) & 1); vec3 r = texelFetch(uVol, (ib + o) & 31, 0).gba, e = vec3(o) + .5 + (r - .5) * .72 - f; float d = dot(e, e); if (d < a) { c = a; a = d; id = r; } else if (d < c) c = d; } rd = id; return vec4(sqrt(a), sqrt(c), id.xy); }
// 구름 그림자: 해를 가린 구름이 땅 위로 천천히 지나간다
float cloudSh(vec3 w){ vec2 q = w.xz * .011 + vec2(uTime * .010, uTime * .004); return smoothstep(.50, .70, vn(vec3(q, 1.7)) * .72 + vn(vec3(q * 2.9, 5.3)) * .28); }`;
export const WINDV = `
  float ph = 0.0;
  #ifdef USE_INSTANCING
    ph = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
  #endif
  float hh = max(0.0, transformed.y - 0.8);
  float wv = sin(uTime * 1.2 + ph) * 0.5 + sin(uTime * 2.3 + ph * 1.7) * 0.22;
  transformed.xz += vec2(1., .6) * wv * hh * uWind; transformed += sin(uTime * 3.1 + position.yzx * 3.7 + ph) * uWind * 1.1 * step(.8, position.y);`;
const s0 = m => { const o = m.onBeforeCompile; m.onBeforeCompile = s => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += uSunCol * spk * 5.;\n#include <opaque_fragment>'); }; };
// 애니풍 명암: 밝은 면과 그늘 두 단계, 그늘은 색마다 따뜻하게, 가장자리 안쪽에 크림색 빛 줄
const TOON = ` { float kd = KIND; vec3 dc = max(diffuseColor.rgb, vec3(.012)), Lt = L0 / dc; float li = dot(Lt, vec3(.3, .5, .2)), day = clamp(dot(uSunCol, vec3(.4)), .12, 1.), nv = max(0., dot(normal, vd)), nd = dot(normal, sdV);
 float br = kd > 2.5 && kd < 3.5 ? (vn(vP * vec3(7., 11., 7.)) - .5) * .20 + (vn(vP * vec3(19., 31., 19.)) - .5) * .10 : 0.; float b1 = smoothstep(.66, .73, li + br); if (kd > 4.5) b1 = mix(.75, 1., b1); float bq = 0., mx = max(dc.r, max(dc.g, dc.b)), warm = clamp((dc.r - dc.b) / mx * 1.6, 0., 1.);
 vec3 sh = dc * mix(vec3(.60, .60, .80), vec3(.90, .67, .62), warm) + dc * vec3(.02, .07, .03) * (1. - upk), lt = dc * mix(vec3(1.10, 1.07, 1.02), vec3(1.10, 1.05, .98), warm);
 vec3 col = mix(sh, lt, b1); if (kd > 1.5 && kd < 2.5) { vec3 hv = normalize(sdV + vd); float sp = dot(normal, hv); col = mix(col * mix(.80, 1., smoothstep(.10, .16, upk)), vec3(1.05), smoothstep(.955, .965, sp) * .85 * b1); col = mix(col, dc * vec3(1.28, 1.26, 1.22), smoothstep(.80, .83, sp) * .6 * b1); }
 if (kd < 4.5) col += (vec3(1., .92, .74) * .5 + dc * .5) * smoothstep(.40, .30, nv) * smoothstep(-.25, .25, nd + upk * .3) * (.16 + .34 * b1);
 outgoingLight = mix(outgoingLight, col, smoothstep(.15, .5, day)); }
`;
export function film(m, { rim = 0.5, back = 0.3, wind = 0, surf = '', vhead = '', vbody = '', fhead = '', normal = '', key = '', uni = {}, toon = 0 } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uSunDir: U.sunDir, uSunCol: U.sunCol, uFogSun: U.fogSun, uRim: U.rim, uVol: U.vol, uBump: U.bump, uNight: U.night, uCover: U.cover, uLamp: U.lamp, uWind: { value: wind }, tClay: { value: TEX.clay }, tWood: { value: TEX.wood } }, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind; varying vec3 vP; varying vec3 vPN;\n' + vhead).replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position; vPN = normal;' + vbody + (wind ? WINDV : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vPN; uniform float uBump; uniform float uNight; uniform float uCover; uniform vec4 uLamp[8]; uniform sampler2D tClay; uniform sampler2D tWood;\n' + COMMON + fhead)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + surf).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <opaque_fragment>', (toon ? '\n vec3 L0 = outgoingLight;' : '') + `
 vec3 sdV = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); vec3 vd = normalize(vViewPosition);
 float fr = pow(1. - max(0., dot(normal, vd)), 3.); float upk = .5 + .5 * dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
 outgoingLight += (diffuseColor.rgb * .6 + .12) * uRim * fr * upk * ${rim.toFixed(2)} * 1.6;
 outgoingLight += diffuseColor.rgb * uSunCol * (max(0., dot(-normal, sdV) * .5 + .3) * ${back.toFixed(2)} * (.4 + 1.1 * pow(max(0., dot(-vd, sdV)), 3.)));
{ vec3 wpos = cameraPosition - vViewPosition * mat3(viewMatrix); if (uBump > .5) outgoingLight *= 1. - .34 * cloudSh(wpos) * clamp(uSunCol.g, 0., 1.); if (uNight > .02) { vec3 lw = vec3(0.); for (int i = 0; i < 8; i++) { vec4 l = uLamp[i]; if (l.w < .01) break; vec3 dl = l.xyz - wpos; float r2 = dot(dl, dl); if (r2 > 90.) continue; float at = 1. - r2 / 90.; vec3 dv = normalize((viewMatrix * vec4(dl, 0.)).xyz); lw += at * at * at * l.w * (.35 + .75 * max(0., dot(normal, dv))) / (1. + r2 * .06); } outgoingLight += diffuseColor.rgb * vec3(1., .56, .22) * lw * uNight * 1.15; } }
{ vec3 dc = max(diffuseColor.rgb, vec3(.012)), Lt = outgoingLight / dc; float li = dot(Lt, vec3(.3, .5, .2)), day = clamp(dot(uSunCol, vec3(.4)), .12, 1.); float b1 = smoothstep(.62, .84, li), b2 = smoothstep(1.02, 1.22, li); vec3 to = mix(vec3(.52, .70, .74), vec3(1.02, .99, .90), b1); to = mix(to, vec3(1.22, 1.17, 1.0), b2 * .8); outgoingLight = mix(outgoingLight, dc * to, ${/^(land|l$|s$|w$|h$|cloth|rk)/.test(key) ? '.88' : toon ? '.0' : '.60'} * smoothstep(.15, .5, day)); }
` + (toon ? TOON.replace('KIND', toon.toFixed(1)) : '') + `#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `
#ifdef USE_FOG
 float ff = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); float sg = pow(max(0., dot(-vd, sdV)), 6.);
 gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uFogSun, sg * .75), clamp(ff + (1. - ff) * .26 * smoothstep(35., 190., vFogDepth) * exp(-.05 * max(0., (cameraPosition - vViewPosition * mat3(viewMatrix)).y)), 0., 1.));
#endif`);
    if (toon) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace(/shadowWorldPosition = worldPosition \+ vec4\( shadowWorldNormal \* directionalLightShadow/g, 'shadowWorldPosition = worldPosition + vec4( uSunDir * ' + (toon === 3 ? '2.2' : '1.3') + ', 0. ) + vec4( shadowWorldNormal * directionalLightShadow')).replace('uniform float uTime;', 'uniform float uTime; uniform vec3 uSunDir;');
  }; if (key.startsWith('land')) s0(m); m.customProgramCacheKey = () => 'film' + key + rim + back + (wind ? 1 : 0); return m;
}
// 표면 질감: 면 방향에 맞춰 재질 그림 한 장을 입힌다
export const DET = (t, sc, k, tone, cover = 1) => ({ surf: `
 vec3 an = abs(vPN); vec2 duv = an.y > max(an.x, an.z) ? vP.xz : an.x > an.z ? vP.zy : vP.xy; vec3 dt = texture2D(${t}, duv * ${sc}).rgb; diffuseColor.rgb *= mix(1., .62 + dt.b * .76, ${tone}); ${cover ? `if (uCover > .01) { float up = dot(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90, .95, 1.), smoothstep(.95 - uCover * .5, 1.12 - uCover * .5, up + dt.b * .22) * .94); }` : ''}`,
  normal: ` { vec2 g = (dt.rg - .5) * ${k} * uBump; vec3 tx = normalize(dFdx(vViewPosition) + 1e-6), ty = normalize(cross(normal, tx)); normal = normalize(normal + tx * g.x + ty * g.y); }` });
const std = o => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o });
export const solid = film(std(), { ...DET('tClay', '.55', '.9', '.7'), key: 's' });
export const hatM = film(std(), { ...DET('tClay', '.55', '.9', '.7', 0), key: 'h' }); // 모자: 눈이 덮이면 무슨 모자인지 알 수 없으니 눈을 뺀다
export const wood = film(std(), { ...DET('tWood', 'vec2(.9,.35)', '.9', '1.'), key: 'w' });
export const leafM = film(std({ map: TEX.leaves, alphaTest: 0.42 }), { rim: 0.12, back: 0.85, wind: 0.03, key: 'l', uni: { uMap: U.map }, fhead: 'uniform sampler2D uMap;', surf: ' { float lm = dot(diffuseColor.rgb, vec3(.3, .6, .1)), gn = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 6. + .25, 0., 1.) * step(diffuseColor.r, diffuseColor.g); float upN = dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)); float q = upN * .55 + .5 + (vn(vP * 1.3) - .5) * .5 + (smoothstep(.0, .35, lm) - .5) * .5; vec3 lf = mix(vec3(.026, .20, .115), vec3(.07, .36, .09), smoothstep(.34, .46, q)); lf = mix(lf, vec3(.30, .66, .12), smoothstep(.72, .86, q)); vec3 ot = diffuseColor.rgb * mix(vec3(.55, .6, .8), vec3(1.5, 1.35, 1.2), smoothstep(.45, .8, q)); diffuseColor.rgb = mix(ot, lf, gn); } { vec3 wq = cameraPosition - vViewPosition * mat3(viewMatrix); vec4 mc = texture2D(uMap, (wq.xz + 256.) / 512.); float sn = max(smoothstep(.62, .8, min(mc.r, mc.b)), uCover); if (sn > .01) { float up = dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)); float cv = smoothstep(.18, .5, up + (diffuseColor.g - .35) * .5 + (vn(wq * 1.6) - .5) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90, .95, 1.), cv * sn * .92); } }' });
{ const o = leafM.onBeforeCompile; leafM.onBeforeCompile = s => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <map_fragment>', 'float cd = length(vViewPosition), ig = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))); if (cd < 4.6 && ig > smoothstep(3., 4.6, cd)) discard; { float ft = dot(-vViewPosition, uFoc) / dot(uFoc, uFoc); if (ft < 1.05 && ig > smoothstep(1.3, 2.3, length(-vViewPosition - uFoc * ft))) discard; }\n#include <map_fragment>').replace('#include <common>', '#include <common>\nuniform vec3 uFoc;'); s.uniforms.uFoc = U.foc; }; }
// 카메라 앞을 가리는 것은 비치게(광산의 기둥, 등불, 돌). ds 는 카메라까지 거리
export const FADE = 'float ig = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))), ft = dot(-vViewPosition, uFoc) / dot(uFoc, uFoc); if (ig > smoothstep(.8, 1.9, ds) || (ft < .9 && ig > smoothstep(.75, 1.35, length(-vViewPosition - uFoc * ft)))) discard;';
export const mossM = film(std(), { key: 'rkm', surf: ' { vec3 wn = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); float mo = smoothstep(.42, .50, wn.y + (vn(vP * 4.2) - .5) * .8 + (vn(vP * 11.) - .5) * .3 - .12); float g = dot(diffuseColor.rgb, vec3(.33)); vec3 st = mix(vec3(.30, .38, .44), vec3(.72, .70, .64), smoothstep(.30, .62, vn(vP * vec3(3., 6., 3.)) + wn.y * .25)) * (.55 + g * 1.3); diffuseColor.rgb = mix(st, mix(vec3(.06, .34, .14), vec3(.26, .60, .14), smoothstep(.5, .8, wn.y + (vn(vP * 7.) - .5) * .5)), mo); }' });
const RD = DET('tClay', '.55', '.9', '.7'); export const rockM = film(std(), { ...RD, key: 'rk', uni: { uFoc: U.foc }, fhead: 'uniform vec3 uFoc;', surf: RD.surf + ` { float ds = length(vViewPosition); ${FADE} }` });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
glow.onBeforeCompile = s => { s.uniforms.uGlow = U.glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <opaque_fragment>', 'outgoingLight *= uGlow;\n#include <opaque_fragment>'); };
export const shine = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const gemOf = (key, fade) => { const gem = film(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.12, metalness: 0.25, emissive: '#ffffff', emissiveIntensity: 0 }), { rim: 1, back: 0.6, key, ...(fade && { uni: { uFoc: U.foc }, fhead: 'uniform vec3 uFoc;' }), surf: ' vec3 gc = diffuseColor.rgb;' + (fade ? ` { float ds = length(vViewPosition); ${FADE} }` : '') });
  const o = gem.onBeforeCompile; gem.onBeforeCompile = s => { o(s); s.uniforms.uGlow = U.glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <opaque_fragment>', 'outgoingLight += gc * uGlow * .55;\n#include <opaque_fragment>'); }; return gem; };
export const gem = gemOf('g'), gemF = gemOf('gf', 1); // gemF: 카메라를 가리면 비쳐 보인다(길 막은 얼음)
export const metal = film(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.28, metalness: 0.75 }), { rim: 0.8, back: 0, key: 'm' });

const C = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const shade = (c, k) => { C.set(c); if (k < 0) C.multiplyScalar(1 + k); else C.lerp(new THREE.Color('#ffffff'), k); return '#' + C.getHexString(); };
export const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const ICO = {}; function ico(det) { if (ICO[det]) return ICO[det]; const g = new THREE.IcosahedronGeometry(1, det).attributes.position; return ICO[det] = Array.from({ length: g.count }, (_, i) => V(g.getX(i), g.getY(i), g.getZ(i))); }

export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new THREE.Matrix4(); this.st = []; this.jit = 0.03; this.r = rng(7); this.q = 0; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)); this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), q, typeof s === 'number' ? V(s, s, s) : V(...s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  // 꼭짓점마다 위치, 방향, 색
  vtx(p, n, col, k = 1) { const w = V(...p).applyMatrix4(this.m), d = V(...n).transformDirection(this.m); this.p.push(w.x, w.y, w.z); this.n.push(d.x, d.y, d.z); C.set(col); this.c.push(C.r * k, C.g * k, C.b * k); }
  tri(a, b, c, col) { const A = V(...a), n = V(...b).sub(A).cross(V(...c).sub(A)).normalize().toArray(), k = 1 + (this.r() - 0.5) * 2 * this.jit; this.vtx(a, n, col, k); this.vtx(b, n, col, k); this.vtx(c, n, col, k); return this; }
  quad(a, b, c, d, col) { const A = V(...a), n = V(...b).sub(A).cross(V(...d).sub(A)).normalize().toArray(), k = 1 + (this.r() - 0.5) * 2 * this.jit; for (const v of [a, b, c, a, c, d]) this.vtx(v, n, col, k); return this; }
  // 모서리를 둥글린 상자
  box(w, h, d, col, { top = 1, topz = top, y = 0, cols, round } = {}) {
    const m = Math.min(w, h, d), b = round ?? Math.min(0.09, m * 0.22), hw = w / 2, hd = d / 2, k = cols || {}, tp = [1, topz]; if (m < 0.07 || !this.q) { const X = hw * top, Z = hd * topz, a = [-hw, y, -hd], e = [hw, y, -hd], c = [hw, y, hd], f = [-hw, y, hd], A = [-X, y + h, -Z], B = [X, y + h, -Z], D = [X, y + h, Z], E = [-X, y + h, Z]; this.quad(E, D, B, A, k.top || col); this.quad(a, e, c, f, col); this.quad(f, c, D, E, k.front || col); this.quad(e, a, A, B, k.back || col); this.quad(c, e, B, D, k.side || col); return this.quad(a, f, E, A, k.side || col); }
    const kk = 1 + (this.r() - 0.5) * 2 * this.jit, S = [hw, h / 2, hd], F = [[0, 1, 2, k.side], [2, 0, 1, k.front], [1, 2, 0, k.top]];
    for (const [ax, u, v, fc] of F) for (const s of [-1, 1]) { const cu = [-S[u], -S[u] + b, S[u] - b, S[u]], cv = [-S[v], -S[v] + b, S[v] - b, S[v]], colr = (ax === 2 && s < 0 ? k.back : ax === 1 && s < 0 ? k.bottom : fc) || col;
      const P = (i, j) => { const q = [0, 0, 0]; q[ax] = s * S[ax]; q[u] = cu[i]; q[v] = cv[j]; const c0 = q.map((x, t) => Math.max(-S[t] + b, Math.min(S[t] - b, x))), n = V(q[0] - c0[0], q[1] - c0[1], q[2] - c0[2]).normalize(), o = [c0[0] + n.x * b, c0[1] + n.y * b, c0[2] + n.z * b], t = (o[1] / S[1] + 1) / 2; return [[o[0] * (1 + (top - 1) * t), o[1] + S[1] + y, o[2] * (1 + (topz - 1) * t)], n.toArray()]; };
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i !== 1 && j !== 1) { } const a = P(i, j), e = P(i + 1, j), c = P(i + 1, j + 1), f = P(i, j + 1); for (const t of s > 0 ? [a, e, c, a, c, f] : [a, c, e, a, f, c]) this.vtx(t[0], t[1], colr, kk); } }
    return this;
  }
  // 고리를 이은 관. 고리 사이를 곡선으로 채운다
  loft(rings, n, colf, { cap = true, turn = 0, up, sub, sharp } = {}) {
    const f = typeof colf === 'function' ? colf : () => colf, N = Math.max(sharp ? n : 10, n), R0 = rings.map(r => ({ x: r.x || 0, y: r.y, z: r.z || 0, w: r.w, h: r.h })), sb = sharp ? 1 : sub || (rings.length > 2 ? 3 : 1), R = [], idx = []; for (let i = 0; i < R0.length - 1; i++) for (let s = 0; s < sb; s++) { const a = R0[Math.max(0, i - 1)], b = R0[i], c = R0[i + 1], d = R0[Math.min(R0.length - 1, i + 2)], t = s / sb, o = {}; for (const k in b) o[k] = cat(a[k], b[k], c[k], d[k], t); o.w = Math.max(0.004, o.w); o.h = Math.max(0.004, o.h); R.push(o); idx.push(i + t); } R.push(R0[R0.length - 1]); idx.push(R0.length - 1);
    const pts = R.map((r, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], t = V(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); let X = up ? V(...up).cross(t).normalize() : V(1, 0, 0); if (X.lengthSq() < 0.1) X = V(1, 0, 0); const Y = t.clone().cross(X).normalize(), len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1, sl = (a.w - b.w) / 2 / len, o = []; for (let j = 0; j <= N; j++) { const q = Math.PI / 2 + turn + j / N * Math.PI * 2, cx = Math.cos(q), cy = Math.sin(q); o.push([[r.x + X.x * cx * r.w / 2 + Y.x * cy * r.h / 2, r.y + X.y * cx * r.w / 2 + Y.y * cy * r.h / 2, r.z + X.z * cx * r.w / 2 + Y.z * cy * r.h / 2], [X.x * cx + Y.x * cy + t.x * sl, X.y * cx + Y.y * cy + t.y * sl, X.z * cx + Y.z * cy + t.z * sl], t]); } return o; });
    const colAt = (i, j) => { const a = Math.min(rings.length - 1, Math.floor(idx[i] + 1e-6)), u = f(a, 0, 0), v = f(a, 1, 0); return u === v ? u : mixc(u, v, 0.5); };
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < N; j++) { const A = pts[i][j], B = pts[i][j + 1], D = pts[i + 1][j + 1], E = pts[i + 1][j], ca = colAt(i, j), cb = colAt(i + 1, j); if (sharp) { this.quad(A[0], B[0], D[0], E[0], ca); continue; } for (const [q, c] of [[A, ca], [B, ca], [D, cb], [A, ca], [D, cb], [E, cb]]) this.vtx(q[0], q[1], c); }
    if (cap) for (const [i, s] of [[0, -1], [pts.length - 1, 1]]) { const r = R[i], t = pts[i][0][2], nn = [t.x * s, t.y * s, t.z * s], c = f(s < 0 ? 0 : rings.length - 1, 0, 2); if (r.w < 0.03) continue; for (let j = 0; j < N; j++) { this.vtx([r.x, r.y, r.z], nn, c); this.vtx(pts[i][j][0], nn, c); this.vtx(pts[i][j + 1][0], nn, c); } }
    return this;
  }
  // 고깔(지붕, 모자, 버섯갓). 옆면이 부드럽게 휜다
  umbrella(r, h, n, c1, c2, { y = 0, drop = 0, under = true, tip, curve = 0.25, inner } = {}) { const N = Math.max(4, n) <= 5 ? n * 2 : 16, M = 5, flat = n <= 4, col = t => tip && t > 0.45 ? mixc(c1, tip, (t - 0.45) / 0.55) : mixc(c2, c1, 0.5); const P = (t, a) => { const q = r * (1 - t) * (1 + curve * Math.sin(t * Math.PI) * 0.5) * (inner && t < 0.01 ? 1 : 1); return [Math.cos(a) * q, y + h * t + (t < 0.01 ? drop * 0.5 : 0), Math.sin(a) * q]; }; const nk = r / Math.hypot(r, h), nr = h / Math.hypot(r, h);
    for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, b = (j + 1) / N * Math.PI * 2, t0 = i / M, t1 = (i + 1) / M, nn = q => [Math.cos(q) * Math.abs(nr), nk * Math.sign(h), Math.sin(q) * Math.abs(nr)]; if (flat) { this.quad(P(t0, a), P(t0, b), P(t1, b), P(t1, a), j % 2 ? c1 : c2); continue; } for (const [t, q] of [[t0, a], [t0, b], [t1, b], [t0, a], [t1, b], [t1, a]]) this.vtx(P(t, q), nn(q), col(t)); }
    if (under) for (let j = 0; j < N; j++) this.tri([0, y + h * 0.18, 0], P(0, (j + 1) / N * Math.PI * 2), P(0, j / N * Math.PI * 2), shade(c1, -0.35)); return this; }
  // 울퉁불퉁한 공(바위, 구름, 열매)
  ball(r, c1, c2, { y = 0, x = 0, z = 0, spike = 0.05, det, sy = 1, seed = 1, rough = 0 } = {}) {
    const P = ico(det ?? (r > 1.2 ? 3 : r > 0.3 ? 2 : 1)), R = rng(seed * 13 + 1), o = [R() * 9, R() * 9, R() * 9], amp = rough || Math.min(0.12, spike), D = v => 1 + amp * (Math.sin(v.x * 3.1 + o[0]) * Math.sin(v.y * 2.7 + o[1]) + Math.sin(v.z * 3.7 + o[2]) * Math.cos(v.x * 2.3 + o[1]) + 0.5 * Math.sin(v.y * 6.1 + o[0]) * Math.sin(v.z * 5.3)); const pos = v => { const k = D(v) * r; return V(v.x * k, v.y * k * sy, v.z * k); }, e = 0.03;
    const N = v => { const t = Math.abs(v.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), a = V().crossVectors(t, v).normalize(), b = V().crossVectors(v, a), p = pos(v); return V().crossVectors(pos(v.clone().addScaledVector(a, e).normalize()).sub(p), pos(v.clone().addScaledVector(b, e).normalize()).sub(p)).normalize(); };
    for (const v of P) { const p = pos(v); this.vtx([p.x + x, p.y + y, p.z + z], N(v).toArray(), mixc(c1, c2, 0.5 + v.y * 0.45)); } return this;
  }
  // 나뭇잎 묶음 카드. uv 가 필요한 모형은 uv() 를 켠다
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2)); g.computeBoundingSphere(); return g; }
  mesh(mat = solid, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast && mat !== glow; m.receiveShadow = mat !== glow; return m; }
}
export const group = (...ch) => { const g = new THREE.Group(); for (const c of ch) if (c) g.add(c); return g; };

export function sign(text, { bg = '#c8502e', fg = '#fff8e8', w = 3.2, h = 0.95 } = {}) { // 둥근 나무 간판
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'), H = c.height, rr = (a, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, a, 512 - 2 * a, H - 2 * a, r); x.fill(); };
  rr(2, 40, '#5a3620'); rr(10, 34, '#a8703e'); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, shade(bg, 0.16)); g.addColorStop(1, shade(bg, -0.18)); rr(24, 24, g); x.font = `${H * 0.56}px Jua, "Noto Sans CJK KR", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(40,20,10,.5)'; x.fillText(text, 256, H * 0.56); x.fillStyle = fg; x.fillText(text, 256, H * 0.53);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const M = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, side: THREE.FrontSide, transparent: true, alphaTest: 0.4, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.28 })); M.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), M.material)); return M;
}
