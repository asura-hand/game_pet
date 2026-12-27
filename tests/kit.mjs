// 시험에 함께 쓰는 도구: 게임을 열고, 시간을 흘려보내고, 화면을 찍는다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright-core'; import { serve } from '../tools/serve.mjs'; import { OPEN } from '../js/again.js';
export const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out'); fs.mkdirSync(OUT, { recursive: true }); export const HERE = path.dirname(fileURLToPath(import.meta.url));
export async function kit(PORT, { w = 844, h = 390, touch = true, again = 0 } = {}) {
  const Q = again ? '?again=1' : '', KEY = again && !OPEN ? 'dragon-again-test' : 'mouse-dragon-v1'; const srv = await serve(PORT), errs = [], fails = [], ok = (n, v, why) => { console.log(v ? "통과" : "실패", n, !v && why ? "(" + String(why).slice(0, 300) + ")" : ""); if (!v) fails.push(n); return v; };
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), pg = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch })).newPage(); pg.setDefaultTimeout(20000); await pg.addInitScript(k => { window.saveKey = k; }, KEY); await pg.addInitScript(() => { try { window.noTale = 1; window.noGuide = 1; window.noProbe ??= 1; sessionStorage.setItem('glcheck', 1); } catch { } });
  pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600))); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text().slice(0, 600)); });
  const J = (f, a) => pg.evaluate(f, a), run = s => pg.evaluate(async s => { for (let i = 0; i < s * 30; i++) { game.step(1 / 30); await null; await null; if (i % 6 === 5) await new Promise(r => setTimeout(r, 1)); } }, s);
  const shot = async (n, raw) => { if (!raw) await J(() => { game.step(0.001); game.draw(); game.draw(); /* 순간이동 바로 뒤의 첫 장은 뼈대가 옛 자리에 있다 */ }); await pg.waitForTimeout(80); await pg.screenshot({ path: path.join(OUT, n + '.png') }); };
  // 저장을 첫 칸에 넣고 바로 연다
  const open = async (S, slot = 0) => { if (!S) { await pg.goto(`http://localhost:${PORT}/${Q}`); await pg.waitForFunction('window.ready', null, { timeout: 40000 }); } else { /* 저장만 넣을 때는 가벼운 파일을 연다: 게임을 두 번 여는 시간을 아끼고, 한 탭에서 게임을 열여섯 번쯤 열면 크롬 탭이 꺼지는 것도 피한다 */ await pg.goto(`http://localhost:${PORT}/manifest.webmanifest`); await J(([S, i, K]) => { const s = [null, null, null, null]; s[i] = S; localStorage.setItem(K, JSON.stringify({ slots: s })); sessionStorage.setItem('go', i); }, [S, slot, KEY]); await pg.goto(`http://localhost:${PORT}/${Q}`); await pg.waitForFunction("window.ready && game.mode === 'play'", null, { timeout: 40000 }); } await J(() => game.loop(false)); await pg.waitForTimeout(900); };
  const end = async () => { ok('오류가 없다', !errs.length); errs.slice(0, 12).forEach(e => console.log('  ', e)); await b.close(); srv.close(); console.log(fails.length ? `실패 ${fails.length}개` : '모두 통과'); process.exit(fails.length ? 1 : 0); };
  return { pg, J, run, shot, ok, open, end, errs, fails, PORT };
}
// 빈 칸을 눌러 나온 시작 장면을 건너뛰고 인물 고르기까지 간다
export const past = async pg => { await pg.waitForFunction("game.mode === 'opening'", null, { timeout: 60000 }); await pg.evaluate(() => { game.loop(true); document.getElementById('opX').click(); }); await pg.waitForFunction("!document.getElementById('make').hidden && document.getElementById('op').hidden", null, { timeout: 40000 }); await pg.waitForTimeout(500); await pg.evaluate(() => game.loop(false)); };
// 저장 코드(DRAGON1.) → 저장
export const unpack = t => JSON.parse(Buffer.from(t.replace(/\s+/g, '').split('.')[2], 'base64').toString('utf8'));
export const oldSave = () => JSON.parse(fs.readFileSync(path.join(HERE, 'old-save.json'), 'utf8')).slots[0];
export const mapy = () => { for (const f of ['../local/mapy.txt']) { const p = path.join(HERE, f); if (fs.existsSync(p)) return unpack(fs.readFileSync(p, 'utf8')); } return null; };
