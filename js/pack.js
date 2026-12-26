// 외부 모형(models/) 불러오기. 쓸 때만 받고, 한 번 받은 것은 다시 받지 않는다. 목록은 models/index.json
import * as THREE from 'three'; const ROOT = new URL('../models/', import.meta.url).href, got = {}; let list = null;
export const index = () => list ??= fetch(ROOT + 'index.json').then(r => { if (!r.ok) throw Error('models/index.json'); return r.json(); }).catch(e => { list = null; throw e; });
// 불러오는 도구도 처음 쓸 때 받는다(첫 화면을 가볍게)
let L = null, clone = null; const tool = () => L ||= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'), import('three/addons/utils/SkeletonUtils.js')]).then(([g, m, s]) => { clone = s.clone; return new g.GLTFLoader().setMeshoptDecoder(m.MeshoptDecoder); }).catch(e => { L = null; throw e; });
export const load = f => got[f] ??= tool().then(l => l.loadAsync(ROOT + f)).catch(e => { delete got[f]; throw e; });
// 게임에서 쓰는 이름 → 묶음마다 다른 동작 이름. 앞에서부터 있는 것을 쓴다
const SAME = { idle: ['Idle', 'Flying_Idle', 'Idle_A'], move: ['Run', 'Walk', 'Fast_Flying', 'Gallop', 'Running_A', 'Flying_Idle'], walk: ['Walk', 'Flying_Idle', 'Walking_A'], attack: ['Weapon', 'Punch', 'Bite_Front', 'Headbutt', 'Attack', 'Melee_1H_Attack_Chop'], attack2: ['Punch', 'Jump', 'Headbutt', 'Melee_2H_Attack_Spin'], hit: ['HitReact', 'HitRecieve', 'Idle_HitReact_Left', 'Hit_A'], die: ['Death', 'Death_A'], jump: ['Jump', 'Jump_Full_Short'], eat: ['Eating'], cheer: ['Yes', 'Dance', 'Wave', 'Cheering'] };
const ONCE = /attack|weapon|punch|bite|headbutt|hit|death|die|throw|shoot|release|spawn|awaken|resurrect|summon|raise|jump(?!_idle)|dodge|taunt|use_item|pickup|interact/i;
class Actor { // o 를 장면에 넣고, 매 순간 update(dt)
  constructor(gltf, clips) { this.o = clone(gltf.scene); this.mx = new THREE.AnimationMixer(this.o); this.clips = {}; for (const c of clips) this.clips[c.name] = c; this.now = null; this.o.traverse(e => { if (e.isMesh) { e.castShadow = true; e.receiveShadow = true; e.frustumCulled = false; } }); }
  find(n) { return this.clips[n] || (SAME[n] || []).map(k => this.clips[k]).find(Boolean) || null; }
  has(n) { return !!this.find(n); } length(n) { return this.find(n)?.duration || 0; }
  play(n, { fade = 0.15, speed = 1, loop, again = false } = {}) { const c = this.find(n); if (!c) return null; const a = this.mx.clipAction(c); if (this.now === a && !again) { a.timeScale = speed; return a; } const one = loop === undefined ? ONCE.test(c.name) : !loop; a.reset().setLoop(one ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = one; a.timeScale = speed; a.play(); if (this.now && this.now !== a) a.crossFadeFrom(this.now, fade, false); this.now = a; return a; }
  update(dt) { this.mx.update(dt); }
  hold(side, o) { const h = this.o.getObjectByName('handslot' + side) || this.o.getObjectByName('handslot.' + side); if (h) { h.clear(); if (o) h.add(o); } return !!h; } // side 는 r 또는 l
  free() { this.mx.stopAllAction(); this.mx.uncacheRoot(this.o); } }
// 한 번 받아 두고, 세울 때는 기다리지 않고 바로 찍어 낸다: const f = await prepare(id); const a = f()
export async function prepare(id, P) { const I = await index(); if (!P) { const g = await load(I.monsters[id].file); return () => new Actor(g, g.animations); } const [g, ...c] = await Promise.all([load(I.people[id].file), ...P.sets.map(s => load(I.clips[s].file))]), C = c.flatMap(x => x.animations), r = P.right && await prop('weapons', P.right), l = P.left && await prop('weapons', P.left); return () => { const a = new Actor(g, C); if (r) a.hold('r', r.clone(true)); if (l) a.hold('l', l.clone(true)); return a; }; }
export async function monster(id) { const m = (await index()).monsters[id], g = await load(m.file); return new Actor(g, g.animations); }
export async function animal(id) { const m = (await index()).animals[id], g = await load(m.file); return new Actor(g, g.animations); }
// 해골과 모험가. sets 는 받을 동작 묶음(general, movement_basic, movement_advanced, combat_melee, combat_ranged, special, tools, simulation)
export async function person(id, { sets = ['general', 'movement_basic', 'combat_melee'], right, left } = {}) { const I = await index(), [g, ...c] = await Promise.all([load(I.people[id].file), ...sets.map(s => load(I.clips[s].file))]), a = new Actor(g, c.flatMap(x => x.animations)); if (right) a.hold('r', await prop('weapons', right)); if (left) a.hold('l', await prop('weapons', left)); return a; }
// 물건 하나 꺼내기. 많이 놓을 때는 geometry 와 material 을 InstancedMesh 로 옮겨 쓴다
export async function prop(pack, name) { const g = await load((await index()).props[pack].file), o = g.scene.getObjectByName(name); if (!o) throw Error(pack + ' 에 ' + name + ' 이(가) 없습니다'); const c = o.clone(true); c.position.set(0, 0, 0); c.traverse(e => { if (e.isMesh) e.castShadow = e.receiveShadow = true; }); return c; }
