const clamp=(v)=>Math.max(0,Math.min(1,v));
const ease=(v)=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const ink='HB2U Traditional Kai';

export function createSpringFinale(room,{reduced=false,onExit=()=>{},getName=()=>''}={}){
 const shell=document.createElement('section');shell.className='spring-finale';shell.hidden=true;
 shell.setAttribute('aria-label','年歲冊末章');
 shell.innerHTML='<canvas role="img" aria-label="跨頁春景，一瓣桃花落在年歲冊裡"></canvas><div class="spring-controls"><button type="button" class="spring-leave">回到年歲</button><span class="spring-ending sr-only" aria-live="polite"></span><button type="button" class="spring-replay" hidden>再看一次</button></div>';
 room.append(shell);
 const sheet=document.createElement('style');sheet.textContent=`
 .spring-finale{position:absolute;inset:0;z-index:12;isolation:isolate;overscroll-behavior:none}
 .spring-finale[hidden],.spring-finale [hidden]{display:none}
 .spring-finale canvas{display:block;width:100%;height:100%}
 .spring-controls{position:absolute;inset:auto max(14px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));display:flex;justify-content:space-between;pointer-events:none}
 .spring-controls button,.spring-outro-button,.spring-jump{pointer-events:auto;background:#151b20d9;color:#eee3d3;border:0;border-bottom:1px solid #a995737d;padding:6px 9px;min-height:35px;font:13px/1.2 "HB2U Traditional Kai",serif;cursor:pointer;white-space:nowrap}
 .spring-controls button:focus-visible{outline:1px solid #f8dd9c;outline-offset:2px}
 .spring-outro-button{position:absolute;left:50%;top:13%;translate:-50% 0;z-index:5}
 .spring-jump{position:absolute;left:14px;bottom:16px;z-index:5}
 .spring-outro-button[hidden],.spring-jump[hidden]{display:none}
 @media(max-height:500px){.spring-outro-button{top:5px}.spring-controls button{min-height:28px;font-size:11px}}
 `;document.head.append(sheet);
 const canvas=shell.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:true});
 const caption=shell.querySelector('.spring-ending'),replay=shell.querySelector('.spring-replay'),leave=shell.querySelector('.spring-leave');
 const art=new Image();art.decoding='async';
 let ready=null,visible=false,frame=0,elapsed=0,lastFrame=null,W=1,H=1,dpr=1,handoff=null,beat='';
 function preload(){
  if(!ready){art.src='./spring-spread.webp';ready=art.decode().then(()=>art.naturalWidth>100).catch(()=>{ready=null;return false;});}
  return ready;
 }
 const schedule=()=>{if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(paint);};
 function resize(){
  const r=shell.getBoundingClientRect();if(!r.width||!r.height)return;
  W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1750000/(W*H)));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);schedule();
 }
 function stage(next){
  if(beat===next)return;beat=shell.dataset.beat=next;
  replay.hidden=next!=='bookmark';
  caption.textContent=next==='bookmark'?[(getName()||'').trim(),'下一歲，等你來寫。'].filter(Boolean).join('。'):'';
 }
 function fill(points,color){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 const gradient=(x,y,X,Y,stops)=>{const g=ctx.createLinearGradient(x,y,X,Y);stops.forEach(([s,c])=>g.addColorStop(s,c));return g;};
 function petal(x,y,size,angle,tilt=1,detail=true){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size*tilt);
  ctx.beginPath();ctx.moveTo(-.74,.38);ctx.bezierCurveTo(-1.26,-.07,-.87,-1.06,-.28,-1.04);
  ctx.bezierCurveTo(-.08,-1.07,.01,-.89,.14,-.96);ctx.bezierCurveTo(.63,-1.29,1.04,-.71,.92,-.12);
  ctx.bezierCurveTo(.81,.50,.29,.85,-.08,1.06);ctx.bezierCurveTo(-.29,1.05,-.56,.72,-.74,.38);ctx.closePath();
  ctx.fillStyle=gradient(-.57,-.8,.47,.82,[[0,'#f5c9c1'],[.5,'#e8a29c'],[1,'#a95459']]);ctx.fill();
  if(detail){
   ctx.save();ctx.clip();ctx.lineWidth=.013;
   for(let i=0;i<6;i++){ctx.strokeStyle='rgba(154,71,83,'+(.12+i*.018)+')';ctx.beginPath();ctx.moveTo(-.08,1.02);ctx.quadraticCurveTo(i*.10-.27,.12,i*.24-.70,-.92);ctx.stroke();}
   ctx.restore();
  }
  ctx.restore();
 }
 function bookSize(){
  const w=Math.min(W*.87,H*1.22,780),h=w*.64;
  return {x:(W-w)/2,y:(H-h)/2-H*.02,w,h};
 }
 function petalRest(v){return [v.x+v.w*.512,v.y+v.h*.135];}
 function book(v,fold=0,landing=0){
  const {x,y,w,h}=v,s=x+w*.5,b=y+h,k=Math.max(.55,w/740),cap=(.083+fold*.091)*h;
  const width=w*.5*(1-.78*fold),outer=s+width, rise=h*.115*fold;
  ctx.save();ctx.shadowColor='#080908a8';ctx.shadowBlur=27*k;ctx.shadowOffsetY=13*k;
  fill([[x-5*k,y],[s,y+3*k],[outer+6*k,y-rise],[outer+6*k,b-rise+9*k],[s,b+7*k],[x-5*k,b+8*k]],'#3b4a42');ctx.restore();
  fill([[x,y+4*k],[s,y+2*k],[s,b+5*k],[x,b+7*k]],'#b6a389');
  for(let i=2;i<=6;i+=2){ctx.strokeStyle='#73655240';ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(x,b+i*k);ctx.quadraticCurveTo(x+w*.28,b+1.8*i*k,s,b+i*k*.65);ctx.stroke();}
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.31,y-3*k,s,y+4*k);ctx.lineTo(s,b+3*k);ctx.quadraticCurveTo(x+w*.25,b-5*k,x,b);ctx.closePath();
  ctx.fillStyle=gradient(x,0,s,0,[[0,'#ede0c8'],[.24,'#f3e8d1'],[.87,'#f0e4cb'],[1,'#b9a78c']]);ctx.fill();
  fill([[s,y+4*k],[outer,y-rise],[outer,b-rise],[s,b+3*k]],gradient(s,0,outer,0,[[0,'#aa9578'],[.16,'#e2d0ad'],[.84,'#f2e5c9'],[1,'#d5be9a']]));
  if(fold>.01){
   fill([[s,y+4*k],[outer,y-rise],[outer,b-rise],[s,b+3*k]],'rgba(39,45,36,'+(fold*.17)+')');
   fill([[s,y+4*k],[outer,y-rise],[outer+2*k,y-rise+2*k],[s,y+6*k]],'#e0cba4');
  }
  ctx.save();ctx.beginPath();ctx.rect(x+1,y+4*k,w*.5-2,h-6*k);ctx.clip();
  for(let i=0;i<85;i++){const a=x+(Math.sin(i*1.714)*.5+.5)*w*.5,d=y+(Math.cos(i*2.752)*.5+.5)*h;
   ctx.strokeStyle=i%3?'#785e3821':'#fffaf06b';ctx.lineWidth=.43;ctx.beginPath();ctx.moveTo(a,d);ctx.lineTo(a+(i%7+2)*k,d+.4*k);ctx.stroke();}
  ctx.restore();
  ctx.strokeStyle='#82705a66';ctx.lineWidth=.85;ctx.beginPath();ctx.moveTo(s,y+4*k);ctx.lineTo(s,b+3*k);ctx.stroke();
  const name=(getName()||'').trim(),scale=Math.max(1,w/480),labelX=x+w*.079;
  ctx.textBaseline='middle';ctx.fillStyle='#786658';
  ctx.font=Math.max(11,w*.027)+'px "'+ink+'", serif';
  if(name)ctx.fillText('致 '+name,labelX,y+h*.31,w*.34);
  ctx.fillStyle='#413a30';ctx.font=Math.max(15,w*.040)+'px "'+ink+'", serif';
  ctx.fillText('下一歲，',labelX,y+h*.49,w*.37);
  ctx.fillText('等你來寫。',labelX,y+h*.63,w*.37);
  ctx.strokeStyle='#aa776c92';ctx.lineWidth=Math.min(1.25,scale);ctx.beginPath();ctx.moveTo(labelX,y+h*.76);ctx.lineTo(labelX+Math.min(w*.045,33),y+h*.76);ctx.stroke();
  if(landing>.04){
   const [px,py]=petalRest(v);ctx.save();ctx.globalAlpha=.23*landing;ctx.fillStyle='#766150';ctx.beginPath();ctx.ellipse(px+3*k,py+5*k,9*k,3.1*k,1.07,0,2*Math.PI);ctx.fill();ctx.restore();
  }
  // A narrow paper edge actually passes over the tip as the right leaf closes.
  return ()=>{if(fold>.01)fill([[s,y+cap],[s+fold*11*k,y+cap-7*k],[s+fold*11*k,y+cap+10*k],[s,y+cap+14*k]],'#c6b18d');};
 }
 function background(paper){
  ctx.fillStyle=paper?gradient(0,0,W,H,[[0,'#383c39'],[.53,'#262d2a'],[1,'#181f1e']]):'#101a22';ctx.fillRect(0,0,W,H);
 }
 const framing=(w,h,x=(W-w)/2,y=(H-h)/2)=>({x,y,w,h});
 const blend=(a,b,t)=>framing(mix(a.w,b.w,t),mix(a.h,b.h,t),mix(a.x,b.x,t),mix(a.y,b.y,t));
 function landscape(t){
  const ratio=art.naturalWidth/art.naturalHeight;
  const bw=Math.min(W*.965,H*.95*ratio),spread=framing(bw,bw/ratio);
  const origin=handoff?framing(handoff.w*W,handoff.h*H,handoff.x*W,handoff.y*H):framing(bw*.87,bw*.87/ratio);
  const full=Math.max(W,H*ratio)*2.38,fh=full/ratio;
  const camera=framing(full,fh,W/2-full*.744,H/2-fh*.687);
  // Edge-to-edge during the inward camera move, without exposing a second backdrop.
  camera.x=Math.max(W-full,Math.min(0,camera.x));camera.y=Math.max(H-fh,Math.min(0,camera.y));
  if(handoff?.crop){
   const fit=Math.max(origin.w,origin.h*ratio),fitH=fit/ratio;
   const printed=framing(fit,fitH,origin.x+(origin.w-fit)*.61,origin.y+(origin.h-fitH)*.5);
   const e=ease(t/2.96),edge=blend(origin,framing(W,H),e),v=blend(printed,camera,e);
   ctx.save();ctx.beginPath();ctx.rect(edge.x,edge.y,edge.w,edge.h);ctx.clip();ctx.drawImage(art,v.x,v.y,v.w,v.h);ctx.restore();return v;
  }
  const rect=t<.72?blend(origin,spread,ease(t/.72)):blend(spread,camera,ease((t-.72)/2.25));
  ctx.drawImage(art,rect.x,rect.y,rect.w,rect.h);
  if(t<1.62){ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
   ctx.globalAlpha=.45*(1-ease(t/1.62));const cx=rect.x+rect.w/2,g=gradient(cx-12,0,cx+13,0,[[0,'#2b241800'],[.49,'#29241966'],[.55,'#1b201a60'],[1,'#2b241800']]);ctx.fillStyle=g;ctx.fillRect(cx-12,rect.y,25,rect.h);ctx.restore();}
  return rect;
 }
 function paint(ts){
  frame=0;if(!visible||document.hidden)return;
  // Always show the petal cover even if the browser suspends frames.
  if(lastFrame!==null)elapsed+=Math.min(64,Math.max(0,ts-lastFrame));
  lastFrame=ts;
  const t=reduced?9:elapsed/1000,size=bookSize();
  const big=Math.hypot(W,H)*1.35,small=Math.max(8,size.w*.026);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  if(t<4.19){
   if(!handoff||t>.06)background(false);
   const v=landscape(t);
   stage(t<1.95?'spring':'petal');
   if(t>=1.95){
    const source=ease((t-1.95)/.84),u=ease((t-1.95)/2.24);
    const x=mix(v.x+v.w*.266,W*.17,source),y=mix(v.y+v.h*.346,H*.28,source);
    const near=Math.pow(u,8.5);
    petal(mix(x,W*.5,u),mix(y,H*.5,u)+H*.072*Math.sin(Math.PI*u),mix(Math.max(3.5,v.w*.007),big,near),mix(-.75,.2,u),mix(.55,1,u),u<.67);
   }
  }else{
   stage(t<5.88?'landing':t<7.38?'closing':'bookmark');
   background(true);
   const progress=clamp((t-4.19)/1.69),land=ease(progress),fold=.64*ease((t-5.97)/1.41);
   size.x+=size.w*.185*fold;
   const [lx,ly]=petalRest(size);
   const mask=book(size,fold,land);
   petal(mix(W*.5,lx,land),mix(H*.5,ly,land)+H*.062*Math.sin(Math.PI*land),mix(small,big,Math.pow(1-progress,10)),mix(.2,.71,land)-fold*.48,1,land>.38);
   mask();
  }
  if(t<7.39)schedule();
 }
 function reset(){cancelAnimationFrame(frame);frame=0;elapsed=0;lastFrame=null;beat='';stage(reduced?'bookmark':'spring');schedule();}
 replay.addEventListener('click',()=>{handoff=null;reset();leave.focus({preventScroll:true});});
 leave.addEventListener('click',()=>{hide();onExit();});
 function vis(){cancelAnimationFrame(frame);frame=0;lastFrame=null;schedule();}
 function hide(){document.removeEventListener('visibilitychange',vis);visible=false;cancelAnimationFrame(frame);frame=0;shell.hidden=true;window.removeEventListener('resize',resize);}
 async function show(origin=null){
  if(!(await preload()))return false;
  handoff=origin;visible=true;shell.hidden=false;resize();window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',vis);
  // The final page text can arrive after the landscape art; repaint once it loads.
  document.fonts?.load('20px "'+ink+'"','下一歲，等你來寫。').then(schedule).catch(()=>{});
  reset();leave.focus({preventScroll:true});return true;
 }
 return {preload,show,hide};
}
