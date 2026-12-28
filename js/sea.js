// 바다로 들어가는 작은 문. 처음에는 이 파일만 받고, 배와 섬의 파일은 놀이가 시작된 뒤에 받는다(첫 화면에서 받는 크기를 늘리지 않으려고)
// 다른 파일은 언제나 G.sea 만 부른다. 아직 받지 못했으면 아래의 아무 일도 하지 않는 기본값이 답한다
import { G, me } from './state.js'; import { isleAt, topAt } from './land.js';
const none = () => null, clampR = (P, x, z, r) => { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d <= r) return 0; P.x = x + dx / d * r; P.z = z + dz / d * r; return 1; };
let job = null; export const load = () => job ||= import('./harbor.js').then(m => m.start()).catch(e => { job = null; throw e; });
// 저장된 자리가 바다 건너의 섬이면 그 섬이 올 때까지 기다린다(너무 오래 걸리면 0)
const reach = p => !p || Math.abs(p[0]) < 256 && Math.abs(p[1]) < 256 ? Promise.resolve(1) : Promise.race([load().then(() => G.sea.land?.(p)).then(() => topAt(p[0], p[1]) < -0.6 ? 0 : G.sea.need(p[0], p[1])), new Promise(r => setTimeout(() => r(0), 15000))]).catch(() => 0);
G.sea = { on: 0, act: 'main', load, reach, isleAt, /* 할 일 넷을 마치면 뒤에서 받아 둔다 */ tick() { if (!job && G.S?.quest >= 4) load().catch(e => console.warn(e)); }, first: none, ctx: none, line: none, flip: none, marks: () => [], safe: () => false, rescue: none, warm: () => 1, helm() { me.st = 'ground'; }, view: none, map: none, fence: P => clampR(P, 0, 0, 330), clampR, reset() { } };
