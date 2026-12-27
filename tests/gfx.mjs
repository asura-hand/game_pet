// 그래픽: 화질 셋에서 여섯 곳을 찍고 그리는 양을 재고, 눈 쌓인 마을과 '자동' 화질이 한 단계씩 내려가는지 본다:  node tests/gfx.mjs [화질|눈|자동|직접]
import { kit, oldSave } from './kit.mjs'; const part = process.argv[2] || '', want = n => !part || part === n, [w, h] = process.argv.slice(3).map(Number);
const K = await kit(8751 + Math.max(0, ['화질', '눈', '자동', '직접'].indexOf(part)), w ? { w, h } : {}), { pg, J, run, shot, ok, open } = K;
const base = () => { const S = oldSave(); S.set = { ...S.set, q: 'hi' }; S.day = 17; S.clock = 60; S.base ||= { x: 34, z: 150, ry: 0, lv: 3 }; return S; };
// [이름, x, z, 보는 방향, 날, 시각]. 광산과 집 안은 따로
const AT = [['호수', 30, 58, Math.PI / 2, 9, 60], ['바다', 30, 222, 0, 9, 240], ['비밤마을', 8, 122, Math.PI, 12, 380], ['눈밭', 84, -70, Math.PI, 9, 60]];
const go = (x, z, r, d, c) => J(([x, z, r, d, c]) => { game.calm = 1e9; game.foes.forEach(f => f.B || f.gone()); Object.assign(game.S, { day: d, clock: c }); game.place(x, z, r); game.camS.yaw = r + Math.PI; game.camS.pitch = 0.2; game.camS.snap(); game.SKY.snap(); }, [x, z, r, d, c]);
const info = () => J(() => { game.step(0.001); game.draw(); const i = game.ren.info.render; return [i.calls, Math.round(i.triangles / 1000)]; });
if (want('화질')) { await open(base()); const T = [];
  for (const q of ['hi', 'mid', 'low']) { await J(q => { game.S.set.q = q; game.applyQ(); }, q); for (const [n, ...a] of AT) { await go(...a); await run(2.5); await shot(`gfx-${q}-${n}`); T.push([q, n, ...await info()]); }
    await J(async () => { const { toW } = await import('/js/mine.js'), m = game.Sp.mines[0], h = m.halls[0], p = toW(m, h[0], h[1]); game.place(p[0], p[1], m.ry + Math.PI, 1); game.camS.yaw = m.ry; game.camS.snap(); }); await run(2); await shot(`gfx-${q}-광산`); T.push([q, '광산', ...await info()]);
    await J(() => { const b = game.S.base; game.place(b.x + Math.sin(b.ry) * 6, b.z + Math.cos(b.ry) * 6, 0); }); await run(0.5); await J(() => game.home.enter()); await pg.waitForFunction(() => !!game.inn, null, { timeout: 30000 }); await pg.waitForTimeout(900); await run(1.5); await shot(`gfx-${q}-집안`); T.push([q, '집안', ...await info()]); await J(() => game.place(8, 122, 0)); }
  for (const t of T) console.log(t.join(' ') + '천'); ok('모든 곳이 그려진다', T.every(t => t[2] > 20 && t[3] > 5)); ok('넓은 곳도 삼각형 110만, 호출 530을 넘지 않는다', T.every(t => t[3] < 1100 && t[2] < 530)); }
if (want('눈')) { await open(base()); for (const [q, v] of [['hi', 0], ['hi', 0.5], ['hi', 1], ['low', 1]]) { await J(([q, v]) => { game.S.set.q = q; game.applyQ(); game.snowForce = game.snow = v; }, [q, v]); await go(8, 122, Math.PI, 9, 60); await run(1.5); await shot(`gfx-눈-${q}-${v}`); } ok('눈이 쌓인다', await J(() => game.snow === 1)); }
if (want('자동')) { const S = base(); S.set.q = 'auto'; await open(S); await go(...AT[0].slice(1)); await run(0.5); await J(() => game.draw()); // 느린 기기인 척: 초당 장면을 20으로 두고 몇 초씩 흘려보낸다
  await J(() => { game.Fit.F.l = 0; game.applyQ(); for (let i = 0; i < 4; i++) { game.E.fps = 58; game.tune(); } }); const L = [await J(() => game.quality())]; for (let i = 0; i < 8; i++) L.push(await J(() => { game.E.fps = 20; game.tune(); game.step(0.001); game.draw(); return game.quality(); })); console.log(L.map(q => q.join('/')).join(' → '));
  ok('비치는 풍경을 먼저 줄이고 한 단계씩 내려간다', JSON.stringify(L.slice(0, 7)) === JSON.stringify([['hi', 1, 1], ['hi', 1, 0.5], ['hi', 0.72, 0.5], ['mid', 1, 0.5], ['mid', 0.72, 0.5], ['low', 1, 0.5], ['low', 0.6, 0.5]])); ok('가장 낮은 단계에서 멈춘다', L[8][0] === 'low' && L[8][1] === 0.6);
  ok('빠른 기기는 그대로 둔다', await J(() => { const a = game.quality().join(); for (let k = 0; k < 9; k++) { game.E.fps = 58; game.tune(); } return a === game.quality().join(); }));
  await go(...AT[0].slice(1)); await run(1); await shot('gfx-자동-낮음'); }
if (want('직접')) { const S = base(); S.set.q = 'hi'; await open(S); await go(...AT[0].slice(1)); await run(0.5); await J(() => game.draw()); // 화질을 직접 고른 사람: 화질은 그대로, 점의 수만 줄었다 늘었다 한다
  const f = fps => J(fps => { for (let k = 0; k < 3; k++) { game.E.fps = fps; game.tune(); } game.step(0.001); game.draw(); return [game.E.q, +game.E.res.toFixed(2), game.E.mir]; }, fps), L = []; for (let i = 0; i < 6; i++) L.push(await f(20)); console.log(L.map(q => q.join('/')).join(' → ')); ok('직접 고른 화질은 그대로 두고 점의 수만 0.7까지 줄인다', L.every(l => l[0] === 'hi') && L[0][2] === 0.5 && L[5][1] === 0.7);
  let r; for (let i = 0; i < 30; i++) r = await f(60); ok('넉넉해지면 점의 수를 되돌린다', r[1] === 1); }
await K.end();
