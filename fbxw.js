// FBX를 푸는 일은 큰 파일에서 10초 넘게 걸린다. 화면이 멈추지 않게 화면과 따로 도는 워커에서 푼다. 결과는 fbx.js가 다시 조립한다
globalThis.window??={innerWidth:1000,innerHeight:1000};
import * as T from './vendor/three/build/three.module.js';
import {FBXLoader} from './vendor/three/examples/jsm/loaders/FBXLoader.js';
import {compact} from './compact.js?v=12.24-18';
const EMPTY=new TextEncoder().encode('; FBXVersion: 7400\nObjects:  {\n}\n').buffer;
const plain=u=>Object.fromEntries(Object.entries(u).filter(([,v])=>['string','number','boolean'].includes(typeof v)));
function pack(root){const geos=[],gi=new Map,mats=[],mi=new Map,texs=[],ti=new Map,nodes=[],ni=new Map,skels=[],si=new Map,move=new Set;
 const at=a=>{if(a.isInterleavedBufferAttribute)throw Error('interleaved');move.add(a.array.buffer);return{a:a.array,s:a.itemSize,z:a.normalized,n:a.name}};
 const geo=g=>{if(gi.has(g))return gi.get(g);compact(g);const k=geos.length;gi.set(g,k);geos.push({name:g.name,at:Object.entries(g.attributes).map(([n,a])=>[n,at(a)]),mo:Object.entries(g.morphAttributes).map(([n,L])=>[n,L.map(at)]),rel:g.morphTargetsRelative,ix:g.index&&at(g.index),gr:g.groups});return k};
 const tex=t=>{if(!t)return-1;if(!ti.has(t)){ti.set(t,texs.length);texs.push({url:t.userData.url,name:t.name,ws:t.wrapS,wt:t.wrapT,r:t.repeat.toArray(),o:t.offset.toArray(),cs:t.colorSpace})}return ti.get(t)};
 const mat=m=>{if(!mi.has(m)){mi.set(m,mats.length);mats.push({type:m.type,name:m.name,color:m.color?.toArray(),tr:m.transparent,op:m.opacity,at:m.alphaTest,vc:m.vertexColors,map:tex(m.map)})}return mi.get(m)};
 root.traverse(o=>{ni.set(o,nodes.length);nodes.push(null)});
 root.traverse(o=>{const n={t:o.isSkinnedMesh?'SkinnedMesh':o.isMesh?'Mesh':o.isLine?'Line':o.isBone?'Bone':o.isLight||o.isCamera?o.type:o.isGroup?'Group':'Object3D',name:o.name,p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),v:o.visible,u:plain(o.userData),c:o.children.map(x=>ni.get(x))};
  if(o.isLight){n.color=o.color.toArray();n.int=o.intensity}
  if(o.isMesh||o.isLine){n.g=geo(o.geometry);n.m=Array.isArray(o.material)?o.material.map(mat):mat(o.material)}
  if(o.isMesh){n.md=o.morphTargetDictionary;n.mv=o.morphTargetInfluences&&[...o.morphTargetInfluences]}
  if(o.isSkinnedMesh&&o.skeleton){if(!si.has(o.skeleton)){si.set(o.skeleton,skels.length);skels.push({b:o.skeleton.bones.map(b=>ni.has(b)?ni.get(b):-1),i:o.skeleton.boneInverses.map(m=>m.toArray())})}n.sk=si.get(o.skeleton);n.bm=o.bindMatrix.toArray()}
  nodes[ni.get(o)]=n});
 if(skels.some(s=>s.b.includes(-1)))throw Error('bone');return{data:{nodes,geos,mats,texs,skels},move:[...move]}}
onmessage=e=>{const{id,buf}=e.data;try{const man=new T.LoadingManager;/* 그림은 주소만 적어 두고 화면 쪽에서 읽는다 */man.getHandler=x=>({path:'',setPath(){return this},load(url){const t=new T.Texture;if(!/\.(tga|psd|tif|dds)$/i.test(x))t.userData.url=url;return t}});
  const root=new FBXLoader(man).parse(buf,'');try{new FBXLoader(man).parse(EMPTY,'')}catch{}const{data,move}=pack(root);postMessage({id,data},move)}catch(x){postMessage({id,err:String(x?.message||x)})}};
postMessage({ready:true});
