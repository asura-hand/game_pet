// 불씨섬의 표와 땅(화면 없음): 높이, 지역, 길, 물건의 자리, 물때. 균형 조정은 여기. 자리는 섬 가운데에서 잰 값이고 순서가 곧 번호다(뒤에만 더한다)
import { noise, fbm, ss, mesa, DEEP, TAU } from './land.js'; import * as Lv from './lavabook.js';
const { sin, cos, hypot, atan2, min, max, abs, PI } = Math; export const CX = 1150, CZ = 300, at = (x, z, o) => ({ x: CX + x, z: CZ + z, ...o });
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); }, mix = (a, b, t) => a + (b - a) * t;
// ---------- 자리 ----------
export const PIER = at(-181, 14), CAMP = at(-150, 8); // 다리와 야영지
export const VOL = { x: 62, z: -20, r: 94, rim: 35, y: 70 }; // 화산: 꼭대기는 움푹하다
export const INLET = [[-196, -114], [-112, -62]], LAGOON = { x: -90, z: -12, r: 16 }, CAVE = { a: [-150, 156], b: [-108, 114], x: -104, z: 110, r: 9 }; // 좁은 바닷길, 밀림의 연못, 물때 동굴
export const HEAD = { x: -138, z: -118 }, TEMPLE = { x: -38, z: -58 }, TOWER = { x: -6, z: 18 }; // 덩굴 너머의 언덕, 밀림의 유적, 바람탑
// 나무 위 집: x, z, 바닥 높이(땅에서). 다리는 두 집을 잇는다
export const DECK = [[-60, 34, 9], [-41, 50, 10.5], [-56, 71, 11.5], [-32, 78, 13], [-15, 58, 11.5]], SPAN = [[0, 1], [1, 2], [2, 3], [1, 4], [3, 4]], DR = 3.3;
// 튕겨 오르는 큰 잎: x, z, 오르는 빠르기
export const LEAF = [[-67, 27, 22.5], [-24, 70, 26], [-120, -100, 21], [-62, -66, 23], [-12, -84, 21], [-111, 29, 21]];
// 덩굴: 두 기슭 a, b 와 매달린 높이
export const VINE = [{ a: [-131, -89], b: [-145, -67], h: 13 }, { a: [-103, -23], b: [-89, -13], h: 12 }, { a: [-80, 4], b: [-88, -9], h: 12 }];
// 몬스터 진지. lv 는 권장 레벨
export const CAMPS = [{ x: -150, z: -38, lv: 21 }, { x: -152, z: 72, lv: 24 }, { x: -66, z: -104, lv: 27 }, { x: -20, z: 122, lv: 29 }, { x: 0, z: -30, lv: 31 }, { x: 134, z: -92, lv: 34, y: 18 }, { x: 110, z: 86, lv: 36, y: 16 }, { x: 82, z: 128, lv: 38, y: 16.5 }];
const PATH = [[[-181, 14], [-150, 8]], [[-150, 8], [-110, 16]], [[-110, 16], [-66, 30]], [[-150, 8], [-150, -38]], [[-150, -38], [-142, -62]], [[-150, 8], [-152, 72]], [[-152, 72], [-146, 128]], [[-110, 16], [-104, -30]], [[-104, -30], [-52, -52]], [[-52, -52], [-66, -104]], [[-52, -52], [0, -30]], [[-66, 30], [-40, 24]], [[-40, 24], [-10, 14]], [[-46, 58], [-20, 122]], [[-66, 30], [-46, 58]]];
// 보물 상자: camp 진지, dk 나무 위 집, 나머지는 땅. 유적과 동굴의 것은 그곳을 열어야 닿는다
export const CH = [...CAMPS.slice(0, 5).map((c, i) => ({ x: c.x + 2.6, z: c.z + 0.6, camp: i })), { x: -30.4, z: 79.6, dk: 3 }, { x: -57.8, z: 72.4, dk: 2 }, { x: LAGOON.x, z: LAGOON.z }, { x: HEAD.x - 2, z: HEAD.z + 1 }, { ruin: 1, big: 1 }, { x: CAVE.x + 3.6, z: CAVE.z - 4.4, big: 1 }, { x: -118, z: 34 }, { x: -76, z: -72 }, ...CAMPS.slice(5).map((c, i) => ({ x: c.x + 2.6, z: c.z + 0.6, camp: i + 5 })), { two: 1, big: 1 }, { three: 1, big: 1 }, { x: Lv.OBS.x - 2.6, z: Lv.OBS.z + 3.4, big: 1 }, { x: 113, z: -17 }, { x: 30, z: -22 }, { x: 62, z: -166 }, { x: 62, z: 164 }, { x: 171, z: -30 }];
// 정령: 이끼 돌(stone)이나 바람개비(wheel)
export const SP = [{ k: 'stone', x: -168, z: 112 }, { k: 'wheel', x: TOWER.x + 2.2, z: TOWER.z + 1.6 }, { k: 'stone', x: -78, z: 10 }, { k: 'wheel', x: -13.2, z: 56.2, dk: 4 }, { k: 'stone', x: CAVE.x - 4.6, z: CAVE.z + 2.4 }, { k: 'wheel', x: HEAD.x + 3, z: HEAD.z - 3 }, { k: 'stone', x: 163, z: 31 }, { k: 'wheel', x: Lv.TOWER2.x + 2.2, z: Lv.TOWER2.z + 1.4 }, { k: 'stone', x: 46, z: -42 }, { k: 'wheel', x: 94, z: -32 }];
// 유적의 방향과 봉인의 자리(유적에서 잰 값). 돌새의 b 는 처음에 보는 쪽(90도씩)
export const RUIN = { ry: -1.166, plate: [-5.2, 5], fire: [[-3.6, -0.5], [3.6, -0.5]], bird: [[3.4, 5.4, 1], [6.4, 2.6, 3], [-1, 8.6, 2]], ember: [-8.6, 7.2] };
export const inRuin = (x, z) => { const s = sin(RUIN.ry), c = cos(RUIN.ry); return { x: CX + TEMPLE.x + x * c + z * s, z: CZ + TEMPLE.z - x * s + z * c }; };
// 새 동물: 수달이 나오는 바닷가, 앵무새의 노래 꽃밭, 원숭이가 달아나는 길
export const OTTER = [[-167, 40], [-163, 52], [-165, 27]], SONG = { x: -92, z: 62, fl: [[-88.6, 65.4], [-92, 67.2], [-95.6, 65]] }, CHASE = [[-116, 4], [-108, 22], [-96, 34], [-80, 26], [-66, 40], [-50, 34], [-40, 46]];
export const PALMS = [[-168, 26], [-170, -8], [-166, -26], [-163, 46], [-160, 62], [-156, -52], [-164, 88], [-120, -110]]; // 야자열매가 떨어져 있는 곳
export const GAME = { x: -160, z: 30, crab: [[-150, 36], [-146.5, 41], [-151, 45]] }; // 나무 게 맞히기
// ---------- 땅 ----------
const rockK = (x, z) => ss(-4, 5, x * 0.9 + z * 0.12 - 24 + (noise(x * 0.045 + 7, z * 0.045 + 90) - 0.5) * 26); // 0 밀림, 1 검은 바위 벌
export function embH(X, Z) {
  const x = X - CX, z = Z - CZ, r = hypot(x, z); if (r > 224) return DEEP; const an = atan2(z, x), dw = Math.exp(-(((abs(an) - PI) / 0.16) ** 2)); const coast = mix(188 + (noise(cos(an) * 2.6 + 70, sin(an) * 2.6 + 20) - 0.5) * 34, 181, dw), k = rockK(x, z);
  let h = 5.6 + (fbm(x * 0.021 + 11, z * 0.021 + 3) - 0.45) * 12 + (fbm(x * 0.06, z * 0.06 + 30) - 0.5) * 2.6; h = 1.5 + (max(2.2, h) - 1.5) * ss(coast - 8, coast - 46, r); h = mix(h, 17 + (fbm(x * 0.03 + 50, z * 0.03) - 0.45) * 12, k);
  { const q = hypot(x - VOL.x, z - VOL.z) * (1 + (noise(cos(atan2(z - VOL.z, x - VOL.x)) * 3 + 5, sin(atan2(z - VOL.z, x - VOL.x)) * 3 + 5) - 0.5) * 0.26), c = 1 - q / VOL.r; if (c > 0) { h += 140 * Math.pow(c, 1.45) + (fbm(x * 0.07, z * 0.07 + 9) - 0.5) * 9 * ss(0, 0.3, c); h = mix(VOL.y, h, ss(VOL.rim - 7, VOL.rim, q)); } }
  h += mesa(x, z, HEAD.x, HEAD.z, 15, 8, 4, 0.25, 71) + mesa(x, z, CAVE.x, CAVE.z, 27, 14, 5, 0.2, 72) + mesa(x, z, -118, 34, 6, 7, 3.4, 0.3, 73) + mesa(x, z, -76, -72, 7, 9, 4, 0.3, 74) + mesa(x, z, -168, 112, 5, 6, 3, 0.3, 75);
  const pad = (p, q, e, y) => { const d = hypot(x - p.x, z - p.z); if (d < e) h = mix(h, y, 1 - ss(q, e, d)); };
  pad({ x: -150, z: 8 }, 9, 18, 2.2); pad(TEMPLE, 13, 21, 6); pad(TOWER, 7, 15, 7); CAMPS.forEach((c, i) => pad(c, 7, 13, c.y ?? (i < 2 ? 2 : 6))); DECK.forEach(d => pad({ x: d[0], z: d[1] }, 3, 9, 6)); LEAF.forEach((d, i) => i !== 2 && pad({ x: d[0], z: d[1] }, 2.4, 6, 5.4)); h += 17 * (1 - ss(3.4, 6.2, hypot(x - TOWER.x, z - TOWER.z) + (noise(x * 0.4, z * 0.4) - 0.5) * 1.4));
  { const d = hypot(x - LAGOON.x, z - LAGOON.z) + (noise(x * 0.12, z * 0.12) - 0.5) * 5; if (d < 32) { h = mix(h, 2.4, 1 - ss(LAGOON.r, LAGOON.r + 10, d)); h = mix(h, -3, 1 - ss(LAGOON.r - 6, LAGOON.r + 1, d)); h = max(h, 2.1 * (1 - ss(2.4, 6, hypot(x - LAGOON.x, z - LAGOON.z))) - 3.2 * ss(4, 9, hypot(x - LAGOON.x, z - LAGOON.z))); } }
  const c = ss(coast + 16, coast - 15, r); h = DEEP + (h - DEEP) * c; const d = seg(x, z, ...INLET); if (d < 14) { h = mix(h, 4.2, (1 - ss(9, 14, d)) * ss(-1, 3, h)); h = min(h, mix(-3.8, h, ss(4.6, 8.4, d))); }
  { const g = hypot(x - CAVE.x, z - CAVE.z), e = seg(x, z, CAVE.a, CAVE.b); if (e < 6 || g < 14) h = min(h, mix(0.45, h, min(ss(2.8, 4.6, e), ss(CAVE.r, CAVE.r + 2.4, g)))); }
  return Lv.carve(x, z, h, noise);
}
export const bio = (X, Z) => rockK(X - CX, Z - CZ) > 0.5 ? 7 : 6;
export const road = (X, Z) => { const x = X - CX, z = Z - CZ; let k = 0; for (const [a, b] of PATH) { const d = seg(x + (noise(x * 0.06, z * 0.06) - 0.5) * 7, z + (noise(x * 0.06 + 9, z * 0.06) - 0.5) * 7, a, b); k = max(k, 1 - ss(0.9, 2.1, d + (noise(x * 0.35 + 9, z * 0.35) - 0.5) * 1.2)); } for (const w of Lv.WAYS) for (let i = 0; i < w.length - 1; i++) k = max(k, 1 - ss(1, 2.4, seg(x + (noise(x * 0.06, z * 0.06) - 0.5) * 3, z, w[i], w[i + 1]) + (noise(x * 0.35 + 9, z * 0.35) - 0.5) * 1.4)); for (const c of CAMPS) k = max(k, 1 - ss(4.5, 6.5, hypot(x - c.x, z - c.z) + (noise(x * 0.3, z * 0.3) - 0.5) * 2)); k = max(k, 1 - ss(4.5, 6.5, hypot(x + 150, z - 8)), 1 - ss(11, 13, hypot(x - TEMPLE.x, z - TEMPLE.z)), 1 - ss(CAVE.r, CAVE.r + 2, hypot(x - CAVE.x, z - CAVE.z))); return k; };
// 나무와 바위를 심지 않는 곳
export const keep = [[-181, 14, 9], [-150, 8, 11], [TEMPLE.x, TEMPLE.z, 14], [TOWER.x, TOWER.z, 9], [Lv.TWO.x, Lv.TWO.z, 18], [Lv.THREE_.x, Lv.THREE_.z, 17], [Lv.TOWER2.x, Lv.TOWER2.z, 8], [Lv.OBS.x, Lv.OBS.z, 14], [Lv.CAMP2.x, Lv.CAMP2.z, 13], [Lv.PORT.x - 10, Lv.PORT.z, 13], ...Lv.STEP.map(q => [q.x, q.z, q.r + 2]), ...Lv.WIND.map(q => [q.x, q.z, 5]), ...Lv.POOL.map(q => [q.x, q.z, q.r + 4]), ...Lv.OBSI.map(q => [...q, 3]), ...Lv.BARREL.map(q => [...q, 2.6]), ...Lv.FLOW.flatMap(f => f.p.flatMap((q, i) => [0, 0.25, 0.5, 0.75].map(k => { const n = f.p[i + 1] || q; return [mix(q[0], n[0], k), mix(q[1], n[1], k), f.w + 3.4]; }))), [CAVE.x, CAVE.z, 13], [GAME.x, GAME.z, 5], [SONG.x, SONG.z + 1.5, 7], ...GAME.crab.map(q => [...q, 4]), [(GAME.x + GAME.crab[0][0]) / 2, 34, 5], ...CAMPS.map(c => [c.x, c.z, 8]), ...DECK.map(d => [d[0], d[1], 6]), ...LEAF.map(d => [d[0], d[1], 4.5]), ...VINE.flatMap(v => [[...v.a, 4], [...v.b, 4], [(v.a[0] + v.b[0]) / 2, (v.a[1] + v.b[1]) / 2, 7]])].map(([x, z, r]) => [CX + x, CZ + z, r]);
// ---------- 물때 ---------- 하루에 두 번 물이 빠진다. clock 은 하루의 때(0~480). 1 은 가득 참, 0 은 다 빠짐
export const now = { t: 1 }, inTide = (x, z) => { if (hypot(x - CAVE.x, z - CAVE.z) < CAVE.r + 2.6) return 2; const dx = CAVE.b[0] - CAVE.a[0], dz = CAVE.b[1] - CAVE.a[1], t = ((x - CAVE.a[0]) * dx + (z - CAVE.a[1]) * dz) / (dx * dx + dz * dz); return t > 0.42 && t < 1.1 && seg(x, z, CAVE.a, CAVE.b) < 4.7 ? 1 : 0; };
export const wat = (X, Z) => now.t > 0.02 && inTide(X - CX, Z - CZ) ? TIDEY * now.t : 0;
export const DAY = 480, tide = c => { const k = 0.5 + 0.5 * cos((c / DAY) * TAU * 2); return ss(0.34, 0.6, k); }, TIDEY = 2.5;
