// 시험용 저장 창고: 내 컴퓨터에서 Firestore 흉내 프로그램을 firestore.rules 와 함께 켠다. 진짜 창고는 건드리지 않는다
// 필요한 것: 자바 25 와 cloud-firestore-emulator. ../_cache/tools 에 있거나 JAVA, FIRESTORE_JAR 로 알려 준다
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = [path.join(R, '../_cache/tools'), path.join(R, '../tools')].find(d => fs.existsSync(d + '/emu')) || path.join(R, '../_cache/tools'), ls = d => { try { return fs.readdirSync(d); } catch { return []; } };
const java = process.env.JAVA || ls(T + '/jre').map(d => path.join(T, 'jre', d, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')).find(f => fs.existsSync(f)), jar = process.env.FIRESTORE_JAR || ls(T + '/emu').filter(f => /^cloud-firestore-emulator.*\.jar$/.test(f)).map(f => path.join(T, 'emu', f)).pop();
export const ready = !!(java && jar), REAL = 'https://firestore.googleapis.com/v1/', DOCS = 'projects/gamepet-12feb/databases/(default)/documents';
export async function start(port) {
  const p = spawn(java, ['-Duser.language=en', '-Duser.country=US', '-jar', jar, '--host', '127.0.0.1', '--port', String(port), '--rules', path.join(R, 'firestore.rules')], { stdio: ['ignore', 'pipe', 'pipe'] }); let log = ''; p.stdout.on('data', d => { log += d; }); p.stderr.on('data', d => { log += d; });
  const base = `http://127.0.0.1:${port}/v1/`; for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { if (i > 150 || p.exitCode !== null) throw new Error('시험용 창고가 켜지지 않습니다\n' + log); await new Promise(r => setTimeout(r, 200)); } }
  // admin: 규칙을 건너뛰고 상황을 꾸민다(시간이 지난 척하기 등)
  const admin = (method, url, body) => fetch(base + url, { method, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(r => r.json());
  return { base, admin, log: () => log, stop: () => p.kill() };
}
