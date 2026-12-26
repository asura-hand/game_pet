// 주인공 시험: 새로 시작하기 화면, 다섯 직업의 싸움과 세기, 대장간과 옷장, 직업 바꾸기, 옛 저장
import { kit, oldSave, mapy } from './kit.mjs';
const K = await kit(process.argv[2] === '옷' ? 8404 : 8401, { w: 1280, h: 800, touch: false }), { pg, J, run, shot, ok } = K, show = async (n) => { for (let i = 0; i < 25; i++) { await J(() => { game.step(1 / 30); game.draw(); }); await pg.waitForTimeout(12); } await pg.screenshot({ path: `tests/out/${n}.png` }); };
try {
  await K.open(null); await pg.locator('.sl').first().click(); await pg.waitForTimeout(700); await pg.locator('[data-g=girl]').click(); await pg.waitForTimeout(900); await show('주인공-고르기'); ok('남녀마다 네 명씩 있다', await pg.locator('#heroes button').count() === 4);
  await pg.locator('#next').click(); await pg.locator('[data-j=mage]').click(); await pg.waitForTimeout(900); await show('주인공-직업'); ok('직업이 다섯 가지다', await pg.locator('#jobs .jb').count() === 5);
  await pg.setViewportSize({ width: 390, height: 844 }); await show('주인공-직업-폰세로'); await pg.setViewportSize({ width: 844, height: 390 }); await show('주인공-직업-폰가로'); await pg.setViewportSize({ width: 1280, height: 800 });
  // 한 탭에서 열일곱 번쯤 다시 열면 크롬 탭이 꺼진다(놀이가 아니라 시험에서만 생기는 횟수). 그래서 둘로 나눠 돌린다
  const only = process.argv[2]; if (only !== '옷') {
  // 옛 저장
  for (const [n, s] of [['옛 저장', oldSave()], ['Mapy', mapy()]]) { if (!s) { console.log('건너뜀', n, '저장이 없음'); continue; } await K.open(s); await run(0.5); const g = await J(() => ({ l: game.S.lvl, m: game.S.money, q: game.S.quest, w: game.S.sword, j: game.S.hero.job, b: game.S.boss.length, id: game.S.hero.id, inv: JSON.stringify(game.S.inv) })); ok(`${n}: 레벨, 돈, 할 일, 검, 재료가 그대로다`, g.l === s.lvl && g.m === s.money && g.q === s.quest && g.w === s.sword && g.id === s.hero.id && g.inv === JSON.stringify(s.inv) && g.j === 'sword'); await shot('옛저장-' + (n === 'Mapy' ? 'mapy' : 'old')); }
  // 다섯 직업이 같은 힘의 적에게 12초 동안 주는 피해
  const R = {}, P = {};
  for (const j of ['sword', 'archer', 'mage', 'rogue', 'tamer']) {
    const s = oldSave(); s.hero.job = j; s.sword = 1; s.lvl = 12; await K.open(s);
    Object.assign(R, { [j]: await J(async () => { const c = game.Sp.camps[0]; game.S.hp = 99; game.place(c.x + 14, c.z + 14, 0); for (let i = 0; i < 90 && !(i > 20 && game.foes.some(f => !f.dead && !f.B)); i++) { game.step(1 / 30); await new Promise(r => setTimeout(r, i > 20 ? 150 : 0)); } const f = game.foes.find(f => !f.dead && !f.B), x = game.me.p.x, z = game.me.p.z + 2; for (const g of game.foes) if (g !== f) { g.dead = 1; g.o.visible = false; } f.hp = f.max = 1e7; f.F = { ...f.F, d: 0 }; window.F0 = f; const D = 18; for (let i = 0; i < 30 * D; i++) { f.p.set(x, game.L.heightAt(x, z), z); f.vx = f.vz = f.vy = 0; f.stun = 0; f.cd = 9; game.S.hp = 99; game.E.stop = 0; if (Math.hypot(game.me.p.x - x, game.me.p.z - z) > 2.4) game.me.p.set(x, game.L.heightAt(x, z - 2), z - 2); game.In.atk = 1; if (i % 60 === 30) game.In.pet = 1; game.step(1 / 30); if (i % 12 === 0) await new Promise(r => setTimeout(r, 0)); } return Math.round((1e7 - f.hp) / D); }) });
    const hold = ['archer', 'mage'].includes(j); await J(async hold => { game.camS.yaw = game.me.ry + 2.2; const f = F0; for (let i = 0; i < 60; i++) { f.p.set(game.me.p.x + 1.6, game.me.p.y, game.me.p.z + 3); f.cd = 9; game.step(1 / 30); } game.In.atk = 1; if (hold) game.In.atkHeld = 1; for (let i = 0; i < (hold ? 26 : 5); i++) { game.step(1 / 30); } game.In.atkHeld = 0; }, hold); await shot('직업-' + j);
  }
  const V = Object.values(R), a = V.reduce((x, y) => x + y) / 5; console.log('초당 피해', JSON.stringify(R)); ok('다섯 직업의 세기 차이가 20% 안이다', Math.max(...V) / Math.min(...V) <= 1.2);
  } if (only !== '세기') {
  // 대장간, 옷장, 직업 바꾸기
  { const s = oldSave(); s.money = 5000; s.lvl = 15; for (const k of Object.keys(s.inv)) s.inv[k] = 60; Object.assign(s.inv, { emerald: 60, iron: 60, gold: 60, silk: 60, horn: 60, wood: 60, dia: 60, bone: 60, core: 9 }); await K.open(s); }
  await J(() => game.wear.smith('arm')); await pg.waitForTimeout(900); await pg.locator('[data-k="1"]').click(); await pg.waitForTimeout(500); await show('대장간-무기'); await pg.locator('[data-m=look]').click(); await pg.waitForTimeout(600); await pg.locator('.wi').nth(2).click(); await pg.waitForTimeout(900); await show('대장간-옷');
  await pg.locator('[data-m=back]').click(); await pg.waitForTimeout(300); await pg.locator('.wi').nth(0).click(); await pg.waitForTimeout(700); await show('대장간-등'); await pg.setViewportSize({ width: 390, height: 844 }); await show('대장간-폰세로'); await pg.setViewportSize({ width: 844, height: 390 }); await show('대장간-폰가로'); await pg.setViewportSize({ width: 1280, height: 800 });
  const m0 = await J(() => game.S.money); await pg.locator('#wx').click(); await pg.waitForTimeout(1200); await run(0.6); ok('등에 다는 것을 사면 돈이 줄고 입는다', await J(() => !!game.S.gear.back && game.S.gear.have.length === 1) && await J(() => game.S.money) < m0); await shot('대장간-얻기'); await pg.waitForTimeout(900); await J(() => document.getElementById('item').click()); await run(0.5); await shot('대장간-입은모습');
  await J(() => game.wear.jobs()); await pg.waitForTimeout(500); await pg.locator('[data-j=rogue]').click(); await pg.waitForTimeout(900); await show('촌장-직업'); await pg.locator('#jx').click(); await pg.waitForTimeout(1200); await run(0.5); ok('직업을 바꾸고 무기 단계는 이어진다', await J(() => game.S.hero.job === 'rogue' && game.me.u.job === 'rogue' && game.S.cnt.job === 1));
  await J(() => game.save(1)); await pg.reload(); await pg.waitForFunction('window.ready', null, { timeout: 40000 }); ok('다시 열어도 직업과 장비가 남는다', await J(() => { const s = JSON.parse(localStorage.getItem('mouse-dragon-v1')).slots[0]; return s.hero.job === 'rogue' && !!s.gear.back; }));
  }
} catch (e) { K.fails.push('중단'); console.log('중단', String(e.stack || e).slice(0, 900)); try { await pg.screenshot({ path: 'tests/out/중단-hero.png' }); } catch {} }
await K.end();
