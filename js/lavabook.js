// 검은 바위 벌과 불씨 화산의 표(화면 없음): 길, 층층 턱, 용암이 흐르는 자리, 바람 기둥, 유적과 광산의 자리. 자리는 섬 가운데에서 잰 값이다. 균형 조정은 여기
import { ss, mesa } from './land.js';
const { hypot, max, min, sin, cos } = Math, mix = (a, b, t) => a + (b - a) * t;
export const PORT = { x: 186, z: 4 }, CAMP2 = { x: 150, z: 10, y: 7 }; // 안쪽 항구와 두 번째 야영지
// 길: [x, z, 높이]. 땅을 이 높이로 다듬는다
export const WAYS = [
  [[182, 4, 1.5], [165, 6, 3], [150, 10, 7], [138, 14, 12.5]],
  [[138, 14, 12.5], [147, -14, 16.5], [144, -44, 19], [130, -78, 19], [108, -112, 18], [84, -138, 17]],
  [[138, 14, 12.5], [142, 44, 16.5], [128, 78, 16], [96, 100, 16], [62, 110, 16]],
  [[62, 110, 16], [60, 86, 17.5], [62, 68, 20]],
  [[91, 4, 83], [84, -2, 77], [77, -7, 70]]];
// 화산의 턱: 바람 기둥을 타고 하나씩 오른다. 셋째는 분화구로 들어가는 문이다
export const STEP = [{ x: 119, z: 20, r: 7, y: 34 }, { x: 110, z: -14, r: 7, y: 56 }, { x: 92, z: 4, r: 5.5, y: 83 }];
// 뜨거운 바람 기둥: 바닥에서 h 만큼 솟는다. on, off 는 솟는 때와 쉬는 때(초). 0 이면 늘 솟는다
export const WIND = [{ x: 132, z: 21, h: 36, on: 0 }, { x: 114, z: 15, h: 38, on: 6, off: 2.6 }, { x: 107, z: -9, h: 44, on: 5, off: 3 }, { x: 83, z: -34, h: 62, on: 0 }, { x: 152, z: -50, h: 32, on: 0 }, { x: 120, z: 98, h: 30, on: 5, off: 2.6 }];
// 용암: [x, z, 높이], w 는 반너비. 점과 점 사이를 이어 흐른다
export const FLOW = [
  { w: 3.4, p: [[92, 17, 66], [102, 30, 42], [112, 44, 26], [122, 57, 18], [135, 66, 15.6], [150, 80, 12], [165, 90, 5], [180, 98, -1.5]] },
  { w: 3.4, p: [[64, -64, 74], [68, -80, 48], [74, -95, 30], [83, -110, 19], [96, -125, 16.6], [104, -141, 12], [110, -157, 4], [115, -172, -2]] }];
export const POOL = [{ x: 62, z: -20, r: 9.5, y: 70 }, { x: 112, z: 124, r: 10, y: 15.4, isle: 2.4 }, { x: 54.6, z: 53.4, r: 5, y: 19.8, isle: 1.5 }]; // 분화구의 못, 알이 잠든 못, 별고리 유적의 못
// 저절로 굳는 길목: 흐름 번호와 자리. 물도 얼음도 없는 사람도 기다리면 건널 수 있다. T 초마다 on 초 동안 굳는다
export const FORD = [{ x: 135, z: 66, r: 4.6, T: 16, on: 6 }, { x: 96, z: -125, r: 4.6, T: 16, on: 6 }];
export const HARD = 8, BARREL = [[141, 58], [127, 74], [106, -112], [88, -133], [102, 112], [122, 116], [84, -14], [70, -38], [52, -40], [40, -14], [66, 4], [71, 74]]; // 굳어 있는 시간, 물통이 놓인 곳
export const TWO = { x: 84, z: -138, ry: -0.9, y: 17 }, THREE_ = { x: 62, z: 60, ry: 0.12, y: 20 }, TOWER2 = { x: 158, z: -58, up: 13 }; // 거북의 유적, 별고리 유적, 두 번째 바람탑
export const OBS = { a: [60, 112], b: [46, 132], x: 42, z: 138, r: 9, y: 12.5 }; // 불씨 광산: 어귀, 목, 방의 가운데
// 흑요석이 솟은 자리와 광산 안의 광석(가운데에서 잰 방향과 거리)
export const OBSI = [[143, 52], [125, 70], [146, 90], [114, 54], [98, 108], [122, 112], [76, 82], [104, -120], [91, -118], [60, -118], [140, -70], [116, -100], [50, -8], [74, -36], [52, 104]], ORES = [['obsid', 0.4, 7.2], ['gold', 1.5, 7], ['dia', 2.3, 7.4], ['obsid', 3.1, 7.2], ['gold', 3.9, 7.2], ['dia', 4.7, 6.8]];
export const off = { pool0: 0 }; // 부글을 이기면 분화구의 못은 용암이 아니다
export const seg3 = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return [hypot(x - a[0] - dx * t, z - a[1] - dz * t), mix(a[2], b[2], t), t]; };
// 용암 위인가: [가운데에서 떨어진 정도(1 이 가장자리), 용암의 높이]. 아니면 null
export function lavaAt(x, z) { let b = null; for (const f of FLOW) for (let i = 0; i < f.p.length - 1; i++) { const [d, y] = seg3(x, z, f.p[i], f.p[i + 1]); if (d < f.w && (!b || d / f.w < b[0])) b = [d / f.w, y]; } for (const p of POOL) { if (off.pool0 && p === POOL[0]) continue; const d = hypot(x - p.x, z - p.z); if (d < p.r && !(p.isle && d < p.isle)) { const k = p.isle ? max(d / p.r, 1 - (d - p.isle) / 2) : d / p.r; if (!b || k < b[0]) b = [k, p.y]; } } return b; }
const DIP = 0.5; // 용암 바닥은 물낯보다 이만큼 낮다
// 땅 다듬기: emberbook.js 의 embH 가 끝에서 부른다
export function carve(x, z, h, noise) {
  if (x < 20) return h; { const m = mesa(x, z, OBS.x, OBS.z, 24, 11, 5, 0.2, 77); h += m; const g = hypot(x - OBS.x, z - OBS.z), e = seg3(x, z, [...OBS.a, 15.6], [...OBS.b, OBS.y]); if (e[0] < 6 || g < 14) h = min(h, mix(g < OBS.r ? OBS.y : e[1], h, min(ss(2.8, 4.8, e[0]), ss(OBS.r, OBS.r + 2.4, g)))); }
  for (const f of FLOW) { let b = null; for (let i = 0; i < f.p.length - 1; i++) { const q = seg3(x, z, f.p[i], f.p[i + 1]); if (!b || q[0] < b[0]) b = q; } const w = f.w; if (b[0] < w + 9) { h = mix(h, b[1] + 0.35, 1 - ss(w + 1.4, w + 9, b[0])); h = min(h, mix(b[1] - DIP, h, ss(w - 1.1, w + 0.5, b[0]))); } }
  for (const s of STEP) { const d = hypot(x - s.x, z - s.z) + (noise(x * 0.3, z * 0.3) - 0.5) * 1.6; if (d < s.r + 5) h = mix(h, s.y, 1 - ss(s.r, s.r + 4, d)); }
  for (const w of WAYS) { let b = null; for (let i = 0; i < w.length - 1; i++) { const q = seg3(x, z, w[i], w[i + 1]); if (!b || q[0] < b[0]) b = q; } if (b[0] < 9) { let k = 1 - ss(2.8, 9, b[0]); for (const f of FLOW) for (let i = 0; i < f.p.length - 1; i++) k *= ss(f.w + 0.2, f.w + 2.6, seg3(x, z, f.p[i], f.p[i + 1])[0]); h = mix(h, b[1], k); } }
  const pad = (p, r, e, y) => { const d = hypot(x - p.x, z - p.z); if (d < e) h = mix(h, y, 1 - ss(r, e, d)); }; pad(CAMP2, 7, 13, CAMP2.y); pad(TWO, 13, 20, TWO.y); pad(THREE_, 13, 20, THREE_.y);
  h += TOWER2.up * (1 - ss(3.4, 6, hypot(x - TOWER2.x, z - TOWER2.z) + (noise(x * 0.4, z * 0.4) - 0.5) * 1.4));
  for (const p of POOL) { const d = hypot(x - p.x, z - p.z); if (d < p.r + 6) { h = mix(h, p.y + 0.35, 1 - ss(p.r + 1, p.r + 6, d)); h = min(h, mix(p.y - DIP, h, ss(p.r - 1.2, p.r + 0.4, d))); if (p.isle) h = max(h, p.y + 0.5 - 1.4 * ss(p.isle - 0.4, p.isle + 0.8, d)); } }
  const s = seg3(x, z, [170, 4, 1.6], [206, 4, 1.6]); if (s[0] < 17) h = min(h, mix(1.6 - max(0, x - 181) * 0.17, h, ss(8, 17, s[0]))); return h;
}
export const polar = (c, a, r) => [c.x + sin(a) * r, c.z + cos(a) * r];
