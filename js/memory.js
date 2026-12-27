// 되찾은 기억: 우두머리를 이기면 보는 장면 다섯과 앨범. 장면마다 손이 한 번은 들어간다(문이 열렸을 때만. 옛 이야기는 story.js)
import { G, me } from './state.js'; import { inMine } from './mine.js'; import * as UI from './ui.js';
const S = () => G.S;
export const NAME = { open: '그날의 폭풍' }, ORDER = Object.keys(NAME);
export const open = (s, k) => k === 'open';
export async function play(k, { album, done } = {}) { if (album && (G.inn || inMine() || G.boss || G.trial || G.race || G.arena)) { UI.flash('들판으로 나가면 볼 수 있습니다'); return false; } if (k === 'open') { const r = await G.replay(); done?.(); return r; } done?.(); return false; }
export const album = () => { const s = S(); return `<h3>이야기 앨범</h3><p class="dim">우두머리를 이기면 내 용의 기억이 하나씩 돌아옵니다</p><div class="alb">${ORDER.map((k, i) => open(s, k) ? `<button data-tale="${k}"><b>${NAME[k]}</b></button>` : `<button disabled><b>${i}번째 기억</b></button>`).join('')}</div>`; };
