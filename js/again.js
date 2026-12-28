// 이야기 '드래곤 어게인'으로 들어가는 문. 다 만들어 활짝 열었다
//  OPEN 이 false 이면 주소 뒤에 ?again=1 을 붙였을 때만 열린다. 닫혀 있는 동안의 시험 저장은 다른 이름에 두고 인터넷에 올리지 않는다(가족의 저장에 닿지 않게)
export const OPEN = true;
export const ON = OPEN || /[?&]again=1(&|$)/.test(globalThis.location?.search || ''), TEST = ON && !OPEN;
export const KEY = TEST ? 'dragon-again-test' : 'mouse-dragon-v1', TITLE = '드래곤 어게인', SUB = '내 용이 작아졌다';
// 이야기에 나오는 이름. 여기만 고치면 모두 바뀐다
export const FRIEND = '시온', WHITE = '하늬', FOE = '녹스';
