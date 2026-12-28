// 공개하기 바로 전에 버전과 날짜를 함께 바꾼다.  npm run stamp 새내용 | npm run stamp 고침 | npm run stamp 큰변화
//  인터넷에 공개된 버전에서 하나를 올리므로, 공개 전에 몇 번을 불러도 번호가 건너뛰지 않는다. 날짜는 한국 시각
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const f = fileURLToPath(new URL('../js/ver.js', import.meta.url)), cwd = fileURLToPath(new URL('..', import.meta.url)), git = (...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
export const pub = () => { try { git('fetch', '-q', 'origin', 'main'); } catch { console.log('인터넷에서 확인하지 못해, 마지막으로 받아 둔 공개 판을 봅니다'); } return /VER = '(\d+\.\d+\.\d+)'/.exec(git('show', 'origin/main:js/ver.js'))?.[1] || '1.3.0'; }; // 번호가 없던 마지막 공개 판이 1.3.0 이다
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const k = { 새내용: 1, 새: 1, new: 1, 고침: 2, fix: 2, 큰변화: 0, big: 0 }[process.argv[2]]; if (k === undefined) { console.log('무엇을 공개하나요?\n  npm run stamp 새내용   (가운데 번호를 올린다)\n  npm run stamp 고침     (끝 번호를 올린다)\n  npm run stamp 큰변화   (맨 앞 번호를 올린다)'); process.exit(1); }
  const v = pub().split('.').map((n, i) => i < k ? +n : i === k ? +n + 1 : 0).join('.'), p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(q => [q.type, q.value])), d = `${+p.month}월 ${+p.day}일 ${p.hour}:${p.minute}`;
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/VER = '.*?'/, `VER = '${v}'`).replace(/DAY = '.*?'/, `DAY = '${d}'`)); console.log(`버전 ${v}, ${d}`);
}
