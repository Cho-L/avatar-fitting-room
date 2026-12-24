// 유니티 프리팹·재질 읽기: 제작자가 정한 크기, 재질, 켜고 끈 부위, 쉐이프키를 그대로 가져온다.
import {text,ext,size,base,stem} from './reader.js?v=12.24-19';
const M64=(1n<<64n)-1n,M63=(1n<<63n)-1n,A=11400714785074694791n,B=14029467366897019727n,C=1609587929392839161n,D=9650029242287828579n,E=2870177450012600261n;
const rot=(x,r)=>((x<<r)|(x>>(64n-r)))&M64,mul=(a,b)=>(a*b)&M64,rnd=(a,i)=>mul(rot((a+mul(i,B))&M64,31n),A),mrg=(h,v)=>(mul(h^rnd(0n,v),A)+D)&M64;
export function xxh64(s){const u=new TextEncoder().encode(s),v=new DataView(u.buffer),n=u.length;let p=0,h;
 if(n>=32){let a=(A+B)&M64,b=B,c=0n,d=(M64+1n-A)&M64;for(;p+32<=n;p+=32){a=rnd(a,v.getBigUint64(p,true));b=rnd(b,v.getBigUint64(p+8,true));c=rnd(c,v.getBigUint64(p+16,true));d=rnd(d,v.getBigUint64(p+24,true))}h=(rot(a,1n)+rot(b,7n)+rot(c,12n)+rot(d,18n))&M64;for(const x of[a,b,c,d])h=mrg(h,x)}else h=E;
 h=(h+BigInt(n))&M64;for(;p+8<=n;p+=8)h=(mul(rot(h^rnd(0n,v.getBigUint64(p,true)),27n),A)+D)&M64;if(p+4<=n){h=(mul(rot(h^mul(BigInt(v.getUint32(p,true)),A),23n),B)+C)&M64;p+=4}for(;p<n;p++)h=mul(rot(h^mul(BigInt(u[p]),E),11n),A);
 h^=h>>33n;h=mul(h,B);h^=h>>29n;h=mul(h,C);return h^(h>>32n)}
// 유니티가 모델 부위에 매기는 번호 = 경로 문자열의 해시
const id=(type,path)=>String(xxh64(`Type:${type}->${path}0`)&M63),ROOT=id('Transform','//RootNode/root/Transform'),ROOTGO=id('GameObject','//RootNode/root');
const key=s=>String(BigInt(s)&M63);
// YAML 이름: "\u30B9" 같은 표기를 글자로 되돌린다
const unq=n=>/^".*"$/.test(n)?n.slice(1,-1).replace(/\\u([0-9A-F]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\x([0-9A-F]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))):n.replace(/^'|'$/g,'');
// 상위 폴더가 꺼져 있으면 부위도 꺼진다
export function parentKeys(mesh,root){const r=[],names=[];for(let o=mesh.parent;o&&o!==root;o=o.parent)names.unshift(o.userData.originalName||o.name);if(root.children.length===1)names.shift();let p='//RootNode/root';for(const n of names){p+='/'+n;r.push(id('GameObject',p))}return r}
// 한 부위에 적용할 설정을 모은다. 불러온 것 중 하나라도 켜져 있으면 보인다
export function look(preset,d){let best=null;for(const p of preset.parts){const L=d.keys.map(k=>p.ov[k]).filter(Boolean),o={m:{},s:{},a:1};if(p.only&&!L.length)o.a=0;for(const x of L){Object.assign(o.m,x.m);Object.assign(o.s,x.s);if(x.a===0)o.a=0}if(d.up.some(k=>p.ov[k]?.a===0))o.a=0;if(!best||o.a>best.a)best=o}return best}
export function partKeys(mesh,root,meta){const names=[],tops=root.children.filter(c=>!c.isLight&&!c.isCamera);for(let o=mesh;o&&o!==root;o=o.parent)names.unshift(o.userData.originalName||o.name);
 if(tops.length===1)names.shift();const p=['//RootNode/root',...names].join('/'),n=mesh.userData.originalName||mesh.name,k=[id('GameObject',p),id('SkinnedMeshRenderer',p+'/SkinnedMeshRenderer'),id('MeshRenderer',p+'/MeshRenderer'),'n:'+n];
 for(const m of(meta||'').matchAll(/^\s+(\d{6,9}): (.+?)\r?$/gm))if(m[2]===n)k.push(m[1]);
 for(const m of(meta||'').matchAll(/first:\s*\r?\n\s+(\d+): (-?\d+)\s*\r?\n\s+second: (.+?)\r?$/gm))if(m[3]===n)k.push(key(m[2]));return k}
const cl=o=>({m:{...o.m},s:{...o.s},a:o.a}),isId=t=>/^\d+$/.test(t);
// parts: 같은 모델을 부위별로 여러 번 불러 조립한 프리팹도 있어서, 불러온 횟수만큼 따로 기록한다. x = 번호 변환 값(XOR 누적)
export function prefabs(files,part=false){const G={};files.forEach(x=>x.guid&&(G[x.guid]=x));const memo={};

 const split=f=>{const P=text(f.data).split(/^--- !u!(\d+) &(-?\d+)([^\n]*)$/m),docs=[];for(let i=1;i+3<=P.length;i+=4)docs.push({c:+P[i],id:P[i+1],strip:/stripped/.test(P[i+2]),t:P[i+3]||''});return docs},refOf=(d,n)=>(d.t.match(new RegExp(n+': \\{fileID: (-?\\d+)'))||[])[1];
 const parse=(g,depth=0)=>{if(g in memo)return memo[g];memo[g]=null;const f=G[g];if(!f||ext(f.name)!=='prefab'||depth>8)return null;return memo[g]=build(split(f),depth)};
 // 돌려주는 값: sets = 모델(FBX)별 설정. 첫 번째가 주인공이고 나머지는 같이 입혀둔 옷·머리·소품
 function build(docs,depth){
  const cand=[],srcs=[];let desc=docs.some(d=>d.c===114&&/^\s+ViewPosition: \{x/m.test(d.t));
  const go={},tr={},vote={};for(const d of docs){if(d.strip)continue;if(d.c===1)go[d.id]={n:(d.t.match(/m_Name: (.*)/)||[,''])[1].trim(),a:+(d.t.match(/m_IsActive: (\d)/)||[,1])[1]};else if(d.c===4||d.c===224)tr[d.id]={g:refOf(d,'m_GameObject'),f:refOf(d,'m_Father'),s:+(d.t.match(/m_LocalScale: \{x: ([\d.e-]+)/)||[,1])[1]}}
  const top=Object.entries(tr).find(([,x])=>x.f==='0'),dark=t=>{for(let n=0;t&&tr[t]&&n<60;n++,t=tr[t].f)if(t!==top?.[0]&&go[tr[t].g]&&!go[tr[t].g].a)return true;return false};
  for(const d of docs){if(d.c!==1001)continue;const sg=(d.t.match(/m_SourcePrefab: \{[^}]*guid: (\w+)/)||[])[1],sf=G[sg];if(!sf)continue;
   const isF=ext(sf.name)==='fbx',kid=isF?{sets:[{fbx:sg,parts:[{ov:{},x:0n}],scale:1}]}:parse(sg,depth+1);if(!kid)continue;const inst=BigInt(d.id)&M63,par=refOf(d,'m_TransformParent');if(!isF)srcs.push(sg);desc=desc||!!kid.desc;
   const all=kid.sets.map((q,i)=>({fbx:q.fbx,scale:q.scale,off:!!q.off,name:i?q.name:isF?stem(sf.name):stem(sf.name),main:i===0,root:i===0&&par==='0',parts:q.parts.map(p=>({ov:Object.fromEntries(Object.entries(p.ov).map(([k,o])=>[k,cl(o)])),x:p.x^inst,x0:p.x,loc:p.loc}))}));if(par!=='0'&&dark(par))all.forEach(r=>r.off=true);
   const at=(t,g2)=>all.flatMap(r=>r.parts.map(p=>{if(g2!==sg&&g2!==r.fbx)return null;let k=g2===sg?String((BigInt(t)&M63)^p.x0):key(t);if(p.loc)k=p.loc[k]||k;return{k,r,o:()=>p.ov[k]??={m:{},s:{}}}}).filter(Boolean));
   for(const m of d.t.matchAll(/- target: \{fileID: (-?\d+), guid: (\w+),\s*type: \d+\}\s*propertyPath: ([^\n]*)\n\s*value: ?([^\n]*)\n\s*objectReference: \{([^}]*)\}/g)){const q=m[3].trim(),ix=+(q.match(/data\[(\d+)\]/)||[])[1];
    if(!/^(m_Materials\.Array\.data|m_IsActive|m_BlendShapeWeights\.Array\.data|m_LocalScale\.x)/.test(q))continue;
    for(const{k,r,o}of at(m[1],m[2])){if(q[2]==='M'){const x=(m[5].match(/guid: (\w+)/)||[])[1];if(x)o().m[ix]=x}else if(q==='m_IsActive'){if(k===ROOTGO||k==='rootgo')r.off=!+m[4];else o().a=+m[4]}else if(q[2]==='B')o().s[ix]=+m[4]/100;else if(k===ROOT||k==='root')r.scale=+m[4]}}
   for(const L of d.t.matchAll(/m_Removed(?:GameObjects|Components):\s*\n((?:\s*- \{[^}]*\}\s*\n?)+)/g))for(const m of L[1].matchAll(/fileID: (-?\d+), guid: (\w+)/g))for(const{k,r,o}of at(m[1],m[2]))if(k===ROOTGO||k==='rootgo')r.off=true;else o().a=0;
   for(const r of all)for(const p of r.parts)delete p.x0;cand.push(...all)}
  const owns={},loc={},face=docs.map(d=>d.c===114&&refOf(d,'VisemeSkinnedMesh')).find(x=>x&&x!=='0');let lead=null,scale=1;for(const d of docs){if(d.strip||(d.c!==137&&d.c!==23))continue;const g=(d.t.match(/m_GameObject: \{fileID: (-?\d+)/)||[])[1],o=go[g];if(!o)continue;const mg=(d.t.match(/m_Mesh: \{[^}]*guid: (\w+)/)||[])[1]||(docs.find(x=>x.c===33&&x.t.includes('m_GameObject: {fileID: '+g+'}'))?.t.match(/m_Mesh: \{[^}]*guid: (\w+)/)||[])[1];if(!mg||!G[mg])continue;vote[mg]=(vote[mg]||0)+1;if(d.id===face)lead=mg;
   const e=(owns[mg]??={})['n:'+unq(o.n)]={m:{},s:{},a:/m_Enabled: 0/.test(d.t)?0:o.a};let t=Object.values(tr).find(x=>x.g===g);while(t&&tr[t.f]){t=tr[t.f];if(go[t.g]&&!go[t.g].a&&t!==top?.[1])e.a=0}
   [...((d.t.match(/m_Materials:\s*\n((?:\s*- \{[^}]*\}\s*\n)+)/)||[])[1]||'').matchAll(/guid: (\w+)/g)].forEach((x,i)=>e.m[i]=x[1]);[...((d.t.match(/m_BlendShapeWeights:\s*\n((?:\s*- [\d.e-]+\s*\n?)+)/)||[])[1]||'').matchAll(/- ([\d.e-]+)/g)].forEach((x,i)=>e.s[i]=+x[1]/100);loc[key(d.id)]=loc[key(g)]='n:'+unq(o.n)}
  let off=false;if(top){scale=top[1].s;loc[key(top[0])]='root';if(top[1].g)loc[key(top[1].g)]='rootgo';off=go[top[1].g]?.a===0}
  const mine=Object.keys(vote).filter(m=>ext(G[m].name)==='fbx').sort((a,b)=>(b===lead)-(a===lead)||vote[b]-vote[a]);mine.forEach((m,i)=>cand.push({fbx:m,name:stem(G[m].name),main:!i,root:!i&&!!top,off:i?!Object.values(owns[m]).some(e=>e.a):false,parts:[{ov:owns[m],x:0n,loc,only:true}],scale}));
  if(!cand.length)return null;if(off)cand.forEach(c=>c.off=true);const quest=x=>/quest|android/i.test(base(G[x].name)),one=cand.filter(c=>c.root).length===1;cand.sort((a,b)=>quest(a.fbx)-quest(b.fbx)||(one?!!b.root-!!a.root:0)||size(G[b.fbx])-size(G[a.fbx]));
  const by=new Map;for(const c of cand){const s=by.get(c.fbx);if(s){s.parts.push(...c.parts);s.off=s.off&&c.off}else by.set(c.fbx,{fbx:c.fbx,name:c.name,scale:c.scale,off:c.off,parts:c.parts})}
  return{sets:[...by.values()],desc,srcs,built:cand.filter(c=>c.fbx===cand[0].fbx).length>1}}
 // 씬 파일: 맨 위에 놓인 오브젝트마다 하나의 프리팹처럼 읽는다
 function scene(f){const docs=split(f),D=new Map(docs.map(d=>[d.id,d])),memoR={},goT={};for(const d of docs)if((d.c===4||d.c===224)&&!d.strip){const g=refOf(d,'m_GameObject');if(g)goT[g]=d.id}
  const root=id=>{const seen=[];let r=null;while(id&&!(id in memoR)){const d=D.get(id);if(!d||seen.length>400)break;seen.push(id);if(d.c===1001){const p=refOf(d,'m_TransformParent');if(!p||p==='0'){r=id;break}id=p}else if(d.strip)id=refOf(d,'m_PrefabInstance');else if(d.c===1)id=goT[id];else if(d.c===4||d.c===224){const p=refOf(d,'m_Father');if(!p||p==='0'){r=id;break}id=p}else id=refOf(d,'m_GameObject')}r=r??memoR[id]??null;for(const s of seen)memoR[s]=r;return r};
  const L=new Map;for(const d of docs){const r=root(d.id);if(r)L.has(r)?L.get(r).push(d):L.set(r,[d])}
  return[...L].map(([r,ds])=>{const d=D.get(r),n=d.c===1001?(d.t.match(/propertyPath: m_Name\n\s*value: ?([^\n]*)/)||[])[1]:(D.get(refOf(d,'m_GameObject'))?.t.match(/m_Name: (.*)/)||[])[1];return{r,n:unq((n||'').trim()),ds}})}
 const all=[],put=(id,name,path,b,o)=>{const S=b.sets.map((s,i)=>({guid:i?id+'#'+s.fbx:id,name:i?s.name:name||s.name,path,fbx:G[s.fbx],parts:s.parts,scale:s.scale||1,off:!!s.off}));all.push({...S[0],...o,desc:b.desc,built:b.built,srcs:b.srcs,extra:S.slice(1)})};
 for(const g in G){const e=ext(G[g].name);if(e==='prefab'){let r=null;try{r=parse(g)}catch(e){console.warn(e)}if(r)put(g,stem(G[g].name),G[g].name,r,{prev:G[g].prev||G[r.srcs[0]]?.prev})}}
 for(const g in G)if(ext(G[g].name)==='unity')try{for(const u of scene(G[g])){const r=build(u.ds,0);if(r?.desc||r&&part)put(g+'@'+u.r,u.n,G[g].name,r,{scene:stem(G[g].name),prev:r.srcs.length?G[r.srcs[0]]?.prev:undefined})}}catch(e){console.warn(e)}
 const nq=all.filter(p=>!/quest|android/i.test(p.path)),L=nq.length?nq:all,F=L.filter(p=>!p.scene);let pre=F[0]?.path.split('/').slice(0,-1)||[];for(const p of F){const d=p.path.split('/');let i=0;while(i<pre.length&&pre[i]===d[i])i++;pre=pre.slice(0,i)}
 for(const p of L)p.dir=p.scene?'씬':p.path.split('/').slice(pre.length,-1).join(' / ');return L.sort((a,b)=>a.dir.localeCompare(b.dir)||a.name.localeCompare(b.name))}
// 패키지에 든 아바타 목록. 다른 걸 꾸며 만든 것(씬, 옷을 더 입힌 프리팹)을 앞에 둔다
export function avatars(P){const A=P.filter(p=>p.desc&&!/quest|android/i.test(p.fbx.name));const used=new Map;for(const p of A)for(const s of p.srcs)used.set(s,[...(used.get(s)||[]),p]);const has=new Set(A.map(p=>p.guid));
 const L=A.filter(p=>!(used.get(p.guid)||[]).some(u=>u.built)),mine=p=>(p.scene?2:0)+(p.extra.some(x=>!x.off)?2:0)+(p.srcs.some(s=>has.has(s))?1:0)-(p.off?3:0)-(/素体|sotai|nude/i.test(p.name+p.fbx.name)?2:0);return L.map(p=>({p,mine:mine(p)})).sort((a,b)=>b.mine-a.mine||a.p.name.localeCompare(b.p.name))}
// 옷 한 벌에 필요한 파일만 추린다
export function needed(files,q,unit,rest=[]){const G={};files.forEach(x=>x.guid&&(G[x.guid]=x));const use=new Set,add=g=>{const f=G[g];if(!f||use.has(f))return;use.add(f);const e=ext(f.name);if(e==='mat')for(const m of text(f.data).matchAll(/guid: ([0-9a-f]{32})/g)){if(G[m[1]]&&ext(G[m[1]].name)!=='fbx')add(m[1])}else if(e==='prefab'||e==='unity')for(const m of text(f.data).matchAll(/m_SourcePrefab: \{[^}]*guid: (\w+)/g))if(ext(G[m[1]]?.name||'')==='prefab')add(m[1])};
 for(const x of[unit,...rest.map(r=>r.guid)])add(x.split('@')[0]);const f=q.fbx;use.add(f);for(const m of(f.meta||'').matchAll(/guid: ([0-9a-f]{32})/g))if(m[1]!==f.guid)add(m[1]);for(const p of[q,...rest].flatMap(r=>r.parts))for(const o of Object.values(p.ov))Object.values(o.m).forEach(add);for(const x of files)if(ext(x.name)==='mat')use.add(x);return[...use]}
const LINE=new Set(['efa77a80ca0344749b4f19fdd5891cbe','3b4aa19949601f046a20ca8bdaee929f','9cf054060007d784394b8b0bb703e441']),SEE=new Set(['9cf054060007d784394b8b0bb703e441']);
export function parseMat(f,G){const t=text(f.data),num=(k,d)=>{const m=t.match(new RegExp('- '+k+': (-?[\\d.e-]+)'));return m?+m[1]:d},col=k=>{const m=t.match(new RegExp('- '+k+': \\{r: ([\\d.e-]+), g: ([\\d.e-]+), b: ([\\d.e-]+), a: ([\\d.e-]+)'));return m&&m.slice(1).map(Number)},tex=k=>{const m=t.match(new RegExp('- '+k+':\\s*\\r?\\n\\s*m_Texture: \\{[^}]*guid: ([0-9a-f]{32})'));return m?G[m[1]]||'missing':null};
 const sh=(t.match(/m_Shader: \{[^}]*guid: (\w+)/)||[])[1],q=+(t.match(/m_CustomRenderQueue: (-?\d+)/)||[])[1],lil=/_ShadowBorder:/.test(t),mode=num('_TransparentMode',0);
 let main=tex('_MainTex')||tex('_BaseMap');const alt=[tex('_OutlineTex'),tex('_BaseMap'),tex('_BaseColorMap')].find(x=>x&&x!=='missing');
 const see=mode===2||(q>=2455&&q<=3500),cut=!see&&(mode===1||q>=2450&&q<2455);
 return{name:base(f.name),main:main==='missing'?alt||null:main,color:col('_Color'),cull:lil?num('_Cull',2):0,alpha:see?.02:cut?Math.max(.05,Math.min(.6,num('_Cutoff',.3))):0,see,lil,
  shade:lil&&num('_UseShadow',0)?{c:col('_ShadowColor'),b:num('_ShadowBorder',.5),u:num('_ShadowBlur',.1),k:num('_ShadowStrength',1),c2:col('_Shadow2ndColor'),b2:num('_Shadow2ndBorder',.15),u2:num('_Shadow2ndBlur',.1)}:null,flat:lil&&!num('_UseShadow',0),
  cap:lil&&num('_UseMatCap',0)&&tex('_MatCapTex')!=='missing'&&tex('_MatCapTex')?{t:tex('_MatCapTex'),mask:tex('_MatCapBlendMask'),c:col('_MatCapColor')||[1,1,1,1],k:num('_MatCapBlend',1),mode:num('_MatCapBlendMode',1)}:null,
  rim:lil&&num('_UseRim',0)&&col('_RimColor')?{c:col('_RimColor'),b:num('_RimBorder',.5),u:num('_RimBlur',.65),p:num('_RimFresnelPower',3.5)}:null,
  glow:lil&&num('_UseEmission',0)&&tex('_EmissionMap')&&tex('_EmissionMap')!=='missing'?{t:tex('_EmissionMap'),c:col('_EmissionColor')||[1,1,1,1],mask:tex('_EmissionBlendMask'),/* 세기, 밝은 곳에서 꺼지는 정도, 원래 색을 곱하는 정도 */k:num('_EmissionBlend',1),dim:num('_EmissionFluorescence',0),main:num('_EmissionMainStrength',0)}:null,
  line:lil&&(LINE.has(sh)||num('_UseOutline',0))&&num('_OutlineWidth',0)>0?{w:num('_OutlineWidth',.08)*.01,c:col('_OutlineColor')||[.3,.3,.3,1]}:null}}
