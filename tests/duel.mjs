// 펫 대결 계산 시험(화면 없음). node tests/duel.mjs
import { PETS } from '../js/petbook.js'; import { fighter, duel, odds } from '../js/duel.js';
let bad = 0; const ok = (n, c) => { console.log((c ? '통과 ' : '실패 ') + n); if (!c) bad++; }, pc = x => Math.round(x * 100);
const myth = PETS.filter(p => p.line === 'myth').map(p => p.id), grown = PETS.filter(p => p.st === 3 && p.line !== 'myth' || p.id === 'dragon').map(p => p.id);
for (const lv of [30, 50]) {
  const T = grown.map(g => [g, myth.map(m => odds(fighter(g, lv), fighter(m, lv), 300))]), av = T.map(([g, l]) => [g, l.reduce((a, b) => a + b) / l.length]), all = T.flatMap(([g, l]) => l.map((v, i) => [g, myth[i], v])).sort((a, b) => a[2] - b[2]), mv = myth.map((m, i) => [m, T.reduce((s, q) => s + 1 - q[1][i], 0) / T.length]);
  console.log(`레벨 ${lv} 다 자란 펫의 평균:`, av.map(q => q[0] + ' ' + pc(q[1])).join(', ')); console.log('신수의 평균:', mv.map(q => q[0] + ' ' + pc(q[1])).join(', ')); console.log('가장 불리', all.slice(0, 4).map(q => q[0] + '>' + q[1] + ' ' + pc(q[2])).join(', '), '| 가장 유리', all.slice(-4).map(q => q[0] + '>' + q[1] + ' ' + pc(q[2])).join(', '));
  ok(`레벨 ${lv}: 어느 짝이든 20~80%`, all[0][2] >= 0.2 && all.at(-1)[2] <= 0.8); ok(`레벨 ${lv}: 신수가 평균으로는 조금 세다`, mv.reduce((s, q) => s + q[1], 0) / mv.length > 0.5);
}
const a = fighter('fire3', 30), b = fighter('azure', 30), x = duel(a, b, 77), y = duel(a, b, 77); ok('같은 씨앗은 같은 결과', JSON.stringify(x) === JSON.stringify(y)); ok('씨앗이 다르면 달라진다', JSON.stringify(x) !== JSON.stringify(duel(a, b, 78)));
let T = []; for (let i = 0; i < 300; i++) T.push(duel(a, b, i).t); T.sort((p, q) => p - q); console.log('걸리는 시간', T[15], T[150], T[284]); ok('대결은 10~50초 안에 끝난다', T[15] >= 8 && T[284] < 50);
ok('속성이 좋으면 더 자주 이긴다', odds(fighter('sea3', 30), fighter('fire3', 30), 600) > odds(fighter('fire3', 30), fighter('sea3', 30), 600) + 0.05);
ok('레벨이 높으면 이긴다', odds(fighter('fire3', 40), fighter('fire3', 30), 400) > 0.8); ok('아기는 어른을 이기기 어렵다', odds(fighter('fire1', 30, 1), fighter('fire3', 30, 3), 400) < 0.15); ok('훈련한 펫이 유리하다', odds(fighter('fire3', 30, 3, { pow: 8, spd: 8, skl: 8 }), fighter('fire3', 30), 600) > 0.55);
ok('모든 펫이 겨룰 수 있다', PETS.every(p => { const r = duel(fighter(p.id, 20), fighter('fire3', 20), 5); return Number.isFinite(r.hp[0]) && Number.isFinite(r.hp[1]) && r.log.length > 3; }));
console.log(bad ? `실패 ${bad}개` : '모두 통과'); process.exit(bad ? 1 : 0);
