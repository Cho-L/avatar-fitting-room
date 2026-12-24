// lilToon에 가까운 셰이딩: 그림자색 2단, 매트캡, 림라이트, 발광, 외곽선
import * as T from 'three';
export const vh={value:800};export const light={value:new T.Vector3(.3,.5,1).normalize()},world=new T.Vector3(.55,.7,.75).normalize();
export const tint={l:{value:new T.Color(1,1,1)},s:{value:new T.Color(1,1,1)}};
const v4=a=>new T.Vector4(...a),c3=a=>new T.Color().setRGB(a[0],a[1],a[2],T.SRGBColorSpace);
export const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
// 색 바꾸기 (색상, 선명함, 밝기). lilToon의 메인 색 보정과 같은 계산이라 유니티로 그대로 넘길 수 있다
const TONE=`vec3 toned(vec3 c,vec3 t){if(t.x==0.&&t.y==1.&&t.z==1.)return c;vec4 p=c.b>c.g?vec4(c.b,c.g,-1.,2./3.):vec4(c.g,c.b,0.,-1./3.),q=p.x>c.r?vec4(p.x,p.y,p.w,c.r):vec4(c.r,p.y,p.z,p.x);float d=q.x-min(q.w,q.y),e=1e-10;vec3 h=vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);h=vec3(h.x+t.x,clamp(h.y*t.y,0.,1.),clamp(h.z*t.z,0.,1.));return h.z-h.z*h.y+h.z*h.y*clamp(abs(mod(h.x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
`;
export const toned=(r,g,b,t)=>{const M=Math.max(r,g,b),d=M-Math.min(r,g,b);let h=0;if(d>1e-9)h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h=((h/6+t[0])%1+1)%1*6;const s=Math.min(1,(M?d/M:0)*t[1]),v=Math.min(1,M*t[2]),f=k=>{const x=(h+k)%6;return v-v*s+v*s*Math.max(0,Math.min(1,Math.abs(x-3)-1))};return[f(0),f(4),f(2)]};
export const isToned=t=>!!t&&(t[0]!==0||t[1]!==1||t[2]!==1);
// 캔버스의 그림에 색 보정을 굽는다
export function bake(g,w,h,t){if(!isToned(t))return;const d=g.getImageData(0,0,w,h),p=d.data,L=new Float32Array(256),S=new Uint8Array(4097);for(let i=0;i<256;i++){const c=i/255;L[i]=c<=.04045?c/12.92:((c+.055)/1.055)**2.4}for(let i=0;i<=4096;i++){const c=i/4096;S[i]=Math.round(255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055))}let k=-1,a=0,b=0,c=0;for(let i=0;i<p.length;i+=4){const n=p[i]<<16|p[i+1]<<8|p[i+2];if(n!==k){k=n;const q=toned(L[p[i]],L[p[i+1]],L[p[i+2]],t);a=S[q[0]*4096+.5|0];b=S[q[1]*4096+.5|0];c=S[q[2]*4096+.5|0]}p[i]=a;p[i+1]=b;p[i+2]=c}g.putImageData(d,0,0)}
export function lil(o={},pull={value:0}){const sh=o.shade||{c:[.86,.82,.88],b:.45,u:.12,k:o.flat?0:.8,c2:[.75,.71,.8],b2:.12,u2:.1};
 const m=new T.MeshToonMaterial({name:o.name||'',color:o.color?c3(o.color):0xffffff,/* 제작자가 한쪽 면만 그리게 해 둔 재질은 그대로 따른다. 눈 앞을 막는 판처럼 뒷면은 안 보여야 하는 것이 있다 */side:o.cull===2?T.FrontSide:o.cull===1?T.BackSide:T.DoubleSide,alphaTest:o.alpha||0,alphaToCoverage:!!o.alpha&&!o.see,transparent:!!o.see});if(o.see&&o.color)m.opacity=o.color[3];
 const U={tone:{value:new T.Vector3(0,1,1)},uL:light,uT:tint.l,uS:tint.s,pull,sc:{value:c3(sh.c||[1,1,1]).multiply(new T.Color(.86,.74,.78))},sp:{value:v4([Math.max(sh.b,.46),Math.max(.01,sh.u),sh.k,0])},sc2:{value:c3(sh.c2||[1,1,1])},sp2:{value:v4([sh.b2,Math.max(.01,sh.u2),sh.k,0])},
  mc:{value:white},mm:{value:white},mk:{value:v4(o.cap?[...c3(o.cap.c).toArray(),o.cap.c[3]*o.cap.k]:[0,0,0,0])},rc:{value:v4(o.rim?[...c3(o.rim.c).toArray(),o.rim.c[3]]:[0,0,0,0])},rp:{value:v4(o.rim?[o.rim.b,o.rim.u,o.rim.p,0]:[.5,.5,3,0])},em:{value:white},gm:{value:white},gp:{value:new T.Vector3(...(o.glow?[(o.glow.k??1)*(o.glow.c[3]??1),o.glow.dim||0,o.glow.main||0]:[0,0,0]))},ec:{value:o.glow?c3(o.glow.c):new T.Color(0,0,0)}};
 const mode=o.cap?o.cap.mode:9,glow=!!o.glow;m.userData={U,img:o.main?.name||'',info:o};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute float hid;varying float vH;uniform float pull;varying vec2 vU;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvU=vec2(uv.x,1.-uv.y);vH=hid;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 pz=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+pull,1.);gl_Position.z=pz.z/pz.w*gl_Position.w;');
  s.fragmentShader=TONE+'varying float vH;uniform vec3 tone,uL,uT,uS,sc,sc2,ec;uniform vec4 sp,sp2,mk,rc,rp;\n#ifdef GLOW\nuniform vec3 gp;uniform sampler2D em,gm;\n#endif\nuniform sampler2D mc,mm;varying vec2 vU;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
if(vH>.99)discard;
vec3 V=normalize(vViewPosition),alb=toned(diffuseColor.rgb,tone),cc=alb;float ln=dot(normal,uL)*.5+.5;
cc=mix(cc,alb*sc,(1.-smoothstep(sp.x-sp.y*.5,sp.x+sp.y*.5,ln))*sp.z);cc=mix(cc,alb*sc2,(1.-smoothstep(sp2.x-sp2.y*.5,sp2.x+sp2.y*.5,ln))*sp2.z);
#if CAP<9
vec3 mx=normalize(vec3(V.z,0.,-V.x)),my=cross(V,mx);vec2 mu=vec2(dot(mx,normal),dot(my,normal))*.49+.5;vec3 mt=texture2D(mc,vec2(mu.x,1.-mu.y)).rgb*mk.rgb;float ma=mk.a*texture2D(mm,vU).r;
#if CAP==0
cc=mix(cc,mt,ma);
#elif CAP==1
cc+=mt*ma*(1.-cc*.5);
#elif CAP==2
cc=mix(cc,1.-(1.-cc)*(1.-mt),ma);
#else
cc=mix(cc,cc*mt,ma);
#endif
#endif
float rf=pow(1.-clamp(dot(normal,V),0.,1.),rp.z);cc+=rc.rgb*rc.a*smoothstep(rp.x-rp.y*.5,rp.x+rp.y*.5,rf)*(1.-cc);
cc*=mix(uS,uT,smoothstep(sp.x-.2,sp.x+.2,ln));
#ifdef GLOW
vec4 ge=texture2D(em,vU),gk=texture2D(gm,vU);cc+=ge.rgb*gk.rgb*ec*.6*ge.a*gk.a*gp.x*mix(vec3(1.),clamp((1.-uT)*sqrt(uT),0.,1.),gp.y)*mix(vec3(1.),alb,gp.z);
#endif
outgoingLight=min(cc,vec3(1.));
#include <opaque_fragment>`);s.fragmentShader='#define CAP '+mode+'\n'+(glow?'#define GLOW\n':'')+s.fragmentShader};
 m.customProgramCacheKey=()=>'lil'+mode+glow;return m}
export const setMap=(m,t)=>{m.map=t;if(t){t.repeat.set(1,-1);t.offset.set(0,1)}m.needsUpdate=true};
export function lineMat(o,pull){const m=new T.MeshToonMaterial({side:T.BackSide,color:0xffffff});const c=c3(o.line.c),w={value:o.line.w};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{vh,lw:w,lc:{value:c},pull,uS:tint.s});s.vertexShader='attribute float hid;varying float vH;uniform float lw,pull,vh;\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nfloat md=length(mat3(modelViewMatrix)*(transformed-position));').replace('#include <project_vertex>','transformed+=normalize(objectNormal)*0.;vH=hid;\n#include <project_vertex>\nvec3 vn=normalize(normalMatrix*objectNormal);float px=-mvPosition.z*2./(projectionMatrix[1][1]*vh);float lwp=md>.03?0.:clamp(lw,.6*px,1.6*px);mvPosition.xyz+=vn*lwp;gl_Position=projectionMatrix*mvPosition;vec4 pz=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+pull-.001-lwp*3.,1.);gl_Position.z=pz.z/pz.w*gl_Position.w;');s.fragmentShader='varying float vH;uniform vec3 lc,uS;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(vH>.01)discard;outgoingLight=mix(lc,diffuseColor.rgb*vec3(.5,.3,.32),.6)*uS;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'lilline';return m}
