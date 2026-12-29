// 물: 둘레의 산과 나무와 하늘이 비치고, 움직인 자리마다 물결이 퍼진다
import * as THREE from 'three';
// 먼바다의 큰 물결. 배(boat.js)와 그림이 같은 식을 쓴다. 고치면 아래 SWELL 도 함께. 돌려주는 값: [높이, x 기울기, z 기울기]
const SW3 = [[0.075, 0.03, 0.8, 0.55], [-0.045, 0.1, 1.05, 0.35], [0.16, -0.12, 1.6, 0.18]], sw = [0, 0, 0];
export const swell = (x, z, t, a = WU.uWv.value) => { sw[0] = sw[1] = sw[2] = 0; for (const [i, j, w, k] of SW3) { const p = x * i + z * j + t * w; sw[0] += Math.sin(p) * k * a; const c = Math.cos(p) * k * a; sw[1] += c * i; sw[2] += c * j; } const R = WU.uRg.value; if (R.w > 0.01) { const q = x * R.x + z * R.y - R.z, h = R.w * Math.exp(-q * q / RW), b = -2 * q / RW * h; sw[0] += h; sw[1] += b * R.x; sw[2] += b * R.y; } return sw; };
// 폭풍의 산 같은 물결 하나(storm.js): [가는 쪽 x, z, 마루의 자리, 높이]
const RW = 121; export const RIDGE = 'uniform vec4 uRg; vec3 ridge(vec2 p){ float q = dot(p, uRg.xy) - uRg.z, h = uRg.w * exp(-q * q / 121.); return vec3(h, -2. * q / 121. * h * uRg.xy); }';
export const SWELL = `vec3 swell(vec2 p, float t){ vec3 a = vec3(p.x * .075 + p.y * .03 + t * .8, p.x * -.045 + p.y * .1 + t * 1.05, p.x * .16 - p.y * .12 + t * 1.6), k = vec3(.55, .35, .18), s = sin(a) * k, c = cos(a) * k; return vec3(s.x + s.y + s.z, c.x * .075 - c.y * .045 + c.z * .16, c.x * .03 + c.y * .1 - c.z * .12); }`;
export const WAVES = 18; // 동시에 남아 있는 물결의 수
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
export const WU = { uWv: { value: 0.3 }, uRg: { value: new THREE.Vector4(1, 0, 0, 0) }, tR: { value: rt.texture }, mR: { value: new THREE.Matrix4() }, rl: { value: -99 }, wv: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, -99, 0)) } };
let at = 0, next = 0; const last = new THREE.Vector2();
export const ripple = (x, z, t, s = 1) => { WU.wv.value[at].set(x, z, t, s); at = (at + 1) % WAVES; };
// 헤엄치거나 걸을 때: 움직인 거리만큼 물결을 떨어뜨린다. 가만히 있으면 숨 쉬듯 가끔만
export function wade(x, z, t, on) { if (!on) return; const d = Math.hypot(x - last.x, z - last.y); if (d > 0.42) { ripple(x, z, t, Math.min(1, 0.55 + d)); last.set(x, z); next = t + 1.1; } else if (t > next) { ripple(x, z, t, 0.45); next = t + 1.1; } }
// 화면 안에 물이 있는지 드문드문 짚어 본다. 없으면 비치는 그림을 그리지 않는다
let see = 0, cnt = 0, lx = 0, lz = 0; const F = new THREE.Vector3();
export function inView(cam, heightAt, waterAt) { const c = cam.position; if (cnt++ % 8 && Math.hypot(c.x - lx, c.z - lz) < 6) return see; lx = c.x; lz = c.z; see = 0; cam.getWorldDirection(F); const a = Math.atan2(F.x, F.z), h = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.15; for (let i = -4; i <= 4 && !see; i++) for (const d of [3, 7, 13, 22, 34, 50, 72, 100]) { const x = c.x + Math.sin(a + h * i / 4) * d, z = c.z + Math.cos(a + h * i / 4) * d; const y = waterAt(x, z); if (heightAt(x, z) < y - 0.1) { let ok = 1; for (let k = 1; k < 9 && ok; k++) { const u = k / 9; if (heightAt(c.x + (x - c.x) * u, c.z + (z - c.z) * u) > c.y + (y - c.y) * u + 0.3) ok = 0; } if (ok) { see = 1; break; } } } return see; }
export const MR = { pass: 0 }; // 지금 비친 풍경을 그리는 중인가(털을 적게 그린다)
const vc = new THREE.PerspectiveCamera(), P = new THREE.Vector3(), P0 = new THREE.Vector3(), Q = new THREE.Vector3(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
// 물 아래에서 올려다본 것처럼 한 번 더 그려 둔다. k: 화면 크기의 몇 배로 그릴지(작을수록 가볍다)
export function mirror(ren, scene, cam, y, k, hide, lod) {
  if (!k || cam.position.y < y + 0.05) { WU.rl.value = -99; return; } const s = ren.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(64, s.x * k | 0), H = Math.max(64, s.y * k | 0); if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
  P.setFromMatrixPosition(cam.matrixWorld); P0.copy(P); Q.set(0, 0, -1).transformDirection(cam.matrixWorld); vc.position.set(P.x, 2 * y - P.y, P.z); vc.up.set(0, 1, 0).transformDirection(cam.matrixWorld); vc.up.y *= -1; Q.y *= -1; vc.lookAt(Q.add(vc.position)); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); WU.mR.value.copy(BIAS).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  pl.setFromNormalAndCoplanarPoint(Q.set(0, 1, 0), P.set(0, y - 0.05, 0)).applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vc.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert(); // 물 아래의 것은 그리지 않는다
  const h = hide.filter(o => o.visible); for (const o of scene.children) if (o.visible && o.isGroup && (o.position.x || o.position.z) && Math.hypot(o.position.x - P0.x, o.position.z - P0.z) > 62) h.push(o); /* 멀리 있는 작은 물건은 물결에 묻혀 보이지 않는다 */ const sh = ren.shadowMap.autoUpdate, t = ren.getRenderTarget(); for (const o of h) o.visible = false; ren.shadowMap.autoUpdate = false; MR.pass = 1; lod?.(1); try { ren.setRenderTarget(rt); ren.clear(); ren.render(scene, vc); } finally { MR.pass = 0; lod?.(0); ren.setRenderTarget(t); ren.shadowMap.autoUpdate = sh; for (const o of h) o.visible = true; } WU.rl.value = y;
}
export const FRAG = `uniform float t; uniform vec3 sun; uniform vec3 sc; uniform vec3 sky; uniform vec3 top; uniform vec3 fogC; uniform float light; uniform float lv; uniform float fd; uniform sampler2D tN; uniform sampler2D tH; uniform sampler2D tR; uniform mat4 mR; uniform float rl; uniform vec4 wv[${WAVES}]; uniform vec3 foc; uniform vec3 uIs; varying vec3 w; varying vec2 wG;
void main(){ vec2 p = w.xz; float dd = length(cameraPosition - w), lod = smoothstep(240., 30., dd);
 vec2 a = texture2D(tN, p * .05 + vec2(t * .011, t * .007)).rg - .5, b = texture2D(tN, p.yx * .12 - vec2(t * .016, t * .010)).rg - .5, c3 = texture2D(tN, p * .31 + vec2(-t * .03, t * .022)).rg - .5; vec3 e = texture2D(tN, p * .012 + t * .003).rgb;
 vec2 g = (a * .5 + b * .42 + c3 * .2 * smoothstep(60., 5., dd)) * lod + (e.rg - .5) * .22 - wG * 1.5; float cr = 0.;
 // 물결: 떨어진 자리에서 고리로 퍼지며 잦아든다. 겹치면 뒤로 V자 물길이 생긴다
 float rg = length(p - foc.xy); if (rg < 13.) for (int i = 0; i < ${WAVES}; i++) { vec4 o = wv[i]; float ag = t - o.z; if (ag > 3.2 || ag < 0.) continue; vec2 dv = p - o.xy; float r = length(dv) + 1e-4, ph = r - ag * 1.35 - .18, en = exp(-ph * ph * 7.) * exp(-ag * 1.25) * o.w * smoothstep(0., .15, ag); g += dv / r * sin(ph * 8.5) * en * .85; cr += cos(ph * 8.5) * en; }
 vec3 n = normalize(vec3(g.x, 1.5, g.y)), v = normalize(cameraPosition - w); float nv = max(0., dot(n, v)), f = .05 + .95 * pow(1. - nv, 3.2);
 vec2 uv = (p - uIs.xy) / uIs.z + .5, hs = texture2D(tH, clamp(uv, 0., 1.)).rg * 42.5; float h = lv > 5. ? hs.g + 16. : hs.r - 10.; if (max(abs(uv.x - .5), abs(uv.y - .5)) > .498) h = -10.; float d = lv - h;
 vec3 body = mix(vec3(.22, .74, .64), mix(vec3(.030, .42, .50), vec3(.012, .19, .34), smoothstep(2.2, 7.5, d)), smoothstep(.15, 2.8, d)) * light; body += vec3(.05, .22, .18) * light * max(0., cr) * .5;
 vec3 rf = reflect(-v, n); vec3 rc = mix(sky, top, smoothstep(0., .6, abs(rf.y)));
 if (abs(rl - lv) < .01) { vec4 q = mR * vec4(w, 1.); vec2 ru = q.xy / q.w + n.xz * vec2(.16, .24) * smoothstep(0., 2., d); vec3 m = texture2D(tR, clamp(ru, .002, .998)).rgb; m += texture2D(tR, clamp(ru + vec2(0., .006), .002, .998)).rgb; m *= .5; rc = (m.r + m.g + m.b > .004 && m.r + m.g + m.b < 60.) ? m : rc; }
 vec3 c = mix(body, rc, clamp(f * 1.25 + .16, 0., .94)); vec3 hv = normalize(v + normalize(sun)); c += sc * (pow(max(0., dot(n, hv)), 420.) * mix(4., .9, clamp(abs(cr) * 2.5, 0., 1.)) + pow(max(0., dot(n, hv)), 60.) * .12);
 float ca = pow(max(0., 1. - abs(a.r + b.g + c3.r * .6) * 2.2), 6.) * smoothstep(3., .3, d) * lod; c += vec3(.35, .5, .42) * light * max(0., ca) * .35; // 얕은 바닥에 어른거리는 빛
 float wl = sin(d * 5.5 + t * 1.1 + e.g * 9.); float fm = smoothstep(.42, .06, d + (a.r + b.g) * .7) * .85 + smoothstep(.8, .99, wl) * smoothstep(1.7, .4, d) * smoothstep(.0, .2, b.g + .05) * .6; fm += smoothstep(.62, 1.15, cr + c3.g * 1.2) * .5 + foc.z * smoothstep(.75, .35, rg + (c3.r + b.r) * .9) * .45 + smoothstep(2.3, 4.4, w.y - lv + (c3.r + b.g + a.r) * 2.6) * .75; fm = clamp(fm, 0., 1.);
 c = mix(c, vec3(.95, 1., 1.) * light, fm * .75); c = mix(c, fogC, 1. - exp(-dd * dd * fd * fd));
 gl_FragColor = vec4(c, clamp(mix(.28, .93, smoothstep(.0, 2.6, d)) + f * .5 + fm * .3, 0., 1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
