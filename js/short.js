// 짧은 저장 이름: "저장 코드로 이어하기"에 mapy 처럼 짧은 이름을 넣으면 saves/이름.txt 의 저장 코드를 대신 넣어 준다
const go = document.getElementById('codeGo'), box = document.getElementById('code'), msg = document.getElementById('codeE');
box.setAttribute('autocapitalize', 'off'); box.setAttribute('autocorrect', 'off'); box.setAttribute('spellcheck', 'false');
go.addEventListener('click', async e => {
  const k = box.value.replace(/\s+/g, '').toLowerCase(); if (!/^[a-z0-9-]{2,20}$/.test(k)) return; // 긴 코드는 원래 방식 그대로
  e.stopImmediatePropagation(); e.preventDefault(); msg.textContent = '불러오는 중...';
  try { const r = await fetch(`./saves/${k}.txt`, { cache: 'no-cache' }); if (!r.ok) throw 0; const t = (await r.text()).trim(); if (!t.startsWith('DRAGON1.')) throw 0; box.value = t; go.click(); box.value = ''; }
  catch { msg.textContent = navigator.onLine === false ? '인터넷 연결을 확인해 주세요.' : '그런 이름의 저장이 없습니다. 글자를 다시 확인하세요.'; }
}, true);
