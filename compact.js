import * as T from './vendor/three/build/three.module.js';
// 같은 점을 하나로 합친다. FBX는 삼각형마다 점을 따로 둬서 표정·체형 데이터가 몇 배로 커진다
export function compact(g){const P=g.attributes.position,n=P.count;if(g.index||P.isInterleavedBufferAttribute)return;const A=Object.entries(g.attributes),MO=Object.entries(g.morphAttributes),H=new Uint32Array(n),K=new Uint32Array(n);
 const mix=(a,s)=>{const f=a.array,q=a.itemSize;const u=f instanceof Float32Array?new Uint32Array(f.buffer,f.byteOffset,f.length):f;for(let i=0;i<n;i++)for(let k=0;k<q;k++){let x=u[i*q+k]|0;if(x===-2147483648)x=0;H[i]=Math.imul(H[i]^x+s,0x9E3779B1);H[i]^=H[i]>>>15;K[i]=Math.imul(K[i]+x^s,0x85EBCA6B);K[i]^=K[i]>>>13}};
 A.forEach(([,a],i)=>mix(a,i+1));MO.forEach(([,L],j)=>L.forEach((a,i)=>mix(a,i+100+j*5000)));
 const map=new Map,id=new Uint32Array(n),src=[];for(let i=0;i<n;i++){const k=H[i]*2097152+(K[i]&2097151);let j=map.get(k);if(j===undefined){j=src.length;map.set(k,j);src.push(i)}id[i]=j}
 if(src.length>n*.8)return;const cut=a=>{const q=a.itemSize,o=new a.array.constructor(src.length*q);for(let i=0;i<src.length;i++)for(let k=0;k<q;k++)o[i*q+k]=a.array[src[i]*q+k];const b=new T.BufferAttribute(o,q,a.normalized);b.name=a.name;return b};
 for(const[k,a]of A)g.setAttribute(k,cut(a));for(const[k,L]of MO)g.morphAttributes[k]=L.map(cut);g.setIndex(new T.BufferAttribute(src.length<65535?Uint16Array.from(id):id,1))}
