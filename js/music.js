// 배경음악. music/*.m4a 는 실제 악기 녹음으로 만든 이 게임만의 곡이다. 상황을 알려 주면 알맞은 곡으로 부드럽게 넘어간다
//  init(AudioContext) 한 번 → 매 순간 scene({ boss, fight, spirit, inside, mine, title, fly, night, land }) → 짧은 곡은 sting('win' | 'evolve' | 'morning')
const ROOT = new URL('../music/', import.meta.url).href, PRE = 0.25; // 파일 앞뒤에 0.5초씩 이어 붙인 여유가 있다. 그 가운데서 되풀이해 이음매가 없다
let A, out, lp, list = null, now = null, vol = 0.5, want = '', wt = 0, hold = 0, low = 0; const buf = new Map(), left = {};
export const LAND = ['field', 'canyon', 'sakura', 'canyon', 'snow']; // 지역 번호(들판, 고원, 벚꽃, 협곡, 눈) → 낮의 곡
export function init(ctx) { if (A) return; A = ctx; out = A.createGain(); lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; out.gain.value = vol; out.connect(lp); lp.connect(A.destination); fetch(ROOT + 'index.json').then(r => r.json()).then(j => { list = j; }).catch(() => { }); }
export const setVol = v => { vol = v; if (out) out.gain.setTargetAtTime(v, A.currentTime, 0.1); };
export const muffle = on => { if (lp) lp.frequency.setTargetAtTime(on ? 900 : 18000, A.currentTime, 0.15); }; // 창을 열었을 때 멀리서 들리듯
// 곡을 풀어 둔 것은 크다(1분에 약 20MB). 최근 3곡만 들고 있는다
const load = k => { if (buf.has(k)) { const p = buf.get(k); buf.delete(k); buf.set(k, p); return p; } const p = fetch(ROOT + k + '.m4a').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((y, n) => A.decodeAudioData(b, y, n))).catch(e => { buf.delete(k); throw e; }); buf.set(k, p); for (const q of buf.keys()) { if (buf.size <= 3) break; if (q !== k && q !== now?.k) buf.delete(q); } return p; };
const bad = {}; export const ready = k => { if (!A || !list || vol <= 0 || performance.now() < (bad[k] || 0)) return Promise.resolve(0); return load(k).then(() => 1, () => { bad[k] = performance.now() + 30000; return 0; }); }; // 미리 받아 두기: 싸움이 벌어질 곳에 다가가면 ready('battle')
function stop(n, fade) { if (!n) return; const t = A.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + fade); n.s.stop(t + fade + 0.05); left[n.k] = (n.at + (t - n.t0)) % n.len; }
let seq = 0; export async function play(k, fade = 2.5) { if (!A || !list || now?.k === k) return; const id = ++seq; let b; try { b = await load(k); } catch { return; } if (id !== seq) return; const len = list[k].len, s = A.createBufferSource(), g = A.createGain(), t = A.currentTime + 0.03, at = /battle|boss/.test(k) ? 0 : left[k] || 0; stop(now, fade); s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + len; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (at || !/battle|boss/.test(k) ? fade : 0.15)); s.connect(g); g.connect(out); s.start(t, PRE + 0.25 + at); now = { k, s, g, t0: t, at, len }; }
export const quiet = (fade = 2) => { seq++; stop(now, fade); now = null; want = ''; };
// 짧은 곡: 배경음악을 잠깐 낮추고 한 번 들려준다
export async function sting(k) { if (!A || !list) return false; let b; try { b = await load(k); } catch { return false; } const s = A.createBufferSource(), t = A.currentTime, g = now?.g; s.buffer = b; s.connect(out); s.start(t); if (g) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.12, t, 0.15); g.gain.setTargetAtTime(1, t + list[k].len * 0.75, 0.8); } return true; }
// 상황 → 곡. 위에 있는 것이 먼저다. 잠깐 스치는 상황에는 바꾸지 않는다
export const pick = s => s.boss ? 'boss' : s.fight ? 'battle' : s.title ? 'title' : s.spirit ? 'spirit' : s.inside ? 'home' : s.mine ? 'mine' : s.fly ? 'fly' : s.night ? 'night' : s.town ? 'home' : LAND[s.land] || 'field';
const WAIT = { battle: 0.25, boss: 0, title: 0, home: 0.8, mine: 0.8, fly: 2.5, spirit: 0.8 };
export function scene(s, dt = 1 / 60) { if (!A || !list) return; const k = pick(s); hold = now?.k === 'battle' && k !== 'battle' && k !== 'boss' ? hold + dt : 0; if (k === now?.k) { want = k; wt = 0; return; } if (k !== want) { want = k; wt = 0; } wt += dt; if (now?.k === 'battle' && k !== 'boss' && hold < 4) return; if (now && wt < (WAIT[k] ?? 3)) return; if (low === k) return; low = k; play(k, k === 'battle' || k === 'boss' ? 0.6 : 2.8).finally(() => { low = 0; }); }
export const state = () => ({ now: now?.k, want, held: [...buf.keys()] });
