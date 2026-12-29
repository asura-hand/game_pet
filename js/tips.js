// 새 놀이를 처음 만났을 때 한 번만 나오는 작은 안내. 예전 저장에서도 한 번 나온다. 이미 해 본 것은 말하지 않는다. 본 것은 S.seen 의 tip_이름
import { $, E, wait } from './engine.js'; import { G, me, pet } from './state.js'; import { evoRef, target } from './game.js'; import { SKY } from './sky.js'; import { inMine } from './mine.js'; import { PLACE } from './land.js'; import * as UI from './ui.js'; import * as Snd from './audio.js'; import { items } from './throw.js'; import { snowDay } from './life.js'; import { FISHER } from './fishing.js';
let arm = 0; const town = s => out() && E.time > arm && s.cnt.elder && near(PLACE.village, 40); // 무기 안내는 3분에 하나만
const near = (o, r) => Math.hypot(o.x - me.p.x, o.z - me.p.z) < r, out = () => !inMine() && !G.inn;
// did 이미 했다(안내하지 않는다), when 지금 말할 때다, t 하는 말
export const TIPS = [
  { id: 'lift', did: s => s.cnt.lift > 0, when: () => out() && items.some(o => !o.gone && !o.fly && o.k !== 'snow' && o.k !== 'boulder' && near(o, 5)), t: '상자, 통, 돌은 노란 버튼으로 듭니다. 든 채로 공격을 누르면 던집니다' },
  { id: 'rod', did: s => s.rod > 0, when: s => out() && s.quest > 2 && near(FISHER, 34), t: '호숫가의 낚시꾼 여울이 손을 흔듭니다. 말을 걸면 낚싯대를 줍니다' },
  { id: 'cast', did: s => (s.cnt.rod || 0) > 0, when: s => out() && s.rod > 0 && !!G.fishing.shore(), t: '물가에서 노란 버튼을 누르고 있다가 떼면 낚싯줄이 날아갑니다' },
  { id: 'whale', did: s => !!s.seen.whale, when: () => out() && G.big.Wh.ready && G.big.Wh.hi < 0.3 && G.big.Wh.d < 60, t: '저 위에 누가 삽니다. 벚꽃 바람탑이나 용의 봉우리에서 활공하면 등에 닿습니다' },
  { id: 'turtle', did: s => s.big?.up === 7, when: () => out() && G.big.Tu.ready && near(G.big.Tu.p, 24), t: '이 언덕, 숨을 쉽니다. 등에 박힌 바위 셋을 치워 보세요' },
  { id: 'grit', did: s => (s.grit || 0) > 0 || !!s.cnt.grit, when: s => s.quest > 5 && s.cnt.elder && near(PLACE.village, 34), t: "사범 아라에게 말을 걸면 '기운 수련'을 받습니다. 끝낼 때마다 스태미나가 커집니다" },
  { id: 'be', did: s => !!s.seen.be, when: s => out() && !!s.seen.petwin && !me.be, t: '펫 버튼을 길게 누르고 펫이 되기를 고르면, 내가 펫이 되어 섬을 다닙니다' },
  { id: 'swap', did: s => !!s.seen.swap, when: s => out() && !!s.hand[1] && !document.getElementById('bW').hidden, t: '공격 위의 작은 버튼을 누르면 뒤에 멘 무기로 바꿉니다', el: 'bW' },
  { id: 'wall', did: s => !!s.wants || (s.cnt.forge || 0) > 3, when: s => out() && s.quest > 7 && near({ x: PLACE.village.x - 5.4, z: PLACE.village.z - 15.2 }, 9), t: '벽에 걸린 무기가 마음에 들면 대장장이에게 말을 걸어 찜하세요. 모자란 재료를 알려 줍니다' },
  { id: 'bow', did: s => !!s.arms.archer, when: s => town(s) && s.lvl >= 4, t: '사범 아라가 활을 가르쳐 줍니다. 과녁 다섯을 맞히면 활을 받습니다' },
  { id: 'knife', did: s => !!s.arms.rogue, when: s => town(s) && s.lvl >= 6, t: '보리네 상점에 쌍단검이 새로 걸렸습니다' },
  { id: 'staff', did: s => !!s.arms.mage, when: s => town(s) && s.lvl >= 8, t: '촌장 루비가 지팡이를 주려고 합니다. 말을 걸어 보세요' },
  { id: 'rodpet', did: s => !!s.arms.tamer, when: s => town(s) && s.pets.length > 0, t: '목수 하나가 펫과 노는 봉을 깎아 줍니다. 나무 10개를 가져가세요' },
  { id: 'rain', did: () => false, when: () => out() && ['rain', 'storm'].includes(SKY.k), t: '비가 오면 몬스터도 젖습니다. 젖은 몬스터에게는 번개와 얼음 기술이 더 잘 듣습니다' },
  { id: 'snow', did: s => s.smd > 0, when: s => out() && snowDay(s.day) && G.snow > 0.45, t: '온 섬에 눈이 쌓였습니다. 노란 버튼으로 눈을 굴려 두 개를 쌓으면 눈사람이 됩니다' } ];
let w = 6, on = 0, last = null, hush = 0; // hush: 큰 글씨나 다른 안내가 지나간 뒤 숨 돌릴 때까지
export function tickTips(dt) {
  if (on || window.noGuide ) return; if (UI.loud() || UI.isOpen() || $('flash').classList.contains('on')) hush = 6; else hush -= dt; if ((w -= dt) > 0 || hush > 0) return; w = 0.7; const s = G.S; if (!s || G.mode !== 'play') return; if (last !== s) { last = s; w = 5; return; } const e = $('coach');
  if (!e.hidden || G.shot || evoRef.v || G.boss || G.race || G.arena || G.trial || G.bm || UI.isOpen() || !$('dlg').hidden || $('flash').classList.contains('on') || !['ground', 'ride'].includes(me.st) || target(12)) return;
  for (const q of TIPS) { const k = 'tip_' + q.id; if (s.seen[k]) continue; if (q.did(s)) { s.seen[k] = 1; continue; } if (q.when(s)) return show(q, s, k); }
}
async function show(q, s, k) { on = 1; const e = $('coach'); s.seen[k] = 1; if (['bow', 'knife', 'staff', 'rodpet'].includes(q.id)) arm = E.time + 180; e.textContent = q.t; e.classList.remove('ok'); e.hidden = false; Snd.play('quest'); if (q.el) $(q.el).classList.add('wink'); const t0 = E.time; while (G.S === s && G.mode === 'play' && E.time - t0 < 9 && !q.did(s)) { e.style.visibility = G.shot || UI.isOpen() ? 'hidden' : ''; await wait(120); } e.hidden = true; e.style.visibility = ''; if (q.el) $(q.el).classList.remove('wink'); on = 0; w = s.quest < 7 ? 60 : 35; } // 한꺼번에 쏟아지지 않게 사이를 둔다
G.tips = { TIPS, tick: tickTips };
