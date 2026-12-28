// 섬의 높이와 장소. 화면과 관계없는 순수 계산만 둔다
export const SIZE = 512, HALF = 256, S = 2, N = SIZE / S, SEA = 0, TAU = Math.PI * 2;
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export { hash };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 5) * 0.15;
export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const D = (x, z, a, b) => Math.hypot(x - a, z - b);
export const BIOMES = [
  { id: 'oak', name: '참나무 들판', g: ['#7ba552', '#4d8542'], fall: ['#b9d873', '#7fae58'], lv: 1 },
  { id: 'birch', name: '황금 고원', g: ['#bcae58', '#919e4c'], fall: ['#f0c63f', '#d99a1f'], lv: 6 },
  { id: 'cherry', name: '벚꽃 언덕', g: ['#8aae62', '#a9b276'], fall: ['#ffd3de', '#f29ab2'], lv: 11 },
  { id: 'maple', name: '단풍 협곡', g: ['#bd9048', '#96903f'], fall: ['#e8622b', '#f0a030'], lv: 17 },
  { id: 'snow', name: '눈 봉우리', g: ['#dbe5ee', '#c0d1e2'], fall: ['#ffffff', '#dfeaf5'], lv: 24 },
  { id: 'palm', name: '야자 섬', g: ['#93bd55', '#5fa24a'], fall: ['#ffffff', '#ffe6a8'], lv: 1 }, // 5번부터는 바다 건너의 섬(ISLES 의 b)
  { id: 'jungle', name: '큰잎 밀림', g: ['#4f9a3c', '#1f6b38'], fall: ['#ff8a5a', '#ffd23a'], lv: 26 },
  { id: 'black', name: '검은 바위 벌', g: ['#4a4046', '#2f2a30'], fall: ['#ff9a4a', '#5a5058'], lv: 34 },
];
// 바다 건너의 섬: 가운데 x, z 와 한 변 w 의 네모 칸마다 높이표 하나(H, 2m 간격). 지금 섬의 네모 칸(512) 밖에서만 본다. 자리와 모양은 isles.js 가 넣는다
export const ISLES = [], DEEP = -10.2; const outer = (x, z) => x > HALF || x < -HALF || z > HALF || z < -HALF;
export const isleAt = (x, z) => { if (outer(x, z)) for (const q of ISLES) if (Math.abs(x - q.x) < q.w / 2 && Math.abs(z - q.z) < q.w / 2) return q; return null; };
function isleH(x, z) { const q = isleAt(x, z); if (!q) return DEEP; const M = q.w / S, u = (x - q.x) / S + M / 2, v = (z - q.z) / S + M / 2, i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (M + 1) + i, H = q.H; return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + M + 1] - H[k]) * g : H[k + M + 2] + (H[k + M + 1] - H[k + M + 2]) * (1 - f) + (H[k + 1] - H[k + M + 2]) * (1 - g); }
// 지역 중심(가까운 쪽이 그 지역)
const RC = [[0, 120, 0], [-150, 62, 0], [146, 42, 0], [-112, -112, 0], [112, -122, 0], [22, 60, 0]];
export function biomeAt(x, z) { if (outer(x, z)) { const q = isleAt(x, z); if (q) { const b = q.bio ? q.bio(x, z) : q.b; return [b, b, 0]; } } const wx = x + (fbm(x * 0.02 + 40, z * 0.02) - 0.5) * 46, wz = z + (fbm(x * 0.02, z * 0.02 + 70) - 0.5) * 46; let b = 0, s = 0, d1 = 1e9, d2 = 1e9; RC.forEach(([a, c], i) => { const k = i === 5 ? 0 : i, d = D(wx, wz, a, c); if (d < d1) { if (k !== b) { d2 = d1; s = b; } d1 = d; b = k; } else if (d < d2 && k !== b) { d2 = d; s = k; } }); return [b, s, 0.5 * (1 - ss(0, 16, d2 - d1))]; }
export const PLACE = {
  start: { x: 0, z: 186, name: '시작의 언덕' }, village: { x: 8, z: 108, name: '달빛 마을' }, peak: { x: 0, z: -22, name: '용의 봉우리' },
  t0: { x: 62, z: 142, name: '들판 바람탑', tower: 0 }, t1: { x: -118, z: 108, name: '고원 바람탑', tower: 1 }, t2: { x: 128, z: 84, name: '벚꽃 바람탑', tower: 2 }, t3: { x: -78, z: -78, name: '협곡 바람탑', tower: 3 }, t4: { x: 78, z: -92, name: '눈꽃 바람탑', tower: 4 },
  b0: { x: 96, z: 172, name: '도깨비 소굴', boss: 0 }, b1: { x: -178, z: 82, name: '여왕벌의 둥지', boss: 1 }, b2: { x: 186, z: 20, name: '꽃버섯 대왕의 뜰', boss: 2 }, b3: { x: -137, z: -140, name: '해골 장군의 요새', boss: 3 }, b4: { x: 62, z: -172, name: '서리 예티왕의 빙판', boss: 4 },
};
export const LAKES = [{ x: 64, z: 58, r: 25, d: 5 }, { x: -52, z: 142, r: 15, d: 4 }, { x: 146, z: -84, r: 13, d: 3.4, y: 26 }];
// 절벽 있는 탁자 모양 땅
export const mesa = (x, z, a, c, r, h, e = 5, w = 0.35, sd = 0) => { const an = Math.atan2(z - c, x - a), d = D(x, z, a, c) + (noise(Math.cos(an) * 2.2 + sd, Math.sin(an) * 2.2 + sd * 2) - 0.5) * r * w * 2 + (noise(x * 0.16 + sd, z * 0.16) - 0.5) * 2.4; return h * (1 - ss(r - e * 0.5, r + e * 0.5, d)); };
const PATHS = [['start', 'village'], ['village', 't0'], ['t0', 'b0'], ['village', 't1'], ['village', 't2'], ['village', 'peak'], ['t1', 'b1'], ['t2', 'b2'], ['peak', 't3'], ['peak', 't4']].map(([a, b]) => [PLACE[a], PLACE[b]]);
export function onPath(x, z) { let m = 99; for (const [a, b] of PATHS) { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)), w = Math.sin(t * 8 + a.x) * 5 * Math.sin(t * Math.PI), q = Math.sqrt(l); m = Math.min(m, Math.hypot(x - a.x - dx * t + dz / q * w, z - a.z - dz * t - dx / q * w)); } return m; }
function rawH(x, z) {
  const r = Math.hypot(x * 0.98, z), an = Math.atan2(z, x), coast = 222 + (noise(Math.cos(an) * 2.6 + 9, Math.sin(an) * 2.6 + 4) - 0.5) * 34;
  let h = 4.5 + (fbm(x * 0.018, z * 0.018) - 0.45) * 13 + (fbm(x * 0.05 + 30, z * 0.05) - 0.5) * 3.2;
  const mx = (v, k = 1) => { h = Math.max(h, v * k); };
  // 황금 고원: 탁자산 다섯
  const B = [[-150, 40, 24, 24], [-110, 62, 13, 17], [-178, 116, 17, 19], [-136, 6, 14, 33], [-88, 28, 10, 23]]; B.forEach(([a, c, q, t], i) => { h += mesa(x, z, a, c, q, t, 5, 0.3, i * 3 + 1); });
  // 벚꽃 언덕: 층층 계단
  h += mesa(x, z, 152, 48, 46, 10, 6, 0.3, 21) + mesa(x, z, 160, 40, 30, 10, 5, 0.3, 22) + mesa(x, z, 150, 30, 15, 13, 5, 0.25, 23);
  // 눈 봉우리
  { const d = D(x, z, 116, -124), k = 1 - ss(0, 84, d); h += k * k * 60 + (1 - ss(30, 80, d)) * (Math.abs(fbm(x * 0.045, z * 0.045 + 8) - 0.5) * -34 + 8) + mesa(x, z, 100, -132, 17, 16, 5, 0.3, 31); }
  // 단풍 협곡: 높은 땅을 구불구불한 계곡이 가른다
  { const d = D(x, z, -118, -112), k = 1 - ss(62, 84, d + (noise(x * 0.05, z * 0.05) - 0.5) * 22); const cz = z + 112 + Math.sin(x * 0.05) * 20, cx = x + 126 + Math.sin(z * 0.06) * 12, v = Math.min(Math.abs(cz), Math.abs(cx) * 1.05), w = ss(6, 12.5, v + (noise(x * 0.12, z * 0.12) - 0.5) * 4), lv = 20 + Math.floor(noise(x * 0.035 + 3, z * 0.035) * 3) * 7; h = h * (1 - k) + (4 + w * lv + (fbm(x * 0.06, z * 0.06) - 0.5) * 3) * k; }
  // 용의 봉우리: 네 층 절벽
  { const p = PLACE.peak; h += mesa(x, z, p.x, p.z, 45, 17, 7, 0.22, 41) + mesa(x, z, p.x + 3, p.z - 4, 30, 24, 7, 0.24, 42) + mesa(x, z, p.x - 2, p.z - 6, 18.5, 26, 6, 0.2, 43); const d = D(x, z, p.x, p.z - 8); h += 22 * (1 - ss(11, 17, d + (noise(x * 0.2, z * 0.2) - 0.5) * 2)); }
  // 시작의 언덕
  { const p = PLACE.start, d = D(x, z, p.x, p.z); h = h * ss(18, 44, d) + 5 * (1 - ss(18, 44, d)); h += mesa(x, z, p.x, p.z, 27, 25, 5, 0.18, 51) + mesa(x, z, p.x + 9, p.z - 7, 8, 9, 4.5, 0.2, 52); }
  // 마을은 평평하게
  { const p = PLACE.village, k = 1 - ss(26, 48, D(x, z, p.x, p.z)); h = h * (1 - k) + 6 * k; }
  // 바람탑 바위기둥
  for (let i = 0; i < 5; i++) { const p = PLACE['t' + i], d = D(x, z, p.x, p.z), k = 1 - ss(8, 20, d); const b = i === 4 ? 24 : i === 3 ? 22 : i === 2 ? 12 : 6; h = h * (1 - k) + b * k; h += (15 + i * 1.5) * (1 - ss(3.4, 6.2, d + (noise(x * 0.4, z * 0.4 + i) - 0.5) * 1.4)); }
  // 우두머리 터
  for (let i = 0; i < 5; i++) { const p = PLACE['b' + i], d = D(x, z, p.x, p.z), k = 1 - ss(15, 27, d), b = [5, 10, 22, 6, 9][i]; h = h * (1 - k) + b * k; }
  // 바깥은 바다로
  const c = ss(coast + 12, coast - 26, r); h = h * c - 9 * (1 - c) - 1.2 * ss(coast - 6, coast + 6, r);
  for (const l of LAKES) { const d = D(x, z, l.x, l.z) + (noise(x * 0.1, z * 0.1) - 0.5) * 5, y = l.y || 0; const k = 1 - ss(l.r, l.r + 12, d); h = h * (1 - k) + (y + 1.1) * k; h -= (l.d + 1) * (1 - ss(l.r - 9, l.r + 1, d)); }
  return h;
}
const H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = rawH(i * S - HALF, j * S - HALF);
export const grid = H; export const hg = (i, j) => H[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))];
// 굴 안에 있을 때만 mine.js 가 바닥 높이를 대신 알려 준다. topAt 은 언제나 산 겉의 높이
let under = null, room = null; export const setUnder = f => { under = f; }, setRoom = f => { room = f; }; // room: 집 안에 있을 때 방바닥 높이(inside.js)
export function heightAt(x, z) { if (room) { const y = room(x, z); if (y !== undefined) return y; } if (under) { const y = under(x, z); if (y !== undefined) return y; } const h = topAt(x, z); return iced && h < ICE && iceAt(x, z) ? ICE : h; }
// 눈 봉우리의 호수는 얼어 있어 걸어 다닌다. 자리를 뽑는 계산(상자, 광석 따위)이 바뀌지 않게, 섬을 다 놓은 뒤에만 켠다
export const ICE = 26.14; let iced = 0; export const setIce = v => { iced = v; }, iceAt = (x, z) => D(x, z, LAKES[2].x, LAKES[2].z) < LAKES[2].r + 4;
export function topAt(x, z) { if (outer(x, z)) return isleH(x, z); const u = Math.min(N - 1e-3, Math.max(0, (x + HALF) / S)), v = Math.min(N - 1e-3, Math.max(0, (z + HALF) / S)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (N + 1) + i; return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + N + 1] - H[k]) * g : H[k + N + 2] + (H[k + N + 1] - H[k + N + 2]) * (1 - f) + (H[k + 1] - H[k + N + 2]) * (1 - g); }
export function slopeAt(x, z, e = 1) { const a = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), b = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e); return [a, b, Math.hypot(a, b)]; }
export const waterAt = (x, z) => { if (room && room(x, z) !== undefined) return -99; if (under && under(x, z) !== undefined) return -99; for (const l of LAKES) if (l.y && D(x, z, l.x, l.z) < l.r + 8) return l.y; if (outer(x, z)) { const q = isleAt(x, z); if (q?.wat) return q.wat(x, z); } return SEA; };
// 가까운 평평한 자리 찾기
export function flat(x, z, R = 14, lim = 0.35) { for (let r = 0; r <= R; r += 2) for (let k = 0; k < Math.max(1, r * 3); k++) { const a = k / Math.max(1, r * 3) * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (slopeAt(X, Z)[2] < lim && heightAt(X, Z) > waterAt(X, Z) + 0.6) return [X, Z]; } return [x, z]; }
