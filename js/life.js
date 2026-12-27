// 살아 있는 섬: 날씨와 달, 이야기 장면, 펫의 하루(말, 일기, 선물), 펫 탐험대, 반짝이 펫. 화면과 관계없는 글과 숫자만 둔다
const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, pickBy = (L, r) => L[Math.min(L.length - 1, Math.floor(r * L.length))];
// ---------- 달과 날씨 ---------- 날짜(S.day)로 정해지므로 저장할 것이 없다. 하루는 480초, 밤은 300~470초
export const moon = day => (day - 1) % 6; // 0 초승달 1 상현달 2 거의 찬 달 3 보름달 4 기우는 달 5 그믐달. 6일에 한 번 보름
export const MOON = ['초승달', '상현달', '거의 찬 달', '보름달', '기우는 달', '그믐달'], isFull = day => moon(day) === 3;
export const WEATHER = { clear: { n: '맑음' }, cloud: { n: '구름', light: 0.86 }, rain: { n: '비', light: 0.72, d: '물고기가 도망가지 않고 버섯이 두 배로 열린다' }, storm: { n: '천둥비', light: 0.6, d: '바람탑 꼭대기에 번개가 친다' }, fog: { n: '안개', light: 0.85, d: '몬스터가 늦게 알아챈다' }, snow: { n: '눈', light: 0.9, d: '온 세상이 조용해진다' }, petal: { n: '꽃바람', d: '활공이 멀리 간다' }, star: { n: '별똥별 밤', night: 1, d: '떨어진 네 곳에 별조각이 하나씩 있다' } };
// 지역(0 들판 1 고원 2 벚꽃 3 협곡 4 눈)마다 하루를 넷으로 나눠(아침 낮 저녁 밤) 정한다. 첫 이틀은 늘 맑다
export const snowDay = day => day >= 8 && day % 6 === 2; // 온 섬에 눈이 오는 날: 8, 14, 20, 26일. 별똥별 밤과 천둥 치는 밤은 그대로 먼저다(알의 조건)
export function weather(day, clock, land = 0) { const part = clock < 100 ? 0 : clock < 200 ? 1 : clock < 300 ? 2 : 3; if (part === 3 && starNight(day)) return 'star'; if (day < 3) return 'clear'; if (part === 3 && day % 7 === 5) return land === 4 ? 'snow' : land === 1 ? 'rain' : 'storm'; if (snowDay(day)) return 'snow'; const r = hash(day * 4 + part, 11), T = [[0.55, 'clear'], [0.7, 'cloud'], [0.85, 'rain'], [0.93, 'storm'], [1, 'fog']], w = T.find(t => r < t[0])[1]; if (land === 4) return w === 'rain' || w === 'storm' || w === 'cloud' ? 'snow' : w; if (land === 2 && w === 'cloud') return 'petal'; if (land === 1 && w === 'storm') return 'rain'; return w; }
export const starNight = day => day % 5 === 4; // 닷새에 한 번. 별밤용 알의 조건
export const stormNight = day => weather(day, 380, 0) === 'storm'; // 번개용 알의 조건: 적어도 이레에 한 번
export const rainbow = (day, clock) => clock < 300 && ['rain', 'storm'].includes(weather(day, clock - 100, 0)) && clock >= 100 && weather(day, clock, 0) === 'clear'; // 비 갠 뒤. 무지개 끝에 보물 하나
export const almanac = day => [0, 1, 2, 3, 4, 5, 6].map(i => ({ day: day + i, moon: MOON[moon(day + i)], full: isFull(day + i), star: starNight(day + i), storm: stormNight(day + i), snow: snowDay(day + i) })); // 달력: 앞으로 이레
// ---------- 이야기 장면 ---------- 우두머리를 이기면 기억 한 조각을 본다. w 말하는 이, t 글. 한 장면 20~30초, 언제나 건너뛸 수 있다
export const STORY = {
  intro: { bg: 'hill', music: 'title', L: [['', '아주 오래전, 이 섬의 하늘에는 두 친구가 살았다.'], ['', '낮을 지키는 검은 용과, 밤을 지키는 보랏빛 용.'], ['', '검은 용은 비늘 안에 해를 품어, 날개를 펴면 아침이 왔다.'], ['', '그리고 어느 날 아침이 사라졌다.'], ['', '언덕 위, 작은 생쥐 한 마리가 눈을 떴다.']] },
  b0: { bg: 'field', music: 'spirit', L: [['기억', '바람 냄새... 나는 이 들판을 달린 적이 있다.'], ['기억', '곁에는 늘 누군가가 함께 달렸다.'], ['?', '느림보야, 해가 지기 전에 언덕까지 먼저 가는 쪽이 이기는 거야!'], ['펫', '(귀를 쫑긋 세우고 먼 하늘을 본다)']] },
  b1: { bg: 'canyon', music: 'spirit', L: [['기억', '내가 울면 산이 대답했다. 섬의 모두가 내 목소리로 하루를 시작했다.'], ['?', '좋겠다. 낮에는 다들 너를 보고 웃잖아.'], ['?', '밤에는... 다들 자느라 아무도 나를 못 보는걸.'], ['펫', '(작게 낑낑거린다)']] },
  b2: { bg: 'sakura', music: 'spirit', L: [['기억', '꽃이 지던 날, 그 친구가 물었다.'], ['?', '하루만 바꿔 보면 안 될까? 하루만 낮을 빌려줘.'], ['기억', '나는 웃어넘겼다. 그 말이 얼마나 외로웠는지 몰랐다.'], ['펫', '(고개를 푹 숙인다)']] },
  b3: { bg: 'canyon', music: 'spirit', L: [['기억', '불길. 그날 밤 하늘이 통째로 사라졌다.'], ['?', '별도 달도 내가 삼켰어. 이제 밤은 끝나지 않아. 그러면 모두 나를 보겠지.'], ['기억', '우리는 싸웠다. 내가 처음으로 친구에게 불을 뿜은 밤이었다.'], ['펫', '(등을 돌리고 앉아 한참 움직이지 않는다)']] },
  b4: { bg: 'snow', music: 'spirit', L: [['기억', '나는 이길 수 있었다. 하지만 그러지 않았다.'], ['기억', '대신 내 힘을 여섯 조각으로 부숴 섬에 흩었다. 다시 만날 때까지 아무도 다치지 않게.'], ['기억', '그리고 가장 작은 모습이 되었다. 작은 발로 처음부터 다시, 친구에게 걸어가려고.'], ['펫', '(당신의 손에 이마를 가만히 댄다)']] },
  before: { bg: 'peak', music: 'title', L: [['밤을 삼킨 용', '... 그 눈빛. 이제야 왔구나, 느림보.'], ['밤을 삼킨 용', '늦었어. 나는 밤이 되어 버렸어.'], ['펫', '(한 걸음 앞으로 나선다)']] },
  b5: { bg: 'peak', music: 'title', L: [['밤을 삼킨 용', '왜... 아직도 나를 친구라고 부르는 거야.'], ['펫', '(처음으로 사람의 말처럼 또렷이) 밤에 자느라 못 봤어. 미안해. 오늘은 안 잘게.'], ['', '검은 비늘이 하나씩 별이 되어 하늘로 돌아갔다.'], ['', '그날 섬사람들은 처음으로 다 함께 밤하늘을 올려다보았다.'], ['', '그리고 새벽, 두 용이 언덕까지 나란히 달렸다.']] },
  after: { bg: 'hill', music: 'home', L: [['', '이야기는 여기서 끝나지 않는다.'], ['', '별똥별 밤마다 섬에는 별조각이 떨어지고, 그 안에서는 새로운 친구가 잠을 잔다.'], ['', '밤을 지키던 용이 보내는, 고맙다는 인사다.']] },
};
// ---------- 펫의 하루 ---------- 펫이 먼저 다가온다. {n} 은 펫 이름, {me} 는 주인공 이름
export const SAY = { // 상황마다 머리 위 말풍선(짧게). 3분에 한 번을 넘지 않는다
  hello: ['왔다! 왔다!', '기다렸어!', '오늘은 어디 가?', '보고 싶었어'], idle: ['심심해...', '저기 뭐가 있을까?', '배에서 꼬르륵 소리 나', '구름이 {n} 닮았다'], happy: ['헤헤', '더 쓰다듬어 줘', '{me} 최고!', '여기가 제일 좋아'], hungry: ['맛있는 냄새 안 나?', '한 입만...', '산딸기 산딸기'], night: ['졸려...', '별 세다가 잘래', '무섭지 않아. 조금만 무서워'], rain: ['발이 젖었어!', '빗방울 잡기 놀이!', '우산은 {me} 등이야'], snow: ['발자국 봐!', '코가 시려', '눈사람 만들자'], win: ['우리가 이겼어!', '봤지? 봤지?', '하나도 안 무서웠어'], low: ['{me}, 조심해!', '내 뒤로 와', '잠깐 쉬자, 응?'], home: ['우리 집이다!', '푹신푹신', '이 자리 내 거'], gift: ['이거 주웠어. 선물!', '반짝이는 거 찾았다!', '손 내밀어 봐'], full: ['달이 동그래!', '오늘은 늦게 자도 되지?'], ride: ['꽉 잡아!', '더 빨리 갈까?'] };
export const CARE = [ // 돌보기. h 친밀도, cd 다시 할 수 있는 시간(게임 속 초)
  { id: 'pat', n: '쓰다듬기', h: 1, cd: 60 }, { id: 'ball', n: '공놀이', h: 2, cd: 180, d: '공을 던지면 물어 온다' }, { id: 'wash', n: '씻겨 주기', h: 3, cd: 480, d: '거품을 문지르면 털이 반짝인다' }, { id: 'nap', n: '같이 낮잠', h: 3, cd: 480, d: '나무 그늘이나 집에서. 기운이 다 찬다' }, { id: 'snack', n: '간식', h: 2, cd: 120, d: '좋아하는 음식이면 두 배' }];
// 펫마다 하루에 하고 싶은 일 셋. 날과 펫 번호로 정해지므로 저장할 것이 없다
export const WISH = { food: { n: '배고픔' }, play: { n: '놀이' }, wash: { n: '씻기' }, walk: { n: '산책' }, pat: { n: '쓰다듬기' } };
export function wishOf(day, id) { const L = Object.keys(WISH), out = []; for (let i = 0; out.length < 3; i++) out.push(L.splice(Math.floor(hash(day * 31 + id, 40 + i) * L.length), 1)[0]); return out; }
export const HEARTS = [[25, '이름표에 하트가 뜨고 가끔 선물을 가져온다'], [50, '힘들 때 대신 막아 준다(5분에 한 번)'], [75, '함께 쓰는 필살기가 열린다: 공격 버튼을 길게 누르면 주인과 펫이 같이 친다'], [100, '우정의 띠를 두르고, 도감에 "단짝" 도장이 찍힌다']];
// 일기: 하루가 끝날 때 그날 한 일 하나를 골라 펫의 말로 적는다. 앞에 있는 것이 먼저. S.dia 에 [날, 글] 로 최근 30일만 남긴다
const J = (k, f) => ({ k, f }); export const DIARY = [
  J('evolve', t => `오늘 내가 커졌다. 물에 비친 모습이 낯설어서 세 번이나 다시 봤다. {me}는 한 번에 알아봤다.`), J('boss', t => `${t}(을)를 이겼다. 다리가 후들거렸는데 {me}도 그런 것 같았다. 비밀로 해 줬다.`), J('newpet', t => `새 친구 ${t}(이)가 왔다. 내 방석 반을 나눠 줬다. 반의반쯤.`), J('egg', t => `알이 깨어났다! 제일 먼저 나를 봤다. 그러니까 나는 오늘부터 형님이다.`), J('spirit', t => `반짝이는 정령을 찾았다. 잡으려고 하면 도망가고, 가만히 있으면 온다. 나랑 똑같다.`),
  J('snowman', t => `{me}와 눈사람을 만들었다. 밤에 추울까 봐 옆에 한참 앉아 있었는데, 생각해 보니 추운 걸 좋아하는 친구였다.`), J('full', t => `보름달이 떴다. {me} 어깨에 기대서 봤다. 달에 토끼가 있다는데 정말일까?`), J('star', t => `별똥별이 떨어졌다. 소원을 빌었다. 말하면 안 이루어진다니까 안 적는다.`), J('storm', t => `천둥이 쳤다. 무서워서가 아니라 {me}가 무서워할까 봐 옆에 붙어 잤다.`), J('fish', t => `물고기를 ${t}마리 잡았다. 한 마리는 놓아줬다고 적어 달라고 물고기가 말했다.`), J('cook', t => `저녁은 ${t}. 두 그릇 먹었다. 한 그릇은 {me} 몫이었다.`), J('furn', t => `집에 ${t}(이)가 생겼다. 내가 제일 먼저 누워 봤다.`), J('mine', t => `광산에 갔다. 캄캄해서 {me} 손을 잡았다. 잡아 준 거다. 내가.`), J('fly', t => `하늘을 오래 날았다. 섬이 손톱만 했다. 우리 집은 그래도 보였다.`), J('win', t => `오늘은 ${t}번 이겼다. 자기 전에 이불 속에서 한 번 더 이겼다.`), J('none', t => `아무 일도 없었다. 풀밭에 누워 구름을 봤다. 이런 날이 제일 좋다.`)];
export const diary = (day, done) => { const L = DIARY.filter(d => d.k === 'none' || done[d.k]), best = L.slice(0, 3), q = L.length > 1 ? pickBy(best.filter(d => d.k !== 'none'), hash(day, 5)) : L[0]; return q.f(done[q.k] ?? ''); };
// ---------- 펫 탐험대 ---------- 집에 있는 펫을 최대 3마리까지 보낸다. 게임을 꺼도 진짜 시간으로 흐른다. 실패는 없고, 늦게 와도 잃는 것이 없다
export const TRIP = [
  { id: 't1', n: '들판 산책', land: 0, min: 10, lv: 1, el: 'leaf', get: { berry: [3, 6], mush: [2, 4], honey: [0, 2] }, exp: 30 }, { id: 't2', n: '고원 순찰', land: 1, min: 30, lv: 8, el: 'earth', get: { stone: [6, 10], iron: [2, 4], horn: [1, 3] }, exp: 90 }, { id: 't3', n: '벚꽃 소풍', land: 2, min: 60, lv: 14, el: 'light', get: { silk: [3, 6], emerald: [2, 4], honey: [2, 4] }, exp: 180 }, { id: 't4', n: '협곡 탐사', land: 3, min: 120, lv: 20, el: 'fire', get: { gold: [2, 4], bone: [3, 6], core: [0, 1] }, exp: 340 }, { id: 't5', n: '눈 봉우리 원정', land: 4, min: 240, lv: 28, el: 'ice', get: { dia: [1, 3], core: [1, 2], gold: [2, 4] }, exp: 640 }, { id: 't6', n: '별빛 야영', land: 0, min: 480, lv: 34, el: 'star', get: { dia: [2, 4], core: [2, 3], silk: [6, 10] }, exp: 1100, star: 1 }];
// 보낸 펫의 힘을 모아 0.7~1.6배. 어울리는 속성이 있으면 20% 더
export const tripMul = (t, list, el) => Math.min(1.6, 0.7 + list.reduce((a, p) => a + Math.min(1.4, p.l / t.lv) * 0.2, 0) + (list.some(p => el(p.i) === t.el) ? 0.2 : 0)), tripGet = (t, mul, rnd = Math.random) => Object.fromEntries(Object.entries(t.get).map(([k, [a, b]]) => [k, Math.round((a + rnd() * (b - a)) * mul)]).filter(x => x[1] > 0));
// 저장 고치기: 없는 펫, 없는 곳, 겹친 펫은 뺀다
export function fixTrip(s) { const seen = new Set(); s.trip = (Array.isArray(s.trip) ? s.trip : []).filter(t => t && TRIP.some(q => q.id === t.id) && Number.isFinite(t.at) && Array.isArray(t.pets) && (t.pets = t.pets.filter(i => s.pets[i] && i !== s.out && !seen.has(i) && seen.add(i))).length).slice(0, 2); }
export const TALE = ['{a}(이)가 길을 잃었지만 {b}(이)가 냄새로 찾아냈다.', '커다란 나비를 쫓다가 재료 더미를 발견했다.', '비를 피한 동굴에서 반짝이는 것을 주웠다.', '{a}(은)는 자꾸 앞장서고 {b}(은)는 자꾸 뒤를 봤다.', '낮잠을 잤다. 아주 오래. 그래도 할 일은 했다.', '처음 보는 새에게 길을 물었다. 새도 몰랐다.', '{a}(이)가 넘어졌다가 벌떡 일어나 아무 일 없는 척했다.', '돌아오는 길에 다 같이 노래를 불렀다.'];
// ---------- 반짝이 펫 ---------- 색이 다른 드문 모습. 힘은 같고 도감에 별 도장이 따로 찍힌다. 돈으로 살 수 없다
export const SHINY = { rate: 1 / 24, sure: 30 }; // 알과 야생에서 1/24. 30번 안 나오면 다음은 반드시
export const isShiny = (S, rnd = Math.random) => { const n = S.dry = (S.dry || 0) + 1; if (n >= SHINY.sure || rnd() < SHINY.rate) { S.dry = 0; return true; } return false; };
// ---------- 오늘의 섬 ---------- 하루에 셋. 다 못 해도 사라지는 보상은 없다(끝낸 것만 받는다)
const T3 = [{ id: 'win', n: '몬스터 {q}마리 이기기', q: [5, 8, 12] }, { id: 'fish', n: '물고기 {q}마리 잡기', q: [2, 3, 4] }, { id: 'ore', n: '광석 {q}개 캐기', q: [4, 6, 10] }, { id: 'care', n: '펫 돌보기 {q}번', q: [2, 3, 4] }, { id: 'cook', n: '요리 {q}번 하기', q: [1, 2, 3] }, { id: 'glide', n: '활공으로 {q}m 가기', q: [150, 300, 500] }, { id: 'ride', n: '펫을 타고 {q}m 달리기', q: [400, 800, 1500] }, { id: 'help', n: '마을 부탁 {q}번 들어주기', q: [1, 1, 2] }, { id: 'photo', n: '펫 사진 {q}장 찍기', q: [1, 1, 1] }, { id: 'tossKill', n: '던져서 몬스터 {q}마리 이기기', q: [1, 2, 3] }, { id: 'be', n: '펫이 되어 {q}m 다니기', q: [300, 300, 300] }];
const SNOWY = { id: 'snowman', n: '눈사람 {q}개 만들기', q: [1, 1, 1] }; // 눈 오는 날에는 늘 첫째로 나온다. 다른 날에는 나오지 않는다
export function today(day, lv = 1, can = {}) { const L = T3.filter(t => can[t.id] !== false), out = [], k = lv < 10 ? 0 : lv < 22 ? 1 : 2; if (can.snowman && snowDay(day)) out.push({ id: SNOWY.id, q: 1, n: SNOWY.n.replace('{q}', 1) }); for (let i = 0; out.length < 3 && i < 40; i++) { const t = pickBy(L, hash(day, 100 + i)); if (!out.some(o => o.id === t.id)) out.push({ id: t.id, q: t.q[k], n: t.n.replace('{q}', t.q[k]) }); } return out; }
export const TODAY_GIFT = { each: { money: 15, exp: 0.12 }, all: { money: 40, petgearBox: 1 } }; // exp 는 다음 레벨까지의 비율
// 이/가, 을/를, 과/와처럼 앞 글자에 맞춰 고르기
export const josa = s => s.replace(/([가-힣0-9])\((이|을|은|과)\)(가|를|는|와)/g, (_, c, a, b) => c + ((c < ':' ? '013678'.includes(c) : (c.charCodeAt(0) - 44032) % 28) ? a : b)), fill = (s, v) => josa(s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''));
