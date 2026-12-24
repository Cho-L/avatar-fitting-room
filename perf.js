// VRChat 성능 등급 어림: 업로드했을 때 세어질 것들을 미리 센다
// 기준: creators.vrchat.com 의 Avatar Performance Ranks (2026-12 확인)
import {text,ext} from './reader.js?v=12.24-20';
import {twin,human} from './fit.js?v=12.24-20';
export const RANK=['Excellent','Good','Medium','Poor','Very Poor'];
const ITEMS=[['tris','폴리곤','',[32000,70000,70000,70000],[7500,10000,15000,20000]],['tex','텍스처 메모리','MB',[40,75,110,150],[10,18,25,40]],['skin','스킨 메쉬','',[1,2,8,16],[1,1,2,2]],['basic','일반 메쉬','',[4,8,16,24],[1,1,2,2]],['slots','재질 칸','',[4,8,16,32],[1,1,2,4]],['bones','뼈','',[75,150,256,400],[75,90,150,150]],['phys','PhysBone','',[4,8,16,32],[0,4,6,8]]];
const grade=(v,L)=>{const i=L.findIndex(x=>v<=x);return i<0?4:i};
export const judge=c=>ITEMS.map(([k,name,unit,pc,mo])=>({k,name,unit,v:c[k],pc:grade(c[k],pc),mo:grade(c[k],mo),next:pc})).filter(x=>x.v!==undefined);
export const worst=(R,k='pc')=>Math.max(...R.map(x=>x[k]));
// 프리팹 안의 PhysBone 수 (안에 든 프리팹까지)
function phys(G,g,d=0,memo={}){if(memo[g]!==undefined)return memo[g];const f=G[g];if(!f||ext(f.name)!=='prefab'||d>8||f.data.size!==undefined)return 0;const s=text(f.data);memo[g]=0;let n=s.split('multiChildType:').length-1;for(const m of s.matchAll(/m_SourcePrefab: \{[^}]*guid: (\w+)/g))n+=phys(G,m[1],d+1,memo);return memo[g]=n}
// 이미지 크기와 투명 여부만 앞부분에서 읽는다
async function dim(x){if(x.dim)return x.dim;const b=x.data.size!==undefined?new Uint8Array(await x.data.slice(0,262144).arrayBuffer()):x.data.subarray(0,262144),v=new DataView(b.buffer,b.byteOffset,b.length),e=ext(x.name);let r=[1024,1024,1];try{
 if(b[0]===0x89)r=[v.getUint32(16),v.getUint32(20),b[25]===6||b[25]===4?1:0];else if(b[0]===0xff&&b[1]===0xd8){for(let i=2;i+9<b.length;){const L=v.getUint16(i+2);if(b[i+1]>=0xc0&&b[i+1]<=0xcf&&![0xc4,0xc8,0xcc].includes(b[i+1])){r=[v.getUint16(i+7),v.getUint16(i+5),0];break}i+=2+L}}else if(e==='psd')r=[v.getUint32(18),v.getUint32(14),v.getUint16(12)>3?1:0];else if(e==='tga')r=[v.getUint16(12,true),v.getUint16(14,true),b[16]>24?1:0]}catch{}return x.dim=r}
const vram=([w,h,a])=>{const k=Math.min(1,2048/Math.max(w,h));return w*k*h*k*(a?1:.5)*4/3/1048576};
export async function measure(avatar,outfits){const c={tris:0,skin:0,basic:0,slots:0,tex:0,bones:0,phys:undefined},S=new Set,B=new Set,seen=new Map,names=new Set;
 const out=outfits.length>0;const list=[...avatar.meshes.filter(m=>!(out&&m.userData.auto&&m.userData.base!==false&&!m.visible)).map(m=>[avatar,m]),...outfits.flatMap(r=>r.meshes.filter(m=>m.visible).map(m=>[r,m]))];
 avatar.root.traverse(o=>o.isBone&&names.add((o.userData.originalName||o.name).toLowerCase()));const map=new Set;for(const r of outfits){for(const o of Object.values(r.b))map.add(o);const h=human(r.b);for(const x of Object.values(h))(Array.isArray(x)?x:[x]).forEach(o=>o?.isBone&&map.add(o))}
 for(const[r,m]of list){const g=m.geometry;c.tris+=(g.index?g.index.count:g.attributes.position.count)/3|0;
  const p=m.parent,one=r.isG&&p?.type==='Group'&&p.children.length>1&&p.children.every(x=>x.isMesh)?p:m;if(!S.has(one)){S.add(one);m.isSkinnedMesh||g.morphAttributes.position?.length?c.skin++:c.basic++}c.slots+=m.userData.slots.length;
  if(m.isSkinnedMesh){let use=null;if(r!==avatar){use=new Set;const I=g.attributes.skinIndex,W=g.attributes.skinWeight;for(let i=0;i<I.count;i++)for(let j=0;j<4;j++)if(W.getComponent(i,j)>.001)use.add(I.getComponent(i,j))}m.skeleton.bones.forEach((o,i)=>{if(!o||use&&!use.has(i))return;if(r!==avatar)while(twin(o)&&o.parent?.isBone)o=o.parent;const n=(o.userData.originalName||o.name).toLowerCase();if(r!==avatar){if(map.has(o)||names.has(n))return;B.add(r.item.id+n)}else B.add(n)})}
  for(const q of m.userData.slots){const x=m.userData.mats?.[q];if(!x)continue;const key=[...r.mat].find(([,e])=>e.m===x)?.[0],f=key&&r.G[key];const T=new Set;if(f&&f.data.size===undefined)for(const t of text(f.data).matchAll(/m_Texture: \{fileID: \d+, guid: (\w+)/g)){const y=r.G[t[1]];if(y&&/^(png|jpe?g|tga|psd|tiff?|bmp|webp)$/.test(ext(y.name)))T.add(y)}if(T.size){for(const y of T)if(!seen.has(y.guid||y))seen.set(y.guid||y,await dim(y))}else if(x.map?.image?.width>1){const i=x.map.image;if(!seen.has(x.map.source))seen.set(x.map.source,[i.width,i.height,x.transparent||x.alphaTest>0?1:0])}}}
 for(const d of seen.values())c.tex+=vram(d);c.tex=Math.round(c.tex);c.bones=B.size;
 const base=avatar.preset?phys(avatar.G,avatar.preset.guid):0;let add=0;for(const r of outfits){const L=r.spring?.list||[],own=new Set(L.map(s=>s.o)),G=new Set;for(const s of L){const n=(s.o.userData.originalName||s.o.name).toLowerCase();if(!own.has(s.o.parent)&&!map.has(s.o)&&!names.has(n))G.add(s.o.parent.uuid+s.low)}add+=G.size}
 c.phys=base||add?base+add:undefined;c.known=base>0;return c}
