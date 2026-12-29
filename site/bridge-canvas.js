// One deterministic optical field shared by the last frames of 2025 and the first frames of 2026.
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const ease5=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10);};
let seed=5119;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const lamps=Array.from({length:160},()=>({phase:rand(),a:rand()*Math.PI*2,spread:rand(),power:rand(),tint:rand()}));
export const birthdayMirrorReveal=t=>ease((t-.57)/.43);
export function drawBirthdayBridge(ctx,w,h,t,inspect=false,landing=null) {
  t=clamp(t);
  const merge=ease5((t-.56)/.44), tone=ease5((t-.32)/.64), ow=w/2, oh=h*.47, size=Math.hypot(w,h);
  const remaining=1-birthdayMirrorReveal(t);
  const tail=clamp((t-.54)/.46), phaseTime=t<=.54?t:.54+.46*(1-(1-tail)**3)/2.2;
  ctx.save();ctx.clearRect(0,0,w,h);ctx.globalAlpha=1;ctx.fillStyle='rgb('+2*remaining+','+3*remaining+','+5*remaining+')';ctx.fillRect(0,0,w,h);
  const aura=ctx.createRadialGradient(ow,oh,0,ow,oh,size*.46);
  aura.addColorStop(0,`rgb(${Math.round(mix(38,29,tone))},${Math.round(mix(48,28,tone))},${Math.round(mix(68,32,tone))})`);aura.addColorStop(.44,'#0e1119');aura.addColorStop(1,'#020305');
  ctx.globalAlpha=(inspect?1:0.9)*remaining;ctx.fillStyle=aura;ctx.fillRect(0,0,w,h);
  const n=w<600?99:lamps.length;
  for(let i=0;i<n;i++){
    const q=lamps[i], dx=Math.cos(q.a), dy=Math.sin(q.a);
    const speed=.72+.28*q.spread;
    const z=t<=.54?(q.phase+t*speed)%1:Math.min(1,(q.phase+.54*speed)%1+(phaseTime-.54)*speed), reach=z*z*(.24+.29*q.spread)*size;
    const tx=ow+dx*reach,ty=oh+dy*reach;
    const paneX=(landing?.x??ow)+dx*(landing?(.31+.16*q.spread)*landing.w:(.30+.20*q.spread)*w),paneY=(landing?.y??oh)+dy*(landing?(.21+.17*q.spread)*landing.h:(.09+.10*q.spread)*h);
    const x=mix(tx,paneX,merge),y=mix(ty,paneY,merge);
    if(x<0||y<0||x>w||y>h)continue;
    const len=(2+(inspect?57:29)*z*z)*(1-merge), dim=(inspect?.39+.61*z:.13+.60*z)*(.48+.52*q.power)*remaining*ease((1-z)/.15);
    ctx.globalAlpha=dim;
    ctx.strokeStyle=q.tint<.45?'#fff0cf':'#dbe8ff';
    ctx.lineWidth=.55+q.power*(inspect?1.85:1.2);ctx.beginPath();ctx.moveTo(x-dx*len,y-dy*len);ctx.lineTo(x+dx*.5,y+dy*.5);ctx.stroke();
  }
  ctx.restore();
}
export function sendBirthdayBridge(done) {
  const c=document.createElement('canvas');Object.assign(c.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'12000',pointerEvents:'none'});
  document.body.append(c);
  const w=innerWidth,h=innerHeight,d=Math.min(1.5,devicePixelRatio||1);c.width=w*d;c.height=h*d;
  const ctx=c.getContext('2d');if(!ctx){done();return;} ctx.scale(d,d);
  const start=performance.now(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick=(clock)=>{const p=clamp((clock-start)/(reduced?120:1050));drawBirthdayBridge(ctx,w,h,p*.54);if(p<1)requestAnimationFrame(tick);else done();};
  requestAnimationFrame(tick);
}

export function warmBirthdayScene(path) {
  const url=new URL(path,location.origin);
  if(url.origin!==location.origin||url.pathname!=='/glass-review.html')throw Error('Unexpected preview destination');
  url.searchParams.set('embedded','1');url.searchParams.set('handoff','1');
  const frame=document.createElement('iframe');
  frame.title='2026 生日画面';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
  frame.src=url.href;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(frame.style,{position:'fixed',inset:'0',width:'100%',height:'100%',border:'0',zIndex:'12001',opacity:'0',transform:reducedMotion?'none':'scale(1.015)',pointerEvents:'none',background:'#020305',transition:reducedMotion?'none':'opacity 550ms cubic-bezier(.22,1,.36,1),transform 650ms cubic-bezier(.16,1,.3,1)',willChange:'opacity,transform'});
  let ready=false, used=false;
  const hear=e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='hbd-preview-ready')ready=true;};
  addEventListener('message',hear);document.body.append(frame);
  return function cross(){
    if(used)return;used=true;
    sendBirthdayBridge(()=>{
      removeEventListener('message',hear);
      if(!ready){url.searchParams.delete('embedded');location.assign(url.href);return;}
      frame.tabIndex=0;frame.removeAttribute('aria-hidden');frame.style.pointerEvents='auto';requestAnimationFrame(()=>requestAnimationFrame(()=>{frame.style.opacity='1';frame.style.transform='scale(1)';}));
      frame.contentWindow.postMessage({type:'hbd-preview-start'},location.origin);
      frame.focus();
    });
  };
}
