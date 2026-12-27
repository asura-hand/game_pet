// 공개하기 바로 전에: npm run stamp. 설정 화면에 보이는 판 날짜를 지금(한국 시각)으로 바꾼다
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const f = fileURLToPath(new URL('../js/ver.js', import.meta.url)), p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(q => [q.type, q.value])), v = `${+p.month}월 ${+p.day}일 ${p.hour}:${p.minute}`;
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/VER = '.*?'/, `VER = '${v}'`)); console.log('판', v);
