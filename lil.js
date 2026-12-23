// lilToon에 가까운 셰이딩: 그림자색 2단, 매트캡, 림라이트, 발광, 외곽선
import * as T from 'three';
export const vh={value:800};export const light={value:new T.Vector3(.3,.5,1).normalize()},world=new T.Vector3(.55,.7,.75).normalize();
export const tint={l:{value:new T.Color(1,1,1)},s:{value:new T.Color(1,1,1)}};
const v4=a=>new T.Vector4(...a),c3=a=>new T.Color().setRGB(a[0],a[1],a[2],T.SRGBColorSpace);
export const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
export function lil(o={},pull={value:0}){const sh=o.shade||{c:[.86,.82,.88],b:.45,u:.12,k:o.flat?0:.8,c2:[.75,.71,.8],b2:.12,u2:.1};
 const m=new T.MeshToonMaterial({name:o.name||'',color:o.color?c3(o.color):0xffffff,side:T.DoubleSide,alphaTest:o.alpha||0,alphaToCoverage:!!o.alpha&&!o.see,transparent:!!o.see});if(o.see&&o.color)m.opacity=o.color[3];
 const U={uL:light,uT:tint.l,uS:tint.s,pull,sc:{value:c3(sh.c||[1,1,1]).multiply(new T.Color(.86,.74,.78))},sp:{value:v4([Math.max(sh.b,.46),Math.max(.01,sh.u),sh.k,0])},sc2:{value:c3(sh.c2||[1,1,1])},sp2:{value:v4([sh.b2,Math.max(.01,sh.u2),sh.k,0])},
  mc:{value:white},mm:{value:white},mk:{value:v4(o.cap?[...c3(o.cap.c).toArray(),o.cap.c[3]*o.cap.k]:[0,0,0,0])},rc:{value:v4(o.rim?[...c3(o.rim.c).toArray(),o.rim.c[3]]:[0,0,0,0])},rp:{value:v4(o.rim?[o.rim.b,o.rim.u,o.rim.p,0]:[.5,.5,3,0])},em:{value:white},ec:{value:o.glow?c3(o.glow.c):new T.Color(0,0,0)}};
 const mode=o.cap?o.cap.mode:9,glow=!!o.glow;m.userData={U,img:o.main?.name||'',info:o};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute float hid;varying float vH;uniform float pull;varying vec2 vU;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvU=vec2(uv.x,1.-uv.y);vH=hid;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 pz=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+pull,1.);gl_Position.z=pz.z/pz.w*gl_Position.w;');
  s.fragmentShader='varying float vH;uniform vec3 uL,uT,uS,sc,sc2,ec;uniform vec4 sp,sp2,mk,rc,rp;uniform sampler2D mc,mm,em;varying vec2 vU;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
if(vH>.99)discard;
vec3 V=normalize(vViewPosition),alb=diffuseColor.rgb,cc=alb;float ln=dot(normal,uL)*.5+.5;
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
cc+=texture2D(em,vU).rgb*ec*.6;
#endif
outgoingLight=min(cc,vec3(1.));
#include <opaque_fragment>`);s.fragmentShader='#define CAP '+mode+'\n'+(glow?'#define GLOW\n':'')+s.fragmentShader};
 m.customProgramCacheKey=()=>'lil'+mode+glow;return m}
export const setMap=(m,t)=>{m.map=t;if(t){t.repeat.set(1,-1);t.offset.set(0,1)}m.needsUpdate=true};
export function lineMat(o,pull){const m=new T.MeshToonMaterial({side:T.BackSide,color:0xffffff});const c=c3(o.line.c),w={value:o.line.w};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{vh,lw:w,lc:{value:c},pull,uS:tint.s});s.vertexShader='attribute float hid;varying float vH;uniform float lw,pull,vh;\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nfloat md=length(mat3(modelViewMatrix)*(transformed-position));').replace('#include <project_vertex>','transformed+=normalize(objectNormal)*0.;vH=hid;\n#include <project_vertex>\nvec3 vn=normalize(normalMatrix*objectNormal);float px=-mvPosition.z*2./(projectionMatrix[1][1]*vh);float lwp=md>.03?0.:clamp(lw,.6*px,1.6*px);mvPosition.xyz+=vn*lwp;gl_Position=projectionMatrix*mvPosition;vec4 pz=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+pull-.001-lwp*3.,1.);gl_Position.z=pz.z/pz.w*gl_Position.w;');s.fragmentShader='varying float vH;uniform vec3 lc,uS;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(vH>.01)discard;outgoingLight=mix(lc,diffuseColor.rgb*vec3(.5,.3,.32),.6)*uS;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'lilline';return m}
