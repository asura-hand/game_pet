// 용의 눈꺼풀: 장면마다 눈매가 달라진다. 눈꺼풀이 있는 펫은 petlook.js 의 표에 lids: 1 (어른과 소년 용, 흰 용). 아기 용은 동그란 눈 그대로다
//  U.mood = 이름 으로 정한다(안 정하면 calm). auto(dt) 놀이할 때 내 펫의 눈매를 고른다
//  [위 눈꺼풀이 내려온 정도 0~1, 기울기(+ 는 안쪽이 낮아 날카롭다), 아래 눈꺼풀이 올라온 정도, 바뀌는 빠르기]
import { G, me, pet } from './state.js'; import { damp } from './engine.js';
export const MOOD = { calm: [0.27, 0.16, 0, 5], sharp: [0.36, 0.56, 0.26, 7], soft: [0.15, -0.22, 0.46, 3], faint: [0.6, -0.24, 0.12, 2.2], shut: [1.3, -0.1, 0.3, 1.8], sad: [0.36, -0.42, 0.2, 4], wide: [0.04, 0, 0, 12] };
// eyes 는 왼쪽(-1), 오른쪽(1) 순서. blink 0~1 은 깜빡임이나 잠
export function lids(U, eyes, blink, dt) { const m = MOOD[U.mood] || MOOD.calm, v = U.lidV ||= [...m]; for (let i = 0; i < 3; i++) v[i] = damp(v[i], m[i], m[3], dt); eyes.forEach((e, i) => { const q = e.userData; q.c = damp(q.c || 0, blink, 24, dt); q.lid(Math.max(v[0], q.c), (i ? 1 : -1) * v[1] * (1 - q.c * 0.7), v[2]); }); }
let hot = 0;
export function auto(dt) { const U = pet.u; if (!U?.lidV) return; const P = pet.p, fight = G.boss || G.arena || G.trial || G.foes.some(f => !f.dead && f.st !== 'idle' && Math.hypot(f.p.x - P.x, f.p.z - P.z) < 13); hot = fight ? 2.5 : hot - dt; const near = Math.hypot(me.p.x - P.x, me.p.z - P.z) < 5 && !me.riding && (pet.rest || 0) > 0.8; U.mood = hot > 0 || me.fly ? 'sharp' : me.st === 'pose' || near ? 'soft' : 'calm'; }
