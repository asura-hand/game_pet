// 버전(큰 변화.새 내용.고침)과 공개한 날짜, 만든 사람. 버전과 날짜는 npm run stamp 가 바꾼다. 손으로 고치지 않는다
export const VER = '1.10.1', DAY = '12월 31일 00:45', BY = 'Created by Mapy';
// 불러오는 화면과 첫 화면의 .by 자리에 채운다. 다른 파일을 기다리지 않고 먼저 나오게 index.html 이 이 파일을 따로 부른다
if (globalThis.document) for (const e of document.querySelectorAll('.by')) { e.firstElementChild.textContent = BY; e.lastElementChild.textContent = 'v' + VER; }
