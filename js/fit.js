// 이 기기에 맞는 화질 찾기('자동'일 때만). 찾은 단계는 이 기기에만 기억한다(저장과 인터넷에는 넣지 않는다)
//  처음 켤 때 불러오는 화면 뒤에서 몇 장 그려 보고 고른다 → 놀다가 느리면 내리고, 여유가 이어지면 한 단계 올려 본다. 올렸다가 도로 느려지면 그 단계는 한동안 다시 올리지 않는다
//  화면을 모르는 계산만 있다. 화질을 바꾸는 일은 main.js
export const KEY = 'mouse-dragon-fit', STEPS = [['hi', 1, 1], ['hi', 1, 0.5], ['hi', 0.72, 0.5], ['mid', 1, 0.5], ['mid', 0.72, 0.5], ['low', 1, 0.5], ['low', 0.6, 0.5]], COST = [1, 0.9, 0.62, 0.6, 0.38, 0.28, 0.16]; // 그리는 데 드는 힘의 어림
export const N = { fast: 25, slow: 34, good: 55, wait: 3, up: 40, back: 45, aim: 27, days: 7 };
const DAY = 864e5, last = STEPS.length - 1, clampL = l => Math.min(last, Math.max(0, l | 0)), now = () => Date.now();
export const F = { l: 0, known: 0, no: -1, n: 0, at: 0, bad: 0, good: 0, since: 1e9, cap: 0, was: 0, flat: 0 };
export function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && Number.isInteger(o.l)) { F.l = clampL(o.l); F.known = 1; F.no = Number.isInteger(o.no) ? o.no : -1; F.n = +o.n || 0; F.at = +o.at || 0; } } catch { } return STEPS[F.l]; }
export function keep() { try { localStorage.setItem(KEY, JSON.stringify({ l: F.l, no: F.no, n: F.n, at: F.at })); } catch { } F.known = 1; }
export const step = () => STEPS[F.l];
// 처음에 그려 본 한 장의 시간(ms)으로 고른다. 느릴수록 한 번에 여러 단계를 내린다
export function guess(ms, from = F.l) { let l = from; /* 지금도 34장이 넘게 나오는 기기는 건드리지 않는다 */ if (ms > 1000 / N.slow) while (l < last && ms * COST[l] / COST[from] > N.aim) l++; F.l = l; return l !== from; }
// 1초에 한 번. fps 는 가운데 값(한두 번 멈칫한 것에 속지 않는다), water 물이 보이는가. 바뀌었으면 1
export function tick(fps, water) {
  F.since++; if (fps < N.slow && !(F.cap && fps > 27)) {
    F.good = 0; if (fps >= N.fast && ++F.bad < N.wait) return 0; F.bad = 0; if (F.l >= last) return 0;
    // 절전으로 초당 30장에 묶인 기기: 두 번 내려도 그대로 30이면 화질 탓이 아니다. 처음으로 되돌린다
    if (fps > 28.5 && fps < 31.5) { if (F.flat && Math.abs(F.was - fps) < 1.5) { if (++F.flat > 2) { F.cap = 1; F.l = F.from; F.flat = 0; keep(); return 1; } } else { F.flat = 1; F.from = F.l; } F.was = fps; } else F.flat = 0;
    if (F.since < N.back) { F.no = F.l; F.n++; F.at = now(); } // 올려 보자마자 느려졌다: 이 단계는 안 맞는다
    F.l += F.l === 0 && !water ? 2 : 1; F.since = 1e9; keep(); return 1;
  }
  F.bad = Math.max(0, F.bad - 1); if (fps < N.good) { F.good = 0; return 0; }
  if (++F.good < N.up || !F.l) return 0; F.good = 0; const to = F.l - 1; if (to <= F.no && (F.n > 1 ? now() - F.at < N.days * DAY * F.n : !F.old)) return 0; F.l = to; F.since = 0; keep(); return 1;
}
// 다음에 켰을 때는 한 번 실패한 단계를 한 번 더 올려 볼 수 있다. 두 번 실패하면 일주일 넘게 기다린다
// 그림 연결이 끊긴 기기: 한 단계 가볍게 하고 그 위로는 올려 보지 않는다(lost.js)
export function ease() { const l = Math.max(2, clampL(F.l + (F.l > 1 ? 1 : 0))); F.no = l - 1; F.l = l; F.n = Math.max(2, F.n + 1); F.at = now(); keep(); }
export const wake = () => { F.old = F.no >= 0; };
