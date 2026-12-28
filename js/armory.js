// 무기의 표와 규칙(화면 없음): 종류 다섯 x 재질 열 + 우두머리의 이름난 무기 여섯 = 56. 생김새는 arms.js, 하는 일은 job.js 와 hands.js, 화면은 smithy.js
//  무기 하나를 가리키는 이름: '종류.재질'(예: 'sword.4') 또는 '#번호'(이름난 무기). S.arms 종류마다 가진 재질, S.named 이름난 무기마다 벼린 재질, S.hand [앞, 뒤], S.recipe 얻은 제작법, S.wants 찜한 무기
export const KIND = { sword: { n: '검' }, archer: { n: '활' }, rogue: { n: '쌍단검' }, mage: { n: '지팡이' }, tamer: { n: '봉' } }, KINDS = Object.keys(KIND);
// 첫 무기를 얻는 곳과 세상에서 쓰는 법
Object.assign(KIND.sword, { from: '처음부터 들고 있습니다', use: '날아오는 것을 때맞춰 베면 되돌려 보낸다' }); Object.assign(KIND.archer, { from: '사범 아라의 과녁 다섯', use: '높은 나무의 열매와 벌집, 먼 과녁을 맞힌다' }); Object.assign(KIND.rogue, { from: '보리네 상점(40만원)', use: '천천히 걸으면 몬스터와 동물이 늦게 알아챈다' }); Object.assign(KIND.mage, { from: '촌장 루비의 정령 셋 찾기', use: '구슬이 펫의 속성을 띤다' }); Object.assign(KIND.tamer, { from: '목수 하나의 부탁', use: '달리다 점프하면 더 높이 뛴다' });
// 재질. r 은 제작법이 있어야 만드는 것(얻는 곳을 적는다). 재료 star 는 별조각(S.star)
export const MAT = [
  { id: 'wood', n: '나무', dmg: 8, c: '#c89a62', from: '처음 얻는 무기', fx: '숲 냄새', d: '펫이 좋아해 친밀도가 5% 더 오른다' },
  { id: 'stone', n: '돌', dmg: 11, c: '#a9b0b6', cost: 10, need: { stone: 8, wood: 4 }, fx: '묵직함', d: '마지막 공격에 적이 오래 비틀거린다' },
  { id: 'emerald', n: '에메랄드', dmg: 15, c: '#2fc48a', cost: 30, need: { emerald: 4, wood: 8 }, fx: '초록 행운', d: '줍는 돈이 10% 많다' },
  { id: 'silver', n: '은', dmg: 20, c: '#dfe8fa', cost: 60, need: { silver: 6 }, r: '보리네 상점에서 제작법 사기', fx: '달빛', d: '밤의 몬스터와 해골에게 1.3배' },
  { id: 'steel', n: '강철', dmg: 25, c: '#8fb0d8', cost: 90, need: { iron: 6, horn: 6 }, fx: '푸른 바람', d: '마지막 공격에 둘레 피해 20%' },
  { id: 'bone', n: '뼈', dmg: 32, c: '#efe4c6', cost: 150, need: { bone: 14, silk: 6 }, r: '밤에 해골 15마리 이기기', fx: '뼈의 기운', d: '이길 때 가끔 하트 반 칸이 찬다' },
  { id: 'fire', n: '불꽃', dmg: 40, c: '#ff8a3a', cost: 220, need: { gold: 6, silk: 8 }, fx: '불길', d: '맞은 적이 3초 동안 불에 탄다' },
  { id: 'dia', n: '다이아', dmg: 50, c: '#bfe8ff', cost: 350, need: { dia: 8, gold: 4 }, r: '광산에서 다이아를 처음 캐기', fx: '번쩍임', d: '크게 맞는 공격이 10% 늘어난다' },
  { id: 'dragon', n: '드래곤', dmg: 62, c: '#8a6aff', cost: 500, need: { dia: 6, bone: 10, core: 3 }, fx: '용의 숨결', d: '가끔 용의 숨결이 앞으로 뿜어진다' },
  { id: 'star', n: '별빛', dmg: 76, c: '#ffd75a', cost: 900, need: { star: 3, dia: 6, bloom: 1 }, r: '별똥별 밤, 하늘 고래의 등', fx: '별의 칼끝', d: '공격할 때 가끔 별이 떨어진다' },
  // 바다 건너의 재질. 번호는 저장에 쓰이므로 끝에만 더한다. 세기는 번호가 아니라 dmg 로 견준다(ORD)
  { id: 'coral', n: '산호', dmg: 28, c: '#ff8f86', cost: 120, need: { coral: 8, iron: 4 }, r: '불씨섬에서 산호를 처음 줍기', far: 'emb', fx: '물보라', d: '물가와 비 오는 날 15% 세지고, 맞은 자리에 물방울이 튄다' },
  { id: 'obsid', n: '흑요석', dmg: 56, c: '#6a4fb0', cost: 420, need: { obsid: 10, gold: 6 }, r: '검은 바위 벌에서 흑요석을 처음 캐기', far: 'emb', fx: '금 가기', d: '마지막 공격에 적의 몸에 금이 가 3초 동안 20% 더 아프다' }];
export const ORD = MAT.map((_, m) => m).sort((a, b) => MAT[a].dmg - MAT[b].dmg), strong = l => l.reduce((a, m) => MAT[m].dmg > MAT[a].dmg ? m : a, 0), step = m => m < 10 ? m : [4, 7][m - 10]; // 센 차례 / 가장 센 것 / 처음 열 재질로 치면 몇 번째 세기인가
export const shown = (S, m) => !MAT[m].far || !!S.sea?.been?.[MAT[m].far] || made(S, m); // 그 섬에 다녀온 뒤에만 보인다
export const NAMED = [
  { k: 'tamer', n: '도깨비 방망이', m: 2, c: '#a86ae8', at: '대왕 도깨비', d: '때릴 때 가끔 동전이 쏟아진다' }, { k: 'archer', n: '여왕벌의 활', m: 3, c: '#ffc62e', at: '여왕벌', d: '화살이 작은 벌 셋으로 나뉘어 따라간다' }, { k: 'mage', n: '꽃버섯 지팡이', m: 4, c: '#ff8ab4', at: '꽃버섯 대왕', d: '터진 자리에 버섯이 돋아 적을 잠재운다' },
  { k: 'sword', n: '장군의 대검', m: 5, c: '#e6dfcc', at: '해골 장군', d: '마지막 베기에 뼈 병사가 함께 싸운다' }, { k: 'rogue', n: '서리 발톱', m: 6, c: '#8fd0ff', at: '서리 예티왕', d: '다섯 번 맞히면 적이 언다' }, { k: 'sword', n: '새벽의 검', m: 8, c: '#ffe27a', at: '마지막 싸움', d: '밤에 휘두르면 빛의 칼날이 날아간다' },
  { k: 'tamer', n: '화산왕의 망치', m: 7, c: '#ff7a2a', at: '화산왕 부글', far: 1, d: '마지막 내려치기에 땅이 갈라지며 불길이 솟는다' }];
export const beat = (S, i) => i < 6 ? S.boss.includes(i) : !!S.sea?.e?.bg; // 바다의 우두머리는 S.boss 에 넣지 않는다
export const OLD = [0, 2, 4, 6, 8], oldOf = m => m < 10 ? Math.floor(m / 2) : [2, 4][m - 10], total = S => MAT.filter((_, m) => shown(S, m)).length * 5 + 6 + (S.sea?.been?.emb || S.named?.[6] !== undefined ? 1 : 0); // 예전 다섯 단계와 재질의 짝
export const NIGHTS = 15, KNIFE = 40, SILVER_DAY = 3, SILVER_COST = 15, RECIPE = { silver: 45 }; // 해골 수, 쌍단검 값, 하루에 파는 은, 은 값, 은 제작법 값
// ---------- 가리키기 ----------
export const ref = (k, m) => k + '.' + m, parse = r => { if (!r) return null; if (r[0] === '#') { const i = +r.slice(1), q = NAMED[i]; return q ? { r, named: i, k: q.k, m: q.m } : null; } const [k, m] = r.split('.'); return KIND[k] && MAT[m] ? { r, k, m: +m } : null; };
export const owns = (S, r) => { const p = parse(r); return !!p && (p.named !== undefined ? S.named?.[p.named] !== undefined : !!S.arms?.[p.k]?.includes(p.m)); };
export const best = S => strong(Object.values(S.arms || {}).flat()), all = S => [...KINDS.flatMap(k => [...(S.arms?.[k] || [])].sort((a, b) => MAT[a].dmg - MAT[b].dmg).map(m => ref(k, m))), ...NAMED.map((_, i) => '#' + i).filter(r => owns(S, r))], count = S => all(S).length;
export const BOR = { r: '' }; // 잠깐 빌려 든 무기(과녁 다섯). 저장하지 않는다
export const cur = S => parse(BOR.r) || parse(S.hand?.[0]) || parse('sword.0'), kindOf = S => cur(S).k;
// 쓰는 힘의 재질 번호. 이름난 무기는 벼린 만큼
export const power = (S, r) => { const p = parse(r); return p.named !== undefined ? S.named?.[p.named] ?? p.m : p.m; }, more = (S, r) => { const p = parse(r); return p.named !== undefined ? Math.max(0, step(power(S, r)) - p.m) : 0; }, armOf = (S, r = cur(S).r) => { const p = parse(r); return [p.k, p.m, p.named, more(S, r)]; }, dmg = (S, r = cur(S).r) => MAT[power(S, r)].dmg;
export const nameOf = r => { const p = parse(r); return !p ? '' : p.named !== undefined ? NAMED[p.named].n : MAT[p.m].n + ' ' + KIND[p.k].n; }, colorOf = r => { const p = parse(r); return p.named !== undefined ? NAMED[p.named].c : MAT[p.m].c; }, sayOf = r => { const p = parse(r); return p.named !== undefined ? NAMED[p.named].d : `${MAT[p.m].fx}: ${MAT[p.m].d}`; };
// ---------- 만들기 ---------- 한 번 만들어 본 재질은 다른 종류를 만들 때 반값
export const made = (S, m) => Object.values(S.arms || {}).some(l => l.includes(m)), knows = (S, m) => !MAT[m].r || S.recipe?.includes(m) || made(S, m);
const half = n => Object.fromEntries(Object.entries(n || {}).map(([k, v]) => [k, Math.ceil(v / 2)]));
export const price = (S, r) => { const p = parse(r); if (p.named !== undefined) { const t = strong([p.m, best(S)]), q = MAT[t]; return { cost: Math.ceil(q.cost / 2), need: half(q.need), to: t }; } const q = MAT[p.m], h = made(S, p.m); return { cost: h ? Math.ceil(q.cost / 2) : q.cost, need: h ? half(q.need) : { ...q.need }, half: h }; };
// 왜 못 만드는지. 빈 글이면 만들 수 있다(재료와 돈은 따로 본다)
export const lock = (S, r) => { const p = parse(r); if (p.named !== undefined) return beat(S, p.named) ? '' : `${NAMED[p.named].at}${jong(NAMED[p.named].at) ? '을' : '를'} 이기면 얻습니다`; if (!S.arms?.[p.k]?.length) return `${KIND[p.k].n}${jong(KIND[p.k].n) ? '은' : '는'} 먼저 하나 얻어야 합니다: ${KIND[p.k].from}`; if (p.m === 0) return KIND[p.k].from; return knows(S, p.m) ? '' : `제작법이 필요합니다: ${MAT[p.m].r}`; };
const jong = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c % 28 > 0; };
// 더하기. 두 번째 무기는 저절로 뒤에 들어간다. 돌려주는 값: 새것이면 1
export function add(S, r) { const p = parse(r); if (!p || owns(S, r)) return 0; if (p.named !== undefined) (S.named ||= {})[p.named] = p.m; else ((S.arms ||= {})[p.k] ||= []).push(p.m); if (!S.hand[1] && S.hand[0] !== r) S.hand[1] = r; sync(S); return 1; }
export const sync = S => { S.sword = Math.max(S.sword || 0, oldOf(best(S))); }; // 예전 판과 도끼, 곡괭이가 읽는 예전 단계
export const forge = (S, i) => { S.named[i] = strong([S.named[i], best(S)]); };
export const swap = S => { if (!owns(S, S.hand[1])) return 0; S.hand = [S.hand[1], S.hand[0]]; return 1; };
// 앞(0)이나 뒤(1)에 놓기. 이미 반대쪽에 있으면 자리를 바꾼다
export const put = (S, i, r) => { if (!owns(S, r)) return 0; if (S.hand[1 - i] === r) S.hand = [S.hand[1], S.hand[0]]; else S.hand[i] = r; return 1; };
export const kept = S => NAMED.map((_, i) => i).filter(i => beat(S, i) && S.named?.[i] === undefined); // 대장간에 맡겨진 것
export const sets = S => ORD.filter(m => KINDS.every(k => S.arms?.[k]?.includes(m))); // 다섯 종류를 모두 모은 재질: 그 재질의 옷 색을 얻는다
export const TITLE = [[20, '무기 수집가'], [35, '무기 박사'], [56, '전설의 대장장이']], title = S => TITLE.filter(q => count(S) >= q[0]).at(-1);
// ---------- 찜한 무기 ---------- 모자란 것 하나
export const want = S => S.wants && !owns(S, S.wants) && parse(S.wants) ? S.wants : '';
// ---------- 예전 저장 ---------- 만든 단계까지 모두 갖고 시작한다. 직업을 바꾸며 낸 돈은 한 번만 돌려준다
export function fix(S) {
  const j = KIND[S.hero.job] ? S.hero.job : 'sword'; S.sword = Math.min(4, Math.max(0, S.sword | 0));
  if (!S.arms) { S.arms = { [j]: OLD.slice(0, S.sword + 1) }; if (j !== 'sword') S.arms.sword = [0]; S.hand = [ref(j, OLD[S.sword]), j === 'sword' ? '' : 'sword.0']; S.cut0 = 1; }
  S.named ||= {}; S.recipe ||= []; S.wants ||= ''; for (const k in S.arms) if (!KIND[k]) delete S.arms[k]; else S.arms[k] = [...new Set(S.arms[k])].filter(m => MAT[m]);
  if (!Object.values(S.arms).flat().length) S.arms.sword = [0]; const h = parse(S.hand?.[0])?.k || Object.keys(S.arms)[0]; if (S.sword > oldOf(best(S))) S.arms[h] = [...new Set([...(S.arms[h] || []), ...OLD.slice(0, S.sword + 1)])]; // 예전 판에서 더 만든 것
  S.hand = [0, 1].map(i => owns(S, S.hand?.[i]) ? S.hand[i] : ''); if (!S.hand[0]) S.hand[0] = S.hand[1] || all(S).at(-1); if (S.hand[0] === S.hand[1]) S.hand[1] = '';
  const paid = Math.max(0, (S.cnt.job || 0) - 1) - (S.cnt.jobBack || 0); if (paid > 0) { S.money += paid * 100; S.cnt.jobBack = (S.cnt.jobBack || 0) + paid; } sync(S); return S;
}
