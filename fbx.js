// FBX 읽기: 워커에서 풀고 여기서 다시 조립한다. 워커를 쓸 수 없으면 null을 돌려주고, 부른 쪽이 예전 방식으로 읽는다
import * as T from 'three';
let W=null,dead=false,seq=0,rest=0;const wait=new Map;
const drop=()=>{W?.terminate();W=null;for(const f of wait.values())f(null);wait.clear()};
const start=()=>{if(W)return W;W=new Worker(globalThis.FBXW,{type:'module'});W.onmessage=e=>{const{id,data,err}=e.data;if(id===undefined)return;if(err)console.warn('FBX 워커:',err);wait.get(id)?.(data||null);wait.delete(id)};W.onerror=e=>{console.warn('FBX 워커를 쓸 수 없음',e.message);dead=true;drop()};return W};
const F32=a=>{const b=new T.BufferAttribute(a.a,a.s,a.z);if(a.n)b.name=a.n;return b};
function build({nodes,geos,mats,texs,skels},man){
 const G=geos.map(d=>{const g=new T.BufferGeometry;g.name=d.name;for(const[n,a]of d.at)g.setAttribute(n,F32(a));for(const[n,L]of d.mo)g.morphAttributes[n]=L.map(F32);g.morphTargetsRelative=d.rel;if(d.ix)g.setIndex(F32(d.ix));for(const x of d.gr)g.addGroup(x.start,x.count,x.materialIndex);return g});
 const X=texs.map(d=>{const t=d.url?new T.TextureLoader(man).load(d.url):new T.Texture;t.name=d.name;t.wrapS=d.ws;t.wrapT=d.wt;t.repeat.fromArray(d.r);t.offset.fromArray(d.o);t.colorSpace=d.cs;return t});
 const M=mats.map(d=>{const m=new(T[d.type]||T.MeshPhongMaterial);m.name=d.name;if(d.color&&m.color)m.color.fromArray(d.color);m.transparent=d.tr;m.opacity=d.op;m.alphaTest=d.at;m.vertexColors=d.vc;if(d.map>=0)m.map=X[d.map];return m});
 const mt=x=>Array.isArray(x)?x.map(i=>M[i]):M[x];
 const N=nodes.map(d=>{const o=d.g!==undefined?new T[d.t](G[d.g],mt(d.m)):new T[d.t];o.name=d.name;o.position.fromArray(d.p);o.quaternion.fromArray(d.q);o.scale.fromArray(d.s);o.visible=d.v;Object.assign(o.userData,d.u);if(d.color)o.color.fromArray(d.color);if(d.int!==undefined)o.intensity=d.int;if(d.mv){o.morphTargetDictionary=d.md;o.morphTargetInfluences=d.mv}return o});
 nodes.forEach((d,i)=>d.c.forEach(c=>N[i].add(N[c])));N[0].updateMatrixWorld(true);
 const S=skels.map(d=>new T.Skeleton(d.b.map(i=>N[i]),d.i.map(m=>new T.Matrix4().fromArray(m))));nodes.forEach((d,i)=>{if(d.sk!==undefined)N[i].bind(S[d.sk],new T.Matrix4().fromArray(d.bm))});return N[0]}
export async function readFbx(buf,man){if(!globalThis.FBXW||dead||typeof Worker==='undefined')return null;clearTimeout(rest);let w;try{w=start()}catch{dead=true;return null}
 const id=++seq,data=await new Promise(ok=>{wait.set(id,ok);w.postMessage({id,buf},[buf])});/* 한동안 안 쓰면 워커가 잡은 메모리를 돌려준다. 파일 안에 든 그림을 다 읽을 시간은 남긴다 */if(!wait.size)rest=setTimeout(()=>{if(!wait.size)drop()},20000);return data?build(data,man):null}
