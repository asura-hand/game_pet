// 펫 달리기의 규칙(화면 없음): 섬을 한 바퀴 도는 길, 빠르기, 뒤처지면 붙는 힘, 받은 신호 거르기
const { sin, cos, min, max, PI, hypot, round } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const T = { ask: 10, ready: 6.5, late: 40, end: 6 }, V0 = 11.5, DAY = 3, A0 = -0.795, STEP = 24, NEAR = 11, WHO = ['deer3', 'fox3', 'panda3', 'rabbit3'];
// 바닷가를 따라 도는 큰 고리. 땅이 물보다 넉넉히 높은 바깥쪽을 고르고, 바위산이 있으면 안쪽으로 돈다. h(x, z) 는 땅 높이
export function rings(h, O, n = 40) {
  const R = []; for (let i = 0; i < n; i++) { const a = A0 - i / n * PI * 2; let r = 44; for (let q = 44; q <= 62; q += 1) { const y = h(O.x + sin(a) * q, O.z + cos(a) * q); if (y > 4.8) break; if (y > 2.3) r = q; } R.push(r); }
  { const c = [...R]; for (let i = 0; i < n; i++) R[i] = min(c[(i + n - 1) % n], c[i], c[(i + 1) % n]); } /* 바위산 곁에서는 미리 안쪽으로 돌아 비탈을 스치지 않는다 */
  for (let q = 0; q < 5; q++) { const c = [...R]; for (let i = 0; i < n; i++) R[i] = min(c[i], (c[(i + n - 1) % n] + c[i] * 2 + c[(i + 1) % n]) / 4); }
  const L = R.map((r, i) => { const a = A0 - i / n * PI * 2; return [O.x + sin(a) * r, 0, O.z + cos(a) * r]; }); return [L.at(-1), ...L, L[0]]; // 앞의 하나는 달려 나올 자리다
}
export const at = (L, d) => { let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m][2] <= d ? a = m : b = m; } const k = clamp((d - L[a][2]) / (L[b][2] - L[a][2] || 1), 0, 1), l = hypot(L[b][0] - L[a][0], L[b][1] - L[a][1]) || 1; return { x: L[a][0] + (L[b][0] - L[a][0]) * k, z: L[a][1] + (L[b][1] - L[a][1]) * k, sx: (L[b][0] - L[a][0]) / l, sz: (L[b][1] - L[a][1]) / l }; };
// 출발 줄: 넷씩 나란히
export const grid = (L, i) => { const p = at(L, 0), s = (i % 4 - 1.5) * 1.9, b = 1.5 + (i / 4 | 0) * 2.6; return { x: p.x + p.sz * s - p.sx * b, z: p.z - p.sx * s - p.sz * b, ry: Math.atan2(p.sx, p.sz) }; };
// 얼마나 왔나. 길에서 벗어나면 나아가지 않으니 가로질러 갈 수 없다
export function follow(L, st, x, z) { let b = -1, bd = NEAR; for (let i = max(0, st.i - 6); i < min(L.length, st.i + 26); i++) { const d = hypot(L[i][0] - x, L[i][1] - z); if (d < bd) { bd = d; b = i; } } st.off = b < 0; if (b > st.i) st.i = b; st.d = L[st.i][2]; return st; }
export const done = (L, st) => st.i >= L.length - 3;
// 뒤처지면 조금 빨라진다(많아야 다섯에 하나만큼). 앞선 사람은 느려지지 않는다
export const push = gap => 1 + clamp((gap - 4) / 40, 0, 1) * 0.2, boost = t => t > 0 ? 1.28 : 1;
export const pal = (k, gap) => [0.95, 0.985, 1.01, 0.97][k % 4] * (1 + clamp(gap / 30, -0.7, 1) * 0.17); // 마을 동물은 나와 비슷하게 달린다. gap: 내가 앞선 만큼
// 반짝이: 길 좌우로 번갈아 놓인다
export const stars = (L, sd) => { const out = []; for (let d = STEP, i = 0; d < L.at(-1)[2] - 10; d += STEP, i++) { const p = at(L, d), s = ((sd >> (i % 24)) & 1 ? 1 : -1) * (1.3 + (i % 3) * 0.7); out.push({ x: p.x + p.sz * s, z: p.z - p.sx * s, d }); } return out; };
const id = v => Number.isInteger(v) && v > 0 && v < 2 ** 31;
export function read(o, now) { // 믿을 수 있는 모양인가
  if (!o || !id(o.id)) return null; if (o.k === 'rq' || o.k === 'rj' || o.k === 'rx') return { k: o.k, id: o.id }; if (o.k === 'rf') return Number.isInteger(o.t) && o.t > 15000 && o.t < 200000 ? { k: 'rf', id: o.id, t: o.t } : null;
  if (o.k === 'rs') { const p = o.pl; if (!Array.isArray(p) || p.length < 2 || p.length > 8 || new Set(p).size !== p.length || !p.every(v => Number.isInteger(v) && v > 0 && v < 9) || typeof o.at !== 'number' || !(o.at > now - 1500 && o.at < now + 15000)) return null; return { k: 'rs', id: o.id, pl: [...p], at: o.at }; } return null;
}
export const order = (pl, fin, prog) => [...pl].sort((a, b) => (fin[a] ?? 1e9) - (fin[b] ?? 1e9) || (prog[b]?.d || 0) - (prog[a]?.d || 0));
export const sec = t => (round(t / 100) / 10).toFixed(1);
