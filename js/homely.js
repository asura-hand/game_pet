// 집 안 가구 놓기의 규칙(숫자만): 겹침, 문 앞 비우기, 벽걸이, 아늑함. 화면은 inside.js
import { FURN } from './gearbook.js'; import { ROOM } from './room.js';
export const GRID = 0.25, snap = v => Math.round(v / GRID) * GRID, size = (k, r = 0) => { const f = FURN[k]; return r % 2 ? [f.d, f.w] : [f.w, f.d]; };
export const START = lv => [['bed_wood', -ROOM[lv][0] / 2 + 0.75, -ROOM[lv][1] / 2 + 1.25, 0]], newRoom = (lv = 1) => ({ wall: 'cream', floor: 'oak', got: ['cream', 'oak'], items: START(lv), store: {} });
// 벽걸이는 가장 가까운 벽에 붙는다. r: 0 안쪽 벽, 1 왼쪽, 2 문 쪽, 3 오른쪽
export function toWall(lv, x, z) { const [W, D] = ROOM[lv], L = [[z + D / 2, 0], [x + W / 2, 1], [D / 2 - z, 2], [W / 2 - x, 3]].sort((a, b) => a[0] - b[0])[0][1]; return onWall(lv, x, z, L); }
export function onWall(lv, x, z, r) { const [W, D] = ROOM[lv]; return r % 2 ? [r === 1 ? -W / 2 : W / 2, snap(z), r] : [snap(x), r ? D / 2 : -D / 2, r]; }
export const DOOR = [0.85, 1.15]; // 문 앞은 비워 둔다(반 너비, 깊이)
// 놓을 수 있으면 '', 아니면 까닭
export function fits(lv, items, it, skip = -1) {
  const [k, x, z, r] = it, F = FURN[k], [W, D] = ROOM[lv]; if (!F) return '모르는 가구입니다'; if (F.hang) return items.some((q, i) => i !== skip && FURN[q[0]]?.hang) ? '천장에는 하나만 달 수 있습니다' : '';
  if (F.wall) { const L = r % 2 ? D : W, p = r % 2 ? z : x; if (Math.abs(p) + F.w / 2 > L / 2 - 0.1) return '벽을 벗어났습니다'; if (r === 2 && Math.abs(x) < 0.85 + F.w / 2) return '문을 가립니다'; return items.some((q, i) => i !== skip && FURN[q[0]]?.wall && q[3] === r && Math.abs((r % 2 ? q[2] : q[1]) - p) < (FURN[q[0]].w + F.w) / 2) ? '다른 벽걸이와 겹칩니다' : ''; }
  const [w, d] = size(k, r); if (Math.abs(x) + w / 2 > W / 2 + 0.01 || Math.abs(z) + d / 2 > D / 2 + 0.01) return '방을 벗어났습니다'; if (F.flat) return items.some((q, i) => i !== skip && FURN[q[0]]?.flat && Math.hypot(q[1] - x, q[2] - z) < 1.2) ? '양탄자가 겹칩니다' : '';
  if (Math.abs(x) - w / 2 < DOOR[0] && z + d / 2 > D / 2 - DOOR[1]) return '문 앞을 막습니다';
  for (let i = 0; i < items.length; i++) { const q = items[i], f = FURN[q[0]]; if (i === skip || !f || f.flat || f.wall || f.hang) continue; const [a, b] = size(q[0], q[3]); if (Math.abs(q[1] - x) < (a + w) / 2 - 0.02 && Math.abs(q[2] - z) < (b + d) / 2 - 0.02) return `${f.n}에 겹칩니다`; } return '';
}
// 빈자리 찾기: 가운데에서 가까운 곳부터
export function spot(lv, items, k) { const [W, D] = ROOM[lv], F = FURN[k]; if (F.hang) return fits(lv, items, [k, 0, 0, 0]) ? null : [k, 0, 0, 0]; if (F.wall) { for (const r of [0, 1, 3, 2]) for (let p = 0; p < (r % 2 ? D : W) / 2; p += GRID) for (const s of [1, -1]) { const [x, z] = onWall(lv, r % 2 ? 0 : p * s, r % 2 ? p * s : 0, r), it = [k, x, z, r]; if (!fits(lv, items, it)) return it; } return null; } let best = null, bd = 1e9; for (const r of [0, 1]) for (let x = -W / 2; x <= W / 2; x += GRID) for (let z = -D / 2; z <= D / 2; z += GRID) { const it = [k, snap(x), snap(z), r], q = Math.hypot(x, z) + r * 0.6 + (F.flat ? 0 : Math.max(0, 1.3 - Math.hypot(x, z)) * 4); if (q < bd && !fits(lv, items, it)) { bd = q; best = it; } } return best; }
export const countOf = (S, k) => (S.room?.items || []).filter(q => q[0] === k).length + (S.room?.store?.[k] || 0), maxOf = (S, k) => k === 'incubator' ? 3 : FURN[k].max || 1;
// 아늑함: 놓아 둔 가구의 합. 친밀도와 쉬는 동안 경험치가 최고 30% 더 오른다
export const cozy = S => (S.room?.items || []).reduce((n, q) => n + (FURN[q[0]]?.cozy || 0), 0), cozyUp = S => !S.base ? 0 : Math.min(0.3, cozy(S) * 0.005);
