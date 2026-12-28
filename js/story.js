// 이야기의 문: 장면은 memory.js(기억과 날개), dusk.js(물든 시온), finale.js(마지막 싸움), opening.js(시작)에 있고, 다른 파일은 여기로 들어온다
import * as Mem from './memory.js'; import * as Dusk from './dusk.js'; export { play, pending, open, album, busy } from './memory.js';
// 조용해지면 아직 못 본 기억이나 물든 시온을 보여 준다
export const tickStory = () => Mem.tickStory() || Dusk.tickStory();
