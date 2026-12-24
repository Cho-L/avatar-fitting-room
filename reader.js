// 압축 파일·유니티 패키지·이미지 읽기. 전부 브라우저 안에서만 처리한다.
import * as T from 'three';
import {TGALoader} from 'three/addons/loaders/TGALoader.js';
const WANT=/\.(zip|unitypackage|fbx|vrm|glb|png|jpe?g|webp|bmp|psd|tga|mat|prefab|unity)$/i,TXT=/\.(mat|prefab|unity)$/i;
export const IMG=/^(png|jpe?g|webp|bmp|psd|tga)$/,MODEL=/^(fbx|vrm|glb)$/;
export const base=p=>p.split(/[\\/]/).pop(),ext=p=>(p.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'',stem=p=>base(p).replace(/\.\w+$/,'');
export const text=u=>new TextDecoder().decode(u),size=x=>x.data.size??x.data.length;
const bytes=async b=>new Uint8Array(await b.arrayBuffer());
// 열 수 없어서 건너뛴 모델 형식 (안내 문구용)
export const skipped=new Set;const SKIP=/\.(meligo|mrpc|rar|7z|blend\d*|lzh)$/i;
export async function unzip(blob,cb){
 const from=Math.max(0,blob.size-66000),tl=await bytes(blob.slice(from)),E=new DataView(tl.buffer);let e=tl.length-22;
 while(e>=0&&E.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('압축 파일이 깨졌어요.');
 let len=E.getUint32(e+12,true),at=E.getUint32(e+16,true);
 if(e>=20&&E.getUint32(e-20,true)===0x07064b50){const o=Number(E.getBigUint64(e-12,true)),z=new DataView(await blob.slice(o,o+56).arrayBuffer());len=Number(z.getBigUint64(40,true));at=Number(z.getBigUint64(48,true))}
 const cd=await bytes(blob.slice(at,at+len)),D=new DataView(cd.buffer);
 for(let p=0;p+46<=cd.length&&D.getUint32(p,true)===0x02014b50;){
  const fl=D.getUint16(p+8,true),mt=D.getUint16(p+10,true),nl=D.getUint16(p+28,true),xl=D.getUint16(p+30,true),nb=cd.subarray(p+46,p+46+nl);let cs=D.getUint32(p+20,true),us=D.getUint32(p+24,true),lo=D.getUint32(p+42,true),n;
  for(let x=p+46+nl,end=x+xl;x+4<=end;){const id=D.getUint16(x,true),l=D.getUint16(x+2,true);if(id===1){let q=x+4;if(us===0xffffffff){us=Number(D.getBigUint64(q,true));q+=8}if(cs===0xffffffff){cs=Number(D.getBigUint64(q,true));q+=8}if(lo===0xffffffff)lo=Number(D.getBigUint64(q,true))}x+=4+l}
  try{n=new TextDecoder('utf-8',{fatal:true}).decode(nb)}catch{n=new TextDecoder('shift_jis').decode(nb)}
  p+=46+nl+xl+D.getUint16(p+32,true);if(!WANT.test(n)||/__MACOSX/.test(n)){const q=n.match(SKIP);if(q)skipped.add(q[1].toLowerCase());continue}if(fl&1)throw Error('암호가 걸린 압축 파일은 열 수 없어요.');
  const h=new DataView(await blob.slice(lo,lo+30).arrayBuffer()),st=lo+30+h.getUint16(26,true)+h.getUint16(28,true),raw=blob.slice(st,st+cs);
  const go=()=>raw.stream().pipeThrough(new DecompressionStream('deflate-raw'));/* 유니티 패키지는 앞에서부터 한 번만 읽으므로 통째로 풀어두지 않고 흘려보낸다 */
  await cb(n,mt!==8?raw:ext(n)==='unitypackage'?{size:us,stream:go}:await new Response(go()).blob())}}
async function unpack(blob,out,tick){
 let got=0,last=0,buf=new Uint8Array(0),off=0;
 const rd=blob.stream().pipeThrough(new TransformStream({transform(c,k){got+=c.length;const q=Math.round(got/blob.size*100);if(q>=last+5){last=q;tick(q)}k.enqueue(c)}})).pipeThrough(new DecompressionStream('gzip')).getReader();
 const take=async n=>{const o=new Uint8Array(n);let k=0;while(k<n){if(off>=buf.length){const c=await rd.read();if(c.done)return null;buf=c.value;off=0}const m=Math.min(n-k,buf.length-off);o.set(buf.subarray(off,off+m),k);k+=m;off+=m}return o},m={};
 // 큰 파일은 한 덩어리로 모으지 않고 4MB씩 브라우저에 넘긴다. 필요 없는 파일은 담지 않고 지나간다
 const big=async(n,skip)=>{const B=[];let L=[],q=0;for(let k=0;k<n;){if(off>=buf.length){const c=await rd.read();if(c.done)return null;buf=c.value;off=0}const w=Math.min(n-k,buf.length-off);if(!skip){L.push(buf.subarray(off,off+w));q+=w;if(q>4e6){B.push(new Blob(L));L=[];q=0}}k+=w;off+=w}return new Blob([...B,...L])};
 for(;;){const h=await take(512);if(!h||!h[0])break;const f=(a,n)=>text(h.subarray(a,a+n)).replace(/\0.*$/s,''),z=parseInt(f(124,12).trim(),8)||0,[g,k]=f(0,100).replace(/^\.\//,'').split('/');
  if(k==='asset'&&z>=4e5&&!TXT.test(m[g]?.name||'')){const o=m[g]??={},no=!!o.name&&!WANT.test(o.name),b=await big(z,no);if(!b||!await take((512-z%512)%512))break;o.asset=no?null:b;continue}
  const d=z?await take(Math.ceil(z/512)*512):h.subarray(0,0);if(!d)break;if(!k||!z)continue;const o=m[g]??={},u=d.subarray(0,z);
  if(k==='asset')o.asset=o.name&&!WANT.test(o.name)?null:u.slice();else if(k==='preview.png')o.prev=u.slice();else if(k==='asset.meta')o.meta=text(u);else if(k==='pathname'){o.name=text(u).split('\n')[0].trim();if(!WANT.test(o.name))o.asset=null}}
 for(const g in m){const o=m[g];if(!o.name||!o.asset)continue;/* 이름보다 내용이 먼저 온 큰 프리팹 */if(TXT.test(o.name)&&o.asset instanceof Blob)o.asset=await bytes(o.asset);out.push({name:o.name,data:o.asset,guid:g,meta:o.meta,...(o.prev&&/\.prefab$/i.test(o.name)?{prev:o.prev}:{})})}}
async function collect(name,blob,out,tick){const e=ext(name);if(e==='zip')await unzip(blob,(n,b)=>collect(n,b,out,tick));else if(e==='unitypackage')await unpack(blob,out,tick);else if(WANT.test(name))out.push({name,data:TXT.test(name)?await bytes(blob):blob})}
export async function readAll(list,tick){skipped.clear();const out=[];for(const f of list){const q=f.name.match(SKIP);if(q)skipped.add(q[1].toLowerCase())}for(const f of list)await collect(f.name,f,out,tick);
 const G=new Set(out.filter(x=>x.guid).map(x=>base(x.name)+size(x))),seen=new Set();
 return out.filter(x=>{if(x.guid)return !seen.has(x.guid)&&seen.add(x.guid);return !G.has(base(x.name)+size(x))})}
// PSD: 레이어를 합친 결과 이미지만 읽는다
async function psd(f,max){let u=await bytes(f.slice(0,26)),D=new DataView(u.buffer);const big=D.getUint16(4)===2,ch=D.getUint16(12),h=D.getUint32(14),w=D.getUint32(18);
 if(D.getUint32(0)!==0x38425053||D.getUint16(22)!==8||D.getUint16(24)!==3)throw Error('PSD');
 /* 레이어가 든 앞부분은 길이만 보고 건너뛴다 */const at=async p=>new DataView(await f.slice(p,p+20).arrayBuffer());let p=26;p+=4+(await at(p)).getUint32(0);p+=4+(await at(p)).getUint32(0);const S=await at(p),L=big?Number(S.getBigUint64(0)):S.getUint32(0),q=p+(big?8:4),al=ch>3&&L>8&&S.getInt16(big?16:8)<0;u=await bytes(f.slice(q+L));D=new DataView(u.buffer);p=0;
 const rle=D.getUint16(p);p+=2;if(rle>1)throw Error('PSD');const st=Math.max(1,Math.ceil(Math.max(w,h)/max)),W=Math.floor(w/st),H=Math.floor(h/st),o=new Uint8ClampedArray(W*H*4).fill(255),row=new Uint8Array(w),N=al?4:3;let cp=p;if(rle)p+=h*ch*(big?4:2);
 for(let c=0;c<N;c++)for(let y=0;y<h;y++){let n=w;if(rle){n=big?D.getUint32(cp):D.getUint16(cp);cp+=big?4:2}
  if(y%st===0&&y/st<H){if(rle){let i=p,x=0;const e=p+n;while(i<e&&x<w){let b=u[i++];if(b<128){b++;row.set(u.subarray(i,i+Math.min(b,w-x)),x);i+=b;x+=b}else if(b>128){b=257-b;row.fill(u[i++],x,x+b);x+=b}}}else row.set(u.subarray(p,p+w));const k=y/st*W*4+c;for(let x=0;x<W;x++)o[k+x*4]=row[x*st]}p+=n}
 return new ImageData(o,W,H)}
// 모든 텍스처는 위쪽부터 저장된 상태로 올린다(flipY=false). 셰이더에서 뒤집어 읽는다.
export async function texture(x,srgb=true,max=2048){let im;const e=ext(x.name),b=new Blob([x.data]);
 if(e==='psd')im=await psd(b,max);
 else if(e==='tga'){const r=new TGALoader().parse(await b.arrayBuffer());im=new ImageData(new Uint8ClampedArray(r.data),r.width,r.height)}
 else{const o={premultiplyAlpha:'none',colorSpaceConversion:'none'};im=await createImageBitmap(b,o);const k=max/Math.max(im.width,im.height);if(k<1){const s=await createImageBitmap(im,{...o,resizeWidth:Math.round(im.width*k),resizeHeight:Math.round(im.height*k),resizeQuality:'medium'});im.close();im=s}}
 const t=new T.Texture(im);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;t.name=x.name;t.needsUpdate=true;return t}
// 같은 점을 하나로 합친다. FBX는 삼각형마다 점을 따로 둬서 표정·체형 데이터가 몇 배로 커진다
export function compact(g){const P=g.attributes.position,n=P.count;if(g.index||P.isInterleavedBufferAttribute)return;const A=Object.entries(g.attributes),MO=Object.entries(g.morphAttributes),H=new Uint32Array(n),K=new Uint32Array(n);
 const mix=(a,s)=>{const f=a.array,q=a.itemSize;const u=f instanceof Float32Array?new Uint32Array(f.buffer,f.byteOffset,f.length):f;for(let i=0;i<n;i++)for(let k=0;k<q;k++){let x=u[i*q+k]|0;if(x===-2147483648)x=0;H[i]=Math.imul(H[i]^x+s,0x9E3779B1);H[i]^=H[i]>>>15;K[i]=Math.imul(K[i]+x^s,0x85EBCA6B);K[i]^=K[i]>>>13}};
 A.forEach(([,a],i)=>mix(a,i+1));MO.forEach(([,L],j)=>L.forEach((a,i)=>mix(a,i+100+j*5000)));
 const map=new Map,id=new Uint32Array(n),src=[];for(let i=0;i<n;i++){const k=H[i]*2097152+(K[i]&2097151);let j=map.get(k);if(j===undefined){j=src.length;map.set(k,j);src.push(i)}id[i]=j}
 if(src.length>n*.8)return;const cut=a=>{const q=a.itemSize,o=new a.array.constructor(src.length*q);for(let i=0;i<src.length;i++)for(let k=0;k<q;k++)o[i*q+k]=a.array[src[i]*q+k];const b=new T.BufferAttribute(o,q,a.normalized);b.name=a.name;return b};
 for(const[k,a]of A)g.setAttribute(k,cut(a));for(const[k,L]of MO)g.morphAttributes[k]=L.map(cut);g.setIndex(new T.BufferAttribute(src.length<65535?Uint16Array.from(id):id,1))}
