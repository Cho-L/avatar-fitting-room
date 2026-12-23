// 머리카락·치마·리본 흔들림: 뼈 끝점을 용수철처럼 따라오게 한다
import * as T from 'three';
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),q1=Q(),q2=Q(),q3=Q(),a=V(),b=V(),c=V(),d=V(),e=V();
const SKIP=/thumb|index|middle|ring(?!l?bon)(?=[_.\s-]?(prox|inter|dist|\d|finger))|little|pinky|finger|twist|roll|toe|eye|jaw|tongue|breast|bust|chest_?[lr]|butt|cheek|teeth|collider|ik/i;
export class Springs{
 constructor(rig){this.list=[];const H=new Set;for(const o of Object.values(rig.b))for(let n=o;n&&n!==rig.root;n=n.parent)H.add(n);if(!H.size)return;
  const used=new Set;for(const m of rig.meshes||[]){if(!m.isSkinnedMesh)continue;const I=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight;for(let i=0;i<I.count;i+=3)for(let k=0;k<4;k++)if(W.getComponent(i,k)>.05)used.add(m.skeleton.bones[I.getComponent(i,k)])}
  const live=o=>used.has(o)||o.children.some(x=>x.isBone&&live(x)),leg=new Set([rig.b.LeftUpperLeg,rig.b.RightUpperLeg]);
  const add=(o,under)=>{const k=o.children.find(x=>x.isBone&&x.position.lengthSq()>1e-12);if(!k||this.list.length>420)return;this.list.push({o,axis:k.position.clone(),base:o.quaternion.clone(),cur:null,prev:V(),low:under});for(const x of o.children)if(x.isBone)add(x,under)};
  const walk=n=>{for(const o of n.children){if(!o.isBone&&!o.children.length||o.isMesh)continue;if(H.has(o)){walk(o);continue}if(/twist|roll/i.test(o.name)){walk(o);continue}if(SKIP.test(o.name)||!o.isBone||!live(o))continue;if(o.children.some(x=>x.isBone))add(o,n===rig.b.Hips||leg.has(n));}};
  walk(rig.root);this.rig=rig}
 rest(){for(const s of this.list){s.base.copy(s.o.quaternion);s.o.updateWorldMatrix(true,false);s.o.matrixWorld.decompose(d,s.rq??=Q(),e);s.cur=null}}
 still(){for(const s of this.list)s.o.quaternion.copy(s.base)}
 step(t,caps,body){for(const s of this.list){const o=s.o,p=o.parent;o.updateMatrix();p.matrixWorld.decompose(d,q1,e);q2.copy(q1).multiply(s.base).slerp(q3.copy(body).multiply(s.rq),.4);a.copy(o.position).applyMatrix4(p.matrixWorld);b.copy(s.axis).applyQuaternion(q2).multiply(e);const L=b.length();if(L<1e-5)continue;
   c.copy(a).add(b);if(!s.cur){s.cur=c.clone();s.prev.copy(c)}
   const n=e.copy(s.cur).sub(s.prev).multiplyScalar(.3).add(s.cur);s.prev.copy(s.cur);n.addScaledVector(d.copy(c).sub(s.cur),.16);const w=Math.sin(t*1.7+a.x*4+a.y*2)*.5+Math.sin(t*.63+a.z*5)*.5;n.x+=w*L*.006;n.z+=(w+.3)*L*.005;
   if(s.low)for(const k of caps){d.copy(k.b).sub(k.a);const u=Math.max(0,Math.min(1,((n.x-k.a.x)*d.x+(n.y-k.a.y)*d.y+(n.z-k.a.z)*d.z)/d.lengthSq()));d.multiplyScalar(u).add(k.a);const D=n.distanceTo(d);if(D<k.r&&D>1e-5)n.sub(d).multiplyScalar(k.r/D).add(d)}
   n.sub(a).setLength(L);s.cur.copy(a).add(n);q3.setFromUnitVectors(b.normalize(),n.normalize());q3.multiply(q2);o.quaternion.copy(q1.invert().multiply(q3));o.updateMatrix();o.matrixWorld.multiplyMatrices(p.matrixWorld,o.matrix)}}}
export function legCaps(b){const r=[];for(const S of['Left','Right'])for(const[x,y,R]of[['UpperLeg','LowerLeg',.052],['LowerLeg','Foot',.04]])if(b[S+x]&&b[S+y])r.push({a:b[S+x].getWorldPosition(V()),b:b[S+y].getWorldPosition(V()),r:R});return r}
