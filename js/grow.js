// 펫 키우기: 모든 펫은 아기로 만나 소년, 어른, 거대한 모습으로 자란다. 몸이 자라면 할 수 있는 일도 늘어난다
//  앞부분은 숫자와 글(화면과 관계없음), 끝의 shapeAge 는 다 큰 모형의 뼈대를 고쳐 아기 몸매로 바꾼다
import { FORMS } from './rules.js'; import { LINES, PET, EL, skills, PMAX, DRAKE } from './petbook.js';
export const AGE = ['', '아기', '소년', '어른', '거대'];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
// ---------- 운명의 펫(FORMS 10종) ---------- S.fs[번호] = 그 모습이 된 레벨. 0 이면 예전에 이미 다 키운 것
// gv 1: 아기, 소년, 어른을 장면으로 하나씩 보여 주는 규칙. 이 규칙이 생기기 전의 저장은 데리고 있지 않은 펫의 나이를 지금 그대로 적어 두어 어려지지 않게 한다
export const migrate = S => { if (!S.fs) { S.fs = {}; for (let i = 0; i <= S.form; i++) S.fs[i] = 0; } S.top = Math.max(S.top || 0, S.form); if (!S.gv) { S.gv = 1; S.fg ||= []; for (let i = 0; i <= S.top; i++) if (i !== S.form || S.pets?.[S.out] || !logs(S, i).length) for (let g = 1; g <= formRaw(S, i); g++) logForm(S, i, g, 0, null); (S.pets || []).forEach((p, i) => { if (i === S.out || !PET[p?.i] || !p.g?.length) return; for (let g = 1; g <= age(PET[p.i], p.l); g++) if (!p.g.some(q => q[1] === g)) p.g.push([S.day || 1, g, 0]); }); } return S; }; // 예전 저장: 지금까지의 모습은 모두 어른으로 친다(잃는 것이 없게)
export const startForm = (S, i) => { for (const q of Object.values(S.kit || {})) if (q.p === 'f' + S.form) q.p = 'f' + i; /* 한 벌의 운명의 펫도 새 모습을 따라간다 */ S.fs[i] = lvNow(S); S.top = Math.max(S.top || 0, i); S.form = i; }; // 새 모습은 언제나 아기부터
export function plan(i, from) { // [소년이 되는 레벨, 어른, 거대]. 늦게 만나도 아기 시절을 건너뛰지 않되 금방 따라잡는다
  if (!from) return [0, 0, i === 9 ? 58 : 99]; const nx = FORMS[i + 1]?.lv ?? 51, a = Math.max(from + 2, nx - 1), y = Math.max(from + 1, Math.round(from + (a - from) * 0.4)); return [y, a, i === 9 ? Math.max(58, a + 1) : 99]; }
// 가장 높은 레벨(60) 뒤에도 경험치가 쌓일 때마다 한 번씩 더 자란다(S.ov). 늦게 만난 펫도 끝까지 키울 수 있다
export const lvNow = S => S.lvl + (S.ov || 0), atLv = l => l > 60 ? `레벨 60 뒤에 경험치를 ${l - 60}번 더 채우면` : `레벨 ${l}${'013678'.includes(l % 10) ? '이' : '가'} 되면`, lvT = l => l > 60 ? `레벨 60에서 ${l - 60}번 더` : `레벨 ${l}`;
// 자란 기록 S.fg: [날, 나이, 키, 모습 번호, 그때 레벨]. 장면으로 본 나이가 곧 지금 나이다
const logs = (S, i) => (S.fg || []).filter(q => q[3] === i);
export function logForm(S, i, g, top = 0, lv = lvNow(S)) { const L = S.fg ||= [], q = L.find(q => q[3] === i && q[1] === g), t = Math.round(top * 100) / 100; if (q) { if (t && !q[2]) q[2] = t; return; } L.push([S.day || 1, g, t, i, lv]); }
export const formRaw = (S, i = S.form) => { if (i > (S.top || 0) || S.fs?.[i] === undefined) return 0; const [y, a, g] = plan(i, S.fs[i]), l = lvNow(S); return l >= g ? 4 : l >= a ? 3 : l >= y ? 2 : 1; }; // 레벨로 따진 나이
export const formAge = (S, i = S.form) => i > (S.top || 0) || S.fs?.[i] === undefined ? 0 : Math.max(S.fs[i] ? 1 : 3, ...logs(S, i).map(q => q[1])); // 자라는 장면까지 본 나이
export const formT = (S, i = S.form, need = 1) => { const f = S.fs?.[i]; if (!f) return 1; const [y, a] = plan(i, f), g = formAge(S, i); return g > 2 ? 1 : cl((Math.min(lvNow(S) + Math.min(1, S.exp / need), g === 2 ? a : y) - f) / (a - f)); }; // 0 갓 만남 ~ 1 다 자람. 경험치가 찰 때마다 조금씩 커진다
// 다음 모습은 지금 모습이 어른이 되고 적어도 한 레벨을 함께 지낸 뒤에만 온다(키우지 않고 건너뛰지 않게)
export const nextAt = S => { const t = S.top || 0, n = FORMS[t + 1]; if (!n) return null; const f = S.fs?.[t], q = logs(S, t).find(q => q[1] === 3), a = f ? (q?.[4] ?? plan(t, f)[1]) : 0; return { lv: Math.max(n.lv, a ? a + 1 : 0), mem: n.mem }; };
export const nextReady = S => { const n = nextAt(S); return !!n && formAge(S, S.top) >= 3 && lvNow(S) >= n.lv && S.boss.length >= n.mem; };
export const MEET = FORMS.map((F, i) => i).reduce((L, i) => { L.push(i ? Math.max(FORMS[i].lv, plan(i - 1, L[i - 1])[1] + 1) : 1); return L; }, []); // 가장 빨리 만날 수 있는 레벨
export const formAtk = (S, i = S.form) => lerp(FORMS[Math.max(0, i - 1)].atk, FORMS[i].atk, formT(S, i)); // 아기라고 갑자기 약해지지 않는다: 앞 모습의 힘에서 시작해 자란다
export const formRide = (S, i = S.form) => { const F = FORMS[i], g = formAge(S, i); return !F.ride || g < 2 ? 0 : F.ride * (g === 2 ? 0.8 : g === 4 ? 1.2 : 1); };
export const formFly = (S, i = S.form) => { const F = FORMS[i], g = formAge(S, i); return !F.fly || g < 2 ? null : g === 2 ? { sp: F.fly * 0.75, sec: 12 } : { sp: F.fly * (g === 4 ? 1.25 : 1), sec: 0 }; }; // 소년은 12초 날면 내려와 숨을 고른다
// 지형을 푸는 능력(타기 3, 바위 4, 가시 5, 절벽 6, 물 7, 얼음 8, 하늘 9)은 소년부터. 지금 데리고 있는 펫이 못 하면 할 수 있는 예전 모습이 잠깐 나와 돕는다
export const helper = (S, k) => formAge(S, k) >= 2 ? k : -1; // 타는 펫은 raise.js 의 mounts 에서 고른다
// ---------- 친구 펫과 신수 ---------- 저마다 제 레벨이 있다
const isDrake = p => DRAKE.includes(p.line), big = p => isDrake(p) || p.line === 'myth';
export const steps = p => p.line === 'myth' ? [1, 12, 28, 42] : [...LINES[p.line].lv, isDrake(p) ? 42 : 40];
export const age = (p, l) => steps(p).filter(v => l >= v).length;
// 도감 id 는 계열의 단계마다 다르다(fire1 fire2 fire3). 거대는 3단계 모형을 키운 것. 신수는 한 모형을 아기 몸매로 바꾼다
export const idAt = (id, l) => { const p = PET[id]; return p.line === 'myth' ? id : id.replace(/\d$/, Math.min(3, age(p, l))); };
export const bodyT = (p, l) => p.line === 'myth' ? cl((l - 1) / 27) : 1;
// 한 단계 안에서도 레벨마다 커진다. 거대는 용과 신수 1.7배, 동물 1.4배까지
export const size = (p, l) => { const s = steps(p), g = age(p, l), a = s[g - 1], b = s[g] ?? PMAX, t = cl((l - a) / Math.max(1, b - a)), top = big(p) ? 1.7 : 1.4; if (g === 4) return lerp(1.15, top, t); return p.line === 'myth' ? 1 : lerp(0.86, 1.1, t); };
const FLYER = ['azure', 'gold', 'jujak', 'bonghwang', 'samjok', 'griffin', 'pegasus', 'starray'], EARLY = ['deer'], BIRD = ['owl', 'parrot']; // 다리가 긴 사슴은 소년부터 태워 준다
export const ride = (p, l) => { const g = age(p, l); return g < 2 ? 0 : g === 2 ? (big(p) || EARLY.includes(p.line) ? 11 : 0) : g === 3 ? 15 : 18; };
export const fly = (p, l) => { const g = age(p, l), can = isDrake(p) || FLYER.includes(p.id) || BIRD.includes(p.line); return !can || g < 2 ? null : g === 2 ? (BIRD.includes(p.line) ? null : { sp: 19, sec: 10 }) : p.id === 'starray' ? { sp: g === 4 ? 27 : 23, sec: 0, low: 13 } : { sp: g === 4 ? 32 : 26, sec: 0 }; };
export const BREAK = { fire: 8, earth: 4, volt: 4, light: 5, star: 5, leaf: 5, ice: 0, sea: 0 }; // 어른이 되면 스스로 푸는 막힌 길: 8 얼음벽, 4 바위, 5 가시덤불
const BRK = { 8: '얼음벽을 녹인다', 4: '금 간 바위를 부순다', 5: '가시덤불을 걷어 낸다' };
// 자라는 순서표: 도감과 펫 화면에 그대로 보여 준다. 다음에 무엇이 생기는지 언제나 보이게
export function ladder(p) { const [, y, a, g] = steps(p), id3 = p.line === 'myth' ? p : PET[p.id.replace(/\d$/, '3')], K = skills(id3), t = p.talent, L = [[1, '만남', `${K[0].n}. 품에 안겨 다니고, 재주 "${t[0]}"의 절반`], [5, '첫 심부름', '하루 한 번 재료를 물어 온다'], [y, '소년', `${K[1].n}. 재주가 온전해진다${ride(p, y) ? '. 등에 탈 수 있다' : ''}${fly(p, y) ? '. 10초 동안 난다' : ''}`], [Math.round((y + a) / 2), '함께 싸우기', '주인이 3연속으로 베면 이어서 친다'], [a, '어른', `필살기 ${K.at(-1).n}. ${ride(p, y) ? '더 빠르게 달린다' : '등에 탈 수 있다'}${fly(p, a) ? '. ' + (p.id === 'starray' ? '낮게, 쉬지 않고 난다' : '마음껏 난다') : ''}${BREAK[p.el] ? `. ${BRK[BREAK[p.el]]}` : ''}`], [g, '거대', big(p) ? '집채만 해진다. 내려앉을 때 땅이 울려 둘레의 몬스터가 쓰러지고, 약한 몬스터는 먼저 달아난다' : '무리의 대장이 된다. 달리면 부딪힌 몬스터가 날아간다']]; return L.map(([lv, n, d]) => ({ lv, n, d })); }
// from 이 0 이면 예전에 다 키운 펫: 아기, 소년, 어른이 모두 이미 된 것(레벨 0)으로 나온다. 아직 못 만난 펫(없음)만 만날 레벨로 셈한다
export function formLadder(i, from) { const F = FORMS[i], [y, a, g] = plan(i, from ?? MEET[i]), L = [{ lv: from ?? MEET[i], n: '아기', d: '주인 머리나 품에 올라탄다. 살살 깨문다' }, { lv: y, n: '소년', d: i === 3 ? '등에 타기: 아직 천천히, 그래도 등에 태워 준다' : `${F.skill}: ${F.field}${F.ride ? '. 등에 탈 수 있다' : ''}` }, { lv: a, n: '어른', d: `필살기 ${F.act}${F.ride ? '. 온 힘으로 달린다' : ''}${F.fly ? '. 쉬지 않고 난다' : ''}` }]; if (g < 99) L.push({ lv: g, n: '거대', d: '섬에서 가장 큰 용. 날개를 펴면 밤이 걷힌다' }); return L; }
const NM = { dog: ['꼬물이 강아지', '강아지', '의젓한 강아지'] };
export const nameAt = (id, l, g) => { const p = PET[id], k = g ?? age(p, l), n = p.n; if (p.line === 'story') return NM[id]?.[k - 1] || (k === 1 ? '아기 ' : k === 2 ? '어린 ' : k === 4 ? '거대한 ' : '') + n; return p.line === 'myth' ? (k === 1 ? '아기 ' : k === 2 ? '어린 ' : k === 4 ? '거대한 ' : '') + n : (k === 4 ? '거대한 ' : '') + PET[id.replace(/\d$/, Math.min(3, k))].n; };
// ---------- 키우는 방법에 따라 달라진다 ---------- 먹인 음식마다 하나씩 쌓인다. 펫마다 tr: {pow,spd,hp,skl}, 하나 최대 12, 모두 24
export const TRAIN = { meat: 'pow', fish: 'spd', berry: 'hp', honey: 'skl', mush: 'skl' }, TR = { pow: ['힘', '힘센'], spd: ['빠르기', '날쌘'], hp: ['튼튼함', '튼튼한'], skl: ['재주', '영리한'] };
export function train(tr, items) { const t = { pow: 0, spd: 0, hp: 0, skl: 0, ...tr }; for (const k of items) { const q = TRAIN[k]; if (!q || t[q] >= 12) continue; if (t.pow + t.spd + t.hp + t.skl >= 24) { const lo = Object.keys(t).filter(x => x !== q && t[x] > 0).sort((a, b) => t[a] - t[b])[0]; if (!lo) continue; t[lo]--; } t[q]++; } return t; } // 꽉 차면 가장 적은 것이 하나 줄고 바뀐다: 언제든 다시 키울 수 있다
export const trainMul = tr => Object.fromEntries(Object.keys(TR).map(k => [k, 1 + (tr?.[k] || 0) * 0.0125])), title = tr => { const k = Object.keys(TR).sort((a, b) => (tr?.[b] || 0) - (tr?.[a] || 0))[0]; return (tr?.[k] || 0) >= 8 ? TR[k][1] : ''; };
export const catchUp = (pl, lvl) => pl < lvl - 12 ? 2.5 : pl < lvl - 5 ? 1.6 : 1; // 늦게 만난 아기도 금방 따라오게 경험치를 더 준다
// 이야기 펫 가운데 셋은 어릴 때 모형이 따로 있다(갈기, 뿔). buildPet(modelAt('lion', 1)) → 'lion0'
export const modelAt = (id, g) => ['lion', 'dragon', 'unicorn'].includes(id) && g < 3 ? id + (g - 1) : id;
// ---------- 몸매 ---------- 다 큰 모형(buildPet, buildBeast 신수)을 아기로. t 0 아기 ~ 1 어른, k 전체 크기(거대는 1보다 크게)
// 만든 직후 한 번만 부르면 되고, 다시 불러도 된다(처음 값을 기억한다). 모양을 다시 빚지 않으므로 빠르다
export function shapeAge(pet, t = 1, k = 1) { const U = pet.userData, an = U.an, B = an.b, e = 1 - Math.pow(1 - cl(t), 1.35), W0 = U.young || U /* 다 큰 모습을 따로 입은 용은 입기 전의 값에서 잰다(bigdrake.js) */, hb = W0.headBone, chest = B.chest;
  const Z = U.age0 ||= { size: U.size, top: W0.top, wide: W0.wide, seat: W0.seat.clone(), rest: an.rest.y, H: an.H, UH: U.H, ll: an.ll, cz: chest.position.z, legs: an.leg.map(A => ({ a: A.R.a, b: A.R.b, z: A.rest.z })), heads: chest.children.filter(n => n.isBone).flatMap(n => n.children.filter(h => h.isBone && (h === hb || h.children.filter(c => c.isBone).length > 1)).map(h => ({ h, n, p: h.position.clone() }))), wings: chest.children.filter(c => !c.isBone && c.userData.s).map(w => ({ w, s: w.scale.x })), eyes: [] }; if (!Z.eyes.length) hb.parent.parent.traverse(m => { if (m.userData.lid) Z.eyes.push(m); });
  const leg = lerp(0.72, 1, e), lng = Z.heads.some(q => q.p.length() > 0.6), hd = lerp(Z.heads.length > 1 ? 1.14 : lng ? 1.62 : 1.42, 1, e) * (k > 1.2 ? 0.94 : 1), nk = lerp(lng ? 0.6 : 0.74, 1, e), tl = lerp(0.62, 1, e), bl = lerp(0.72, 1, e), wg = lerp(0.6, 1, e) * (k > 1.2 ? 1.12 : 1), small = cl(1.08 / Z.top, 0.24, 0.66), S = lerp(small, 1, e) * k, drop = (1 - leg) * (Z.legs[2].a + Z.legs[2].b) * 0.96;
  an.leg.forEach((A, i) => { const z = Z.legs[i]; A.R.a = z.a * leg; A.R.b = z.b * leg; A.u.scale.y = leg; A.f.scale.y = 1 / leg; A.rest.z = z.z - (A.fr ? Z.cz * (1 - bl) : 0); }); an.rest.y = Z.rest - drop; an.ll = Z.ll * leg; an.H = Z.H - drop; chest.position.z = Z.cz * bl;
  for (const q of Z.heads) { q.h.scale.setScalar(hd); q.h.position.copy(q.p).multiplyScalar(nk); } if (an.tail[0]) an.tail[0].scale.setScalar(tl); for (const q of Z.wings) { q.w.userData.base = q.s * wg; q.w.scale.setScalar(q.s * wg); } for (const m of Z.eyes) m.scale.setScalar(lerp(1.2, 1, e)); if (U.hd) U.hdK = hd;
  U.size = Z.size * S; U.H = Z.UH - drop; U.seat.copy(Z.seat); U.seat.y -= drop; U.top = (Z.top / Z.size - drop) * lerp(0.98, 1, e) * U.size; U.wide = Z.wide * S * lerp(0.85, 1, e); pet.scale.setScalar(U.size); U.t = t; U.aged = (U.aged || 0) + 1; return pet; }
