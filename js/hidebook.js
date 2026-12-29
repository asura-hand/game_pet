// 숨바꼭질의 규칙(화면 없음): 물건 여덟 가지, 시간, 섞어 놓는 물건 서른 개의 자리, 판의 상태와 다음 단계
//  판의 상태는 글 하나다. 이끄는 사람이 바꿀 때마다 통째로 보내므로, 나가도 다음 사람이 그대로 이어받는다
import { heightAt, waterAt, slopeAt } from './land.js'; import { ISLE, FAM } from './isles.js'; import { rng } from './shape.js';
const { sin, cos, min, max, hypot, atan2, PI, floor, abs } = Math, TAU = PI * 2, O = ISLE.fam;
export const KIND = ['통', '상자', '덤불', '야자열매 더미', '바위', '눈사람', '우체통', '허수아비'];
export const T = { ask: 10, hide: 25, seek: 90, seek2: 120, end: 9 }, RUST = 15, EAR = 30, N = 30, DAY = 3, TAP = 2.3; // 초, 상을 받는 판, 톡 건드리는 거리(m)
export const PH = ['hide', 'seek', 'end']; export const lenOf = o => (o.ph === 'hide' ? T.hide : o.ph === 'seek' ? (o.pl.length > 5 ? T.seek2 : T.seek) : T.end) * 1000;

// ---------- 섞어 놓는 물건 ---------- 같은 씨앗이면 어느 기기에서나 같은 자리다. 집 옆, 무대 옆, 나무 밑, 바닷가, 풀밭에 나눠 놓는다
export function spots(seed) {
  const R = rng(seed), out = [], K = Array.from({ length: N }, (_, i) => i % KIND.length); for (let i = K.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [K[i], K[j]] = [K[j], K[i]]; }
  const ok = (x, z) => { const h = heightAt(x, z); return h > max(0.45, waterAt(x, z) + 0.35) && slopeAt(x, z)[2] < 0.42 && hypot(x - FAM.fire.x, z - FAM.fire.z) > 8 && out.every(q => hypot(q.x - x, q.z - z) > 3.4); };
  const round = (p, a, b, back) => { for (let t = 0; t < 14; t++) { const g = back === undefined ? R() * TAU : back + PI + (R() - 0.5) * 3.6, r = a + R() * (b - a), x = p.x + sin(g) * r, z = p.z + cos(g) * r; if (ok(x, z)) return [x, z]; } return null; };
  const P = [[FAM.fire, 9, 12], [FAM.stage, 8, 10.5], [FAM.tree, 5.5, 8.5], [FAM.board, 4.5, 7], [FAM.arena, 10.5, 13], ...FAM.plots.map(p => [p, 6.8, 9, p.ry])], shore = () => { const g = R() * TAU; for (let r = 82; r > 40; r -= 0.8) { const x = O.x + cos(g) * r, z = O.z + sin(g) * r, h = heightAt(x, z); if (h > 0.9) return ok(x, z) ? [x, z] : null; } return null; };
  for (let i = 0, t = 0; out.length < N && t < 400; t++) { const p = i < P.length ? round(...P[i++]) : out.length < P.length + 8 ? shore() : round({ x: O.x, z: O.z }, 8, 56); if (p) out.push({ k: K[out.length], x: p[0], z: p[1], y: heightAt(p[0], p[1]), ry: R() * TAU, s: 0.94 + R() * 0.12 }); }
  return out;
}

// ---------- 판 ---------- n 바뀐 횟수, id 판 이름, ph 단계, t 단계가 시작된 시각, pl 하는 사람(칸), it 처음 술래, fd 찾힌 차례, sd 씨앗, fun 가장 웃긴 자리
export const start = (pl, last, sd, now, id = sd) => { const l = [...pl].sort((a, b) => a - b), it = l.find(k => k > last) ?? l[0]; return { k: 'hs', n: 1, id, ph: 'hide', t: now, pl: l, it, fd: [], sd, fun: 0 }; };
export const seeks = (o, k) => o.it === k || o.fd.includes(k), hides = (o, k) => o.pl.includes(k) && !seeks(o, k), left = o => o.pl.filter(k => !seeks(o, k)), hidden = o => o.pl.filter(k => k !== o.it);
const next = (o, x) => ({ ...o, pl: [...o.pl], fd: [...o.fd], ...x, n: o.n + 1 });
export const tap = (o, by, to) => o.ph !== 'seek' || !seeks(o, by) || !hides(o, to) ? null : next(o, { fd: [...o.fd, to] });
// 한 사람이 나갔다. 술래가 없어지면 찾힌 사람이, 아무도 없으면 숨은 사람 가운데 번호가 가장 작은 사람이 술래가 된다
export function quit(o, k) { if (!o.pl.includes(k)) return null; const q = next(o, { pl: o.pl.filter(p => p !== k), fd: o.fd.filter(p => p !== k) }); if (q.it === k) { q.it = q.fd.shift() ?? q.pl[0] ?? 0; } if (q.fun === k) q.fun = 0; return q; }
// 시간이 다 됐거나 모두 찾았으면 다음 단계. null 이면 그대로, 0 이면 판이 끝났다
export function step(o, now, fun = 0) { if (o.pl.length < 2 && o.ph !== 'end') return next(o, { ph: 'end', t: now, fun: 0 }); const over = now - o.t >= lenOf(o); if (o.ph === 'hide') return over ? next(o, { ph: 'seek', t: o.t + lenOf(o) }) : null; if (o.ph === 'seek') return over || !left(o).length ? next(o, { ph: 'end', t: now, fun }) : null; return over ? 0 : null; }
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = l => Array.isArray(l) && l.length <= 8 && l.every(k => int(k, 1, 8)) && new Set(l).size === l.length;
// 받은 판을 틀에 거른다. 이상하면 null
export function read(o, now) { if (!o || typeof o !== 'object' || !int(o.n, 1, 1e5) || !int(o.id, 1, 2 ** 31) || !int(o.sd, 1, 2 ** 31) || !PH.includes(o.ph) || typeof o.t !== 'number' || !Number.isFinite(o.t) || abs(now - o.t) > 150000 || !list(o.pl) || !o.pl.length || !list(o.fd) || !o.pl.includes(o.it) || o.fd.some(k => !o.pl.includes(k) || k === o.it) || !(o.fun === 0 || o.pl.includes(o.fun))) return null; return { k: 'hs', n: o.n, id: o.id, ph: o.ph, t: o.t, pl: [...o.pl], it: o.it, fd: [...o.fd], sd: o.sd, fun: o.fun }; }
// 같은 판이면 더 많이 바뀐 것, 다른 판이면 나중에 시작한 것을 쓴다
export const newer = (a, b) => !b || (a.id === b.id ? a.n > b.n : a.t > b.t);

// ---------- 혼자일 때의 친구들 ---------- who 모형, w 숨는 버릇, hop 얼마나 자주 움직이나(초), kind 늘 변하는 물건
export const PAL = [
  { id: 'sion', n: '시온', w: 'near', hop: 26, need: 1 }, { id: 'nuri', n: '누리 할머니', w: 'shore', hop: 0 }, { id: 'jun', n: '대장장이 도윤', w: 'house', kind: 1, hop: 0 },
  { id: 'rubi', n: '촌장 루비', w: 'tree', hop: 40 }, { id: 'vivi', n: '상인 보리', w: 'stage', hop: 18 }, { id: 'vita', n: '사범 아라', w: 'far', kind: 4, hop: 30 }];
// 버릇에 맞는 곳: 섞어 놓은 물건 하나를 골라 그 곁에 선다
export function lair(p, L, used, R = Math.random) { const d = (q, a) => hypot(q.x - a.x, q.z - a.z), h = q => heightAt(q.x, q.z), sc = { near: q => d(q, FAM.fire), shore: q => h(q) * 20, house: q => min(...FAM.plots.map(a => d(q, a))), tree: q => d(q, FAM.tree), stage: q => d(q, FAM.stage), far: q => -d(q, FAM.fire) }[p.w]; const l = L.map((q, i) => ({ q, i, s: sc(q) + R() * 9 })).filter(o => !used.has(o.i)).sort((a, b) => a.s - b.s).slice(0, 3), o = l[floor(R() * l.length)]; if (!o) return null; used.add(o.i); for (let t = 0; t < 20; t++) { const a = R() * TAU, r = 1.7 + R() * 1.6, x = o.q.x + sin(a) * r, z = o.q.z + cos(a) * r; if (heightAt(x, z) > max(0.4, waterAt(x, z) + 0.3) && slopeAt(x, z)[2] < 0.6 && L.every(b => hypot(b.x - x, b.z - z) > 1.3)) return { x, z, y: heightAt(x, z), k: p.kind ?? (R() < 0.6 ? o.q.k : floor(R() * KIND.length)), ry: R() * TAU }; } return { x: o.q.x + 1.6, z: o.q.z, y: heightAt(o.q.x + 1.6, o.q.z), k: p.kind ?? o.q.k, ry: 0 }; }
