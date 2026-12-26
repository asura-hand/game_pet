// 모든 모듈이 함께 보는 상태
import { V3 } from './engine.js';
export const G = window.game = { S: null, foes: [], fires: [], timers: [], objs: [], winds: [], fishes: [], safe: [], live: [], pads: [], mode: 'title', race: null, arena: null };
export const me = { p: new V3(), vx: 0, vz: 0, vy: 0, ry: 0, st: 'ground', t: 0, stam: 100, tired: 0, inv: 0, combo: 0, o: null, u: null, top: 0, fallY: 0, safe: new V3(), buff: {}, k: 1 };
export const pet = { p: new V3(), ry: 0, v: 0, vy: 0, o: null, u: null, id: '', cd: 0, act: null, hide: 0, t: 0 }; G.me = me; G.pet = pet;
// 글자로 바꿔 둔 파일을 원래 숫자 덩어리로 되돌린다
export async function bin(u) { const r = await fetch(u); if (!r.ok) throw new Error('파일을 받지 못했습니다'); const s = atob(await r.json()), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
