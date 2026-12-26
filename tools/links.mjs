// 파일끼리 주고받는 이름이 실제로 있는지 검사: npm run check
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../js'), src = {}, ex = {}; let bad = 0;
const names = s => { const o = new Set(); for (const m of s.matchAll(/export\s+(?:async\s+)?(?:function\*?|class)\s+(\w+)/g)) o.add(m[1]); for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) m[1].split(',').forEach(x => { const n = x.trim().split(/\s+as\s+/).pop(); if (n) o.add(n); }); return o; };
const all = await (async () => { const r = {}; for (const f of fs.readdirSync(D)) { src[f] = fs.readFileSync(path.join(D, f), 'utf8'); r[f] = names(src[f]); } return r; })();
// export const a = .., b = .. 처럼 한 줄에 여러 개인 경우: 괄호 밖의 쉼표 뒤 이름을 모은다
for (const f in src) { const s = src[f]; for (const m of s.matchAll(/export\s+(?:const|let|var)\s+/g)) { let i = m.index + m[0].length, d = 0, want = 1, q = ''; while (i < s.length) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; i++; continue; } if (want) { const w = /^\s*([\w$]+)/.exec(s.slice(i, i + 80)); if (w) { all[f].add(w[1]); i += w[0].length; } want = 0; continue; } if (c === "'" || c === '"' || c === '`') q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) want = 1; else if (c === ';' && !d) break; i++; } } }
for (const f in src) for (const m of src[f].matchAll(/(?:import|export)\s*\{([^}]*)\}\s*from\s*'\.\/([\w.]+)'/g)) for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/)[0]; if (n && !all[m[2]]?.has(n)) { console.log(`${f}: ${m[2]} 에 ${n} 이(가) 없습니다`); bad++; } }
// 화면 조각의 이름(id)이 처음 화면과 창에서 겹치면 버튼이 눌리지 않는다
{ const html = fs.readFileSync(path.join(D, '../index.html'), 'utf8'), ids = new Set([...html.matchAll(/\bid="([A-Za-z]\w*)"/g)].map(m => m[1])); for (const f in src) for (const m of src[f].matchAll(/\bid="([A-Za-z]\w*)"/g)) if (ids.has(m[1])) { console.log(`${f}: 이름 ${m[1]} 이(가) index.html 과 겹칩니다`); bad++; } }
console.log(bad ? `문제 ${bad}개` : '파일 연결 정상'); process.exitCode = bad ? 1 : 0;
