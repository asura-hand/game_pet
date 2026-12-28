// 기운(스태미나): 힘이 다 빠지면 펫이 물가까지 끌어 주기, 떠서 쉬기 안내, 사범 아라의 기운 수련 다섯 가지. 끝낸 수는 S.grit(0~5), 맡은 수련은 S.cnt.grit(1)
import { E, PI, TAU, clamp, lerp, ss, angTo, rnd, scene, burst, dust, ring, spark, pop, wait } from './engine.js'; import { G, me, pet } from './state.js'; import * as L from './land.js'; import * as R from './rules.js'; import * as T from './things.js'; import * as UI from './ui.js'; import * as Snd from './audio.js';
import { place, floorAt, petLoco, petAnim } from './game.js'; import { gain } from './play.js';
const { heightAt, slopeAt, waterAt, PLACE, LAKES } = L, S = () => G.S, near = (x, z) => Math.hypot(me.p.x - x, me.p.z - z);

// ---------- 힘이 다 빠지면 ---------- 하트를 잃지 않는다. 펫이 헤엄쳐 와서 가까운 물가까지 끌어 준다(약 3초)
const land = (x, z) => heightAt(x, z) > waterAt(x, z) + 0.35 && slopeAt(x, z)[2] < 0.8;
export const shoreOf = (x, z) => { for (let r = 1; r < 110; r += 1.5) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (land(X, Z)) return { x: X + Math.sin(a) * 0.8, z: Z + Math.cos(a) * 0.8, d: r }; } return null; };
let tw = null; export function sink() { if (G.sea.rescue()) return;
  const s = shoreOf(me.p.x, me.p.z), P = me.p; me.st = 'tow'; me.t = 0; me.vx = me.vz = me.vy = 0; S().cnt.tow = (S().cnt.tow || 0) + 1;
  if (!s || s.d > 70 || pet.sub || pet.busy || !pet.o) { tw = null; const q = s || { x: PLACE.village.x, z: PLACE.village.z + 6 }; UI.flash('힘이 빠져 물가로 떠밀려 갑니다'); UI.fade(() => { place(q.x, q.z); rest(); }); return; }
  tw = { sx: P.x, sz: P.z, s, D: clamp(s.d / 9, 1.8, 5), a: Math.atan2(s.x - P.x, s.z - P.z) }; pet.act = null; pet.sky = 0; pet.hide = 0; pet.lap = 0; pet.o.visible = true; pet.p.set(P.x - Math.sin(tw.a) * 7 + Math.cos(tw.a) * 3, waterAt(P.x, P.z), P.z - Math.cos(tw.a) * 7 - Math.sin(tw.a) * 3); Snd.play('splash'); UI.flash(pet.w.age === 1 ? '작은 몸으로 낑낑대며 끌어 줍니다' : '펫이 물가까지 끌어 줍니다. 하트는 그대로입니다');
}
const rest = () => { me.st = 'ground'; me.t = 0; me.tired = 0; me.stam = S().maxSt * 0.5; me.fallY = me.p.y; };
// 끌려가는 동안: 0.6초에 다가오고, 그다음부터 물가까지 함께 간다
export function towStep(dt) {
  const q = tw, P = me.p, V = pet.p; if (!q) return; const wy = waterAt(P.x, P.z), t = me.t, u = pet.u, lead = 1 + u.wide * pet.k * 0.9, fx = Math.sin(q.a), fz = Math.cos(q.a), sink0 = wy - u.H * u.size * pet.k * 0.72; me.u.an.play('swim', { fade: 0.2 }); me.ry = angTo(me.ry, q.a, 1 - Math.exp(-6 * dt));
  if (t < 0.6) { const k = 1 - Math.exp(-9 * dt); V.x = lerp(V.x, P.x + fx * lead, k); V.z = lerp(V.z, P.z + fz * lead, k); pet.ry = q.a; }
  else { const k = clamp((t - 0.6) / q.D, 0, 1), e = k * k * (3 - 2 * k) * 0.35 + k * 0.65, j = pet.w.age === 1 ? Math.sin(t * 9) * 0.12 : 0; P.x = lerp(q.sx, q.s.x, e) + fx * j; P.z = lerp(q.sz, q.s.z, e) + fz * j; V.x = P.x + fx * lead - fz * (0.4 + u.wide * pet.k * 0.5); V.z = P.z + fz * lead + fx * (0.4 + u.wide * pet.k * 0.5); pet.ry = q.a + Math.sin(t * 5) * 0.08; if (k >= 1) { P.y = floorAt(P.x, P.z); V.y = heightAt(V.x, V.z); rest(); tw = null; pet.v = 0; pet.vy = 0; petAnim('shake', { again: 1 }); burst(V.x, V.y + u.top * 0.6, V.z, ['#dff4fb', '#fff', '#9fd8ea'], 24, 3.4, 3); pop(pet.w.age === 1 ? '헥헥... 다 왔다!' : '다 왔어!', V.x, V.y + u.top * pet.k + 0.3, V.z, 'pink'); Snd.play('bark', pet.w.age === 1 ? 1.6 : 1); return; } }
  P.y = Math.max(wy - 0.62, heightAt(P.x, P.z) - 0.05); V.y = Math.max(sink0 + Math.sin(t * 6) * 0.05, heightAt(V.x, V.z)); petLoco(pet.w.age === 1 ? 5 : 7); pet.o.position.copy(V); pet.o.rotation.set(-0.12, pet.ry, Math.sin(t * 7) * 0.06, 'YXZ'); pet.o.scale.setScalar(u.size * pet.k); if (Math.random() < dt * 26) burst(V.x + rnd(-0.3, 0.3), wy + 0.1, V.z + rnd(-0.3, 0.3), ['#dff4fb', '#fff'], 2, 1.6, 2.2, 0.7); if (pet.w.age === 1 && Math.random() < dt * 2.2) pop(['영차', '낑낑', '으쌰'][rnd(3) | 0], V.x, V.y + u.top + 0.2, V.z, 'pink');
}
export const towing = () => !!tw && me.st === 'tow';

// ---------- 기운 수련 ---------- 앞길의 고리 여섯: 마을에서 서쪽으로 난 평평한 길. 첫 고리에서 힘을 가득 채워 주고, 거기서부터 끝까지 달린다
const road = [-8, -23, -38, -53, -68, -83], RUN = road.map(x => { let b = null; for (let z = 100; z < 120; z += 0.5) { const d = L.onPath(x, z); if (!b || d < b[2]) b = [x, z, d]; } return { x, z: b[1] }; });
const [BIG, SMALL] = LAKES, TOP = PLACE.t0;
export const GRIT = [
  { n: '물과 친해지기', st: 15, d: '들판의 작은 호수를 쉬지 않고 헤엄쳐 건넌다', at: () => ({ x: SMALL.x, z: SMALL.z }) },
  { n: '바람처럼', st: 15, d: '마을 앞길의 고리 여섯을 멈추지 않고 달려서 지난다', at: () => RUN[q0.i || 0] },
  { n: '손끝의 힘', st: 15, d: '들판 바람탑을 떨어지지 않고 꼭대기까지 오른다', at: () => TOP },
  { n: '새의 마음', st: 20, d: '한 번에 110m 를 활공한다. 벚꽃 바람탑이나 용의 봉우리처럼 높은 곳에서 뛰어내린다', at: () => S().towers.includes(2) || me.p.y < 60 ? PLACE.t2 : PLACE.peak },
  { n: '큰 호수의 주인', st: 20, d: '큰 호수를 헤엄쳐 가로지른다. 힘들면 떠서 쉬어도 된다', at: () => ({ x: BIG.x, z: BIG.z }) }];
let q0 = {}, seen = -1; const LEN = 110; let hint = 0, low = 0, rings = null;
export const gritNow = () => S()?.cnt.grit && (S().grit || 0) < 5 ? S().grit || 0 : -1;
const again = t => { q0 = {}; UI.flash(t); Snd.play('tap'); };
// 호수 건너기: 헤엄을 시작한 자리에서 min 넘게 떨어진 땅에 올라서면 된다
function cross(l, min, norest, dt) { const wet = me.st === 'swim' && near(l.x, l.z) < l.r + 12; if (me.st === 'tow' && q0.on) return again('괜찮습니다. 힘을 채우고 다시 해 보세요'); if (wet) { if (!q0.on) q0 = { on: 1, x: me.p.x, z: me.p.z, idle: 0 }; if (norest) { q0.idle = Math.hypot(me.vx, me.vz) < 0.8 ? q0.idle + dt : 0; if (q0.idle > 1.6 && !q0.bad) { q0.bad = 1; UI.flash('쉬었습니다. 물가로 나가서 다시 건너 보세요'); } } return; } if (!q0.on || me.st !== 'ground') return; const d = near(q0.x, q0.z), ok = d >= min && !q0.bad; q0 = {}; if (ok) return 1; }
function run(dt) { for (const [i, p] of RUN.entries()) if (rings?.[i]) { const m = rings[i]; m.visible = i >= (q0.i || 0) && i < (q0.i || 0) + 3; m.material.color.set(i === (q0.i || 0) ? '#ffd23a' : '#8fb8d8'); m.scale.setScalar(i === (q0.i || 0) ? 1.05 + Math.sin(E.time * 7) * 0.05 : 0.85); }
  const i = q0.i || 0, p = RUN[i]; if (i && !['ground', 'air', 'roll'].includes(me.st)) return again('두 발로 끝까지 달려 보세요. 첫 고리부터 다시 합니다'); if (i) { q0.slow = me.sprint || me.st === 'air' ? 0 : q0.slow + dt; if (q0.slow > 0.9) return again(me.tired ? '힘이 다 빠졌습니다. 첫 고리에서 다시 채워 줍니다' : '멈췄습니다. 첫 고리부터 다시 달려 보세요'); } if (near(p.x, p.z) > 2.7) return; if (!i) { if (!me.sprint) { if (E.time > hint) { hint = E.time + 6; UI.flash('달리면서 첫 고리를 지나세요'); } return; } me.stam = S().maxSt; me.tired = 0; UI.flash('힘이 가득 찼습니다. 끝까지 달리세요!'); } q0 = { i: i + 1, slow: 0 }; Snd.note(i + 1); spark(p.x, me.p.y + 1.4, p.z, 2.2, '#ffd23a'); if (i + 1 >= RUN.length) { q0 = {}; return 1; } }
function climb() { const H = heightAt(TOP.x, TOP.z), y = me.p.y, d = near(TOP.x, TOP.z); if (me.riding || me.st === 'glide' || d > 16) { q0 = {}; return; } if (me.st === 'climb') { if (!q0.on) q0 = { on: 1, y0: y }; q0.y0 = Math.min(q0.y0, y); } if (!q0.on) return; if (me.st === 'air' && me.fallY - y > 2.6) return again('떨어졌습니다. 괜찮습니다, 바로 다시 오르면 됩니다'); if (me.st === 'ground' && d < 5 && y > H - 1.4) { const ok = q0.y0 < H - 9; q0 = {}; return ok; } }
function glide(dt) { if (me.st !== 'glide') { if (q0.d > 25) UI.flash(`${Math.round(q0.d)}m 날았습니다. 더 높은 곳에서 해 보세요`); q0 = {}; return; } q0.d = (q0.d || 0) + Math.hypot(me.vx, me.vz) * dt; if (q0.d >= LEN) { q0 = {}; return 1; } }
const STEP = [dt => cross(SMALL, 17, 1, dt), run, climb, glide, dt => cross(BIG, 30, 0, dt)];
const showRings = on => { if (on === !!rings) return; if (!on) { for (const m of rings) scene.remove(m); rings = null; return; } rings = RUN.map((p, i) => { const m = T.raceRing(), n = RUN[i + 1] || p, b = RUN[i - 1] || p; m.position.set(p.x, heightAt(p.x, p.z) + 1.5, p.z); m.rotation.y = Math.atan2(n.x - b.x, n.z - b.z); scene.add(m); return m; }); };
export function tickGrit(dt) {
  const s = S(), k = me.stam / s.maxSt; if (me.st === 'swim' && k < 0.3) { if (!low) { low = 1; if ((s.cnt.float || 0) < 3) { s.cnt.float = (s.cnt.float || 0) + 1; UI.flash('멈추면 둥둥 떠서 쉴 수 있습니다'); } } } else if (k > 0.5 || me.st !== 'swim') low = 0;
  const i = gritNow(); if (i !== seen) { seen = i; q0 = {}; } showRings(i === 1 && near(RUN[2].x, RUN[2].z) < 130); if (i < 0 || G.shot || G.race || G.arena || G.trial || G.inn) return; if (STEP[i](dt)) win(i);
}
function win(i) { const s = S(), q = GRIT[i]; s.grit = i + 1; s.cnt.grit = 0; s.maxSt += q.st; me.stam = s.maxSt; me.tired = 0; UI.stamGrow(); Snd.play('win'); ring(me.p.x, me.p.y, me.p.z, 4, '#7fe26a', 0.7); burst(me.p.x, me.p.y + 1, me.p.z, ['#7fe26a', '#fff', '#ffe27a'], 26, 3, 6); UI.banner(`${q.n} 끝!`, `스태미나가 ${q.st} 늘어 ${s.maxSt}이 됐습니다${i < 4 ? '. 다음 수련은 사범 아라에게' : '. 기운 수련을 모두 마쳤습니다!'}`, 3400); gain(R.need(s.lvl) * 0.12, 1); G.save(1); }
// 할 일 줄: 수련을 맡은 동안에는 이것이 먼저 보인다
export function gritLine() { const i = gritNow(); if (i < 0) return null; const g = GRIT[i], p = g.at(), extra = i === 1 && q0.i ? ` ${q0.i}/6` : i === 3 && q0.d ? ` ${Math.round(q0.d)}/${LEN}m` : i === 3 && !S().glider ? '. 바람 날개가 먼저 필요합니다' : ''; return { q: { t: `기운 수련: ${g.n}`, d: g.d }, w: [g.d + extra, p] }; }
// 사범 아라의 대화에 넣을 한 줄
export function gritOpt() { const s = S(), i = s.grit || 0; if (i >= 5) return null; const g = GRIT[i], on = gritNow() >= 0; return [on ? '기운 수련 쉬기' : `기운 수련 받기 (${i + 1}/5)`, on ? `${g.n}: 나중에 다시 받을 수 있습니다` : `${g.n}: ${g.d}. 끝내면 스태미나 +${g.st}`, () => { s.cnt.grit = on ? 0 : 1; s.seen.grit = 1; q0 = {}; if (!on) { Snd.play('up'); UI.flash(`${g.n}! 화살표를 따라가세요. 실패해도 잃는 것은 없습니다`); } G.save(); }]; }
export const gritHtml = () => { const s = S(), i = s.grit || 0; return s.cnt.village ? `<h3>기운 수련</h3>${GRIT.map((g, k) => `<div class="ql ${k < i ? 'ok' : ''}"><b>${k > i ? '???' : g.n}</b> ${k < i ? `스태미나 +${g.st}` : k === i ? `<span>${g.d}</span>` : ''}</div>`).join('')}<p class="dim">사범 아라에게 하나씩 받습니다. 지금 스태미나 ${s.maxSt}</p>` : ''; };
Object.assign(G, { grit: { RUN, GRIT, now: gritNow, state: () => q0, towing, shoreOf, sink } });
