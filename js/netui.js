// 인터넷 저장 화면: 숫자판, 두 저장 고르기
import { petN } from './ui.js'; import { $ } from './engine.js'; import { FORMS, won } from './rules.js'; import * as Net from './net.js'; import * as Snd from './audio.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const box = () => { const b = $('net'); b.replaceChildren(); b.hidden = false; const c = el('div', 'nb'); b.append(c); return c; }, shut = () => { $('net').hidden = true; $('net').replaceChildren(); };
export const MSG = { off: '인터넷에 연결되지 않았습니다. 잠시 뒤에 다시 해 주세요.', wait: '여러 번 틀려서 쉬는 중입니다. 몇 분 뒤에 다시 해 주세요.', have: '이미 있습니다. 다른 숫자로 정해 주세요.', none: '이름이나 숫자가 맞지 않거나, 아직 숫자를 정하지 않은 저장입니다. 놀던 기기의 첫 화면에서 숫자 정하기를 먼저 해 주세요.', bad: '저장을 올리지 못했습니다. 기기에는 저장되어 있습니다.' };
// 이어하기 칸에 쓴 것을 알아서 나눈다. 답: { code } 저장 코드, { tries: [[이름, 숫자]] } 차례로 열어 볼 것, { err } 모자란 것
// 숫자판에 넣은 숫자가 있으면 그대로 쓴다(이름이 숫자로 끝날 수도 있다). 없으면 이름 뒤의 마지막 숫자 넷을 뗀다
export function split(text, pin = '') {
  const t = text.replace(/\s+/g, '').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)); if (/^dragon1\./i.test(t)) return { code: t };
  const m = t.match(/^(.+)(\d{4})$/); if (!t || !pin && /^\d{4}$/.test(t)) return { err: '이름을 먼저 써 주세요.' };
  if (pin.length === 4) return { tries: [[text.trim(), pin], ...(m && m[2] === pin ? [[m[1], pin]] : [])] }; // 이름1234 를 쓰고 숫자판에도 1234 를 넣은 때
  return !pin && m ? { tries: [[m[1], m[2]]] } : { err: '숫자 4자리를 모두 넣어 주세요.' };
}
let miss = 0, until = 0; // 틀린 횟수와 쉬는 시각(창고 쪽 규칙도 따로 기다리게 한다)
// 숫자판. name 이 없으면 이름도 묻는다(이어하기: f 는 split 의 답을 받는다). f(이름, 숫자) 는 알림 글자(실패)나 빈 값(성공)을 돌려준다
export function pad({ title, name, go, skip, note, f }) {
  return new Promise(done => {
    const c = box(), a = el('div', 'na'), k = el('div', 'nk'); c.append(a, k); a.append(el('h2', '', title)); let pin = '', busy = 0, tm = 0; const end = v => { clearInterval(tm); document.removeEventListener('keydown', kd); shut(); done(v); };
    let inp = null; if (name === undefined) { inp = el('input'); inp.id = 'netName'; inp.placeholder = '이름'; inp.enterKeyHint = 'go'; inp.oninput = () => { if (until <= Date.now()) m.textContent = ''; show(); }; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('aria-label', '이름'); a.append(inp); inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { inp.blur(); if (split(inp.value, pin).err) show(); else ok.click(); } }; } else a.append(el('p', 'nn', name));
    const d = el('div', 'nd'); d.setAttribute('aria-label', '숫자 4자리'); for (let i = 0; i < 4; i++) d.append(el('i')); a.append(d); const m = el('p', 'nm', note || ''); m.setAttribute('role', 'status'); a.append(m); if (!inp) a.append(el('p', 'nw', '실명이나 은행 비밀번호는 쓰지 마세요.'));
    const row = el('div', 'nr'), x = el('button', '', '닫기'); x.id = 'netX'; x.onclick = () => { if (!busy) end(null); }; row.append(x); if (skip) { const s = el('button', '', skip); s.id = 'netSkip'; s.onclick = () => { if (!busy) end('skip'); }; row.append(s); } a.append(row);
    const show = () => { const q = inp && !pin ? split(inp.value) : {}, au = q.tries?.[0][1] || ''; [...d.children].forEach((e, i) => { e.textContent = pin[i] || au[i] || ''; e.classList.toggle('on', !au && i === pin.length); }); d.classList.toggle('off', !!q.code); ok.disabled = !!busy || !inp && pin.length < 4; }; // 이름에 붙여 쓴 숫자는 칸에 나눠 보여 준다
    const put = n => { if (busy) return; Snd.play('tap'); pin = n === 'x' ? pin.slice(0, -1) : (pin + n).slice(0, 4); show(); };
    for (const n of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0']) { const b = el('button', 'np', n === 'x' ? '지움' : n); b.dataset.k = n; b.onclick = () => put(n); k.append(b); }
    const ok = el('button', 'np go', go); ok.id = 'netGo'; k.append(ok);
    const rest = () => { const s = Math.ceil((until - Date.now()) / 1000); if (s > 0) { m.textContent = `${s}초 뒤에 다시 할 수 있습니다.`; ok.disabled = true; return true; } if (tm) { clearInterval(tm); tm = 0; m.textContent = ''; show(); } return false; };
    ok.onclick = async () => {
      if (busy || rest()) return; const nm = inp ? split(inp.value, pin) : name; if (nm.err) { m.textContent = nm.err; return; } inp?.blur(); busy = 1; show(); m.textContent = '잠시만 기다려 주세요.';
      let r; try { r = await f(nm, pin); } catch (e) { console.warn(e); r = 'bad'; } busy = 0; if (!r) { miss = 0; return end('ok'); } m.textContent = MSG[r] || r; if (r === 'none' || r === 'have') { pin = ''; } if (r === 'none' && ++miss >= 3) { until = Date.now() + (miss >= 5 ? 60000 : 10000); } show(); if (until > Date.now()) { const t = m.textContent; m.textContent = t + ' 잠시 쉬었다 해 주세요.'; ok.disabled = true; tm ||= setInterval(rest, 1000); }
    };
    const kd = e => { if (e.target === inp) return; if (/^\d$/.test(e.key)) put(e.key); else if (e.key === 'Backspace') put('x'); }; document.addEventListener('keydown', kd); show(); if (until > Date.now()) { rest(); tm = setInterval(rest, 1000); }
  });
}
const card = (t, s, at, k) => { const b = el('button', 'nc'); b.dataset.c = k; b.append(el('small', '', t), el('b', '', `Lv.${s.lvl} ${petN(s)}`), el('span', '', won(s.money)), el('span', '', `${s.day}일째`), el('em', '', at ? Net.clock(at) : '')); return b; };
// 두 기기의 저장이 갈라졌을 때: 레벨, 돈, 시각을 보고 고른다
export function choose(mine, theirs, at) {
  return new Promise(done => { const c = box(); c.classList.add('ask'); c.append(el('h2', '', `${mine.nick}: 어느 쪽으로 이어 할까요?`), el('p', 'nm', '두 기기의 저장이 서로 다릅니다.')); const g = el('div', 'ng'); g.append(card('이 기기의 저장', mine, mine.t, 'mine'), card('인터넷의 저장', theirs, theirs.t || at, 'theirs')); c.append(g, el('p', 'nw', '고르지 않은 저장도 하나는 남습니다. 설정에서 되돌릴 수 있습니다.')); g.querySelectorAll('button').forEach(b => { b.onclick = () => { Snd.play('tap'); shut(); done(b.dataset.c); }; }); });
}
// 숫자 정하기. 답: ok, skip, null
export const setPin = (i, name, S, o = {}) => pad({ title: '숫자 4자리 정하기', name, go: '정하기', note: '다른 기기에서 이 이름과 숫자로 이어 합니다.', ...o, f: async (n, p) => { const r = await Net.create(i, await Net.key(n, p), S()); return r === 'ok' ? '' : r; } });
