// 창 안의 큰 3D 그림: 창이 열려 있는 동안 물건 하나를 천천히 돌려 보여 준다(입어 보기, 도감, 펫). 끌면 직접 돌린다
import * as THREE from 'three';
import { ren, scene as world, clamp } from './engine.js';
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.05, 200), key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(2.5, 4, 4); sc.add(new THREE.HemisphereLight('#ffffff', '#9aa694', 2.1), key);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0f1a18', transparent: true, opacity: 0.16, depthWrite: false })); floor.position.y = 0.005; sc.add(floor);
let V = null; const cc = new THREE.Color();
// view(캔버스, 물건, { y 바라보는 높이, d 거리, yaw, spin 도는 빠르기, bg 바탕색, base 바닥 원의 크기, tick(dt) })
export function view(cv, o, { y = 0.75, d = 4, yaw = 0.5, spin = 0.45, bg = '#cfe0c4', base = 0.7, tick = null } = {}) { viewOff(); V = { cv, o, y, d, a: yaw, spin, bg, base, tick, x: cv.getContext('2d') }; sc.add(o); if (cv.dataset.v) return V; cv.dataset.v = 1; let px = null; cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { px = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (px === null || !V) return; V.a -= (e.clientX - px) * 0.012; px = e.clientX; V.hold = 2; }); const up = () => { px = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); return V; }
export function viewOff() { if (!V) return; sc.remove(V.o); V.off?.(); V = null; }
export const viewing = () => V;
export function drawView(dt) {
  if (!V) return; if (!V.cv.isConnected) return viewOff(); const r = V.cv.getBoundingClientRect(); if (r.width < 4) return; const pr = ren.getPixelRatio(), W = Math.min(ren.domElement.width, Math.round(r.width * pr)), H = Math.min(ren.domElement.height, Math.round(r.height * pr)); if (V.cv.width !== W || V.cv.height !== H) { V.cv.width = W; V.cv.height = H; }
  V.hold = Math.max(0, (V.hold || 0) - dt); if (!V.hold) V.a += V.spin * dt; V.tick?.(dt); const d = V.d * Math.max(1, 0.68 * H / W); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(Math.sin(V.a) * d, V.y + d * 0.13, Math.cos(V.a) * d); cam.lookAt(0, V.y, 0); key.position.set(Math.sin(V.a + 0.6) * 4, 4, Math.cos(V.a + 0.6) * 4); floor.scale.setScalar(V.base); sc.environment = world.environment; sc.background = cc.set(V.bg);
  const w = W / pr, h = H / pr; ren.setRenderTarget(null); ren.setViewport(0, 0, w, h); ren.setScissor(0, 0, w, h); ren.setScissorTest(true); const sh = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.clear(); ren.render(sc, cam); ren.shadowMap.autoUpdate = sh; V.x.drawImage(ren.domElement, 0, ren.domElement.height - H, W, H, 0, 0, W, H); ren.setScissorTest(false); ren.setViewport(0, 0, innerWidth, innerHeight);
}
