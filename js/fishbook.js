// 낚시의 숫자표: 물고기 24종, 낚싯대, 모으면 받는 상. 화면과 관계없는 계산만 둔다. 균형 조정은 여기
import { LAKES, waterAt, heightAt, isleAt } from './land.js'; import { weather, starNight } from './life.js';
// 모형(fishart.js)은 크니 첫 화면이 아니라 놀이가 시작된 뒤에 받는다. Art 가 비어 있으면 아직이다
export let Art = null; let job = null; export const art = () => job ||= import('./fishart.js').then(m => Art = m, e => { job = null; throw e; });
// 물 다섯 곳
export const WATER = { lake: '큰 호수', pond: '들판의 작은 호수', ice: '얼음 호수', sea: '바다', deep: '먼바다' }, ALL = ['lake', 'pond', 'ice', 'sea', 'deep'];
export const RARITY = { 1: { n: '흔함', w: 10, exp: 1 }, 2: { n: '보통', w: 6, exp: 1.6 }, 3: { n: '드묾', w: 3.4, exp: 2.6 }, 4: { n: '이름남', w: 2.6, exp: 4.5 } };
// 번호 순서가 곧 저장(S.fd)의 번호이니 바꾸지 않는다. at 사는 물, p 때(0 아침 1 낮 2 저녁 3 밤), w 날씨, star 별똥별 밤, after 비가 그친 뒤, r 드문 정도, cm 길이
// body: 모양(fishart.js), hint: 못 잡았을 때의 한 줄, d: 잡은 뒤의 이야기 한 줄
export const FISH = [
  { n: '피라미', at: ['lake', 'pond'], r: 1, cm: [8, 16], hint: '언제나, 두 호수', d: '여울을 거슬러 헤엄치기를 좋아합니다. 옆구리가 햇빛에 반짝입니다.' },
  { n: '붕어', at: ['lake', 'pond'], r: 1, cm: [12, 35], hint: '언제나, 두 호수', d: '느긋해 보여도 겁이 많아 작은 발소리에도 숨습니다.' },
  { n: '잉어', at: ['lake'], p: [0, 1, 2], r: 1, cm: [30, 90], hint: '낮, 큰 호수', d: '입가에 수염이 두 쌍 있습니다. 오래 살면 아주 크게 자랍니다.' },
  { n: '메기', at: ['lake'], p: [3], r: 2, cm: [35, 95], hint: '밤, 큰 호수', d: '긴 수염으로 어두운 바닥을 더듬어 먹이를 찾습니다.' },
  { n: '쏘가리', at: ['lake'], w: ['fog', 'cloud'], r: 2, cm: [20, 55], hint: '안개 끼거나 흐린 날, 큰 호수', d: '온몸에 표범 같은 무늬가 있습니다. 바위 틈에 혼자 삽니다.' },
  { n: '뱀장어', at: ['lake'], p: [3], w: ['rain', 'storm'], r: 3, cm: [40, 100], hint: '비 오는 밤, 큰 호수', d: '먼바다에서 태어나 강을 거슬러 올라온 여행자입니다.' },
  { n: '각시붕어', at: ['pond'], w: ['petal', 'clear'], r: 2, cm: [4, 8], hint: '맑거나 꽃바람 부는 날, 작은 호수', d: '조개 속에 알을 낳습니다. 봄이면 무지갯빛 옷을 입습니다.' },
  { n: '가물치', at: ['pond'], w: ['rain', 'storm'], r: 3, cm: [40, 100], hint: '비 오는 날, 작은 호수', d: '물 밖 공기로도 숨을 쉽니다. 새끼를 끝까지 지킵니다.' },
  { n: '황금 잉어', at: ['lake'], p: [0], w: ['clear'], r: 4, cm: [70, 120], hint: '맑은 아침, 큰 호수', d: '호수에서 가장 오래 산 잉어입니다. 만난 날은 운이 좋다고 합니다.' },
  { n: '빙어', at: ['ice'], r: 1, cm: [7, 14], hint: '언제나, 얼음 호수', d: '속이 비칠 만큼 맑습니다. 떼를 지어 얼음 밑을 다닙니다.' },
  { n: '산천어', at: ['ice'], r: 2, cm: [18, 40], hint: '언제나, 얼음 호수', d: '옆구리에 손가락으로 찍은 듯한 푸른 무늬가 있습니다.' },
  { n: '열목어', at: ['ice'], w: ['snow'], r: 3, cm: [35, 100], hint: '눈 오는 날, 얼음 호수', d: '차고 맑은 물에서만 삽니다. 더우면 못 견딥니다.' },
  { n: '수정 송어', at: ['ice'], p: [3], w: ['snow'], r: 4, cm: [50, 90], own: 1, hint: '눈 오는 밤, 얼음 호수', d: '비늘이 얼음 조각처럼 빛을 나눕니다.' },
  { n: '고등어', at: ['sea'], r: 1, cm: [20, 45], hint: '언제나, 바다', d: '등의 물결무늬는 위에서 보면 바다와 똑같아 보입니다.' },
  { n: '우럭', at: ['sea'], r: 1, cm: [18, 50], hint: '언제나, 바다', d: '알이 아니라 새끼를 낳는 물고기입니다.' },
  { n: '참돔', at: ['sea'], p: [0, 1, 2], r: 2, cm: [30, 95], hint: '낮, 바다', d: '붉은 몸에 파란 점이 별처럼 박혀 있습니다.' },
  { n: '광어', at: ['sea'], w: ['cloud', 'rain', 'storm'], r: 2, cm: [35, 95], hint: '흐리거나 비 오는 날, 바다', d: '두 눈이 한쪽에 모여 있습니다. 모래 색으로 숨는 재주가 있습니다.' },
  { n: '갈치', at: ['sea'], p: [3], r: 2, cm: [60, 150], hint: '밤, 바다', d: '은빛 칼처럼 생겼습니다. 물속에서 서서 잠을 잡니다.' },
  { n: '복어', at: ['sea'], p: [0, 1, 2], w: ['clear', 'petal'], r: 2, cm: [15, 45], bad: 1, hint: '맑은 낮, 바다', d: '놀라면 배를 부풀립니다. 독이 있어 먹으면 안 됩니다.' },
  { n: '문어', at: ['sea'], any: 1, p: [3], w: ['fog'], r: 3, cm: [50, 160], hint: '안개 낀 날이나 밤, 바다', d: '심장이 셋, 다리가 여덟입니다. 뚜껑도 열 만큼 똑똑합니다.' },
  { n: '참다랑어', at: ['sea'], w: ['storm'], r: 3, cm: [120, 280], hint: '천둥비 치는 날, 바다', d: '평생 헤엄을 멈추지 않습니다. 자동차만큼 빠릅니다.' },
  { n: '은빛 날치', at: ['sea'], p: [2], r: 3, cm: [20, 38], hint: '해 질 녘, 바다', d: '물 위로 뛰어올라 바람을 타고 납니다. 하늘 고래의 친구입니다.' },
  { n: '별빛 물고기', at: ALL, star: 1, r: 4, cm: [25, 60], own: 1, hint: '별똥별 밤, 어느 물이든', d: '떨어진 별을 삼켜서 빛난다고 합니다. 하늘 고래가 좋아합니다.' },
  { n: '무지개 물고기', at: ALL, after: 1, r: 4, cm: [40, 80], own: 1, hint: '비가 그친 바로 뒤, 어느 물이든', d: '무지개 끝에서 태어난다고 합니다.' },
  // 먼바다 여섯: 배를 타고 나가야 만난다
  { n: '만새기', at: ['deep'], r: 1, cm: [60, 150], hint: '언제나, 배에서 먼바다', d: '풀빛과 금빛이 번갈아 반짝입니다. 배를 졸졸 따라오기도 합니다.' },
  { n: '해마', at: ['deep'], p: [0, 1, 2], r: 2, cm: [8, 25], hint: '낮, 배에서 먼바다', d: '서서 헤엄칩니다. 아빠가 배 주머니에 알을 품습니다.' },
  { n: '보름달 해파리', at: ['deep'], p: [3], r: 2, cm: [20, 45], bad: 1, hint: '밤, 배에서 먼바다', d: '몸의 거의 모두가 물입니다. 밤바다에 뜬 작은 달 같습니다.' },
  { n: '개복치', at: ['deep'], w: ['clear', 'petal', 'cloud'], r: 3, cm: [140, 300], hint: '비가 없는 날, 배에서 먼바다', d: '물 위에 누워 햇볕을 쬡니다. 꼬리가 없고 지느러미가 아주 깁니다.' },
  { n: '청새치', at: ['deep'], p: [1, 2], r: 3, cm: [180, 350], hint: '낮부터 해 질 녘, 배에서 먼바다', d: '긴 창 같은 주둥이와 돛 같은 등지느러미가 있습니다.' },
  { n: '별빛 오징어', at: ['deep'], p: [3], w: ['clear', 'petal', 'cloud', 'fog'], r: 4, cm: [30, 90], own: 1, hint: '비가 없는 밤, 배에서 먼바다', d: '온몸에 작은 별이 켜집니다. 깊은 바다의 밤하늘입니다.' },
].map((f, i) => ({ id: i + 1, ...f }));
export const byId = id => FISH[id - 1], BASE = 24, total = s => s.sea?.n || Object.keys(s.fd || {}).some(k => k > BASE) ? FISH.length : BASE; // 배가 없으면 스물넷만 센다
// 낚싯대: far 던지는 거리, hold 줄이 버티는 힘, fast 감는 빠르기
export const ROD = [null, { n: '대나무 낚싯대', far: 9.5, hold: 1, fast: 1, c: '#d8b870' }, { n: '튼튼한 나무 낚싯대', far: 11.5, hold: 1.25, fast: 1.08, c: '#a8683a', cost: 30, need: { wood: 12 } }, { n: '강철 낚싯대', far: 14, hold: 1.6, fast: 1.18, c: '#9fb4c8', cost: 90, need: { iron: 6, wood: 6 } }];
export const GIFT = [[6, '낚시꾼 모자'], [12, '집 가구 어항'], [18, '물고기 인형'], [24, "칭호 '물의 친구'와 황금 낚싯대"]];

// ---------- 지금 무엇이 나오나 ----------
export const part = clock => clock < 100 ? 0 : clock < 200 ? 1 : clock < 300 ? 2 : 3;
// 비가 그친 뒤인가: 바로 앞 때에 비가 왔고 지금은 오지 않는다(하루의 넷 중 하나, 게임으로 약 2분)
export const afterRain = (day, clock) => { const p = part(clock), wet = (d, c) => ['rain', 'storm'].includes(weather(d, c, 0)); return !wet(day, clock) && (p ? wet(day, [50, 150, 250][p - 1]) : day > 1 && wet(day - 1, 380)); };
export function now(day, clock, w) { return { p: part(clock), w, star: part(clock) === 3 && starNight(day), after: afterRain(day, clock) }; }
export const okNow = (f, q) => { if (f.star) return !!q.star; if (f.after) return !!q.after; const a = !f.p || f.p.includes(q.p), b = !f.w || f.w.includes(q.w); return f.any ? a || b : a && b; };
export const list = (water, q) => FISH.filter(f => (f.at.includes(water) || water === 'deep' && f.at[0] === 'sea') && okNow(f, q));
// 하나 뽑기. luck 이 크면 드문 것이 더 잘 나온다. 아직 못 잡은 것은 조금 더 잘 나온다
export function roll(water, q, fd = {}, luck = 1, r = Math.random) { const L = list(water, q).map(f => [f, RARITY[f.r].w * (f.r > 2 ? luck : 1) * (fd[f.id] ? 1 : 1.35) * (water === 'deep' && f.at[0] === 'deep' ? 3 : 1)]); let t = r() * L.reduce((a, b) => a + b[1], 0); for (const [f, w] of L) if ((t -= w) <= 0) return f; return L[0][0]; }
// 길이: 큰 것일수록 드물다. big 0~1 은 얼마나 큰 편인가
export const size = (f, r = Math.random) => { const u = Math.min(1, r() ** 1.7 * 1.02); return { cm: Math.round(f.cm[0] + (f.cm[1] - f.cm[0]) * u), big: u }; };
export const grade = (f, cm) => f.r === 4 ? 4 : cm < 30 ? 1 : cm < 70 ? 2 : 3; // 생선 몇 개로 치나
// 당기기의 세기. T 쉬지 않고 감았을 때 걸리는 시간(초), n 버티는 횟수, len 한 번 버티는 시간, tol 버틸 때 계속 당겨도 견디는 시간
export const fight = (f, cm) => { const k = f.r === 4 ? 1 : Math.min(0.72, cm / 130 + (f.r - 1) * 0.08); return f.r === 4 ? { T: 11, n: 5, len: 1.35, tol: 1.25 } : { T: 2.4 + k * 6.2, n: Math.round(k * 5.2), len: 0.8 + k * 0.6, tol: 1.75 - k * 0.55 }; };
export const wait = (r, rain) => (3 + r * 6) * (rain ? 0.5 : 1);
// 어느 물인가. 물이 아니면 null
export function waterOf(x, z) { const l = LAKES.findIndex(l => Math.hypot(x - l.x, z - l.z) < l.r + 9); return l >= 0 ? ['lake', 'pond', 'ice'][l] : Math.max(Math.abs(x), Math.abs(z)) > 270 && !isleAt(x, z) ? 'deep' : Math.hypot(x, z) > 180 ? 'sea' : null; }
export const deep = (x, z) => waterAt(x, z) - heightAt(x, z);
export const kinds = s => Object.keys(s.fd || {}).length;
// 저장에 적기: 번호마다 [마릿수, 가장 큰 길이]. 새 기록이면 1, 처음이면 2
export function put(s, id, cm) { const d = s.fd ||= {}, o = d[id]; if (!o) { d[id] = [1, cm]; return 2; } o[0] = Math.min(9999, o[0] + 1); if (cm > o[1]) { o[1] = cm; return 1; } return 0; }
