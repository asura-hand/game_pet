// 바다 건너의 섬: 자리와 높이(화면 없음). 섬을 더하면 ISLE 에 넣고 add() 로 땅에 올린다. 좌표는 모두 세계 좌표다
import * as Em from './emberbook.js'; import { PORT } from './lavabook.js'; import { S, TAU, ISLES, DEEP, noise, fbm, ss, mesa } from './land.js';
const { sin, cos, hypot, atan2 } = Math, D = (x, z, a, b) => hypot(x - a, z - b);
export const ISLE = {
  fam: { id: 'fam', n: '가족 섬', x: 0, z: 760, w: 192, r: 70, b: 5 },
  emb: { id: 'emb', n: '불씨섬', x: 1150, z: 300, w: 448, r: 190, b: 6, bio: Em.bio, wat: Em.wat },
};
// 배를 대는 곳: x, z 는 다리의 뭍 쪽 끝, a 는 바다로 뻗는 방향, l 다리 길이, y 다리 높이
export const DOCK = {
  main: { id: 'main', n: '시작의 섬', x: 59, z: 204, a: 0, l: 21, y: 1.1 },
  fam: { id: 'fam', n: '가족 섬', x: 0, z: 760 - 62, a: Math.PI, l: 22, y: 1.1 },
  emb: { id: 'emb', n: '불씨섬', x: Em.PIER.x, z: Em.PIER.z, a: -Math.PI / 2, l: 24, y: 1.1 },
  port: { id: 'port', n: '불씨섬 안쪽 항구', x: Em.CX + PORT.x, z: Em.CZ + PORT.z, a: Math.PI / 2, l: 24, y: 1.1 },
};
// 가족 섬의 자리(섬 가운데에서 잰 값). 집터 여덟은 순서가 곧 번호다
const F = ISLE.fam, at = (x, z) => ({ x: F.x + x, z: F.z + z });
export const FAM = { fire: at(0, -8), stage: at(25, -12), tree: at(0, 20), board: at(-10, -30), arena: at(-27, -14), rock: at(-47, -37), plots: [1, -1, 3, -3, 5, -5, 7, -7].map(k => { const a = k * 0.272; return { ...at(sin(a) * 45, cos(a) * 45), ry: a + Math.PI }; }) };
// 야자수와 바위를 심지 않는 곳: 건물과 재료 넣는 돌, 그 앞에서 바라보는 자리
FAM.keep = [[FAM.fire, 13], [FAM.stage, 11], [at(18, -10), 8], [FAM.tree, 10], [FAM.board, 8], [FAM.arena, 12], [at(6.4, -56), 7], [DOCK.fam, 7], [at(-4, -52), 6], ...FAM.plots.map(p => [p, 9.5])].map(([p, r]) => [p.x, p.z, r]);
function famH(X, Z) {
  const x = X - F.x, z = Z - F.z, r = hypot(x, z), an = atan2(z, x), coast = 71 + (noise(cos(an) * 2.2 + 30, sin(an) * 2.2 + 8) - 0.5) * 15; let h = 3.4 + (fbm(x * 0.045 + 3, z * 0.045 + 60) - 0.45) * 5.2;
  const pad = (p, q, e, y) => { const k = 1 - ss(q, e, D(X, Z, p.x, p.z)); h = h * (1 - k) + y * k; }; pad(FAM.fire, 17, 27, 3.2); pad(FAM.stage, 7, 13, 3.2); pad(FAM.arena, 9, 15, 3.2); FAM.plots.forEach(p => pad(p, 7, 12, 3.6)); h += 2.6 * (1 - ss(3, 13, D(X, Z, FAM.tree.x, FAM.tree.z))); h += mesa(X, Z, FAM.rock.x, FAM.rock.z, 9.5, 9, 4, 0.3, 61) + mesa(X, Z, FAM.rock.x - 2, FAM.rock.z - 1, 5, 5, 3, 0.25, 62);
  const c = ss(coast + 17, coast - 17, r); return DEEP + (h - DEEP) * c;
}
const H = { fam: famH, emb: Em.embH };
export function add(id) { const q = ISLE[id]; if (!H[id] || ISLES.includes(q)) return q; const M = q.w / S, A = new Float32Array((M + 1) * (M + 1)); for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) A[j * (M + 1) + i] = i && j && i < M && j < M ? H[id](q.x + (i - M / 2) * S, q.z + (j - M / 2) * S) : DEEP; q.H = A; ISLES.push(q); return q; }
// 큰 섬은 조금씩 쉬어 가며 셈한다. 한 번에 하면 멈칫한다
const busy = {}; export const addSoft = id => busy[id] ||= (async () => { const q = ISLE[id]; if (ISLES.includes(q)) return q; const M = q.w / S, A = new Float32Array((M + 1) * (M + 1)).fill(DEEP); let t = performance.now(); for (let j = 1; j < M; j++) { for (let i = 1; i < M; i++) A[j * (M + 1) + i] = H[id](q.x + (i - M / 2) * S, q.z + (j - M / 2) * S); if (performance.now() - t > 4) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } q.H = A; ISLES.push(q); return q; })();
export { D, TAU };
