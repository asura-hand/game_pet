// 무기로 하는 일: 바꿔 들기, 재질과 이름난 무기의 특별한 힘, 세상에서 쓰는 법, 첫 무기와 제작법 얻기, 찜한 무기 안내. 표는 armory.js, 모형은 arms.js, 고르는 화면은 smithy.js
import * as THREE from 'three';
import { E, $, V3, PI, TAU, angD, rnd, scene, cam, burst, dust, ring, spark, pop } from './engine.js';
import * as Ar from './armory.js'; import * as R from './rules.js'; import * as L from './land.js'; import * as W from './world.js'; import * as T from './things.js'; import * as Sp from './spots.js'; import * as Snd from './audio.js'; import * as UI from './ui.js'; import { G, me, pet } from './state.js';
import { hold, later, target, hearts, evoRef } from './game.js'; import { drop, obj, gain, folk, vein, near1 } from './play.js'; import { M, inMine } from './mine.js'; import { starNight, josa } from './life.js'; import { starFall, loose, maxHp } from './job.js'; import { FOES } from './foes.js'; import { HATS } from './gearbook.js'; import { Shape, solid } from './shape.js'; import { shards } from './nest.js';
const S = () => G.S, { sin, cos, hypot, min, max, atan2 } = Math, near = (p, q, r) => hypot(p.x - q.x, p.z - q.z) < r;
const live = () => G.foes.filter(f => !f.dead && !f.far && !f.held), around = (x, z, r) => live().filter(f => hypot(f.p.x - x, f.p.z - z) < r + f.R), CD = {}, ready = (k, t) => { if (E.time < (CD[k] || 0)) return false; CD[k] = E.time + t; return true; };
// ---------- 바꿔 들기 ---------- 공격, 구르기, 헤엄, 오르기 중에 누르면 그 동작이 끝난 뒤 바뀐다
let want = 0, cool = 0, grow = 0; const CAN = ['ground', 'air', 'ride', 'glide'];
export function press() { const s = S(); if (!s || G.mode !== 'play' || !Ar.owns(s, s.hand[1])) return; if (me.be) return UI.flash('내 모습으로 돌아온 뒤에 바꿀 수 있습니다'); if (quiz) return UI.flash('과녁을 다 맞힌 뒤에 바꿀 수 있습니다'); want = 1; }
export function swapNow() { const s = S(); if (!Ar.swap(s)) return false; cool = 0.35; me.combo = 0; fresh(); s.cnt.swap = (s.cnt.swap || 0) + 1; s.seen.swap = 1; G.kit?.swapped(); return true; }
// 손에 든 무기를 새로 쥔다
export function fresh() { const p = Ar.cur(S()), c = Ar.colorOf(p.r); G.gearUp(); UI.arms(); if (['ground', 'air', 'ride'].includes(me.st)) { hold('sword'); me.u.an.upper('use', { speed: 2.4, at: 0.1, again: 1 }); } grow = 0.35; const a = me.ry + 0.6, x = me.p.x + sin(a) * 0.45, z = me.p.z + cos(a) * 0.45; spark(x, me.p.y + 1.1, z, 1.2, c); burst(x, me.p.y + 1, z, [c, '#fff'], 8, 1.6, 2, 0.7); Snd.clang(p.named !== undefined ? 9 : p.m, 1); }
// ---------- 특별한 힘 ---------- 맞을 때마다(touch), 마지막 공격마다(finish), 이길 때(slain)
const mat = () => { const p = Ar.cur(S()); return p.named === undefined ? p.m : -1; }, named = () => Ar.cur(S()).named;
export const woody = () => mat() === 0, vs = f => mat() === 3 && (f.night || f.k === 'bone' || f.k === 'dark') ? 1.3 : 1, crit = c => c + (mat() === 7 ? 0.1 : 0), luck = () => mat() === 2 ? 1.1 : 1;
export function touch(f, d, C) {
  const s = S(), m = mat(), n = named(), last = C.last || C.big, P = f.p, big = f.B || f.k === 'giant';
  if (m === 1 && last && !big) f.stun = max(f.stun, 0.8);
  if (m === 4 && last) { ring(P.x, P.y, P.z, 3.4, '#c8f0ff', 0.35); for (const g of around(P.x, P.z, 3.4)) if (g !== f) g.hurt(d * 0.2, P.x, P.z, 2, { stop: 0 }); }
  if (m === 6 || s.gear?.hat === 'flamecrown' && Math.random() < 0.18) G.react.burnFoe(f);
  if (m === 8 && Math.random() < 0.18 && ready('breath', 1.6)) breath(d);
  if (m === 9 && Math.random() < 0.14 && !me.star) { me.star = 1; const p = P; starFall(p.x, p.y, p.z, () => { me.star = 0; for (const g of around(p.x, p.z, 1.9)) g.hurt(d * 0.6, p.x, p.z, 3, { big: 1 }); }); }
  if (n === 0 && Math.random() < 0.16 && ready('coin', 2.5)) { for (let i = 0; i < 4; i++) drop('money', P.x, P.y + 1, P.z, 1 + Math.round(f.lv * 0.12)); Snd.play('coin'); pop('동전!', P.x, P.y + f.top + 0.2, P.z, 'gold'); }
  if (n === 4 && (f.nip = (f.nip || 0) + 1) >= 5) { f.nip = 0; if (f.B) f.slow = max(f.slow || 0, 1.2); else { f.halt = 1.5; f.froze = 1; } burst(P.x, P.y + f.top * 0.5, P.z, ['#e6faff', '#ffffff', '#8fd0ff'], 18, 3, 3); ring(P.x, P.y, P.z, 2, '#c8ecff', 0.5); Snd.play('crack'); }
}
function breath(d) { const a = me.ry, P = me.p, o = pet.o?.visible && !pet.hide && near(pet.p, P, 9) ? pet.p : P; Snd.play('fire'); for (let i = 0; i < 26; i++) later(i * 0.012, () => { const l = 0.8 + i * 0.22, q = a + rnd(-0.3, 0.3); dust(P.x + sin(q) * l, P.y + 1.1 - l * 0.05, P.z + cos(q) * l, 1, 0.8, ['#8a6aff', '#c8b0ff', '#ffffff'][i % 3], 0.8 + l * 0.12); }); later(0.15, () => { for (const g of around(P.x + sin(a) * 3.2, P.z + cos(a) * 3.2, 3)) g.hurt(d * 0.8, P.x, P.z, 5, { big: 1, stop: 0.02 }); }); }
// 마지막 공격이 나가는 순간 한 번
export function finish(C) { const n = named(), a = me.ry, P = me.p; Snd.clang(n !== undefined ? 9 : mat(), 0.7); if (n === 3 && target(7) && ready('bone', 3)) soldier(target(7)); if (n === 5 && R.isNight(S())) { spark(P.x + sin(a), P.y + 1.1, P.z + cos(a), 3, '#fff0b0'); ring(P.x, P.y, P.z, 5, '#ffe9a0', 0.5); loose({ bolt: 'wave', m: 0.8, pierce: 1 }, null, 1); } }
export function slain(f) { const s = S(), P = f.p; if (mat() === 5 && Math.random() < 0.2 && s.hp < maxHp(s)) { hearts(1); burst(me.p.x, me.p.y + 1.4, me.p.z, ['#ff6a8a', '#fff'], 8, 1.4, 2); } }
// 장군의 대검: 뼈 병사 하나가 솟아 한 번 베고 사라진다
let bone = null; const boneMan = () => { if (!bone) { bone = FOES.bone('#efe7d2', 1); bone.traverse(m => { m.castShadow = false; }); bone.visible = false; scene.add(bone); } return bone; };
function soldier(f) { const o = boneMan(), a = me.ry + PI, x = f.p.x - sin(a) * (f.R + 1.1), z = f.p.z - cos(a) * (f.R + 1.1), y = L.heightAt(x, z), u = o.userData, d0 = Ar.dmg(S()); o.visible = true; o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(0.01); dust(x, y + 0.3, z, 8, 1.6, '#efe7d2'); u.an.play('swE', { fade: 0, again: 1, speed: 1.2 }); let t = 0, h = 0; run.push(dt => { t += dt; o.scale.setScalar(t < 0.15 ? t / 0.15 : t > 0.95 ? max(0.01, (1.1 - t) / 0.15) : 1); u.update(E.time, dt); if (t > 0.32 && !h) { h = 1; Snd.play('swing'); if (!f.dead) f.hurt(d0 * 0.5, x, z, 4, { stop: 0.03 }); } if (t < 1.1) return true; o.visible = false; return false; }); }
const run = [];
// 꽃버섯 지팡이: 구슬이 터진 자리에 버섯이 돋아 둘레의 적을 재운다
function shroom(p) { if (!ready('shroom', 8)) return; const m = T.herb('mush'), x = p.x, z = p.z, y = L.heightAt(x, z); m.position.set(x, y, z); scene.add(m); ring(x, y, z, 3, '#ffb0d0', 0.6); burst(x, y + 0.5, z, ['#ffb0d0', '#fff', '#ff8ab4'], 16, 2.4, 3); for (const f of around(x, z, 3)) { if (f.B) f.slow = max(f.slow || 0, 1.5); else { f.halt = 3; f.froze = 0; f.tk = 0; pop('쿨쿨', f.p.x, f.p.y + f.top + 0.2, f.p.z, 'pink'); } } let t = 0; run.push(dt => { t += dt; m.scale.setScalar(max(0.01, (t < 0.3 ? t / 0.3 : t > 2.7 ? (3 - t) / 0.3 : 1) * 2.4)); if (t < 3) return true; scene.remove(m); return false; }); }
// 구슬이 땅이나 적에 닿았을 때: 펫의 속성을 띤다. 돌려주는 것은 적에게 붙는 속성(작은 구슬은 번개만)
export function landed(p, C) { if (named() === 2) shroom(p); const e = pet.w?.el; if (e && !pet.hide) G.react.splash(p.x, p.z, C.big ? 2.4 : 1, e); }
export const orbEl = C => { const e = pet.hide ? null : pet.w?.el; return C.bolt === 'orb' && e && (C.big || e === 'volt') ? e : undefined; }, orbCol = () => ({ fire: '#ff9a4a', ice: '#a8ecff', volt: '#fff27a', leaf: '#a8f08a', sea: '#7ac8ff' })[pet.w?.el];
// 화살 하나가 셋으로(여왕벌의 활)
export const split = (C, tg) => named() === 1 && C.bolt === 'arrow' ? [0, 1, 2].map(i => [{ ...C, bolt: 'bee', m: C.m * 0.36 }, live().filter(f => near(f.p, me.p, 19)).sort((a, b) => a.p.distanceToSquared(me.p) - b.p.distanceToSquared(me.p))[i] || tg, (i - 1) * 0.3]) : null;
// ---------- 세상에서 쓰는 법 ---------- 쌍단검: 살금살금. 봉: 짚고 높이 뛰기. 활: 열매, 벌집, 과녁
const kind = () => Ar.kindOf(S()); export const stealth = () => kind() === 'rogue' && me.st === 'ground' && hypot(me.vx, me.vz) < 3.2 ? 0.55 : 1;
export function vault() { if (kind() !== 'tamer' || !me.sprint || me.lift) return 1; hold('sword'); later(0, () => { if (me.st === 'air') me.u.an.play('flip', { again: 1, speed: 1.15, loop: 0 }); }); ring(me.p.x, me.p.y, me.p.z, 1.8, '#ffe2a0', 0.35); Snd.play('boing'); return Math.sqrt(1.4); }
const marks = []; let hush = null; const H = (a, b) => { let h = (Math.round(a * 10) * 374761393 + Math.round(b * 10) * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const bunch = () => { const f = new Shape(); for (let i = 0; i < 6; i++) { const a = i * 2.4; f.ball(0.13, i % 2 ? '#ff7a3a' : '#ff9a4a', '#ffe0a0', { x: sin(a) * 0.14, y: -0.1 - i * 0.05, z: cos(a) * 0.14, det: 1 }); } f.loft([{ y: 0.2, z: 0, w: 0.03, h: 0.03 }, { y: -0.1, z: 0, w: 0.03, h: 0.03 }], 5, '#6a8a3a'); return f; }, hive = () => { const f = new Shape(); f.loft([[0.22, 0.03], [0.16, 0.2], [0.02, 0.36], [-0.14, 0.38], [-0.28, 0.26], [-0.36, 0.06]].map(([y, w]) => ({ y, z: 0, w, h: w })), 12, i => i % 2 ? '#e8a83a' : '#ffc85a').ball(0.055, '#5a3420', '#5a3420', { y: -0.08, z: 0.18, sz: 0.5 }); return f; }, board = () => { const f = new Shape(); f.push(0, 0, 0, PI / 2); for (const [r, c, y] of [[0.62, '#e8503a', 0], [0.48, '#fff6e4', 0.03], [0.34, '#4a8ad0', 0.06], [0.17, '#ffd23a', 0.09]]) f.loft([{ y, z: 0, w: r * 2, h: r * 2 }, { y: y + 0.06, z: 0, w: r * 2, h: r * 2 }], 20, c); f.pop(); return f; };
const GEO = {}, mesh = (k, f) => { const m = new THREE.Mesh(GEO[k] ||= f().mesh(solid).geometry, solid); m.castShadow = true; return m; };
export const TG = [[7, 9, 1.4], [15.5, 5, 2.2], [18, -4, 3.2], [13, -12, 1.8], [4, -15, 4.2]]; // 사범 아라 둘레의 과녁 다섯 [x, z, 높이]
// 자리 놓기(섬의 물건을 새로 놓을 때마다)
export function lay() { marks.length = 0; for (const t of W.trees) { if (t.s < 0.95 || H(t.x, t.z) > 0.075 || t.cut) continue; const hv = H(t.z, t.x) < 0.35, a = H(t.x, 3) * TAU, x = t.x + sin(a) * 1.05 * t.s, z = t.z + cos(a) * 1.05 * t.s; mark({ k: hv ? 'hive' : 'bunch', x, z, y: t.y + t.h * 0.6, tree: t, r: 0.5 }); }
  const v = L.PLACE.village; TG.forEach(([x, z, h], i) => { const X = v.x + 21 + x, Z = v.z - 1.5 + z; mark({ k: 'board', i, x: X, z: Z, y: L.heightAt(X, Z) + h, h, r: 0.75 }); }); }
function mark(q) { const o = { ...q, p: new V3(q.x, q.y, q.z), R: 0.3, top: 0, mark: 1, wait: 0, regen: q.k !== 'board', get dead() { return !!(o.wait > 0 || o.tree?.cut || o.k === 'board' && (!boardOn() || o.hit)); }, hurt() { } }; marks.push(o); obj(Object.assign({ x: q.x, y: q.y, z: q.z, far: q.k === 'board' ? 70 : 46, get regen() { return o.regen; }, get wait() { return o.wait; }, set wait(v) { o.wait = v; } }, { mk: () => { const g = new THREE.Group(); if (o.k === 'board') { const m = mesh('board', board), v = L.PLACE.village; g.add(m, stick(o.h)); g.rotation.y = atan2(v.x + 21 - o.x, v.z - 1.5 - o.z); } else g.add(mesh(o.k, o.k === 'hive' ? hive : bunch)); return g; }, tick: m => { m.visible = o.k === 'board' ? boardOn() : !o.dead; if (o.k === 'board') { m.scale.setScalar(o.hit ? 0.8 : 1); m.rotation.x = o.hit ? -0.5 : 0; } else m.rotation.z = sin(E.time * 1.6 + o.x) * 0.06; } })); }
const stick = h => { const f = new Shape(); f.loft([{ y: -h - 0.3, z: -0.06, w: 0.12, h: 0.12 }, { y: 0, z: -0.06, w: 0.1, h: 0.1 }], 7, '#8a5a34'); return f.mesh(solid); };
let quiz = null; const boardOn = () => !!quiz || !!S()?.arms?.archer;
// 활로 겨눌 것: 앞쪽에 있는 가장 가까운 것
export const aim = r => kind() !== 'archer' ? null : marks.filter(o => !o.dead && near(o.p, me.p, r) && Math.abs(o.y - me.p.y) < 12).map(o => [o, hypot(o.x - me.p.x, o.z - me.p.z) + 9 * Math.abs(ang(o))]).sort((a, b) => a[1] - b[1])[0]?.[0] || null; const ang = o => angD(me.ry, atan2(o.x - me.p.x, o.z - me.p.z));
export function struck(p, b) { if (b.kind === 'orb') return false; for (const o of marks) { if (Math.abs(o.x - p.x) > 1 || Math.abs(o.z - p.z) > 1 || o.dead || o.p.distanceTo(p) > o.r) continue; knock(o); return true; } return false; }
function knock(o) { const s = S(); if (o.k === 'board') { o.hit = 1; Snd.play('gem'); burst(o.x, o.y, o.z, ['#ffd23a', '#fff', '#e8503a'], 16, 3, 3); const n = marks.filter(q => q.k === 'board' && q.hit).length; pop(`${n} / 5`, o.x, o.y + 0.9, o.z, 'gold big'); if (n >= 5) passed(); return; }
  o.wait = 420; const k = o.k === 'hive' ? 'honey' : 'berry'; s.cnt.shot = (s.cnt.shot || 0) + 1; burst(o.x, o.y, o.z, [R.ITEMS[k].c, '#8fc04a', '#fff'], 12, 2, 2); Snd.play('pluck'); for (let i = 0; i < (k === 'honey' ? 2 : 3); i++) drop(k, o.x, o.y, o.z); gain(3); }
// 과녁 다섯: 활이 없으면 빌려서. 다 맞히면 받는다. 활이 있으면 하루 한 번 상금
export function startQuiz() { const s = S(); marks.forEach(o => { if (o.k === 'board') o.hit = 0; }); quiz = { t: 0, own: !!s.arms.archer, r: s.arms.archer ? 'archer.' + Math.max(...s.arms.archer) : 'archer.0' }; if (Ar.cur(s).k !== 'archer') Ar.BOR.r = quiz.r; fresh(); UI.banner('과녁 다섯', '공격을 누르면 앞에 있는 과녁을 겨눕니다', 2600); }
function endQuiz() { quiz = null; if (Ar.BOR.r) { Ar.BOR.r = ''; G.gearUp(); UI.arms(); } }
function passed() { const s = S(), q = quiz; if (q) endQuiz(); later(0.8, () => marks.forEach(o => { o.hit = 0; })); s.cnt.aim = (s.cnt.aim || 0) + 1; if (!s.arms.archer) return give('archer.0', '사범 아라: 눈이 좋구나. 그 활은 이제 네 것이다.'); if (s.aimD === s.day) return UI.flash('다섯 개 모두 맞혔습니다!'); s.aimD = s.day; Snd.play('win'); for (let i = 0; i < 5; i++) drop('money', me.p.x, me.p.y + 1.2, me.p.z, 4 + Math.round(s.lvl * 0.6)); gain(12 + s.lvl * 3); UI.flash('다섯 개 모두 맞혔습니다! 오늘의 상금입니다'); }
// ---------- 얻기 ---------- 장면은 조용할 때 하나씩
const gifts = []; export const calm = () => G.mode === 'play' && !G.shot && !G.boss && !G.arena && !G.race && !G.trial && !G.bm && !evoRef.v && !UI.isOpen() && !UI.bannerOn() && E.time > (G.calm || 0) && me.st === 'ground' && !me.be && !me.lift && !pet.busy && !G.sit;
export function give(r, how = '') { const s = S(), first = !s.hand[1]; if (!Ar.add(s, r)) return false; UI.arms(); gifts.push(() => { show(r, how); if (first && s.hand[1] === r) s.seen.arm2 = 1; }); G.save(1); return true; }
export const show = (r, how = '') => G.getItem(Ar.nameOf(r), `${how ? how + ' ' : ''}${Ar.sayOf(r)}.`, Ar.colorOf(r), 1, r);
export function learn(m, how) { const s = S(); if (Ar.knows(s, m) && s.recipe.includes(m)) return false; s.recipe.push(m); gifts.push(() => G.getItem(`${Ar.MAT[m].n} 무기 제작법`, `${how} 이제 대장간에서 ${Ar.MAT[m].n} 무기를 만들 수 있습니다. 검, 활, 쌍단검, 지팡이, 봉 모두 됩니다.`, Ar.MAT[m].c, 1)); G.save(1); return true; }
export const prize = i => give('#' + i, `${josa(Ar.NAMED[i].at + '(이)가')} 남긴 무기입니다.`);
// 대장간에 맡겨진 이름난 무기 받기
export const takeKept = () => { const l = Ar.kept(S()); l.forEach(i => give('#' + i, '도윤이 맡아 두었던 무기입니다.')); return l.length; };
export function mined(o) { const s = S(); if (R.isNight(s) && Math.random() < 0.3) drop('silver', o.x, o.y + 1, o.z); if (o.ore === 'dia' && !s.recipe.includes(7)) learn(7, '다이아를 처음 캤습니다.'); }
// 마을 사람에게 말 걸 때 더해지는 것
export function npcOpt(i) { const s = S(), n = s.lvl; if (!s.cnt.elder) return [];
  if (i === 4) return n >= 4 || s.arms.archer ? [[s.arms.archer ? '과녁 쏘기' : '활 배우기: 과녁 다섯', s.arms.archer ? (s.aimD === s.day ? '오늘 상금은 받았습니다' : '다섯 개를 맞히면 상금') : '활을 빌려줍니다. 다 맞히면 나무 활을 받습니다', startQuiz]] : [];
  if (i === 0 && n >= 8 && !s.arms.mage) { const k = min(3, s.spirits.length); return [[k < 3 ? `정령 셋 찾기 (${k}/3)` : '정령 이야기 들려주기', k < 3 ? '숨은 정령 셋을 찾으면 지팡이를 받습니다' : '지팡이를 받습니다', () => k < 3 ? UI.talk('촌장 루비', ['정령은 이상하게 쌓인 돌 밑, 바람개비, 노란 꽃길 끝에 숨어 있단다.', '셋을 찾으면 내가 젊을 때 쓰던 지팡이를 주마.']) : give('mage.0', '촌장 루비: 정령들이 너를 좋아하는구나. 이걸 받으렴.')]]; }
  if (i === 2 && s.pets.length && !s.arms.tamer) { const no = R.held(s, 'wood') < 10; return [['친구 펫과 노는 봉', `나무 ${min(10, R.held(s, 'wood'))}/10 을 가져오면 깎아 줍니다`, () => { R.pay(s, { wood: 10 }); give('tamer.0', '목수 하나: 이걸로 펫을 불러 봐. 달리다 뛰면 짚고 높이 뛸 수도 있어.'); }, no]]; }
  if (i === 3) return [['무기와 제작법', '쌍단검, 은, 특별 진열', stall]]; return []; }
// 보리네 특별 진열: 사흘마다 모자 하나. 정해진 값으로 보여 준다(뽑기가 아니다)
const special = s => { const l = Object.keys(HATS).filter(k => HATS[k].cost && k !== 'flamecrown'); return l[Math.floor(s.day / 3) % l.length]; };
export function stall() { const s = S(), o = [], sv = s.silv?.[0] === s.day ? s.silv[1] : 0, left = Ar.SILVER_DAY - sv, buy = (c, f) => () => { s.money -= c; Snd.play('coin'); f(); G.save(1); }; const cost = c => UI.costT(c);
  if (!s.arms.rogue) o.push([s.lvl < 6 ? '쌍단검 (레벨 6부터)' : '나무 쌍단검', cost(Ar.KNIFE), buy(Ar.KNIFE, () => give('rogue.0', '상인 보리: 가볍고 빨라. 살금살금 걸어 봐!')), s.lvl < 6 || s.money < Ar.KNIFE]);
  if (!Ar.knows(s, 3)) o.push(['은 무기 제작법', cost(Ar.RECIPE.silver), buy(Ar.RECIPE.silver, () => learn(3, '보리네 상점에서 샀습니다.')), s.money < Ar.RECIPE.silver]);
  o.push([`은 1개 (오늘 ${left}개 남음)`, `${cost(Ar.SILVER_COST)} 가진 은 ${R.held(s, 'silver')}`, buy(Ar.SILVER_COST, () => { s.silv = [s.day, sv + 1]; R.give(s, 'silver'); UI.feed('silver', 1); stall(); }), left < 1 || s.money < Ar.SILVER_COST]);
  { const k = special(s), q = HATS[k], c = Math.round(q.cost * 0.8), has = s.gear.have.includes('hat:' + k); o.push([`특별 진열: ${q.n}`, has ? '이미 가지고 있습니다' : `재료 없이 ${cost(c)}. ${q.d}`, buy(c, () => { s.gear.have.push('hat:' + k); UI.flash(josa(`${q.n}(을)를 샀습니다. 옷장에서 쓸 수 있습니다`)); }), has || s.money < c]); }
  o.push(['다음에', '', null]); return UI.talk('상인 보리', ['반짝이는 건 다 여기 있어. 무엇이 나올지 숨기는 건 안 팔아!'], o); }
// ---------- 찜한 무기 ---------- 모자란 것 하나와 갈 곳
const oreAt = k => inMine() && vein(k) || (() => { const l = Sp.ores.filter(o => o.ore === k).map(o => Sp.mines[o.pit]).filter(Boolean); return l.length ? near1(l) : null; })(), campOf = ks => { const l = Sp.camps.filter(c => !S().camps[c.id] && c.foes.some(f => ks.includes(f.k))); return l.length ? near1(l) : null; };
const place = k => k === 'wood' ? (() => { const l = W.trees.filter(t => !t.cut); return near1(l); })() : k === 'silver' ? folk(3) : k === 'star' ? shards()[0] || null : k === 'bloom' ? null : k === 'horn' ? campOf(['goblin']) : k === 'silk' ? campOf(['spider']) : k === 'bone' ? campOf(['bone']) : k === 'core' ? campOf(['giant']) : oreAt(k);
const lockAt = (s, p) => p.named !== undefined ? L.PLACE['b' + p.named] || L.PLACE.peak : !s.arms[p.k]?.length ? folk({ archer: 4, rogue: 3, mage: 0, tamer: 2 }[p.k] ?? 1) : p.m === 3 ? folk(3) : p.m === 7 ? oreAt('dia') : null;
export function wantNow(s = S()) { const r = Ar.want(s); if (!r) return null; const n = Ar.nameOf(r), why = Ar.lock(s, r), p = Ar.parse(r); if (why) return { r, t: `${n}: ${why}`, at: lockAt(s, p) }; const c = Ar.price(s, r); for (const [k, v] of Object.entries(c.need)) if (R.held(s, k) < v) return { r, t: `${n}: ${R.partN(k)} ${R.held(s, k)}/${v}`, at: place(k) }; return s.money < c.cost ? { r, t: `${n}: 돈 ${s.money} / ${R.won(c.cost)}`, at: folk(3) } : { r, t: `${n}: 대장간에서 만들 수 있습니다`, at: folk(1), ok: 1 }; }
export function wish(r) { const s = S(); s.wants = s.wants === r ? '' : r; G.wantGo = s.wants ? 1 : 0; Snd.play('tap'); if (s.wants) UI.flash(`찜했습니다. 화면의 할 일 아래에 모자란 것이 나옵니다`); G.save(); }
let told = ''; export function line() { const q = wantNow(), e = $('want'); if (!q) { e.hidden = true; return null; } e.hidden = false; const t = '♥ ' + q.t; if (e.dataset.t !== t + G.wantGo) { e.dataset.t = t + G.wantGo; e.textContent = t; e.classList.toggle('on', !!G.wantGo); } if (q.ok && told !== q.r) { told = q.r; UI.flash(josa(`${Ar.nameOf(q.r)}의 재료가 다 모였습니다. 대장간에서 만드세요`)); Snd.play('quest'); } return G.wantGo ? q.at : null; }
export const bind = () => { $('want').onclick = () => { G.wantGo = G.wantGo ? 0 : 1; Snd.play('tap'); }; };
// ---------- 매 순간 ----------
let slowT = 0; const RG = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 28), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false })); RG.renderOrder = 4; RG.visible = false; scene.add(RG);
export function tick(dt) { const s = S(); if (!s) return; cool = max(0, cool - dt); if (want && cool <= 0 && CAN.includes(me.st) && !me.lift) { want = 0; swapNow(); }
  if (grow > 0) { grow = max(0, grow - dt); const k = 1 - grow / 0.35; for (const w of me.u.arms || []) w.scale.setScalar(0.25 + 0.75 * (1 - (1 - k) ** 3) + sin(k * PI) * 0.12); }
  for (let i = run.length - 1; i >= 0; i--) if (!run[i](dt)) run.splice(i, 1);
  if (quiz && (quiz.t += dt) > 1 && !near(me.p, { x: L.PLACE.village.x + 21, z: L.PLACE.village.z - 1.5 }, 30)) { const own = quiz.own; endQuiz(); if (!own) UI.flash('활을 돌려주었습니다. 다시 배우려면 사범 아라에게 말을 거세요'); }
  const q = ['ground', 'atk'].includes(me.st) && !target(17) && !G.shot ? aim(17) : null; RG.visible = !!q; if (q) { RG.position.copy(q.p); RG.quaternion.copy(cam.quaternion); const k = (1 + sin(E.time * 5) * 0.06) * (q.k === 'board' ? 1.15 : 1); RG.scale.setScalar(k); }
  if ((slowT -= dt) > 0) return; slowT = 0.5; if (gifts.length && calm()) return gifts.shift()();
  if ((s.cnt.skel || 0) >= Ar.NIGHTS && !s.recipe.includes(5)) learn(5, `밤에 해골 ${Ar.NIGHTS}마리를 이겼습니다.`); if (!s.recipe.includes(9) && me.big && me.big === G.big?.Wh && R.isNight(s) && starNight(s.day)) learn(9, '별똥별이 쏟아지는 밤, 하늘 고래의 등에서 별빛 쓰는 법을 보았습니다.');
  if (s.cut0 && calm() && !window.noGuide) { delete s.cut0; UI.talk('새 소식', ['직업이 없어졌습니다. 이제 여러 무기를 모아 바꿔 들 수 있습니다.', `지금까지 만든 무기는 모두 그대로 있습니다.${s.cnt.jobBack ? ` 직업을 바꿀 때 낸 돈 ${R.won(s.cnt.jobBack * 100)}도 돌려드렸습니다.` : ''} 옷 모양은 옷장에서 마음대로 고릅니다.`]).then(() => G.save(1)); } }
export const clear = () => { gifts.length = run.length = 0; want = 0; quiz = null; Ar.BOR.r = ''; told = ''; if (bone) bone.visible = false; };
export const state = { get quiz() { return quiz; }, marks, gifts };
G.hands = { press, tick, lay, line, slain, mined, prize, clear, state, wish, learn, give };
