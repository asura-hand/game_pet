// 알: 어떻게 얻고, 집에서 어떻게 깨우는지. 화면과 관계없는 숫자와 글만 둔다. 생김새는 eggart.js
//  알 하나: { k: 종류, i: 안에 든 펫 id(얻을 때 정해진다), w: 온기, c: 1 이면 깨어날 조건을 이룸, d: 얻은 날, s: 1 이면 반짝이 }
import { PETS, PET, LINES, DRAKE } from './petbook.js'; import { starNight, isFull, weather, SHINY } from './life.js';
const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// ---------- 별조각 ---------- 닷새에 한 번 별똥별 밤. 네 곳에 하나씩 떨어져 다음 날 해가 질 때까지 남는다. 다섯을 모으면 별의 알이 된다
export const SHARDS = 5, FALLS = 4;
export const fallDay = (day, clock) => starNight(day) && clock >= 300 ? day : starNight(day - 1) && clock < 300 ? day - 1 : 0; // 지금 줍는 별똥별 밤의 날짜. 0 이면 없음
export const fallAt = [306, 326, 350, 378]; // 하나씩 차례로 떨어진다(하늘을 보면 방향을 안다)
export const falling = (day, clock) => { const d = fallDay(day, clock); return !d ? [] : [0, 1, 2, 3].filter(i => d < day || clock >= fallAt[i]); };
// 떨어질 자리: 앞의 둘은 들판, 셋째는 가 본 지역, 넷째는 아무 데나. L 은 land.js 의 함수들, ok(x, z) 는 마을과 집을 피하는 검사
function fallSpot(day, i, L, reach = [0], ok = () => true) { const land = i < 2 ? 0 : i === 2 ? reach[Math.floor(hash(day, 77) * reach.length)] : -1; for (let k = 0; k < 4000; k++) { const a = hash(day * 8 + i, k * 2 + 1) * Math.PI * 2, r = Math.sqrt(hash(day * 8 + i, k * 2 + 2)) * 195, x = Math.cos(a) * r, z = Math.sin(a) * r; if ((land < 0 || L.biomeAt(x, z)[0] === land) && L.heightAt(x, z) > L.waterAt(x, z) + 1.2 && L.slopeAt(x, z)[2] < 0.45 && ok(x, z)) return { x, z, y: L.heightAt(x, z), i }; } return null; }
export function fallSpots(day, L, reach = [0], ok = () => true) { const o = []; for (let i = 0; i < FALLS; i++) { const s = fallSpot(day, i, L, reach, (x, z) => ok(x, z) && o.every(q => Math.hypot(q.x - x, q.z - z) > 48)); if (s) o.push(s); } return o; } // 서로 48m 넘게 떨어진 네 곳
export function takeShard(S, day, i) { if (S.sg?.[0] !== day) S.sg = [day, []]; if (S.sg[1].includes(i)) return false; S.sg[1].push(i); S.star = (S.star || 0) + 1; return true; } // 모은 조각은 사라지지 않는다
// ---------- 무엇이 나올까 ---------- 이미 있는 펫과 품고 있는 알은 빼므로 같은 것이 또 나오지 않는다
export const line = id => PET[id].line === 'myth' ? id : PET[id].line, mine = S => new Set([...(S.pets || []).map(p => line(p.i)), ...(S.eggs || []).map(e => line(e.i))]);
export const legends = S => PETS.filter(p => p.line === 'myth' && p.id !== 'gold' && p.id !== 'starray' && !mine(S).has(p.id)).map(p => p.id); // 황룡은 네 신수의 인정으로만, 별가오리는 불씨섬의 호수에서만
export const commons = S => Object.keys(LINES).filter(l => l !== 'story' && l !== 'myth' && !LINES[l].far && !mine(S).has(l)).map(l => l + '1');
export const odds = (list, wish) => { const w = list.map(id => id === wish ? 3 : 1), t = w.reduce((a, b) => a + b, 0); return Object.fromEntries(list.map((id, i) => [id, w[i] / t])); }; // 소원으로 고른 신수는 나올 확률이 3배. 도감에 확률을 그대로 보여 준다
const roll = (o, r) => { let k = ''; for (k in o) if ((r -= o[k]) < 0) return k; return k; };
export function starEgg(S, wish = '', rnd = Math.random) { if ((S.star || 0) < SHARDS) return null; let L = legends(S), s = 0; if (!L.length) { L = PETS.filter(p => p.line === 'myth' && (S.pets || []).some(q => q.i === p.id) && !(S.pets || []).some(q => q.i === p.id && q.s) && !(S.eggs || []).some(e => e.i === p.id)).map(p => p.id); s = 1; if (!L.length) return null; } S.star -= SHARDS; return add(S, { k: 'star', i: roll(odds(L, wish), rnd()), s }); } // 모두 모은 뒤에는 반짝이 신수가 나온다
export function rainEgg(S, rnd = Math.random) { const L = commons(S); if (!L.length) return null; return add(S, { k: 'rain', i: roll(odds(L), rnd()), s: rnd() < 1 / 6 ? 1 : 0 }); } // 무지개 알: 아직 없는 용이나 동물
export const lineEgg = (S, l) => mine(S).has(l) ? null : add(S, { k: l, i: l + '1' }), mythEgg = (S, id) => mine(S).has(id) ? null : add(S, { k: 'myth', i: id });
const add = (S, e) => { const g = { k: e.k, i: e.i, w: 0, d: S.day }; if (e.s) g.s = 1; if (PET[e.i].line !== 'myth') g.c = 1; (S.eggs ||= []).push(g); return g; };
// ---------- 품기 ---------- 온기가 차고(NEED) 깨어날 조건을 이루면 깨어난다. 둥지 하나에 알 하나, 둥지는 3개까지
export const NEED = e => PET[e.i].line === 'myth' ? 100 : (e.d || 0) <= 3 ? 40 : 60;
export const HEAT = { play: 1 / 8, away: 1 / 90, walk: 1 / 60, sleep: 20, sing: 5, pat: 3, fire: 1.5 }; // play 놀이 1초마다, away 꺼 둔 동안 진짜 1초마다(8시간까지), walk 데리고 걸은 1m 마다, sleep 옆에서 자기, sing 피아노나 노래(낮과 밤 한 번씩), pat 쓰다듬기(1분에 한 번), fire 난로가 있으면 play 의 배수
export const heat = (e, n) => { e.w = Math.min(NEED(e) * 2, Math.round((e.w + n) * 100) / 100); return e; };
export const stage = e => { const t = e.w / NEED(e); return t >= 1 ? 3 : t >= 0.66 ? 2 : t >= 0.33 ? 1 : 0; }; // 0 잠 1 꿈틀 2 금이 감 3 깨기 직전
export const ready = e => stage(e) === 3 && (!!e.c || e.w >= NEED(e) * 2); // 조건을 몰라도 온기를 두 배로 채우면 깨어난다: 막히지 않는다
// 신수마다 좋아하는 순간. [알아맞히기 말, 또렷한 말, 검사]. q: { rain 비나 천둥, storm, snow, full 보름달, dawn 해 뜰 때, night, out 알을 안고 밖에 있음, high 높이 40 이상, fly 안고 난 거리, music 피아노, win 안고 이긴 수, iron 준 철, sea 바닷가, land, gold 넣은 돈(만원), help 안고 들어준 부탁, flower 둘레의 꽃 }
export const WAKE = {
  azure: ['껍데기에 이슬이 맺혀 있다. 하늘이 울면 귀를 기울이는 것 같다', '비 오는 날, 알을 안고 밖에 나간다', q => q.out && q.rain], baekho: ['싸움 소리가 들리면 콩콩 뛴다', '알을 안고 몬스터 10마리를 이긴다', q => q.win >= 10], jujak: ['뜨거운 것을 좋아한다. 만지면 손이 따끈하다', '난로 옆 둥지에서 해 뜰 때를 맞는다', q => q.dawn && q.hearth], hyeonmu: ['차갑고 묵직하다. 눈을 올려 주면 기분이 좋아 보인다', '눈 내리는 곳에 알을 안고 간다', q => q.out && q.snow],
  gold: ['네 가지 빛이 차례로 스친다', '청룡, 백호, 주작, 현무가 모두 집에 있을 때 보름달 밤을 맞는다', q => q.full && q.four], haetae: ['착한 일을 하면 껍데기가 환해진다', '알을 안고 마을 부탁을 2번 들어준다', q => q.help >= 2], girin: ['풀과 꽃 냄새를 맡으면 노을빛이 돈다', '꽃밭 5개가 있는 마당에 알을 안고 나간다', q => q.out && q.flower >= 5], bonghwang: ['조용하면 시무룩하고, 노래하면 빛깔이 번진다', '둥지 옆에서 피아노를 3번 쳐 준다', q => q.music >= 3],
  starray: ['밤하늘 아래에 두면 껍데기에 별이 하나씩 켜진다', '밤에 알을 안고 물가에 선다', q => q.out && q.night && q.sea],
  bulgasari: ['껍데기에 쇠 냄새가 난다. 숟가락이 사라졌다', '둥지에 철 10개를 넣어 준다', q => q.iron >= 10], samjok: ['아침이 되면 해가 있는 쪽으로 구른다', '해 뜰 때 바람탑 꼭대기에 알을 안고 선다', q => q.dawn && q.out && q.high], griffin: ['반짝이는 것을 보면 그쪽으로 기운다', '둥지에 돈 100만원을 깔아 준다', q => q.gold >= 100], pegasus: ['바람이 불면 살짝 떠오른다', '알을 안고 하늘을 1km 난다', q => q.fly >= 1000], fenrir: ['밤이 되면 낮은 울음소리가 들린다', '보름달 밤, 알을 안고 밖에 나간다', q => q.out && q.full && q.night],
};
// 별의 알은 무엇이 들었는지 모른다. 알아맞히기 말로 짐작하고, 온기가 66%를 넘으면 또렷한 말로 알려 준다
export const hint = e => { const W = WAKE[e.i]; return !W || e.c ? '따뜻하게 품어 주세요' : e.k !== 'star' || stage(e) >= 2 ? W[1] : W[0]; };
export const wake = (e, q) => { if (!e.c && WAKE[e.i]?.[2](q)) { e.c = 1; return true; } return false; };
export const now = (S, land = 0) => { const w = weather(S.day, S.clock, land); return { rain: w === 'rain' || w === 'storm', storm: w === 'storm', snow: w === 'snow' || land === 4, full: isFull(S.day), night: S.clock >= 300 && S.clock < 470, dawn: S.clock >= 455 || S.clock < 40 }; };
export function hatch(S, n) { const e = S.eggs[n]; if (!e || !ready(e)) return null; S.eggs.splice(n, 1); const p = { i: e.i, n: '', l: 1, e: 0, h: 10, w: {} }; if (e.s) p.s = 1; (S.pets ||= []).push(p); return p; } // 품어 준 만큼 처음부터 친하다(친밀도 10)
export const eggName = e => e.k === 'star' ? '별의 알' : e.k === 'rain' ? '무지개 알' : PET[e.i].line === 'myth' ? PET[e.i].n + '의 알' : LINES[e.k].n + '의 알';
// 알을 얻는 길. 도감의 '알' 쪽에 그대로 보여 준다
export const WAYS = [...[...DRAKE, 'salam'].map(k => ({ k, n: LINES[k].n + '의 알', how: LINES[k].from, prog: LINES[k].prog })), { k: 'star', id: 'staregg', n: '별의 알', how: `별똥별 밤에 떨어진 별조각 ${SHARDS}개를 집의 둥지에 모은다. 아직 없는 신수 하나가 들어 있다` }, { k: 'rain', id: 'rainegg', n: '무지개 알', how: '비가 갠 뒤 무지개 끝을 3번 찾아간다. 아직 없는 용이나 동물이 들어 있다' }, ...PETS.filter(p => p.line === 'myth').map(p => ({ k: 'myth', id: p.id, n: p.n + '의 알', how: p.how, prog: p.prog }))];
