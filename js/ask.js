// 마을 부탁: 마을 사람마다 하루에 한 번. 재료 가져오기, 몬스터 이기기, 물고기 잡기. 들어준 횟수는 해태가 세고 있다
import { G, me } from './state.js'; import * as R from './rules.js'; import * as UI from './ui.js'; import * as Snd from './audio.js'; import { eggHelp } from './nest.js'; import { gain, drop } from './play.js'; import { care } from './game.js'; import { josa } from './life.js';
const S = () => G.S, H = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// [종류, 무엇, 몇 개, 부탁하는 말]. kill 과 fish 는 부탁을 받은 뒤부터 센다. b: 그 지역에 가 본 뒤에만
const ASK = [
  [['bring', 'berry', 5, '손님들께 드릴 잼을 만들려는데 산딸기가 모자라구나.'], ['bring', 'mush', 4, '오늘 저녁은 버섯국이란다. 버섯을 좀 구해 줄래?'], ['kill', '', 4, '요즘 몬스터가 마을 가까이 온다는구나. 조금만 쫓아 주겠니?'], ['bring', 'honey', 2, '목이 칼칼해서 꿀물이 마시고 싶구나.']],
  [['bring', 'stone', 6, '화덕이 금이 갔어. 돌이 좀 있어야겠는데.'], ['bring', 'iron', 2, '못을 만들 철이 떨어졌어. 조금만 부탁해.', 1], ['kill', '', 6, '새로 벼린 칼이 잘 드는지 궁금해. 네가 시험해 줘.'], ['bring', 'wood', 8, '숯을 구울 나무가 필요해.']],
  [['bring', 'wood', 10, '아이들 그네를 만들 건데 나무가 모자라.'], ['bring', 'stone', 5, '우물 둘레에 돌을 깔려고 해.'], ['fish', '', 2, '생선구이를 먹으면 힘이 날 것 같아. 물고기를 잡아 줄래?'], ['bring', 'berry', 6, '새참으로 먹을 산딸기가 있으면 좋겠다.']],
  [['fish', '', 3, '옆 마을 손님이 싱싱한 물고기를 찾아. 네가 직접 잡아 줄 수 있어?'], ['bring', 'mush', 5, '버섯이 다 팔렸어! 다섯 개만 구해 줘.'], ['bring', 'honey', 3, '꿀을 찾는 손님이 많아.'], ['bring', 'berry', 8, '산딸기 바구니를 가득 채워야 해.']],
  [['kill', '', 8, '오늘의 수련이다. 몬스터 여덟을 이기고 오너라.'], ['dodge', '', 2, '적의 공격이 닿는 순간 굴러라. 두 번만 해내면 된다.'], ['kill', '', 5, '몸이 굳었구나. 몬스터 다섯으로 풀고 오너라.'], ['bring', 'meat', 3, '제자들 먹일 고기가 필요하다.', 1]]];
const CNT = { kill: 'kill', fish: 'fish', dodge: 'perfect' }, WORD = { kill: n => `몬스터 ${n}마리 이기기`, fish: n => `물고기 ${n}마리 잡기`, dodge: n => `완벽 회피 ${n}번` };
const today = () => { const s = S(); if (s.ask?.d !== s.day) s.ask = { d: s.day, q: [0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] }; return s.ask; }; // q: 0 아직, 1 맡음, 2 들어줌
const pick = i => { const s = S(), L = ASK[i].filter(a => !a[4] || s.towers.includes(a[4]) || s.boss.length >= a[4]); return L[Math.floor(H(s.day, i + 3) * L.length)]; }, what = a => a[0] === 'bring' ? `${R.ITEMS[a[1]].n} ${a[2]}개 가져오기` : WORD[a[0]](a[2]);
const prog = i => { const s = S(), a = pick(i), A = today(); return a[0] === 'bring' ? Math.min(a[2], s.inv[a[1]] || 0) : A.q[i] ? Math.min(a[2], (s.cnt[CNT[a[0]]] || 0) - A.b[i]) : 0; };
const pay = i => { const s = S(), a = pick(i); return Math.round((a[0] === 'bring' ? R.ITEMS[a[1]].p * a[2] * 1.3 : a[2] * 5) + 8 + s.lvl); };
export const asking = i => !!S().cnt.elder && today().q[i] < 2, doneAsk = i => asking(i) && (today().q[i] || pick(i)[0] === 'bring') && prog(i) >= pick(i)[2];
export const asks = () => [0, 1, 2, 3, 4].filter(i => S().cnt.elder && today().q[i] === 1).map(i => ({ i, n: G.npc[i].n, t: what(pick(i)), a: prog(i), b: pick(i)[2] }));
// 대화 창에 넣을 고를 것 한 줄
export function askOpt(i) { if (!asking(i)) return null; const a = pick(i), q = today().q[i], ok = doneAsk(i); return [ok ? '부탁 들어주기' : q ? '부탁 다시 듣기' : '부탁 듣기', `${what(a)}${q || ok ? ` (${prog(i)}/${a[2]})` : ''}. 사례 ${R.won(pay(i))}`, () => ok ? give(i) : hear(i)]; }
function hear(i) { const a = pick(i), A = today(), s = S(); UI.talk(G.npc[i].n, [a[3]], [[A.q[i] ? '하고 있어요' : '좋아요, 도울게요', what(a), () => { if (!A.q[i]) { A.q[i] = 1; A.b[i] = s.cnt[CNT[a[0]]] || 0; Snd.play('up'); UI.flash(`부탁을 맡았습니다: ${what(a)}`); G.save(); } }], ['다음에', '', null]]); }
function give(i) { const s = S(), a = pick(i), m = pay(i); if (a[0] === 'bring') s.inv[a[1]] -= a[2]; today().q[i] = 2; s.cnt.help = (s.cnt.help || 0) + 1; me.u.an.play('win', { again: 1 }); Snd.play('win'); for (let k = 0; k < 5; k++) drop('money', me.p.x, me.p.y + 1.2, me.p.z, Math.round(m / 5)); gain(14 + s.lvl * 4); care('ask', 1); eggHelp(); UI.talk(G.npc[i].n, [['고맙구나. 네 덕분에 마을이 환해졌어.', '오, 딱 필요했던 거야. 고마워!', '와, 정말 고마워. 역시 너야!', '최고야! 이건 사례야, 받아 줘.', '훌륭하다. 어제보다 강해졌구나.'][i], `(지금까지 부탁을 ${s.cnt.help}번 들어주었습니다)`]); G.save(1); }
let t = 1, told = 0; export function tickAsk(dt) { if ((t -= dt) > 0) return; t = 1; const s = S(); if (!s.cnt.elder) return; const A = today(); if (told !== s.day) { told = s.day; G.askTold = {}; } for (let i = 0; i < 5; i++) if (A.q[i] === 1 && !G.askTold[i] && prog(i) >= pick(i)[2]) { G.askTold[i] = 1; UI.flash(josa(`${G.npc[i].n}의 부탁을 이루었습니다. 돌아가서 알려 주세요`)); Snd.play('up'); } }
