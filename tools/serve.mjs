// 내 컴퓨터에서 게임을 열어 보는 작은 서버: npm start
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export function serve(port) {
  const s = http.createServer((q, r) => { let p; try { p = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0]))); } catch { r.writeHead(400).end(); return; } if (p !== ROOT && !p.startsWith(ROOT + path.sep)) { r.writeHead(403).end(); return; } if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404).end('없음'); return; } r.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(b); }); });
  return new Promise((ok, no) => { s.on('error', no); s.listen(port, () => ok(s)); });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const port = +process.env.PORT || 8080; await serve(port); console.log(`이 컴퓨터에서: http://localhost:${port}`); for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`같은 와이파이의 휴대폰, 태블릿에서: http://${l.address}:${port}`); console.log('끝내려면 Ctrl + C'); }
