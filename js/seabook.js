// 바다의 표와 규칙(화면 없음): 배 셋, 재료를 조금씩 넣기, 가족 섬의 건물, 바람, 저장(S.sea). 균형 조정은 여기
import { ITEMS, BUILD } from './rules.js';
const { sin, cos, PI, max, min, abs, hypot, floor, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---------- 배 ---------- v 빠르기, w 바람을 뒤에서 받을 때, turn 도는 빠르기, dr 잠기는 깊이, lv 몇 레벨부터
export const BOAT = [
  { id: 'raft', n: '뗏목', d: '통나무 여덟 개를 엮은 첫 배. 가까운 섬까지 갑니다.', need: { wood: 20, stone: 5, money: 30 }, v: 7, w: 8, turn: 1.15, dr: 0.7, lv: 0 },
  { id: 'sloop', n: '돛단배', d: '날렵하고 빠른 배. 바람을 잘 탑니다.', need: { wood: 60, silk: 12, iron: 10, money: 250 }, v: 12, w: 16, turn: 1, dr: 1.3, lv: 12 },
  { id: 'ship', n: '큰 배', d: '돛대가 셋인 배. 거친 바다도 끄떡없습니다.', need: { wood: 120, iron: 25, gold: 12, core: 4, money: 900 }, v: 15, w: 20, turn: 0.8, dr: 1.9, lv: 24 }];
export const FAR = 3000; // 큰 배는 돛단배로 불씨섬에 다녀왔거나 이만큼(m) 몰아 본 다음
// 갑판: L 길이, dk 갑판 높이, helm 키 잡는 자리[x, z, 높이], mast 부딪히는 돛대[x, z, 반지름], hw(z) 걸을 수 있는 반너비
const S1 = t => 1.62 * Math.pow(sin(PI * (0.17 + t * 0.83)), 0.62), S2 = t => 2.75 * Math.pow(sin(PI * (0.22 + t * 0.78)), 0.55);
export const HULL = [
  { L: 5.5, dk: 0.44, helm: [-0.1, -1.95, 0.44], mast: [[0, 0.55, 0.16], [-1.32, 1.7, 0.42]], hw: z => abs(z) < 2.7 ? 1.95 : -1, rim: 0.5, eye: 1.9, far: 11.5, half: 2 },
  { L: 9.2, dk: 0.73, helm: [-0.28, -3.15, 0.73], mast: [[0, 0.75, 0.18], [0, 1.7, 0.6]], hw: z => { const t = z / 9.2 + 0.5; return t > 0.03 && t < 0.97 ? S1(t) - 0.12 : -1; }, rim: 0.6, eye: 2.6, far: 15.5, half: 1.7 },
  { L: 17, dk: 1.5, helm: [0, -5.95, 2.92], mast: [[0, 4.6, 0.26], [0, 0.1, 0.3], [0, -4.9, 0.24], [0, -5.3, 0.3], [-1.9, 3.7, 0.55], [1.9, 3.7, 0.32]], hw: z => { const t = z / 17 + 0.5; return t > 0.025 && t < 0.97 ? S2(t) - 0.2 : -1; }, rim: 0.95, eye: 4, far: 25, half: 2.8, up: 2.92, cab: -4.12 }];
// 갑판의 높이. 갑판이 아니면 null. 큰 배는 뒤쪽이 한 층 높고 양옆 계단으로 오른다
export function deckH(i, x, z) { const h = HULL[i]; if (abs(x) > h.hw(z)) return null; if (h.up) { if (z < h.cab + 0.05) return h.up; if (abs(x) > 1.5 && z < -2.45) return h.dk + (h.up - h.dk) * clamp((-2.45 - z) / 1.5, 0, 1); } return h.dk; }

// ---------- 꾸미기 ----------
export const SAILC = [['나뭇잎 그대로', '#6fa84a', '#8fc85a'], ['하얀 돛', '#fff6e4', '#e8dcc0'], ['노을 돛', '#ff9a5a', '#fff0d0'], ['바다 돛', '#3f8fc8', '#eaf6ff'], ['딸기 돛', '#e4512b', '#fff4dc'], ['밤하늘 돛', '#3a3f7a', '#ffe08a'], ['새싹 돛', '#5fae5a', '#fffbe0'], ['벚꽃 돛', '#f7a8c4', '#fff4f8']], PAT = ['민무늬', '세로줄', '가로줄', '동그라미', '별', '바둑판'], FLAGC = ['#e4512b', '#ffd23a', '#2f8fd0', '#5fae5a', '#f7a8c4', '#7a5ac0'], HEAD = [['', '없음'], ['bird', '바닷새'], ['star', '별'], ['fish', '날치'], ['dragon', '용'], ['pet', '지금 펫의 얼굴']];
export const NAMES = ['파도', '노을', '별빛', '고래', '갈매기', '산들바람', '달님', '무지개', '꿈', '소라'], TAILS = ['호', '바람호', '별호', '친구호']; // 배 이름은 고르거나 여덟 글자까지 쓴다

// ---------- 가족 섬의 건물 ---------- 2단계는 두 배, 3단계는 네 배와 귀한 재료 조금
export const FBUILD = {
  dock: { n: '선착장', need: { wood: 30, stone: 10 }, rare: { iron: 6 }, d: ['부서진 다리를 고칩니다', '등대가 섭니다', '깃발과 큰 등불이 달립니다'] },
  fire: { n: '모닥불 광장', need: { wood: 25, stone: 20 }, rare: { gold: 4 }, d: ['둘러앉을 자리가 생깁니다', '하루 한 번 함께 먹는 냄비가 걸립니다', '돌바닥과 줄등이 놓입니다'] },
  stage: { n: '자랑 무대', need: { wood: 40, iron: 8 }, rare: { silk: 8 }, d: ['펫을 셋까지 세워 둡니다', '조명과 커튼이 달립니다', '꽃가루가 날리는 큰 무대가 됩니다'] },
  board: { n: '게시판', need: { wood: 15 }, rare: { gold: 3 }, d: ['방명록과 우편함이 생깁니다', '가족 그림이 걸립니다', '지붕과 등불이 달립니다'] },
  tree: { n: '가족 나무', need: { berry: 20, star: 1 }, rare: { honey: 6 }, d: ['날마다 열매 하나가 열립니다', '나무가 크게 자랍니다', '날마다 빛깔이 바뀌고 열매가 둘 열립니다'] },
  arena: { n: '펫 대결장', need: { stone: 50, iron: 12 }, rare: { gold: 6 }, d: ['모래 바닥에서 펫 셋이 겨룹니다', '돌바닥과 깃발, 앉을 자리가 생깁니다', '커다란 문과 여덟 빛 기둥이 섭니다'] } };
export const needOf = (k, lv) => { const b = FBUILD[k], o = {}; for (const m in b.need) o[m] = m === 'star' ? lv + 1 : b.need[m] * [1, 2, 4][lv]; if (lv === 2) for (const m in b.rare) o[m] = b.rare[m]; return o; };
export const YARD = 8; // 집터 하나에 놓는 물건의 수
export const PROP = ['bed', 'bench', 'lamp', 'fence', 'flag', 'farm', 'tramp', 'kennel', 'palm', 'shell', 'umbrella', 'boat']; // 집터에 놓는 것. 돈은 받지 않는다: 여덟 자리가 곧 값이다

// ---------- 재료를 조금씩 넣기 ---------- g 는 지금까지 넣은 것 {재료: 개수}
const WT = k => k === 'money' ? 1 : k === 'star' ? 40 : (ITEMS[k]?.p || 1) + 2;
export const part = (need, g) => { let a = 0, b = 0; for (const k in need) { const w = WT(k) ** 0.6 * need[k]; a += w * min(1, (g[k] || 0) / need[k]); b += w; } return b ? a / b : 1; }, full = (need, g) => Object.keys(need).every(k => (g[k] || 0) >= need[k]);
export const hold = (S, k) => k === 'money' ? S.money : k === 'star' ? S.star || 0 : S.inv[k] || 0;
// 가진 만큼 넣는다. 모자란 수보다 많이 넣지 않는다. 넣은 수를 돌려준다
export function put(S, need, g, k, most = 1e9) { const n = floor(max(0, min(need[k] - (g[k] || 0), hold(S, k), most))); if (!(n > 0)) return 0; if (k === 'money') S.money -= n; else if (k === 'star') S.star -= n; else S.inv[k] -= n; g[k] = (g[k] || 0) + n; return n; }

// ---------- 바람 ---------- 천천히 방향이 바뀐다. a 는 바람이 불어 가는 쪽
export const windAt = t => ({ a: 0.9 * sin(t * 0.011) + 1.7 * sin(t * 0.0037 + 1.3) + t * 0.0021, k: 0.75 + 0.25 * sin(t * 0.021 + 2) });
// 배의 방향 ry 로 갈 때의 빠르기. 뒤에서 불면 빠르고, 거슬러 가도 0.7배 아래로 느려지지 않는다
export const speedOf = (i, ry, w) => { const b = BOAT[i], c = cos(ry - w.a) * w.k; return c > 0 ? b.v + (b.w - b.v) * ss(0.1, 0.85, c) : b.v * (1 + 0.3 * c); };

// ---------- 바위 ---------- 바닷길 옆에 솟은 바위. 순서가 곧 모양이다
export const ROCKS = [[-46, 330, 3.4], [-60, 344, 2.2], [18, 372, 2.6], [74, 420, 4.2], [83, 410, 2.4], [-38, 470, 3], [-96, 520, 4.6], [-84, 531, 2.4], [52, 556, 2.8], [30, 608, 2.2], [-70, 640, 3.6], [120, 640, 4.4], [250, 270, 4], [330, 330, 3.2], [342, 320, 2], [430, 210, 4.6], [520, 330, 3], [560, 240, 3.8], [-250, 260, 4], [-300, 60, 3.6], [290, -120, 4.2], [60, -290, 4], [-160, -280, 3.4], [150, 850, 3.6], [-120, 860, 3.2]];

// ---------- 저장 ---------- S.sea: q 바다의 할 일, n 다 지은 배의 수, g 지금 짓는 배에 넣은 것, cur 고른 배, nm 배 이름, dr 배마다 꾸미기, at 마지막 선착장, bp 배를 둔 자리, been 다녀온 섬, m 배로 간 거리, f 가족 섬, du 펫 대결
export const newSea = () => ({ q: 0, n: 0, g: {}, cur: 0, nm: ['', '', ''], dr: [{}, {}, {}], at: 'main', bp: null, been: {}, m: 0, f: { b: {}, y: [], s: {}, d: {} }, du: fixDu(), e: fixEmb(), meet: {} });
// 불씨섬: ch 연 상자, sp 찾은 정령, tw 울린 바람탑, rn 연 유적(모두 번호), sl 유적의 봉인, cp 진지가 돌아오는 날, fr 새 동물과 친해진 만큼, crab 나무 게를 맞힌 날
export function fixEmb(o) { const q = o && typeof o === 'object' ? o : {}, L = (l, m) => [...new Set((Array.isArray(l) ? l : []).filter(k => Number.isInteger(k) && k >= 0 && k < m))], M = (b, m) => { const r = {}; for (const k in b && typeof b === 'object' ? b : {}) if (b[k] > 0) r[k] = Math.min(m, floor(b[k])); return r; }; return { ch: L(q.ch, 40), sp: L(q.sp, 20), tw: L(q.tw, 4), rn: L(q.rn, 6), sl: M(q.sl, 99), cp: M(q.cp, 1e6), fr: M(q.fr, 9), crab: floor(num(q.crab)), bg: q.bg ? 1 : 0, bh: clamp(num(q.bh), 0, 1) }; }
// 펫 대결: d 오늘(진짜 날짜), n 오늘 받은 상, c 겨룬 수, w 이긴 수, l 이어서 진 수, t 고른 셋, p 작전, ev 맞춤
export const GIFT = 3; export function fixDu(o) { const q = o && typeof o === 'object' ? o : {}, int = (v, b) => clamp(floor(num(v)), 0, b); return { d: int(q.d, 99999), n: int(q.n, GIFT), c: int(q.c, 99999), w: int(q.w, 99999), l: int(q.l, 99), t: (Array.isArray(q.t) ? q.t : []).filter(k => /^[pf]\d{1,3}$/.test(k)).slice(0, 3), p: int(q.p, 2), ev: q.ev === 0 ? 0 : 1 }; }
const num = (v, d = 0) => Number.isFinite(v) ? v : d, bag = o => { const r = {}; for (const k in o || {}) if (o[k] > 0) r[k] = floor(o[k]); return r; };
export function fixSea(s) { const o = s && typeof s === 'object' ? s : {}, d = newSea(), r = { ...d, ...o, q: num(o.q), n: clamp(num(o.n), 0, BOAT.length), g: bag(o.g), m: max(0, num(o.m)), been: { ...o.been }, meet: { ...(o.meet && typeof o.meet === 'object' && !Array.isArray(o.meet) ? o.meet : {}) }, nm: d.nm.map((_, i) => String(o.nm?.[i] || '').slice(0, 8)), dr: d.dr.map((_, i) => ({ ...o.dr?.[i] })) }; r.cur = clamp(num(o.cur), 0, max(0, r.n - 1)); r.at = ['main', 'fam', 'emb', 'port'].includes(o.at) ? o.at : 'main'; r.bp = Array.isArray(o.bp) && o.bp.length === 3 && o.bp.every(Number.isFinite) ? o.bp : null;
  const f = o.f || {}, b = {}; for (const k in FBUILD) { const q = f.b?.[k]; if (q) b[k] = { l: clamp(num(q.l), 0, 3), g: bag(q.g) }; } r.f = { ...f, b, y: (Array.isArray(f.y) ? f.y : []).filter(q => Array.isArray(q) && PROP.includes(q[0]) && num(q[1], null) !== null && num(q[2], null) !== null).slice(0, YARD), s: { ...f.s }, d: { ...f.d } }; r.du = fixDu(o.du); r.e = fixEmb(o.e); return r; }

// ---------- 바다의 할 일 ---------- 원래 할 일(S.quest)과 따로 하나씩. n(S) 는 [한 것, 할 것], at 은 갈 곳
export const open = S => S.quest >= 5; // 할 일 다섯을 끝낸 뒤
const B = (S, k) => Math.max(S.sea.f.b[k]?.l || 0, S.sea.fm?.lv?.[k] || 0) /* 가족이 지은 것도 지은 것이다 */, one = v => [v ? 1 : 0, 1], built = i => S => S.sea.n > i ? [1, 1] : [round(part(BOAT[i].need, S.sea.g) * 100), 100];
export const SEAQ = [
  { t: '바닷가의 뱃사람 만나기', d: '마을 남쪽 바닷가 조선소에 누리 할머니가 있습니다.', at: 'nuri', n: S => one(S.sea.nuri) },
  { t: '뗏목 짓기', d: '가진 재료를 조금씩 넣으면 배가 자랍니다.', at: 'yard', n: built(0), u: '%' },
  { t: '뗏목으로 가족 섬에 가기', d: '배에 타서 남쪽 바다로 나가세요. 점프 버튼으로 돛을 폅니다.', at: 'fam', n: S => one(S.sea.been.fam) },
  { t: '부서진 선착장 고치기', d: '가족 섬 다리 앞의 돌에 재료를 넣으세요.', at: 'dock', n: S => one(B(S, 'dock')) },
  { t: '모닥불 피우기', d: '섬 한가운데 빈터에 재료를 넣으세요.', at: 'fire', n: S => one(B(S, 'fire')) },
  { t: '돛단배 짓기', d: '레벨 12부터. 나무, 거미줄, 철을 모아 누리 할머니에게.', at: 'yard', n: built(1), u: '%' },
  { t: '펫 셋을 자랑하기', d: '가족 섬에 자랑 무대를 짓고 펫을 세워 보세요.', at: 'stage', n: S => [min(3, (S.sea.f.s.p || []).length), 3] },
  { t: '가족 나무 심기', d: '산딸기 20개와 별조각 하나로 자랍니다.', at: 'tree', n: S => one(B(S, 'tree')) },
  { t: '내 집터 꾸미기', d: '가족 섬 집터에 마당 물건 셋을 놓아 보세요.', at: 'plot', n: S => [min(3, S.sea.f.y.length), 3] },
  { t: '큰 배 짓기', d: '레벨 24부터. 돛단배로 먼바다를 3000m 몰아 본 다음입니다.', at: 'yard', n: built(2), u: '%' },
  { t: '펫 대결 해 보기', d: '가족 섬에 대결장을 짓고 펫 셋으로 겨뤄 보세요.', at: 'arena', n: S => one(S.sea.du?.c) },
  { t: '불씨섬에 가기', d: '동쪽 안개 너머 붉은 산이 보이는 섬입니다. 펫 레벨 20부터 알맞습니다.', at: 'emb', n: S => one(S.sea.been.emb) },
  { t: '큰잎 바람탑 울리기', d: '덩굴을 타고 나무 위 길을 건너 탑의 종을 치세요.', at: 'etower', n: S => one(S.sea.e.tw.includes(0)) },
  { t: '바다 건너 친구 사귀기', d: '앵무새, 원숭이, 수달 가운데 하나와 친해지세요.', at: 'epal', n: S => one((S.pets || []).some(p => /^(parrot|monkey|otter)/.test(p.i))) },
  { t: '밀림의 유적 열기', d: '봉인 셋을 풀면 돌문이 열립니다. 레벨 26부터 알맞습니다.', at: 'eruin', n: S => one(S.sea.e.rn.includes(0)) },
  { t: '산호 무기 만들기', d: '산호를 캐서 도윤의 대장간으로 가져가세요.', at: 'ecoral', n: S => one(Object.values(S.arms || {}).some(l => l.includes(10))) },
  { t: '폭풍 바다 건너기', d: '불씨섬을 돌아 동쪽으로. 큰 배로 폭풍을 지나면 안쪽 항구입니다.', at: 'port', n: S => one(S.sea.been.port) },
  { t: '검은 바위 바람탑 울리기', d: '용암은 물통으로 굳히고, 뜨거운 바람은 날개로 타세요.', at: 'etower2', n: S => one(S.sea.e.tw.includes(1)) },
  { t: '거북의 유적 열기', d: '레벨 32부터 알맞습니다. 막히면 펫이 도와줍니다.', at: 'etwo', n: S => one(S.sea.e.rn.includes(1)) },
  { t: '별고리 유적 열기', d: '고리의 별을 맞추면 문이 열립니다.', at: 'ethree', n: S => one(S.sea.e.rn.includes(2)) },
  { t: '흑요석 무기 만들기', d: '검은 유리 같은 돌을 캐서 도윤의 대장간으로 가져가세요.', at: 'eobsid', n: S => one(Object.values(S.arms || {}).some(l => l.includes(11))) },
  { t: '화산왕 부글 식혀 주기', d: '산꼭대기 분화구에 있습니다. 레벨 40부터 알맞습니다.', at: 'erim', n: S => one(S.sea.e.bg) },
  { t: '별가오리 만나기', d: '보름달 밤, 분화구의 호수에 별이 내려옵니다.', at: 'erim', n: S => one((S.pets || []).some(p => p.i === 'starray') || (S.eggs || []).some(e => e.i === 'starray')) }];
export { clamp, ss };
