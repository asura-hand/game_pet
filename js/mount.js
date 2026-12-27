// 탈 펫 고르기. 짧게 누르면 마지막에 고른 펫, 길게 누르면 고르는 창. 누가 태울 수 있는지는 raise.js 의 mounts
import { $ } from './engine.js'; import * as R from './rules.js'; import * as A from './grow.js'; import { pic } from './book.js'; import * as Q from './raise.js'; import * as UI from './ui.js'; import { josa } from './life.js'; import { G, me, pet } from './state.js'; import { In, later, ride, rideOn } from './game.js';
const S = () => G.S, LONG = 0.42; let held = 0, wait = 0;
const speed = w => w.ride * A.trainMul(w.p ? w.p.tr : S().tr).spd;
export const powers = w => [w.wall && '절벽 달리기', w.water && '물 위 달리기', w.fly && (w.fly.sec ? '잠깐 날기' : '날기')].filter(Boolean);
export function mountWin() {
  const L = Q.mounts(); if (!L.length) return UI.flash(`${Q.when(3)} 탈 수 있습니다`); const s = S(), me2 = Q.mine(), last = s.mnt, top = Math.max(...L.map(q => speed(q.w)));
  const b = UI.open('누구를 탈까요?', `<p class="dim">다음부터 타기를 짧게 누르면 여기서 고른 펫이 옵니다. 길게 누르면 이 창이 다시 나옵니다.</p><div class="mts">${L.map(q => { const v = speed(q.w), P = powers(q.w); return `<button class="mt ${q.k === last ? 'on' : ''}" data-k="${q.k}">${pic(q.w.id, 1)}<span><b>${UI.esc(q.w.name)}</b><small>${q.k === me2 ? '지금 함께 다닙니다' : q.k === last ? '지난번에 탔습니다' : A.AGE[q.w.age]}</small><i class="xb"><u style="width:${Math.round(v / top * 100)}%"></u></i><small>빠르기 ${v.toFixed(1)}</small><em>${P.length ? P.map(t => `<i>${t}</i>`).join('') : '<i class="no">땅 위를 달립니다</i>'}</em></span></button>`; }).join('')}</div>`, { cls: 'wide' });
  UI.on(b, '[data-k]', (_, d) => { s.mnt = d.k; s.seen.mnt = 1; G.save(1); UI.close(); later(0.05, () => rideOn(d.k)); });
}
// 타기 버튼: 누르고 있는 동안 기다렸다가, 길게 누르면 창을, 일찍 떼면 바로 탄다
export function ridePress() { if (!In.petHeld) return short(); held = 1; wait = 0; }
export function tickPress(dt) { if (!held) return; wait += dt; if (me.st !== 'ground') { held = 0; return; } if (wait >= LONG) { held = 0; In.petHeld = 0; if (Q.canRide()) mountWin(); return; } if (!In.petHeld) { held = 0; short(); } }
export function short() { const k = Q.pick(); if (k === 'ask') return mountWin(); const ok = ride(); const s = S(); if (ok && !s.seen.mnt && Q.mounts().length > 1) { s.seen.mnt = 1; later(4, () => UI.flash('타기를 길게 누르면 다른 펫을 고를 수 있습니다')); } return ok; }
