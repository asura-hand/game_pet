// 셋이서 겨루는 펫 대결의 규칙(화면 없음). 계산은 duel.js 를 그대로 쓴다. 같은 글 한 줄이면 어느 기기에서나 같은 결과와 같은 장면이 나온다
//  한 줄: 씨앗/맞춤/작전/작전/펫,펫,펫/펫,펫,펫   펫 하나: 번호.레벨.나이.훈련.반짝(훈련은 힘 빠르기 튼튼함 재주를 한 글자씩)
import { PET, EL } from './petbook.js'; import { AGE, fighter, duel } from './duel.js';
const { max, min, round, floor } = Math, int = (v, a, b) => Number.isFinite(+v) ? max(a, min(b, round(+v))) : a;

// ---------- 작전 ---------- fighter 의 값에만 곱한다. 막는 힘은 아픔에 조금만 들어가므로 때리는 힘 10%와 맞먹게 크게 바꾼다(작전끼리 45~55%)
export const PLAN = [
  { n: '힘껏', d: '세게 때리지만 막는 힘이 약해집니다', atk: 1.1, def: 0.7 },
  { n: '침착', d: '잘 막지만 때리는 힘이 약해집니다', atk: 0.9, def: 1.4 },
  { n: '재빨리', d: '기술이 빨리 차지만 체력이 조금 적습니다', skl: 1.1, hp: 0.96 }];
export const withPlan = (f, p) => { const q = PLAN[p] || {}, o = { ...f }; for (const k of ['atk', 'def', 'hp', 'skl']) o[k] = round(o[k] * (q[k] || 1) * 1e4) / 1e4; /* 기기마다 끝자리가 달라지지 않게 */ return o; };

// ---------- 펫 셋 ---------- { i: 도감 번호, l: 레벨, a: 나이, tr: 훈련, s: 반짝이 }
const TK = ['pow', 'spd', 'hp', 'skl'], C36 = '0123456789abcdefghijklmnopqrstuvwxyz';
export const packPet = p => `${p.i}.${int(p.l, 1, 60)}.${int(p.a, 1, 4)}.${TK.map(k => C36[int(p.tr?.[k] || 0, 0, 12)]).join('')}${p.s ? '.1' : ''}`;
export function readPet(t) { const q = String(t).split('.'); if (!PET[q[0]]) return null; return { i: q[0], l: int(q[1], 1, 60), a: int(q[2], 1, 4), tr: Object.fromEntries(TK.map((k, i) => [k, int(max(0, C36.indexOf((q[3] || '')[i] || '0')), 0, 12)])), s: q[4] === '1' ? 1 : 0 }; }
export const pack = m => [m.seed >>> 0, m.even ? 1 : 0, m.pa | 0, m.pb | 0, m.A.map(packPet).join(), m.B.map(packPet).join()].join('/');
export function unpack(t) { const q = String(t || '').split('/'); if (q.length !== 6 || t.length > 400) return null; const L = s => s.split(',').map(readPet), A = L(q[4]), B = L(q[5]); if (A.length !== 3 || B.length !== 3 || [...A, ...B].some(p => !p)) return null; return { seed: +q[0] >>> 0, even: q[1] === '1', pa: int(q[2], 0, 2), pb: int(q[3], 0, 2), A, B }; }

// ---------- 겨루기 ---------- 셋 가운데 둘을 먼저 이기면 끝
export const gap = m => Math.abs(m.A.reduce((v, p) => v + p.l, 0) - m.B.reduce((v, p) => v + p.l, 0)) / 3;
// 맞춤 대결: 여섯의 레벨을 가운데로 맞추고, 아기도 어른과 같은 힘으로 겨룬다. 쓰는 기술의 수는 나이를 따른다
const strong = (p, m) => { if (!m.even) return fighter(p.i, p.l, p.a, p.tr); const l = max(1, round([...m.A, ...m.B].reduce((v, q) => v + q.l, 0) / 6)), f = fighter(p.i, l, p.a, p.tr), k = AGE[3] / (AGE[p.a] || 1); for (const q of ['hp', 'atk', 'def']) f[q] *= k; return f; };
const mix = (a, b) => { let h = (a ^ Math.imul(b + 1, 0x9E3779B1)) | 0; h = Math.imul(h ^ h >>> 15, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); return (h ^ h >>> 16) >>> 0; };
export function match(m) {
  const R = []; let a = 0, b = 0, last = -1; for (let i = 0; i < 3 && a < 2 && b < 2; i++) {
    const F = [withPlan(strong(m.A[i], m), m.pa), withPlan(strong(m.B[i], m), m.pb)], seed = mix(m.seed, i), d = duel(F[0], F[1], seed); d.win ? b++ : a++; const big = specials(d, F), S = big.map((j, n) => { let c = mix(seed, 77 + n) % 240; if (c === last) c = (c + 101) % 240; last = c; return { j, by: d.log[j][1], c, ...scene(c) }; }); R.push({ ...d, F, big: S });
  } return { win: a > b ? 0 : 1, a, b, R };
}
// 필살기로 보여 줄 기술: 한 판에 한 번은 꼭, 많아야 둘(저마다 하나). 가장 센 기술 가운데 가장 아픈 것을 고른다
export function specials(d, F) {
  const L = d.log, pick = by => { let j = -1, v = -1; L.forEach((e, i) => { if (e[1] !== by || e[2] < 0 || e[4] === '빗나감') return; const s = e[2] * 1000 + e[3] + (i === L.length - 1 ? 5000 : 0); if (s > v) { v = s; j = i; } }); return j; };
  let r = [pick(0), pick(1)].filter(j => j >= 0).sort((x, y) => x - y); if (r.length === 2 && (r[1] - r[0] < 3 || F.some(f => f.sk.length < 2))) r = [r[1]]; /* 바로 이어지면 뒤의 것만 */ if (!r.length) { let j = 0; L.forEach((e, i) => { if (e[3] > L[j][3]) j = i; }); r = L.length ? [j] : []; } return r;
}
// 필살기의 네 조각: 시작 5, 카메라 4, 명중 4, 마무리 3
export const PART = { st: ['눈빛', '힘 모으기', '뛰어오르기', '달려들기', '어둠 속의 빛'], cam: ['낮게 따라가기', '한 바퀴', '상대의 눈높이', '하늘에서'], hit: ['멈춘 뒤 터짐', '셋이 이어서', '땅에 자국', '빛줄기'], fin: ['돌아서기', '포효', '흩날리는 빛'] };
export const scene = c => ({ st: c % 5, cam: floor(c / 5) % 4, hit: floor(c / 20) % 4, fin: floor(c / 80) % 3 });
// 속성마다 하나뿐인 대표 장면
export const SIGN = { fire: '불꽃 용머리', ice: '얼음 꽃', volt: '갈라지는 하늘', leaf: '한순간의 숲', sea: '큰 물결', star: '별똥별', earth: '바위 기둥', light: '떠오르는 해' }; void EL;

// ---------- 상대 ---------- 마을 사람들. 레벨은 내 펫에 맞춘다(lv 는 더하거나 빼는 값)
export const RIVAL = [
  { id: 'rubi', n: '촌장 루비', job: 'mage', w: '별을 보던 친구들이랍니다. 살살 부탁해요.', pet: ['rabbit', 'owl', 'star'], p: 2, lv: -2 },
  { id: 'jun', n: '대장장이 도윤', job: 'rogue', w: '망치 소리에도 안 놀라는 녀석들이다!', pet: ['dog', 'bear', 'fire'], p: 0, lv: -1 },
  { id: 'shibu', n: '목수 하나', job: 'tamer', w: '우리 애들은 나무처럼 튼튼해!', pet: ['deer', 'panda', 'leaf'], p: 1, lv: -1 },
  { id: 'vivi', n: '상인 보리', job: 'archer', w: '이기면 자랑해도 되지요?', pet: ['cat', 'fox', 'aurum'], p: 2, lv: -2 },
  { id: 'vita', n: '사범 아라', job: 'sword', w: '기본기로 겨루자. 온 힘을 다해서!', pet: ['tiger', 'turtle', 'azul'], p: 0, lv: 0 }];
const ageOf = l => l < 10 ? 1 : l < 26 ? 2 : 3, idFor = (k, l) => PET[k] ? k : k + min(3, l < 10 ? 1 : l < 26 ? 2 : 3);
export const rivalPets = (r, l) => { const v = max(1, round(l + r.lv)); return r.pet.map(k => ({ i: idFor(k, v), l: v, a: ageOf(v), tr: {}, s: 0 })); };
export const rivals = d => { const k = ((d | 0) % 5 + 5) % 5; return [RIVAL[k], RIVAL[(k + 2) % 5]]; }; // 하루에 두 사람씩 온다
export const HELP = ['cat', 'dog', 'rabbit']; // 펫이 셋이 안 되면 마을 동물이 함께 나간다
export const fill = (L, l) => { const r = L.slice(0, 3); for (const k of HELP) if (r.length < 3) r.push({ i: idFor(k, l), l, a: ageOf(l), tr: {}, s: 0, help: 1 }); return r; };

// ---------- 상 ---------- 저장(S.sea.du)의 모양은 seabook.js 에 있다
export const prize = l => ({ money: 20 + round(l * 2), exp: 20 + l * 3 });
