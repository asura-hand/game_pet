// 펫 대결의 바탕. 화면 없이 숫자만 계산한다. 같은 씨앗(seed)이면 어느 기기에서나 같은 결과가 나온다(나중에 사람끼리 겨룰 때 쓴다)
//  duel(a, b, seed) → { win: 0 | 1, t, hp: [남은 비율, 남은 비율], log: [[시간, 때린 쪽, 기술 번호, 아픔, 무엇], ...] }
//  a, b: fighter(도감 id, 레벨, 나이, 훈련)
import { PET, stats, skills, effect } from './petbook.js'; import { trainMul } from './grow.js';
export const AGE = [0, 0.78, 0.9, 1, 1.04], LIMIT = 60; // 나이의 힘(아기, 소년, 어른, 거대). 거대는 몸이 크지만 대결은 거의 비슷하게 한다
// 레벨 차이와 속성 차이는 남기되, 만나는 순간 승부가 정해지지 않게 폭을 줄인다
const soft = e => e > 1 ? 1.08 : e < 1 ? 0.94 : 1, EVEN = 0.45; // EVEN: 드묾의 차이를 얼마나 살릴지(0 이면 모두 같음)
export const FINE = { dragon: 0.929, fire: 1.052, ice: 1.013, volt: 1.041, leaf: 1.022, sea: 1.035, star: 1.032, aurum: 0.959, azul: 1.01, skull: 1.009, fox: 1.021, rabbit: 1.032, deer: 0.979, panda: 1.04, turtle: 1.035, owl: 1.033, parrot: 1.033, monkey: 1.02, otter: 1.035, salam: 1.052, starray: 1.055, azure: 1.024, baekho: 1.035, jujak: 1.026, hyeonmu: 0.948, gold: 0.971, haetae: 1.024, girin: 0.931, bonghwang: 0.931, bulgasari: 1.018, samjok: 1.026, griffin: 1.018, pegasus: 0.971, fenrir: 0.966 }; // 기술의 짝에 따라 생기는 유불리를 고르게 하는 값
export function fighter(id, lv = 1, age = 3, tr = null) {
  const p = PET[id]; if (!p) throw Error('모르는 펫: ' + id); const s = stats(p, lv), T = trainMul(tr), k = (AGE[age] || 1) * (FINE[id.replace(/\d$/, '')] || 1), mid = { hp: 60 + lv * 11, atk: 10 + lv * 2.1, def: 8 + lv * 1.7, spd: 20 + lv * 0.6 }, q = n => mid[n] * Math.pow(s[n] / mid[n], EVEN);
  return { id, el: p.el, lv, age, hp: q('hp') * k * T.hp * 3.1, atk: q('atk') * k * T.pow, def: q('def') * k, spd: q('spd') * T.spd, base: mid.spd, skl: T.skl, sk: skills(p).slice(0, age < 2 ? 1 : age < 3 ? 2 : 3) };
}
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 한 번의 아픔: 공격과 방어, 속성, 운
export const hurt = (a, d, pow, r) => a.atk * pow * (a.atk / (a.atk + d.def * 0.9)) * 1.5 * soft(effect(a.el, d.el)) * (0.75 + r() * 0.5) * (r() < 0.12 ? 1.6 : 1);
export function duel(A, B, seed = 1) {
  const r = rng(seed), F = [A, B].map(f => ({ f, hp: f.hp, max: f.hp, mood: 0.65 + r() * 0.7, shield: 0, slow: 0, wait: 1.1 - r() * 0.5, cd: f.sk.map((s, i) => i * 2.5 + r() * 2) })), log = []; let t = 0;
  // 서로의 차례가 되면 한 번 움직인다. 빠른 펫은 차례가 자주 온다
  while (t < LIMIT && F[0].hp > 0 && F[1].hp > 0) {
    t = Math.round((t + 0.1) * 10) / 10;
    for (const i of r() < 0.5 ? [0, 1] : [1, 0]) {
      const me = F[i], op = F[1 - i], f = me.f; if (me.hp <= 0 || op.hp <= 0) continue; me.wait -= 0.1 * (me.slow > 0 ? 0.6 : 1); me.slow -= 0.1; me.shield -= 0.1; me.cd = me.cd.map(c => c - 0.1 * f.skl); if (me.wait > 0) continue;
      me.wait = 1.25 * Math.pow(f.base / f.spd, 0.6); let k = -1; for (let n = f.sk.length - 1; n >= 0; n--) { const s = f.sk[n]; if (me.cd[n] > 0 || (s.kind === 'heal' && me.hp > me.max * 0.7) || (s.kind === 'shield' && me.shield > 0)) continue; k = n; break; }
      const s = f.sk[k]; if (s) me.cd[k] = s.cd;
      if (s?.kind === 'heal') { const v = Math.min(me.max - me.hp, me.max * 0.055 * s.pow); me.hp += v; const d = hurt(f, op.f, s.pow * 0.45, r) * me.mood; op.hp -= op.shield > 0 ? d * 0.55 : d; log.push([t, i, k, Math.round(d), '낫기']); continue; }
      if (s?.kind === 'shield') { me.shield = 3 + s.pow; const d = hurt(f, op.f, s.pow * 0.6, r) * me.mood; op.hp -= op.shield > 0 ? d * 0.55 : d; log.push([t, i, k, Math.round(d), '막기']); continue; }
      if (r() < 0.07) { log.push([t, i, k, 0, '빗나감']); continue; }
      let d = hurt(f, op.f, s ? s.pow : 0.8, r) * me.mood; if (op.shield > 0) d *= 0.55; op.hp -= d; if (s && f.el === 'ice') op.slow = 1.6; if (s?.kind === 'roar') op.slow = 2.5; log.push([t, i, k, Math.round(d), s ? s.n : '치기']);
    }
  }
  const hp = F.map(q => Math.max(0, q.hp / q.max)), win = hp[0] === hp[1] ? (r() < 0.5 ? 0 : 1) : hp[0] > hp[1] ? 0 : 1; return { win, t, hp, log };
}
// 여러 번 겨뤄 a 가 이긴 비율. 자리에 따른 차이가 없게 번갈아 세운다
export const odds = (a, b, n = 200, seed = 1) => { let w = 0; for (let i = 0; i < n; i++) w += i % 2 ? duel(b, a, seed + i * 7919).win === 1 : duel(a, b, seed + i * 7919).win === 0; return w / n; };
