// 사진첩: 옷장과 같은 브라우저 저장소에 따로 보관
let db=null;const req=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
export async function init(){try{db=await new Promise((a,b)=>{const r=indexedDB.open('fitting-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error);setTimeout(()=>b(Error('timeout')),4000)});return(await req(db.transaction('p').objectStore('p').getAll())).sort((a,b)=>b.id-a.id)}catch{db=null;return[]}}
export async function put(p){if(!db)return false;try{const t=db.transaction('p','readwrite');t.objectStore('p').put(p);await new Promise((a,b)=>{t.oncomplete=a;t.onabort=t.onerror=()=>b(t.error)});return true}catch{return false}}
export async function del(id){if(db)try{db.transaction('p','readwrite').objectStore('p').delete(id)}catch{}}
