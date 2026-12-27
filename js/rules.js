// 게임의 모든 숫자와 규칙. 화면과 관계없는 순수 계산만 둔다. 돈 단위는 만원
export const TIERS = [{ name: '돌', color: '#9aa0a6' }, { name: '에메랄드', color: '#2fc48a' }, { name: '철', color: '#c3ccd6' }, { name: '금', color: '#ffc93a' }, { name: '다이아몬드', color: '#8fe6ff' }];
// 펫: lv 필요한 레벨, mem 필요한 용의 기억 수, ride 탈 때 속도, cd 필살기 대기
export const FORMS = [
  { id: 'mouse', name: '생쥐', lv: 1, mem: 0, atk: 1, skill: '냄새 맡기', field: '땅속 보물을 찾아 파낸다', act: '깨물기', cd: 5, like: 'berry' },
  { id: 'cat', name: '고양이', lv: 3, mem: 0, atk: 1.3, skill: '사뿐한 발', field: '절벽을 더 빨리 오르고, 떨어져도 다치지 않는다', act: '덮치기', cd: 5, like: 'fish' },
  { id: 'dog', name: '강아지', lv: 6, mem: 0, atk: 1.6, skill: '물어 오기', field: '숨은 보물 방향을 알려 주고, 재료를 두 배로 물어 온다', act: '몸통 박치기', cd: 5, like: 'meat' },
  { id: 'wolf', name: '늑대', lv: 9, mem: 1, atk: 2.2, skill: '등에 타기', field: '등에 타고 바람처럼 달린다', act: '질주 물기', cd: 5.5, like: 'meat', ride: 13 },
  { id: 'bear', name: '곰', lv: 13, mem: 1, atk: 3, skill: '바위 부수기', field: '금 간 바위를 부수고 그 안의 보물을 얻는다', act: '땅 울리기', cd: 6.5, like: 'honey', ride: 11.5 },
  { id: 'lion', name: '사자', lv: 17, mem: 2, atk: 3.6, skill: '왕의 포효', field: '검은 가시덤불을 날려 버린다', act: '포효(모두 기절)', cd: 7, like: 'meat', ride: 13.5 },
  { id: 'tiger', name: '호랑이', lv: 22, mem: 2, atk: 4.6, skill: '절벽 달리기', field: '탄 채로 절벽을 뛰어오른다', act: '번개 할퀴기', cd: 6, like: 'fish', ride: 15.5 },
  { id: 'unicorn', name: '유니콘', lv: 27, mem: 3, atk: 5.4, skill: '물 위 달리기', field: '물 위를 달리고 공중에서 한 번 더 뛴다', act: '별빛 치유', cd: 9, like: 'berry', ride: 17 },
  { id: 'cerberus', name: '케르베로스', lv: 33, mem: 4, atk: 7, skill: '불 뿜기', field: '얼음벽을 녹인다', act: '세 갈래 불길', cd: 6, like: 'honey', ride: 16 },
  { id: 'dragon', name: '드래곤', lv: 40, mem: 5, atk: 10, skill: '하늘 날기', field: '등에 타고 하늘을 난다', act: '용의 숨결', cd: 6, like: 'honey', ride: 17, fly: 27 },
];
export const MAXLV = 60, need = l => Math.round(10 + 14 * Math.pow(l, 1.15)); // 60 뒤에는 need(60) 만큼 찰 때마다 S.ov 가 하나씩 는다
export const formOf = (lvl, mem) => { let k = 0; FORMS.forEach((f, i) => { if (lvl >= f.lv && mem >= f.mem) k = i; }); return k; };
export const petAtk = S => Math.round((5 + S.lvl * 1.5) * (1 + FORMS[S.form].atk * 0.35) * (S.stat?.atk ? 1 + S.stat.atk * 0.05 : 1));
export const SWORD = [{ dmg: 8 }, { dmg: 15, cost: 30, need: { emerald: 4, wood: 8 } }, { dmg: 25, cost: 90, need: { iron: 6, horn: 6 } }, { dmg: 40, cost: 220, need: { gold: 6, silk: 8 } }, { dmg: 62, cost: 500, need: { dia: 6, bone: 10, core: 3 } }];
export const ITEMS = {
  wood: { n: '나무', p: 1, c: '#a8703e' }, stone: { n: '돌', p: 1, c: '#9aa0a6' }, emerald: { n: '에메랄드', p: 6, c: '#2fc48a' }, iron: { n: '철', p: 12, c: '#c3ccd6' }, gold: { n: '금', p: 22, c: '#ffc93a' }, dia: { n: '다이아몬드', p: 40, c: '#8fe6ff' },
  berry: { n: '산딸기', p: 2, c: '#e8425a', food: 1, hp: 2 }, mush: { n: '버섯', p: 3, c: '#d98a4a', food: 1, hp: 1, st: 30 }, honey: { n: '꿀', p: 8, c: '#ffb52e', food: 1, hp: 2, exp: 1 }, fish: { n: '생선', p: 5, c: '#6fb4e8', food: 1, hp: 3, spd: 1 }, meat: { n: '고기', p: 5, c: '#c9584a', food: 1, hp: 4, atk: 1 },
  horn: { n: '도깨비 뿔', p: 4, c: '#e8d6a8' }, silk: { n: '거미줄', p: 6, c: '#e8ecf4' }, bone: { n: '뼛조각', p: 7, c: '#efe7d2' }, core: { n: '바위 심장', p: 25, c: '#ff8a3a' }, bomb: { n: '폭탄 열매', p: 4, c: '#5a4a8a' },
};
const DISH = { berry: '산딸기 잼', mush: '버섯 구이', honey: '달콤한 꿀차', fish: '생선구이', meat: '통고기 구이', 'berry+honey': '꿀 딸기 케이크', 'fish+mush': '버섯 생선탕', 'meat+mush': '버섯 스튜', 'honey+meat': '꿀 갈비', 'berry+meat': '산딸기 스테이크', 'fish+honey': '달콤 생선조림', 'berry+mush': '숲속 샐러드', 'berry+fish': '상큼한 회무침', 'honey+mush': '꿀 버섯볶음' };
export const DISHES = [...Object.values(DISH), '모둠 전골'];
export function cook(list) { const k = [...new Set(list)].sort(), I = list.map(x => ITEMS[x]), sum = f => I.reduce((a, x) => a + (x[f] || 0), 0), v = k.length; return { name: v > 2 ? '모둠 전골' : DISH[k.join('+')], hp: Math.round(sum('hp') * (1 + v * 0.2)), st: sum('st'), atk: sum('atk') * 40, spd: sum('spd') * 40, exp: Math.round((list.length * 5 + sum('p') * 0.9) * (1 + (v - 1) * 0.35) * (1 + sum('exp') * 0.3)), items: list }; }
export const feedExp = (S, d) => Math.round(d.exp * (1 + S.lvl * 0.07) * (d.items.includes(FORMS[S.form].like) ? 1.5 : 1));
export const HOUSE = [null, { cost: 100, need: { wood: 15 }, n: '오두막' }, { cost: 250, need: { wood: 30, stone: 20 }, n: '벽돌집' }, { cost: 500, need: { stone: 40, iron: 8 }, n: '이층집' }, { cost: 900, need: { gold: 8, wood: 40 }, n: '저택' }, { cost: 1600, need: { dia: 6, core: 4 }, n: '용의 성' }];
export const BUILD = {
  pot: { n: '요리 솥', d: '집에서 바로 요리한다', cost: 15, need: { stone: 5 }, r: 1, max: 1 }, farm: { n: '텃밭', d: '아침마다 음식 재료 3개가 열린다', cost: 25, need: { wood: 6 }, r: 1.9, max: 4 }, lamp: { n: '장승 등불', d: '밤에도 몬스터가 가까이 오지 못한다', cost: 12, need: { wood: 4 }, r: 0.5, max: 6 }, tramp: { n: '트램펄린', d: '밟으면 하늘 높이 튀어 오른다. 활공 출발대로 좋다', cost: 40, need: { silk: 4, wood: 6 }, r: 1.6, max: 3 },
  kennel: { n: '펫 쉼터', d: '게임을 쉬는 동안에도 펫 경험치가 쌓인다', cost: 60, need: { wood: 12, horn: 4 }, r: 1.6, max: 1 }, bed: { n: '꽃밭', d: '마당을 화사하게', cost: 5, need: { wood: 1 }, r: 1, max: 12 }, fence: { n: '울타리', d: '마당의 경계', cost: 2, need: { wood: 1 }, r: 1, max: 30 }, bench: { n: '의자', d: '앉아서 쉰다', cost: 6, need: { wood: 3 }, r: 0.9, max: 6 }, flag: { n: '깃발', d: '멀리서도 우리 집이 보인다', cost: 10, need: { wood: 2, silk: 1 }, r: 0.4, max: 4 }, shell: { n: '이끼 거북 바위', d: '숲 거북이 준 씨앗을 심는다. 등에 꽃과 작은 나무가 자란다', cost: 0, need: {}, r: 1.5, max: 1, seed: 1 }, statue: { n: '황금 펫 동상', d: '지금 펫의 모습을 영원히 남긴다', cost: 200, need: { gold: 4 }, r: 1.6, max: 3 },
};
// 몬스터: 레벨에 따라 세진다
export const FOE = { goblin: { n: '꼬마 도깨비', hp: 1, d: 1, sp: 4.4, exp: 1, drop: ['horn', 'berry', 'meat'], reach: 1.7 }, zombie: { n: '이끼 좀비', hp: 1.3, d: 1, sp: 3, exp: 1.1, drop: ['mush', 'bone', 'berry'], reach: 1.5 }, spider: { n: '숲 거미', hp: 0.9, d: 1, sp: 5.6, exp: 1.1, drop: ['silk', 'silk', 'honey'], reach: 1.8 }, bone: { n: '해골 병사', hp: 1.2, d: 1.5, sp: 4.8, exp: 1.3, drop: ['bone', 'iron', 'bomb'], reach: 1.9 }, giant: { n: '바위 거인', hp: 3.6, d: 2, sp: 2.6, exp: 3.4, drop: ['core', 'stone', 'gold'], reach: 3.1 }, dark: { n: '밤을 삼킨 용', hp: 3.6, d: 2, sp: 4.4, exp: 3.4, drop: ['dia', 'gold', 'core'], reach: 3.6 } };
export const foeHp = (k, lv) => Math.round((16 + lv * 6.5 + lv * lv * 0.22) * FOE[k].hp), foeDmg = (k, lv) => Math.max(1, Math.round((1 + lv / 9) * FOE[k].d)), foeExp = (k, lv) => Math.round((7 + lv * 2.6) * FOE[k].exp);
export const BOSS = [
  { n: '대왕 도깨비', k: 'goblin', c: '#7a3fc0', sc: 2.3, lv: 5, hp: 800, exp: 130, money: 120, mem: '들판의 기억', say: '바람을 닮은 달리기를 떠올렸다' }, { n: '여왕벌', k: 'spider', c: '#7a1f3a', sc: 1.9, lv: 11, hp: 1900, exp: 330, money: 250, mem: '고원의 기억', say: '왕의 목소리를 떠올렸다' },
  { n: '꽃버섯 대왕', k: 'giant', c: '#b88aa0', moss: '#f29ab2', sc: 3.4, lv: 17, hp: 3600, exp: 700, money: 450, mem: '벚꽃의 기억', say: '하늘을 딛는 발굽을 떠올렸다' }, { n: '해골 장군', k: 'bone', c: '#ffcf8a', sc: 2.3, lv: 23, hp: 6000, exp: 1200, money: 700, mem: '협곡의 기억', say: '뜨거운 불길을 떠올렸다' },
  { n: '서리 예티왕', k: 'giant', c: '#8fc0ea', moss: '#ffffff', sc: 4, lv: 30, hp: 9000, exp: 2200, money: 1000, mem: '눈꽃의 기억', say: '하늘을 나는 법을 떠올렸다' }, { n: '밤을 삼킨 용', k: 'dark', sc: 2.7, lv: 40, hp: 24000, exp: 6000, money: 5000, mem: '용의 여의주', say: '섬에 아침이 돌아왔다' },
];
export const QUESTS = [
  { t: '전망 바위에 오르기', d: '절벽에 대고 앞으로 밀면 기어오릅니다. 초록 고리가 스태미나입니다.', at: 'look' }, { t: '낡은 상자 열기', d: '상자 앞에 서면 나타나는 노란 버튼을 누르세요.', at: 'c0' }, { t: '달빛 마을로 날아가기', d: '절벽에서 뛰어내린 뒤, 공중에서 점프를 한 번 더 누르면 활공합니다.', at: 'village' }, { t: '촌장과 이야기하기', d: '머리 위에 노란 표시가 있는 사람이 촌장입니다.', at: 'npc0' },
  { t: '산딸기와 버섯 3개 모으기', d: '마을 둘레 풀밭에서 반짝이는 것을 찾아보세요.', n: S => [Math.min(3, S.cnt.herb || 0), 3] }, { t: '요리해서 펫에게 먹이기', d: '마을 솥에서 재료를 섞어 보세요. 펫이 좋아하는 재료면 경험치가 1.5배입니다.', at: 'pot', n: S => [Math.min(1, S.cnt.feed || 0), 1] },
  { t: '몬스터 진지 물리치기', d: '연속으로 누르면 3연속 베기, 맞기 직전에 구르면 시간이 느려집니다.', at: 'camp0' }, { t: '아기 고양이 만나기', d: '몬스터, 요리, 정령, 보물이 모두 경험치가 됩니다. 지금 펫이 어른이 되고 한 레벨 더 지내면 새 모습이 아기로 찾아옵니다.', n: S => [S.top > 0 || S.later === 1 ? 1 : 0, 1] }, { t: '바람탑 한 곳 오르기', d: '우뚝 선 바위기둥 꼭대기의 종을 울리면 지도가 밝혀지고 빠른 이동이 열립니다.', at: 't0', n: S => [Math.min(1, S.towers.length), 1] },
  { t: '에메랄드 검 만들기', d: '에메랄드는 마을 남쪽 달빛 광산 안에 있습니다. 에메랄드 4개, 나무 8개, 30만원을 대장장이에게 가져가세요.', at: 'npc1', n: S => [Math.min(1, S.sword), 1] }, { t: '내 집 짓기', d: '나무 15개와 100만원을 모아 집터 팻말 앞에서 집 짓기를 누르세요.', at: 'npc2', n: S => [S.base ? 1 : 0, 1] },
  { t: '대왕 도깨비 물리치기', d: '들판 남동쪽 소굴. 이기면 용의 기억을 얻고, 아기 늑대를 만날 수 있습니다.', at: 'b0', n: S => [S.boss.includes(0) ? 1 : 0, 1] }, { t: '아기 늑대를 키워 등에 타기', d: '아기 늑대를 만나 소년으로 키우면 태워 줍니다. 펫 버튼으로 올라타세요.', n: S => [Math.min(300, Math.round(S.cnt.ride || 0)), 300], u: 'm' }, { t: '여왕벌 물리치기', d: '서쪽 황금 고원의 둥지', at: 'b1', n: S => [S.boss.includes(1) ? 1 : 0, 1] },
  { t: '꽃버섯 대왕 물리치기', d: '동쪽 벚꽃 언덕의 뜰', at: 'b2', n: S => [S.boss.includes(2) ? 1 : 0, 1] }, { t: '해골 장군 물리치기', d: '북서쪽 단풍 협곡의 요새', at: 'b3', n: S => [S.boss.includes(3) ? 1 : 0, 1] }, { t: '서리 예티왕 물리치기', d: '북쪽 끝 눈 덮인 빙판', at: 'b4', n: S => [S.boss.includes(4) ? 1 : 0, 1] }, { t: '운명의 용 만나기', d: '레벨 40과 용의 기억 5개. 아기 용이 자라 하늘을 덮을 만큼 커집니다.', n: S => [Math.min(40, S.lvl), 40], u: '레벨' }, { t: '밤을 삼킨 용과 싸우기', d: '섬 한가운데 용의 봉우리 꼭대기', at: 'peak', n: S => [S.boss.includes(5) ? 1 : 0, 1] },
  { t: '섬의 모든 비밀 찾기', d: '정령, 보물, 훈련 코스 금메달이 남아 있습니다.', n: S => [S.spirits.length, 40] },
];
export function newGame(hero, nick) { return { v: 3, made: 1, nick, hero: { job: 'sword', ...hero }, gear: { look: 0, hat: '', back: '', have: [] }, lvl: 1, exp: 0, form: 0, top: 0, fs: { 0: 1 }, fg: [], gv: 1, ov: 0, tr: {}, h0: 0, pets: [], out: -1, eggs: [], carry: -1, star: 0, rb: [0, 0], rich: 20, tame: {}, pg: {}, wear0: {}, money: 20, hp: 10, maxHp: 10, maxSt: 100, sword: 0, glider: 0, inv: { berry: 2, wood: 0 }, dish: [], known: [], towers: [], boss: [], chests: [], spirits: [], gems: 0, camps: {}, race: {}, base: null, build: [], deed: 0, quest: 0, clock: 70, day: 1, cnt: {}, stat: { atk: 0 }, pos: null, story: [], dia: [], tod: null, trip: [], tripN: [0, 0], dry: 0, shine: {}, cup: {}, played: 0, set: { q: 'auto', sfx: 0.7, bgm: 0.4, cam: 1 }, seen: {}, rod: 0, fd: {}, big: { w: 0, t: 0, up: 0, d: 0, k: 0, g: 0 }, t: Date.now() }; }
export const has = (S, n) => Object.entries(n || {}).every(([k, v]) => (S.inv[k] || 0) >= v), pay = (S, n) => { for (const k in n || {}) S.inv[k] -= n[k]; }, give = (S, k, n = 1) => { S.inv[k] = (S.inv[k] || 0) + n; };
export function addExp(S, n) { const a = S.lvl; S.exp += n; while (S.lvl < MAXLV && S.exp >= need(S.lvl)) { S.exp -= need(S.lvl); S.lvl++; } if (S.lvl >= MAXLV) while (S.exp >= need(MAXLV)) { S.exp -= need(MAXLV); S.ov = Math.min(38, (S.ov || 0) + 1); } return S.lvl - a; }
export const nextForm = S => { const k = formOf(S.lvl, S.boss.length); return FORMS[k + 1] ? { ...FORMS[k + 1], i: k + 1 } : null; };
export const isNight = S => S.clock >= 300 && S.clock < 470;
// 쉬는 동안 쌓인 경험치(최대 8시간)
export const restExp = (S, now, up = 0) => { if (!S.build.some(b => b.k === 'kennel')) return 0; const h = Math.min(8, Math.max(0, (now - S.t) / 36e5)); return h < 0.05 ? 0 : Math.round(h * need(S.lvl) * 0.12 * (1 + up)); };
export const won = n => { n = Math.round(n); return n >= 10000 ? `${Math.floor(n / 10000)}억${n % 10000 ? ' ' + (n % 10000).toLocaleString() + '만' : ''}원` : n.toLocaleString() + '만원'; };
// 재료를 얻는 곳
export const FROM = { wood: '나무 베기', stone: '모든 광산 안', emerald: '달빛 광산 안(마을 남쪽 절벽)', iron: '고원 광산 안, 벚꽃 광산 안', gold: '벚꽃 광산 안, 협곡 광산 안', dia: '눈꽃 광산 안, 협곡 광산 안', horn: '들판의 꼬마 오크, 고원의 개구리', silk: '고원의 선인장과 왕벌, 벚꽃의 보라 새', bone: '해골 몬스터, 들판의 버섯돌이', core: '몸집이 큰 대장 몬스터', bomb: '들판의 보라색 열매', fish: '물가에서 살금살금 다가가 잡기', meat: '들판의 몬스터가 떨어뜨림' };
export const lack = (S, cost, need) => [...Object.entries(need || {}).filter(([k, v]) => (S.inv[k] || 0) < v).map(([k, v]) => `${ITEMS[k].n} ${v - (S.inv[k] || 0)}개(${FROM[k] || '섬 곳곳'})`), ...(S.money < (cost || 0) ? [`돈 ${won(cost - S.money)}(상인에게 재료 팔기, 몬스터 진지)`] : [])].join(', ');
