// 지금 데리고 있는 펫이 누구이고, 몇 살이고, 무엇을 할 수 있는지 한곳에서 정한다(운명의 펫과 친구 펫을 같은 모양으로 다룬다)
//  pet.w 가 그 답이다. game.js, play.js, ui.js 는 FORMS[S.form] 대신 pet.w 를 본다. 규칙의 숫자는 grow.js 와 petbook.js 에 있다
import * as R from './rules.js'; import * as A from './grow.js'; import { fitMul, PET, EL, LINES, DRAKE, skills, stats, PMAX, pneed } from './petbook.js';
import { buildPet } from './models.js'; import { buildBeast } from './beast.js'; import { prep, petKeys } from './baked.js'; import { freeRig } from './sculpt.js'; import { dressPet } from './gear.js'; import { shine } from './shiny.js'; import { petMul, jobId } from './job.js'; import { PETGEAR } from './gearbook.js';
import { G, me, pet } from './state.js'; import { josa } from './life.js'; import { E, scene, lerp, clamp, dust } from './engine.js';
const { FORMS } = R, S0 = () => G.S, root = id => id.replace(/\d$/, ''), first = id => id.replace(/\d$/, '1');
// ---------- 친구 펫의 나이 ---------- 구미호와 달토끼는 레벨 말고도 조건(prog)을 채워야 셋째 모습이 된다
export const wall3 = (S, p) => { const q = PET[root(p.i) + '3']; if (!/^(fox|rabbit)/.test(p.i) || !q?.prog) return null; const [a, b] = q.prog(S); return a < b ? { a, b, how: q.how } : null; };
const rawLv = (S, p) => { const s3 = A.steps(PET[p.i])[2]; return p.l >= s3 && wall3(S, p) ? s3 - 1 : p.l; }; export const palRaw = (S, p) => A.age(PET[p.i], rawLv(S, p)); // 레벨로 따진 나이
export const palSeen = (S, p) => p.g?.length ? Math.max(...p.g.map(q => q[1])) : palRaw(S, p); // 자라는 장면까지 본 나이. 집에 있는 동안 큰 만큼은 함께 다닐 때 하나씩 보여 준다
export const lvOf = (S, p) => Math.min(rawLv(S, p), (A.steps(PET[p.i])[palSeen(S, p)] ?? PMAX + 1) - 1); // 몸이 자란 만큼의 레벨
export const palAge = (S, p) => A.age(PET[p.i], lvOf(S, p)), palId = (S, p) => A.idAt(p.i, lvOf(S, p));
export const palName = (S, p) => p.n || A.nameAt(palId(S, p), p.l, palAge(S, p)), formName = (S, i = S.form) => A.nameAt(FORMS[i].id, 1, Math.max(1, A.formAge(S, i)));
export const hearts4 = h => Math.min(4, Math.floor((h || 0) / 25)), heartMul = h => 1 + hearts4(h) * 0.02;
const MLIKE = { fire: 'meat', earth: 'meat', volt: 'honey', leaf: 'berry', sea: 'fish', ice: 'fish', star: 'mush', light: 'honey' }; export const likeOf = id => PET[id].line === 'story' ? FORMS.find(f => f.id === id).like : LINES[PET[id].line].like || MLIKE[PET[id].el];

// ---------- 힘 ---------- 이야기 펫의 힘 표를 레벨로 이어 쓴다. 친구 펫도 같은 레벨이면 비슷하게 세다
const curve = l => { let i = 0; while (FORMS[i + 1] && l >= FORMS[i + 1].lv) i++; const a = FORMS[i], b = FORMS[i + 1]; return b ? lerp(a.atk, b.atk, clamp((l - a.lv) / (b.lv - a.lv), 0, 1)) : a.atk; };
const base = (l, eff) => (5 + l * 1.5) * (1 + eff * 0.35), medal = S => 1 + (S.stat?.atk || 0) * 0.05;
export const formAtkOf = (S, i = S.form) => base(S.lvl, A.formAtk(S, i)) * medal(S) * A.trainMul(S.tr).pow * heartMul(S.h0);
// 갓 깨어난 아기도 주인 곁에서는 조금 힘을 낸다(레벨 차이의 40%를 메운다)
export const palAtkOf = (S, p) => { const l = p.l + Math.max(0, S.lvl - p.l) * 0.4, P = PET[palId(S, p)]; return base(l, curve(l)) * stats(P, l).atk / (10 + l * 2.1) * medal(S) * A.trainMul(p.tr).pow * heartMul(p.h); };
export const petAtk = (S = S0()) => Math.max(1, Math.round((pet.w?.p ? palAtkOf(S, pet.w.p) : formAtkOf(S, pet.w?.f ?? S.form)) * petMul(S) * fitMul(pet.w?.id, jobId(S)) * (1 + gearSt('atk'))));
// 펫 옷의 힘: 이름은 gearbook.js PETGEAR 의 st
export const gearSt = k => { const S = S0(), w = pet.w; if (!S || !w) return 0; const q = w.p ? w.p.w : S.wear0; let v = 0; for (const s of ['hat', 'neck', 'back']) v += PETGEAR[q?.[s]]?.st?.[k] || 0; return v; };

// ---------- 누구인가 ----------
const HIT = ['bonk', 'claw', 'slam', 'chomp', 'swipe', 'claw', 'claw', 'gore', 'chomp', 'chomp'], ADULT = [1, 1, 1, 0.68, 0.66, 0.66, 0.62, 0.66, 0.58, 0.46]; // ADULT: 다 큰 몸이 따라다닐 때의 크기
const LHIT = { fox: 'chomp', rabbit: 'bonk', deer: 'gore', panda: 'swipe', turtle: 'slam', owl: 'claw', parrot: 'claw', monkey: 'swipe', otter: 'chomp', salam: 'chomp', starray: 'slam', azure: 'chomp', baekho: 'claw', jujak: 'claw', hyeonmu: 'slam', gold: 'chomp', haetae: 'gore', girin: 'gore', bonghwang: 'claw', bulgasari: 'slam', samjok: 'claw', griffin: 'claw', pegasus: 'gore', fenrir: 'chomp' };
const SWIM = ['sea', 'ice', 'turtle', 'otter', 'starray', 'hyeonmu', 'azure', 'haetae', 'gold', 'pegasus', 'girin'], LEAP = ['baekho', 'fenrir', 'griffin', 'haetae'];
const BABY = ['콩 깨물기', '냥냥 펀치', '꼬리 돌진', '아앙 물기', '꿀밤', '작은 어흥', '솜방망이', '콩콩 뿔', '세 번 앙', '햇살 재채기'];
const grown2 = (S, i) => { const a = FORMS[i].lv; return 1 + clamp((S.lvl - a) / 26, 0, 1) * 0.12; };
// sub: 잠깐 나온 예전 모습(번호). 없으면 지금 데리고 있는 펫
export function read(S, sub) {
  const p = sub === undefined ? S.pets?.[S.out] : null;
  if (p) { const id = palId(S, p), P = PET[id], l = lvOf(S, p), age = palAge(S, p), li = P.line === 'myth' ? id : P.line, K = skills(P.line === 'myth' ? P : PET[root(id) + '3']).slice(0, age === 1 ? 1 : age === 2 ? 2 : 3), fl = A.fly(P, l), big = DRAKE.includes(P.line) || P.line === 'myth';
    return { p, f: -1, id, mid: id, el: P.el, col: EL[P.el][1], name: palName(S, p), kind: A.nameAt(id, p.l, age), age, lv: p.l, t: A.bodyT(P, l), k: A.size(P, l), ride: A.ride(P, l) * (1 + tal('volt') * 0.05), fly: fl && { ...fl, sp: fl.sp * (1 + tal('azul') * 0.12 + tal('pegasus') * 0.2) }, foll: age === 3 ? (big ? 0.62 : 0.74) : age === 4 ? 0.62 : P.line === 'myth' ? lerp(1, 0.66, A.bodyT(P, l)) : age === 1 && big ? 0.8 : 1, hit: LHIT[li] || 'chomp', like: likeOf(id), K, cd: K.at(-1).cd, act: K.at(-1).n, leap: LEAP.includes(li), wall: LEAP.includes(li) || !!fl, water: SWIM.includes(li) && age > 1, dj: li === 'pegasus', brk: age >= 3 ? A.BREAK[P.el] : 0 }; }
  const i = sub ?? S.form, F = FORMS[i], age = Math.max(1, A.formAge(S, i)), t = A.formT(S, i, R.need(S.lvl)), ab = age > 1;
  return { p: null, f: i, id: F.id, mid: A.modelAt(F.id, age), el: PET[F.id].el, col: EL[PET[F.id].el][1], name: S.n0 && sub === undefined ? S.n0 : formName(S, i), kind: formName(S, i), age, lv: S.lvl, t, k: age === 4 ? lerp(1.4, 1.9, clamp((S.lvl + S.exp / R.need(S.lvl) - 58) / 2, 0, 1)) : lerp(1, grown2(S, i), t), ride: A.formRide(S, i), fly: A.formFly(S, i), foll: age === 4 ? 0.62 : lerp(1, ADULT[i], t), hit: HIT[i], like: F.like, cd: age === 1 ? 4 : F.cd, act: age === 1 ? BABY[i] : F.act.replace(/\(.*/, ''), leap: i === 6 && ab, wall: ab && (i === 6 || i === 7 || i === 9), water: ab && (i === 7 || i === 9), dj: i === 7 && ab, brk: 0 };
}
// 데리고 다닐 때의 재주. 아기는 절반, 소년부터 온전하다. 계열 이름이나 신수 id 로 묻는다
export function tal(k) { const S = S0(), p = S?.pets?.[S.out]; if (!p) return 0; const P = PET[p.i]; return (P.line === 'myth' ? P.id : P.line) === k ? palAge(S, p) > 1 ? 1 : 0.5 : 0; }
export const wild = () => !!S0() && S0().clock >= 300 && S0().clock < 470; // 밤인가

// ---------- 모형 ----------
export const suit = w => { const S = S0(), q = w.p ? w.p.w : S.wear0 || {}; return { hat: q.hat, neck: q.neck, back: q.back, fx: q.aura || null }; };
const keyOf = w => w.mid + (w.p?.s ? '*' : '') + '|' + (w.p ? 'p' + S0().pets.indexOf(w.p) : 'f' + w.f);
export async function make(w) { await prep(petKeys(w.mid)); return build(w); }
export function build(w, plain) { const o = w.p ? buildBeast(w.mid) : buildPet(w.mid); if (w.p?.s) shine(o); A.shapeAge(o, w.t, w.k); if (!plain) wearOn(o, suit(w)); o.userData.wing = 0; o.userData.fold = 1; return o; }
// 가족에게 보이는 펫 한 장: 모형 이름과 크기, 입은 옷만 적는다. 받은 쪽은 이것만으로 똑같이 만든다
export const cardOf = w => { const S = S0(), q = suit(w), r = v => Math.round(v * 100) / 100; return { i: w.p ? w.p.i : w.id, m: w.mid, f: w.p ? 0 : 1, a: Math.max(1, w.age), l: w.p ? w.p.l : S.lvl, t: r(w.t), k: r(w.k), ...(w.p?.s ? { s: 1 } : {}), w: [q.hat || '', q.neck || '', q.back || ''], tr: { ...(w.p ? w.p.tr : S.tr) } }; };
export async function fromCard(c) { await prep(petKeys(c.m)); const o = c.f ? buildPet(c.m) : buildBeast(c.m); if (c.s) shine(o); A.shapeAge(o, c.t, c.k); wearOn(o, { hat: PETGEAR[c.w[0]] ? c.w[0] : '', neck: PETGEAR[c.w[1]] ? c.w[1] : '', back: PETGEAR[c.w[2]] ? c.w[2] : '' }); o.userData.wing = 0; o.userData.fold = 1; return o; }
let FXOF = k => k; export const setFx = f => { FXOF = f; };
export function wearOn(o, q) { if (q.hat || q.neck || q.back || q.fx || o.userData.worn?.length) dressPet(o, { hat: q.hat, neck: q.neck, back: q.back, fx: q.fx ? FXOF(q.fx) : null }); return o; }
function attach(o, w, key) { if (pet.o) scene.remove(pet.o); pet.o = o; pet.u = o.userData; pet.id = w.mid; pet.key = key; pet.w = w; pet.sh = [w.t, w.k, 0]; scene.add(o); pet.u.an.play('idle'); pet.u.wing = 0; pet.u.fold = 1; pet.img = null; G.petImg = null; }
export function setPet(o, w) { const old = pet.o; attach(o, w, keyOf(w)); if (old && old !== o) { scene.remove(old); freeRig(old); } }
let seq = 0; export async function bring() { const w = read(S0()), n = ++seq, o = await make(w); if (n !== seq) { freeRig(o); return; } if (pet.sub) giveBack(); setPet(o, w); warm(); }
// 레벨과 경험치가 오를 때 몸을 조금씩 키운다. 모형이 바뀌어야 하면(나이가 넘어갈 때) 자라는 장면이 바꿔 준다
export function sync() { const S = S0(); if (!S || !pet.o || pet.busy) return; if (pet.sub?.id) return; const w = pet.sub?.p !== undefined ? read({ ...S, out: pet.sub.p }) : read(S, pet.sub ? pet.sub.i : undefined); if (w.p !== pet.w.p || w.f !== pet.w.f) return; const old = pet.w; if (w.age !== old.age) { w.age = old.age; w.ride = old.ride; w.fly = old.fly; w.mid = old.mid; w.id = old.id; w.K = old.K; w.act = old.act; w.name = old.name; w.kind = old.kind; w.foll = old.foll; w.water = old.water; w.wall = old.wall; w.leap = old.leap; w.dj = old.dj; w.hold = 1; } pet.w = w; shape(w); }
const shape = w => { const s = pet.small ? 1 : 0, t = s ? 0.12 : w.t, k = s ? 1 : w.k, q = pet.sh; if (q && Math.abs(q[0] - t) < 0.012 && Math.abs(q[1] - k) < 0.008) return; A.shapeAge(pet.o, t, k); pet.sh = [t, k, s]; };
// 거대한 펫은 마을, 광산, 집에서는 작은 모습의 그림자로 따라온다
export function mini(on) { if (!!pet.small === !!on) return; pet.small = on ? 1 : 0; pet.alt = 0; dust(pet.p.x, pet.p.y + 0.6, pet.p.z, 12, 2.4, '#fff0c8'); shape(pet.w); }

// ---------- 한 벌로 바꾸기 ---------- 다른 무기의 짝을 한가할 때 하나만 미리 만들어 두고, 바꾸는 순간에는 자리만 바꾼다
const SP = { k: '', key: '', o: null }, CDS = {}; let parking = 0; export const spare = SP;
const dropSpare = () => { if (SP.o && SP.o !== pet.o) freeRig(SP.o); Object.assign(SP, { k: '', key: '', o: null, img: null }); };
export async function park(k) { if (!k || k === mine() || parking) return null; const w = readK(k), key = keyOf(w); if (SP.o && SP.key === key) return null; parking = 1; try { const o = await make(w); if (!S0() || k === mine() || keyOf(readK(k)) !== key) { freeRig(o); return null; } A.shapeAge(o, w.t, w.k); wearOn(o, suit(w)); dropSpare(); Object.assign(SP, { k, key, o, img: null }); return o; } finally { parking = 0; } }
export const parked = k => !!SP.o && SP.key === keyOf(readK(k));
// 자리 바꾸기. 물러난 펫의 기다리는 시간은 계속 흐른다
export function change(k) { const S = S0(), w = readK(k), key = keyOf(w); if (!SP.o || SP.key !== key || pet.sub || pet.busy) return false; const old = { k: mine(), key: pet.key, o: pet.o, img: G.petImg }, o = SP.o, img = SP.img; CDS[old.k] = { c: { ...pet.cds }, cd: pet.cd, g: pet.gcd || 0, t: E.time }; if (k[0] === 'p') S.out = +k.slice(1); else { S.out = -1; S.form = +k.slice(1); } A.shapeAge(o, w.t, w.k); wearOn(o, suit(w)); attach(o, w, key); G.petImg = img; Object.assign(SP, old); const c = CDS[k], d = c ? E.time - c.t : 0; pet.cds = c ? Object.fromEntries(Object.entries(c.c).map(([n, v]) => [n, v - d])) : {}; pet.cd = c ? c.cd - d : 0; pet.gcd = c ? c.g - d : 0; pet.act = null; pet.small = 0; pet.alt = 0; pet.hide = 0; pet.lap = 0; pet.sky = 0; pet.o.visible = true; if (w.ride) S.mnt = k; return true; }
// ---------- 예전 모습이 잠깐 나와 돕는다 ----------
const pool = {}; export const poolOf = i => pool[i]?.o;
async function ready(i) { const w = read(S0(), i), key = w.mid; if (pool[i]?.key === key) return pool[i]; const o = await make(w); if (pool[i] && pool[i].o !== pet.o) freeRig(pool[i].o); return pool[i] = { o, key }; }
export const clearPool = () => { dropSpare(); for (const k in CDS) delete CDS[k]; if (pet.sub?.care) pet.sub.care(); for (const i in pool) { if (pool[i].o !== pet.o) freeRig(pool[i].o); delete pool[i]; } pet.sub = pet.main = null; };
// 탈 수 없는 펫과 다닐 때 대신 태워 줄 펫을 미리 준비해 둔다(부를 때 멈칫하지 않게)
export function warm() { const k = pick(); if (k && k !== 'ask' && k !== mine()) readyK(k).catch(() => { }); }
// 데려온 펫도 잠깐 나와 태워 준다. 모형은 하나만 남겨 둔다
const readyK = async k => { if (k[0] === 'f') return ready(+k.slice(1)); const w = readK(k), key = w.mid + (w.p.s ? '*' : ''); if (pool[k]?.key === key) return pool[k]; const o = await make(w); for (const q in pool) if (q[0] === 'p' && pool[q].o !== pet.o) { freeRig(pool[q].o); delete pool[q]; } return pool[k] = { o, key }; };
export async function lendK(k) { if (k[0] === 'f') return lend(+k.slice(1)); if (pet.sub || pet.busy) return false; pet.busy = 1; try { const q = await readyK(k), w = readK(k); pet.main = { o: pet.o, key: pet.key, w: pet.w, img: G.petImg }; pet.sub = { p: +k.slice(1) }; A.shapeAge(q.o, w.t, w.k); wearOn(q.o, suit(w)); dust(pet.p.x, pet.p.y + 0.6, pet.p.z, 10, 2, '#fff0c8'); attach(q.o, w, 'sub' + k); pet.hide = 0; pet.sky = 0; pet.o.visible = true; pet.act = null; pet.small = 0; pet.alt = 0; return true; } finally { pet.busy = 0; } }
export async function lend(i) { if (pet.sub || pet.busy) return false; pet.busy = 1; try { const q = await ready(i), w = read(S0(), i); pet.main = { o: pet.o, key: pet.key, w: pet.w, img: G.petImg }; pet.sub = { i }; A.shapeAge(q.o, w.t, w.k); dust(pet.p.x, pet.p.y + 0.6, pet.p.z, 10, 2, '#fff0c8'); wearOn(q.o, suit(w)); attach(q.o, w, 'sub' + i); pet.hide = 0; pet.sky = 0; pet.o.visible = true; pet.act = null; pet.small = 0; pet.alt = 0; return true; } finally { pet.busy = 0; } }
// 신수의 시험: 신수가 잠깐 등에 태워 준다. 저장에는 남지 않는다
export const readPal = p => read({ ...S0(), pets: [p], out: 0 });
export async function lendBeast(p) { if (pet.sub || pet.busy) return false; pet.busy = 1; try { const w = readPal(p), o = await make(w); pet.main = { o: pet.o, key: pet.key, w: pet.w, img: G.petImg }; pet.sub = { id: p.i }; attach(o, w, 'myth'); pet.p.copy(me.p); pet.hide = 0; pet.o.visible = true; pet.act = null; pet.small = 0; pet.alt = 0; return true; } finally { pet.busy = 0; } }
export function giveBack() { if (!pet.sub) return; if (pet.sub.care) return pet.sub.care(); const m = pet.main; dust(pet.p.x, pet.p.y + 0.6, pet.p.z, 10, 2, '#fff0c8'); const one = pet.sub.id ? pet.o : null; pet.sub = null; pet.main = null; pet.act = null; attach(m.o, m.w, m.key); if (one) freeRig(one); G.petImg = m.img; pet.hide = 0; pet.o.visible = true; pet.sh = null; sync(); }

// ---------- 무엇을 할 수 있나 ----------
// 지형을 푸는 능력은 소년부터. learned(번호) 는 지금까지 키운 모습 가운데 할 수 있는 것
export const learned = i => (S0().top || 0) >= i && A.formAge(S0(), i) >= 2;
// 대신 태워 줄 모습의 번호. 지금 펫이 태워 주면 null, 아무도 없으면 -1
// 탈 수 있는 펫 모두: 이야기 펫, 용, 신수. 탐험을 간 펫은 뺀다. k 는 'f3'(운명의 펫 번호)이나 'p0'(데려온 펫 번호)
export const mine = () => { const S = S0(); return S.pets?.[S.out] ? 'p' + S.out : 'f' + S.form; };
export const readK = k => { const S = S0(), i = +k.slice(1); return k[0] === 'p' ? read({ ...S, out: i }) : read(S, i); };
export const mounts = () => { const S = S0(), away = i => (S.trip || []).some(t => t.pets.includes(i)), L = [...S.pets.keys()].filter(i => !away(i)).map(i => 'p' + i); for (let i = S.top || 0; i >= 0; i--) if (A.formRide(S, i)) L.push('f' + i); const m = mine(); return L.map(k => ({ k, w: readK(k) })).filter(q => q.w.ride > 0).sort((a, b) => (b.k === m) - (a.k === m)); };
// 될 수 있는 펫: 탐험을 간 펫만 빼고 모두(아기와 생쥐도)
export const beings = () => { const S = S0(), away = i => (S.trip || []).some(t => t.pets.includes(i)), L = [...S.pets.keys()].filter(i => !away(i)).map(i => 'p' + i); for (let i = S.top || 0; i >= 0; i--) L.push('f' + i); const m = mine(); return L.map(k => ({ k, w: readK(k) })).sort((a, b) => (b.k === m) - (a.k === m) || (b.w.ride > 0) - (a.w.ride > 0)); };
// 타기를 짧게 눌렀을 때 올 펫: 마지막에 고른 펫, 없으면 지금 펫. 한 번도 고르지 않았으면 'ask', 탈 펫이 없으면 null
let mk = '', mks = []; const keys = () => { const S = S0(), k = [S.t0, S.hero?.id, S.out, S.form, S.top, S.fg?.length, (S.trip || []).map(t => t.pets.join()).join('/'), S.pets.map(p => p.l + '.' + (p.g?.length || 0)).join()].join('|'); if (k !== mk) { mk = k; mks = mounts().map(q => q.k); } return mks; }; // 매 순간 부르므로 바뀐 것이 있을 때만 다시 센다
export const pick = () => { const S = S0(), L = keys(), m = mine(); return L.includes(S.mnt) ? S.mnt : L.includes(m) ? m : L.length ? 'ask' : null; };
export const canRide = () => !!pet.w?.ride && !pet.sub || keys().length > 0;
// 막힌 길(4 바위, 5 가시, 8 얼음)을 누가 푸나: null 지금 펫이, 번호 대신 나올 모습, -1 아무도
export const breaker = n => { const w = pet.w; if (w.brk === n || (w.f >= n && w.age > 1)) return null; return learned(n) ? n : -1; };
// 왜 못 하는지, 언제 되는지
export function when(n) { const S = S0(), F = FORMS[n]; if ((S.top || 0) < n) return josa(`${F.name}(이)가 되면`); if (growLeft({ f: n })) return josa(`펫 창에서 ${formName(S, n)}(을)를 불러 함께 다니면`); const [y] = A.plan(n, S.fs[n] || F.lv); return josa(`${formName(S, n)}(이)가 소년이 되면(${A.lvT(y)})`); }

// ---------- 경험치 ---------- 데리고 다니는 친구는 모두, 집에 있는 친구는 20%(돌볼 것이 있으면 조금 더)
export const homeRate = S => Math.min(0.5, 0.2 + 0.05 * ['petbed', 'petplay', 'bed_princess', 'kitchen'].filter(k => S.room?.items?.some(q => q[0] === k)).length + (S.build?.some(b => b.k === 'kennel') ? 0.05 : 0));
export function feedPal(S, p, n) { if (p.l >= PMAX) { p.e = 0; return 0; } const a = p.l; p.e = (p.e || 0) + n; while (p.l < PMAX && p.e >= pneed(p.l)) { p.e -= pneed(p.l); p.l++; } if (p.l >= PMAX) p.e = 0; p.e = Math.round(p.e * 10) / 10; return p.l - a; }
export function share(n) { const S = S0(), g = 1 + tal('gold') * 0.3, L = []; (S.pets || []).forEach((p, i) => { const out = i === S.out, tg = G.tagged, k = (tg ? out ? 0.5 : Math.max(tg.i === i ? 0.5 : 0, homeRate(S)) : out ? 1 : homeRate(S)) * A.catchUp(p.l, S.lvl) * g, up = feedPal(S, p, n * k); if (up) L.push({ p, up, out }); }); return L; }

// ---------- 자란 기록 ---------- [날, 나이, 키(m), 모습 번호]. 처음 만난 날과 견주고, 키 재기 기둥에 남긴다
export const logOf = w => { const S = S0(); return w.p ? (w.p.g ||= []) : (S.fg ||= []).filter(q => q[3] === w.f); };
export function mark(w, age, top = 0) { const S = S0(), t = Math.round(top * 100) / 100; if (!w.p) return A.logForm(S, w.f, age, top); const L = w.p.g ||= [], q = L.find(q => q[1] === age); if (q) { if (t && !q[2]) q[2] = t; } else L.push([S.day, age, t]); }
export const joinLv = () => stepsOf(pet.w).find(q => q.n === '함께 싸우기')?.lv ?? 99;
export const stepsOf = w => w.p ? A.ladder(PET[w.p.i]) : A.formLadder(w.f, S0().fs[w.f]);
// 지금 데리고 있는 펫이 나이를 먹었나
// 아기, 소년, 어른을 건너뛰지 않게 바로 다음 나이만 돌려준다. left 는 그 뒤에 남은 장면 수
const wait1 = (S, p, i) => { const r = p ? palRaw(S, p) : A.formRaw(S, i), g = p ? palSeen(S, p) : A.formAge(S, i); return Math.max(0, r - g); };
export const grew = () => { const S = S0(); if (!S || pet.sub || pet.busy) return 0; const p = S.pets?.[S.out]; return wait1(S, p, S.form) ? (p ? palSeen(S, p) : A.formAge(S)) + 1 : 0; };
export const growLeft = w => wait1(S0(), w.p, w.f); // 이 펫에게 아직 보여 주지 않은 자라는 장면의 수
