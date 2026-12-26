// 시험들을 함께 돌린다(걸리는 시간이 줄어든다)
import { spawn } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), go = f => new Promise(r => { let o = ''; const p = spawn(process.execPath, [path.join(D, f)], { env: process.env }); p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('close', c => { console.log(`\n[${f}]\n` + o.trim()); r(c); }); });
const R = await Promise.all(['smoke.mjs', 'mines.mjs', 'rules.mjs', 'net.mjs'].map(go)); console.log(R.some(Boolean) ? '\n실패가 있습니다' : '\n시험 모두 통과'); process.exit(R.some(Boolean) ? 1 : 0);
