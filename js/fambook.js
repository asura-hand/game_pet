// 가족의 표와 규칙(화면 없음): 암호 낱말, 가족 글의 모양, 여럿이 함께 고칠 때 합치기, 기부, 인사, 우편, 보물찾기
//  가족 글에는 별명, 겉모습, 자랑하는 펫, 섬에 놓은 것만 적는다. 돈, 가방, 논 시간, 저장 이름과 숫자는 적지 않는다
import { ITEMS } from './rules.js'; import { FBUILD, YARD, PROP, needOf, full } from './seabook.js'; import { PET } from './petbook.js';
const { min, max, floor } = Math, int = (v, a, b, d = a) => Number.isFinite(v) ? min(b, max(a, floor(v))) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], txt = (v, n) => typeof v === 'string' ? v.replace(/[<>&"'`\\\u0000-\u001f]/g, '').slice(0, n) : '';
export const MOST = 8, IDS = 20, SLOT = 4000, WHOLE = 60000, VER = 1;

// ---------- 암호 ---------- 쉬운 낱말 셋과 숫자 둘. 사람이 짓지 않고 뽑는다
export const WORDS = ('구름 사자 딸기 바다 나무 호수 토끼 거북 고래 나비 살구 사과 수박 참외 자두 앵두 감자 고추 옥수수 호박 당근 양파 생강 버섯 우유 치즈 국수 만두 김밥 떡국 '
  + '식혜 과자 사탕 피자 빵집 식빵 꿀단지 솜사탕 도토리 다람쥐 고양이 강아지 송아지 얼룩소 병아리 오리 공작새 참새 제비 까치 독수리 올빼미 부엉이 비둘기 타조 펭귄 물개 수달 판다 기린 '
  + '코끼리 얼룩말 원숭이 고릴라 너구리 여우 늑대 호랑이 표범 치타 낙타 염소 돼지 당나귀 사슴 산양 두더지 고슴도치 개구리 두꺼비 도마뱀 달팽이 지렁이 개미 꿀벌 풍뎅이 잠자리 메뚜기 무당벌레 반딧불 '
  + '문어 오징어 새우 가재 조개 소라 미역 상어 붕어 잉어 연어 참치 갈치 해마 해파리 불가사리 산호 진주 갯벌 파도 등대 항구 돛단배 나침반 보물 지도 열쇠 자물쇠 수레 바구니 '
  + '무지개 소나기 눈사람 고드름 번개 천둥 안개 이슬 서리 햇살 노을 새벽 아침 저녁 별빛 달빛 은하수 혜성 지구 토성 목성 우주 로켓 태양 하늘 바람 언덕 들판 계곡 폭포 '
  + '동굴 바위 자갈 화산 온천 사막 초원 정글 숲길 오솔길 다리 기차 버스 트럭 택시 자전거 비행기 헬리콥터 잠수함 썰매 그네 시소 미끄럼 풍선 연필 지우개 공책 가방 필통 크레파스 '
  + '물감 붓글씨 색종이 도장 풀꽃 장미 튤립 백합 국화 민들레 해바라기 나팔꽃 코스모스 개나리 진달래 목련 벚꽃 단풍 은행잎 솔방울 선인장 잔디 새싹 씨앗 열매 뿌리 '
  + '북소리 피리 하프 피아노 트럼펫 종소리 합창 춤꾼 박수 웃음 모자 장갑 목도리 양말 신발 우산 장화 단추 리본 이불 베개 거울 시계 의자 책상 창문 지붕 굴뚝 마당 '
  + '벽난로 촛불 등불 성냥 화분 물병 주전자 냄비 접시 숟가락 젓가락 컵라면 도시락 소풍 여행 방학 축제 생일 선물 편지 엽서 우체통 도서관 수영장 놀이터 운동장').split(' ').slice(0, 256);
const pack = t => String(t || '').normalize('NFC').replace(/[\s,.·_-]+/g, '');
export const makeCode = (rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }) => { const w = []; while (w.length < 3) { const q = WORDS[rnd(256)]; if (!w.includes(q)) w.push(q); } return `${w.join(' ')} ${10 + rnd(90)}`; };
// 띄어쓰기가 달라도 알아듣는다. 답: { code } 나 { bad: 모르는 낱말 }
export function readCode(t) { const s = pack(t), m = s.match(/^(.*?)(\d{2})$/); if (!m) return { bad: /\d/.test(s) ? '숫자는 두 자리입니다' : '끝에 숫자 두 자리를 넣어 주세요' }; const go = (r, n) => { if (!n) return r ? null : []; for (let l = 5; l > 1; l--) { const w = r.slice(0, l); if (w.length === l && WORDS.includes(w)) { const q = go(r.slice(l), n - 1); if (q) return [w, ...q]; } } return null; }, w = go(m[1], 3); if (w) return { code: `${w.join(' ')} ${m[2]}` }; const one = String(t).trim().split(/[\s,.·_-]+/).find(q => q && !/^\d+$/.test(q) && !WORDS.includes(q.replace(/\d+$/, ''))); return { bad: one && one.length < 6 ? `'${txt(one, 6)}'(은)는 암호에 없는 낱말입니다` : '낱말 셋을 다시 봐 주세요' }; }

// ---------- 고르는 말 ---------- 자유롭게 쓰는 글은 없다. 번호가 곧 저장이니 뒤에만 더한다
export const SAY = ['안녕! 다녀가요', '섬이 정말 예뻐요', '재료를 넣고 가요', '다음에 또 올게요', '보고 싶어요', '사랑해요', '고마워요', '최고예요', '우리 펫 봤어요?', '모닥불이 따뜻해요', '열매가 맛있어요', '물고기를 많이 잡았어요', '보물을 같이 찾아요', '집터를 꾸몄어요', '무대가 멋져요', '생일 축하해요', '잘 자요', '오늘도 힘내요', '배 타고 왔어요', '같이 놀아요'], EMO = ['heart', 'star', 'smile', 'flower', 'wave', 'fire', 'gift', 'paw'];
export const HI = [['wave', '손 흔들기'], ['five', '하이파이브'], ['dance', '춤추기'], ['hug', '안아 주기']];
export const MAIL = ['wood', 'stone', 'iron', 'emerald', 'gold', 'dia', 'berry', 'mush', 'honey', 'fish', 'meat', 'silk'], MAILN = 3, PACK = k => ({ gold: 2, dia: 1, emerald: 2, iron: 3, silk: 3 })[k] || 5; // 하루 세 개까지, 한 개에 담는 수
export const NICK = ['엄마', '아빠', '할머니', '할아버지', '언니', '오빠', '누나', '형', '동생', '이모', '삼촌', '막내'];
export const dayNow = (t = Date.now()) => floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000), weekOf = d => floor((d + 3) / 7), ago = (d, now = dayNow()) => { const n = now - d; return n <= 0 ? '오늘' : n === 1 ? '어제' : n < 7 ? `${n}일 전` : n < 30 ? `${floor(n / 7)}주 전` : '오래전'; }; // 한 주는 월요일부터

// ---------- 가족 글 ---------- { hero: {id: 'family'}, fam: 1, b: 건물, hu: 보물찾기, m: { 번호: 한 사람 } }
export const newFam = (b = {}) => ({ hero: { id: 'family' }, fam: VER, about: '드래곤 어게인의 가족 섬입니다. 가족이 함께 짓는 섬의 모습만 적습니다.', b: fixB(b), hu: { n: 1, w: weekOf(dayNow()) }, m: {} });
const goods = g => { const r = {}, o = obj(g); for (const k in o) if ((ITEMS[k] || k === 'star') && o[k] > 0) r[k] = int(o[k], 0, 99999); return r; };
export function fixB(b) { const r = {}, o = obj(b); for (const k in FBUILD) { const q = obj(o[k]), l = int(q.l, 0, 3), g = goods(q.g); if (l || Object.keys(g).length) r[k] = { l, g: l > 2 ? {} : g, ...(q.by ? { by: txt(q.by, 8) } : {}) }; } for (const k in o) if (!FBUILD[k] && /^[a-z]{2,8}$/.test(k) && JSON.stringify(o[k])?.length < 400) r[k] = o[k]; /* 새 판의 가족이 지은 것: 옛 판으로 켠 기기가 지우지 않는다 */ return r; }
export function read(s) { try { const o = JSON.parse(s); if (!o || o.fam !== VER || o.hero?.id !== 'family' || !o.m || typeof o.m !== 'object') return null; o.b = fixB(o.b); const h = obj(o.hu); o.hu = { n: int(h.n, 1, 99999), w: int(h.w, 0, 99999) }; const m = {}; for (const i in o.m) if (/^[1-8]$/.test(i) && /^[0-9a-f]{8}$/.test(o.m[i]?.u || '')) m[i] = o.m[i]; o.m = m; return o; } catch { return null; } }
const card = c => { const o = obj(c); return PET[o.i] ? { i: o.i, m: txt(o.m, 16) || o.i, f: o.f ? 1 : 0, a: int(o.a, 1, 4), l: int(o.l, 1, 60), t: min(1, max(0, +o.t || 0)), k: min(2, max(0.4, +o.k || 1)), s: o.s ? 1 : 0, w: arr(o.w).slice(0, 3).map(q => txt(q, 14)), tr: Object.fromEntries(['pow', 'spd', 'hp', 'skl'].filter(k => o.tr?.[k] > 0).map(k => [k, int(o.tr[k], 0, 99)])) } : null; };
// 남이 적은 칸은 언제나 이 틀에 걸러서 쓴다. 모르는 값은 버린다
export function look(q) { const o = obj(q), h = obj(o.h), g = obj(o.g), s = obj(o.st), col = v => /^#[0-9a-f]{6}$/i.test(v) ? v : undefined; return { u: o.u, n: txt(o.n, 8) || '친구', h: { id: txt(h.id, 8), job: txt(h.job, 8), hair: col(h.hair), cloth: col(h.cloth), ...(/^[mf](\.[a-z0-9]{2,8}){5}$/.test(h.lk) ? { lk: h.lk } : {}) }, g: { look: int(g.look, 0, 2), hat: txt(g.hat, 14), back: txt(g.back, 14) }, a: txt(o.a, 12), p: card(o.p), st: { p: arr(s.p).slice(0, 3).map(card).filter(Boolean), pose: int(s.pose, 0, 9), bg: int(s.bg, 0, 9), pl: int(s.pl, 0, 2) }, y: arr(o.y).filter(e => Array.isArray(e) && PROP.includes(e[0]) && e[1] >= 0 && e[1] < YARD).slice(0, YARD).map(e => [e[0], int(e[1], 0, YARD - 1), int(e[2], 0, 3)]), hl: int(o.hl, 0, 5), d: int(o.d, 0, 99999), bo: obj(o.bo), gb: arr(o.gb).slice(-6).filter(Array.isArray).map(e => [int(e[0], 0, 99999), int(e[1], 0, SAY.length - 1), int(e[2], 0, EMO.length - 1)]), gr: obj(o.gr), cl: obj(o.cl), ml: arr(o.ml).filter(e => e && MAIL.includes(e.k) && /^[0-9a-f]{8}$/.test(e.to || '') && e.i).slice(-24).map(e => ({ i: txt(e.i, 10), to: e.to, k: e.k, c: int(e.c, 1, 5) })), got: arr(o.got).filter(v => typeof v === 'string'), tr: { n: int(obj(o.tr).n, 0, 99999), p: arr(obj(o.tr).p).filter(v => v >= 0 && v < 4) }, t: goodsN(o.t), du: duels(o.du) }; }
// 펫 대결을 건 기록: [받는 사람, 날, 대결 한 줄]. 셋까지
const duels = v => arr(v).filter(e => Array.isArray(e) && /^[0-9a-f]{8}$/.test(e[0] || '') && typeof e[2] === 'string' && e[2].length < 400 && /^[\w.,/]+$/.test(e[2])).slice(-3).map(e => [e[0], int(e[1], 0, 99999), e[2]]);
const goodsN = t => { const r = {}, o = obj(t); for (const k in FBUILD) if (o[k] > 0) r[k] = int(o[k], 0, 9999999); return r; };
export const slotOf = (F, u) => Object.keys(F.m).find(i => F.m[i].u === u) || null, others = (F, u) => Object.keys(F.m).filter(i => F.m[i].u !== u).map(i => ({ ...look(F.m[i]), i: +i })), size = F => JSON.stringify(F).length;

// ---------- 기부 ---------- d: { i 번호, k 건물, g 재료 }. 이미 있는 번호면 더하지 않는다. 다 지은 뒤에 남은 것은 rb 에 적어 돌려준다
export function give(F, me, d) {
  const ids = arr(me.ids); if (ids.includes(d.i)) return false; const b = F.b[d.k] ||= { l: 0, g: {} }, was = b.l; let n = 0; for (const m in d.g) { b.g[m] = (b.g[m] || 0) + d.g[m]; n += d.g[m]; }
  while (b.l < 3 && full(needOf(d.k, b.l), b.g)) { const need = needOf(d.k, b.l); for (const m in need) if (!((b.g[m] -= need[m]) > 0)) delete b.g[m]; b.l++; b.by = me.u; }
  if (b.l > 2) { const left = {}; for (const m in b.g) if (b.g[m] > 0) { left[m] = b.g[m]; n -= b.g[m]; } b.g = {}; if (Object.keys(left).length) me.rb = { ...obj(me.rb), [d.i]: left }; }
  me.ids = [...ids, d.i].slice(-IDS); me.t = { ...obj(me.t), [d.k]: (obj(me.t)[d.k] || 0) + max(0, n) }; return b.l > was ? 'up' : true;
}
// 혼자 짓던 섬이 더 자랐으면 가족 섬도 그만큼 올린다. 넣어 둔 재료는 그대로 둔다
export function lift(F, b) { for (const k in b || {}) if (FBUILD[k] && b[k] > (F.b[k]?.l || 0)) { const q = F.b[k] ||= { l: 0, g: {} }; q.l = min(3, b[k]); } }
export const total = F => { const r = {}; const add = (m, n) => { r[m] = (r[m] || 0) + n; }; for (const k in F.b) { for (let l = 0; l < F.b[k].l; l++) { const n = needOf(k, l); for (const m in n) add(m, n[m]); } for (const m in F.b[k].g) add(m, F.b[k].g[m]); } return r; }; // 섬에 들어간 재료 모두

// ---------- 보물찾기 ---------- 지도 조각 넷. 한 조각은 누가 찾아도 모두의 것. 다 모으면 X 가 나오고 저마다 판다
export const PIECES = 4, ALONE = 2, piecesOf = n => n > 1 ? PIECES : ALONE;
export function found(F) { const s = new Set(); for (const i in F.m) { const t = look(F.m[i]).tr; if (t.n === F.hu.n) t.p.forEach(p => s.add(p)); } return s; }
export const done = F => found(F).size >= piecesOf(Object.keys(F.m).length) ? F.hu.n : F.hu.n - 1; // 다 찾은 마지막 보물
export function nextHunt(F, w = weekOf(dayNow())) { if (done(F) === F.hu.n && w > F.hu.w) { F.hu = { n: F.hu.n + 1, w }; return true; } return false; }

// ---------- 내 칸 ---------- 저장(S.sea.fm)의 모양: w 암호, u 내 표시, n 별명, q 보내는 중인 기부, ml 보낸 우편, got 받은 우편, gr 내가 한 인사, gs 받은 인사, cl 박수, gb 방명록, lv 본 건물 단계, tr 찾은 조각, tg 판 보물, mn 오늘 보낸 우편, du 건 대결, dv 이미 본 도전
export const newMine = (w, u, n) => ({ w, u, n, q: [], ml: [], got: [], gr: {}, gs: {}, cl: {}, gb: [], lv: {}, tr: { n: 0, p: [] }, tg: 0, mn: [0, 0] });
export function fixMine(o) { if (!o || typeof o !== 'object' || !readCode(o.w).code || !/^[0-9a-f]{8}$/.test(o.u || '')) return null; const d = newMine(o.w, o.u, txt(o.n, 8) || '친구'); for (const k of ['gr', 'gs', 'cl', 'lv']) d[k] = { ...obj(o[k]) }; d.q = arr(o.q).filter(q => q?.i && FBUILD[q.k]).map(q => ({ i: txt(q.i, 10), k: q.k, g: goods(q.g) })); d.ml = arr(o.ml).filter(e => e?.i && MAIL.includes(e.k) && e.to).slice(-24); d.got = arr(o.got).slice(-60); d.gb = arr(o.gb).slice(-6); d.tr = { n: int(o.tr?.n, 0, 99999), p: arr(o.tr?.p).filter(v => v >= 0 && v < 4) }; d.tg = int(o.tg, 0, 99999); if (o.du) d.du = duels(o.du); if (o.dv) d.dv = arr(o.dv).filter(v => typeof v === 'string').slice(-24); d.mn = [int(o.mn?.[0], 0, 99999), int(o.mn?.[1], 0, 99)]; if (o.bye) d.bye = 1; return d; }
export const newId = (n = 8) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(v => (v % 16).toString(16)).join(''); };
