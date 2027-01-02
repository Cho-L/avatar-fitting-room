// VRChat용: 맞춘 옷을 유니티 패키지로. 안에는 옷 파일과, 유니티에서 아바타에 입혀주는 스크립트가 들어간다.
// 좌표는 모두 x를 뒤집은 왼손 좌표(유니티 방식)로 적는다.
import * as T from 'three';
import {human,twin,covered} from './fit.js?v=01.02-2';
import {toned,isToned,bake} from './lil.js?v=01.02-2';
const V=()=>new T.Vector3(),M4=()=>new T.Matrix4(),X=new T.Matrix4().makeScale(-1,1,1),flip=m=>M4().multiplyMatrices(X,m).multiply(X);
const nm=o=>o.userData?.originalName||o.name||'bone',nk=o=>nm(o).toLowerCase().replace(/[^a-z0-9\u3040-\u9fff]/g,''),pause=()=>new Promise(r=>setTimeout(r,0));
class Out{constructor(){this.p=[]}raw(u){this.p.push(u instanceof Uint8Array?u:new Uint8Array(u.buffer,u.byteOffset,u.byteLength));return this}i(...a){return this.raw(Int32Array.from(a))}f(...a){return this.raw(Float32Array.from(a))}s(t){const u=new TextEncoder().encode(t||'');return this.i(u.length).raw(u)}m(m){const e=m.elements;return this.f(e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14])}async done(){return new Uint8Array(await new Blob(this.p).arrayBuffer())}}
async function picture(map,see,tn){const im=map?.image;if(!im||!(im.width>1))return null;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');if(im.data){const d=g.createImageData(im.width,im.height);d.data.set(im.data.subarray(0,d.data.length));g.putImageData(d,0,0)}else g.drawImage(im,0,0);bake(g,c.width,c.height,tn);
 if(!see){const d=g.getImageData(0,0,c.width,c.height);for(let i=3;i<d.data.length;i+=4)d.data[i]=255;g.putImageData(d,0,0)}const b=await new Promise(r=>c.toBlob(r,see?'image/png':'image/jpeg',.93));c.width=c.height=1;return new Uint8Array(await b.arrayBuffer())}
export async function fitFile({avatar,outfits,body=[],title,outfit,say,colors=[]}){
 const b=avatar.b,hA=human(b);for(const k of['Hips','Head','LeftUpperArm','RightUpperArm','LeftUpperLeg','RightUpperLeg'])if(!b[k])throw Error('이 아바타는 사람 모양 뼈대를 다 찾지 못해서 VRChat용으로 만들 수 없어요.');
 avatar.root.updateMatrixWorld(true);for(const r of outfits)r.root.updateMatrixWorld(true);
 // ---- 아바타 뼈. 굽 신발 때문에 돌린 발목은 원래 각도(flat)도 함께 구한다
 const L=[],id=new Map,own=new Set(Object.values(b));let sub=0;const walk=(o,par)=>{for(const c of o.children){if(c.isMesh)continue;if((c.isBone||own.has(c))&&!(id.has(c.parent)&&twin(c))){id.set(c,L.length);L.push({o:c,par});walk(c,L.length-1)}else{if(id.has(c.parent)&&twin(c))id.set(c,id.get(c.parent));walk(c,id.get(c)??par)}}};walk(avatar.root,-1);
 const bent=(avatar.rest||[]).filter(x=>x[2]),keep=bent.map(([o])=>o.quaternion.clone());bent.forEach(([o,,q])=>o.quaternion.copy(q));avatar.root.updateMatrixWorld(true);for(const x of L)x.flat=x.o.matrixWorld.clone();bent.forEach(([o],i)=>o.quaternion.copy(keep[i]));avatar.root.updateMatrixWorld(true);
 const binds=new Map;for(const m of avatar.meshes)if(m.isSkinnedMesh)m.skeleton.bones.forEach((o,i)=>{const k=id.get(o);if(k!==undefined&&!binds.has(k))binds.set(k,m.skeleton.boneInverses[i].clone().invert())});
 if(binds.size<5)throw Error('아바타의 뼈대 정보를 읽지 못했어요.');
 // 묶이지 않은 뼈는 묶인 조상(없으면 묶인 아무 뼈)을 기준으로 계산한다
 const some=[...binds.keys()][0];L.forEach((x,i)=>{let B=binds.get(i);if(!B){let p=x.par;while(p>=0&&!binds.has(p))p=L[p].par;if(p<0)p=some;B=binds.get(p).clone().multiply(L[p].flat.clone().invert()).multiply(x.flat)}x.B=B});
 const w=new Out;w.raw(new TextEncoder().encode('FITR')).i(2).s(title).s(outfit).i(L.length);
 for(const x of L){const F=x.flat.clone().invert();w.s(nm(x.o)).i(x.par);const p=V().setFromMatrixPosition(x.B);w.f(-p.x,p.y,p.z).m(flip(x.B.clone().multiply(F)));const R=x.B.clone().multiply(F).multiply(x.o.matrixWorld).multiply(x.B.clone().invert()),I=M4().elements,turned=bent.length&&R.elements.some((v,i)=>Math.abs(v-I[i])>1e-3*(i>11?Math.max(1,p.length()):1));w.i(turned?1:0);if(turned)w.m(flip(R))}
 // ---- 옷 뼈 → 아바타 뼈, 옷에만 있는 뼈는 새로
 const all=[];for(const r of outfits)for(const m of r.meshes)if(m.visible)all.push([r,m]);
 const need=new Set,mark=o=>{for(;o&&!need.has(o)&&o.isBone;o=o.parent)need.add(o)};for(const[,m]of all)if(m.isSkinnedMesh){const I=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight,u=new Set;for(let i=0;i<I.count;i++)for(let j=0;j<4;j++)if(W.getComponent(i,j)>.001)u.add(I.getComponent(i,j));for(const i of u)if(m.skeleton.bones[i])mark(m.skeleton.bones[i])}
 for(const r of outfits)for(const s of r.spring?.list||[])if(need.has(s.o))for(const c of s.o.children)if(c.isBone)need.add(c);
 const add=[],byName=new Map,H=avatar.X?1.5:1,wpos=o=>V().setFromMatrixPosition(o.matrixWorld);L.forEach(x=>{const k=nk(x.o);if(!byName.has(k))byName.set(k,x.o)});const kid=new Map,names=new Set(L.map(x=>nm(x.o)));
 const fresh=(o,par)=>{let n=nm(o),k=1;while(names.has(n))n=nm(o)+'_'+k++;names.add(n);const i=L.length+add.length;add.push({n,par,w:o.matrixWorld.clone(),o});id.set(o,i);kid.has(par)||kid.set(par,[]);kid.get(par).push(i);return i};
 for(const r of outfits){const hO=human(r.b),same=new Map,pair=(x,y)=>x&&y&&id.has(y)&&same.set(x,y);for(const k in r.b)pair(r.b[k],b[k]);pair(hO.Neck,hA.Neck);for(const s of['Left','Right']){pair(hO[s+'Shoulder'],hA[s+'Shoulder']);pair(hO[s+'Toes'],hA[s+'Toes']);for(const k of['Thumb','Index','Middle','Ring','Little'])(hO[s+k]||[]).forEach((x,i)=>pair(x,hA[s+k]?.[i]))}if(hO.spine?.length===hA.spine?.length)hO.spine?.forEach((x,i)=>pair(x,hA.spine[i]));
  const go=(o,par)=>{for(const c of o.children){if(c.isMesh)continue;if(twin(c)&&id.has(c.parent)){id.set(c,id.get(c.parent));go(c,id.get(c));continue}let y=same.get(c);if(!y){const q=byName.get(nk(c));if(q&&wpos(q).distanceTo(wpos(c))<.012*H)y=q}if(y){id.set(c,id.get(y));go(c,id.get(y))}else go(c,need.has(c)?fresh(c,par):par)}};go(r.root,id.get(b.Hips))}
 const chain=o=>{for(;o;o=o.parent)if(id.has(o))return id.get(o);return id.get(b.Hips)};
 w.i(add.length);for(const a of add)w.s(a.n).i(a.par).m(flip(a.w));
 // ---- 끌 옷, 체형 키, 옷 속에 가려진 살
 const off=avatar.meshes.filter(m=>m.userData.auto&&m.userData.base!==false&&!m.visible);w.i(off.length);off.forEach(m=>w.s(nm(m)));
 const sh=[];for(const m of avatar.meshes)if(m.visible&&!m.userData.headish)for(const k in m.morphTargetDictionary||{}){const i=m.morphTargetDictionary[k],v=m.morphTargetInfluences[i]||0;if(Math.abs(v-(+(m.userData.pre||{})[i]||0))>.001)sh.push([nm(m),k,v*100])}w.i(sh.length);for(const[a,k,v]of sh)w.s(a).s(k).f(v);
 say('옷 속에 가려진 부분을 정리하는 중…');await pause();const worn=all.filter(([r])=>!r.loose).map(x=>x[1]),hid=body.length&&worn.length?covered(body,worn,.012,[avatar,...outfits]):new Map,cuts=[];
 for(const[m,x]of avatar.tucked||[]){const a=hid.get(m);hid.set(m,a?x.map((q,i)=>q||a[i]):x)}
 for(const m of avatar.meshes){if(!m.isSkinnedMesh||!m.visible)continue;const a=hid.get(m),P=[],p=V(),po=m.geometry.attributes.position,seen=new Set;if(a)for(let i=0;i<po.count;i++)if(a[i]){p.fromBufferAttribute(po,i).applyMatrix4(m.bindMatrix);const k=p.x+','+p.y+','+p.z;if(seen.has(k))continue;seen.add(k);P.push(-p.x,p.y,p.z)}const foot=bent.length&&m.skeleton.bones.some(o=>bent.some(([q])=>q===o));if(P.length||foot)cuts.push([nm(m),P])}
 w.i(cuts.length);for(const[n,P]of cuts)w.s(n).i(P.length/3).raw(Float32Array.from(P));
 // ---- 재질: 원래 유니티 재질의 번호(guid)를 적고, 없을 때만 이미지를 넣는다
 const mats=[],mi=new Map;for(const[r,m]of all)for(const q of m.userData.slots){const x=m.userData.mats[q];if(x?.isMaterial&&!mi.has(x)){mi.set(x,mats.length);mats.push([r,x])}}
 w.i(mats.length);let linked=0;for(const[r,x]of mats){const g=[...r.mat].find(([,e])=>e.m===x)?.[0]||'',guid=/^[0-9a-f]{32}$/.test(g)?g:'',see=x.transparent,cut=!see&&x.alphaTest>0,c=x.color.clone().convertLinearToSRGB();if(guid)linked++;const tn=x.userData.U?.tone?.value.toArray()||[0,1,1],pic=guid?null:await picture(x.map,see||cut,tn);if(!guid&&!pic&&isToned(tn))c.setRGB(...toned(x.color.r,x.color.g,x.color.b,tn)).convertLinearToSRGB();w.s(x.name||'material').s(guid).f(c.r,c.g,c.b,see?x.opacity:1).i(see?2:cut?1:0).f(x.alphaTest||.5).i(see||cut?1:0).i(pic?pic.length:0);if(pic)w.raw(pic);w.f(...(guid?tn:[0,1,1]))}
 // ---- 메쉬
 let tris=0,done=0;const parts=[],cells=[];for(const[r,m]of all){say(`VRChat용으로 만드는 중… ${Math.round(done++/all.length*95)}%`);await pause();
  const g=m.geometry,n=g.attributes.position.count,po=g.attributes.position,no=g.attributes.normal,uv=g.attributes.uv,I=g.attributes.skinIndex,W=g.attributes.skinWeight,sk=m.isSkinnedMesh,up=!!(m.userData.mats||[]).find(x=>x?.map&&x.map.repeat.y<0)||!r.isG,me=m.matrixWorld.elements,MA=g.morphAttributes.position||[],inf=m.morphTargetInfluences||[];
  const SK=sk?m.skeleton.bones.map((o,i)=>M4().multiplyMatrices(o.matrixWorld,m.skeleton.boneInverses[i]).multiply(m.bindMatrix).premultiply(m.bindMatrixInverse).premultiply(m.matrixWorld).elements):null,J=sk?m.skeleton.bones.map(chain):null;let rigid=sk?0:chain(m.parent);if(r.loose){const q=b[r.bone];rigid=q?id.get(q):id.get(b.Hips)}
  const src=[],to=new Uint32Array(n);if(g.index)for(let i=0;i<n;i++){src.push(i);to[i]=i}else{const S=new Map;for(let i=0;i<n;i++){const k=[po.getX(i),po.getY(i),po.getZ(i),uv?.getX(i),uv?.getY(i),no?.getX(i).toFixed(2),no?.getY(i).toFixed(2),no?.getZ(i).toFixed(2)].join();let j=S.get(k);if(j===undefined){j=src.length;S.set(k,j);src.push(i)}to[i]=j}}
  const N=src.length,P=new Float32Array(N*3),Q=new Float32Array(N*3),U=new Float32Array(N*2),bw=new ArrayBuffer(N*32),bi=new Int32Array(bw),bf=new Float32Array(bw),e=new Float64Array(12),D=MA.map(()=>[[],[]]),p=V();
  for(let s=0;s<N;s++){const i=src[s];e.fill(0);const c={};let t=0;if(sk)for(let j=0;j<4;j++){const k=W.getComponent(i,j),q=I.getComponent(i,j);if(k<=.0001||!SK[q])continue;t+=k;c[J[q]]=(c[J[q]]||0)+k;const x=SK[q];for(let a=0;a<4;a++)for(let d=0;d<3;d++)e[a*3+d]+=k*x[a*4+d]}if(t)for(let a=0;a<12;a++)e[a]/=t;else{t=1;c[sk?id.get(b.Hips):rigid]=1;for(let a=0;a<4;a++)for(let d=0;d<3;d++)e[a*3+d]=me[a*4+d]}
   Object.entries(c).sort((x,y)=>y[1]-x[1]).forEach(([k,v],j)=>{bi[s*8+j]=+k;bf[s*8+4+j]=v/t});const x=po.getX(i),y=po.getY(i),z=po.getZ(i);P[s*3]=-(e[0]*x+e[3]*y+e[6]*z+e[9]);P[s*3+1]=e[1]*x+e[4]*y+e[7]*z+e[10];P[s*3+2]=e[2]*x+e[5]*y+e[8]*z+e[11];
   const u=no?no.getX(i):0,f=no?no.getY(i):1,h=no?no.getZ(i):0;p.set(-(e[0]*u+e[3]*f+e[6]*h),e[1]*u+e[4]*f+e[7]*h,e[2]*u+e[5]*f+e[8]*h);if(p.lengthSq()<1e-12)p.set(0,1,0);p.normalize().toArray(Q,s*3);if(uv){U[s*2]=uv.getX(i);U[s*2+1]=up?uv.getY(i):1-uv.getY(i)}
   MA.forEach((a,k)=>{const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(Math.abs(x)+Math.abs(y)+Math.abs(z)<1e-7)return;D[k][0].push(s);D[k][1].push(-(e[0]*x+e[3]*y+e[6]*z),e[1]*x+e[4]*y+e[7]*z,e[2]*x+e[5]*y+e[8]*z)})}
  const ix=g.index,cnt=ix?ix.count:n,G=g.groups.length?g.groups:[{start:0,count:cnt,materialIndex:0}],by=new Map;for(const q of G){by.has(q.materialIndex)||by.set(q.materialIndex,[]);const A=by.get(q.materialIndex);for(let i=q.start;i+2<Math.min(cnt,q.start+q.count);i+=3){const t=k=>to[ix?ix.getX(k):k];A.push(t(i),t(i+2),t(i+1))}}
  const subs=[];for(const[k,A]of by){const x=m.userData.multi?m.userData.mats[k]:m.userData.mats[0];if(!A.length||!x?.isMaterial||x.visible===false||!mi.has(x))continue;subs.push([mi.get(x),A,k]);tris+=A.length/3}if(!subs.length)continue;
  cells.push([m,subs.map(x=>x[2])]);const o=new Out;o.s(nm(m)).i(N).raw(P).raw(Q).raw(U).raw(new Uint8Array(bw)).i(subs.length);for(const[k,A]of subs)o.i(k,A.length).raw(Int32Array.from(A));const key=Object.entries(m.morphTargetDictionary||{}).filter(([,i])=>D[i]?.[0].length),had=new Set;o.i(key.length);for(const[k,i]of key){let q=k;while(had.has(q))q+='_';had.add(q);o.s(q).f((inf[i]||0)*100).i(D[i][0].length).raw(Int32Array.from(D[i][0])).raw(Float32Array.from(D[i][1]))}parts.push(o)}
 if(!parts.length)throw Error('입힌 옷이 없어요.');w.i(parts.length);for(const o of parts)w.p.push(...o.p);
 // ---- 흔들림
 const sp=[],seen=new Set;for(const r of outfits){const S=new Set((r.spring?.list||[]).map(s=>s.o));for(const s of r.spring?.list||[]){const i=id.get(s.o);if(i===undefined||i<L.length||S.has(s.o.parent)||seen.has(i))continue;seen.add(i);const go=(n,d)=>{const C=kid.get(n)||[];if(!C.length)return;if(C.length>1&&d<4)return C.forEach(c=>go(c,d+1));sp.push([n,s.low?1:0])};go(i,0)}}
 w.i(sp.length);for(const x of sp)w.i(...x);
 // ---- 다른 색: 옷을 판 사람이 넣어둔 색 구성. 부위마다 칸마다 어느 재질인지 적는다 (옛 도구는 이 뒤를 읽지 않는다)
 const C=colors.map(c=>[c.name,cells.map(([m,K])=>K.map(k=>c.of(m,k)))]).filter(([,S])=>S.every(x=>x.every(Boolean)));if(C.length>1){w.raw(new TextEncoder().encode('COLR')).i(C.length);for(const[n,S]of C){w.s(n);for(const x of S)for(const g of x)w.s(g)}}
 return{extra:C.length>1?[...new Set(C.flatMap(c=>c[1].flat()))]:[],data:await w.done(),stats:{parts:parts.length,mats:mats.length,linked,bones:add.length,springs:sp.length,tris}}}
// 유니티 패키지 = 파일마다 번호 폴더를 둔 tar.gz
// 날짜가 0이면 유니티가 새 파일을 옛 파일로 보고, 바뀐 스크립트도 다시 컴파일하지 않는다
// 옷 원본에서 입은 재질과 그 그림만 골라 함께 넣는다. 유니티에 옷 패키지를 따로 넣지 않아도 색이 나온다.
// 번호(guid)를 거꾸로 뒤집은 사본이라, 원본이 이미 있거나 고쳐 쓴 프로젝트를 덮어쓰지 않는다
export const flipId=g=>[...g].reverse().join('');
export function looks(r,files,into,lost,more=[],max=0){const G={};for(const f of files)if(f.guid)G[f.guid]=f;const e=f=>(f.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase(),seen=new Set,dec=new TextDecoder,enc=new TextEncoder,ID=/guid: ([0-9a-f]{32})/g,
 name=f=>f.name.split(/[\\/]/).pop().replace(/[\\/:*?"<>|&#%~]/g,'_').replace(/(\.[^.]+)$/,' '+f.guid.slice(0,6)+'$1');
 const add=g=>{if(seen.has(g))return !!G[g];seen.add(g);const f=G[g];if(!f)return false;const k=e(f);if(k!=='mat'&&!PIC.test(k))return false;const meta=(f.meta||`fileFormatVersion: 2\nguid: ${g}\n`).replace(/^guid: .*$/m,'guid: '+flipId(g)).replace(/(maxTextureSize: )(\d+)/g,(a,b,n)=>max&&+n>max?b+max:a);let data=f.data;
  if(k==='mat'){const t=dec.decode(f.data),own=new Set;for(const[,x]of t.matchAll(ID)){if(add(x))own.add(x);else if(new RegExp('m_Texture: \\{[^}]*guid: '+x).test(t))lost.add(x)}data=enc.encode(t.replace(ID,(a,x)=>own.has(x)?'guid: '+flipId(x):a))}
  into.set(g,{guid:flipId(g),path:`Assets/AvatarFittingRoom/${k==='mat'?'Materials':'Textures'}/${name(f)}`,data,meta});return true};
 const on=new Set;for(const m of r.meshes)if(m.visible)for(const q of m.userData.slots)on.add(m.userData.mats[q]);for(const[g,x]of r.mat)if(/^[0-9a-f]{32}$/.test(g)&&on.has(x.m))add(g);more.forEach(add)}
const PIC=/^(png|jpe?g|bmp|psd|tga|tiff?|gif|exr|hdr)$/;
export async function unityPackage(files){const when=Math.floor(Date.now()/1000).toString(8).padStart(11,'0'),enc=new TextEncoder,P=[],tar=(name,u)=>{const h=new Uint8Array(512),put=(s,o)=>h.set(enc.encode(s),o);put(name,0);put('0000644\0',100);put('0000000\0',108);put('0000000\0',116);put((u.size??u.length).toString(8).padStart(11,'0')+'\0',124);put(when+'\0',136);put('        ',148);put('0',156);put('ustar\x0000',257);let c=0;for(const x of h)c+=x;put(c.toString(8).padStart(6,'0')+'\0 ',148);P.push(h,u);const r=(512-(u.size??u.length)%512)%512;if(r)P.push(new Uint8Array(r))};
 for(const f of files){tar(f.guid+'/asset',f.data);tar(f.guid+'/asset.meta',enc.encode(f.meta||`fileFormatVersion: 2\nguid: ${f.guid}\n`));tar(f.guid+'/pathname',enc.encode(f.path))}P.push(new Uint8Array(1024));return new Response(new Blob(P).stream().pipeThrough(new CompressionStream('gzip'))).blob()}
