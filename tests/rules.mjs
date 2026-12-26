// 보안 규칙 시험: 목록 보기, 삭제, 이상한 저장, 숫자 맞혀 보기가 막히는지. LIVE=1 이면 진짜 창고에서 막히는 것만 확인한다
import crypto from 'node:crypto'; import { start, ready, REAL, DOCS } from './store.mjs';
const LIVE = !!process.env.LIVE; if (!LIVE && !ready) { console.log('건너뜀: 시험용 창고 프로그램이 없습니다(tests/store.mjs 설명 참고)'); process.exit(0); }
const db = LIVE ? { base: REAL, stop() { } } : await start(8395), fails = [], ok = (n, v) => { console.log(v ? '통과' : '실패', n); if (!v) fails.push(n); };
const hex = () => crypto.randomBytes(32).toString('hex'), S = v => ({ stringValue: v }), I = v => ({ integerValue: String(v) }), now = (...p) => p.map(fieldPath => ({ fieldPath, setToServerValue: 'REQUEST_TIME' }));
const call = async (m, u, b) => { const r = await fetch(db.base + u, { method: m, body: b && JSON.stringify(b) }), j = await r.json().catch(() => ({})); return { s: r.status, j }; }, commit = (...writes) => call('POST', DOCS + ':commit', { writes });
const body = (o = {}) => { const s = JSON.stringify({ v: 3, lvl: 7, money: 500, spirits: [], hero: { id: 'riya' }, nick: '시험', pad: 'x'.repeat(100), ...o.save }); return { s: S(s), p: S(''), v: I(3), lvl: I(7), money: I(500), r: I(1), ...o.f }; };
const tryKey = (n, id) => commit({ update: { name: `${DOCS}/t/${n}`, fields: { id: S(id) } }, updateMask: { fieldPaths: ['id'] }, updateTransforms: [...now('at'), { fieldPath: 'c', increment: I(1) }] });
const make = (n, id, v, f = body()) => commit({ update: { name: `${DOCS}/v/${v}`, fields: f }, updateTransforms: now('at'), currentDocument: { exists: false } }, { update: { name: `${DOCS}/t/${n}/s/${id}`, fields: { k: S(v) } }, updateTransforms: now('at'), currentDocument: { exists: false } });
const put = (v, f, extra = {}) => commit({ update: { name: `${DOCS}/v/${v}`, fields: f }, updateTransforms: now('at'), ...extra });
try {
  const n = hex(), id = hex(), v = hex();
  ok('시도를 적지 않으면 쪽지를 볼 수 없다', (await call('GET', `${DOCS}/t/${n}/s/${id}`)).s === 403);
  ok('시도를 적지 않으면 새로 만들 수 없다', (await make(n, id, v)).s === 403);
  ok('시도를 적을 수 있다', (await tryKey(n, id)).s === 200); ok('없는 저장은 없다고 나온다', (await call('GET', `${DOCS}/t/${n}/s/${id}`)).s === 404);
  for (const [t, f] of [['빈 저장', { s: S('') }], ['깨진 저장', { s: S('x'.repeat(200)) }], ['너무 큰 저장', { s: S('{"hero":' + 'x'.repeat(100001) + '}') }], ['레벨이 글자인 저장', { lvl: S('7') }], ['돈이 음수인 저장', { money: I(-1) }], ['모르는 항목이 든 저장', { zzz: I(1) }], ['다른 판의 저장', { v: I(2) }]]) ok(t + '은 올릴 수 없다', (await make(n, id, v, body({ f }))).s === 403);
  ok('저장 없이 쪽지만 만들 수 없다', (await commit({ update: { name: `${DOCS}/t/${n}/s/${id}`, fields: { k: S(v) } }, updateTransforms: now('at') })).s === 403);
  ok('새로 만들 수 있다', (await make(n, id, v)).s === 200);
  const g = await call('GET', `${DOCS}/t/${n}/s/${id}`); ok('맞는 숫자면 자리를 알려 준다', g.s === 200 && g.j.fields.k.stringValue === v); const d = await call('GET', `${DOCS}/v/${v}`); ok('자리를 알면 저장을 읽는다', d.s === 200 && d.j.fields.lvl.integerValue === '7');
  ok('같은 이름과 숫자로 덮어쓸 수 없다', (await make(n, id, hex())).s >= 400 && (await call('GET', `${DOCS}/t/${n}/s/${id}`)).j.fields.k.stringValue === v);
  for (const [t, u] of [['이름', `${DOCS}/t`], ['쪽지', `${DOCS}/t/${n}/s`], ['저장', `${DOCS}/v`]]) ok(t + ' 목록을 볼 수 없다', (await call('GET', u)).s === 403);
  for (const c of ['t', 's', 'v']) ok('찾기로도 볼 수 없다: ' + c, (await call('POST', DOCS + ':runQuery', { structuredQuery: { from: [{ collectionId: c, allDescendants: true }], limit: 5 } })).s === 403);
  ok('시도 기록은 볼 수 없다', (await call('GET', `${DOCS}/t/${n}`)).s === 403);
  for (const u of [`t/${n}`, `t/${n}/s/${id}`, `v/${v}`]) ok('지울 수 없다: ' + u.replace(/[0-9a-f]{60,}/g, '..'), (await commit({ delete: `${DOCS}/${u}` })).s === 403);
  const s1 = d.j.fields.s, next = body({ save: { lvl: 8 }, f: { lvl: I(8), p: s1, r: I(2) } });
  ok('바로 전 저장을 남기지 않으면 고칠 수 없다', (await put(v, { ...next, p: S('') , s: next.s })).s === 200 ? false : true);
  ok('번호를 건너뛰어 고칠 수 없다', (await put(v, { ...next, r: I(5) })).s === 403); ok('빈 저장으로 고칠 수 없다', (await put(v, { ...next, s: S('') })).s === 403);
  ok('옛 저장을 보고 고치면 막힌다', (await put(v, next, { currentDocument: { updateTime: '2020-01-01T00:00:00Z' } })).s >= 400); ok('제대로 고칠 수 있다', (await put(v, next, { currentDocument: { updateTime: d.j.updateTime } })).s === 200);
  ok('다른 곳에는 쓸 수 없다', (await commit({ update: { name: `${DOCS}/other/x`, fields: { a: I(1) } } })).s === 403);
  // 숫자 맞혀 보기
  const bad = []; for (let i = 0; i < 6; i++) bad.push((await tryKey(n, hex())).s); ok('다섯 번 넘게 시도하면 기다려야 한다', bad.includes(403) && bad.at(-1) === 403); ok('쉬는 동안은 맞는 숫자도 기다린다', (await tryKey(n, id)).s === 403 && (await call('GET', `${DOCS}/t/${n}/s/${id}`)).s === 403);
  const wrong = hex(), a = await commit({ verify: `${DOCS}/t/${n}/s/${id}`, currentDocument: { exists: true } }), b = await commit({ verify: `${DOCS}/t/${n}/s/${wrong}`, currentDocument: { exists: true } }); ok(`다른 길로도 맞는지 엿볼 수 없다(확인만 하기 ${a.s}, ${b.s})`, a.s === b.s && a.s !== 200);
  const w = i => commit({ update: { name: `${DOCS}/t/${n}/s/${i}`, fields: { k: S(v) } }, currentDocument: { exists: true } }), c1 = await w(id), c2 = await w(wrong); ok(`다른 길로도 맞는지 엿볼 수 없다(고치기 ${c1.s} ${c1.j.error?.status}, ${c2.s} ${c2.j.error?.status})`, c1.s === c2.s && c1.j.error?.status === c2.j.error?.status);
  const x = i => commit({ update: { name: `${DOCS}/t/${n}/s/${i}`, fields: { k: S(v) } }, currentDocument: { exists: false } }), x1 = await x(id), x2 = await x(wrong); ok(`다른 길로도 맞는지 엿볼 수 없다(만들기 ${x1.s} ${x1.j.error?.status}, ${x2.s} ${x2.j.error?.status})`, x1.s === x2.s && x1.j.error?.status === x2.j.error?.status);
  if (!LIVE) {
    const age = (c, sec, z) => db.admin('PATCH', `${DOCS}/t/${n}`, { fields: { id: S(hex()), c: I(c), at: { timestampValue: new Date(Date.now() - sec * 1000).toISOString() }, ...(z !== undefined && { z: { timestampValue: new Date(Date.now() - z * 1000).toISOString() } }) } });
    for (const [c, no, yes] of [[5, 50, 70], [10, 290, 310], [20, 1790, 1810]]) { await age(c, no); const p = (await tryKey(n, id)).s; await age(c, yes); ok(`${c}번 틀리면 ${Math.round(yes / 60)}분 기다린다`, p === 403 && (await tryKey(n, id)).s === 200); }
    const clr = i => commit({ update: { name: `${DOCS}/t/${n}`, fields: { id: S(i), c: I(0) } }, updateMask: { fieldPaths: ['id', 'c'] }, updateTransforms: now('at', 'z') });
    ok('맞게 열면 횟수가 지워진다', (await clr(id)).s === 200); await tryKey(n, id); ok('6시간 안에는 또 지울 수 없다', (await clr(id)).s === 403); await age(3, 5, 7 * 3600); await tryKey(n, wrong); ok('틀린 숫자로는 지울 수 없다', (await clr(wrong)).s === 403);
  }
} catch (e) { console.log('오류', e.stack || e); fails.push('오류'); } finally { db.stop(); }
console.log(fails.length ? `실패 ${fails.length}` : '규칙 시험 통과'); process.exit(fails.length ? 1 : 0);
