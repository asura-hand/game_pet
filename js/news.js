// 첫 화면의 버전: 누르면 새로워진 점, 인터넷에 더 새 버전이 있으면 받기 버튼. 놀이 중에는 아무것도 하지 않는다. 저장은 건드리지 않는다
import { VER } from './ver.js';
// 새 버전을 공개할 때마다 맨 앞에 더한다. 두세 줄만, 아이도 읽을 수 있게. 이야기의 결말은 적지 않는다
export const NEWS = [
  ['1.10.1', ['화면이 까맣게 꺼지거나 납작하게 눌리면 저절로 고쳐져요. 하던 곳은 저장돼요.', '절벽에서 뛰어오르기를 누르면 길게 뛰어 다시 벽을 잡아요. 가족 섬의 새 이름은 친구섬이에요.', '비와 눈 밟는 소리, 느낌표만 띄우던 거북, 이야기 영상에서 용을 탄 자세를 고쳤어요.']],
  ['1.10.0', ['주인공이 더 귀여워졌어요. 키가 조금 작아졌어요.', '걷기, 달리기, 점프, 구르기가 진짜 사람처럼 자연스러워졌어요. 팔과 어깨도 함께 움직여요.', '절벽은 손과 발로 벽을 짚으며 올라가요. 무기마다 드는 모습도 달라요.']],
  ['1.9.0', ['주인공이 새로 태어났어요. 얼굴, 머리, 눈, 옷색을 골라 보세요. 집 거울에서 바꿀 수 있어요.', '옷 여덟 가지와 무기가 새로워졌어요. 날개는 망토로 바뀌었어요(힘은 그대로).', '그림이 선명해지고 다 자란 용이 늠름해졌어요. 첫 화면에서 홈 화면에 설치할 수도 있어요.']],
  ['1.8.0', ['친구와 대결을 나란히 서서 함께 볼 수 있어요. 그 자리에서 바로 겨룰 수도 있어요.', '친구섬 바닷가를 한 바퀴 도는 펫 달리기가 생겼어요.', '셋을 세고 함께 사진을 찍고, 물장난과 눈뭉치 놀이도 해 보세요.']],
  ['1.7.0', ['친구섬에서 숨바꼭질을 할 수 있어요. 통이나 덤불로 변신해서 숨어 보세요.', '혼자여도 섬 친구들이 함께 놀아 줘요. 모닥불 옆의 종을 쳐 보세요.']],
  ['1.6.0', ['친구가 같은 때에 섬에 오면 서로의 움직이는 모습이 보여요.', '손뼉을 마주치고, 함께 춤추고, 펫과 배를 같이 타 보세요.', '말하기와 그림말로 이야기할 수 있어요.']],
  ['1.5.1', ['화면의 글과 단추가 서로 겹치던 것을 고쳤어요.', '처음 하는 사람에게 안내가 하나씩 차근차근 나와요.']],
  ['1.5.0', ['폭풍 바다를 건너면 불씨섬의 화산에 오를 수 있어요. 뜨거운 바람을 타고 날아 보세요.', '화산왕 부글이 기다려요. 뜨거우니까 물로 식혀 주세요.', '불꽃도롱뇽과 별가오리, 흑요석 무기와 화산 갑옷이 생겼어요.']],
  ['1.4.0', ['바다 건너 불씨섬이 열렸어요. 큰잎 밀림과 오래된 유적을 찾아가 보세요.', '앵무새, 원숭이, 수달과 친구가 될 수 있어요.', '산호로 만든 무기 다섯 가지와 새 옷 두 벌이 생겼어요.']],
  ['1.3.0', ['친구의 펫과 겨루는 대결장이 생겼어요.', '작전 셋 가운데 하나를 골라 내 펫을 응원해 주세요.']],
  ['1.2.0', ['친구와 같은 섬에 함께 건물을 지을 수 있어요.', '우편으로 선물을 보내고, 섬에 보물을 숨겨 찾기 놀이도 해 보세요.']],
  ['1.1.0', ['배를 타고 바다로 나갈 수 있어요. 큰 배로 고치면 더 멀리 가요.', '바다 건너에 친구섬이 생겼어요.']],
  ['1.0.0', ['새 이야기 드래곤 어게인이 시작돼요. 하늘에서 가장 세던 내 용이 생쥐가 되었어요.', '잃어버린 기억을 하나씩 찾아보세요.', '키우던 펫과 가진 것은 그대로예요.']]];
const $ = i => document.getElementById(i), num = v => v.split('.').reduce((a, n) => a * 1000 + +n, 0), home = () => !!$('title') && !$('title').hidden && globalThis.game?.mode === 'title';
export const newer = (a, b) => num(a) > num(b);
export function show() {
  if ($('news')) return; const e = document.createElement('div'); e.id = 'news'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '새로워진 점');
  e.innerHTML = `<section><header><h2>새로워진 점</h2><button>닫기</button></header><div>${NEWS.filter(q => !newer(q[0], VER)).map(([v, l], i) => `<h3>v${v}${i ? '' : ' <em>지금 버전</em>'}</h3><ul>${l.map(t => `<li>${t}</li>`).join('')}</ul>`).join('')}</div></section>`;
  e.onclick = q => { if (q.target === e || q.target.tagName === 'BUTTON') e.remove(); }; document.body.append(e);
}
// ---------- 더 새 버전 ---------- 인터넷이 없거나 늦으면 조용히 넘어간다
const GOT = 'dragon-got', get = async (u, o, ms = 8000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { ...o, signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.text(); } finally { clearTimeout(t); } };
let next = '', last = 0; const wide = async () => /VER = '(\d+\.\d+\.\d+)'/.exec(await get('./js/ver.js?t=' + Date.now(), { cache: 'no-store' }))?.[1] || '';
export async function check() {
  if (!home() || performance.now() - last < 60000 && last) return; last = performance.now(); let v = ''; try { v = await wide(); } catch { return; } /* 한 번 받았는데도 옛것이 열리면(중간 창고가 아직 옛것일 때) 다시 권하지 않는다 */ let got = ''; try { got = sessionStorage.getItem(GOT) || ''; } catch { }
  next = v && newer(v, VER) && v !== got ? v : ''; const b = $('fresh'); b.hidden = !next; b.textContent = '새 버전이 나왔어요. 눌러서 받기'; b.onclick = take;
}
// 쓰는 파일을 모두 새로 받아 둔 다음 다시 연다. 하나라도 못 받으면 다시 열지 않는다(옛것과 새것이 섞이지 않게)
async function take() {
  const b = $('fresh'), v = next; if (!v || b.disabled) return; b.disabled = true; b.textContent = '새 버전을 받는 중';
  try { const seen = new Set(), pull = async u => { if (seen.has(u)) return; seen.add(u); const s = await get(u, { cache: 'reload' }, 30000); if (u.endsWith('.js')) await Promise.all([...s.matchAll(/['"]\.\/([\w.-]+\.js)['"]/g)].map(m => pull('./js/' + m[1]))); }; await Promise.all(['./', './css/style.css', './js/main.js', './js/ver.js'].map(pull)); if (location.search) await get(location.href, { cache: 'reload' }); if (!home()) return; try { sessionStorage.setItem(GOT, v); } catch { } location.reload(); }
  catch { b.disabled = false; b.textContent = '받지 못했어요. 잠시 뒤 다시 눌러 주세요'; }
}
