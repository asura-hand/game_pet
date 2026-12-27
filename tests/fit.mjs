// 이 기기에 맞는 화질 찾기(fit.js): node tests/fit.mjs [계산|켜기]
//  계산: 기기마다 초당 장수를 흉내 내어 몇 초 만에 맞는 화질에 닿는지, 오르내리기를 되풀이하지 않는지 / 켜기: 진짜 화면에서 처음 켤 때와 두 번째 켤 때, 직접 고른 화질
import { kit, oldSave } from './kit.mjs'; const part = process.argv[2] || '', want = n => !part || part === n; let bad = 0; const say = (n, v, x) => { console.log((v ? '통과 ' : '실패 ') + n + (v ? '' : ' ' + x)); if (!v) bad++; };
if (want('계산')) {
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } }; let id = 0; const boot = async () => { const M = await import('../js/fit.js?' + id++); M.load(); M.wake(); return M; }, wipe = () => { for (const k in mem) delete mem[k]; };
  // ms: '높음' 한 장에 드는 시간, cap: 화면이 1초에 그리는 가장 많은 장수
  const fps = (M, ms, cap = 60) => Math.min(cap, 1000 / (ms * M.COST[M.F.l])), play = (M, s, ms, cap, water = true) => { const L = [M.F.l]; for (let i = 0; i < s; i++) if (M.tick(fps(M, ms, cap), water)) L.push(M.F.l); return L; };
  let M = await boot(); M.guess(12); M.keep(); say('빠른 기기는 높음에서 시작한다', M.F.l === 0, M.F.l); say('빠른 기기는 10분 뒤에도 그대로다', play(M, 600, 12).length === 1);
  wipe(); M = await boot(); M.guess(120); M.keep(); const f0 = fps(M, 120); say('아주 느린 기기는 처음부터 낮음에서 시작한다', M.F.l >= 5 && f0 >= 30, [M.F.l, f0]); let L = play(M, 1200, 120); say('20분 동안 오르내리기를 되풀이하지 않는다', L.length <= 3, L.join());
  M = await boot(); say('다음에 켜면 찾은 화질에서 시작한다', M.F.known === 1 && M.F.l >= 5, M.F.l);
  wipe(); M = await boot(); let t = 0; for (; t < 60 && fps(M, 120) < 25; t++) M.tick(fps(M, 120), true); say('미리 못 그려 봤어도 1초에 한 단계씩 빨리 내린다', t <= 6, t + '초');
  for (const ms of [30, 40, 55, 70, 90, 150]) { wipe(); let n = 0; for (let d = 0; d < 6; d++) { M = await boot(); if (!d) { M.guess(ms); M.keep(); } n += play(M, 900, ms).length - 1; } say(`한 장에 ${ms}ms 인 기기: 여섯 번 켜서 15분씩 놀아도 바뀜이 8번 안쪽이고 끝에 30장을 넘는다`, n <= 8 && (fps(M, ms) >= 30 || M.F.l === 6), [n, M.F.l, fps(M, ms)]); }
  wipe(); M = await boot(); M.F.l = 5; M.keep(); L = play(M, 600, 12); say('여유가 이어지면 한 단계씩 올라 높음에 닿는다', L.at(-1) === 0 && L.every((v, i) => !i || v === L[i - 1] - 1), L.join());
  wipe(); M = await boot(); L = play(M, 300, 5, 30); say('절전으로 30장에 묶인 빠른 기기는 화질을 되돌려 놓는다', M.F.l === 0 && L.length <= 5, L.join());
  mem[M.KEY] = '{깨진 글'; M = await boot(); say('기억이 깨져 있어도 높음에서 시작한다', M.F.l === 0 && !M.F.known); delete globalThis.localStorage;
}
if (want('켜기')) { const K = await kit(8850), { pg, J, run, ok, open } = K, S = oldSave(); await pg.addInitScript(() => { window.noProbe = 0; });
  await open({ ...S, set: { ...S.set, q: 'auto' } }); const a = await J(() => [game.quality(), game.Fit.F.l, game.Fit.F.known, localStorage.getItem(game.Fit.KEY)]); console.log(JSON.stringify(a)); ok('처음 켤 때 화질을 찾아 이 기기에 적어 둔다', a[2] === 1 && !!a[3]); ok('그래픽 장치가 없는 이 시험 환경에서는 낮은 화질로 시작한다', a[1] >= 3); ok('놀이가 그 화질로 시작한다', a[0][0] === (await J(() => game.Fit.step()[0])));
  ok('저장에는 적지 않는다', await J(k => !localStorage.getItem('mouse-dragon-v1').includes('"fit"') && !JSON.stringify(game.S).includes(k), 'mouse-dragon-fit'));
  await J(() => localStorage.setItem(game.Fit.KEY, JSON.stringify({ l: 3, no: -1, n: 0, at: 0 }))); await pg.reload(); await pg.waitForFunction(() => window.ready); ok('다시 켜면 기억한 화질에서 시작한다', await J(() => game.Fit.F.l === 3 && game.quality()[0] === 'mid'));
  await J(() => localStorage.setItem(game.Fit.KEY, JSON.stringify({ l: 6, no: -1, n: 0, at: 0 }))); await open({ ...S, set: { ...S.set, q: 'hi' } }); const h = await J(() => game.quality()); console.log(JSON.stringify(h)); ok('직접 고른 높음은 이 기기의 기억과 상관없이 가장 선명하게 시작한다', h.join() === 'hi,1,1'); await J(() => { for (let i = 0; i < 20; i++) { game.E.fps = 12; game.tune(); } }); ok('직접 고른 화질은 바꾸지 않는다', await J(() => game.E.q === 'hi' && game.S.set.q === 'hi')); await K.end(); }
console.log(bad ? `실패 ${bad}개` : '모두 통과'); process.exit(bad ? 1 : 0);
