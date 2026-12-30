// One versioned, same-origin byte request per visit. Optional preload and the
// real mount share this entry; the 2D fallback never waits on it.
const asset='./carousel-musicbox.glb?v=d6dd22ef7bb3';
let job=null,modelFailure=false;
const connection=()=>navigator.connection??null;
const slow=()=>{
 const n=connection();
 return !!n&&(n.saveData===true||['slow-2g','2g','3g'].includes(n.effectiveType)||(Number.isFinite(n.downlink)&&n.downlink<1.35));
};
function sharedBytes(speculative){
 if(job)return job;
 const ctl=new AbortController(), entry={ctl,speculative,state:'pending'};
 job=entry;
 entry.bytes=fetch(asset,{cache:'force-cache',signal:ctl.signal,credentials:'same-origin',priority:speculative?'low':'auto'}).then(async r=>{
  if(!r.ok)throw Error('carousel model HTTP '+r.status);
  const b=await r.arrayBuffer(),v=new DataView(b);
  if(b.byteLength<20||b.byteLength>5e6||v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==b.byteLength)throw Error('carousel model invalid');
  entry.state='ready';return b;
 }).catch(e=>{if(e.name!=='AbortError')modelFailure=true;entry.state='failed';if(job===entry)job=null;throw e;});
 if(speculative)entry.bytes.catch(()=>{});
 return entry;
}
export function prewarmCarouselModel({reduced=false,early=false}={}){
 const n=connection();
 if(modelFailure||reduced||document.hidden||!window.WebGL2RenderingContext||n?.saveData===true)return false;
 // Safari does not expose NetworkInformation. A trusted opening action
 // can still start one low-priority download shared with the eventual mount.
 if(!early&&(!n||slow()||n.effectiveType!=='4g'||!(n.downlink>=3.2)||!(n.rtt<=300)))return false;
 sharedBytes(true);return true;
}
export function dropCarouselWarm({onlySpeculative=false}={}){
 const current=job;
 if(!current||(onlySpeculative&&!current.speculative))return;
 job=null;if(current.state==='pending')current.ctl.abort();
}
export async function loadCarouselModel(parse){
 if(modelFailure)throw Error('carousel model failed this visit');
 // NetworkInformation is an estimate. Chromium may report '3g' even on
 // a fast link. Do not use it to veto a scene the viewer has chosen to open.
 if(connection()?.saveData===true&&job?.state!=='ready'){dropCarouselWarm();throw Error('carousel data-saving fallback');}
 const entry=sharedBytes(false);entry.speculative=false;
 let timeout;
 try{
  return await Promise.race([
   entry.bytes.then(parse),
   new Promise((_,reject)=>{timeout=setTimeout(()=>{
    if(entry.state==='pending'&&job===entry)dropCarouselWarm();
    reject(Error('carousel model time budget'));
   },11500);})
  ]);
 }finally{
  clearTimeout(timeout);
  if(job===entry&&entry.state!=='pending')job=null;
 }
}
