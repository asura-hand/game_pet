// 오늘의 섬: 하루에 작은 할 일 셋. 메뉴의 모험 기록에 조용히 보이고 재촉하지 않는다. 끝내면 저절로 상을 받는다. 할 일 표는 life.js
import * as R from './rules.js'; import { today, TODAY_GIFT as GIFT } from './life.js'; import { PETGEAR } from './gearbook.js'; import { daily } from './bond.js'; import { canRide } from './raise.js'; import { gain } from './play.js'; import { G } from './state.js'; import * as UI from './ui.js'; import * as Snd from './audio.js';
const S = () => G.S, KEY = { win: 'kill' };
// 아직 못 하는 일은 빼고 뽑는다. 하루 동안은 처음 뽑은 것이 바뀌지 않는다
const can = s => ({ fish: s.quest >= 5, ore: s.quest >= 9 || !!s.cnt.ore, cook: s.quest >= 5, glide: !!s.cnt.glide, ride: canRide(), help: !!s.cnt.elder, tossKill: s.quest >= 5, be: s.quest >= 5, snowman: true });
export function tasks() { const s = S(), t = s.tod; if (!s.cnt.village || t?.d !== s.day) return []; t.l ||= today(s.day, s.lvl, can(s)).map(q => [q.id, q.q, q.n]); const n = daily(); return t.l.map(([id, q, name]) => ({ id, q, n: name, a: Math.min(q, Math.floor(n[KEY[id] || id] || 0)), ok: t.got.includes(id) })); }
let w = 0; export function tickToday(dt) {
  if ((w -= dt) > 0) return; w = 1.3; const s = S(); if (!s || G.shot || G.boss || G.race || UI.isOpen() || G.mode !== 'play' || document.getElementById('banner').classList.contains('on')) return; const L = tasks(), q = L.find(q => !q.ok && q.a >= q.q); if (!q) return; s.tod.got.push(q.id); const all = L.every(x => s.tod.got.includes(x.id)); s.money += GIFT.each.money; gain(R.need(s.lvl) * GIFT.each.exp, 1); s.cnt.today = (s.cnt.today || 0) + 1; Snd.play('quest'); w = 3.2;
  if (!all) UI.flash(`오늘의 섬: ${q.n} 끝! ${R.won(GIFT.each.money)}`); else { s.money += GIFT.all.money; const l = Object.keys(PETGEAR).filter(k => PETGEAR[k].cost && PETGEAR[k].cost <= 160 && !(s.pg ||= {})[k]); let t; if (l.length) { const k = l[Math.floor(Math.random() * l.length)]; s.pg[k] = 1; t = `펫 옷 '${PETGEAR[k].n}'`; } else { s.inv.dia = (s.inv.dia || 0) + 2; t = '다이아몬드 2개'; } UI.banner('오늘의 섬을 모두 했습니다', `${R.won(GIFT.each.money + GIFT.all.money)}과 ${t} 선물!`, 3000); }
  UI.hearts?.(); G.save(1);
}
export const todayHtml = () => { const L = tasks(); return L.length ? `<h3>오늘의 섬</h3>${L.map(q => `<div class="ql ${q.ok ? 'ok' : ''}"><b>${q.n}</b> ${q.ok ? '' : `${q.a}/${q.q}`}</div>`).join('')}<p class="dim">하나마다 ${R.won(GIFT.each.money)}과 경험치, 셋을 다 하면 펫 옷을 받습니다. 못 해도 괜찮습니다.</p>` : ''; };
