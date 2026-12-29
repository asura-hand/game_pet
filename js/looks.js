// 주인공 고르기: 얼굴, 머리 모양, 머리색, 눈색, 옷색을 누르면 바로 바뀐다. 처음 만들 때와 집의 거울이 같이 쓴다
// 그림 한 장(tex/looks.webp)에 작은 미리보기가 들어 있다. 윗줄 남자, 아랫줄 여자. 앞 8칸은 머리, 뒤 4칸은 얼굴
import { LOOK, looks, codeOf, look3Of } from './anime.js'; import * as Snd from './audio.js';
export const TABS = [['f', '얼굴'], ['h', '머리'], ['hc', '머리색'], ['ec', '눈'], ['cc', '옷색']];
const list = (g, k) => k === 'f' ? LOOK.face[g] : k === 'h' ? LOOK.hair[g] : k === 'cc' && g === 'm' ? LOOK.cc.filter(q => q[0] !== 'green') : LOOK[k];
const pic = (g, k, q, n) => k === 'f' || k === 'h' ? `background:url(tex/looks.webp) ${((k === 'f' ? 8 : 0) + n) / 11 * 100}% ${g === 'm' ? 0 : 100}%/1200% 200%` : `background:${q[2] ? `linear-gradient(160deg,${q[4]} 8%,${q[3]} 45%,${q[2]})` : g === 'm' ? 'linear-gradient(160deg,#69a784,#3c7a63 50%,#7a6048)' : 'linear-gradient(160deg,#fff4dc 30%,#2f6278 31%)'}`;
// box 안에 고르는 판을 만든다. H 는 { id, lk, … }. 바뀔 때마다 cb(코드, 무엇이 바뀌었나)
export function board(box, H, cb) {
  let L = look3Of(H), tab = 'h'; box.innerHTML = '<div class="lkt"></div><div class="lko"></div><button class="row lkd">아무렇게나</button>'; const T = box.children[0], O = box.children[1], D = box.children[2];
  const tell = k => cb(codeOf(L), k), draw = () => { T.innerHTML = TABS.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join(''); O.className = 'lko' + (tab === 'f' || tab === 'h' ? '' : ' dot'); O.innerHTML = list(L.g, tab).map((q, n) => `<button data-v="${q[0]}" class="${L[tab] === q[0] ? 'on' : ''}"><i style="${pic(L.g, tab, q, n)}"></i>${q[1]}</button>`).join(''); };
  T.onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; Snd.play('tap'); draw(); cb(null, tab); };
  O.onclick = e => { const b = e.target.closest('button'); if (!b) return; L = looks({ ...L, [tab]: b.dataset.v }); Snd.play('tap'); O.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)); tell(tab); };
  D.onclick = () => { const r = k => { const l = list(L.g, k); return l[Math.random() * l.length | 0][0]; }; L = looks({ g: L.g, f: r('f'), h: r('h'), hc: r('hc'), ec: r('ec'), cc: r('cc') }); Snd.play('tap'); draw(); tell('all'); };
  draw(); return { get code() { return codeOf(L); }, sex(g) { L = looks({ g }); draw(); return codeOf(L); }, get tab() { return tab; } }; }
