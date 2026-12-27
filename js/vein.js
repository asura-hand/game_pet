// 다시 자라는 광석: 캔 자리에 돌 밑동이 남고, 작은 결정이 세 단계로 자라 본래 모습이 된다. 다 자라면 한 번 반짝인다. 남은 시간은 저장하지 않는다(게임을 다시 열면 모두 자라 있다)
import * as THREE from 'three'; import { $, E, proj, damp, spark, burst } from './engine.js'; import { G, me } from './state.js'; import { M } from './mine.js'; import { Shape, rockM, metal, gem, group } from './shape.js'; import * as T from './things.js'; import { ITEMS } from './rules.js'; import * as UI from './ui.js'; import * as Snd from './audio.js';
export const GROW = 150; // 다시 자라는 데 걸리는 진짜 시간(초). 메뉴를 열어 멈춘 동안은 세지 않는다
export const stage = w => w <= 0 ? 3 : Math.max(0, Math.min(2, Math.floor((GROW - w) / (GROW / 3)))); // 0, 1, 2 자라는 중, 3 다 자람
const C = {}, share = (k, f) => (C[k] ||= f()).clone();
// 부러진 밑동: 납작한 돌에 깨진 밝은 면과 부스러기
const stump = () => share('stump', () => { const f = new Shape().ball(0.82, '#6f6a68', '#a7a29a', { y: 0.02, sy: 0.4, rough: 0.2, seed: 6 }).ball(0.48, '#8f8a84', '#c8c0b4', { x: 0.05, y: 0.2, sy: 0.3, rough: 0.24, seed: 11 }).ball(0.34, '#6a6564', '#9c978f', { x: 0.72, y: 0.04, z: 0.24, sy: 0.6, rough: 0.2, seed: 3 }); for (const [x, z, r] of [[-0.85, 0.35, 0.12], [0.35, 0.86, 0.1], [-0.4, -0.85, 0.13]]) f.ball(r, '#6f6a68', '#a7a29a', { x, y: 0.04, z, sy: 0.7, rough: 0.2, seed: 5 }); return group(f.mesh(rockM)); });
const BUD = [[[0.05, 0.3, 0.12, 0.34, 3]], [[0.08, 0.3, 0.16, 0.52, 4], [-0.4, 0.2, 0.22, 0.34, 3]], [[0.12, 0.32, 0.2, 0.72, 5], [-0.46, 0.22, 0.28, 0.5, 4], [0.66, 0.16, 0.36, 0.4, 3]]]; // 단계마다 [x, y, z, 크기, 몇 개]
const bud = (k, i) => share(k + i, () => { const s = new Shape(); if (k === 'stone') { for (const [x, y, z, r] of BUD[i]) s.ball(r * 0.62, '#6f6a68', '#a7a29a', { x, y: y + r * 0.1, z, sy: 0.85, rough: 0.17, seed: 6 }); return group(s.mesh(rockM)); } for (const [x, y, z, r, n] of BUD[i]) T.jewel(s, ITEMS[k].c, x, y, z, r, n); return group(s.mesh(k === 'iron' || k === 'gold' ? metal : gem)); });
export const mk = o => { const g = new THREE.Group(), full = T.ore(o.ore); g.add(full); g.rotation.y = o.x; g.userData = { full, base: null, buds: [], s: 3, k: 1 }; return g; };
export const warm = () => { const g = new THREE.Group(); g.add(stump()); for (const k of ['stone', 'emerald', 'gold']) g.add(bud(k, 2)); return g; };
export function tick(g, o, dt) {
  const U = g.userData, s = stage(o.wait); o.sh = Math.max(0, (o.sh || 0) - dt); g.position.x = o.x + Math.sin(o.sh * 70) * 0.05 * (o.sh > 0 ? 1 : 0);
  if (s !== U.s) { if (s < 3 && !U.base) { U.base = stump(); g.add(U.base); } if (s < 3 && !U.buds[s]) { U.buds[s] = bud(o.ore, s); g.add(U.buds[s]); } U.s = s; U.k = s === 3 ? 0.72 : 0.15; U.full.visible = s === 3; if (U.base) U.base.visible = s < 3; U.buds.forEach((b, i) => { b.visible = i === s; }); }
  if (U.k < 1) { U.k = Math.min(1, damp(U.k, 1.02, 5, dt)); (s === 3 ? U.full : U.buds[s]).scale.setScalar(U.k); }
  if (o.grown) { o.grown = 0; const c = ITEMS[o.ore].c; spark(o.x, o.y + 0.9, o.z, 1.5, o.ore === 'stone' ? '#fff6e4' : c); burst(o.x, o.y + 0.8, o.z, [c, '#ffffff'], 9, 1.4, 2.4, 0.7); if (Math.hypot(o.x - me.p.x, o.z - me.p.z) < 16) Snd.play('grown'); }
}
// 시간이 간다. dt 는 진짜로 흐른 시간. 자고 일어나면(아주 큰 값) 조용히 모두 자란다
export function regrow(dt) { for (const o of G.objs) if (o.regen && o.wait > 0 && (o.wait -= dt) <= 0) { o.wait = 0; if (o.hp !== undefined) o.hp = 3; if (o.ore && dt < GROW) o.grown = 1; } }
// 한 광산을 모두 캤을 때 알려 주기. 그 광산에 들어와 있는 동안 한 번
let told = 0; export function broke(o) { if (!told && M.m?.id === o.pit && !G.objs.some(q => q.ore && q.pit === o.pit && !q.wait)) { told = 1; UI.flash('2분쯤 뒤, 또는 자고 일어나면 다시 자랍니다'); } }
// 덜 자란 광석 앞에 서면 남은 시간을 보여 준다
export const left = w => { const s = Math.ceil(w), m = Math.floor(s / 60); return (m ? m + '분 ' : '') + (s % 60 || !m ? s % 60 + '초' : ''); };
let el = null; export function sign() {
  if (!M.m) told = 0; let q = null, bd = 2.3; if (M.m && !G.shot && !UI.isOpen() && ['ground', 'ride'].includes(me.st) && G.ctx?.label !== '캐기') for (const o of G.live) if (o.ore && o.wait > 0 && Math.abs(o.y - me.p.y) < 2.2) { const d = Math.hypot(o.x - me.p.x, o.z - me.p.z); if (d < bd) { bd = d; q = o; } }
  const p = q && proj(q.x, q.y + 1.15, q.z); if (!p) { if (el) el.hidden = true; return; } if (!el) { el = document.createElement('div'); el.id = 'veinT'; el.innerHTML = '<b>조금 더 자라야 합니다</b><span></span>'; $('fx').append(el); } el.hidden = false; const t = left(q.wait) + ' 남음'; if (el.lastChild.textContent !== t) el.lastChild.textContent = t;
  const w = el.offsetWidth / 2 + 8; el.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, p[0])).toFixed(1)}px,${Math.max(110, Math.min(innerHeight * 0.62, p[1])).toFixed(1)}px) translate(-50%,-100%)`;
}
