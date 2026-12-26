// 시험 화면 여러 장을 한 장으로 모은다: node tests/sheet.mjs 나올이름:칸수:그림,그림 ...
import fs from 'node:fs'; import { chromium } from 'playwright-core'; import { OUT } from './kit.mjs'; import path from 'node:path';
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), pg = await b.newPage({ viewport: { width: 1560, height: 400 } });
for (const a of process.argv.slice(2)) { const [o, n, l] = a.split(':'); await pg.setContent(`<body style="margin:0;background:#222;display:grid;gap:3px;align-items:start;grid-template-columns:repeat(${n},1fr)">${l.split(',').map(f => { const p = path.join(OUT, f + '.png'); return fs.existsSync(p) ? `<img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(p).toString('base64')}">` : `<p style="color:#fff">${f} 없음</p>`; }).join('')}`); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(OUT, o + '.png'), fullPage: true }); }
await b.close();
