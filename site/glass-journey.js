import { PerspectiveCamera, Vector3 } from './review-three/three.module.min.js';
import { drawBirthdayBridge, birthdayMirrorReveal } from './bridge-canvas.js';
import {createWhiteout} from './gymnase-whiteout.js';

import { BIRTHDAY_TEMPLATE_YEAR, createGiftFragment, makeGiftProfile, parseGiftFragment } from './gift-profile.js';

const room=document.querySelector('.room'), control=room.querySelector('.hold');
const previewQuery=new URLSearchParams(location.search);
const settingsRoute=previewQuery.get('settings')==='1';
const giftExpected=previewQuery.get('gift')==='1';
const profileStorageKey='hb2u.preview.profile.v1';
const sharedGift=parseGiftFragment(location.hash);
// An explicitly opened recipient link may restore its name on the same
// browser's bare preview URL. A missing/bad marked link still fails closed.
if(giftExpected&&!settingsRoute&&sharedGift.kind==='valid'){
 try{localStorage.setItem(profileStorageKey,location.hash);}catch{}
}
const localGift=(()=>{
 try{return parseGiftFragment(localStorage.getItem(profileStorageKey)||'');}
 catch{return {kind:'none'};}
})();
const giftEntry=sharedGift.kind!=='none'?sharedGift:giftExpected?{kind:'invalid'}:localGift.kind==='valid'?localGift:sharedGift;
function mountPreviewSettings(){
 const publicPreview=new URL('./',location.href).href;
 document.title='收禮資料 · 生日預覽設定';
 const css=document.createElement('style');
 css.textContent=`
 html body{overflow:auto;background:#101827;color:#2d2530}
 .room[data-profile-settings]{height:auto;min-height:100svh;overflow:visible;display:block;background:radial-gradient(ellipse at 40% 7%,#273344,#101827 74%)}
 .preview-profile-panel{box-sizing:border-box;max-width:530px;margin:0 auto;padding:clamp(22px,6vw,37px);background:#f6edda;border:1px solid #c5aa79;border-radius:4px 4px 9px 9px;box-shadow:0 2px #a7895c,0 5px #d0ba94,0 18px 50px #060b14a3;text-align:left;font:400 15px/1.55 system-ui,sans-serif}
 .preview-profile-shell{padding:max(29px,env(safe-area-inset-top)) 16px max(34px,env(safe-area-inset-bottom))}
 .preview-profile-panel h1{font:600 clamp(24px,6vw,32px)/1.24 "Noto Serif TC",serif;letter-spacing:.05em;margin:7px 0 8px;color:#262d2c}
 .preview-profile-panel p{margin:0 0 16px;color:#685e51}
 .preview-profile-panel small{color:#7a6346;letter-spacing:.12em}
 .preview-profile-panel label{display:grid;gap:5px;color:#393c35;font-weight:600;margin:14px 0}
 .preview-profile-panel input{box-sizing:border-box;width:100%;min-width:0;min-height:48px;padding:9px 12px;border:1px solid #9b876e;border-radius:7px;background:#fffbf1;color:#272f2c;font:inherit;font-size:16px}
 .preview-profile-panel :is(input,button,a):focus-visible{outline:2px solid #526954;outline-offset:3px}
 .preview-profile-panel dl{margin:16px 0 8px;border-block:1px solid #bda98e;padding:6px 0}
 .preview-profile-panel dl div{display:grid;grid-template-columns:5.9em 1fr;gap:9px;padding:7px 0;align-items:baseline}
 .preview-profile-panel dt{font-weight:600;color:#514334}
 .preview-profile-panel dd{margin:0;color:#364a41;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
 .preview-profile-panel .profile-message{min-height:22px;margin:6px 0;color:#80443b;font-size:13px}
 .preview-profile-panel .profile-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
 .preview-profile-panel button,.preview-profile-panel a{box-sizing:border-box;min-height:44px;padding:9px 14px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #8d785a;border-radius:999px;background:transparent;color:#4e463a;text-decoration:none;font:500 14px/1.25 system-ui,sans-serif;cursor:pointer}
 .preview-profile-panel button[type=submit]{background:#3f5348;border-color:#3f5348;color:#fff8e8}
 .preview-profile-panel button:disabled{cursor:default;opacity:.48}
 .preview-profile-panel [hidden]{display:none!important}
 .preview-profile-panel .profile-clear{font-size:13px;margin-top:12px;border:none;padding-inline:0;color:#685e51;text-decoration:underline}
 @media(max-width:370px){.preview-profile-panel dl div{grid-template-columns:5.3em 1fr;font-size:14px}}
 `;
 document.head.append(css);
 room.setAttribute('data-profile-settings','');
 const shell=document.createElement('div');shell.className='preview-profile-shell';
 shell.innerHTML='<main class="preview-profile-panel" lang="zh-Hant"><small>生日頁 · 測試預覽</small><h1>收禮資料</h1><p>填一次，同步到封印、信件、年歲冊和結尾。資料只保存在這個瀏覽器，不會替換公開範例。</p><form><label>收禮人英文姓名<input name="recipient" maxlength="50" autocomplete="off" spellcheck="false" required placeholder="照收禮人的拼法填寫"></label><label>出生日期（西曆）<input name="birth" type="date" min="1901-01-01" max="'+BIRTHDAY_TEMPLATE_YEAR+'-12-31" required></label><dl aria-label="各場景對應"><div><dt>月亮封印</dt><dd data-profile-output="seal">尚未填寫</dd></div><div><dt>信件抬頭</dt><dd data-profile-output="letter">尚未填寫</dd></div><div><dt>年歲冊</dt><dd data-profile-output="calendar">尚未填寫</dd></div><div><dt>骨牌與木馬</dt><dd data-profile-output="finale">尚未填寫</dd></div></dl><p class="profile-message" role="status"></p><div class="profile-actions"><button type="submit">套用到這台裝置</button><a>返回預覽</a></div><button type="button" class="profile-clear" hidden>清除本機設定</button></form></main>';
 room.replaceChildren(shell);
 const form=shell.querySelector('form'),name=form.elements.recipient,birth=form.elements.birth;
 const apply=form.querySelector('[type=submit]'),clear=form.querySelector('.profile-clear'),msg=form.querySelector('.profile-message');
 form.querySelector('a').href=publicPreview;
 const initial=sharedGift.kind==='valid'?sharedGift.profile:localGift.profile;
 if(initial){name.value=initial.englishName;birth.value=initial.birthDate;}
 clear.hidden=localGift.kind!=='valid';
 const output=(which,t)=>{form.querySelector('[data-profile-output="'+which+'"]').textContent=t;};
 const values=()=>({englishName:name.value,birthDate:birth.value});
 function refresh(){
  const v=makeGiftProfile(values(),'000000000000000000000000');
  apply.disabled=!v;
  msg.textContent=!v&&(name.value&&birth.value)?'請核對英文拼法和完整出生日期。':'';
  if(!v){for(const k of ['seal','letter','calendar','finale'])output(k,'尚未填寫');return;}
  const y=Number(v.celebrationDate.slice(0,4)), day=v.celebrationDate.slice(5).split('-').map(Number).join('.');
  output('seal',v.englishName+' · '+v.birthDate+' · '+v.age+' 歲');
  output('letter',v.englishName+' · 出生年 '+v.birthYear+' · '+day+' 生日');
  output('calendar',v.birthYear+' 出生 → '+y+' 年 '+v.age+' 歲 · '+(v.age+1)+' 頁');
  output('finale','Happy Birthday · '+v.englishName);
 }
 form.addEventListener('input',refresh);
 form.addEventListener('submit',e=>{
  e.preventDefault();const token=createGiftFragment(values());if(!token){refresh();return;}
  try{localStorage.setItem(profileStorageKey,token);location.replace(publicPreview);}
  catch{msg.textContent='這個瀏覽器無法儲存資料，請關閉無痕或在其他瀏覽器開啟。';}
 });
 clear.addEventListener('click',()=>{
  try{localStorage.removeItem(profileStorageKey);clear.hidden=true;name.value='';birth.value='';refresh();msg.textContent='已清除這台裝置的資料。';}
  catch{msg.textContent='清除失敗，請在瀏覽器設定中清除這個網站的資料。';}
 });
 refresh();
}

window.addEventListener('hashchange',event=>{
 const before=new URL(event.oldURL).hash,after=new URL(event.newURL).hash;
 if(before===after)return;
 if(giftExpected||parseGiftFragment(before).kind!=='none'||parseGiftFragment(after).kind!=='none')location.reload();
});
const giftProfile=giftEntry.kind==='valid'?giftEntry.profile:null;
if(settingsRoute&&!giftExpected&&sharedGift.kind==='valid'){
 mountPreviewSettings();
}else if(giftEntry.kind==='invalid'){
 const main=document.createElement('main');main.lang='zh-Hant';
 main.setAttribute('role','alert');main.textContent='這份生日連結不完整，或目前不支援這個版本。請向送禮人取得原始連結。';
 main.style.cssText='max-width:28em;margin:32vh auto;padding:0 22px;text-align:center;color:#eae3d8;line-height:1.7;';
 room.replaceChildren(main);
}else{
// Delegate only the other physical affordances. Text on the letter and age pages remains selectable.
for(const type of ['contextmenu','dragstart'])room.addEventListener(type,e=>{
 if(e.target instanceof Element && e.target.closest('.date-seal,.page-corner,.year-nav button,.postcard-turn,.postcard-art,.zodiac-art'))e.preventDefault();
});
// Original procedural sound effects. No samples, tracks, microphone capture, or network IO.
function makeHbdSound({living=()=>true}={}){
 let ac=null,bus=null,buf=null,loop=null,off=false,quiet=false,lastPaper=-Infinity,seed=92823;
 // Original D-major birthday waltz, 3/4 at 118: bell melody plus a small 1–2–3 felt accompaniment.
 // The ending leaves room for the C-sharp pickup to lift back into F-sharp; no sampled music.
 const quarter=60/118;
 const waltz=[
  [[50,66,69],[[0,78,.43],[.5,81,.43],[1,86,.82],[2,83,.41],[2.5,81,.38]]],
  [[43,67,71],[[0,79,.68],[.75,83,.63],[1.5,88,.58],[2.25,86,.62]]],
  [[45,67,73],[[0,85,.41],[.5,81,.41],[1,79,.77],[2,76,.43],[2.5,73,.39]]],
  [[54,69,74],[[0,78,.63],[.75,81,.64],[1.5,88,.56],[2.25,86,.66]]],
  [[47,66,74],[[0,83,.41],[.5,86,.41],[1,90,.82],[2,88,.40],[2.5,86,.38]]],
  [[43,67,71],[[0,83,.63],[.75,81,.63],[1.5,79,.42],[2,74,.42],[2.5,79,.36]]],
  [[45,67,73],[[0,81,.44],[.5,85,.44],[1,88,.67],[1.75,91,.64],[2.5,88,.38]]],
  [[50,66,69],[[0,86,.68],[.75,81,.65],[1.5,78,.59],[2.5,73,.31]]],
 ];
 const motif=(()=>{
  const slots=new Map();
  const note=(beat,voice)=>{if(!slots.has(beat))slots.set(beat,[]);slots.get(beat).push(voice);};
  waltz.forEach(([chord,tune],bar)=>{
   const down=bar*3;
   for(const [beat,pitch,length] of tune)note(down+beat,{pitch,length,kind:'bell',accent:beat===0?1.06:beat%1===0?1:.89});
   note(down,{pitch:chord[0],length:.91,kind:'bass',accent:1});
   note(down+1,{pitch:chord[1],length:.44,kind:'waltz',accent:1});
   note(down+2,{pitch:chord[2],length:.34,kind:'waltz',accent:.82});
  });
  return [...slots].sort(([a],[b])=>a-b).map(([beat,notes])=>[beat*quarter,notes]);
 })();
 const boxPeriod=waltz.length*3*quarter,boxVoices=new Map();
 let boxWanted=false,boxTimer=0,boxOrigin=null,boxPhase=0,boxSlot=0;
 let bookWanted=false,bookTimer=0,bookNext=0,bookSlot=0,paperIndex=0;
 const paperVoices=new Set(),bookVoices=new Set(),breathVoices=new Set();
 let breathOutput=null,endingOutputRefresh=false;
 const active=new Set(),rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const gain=()=>off||quiet||document.hidden?0:.64;
 function level(){if(bus&&ac){const t=ac.currentTime;bus.gain.setTargetAtTime(gain(),t,.024);}}
 function track(s){active.add(s);s.onended=()=>{active.delete(s);try{s.disconnect()}catch{}};}
 function stopTransient(){for(const s of active)if(!boxVoices.has(s)){try{s.stop()}catch{}active.delete(s);}if(loop){try{loop.s.stop()}catch{}loop=null;}}
 function stop(){bookWanted=false;pauseBook();pauseBox(true);stopTransient();}
 function unlock(){
  if(off||!living())return false;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  try{if(!ac){ac=new AC();bus=ac.createGain();bus.gain.value=gain();const limiter=ac.createDynamicsCompressor();
   breathOutput=limiter;limiter.threshold.value=-19;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.005;limiter.release.value=.14;bus.connect(limiter);limiter.connect(ac.destination);const owned=ac;ac.addEventListener('statechange',()=>{if(owned!==ac)return;level();syncBox();syncBookAudio();});}
  // Only an explicit, trusted input invokes unlock; visibility never calls resume.
  if(ac.state==='suspended'||ac.state==='interrupted')void ac.resume().then(()=>{syncBox();syncBookAudio();},()=>{});
  else{syncBox();syncBookAudio();}
  return true;}catch{return false;}
 }
 const can=()=>ac&&ac.state==='running'&&!document.hidden&&!off&&!quiet&&living();
 function slotAfter(phase){
  const cycle=Math.floor(Math.max(0,phase)/boxPeriod),offset=Math.max(0,phase)-cycle*boxPeriod;
  const j=motif.findIndex(([at])=>at>=offset-.0005);
  return cycle*motif.length+(j<0?motif.length:j);
 }
 function timeOfSlot(j){return boxOrigin+Math.floor(j/motif.length)*boxPeriod+motif[j%motif.length][0];}
 function pauseBox(end=false){
  clearTimeout(boxTimer);boxTimer=0;
  const now=ac?.currentTime??0;
  if(boxOrigin!==null)boxPhase=Math.max(0,now-boxOrigin)%boxPeriod;
  boxOrigin=null;
  for(const [source,{envelope,start}] of boxVoices){
   // Immediately cancel any future note. Gently release already ringing tines.
   try{
    if(start<=now&&typeof envelope.gain.cancelAndHoldAtTime==='function'){
     envelope.gain.cancelAndHoldAtTime(now);envelope.gain.setTargetAtTime(.0001,now,.010);source.stop(now+.048);
    }else source.stop(now);
   }catch{}
  }
  if(end){boxWanted=false;boxPhase=0;}
 }
 function pumpBox(){
  boxTimer=0;
  if(!boxWanted||!can()){pauseBox();return;}
  const now=ac.currentTime;
  // Delayed UI frames must not replay a backlog of notes all at once.
  if(timeOfSlot(boxSlot)<now-.060)boxSlot=slotAfter(Math.max(0,now-boxOrigin));
  for(let n=0;n<5;n++){
   const at=timeOfSlot(boxSlot);if(at>now+.32)break;
   const [offset,notes]=motif[boxSlot%motif.length],tick=Math.max(now+.004,at);
   for(const {pitch,length,kind,accent} of notes){
    const hz=440*Math.pow(2,(pitch-69)/12),span=Math.min(length*quarter+.08,boxPeriod-offset-.040);
    if(kind==='bell'){
     const peak=(pitch>=88?.046:.050)*accent;
     tone(tick,span,hz,hz,peak,'sine',true);
     tone(tick+.006,Math.min(.25,span*.81),hz*2.009,hz*2.002,.0124*accent,'sine',true);
     tone(tick,.095,hz*3.986,hz*3.963,.0030*accent,'sine',true);
    }else{
     const bass=kind==='bass';
     tone(tick+.009,span,hz,hz*(bass?.995:1),(bass?.013:.010)*accent,'sine',true,null,bass?.038:.024);
    }
   }
   boxSlot++;
  }
  boxTimer=setTimeout(pumpBox,58);
 }
 function syncBox(){
  if(!boxWanted||!can()){pauseBox();return;}
  if(boxTimer)return;
  if(boxOrigin===null){boxOrigin=ac.currentTime+.030-boxPhase;boxSlot=slotAfter(boxPhase);}
  pumpBox();
 }
 function startMusicBox(){
  if(!boxWanted)boxWanted=true;
  restorePlayback();syncBox();
 }
 function noteCaptureRelease(){endingOutputRefresh=true;}
 function switchToPlayback(){
  try{const session=navigator.audioSession;if(session&&session.type!=='playback')session.type='playback';}catch{}
 }
 function retireCaptureOutput(){
  if(!endingOutputRefresh)return;
  endingOutputRefresh=false;
  if(!ac)return;
  const old=ac;
  pauseBook();pauseBox();stopTransient();stopVoices(breathVoices);stopVoices(paperVoices);
  breathPaperBank.length=0;ac=bus=buf=breathOutput=null;lastPaper=-Infinity;
  try{void old.close().catch(()=>{});}catch{}
 }
 function completeCalendarCapture(){
  // The input tracks have already ended. Retire the shared recording graph
  // now, so the next tap never has to close and open audio routes together.
  switchToPlayback();retireCaptureOutput();
 }
 function prepareCaptureOutput(){
  // Safari may leave the existing context connected to playback when the
  // session has just switched to play-and-record. Rebuild inside the tap.
  endingOutputRefresh=true;retireCaptureOutput();
  return unlock();
 }
 function prepareEndingOutput(trusted=false){
  if(off||quiet||document.hidden||!living())return;
  if(!(trusted||navigator.userActivation?.isActive===true)){restorePlayback();return;}
  completeCalendarCapture();return unlock();
 }
 function awaitEndingOutput(safeDelay=250){
  if(off||can()||!ac)return null;
  const current=ac;
  return new Promise(resolve=>{
   let timer;
   const finish=()=>{current.removeEventListener('statechange',check);clearTimeout(timer);resolve();};
   const check=()=>{if(current!==ac||off||can())finish();};
   current.addEventListener('statechange',check);
   timer=setTimeout(finish,safeDelay);check();
  });
 }
 function musicBoxBeat(){
  if(!boxWanted||boxOrigin===null||!can())return null;
  const now=ac.currentTime,stamp=ac.getOutputTimestamp?.()?.contextTime;
  const audible=Number.isFinite(stamp)&&stamp>0&&stamp<=now&&now-stamp<.40?
   stamp:now-Math.min(.18,Math.max(0,ac.outputLatency||ac.baseLatency||0));
  const beat=(audible-boxOrigin)/quarter;
  return beat>=0?beat:null;
 }
 function stopVoices(list){
  for(const s of list){try{s.stop()}catch{}active.delete(s);}
  list.clear();
 }
 function pauseBook(){
  clearTimeout(bookTimer);bookTimer=0;bookNext=0;stopVoices(bookVoices);
 }
 function pumpBook(){
  bookTimer=0;
  if(!bookWanted||!can()){pauseBook();return;}
  const now=ac.currentTime;
  if(bookNext<now-.055)bookNext=now+.22; // never catch up a background backlog
  if(bookNext<=now+.12){
   const at=Math.max(now+.008,bookNext),hz=[87.31,98,82.41,92.50][bookSlot%4];
   tone(at,.54,hz,hz*.94,.009,'sine',false,bookVoices,.078);
   tone(at+.018,.24,hz*2.007,hz*1.98,.0038,'sine',false,bookVoices,.055);
   bookNext+=bookSlot++%3===1?3.46:2.79;
  }
  bookTimer=setTimeout(pumpBook,100);
 }
 function syncBookAudio(){
  if(!bookWanted||!can()){pauseBook();return;}
  if(bookTimer)return;
  if(!bookNext)bookNext=ac.currentTime+1.15;
  pumpBook();
 }
 function setBookAudio(v){
  const next=Boolean(v);
  if(bookWanted===next)return;
  bookWanted=next;if(!next){bookSlot=0;pauseBook();stopVoices(paperVoices);}else syncBookAudio();
 }
 function suspendSceneAudio(){pauseBook();stopVoices(paperVoices);pauseBox();stopTransient();level();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendSceneAudio();else{level();syncBox();syncBookAudio();}});
 window.addEventListener('pagehide',stop);
 function makeNoise(){if(buf)return buf;buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rand()*2-1;return buf;}
 function amp(start,dur,val,attack){
  const n=ac.createGain();n.gain.setValueAtTime(.0001,start);n.gain.linearRampToValueAtTime(val,start+Math.min(dur*.35,attack));n.gain.exponentialRampToValueAtTime(.0001,start+dur);n.connect(bus);return n;
 }
 function detachSource(s,tail,group){track(s);group?.add(s);s.onended=()=>{active.delete(s);boxVoices.delete(s);group?.delete(s);for(const n of [s,...tail])try{n.disconnect()}catch{}};}
 function tone(time,dur,pitch,end,vol,type='sine',forBox=false,group=null,attack=.009){
  if((group===bookVoices&&group.size>=2)||(forBox&&boxVoices.size>=14))return;
  const a=amp(time,dur,vol,attack),s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(pitch,time);s.frequency.exponentialRampToValueAtTime(end,time+dur);s.connect(a);detachSource(s,[a],group);
  if(forBox)boxVoices.set(s,{envelope:a,start:time});
  s.start(time);s.stop(time+dur+.012);
 }
 function noise(time,dur,hz,end,vol,q=.8,attack=.019,group=null){
  if(group===paperVoices&&group.size>=4)return;
  const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,time);f.frequency.exponentialRampToValueAtTime(end,time+dur);
  const s=ac.createBufferSource(),a=amp(time,dur,vol,attack);s.buffer=makeNoise();s.loop=true;s.connect(f);f.connect(a);detachSource(s,[f,a],group);s.start(time,rand());s.stop(time+dur+.01);
 }
 // Recorded book-paper rustle by planish, public domain:
 // https://commons.wikimedia.org/wiki/File:Turning_a_page.ogg
 // Three gently tapered excerpts, at recording speed; no impact/click samples.
 const breathPaperClips=[
  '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'
 ];
 const breathPaperBank=[];let breathSheet=0;
 function breathPaper(){
  if(!ac||ac.state!=='running'||document.hidden||off||!living()||!breathOutput||breathVoices.size>1)return 0;
  const reportedLatency=Math.max(0,Number(ac.outputLatency)||0);
  if(reportedLatency>.108)return 0;
  const which=breathSheet++%breathPaperClips.length;
  try{
   if(!breathPaperBank[which]){
    const raw=atob(breathPaperClips[which]),clip=ac.createBuffer(1,raw.length/2,16000),samples=clip.getChannelData(0);
    for(let i=0;i<samples.length;i++){
     const word=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
     samples[i]=(word<<16>>16)/32768;
    }
    breathPaperBank[which]=clip;
   }
   const source=ac.createBufferSource(),level=ac.createGain(),at=ac.currentTime+.006;
   source.buffer=breathPaperBank[which];
   level.gain.value=[.94,.87,.91][which];
   source.connect(level);level.connect(breathOutput);
   detachSource(source,[level],breathVoices);source.start(at);
   // The mic must ignore the entire rustle and output delay, not just its onset.
   return Math.ceil((.019+source.buffer.duration+reportedLatency)*1000);
  }catch{return 0;}
 }
 function stopBreathPaper(){stopVoices(breathVoices);}
 function restorePlayback(){
  if(!ac||off||quiet||document.hidden||!living())return;
  // Safari can briefly suspend its output when the capture route is released.
  if(ac.state==='suspended'||ac.state==='interrupted'){
   try{void ac.resume().then(()=>{level();syncBookAudio();syncBox();},()=>{});}catch{}
  }else{level();syncBookAudio();syncBox();}
 }
 function paperTurn(dir,ms,gesture='turn'){
  if(!bookWanted||!can())return;
  const v=[.93,1.07,1.01,.87,1.12,.97,1.04][paperIndex++%7];
  const pace=Math.min(1,Math.max(0,(ms-100)/380)),t=ac.currentTime+.010;
  const reverse=dir<0;
  if(gesture==='lift'){
   // The first visible hand bend gets a single dry grain event, not one tick per pointer move.
   const grain=(reverse?2180:2530)*v;
   noise(t,.147,grain,grain*.59,.058*v,1.35,.013,paperVoices);
   noise(t+.023,.102,880/v,520/v,.027,1.24,.014,paperVoices);
   return;
  }
  const soft=gesture==='return';
  const duration=soft?.092+pace*.05:.080+pace*.204;
  const hz=(reverse?1570:2040)*v;
  noise(t,duration,hz,hz*(reverse?.62:.52),(soft?.037:.071)*(.79+.21*pace),.82,.017,paperVoices);
  if(!soft&&duration>.105)noise(t+duration*.38,duration*.61,850/v,455/v,(gesture==='release'?.019:.025)*v,1.02,.018,paperVoices);
 }
 function paperLand(dir){
  if(!bookWanted||!can())return;
  const v=[.90,1.06,1,.96][paperIndex%4],hz=(dir<0?535:610)*v;
  noise(ac.currentTime+.007,.060,hz,hz*.59,.040*v,1.11,.012,paperVoices);
 }
 function stopWind(){if(!loop)return;const {s,a}=loop;loop=null;const t=ac.currentTime;a.gain.setTargetAtTime(.0001,t,.09);try{s.stop(t+.35)}catch{}}
 function wind(power=0,dragging=false){
  if(!can()){stopWind();return}
  if(!loop){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=makeNoise();s.loop=true;f.type='lowpass';f.Q.value=.38;f.frequency.value=620;a.gain.value=.0001;s.connect(f);f.connect(a);a.connect(bus);detachSource(s,[f,a]);s.start();loop={s,f,a,stamp:-Infinity};}
  const t=ac.currentTime;if(t-loop.stamp<.042)return;loop.stamp=t;const p=Math.min(1,Math.max(0,power));loop.f.frequency.setTargetAtTime(640+2050*p,t,.095);loop.a.gain.setTargetAtTime(.048+p*(dragging?.15:.11),t,.10);
 }
 function hit(id,detail=0){
  if(!can())return;
  const t=ac.currentTime+.008,N=(o,d,h,e,g,q,a)=>noise(t+o,d,h,e,g,q,a),T=(o,d,h,e,g,type)=>tone(t+o,d,h,e,g,type);
  switch(id){
   case 'bridge':N(0,.83,420,1960,.13,1.35,.36);T(.11,.72,205,164,.061);break;
   case 'seal':T(0,.20,117,84,.12,'triangle');N(.018,.13,1700,850,.10,1.2);break;
   case 'fracture':
    N(0,.11,2950,6000,.33,1.1,.002);T(0,.15,170,81,.24,'triangle');
    for(let i=0;i<7;i++){const hz=2150+rand()*4200;N(.034+i*i*.0058,.10+i*.013,4300,1250,.125/(1+i*.1),2,.003);T(.06+i*i*.0054,.085+i*.007,hz,hz*.82,.033);}
    N(.32,.94,2750,620,.17,.76,.07);break;
   case 'wind-out':N(0,.89,2850,440,.22,.65,.11);T(.08,.53,107,61,.09);break;
   case 'moon':T(0,.95,132,97,.11);N(.05,.75,580,220,.082,.62,.2);break;
   case 'metal':T(0,.43,1420,1390,.11);T(.005,.22,2350,2130,.073);N(0,.076,3200,2300,.13,1.1,.003);break;
   case 'unseal':T(0,.17,485,335,.083,'triangle');N(0,.12,2400,1000,.16,1.2,.004);N(.13,.34,1000,2050,.12,.7,.07);break;
   case 'extract':N(0,.51,2520,1310,.105,1.02,.057);N(.085,.30,990,545,.054,1.29,.047);N(.29,.24,1930,1160,.042,.92,.054);break;
   case 'unfold':N(0,.56,970,3300,.20,.72,.075);N(.37,.17,690,350,.10,1,.035);break;
   case 'page':
    if(t-lastPaper<.10)break;lastPaper=t;N(0,.22,2600+detail*180,1130,.177,1.0,.035);N(.115,.15,920,480,.081,1.1,.035);break;
   case 'settle':N(0,.072,690,250,.115,1.2,.002);T(0,.095,218,140,.082,'triangle');break;
   case 'tile':T(0,.11,685+detail*44,360+detail*35,.18,'triangle');N(0,.092,2250+detail*130,870,.135,1.7,.003);break;
   case 'reveal':N(0,1.13,2220,1390,.143,1.45,.22);N(.08,.8,645,390,.075,.75,.06);break;
  }
 }
 return{unlock,resumeNeeded:()=>ac&&(ac.state==='suspended'||ac.state==='interrupted'),hit,wind,stopWind,stop,startMusicBox,musicBoxBeat,setBookAudio,paperTurn,paperLand,breathPaper,stopBreathPaper,restorePlayback,noteCaptureRelease,completeCalendarCapture,prepareCaptureOutput,prepareEndingOutput,awaitEndingOutput,captureContext:()=>ac,
  setMuted(v){off=Boolean(v);if(off)suspendSceneAudio();else{level();syncBox();syncBookAudio();}},
  setQuiet(v){quiet=Boolean(v);if(quiet)suspendSceneAudio();else{level();syncBox();syncBookAudio();}}};
}
function hbdSoundButton(panel,sound,{absolute=true,allowGesture=()=>true}={}){
 const css=document.createElement('style');
 css.textContent=`
 .hbd-audio-toggle{position:relative;isolation:isolate;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#f4e5d2;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 .hbd-audio-toggle::before{content:"";position:absolute;z-index:-1;inset:6px;border:1px solid #f7e4ce3d;border-radius:50%;background:#1b182459;transition:background .18s,border-color .18s}
 [data-carousel-handoff]>.hbd-audio-toggle,.room:has(.domino-finale[data-phase=done])>.hbd-audio-toggle{color:#584c3a}
 [data-carousel-handoff]>.hbd-audio-toggle::before,.room:has(.domino-finale[data-phase=done])>.hbd-audio-toggle::before{border-color:#7a614b4d;background:#fff1db54}
 .hbd-audio-toggle[hidden]{display:none}
 .hbd-audio-toggle[data-pinned]{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));z-index:40}
 .hbd-audio-toggle svg{width:17px;height:17px;pointer-events:none;opacity:.82}
 .hbd-audio-toggle:is(:focus-visible,:active) svg{opacity:1}
 .hbd-audio-toggle[aria-pressed=true] .sound-off,.hbd-audio-toggle[aria-pressed=false] .sound-on{display:none}
 @media(hover:hover){.hbd-audio-toggle:hover::before{border-color:currentColor}.hbd-audio-toggle:hover svg{opacity:1}}
 .hbd-audio-toggle:focus-visible{outline:2px solid currentColor;outline-offset:1px}
 .hbd-audio-toggle:active{transform:scale(.94)}
 `;
 document.head.append(css);
 const b=document.createElement('button');b.type='button';b.className='hbd-audio-toggle';
 if(absolute)b.dataset.pinned='';
 b.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h3.6l4.6-3.9V19l-4.6-4H3z"/><path class="sound-on" d="M14.7 9.5a3.6 3.6 0 0 1 0 5m2.9-8a7.3 7.3 0 0 1 0 11"/><path class="sound-off" d="m15 14.6 5.3-5.3"/></svg>';
 let muted=false,armed=false;
 const sync=()=>{b.setAttribute('aria-label',armed&&!muted?'關閉音效':'開啟音效');b.setAttribute('aria-pressed',String(armed&&!muted));};
 sync();b.addEventListener('click',e=>{
  muted=armed&&!muted;sound.setMuted(muted);
  if(!muted)armed=panel.hasAttribute('data-domino-active')&&e.isTrusted?sound.prepareEndingOutput(true):sound.unlock();
  sync();
 });panel.append(b);
 const gesture=e=>{if(e.isTrusted&&!b.contains(e.target)&&allowGesture(e)&&!(e.type==='keydown'&&![' ','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))&&!muted&&(!armed||sound.resumeNeeded())){armed=sound.unlock();sync();}};
 panel.addEventListener('pointerdown',gesture,{capture:true,passive:true});panel.addEventListener('keydown',gesture,{capture:true});panel.addEventListener('click',gesture,{capture:true});
 return b;
}

const hbdSound=makeHbdSound();
const caption=document.querySelector('#status'), replay=room.querySelector('.replay'), meter=room.querySelector('progress');
const canvas=document.createElement('canvas');
canvas.className='flight-canvas';canvas.setAttribute('aria-hidden','true');
room.prepend(canvas);
const whiteoutCanvas=document.createElement('canvas');
whiteoutCanvas.className='flight-canvas';whiteoutCanvas.style.opacity='0';whiteoutCanvas.setAttribute('aria-hidden','true');canvas.after(whiteoutCanvas);
let whiteout=null, whiteoutPrimed=false;
function prepareWhiteout(){if(whiteoutPrimed)return;whiteoutPrimed=true;if(enter.get('snow-test')==='canvas'){room.dataset.whiteout='fallback';return;}try{whiteout=createWhiteout(whiteoutCanvas,{seamlessMoon:true});whiteout?.frame(0);room.dataset.whiteout=whiteout?'original':'unavailable';}catch(e){whiteout=null;room.dataset.whiteout='unavailable';console.warn('Whiteout could not start',e.message);}}
function drawWhiteout(dt,opacity,enterMoon=false,pullback=0){
 whiteoutCanvas.style.opacity=whiteout?String(opacity):'0';
 if(whiteout&&opacity>0.002)whiteout.frame(dt,{leverPosition:charge,enterMoon,pullback});
}
const ctx=canvas.getContext('2d',{alpha:true});
const camera=new PerspectiveCamera(58,1,.1,60), point=new Vector3();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let w=1,h=1,scale=1,touch=false,raf=0,last=0,fractureTime=0,boost=0,lastShade=0;
let stage='seal',bridgeLanding=null,bridgeStart=0,charge=0,armed=false,releasing=false,sealOpenedAt=0;
const enter=new URLSearchParams(giftProfile?'':location.search), carry=enter.get('handoff')==='1',bridgeFrom=carry?.54:0;
const rawDemoName=new URLSearchParams(location.hash.slice(1)).get('demo-name')||'';
const safeDemoName=[...rawDemoName.normalize('NFC').replace(/[^\p{Script=Latin}\p{Mark} '’.-]/gu,'').trim().replace(/\s+/g,' ')].slice(0,50).join('');
const editedEnglishName=/\p{Script=Latin}/u.test(safeDemoName)?safeDemoName:'';
const previewSalutation='Zoe Xia',previewBirthDate='1999-12-30',previewBirthYear=Number(previewBirthDate.slice(0,4));
// This designated preview's default date is explicitly approved for public display.
// An alternate name or a personalized gift link cannot inherit the public birth date.
const previewActiveBirthDate=editedEnglishName?null:previewBirthDate;
const birthdayEnglishName=giftProfile?.englishName||editedEnglishName||previewSalutation;
const embedded=enter.get('embedded')==='1'&&window.parent!==window;
const jumpParam=enter.get('scene');
const jump=['bridge-review','glass','snow','moon','earth','letter'].includes(jumpParam)?jumpParam:null;
const soundStart=!embedded&&!jump;
let arrivedSignal=false, go=!embedded&&!soundStart, startGate=null;
const audioToggle=hbdSoundButton(room,hbdSound,{allowGesture:e=>go||
 (e.type==='click'&&!!startGate?.contains(e.target))});
if(soundStart){
 audioToggle.hidden=true;
 const css=document.createElement('style');
 css.textContent=`
 .bridge-sound-start{position:absolute;z-index:41;left:50%;top:50%;display:grid;place-items:center;box-sizing:border-box;width:clamp(66px,10vw,78px);aspect-ratio:1;transform:translate(-50%,-50%);padding:0;border:1px solid #e9dfd75e;border-radius:50%;background:linear-gradient(152deg,#f4e7d42b,#0713261c 52%,#4a50682b);color:#fff4e4;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:inset 0 1px 1px #fff5,inset 0 -1px 1px #c4bbff35,0 5px 22px #0004;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .18s ease-out,border-color .2s,box-shadow .2s}
 .bridge-sound-start svg{width:23px;height:23px;pointer-events:none}
 @media(hover:hover){.bridge-sound-start:hover{border-color:#f7d9ae;box-shadow:inset 0 1px #fff3,0 4px 18px #0006}}
 .bridge-sound-start:focus-visible{outline:2px solid #f7d9ae;outline-offset:4px}
 .bridge-sound-start:active{transform:translate(-50%,-50%) scale(.96)}
 @media(prefers-reduced-motion:reduce){.bridge-sound-start{transition:none}}
 `;
 document.head.append(css);
 const b=document.createElement('button');b.type='button';b.className='bridge-sound-start';b.setAttribute('aria-label','開啟聲音並開始');
 b.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.7 18.3 12 8 18.3V5.7Z"/></svg>';
 startGate=b;room.append(b);
 b.addEventListener('click',e=>{
  if(!e.isTrusted||go)return;
  const hadFocus=document.activeElement===b;
  go=true;startGate=null;b.remove();audioToggle.hidden=false;
  if(hadFocus&&e.detail===0)audioToggle.focus({preventScroll:true});
 });
}
if(embedded)addEventListener('message',e=>{if(e.origin===location.origin&&e.source===window.parent&&e.data?.type==='hbd-preview-start')go=true;});
const inspect=jump==='bridge-review';if(inspect)room.dataset.inspect='yes';
let seed=404;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const snow=Array.from({length:176},()=>({a:random()*Math.PI*2,r:.25+random()*9.4,z:.4+random()*33,edge:random(),w:.38+random()*1.6,pace:.7+random()*.7}));
// Canvas adapter of the public Whiteout flake shader. Keep its three depth
// bands, forward motion and shutter projection for browsers without WebGL 2.
const portableFlakes=Array.from({length:1750},()=>({x:random()*18,y:random()*6,z:random(),band:random(),fall:.9+random()*1.2,grain:random(),edge:random()}));
const portable={d:0,t:40,wind:0,speed:70/3.6};
let fractureSeeds=[];
function sampleCrackOrigins(){
 const bounds=room.getBoundingClientRect(),samples=[];
 for(const path of room.querySelectorAll('.pen-mirror #crack path')){try{
  const m=path.getScreenCTM(),len=path.getTotalLength();if(!m||!(len>0))continue;
  const n=Math.max(2,Math.min(22,Math.ceil(len*Math.hypot(m.a,m.b)/3)));
  for(let i=0;i<n;i++){
   const v=path.getPointAtLength((i+.5)*len/n);
   const x=m.a*v.x+m.c*v.y+m.e-bounds.left,y=m.b*v.x+m.d*v.y+m.f-bounds.top;
   if(x>=0&&x<=bounds.width&&y>=0&&y<=bounds.height)samples.push([x,y]);
  }
 }catch{}}
 return samples;
}
function crackOrigin(phase,seed){
 if(phase>=1||!fractureSeeds.length)return null;
 return fractureSeeds[Math.min(fractureSeeds.length-1,Math.max(0,Math.floor(seed*fractureSeeds.length)))];
}
const modulo=(n,d)=>((n%d)+d)%d;
function drawPortableWhiteout(dt,unfold=1,visibility=1){
 const flow=smooth(unfold),speedTarget=mix(70,110,smooth(charge))/3.6;
 portable.speed+=(speedTarget-portable.speed)*(1-Math.exp(-dt/(touch?.62:1.05)));
 const accelerated=clamp((portable.speed-70/3.6)/(40/3.6));
 portable.t+=dt;portable.d+=dt*portable.speed*(1+1.45*accelerated)*flow;
 portable.wind+=(1.6+1.7*Math.sin(portable.t*.23))*dt*flow;
 const cx=w*.5,cy=h*.43,focal=Math.max(h*.93,w*.56),limit=w<600?950:portableFlakes.length;
 const trail=reduced?0:Math.max(smooth((charge-.09)/.91),releasing?.90:0);
 const exposure=.007+trail*(.023+.067*accelerated),plate=Math.min(w*.87,1000),slab=Math.min(h*.46,480);
 ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='screen';
 for(let i=0;i<limit;i++){
  const f=portableFlakes[i],L=f.band<.50?12:f.band<.8?24:48;
  const z=modulo(f.z*L-portable.d,L)+.5;
  const wx=modulo(f.x+portable.wind,18)-9;
  const wy=modulo(f.y-f.fall*portable.t,6)-1.22;
  const z0=z+portable.speed*(1+1.45*accelerated)*exposure;
  const px=cx+focal*wx/z,py=cy-focal*wy/z;
  const px0=cx+focal*(wx-2*exposure)/z0,py0=cy-focal*(wy+f.fall*exposure)/z0;
  const origin=crackOrigin(unfold,f.edge),sx=origin?.[0]??(cx+(f.edge-.5)*plate),sy=origin?.[1]??(h*.49+(f.edge-.5)*slab*.54);
  const x=mix(sx,px,flow),y=mix(sy,py,flow),x0=mix(sx,mix(px,px0,trail),flow),y0=mix(sy,mix(py,py0,trail),flow);
  if(Math.min(x,x0)>w+15||Math.max(x,x0)<-15||Math.min(y,y0)>h+15||Math.max(y,y0)<-15)continue;
  const depthFade=smooth((z-.5)/.50)*smooth((L+.5-z)/(L*.18));
  const near=clamp(1-z/19),beam=Math.exp(-Math.abs(wx)/(2+z*.14));
  const alpha=mix(.24, (.12+.78*near)*(.32+.68*beam)*depthFade,flow)*visibility*smooth(unfold*3);
  if(alpha<.017)continue;
  ctx.globalAlpha=alpha;
  ctx.strokeStyle=f.grain<.12?'#e5d9c5':f.grain>.85?'#a9c7f0':'#e7eef9';
  ctx.lineWidth=mix(.65+f.grain*.37,Math.max(.68,Math.min(3.7,focal*(.004+.007*f.grain*f.grain)/z)),flow);
  ctx.beginPath();if(Math.hypot(x-x0,y-y0)<1.25){ctx.fillStyle=ctx.strokeStyle;ctx.arc(x,y,ctx.lineWidth*.57,0,Math.PI*2);ctx.fill();}else{ctx.moveTo(x0,y0);ctx.lineTo(x,y);ctx.stroke();}
 }
 ctx.restore();
}
const moonMarks=Array.from({length:28},()=>({x:(random()-.5)*2,y:(random()-.5)*2,r:.018+random()*.075,o:.055+random()*.13}));
const clamp=(x)=>Math.max(0,Math.min(1,x));const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const finale=document.createElement('section');finale.className='letter-finale';finale.hidden=true;
finale.innerHTML='<div class="letter-envelope" aria-hidden="true"><div class="paper-body"></div><div class="paper-interior"></div><i class="seal-seam" aria-hidden="true"></i><div class="paper-pocket"></div><div class="letter-flap"><span class="paper-face paper-outer"></span><span class="paper-face paper-lining"></span></div></div><button type="button" class="date-seal" aria-label="打開生日紀念封印" aria-expanded="false" disabled><svg aria-hidden="true" viewBox="0 0 100 100" class="seal-engraved"><defs><linearGradient id="seal9-silverFace" x1="0" y1="0" x2=".88" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f2f2f2"/><stop offset=".30" stop-color="#dfe1e4"/><stop offset=".56" stop-color="#c5c9cf"/><stop offset=".76" stop-color="#cdd0d4"/><stop offset="1" stop-color="#acb2ba"/></linearGradient><linearGradient id="seal9-silverBevel" x1=".25" y1="0" x2=".65" y2="1"><stop stop-color="#fbfbfa"/><stop offset=".36" stop-color="#d3d6da"/><stop offset=".38" stop-color="#abb2ba"/><stop offset=".77" stop-color="#b7bbc2"/><stop offset="1" stop-color="#7b838d"/></linearGradient><linearGradient id="seal9-millEdge" x1=".55" y1="0" x2=".66" y2="1"><stop stop-color="#e0e1e3"/><stop offset=".57" stop-color="#9198a1"/><stop offset=".81" stop-color="#4a5158"/><stop offset="1" stop-color="#737b85"/></linearGradient><radialGradient id="seal9-silverLight" cx=".26" cy=".14" r=".91"><stop stop-color="#fffdfa" stop-opacity=".4"/><stop offset=".66" stop-color="#e6e7e8" stop-opacity="0"/><stop offset="1" stop-color="#66707b" stop-opacity=".10"/></radialGradient><linearGradient id="seal9-goldBed" x1=".3" y1="0" x2=".62" y2="1"><stop stop-color="#523606"/><stop offset=".18" stop-color="#745016"/><stop offset=".50" stop-color="#aa7933"/><stop offset=".77" stop-color="#76501a"/><stop offset="1" stop-color="#644116"/></linearGradient><linearGradient id="seal9-antiqueStud" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#664619"/><stop offset=".45" stop-color="#9e6e2a"/><stop offset=".74" stop-color="#b28641"/><stop offset="1" stop-color="#664518"/></linearGradient><linearGradient id="seal9-silverCut" x1=".17" y1="0" x2=".75" y2="1"><stop stop-color="#535b63"/><stop offset=".29" stop-color="#737b85"/><stop offset=".62" stop-color="#8c949e"/><stop offset="1" stop-color="#6e7680"/></linearGradient><clipPath id="seal9-faceClip"><circle cx="50" cy="50" r="48.48"/></clipPath><filter id="seal9-engrave" x="-.12" y="-.22" width="1.24" height="1.44" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx=".38" dy=".42" result="down"/><feComposite in="SourceAlpha" in2="down" operator="out" result="upper"/><feFlood flood-color="#24282b" flood-opacity=".65" result="inkDark"/><feComposite in="inkDark" in2="upper" operator="in" result="darkEtch"/><feOffset in="SourceAlpha" dx="-.22" dy="-.29" result="up"/><feComposite in="SourceAlpha" in2="up" operator="out" result="lower"/><feFlood flood-color="#fff3d4" flood-opacity=".51" result="inkLight"/><feComposite in="inkLight" in2="lower" operator="in" result="lightEtch"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="darkEtch"/><feMergeNode in="lightEtch"/></feMerge></filter><filter id="seal9-engraveSilver" x="-.17" y="-.15" width="1.34" height="1.3" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx=".45" dy=".55" result="down"/><feComposite in="SourceAlpha" in2="down" operator="out" result="upper"/><feFlood flood-color="#25292e" flood-opacity=".65" result="silverDark"/><feComposite in="silverDark" in2="upper" operator="in" result="darkEtch"/><feOffset in="SourceAlpha" dx="-.34" dy="-.40" result="up"/><feComposite in="SourceAlpha" in2="up" operator="out" result="lower"/><feFlood flood-color="#e4e7eb" flood-opacity=".68" result="silverLight"/><feComposite in="silverLight" in2="lower" operator="in" result="lightEtch"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="darkEtch"/><feMergeNode in="lightEtch"/></feMerge></filter><path id="seal9-birth" d="M 13 50 A 37 37 0 0 1 87 50"/><path id="seal9-recipient" d="M 7.15 50 A 42.85 42.85 0 0 0 92.85 50"/></defs><circle cx="50" cy="50.72" r="49.1" fill="url(#seal9-millEdge)"/><circle cx="50" cy="50" r="49.15" fill="url(#seal9-silverBevel)"/><circle cx="50" cy="50" r="48.39" fill="url(#seal9-silverFace)"/><g clip-path="url(#seal9-faceClip)"><image x="0" y="0" width="100" height="100" href="data:image/webp;base64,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" opacity=".14" style="mix-blend-mode:soft-light"/><circle cx="50" cy="50" r="48.5" fill="url(#seal9-silverLight)"/></g><circle cx="50" cy="50" r="48.51" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width=".17"/><g data-seal-rivets fill="url(#seal9-antiqueStud)" filter="url(#seal9-engrave)"><circle cx="50.0000" cy="5.0000" r=".61"/><circle cx="58.7791" cy="5.8647" r=".61"/><circle cx="67.2208" cy="8.4254" r=".61"/><circle cx="75.0007" cy="12.5839" r=".61"/><circle cx="81.8198" cy="18.1802" r=".61"/><circle cx="87.4161" cy="24.9993" r=".61"/><circle cx="91.5746" cy="32.7792" r=".61"/><circle cx="94.1353" cy="41.2209" r=".61"/><circle cx="95.0000" cy="50.0000" r=".61"/><circle cx="94.1353" cy="58.7791" r=".61"/><circle cx="91.5746" cy="67.2208" r=".61"/><circle cx="87.4161" cy="75.0007" r=".61"/><circle cx="81.8198" cy="81.8198" r=".61"/><circle cx="75.0007" cy="87.4161" r=".61"/><circle cx="67.2208" cy="91.5746" r=".61"/><circle cx="58.7791" cy="94.1353" r=".61"/><circle cx="50.0000" cy="95.0000" r=".61"/><circle cx="41.2209" cy="94.1353" r=".61"/><circle cx="32.7792" cy="91.5746" r=".61"/><circle cx="24.9993" cy="87.4161" r=".61"/><circle cx="18.1802" cy="81.8198" r=".61"/><circle cx="12.5839" cy="75.0007" r=".61"/><circle cx="8.4254" cy="67.2208" r=".61"/><circle cx="5.8647" cy="58.7791" r=".61"/><circle cx="5.0000" cy="50.0000" r=".61"/><circle cx="5.8647" cy="41.2209" r=".61"/><circle cx="8.4254" cy="32.7792" r=".61"/><circle cx="12.5839" cy="24.9993" r=".61"/><circle cx="18.1802" cy="18.1802" r=".61"/><circle cx="24.9993" cy="12.5839" r=".61"/><circle cx="32.7792" cy="8.4254" r=".61"/><circle cx="41.2209" cy="5.8647" r=".61"/></g><g fill="url(#seal9-goldBed)" font-family="Arial, &apos;Liberation Sans&apos;, sans-serif" font-weight="400" text-anchor="middle"><text data-seal-part="birth" font-size="9.5" letter-spacing=".23" filter="url(#seal9-engrave)"><textPath href="#seal9-birth" startOffset="50%"></textPath></text><text data-seal-part="name" font-size="7.55" letter-spacing="1.14" filter="url(#seal9-engrave)"><textPath href="#seal9-recipient" startOffset="50%"></textPath></text></g><text data-seal-part="age" x="49.6" y="50" text-anchor="middle" dominant-baseline="central" font-family="Arial, &apos;Liberation Sans&apos;, sans-serif" font-weight="400" font-size="39" letter-spacing=".30" fill="url(#seal9-silverCut)" filter="url(#seal9-engraveSilver)"></text></svg></button>';
room.append(finale);
// NASA/JPL-Caltech/Space Science Institute, PIA12570. Existing lunar print,
// bundled to prevent a missed remote load from drawing a substitute white disc.
const moonPrint='data:image/webp;base64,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';
finale.style.setProperty('--moon-print','url("'+moonPrint+'")');
const moonPreload=new Image();moonPreload.src=moonPrint;
const postcard=document.createElement('figure');postcard.className='postcard-letter';postcard.lang='zh-Hant';postcard.hidden=true;postcard.setAttribute('aria-label','2026 生日明信片');
postcard.innerHTML='<div class="postcard-art" aria-hidden="true"><svg viewBox="0 0 240 232" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="postal-dusk" cx=".57" cy=".43" r=".70"><stop stop-color="#26384b"/><stop offset="1" stop-color="#101d2d"/></radialGradient></defs><rect width="240" height="232" fill="url(#postal-dusk)"/><circle cx="132" cy="101" r="35" fill="none" stroke="#bccad0" stroke-opacity=".64" stroke-width=".6"/><path d="M4 190C36 190 39 142 74 146S112 190 162 148s39-42 78-32" fill="none" stroke="#a4b7c3" stroke-opacity=".78" stroke-width=".65"/><path d="M0 202C50 190 52 156 88 161s59 29 104-20 31-35 48-36" fill="none" stroke="#d9c49b" stroke-opacity=".53" stroke-width=".55"/><circle cx="135" cy="171" r="2.1" fill="#f3db9d"/></svg></div><figcaption class="postcard-copy"><span class="postcard-eyebrow">二零二六</span><p>願你走向想去的遠方，<br>回頭也總有一盞燈亮著。</p><span class="postcard-date">2.27</span></figcaption>';
const letterRecipient=document.createElement('bdi');
letterRecipient.className='letter-recipient';letterRecipient.lang='en';letterRecipient.dir='ltr';
letterRecipient.textContent=birthdayEnglishName;letterRecipient.hidden=!birthdayEnglishName;
postcard.querySelector('.postcard-eyebrow').after(letterRecipient);
{
 const date=postcard.querySelector('.postcard-date'),year=postcard.querySelector('.postcard-eyebrow'),map='零一二三四五六七八九';
 const start=giftProfile?.birthYear??previewBirthYear;
 postcard.setAttribute('data-personalized','');
 year.textContent='出生 · '+[...String(start)].map(n=>map[Number(n)]).join('');
 year.setAttribute('aria-label','出生年份 '+start);
 if(giftProfile){
  const wish=postcard.querySelector('.postcard-copy p');
  date.setAttribute('aria-label','本次生日 '+giftProfile.celebrationDate);
  wish.replaceChildren(giftProfile.wish[0],document.createElement('br'),giftProfile.wish[1]);
  date.textContent=giftProfile.celebrationDate.slice(5).split('-').map(Number).join('.');
 }else{date.textContent='';date.hidden=true;}
}

if(document.fonts)queueMicrotask(()=>{
 document.fonts.load('400 100px "Great Vibes"',letterRecipient.textContent).then(()=>{
  const ink=document.createElement('canvas').getContext('2d');
  if(!ink)return;
  ink.font='400 100px "Great Vibes"';
  const metrics=ink.measureText(letterRecipient.textContent);
  const ratio=Math.max(metrics.width,metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight)/100+.12;
  letterRecipient.style.setProperty('--letter-name-run',String(Math.max(1,ratio)));
  postcard.style.setProperty('--dedication-name-run',String(Math.max(1,ratio)));
 }).catch(()=>{});
});
const years=document.createElement('div');years.className='postcard-years';years.hidden=true;
years.innerHTML='<div class="year-sheet"><div class="zodiac-art"></div><span class="year-kicker" aria-hidden="true"></span><span class="year-number sr-only" aria-live="polite"></span><span class="year-count sr-only"></span></div><div class="turn-shadow" aria-hidden="true"></div><div class="turn-leaf" aria-hidden="true"></div>';
const yearLeft=document.createElement('div');yearLeft.className='year-left dedication-page';yearLeft.hidden=true;yearLeft.innerHTML='<span class="year-left-label"></span><strong class="year-left-number age-stamp"></strong><span class="year-left-note" hidden></span><span class="year-left-age"></span>';postcard.append(yearLeft,years);
const bookHinge=document.createElement('div');bookHinge.className='book-hinge';bookHinge.hidden=true;
const bookCover=document.createElement('div');bookCover.className='book-cover-back';bookCover.setAttribute('aria-hidden','true');
bookHinge.append(yearLeft,bookCover);postcard.append(bookHinge);
room.append(postcard);
const bookMotionStyle=document.createElement('style');
bookMotionStyle.textContent=`
@font-face {font-family:'HB2U Traditional Kai Supplement';src:url('./zodiac-prints/HB2U-Traditional-Kai-supplement.woff') format('woff');font-style:normal;font-weight:400;font-display:swap}
.room .postcard-letter[lang=zh-Hant] :is(.year-left,.year-left-label,.year-left-age,.year-left-note,.age-stamp text,.printed-paper,.printed-paper b,.postcard-copy,.postcard-copy p,.postcard-eyebrow){font-family:'HB2U Traditional Kai','HB2U Traditional Kai Supplement','Noto Serif TC','Songti TC',serif}

.room .postcard-letter {transition:none}

.room[data-phone-flow] .postcard-letter[data-pocket-retreat][data-letter-full]:not(.reading-years){clip-path:inset(0 0 var(--retreat-mask,0px) 0)}
.room[data-domino-active] :is(.year-nav,.postcard-turn,.book-wind,.rotate-book-hint,.replay){visibility:hidden}

.paper-bridge{position:absolute;left:0;top:0;z-index:6;pointer-events:none;overflow:hidden;transform-origin:0 0;color:#263141;background:#f1e8d8}
.paper-bridge::after,.book-cover-back[data-letter-face]::after{content:'';position:absolute;inset:0 auto 0 0;width:12px;background:linear-gradient(90deg,#69513962,transparent);opacity:var(--crease-shadow,0);pointer-events:none}
.room[data-crease-motion] :is(.postcard-turn,.letter-finale){visibility:hidden}
.room[data-crease-motion=refit] .postcard-letter{visibility:hidden}
.room[data-crease-motion] .book-hinge{z-index:2}
.room[data-crease-motion] .book-cover-back[data-letter-face]{overflow:hidden;background:#f1e8d8;box-shadow:0 5px 13px #17110e3b,inset 0 0 0 1px #fff8e850}
.room[data-crease-motion] .book-cover-back[data-letter-face]::after{--crease-shadow:.7}
.crease-print{position:absolute;top:0;left:0;transform-origin:0 0;pointer-events:none}
.crease-print > *{position:absolute;margin:0;box-sizing:border-box}

.room .postcard-art {display:none}
.room .postcard-letter.reading-years {perspective:1550px;perspective-origin:50% 48%}
.room .postcard-letter[data-hinged] {background:none;box-shadow:none}
.room .postcard-letter[data-hinged] .book-hinge {transform:rotateY(177deg)}
.book-hinge[hidden]{display:none}
.room .postcard-letter.reading-years:not([data-hinged]) .book-hinge{z-index:0}
.room .postcard-letter.reading-years:not([data-hinged]) .postcard-years{z-index:1}
.book-hinge{position:absolute;inset:0 50% 0 0;z-index:2;transform-origin:100% 50%;transform-style:preserve-3d}
.book-hinge > .year-left{inset:0;backface-visibility:hidden}
.book-cover-back{position:absolute;inset:0;backface-visibility:hidden;transform:rotateY(180deg);border-radius:2px 4px 4px 2px;background:linear-gradient(90deg,#273b48,#304957 6%,#344e5d 92%,#46606a);box-shadow:0 18px 40px #04091275,inset 0 0 0 1px #9aa6a33b}
/* The portrait calendar never displays its reverse cover at rest. WebKit can otherwise composite it over the live age page. */
.room[data-calendar] .postcard-letter.reading-years:not([data-hinged]) .book-cover-back{display:none}
.room .letter-finale[data-open=true] :is(.letter-envelope,.foreground-pocket){transition-duration:.65s}
.room .postcard-letter.reading-years:not([data-hinged]){perspective:none}
.room .postcard-letter.reading-years .postcard-years{perspective:3000px;perspective-origin:0 50%}
@media(min-height:540px){.room[data-book=true]:not([data-stacked=true]) :is(.postcard-turn,.year-nav){top:calc(50% + min(63svh,437px,59vw)/2 + 28px)}}
.room .turn-face{background:#f0e4cb}
.room .turn-face::after{content:"";position:absolute;inset:0;pointer-events:none;background:#332319;opacity:var(--paper-shade,0)}
.room .turn-strip:last-child .turn-face::before{content:"";position:absolute;z-index:1;inset:0 0 0 auto;width:1px;background:#6a523461}
.room .turn-face .printed-paper{position:absolute;inset-block:0;top:0;transform:none;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;font:inherit;background-repeat:no-repeat}
.room .turn-shadow{background:linear-gradient(90deg,#382417a1,#593f2638 49%,transparent 95%);filter:blur(6px);pointer-events:none}
.turned-left-shadow{position:absolute;inset:0;pointer-events:none;transform-origin:100% 50%;background:linear-gradient(270deg,#39251ca8,#60462b40 45%,transparent 97%);filter:blur(7px);opacity:0}
.room .postcard-letter.reading-years{--print-inset:clamp(7px,1.05vw,14px);--paper-tone:#eee1c5}
.room .reading-years .year-left{background:linear-gradient(to left,#4432291b,transparent 9px),linear-gradient(105deg,#f3e8d0,#efe1c4);box-shadow:-1px 2px #a68e66,-3px 4px #c7b389,-5px 6px #293b43}
.room .reading-years .book-hinge .year-left::after{display:none}
.room .reading-years .postcard-years{background:var(--paper-tone);box-shadow:1px 2px #a68e66,3px 4px #c7b389,5px 6px #293b43}
.room .reading-years .year-sheet{background:var(--paper-tone);box-shadow:none}
.room .reading-years .year-sheet::after{border:0;z-index:1;background:linear-gradient(to right,#40302524,transparent 10px)}
.room .reading-years .zodiac-art{background:var(--paper-tone)}
.room .reading-years .zodiac-art > img{inset:var(--print-inset);width:calc(100% - 2 * var(--print-inset));height:calc(100% - 2 * var(--print-inset))}
.room .turn-face{background:var(--paper-tone,#eee1c5)}
.room .turn-face .printed-paper{box-sizing:border-box}
.room .turn-face .printed-paper.has-print{padding:var(--print-inset);background-clip:content-box;background-origin:content-box}
.room .turn-shadow,.turned-left-shadow{position:absolute;inset:-1px 0;filter:none;transform:none;overflow:hidden;background:transparent}
.room .turn-shadow::after,.turned-left-shadow::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse var(--cast-width,8%) 64% at var(--cast-x,0%) 57%,rgb(48 33 20 / .64),rgb(58 39 23 / .28) 53%,transparent 100%);pointer-events:none}
.room .turned-left-shadow::after{inset:0}
.room .reading-years :is(.year-left,.printed-paper){color:#263946}
.room .reading-years .year-left-number{display:block;width:auto;max-width:95%;aspect-ratio:auto;margin:3px 0 1px;font:500 clamp(27px,4.4vw,67px)/1.13 'HB2U Traditional Kai',serif;letter-spacing:.025em;white-space:nowrap}
.room .reading-years .year-left-age{display:block;width:clamp(71px,9.5vw,135px);color:#6a5b46}
.room .reading-years .year-left-age .date-clerical{display:block;width:100%;height:auto}
.room .reading-years .year-left-label{font:500 clamp(10px,1.25vw,15px)/1.2 'HB2U Traditional Kai',serif;color:#66543b;letter-spacing:.22em;max-width:80%;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.room .reading-years .year-left-note{color:#62523e;font:400 clamp(10px,1.07vw,14px)/1.5 'HB2U Traditional Kai',serif;letter-spacing:.025em;text-align:center;max-width:min(87%,20em);min-height:3em;text-wrap:balance}
.room .reading-years .year-left-note[hidden]{display:none}
.room .postcard-letter[data-stacked] .year-left-number{font-size:clamp(26px,8vw,43px)}
.room .postcard-letter[data-stacked] .year-left-age{width:84px}
.room .postcard-letter[data-stacked] .year-left-note{font-size:11px;min-height:0;max-width:88%}
.room .reading-years .year-left-number.age-stamp{width:clamp(39px,4.3vw,58px);max-width:95%;line-height:1;aspect-ratio:64/106;margin:2px 0 0;color:#804a40}
.age-stamp svg{display:block;width:100%;height:100%;overflow:visible}
.age-stamp .age-ink{fill:currentColor}.age-stamp text{font-family:'HB2U Traditional Kai','Noto Serif TC',serif;font-weight:600}
.room .reading-years .year-left-age{width:clamp(53px,7.1vw,86px);color:#796e5d;opacity:.83}
.room .reading-years .year-left-note{min-height:0}
.room .postcard-letter[data-stacked] .age-stamp.year-left-number{width:clamp(27px,9.7vw,39px);margin:1px 0 0}
.room .postcard-letter[data-stacked] .year-left-age{width:64px}
@media(max-height:500px){.room .postcard-letter:not([data-stacked]) .year-left-number.age-stamp{width:clamp(30px,9svh,42px)}.room .reading-years .year-left-note{font-size:clamp(9px,2.4svh,11px)}}



.room .postcard-letter[data-stacked] .turned-left-shadow{display:none}
.room[data-book=true] .year-nav{top:calc(50% + min(63svh,437px,59vw)/2 + 8px);width:min(89vw,748px);justify-content:space-between;box-sizing:border-box}
.room[data-book=true] .postcard-turn{top:calc(50% + min(63svh,437px,59vw)/2 + 8px)}
.room .year-nav{pointer-events:none}
.room .year-nav button{pointer-events:auto}
.room[data-book=true] .year-nav button{min-height:36px;padding:6px 10px}
.room[data-book=true] .postcard-turn{min-height:36px}
.room .postcard-letter.reading-years{touch-action:pan-y}
.room .postcard-letter.reading-years .postcard-years{touch-action:pan-y}
.page-corner{position:absolute;bottom:0;width:32px;height:28px;z-index:2;border:0;padding:0;background:transparent;cursor:pointer}
.page-corner[hidden]{display:none}
.page-corner::after{position:absolute;bottom:0;width:19px;height:19px;content:'';background:linear-gradient(145deg,#f9eed8,#ccb68e);clip-path:polygon(100% 0,100% 100%,0 100%);transform-origin:100% 100%;transform:scale(.18);transition:transform .14s,opacity .14s;opacity:0}
.page-corner.next{right:0}.page-corner.next::after{right:0}
.page-corner.prev{left:0}.page-corner.prev::after{left:0;scale:-1 1}
.page-corner:hover::after,.page-corner:focus-visible::after{opacity:1;transform:scale(1)}
.page-corner:focus-visible{outline:1px solid #f7e3ab;outline-offset:2px}
@media(pointer:coarse){.page-corner{width:44px;height:44px}}
.room .postcard-letter[data-stacked].reading-years{--card-w:min(89vw,500px);--card-h:min(70svh,620px);top:47%;overflow:hidden;perspective:none}
.room .postcard-letter[data-stacked] .book-hinge{inset:0 0 75% 0;z-index:2}
.room .postcard-letter[data-stacked] .book-hinge>.year-left{box-shadow:none;gap:2px}
.room .postcard-letter[data-stacked] .year-left-number .date-clerical{max-width:min(48vw,210px)}
.room .postcard-letter[data-stacked] .postcard-years{inset:25% 0 0;box-shadow:none;overflow:hidden;border-radius:0}
.room .postcard-letter[data-stacked] .page-corner{display:none}
.room[data-book=true][data-stacked=true] :is(.postcard-turn,.year-nav){top:calc(47% + min(70svh,620px)/2 + 6px)}
.room[data-book=true][data-stacked=true] .year-nav{width:min(89vw,500px)}
.rotate-book-hint{position:absolute;z-index:4;left:50%;translate:-50% 0;top:calc(47% + min(70svh,620px)/2 + 50px);color:#c7bdad;font:11px/1.2 'HB2U Traditional Kai',serif;white-space:nowrap;pointer-events:none}
.rotate-book-hint[hidden]{display:none}
.book-wind{position:absolute;z-index:4;top:max(8px,calc(50% - min(63svh,437px,59vw)/2 - 66px));left:50%;translate:-50% 0;display:grid;justify-items:center;gap:1px;color:#dccfb6;text-align:center;white-space:nowrap}
.book-wind[hidden],.book-wind [hidden]{display:none}
.room[data-phone-flow] .postcard-letter{container-type:inline-size}
.room .postcard-letter:not(.reading-years) .letter-recipient{position:absolute;left:10%;right:10%;top:22.1%;text-align:center;color:#85532d;font:400 32px/1 'Great Vibes',Georgia,serif;letter-spacing:0;font-kerning:normal;font-size:min(32px,calc(.76 * var(--card-w) / var(--letter-name-run,1)));white-space:nowrap;overflow:visible;padding-block:.12em;margin-top:-.12em}
  .room[data-phone-flow] .postcard-letter:not(.reading-years) .letter-recipient{top:17%;font-size:min(clamp(25px,12.2cqw,50px),calc(76cqw / var(--letter-name-run,1)))}
  .room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .letter-recipient{top:39%}
  @media(prefers-reduced-motion:no-preference){
   .room[data-phone-flow] .postcard-letter:not(.reading-years) :is(.letter-recipient,.letter-recipient+p){transition:top .76s cubic-bezier(.24,.7,.27,1)}
  }
  @supports ((background-clip:text) or (-webkit-background-clip:text)){.letter-recipient{background-image:linear-gradient(168deg,#6d4528 17%,#8d5a2e 39%,#a5764a 53%,#8d5a2e 68%,#704627 88%);background-clip:text;-webkit-background-clip:text;color:transparent}}
  .room .postcard-letter:not(.reading-years) .letter-recipient+p{position:relative;top:3.1%}
  .room[data-phone-flow] .postcard-letter:not(.reading-years) .letter-recipient+p{top:6.4%}
  .room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .letter-recipient+p{top:2.7%}
  @media(max-height:540px){.room .postcard-letter:not(.reading-years) .letter-recipient{top:19%;font-size:min(clamp(21px,5.4svh,30px),calc(.76 * var(--card-w) / var(--letter-name-run,1)))}}
@media(forced-colors:active){.letter-recipient{background:none;color:CanvasText}}
.room[data-phone-flow] .postcard-letter:not(.reading-years) .postcard-copy p{font-size:clamp(12px,4.65cqw,27px)}
.room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years){
 top:50%;width:100%;height:100%;clip-path:none;border-radius:0;
 transition:width .76s cubic-bezier(.24,.7,.27,1),height .76s cubic-bezier(.24,.7,.27,1),top .76s cubic-bezier(.24,.7,.27,1);
}
.room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .postcard-copy{padding:max(48px,13svh) 8% 19%;justify-content:center}
.room .postcard-letter[data-personalized]:not([data-letter-full]):not(.reading-years) .postcard-eyebrow{top:7%;left:10%;font-size:12px;letter-spacing:.07em}
.room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .postcard-eyebrow{top:20%;left:11%;font-size:17px}
.room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .postcard-copy p{white-space:normal;line-height:2.18;margin:0}
.room[data-phone-flow] .postcard-letter[data-letter-full]:not(.reading-years) .postcard-date{top:auto;bottom:21%;font-size:14px}
.room[data-phone-flow]:not([data-book=true]) .postcard-turn{top:auto;bottom:max(38px,calc(env(safe-area-inset-bottom) + 28px));color:#57483a;border-color:#78644b70;min-height:39px;font-size:13px}
.room[data-phone-flow]:not([data-book=true])[data-landing=letter-ready] .caption{visibility:hidden}
.room[data-phone-flow] .postcard-letter[data-phone-unfold] .book-cover-back{background:linear-gradient(90deg,#e7d9bd,#eee4ce);box-shadow:inset 0 0 0 1px #66584355}
.room[data-phone-flow] .postcard-letter[data-phone-unfold][data-hinged]{background:none}

.room[data-stacked=true] .book-wind{top:max(6px,calc(47% - min(70svh,620px)/2 - 64px))}
.book-wind button{border:0;border-bottom:1px solid #ad9b7866;background:none;color:inherit;font:13px/1.3 'HB2U Traditional Kai',serif;padding:6px 9px;min-height:30px;cursor:pointer;touch-action:none}
.book-wind button[aria-pressed=true]{color:#fff0c7}
.book-wind button:focus-visible{outline:1px solid #ffe5a8;outline-offset:2px}
.book-wind-status{font:11px/1.25 'HB2U Traditional Kai',serif;opacity:.84}
@media(max-height:510px){.book-wind{top:max(4px,calc(50% - min(63svh,437px,59vw)/2 - 50px))}.book-wind button{font-size:11px;min-height:26px}.book-wind-status{font-size:10px}}
@media(orientation:landscape){
 .room[data-phone-flow]{--phone-book-w:min(87vw,123svh,700px);--phone-book-h:min(70svh,54vw,418px)}
 .room[data-phone-flow] .postcard-letter[data-view=landscape].reading-years{--card-w:var(--phone-book-w);--card-h:var(--phone-book-h)}
 .room[data-phone-flow][data-book=true] .year-nav{top:calc(50% + var(--phone-book-h)/2 + 4px);width:var(--phone-book-w)}
 .room[data-phone-flow][data-book=true] .postcard-turn{top:calc(50% + var(--phone-book-h)/2 + 4px)}
 .room[data-phone-flow][data-book=true] .letter-finale.envelope-away{visibility:hidden}
 .room[data-phone-flow] .book-wind{left:auto;right:max(13px,env(safe-area-inset-right));top:max(3px,env(safe-area-inset-top));translate:none;justify-items:end;text-align:right}
}
/* Approved dedication: lay the same live typography onto both the settled and the moving paper. */
.room .reading-years .dedication-page{container-type:inline-size}
.room .reading-years .dedication-page .year-left-label{position:absolute;left:15.5%;top:27.2%;max-width:57%;margin:0;font-size:clamp(9px,3.8cqw,20px);line-height:1.14;color:#554b3d;letter-spacing:.11em}
.room .reading-years .dedication-page .year-left-number.age-stamp{position:absolute;right:18.4%;top:27.5%;width:9.1%;height:auto;max-width:none;margin:0;color:#8b5347}
.room .reading-years .dedication-page .year-left-note{position:absolute;left:15.5%;right:15%;top:45.8%;max-width:none;min-height:0;margin:0;text-align:left;text-wrap:pretty;font-size:clamp(10px,4.47cqw,25px);line-height:1.53;letter-spacing:.005em;color:#383126;white-space:pre-line}
.room .reading-years .dedication-page .year-left-age{position:absolute;right:19.6%;top:70.7%;width:11.2%;margin:0;color:#675744;opacity:1}
.room .postcard-letter[data-stacked] .book-hinge{inset:0 0 69% 0}
.room .postcard-letter[data-stacked] .postcard-years{inset:31% 0 0}
.room .postcard-letter[data-stacked].reading-years .dedication-page .year-left-label{top:16%;line-height:1;font-size:clamp(11px,3.55cqw,17px)}
.room .postcard-letter[data-stacked].reading-years .dedication-page .year-left-number.age-stamp{top:14%;width:7.4%}
.room .postcard-letter[data-stacked].reading-years .dedication-page .year-left-note{top:42%;max-width:none;font-size:clamp(11px,3.95cqw,17px);line-height:1.35;text-wrap:balance}
.room .postcard-letter[data-stacked].reading-years .dedication-page .year-left-age{top:78%;width:11.2%}

/* A brief turn gesture belongs to the fully revealed letter, never to the envelope. */
.letter-rotate-cue{position:absolute;z-index:10;left:50%;translate:-50% 0;bottom:max(90px,calc(env(safe-area-inset-bottom) + 81px));display:flex;align-items:center;gap:9px;padding:5px 10px;color:#504337;background:#f3e8d1e6;border:1px solid #78644b4c;border-radius:6px;pointer-events:none;white-space:nowrap;font:15px/1.3 "HB2U Traditional Kai",serif}
.letter-rotate-cue[hidden]{display:none}
.letter-rotate-cue svg{width:26px;height:26px;overflow:visible}
.letter-rotate-cue .turn-phone{transform-origin:13px 13px;animation:letter-tip-phone 1.75s ease-in-out 2}
@keyframes letter-tip-phone{0%,14%,100%{transform:rotate(0)}48%,78%{transform:rotate(90deg)}}
@media(max-height:560px){.letter-rotate-cue{bottom:max(67px,calc(env(safe-area-inset-bottom) + 64px))}}
@media(prefers-reduced-motion:reduce){.room[data-phone-flow] .postcard-letter[data-letter-full]{transition:none}.letter-rotate-cue .turn-phone{animation:none}}


@media(prefers-reduced-motion:reduce){.page-corner::after{transition:none}}
`;
bookMotionStyle.textContent+="\n/* Phone edition: one top-bound leaf, with a continuous paper margin. */\n.room[data-calendar] {--cal-h:min(73svh,645px,139vw);--cal-w:min(89vw,420px,calc(var(--cal-h)*.72));--cal-c:46.5%}\n.room[data-calendar] .postcard-letter[data-letter-full]:not(.reading-years){touch-action:none;user-select:none;-webkit-user-select:none}\n.room[data-calendar][data-book=true] .postcard-letter[data-stacked].reading-years{--card-w:var(--cal-w);--card-h:var(--cal-h);top:var(--cal-c);overflow:visible;perspective:1050px;perspective-origin:50% 36%;touch-action:none;transition:none;border-radius:2px 2px 5px 5px;box-shadow:0 2px #ac9472,0 4px #d9c6a2,0 6px #9d8262,0 8px #bba586,0 13px 30px #090e15a8;background:var(--paper-tone)}\n.room[data-calendar] .postcard-letter[data-stacked] .book-hinge{inset:0 0 69% 0}\n.room[data-calendar] .postcard-letter[data-stacked] .postcard-years{inset:31% 0 0;touch-action:none}\n.room[data-calendar] .reading-years .year-sheet::after{background:none}\n.room[data-calendar] .reading-years .zodiac-art>img{object-fit:contain;object-position:center}\n.room[data-calendar] .calendar-title::after{content:\"\";position:absolute;top:0;left:0;right:0;height:10px;background:linear-gradient(#5a443d44,transparent);pointer-events:none;z-index:2}\n.room[data-calendar][data-book=true] :is(.year-nav,.postcard-turn){top:calc(var(--cal-c) + var(--cal-h)/2 + 11px)}\n.room[data-calendar][data-book=true] .year-nav{width:var(--cal-w)}\n.room[data-calendar][data-book=true] .book-wind{top:auto;left:50%;right:auto;bottom:max(8px,env(safe-area-inset-bottom));translate:-50% 0;justify-items:center;text-align:center}\n.room[data-calendar] .year-nav button{min-height:42px}\n.room[data-calendar] .calendar-guide{pointer-events:none;position:absolute;left:50%;translate:-50% 0;top:calc(var(--cal-c) - var(--cal-h)/2 - 26px);color:#d9caaa;font:12px/1.15 \"HB2U Traditional Kai\",serif;white-space:nowrap}\n.calendar-guide[hidden],.cal-turn[hidden]{display:none}\n.cal-turn{position:absolute;inset:0;z-index:8;transform-style:preserve-3d;pointer-events:none}\n.cal-front-print{position:absolute;inset:0;background:var(--paper-tone,#eee1c5)}\n.room .cal-front-print .year-left{inset:0 0 69%;box-shadow:none}\n.room .cal-front-print .zodiac-art{position:absolute;inset:31% 0 0;}\n.cal-base-shadow{position:absolute;inset:0;z-index:7;border-radius:3px;pointer-events:none}\n.cal-intro{position:absolute;z-index:10;perspective:1050px;pointer-events:none;inset:0}\n.cal-intro-paper{position:absolute;background:#f1e8d5;border-radius:2px;box-shadow:0 8px 22px #090d145e;transform-origin:50% 0;overflow:hidden}\n.room[data-calendar] .cal-intro-paper [data-ink]{position:absolute;margin:0;}\n.room[data-domino-active] .calendar-guide,.room[data-calendar][data-book=true] .replay{visibility:hidden}\n@media(max-height:520px){.room[data-calendar]{--cal-h:min(62svh,590px,139vw)}.room[data-calendar] .calendar-guide{top:calc(var(--cal-c) - var(--cal-h)/2 - 20px)}.room[data-calendar][data-book=true] .book-wind{bottom:0}.room[data-calendar] .year-nav button{min-height:34px}}\n";
bookMotionStyle.textContent+=`
/* Size the mirror against the stage, not the host browser window. */
.room {grid-template-columns:minmax(0,1fr)}
.room .mirror {width:min(96%,1120px);min-width:0}
`;
bookMotionStyle.textContent+="\n/* One textured face throughout snow, lunar reveal and the silver seal. */\n.letter-finale .date-seal::before{\n background:linear-gradient(109deg,transparent 21%,rgb(4 9 18 / calc(var(--moon-veil,0) * .64)) 65%,rgb(4 9 18 / var(--moon-veil,0)) 100%),var(--moon-print) center / 113% 113% no-repeat;\n filter:saturate(.18) brightness(var(--moon-light,1));\n}\n.room[data-journey=moon] .date-seal{background:transparent;box-shadow:none}\n";
bookMotionStyle.textContent+='\n.room[data-book=true] .year-nav :is(.year-prev,.year-next){display:inline-grid;place-items:center;box-sizing:border-box;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}.room[data-book=true] .year-nav :is(.year-prev,.year-next)[hidden]{display:none}.year-nav .year-turn-arrow{width:24px;height:24px;pointer-events:none}.year-nav :is(.year-prev,.year-next):focus-visible{outline:1px solid #e4ca97;outline-offset:2px}.year-nav [data-press-repeat]{box-shadow:inset 0 0 0 1px #f3e3bb9e,0 0 9px #d1ab5d44}.postcard-letter[data-edge-hold="next"] .page-corner.next::after,.postcard-letter[data-edge-hold="prev"] .page-corner.prev::after{opacity:1;transform:scale(1)}';
document.head.append(bookMotionStyle);
const frontPocket=document.createElement('div');frontPocket.className='paper-pocket foreground-pocket';frontPocket.setAttribute('aria-hidden','true');finale.append(frontPocket);
const postcardControl=document.createElement('button');postcardControl.type='button';postcardControl.className='postcard-turn';postcardControl.lang='zh-Hant';postcardControl.hidden=true;postcardControl.textContent='橫過來，或輕觸繼續';room.append(postcardControl);
let letterSettling=false,letterSettleToken=0;
const landscapeView=matchMedia('(orientation: landscape)');
const phoneLayoutTest=enter.get('phone-test')==='1';
const phoneQuery=matchMedia(phoneLayoutTest?'all':'(max-width: 600px), (pointer: coarse) and (max-width: 1024px)');
let calendarMode=phoneQuery.matches;
const phoneView={get matches(){return calendarMode;}};
function isCalendar(){return calendarMode;}
if(phoneLayoutTest){room.style.setProperty('width','min(100%, 414px)','important');room.style.setProperty('margin-inline','auto','important');}
function syncPhoneLayout(){room.toggleAttribute('data-phone-flow',calendarMode);room.toggleAttribute('data-calendar',calendarMode);}
function flushPhoneLayout(){
 // A sheet keeps its current hinge axis until its animation settles.
 if(calendarMode===phoneQuery.matches||turning||drag||viewPending||letterSettling||dominoShown)return false;
 calendarMode=phoneQuery.matches;syncPhoneLayout();
 if(cardReady&&!bookMode){
  postcard.toggleAttribute('data-letter-full',calendarMode);
  paintLetterLabel();
 }
 return true;
}
syncPhoneLayout();phoneQuery.addEventListener('change',()=>{if(flushPhoneLayout())updateBook();});
const narrowQuery=matchMedia('(max-width:600px) and (orientation:portrait)');
const narrowBook={get matches(){return calendarMode&&narrowQuery.matches;}};
const turnCue=document.createElement('div');turnCue.className='letter-rotate-cue';turnCue.lang='zh-Hant';turnCue.hidden=true;
turnCue.innerHTML='<svg aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3a8 8 0 0 1 6.5 6l1-3m-1 3-3-1"/><g class="turn-phone"><rect x="8.2" y="5.5" width="9.6" height="15" rx="1.8"/><path d="M11.7 17.8h2.6"/></g></svg><span>請將手機橫過來</span>';
turnCue.id='letter-rotate-label';room.append(turnCue);
const gestureArrowPath='M-11 5C-9-6-2-8 10-2M4-7 10-2 3 1';
const sharedGestureArrow=new Path2D(gestureArrowPath);
const gestureArrow=(angle,cls='')=>'<svg class="'+cls+'" viewBox="-13 -13 26 26" aria-hidden="true" focusable="false"><path d="'+gestureArrowPath+'" transform="rotate('+angle+')" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const upSwipeCopy=Object.freeze({open:'上滑',page:'上滑翻頁',domino:'上滑'});
const upSwipeGlyph=()=>gestureArrow(-90,'up-swipe-glyph hbd-cue-icon').replace('stroke-width="1.45"','stroke-width="1.22"');
const upSwipeContent=text=>upSwipeGlyph()+'<span data-swipe-caption>'+text+'</span>';
function paintLetterLabel(text=letterLabel()){
 const direction=isCalendar()&&text===upSwipeCopy.open;
 if(direction)postcardControl.innerHTML=upSwipeContent(text);else postcardControl.textContent=text;
 postcardControl.toggleAttribute('data-up-swipe',direction);
}
// Cue presentation is shared. The press zones, progress and gesture handlers
// still belong to each scene and are not changed by these tokens.
const cueStroke=(path)=>'<svg class="hbd-cue-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const cueGlyph=Object.freeze({
 press:cueStroke('M8 8a4 4 0 1 1 8 0m-6 5V8a1.6 1.6 0 0 1 3.2 0v4.2l1.1-.3a1.6 1.6 0 0 1 1.8.9l.65-.15a1.55 1.55 0 0 1 1.75 1.55v1.8a4.3 4.3 0 0 1-4.3 4.3h-1.3a4.7 4.7 0 0 1-3.65-1.8L7 15.65a1.35 1.35 0 0 1 .3-1.9 1.45 1.45 0 0 1 1.7.1l1 .75'),
 release:cueStroke('M6 17h12M6.8 11.4l2.4-2.6m8 2.6-2.4-2.6M12 5v5.2m-2.4 3h4.8'),
 tilt:cueStroke('M8 5.4l5.9-1.7a1.4 1.4 0 0 1 1.7 1l3.3 12a1.4 1.4 0 0 1-.9 1.7l-5.9 1.7a1.4 1.4 0 0 1-1.7-1l-3.4-12a1.4 1.4 0 0 1 1-1.7Zm4.7 11.6 2.5-.7M4.3 11.3a6 6 0 0 1 1-4.8M3.1 7.1l2.2-1 1 2.2'),
 push:gestureArrow(0,'hbd-cue-icon')
});
function setCueContent(node,text,kind){
 if(node.dataset.gestureGlyph===kind&&node.textContent===text)return;
 node.dataset.gestureGlyph=kind;
 const words=document.createElement('span');words.textContent=text;
 node.innerHTML=cueGlyph[kind]||'';
 node.append(words);
}
function presentStatus(text,kind=''){
 const badge=caption.parentElement;
 badge.toggleAttribute('data-hbd-cue-status',Boolean(kind));
 if(kind)setCueContent(caption,text,kind);
 else {delete caption.dataset.gestureGlyph;caption.textContent=text;}
}
setCueContent(control,'長按開啟','press');
const gestureCueStyle=document.createElement('style');
gestureCueStyle.textContent=`
.room{--cue-ink:#41382e;--cue-icon:#456052;--cue-edge:#9b886b;--cue-light:#fcf4e2;--cue-dim:#ede0c4;--cue-focus:#416451}
.room :is(.hbd-cue-icon,.envelope-tap-cue svg,.up-swipe-glyph){width:14px!important;height:14px!important;flex:none;pointer-events:none;color:currentColor!important}
.room :is(.postcard-turn[data-up-swipe],.year-nav .year-next[data-vertical-turn],.domino-finale button.end-lane[data-up-swipe]),
.room .domino-finale button:is(#action,#reset,.end-lane),.room .envelope-tap-cue[data-hbd-cue],
.room .postcard-turn,.room button.hbd-carousel-replay,.room .book-wind button:not(.book-wind-test){
 box-sizing:border-box;
 border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;
 font:500 12px/1.2 system-ui,sans-serif!important;letter-spacing:.025em!important;
 min-height:44px!important;height:44px;min-width:44px!important;padding:0 9px!important;color:var(--cue-ink)!important;
 justify-content:center;align-items:center;gap:4px!important;isolation:isolate;white-space:nowrap;
}
.room :is(.postcard-turn[data-up-swipe],.year-nav .year-next[data-vertical-turn],.domino-finale button.end-lane[data-up-swipe]):not([hidden]),
.room .domino-finale button:is(#action,#reset,.end-lane):not([hidden]){
 display:inline-flex;
}
.room .domino-finale button:is(#action,#reset){position:relative}
.room .book-wind button:not(.book-wind-test){position:relative}
.room .domino-finale button.end-lane[data-up-swipe],
.room .postcard-turn[data-up-swipe],.room .year-nav .year-next[data-vertical-turn]{width:max-content!important;max-width:calc(100vw - 32px)}
.room[data-calendar] .year-next[data-vertical-turn]:not([hidden]){display:inline-flex}
.room[data-calendar] .postcard-turn[data-up-swipe]:not([hidden]){display:inline-flex}
/* On dark backgrounds leave the swipe instruction as legible type, not a box. */
.room[data-calendar] .year-nav .year-next[data-vertical-turn]{color:#f1e5cc!important;text-shadow:0 1px 3px #080b15}
.room .domino-finale button.end-lane[data-up-swipe]{text-decoration:none}
.room :is(.postcard-turn[data-up-swipe],.year-nav .year-next[data-vertical-turn],.domino-finale button.end-lane[data-up-swipe])::after{content:none!important}
/* A 30px outer line with a 44px touch target. Only tap controls get it. */
.room :is(.envelope-tap-cue[data-hbd-cue],.postcard-turn:not([data-up-swipe]),button.hbd-carousel-replay) ::selection{background:transparent}
.room .domino-finale button:is(#action,#reset,.end-lane:not([data-up-swipe]))::after,
.room :is(.envelope-tap-cue[data-hbd-cue],.postcard-turn:not([data-up-swipe]),button.hbd-carousel-replay,.book-wind button:not(.book-wind-test))::after{
 content:"";position:absolute;inset:7px 0;z-index:-1;border-radius:999px;pointer-events:none;
 border:1px solid var(--cue-edge);background:linear-gradient(160deg,var(--cue-light),var(--cue-dim));
 box-shadow:inset 0 1px #fff8;
}
.room .domino-finale button:is(#action,#reset,.end-lane:not([data-up-swipe])):active::after,
.room :is(.envelope-tap-cue[data-hbd-cue],.postcard-turn:not([data-up-swipe]),button.hbd-carousel-replay,.book-wind button:not(.book-wind-test)):active::after{
 background:#e8dfc3;box-shadow:inset 0 1px 2px #6b5a3b3d;
}
.room .domino-finale button:is(#action,#reset,.end-lane)[hidden],
.room .postcard-turn[hidden],.room .year-nav .year-next[hidden]{display:none!important}
.room .caption[data-hbd-cue-status]{
 width:max-content!important;max-width:calc(100% - 36px)!important;min-height:36px;
 margin-inline:auto;padding:5px 3px;inset-inline:0;
 display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
 border:0!important;border-radius:0;background:none!important;box-shadow:none!important;
 color:#fff1d4;text-shadow:0 1px 3px #080d16,0 0 7px #080d16,1px 0 2px #101720;
 font:500 12px/1.3 system-ui,sans-serif;letter-spacing:.045em;
}
.room .caption[data-hbd-cue-status] p{display:inline-flex;align-items:center;gap:4px;justify-content:center;margin:0!important}
.room[data-journey=snow] .caption[data-hbd-cue-status] progress:not([hidden]){background:#546170;box-shadow:none;height:3px;margin:0 0 1px}
.room[data-journey=snow] .caption[data-hbd-cue-status] progress::-webkit-progress-value{background:#f5dfad}
.room[data-journey=snow] .caption[data-hbd-cue-status] progress::-moz-progress-bar{background:#f5dfad}
.room[data-calendar][data-journey=closed-letter] .caption[data-hbd-cue-status]{visibility:hidden}
.room[data-calendar][data-book=true]:not([data-domino-active]) .postcard-turn:not([data-up-swipe]){
 top:calc(var(--cal-c) + var(--cal-h)/2 + 48px);
}
.room .hold .hbd-cue-icon{display:none}
@media (hover:none), (pointer:coarse){
 .room[data-journey=seal] .hold{
  display:inline-flex;align-items:center;justify-content:center;gap:4px;height:44px;min-height:44px;min-width:110px;padding:0 10px;
  color:#f5e8ce;background:none!important;border:0!important;box-shadow:none!important;backdrop-filter:none;-webkit-backdrop-filter:none;
  isolation:isolate;font:500 12px/1.2 system-ui,sans-serif;letter-spacing:.045em;text-shadow:0 1px 4px #080a13;
 }
 /* Keep the drawn glass at 30px; the full 44px hitbox still takes the hold. */
 .room[data-journey=seal] .hold::before{content:"";position:absolute;inset:7px 0;z-index:-1;pointer-events:none;border-radius:999px;
  border:1px solid #d8e0ef73;
  background:linear-gradient(166deg,#e2edf435 0%,#9eabc51c 48%,#7387aa25 100%);
  box-shadow:inset 0 1px #e7f1fd36,0 3px 14px #02040958;
  backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);
 }
 .room[data-journey=seal][data-state=holding] .hold::before{
  border-color:#e4ecffa6;background:linear-gradient(166deg,#dbe7fd4d,#8fadd735 54%,#8a9fc63b);
  box-shadow:inset 0 1px #eef6ff48,0 3px 14px #02040958;
 }
 .room[data-journey=seal] .hold::after{display:none}
 .room[data-journey=seal] .hold .hbd-cue-icon{display:block}
}
.carousel-recipient{position:absolute;z-index:3;left:50%;bottom:max(24px,calc(env(safe-area-inset-bottom) + 16px));translate:-50% 0;
 margin:0;width:max-content;max-width:85%;white-space:normal;overflow-wrap:anywhere;text-align:center;pointer-events:none;
 color:#524331;text-shadow:0 1px 2px #fff3d5;font:500 clamp(14px,3.7vw,20px)/1.2 "Playfair Display",Georgia,serif;letter-spacing:.045em;
 opacity:0;transition:opacity .23s ease}
[data-carousel-handoff=painted]:is([data-model-stage=musicbox-rises],[data-model-stage=carousel]) .carousel-recipient{opacity:1}
@media(prefers-reduced-motion:reduce){.carousel-recipient{transition:none}}
`;
document.head.append(gestureCueStyle);
const sceneCuePalette=document.createElement('style');
sceneCuePalette.textContent=`
/* One optical system: contrast comes from ink and a hairline, not a fill. */
.room{
 --guide-on-dark:#f3e4c9;--guide-on-paper:#41483f;
 --tap-dark-ink:#f1e5cf;--tap-dark-line:#cabca580;--tap-dark-press:#e6ddcc1a;
 --tap-paper-ink:#514738;--tap-paper-line:#9a87687d;--tap-paper-press:#7b624218;
}
.room .up-swipe-glyph{width:17px!important;height:17px!important}
.room .postcard-turn[data-up-swipe],.room .domino-finale .end-lane[data-up-swipe]{color:var(--guide-on-paper)!important}
.room .year-nav .year-next[data-vertical-turn]{color:var(--guide-on-dark)!important}
.room[data-journey=snow] .caption[data-hbd-cue-status]{
 color:#fff6e4;
 text-shadow:0 1px 1px #121823,0 0 4px #090e17,0 0 9px #090e17;
}
.room[data-calendar][data-book=true]:not([data-domino-active]){
 --cal-tools-y:min(calc(var(--cal-c) + var(--cal-h)/2 + 55px),calc(100% - max(50px,calc(env(safe-area-inset-bottom) + 46px))));
}
.room[data-calendar][data-book=true]:not([data-domino-active]) .year-nav{
 top:min(calc(var(--cal-c) + var(--cal-h)/2 + 11px),calc(var(--cal-tools-y) - 44px));
}
.room[data-calendar][data-book=true] .postcard-turn{display:none!important}
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind{
 top:var(--cal-tools-y);bottom:auto;left:50%;right:auto;translate:-50% 0;justify-items:center;text-align:center;
}
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test){
 width:110px;min-width:110px!important;
}
.room[data-calendar][data-book=true] .book-wind .book-wind-status{
 max-width:min(212px,calc(100vw - 32px));font-size:10px;line-height:1.3;color:#e0d5bf;white-space:normal;
}
.room[data-calendar][data-journey=closed-letter] .envelope-tap-cue[data-hbd-cue],
.room[data-calendar][data-book=true]:not([data-domino-active]) .postcard-turn:not([data-up-swipe]),
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test){
 color:var(--tap-dark-ink)!important;
}
.room[data-calendar][data-journey=closed-letter] .envelope-tap-cue[data-hbd-cue]::after,
.room[data-calendar][data-book=true]:not([data-domino-active]) .postcard-turn:not([data-up-swipe])::after,
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test)::after{
 border-color:var(--tap-dark-line);background:transparent;box-shadow:none;
}
.room[data-calendar][data-journey=closed-letter] .envelope-tap-cue[data-hbd-cue]:active::after,
.room[data-calendar][data-book=true]:not([data-domino-active]) .postcard-turn:not([data-up-swipe]):active::after,
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test):active::after{
 background:var(--tap-dark-press);
}
.room .domino-finale button:is(#action,#reset,.end-lane:not([data-up-swipe])),
.room button.hbd-carousel-replay{color:var(--tap-paper-ink)!important}
.room .domino-finale button:is(#action,#reset,.end-lane:not([data-up-swipe]))::after,
.room button.hbd-carousel-replay::after{
 border-color:var(--tap-paper-line);background:transparent;box-shadow:none;
}
.room .domino-finale button:is(#action,#reset,.end-lane:not([data-up-swipe])):active::after,
.room button.hbd-carousel-replay:active::after{background:var(--tap-paper-press)}
`;
document.head.append(sceneCuePalette);
const giltType=document.createElement('style');
giltType.textContent=`
/* Burnished foil seated in paper fibres: keep the darkest gold as the
   readable body; the light edge is smaller than a stroke, never a badge. */
.room .postcard-copy{isolation:isolate}
.room .postcard-letter:not(.reading-years) .postcard-copy::before{
 content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;
 background:radial-gradient(ellipse at 50% 48%,#efcd8247 0%,#e9c6821c 38%,transparent 72%);
}
.room .postcard-letter[lang=zh-Hant] .postcard-copy p{
 font-family:'HB2U Traditional Kai','HB2U Traditional Kai Supplement','Noto Serif TC','Songti TC',serif;
 font-weight:500;letter-spacing:.036em;
}
.room .reading-years .dedication-page .year-left-label{
 display:flex;align-items:baseline;gap:.32em;max-width:57%;
 white-space:normal;overflow:visible;text-overflow:clip;letter-spacing:0;
}
.gilt-dedication-prefix{flex:none;font-family:'HB2U Traditional Kai','Noto Serif TC',serif}
.gilt-dedication-name{
 display:block;min-inline-size:0;max-inline-size:100%;
 font:400 min(clamp(16px,6.1cqw,26px),max(14px,calc(47cqw / var(--dedication-name-run,1))))/1.15 'Great Vibes',Georgia,serif;
 font-kerning:normal;letter-spacing:0;overflow-wrap:anywhere;
 padding:.03em .18em .12em;margin:-.14em 0 -.12em -.06em;
}
.room .postcard-copy :is(.postcard-eyebrow,.postcard-date,.letter-recipient,p),
.room .reading-years .dedication-page :is(.gilt-dedication-prefix,.gilt-dedication-name,.year-left-note){color:#5c3c19}
.room .reading-years .dedication-page .year-left-age{color:#64461e}
@supports ((background-clip:text) or (-webkit-background-clip:text)){
 .room .postcard-copy :is(.postcard-eyebrow,.postcard-date,.letter-recipient,p),
 .room .reading-years .dedication-page :is(.gilt-dedication-prefix,.gilt-dedication-name,.year-left-note){
  --gilt-deep:#4b2d12;--gilt-body:#684318;--gilt-edge:#80571e;
  background-image:linear-gradient(112deg,var(--gilt-deep) 8%,var(--gilt-body) 34%,var(--gilt-edge) 47%,var(--gilt-body) 58%,var(--gilt-deep) 80%);
  background-size:144% 100%;background-position:42% 52%;
  background-clip:text;-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(0 .45px 0 #fff2d09c) drop-shadow(0 -.22px .12px #50331160);
 }
 .room .postcard-copy .letter-recipient,.room .reading-years .dedication-page .gilt-dedication-name{
  --gilt-deep:#4a2c10;--gilt-body:#724819;--gilt-edge:#a87730;
  background-image:linear-gradient(102deg,var(--gilt-deep) 6%,var(--gilt-body) 31%,var(--gilt-edge) 48%,#9a6427 49%,var(--gilt-body) 61%,var(--gilt-deep) 82%);
  filter:drop-shadow(0 .53px 0 #fff0cbbf) drop-shadow(0 -.28px .16px #4c301580);
 }
 @media(prefers-reduced-motion:no-preference){
  .room[data-landing=letter-ready] .postcard-letter:not(.reading-years) .letter-recipient,
  .room .reading-years>.book-hinge>.dedication-page .gilt-dedication-name{animation:gilt-settle 1.85s .16s ease-out both}
  @keyframes gilt-settle{from{background-position:97% 52%}to{background-position:42% 52%}}
 }
 @media(forced-colors:active){
  .room .postcard-copy :is(.postcard-eyebrow,.postcard-date,.letter-recipient,p),
  .room .reading-years .dedication-page :is(.gilt-dedication-prefix,.gilt-dedication-name,.year-left-note){background:none;color:CanvasText;filter:none;animation:none}
  .room .postcard-copy::before{display:none}
 }
 @media print{
  .room .postcard-copy :is(.postcard-eyebrow,.postcard-date,.letter-recipient,p),
  .room .reading-years .dedication-page :is(.gilt-dedication-prefix,.gilt-dedication-name,.year-left-note){background:none;color:#4d3316;filter:none;animation:none}
 }
}
/* Draw the approved signature as an accessible vector, not font or CSS-masked text. */
.room .reading-years .dedication-page .year-left-label:has(.vector-dedication){align-items:center}
.room .reading-years .dedication-page .gilt-dedication-name.vector-dedication{
 display:inline-flex;align-items:center;position:relative;flex:none;
 margin:-.27em 0 -.25em -.06em;padding:0;
 background:none;filter:none;animation:none;
}
.calendar-inlay-vector{display:block;width:auto;height:clamp(22px,8.8cqw,33px);overflow:visible}
@media(forced-colors:active){.calendar-inlay-vector path{fill:CanvasText;stroke:CanvasText}}
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test){
 box-sizing:border-box;padding-inline:6px;letter-spacing:0;
}
.room[data-calendar][data-book=true]:not([data-domino-active]) .book-wind button:not(.book-wind-test)[data-mic-mode=pending]{
 font-size:11px;
}
`;
document.head.append(giltType);
const signatureDefs=document.createElementNS('http://www.w3.org/2000/svg','svg');
signatureDefs.setAttribute('aria-hidden','true');
signatureDefs.setAttribute('width','0');signatureDefs.setAttribute('height','0');
signatureDefs.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
signatureDefs.innerHTML='<defs><linearGradient id="hbd-calendar-inlay" x1="16%" x2="90%" y1="1%" y2="98%">'+
 '<stop offset="0" stop-color="#765022"/><stop offset=".33" stop-color="#b88136"/><stop offset=".49" stop-color="#c69249"/><stop offset=".55" stop-color="#83521e"/><stop offset=".77" stop-color="#966325"/><stop offset="1" stop-color="#563616"/></linearGradient></defs>';
room.prepend(signatureDefs);
const signedZoePath='M120 40Q97 40 71.5 30Q46 20 28.5 -1.5Q11 -23 11 -55Q11 -94 37.5 -117Q64 -140 107 -140Q148 -140 196.5 -117.5Q245 -95 299 -60Q329 -90 363 -130Q397 -170 432 -213.5Q467 -257 499.5 -298.5Q532 -340 560 -374Q649 -482 722.5 -554.5Q796 -627 852 -673Q791 -690 712 -702.5Q633 -715 532 -715Q463 -715 412.5 -696Q362 -677 334.5 -648Q307 -619 307 -588Q307 -560 324.5 -545Q342 -530 355 -521Q367 -514 367 -509Q367 -502 355 -502Q334 -502 315.5 -518Q297 -534 285 -558.5Q273 -583 273 -609Q273 -660 307 -696Q341 -732 396 -750.5Q451 -769 514 -769Q577 -769 640 -755Q703 -741 762 -722.5Q821 -704 871 -688Q888 -701 911 -718.5Q934 -736 962.5 -749.5Q991 -763 1023 -763Q1050 -763 1066 -749.5Q1082 -736 1082 -716Q1082 -685 1055.5 -666Q1029 -647 993 -647Q971 -647 944.5 -651.5Q918 -656 888 -663Q861 -639 828.5 -600.5Q796 -562 761.5 -516.5Q727 -471 693.5 -426.5Q660 -382 631 -346Q575 -277 518 -219.5Q461 -162 410 -118Q359 -74 322 -44Q365 -20 420.5 13.5Q476 47 537 79.5Q598 112 658.5 133.5Q719 155 771 155Q820 155 865.5 146.5Q911 138 942.5 115.5Q974 93 980 52Q983 29 993 29Q998 29 1002 36.5Q1006 44 1004 66Q1003 81 993 105Q983 129 958.5 153.5Q934 178 890 195Q846 212 776 212Q715 212 657.5 192.5Q600 173 547 142.5Q494 112 448 79Q402 46 365 17.5Q328 -11 302 -26Q249 12 201.5 26Q154 40 120 40ZM995 -662Q1018 -662 1035.5 -673Q1053 -684 1053 -709Q1053 -723 1042 -732Q1031 -741 1015 -741Q993 -741 965.5 -724.5Q938 -708 903 -679Q930 -672 953 -667Q976 -662 995 -662ZM145 8Q180 8 217.5 -9.5Q255 -27 277 -46Q277 -46 267 -53Q257 -60 249 -64Q212 -87 182 -96.5Q152 -106 132 -106Q95 -106 76 -89Q57 -72 57 -52Q57 -30 79 -11Q101 8 145 8ZM770 0Q729 0 709.5 -29.5Q690 -59 690 -101Q690 -140 705 -182Q721 -228 749.5 -266Q778 -304 812.5 -327.5Q847 -351 881 -351Q922 -351 941.5 -323Q961 -295 961 -252Q961 -222 951 -189Q941 -156 924 -124Q937 -111 961 -111Q989 -111 1009 -129Q1029 -147 1048 -193Q1060 -193 1060 -184Q1041 -138 1016.5 -116.5Q992 -95 954 -96Q931 -96 916 -109Q888 -63 849.5 -31.5Q811 0 770 0ZM784 -22Q807 -22 830 -41.5Q853 -61 872 -86Q891 -111 899 -129Q883 -158 880.5 -172.5Q878 -187 878 -194Q878 -213 888 -223Q898 -233 908 -233Q922 -233 932 -221Q934 -232 935 -241.5Q936 -251 936 -260Q936 -286 926.5 -302.5Q917 -319 897 -319Q876 -319 853 -301Q830 -283 809.5 -253Q789 -223 774 -186Q761 -155 754 -127.5Q747 -100 747 -77Q747 -52 756 -37Q765 -22 784 -22ZM1120 4Q1083 4 1053.5 -20Q1024 -44 1024 -93Q1024 -134 1042.5 -180Q1061 -226 1091.5 -266.5Q1122 -307 1159.5 -332.5Q1197 -358 1235 -358Q1254 -358 1272 -347Q1290 -336 1290 -309Q1290 -284 1271 -254Q1252 -224 1217 -198Q1202 -187 1179 -177Q1156 -167 1133 -160.5Q1110 -154 1095 -154Q1090 -142 1085.5 -122Q1081 -102 1081 -81Q1081 -56 1091 -36Q1101 -16 1128 -16Q1161 -16 1189.5 -35Q1218 -54 1240.5 -83Q1263 -112 1279 -142Q1295 -172 1304 -193Q1316 -193 1316 -184Q1303 -156 1286.5 -123Q1270 -90 1247.5 -61.5Q1225 -33 1193.5 -14.5Q1162 4 1120 4ZM1102 -172Q1116 -172 1149 -182.5Q1182 -193 1209 -216Q1235 -239 1249 -266.5Q1263 -294 1263 -313Q1263 -335 1247 -335Q1235 -335 1214 -319Q1193 -303 1162 -265Q1143 -241 1126 -213Q1109 -185 1102 -172ZM1306 226Q1294 226 1294 213Q1294 196 1313 170Q1392 60 1490.5 -40Q1589 -140 1697.5 -229.5Q1806 -319 1916 -397V-445Q1916 -519 1912.5 -567.5Q1909 -616 1901 -649Q1891 -696 1863 -715Q1835 -734 1798 -734Q1774 -734 1748 -727Q1722 -720 1696 -708Q1654 -689 1615 -650Q1576 -611 1541 -576Q1540 -575 1536 -575Q1531 -575 1524 -578.5Q1517 -582 1517 -590Q1517 -597 1525 -608Q1528 -613 1549.5 -632.5Q1571 -652 1605 -677Q1639 -702 1681 -726Q1723 -750 1767 -766Q1811 -782 1852 -782Q1878 -782 1901.5 -774Q1925 -766 1944 -748Q1961 -733 1971 -688.5Q1981 -644 1985 -581.5Q1989 -519 1988 -449Q2088 -520 2174 -576.5Q2260 -633 2329 -682Q2398 -731 2445 -777Q2474 -805 2498 -819Q2522 -833 2532 -833Q2540 -833 2540 -826Q2540 -820 2530.5 -806.5Q2521 -793 2500 -772Q2463 -736 2387.5 -683.5Q2312 -631 2210 -563Q2108 -495 1990 -410Q1989 -376 1988.5 -340.5Q1988 -305 1988 -271Q1988 -204 1991 -147.5Q1994 -91 2002 -60Q2014 -15 2035 5.5Q2056 26 2081 26Q2128 26 2178 -32.5Q2228 -91 2266 -193Q2278 -193 2278 -184Q2242 -89 2198 -28Q2154 33 2108.5 61.5Q2063 90 2024 90Q1987 90 1959.5 63Q1932 36 1921 -15Q1917 -34 1915 -66.5Q1913 -99 1913 -148Q1913 -194 1914.5 -247.5Q1916 -301 1917 -358Q1811 -282 1710 -198Q1609 -114 1521.5 -22.5Q1434 69 1369 170Q1349 201 1333 213.5Q1317 226 1306 226ZM2294 0Q2257 0 2242 -21.5Q2227 -43 2227 -71Q2227 -86 2230.5 -101.5Q2234 -117 2239 -130L2306 -301Q2309 -309 2309 -315Q2309 -325 2304 -332.5Q2299 -340 2297 -343L2352 -345Q2367 -346 2373.5 -341.5Q2380 -337 2380 -331Q2380 -325 2373 -309Q2363 -285 2346 -249Q2329 -213 2312.5 -175Q2296 -137 2284.5 -104Q2273 -71 2273 -53Q2273 -40 2279.5 -31Q2286 -22 2302 -22Q2323 -22 2343.5 -38.5Q2364 -55 2382 -81Q2400 -107 2415.5 -137Q2431 -167 2442 -193Q2454 -193 2454 -184Q2444 -159 2428 -127Q2412 -95 2391.5 -66.5Q2371 -38 2346.5 -19Q2322 0 2294 0ZM2383 -407Q2370 -407 2360.5 -417Q2351 -427 2351 -441Q2351 -458 2365 -471.5Q2379 -485 2396 -485Q2410 -485 2420 -476Q2430 -467 2430 -453Q2430 -435 2416 -421Q2402 -407 2383 -407ZM2659 3Q2636 3 2618.5 -10Q2601 -23 2601 -63Q2601 -80 2603.5 -95Q2606 -110 2610 -127Q2601 -112 2585 -90Q2569 -68 2549.5 -47Q2530 -26 2509.5 -12Q2489 2 2471 2Q2445 2 2429 -21.5Q2413 -45 2413 -83Q2413 -124 2432 -171Q2451 -218 2484 -261Q2517 -304 2560 -331Q2603 -358 2650 -358Q2673 -358 2694 -350.5Q2715 -343 2731 -326Q2738 -319 2738 -310Q2738 -304 2733 -300Q2728 -296 2720 -298Q2709 -333 2673 -333Q2656 -333 2634 -322Q2607 -308 2576.5 -277.5Q2546 -247 2519.5 -208.5Q2493 -170 2476 -131Q2459 -92 2459 -60Q2459 -27 2484 -27Q2506 -27 2529.5 -48Q2553 -69 2574.5 -100.5Q2596 -132 2614 -163Q2632 -194 2642 -213Q2657 -240 2670 -258Q2683 -276 2707 -276Q2718 -276 2729 -273Q2740 -270 2752 -272Q2722 -242 2699.5 -201Q2677 -160 2665 -120.5Q2653 -81 2653 -54Q2653 -24 2673 -24Q2689 -24 2707.5 -42Q2726 -60 2743.5 -87.5Q2761 -115 2776 -143.5Q2791 -172 2800 -193Q2805 -193 2808.5 -192Q2812 -191 2812 -184Q2811 -180 2808.5 -175.5Q2806 -171 2801 -160Q2793 -144 2779 -117Q2765 -90 2746 -62.5Q2727 -35 2705 -16Q2683 3 2659 3Z';
function makeZoeCalendarSignature(){
 const v=document.createElementNS('http://www.w3.org/2000/svg','svg');
 v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');v.setAttribute('viewBox','-13 -871 2849 1135');
 v.classList.add('calendar-inlay-vector');
 for(const [fill,stroke,width,y] of [
  ['#f6dead','#f9e6bf','24','10'],
  ['url(#hbd-calendar-inlay) #946328','#68451d','10','-2']
 ]){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',signedZoePath);path.setAttribute('fill',fill);path.setAttribute('stroke',stroke);
  path.setAttribute('stroke-width',width);path.setAttribute('stroke-linejoin','round');
  path.setAttribute('transform','translate(0 '+y+')');v.append(path);
 }
 return v;
}
const envelopeTapCue=document.createElement('button');
envelopeTapCue.type='button';envelopeTapCue.className='envelope-tap-cue';envelopeTapCue.setAttribute('data-hbd-cue','');
envelopeTapCue.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M8.9 13.1V6.7a1.55 1.55 0 0 1 3.1 0v5.1l.9-.4a1.65 1.65 0 0 1 2.15.7l.55-.18a1.6 1.6 0 0 1 1.9.82 1.5 1.5 0 0 1 2.05 1.4v1.22a5.1 5.1 0 0 1-5.1 5.1h-1.2c-1.25 0-2.43-.48-3.31-1.35L6.2 15.4a1.55 1.55 0 0 1 2.15-2.23l.55.54Z"/><path d="M5.1 6.1 3.7 5.4M7 3.7 6.5 2.3M14.5 4.2l1.05-.95"/></svg><span>輕觸開信封</span>';
finale.append(envelopeTapCue);
bookMotionStyle.textContent+=`
.envelope-tap-cue{display:none}
.room[data-calendar][data-journey="closed-letter"] .envelope-tap-cue{
 display:inline-flex;position:absolute;align-items:center;gap:4px;left:50%;translate:-50% 0;
 /* Closed envelope: 53% of its height lies below its seal anchor. */
 top:calc(var(--seal-y) + min(24.66vw,145px) + 14px);z-index:6;
 min-height:44px;padding:0 10px;box-sizing:border-box;border:0;border-radius:8px;background:none;
 font:500 12px/1.3 system-ui,sans-serif;color:#e9dec5;white-space:nowrap;pointer-events:auto;cursor:pointer;touch-action:manipulation;
}
.envelope-tap-cue svg{width:20px;height:20px;flex:none;color:#f5dfad}
.envelope-tap-cue:focus-visible{outline:1px solid #f5dfad;outline-offset:1px}
.room[data-calendar][data-journey="closed-letter"] #status{display:none}
.room[data-calendar][data-journey="closed-letter"] .letter-envelope,
.room[data-calendar][data-journey="closed-letter"] .date-seal{
 touch-action:none;pointer-events:auto;
}
/* A fixed round opening, independent of WebKit's native button geometry. */
.room[data-calendar] .letter-finale .date-seal{
 appearance:none;-webkit-appearance:none;display:block;padding:0;
 left:calc(50% - var(--seal-size)/2);top:calc(var(--seal-y) - var(--seal-size)/2);
 width:var(--seal-size);height:var(--seal-size);border-radius:50%;translate:none;
}
.room[data-calendar] .letter-finale .date-seal .coin-age{
 position:absolute;top:50%;left:50%;translate:none;transform:translate(-50%,-46%);
}
.room[data-calendar] .letter-finale[data-open=true] .date-seal{
 transform-origin:center;
 transform:translateY(var(--seal-lift,0px));
 overflow:visible;scale:1;
}
.room[data-calendar][data-book=true] .year-nav .year-next[data-vertical-turn]{
 position:absolute;left:50%;right:auto;top:0;translate:-50% 0;display:inline-flex;justify-content:center;align-items:center;gap:3px;
 width:auto;min-width:44px;height:44px;padding:0 8px;
 color:#3f493b;background:#f7ecd4;border-radius:999px;border:1px solid #887859;
 font:500 12px/1.2 system-ui,sans-serif;white-space:nowrap;
 transition:opacity .15s ease-out;
}
.room[data-calendar][data-book=true] .year-nav[data-calendar-cue-drag] .year-next[data-vertical-turn],
.room[data-calendar][data-book=true] .year-nav[data-calendar-cue-done]:not([data-calendar-cue-landmark]) .year-next[data-vertical-turn]:not(:focus-visible){
 opacity:0;pointer-events:none;
}
.room[data-calendar][data-book=true]:not([data-domino-active]) .postcard-turn{
 left:calc(50% - var(--cal-w)/2);right:auto;translate:none;
 margin:0;font-size:12px;min-width:44px;justify-content:center;padding-inline:3px;
}
@media(prefers-reduced-motion:reduce){
 .room[data-calendar][data-book=true] .year-nav .year-next[data-vertical-turn]{transition:none}
}
.up-swipe-glyph{width:18px;height:18px;flex:none;color:#456352;pointer-events:none}
.room[data-calendar] .postcard-turn[data-up-swipe]{display:inline-flex;align-items:center;justify-content:center;gap:3px;border:1px solid #887859;border-radius:999px;background:#f7ecd4;color:#3f493b;height:44px;min-height:44px;padding:0 10px;font:500 12px/1.2 system-ui,sans-serif;letter-spacing:.03em}
.room[data-calendar] .postcard-turn[data-up-swipe][hidden]{display:none}
.domino-finale .end-lane[data-up-swipe]{display:inline-flex;align-items:center;justify-content:center;gap:3px}
.domino-finale .end-lane[data-up-swipe][hidden]{display:none}

.room[data-calendar][data-book=true] .year-nav .year-prev:not(:focus-visible){
 position:absolute;clip-path:inset(50%);width:1px;min-width:0;height:1px;min-height:0;padding:0;overflow:hidden;white-space:nowrap;
}
.room[data-calendar][data-book=true] .year-nav .year-prev:focus-visible{
 width:auto;padding:0 8px;white-space:nowrap
}
`;
function syncLetterCue(){
 const show=!letterSettling&&!isCalendar()&&phoneView.matches&&!landscapeView.matches&&cardReady&&!bookMode&&!viewPending
  &&!postcard.hidden&&postcard.hasAttribute('data-letter-full');
 turnCue.hidden=!show;
 if(show){autoOpenArmed=true;postcardControl.setAttribute('aria-describedby',turnCue.id);}
 else postcardControl.removeAttribute('aria-describedby');
}
const rotateHint=document.createElement('span');rotateHint.className='rotate-book-hint';rotateHint.lang='zh-Hant';rotateHint.textContent='橫過來，可看雙頁';rotateHint.hidden=true;room.append(rotateHint);
const corners=[-1,1].map(delta=>{const el=document.createElement('button');el.className='page-corner '+(delta<0?'prev':'next');el.type='button';el.hidden=true;el.tabIndex=-1;el.setAttribute('aria-label',delta<0?'翻到上一年':'翻到下一年');postcard.append(el);return el;});
let autoOpenArmed=false,cardReady=false,bookMode=false,birthYear=null,nowYear=null,turning=false,bookToken=0,activeTarget=null,queuedTurns=[],drag=null,hintSeen=false,hintTimer=0;
function renderLayout(){
 syncLetterCue();
 const stacked=bookMode&&(isCalendar()||narrowBook.matches);postcard.toggleAttribute('data-stacked',stacked);
 room.dataset.book=String(bookMode);room.dataset.stacked=String(stacked);
 if(!stacked){if(!rotateHint.hidden){clearTimeout(hintTimer);rotateHint.hidden=true;}return;}
 if(!isCalendar()&&phoneView.matches&&!hintSeen&&!viewPending){hintSeen=true;rotateHint.hidden=false;hintTimer=setTimeout(()=>{rotateHint.hidden=true;},4800);}
}
narrowQuery.addEventListener('change',renderLayout);
const turnNav=document.createElement('nav');turnNav.className='year-nav';turnNav.lang='zh-Hant';turnNav.setAttribute('aria-label','年份翻頁');turnNav.hidden=true;
turnNav.innerHTML='<button type="button" class="year-prev">上一年</button><button type="button" class="year-open">繼續</button><button type="button" class="year-next">下一年</button>';room.append(turnNav);
const yrPrev=turnNav.querySelector('.year-prev'),yrNext=turnNav.querySelector('.year-next'),yrOpen=turnNav.querySelector('.year-open');
const sidewaysLeafArrow=dir=>'<svg class="year-turn-arrow" viewBox="-12 -11 24 24" aria-hidden="true" focusable="false"><g'+(dir<0?' transform="scale(-1 1)"':'')+'><path d="M-11 5C-9-6-2-8 10-2M4-7 10-2 3 1" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
const verticalLeafArrow=dir=>gestureArrow(dir<0?90:-90,'year-turn-arrow');
let navIsVertical=null;
function settleCalendarCue(){
 if(isCalendar()){
  turnNav.setAttribute('data-calendar-cue-done','');
  turnNav.removeAttribute('data-calendar-cue-drag');
 }
}
function syncCalendarArrows(){
 const isVertical=isCalendar();if(navIsVertical===isVertical)return;navIsVertical=isVertical;
 const icons=isVertical?verticalLeafArrow:sidewaysLeafArrow;
 yrPrev.innerHTML=isVertical?'上一頁':icons(-1);yrNext.innerHTML=isVertical?upSwipeContent(upSwipeCopy.page):icons(1);
 yrNext.toggleAttribute('data-vertical-turn',isVertical);
}
yrPrev.setAttribute('aria-label','上一年');yrNext.setAttribute('aria-label','下一頁');syncCalendarArrows();
const mouseEdges=matchMedia('(pointer:fine)'),pageDwell=380,pageSettleGap=110;
let pageHold=null,blockControlClick=null;
function canPressPage(){
 return bookMode&&!viewPending&&!dominoShown&&!document.hidden&&!turnNav.hidden&&!postcard.hidden
  &&!postcard.hasAttribute('data-hinged')&&Number.isInteger(nowYear);
}
function withinPageRange(owner){return owner.dir>0?nowYear<2026:nowYear>birthYear;}
function mouseEdgeAt(x,y){
 if(!canPressPage()||isCalendar()||phoneQuery.matches||!mouseEdges.matches)return 0;
 const b=postcard.getBoundingClientRect(),edge=Math.max(38,Math.min(78,b.width*.13));
 if(y<b.top||y>=b.bottom||x<b.left||x>=b.right)return 0;
 return x<=b.left+edge?-1:x>=b.right-edge?1:0;
}
function endPageHold(owner=pageHold){
 if(!owner||pageHold!==owner)return;
 pageHold=null;clearTimeout(owner.timer);
 owner.node.removeAttribute(owner.edge?'data-edge-hold':'data-press-repeat');
 // Before the dwell, the original corner drag still owns pointer capture.
 if(owner.corner&&!owner.armed&&drag?.id===owner.id)return;
 if(owner.node.hasPointerCapture(owner.id))owner.node.releasePointerCapture(owner.id);
 syncYearControlBoundaries();
}
function repeatHeldPage(owner,delay){
 if(pageHold!==owner||owner.timer||!canPressPage())return;
 owner.timer=setTimeout(()=>{
  owner.timer=0;
  if(pageHold!==owner||!canPressPage())return;
  owner.armed=true;
  if(!owner.edge)blockControlClick=owner.node;
  // Claim stationary corner presses only after the dwell; deliberate drags never get stolen.
  if(owner.corner&&drag?.id===owner.id&&!drag.paint)drag=null;
  if(!withinPageRange(owner))return;
  owner.node.setAttribute(owner.edge?'data-edge-hold':'data-press-repeat',owner.dir<0?'prev':'next');
  if(!turning&&!drag&&!queuedTurns.length)void runTurn(owner.dir,turnMs,null,owner);
 },delay);
}
function beginPageHold(e,node,dir,edge=false,corner=false){
 if(pageHold||!canPressPage()||!e.isPrimary||e.button!==0)return;
 const owner={id:e.pointerId,dir,node,edge,corner,from:nowYear,x:e.clientX,y:e.clientY,timer:0,armed:false};
 pageHold=owner;
 node.setPointerCapture(owner.id);
 repeatHeldPage(owner,pageDwell);
}
function movePageHold(e,node){
 const owner=pageHold;
 if(!owner||owner.id!==e.pointerId||owner.node!==node)return;
 if(owner.edge){
  // The existing drag detector starts at 9px. Release before it reads this move.
  if(Math.hypot(e.clientX-owner.x,e.clientY-owner.y)>=9)endPageHold(owner);
 }else{
  const b=node.getBoundingClientRect(),slop=14;
  if(e.clientX<b.left-slop||e.clientX>b.right+slop||e.clientY<b.top-slop||e.clientY>b.bottom+slop)endPageHold(owner);
 }
}
function releasePageHold(e,node,commit){
 const owner=pageHold;
 if(!owner||owner.id!==e.pointerId||owner.node!==node)return;
 const shortEdge=commit&&owner.edge&&!owner.armed&&!owner.corner&&Math.hypot(e.clientX-owner.x,e.clientY-owner.y)<9
  &&mouseEdgeAt(e.clientX,e.clientY)===owner.dir;
 endPageHold(owner);
 if(shortEdge)turnYear(owner.dir);
}
for(const [button,dir] of [[yrPrev,-1],[yrNext,1]]){
 button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  if(!pageHold)blockControlClick=null;
  if(button===yrNext&&isCalendar())return; // The calendar cue itself accepts taps or the same upward drag as the paper.
  if(!button.disabled)beginPageHold(e,button,dir);
 });
 button.addEventListener('pointermove',e=>movePageHold(e,button));
 button.addEventListener('pointerup',e=>releasePageHold(e,button,true));
 for(const ev of ['pointercancel','lostpointercapture'])button.addEventListener(ev,e=>releasePageHold(e,button,false));
 for(const ev of ['contextmenu','selectstart','dragstart'])button.addEventListener(ev,e=>e.preventDefault());
 button.addEventListener('blur',()=>{if(pageHold?.node===button)endPageHold();});
 button.addEventListener('click',e=>{
  if((e.detail>0||e.pointerType)&&blockControlClick===button){blockControlClick=null;e.preventDefault();return;}
  if(button===yrNext&&isCalendar()&&nowYear===2026&&!turning)settleCalendarCue();
  turnYear(dir,true,e.isTrusted);
 });
}
postcard.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'||!e.isPrimary||e.button!==0)return;
 const dir=mouseEdgeAt(e.clientX,e.clientY);
 if(!dir)return;
 const corner=e.target instanceof Element&&Boolean(e.target.closest('.page-corner'));
 beginPageHold(e,postcard,dir,true,corner);
});
postcard.addEventListener('pointermove',e=>movePageHold(e,postcard));
postcard.addEventListener('pointerup',e=>releasePageHold(e,postcard,true));
for(const ev of ['pointercancel','lostpointercapture'])postcard.addEventListener(ev,e=>releasePageHold(e,postcard,false));
window.addEventListener('blur',()=>endPageHold());
window.addEventListener('pagehide',()=>endPageHold());
document.addEventListener('visibilitychange',()=>{if(document.hidden)endPageHold();});
mouseEdges.addEventListener('change',()=>endPageHold());
phoneQuery.addEventListener('change',()=>endPageHold());

const windUI=document.createElement('div');windUI.className='book-wind';windUI.lang='zh-Hant';windUI.hidden=true;
windUI.innerHTML='<button type="button" aria-pressed="false">開啟吹氣翻頁</button><span class="book-wind-status" role="status" aria-live="polite"></span><button type="button" class="book-wind-test" hidden>按住模擬吹氣</button>';room.append(windUI);
const windButton=windUI.querySelector('button'),windMessage=windUI.querySelector('.book-wind-status'),testWind=windUI.querySelector('.book-wind-test');
const releaseNotice=document.createElement('p');releaseNotice.className='book-release-note';releaseNotice.hidden=true;
releaseNotice.setAttribute('role','status');releaseNotice.setAttribute('aria-live','polite');room.append(releaseNotice);
let releaseNoticeTimer=0;
function hideReleaseNotice(){clearTimeout(releaseNoticeTimer);releaseNotice.hidden=true;releaseNotice.textContent='';}
function showReleaseNotice(){
 hideReleaseNotice();releaseNotice.hidden=false;releaseNotice.textContent='麥克風已關閉';
 releaseNoticeTimer=setTimeout(hideReleaseNotice,2500);
}
bookMotionStyle.textContent+=`
.book-release-note{position:absolute;z-index:5;left:0;right:0;top:min(calc(var(--cal-tools-y, 85%) + 43px),calc(100% - max(15px, env(safe-area-inset-bottom) + 13px)));margin:0;text-align:center;
 font:500 10px/1.3 system-ui,sans-serif;color:#e0d5bf;pointer-events:none}
.book-release-note[hidden],.room:not([data-book=true]) .book-release-note,.room[data-domino-active] .book-release-note{display:none}
`;
const windQuery=enter;
testWind.hidden=windQuery.get('wind-test')!=='1';
const windDiagnostic=windQuery.get('wind-diagnostics')==='1',windTimeline=[];
let windStartedAt=0;
function windMark(stage,t=performance.now()){
 if(!windDiagnostic)return;
 if(stage==='permission'){windStartedAt=t;windTimeline.length=0;}
 if(windTimeline.at(-1)?.[0]===stage)return;
 windTimeline.push([stage,Math.round(t-windStartedAt)]);
 if(windTimeline.length>32)windTimeline.shift();
 // Local timing only; never keep samples, spectral values, track IDs, or device labels.
 windUI.dataset.windDiagnostics=JSON.stringify(windTimeline);
}
let burstStart=null,windNotBefore=0,windSettledAt=-Infinity,windEchoUntil=-Infinity;
let micTicket=0,micStream=null,micContext=null,micRaf=0,micMode='idle',windAuditRaf=0,auditHeld=false,windPauseUntil=0,windLastSample=-Infinity;
let nativeMicPending=false,micOwnsContext=false,micGraph=[],captureSessionRestore=null;
const calendarInputTracks=new Set();
function releaseInputStream(stream){
 for(const track of stream?.getTracks()??[]){
  if(track.readyState!=='ended')track.stop();
  calendarInputTracks.delete(track);
 }
}
function releaseAllCalendarInputs(){
 for(const track of calendarInputTracks){
  if(track.readyState!=='ended')track.stop();
 }
 calendarInputTracks.clear();
}
let windPages=0,windPuffAt=-Infinity,windTailAt=-Infinity,windQuietSince=null,windPuffReady=true;
function resetPuff(){windPages=0;windPuffAt=-Infinity;windTailAt=-Infinity;windQuietSince=null;windPuffReady=true;}
function markAir(t){
 if(isCalendar()&&windPuffReady&&t-windPuffAt>560){
  windPuffReady=false;windQuietSince=null;windPages=Math.max(windPages,8);windPuffAt=t;windTailAt=t+2100;
 }
 windLastSample=t;
}
function beginCaptureSession(){
 try{
  const session=navigator.audioSession;
  if(session){captureSessionRestore=session.type;session.type='play-and-record';}
 }catch{}
}
function restoreCaptureSession(){
 if(captureSessionRestore!==null){
  try{navigator.audioSession.type=captureSessionRestore;}catch{}
  captureSessionRestore=null;
 }
}
function micUnavailable(){
 if(!window.isSecureContext)return '請用 HTTPS 開啟，或直接手動翻頁。';
 const policy=document.permissionsPolicy||document.featurePolicy;
 if(policy?.allowsFeature?.('microphone')===false)return '此嵌入預覽無法使用麥克風；可手動翻頁。';
 if(!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext))return '這個開啟方式無法使用麥克風；可手動翻頁。';
 return '';
}
function micReady(context){
 if(context.state==='running')return Promise.resolve();
 let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('audio context did not start')),2000);});
 return Promise.race([context.resume(),timeout]).finally(()=>clearTimeout(timer));
}
function setWindMessage(s){if(windMessage.textContent!==s)windMessage.textContent=s;}
function syncWind(){
 hbdSound.setBookAudio(bookMode&&cardReady&&!viewPending&&!dominoShown&&micMode==='idle');
 hbdSound.setQuiet(micMode!=='idle');
 windUI.hidden=!bookMode||viewPending||nowYear===2026;
 const unavailable=micUnavailable();
 windButton.hidden=Boolean(unavailable);
 windButton.disabled=dominoShown||(micMode==='idle'&&nativeMicPending);
 testWind.disabled=dominoShown;
 windButton.dataset.micMode=micMode;
 windButton.textContent=micMode==='pending'?'取消等待':micMode==='active'?'關閉麥克風':isCalendar()?'輕吹一下':'開啟吹氣翻頁';
 if(!windUI.hidden&&unavailable)setWindMessage(unavailable);
 windButton.setAttribute('aria-pressed',String(micMode==='active'));
}
function finishMic(msg=''){
 const hadMic=micMode!=='idle'||calendarInputTracks.size>0;
 const hadLiveInput=micMode==='active'||calendarInputTracks.size>0;
 const retiredTicket=++micTicket;cancelAnimationFrame(micRaf);micRaf=0;
 releaseAllCalendarInputs();micStream=null;
 for(const node of micGraph)try{node.disconnect();}catch{}micGraph=[];
 if(hadLiveInput&&nowYear===2026&&bookMode&&!dominoShown)showReleaseNotice();
 if(hadMic)windMark('mic-released');
 if(micOwnsContext)micContext?.close().catch(()=>{});micOwnsContext=false;micContext=null;micMode='idle';windLastSample=-Infinity;burstStart=null;windNotBefore=0;windSettledAt=-Infinity;
 resetPuff();restoreCaptureSession();windEchoUntil=-Infinity;hbdSound.stopBreathPaper();setWindMessage(msg);syncWind();
 if(hadMic){
  hbdSound.noteCaptureRelease();
  // A deliberate stop before the end still restores ordinary paper sounds.
  // The last leaf instead retires capture without resuming its recording graph.
  if(nowYear!==2026){
   hbdSound.restorePlayback();
   setTimeout(()=>{if(retiredTicket===micTicket)hbdSound.restorePlayback();},180);
  }
 }
}
function stopWindTest(){auditHeld=false;burstStart=null;windNotBefore=0;cancelAnimationFrame(windAuditRaf);windAuditRaf=0;}
function stopBookWind(msg=''){stopWindTest();finishMic(msg);}
function windTurnDuration(ms){
 // Ramp quickly once actual air is confirmed, without skipping any sheet.
 return isCalendar()?Math.round(176-73*smooth(ms/590)):Math.round(305-202*smooth(ms/820));
}
function freshBookWind(t){return auditHeld||(micMode==='active'&&t-windLastSample<=94);}
function windAdvance(t){
 const fresh=freshBookWind(t),coasting=micMode==='active'&&isCalendar()&&windPages>0&&t<windTailAt;
 // Retain acceleration through short dips but never start a page on stale input.
 if(!fresh&&!coasting){if(t-windLastSample>220){burstStart=null;windNotBefore=0;}return;}
 if(!bookMode||viewPending||drag||queuedTurns.length||pageHold||t<windPauseUntil||dominoShown){burstStart=null;return;}
 burstStart??=t;
 if(turning||t<windNotBefore||(!auditHeld&&!coasting&&windLastSample<=windSettledAt))return;
 // A confirmed short puff reserves eight leaves. Further continuous turns need fresh air.
 if(nowYear===2026)return;
 if(coasting)windPages--;
 const duration=windTurnDuration(t-burstStart);
 windNotBefore=t+duration;
 for(let i=1;i<=(isCalendar()?6:4);i++)warmPrint(nowYear+i);
 void runTurn(1,duration,{burst:burstStart,reserved:coasting?windPuffAt:null});
}
function manualWindPause(){resetPuff();windPauseUntil=performance.now()+300;}
function breathPeriodicity(signal,rate){
 let best=0;
 // Compare several pitch periods, not adjacent samples (ordinary wind is locally correlated).
 const min=Math.round(rate*.0029),max=Math.round(rate*.0118),step=Math.max(1,Math.round(rate*.0002));
 for(let lag=min;lag<=max;lag+=step){
  let dot=0,x2=0,y2=0;
  for(let i=0;i+lag<signal.length;i+=6){
   const x=signal[i],y=signal[i+lag];dot+=x*y;x2+=x*x;y2+=y*y;
  }
  if(x2>0&&y2>0)best=Math.max(best,dot/Math.sqrt(x2*y2));
 }
 return best;
}
function breathFeature(signal,spectrum,rate,fftSize,spectralOnly=false){
 let mean=0;for(const x of signal)mean+=x;mean/=signal.length;
 let sum=0,step=0,crest=0,bass=0,low=0,mid=0,upper=0,total=0,peak=0,squares=0,bassSquares=0;
 for(let i=0;i<signal.length;i++){
  const x=signal[i]-mean;sum+=x*x;crest=Math.max(crest,Math.abs(x));
  if(i>=4){const d=signal[i]-signal[i-4];step+=d*d;}
 }
 let rms=Math.sqrt(sum/signal.length);
 for(let k=2;k<spectrum.length;k++){
  const hz=k*rate/fftSize;if(hz>4600)break;
  const power=Math.pow(10,spectrum[k]/10);if(!Number.isFinite(power))continue;
  total+=power;squares+=power*power;peak=Math.max(peak,power);
  if(hz<420){bass+=power;bassSquares+=power*power;}else if(hz<950)low+=power;else if(hz<1800)mid+=power;else upper+=power;
 }
 if(spectralOnly)rms=Math.sqrt(3*total);
 if(rms<.0011)return {rms,broad:false,soft:false,rumble:false,air:false};
 // A quiet breath can survive as low-level noise even when iOS strips part of its spectrum.
 // Reject slow movement, tones and single impacts before using the time-domain path.
 const roughness=step/Math.max(sum,1e-12);
 const noiseShape=roughness>.09&&crest>2.1*rms&&crest<7*rms;
 const air=noiseShape&&breathPeriodicity(signal,rate)<.38;
 if(!total)return {rms,broad:false,soft:false,rumble:false,air};
 const peakShare=peak/total,spread=total*total/Math.max(squares,1e-20);
 const bassShare=bass/total,lowShare=low/total,midShare=mid/total,upperShare=upper/total;
 const broad=spread>=8&&peakShare<.26&&bassShare>.035&&lowShare+midShare+upperShare>.105;
 // Some phone capture paths strip the bass and part of the lower mids.
 // Keep a bandwidth check, but count the surviving midrange and air together.
 const shaped=spread>=12&&peakShare<.20&&lowShare+midShare>=.14&&midShare>=.052&&upperShare>=.10&&upperShare<=.86;
 // A nearby puff can instead be low-end-heavy. Accept only a spread of
 // several bass bins, not a single bump, hum, or narrow pitch.
 const lowSpread=bass*bass/Math.max(bassSquares,1e-20);
 const rumble=bassShare>=.65&&lowShare+midShare>=.025&&lowSpread>=5.5&&spread>=7&&peakShare<.24;
 if(spectralOnly){
  // Without a waveform to veto speech, require a more diffuse spectrum.
  const wide=spread>=16&&peakShare<.14;
  return {rms,broad:wide&&broad,soft:wide&&shaped,rumble:false,air:false};
 }
 const periodic=(broad||shaped||rumble)&&!air&&breathPeriodicity(signal,rate)>.62;
 return {rms,broad:broad&&!periodic,soft:shaped&&!periodic,rumble:rumble&&!periodic,air};
}
function createBreathGate(start){
 const setupMs=105,setup=[];
 let floor=.0012,quiet=0,count=0,previous=-Infinity,ready=false,accepted=-Infinity,lowCount=0,resumeFrames=3;
 function sample(v,t){
  const delay=t-previous;
  if(delay>85){
   // Only a missed callback during a confirmed continuous gust qualifies for a faster
   // reacquire. Still require TWO new positive acoustic windows, never reuse old air.
   resumeFrames=ready&&accepted===previous&&delay<=180?2:3;
   count=0;
  }
  previous=t;
  if(!ready){
   if(t-start<setupMs){
    setup.push(v.rms);
    if(v.rms<.006)quiet++;else if(!(v.broad||v.soft||v.rumble))quiet=0;
    // Don't lower thresholds until actual quiet frames preceded the onset.
    if(quiet<2){count=0;return false;}
   }else{
    setup.sort((a,b)=>a-b);
    floor=Math.max(.00042,setup[Math.floor(setup.length*.25)]??.0012);
    ready=true;
   }
  }
  const normal=v.broad&&v.rms>Math.max(.0062,floor*2.35+.0018);
  const soft=v.soft&&v.rms>Math.max(.0028,floor*1.85+.00056);
  const rumble=v.rumble&&v.rms>Math.max(.0043,floor*2.35+.0011);
  const weakAir=v.air&&v.rms>Math.max(.0013,floor*1.95+.00029);
  if(normal||soft||rumble||weakAir){
   lowCount=0;count=Math.min(count+1,4);
   if(count>=(ready&&(normal||soft||rumble)&&floor<.0035?2:Math.max(3,resumeFrames))||t-accepted<=76){accepted=t;resumeFrames=3;return true;}
   return false;
  }
  count=0;resumeFrames=3;
  if(v.rms<floor*.68){
   // A breath already in progress during startup may have become the provisional
   // baseline. Recover after a few truly quieter windows, not a long reload/retry.
   if(++lowCount>=3)floor=Math.max(.00042,.35*floor+.65*v.rms);
  }else{
   lowCount=0;
   if(v.rms<floor*1.48)floor=.978*floor+.022*v.rms;
  }
  return false;
 }
 return {sample,ready:()=>ready||count>=3,noisy:()=>floor>.008,quietInput:v=>v.rms<Math.max(.00115,floor*1.4+.00029)};
}
windButton.addEventListener('click',async event=>{
 if(micMode==='active'){finishMic();return;}
 if(micMode==='pending'){finishMic('已取消吹氣翻頁，可繼續手動翻頁。');return;}
 if(windUI.hidden||windButton.hidden||windButton.disabled||!bookMode||viewPending||dominoShown)return;
 beginCaptureSession();
 if(event.isTrusted)hbdSound.prepareCaptureOutput();
 const ticket=++micTicket,AC=window.AudioContext||window.webkitAudioContext;
 let context,stream,owns=false;
 try{
  windMark('permission');
  // Warm a small rolling window while the browser opens the mic, not
  // on the first strong puff. Repeated zodiac art uses the same cache.
  windPauseUntil=0;
  if(isCalendar())stageNextCalendarFaces(nowYear,bookToken);
  void readyPrint(nowYear+1);
  for(let i=2;i<=(isCalendar()?5:1);i++)primeWindPrint(nowYear+i);
  context=hbdSound.captureContext();if(!context){context=new AC();owns=true;}micOwnsContext=owns;micContext=context;micMode='pending';syncWind();setWindMessage('不授權，也可以手動翻頁。');
  void context.resume().catch(()=>{});
  nativeMicPending=true;
  try{
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   }catch(err){
    if(!['OverconstrainedError','ConstraintNotSatisfiedError','NotSupportedError'].includes(err?.name)||ticket!==micTicket)throw err;
    stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   }
  }finally{
   nativeMicPending=false;
   if(ticket!==micTicket)syncWind();
  }
  if(ticket!==micTicket||!bookMode||viewPending||dominoShown||nowYear===2026){
   releaseInputStream(stream);if(owns)void context.close().catch(()=>{});return;
  }
  let analyser,inputTrack,listeningSince=performance.now(),everInput=false,retried=false,recovering=false;
  let gate=createBreathGate(listeningSince),lastSample=-Infinity,wasBlowing=false,wasReady=false,heardSignalAt=-Infinity;
  function wireInput(next){
   const scan=context.createAnalyser();scan.fftSize=2048;scan.smoothingTimeConstant=.16;
   const input=context.createMediaStreamSource(next),mute=context.createGain();mute.gain.value=0;
   try{input.connect(scan);scan.connect(mute);mute.connect(context.destination);}
   catch(error){for(const node of [input,scan,mute])try{node.disconnect();}catch{}throw error;}
   for(const node of micGraph)try{node.disconnect();}catch{}
   micGraph=[input,scan,mute];analyser=scan;micStream=next;
   for(const track of next.getTracks())calendarInputTracks.add(track);
   inputTrack=next.getAudioTracks()[0];
   inputTrack?.addEventListener('ended',()=>{
    if(ticket===micTicket&&micStream===next&&!recovering)finishMic('麥克風已中斷，仍可手動翻頁。');
   },{once:true});
  }
  wireInput(stream);windMark('granted');
  await micReady(context);if(ticket!==micTicket)return;
  const signal=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount);
  const bytes=new Uint8Array(signal.length);
  micMode='active';windMark('analyser');syncWind();setWindMessage('正在接收麥克風…');
  async function recoverInput(){
   if(retried||ticket!==micTicket||nowYear===2026)return;
   retried=recovering=true;nativeMicPending=true;windMark('retry-input');
   let next;
   try{
    // The first graph was granted but stayed silent. Try the platform's
    // default input once rather than leaving the control on an empty graph.
    next=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
    if(ticket!==micTicket||!bookMode||viewPending||dominoShown||nowYear===2026){releaseInputStream(next);return;}
    const old=micStream;wireInput(next);releaseInputStream(old);
    listeningSince=performance.now();everInput=false;gate=createBreathGate(listeningSince);
    lastSample=-Infinity;heardSignalAt=-Infinity;wasReady=wasBlowing=false;
    windMark('input-rewired');await micReady(context);
   }catch{
    if(next&&next!==micStream)releaseInputStream(next);
    if(ticket===micTicket&&(!micStream||!everInput))finishMic('沒有收到聲音，可再輕觸重試。');
   }finally{recovering=false;nativeMicPending=false;if(ticket!==micTicket)syncWind();}
  }
  function listen(t){
   if(ticket!==micTicket||!bookMode)return;
   if(t-lastSample>=24){
    lastSample=t;
    analyser.getFloatTimeDomainData(signal);analyser.getFloatFrequencyData(spectrum);
    let hasSamples=signal.some(x=>Math.abs(x)>.000025);
    if(!hasSamples){
     analyser.getByteTimeDomainData(bytes);
     hasSamples=bytes.some(x=>x!==128);
     if(hasSamples)for(let i=0;i<signal.length;i++)signal[i]=(bytes[i]-128)/128;
    }
    const hasSpectrum=!hasSamples&&spectrum.some((db,i)=>i>=2&&i*context.sampleRate/analyser.fftSize<4600&&db>-93);
    everInput||=hasSamples||hasSpectrum;
    if(!everInput&&t-listeningSince>=900&&!retried)void recoverInput();
    const v=breathFeature(signal,spectrum,context.sampleRate,analyser.fftSize,hasSpectrum);
    if(t>=windEchoUntil){
     if(v.rms>=.0012)heardSignalAt=t;
     if(gate.sample(v,t)){windQuietSince=null;markAir(t);}
     else if(gate.quietInput(v)){
      windQuietSince??=t;
      if(t-windQuietSince>=175)windPuffReady=true;
     }else windQuietSince=null;
    }
    const active=t-windLastSample<=94,ready=gate.ready();
    if(ready&&!wasReady){wasReady=true;windMark('ready',t);}
    if(active!==wasBlowing){wasBlowing=active;windMark(active?'air':'released',t);}
    if(recovering)setWindMessage('正在重新接收麥克風…');
    else if(ready)setWindMessage(active||windPages>0&&t<windTailAt?'收到吹氣 · 翻頁中':
     inputTrack?.muted?'瀏覽器暫停收音 · 可關閉後重開':
     !everInput&&t-listeningSince>1700?'已授權，但瀏覽器沒有送出聲音 · 可重試':
     gate.noisy()?'先停一下，再靠近手機吹氣':
     t-heardSignalAt<560?'有聲音 · 請對準底部吹氣':'麥克風已開 · 靠近手機底部吹氣');
   }
   windAdvance(t);if(ticket===micTicket)micRaf=requestAnimationFrame(listen);
  }
  micRaf=requestAnimationFrame(listen);
 }catch(err){
  releaseInputStream(stream);if(ticket===micTicket)finishMic(err?.name==='NotAllowedError'?'未開啟麥克風，仍可手動翻頁。':'無法使用麥克風，仍可手動翻頁。');
 }
});
testWind.addEventListener('pointerdown',e=>{
 if(e.button!==0||testWind.disabled)return;e.preventDefault();testWind.setPointerCapture(e.pointerId);
 auditHeld=true;
 const simulate=t=>{if(auditHeld){windAdvance(t);if(auditHeld)windAuditRaf=requestAnimationFrame(simulate);}};
 windAuditRaf=requestAnimationFrame(simulate);
});
for(const eventName of ['pointerup','pointercancel','lostpointercapture'])testWind.addEventListener(eventName,stopWindTest);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(micMode!=='idle'||auditHeld))stopBookWind('已關閉麥克風，回來後可重新開啟。');});
window.addEventListener('pagehide',()=>stopBookWind());
let dominoShown=false;
function launchDomino(fromDrag=null,trusted=false){
 if(dominoShown||!bookMode||nowYear!==2026)return;
 const box=postcard.getBoundingClientRect(),progress=fromDrag?.progress??0;
 const phone=isCalendar();
 dominoShown=true;hideReleaseNotice();hbdSound.setBookAudio(false);stopBookWind();hbdSound.prepareEndingOutput(trusted);resetLeaf();turning=false;queuedTurns=[];
 if(fromDrag?.coda)podium.commit();
 else podium.open({source:postcard,box,progress,phone,split:!phone&&!narrowBook.matches});
 postcard.inert=true;turnNav.inert=true;windUI.inert=true;
 room.dataset.dominoActive='';
}
function syncYearControlBoundaries(){
 const projected=(activeTarget??nowYear)+queuedTurns.reduce((n,d)=>n+d,0);
 const prevOff=!bookMode||projected<=birthYear, nextOff=!bookMode||(projected>=2026&&!(nowYear===2026&&!turning));
 for(const [el,blocked,dir] of [[yrPrev,prevOff,-1],[corners[0],prevOff,-1],[yrNext,nextOff,1],[corners[1],nextOff,1]]){
  // Chromium drops capture when the owning native button is disabled,
  // even while the boundary page is still decoding. Expose it as disabled
  // to assistive input without aborting the captured turn before it paints.
  const preserveCapture=blocked&&!isCalendar()&&pageHold?.armed&&pageHold.dir===dir&&pageHold.node===el&&activeTarget===(dir>0?2026:birthYear);
  if(preserveCapture)el.setAttribute('aria-disabled','true');else el.removeAttribute('aria-disabled');
  el.disabled=blocked&&!preserveCapture;
 }
}
function updateBook(){
 flushPhoneLayout();syncCalendarArrows();
 const available=Number.isInteger(birthYear)&&birthYear>=1901&&birthYear<=2026;
 turnNav.hidden=!cardReady||postcard.dataset.view!=='landscape'||!available;
 if(pageHold&&(!canPressPage()||pageHold.from!==nowYear&&!withinPageRange(pageHold)))endPageHold();
 years.hidden=yearLeft.hidden=bookHinge.hidden=!bookMode;postcard.classList.toggle('reading-years',bookMode);
 yrOpen.hidden=true;
 yrPrev.hidden=yrNext.hidden=!bookMode;
 const last=nowYear===2026&&!turning;
 // One quiet cue on the birth and closing pages; ordinary years stay clean
 // after the first intentional swipe. Returning to birth restores the cue.
 turnNav.toggleAttribute('data-calendar-cue-landmark',isCalendar()&&bookMode&&!turning&&(nowYear===birthYear||last));
 syncYearControlBoundaries();
 const swipeCaption=yrNext.querySelector('[data-swipe-caption]');
 if(swipeCaption){const text=last?upSwipeCopy.domino:upSwipeCopy.page;if(swipeCaption.textContent!==text)swipeCaption.textContent=text;}
 yrNext.setAttribute('aria-label',last?(isCalendar()?'上滑':'繼續'):'下一頁');corners[1].setAttribute('aria-label',last?'繼續':'翻到下一頁');
 corners.forEach(el=>{el.hidden=!bookMode||viewPending||isCalendar()||narrowBook.matches;});renderLayout();syncWind();
 if(bookMode){
  warmPrint(nowYear);warmPrint(nowYear+1);warmPrint(nowYear-1);
  // While the calendar is turning, its exposed backing artwork and copy
  // belong to prepareCalendar, not to a queued control's settled year.
  if(isCalendar()&&!calTurn.hidden)return;
  const currentAnimal=years.querySelector('.zodiac-art');if(currentAnimal.dataset.year!==String(nowYear))paintPrint(nowYear);
  paintYearLabel(nowYear);
  const yearText=years.querySelector('.year-number'),birthday=birthdayInYear(nowYear,giftProfile??{birthDate:previewActiveBirthDate});
  yearText.textContent=String(nowYear);
  if(birthday){yearText.dataset.anniversary=birthday;yearText.setAttribute('aria-label',birthday);}
  else {delete yearText.dataset.anniversary;yearText.removeAttribute('aria-label');}
  years.querySelector('.year-count').textContent=nowYear===birthYear?'出生 · 起點':(nowYear-birthYear)+' / '+(2026-birthYear);
 }
}
yrOpen.addEventListener('click',()=>{bookMode=!bookMode;turning=false;bookToken++;resetLeaf();if(bookMode)nowYear=birthYear;updateBook();if(bookMode&&!yrNext.disabled)yrNext.focus({preventScroll:true});});
const printNames=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig'];
const digits='零一二三四五六七八九', stems='甲乙丙丁戊己庚辛壬癸', boughs='子丑寅卯辰巳午未申酉戌亥', clericalYear={"units":1024,"glyphs":{"零":"M273 642Q288 700 347 689Q415 681 592 684Q626 682 660 683Q698 676 703 669Q720 645 685 625Q676 622 647 622H557Q533 622 531 610Q529 597 551 597Q632 598 716 596Q763 598 807 580Q872 552 861 496Q861 478 866 456Q881 401 853 365Q819 340 801 383Q794 417 791 452Q792 482 777 515Q752 531 700 534Q636 541 553 540Q528 539 528 515Q536 441 517 403Q511 395 517 390Q525 384 545 378Q603 358 705 306Q841 244 965 205Q995 192 997 187Q997 170 961 149Q909 109 841 148Q661 289 521 326Q496 328 481 318Q269 193 161 159Q115 143 78 151Q48 165 43 198Q38 217 65 228Q171 246 265 280Q367 317 458 378Q477 394 465 427Q460 449 460 515Q460 539 430 538Q330 536 258 525Q238 520 230 514Q201 465 208 384Q197 332 158 340Q121 354 129 411Q148 519 164 562Q177 582 211 589Q272 599 437 597Q461 597 461 608Q459 623 436 623Q392 624 347 618Q325 612 292 618Q272 626 273 642ZM288 516Q339 522 379 515Q433 519 431 479Q427 462 407 460Q357 458 307 452Q282 453 267 463Q241 494 288 516ZM586 512Q610 524 687 515L717 510Q738 505 736 487Q731 452 687 457Q617 452 591 454Q574 453 565 480Q561 492 586 512ZM605 436Q653 442 713 432Q742 433 744 401Q736 378 716 379Q673 380 630 374Q570 358 571 414Q582 433 605 436ZM265 422Q302 445 400 428Q417 424 423 418Q441 382 396 374Q359 376 317 371Q281 358 258 385Q245 406 265 422ZM390 253Q409 279 472 276L532 273Q591 275 611 269Q649 258 628 223Q613 211 583 215Q500 218 438 209Q404 203 386 229Q382 237 390 253ZM314 155Q361 206 429 193Q524 193 623 190L663 185Q766 154 693 70Q647 -1 582 -21Q562 -28 543 -12Q528 7 550 29Q604 67 630 93Q645 105 640 117Q630 128 605 130Q577 138 538 137Q514 135 511 103Q510 75 514 34Q517 6 516 -22Q517 -54 499 -74Q458 -95 446 -44Q444 20 447 99Q445 129 415 125Q350 111 318 116Q296 130 314 155Z","一":"M70 318Q114 347 178 344Q540 346 863 328Q915 325 970 326Q991 321 992 308Q992 290 961 256Q913 193 862 222Q790 251 702 263Q399 294 117 240Q71 229 50 261Q38 288 70 318Z","二":"M282 476Q326 548 387 524Q530 510 677 515Q708 519 728 503Q754 464 709 440Q697 434 662 436Q465 451 341 429Q310 429 299 432Q276 442 282 476ZM138 197Q459 205 881 185L988 180Q1017 164 987 131Q937 46 868 80Q778 114 708 119Q407 150 126 96Q111 93 95 94Q47 106 64 150Q83 184 138 197Z","三":"M322 576Q346 588 379 580Q502 567 689 574Q719 574 739 567Q765 551 751 519Q735 492 687 497Q486 512 362 491Q322 479 302 486Q275 497 280 519Q283 552 322 576ZM301 334Q328 367 376 356Q430 352 487 352Q667 351 728 345Q771 335 755 297Q743 277 716 276Q509 280 319 267Q264 283 301 334ZM148 107Q492 116 984 96Q1012 94 1024 79Q1034 66 1012 41Q981 -3 946 -11Q911 -18 876 -2Q810 23 736 32Q555 58 338 39Q232 29 138 -5Q116 -14 87 -8Q36 28 94 83Q113 99 148 107Z","四":"M359 526Q696 536 858 518Q919 508 912 441Q897 304 902 154Q906 122 899 102Q887 53 832 48Q431 81 202 38Q141 24 125 97Q121 249 120 401Q113 468 135 507Q140 513 173 522Q260 522 359 526ZM487 468Q453 466 450 446L436 373Q414 273 328 212Q280 177 248 194Q224 201 224 227Q231 257 282 283Q292 284 312 296Q380 353 380 438Q380 465 351 464Q260 463 206 445Q202 441 198 421Q185 275 204 156Q212 131 242 121Q302 118 470 126Q559 130 765 125L785 128Q820 130 823 172Q839 244 824 412Q824 456 789 456Q731 466 633 467Q605 467 605 441Q600 387 600 348Q605 314 611 308Q624 299 658 297Q709 288 761 311Q798 322 804 316Q819 288 783 239Q757 212 723 213Q615 214 563 255Q549 267 536 295Q521 341 527 442Q528 468 505 468Z","五":"M254 594Q270 608 311 606Q547 607 787 605Q840 605 810 560Q779 523 736 530Q696 539 648 540Q624 541 616 511Q600 468 568 413Q551 386 574 386Q644 391 702 360Q752 341 726 290Q710 228 706 141Q706 117 736 115Q846 113 959 107Q1007 105 987 67Q943 -8 876 9Q816 35 716 49Q521 73 294 52Q208 41 134 14Q102 2 74 10Q43 27 61 67Q83 95 98 103Q127 118 192 117Q237 119 286 118Q310 118 325 148Q364 222 414 297Q432 324 409 323L286 318Q220 330 259 377Q293 407 339 404Q395 393 447 390Q471 388 490 418Q520 469 530 515Q535 543 514 543Q420 545 327 526Q278 510 245 517Q225 526 226 547Q222 571 254 594ZM642 308Q602 325 538 326Q514 326 494 296Q436 200 410 144Q400 119 423 119Q511 121 599 119Q629 120 633 150L653 272Q657 290 642 308Z","六":"M434 666Q512 688 526 609Q530 549 514 461Q510 437 534 437Q748 433 962 425Q994 400 943 355Q903 301 856 327Q784 355 696 367Q406 399 125 339Q73 327 53 342Q39 351 38 372Q49 414 113 431Q137 437 198 435Q308 440 418 438Q450 437 452 466Q458 520 440 570Q420 619 417 644Q417 657 434 666ZM344 241Q367 266 398 243Q424 227 430 198Q433 171 400 152Q357 125 319 85Q272 38 224 -1Q188 -33 160 -33Q141 -20 155 1Q169 27 216 81Q282 161 344 241ZM589 248Q615 262 653 224Q765 122 853 59Q911 17 846 -6Q826 -14 806 -17Q755 -26 712 41Q643 127 598 201Q579 227 589 248Z","七":"M447 657Q480 674 513 618Q529 594 517 558Q502 521 491 460Q487 434 510 434Q733 426 959 415Q1013 401 968 355Q914 296 860 321Q735 371 507 373Q481 373 478 343Q471 293 468 214Q460 178 496 154Q564 122 656 110Q734 99 805 128Q848 147 840 102Q791 -8 714 -2Q556 38 434 105Q403 119 397 156Q397 230 409 347Q411 371 387 371Q246 369 110 326Q94 318 70 325Q34 349 55 381Q78 418 110 427Q153 433 269 434H390Q418 434 420 454Q430 568 428 609Q423 639 447 657Z","八":"M514 545Q527 562 548 558Q616 536 608 465Q621 402 714 311Q837 188 953 145Q989 135 1001 128Q1014 119 1004 102Q956 57 872 63Q830 68 793 112Q656 268 547 431Q500 490 514 545ZM331 524Q355 539 376 522Q423 485 383 424Q336 262 134 111Q81 75 41 127Q30 165 71 183Q223 264 303 400Q322 443 322 490Q326 520 331 524Z","九":"M381 669Q397 684 422 678Q472 654 463 602Q464 539 453 472Q449 449 481 453Q529 457 594 473Q638 476 666 419Q666 404 652 390Q630 376 625 346Q600 244 599 169Q601 143 619 132Q679 97 779 89Q870 77 970 125Q1008 149 1011 117Q1001 53 923 -4Q893 -24 839 -13Q703 3 599 58Q530 92 525 146Q523 211 557 387Q555 401 526 394Q494 392 462 387Q438 383 430 351Q417 277 373 191Q346 146 299 100Q196 17 134 2Q111 2 91 10Q58 29 86 67Q106 85 126 90Q311 166 357 349Q364 375 334 371Q280 366 225 354Q179 336 166 378Q174 425 231 439Q290 438 349 441Q374 442 377 473Q383 511 378 613Q367 649 381 669Z","十":"M504 662Q528 669 549 632Q558 609 552 554Q547 473 546 392Q546 367 570 367Q756 364 942 357Q964 359 982 348Q1000 331 978 309Q943 250 885 255L805 277Q718 299 571 305Q546 305 546 281Q546 156 550 31Q553 -5 545 -26Q520 -92 472 -31Q466 -17 468 24Q474 168 473 280Q473 305 449 305Q264 304 119 255Q99 247 79 247Q38 253 42 291Q62 348 126 360Q290 366 447 367Q472 367 472 391Q469 504 470 618Q467 648 504 662Z"}};
function yearInCharacters(y){return String(y).replace(/[0-9]/g,x=>digits[Number(x)]);}
function ageChars(y){if(y<10)return digits[y];if(y<100){const q=Math.floor(y/10),r=y%10;return (q===1?'':digits[q])+'十'+(r?digits[r]:'');}const rest=y%100;return '一百'+(rest===0?'':rest<10?'零'+digits[rest]:rest<20?'一'+ageChars(rest):ageChars(rest));}
function yearHeading(y){const string=yearInCharacters(y),u=clericalYear.units;return '<svg class="date-clerical" aria-label="'+string+'" role="img" viewBox="0 0 '+4*u+' '+u+'">'+Array.from(string).map((c,i)=>'<path fill="currentColor" transform="translate('+i*u+' '+u*.86+') scale(1 -1)" d="'+clericalYear.glyphs[c]+'"/>').join('')+'</svg>';}
const printPreload=new Map();
function warmPrint(y){
 if(!Number.isInteger(y)||y<1901||y>2026)return null;
 const src=illustrationForYear(y);
 if(!printPreload.has(src)){
  const im=new Image();im.draggable=false;im.decoding='async';im.alt='生肖'+zodiacFor(y,y===birthYear?zodiacBirthDate:null).name;im.src=src;
  printPreload.set(src,im);
 }
 return printPreload.get(src);
}
const printDecodes=new WeakMap();
function decodePrint(y){
 const im=warmPrint(y);if(!im)return Promise.resolve(false);
 let pending=printDecodes.get(im);
 if(!pending){
  const loaded=()=>im.complete&&im.naturalWidth>0;
  const wait=typeof im.decode==='function'?Promise.resolve().then(()=>im.decode()):
   im.complete?Promise.resolve():new Promise((resolve,reject)=>{
    function clear(){im.removeEventListener('load',load);im.removeEventListener('error',error);}
    function load(){clear();resolve();}
    function error(){clear();reject(new Error('print load failed'));}
    im.addEventListener('load',load);im.addEventListener('error',error);
    if(im.complete)(loaded()?load:error)();
   });
  pending=wait.then(loaded,loaded).then(ok=>{
   // Every consumer shares the same in-flight decode. Never evict a newer retry.
   if(!ok&&printPreload.get(illustrationForYear(y))===im)printPreload.delete(illustrationForYear(y));
   return ok;
  });
  printDecodes.set(im,pending);
 }
 return pending;
}
const scheduledPrints=new WeakSet();
function idlePrint(y){
 const im=warmPrint(y);
 if(!im||scheduledPrints.has(im)||printDecodes.has(im))return;
 scheduledPrints.add(im);
 const run=()=>{if(printPreload.get(illustrationForYear(y))===im)void decodePrint(y);};
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:180});
 else setTimeout(run,24);
}
function primeWindPrint(y=nowYear+1){if(Number.isInteger(y))idlePrint(y);}
function readyPrint(y){return decodePrint(y);}
function bindPrint(panel,im,y){
 if(panel.firstElementChild!==im)panel.replaceChildren(im);
 panel.dataset.year=String(y);
 if(im.complete&&im.naturalWidth){panel.dataset.printReady='yes';return;}
 panel.dataset.printReady='pending';
 const settled=()=>{
  im.removeEventListener('load',settled);im.removeEventListener('error',settled);
  if(panel.firstElementChild===im&&panel.dataset.year===String(y))
   panel.dataset.printReady=im.naturalWidth?'yes':'unavailable';
 };
 im.addEventListener('load',settled,{once:true});im.addEventListener('error',settled,{once:true});
 if(im.complete)settled();
}
function paintPrint(y,defer=false){
 const im=warmPrint(y),panel=years.querySelector('.zodiac-art');
 if(!im||(!defer&&(!im.complete||!im.naturalWidth)))return false;
 im.alt='生肖'+zodiacFor(y,y===birthYear?zodiacBirthDate:null).name;
 bindPrint(panel,im,y);return true;
}
function illustrationForYear(y){const z=zodiacFor(y,y===birthYear?zodiacBirthDate:null);return './zodiac-prints/'+printNames[z.i]+'.webp';}

const zodiacNames=['鼠','牛','虎','兔','龍','蛇','馬','羊','猴','雞','狗','豬'];
let zodiacBirthDate=null;
function zodiacFor(year, exactDate){
 let lunarYear=year;
 if(exactDate&&/^\d{4}-\d{2}-\d{2}$/.test(exactDate)){
  try{const part=new Intl.DateTimeFormat('en-u-ca-chinese',{year:'numeric',timeZone:'UTC'}).formatToParts(new Date(exactDate+'T12:00:00Z')).find(x=>x.type==='relatedYear');if(part&&/^\d{4}$/.test(part.value))lunarYear=Number(part.value);}catch{}
 }
 const i=((lunarYear-2020)%12+12)%12;return {i,name:zodiacNames[i],lunarYear};
}
function imageForYear(y){
 const z=zodiacFor(y,y===birthYear?zodiacBirthDate:null);
 return '<img src="'+illustrationForYear(y)+'" alt="生肖'+z.name+'" width="1024" height="1280" draggable="false" decoding="async">';
}
const ageLetters=Object.freeze([
 "從這一天起，日曆上原本尋常的一格，有了一個名字。",
 "搖搖晃晃也能往前走。走累了，就坐下來歇一會兒。",
 "鞋穿反了，也可以先跑去門口看雨。等雨停，再把鞋換回來。",
 "影子跟著走，風把葉子推遠。世界有好多小動靜，慢慢看。",
 "畫歪的那條線先別擦，也許它還能長成一棵樹。",
 "遊戲還沒想好叫什麼，先玩吧。名字可以明天再取。",
 "把「為什麼」再問一遍吧。大人答不上來，也可以跟你一起想。",
 "去到不熟的地方，先找一個想打招呼的人就好，不必馬上跟所有人熟。",
 "做錯的那一題，可以留個問號。還不懂的地方，不必假裝懂了。",
 "口袋裡那顆普通石頭，想留就留。喜歡的理由不用交代。",
 "朋友若有別的約，你的週末也沒有作廢。給自己留一件好玩的事。",
 "講笑話講到自己先笑，也算講得很好。有人笑到忘了問結尾呢。",
 "長高了不必把玩具送走。捨不得的那一個，還可以留在枕頭邊。",
 "寫不進日記的心事，可以先留一頁空白。空白也是你的。",
 "一句話聽了不舒服，可以先離開那張桌子。不必留在原地證明不疼。",
 "喜歡一首歌，不用講清楚哪裡好。戴上耳機，讓它陪你走一小段。",
 "想念的人不一定知道。打開對話框，說句「最近好嗎」就很好。",
 "就算一場考試沒考好，還是可以期待週六。日曆上不只有交卷的日子。",
 "第一次替自己選路，改道不丟臉。走到岔路口，才知道哪一條想走。",
 "到了陌生的地方，不用立刻喜歡它。找個能安心坐下來的角落，就算站穩了一點。",
 "開始獨自處理一些事，也把「這件事我需要幫忙」留在嘴邊。",
 "若一句喜歡沒有回音，不必把真心改口說成玩笑。你確實在乎過。",
 "別人忙著宣佈下一站，你可以先把眼前喜歡的事做一陣，再決定去哪裡。",
 "凌晨做不出的決定，先放到明早。睡飽以後，也許能對自己寬一點。",
 "好不容易空出來的一小時，不用又拿去補進度。去散一段沒有目的的步。",
 "和想見的人約一頓飯吧。不必等到過節，才有理由把時間留給彼此。",
 "把舒服的日子也記下來。星期二吃到一碗好麵，不比遠行的風景差。",
 "二十七歲這頁不替你寫答案。翻過去，把一點時間留給你一直想試的事。",
 "願你和說話不必斟酌的人，多吃幾頓飯。",
 "不必趕在三十歲之前交出答案，日子不是一場限時考試。",
 "願你開始分得清，哪些事情是想要，哪些只是怕落後。",
 "能讓你安心做自己的地方，值得多留一會兒。",
 "願你的辛苦被人看見，不必總等到撐不住才開口。",
 "忙歸忙，偶爾也給自己寫一封沒有待辦事項的信。",
 "願你有拒絕的餘地，也有答應喜歡之事的空間。",
 "三十五歲再學一樣東西，笨拙一點也很好看。",
 "願你不用把自己的休息，向誰解釋成一件有用的事。",
 "那些你曾捨不得放下的事，願有一天放下也不疼。",
 "願你忙完手上的事，還有心情抬頭看看天。",
 "可以把不合腳的鞋換掉，也可以把不合適的日子過成另一種。",
 "願你留一些時間，不是為了補進度，而是為了和想見的人坐一坐。",
 "你不必一直是最能扛的那個，也可以說這次想有人陪。",
 "願平常說不出口的謝謝，能在吃飯時順口說出來。",
 "不必凡事做得漂亮。回家時能鬆一口氣，就很要緊。",
 "願你有幾件做了很久仍然喜歡的事，也一直有新鮮事可玩。",
 "願你給自己的體諒，不比給別人的少。",
 "有些事不急著解決，可以等一場雨下完再想。",
 "願你遇到忙亂的一天，仍能留心一口茶是熱的。",
 "還想走另一條路，就去看看，不用先證明原來那條走錯了。",
 "願總有人記得，你除了可靠，還有很多好玩的一面。",
 "五十歲的心願不用寫得很大，夠自己真心想要就好。",
 "願生活裡有一張坐下便不想急著起身的椅子。",
 "有時間的時候，去見那個說了幾次改天見的人。",
 "願你對忙不完的事情少一點歉意，對想做的事多一點偏心。",
 "如果今天不想說道理，就講一件讓你笑出聲的小事。",
 "願你仍有把手機放下、把一頓飯好好吃完的餘裕。",
 "那些日子過得不容易，不必每一段都說成值得感謝。",
 "願有人不只找你商量正事，也想分你一塊好吃的點心。",
 "還有喜歡的東西，就買回來用吧，不必都留給以後。",
 "願那些走遠的人偶爾捎來消息，讓牽掛有個安放的地方。",
 "六十歲也可以有沒試過的髮型、沒去過的路，和沒看夠的熱鬧。",
 "願你把想見的人約在白天，吃完飯還有時間散步。",
 "不用把家裡收拾得完美才請人來，桌上有地方放兩杯茶就好。",
 "願有一天你說今天什麼也沒做，語氣是滿足的。",
 "願你有一條喜歡走的路，四季都能認出它。",
 "把一個喜歡過的故事講兩遍吧，第二遍也有人愛聽。",
 "願你偶爾為自己做頓講究的飯，不必等誰來才值得。",
 "今天走得近一點也好，路邊同樣有花開。",
 "願你有本可以慢慢讀的書，不用記得上次看到哪裡。",
 "遇見好玩的事，願你還是想第一時間講給那個人聽。",
 "七十歲的蠟燭不用數齊，有人同你分甜的那一口就好。",
 "願你有些日子可以把窗開著，聽風進來，什麼也不催。",
 "收到惦記時不必只說別麻煩，你值得人特地來看看。",
 "願一通電話不只有問候，也有一段可以慢慢聊的閒話。",
 "把好看的衣服穿出門吧，今天就可以是特別的日子。",
 "願不熟悉的新玩意兒，有人肯陪你試，也肯聽你說不好用。",
 "願你照自己的意思安排一個下午，不必向誰交代。",
 "有些從前想不通的事，哪怕現在仍想不通，也可以先擱一擱。",
 "願你記得的不只是辛苦，還有幾個一想起就想笑的下午。",
 "沒有空把所有故事講完也不急，挑一件最想講的就好。",
 "八十歲這一頁，願你坐在自己選的地方，喝一杯剛剛好的茶。",
 "願今天有人記得你愛吃什麼，也記得問你今天想吃什麼。",
 "想看什麼就把電視轉到那個頻道，這個下午歸你。",
 "願同你坐著的人，不急著替你把後半句說完。",
 "有些日子過得很平常。願那種平常，是好睡、好吃、有人說話。",
 "願你還有幾個叫得出名字的人，聽到你的聲音就帶著笑。",
 "今天若想安靜一會兒，也有人懂得把椅子挪近，陪你坐著。",
 "願你有一個常用的杯子，拿在手上恰好合適。",
 "想說從前就說從前，想說今天，今天也有好多值得說的事。",
 "願出門和回家的路上，都有一段你熟悉也喜歡的風景。",
 "九十歲這天，先別急著數過去，看看今天的花開得怎樣。",
 "願你要幫忙時能自在開口，不必先說一聲對不起。",
 "願再忙的人也肯空出點時間，好好聽你說今天怎麼過。",
 "有什麼好吃的，願第一口就分給你，不必總留到最後。",
 "願一扇窗外有你愛看的樹，起風時它就替你打個招呼。",
 "願你偶爾也被逗笑到要放下筷子，飯涼一點沒關係。",
 "今天的時間慢一點也好，一口甜、一句話，都能多留一會兒。",
 "願有人和你一起翻相簿，也肯聽你指出哪些事並不像照片看起來那樣。",
 "生日不必熱鬧得聽不清話，聽得見一聲惦記就好。",
 "九十九歲了，今天也不是替一生作總結的一天。你依然可以只說，今天想吃什麼。",
 "一百歲這天，願你還是可以先吃自己最喜歡的那一口。",
 "願今天的問候不只說長壽，也有人問你昨晚睡得好不好。",
 "把最舒服的位置留給你，至於坐多久，你說了算。",
 "願你想起某個名字時，身旁有人願意聽你多講幾句。",
 "願生日的熱鬧照你的喜好來，想清靜也一樣是過生日。",
 "願有人給你唸你愛聽的東西，讀得慢，停得也剛好。",
 "今天可以有新的念頭，不用只回答從前的事。",
 "願你的手邊總有想用的東西，不必因為怕麻煩就算了。",
 "同一個故事再聽一次，願有人還會在你笑的地方笑。",
 "願你想曬太陽的時候，窗邊恰好有一塊暖的地方。",
 "一百一十歲，也有一個不必與過去相比的今天。",
 "願每次有人喊你的名字，都像在和你打招呼，不只是在提醒你。",
 "不想吃的可以留下，想吃的就再添一匙，今天不必客氣。",
 "願身邊的人明白，陪你也可以安安靜靜，不必把話說滿。",
 "今天做決定的時候，願總有人先問你的意思。",
 "願你有時還能聽到一件新鮮事，讓你想問一句：「後來呢？」",
 "若今天什麼都不想安排，願你也能舒舒服服過完。",
 "願有人肯等你慢慢挑，不替你選捨不得放下的那件。",
 "願你聽見熟悉的腳步聲，知道來的人是特意來看你的。",
 "願一張照片讓你想起的，不只是那一天，也有當時好笑的事。",
 "一百二十歲這頁，仍從一句平常的「今天好嗎？」開始。",
 "願你喜歡的東西還能依自己的習慣擺好，拿起來不用找。",
 "有人來看你時，願他也帶幾句自己的近況來，像老朋友見面。",
 "願你想歇一歇時，能把這一頁先合上，等想看了再打開。",
 "若今天最想做的是聽一會兒雨，那就把雨聲好好聽完。",
 "不管這本書翻到多厚，這一頁仍寫的是你，不是那個數字。",
]);
function birthdayInYear(y,p){
 if(!p?.birthDate||!Number.isInteger(y))return '';
 const [,m,d]=p.birthDate.split('-');
 const date=new Date(Date.UTC(y,Number(m)-1,Number(d)));
 return date.getUTCMonth()===Number(m)-1?y+'-'+m+'-'+d:y+'-03-01';
}
function dedicationFor(name){
 const recipient=String(name??'').trim();
 return recipient?'致 '+recipient:'';
}
function yearLabels(y){
 const age=y-birthYear;
 return {dedication:dedicationFor(recipientName),age:age===0?'出生':ageChars(age)+'歲',note:ageLetters[age]??''};
}
function sealForAge(y){
 const label=y===birthYear?'出生':ageChars(y-birthYear), chars=Array.from(label);
 const step=Math.min(24,73/Math.max(1,chars.length-1)),size=chars.length>=4?18:23,scale=size/clericalYear.units;
 const glyphs=chars.map((char,i)=>{
  const v=53+(i-(chars.length-1)/2)*step,glyph=clericalYear.glyphs[char],base=v+size*.30;
  return glyph?'<path transform="translate('+(32-size/2)+' '+base+') scale('+scale+' '+(-scale)+')" d="'+glyph+'"/>':'<text x="32" y="'+base+'" font-size="'+size+'" text-anchor="middle">'+char+'</text>';
 }).join('');
 return '<svg role="img" aria-label="'+(y===birthYear?label:label+'歲')+'" viewBox="0 0 64 106"><path d="M32 4.2 C48 4.7 57.5 25.6 57.4 52.1 C57.7 76.9 48.4 100.6 32.4 101.5 C15.7 101.6 6.2 80 6.5 53.2 C6 26.5 15.9 4 32 4.2 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><g class="age-ink">'+glyphs+'</g></svg>';
}
function fillPersonalPage(el,y){
 const d=yearLabels(y);
 const heading=el.querySelector('.year-left-label');
 if(heading.textContent!==d.dedication||d.dedication&&!heading.firstElementChild){
  heading.replaceChildren();
  if(d.dedication){
   const lead=document.createElement('span');lead.className='gilt-dedication-prefix';lead.textContent='致 ';
   const name=document.createElement('bdi');name.className='gilt-dedication-name';name.lang='en';name.dir='ltr';
   const displayName=d.dedication.slice(2);
   if(displayName==='Zoe Xia'){
    name.classList.add('vector-dedication');
    const accessibleName=document.createElement('span');accessibleName.className='sr-only';accessibleName.textContent=displayName;
    name.append(accessibleName,makeZoeCalendarSignature());
   }else name.textContent=displayName;
   heading.append(lead,name);
  }
 }
 el.querySelector('.year-left-number').innerHTML=sealForAge(y);
 el.querySelector('.year-left-age').innerHTML=yearHeading(y);
 const n=el.querySelector('.year-left-note');n.textContent=d.note;n.hidden=!d.note;
}
function paintYearLabel(y){fillPersonalPage(yearLeft,y);}
const leaf=years.querySelector('.turn-leaf'), shade=years.querySelector('.turn-shadow');
const leftShade=document.createElement('i');leftShade.className='turned-left-shadow';leftShade.setAttribute('aria-hidden','true');yearLeft.append(leftShade);
function resetLeaf(){resetCalendar();leaf.classList.remove('turning');shade.style.opacity='0';leftShade.style.opacity='0';}
const N=18;
const tiles=Array.from({length:N},()=>{const x=document.createElement('i');x.className='turn-strip';x.innerHTML='<span class="turn-face"><b></b></span><span class="turn-face turn-rear"><b></b></span>';leaf.append(x);return x;});
function renderLeaf(f,delta,w,h){
 const u=clamp(f),travel=u*u*(3-2*u),phase=delta>0?travel:1-travel;
 const bend=Math.sin(Math.PI*phase),curl=.79*bend*(1+.2*Math.sin(2*Math.PI*phase));
 const angle=-Math.PI*phase,d=w/N;
 let x=0,z=0;
 for(let i=0;i<N;i++){
  const q=tiles[i],along=(i+.5)/N,theta=angle-curl*(along*along-.24);
  q.style.width=(d+1.1)+'px';q.style.height=h+'px';
  q.style.transform='translate3d('+x+'px,0,'+z+'px) rotateY('+theta+'rad)';
  q.style.setProperty('--paper-shade',String(bend*(.009+.09*Math.pow(Math.abs(Math.sin(theta)),1.65))*(.72+.28*along)));
  x+=d*Math.cos(theta);z-=d*Math.sin(theta);
 }
 const rise=clamp(z/w), foldX=Math.max(-1,Math.min(1,x/w-.12*rise));
 const towardsLeft=smooth((.14-foldX)/.28);
 const blurWidth=5+27*rise, darkness=(1-.51*rise)*Math.pow(bend,.88)*.42;
 const cast=(node,amount,center)=>{
  node.style.opacity=String(amount);node.style.setProperty('--cast-width',blurWidth+'%');node.style.setProperty('--cast-x',center+'%');
 };
 cast(shade,darkness*(1-towardsLeft),100*Math.max(0,foldX));
 cast(leftShade,darkness*towardsLeft,100*Math.min(1,1+foldX));
}

/*
 * Binding hole style adapted from Paul O'Brien's Calendar, https://codepen.io/paulobrien/pen/bGBBeXP
 * Copyright (c) 2021 Paul O'Brien. MIT License.
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * Top-hinge, two-sided paper and directional cast-shadow design reference:
 * https://animorio.com/animazioni/calendario-a-fogli/ . No runtime dependency.
 */
const calendarBindingX=[.185,.3425,.50,.6575,.815],calendarBindingY=8;
const bindingOutline='M-1.8 8.1C-7.7 5.2-6.5 -4.4-2.5 -7.4 1.9 -10.8 6.6 -5.5 5.8 -.1';
const bindingLight='M-1.8 7.8C-7 4.9-6 -4.1-2.25 -7 1.9 -10.1 6 -5.2 5.25 -.15';
const calBinding=document.createElement('div');calBinding.className='cal-binding';calBinding.setAttribute('aria-hidden','true');
const calendarHoles=()=>calendarBindingX.map(x=>'<i class="cal-binding-hole" style="left:'+x*100+'%"></i>').join('');
const calHoles=document.createElement('div');calHoles.className='cal-punches';calHoles.setAttribute('aria-hidden','true');calHoles.innerHTML=calendarHoles();
calBinding.innerHTML=calendarBindingX.map(x=>'<svg style="left:'+x*100+'%" viewBox="-10 -11 20 22" aria-hidden="true" focusable="false"><path d="'+bindingOutline+'" fill="none" stroke="#694e3b" stroke-width="2.45" stroke-linecap="round"/><path d="'+bindingLight+'" fill="none" stroke="#ad8a57" stroke-width="1.05" stroke-linecap="round"/></svg>').join('');
const calTurn=document.createElement('div'),calShadow=document.createElement('div'),calLeaf=document.createElement('div');
calTurn.className='cal-turn';calShadow.className='cal-base-shadow';calLeaf.className='cal-leaf';
calLeaf.innerHTML='<div class="cal-face cal-face-front"><div class="cal-leaf-ink"></div>'+calendarHoles()+'<i class="cal-light"></i></div><div class="cal-face cal-face-back">'+calendarHoles()+'<i class="cal-light"></i></div>';
const calWindMesh=document.createElement('div');calWindMesh.className='cal-wind-mesh';calWindMesh.hidden=true;
calTurn.append(calLeaf,calWindMesh);
for(const n of [calTurn,calShadow]){n.hidden=true;n.setAttribute('aria-hidden','true');}
postcard.append(calHoles,calShadow,calTurn,calBinding);
bookMotionStyle.textContent+=`
.cal-binding,.cal-punches{display:none}
.room[data-calendar][data-book=true]{--cal-bind-y:${calendarBindingY}px}
.room[data-calendar][data-book=true] .postcard-letter[data-stacked].reading-years{perspective:4300px;perspective-origin:50% var(--cal-bind-y)}
.room[data-calendar][data-book=true] .postcard-letter.reading-years>:is(.cal-binding,.cal-punches){display:block;position:absolute;inset:0 0 auto;height:0;pointer-events:none}
.cal-punches{z-index:6}
.cal-binding{z-index:9}
.cal-binding svg{position:absolute;top:-11px;width:20px;height:22px;translate:-50% 0;overflow:visible}
.cal-binding-hole{position:absolute;top:var(--cal-bind-y);width:6px;height:4.5px;border-radius:100%;translate:-50% -50%;background:#82694b;box-shadow:inset 0 1px 2px #3d2c23b3,0 1px #fff2cd85;z-index:1}
.cal-binding-hole::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,#4c3827a8,#cfb88e6b);mask-image:radial-gradient(circle farthest-side at center,transparent 49%,white 50%)}
.cal-leaf{position:absolute;inset:0;transform-origin:50% var(--cal-bind-y);transform-style:preserve-3d;will-change:transform}
.cal-face{position:absolute;inset:0;overflow:hidden;border-radius:2px 2px 5px 5px;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:var(--paper-tone,#eee1c5)}
.cal-face-back{transform:rotateX(180deg);background:linear-gradient(110deg,#e6d5b4,#ecdec1 46%,#e8d8ba)}
.cal-face-back .cal-binding-hole{top:auto;bottom:calc(var(--cal-bind-y) - 2.25px);translate:-50% 0}
.cal-leaf-ink,.cal-light{position:absolute;inset:0}
.zodiac-art:is([data-print-ready=pending],[data-print-ready=unavailable]) img{visibility:hidden}
.cal-light{z-index:2;background:linear-gradient(180deg,#503829b0,#2a21185e 49%,#57412b19 92%);opacity:var(--leaf-shade,0);pointer-events:none}
.cal-face::after{content:"";position:absolute;inset:auto 0 0;height:1px;background:#9f87645c;z-index:3}
.cal-face-back::after{inset:0 0 auto}
.cal-base-shadow{background:linear-gradient(180deg,#392817d4,#48372160 30%,transparent 84%);opacity:0}
.cal-turn[data-flex-paper] .cal-leaf{visibility:hidden}
.cal-wind-mesh{position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none}
.cal-wind-mesh[hidden]{display:none}
.cal-wind-band{position:absolute;inset:0 0 auto;height:var(--gust-band-h);overflow:hidden;transform-origin:50% 0;will-change:transform;background:#eddfc3}
.cal-wind-ink{position:absolute;inset:var(--gust-ink-y) 0 auto;height:var(--gust-paper-h)}
.cal-wind-band[data-face=back]{background:#ecdec4}
.cal-wind-band[data-face=back] .cal-wind-ink{visibility:hidden}
.cal-wind-band[data-face=back]::before{content:'';position:absolute;inset:var(--gust-ink-y) 0 auto;height:var(--gust-paper-h);background:linear-gradient(106deg,#e4d3b7,#f0e3cb 52%,#e7d8be)}
.cal-wind-band::after{content:'';position:absolute;inset:0;background:#533721;opacity:var(--gust-shade,0);pointer-events:none}
.cal-wind-band:first-child{border-radius:2px 2px 0 0}
.cal-wind-band:last-child{border-radius:0 0 4px 4px}
.cal-wind-band:last-child .cal-wind-ink::after{content:'';position:absolute;inset:auto 0 0;height:1px;background:#a18968a6}

`;
const calLeafInk=calLeaf.querySelector('.cal-leaf-ink'),calBack=calLeaf.querySelector('.cal-face-back');
const preparedCalendarFaces=new Map();
const gustBands=[];
let gustLeafSerial=0;
function windLeaf(clone){
 const count=6,paperH=Math.max(1,postcard.offsetHeight),dy=paperH/count,phase=(gustLeafSerial++%5)*.73;
 if(!gustBands.length)for(let i=0;i<count;i++){
  const band=document.createElement('div'),ink=document.createElement('div');
  band.className='cal-wind-band';ink.className='cal-wind-ink';
  band.append(ink);calWindMesh.append(band);gustBands.push({band,ink});
 }
 for(let i=0;i<count;i++){
  const {band,ink}=gustBands[i],sheet=clone.cloneNode(true);
  // The first two bands carry lettering; only overlapping bands retain artwork.
  if(i/count>=.31)sheet.querySelector('.year-left')?.remove();
  if((i+1)/count<.31)sheet.querySelector('.zodiac-art')?.remove();
  if(i===0)sheet.insertAdjacentHTML('beforeend',calendarHoles());
  ink.replaceChildren(sheet);
  band.style.setProperty('--gust-band-h',((i===count-1)?dy:dy+.85)+'px');
  band.style.setProperty('--gust-paper-h',paperH+'px');
  band.style.setProperty('--gust-ink-y',(-i*dy)+'px');
 }
 calTurn.setAttribute('data-flex-paper','');calWindMesh.hidden=false;
 return function flex(u){
  const a=u*Math.PI,env=Math.pow(Math.sin(a),.86),rot0=a;
  // A gust reaches the free edge first. Its curl then travels back toward
  // the rings, with a small phase variation from one sheet to the next.
  let y=calendarBindingY*(1-Math.cos(rot0)),z=-calendarBindingY*Math.sin(rot0);
  const tail=1-smooth((u-.75)/.23);
  for(let i=0;i<count;i++){
   const {band}=gustBands[i],v=i/(count-1),v2=(i+1)/(count-1);
   const curl=(1.40-2.31*u)*Math.pow(v,1.35);
   const ripple=.29*v*Math.sin(Math.PI*2*(1.25*u-.61*v)+phase);
   const theta=a+env*(curl+ripple);
   const sway=v=>env*v*v*7.1*Math.sin(Math.PI*2*(1.15*u-.43*v)+phase);
   const x=sway(v),shear=Math.atan2(sway(v2)-x,dy);
   band.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,'+z.toFixed(2)+'px) rotateX('+theta.toFixed(5)+'rad) skewX('+shear.toFixed(5)+'rad)';
   const side=Math.cos(theta)<0?'back':'front';if(band.dataset.face!==side)band.dataset.face=side;
   band.style.opacity=String(tail);
   band.style.setProperty('--gust-shade',(env*(.06+.12*v)*(.55+.45*Math.abs(Math.sin(theta)))).toFixed(3));
   y+=dy*Math.cos(theta);z+=dy*Math.sin(theta);
  }
 };
}
function buildCalendarFace(moving){
 const print=document.createElement('div');print.className='cal-front-print';
 const identity=yearLeft.cloneNode(true);identity.removeAttribute('hidden');identity.querySelector('.turned-left-shadow')?.remove();fillPersonalPage(identity,moving);
 const art=years.querySelector('.zodiac-art').cloneNode(false);
 art.dataset.year=String(moving);delete art.dataset.printReady;
 const img=warmPrint(moving)?.cloneNode();
 if(img){img.alt='';bindPrint(art,img,moving);}
 print.append(identity,art);
 print.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 return print;
}
function stageNextCalendarFaces(y,token){
 if(y>=2026)return;
 const prepare=(deadline)=>{
  if(token!==bookToken||!bookMode||!isCalendar()||(deadline&&!deadline.didTimeout&&deadline.timeRemaining()<4))return;
  if(!preparedCalendarFaces.has(y)){
   preparedCalendarFaces.clear();
   preparedCalendarFaces.set(y,buildCalendarFace(y));
  }
 };
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepare,{timeout:120});
 else setTimeout(prepare,40);
}
function prepareCalendar(delta,old,target,deferArt=false,gust=false){
 const moving=delta>0?old:target,print=preparedCalendarFaces.get(moving)||buildCalendarFace(moving);
 const flex=gust?windLeaf(print):null;
 if(!flex){calTurn.removeAttribute('data-flex-paper');calWindMesh.hidden=true;}
 calLeafInk.replaceChildren(print);
 preparedCalendarFaces.clear();
 if(delta>0){paintPrint(target,deferArt);paintYearLabel(target);}
 const paint=p=>{
  const u=delta>0?clamp(p):1-clamp(p), lift=Math.sin(Math.PI*u);
  calLeaf.style.transform='rotateX('+(180*u)+'deg)';
  if(flex)flex(u);
  calLeaf.style.setProperty('--leaf-shade',String(.43*lift));
  // Retire the back only after crossing the rings; reverse is the exact same path.
  const exit=1-smooth((u-.70)/.24);
  calBack.style.opacity=u<=.70?'1':String(exit);
  calShadow.style.opacity=String(.31*Math.pow(lift,.85)*(1-.50*u));
 };
 paint(0);
 calTurn.hidden=calShadow.hidden=false;
 return paint;
}
function resetCalendar(){calTurn.hidden=calShadow.hidden=calWindMesh.hidden=true;calTurn.removeAttribute('data-flex-paper');}
function animateCalendar(paint,from,to,ms,token,begun=null,slope=0){
 // Cubic Hermite: match the release direction, then arrive with zero velocity.
 const a=Math.min(1.7,Math.max(0,slope));
 return animateLeaf(t=>{const t2=t*t;const ease=t2*(3-2*t)+a*t*(1-t)*(1-t);paint(from+(to-from)*ease);},0,1,ms,token,begun);
}
// Align the same sheet with the calendar before it can turn about the binding.
function stageCalendarPaper(source){
 if(reduced||!source?.width||!source?.height||!Element.prototype.animate)return null;
 const roomBox=room.getBoundingClientRect(),overlay=document.createElement('div');overlay.className='cal-intro';overlay.setAttribute('aria-hidden','true');
 const paper=document.createElement('div');paper.className='cal-intro-paper';
 const ink=document.createElement('div');
 const bounds=r=>({left:(r.left-roomBox.left)+'px',top:(r.top-roomBox.top)+'px',width:r.width+'px',height:r.height+'px'});
 Object.assign(paper.style,bounds(source),{background:source.backgroundColor});
 Object.assign(ink.style,{position:'absolute',inset:'0 auto auto 0',width:source.width+'px',height:source.height+'px',transformOrigin:'0 0'});
 for(const node of source.nodes){const dup=node.cloneNode(true);dup.setAttribute('data-ink','');ink.append(dup);}
 paper.append(ink);overlay.append(paper);room.append(overlay);
 return async target=>{
  let phase=[];
  const stop=()=>{for(const a of phase)a.cancel();overlay.remove();};
  const settleOnResize=()=>{const r=room.getBoundingClientRect();if(Math.abs(r.width-roomBox.width)>2||Math.abs(r.height-roomBox.height)>2)stop();};
  addEventListener('resize',settleOnResize);
  try{
   if(!target.width||!target.height)return;
   // Let the printed type follow the width, not squeeze down with both dimensions.
   const k=Math.min(1,target.width/source.width);
   const x=(target.width-source.width*k)/2;
   overlay.style.perspective='4800px';
   overlay.style.perspectiveOrigin=(target.left-roomBox.left+target.width/2)+'px '+(target.top-roomBox.top)+'px';
   const aligned=bounds(target),inkAligned='translate('+x+'px,0) scale('+k+')';
   const inkRows=[...ink.children].map(node=>{
    const from=parseFloat(node.style.top)||0;
    return {node,from,to:from*target.height/(source.height*k)};
   });
   const approach='cubic-bezier(.25,.65,.26,1)';
   phase=[runPaper(paper,[bounds(source),aligned],360,approach),runPaper(ink,[{transform:'translate(0,0) scale(1)'},{transform:inkAligned}],360,approach),...inkRows.map(({node,from,to})=>runPaper(node,[{top:from+'px'},{top:to+'px'}],360,approach))];
   await Promise.all(phase.map(a=>a.finished));
   if(!overlay.isConnected)return;
   Object.assign(paper.style,aligned);ink.style.transform=inkAligned;
   for(const {node,to} of inkRows)node.style.top=to+'px';
   for(const a of phase)a.cancel();
   phase=[runPaper(paper,[{transform:'rotateX(0deg)'},{transform:'rotateX(90deg)'}],430,hingeCurve)];
   await phase[0].finished;
  }catch(e){if(e.name!=='AbortError')throw e;}
  finally{removeEventListener('resize',settleOnResize);stop();}
 };
}

const turnMs=480;
function prepareLeaf(delta,old,target){
 const w=years.clientWidth,h=years.clientHeight,d=w/N,pic=delta>0?old:target;
 // The moving print uses precisely the same framing as the sheet underneath.
 const image=warmPrint(pic),iw=image?.naturalWidth||920,ih=image?.naturalHeight||1150;
 const inset=Math.min(14,Math.max(7,innerWidth*.0105)),scale=Math.max((w-2*inset)/iw,(h-2*inset)/ih);
 const moveYear=delta>0?target:old;
 const printedYear='<span class="year-left-label"></span><strong class="year-left-number age-stamp"></strong><span class="year-left-note" hidden></span><span class="year-left-age"></span>';
 for(let i=0;i<N;i++)tiles[i].querySelectorAll('b').forEach((b,k)=>{
  const isIllustration=k===0;
  b.className=isIllustration?'printed-paper has-print':'printed-paper dedication-page';
  b.innerHTML=isIllustration?'':printedYear;if(!isIllustration)fillPersonalPage(b,moveYear);
  b.style.backgroundImage=isIllustration?'url("'+illustrationForYear(pic)+'")':'none';
  b.style.backgroundSize=(iw*scale)+'px '+(ih*scale)+'px';
  b.style.backgroundPosition='50% 49%';
  b.style.width=w+'px';b.style.left=-(k?N-1-i:i)*d+'px';
 });
 const paint=f=>renderLeaf(f,delta,w,h);paint(0);leaf.classList.add('turning');
 if(delta>0)paintPrint(target);else paintYearLabel(target);
 return paint;
}
function animateLeaf(paint,from,to,ms,token,begun=null){
 return new Promise(resolve=>{let began=begun;function frame(t){
  if(token!==bookToken){resolve();return;}
  began??=t;const f=clamp((t-began)/ms);paint(from+(to-from)*f);
  if(f<1)requestAnimationFrame(frame);else resolve();
 }requestAnimationFrame(frame);});
}
function finishTurn(target,token){
 if(token!==bookToken)return;
 if(target!==nowYear){windSettledAt=performance.now();hbdSound.paperLand(Math.sign(target-nowYear));if(micMode==='active')windMark('landed',windSettledAt);}
 resetLeaf();nowYear=target;turning=false;activeTarget=null;
 if(nowYear===2026){
  if(micMode!=='idle'||auditHeld)stopBookWind();
  hbdSound.completeCalendarCapture();
 }
 paintPrint(target);updateBook();
 if(nowYear!==2026&&micMode==='active')primeWindPrint();
 if(queuedTurns.length){const delta=queuedTurns.shift();void runTurn(delta);return;}
 if(pageHold?.armed&&withinPageRange(pageHold))repeatHeldPage(pageHold,pageSettleGap);
}
function turnYear(delta,finalClick=false,trusted=false){
 if(!bookMode||viewPending||dominoShown||drag?.paint||pageHold?.node.getAttribute('aria-disabled')==='true')return;
 endPageHold();
 if(delta>0&&nowYear===2026&&!turning){if(finalClick)void launchDomino(null,trusted);return;}
 manualWindPause();
 const projected=(activeTarget??nowYear)+queuedTurns.reduce((n,d)=>n+d,0);
 if(projected+delta<birthYear||projected+delta>2026)return;
 if(turning){if(queuedTurns.length<2){queuedTurns.push(delta);updateBook();}return;}
 void runTurn(delta);
}
async function runTurn(delta,pageDuration=turnMs,windOrigin=null,holdOrigin=null){
 const old=nowYear,target=old+delta;
 if(!bookMode||target<birthYear||target>2026)return;
 const token=++bookToken;turning=true;activeTarget=target;
 const liveWind=Boolean(windOrigin&&isCalendar()&&micMode==='active');
 if(liveWind)syncYearControlBoundaries();else updateBook();
 if(windOrigin)windMark('print-check');
 // A missing/deferred illustration can load under the lifted paper; it must never delay the gesture.
 if(!liveWind&&!(await readyPrint(target))){if(token===bookToken){if(pageHold===holdOrigin&&holdOrigin)endPageHold();queuedTurns=[];stopBookWind('插畫未載入，可點下一頁重試。');finishTurn(old,token);}return;}
 if(token!==bookToken||!bookMode)return;
 if(holdOrigin&&(holdOrigin!==pageHold||!canPressPage())){finishTurn(old,token);return;}
 // Permit a reserved leaf after release, but never start a stale turn after cancellation or a cold decode.
 const reservedPuff=windOrigin?.reserved!=null&&windOrigin.reserved===windPuffAt&&micMode==='active'&&performance.now()<windTailAt;
 if(windOrigin&&(windOrigin.burst!==burstStart||(!reservedPuff&&!freshBookWind(performance.now())))){windMark('expired-before-paint');finishTurn(old,token);return;}
 if(windOrigin){windMark('turn-launch');if(!auditHeld){primeWindPrint(target+1);if(isCalendar())primeWindPrint(target+2);}}
 if(isCalendar())pageDuration=windOrigin?Math.max(pageDuration,103):570;
 if(delta>0)settleCalendarCue();
 if(windOrigin&&micMode==='active'){
  const echoGuard=hbdSound.breathPaper();
  if(echoGuard){windEchoUntil=performance.now()+echoGuard;windMark('paper-cue');}
 }else hbdSound.paperTurn(delta,reduced?125:pageDuration);
 if(!reduced){
  if(isCalendar()){
   const paint=prepareCalendar(delta,old,target,liveWind,Boolean(windOrigin));if(liveWind)setTimeout(()=>{if(token===bookToken)void readyPrint(target);},32);if(windOrigin&&!auditHeld)stageNextCalendarFaces(target,token);await animateCalendar(paint,0,1,pageDuration,token,windOrigin?performance.now():null);
  }else if(narrowBook.matches){
   const panel=years.querySelector('.zodiac-art'), outgoing=panel.cloneNode(true);
   outgoing.classList.add('portrait-leaf');outgoing.setAttribute('aria-hidden','true');
   Object.assign(outgoing.style,{zIndex:'2',pointerEvents:'none'});panel.after(outgoing);
   paintPrint(target);
   const move=runPaper(outgoing,[{transform:'translateX(0)'},{transform:'translateX('+(delta>0?'-100%':'100%')+')'}],pageDuration,'cubic-bezier(.42,.08,.24,1)');
   await move?.finished.catch(()=>{});outgoing.remove();move?.cancel();
  }else await animateLeaf(prepareLeaf(delta,old,target),0,1,pageDuration,token);
 }else if(liveWind){paintPrint(target,true);}
 finishTurn(target,token);
}
corners.forEach((el,i)=>el.addEventListener('click',e=>{if(!e.detail)turnYear(i===0?-1:1,true);}));
room.addEventListener('keydown',e=>{const keys=isCalendar()?['ArrowUp','ArrowDown']:['ArrowRight','ArrowLeft'];if(dominoShown||!bookMode||!keys.includes(e.key))return;e.preventDefault();turnYear(e.key===keys[0]?1:-1);});
// Solve the same projection used by the CSS hinge. At the grab point, the
// page follows the finger in screen space rather than in angular space.
function phoneLeafProgress(g,dy){
 const h=g.paperHeight,depth=4300;
 const pull=Math.max(0,dy-8),entry=smooth(pull/21);
 const solve=(y,ratio)=>{
  const a=ratio*y/depth;
  return Math.atan(a)+Math.acos(Math.max(-1,Math.min(1,ratio/Math.hypot(1,a))));
 };
 if(g.delta<0){
  const tip=Math.max(1,h-calendarBindingY),land=clamp(pull/Math.max(142,h*.54));
  // The returning page is already standing behind the rings. Bring its
  // free edge into view immediately; a short reverse gesture can still cancel.
  const angle=solve(tip,land)-.16*(1-land);
  return entry*(1-angle/Math.PI);
 }
 const span=g.paperGrip;
 const ratio=1-pull/span;
 return entry*solve(span,Math.max(-.77,ratio))/Math.PI;
}
function phoneLeafIntent(g,e){
 const lift=g.y-e.clientY,side=Math.abs(g.x-e.clientX),distance=Math.abs(lift);
 if(distance<=side*1.2)return 0;
 const threshold=Math.min(64,Math.max(45,g.paperHeight*.12));
 if(distance>=threshold)return Math.sign(lift);
 const last=g.samples?.[0];
 return distance>=33&&last&&e.timeStamp-last.t<=110
   &&(last.y-e.clientY)*Math.sign(lift)>=22
   &&Math.abs(last.y-e.clientY)/Math.max(24,e.timeStamp-last.t)>.63?Math.sign(lift):0;
}
function beginLeafDrag(e){
 if(drag||!bookMode||viewPending||!e.isPrimary||e.button!==0)return;
 const onCue=e.currentTarget===yrNext;
 if(onCue&&(!isCalendar()||yrNext.disabled))return;
 if(dominoShown||turning)return;
 const corner=e.target.closest('.page-corner'),cal=isCalendar(),mobile=!cal&&narrowBook.matches&&e.pointerType==='touch';
 if(!corner&&!mobile&&!cal)return;
 // The last sheet requires a NEW deliberate gesture after 2026 has settled.
 const finalReady=nowYear===2026&&(cal?e.pointerType==='touch':corner===corners[1]&&e.pointerType==='mouse');
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,delta:corner?(corner===corners[0]?-1:1):0,corner:Boolean(corner),mobile,cal,finalReady,progress:0,onCue};
 if(cal){
  const b=postcard.getBoundingClientRect();
  drag.paperHeight=b.height;drag.paperGrip=Math.max(b.height*.34,Math.min(b.height-calendarBindingY,e.clientY-b.top-calendarBindingY));
  drag.samples=[{t:e.timeStamp,y:e.clientY}];
 }
 e.currentTarget.setPointerCapture(e.pointerId);
}
function moveLeafDrag(e){
 const g=drag;if(!g||g.id!==e.pointerId||g.mobile)return;
 if(g.cal){
  while(g.samples.length&&e.timeStamp-g.samples[0].t>110)g.samples.shift();
  g.samples.push({t:e.timeStamp,y:e.clientY});
  if(!g.paint){
   const lift=g.y-e.clientY,side=Math.abs(g.x-e.clientX);
   g.delta=Math.abs(lift)>10&&Math.abs(lift)>side*1.2?Math.sign(lift):0;
  }
 }
 if(g.cal&&(!turnNav.hasAttribute('data-calendar-cue-done')||turnNav.hasAttribute('data-calendar-cue-landmark'))){
  const lift=g.y-e.clientY;
  turnNav.toggleAttribute('data-calendar-cue-drag',g.delta>0&&lift>12&&lift>Math.abs(g.x-e.clientX)*1.2);
 }
 if(!g.delta||reduced)return;
 const dx=(g.cal?g.y-e.clientY:g.x-e.clientX)*g.delta,dy=Math.abs(g.cal?g.x-e.clientX:g.y-e.clientY);
 if(!g.paint){
  if(turning||dx<9||dy>dx*1.25)return;
  const target=nowYear+g.delta,coda=g.finalReady&&target===2027&&nowYear===2026;
  if(target<birthYear||target>2026&&!coda)return;
  if(coda){
   g.old=nowYear;g.coda=true;g.token=++bookToken;turning=true;activeTarget=nowYear;manualWindPause();
   g.paint=podium.scrub;
   podium.open({source:postcard,box:postcard.getBoundingClientRect(),progress:0,phone:g.cal,split:!g.cal&&!narrowBook.matches,held:true});
  }else{
   const im=warmPrint(target);if(!im?.complete||!im.naturalWidth)return;
   g.old=nowYear;g.target=target;g.token=++bookToken;turning=true;activeTarget=target;if(g.cal)manualWindPause();g.paint=g.cal?prepareCalendar(g.delta,g.old,g.target):prepareLeaf(g.delta,g.old,g.target);
  }
 }
 const next=g.cal?phoneLeafProgress(g,dx):clamp(dx/Math.max(84,years.clientWidth*.72))*.91;
 if(g.cal){
  const t=performance.now(),prev=g.lastMove??t,dt=t-prev;
  if(dt>=6)g.leafSpeed=(next-g.progress)/dt;
  g.lastMove=t;
 }
 g.progress=next;g.paint(next);
 if(!g.coda&&!g.paperGrain&&g.progress>=.085){g.paperGrain=true;hbdSound.paperTurn(g.delta,145,'lift');}
}
// Commit the same gesture whether the next illustration is decoded or still loading.
function calendarRelease(g,e){
 return phoneLeafIntent(g,e);
}
async function endDrag(e,cancel=false){
 const g=drag;if(!g||g.id!==e.pointerId)return;drag=null;
 const direction=g.cal&&!cancel?calendarRelease(g,e):0;
 const forward=direction===1&&(!g.paint||g.delta===1);
 if(g.onCue&&(cancel||Math.hypot(g.x-e.clientX,g.y-e.clientY)>12))blockControlClick=yrNext;
 if(forward)settleCalendarCue();
 if(g.paint){
  const advance=!cancel&&(g.cal?calendarRelease(g,e)===g.delta:g.progress>.23);
  if(g.coda){
   if(advance){launchDomino(g,e.isTrusted);return;}
   await podium.retract();turnNav.removeAttribute('data-calendar-cue-drag');finishTurn(g.old,g.token);return;
  }
  const duration=g.cal?(advance?Math.max(205,510*(1-g.progress)):Math.max(155,235*Math.sqrt(g.progress))):(advance?Math.max(130,turnMs*(1-g.progress)):180);
  if(!cancel)hbdSound.paperTurn(advance?g.delta:-g.delta,duration,advance?'release':'return');
  if(g.cal){
   const remaining=(advance?1:0)-g.progress;
   const slope=Math.abs(remaining)>.05&&performance.now()-g.lastMove<80?(g.leafSpeed||0)*duration/remaining:0;
   await animateCalendar(g.paint,g.progress,advance?1:0,duration,g.token,null,slope);
  }else await animateLeaf(g.paint,g.progress,advance?1:0,duration,g.token);
  finishTurn(advance?g.target:g.old,g.token);
 }else if(!cancel){
  const dx=g.x-e.clientX,dy=Math.abs(g.y-e.clientY);
  // Reduced motion (or a coalesced release) still requires the full directional threshold.
  const deliberateFinal=g.finalReady&&nowYear===2026&&(g.cal?calendarRelease(g,e)===1:
   dx>Math.max(84,years.clientWidth*.72)*.23/.91&&dx>dy*1.2);
  if(deliberateFinal){launchDomino(null,e.isTrusted);return;}
  if(g.cal){const delta=calendarRelease(g,e);if(delta)turnYear(delta);}
  else if(g.mobile){if(Math.abs(dx)>32&&Math.abs(dx)>dy*1.2)turnYear(dx>0?1:-1);}
  else if(Math.abs(dx)<9&&dy<13)turnYear(g.delta,g.corner);
 }
 turnNav.removeAttribute('data-calendar-cue-drag');
 if(flushPhoneLayout())updateBook();
}
for(const node of [postcard,yrNext]){
 node.addEventListener('pointerdown',beginLeafDrag);
 node.addEventListener('pointermove',moveLeafDrag);
 node.addEventListener('pointerup',e=>endDrag(e));
 node.addEventListener('pointercancel',e=>endDrag(e,true));
 node.addEventListener('lostpointercapture',e=>endDrag(e,true));
}
let viewPending=false,viewToken=0;
const runPaper=(node,frames,duration,easing)=>reduced||!node.animate?null:node.animate(frames,{duration,easing,fill:'both'});
const restingPaper='translate(-50%,-50%)';
const shutBook='rotateY(177deg)',flatBook='rotateY(0deg)';
const driftCurve='cubic-bezier(.52,.06,.43,1)', hingeCurve='cubic-bezier(.42,.06,.19,1)';
const letterLabel=()=>isCalendar()?upSwipeCopy.open:'繼續';
const liftedPaper='translate(-50%,calc(-50% - 25px))';
let portraitInk=null,creaseRun=null,autoOpening=null;
const fitPaper=(ink,w,h)=>Math.min(w/ink.width,h/ink.height);
function capturePortraitInk(){
 if(!phoneView.matches||bookMode||!cardReady||!postcard.hasAttribute('data-letter-full'))return;
 const r=postcard.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const nodes=[...postcard.querySelector('.postcard-copy').children].map(el=>{
  const b=el.getBoundingClientRect(),c=getComputedStyle(el),node=el.cloneNode(true);
  // Snapshot resolved typography before media queries change. Preserve line breaks, never stretch ink.
  node.removeAttribute('class');Object.assign(node.style,{left:(b.left-r.left)+'px',top:(b.top-r.top)+'px',width:b.width+'px',fontFamily:c.fontFamily,fontSize:c.fontSize,fontWeight:c.fontWeight,lineHeight:c.lineHeight,letterSpacing:c.letterSpacing,whiteSpace:c.whiteSpace,color:c.color,textAlign:c.textAlign});
  if(el===letterRecipient){
   // A printed name moves together with the rest of the same sheet.
   // Preserve the foil fill and the text bounds through the paper bridge.
   Object.assign(node.style,{backgroundImage:c.backgroundImage,backgroundClip:c.backgroundClip,color:c.color,paddingBlock:c.paddingBlock,boxSizing:'border-box'});
   node.style.setProperty('-webkit-background-clip',c.backgroundClip);
  }
  return node;
 });
 portraitInk={width:r.width,height:r.height,nodes};
}
const inkObserver=new ResizeObserver(capturePortraitInk);inkObserver.observe(postcard);
postcard.addEventListener('transitionend',capturePortraitInk);
function printFace(host,ink,w,h){
 const art=document.createElement('div');art.className='crease-print';
 Object.assign(art.style,{width:ink.width+'px',height:ink.height+'px'});
 for(const node of ink.nodes)art.append(node.cloneNode(true));
 host.append(art);
 return (x,y,k)=>{art.style.transform='translate('+x+'px,'+y+'px) scale('+k+')';};
}
const testCreaseFrame=enter.get('wind-test')==='1'?enter.get('crease-frame'):null;
const holdCreaseFrame=()=>new Promise(resolve=>setTimeout(resolve,3300));
function clearCrease(c){
 if(!c)return;
 c.anims.forEach(a=>a.cancel());c.sheet.remove();delete room.dataset.creaseMotion;
 bookCover.replaceChildren();bookCover.removeAttribute('data-letter-face');
 if(creaseRun===c)creaseRun=null;
}
function restoreLetter(c){
 if(creaseRun!==c)return;
 viewToken++;autoOpening=null;clearCrease(c);delete postcard.dataset.hinged;
 postcard.dataset.view='portrait';bookMode=false;postcard.setAttribute('data-letter-full','');
 viewPending=false;postcardControl.disabled=false;
 paintLetterLabel();postcardControl.setAttribute('aria-pressed','false');updateBook();capturePortraitInk();
}
function startCrease(){
 const ink=portraitInk;
 const rr=room.getBoundingClientRect(),k=fitPaper(ink,rr.width*.94,rr.height*.92);
 const from={x:(rr.width-ink.width*k)/2,y:(rr.height-ink.height*k)/2,w:ink.width*k,h:ink.height*k,k};
 const sheet=document.createElement('div');sheet.className='paper-bridge';sheet.setAttribute('aria-hidden','true');
 Object.assign(sheet.style,{left:from.x+'px',top:from.y+'px',width:from.w+'px',height:from.h+'px'});room.append(sheet);
 const paint=printFace(sheet,ink,from.w,from.h);paint(0,0,k);
 room.dataset.creaseMotion='refit';
 return {sheet,ink,from,anims:[],paint};
}
async function unfoldCrease(c,live){
 postcard.removeAttribute('data-letter-full');postcard.dataset.hinged='true';postcard.dataset.view='landscape';
 nowYear=Number.isInteger(nowYear)?nowYear:birthYear;bookMode=true;updateBook();turnNav.hidden=true;
 const roomRect=room.getBoundingClientRect(),r=years.getBoundingClientRect();
 const x=r.left-roomRect.left,y=r.top-roomRect.top,w=r.width,h=r.height,k=fitPaper(c.ink,w,h),dx=(w-c.ink.width*k)/2,dy=(h-c.ink.height*k)/2;
 if(!w||!h){restoreLetter(c);return false;}
 const frame=(x,y,w,h)=>({left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 const a=runPaper(c.sheet,[frame(c.from.x,c.from.y,c.from.w,c.from.h),frame(x,y,w,h)],470,hingeCurve);
 const art=c.sheet.querySelector('.crease-print');
 const inkMotion=runPaper(art,[{transform:'translate(0px,0px) scale('+c.from.k+')'},{transform:'translate('+dx+'px,'+dy+'px) scale('+k+')'}],470,hingeCurve);
 if(a)c.anims.push(a);if(inkMotion)c.anims.push(inkMotion);
 c.sheet.style.setProperty('--crease-shadow','.68');
 await a?.finished.catch(()=>{});
 if(!live())return false;
 // The same ink and paper now sit on the real hinge, at the same bounds.
 bookCover.setAttribute('data-letter-face','');printFace(bookCover,c.ink,w,h)(dx,dy,k);
 const open=runPaper(bookHinge,[{transform:'rotateY(180deg)'},{transform:'rotateY(84deg)',offset:.55},{transform:flatBook}],780,hingeCurve);
 if(testCreaseFrame==='fold'&&open){open.pause();open.currentTime=440;}
 if(open)c.anims.push(open);
 room.dataset.creaseMotion='hinge';c.sheet.remove();
 if(testCreaseFrame==='fold'&&open){await holdCreaseFrame();if(!live())return false;open.play();}
 await open?.finished.catch(()=>{});
 if(!live())return false;
 delete postcard.dataset.hinged;clearCrease(c);return true;
}
async function setPostcardView(v,{automatic=false}={}){
 if(!cardReady||viewPending||(v&&letterSettling))return;
 if(v&&(!Number.isInteger(birthYear)||birthYear<1901||birthYear>2026)){paintLetterLabel('尚未填寫出生年份');return;}
 if(v===bookMode){
  postcard.dataset.view=v?'landscape':'portrait';
  if(!v&&phoneView.matches){postcard.setAttribute('data-letter-full','');finale.classList.add('envelope-away');}
  updateBook();
  paintLetterLabel(v?'回到信條':letterLabel());return;
 }
 viewPending=true;postcardControl.disabled=true;syncLetterCue();syncWind();
 if(!v)stopBookWind();
 const ticket=++viewToken, live=()=>ticket===viewToken&&cardReady;
 autoOpening=v&&automatic?ticket:null;
 if(isCalendar()){
  if(v){
   if(!(await readyPrint(Number.isInteger(nowYear)?nowYear:birthYear))){if(live()){viewPending=false;postcardControl.disabled=false;paintLetterLabel('插畫未載入，點此重試');}return;}
   if(!live())return;
   hbdSound.hit('unfold');capturePortraitInk();const rect=postcard.getBoundingClientRect(),snapshot=portraitInk;
    const sweep=stageCalendarPaper(snapshot?{left:rect.left,top:rect.top,width:rect.width,height:rect.height,nodes:snapshot.nodes,backgroundColor:getComputedStyle(postcard).backgroundColor}:null);
   postcard.removeAttribute('data-letter-full');postcard.removeAttribute('data-pocket-retreat');finale.classList.add('envelope-away');
   postcard.dataset.view='landscape';nowYear=Number.isInteger(nowYear)?nowYear:birthYear;bookMode=true;
   updateBook();turnNav.hidden=true;
   if(sweep){
     postcardControl.style.visibility='hidden';
     try{await sweep(postcard.getBoundingClientRect());}finally{postcardControl.style.removeProperty('visibility');}
    }
  }else{
   bookToken++;turning=false;activeTarget=null;queuedTurns=[];drag=null;resetLeaf();
   postcard.dataset.view='portrait';postcard.setAttribute('data-letter-full','');bookMode=false;
  }
  if(!live())return;
  viewPending=false;postcardControl.disabled=false;paintLetterLabel(v?'回到信條':letterLabel());
  postcardControl.setAttribute('aria-pressed',String(v));updateBook();capturePortraitInk();return;
 }
 if(v){
  const crease=phoneView.matches&&landscapeView.matches&&portraitInk&&!reduced&&postcard.hasAttribute('data-letter-full')?startCrease():null;
  if(crease){crease.automatic=automatic;creaseRun=crease;}
  const pause=automatic&&enter.get('wind-test')==='1'&&enter.get('crease-delay')==='1';
  if(pause)await new Promise(resolve=>setTimeout(resolve,1600));
  if(crease&&testCreaseFrame==='read')await holdCreaseFrame();
  if(!live())return;
  const ok=await readyPrint(birthYear);
  if(!live())return;
  if(!crease)autoOpening=null;
  if(!ok){if(crease)restoreLetter(crease);viewPending=false;postcardControl.disabled=false;paintLetterLabel('插畫未載入，點此重試');syncLetterCue();syncWind();return;}
  hbdSound.hit('unfold');
  if(crease){
   if(!(await unfoldCrease(crease,live)))return;
  }else{
  const phoneFold=phoneView.matches&&postcard.hasAttribute('data-letter-full');
  let source=postcard.getBoundingClientRect();
  finale.classList.add('envelope-away');
  const lift=phoneFold?null:runPaper(postcard,[{transform:restingPaper},{transform:liftedPaper}],260,driftCurve);
  if(lift){await lift.finished.catch(()=>{});source=postcard.getBoundingClientRect();}
  if(!live()){lift?.cancel();return;}
  postcard.removeAttribute('data-letter-full');postcard.toggleAttribute('data-phone-unfold',phoneFold);
  if(!narrowBook.matches)postcard.dataset.hinged='true';
  postcard.dataset.view='landscape';nowYear=Number.isInteger(nowYear)?nowYear:birthYear;bookMode=true;
  lift?.cancel();updateBook();turnNav.hidden=true;
  const target=postcard.getBoundingClientRect();
  const derive=source.width>0&&target.width>0?runPaper(postcard,[
   {transform:'translate(calc(-50% + '+(source.x+source.width/2-target.x-target.width/2)+'px),calc(-50% + '+(source.y+source.height/2-target.y-target.height/2)+'px)) scale('+source.width/target.width+','+source.height/target.height+')'},
   {transform:restingPaper+' scale(1)'}
  ],phoneFold?760:610,hingeCurve):null;
  const open=narrowBook.matches?
   (derive?null:runPaper(postcard,[{transform:'translate(-50%,calc(-50% + 42px))',clipPath:'inset(0 0 100% 0)'},{transform:restingPaper,clipPath:'inset(0)'}],590,hingeCurve)):
   runPaper(bookHinge,[{transform:shutBook},{transform:'rotateY(70deg)',offset:.57},{transform:flatBook}],830,hingeCurve);
  if(derive)await derive.finished.catch(()=>{});derive?.cancel();
  if(open)await open.finished.catch(()=>{});
  if(!live()){open?.cancel();return;}
  delete postcard.dataset.hinged;postcard.removeAttribute('data-phone-unfold');open?.cancel();
  }
 }else{
  turning=false;queuedTurns=[];activeTarget=null;drag=null;years.querySelector('.portrait-leaf')?.remove();bookToken++;resetLeaf();paintPrint(nowYear);turnNav.hidden=true;
  if(!narrowBook.matches)postcard.dataset.hinged='true';
  const close=narrowBook.matches
   ?runPaper(postcard,[{transform:restingPaper,clipPath:'inset(0)'},{transform:'translate(-50%,calc(-50% + 42px))',clipPath:'inset(0 0 100% 0)'}],410,hingeCurve)
   :runPaper(bookHinge,[{transform:flatBook},{transform:shutBook}],530,hingeCurve);
  if(close)await close.finished.catch(()=>{});
  if(!live()){close?.cancel();return;}
  postcard.dataset.view='portrait';bookMode=false;delete postcard.dataset.hinged;updateBook();close?.cancel();
  if(phoneView.matches)postcard.setAttribute('data-letter-full','');
  const lower=phoneView.matches?null:runPaper(postcard,[{transform:liftedPaper},{transform:restingPaper}],310,driftCurve);
  if(!phoneView.matches)finale.classList.remove('envelope-away');
  if(lower)await lower.finished.catch(()=>{});
  lower?.cancel();if(!live())return;
 }
 autoOpening=null;viewPending=false;postcardControl.disabled=false;
 window.scrollTo({top:0,left:0,behavior:'instant'});
 paintLetterLabel(v?'回到信條':letterLabel());
 updateBook();postcardControl.setAttribute('aria-pressed',String(v));
}
postcardControl.addEventListener('click',()=>setPostcardView(postcard.dataset.view!=='landscape'));
let peelY=null;
postcard.addEventListener('pointerdown',e=>{
 if(!cardReady||viewPending||letterSettling||postcard.dataset.view!=='portrait'||!e.isPrimary||e.button!==0)return;
 peelY=e.clientY;
 if(isCalendar()){e.preventDefault();postcard.setPointerCapture(e.pointerId);}
});
postcard.addEventListener('pointerup',e=>{if(!viewPending&&peelY!==null&&peelY-e.clientY>32)setPostcardView(true);peelY=null;});
postcard.addEventListener('pointercancel',()=>{peelY=null;});
landscapeView.addEventListener('change',e=>{
 if(isCalendar()||!phoneView.matches)return;
 if(!e.matches&&creaseRun){restoreLetter(creaseRun);return;}
 if(!e.matches&&autoOpening===viewToken&&viewPending&&!bookMode){
  viewToken++;autoOpening=null;viewPending=false;postcardControl.disabled=false;paintLetterLabel();syncLetterCue();syncWind();return;
 }
 if(!e.matches&&bookMode)stopBookWind('橫過手機後可再開啟吹氣翻頁。');
 if(cardReady&&!bookMode&&!viewPending)paintLetterLabel();
 syncLetterCue();syncWind();
 if(cardReady&&autoOpenArmed&&e.matches&&!bookMode)void setPostcardView(true,{automatic:true});
});
const seal=finale.querySelector('.date-seal');
const recipient='demo';
// Keep the public sample separate from device and gift-link profiles.
const demoSealProfile={birthYear:previewBirthYear,birthDate:previewActiveBirthDate};
const recipientName=birthdayEnglishName;
birthYear=giftProfile?.birthYear??demoSealProfile.birthYear;
zodiacBirthDate=giftProfile?.birthDate||demoSealProfile.birthDate;
function sealDateLabel(year,dob){
 const parts=String(dob??'').match(/^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/);
 const yy=Number.isInteger(year)?String(year):parts?.[1];
 if(!yy||!/^\d{4}$/.test(yy))return '';
 if(parts?.[1]!==yy||!parts[2])return yy;
 const mm=parts[2], dd=parts[3];
 if(!dd)return yy+'-'+mm;
 const date=new Date(Date.UTC(Number(yy),Number(mm)-1,Number(dd)));
 return date.getUTCFullYear()===Number(yy)&&date.getUTCMonth()===Number(mm)-1&&date.getUTCDate()===Number(dd)?[yy,mm,dd].join('-'):yy;
}
const sealNameLine=seal.querySelector('[data-seal-part="name"]');
seal.querySelector('[data-seal-part="birth"] textPath').textContent=sealDateLabel(birthYear,zodiacBirthDate);
sealNameLine.querySelector('textPath').textContent=birthdayEnglishName;
seal.querySelector('[data-seal-part="age"]').textContent=Number.isInteger(birthYear)&&birthYear>=1901&&birthYear<=2026?String(giftProfile?.age??2026-birthYear):'';
let fittedSealName=null;
function fitEngravedSeal(){
 const name=sealNameLine.textContent;
 if(name===fittedSealName)return;
 sealNameLine.removeAttribute('textLength');
 const width=sealNameLine.getComputedTextLength();
 if(name&&!width)return;
 if(width>91){
  sealNameLine.setAttribute('textLength','91');
  sealNameLine.setAttribute('lengthAdjust','spacingAndGlyphs');
 }
 fittedSealName=name;
}
function positionLetter(p,metal,visibility=1){
 const {r,y}=worldPose(p);
 finale.style.setProperty('--seal-y',y+'px');
 finale.style.setProperty('--seal-size',r*2+'px');
 finale.style.setProperty('--stamp-reveal',String(visibility));
 finale.style.setProperty('--medal-metal',String(metal));
 finale.style.setProperty('--paper-reveal',String(smooth((metal-.16)/.84)));
}
let pocketGeometry=null, letterFoley=0;
const openPoseCache=new Map();
const sealEdgeProbe=document.createElement('i');
sealEdgeProbe.setAttribute('aria-hidden','true');
sealEdgeProbe.style.cssText='position:absolute;inset:auto 0 0;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px);';
finale.append(sealEdgeProbe);
let sealSafeBottom=0,sealRoomTop=0;
function measureSealBottom(){
 sealSafeBottom=parseFloat(getComputedStyle(sealEdgeProbe).paddingBottom)||0;
 sealRoomTop=finale.getBoundingClientRect().top;
}
window.visualViewport?.addEventListener('resize',measureSealBottom);
window.visualViewport?.addEventListener('scroll',measureSealBottom);
window.addEventListener('resize',measureSealBottom);
function writeOpenPose(el,key,value){
 if(openPoseCache.get(key)===value)return;
 openPoseCache.set(key,value);el.style.setProperty(key,value);
}
function openLetter(){
 pocketGeometry=null;
 if(stage!=='closed-letter')return;
 openPoseCache.clear();measureSealBottom();
 idlePrint(birthYear);if(birthYear)idlePrint(birthYear+1);
 autoOpenArmed=!isCalendar()&&phoneView.matches&&!landscapeView.matches;
 letterFoley=0;sealOpenedAt=performance.now();finale.dataset.open='true';seal.setAttribute('aria-expanded','true');
 setStage('open-letter');replay.focus({preventScroll:true});
}
seal.addEventListener('click',openLetter);
envelopeTapCue.addEventListener('click',openLetter);
let envelopeGrip=null;
const envelopeSurface=finale.querySelector('.letter-envelope');
envelopeSurface.addEventListener('click',()=>{if(isCalendar())openLetter();});
function clearEnvelopeGrip(){envelopeGrip=null;}
room.addEventListener('pointerdown',event=>{
 if(!isCalendar()||stage!=='closed-letter'||!event.isPrimary||event.pointerType!=='touch'||
    !event.target.closest?.('.letter-envelope,.date-seal'))return;
 envelopeGrip={id:event.pointerId,x:event.clientX,y:event.clientY};
 (event.target.closest('.date-seal')||envelopeSurface).setPointerCapture(event.pointerId);
});
room.addEventListener('pointerup',event=>{
 const grip=envelopeGrip;if(!grip||event.pointerId!==grip.id)return;clearEnvelopeGrip();
 const dy=grip.y-event.clientY,dx=Math.abs(grip.x-event.clientX);
 if(dy>=32&&dy>1.25*dx){event.preventDefault();openLetter();}
});
room.addEventListener('pointercancel',clearEnvelopeGrip);
room.addEventListener('lostpointercapture',clearEnvelopeGrip);
// Fold, seal and light share the same envelope geometry.
function trackEnvelopeRetreat(){
 if(!postcard.hasAttribute('data-pocket-retreat'))return;
 if(landscapeView.matches||bookMode){postcard.removeAttribute('data-pocket-retreat');return;}
 const paper=postcard.getBoundingClientRect(),pocket=frontPocket.getBoundingClientRect();
 const mask=Math.min(paper.height,Math.max(0,paper.bottom-pocket.bottom));
 postcard.style.setProperty('--retreat-mask',mask+'px');
 if(mask<.5&&pocket.top>=paper.bottom)postcard.removeAttribute('data-pocket-retreat');
}
function drawEnvelopeOpening(t){
 if(room.dataset.landing==='letter-ready'){trackEnvelopeRetreat();return;}
 const age=Math.max(0,(t-sealOpenedAt)/1000), at=reduced?2.92:age;
 const sealR=worldPose(1).r, peel=smooth((at-.055)/.30);
 const mobileSeal=isCalendar(), clear=smooth((at-.17)/(mobileSeal?1.07:.73));
 const crack=smooth((at-.38)/.29), unfold=smooth((at-.58)/.83);
 // The seal and letter move in opposite directions. On mobile, hit the
 // bottom edge first, leaving room for the full round seal and home indicator.
 const envelopeWidth=Math.min(w*.79,490), middle=worldPose(1).y;
 const visual=window.visualViewport;
 const visible=visual?Math.min(h,visual.height+visual.offsetTop-sealRoomTop):h;
 const sealDrop=Math.max(0,mobileSeal?visible-sealSafeBottom-4-sealR-middle:
  Math.min(envelopeWidth*.235,h*.91-middle-sealR));
 if(at>=.57&&letterFoley===0){hbdSound.hit('page');letterFoley=1;}
 if(at>=.73&&letterFoley===1){if(!reduced)hbdSound.hit('extract');letterFoley=2;}
 writeOpenPose(finale,'--paper-turn',(8.5*crack+163.5*unfold)+'deg');
 writeOpenPose(finale,'--seal-lift',(sealR*.13*peel+(sealDrop-sealR*.13)*clear)+'px');
 writeOpenPose(finale,'--seal-shift','0px');
 writeOpenPose(finale,'--seal-tilt',(-9*peel-7*clear)+'deg');
 writeOpenPose(finale,'--seal-roll',(-3*peel+10*clear)+'deg');
 writeOpenPose(finale,'--seal-embers',String(1-smooth((at-(mobileSeal?1.35:.94))/(mobileSeal?.32:.34))));
 writeOpenPose(finale,'--seam-beam',String(crack*(1-smooth((at-.78)/.63))));
 writeOpenPose(finale,'--lining-glow',String(smooth((at-.53)/1.05)));
 writeOpenPose(finale,'--opening-aperture',(smooth((at-.48)/1.02)*100)+'%');
 if(at>=.73){
   postcard.hidden=false;
   const pull=smooth((at-.73)/1.11);
   if(!pocketGeometry){
    const rr=room.getBoundingClientRect(),paper=postcard.getBoundingClientRect(),lip=finale.querySelector('.foreground-pocket')?.getBoundingClientRect();
    const previous=parseFloat(postcard.style.getPropertyValue('--letter-pull'))||0;
    pocketGeometry={ch:paper.height,cardTop:paper.top-rr.top-previous,pocketBottom:lip?.height?lip.bottom-rr.top:h*.60,pocketTop:lip?.height?lip.top-rr.top:h*.35};
   }
   const {ch,cardTop,pocketBottom,pocketTop}=pocketGeometry;
   const drift=(1-pull)*Math.max(ch*.72,h*.46-cardTop);
   writeOpenPose(postcard,'--letter-reveal',String(pull));
   writeOpenPose(postcard,'--letter-pull',drift+'px');
   writeOpenPose(postcard,'--letter-mask',Math.max(0,cardTop+drift+ch-pocketBottom)+'px');
   writeOpenPose(postcard,'--letter-mask-top',Math.min(ch,Math.max(0,pocketTop-cardTop-drift))*(1-pull)+'px');
 }
 if(at>=2.01){
  cardReady=true;
  letterSettling=phoneView.matches&&!reduced;
  postcardControl.hidden=letterSettling;
  if(phoneView.matches&&!landscapeView.matches&&!reduced)postcard.setAttribute('data-pocket-retreat','');
  setPostcardView(false);trackEnvelopeRetreat();
  room.dataset.landing='letter-ready';
  const ticket=++letterSettleToken;
  const revealTurn=()=>{
   if(ticket!==letterSettleToken||stage!=='open-letter'||!cardReady)return;
   letterSettling=false;postcardControl.hidden=false;
   if(flushPhoneLayout())updateBook();
   syncLetterCue();capturePortraitInk();
   if(autoOpenArmed&&landscapeView.matches)void setPostcardView(true,{automatic:true});
  };
  if(!letterSettling){revealTurn();return;}
  void postcard.offsetWidth;
  const shape=(postcard.getAnimations?.()??[]).filter(a=>['width','height','top'].includes(a.transitionProperty));
  if(!shape.length){revealTurn();return;}
  void Promise.allSettled(shape.map(a=>a.finished)).then(revealTurn);
 }
}
room.addEventListener('pointermove',e=>{
 if(reduced||stage!=='open-letter'||room.dataset.landing!=='depth-revealed')return;
 const b=room.getBoundingClientRect(), dx=clamp((e.clientX-b.left)/b.width)-.5,dy=clamp((e.clientY-b.top)/b.height)-.5;
 finale.style.setProperty('--look-x',(dx*11)+'deg');finale.style.setProperty('--look-y',(-dy*8)+'deg');
});
room.addEventListener('pointerleave',()=>{finale.style.removeProperty('--look-x');finale.style.removeProperty('--look-y');});
function resize(){capturePortraitInk();pocketGeometry=null;const r=room.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);const title=room.querySelector('.pen-mirror #title-text')?.getBoundingClientRect();bridgeLanding=title?.width>0&&title?.height>0?{x:title.left-r.left+title.width*.5,y:title.top-r.top+title.height*.5,w:title.width,h:title.height}:null;scale=Math.min(w<630?1.4:1.65,devicePixelRatio||1,Math.sqrt(1850000/(w*h)));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0);camera.aspect=w/h;camera.updateProjectionMatrix();if(stage==='dust')fractureSeeds=sampleCrackOrigins();if(stage==='closed-letter'||stage==='open-letter')positionLetter(1,1);}
resize();addEventListener('resize',resize);
// Input follows wall time; rendering and flight still use bounded dt.
const SNOW_HOLD_MS=3250;
let snowHoldAt=null,snowHoldBase=0;
let snowReleaseAt=null,moonFirstFrameAt=null,moonEntryCharge=0;
let fxHiddenAt=document.hidden?performance.now():null,fxHiddenTotal=0;
function syncFXVisibility(now=performance.now()){
 if(document.hidden){fxHiddenAt??=now;return;}
 if(fxHiddenAt!==null){fxHiddenTotal+=Math.max(0,now-fxHiddenAt);fxHiddenAt=null;}
}
const fxTime=t=>(fxHiddenAt===null?t:Math.min(t,fxHiddenAt))-fxHiddenTotal;
const snowOutAt=t=>Math.max(0,fxTime(t)-snowReleaseAt)*.001;
function startSnowHold(t=performance.now()){snowHoldAt=t;snowHoldBase=charge;}
function snowChargeAt(t){return Math.min(1,snowHoldBase+Math.max(0,t-snowHoldAt)/SNOW_HOLD_MS);}
function sampleSnowHold(t){if(snowHoldAt===null||document.hidden)return;charge=Math.max(charge,snowChargeAt(t));if(charge>=1)armed=true;}
function setStage(s){if(s===stage)return;stage=s;room.dataset.journey=s;snowHoldAt=null;if(s==='moon'){moonFirstFrameAt=null;moonEntryCharge=charge;}if(s==='snow'&&touch&&!document.hidden)startSnowHold();if(s==='seal'||s==='snow')control.setAttribute('aria-label',s==='seal'?(matchMedia('(hover:hover) and (pointer:fine)').matches?'按住中央鏡面三秒':'長按開啟，按住三秒'):'長按蓄力，蓄滿後鬆手');if(s==='snow'||s==='moon')prepareWhiteout();
 if(s!=='snow')hbdSound.stopWind();
 const fx={dust:'fracture',moon:'moon','closed-letter':'metal','open-letter':'unseal'}[s];if(fx)hbdSound.hit(fx);
  const statusText={dust:'鏡面化作粉末',snow:'長按蓄力',moon:'', 'closed-letter':'輕觸開信封', 'open-letter':'',seal:'長按鏡面三秒',bridge:''}[s]||'';
  presentStatus(statusText,s==='seal'||s==='snow'?'press':s==='closed-letter'?'press':'');
  finale.hidden=!['moon','closed-letter','open-letter'].includes(s);seal.disabled=s!=='closed-letter';if(s==='closed-letter')fitEngravedSeal();if(s==='moon')positionLetter(0,0,0);if(s==='closed-letter')positionLetter(1,1);meter.hidden=s!=='seal'&&s!=='snow';if(s==='snow')meter.value=charge;replay.style.display=/letter$/.test(s)?'block':'none';
}
let letterBackdropDirty=true;
addEventListener('resize',()=>{letterBackdropDirty=true;});
function paintLetterBackdrop(){
 if(!letterBackdropDirty)return;
 drawWhiteout(0,0);colorSpace();letterBackdropDirty=false;
}
function colorSpace(){letterBackdropDirty=true;ctx.fillStyle='#080b14';ctx.fillRect(0,0,w,h);const g=ctx.createRadialGradient(w*.5,h*.44,0,w*.5,h*.44,Math.max(w,h)*.71);g.addColorStop(0,'#1b2439');g.addColorStop(.45,'#0b1321');g.addColorStop(1,'#070910');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
const mix=(a,b,t)=>a+(b-a)*t;
function drawSnow(dt,unfold=1,veil=1,drive=0){
 const centerX=w*.5,centerY=h*.45, thin=w<600, count=thin?99:snow.length;
 const speed=(1.7+8.5*boost+3.5*drive)*smooth(unfold);
 const branch=unfold<1, morph=smooth(unfold);
 for(let i=0;i<count;i++){
  const f=snow[i], dx=Math.cos(f.a),dy=Math.sin(f.a);
  f.z-=speed*dt*f.pace;if(f.z<.65)f.z+=33;
  point.set(dx*f.r,dy*f.r*.78,-f.z).project(camera);
  let x=centerX+point.x*w*.5,y=centerY-point.y*h*.5;
  let weight=clamp(1-f.z/33),radius=f.w*(.34+.98*weight);
  if(branch){
   const mx=Math.min(w*.91,1110),mh=Math.min(Math.max(h*(thin?.40:.48),190),510);
   const u=f.edge, bend=Math.sin(u*8.1)*mx*.025;
   const origin=crackOrigin(unfold,u),sx=origin?.[0]??(w*.5+mx*((i%3-1)*.105+.29*(u-.5))+bend);
   const sy=origin?.[1]??(h*.475+mh*((u-.5)*.72+(f.pace-1)*.08));
   x=mix(sx,x,morph);y=mix(sy,y,morph);radius=mix(.52+f.w*.42,radius,morph);
  }
  if(x<0||x>w||y<0||y>h)continue;
  ctx.globalAlpha=(.24+.57*weight)*veil*smooth(unfold*3.6);ctx.fillStyle=i%11?'#e6eefc':'#e7d6c6';
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
  if(!reduced&&weight>.53){const len=(2+13*boost+5*drive)*weight*morph;ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.6+radius*.19;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx*len,y+dy*len);ctx.stroke();}
 }
 ctx.globalAlpha=1;
}
function lunarHandoff(p){
 const clear=smooth((p-.035)/.43),trail=1-smooth((p-.08)/.86);
 return {clear,trail,material:smooth((p-.54)/.46),light:.49+.51*clear,veil:.82*(1-clear)};
}
function worldPose(p){
 const k=smooth(p);
 return {r:Math.min(w,h)*mix(.50,w<600?.087:.076,k),x:w*.5,y:mix(h*.43,h*.46,k)};
}
function render(t){
 const dt=Math.min(.055,(t-(last||t))/1000);last=t;
 if(document.hidden&&(stage==='snow'||stage==='moon')){syncFXVisibility(t);raf=requestAnimationFrame(render);return;}
 if(stage==='seal'){if(!startFracture(t)){prepareWhiteout();ctx.clearRect(0,0,w,h);raf=requestAnimationFrame(render);return;}}
 if(stage==='bridge'){if(!go){drawBirthdayBridge(ctx,w,h,bridgeFrom,inspect,bridgeLanding);if(embedded&&!arrivedSignal){arrivedSignal=true;window.parent.postMessage({type:'hbd-preview-ready'},location.origin);}raf=requestAnimationFrame(render);return;}if(!bridgeStart){hbdSound.hit('bridge');bridgeStart=t;}const q=clamp((t-bridgeStart)/(reduced?160:inspect?5200:carry?1480:2350));const p=bridgeFrom+(1-bridgeFrom)*q;
  drawBirthdayBridge(ctx,w,h,p,inspect,bridgeLanding);room.style.setProperty('--bridge-reveal',String(birthdayMirrorReveal(p)));if(inspect)caption.textContent=p<.56?'2025 · 光粒子飞来':'2026 · 光粒子凝成黑镜';if(q>=1){setStage('seal');if(inspect){caption.textContent='2026 · 黑镜';replay.style.display='block';}}raf=requestAnimationFrame(render);return;}
 let p=0;
 if(stage==='dust'){
  p=clamp((t-fractureTime-(reduced?0:280))/(reduced?540:1770));
  ctx.clearRect(0,0,w,h);ctx.globalAlpha=smooth(p);colorSpace();ctx.globalAlpha=1;
  if(whiteout){drawSnow(dt,p,1-smooth((p-.46)/.54));drawWhiteout(dt,smooth((p-.35)/.65));}else drawPortableWhiteout(dt,p);
  if(p>=1)setStage('snow');
 }
 else if(stage==='snow'){
  const crossing=releasing&&snowOutAt(t)>=.50/1.65;
  if(releasing)charge=Math.max(.50,1-snowOutAt(t)*1.65);
  else if(touch)sampleSnowHold(t);
  else charge=Math.max(0,charge-dt*1.05);
  meter.value=charge;
  hbdSound.wind(charge,touch||releasing);const line=releasing?'穿過雪流':armed?'鬆手穿過雪流':'長按蓄力';
  if(caption.textContent!==line)presentStatus(line,armed||releasing?'release':'press');
  colorSpace();
  if(whiteout)drawWhiteout(dt,1);
  else {
   const emerging=releasing?smooth((1-charge)/.50):0;
   drawPortableWhiteout(dt,1,1-.64*emerging);
  }
  if(crossing)setStage('moon');
 }
 else if(stage==='moon'){
  const clock=fxTime(t);moonFirstFrameAt??=clock;const moonElapsed=Math.max(0,clock-moonFirstFrameAt)*.001;charge=Math.max(0,moonEntryCharge-moonElapsed*1.65);p=clamp(moonElapsed/(reduced?.75:3.9));colorSpace();
  const moon=lunarHandoff(p);
  finale.style.setProperty('--moon-light',String(moon.light));
  finale.style.setProperty('--moon-veil',String(moon.veil));
  positionLetter(p,moon.material,moon.clear);
  if(whiteout)drawWhiteout(dt,moon.trail,true,p);
  else drawPortableWhiteout(dt,1,.36*moon.trail);
  if(p>=1)setStage('closed-letter');
 }
 else if(stage==='closed-letter'||stage==='open-letter'){paintLetterBackdrop();if(stage==='open-letter')drawEnvelopeOpening(t);}
 raf=requestAnimationFrame(render);
}
function startFracture(t){if(room.dataset.state!=='broken'||stage!=='seal')return false;fractureTime=t;setStage('dust');fractureSeeds=sampleCrackOrigins();return true;}
new MutationObserver(()=>startFracture(performance.now())).observe(room,{attributes:true,attributeFilter:['data-state']});
function pressureTimestamp(e){const now=performance.now(),t=e?.timeStamp;return Number.isFinite(t)&&t>0&&t<=now?t:now;}
function beginPressure(e){
 if(touch||releasing||document.hidden||!['seal','dust','snow'].includes(stage))return;
 touch=true;
 if(stage==='snow')startSnowHold(pressureTimestamp(e));
 if(stage==='seal')hbdSound.hit('seal');
}
function releasePressure(commit,e){
 if(!touch)return;
 const accepted=commit&&!document.hidden;
 // Pointerup may arrive after 3.25s but before the next canvas frame.
 if(stage==='snow'&&accepted&&snowHoldAt!==null){charge=snowChargeAt(pressureTimestamp(e));armed=charge>=1;}
 touch=false;snowHoldAt=null;
 if(stage!=='snow'||!armed||releasing)return;
 armed=false;
 if(accepted){snowReleaseAt=fxTime(pressureTimestamp(e));releasing=true;hbdSound.hit('wind-out');}
 else {charge=Math.min(charge,.94);whiteout?.cancelLaunch();}
}
control.addEventListener('pointerdown',e=>{if(e.button===0&&e.isPrimary)beginPressure(e);});
control.addEventListener('pointerup',e=>{if(e.isPrimary)releasePressure(true,e);});
for(const ev of ['pointercancel','lostpointercapture','blur'])control.addEventListener(ev,()=>releasePressure(false));
control.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)beginPressure(e);});
control.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')releasePressure(true,e);});
window.addEventListener('blur',()=>releasePressure(false));
window.addEventListener('pagehide',()=>releasePressure(false));
document.addEventListener('visibilitychange',()=>{syncFXVisibility();if(document.hidden)releasePressure(false);else if(stage==='snow'||stage==='moon')last=0;});
replay.addEventListener('click',()=>{turnNav.removeAttribute('data-calendar-cue-done');turnNav.removeAttribute('data-calendar-cue-drag');hbdSound.stop();podium.hide();delete room.dataset.dominoActive;postcard.removeAttribute('data-pocket-retreat');clearCrease(creaseRun);portraitInk=null;autoOpening=null;dominoShown=false;postcard.inert=false;turnNav.inert=false;windUI.inert=false;touch=false;snowHoldAt=snowReleaseAt=moonFirstFrameAt=null;boost=0;fractureTime=0;charge=0;armed=false;releasing=false;sealOpenedAt=0;cardReady=false;letterSettling=false;letterSettleToken++;stopBookWind();windUI.hidden=true;viewToken++;viewPending=false;postcardControl.disabled=false;bookMode=false;turning=false;nowYear=null;queuedTurns=[];activeTarget=null;drag=null;years.querySelector('.portrait-leaf')?.remove();renderLayout();bookToken++;turnNav.hidden=true;years.hidden=yearLeft.hidden=bookHinge.hidden=true;delete postcard.dataset.hinged;[...postcard.getAnimations(),...bookHinge.getAnimations()].forEach(a=>a.cancel());postcard.classList.remove('reading-years','paper-out');finale.classList.remove('envelope-away');resetLeaf();postcard.hidden=true;postcardControl.hidden=true;postcard.removeAttribute('data-letter-full');postcard.removeAttribute('data-phone-unfold');delete postcard.dataset.view;postcard.style.removeProperty('--letter-reveal');postcard.style.removeProperty('--letter-pull');postcard.style.removeProperty('--letter-mask');postcard.style.removeProperty('--letter-mask-top');finale.style.removeProperty('--envelope-exit');delete room.dataset.landing;delete finale.dataset.open;for(const key of ['--seal-lift','--seal-shift','--seal-tilt','--seal-roll','--seam-beam','--lining-glow','--opening-aperture','--box-show','--box-rise','--box-angle','--box-light','--look-x','--look-y'])finale.style.removeProperty(key);finale.style.removeProperty('--seal-embers');finale.style.removeProperty('--paper-turn');seal.setAttribute('aria-expanded','false');whiteout?.reset();Object.assign(portable,{d:0,t:40,wind:0,speed:70/3.6});whiteoutCanvas.style.opacity='0';if(inspect){bridgeStart=0;setStage('bridge');return;}if(jump==='letter'&&stage==='open-letter'){setStage('closed-letter');seal.focus({preventScroll:true});return;}setStage('seal');});
if(inspect)replay.textContent='重播跨年衔接';
bookMotionStyle.textContent+="\n.domino-finale{position:absolute;inset:0;overflow:hidden;z-index:29;isolation:isolate;color:#48382b;outline:none;background:#080b14}\n.domino-finale[hidden],.domino-finale [hidden]{display:none!important}\n.domino-finale canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}\n.domino-finale .domino-push{position:absolute;display:block;z-index:1;padding:0;margin:0;border:0;border-radius:5px;background:transparent;touch-action:none;cursor:grab;-webkit-tap-highlight-color:transparent}.domino-push:active{cursor:grabbing}.domino-push:focus-visible{outline:1px solid #62452e;outline-offset:4px}\n.domino-ink{position:absolute;left:0;top:0;overflow:hidden;transform-origin:0 0;pointer-events:none;border-radius:2px}\n.domino-finale footer{z-index:2;position:absolute;left:12px;right:12px;bottom:max(20px,env(safe-area-inset-bottom));text-align:center;font:13px/1.4 system-ui;pointer-events:none}\n.domino-finale footer > div,.domino-finale label{margin-top:7px}\n.domino-finale button,.domino-finale label{pointer-events:auto}\n.domino-finale button{border:1px solid #72543c70;border-radius:999px;padding:.65em 1em;margin:2px 4px;background:#f6eedeee;color:#48382b;cursor:pointer;font:inherit}\n .domino-finale:is([data-phase=turn],[data-phase=scrub],[data-phase=retract]) footer{visibility:hidden}\n.domino-finale:is([data-phase=scrub],[data-phase=retract]){pointer-events:none}\n";
bookMotionStyle.textContent+=`
.domino-finale[data-mobile-leaf]{background:transparent}
.postcard-letter[data-leaf-handoff]>:is(.book-hinge,.postcard-years,.cal-binding,.cal-punches){visibility:hidden}
.domino-finale>.domino-binding-bridge{position:absolute;z-index:1;height:0;pointer-events:none}
`;
const podium=createDominoFinale(room,hbdSound,()=>{
 dominoShown=false;postcard.inert=false;turnNav.inert=false;windUI.inert=false;
 delete room.dataset.dominoActive;
 updateBook();yrNext.focus({preventScroll:true});
});
if(['snow','moon','earth','letter'].includes(jump)){room.dataset.state='broken';setStage(jump==='earth'||jump==='letter'?'closed-letter':jump);}else if(jump!=='glass'){setStage('bridge');}else {room.dataset.journey='seal';presentStatus('長按鏡面三秒','press');}
raf=requestAnimationFrame(render);

// The rendered domino contact and its cue share one active, bounded timeline.
function makeDominoContactClock(contactMs,endMs,hit){
 const marks=contactMs.map(ms=>ms*.001),cap=.044;let last=null,elapsed=0,next=0,fastCue=false;
 return {
  start(now){elapsed=0;next=0;fastCue=false;last=now;},
  suspend(){last=null;},
  step(now,{fast=false,hidden=false}={}){
   if(hidden){last=null;return {time:elapsed,complete:false,count:next};}
   if(last!==null)elapsed+=Math.min(cap,Math.max(0,now-last)*.001);
   last=now;
   if(fast){if(!fastCue&&elapsed>=.085){fastCue=true;hit(0);}return {time:elapsed,complete:elapsed>=.26,count:0};}
   if(next<marks.length&&elapsed+1e-8>=marks[next]){const id=next++;if(id===0||id%3===0||id%11===10)hit(id);}
   return {time:elapsed,complete:next===marks.length&&elapsed>=endMs*.001,count:next};
  }
 };
}
function createBirthdayMosaic(g,getName,onReady,inputInset=()=>null){
const rm=matchMedia('(prefers-reduced-motion:reduce)'), H=.964,HH=Math.PI/2,T=.063,D=1.18,COLS=11,ROWS=9,SIDE=COLS-1+H,P=(SIDE-D)/(ROWS-1);
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const smoothChain=v=>{v=clamp(v);return v*v*(3-2*v);};
// Contact thresholds measured between the plank geometry and the next
// plank. Each turn is part of one alternating path, not a second trigger.
const SAME=.7786668573,INTO=.8954524632,CROSS=1.031675683;
const cycleLen=COLS*ROWS,starts=new Float64Array(cycleLen),angles=new Float64Array(cycleLen),delays=new Float64Array(cycleLen);
for(let k=0;k+1<cycleLen;k++){
 const j=Math.floor(k/COLS),n=k%COLS,into=j<ROWS-1&&n===COLS-2,cross=j<ROWS-1&&n===COLS-1;
 angles[k]=cross?CROSS:into?INTO:SAME;delays[k]=cross?99:into?72:49;starts[k+1]=starts[k]+delays[k];
}
const contacts=Array.from(starts.subarray(1)),end=starts[cycleLen-1]+228;
function chainAngle(k,ms,held=0){
 const t=ms-starts[k],a=k===0?held:0;if(t<=0)return a;
 if(k===cycleLen-1)return HH*smoothChain(t/228);
 const hit=angles[k],d=delays[k];
 if(t<=d)return a+(hit-a)*Math.pow(t/d,1.56);
 return hit+(HH-hit)*smoothChain((t-d-20)/155);
}
const mappedOrder=(i,j)=>j*COLS+(j%2?COLS-1-i:i);
function physicalTile(i,j,a){
 if(a>=HH)return (u,v,t)=>[i+u,j*P+v,-t];
 const d=j%2?-1:1,sa=Math.sin(a),ca=Math.cos(a),bump=Math.sin(2*a)**2,slip=.26*bump;
 const corner=j<ROWS-1&&(d>0?i===COLS-1:i===0);
 if(corner){
  const yBias=.06*(1-sa),reach=yBias+slip+D*sa;
  const give=a<=CROSS?0:Math.max(0,reach-P)+.00015*smoothChain((a-CROSS)/.022)*(1-smoothChain((a-CROSS)/(HH-CROSS)));
  return (u,v,t)=>[i+u+d*.11*bump,j*P+yBias+slip-give+v*sa+t*ca,v*ca-t*sa];
 }
 return (u,v,t)=>{const q=d>0?u:H-u;return [i+(d>0?0:H)+d*(q*sa+t*ca+slip),j*P+v,q*ca-t*sa];};
}
const inkOffset=(SIDE-(3*1.27+1.24))/2,quietLane=j=>j<2||j>=7;
let hit=[],names=[],texture,inkDirty=true;
const grain=document.createElement('canvas');grain.width=grain.height=110;const pg=grain.getContext('2d');let seed=1192;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<3100;i++){let x=rand()*110,y=rand()*110;pg.fillStyle=rand()<.50?'rgba(74,56,32,.056)':'rgba(255,255,255,.13)';pg.fillRect(x,y,.6+rand()*1.3,.45+rand()*.7);}
const ink=document.createElement('canvas'), ig=ink.getContext('2d'), density=Math.ceil(SIDE*75)/SIDE;
ink.width=ink.height=Math.ceil(SIDE*75);
const scheme=new Map([[0,'#e6cbb5'],[10,'#d1dccf'],[12,'#e1d9bf'],[20,'#e3c9b3'],[22,'#d6e0d3'],[32,'#e3d9c0'],[34,'#e9d1bc'],[42,'#d1dbca']]);
let previous,readyFont=false;
function setName(){
 const v=String(getName()??'').trim().replace(/\s+/g,' ');
 const parts=v.split(' ');names=v?[v]:[];
 if(v.length>16&&parts.length>1){let best=1;for(let i=1;i<parts.length;i++)if(Math.abs(parts.slice(0,i).join(' ').length-parts.slice(i).join(' ').length)<Math.abs(parts.slice(0,best).join(' ').length-parts.slice(best).join(' ').length))best=i; names=[parts.slice(0,best).join(' '),parts.slice(best).join(' ')];}
 inkDirty=true;
}
function repaintInk(){
 ig.clearRect(0,0,ink.width,ink.height);
 ig.textAlign='center';ig.textBaseline='middle';
 function line(text,y,size,max,color,family){
   ig.save();ig.font=family==='Great Vibes'?('400 '+size*density+'px "Great Vibes", Georgia, serif'):('500 '+size*density+'px "Playfair Display", Georgia, serif');
   ig.fillStyle=color;ig.translate(ink.width/2,y*density);
   const wid=ig.measureText(text).width;ig.scale(Math.min(1,max*density/Math.max(1,wid)),1);
   ig.fillText(text,0,0);ig.restore();
 }
 line('Happy Birthday',inkOffset+1.233,1.72,8.75,'#96534b','Great Vibes');
 for(let k=0;k<names.length;k++)line(names[k],inkOffset+(names.length===1?3.84:3.29+k*1.10),names.length===1?2.16:1.13,9.30,'#263f34','Playfair Display');
 inkDirty=false;
}
function poly(p,fill,stroke){g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=.56;g.stroke();}}
function paintTile(i,j,a,p){
 const model=physicalTile(i,j,a),pt=(u,v,t)=>p(...model(u,v,t));
 const A=pt(0,0,-T),B=pt(H,0,-T),C=pt(H,D,-T),D0=pt(0,D,-T);
 const a0=pt(0,0,0),b0=pt(H,0,0),c0=pt(H,D,0),d0=pt(0,D,0);
 poly([A,D0,d0,a0],'#b29d78');poly([B,C,c0,b0],'#e0cfa9');poly([D0,C,c0,d0],'#c4b18e');
 if(quietLane(j))poly([A,B,C,D0],(i+2*j)%3===0?'#eee3cf':'#f2e8d6','#c9b998');
 else{
  const grad=g.createLinearGradient(...A,...C),accent=scheme.get((j-2)*COLS+i);
  grad.addColorStop(0,'#fdf6e7');grad.addColorStop(.19,accent??(i%3===0?'#f5ebd6':'#f8edd8'));grad.addColorStop(1,accent??'#ebddc1');
  poly([A,B,C,D0],grad,'#c9b998');poly([A,B,C,D0],texture);
 }
 if(i===0&&j===0)hit=[A,B,C,D0,a0,b0,c0,d0];
 if(a<.28||quietLane(j))return;
 g.save();poly([A,B,C,D0]);g.clip();
 g.transform((B[0]-A[0])/H,(B[1]-A[1])/H,(D0[0]-A[0])/D,(D0[1]-A[1])/D,A[0],A[1]);
 g.globalAlpha=clamp((a-.28)/.27);
 g.drawImage(ink,-i,-j*P,SIDE,SIDE);g.restore();
}
if(document.fonts) Promise.allSettled([document.fonts.load('500 60px "Playfair Display"'),document.fonts.load('400 36px "Great Vibes"','Happy Birthday')]).then(()=>{readyFont=true;inkDirty=true;onReady()});
function plot(w,h,ms) {
 const k=clamp((ms-140)/(end-140)),cam=k*k*(3-2*k),portrait=w<=h,midY=h*(portrait?.53:.455);
 const firstScale=Math.max(.5,Math.min((w-35)/(SIDE+2.30),h*.067));
 // Grow only as the fallen pieces resolve into the square; the settled scale is fixed.
 const safeSide=Math.max(1,Math.min(w-24,2*(midY-14),2*(h-midY-(portrait?74:72))));
 const settledScale=Math.min(firstScale*(portrait?1.10:1.055),safeSide/SIDE);
 let S=firstScale+(settledScale-firstScale)*cam,ox=(w-SIDE*S)/2;
 const edge=inputInset(),skew=.17*(1-cam);
 if(edge!==null&&cam<1){
  // The standing first tile sits inside a browser-safe gutter. Interpolate the
  // seated perspective into the SAME enlarged, centered square when it lands.
  const rest=(w-SIDE*settledScale)/2,startLeft=Math.min(edge+12,w-75);
  const x0=startLeft+(rest-startLeft)*cam,x1=14+(rest-14)*cam;
  const rim=SIDE*.5*skew+(T+.25*D)*(1-cam);
  S=Math.min(S,Math.max(.5,(w-x0-x1)/(SIDE+2*rim)));
  ox=x0+rim*S;
 }
 const oy=midY-SIDE*S*.5;
 return {S,p:(x,y,z)=>[ox+x*S+(y-SIDE*.5)*S*skew-z*S*.22*(1-cam),oy+x*S*.055*(1-cam)+y*S*(.82+.18*cam)-z*S*(.81-.22*cam)]};
}
function first(w,h,a=0,ms=0) {
 const {p}=plot(w,h,ms),model=physicalTile(0,0,a),pt=(u,v,t)=>p(...model(u,v,t));
 const A=pt(0,0,-T),B=pt(H,0,-T),C=pt(H,D,-T),D0=pt(0,D,-T);
 return [A,B,C,D0];
}
function draw({w,h,ms=0,lean=0,running=false,settled=false,intro=1,substrate=true}){
 const name=getName();if(name!==previous){previous=name;setName();}if(inkDirty&&readyFont)repaintInk();
 if(!texture)texture=g.createPattern(grain,'repeat');
 const {S,p:fixed}=plot(w,h,settled?end:ms);
 if(intro===1&&substrate)paintGround(g,w,h);
 const shift=w*(1-intro)*.45;
 if(intro<1&&intro<=0)return;
 function angle(i,j){
  if(settled)return HH;
  if(!running)return i===0&&j===0?lean:0;
  return chainAngle(mappedOrder(i,j),ms,lean);
 }
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
  if(intro<1&&i===0&&j===0)continue;
  const a=angle(i,j),p=(x,y,z)=>{const q=fixed(x,y,z);return [q[0]+shift,q[1]]};
  const at=physicalTile(i,j,a)(H*.5,D*.53,0),[x,y]=p(at[0],at[1],0);g.save();g.translate(x,y);g.scale(1,.75);if(quietLane(j)){g.fillStyle='rgba(67,52,30,.061)';g.fillRect(-.35*S,-.17*S,.70*S,.34*S);g.restore();continue;}const sd=g.createRadialGradient(0,0,0,0,0,S*.86);sd.addColorStop(0,'rgba(67,52,30,.17)');sd.addColorStop(1,'rgba(67,52,30,0)');g.fillStyle=sd;g.fillRect(-S,-S,2*S,2*S);g.restore();
 }
 for(let j=0;j<ROWS;j++)for(let i=COLS-1;i>=0;i--){
  if(intro<1&&i===0&&j===0)continue;
  paintTile(i,j,angle(i,j),(x,y,z)=>{const q=fixed(x,y,z);return [q[0]+shift,q[1]]});
 }
 return hit;
}
function paintGround(context,w,h) {
 const bg=context.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#fbf5e7');bg.addColorStop(1,'#e9dcc4');
 context.fillStyle=bg;context.fillRect(0,0,w,h);
 context.fillStyle=context.createPattern(grain,'repeat');context.fillRect(0,0,w,h);
}
function bounds(w,h,dpr){
 const {S,p}=plot(w,h,end),mid=p(SIDE*.5,SIDE*.5,0);
 const n=Math.min(g.canvas.width,g.canvas.height,Math.max(1,Math.ceil(SIDE*S*dpr+1)));
 const x=clamp(Math.round(mid[0]*dpr-n/2),0,g.canvas.width-n),y=clamp(Math.round(mid[1]*dpr-n/2),0,g.canvas.height-n);
 return {x:x/dpr,y:y/dpr,w:n/dpr,h:n/dpr};
}
function snapshot(w,h,dpr){
 const canvas=()=>Object.assign(document.createElement('canvas'),{width:g.canvas.width,height:g.canvas.height});
 const exact=canvas(),ground=canvas(),plane=canvas(),previousG=g,previousTexture=texture;
 exact.getContext('2d').drawImage(g.canvas,0,0);
 const bg=ground.getContext('2d');bg.setTransform(dpr,0,0,dpr,0,0);paintGround(bg,w,h);
 g=plane.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);texture=null;
 try{draw({w,h,settled:true,substrate:false});}finally{g=previousG;texture=previousTexture;}
 const box=bounds(w,h,dpr),n=Math.round(box.w*dpr);
 const ink=document.createElement('canvas');ink.width=ink.height=n;
 ink.getContext('2d').drawImage(plane,Math.round(box.x*dpr),Math.round(box.y*dpr),n,n,0,0,n,n);
 const {p:project}=plot(w,h,end),[gx,gy]=project(0,0,T),[nx,ny]=project(1,P,T),[fx,fy]=project(H,D,T);
 const liftGrid={u:(gx-box.x)/box.w,v:1-(gy-box.y)/box.h,du:(nx-gx)/box.w,dv:(ny-gy)/box.h,wu:(fx-gx)/(nx-gx),wv:(fy-gy)/(ny-gy)};
 const liftFaces=[];
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
  const near=(3.42/SIDE)*Math.hypot(Math.max(0,Math.abs(i+H/2-SIDE/2)-H/2),Math.max(0,Math.abs(j*P+D/2-SIDE/2)-D/2));
  if(near>.744*1.115+1e-8)continue;
  const [x0,y0]=project(i,j*P,T),[x1,y1]=project(i+H,j*P+D,T);
  liftFaces.push({i,j,near,u0:(x0-box.x)/box.w,v0:1-(y1-box.y)/box.h,u1:(x1-box.x)/box.w,v1:1-(y0-box.y)/box.h});
 }
 return {exact,ground,ink,w,h,box,liftFaces,liftGrid};
}
return {first,draw,snapshot,bounds,end,contacts,leadAngle:(ms,a)=>chainAngle(0,ms,a)};
}
function createDominoFinale(host,hbdSound,onExit){
 const layer=document.createElement('section');layer.className='domino-finale';layer.lang='zh-Hant';layer.hidden=true;layer.tabIndex=-1;layer.setAttribute('aria-label','生日頁 · 下一幕');
 layer.innerHTML='<canvas aria-hidden="true"></canvas><div class="domino-rest-leaf domino-ink" aria-hidden="true" hidden></div><div class="domino-ink domino-first-leaf" aria-hidden="true"></div><button class="domino-push" type="button" aria-label="向右推第一塊骨牌，也可以輕點" hidden></button><footer><p class="hint" aria-live="polite"></p><div><button id="action" type="button">推第一塊</button><button id="reset" type="button">回到年歲</button></div></footer>';
 host.append(layer);
 const byId=id=>layer.querySelector('#'+id), ink=layer.querySelector('.domino-first-leaf'),rest=layer.querySelector('.domino-rest-leaf'),pushSurface=layer.querySelector('.domino-push');
 byId('action').setAttribute('data-hbd-cue','');byId('action').setAttribute('aria-label','向右推第一塊骨牌，也可輕點');
 let pageFrom=null,leftPage=null,held=0,painted=0,tweenStart=null,retractDone=null,calendarSource=null,calendarSourceOpacity='';
 const bridgeBinding=document.createElement('div');bridgeBinding.className='cal-binding domino-binding-bridge';bridgeBinding.hidden=true;
 bridgeBinding.setAttribute('aria-hidden','true');ink.after(bridgeBinding);
 function snapshotLastPrint(source,clone){
  const original=source.querySelector('.zodiac-art img'),copy=clone.querySelector('.zodiac-art img');
  if(!original?.naturalWidth||!copy)return;
  // The original print is already decoded. Copy its pixels synchronously so
  // a second gesture never sees a blank illustration during the handoff.
  const r=original.getBoundingClientRect(),sf=Math.min(2,devicePixelRatio||1);
  if(!r.width||!r.height)return;
  const art=document.createElement('canvas');art.width=Math.ceil(r.width*sf);art.height=Math.ceil(r.height*sf);
  const scale=Math.min(art.width/original.naturalWidth,art.height/original.naturalHeight);
  const aw=original.naturalWidth*scale,ah=original.naturalHeight*scale;
  art.getContext('2d').drawImage(original,(art.width-aw)/2,(art.height-ah)/2,aw,ah);
  Object.assign(art.style,{inset:'var(--print-inset)',width:'calc(100% - 2 * var(--print-inset))',height:'calc(100% - 2 * var(--print-inset))'});
  copy.replaceWith(art);
 }
 function placeInk(q){
  const [p0,p1,p2,p3]=q, dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dx3=p0[0]-p1[0]+p2[0]-p3[0],dy3=p0[1]-p1[1]+p2[1]-p3[1],det=dx1*dy2-dx2*dy1;
  const area=q.reduce((s,p,i)=>s+p[0]*q[(i+1)%4][1]-p[1]*q[(i+1)%4][0],0);
  if(!pageFrom||area<18||Math.abs(det)<.001)return;
  const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det, W=pageFrom.w,H=pageFrom.h;
  if(1+g<.08||1+h<.08||1+g+h<.08)return;
  const a=p1[0]-p0[0]+g*p1[0],b=p3[0]-p0[0]+h*p3[0],d=p1[1]-p0[1]+g*p1[1],e=p3[1]-p0[1]+h*p3[1];
  ink.style.transform='matrix3d('+[a/W,d/W,0,g/W,b/H,e/H,0,h/H,0,0,1,0,p0[0],p0[1],0,1].join(',')+')';
  ink.style.visibility='visible';
 }

const canvas=layer.querySelector('canvas'), g=canvas.getContext('2d'), hint=layer.querySelector('.hint'), action=byId('action'), reset=byId('reset'), reduce=matchMedia('(prefers-reduced-motion: reduce)');let w,h,dpr,view='mobile',phase='page',start=0,drag=0,gesture=null,hit=null,frame=0,launch=0;
 const greetingName=birthdayEnglishName;
 const greetingLabel=greetingName?'Happy Birthday · '+greetingName:'Happy Birthday';
 const mosaicFontCSS=document.createElement('style');
 mosaicFontCSS.textContent='@font-face{font-family:"Playfair Display";font-weight:500;src:url(./playfair.woff2) format("woff2")}@font-face{font-family:"Great Vibes";font-weight:400;src:url(./great-vibes.woff2) format("woff2")}';
 document.head.append(mosaicFontCSS);
 const safeProbe=document.createElement('span');safeProbe.setAttribute('aria-hidden','true');
 safeProbe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px);padding-bottom:env(safe-area-inset-bottom,0px);';
 layer.append(safeProbe);
 let browserInset=48, desktopBackBottom=20;
 const mosaic=createBirthdayMosaic(g,()=>greetingName,()=>{if(!layer.hidden)request()},()=>view==='mobile'?browserInset:null);
 const impactClock=makeDominoContactClock(mosaic.contacts,mosaic.end,id=>hbdSound.hit('tile',id%11===10?2:id%7));
 function positionHit(){
  const size=view==='mobile'?48:44,safe=view==='mobile'?browserInset:0;
  const x=clamp(Math.min(...hit.map(p=>p[0]))-12,safe,w-size),y=clamp(Math.min(...hit.map(p=>p[1]))-(view==='mobile'?32:12),0,h-size);
  const right=clamp(Math.max(...hit.map(p=>p[0]))+12,x+size,w),bottom=clamp(Math.max(...hit.map(p=>p[1]))+12,y+size,h);
  Object.assign(pushSurface.style,{left:x+'px',top:y+'px',width:(right-x)+'px',height:(bottom-y)+'px'});
 }
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,x)=>a+(b-a)*x,mix=(a,b,x)=>a.map((v,i)=>lerp(v,b[i],x)),sub=(a,b)=>a.map((x,i)=>x-b[i]),plus=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/Math.hypot(...a)),path=q=>{g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()},fill=(q,c)=>{path(q);g.fillStyle=c;g.fill()},pt=(q,u,v)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v),rect=(x,y,a,b)=>[[x,y],[x+a,y],[x+a,y+b],[x,y+b]];
const face=[{ids:[2,3,1,0],c:'#eadbc3',print:'front'},{ids:[7,6,4,5],c:'#e9d9bf',print:'back'},{ids:[6,2,0,4],c:'#b59b7c'},{ids:[3,7,5,1],c:'#c3aa8c'},{ids:[2,3,7,6],c:'#f4e7cc'},{ids:[0,1,5,4],c:'#9d836a'}];
function layout(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;w=r.width;h=r.height;const safeStyle=getComputedStyle(safeProbe);browserInset=Math.min(48+(parseFloat(safeStyle.paddingLeft)||0),Math.max(0,w-96));desktopBackBottom=Math.max(20,parseFloat(safeStyle.paddingBottom)||0);dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);request()}
function drawPushArrow(quad){
 if(!quad?.length)return;
 const top=Math.min(...quad.map(p=>p[1]));
 const left=Math.min(...quad.map(p=>p[0]));
 const cx=clamp(left+13,22,w-29),cy=clamp(top-21,16,h-26);
 g.save();g.translate(cx,cy);g.strokeStyle='#456352';g.lineWidth=1.45;g.lineCap='round';g.lineJoin='round';
 g.shadowColor='#fdf6e7';g.shadowBlur=2;
 g.stroke(sharedGestureArrow);g.restore();
}
function showPhase(p){phase=p;pushSurface.hidden=p!=='ready';layer.dataset.phase=p;layer.dataset.view=view;reset.hidden=p!=='ready'&&(p!=='done'||view==='mobile');action.hidden=p!=='ready';action.disabled=p!=='ready';setCueContent(action,'向右推第一塊','push');hint.hidden=p==='cascade'||p==='done';hint.classList.toggle('sr-only',p==='ready');
hint.textContent={page:view==='mobile'?upSwipeCopy.domino:'把右頁向左翻',turn:'保留原來的紙邊',ready:'沿箭頭向右推，也可輕點第一塊',cascade:'',done:''}[p]}
let pendingCascade=null;
function go(event){
 if(phase==='page'||phase==='scrub'){commit();request();return;}
 if(phase!=='ready'||pendingCascade)return;
 hbdSound.prepareEndingOutput(event?.isTrusted===true);
 const run=()=>{launch=drag*.30;drag=0;start=performance.now();impactClock.start(start);showPhase('cascade');request();};
 const settling=hbdSound.awaitEndingOutput();
 if(!settling){run();return;}
 const gate=pendingCascade={};action.setAttribute('aria-busy','true');
 // A resumed iPhone speaker can lag the gesture. Don't spend the first
 // collisions while the output route is still waking up.
 void settling.then(()=>{
  if(pendingCascade!==gate)return;
  pendingCascade=null;action.removeAttribute('aria-busy');
  if(phase==='ready'&&!layer.hidden&&!document.hidden)run();
 });
}
function replay(){hbdSound.stop();impactClock.suspend();launch=0;drag=0;gesture=null;hit=null;showPhase('page');request()}
const text=(s,x,y,size,color='#5e4839',font='Georgia',align='center')=>{g.fillStyle=color;g.font=size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)};
function print(q,kind,i){if(kind!=='front')return;const x=sub(q[1],q[0]),y=sub(q[3],q[0]),sz=Math.hypot(...x);g.save();path(q);g.clip();g.transform(x[0]/300,x[1]/300,y[0]/470,y[1]/470,q[0][0],q[0][1]);if(i===0){
 text('年 歲 冊',150,78,18,'#826c55','"HB2U Traditional Kai", "HB2U Traditional Kai Supplement", "Noto Serif TC", serif');text('2026',150,200,76);g.strokeStyle='#ae7458';g.lineWidth=1.7;g.beginPath();g.moveTo(121,267);g.lineTo(179,267);g.stroke();text('末 頁',150,306,19,'#826c55','"HB2U Traditional Kai", "HB2U Traditional Kai Supplement", "Noto Serif TC", serif');
 }else{g.strokeStyle='#9ca78f';g.lineWidth=1.6;for(let k=0;k<3;k++){g.beginPath();g.moveTo(32,316+k*7);g.bezierCurveTo(101,278+k*7,203,348+k*7,268,299+k*7);g.stroke()}}g.restore()}
const count=7, length=1.19, pitch=.91, gap=.085;
function camera(p,fin,shift){const phone=view==='mobile';const eye=mix(mix(phone?[4.8,-3.5,2.86]:[5.3,-4.5,3.4],phone?[4.8,-3.2,3.35]:[5.1,-4.6,4.6],p),phone?[-2.0,-2.8,8.9]:[1,-5,10],fin);
 const target=mix(mix([.06,0,.65],[1.55,0,.49],p),[2.97,0,.13],fin),z=unit(sub(target,eye)),x=unit(cross(z,[0,0,1])),y=cross(x,z),scale=Math.min(w*(phone?1.53:1.23),h*(phone?1.25:1.72))*(1+fin*.34), cx=w*.5,cy=h*.49;
 return q=>{const a=sub(q,eye),zv=dot(a,z);return [[cx+scale*dot(a,x)/zv+shift,cy-scale*dot(a,y)/zv],zv]}}
function tile(i,a,proj,thick=gap){const yaw=Math.atan2(.26*.62*Math.cos(i*.62),pitch),base=[i*pitch,.26*Math.sin(i*.62),0],D=[Math.cos(yaw),Math.sin(yaw),0],side=[-D[1],D[0],0],up=[0,0,1],L=plus(mul(D,Math.sin(a)),mul(up,Math.cos(a))),N=plus(mul(D,-Math.cos(a)),mul(up,Math.sin(a)));
 const vertices=[];for(const b of [0,1])for(const z of [0,1])for(const v of [-1,1])vertices.push(plus(plus(plus(base,mul(side,v*.37)),mul(L,z*length)),mul(N,b*thick)));
 const polys=face.map(f=>{const pr=f.ids.map(j=>proj(vertices[j]));return{...f,q:pr.map(a=>a[0]),z:pr.reduce((s,a)=>s+a[1],0)/4,i}});
 const sh=vertices.slice(0,4).map(p=>proj([p[0]+p[2]*.24,p[1]+p[2]*.32,0])[0]);return{polys,shadow:[sh[0],sh[1],sh[3],sh[2]]}}
const bindingPaths=[new Path2D(bindingOutline),new Path2D(bindingLight)];
function drawFixedBinding(x,y,pw,opacity){
 g.save();g.globalAlpha=opacity;
 for(const u of calendarBindingX){
  g.save();g.translate(x+pw*u,y);
  g.beginPath();g.ellipse(0,calendarBindingY,3,2.25,0,0,Math.PI*2);g.fillStyle='#725536cc';g.fill();
  g.lineCap='round';g.strokeStyle='#694e3b';g.lineWidth=2.45;g.stroke(bindingPaths[0]);
  g.strokeStyle='#ad8a57';g.lineWidth=1.05;g.stroke(bindingPaths[1]);
  g.restore();
 }
 g.restore();
}
function book(x,y,pw,ph,k){if(k>=.999)return;const phone=view==='mobile', offset=ease(k)*(phone? h*.90:-w*.92);g.save();g.translate(phone?0:offset,phone?offset:0);
 if(phone){
 for(let s=4;s>=0;s--){g.shadowColor=s===4?'#60432e36':'transparent';g.shadowBlur=15;fill(rect(x+s*1.7,y-3+s*2,pw,ph+6),'#d6c3a7');}g.shadowColor='transparent';
 const q=rect(x,y-12,pw,25);fill(q,'#a18161');for(let u of [.22,.78]){g.beginPath();g.ellipse(x+pw*u,y-4,5,8,0,0,7);g.strokeStyle='#77604d';g.lineWidth=1.5;g.stroke()}
 }else{const lf=rect(x-pw+1,y-2,pw+3,ph+5),base=rect(x-pw-5,y-1,pw*2+12,ph+9);g.shadowColor='#62432b32';g.shadowBlur=19;fill(base,'#a88a69');g.shadowColor='transparent';fill(rect(x+1,y-2,pw+3,ph+5),'#d5c2a7');fill(lf,'#f1e4ce');const spine=g.createLinearGradient(x-22,0,x+16,0);spine.addColorStop(0,'#67513a00');spine.addColorStop(.55,'#67513a45');spine.addColorStop(1,'#67513a00');fill(rect(x-22,y-2,38,ph+5),spine);text('年 歲 冊',x-pw*.52,y+ph*.29,Math.max(14,pw*.11),'#655242','"HB2U Traditional Kai", "HB2U Traditional Kai Supplement", "Noto Serif TC", serif');g.strokeStyle='#a66552';g.strokeRect(x-pw*.54-8,y+ph*.58,18,31)}
 g.restore()}
function angle(i,t){const s=t-i*.19;if(s<=0)return 0;const contact=Math.asin(clamp((pitch-gap*.8)/length));const q=s/.19;if(q<=1){const first=i===0?launch:0;return lerp(first,contact,q*q);}const tail=ease((s-.19)/.26);return lerp(contact,i===count-1?Math.PI*.5:1.430,tail)}
function drawMobileLeaf(raw){
 const p=pageFrom,d=4300,axis=p.y+calendarBindingY,cx=p.x+p.w/2;
 const theta=58*Math.PI/180*clamp(raw/.35);
 const q=rect(p.x,p.y,p.w,p.h).map(([x,y])=>{
  const dy=y-axis,z=dy*Math.sin(theta),factor=d/(d-z);
  return [cx+(x-cx)*factor,axis+dy*Math.cos(theta)*factor];
 });
 const target=mosaic.first(w,h,0),settle=ease((raw-.29)/.71);
 const sheet=q.map((v,i)=>mix(v,target[(i+1)%4],settle));
 const ground=ease((raw-.22)/.78);
 g.clearRect(0,0,w,h);
 if(ground>0){
  g.save();
  // Same paper gradient used by the settled domino board; start transparent,
  // so there is no navy-to-navy jump on the first finger movement.
  const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#fbf5e7');bg.addColorStop(1,'#e9dcc4');
  g.globalAlpha=ground;g.fillStyle=bg;g.fillRect(0,0,w,h);g.restore();
 }
 const arrivals=ease((raw-.56)/.44);
 if(arrivals>0){g.save();g.globalAlpha=arrivals;mosaic.draw({w,h,intro:arrivals,substrate:false});g.restore();}
 const thickness=4.5*ease((raw-.36)/.64);
 if(thickness>.01){
  const [tl,tr,br,bl]=sheet;
  const offset=([x,y])=>[x+thickness*.78,y+thickness*.40];
  fill([tr,offset(tr),offset(br),br],'#cfba95');
  fill([bl,br,offset(br),offset(bl)],'#b09872');
 }
 fill(sheet,'#eee1c5');
 placeInk(sheet);
 if(calendarSource){
  calendarSource.setAttribute('data-leaf-handoff','');
  bridgeBinding.style.opacity=String(1-ease((raw-.30)/.24));
  calendarSource.style.opacity=String(1-ease((raw-.21)/.39));
 }
}
function draw(now){
 frame=0;const t=(now-start)/1000,fast=reduce.matches;
 const fall=phase==='cascade'?impactClock.step(now,{fast,hidden:document.hidden}):null;
 if(fall&&layer.dataset.cascadeContact!==String(fall.count))layer.dataset.cascadeContact=String(fall.count);
 const mobileLeaf=view==='mobile'&&pageFrom;
 const ms=fast?120:mobileLeaf?Math.max(575,1030*(1-held)):1120;
 if((phase==='turn'||phase==='retract')&&tweenStart===null)tweenStart=now;
 const elapsed=Math.max(0,now-(tweenStart??now));
 const returnMs=mobileLeaf?235:180;
 const raw=phase==='page'?0:phase==='scrub'?held:phase==='turn'
  ?(mobileLeaf?held+(1-held)*ease(elapsed/ms):clamp(held+elapsed/ms))
  :phase==='retract'?held*(1-ease(elapsed/returnMs)):1;
 if(phase==='retract'&&elapsed>=returnMs){hide();return;}
 painted=raw;
 let k=ease(raw),tf=fall?.time??(phase==='done'?3:0),f=fast?0:ease(tf/2.25);
 
 if(phase==='turn'&&k>=1){hbdSound.hit('settle');showPhase('ready');k=1}
 if(fall?.complete){hbdSound.hit('reveal');showPhase('done');scheduleCarouselWarm();}
 if(mobileLeaf&&raw<1){
  g.setTransform(dpr,0,0,dpr,0,0);ink.style.visibility='hidden';drawMobileLeaf(raw);
  if(phase==='turn'||phase==='retract')request();
  return;
 }
 if(calendarSource&&calendarSource.style.opacity!=='0')calendarSource.style.opacity='0';
 if(mobileLeaf)bridgeBinding.hidden=true;
 g.setTransform(dpr,0,0,dpr,0,0);const bg=g.createRadialGradient(w*.34,h*.25,0,w*.47,h*.50,Math.max(w,h)*.78);const grade=ease(k),tone=(a,b)=>'rgb('+a.map((x,i)=>Math.round(lerp(x,b[i],grade))).join(',')+')';bg.addColorStop(0,tone([27,36,57],[244,236,223]));bg.addColorStop(.57,tone([11,19,33],[232,217,196]));bg.addColorStop(1,tone([7,9,16],[208,183,154]));g.fillStyle=bg;g.fillRect(0,0,w,h);
 if(phase==='turn'){g.globalAlpha=1;}const phone=view==='mobile', projected=camera(ease(k),f,0),height=Math.min(h*(phone?.49:.57),w*(phone?1.08:.52)),pw=height*.615, xx=w*.5+(phone?-pw/2:0), yy=h*.47-height/2, page=pageFrom?rect(pageFrom.x,pageFrom.y,pageFrom.w,pageFrom.h):rect(xx,yy,pw,height);
 ink.style.visibility='hidden';const push=phase==='ready'?drag:0;
 const lean=phase==='ready'?push*.30:phase==='cascade'?launch:0;
 if(k>=1){
   if(leftPage)rest.hidden=true;
   hit=mosaic.draw({w,h,ms:tf*1000,lean,running:phase==='cascade',settled:phase==='done'||(phase==='cascade'&&fast)})||mosaic.first(w,h,lean);
   const elapsedMs=tf*1000;
   const shownAngle=phase==='cascade'?mosaic.leadAngle(elapsedMs,lean):lean;
   const nearQuad=mosaic.first(w,h,shownAngle,phase==='cascade'?elapsedMs:0);
   if(phase==='ready'){positionHit();drawPushArrow(nearQuad);}
   if(phase==='ready'||(phase==='cascade'&&!fast&&shownAngle<.25))placeInk(nearQuad.map((_,i,a)=>a[(i+1)%4]));
   if(phase==='done'){layer.setAttribute('aria-label',greetingLabel);if(view==='desktop')positionDesktopLift();}
   if(phase==='cascade')request();
   return;
 }
 const intro=ease((k-.70)/.30);
 mosaic.draw({w,h,intro});
 const phaset=Math.max(0,tf);
 let all=[],shadows=[];
 for(let i=0;i<1;i++){const a=(i===0?push*.30:0)+(tf?angle(i,phaset):(phase==='cascade'&&i===0?launch:0)),z=tile(i,a,projected,i===0?lerp(.012,gap,ease((k-.30)/.66)):gap);
 if(i===0){
  const pull=ease(k);const front=z.polys.find(a=>a.print==='front');
  const q0=front.q;
  const anchor=mosaic.first(w,h,lean);
  const sheet=page.map((p,j)=>{const bow=(j===1||j===2?1:-1)*Math.sin(Math.PI*k)*Math.min(21,height*.06);return mix(mix([p[0]+(phone?-bow*.44:bow),p[1]-(phone?bow:bow*.22)],q0[j],pull),anchor[(j+1)%4],intro)});
  // Keep all six faces attached to the same four corners during the paper-to-tile handoff.
  const corners=new Map(front.ids.map((id,j)=>[id%4,sub(sheet[j],q0[j])]));
  const volume=ease((k-.13)/.62);
  for(const mesh of z.polys)mesh.q=mesh.q.map((p,j)=>{
   const id=mesh.ids[j],o=corners.get(id%4),origin=q0[front.ids.indexOf(id%4)];
   return plus(plus(origin,mul(sub(p,origin),volume)),o);
  });
  hit=front.q;
  if(phase==='ready')positionHit();
  if(phase!=='done' && (!tf||tf<.32))placeInk(front.q);
  if(k<.14){all.push(front);continue}
 }else if(k<.999){
  for(const s of z.polys){s.q=s.q.map(([x,y])=>[x+w*.49*(1-ease((k-.7)/.3)),y]);}
  z.shadow=z.shadow.map(([x,y])=>[x+w*.49*(1-ease((k-.7)/.3)),y]);
 }
 if(i!==0||k>.86)shadows.push(z.shadow);all.push(...z.polys);
 }
 g.save();g.filter='blur(7px)';g.globalAlpha=.25;for(const s of shadows)fill(s,'#684a32');g.restore();
 if(!pageFrom)book(xx,yy,pw,height,k);
 if(leftPage){rest.hidden=k>=.93;rest.style.transform='translateX('+(-w*.76*ease(k))+'px)';}
 for(const a of all.sort((a,b)=>b.z-a.z)){const s=a.q.reduce((acc,[x,y],i)=>{const [nx,ny]=a.q[(i+1)%4];return acc+x*ny-nx*y},0);
 if(Math.abs(s)<5)continue; fill(a.q,a.c);if(a.print)print(a.q,a.print,a.i);}
 // Leave the metal at the backing as the last paper pulls away.
 if(phone&&pageFrom&&k<.33)drawFixedBinding(pageFrom.x,pageFrom.y,pageFrom.w,1-ease(k/.33));
 if(phase==='turn'||phase==='cascade'||phase==='retract')request();
}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
pushSurface.addEventListener('pointerdown',e=>{if(phase!=='ready'||gesture||!e.isPrimary||e.button!==0||!hit?.length)return;if(e.cancelable)e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY};pushSurface.setPointerCapture(e.pointerId);});
function dist(e){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;return dx>Math.abs(dy)*1.16?dx:0;}
pushSurface.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;drag=clamp(dist(e)/65);request()});
pushSurface.addEventListener('pointerup',e=>{if(gesture?.id!==e.pointerId)return;const d=dist(e),tap=Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<12;gesture=null;if(d>=(view==='mobile'?22:28)||tap)go(e);else {drag=0;request()}});
for(const ev of ['pointercancel','lostpointercapture'])pushSurface.addEventListener(ev,()=>{if(!gesture)return;gesture=null;drag=0;request()});
for(const ev of ['contextmenu','selectstart','dragstart'])pushSurface.addEventListener(ev,e=>e.preventDefault());
pushSurface.addEventListener('click',e=>{if(e.detail===0&&phase==='ready')go(e);});

document.addEventListener('visibilitychange',()=>impactClock.suspend());
// Small visual controls; the status paragraph remains for assistive technology.
const endSvg=body=>'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">'+body+'</svg>';
const returnIcon=endSvg('<path d="M10 6 4.5 11.5 10 17M5 11.5h11a3.5 3.5 0 1 1 0 7" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>');
bookMotionStyle.textContent+=`
.domino-finale[data-phase=done] .hint{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0}
.domino-finale[data-phase=done] footer>div{display:flex;align-items:center;justify-content:center;gap:9px;margin:0}
.domino-finale[data-phase=done] footer .end-control{box-sizing:border-box;display:inline-grid;place-items:center;width:46px;height:46px;min-width:46px;margin:0;padding:0;border-radius:50%;border:1px solid #81715b82;color:#4d6356;background:#f7eedde8;touch-action:manipulation}
.domino-finale[data-phase=done] footer .end-back{color:#746454;background:#f7eeddaa}
.domino-finale footer .end-control:focus-visible{outline:2px solid #455e4e;outline-offset:3px}
.domino-finale footer .end-control svg{overflow:visible;pointer-events:none}
.domino-finale[data-phase=done][data-view=mobile] footer .end-lane{box-sizing:border-box;position:relative;isolation:isolate;min-width:126px;min-height:44px;padding:0 16px;margin:0;border:0;border-radius:999px;background:none;color:#526254;font:500 13px/1.3 system-ui;letter-spacing:.06em;touch-action:manipulation}
.domino-finale footer .end-lane::before{content:'';position:absolute;z-index:-1;inset:6px 0;border:1px solid #88775d73;border-radius:999px;background:#f7eedc8a}
.domino-finale footer .end-lane:focus-visible{outline:2px solid #526254;outline-offset:2px}
.domino-finale footer .end-lane:is([data-motion-state=hold],:active)::before{background:#e6ebdba8;border-color:#657967}
.domino-finale footer .end-lane[aria-busy=true]{cursor:progress}
.domino-finale .end-drag{position:absolute;z-index:1;margin:0;padding:0;border:0;border-radius:0;background:none;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;color:#526956}
.domino-finale .end-drag:active{cursor:grabbing}
.domino-finale .end-drag:focus-visible{outline:1px solid #476654;outline-offset:3px}
.domino-finale .end-drag svg{position:absolute;bottom:-31px;left:50%;transform:translateX(-50%);opacity:.82;pointer-events:none}
.domino-finale .end-drag:is(:hover,:focus-visible,[data-drag-ready]) svg{opacity:1}
.domino-finale .end-drag[aria-busy=true]{cursor:progress}
.domino-finale .end-drag:is([data-drag-active],[aria-busy=true]) svg{opacity:0;animation:none}
@media(prefers-reduced-motion:no-preference){
 .domino-finale .end-drag svg{transition:opacity .15s ease-out}
 .domino-finale .end-drag:not([hidden]) svg{animation:hb2u-desktop-nudge .72s .32s ease-in-out 2}
 .domino-finale .end-drag:is([data-drag-active],[aria-busy=true]) svg{animation:none}
}
@keyframes hb2u-desktop-nudge{50%{transform:translate(-50%,-4px)}}
.domino-finale[data-phase=done][data-view=desktop][data-desktop-back-side] footer{left:auto;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom))}

`;
const finishSensor=document.createElement('button');finishSensor.type='button';finishSensor.className='end-lane';finishSensor.setAttribute('data-hbd-cue','');finishSensor.dataset.carouselSensor='';finishSensor.hidden=true;reset.before(finishSensor);
const laneText={off:'開啟動作感應',permission:'等待授權',waiting:'微抬手機',tracking:'微抬手機',hold:'微抬手機','no-data':'輕觸繼續',denied:'輕觸繼續',unavailable:'輕觸繼續',loading:'準備中',retry:'再試一次'};
function finishLabel(value){finishSensor.setAttribute('aria-label',value);}
function manualMobile(){
 if(!isLandedMobile()||closeCarousel)return;
 stopFinishSensor();openCarousel(false);
}
// Desktop uses the plaque itself as a mouse drag grip; the SVG is only a cue.
const desktopLift=document.createElement('button');desktopLift.type='button';desktopLift.className='end-drag';
desktopLift.dataset.carouselDesktopDrag='';desktopLift.hidden=true;
desktopLift.setAttribute('aria-label','向上拖動，也可按向上鍵');
desktopLift.innerHTML=gestureArrow(-90,'hbd-cue-icon');
layer.insertBefore(desktopLift,layer.querySelector('footer'));
let desktopGrip=null;
function positionDesktopLift(){
 const box=mosaic.bounds(w,h,dpr);
 Object.assign(desktopLift.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'});
 // Match the CSS cue's 31px extension and the 46px Back button. Keep a gap
 // rather than letting an instructional arrow appear to belong to Back.
 const nearBack=box.y+box.h+31+8>h-desktopBackBottom-46;
 layer.toggleAttribute('data-desktop-back-side',nearBack||(h<=500&&w/h>=4/3));
}
function syncDesktopLift(){
 const show=phase==='done'&&view==='desktop'&&!layer.hidden;
 desktopLift.hidden=!show;
 if(!show)clearDesktopGrip();
}
function clearDesktopGrip(){
 const id=desktopGrip?.id;desktopGrip=null;
 delete desktopLift.dataset.dragActive;delete desktopLift.dataset.dragReady;
 if(id!=null&&desktopLift.hasPointerCapture(id))desktopLift.releasePointerCapture(id);
}
function desktopTravel(e){
 const dy=desktopGrip.y-e.clientY,dx=Math.abs(desktopGrip.x-e.clientX);
 return dy>dx*1.2?dy:0;
}
function desktopReveal(){
 if(desktopLift.hidden||closeCarousel||phase!=='done'||view!=='desktop')return;
 openCarousel(false);
}
desktopLift.addEventListener('pointerdown',e=>{
 if(desktopLift.hidden||closeCarousel||desktopGrip||!e.isPrimary||e.pointerType!=='mouse'||e.button!==0)return;
 if(e.cancelable)e.preventDefault();
 desktopGrip={id:e.pointerId,x:e.clientX,y:e.clientY};desktopLift.dataset.dragActive='';desktopLift.setPointerCapture(e.pointerId);
});
desktopLift.addEventListener('pointermove',e=>{
 if(desktopGrip?.id!==e.pointerId)return;
 if(!(e.buttons&1)){clearDesktopGrip();return;}
 const up=desktopTravel(e);
 desktopLift.toggleAttribute('data-drag-ready',up>=40);
});
desktopLift.addEventListener('pointerup',e=>{
 if(desktopGrip?.id!==e.pointerId)return;
 const commit=desktopTravel(e)>=40;clearDesktopGrip();if(commit)desktopReveal();
});
for(const ev of ['pointercancel','lostpointercapture'])desktopLift.addEventListener(ev,e=>{if(desktopGrip?.id===e.pointerId)clearDesktopGrip();});
for(const ev of ['selectstart','dragstart'])desktopLift.addEventListener(ev,e=>e.preventDefault());
desktopLift.addEventListener('keydown',e=>{if(e.key==='ArrowUp'&&!e.repeat){e.preventDefault();desktopReveal();}});
desktopLift.addEventListener('click',e=>{if(e.detail===0)desktopReveal();});
function syncEndBack(){
 const end=phase==='done';reset.classList.toggle('end-control',end);reset.classList.toggle('end-back',end);
 if(end){reset.innerHTML=returnIcon;reset.setAttribute('aria-label','回到年歲');reset.title='回到年歲';}
 else{reset.textContent='回到年歲';reset.removeAttribute('aria-label');reset.removeAttribute('title');}
}

let closeCarousel=null,deliverTilt=null,finishTicket=0,finishMode='',motionWait=0,permissionWait=0,lastSensorTap=-Infinity,finishHold=0,finishHoldDir=0,finishAngle=null,finishReference=null,finishCarry=0,finishTilt=0,finishRaw=0,finishPolarity=0,finishLast=null,finishLimit=9,finishNear=false,finishSeen=false;
const isLandedMobile=()=>phase==='done'&&view==='mobile'&&!layer.hidden;
const canFinishSensor=()=>isLandedMobile()&&window.isSecureContext&&Boolean(window.DeviceOrientationEvent);
const pitchFromTilt=()=>Math.max(0,Math.min(1,(finishPolarity*finishTilt-1.7)/(finishNear?10.4:17.4)));
function clearFinishTimers(){clearTimeout(motionWait);clearTimeout(permissionWait);clearTimeout(finishHold);motionWait=permissionWait=finishHold=0;}
function finishVisual(q=0,state='off'){
 finishSensor.dataset.motionState=state;
 const copy=laneText[state]??laneText.off;
 setCueContent(finishSensor,copy,['no-data','denied','unavailable','retry','loading'].includes(state)?'':'tilt');
}
finishLabel('開啟動作感應');finishVisual();
function stopFinishSensor(){
 ++finishTicket;window.removeEventListener('deviceorientation',senseFinish);
 clearFinishTimers();finishMode='';finishAngle=finishReference=finishLast=null;
 finishRaw=finishTilt=finishCarry=finishPolarity=0;finishNear=finishSeen=false;finishLimit=9;
 finishSensor.disabled=false;finishLabel('開啟動作感應');finishVisual();
}
function syncFinishSensor(){
 syncEndBack();syncDesktopLift();const show=isLandedMobile();finishSensor.hidden=!show;
 if(!show){if(finishMode)stopFinishSensor();return;}
 if(!closeCarousel&&!canFinishSensor()){finishSensor.disabled=false;finishLabel('輕觸繼續');finishVisual(0,'unavailable');}
}
new MutationObserver(syncFinishSensor).observe(layer,{attributes:true,attributeFilter:['data-phase','hidden']});
// Project the world-up vector into the screen's near/far direction. Unlike a
// signed beta mix, atan2 retains a continuous angle through fully upright.
function finishScreenPitch(e,a){
 const beta=e.beta,gamma=e.gamma;
 if(!Number.isFinite(beta)||Math.abs(beta)>180||(gamma!==null&&gamma!==undefined&&(!Number.isFinite(gamma)||Math.abs(gamma)>90)))return null;
 const rad=Math.PI/180,ar=a*rad,b=beta*rad,g=(gamma??0)*rad;
 if(Math.abs(Math.sin(ar))>.01&&!Number.isFinite(gamma))return null;
 const up=-Math.cos(b)*Math.sin(g)*Math.sin(ar)+Math.sin(b)*Math.cos(ar);
 const normal=Math.cos(b)*Math.cos(g);
 if(Math.hypot(up,normal)<.33)return null;
 return Math.atan2(up,normal)/rad;
}
function waitForFinishData(){
 clearTimeout(motionWait);
 motionWait=setTimeout(()=>{
  if(finishMode!=='active'||finishSeen||closeCarousel||document.hidden)return;
  stopFinishSensor();finishLabel('未收到方向資料，輕觸繼續');finishVisual(0,'no-data');
  hint.textContent='未收到方向資料，可輕觸繼續。';
 },2500);
}
function senseFinish(e){
 if(finishMode!=='active'||document.hidden||!canFinishSensor())return;
 const legacy=window.orientation,modern=window.screen?.orientation?.angle;
 const a=((Number.isFinite(legacy)?legacy:Number.isFinite(modern)?modern:0)%360+360)%360;
 const deg=finishScreenPitch(e,a),now=performance.now();
 if(deg===null)return;
 finishSeen=true;clearTimeout(motionWait);motionWait=0;
 if(finishAngle!==a||finishReference===null){
  if(finishHold){clearTimeout(finishHold);finishHold=0;}
  finishAngle=a;finishReference=deg;finishLast=now;
  finishCarry=closeCarousel?finishTilt:0;finishRaw=finishTilt=finishCarry;
  if(!closeCarousel){
   finishNear=Math.abs(deg)>60&&Math.abs(deg)<115;finishLimit=finishNear?6:9;
   hint.textContent='已感應。讓手機上緣稍微仰起，不用整台往上移。';
   finishLabel('微抬手機，也可輕觸繼續');finishVisual(0,'tracking');
  }else deliverTilt?.(pitchFromTilt());
  return;
 }
 const offset=((deg-finishReference+540)%360)-180;
 const raw=finishCarry+offset;
 const dt=Math.max(8,Math.min(170,now-finishLast));finishLast=now;
 finishRaw=raw;finishTilt+=(finishRaw-finishTilt)*(1-Math.exp(-dt/82));
 if(closeCarousel){deliverTilt?.(pitchFromTilt());return;}
 const moved=Math.abs(finishRaw);
 if(finishHold&&Math.sign(finishRaw)!==finishHoldDir){clearTimeout(finishHold);finishHold=0;}
 finishVisual(Math.min(1,moved/finishLimit),moved>=finishLimit?'hold':'tracking');
 if(moved<finishLimit-.9){
  if(finishHold){clearTimeout(finishHold);finishHold=0;hint.textContent='已感應。讓手機上緣稍微仰起，不用整台往上移。';}
  return;
 }
 if(moved<finishLimit||finishHold)return;
 const ticket=finishTicket,dir=finishHoldDir=Math.sign(finishRaw);
 hint.textContent='角度已收到，請稍候…';
 // Some browsers only dispatch again on change. Holding the angle must
 // succeed on its own timer even if orientation events stop while steady.
 finishHold=setTimeout(()=>{
  finishHold=0;
  if(ticket!==finishTicket||finishMode!=='active'||document.hidden||!canFinishSensor()||closeCarousel||dir*finishRaw<finishLimit-.9)return;
  finishPolarity=dir;finishTilt=finishRaw;
  openCarousel(true);
 },140);
}
finishSensor.addEventListener('click',e=>{
 if(!e.isTrusted||!isLandedMobile()||closeCarousel)return;
 hbdSound.prepareEndingOutput(true);
 const now=performance.now();if(now-lastSensorTap<280)return;lastSensorTap=now;
 if(!canFinishSensor()||finishMode||['no-data','denied','unavailable','retry'].includes(finishSensor.dataset.motionState)){manualMobile();return;}
 const ticket=++finishTicket,D=window.DeviceOrientationEvent;
 finishMode='pending';finishLabel('等待動作感應授權');finishVisual(0,'permission');
 hint.textContent='正在等待瀏覽器確認方向感應。';
 permissionWait=setTimeout(()=>{if(ticket!==finishTicket||finishMode!=='pending')return;stopFinishSensor();finishLabel('感應未回覆，輕觸繼續');finishVisual(0,'no-data');hint.textContent='瀏覽器未回覆方向感應，仍可輕觸繼續。';},6500);
 let permission;
 // Request from the user-activated click and only after the mosaic lands.
 try{permission=typeof D?.requestPermission==='function'?D.requestPermission():'granted';}catch{permission='denied';}
 const refused=()=>{
  if(ticket!==finishTicket)return;
  stopFinishSensor();finishLabel('未開啟動作感應，輕觸繼續');finishVisual(0,'denied');hint.textContent='未開啟方向感應，仍可輕觸繼續。';
 };
 Promise.resolve(permission).then(result=>{
  if(ticket!==finishTicket||closeCarousel||!canFinishSensor())return;
  clearTimeout(permissionWait);permissionWait=0;
  if(result!=='granted'){refused();return;}
  finishMode='active';finishSeen=false;hbdSound.startMusicBox();finishLabel('微抬手機，也可輕觸繼續');finishVisual(0,'waiting');
  hint.textContent='感應已允許，正在等手機回傳方向。';
  window.addEventListener('deviceorientation',senseFinish,{passive:true});
  waitForFinishData();
 },refused);
});
window.addEventListener('pagehide',stopFinishSensor);
document.addEventListener('visibilitychange',()=>{
 if(finishMode!=='active')return;
 clearFinishTimers();finishReference=finishLast=null;finishSeen=false;
 if(!closeCarousel){
  finishRaw=finishTilt=finishCarry=0;finishVisual(0,'waiting');
  if(!document.hidden){hint.textContent='正在重新讀取手機方向。';waitForFinishData();}
 }
});
// The recipient already sees the settled name board. Warm quietly, without
// requesting any sensors; only a separate explicit tap can ask for motion.
let carouselModuleJob=null,carouselModule=null,carouselWarmTask=0,carouselWarmKind='';
function loadCarouselModule(){
 if(!carouselModuleJob)carouselModuleJob=import('./carousel-vinish.js').then(m=>(carouselModule=m)).catch(e=>{carouselModuleJob=null;throw e;});
 return carouselModuleJob;
}
function clearCarouselWarm(){
 if(carouselWarmTask){
  if(carouselWarmKind==='idle')window.cancelIdleCallback?.(carouselWarmTask);else clearTimeout(carouselWarmTask);
  carouselWarmTask=0;
 }
 carouselModule?.dropCarouselWarm();
}
function scheduleCarouselWarm(){
 if(carouselWarmTask||closeCarousel||phase!=='done'||document.hidden)return;
 const prepare=()=>{
  carouselWarmTask=0;
  if(closeCarousel||phase!=='done'||layer.hidden||document.hidden)return;
  loadCarouselModule().then(m=>{
   if(!closeCarousel&&phase==='done'&&!layer.hidden&&!document.hidden)m.prewarmCarouselModel({reduced:reduce.matches});
  }).catch(()=>{});
 };
 carouselWarmKind=typeof window.requestIdleCallback==='function'?'idle':'timer';
 carouselWarmTask=carouselWarmKind==='idle'?window.requestIdleCallback(prepare,{timeout:450}):setTimeout(prepare,130);
}
window.addEventListener('pagehide',clearCarouselWarm);
function openCarousel(motionDriven){
 if(closeCarousel||phase!=='done')return;
 if(view==='desktop')desktopLift.setAttribute('aria-busy','true');
 else {finishSensor.setAttribute('aria-busy','true');finishLabel('正在準備');finishVisual(0,'loading');finishSensor.disabled=true;}
 const shell=document.createElement('section');shell.setAttribute('aria-label',greetingName?'生日結尾 · '+greetingName:'生日結尾');shell.setAttribute('aria-hidden','true');shell.inert=true;shell.dataset.carouselHandoff='waiting';
 shell.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:50;visibility:hidden;pointer-events:none';
 const close=document.createElement('button');close.type='button';close.className='hbd-carousel-replay';close.textContent='從頭重看';close.style.cssText='position:absolute;top:max(12px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));z-index:3;color:#514439;background:#f5ecdc;border:1px solid #a79d88;border-radius:22px;padding:7px 12px';shell.append(close);
 if(greetingName){
  const label=document.createElement('p');label.className='carousel-recipient';
  label.textContent=greetingName;label.lang='en';label.setAttribute('aria-hidden','true');shell.append(label);
 }
 let mounted=null,cancelled=false,deadline,soundHome=null;
 const dockSound=()=>{
  soundHome=document.createComment('sound control');audioToggle.before(soundHome);
  shell.append(audioToggle);
 };
 const undockSound=()=>{
  if(!soundHome)return;
  soundHome.replaceWith(audioToggle);soundHome=null;
 };
 const cleanup=(failed=false)=>{
  cancelled=true;clearTimeout(deadline);mounted?.dispose();stopFinishSensor();undockSound();
  if(!failed||mounted)hbdSound.stop();clearCarouselWarm();shell.remove();layer.inert=false;closeCarousel=deliverTilt=null;
  finishSensor.removeAttribute('aria-busy');desktopLift.removeAttribute('aria-busy');
  if(failed&&view==='mobile'){finishLabel('輕觸再試一次');finishVisual(0,'retry');}
 };
 closeCarousel=cleanup;host.append(shell);
 deadline=setTimeout(()=>cleanup(true),5600);
 close.addEventListener('click',()=>{cleanup();if(giftProfile)window.location.reload();else window.location.assign('./full.html');});
 loadCarouselModule().then(async ({mountCarousel})=>{
  if(cancelled)return;
  const snap=mosaic.snapshot(w,h,dpr);
  const instance=await mountCarousel({shell,snap,reduce,motion:motionDriven,pitch:motionDriven?pitchFromTilt():.56,onTurn:()=>hbdSound.startMusicBox(),musicBeat:hbdSound.musicBoxBeat});
  if(cancelled){instance.dispose();return;}
  mounted=instance;clearTimeout(deadline);
  if(motionDriven){deliverTilt=x=>mounted?.setPitch(x);deliverTilt(pitchFromTilt());}
  shell.dataset.carouselHandoff='painted';shell.style.visibility='visible';shell.style.pointerEvents='';
  shell.removeAttribute('aria-hidden');shell.inert=false;layer.inert=true;dockSound();close.focus({preventScroll:true});
  finishSensor.removeAttribute('aria-busy');desktopLift.removeAttribute('aria-busy');
  mounted.start();hbdSound.startMusicBox();
 }).catch(()=>{if(!cancelled)cleanup(true);});
}
action.addEventListener('click',go);reset.addEventListener('click',()=>{hide();onExit();});new ResizeObserver(layout).observe(canvas);
 function hide(){
  pendingCascade=null;action.removeAttribute('aria-busy');
  closeCarousel?.();stopFinishSensor();clearCarouselWarm();
  impactClock.suspend();if(frame)cancelAnimationFrame(frame);frame=0;
  layer.hidden=true;layer.setAttribute('aria-hidden','true');layer.removeAttribute('data-mobile-leaf');
  bridgeBinding.hidden=true;bridgeBinding.replaceChildren();
  if(calendarSource){calendarSource.removeAttribute('data-leaf-handoff');calendarSource.style.opacity=calendarSourceOpacity;calendarSource=null;}
  ink.replaceChildren();rest.replaceChildren();rest.hidden=true;pageFrom=leftPage=null;gesture=null;drag=launch=0;
  const done=retractDone;retractDone=null;done?.();
 }
 function scrub(progress){if(phase==='scrub'){held=view==='mobile'?Math.min(.35,clamp(progress)*.35*180/58):clamp(progress)*.72;request();}}
 function commit(){
  if(phase!=='page'&&phase!=='scrub')return;
  // Start from the last actually painted pose, not an unpainted pointer event.
  held=painted;tweenStart=null;layer.removeAttribute('aria-hidden');hbdSound.hit('unfold');showPhase('turn');
  layer.focus({preventScroll:true});request();
 }
 function retract(){
  if(phase!=='scrub')return Promise.resolve();
  held=painted;tweenStart=null;showPhase('retract');request();
  return new Promise(resolve=>{retractDone=resolve;});
 }
 function open({source,box,progress=0,phone=true,split=false,held:interactive=false}){
  layer.hidden=false;view=phone?'mobile':'desktop';const b=layer.getBoundingClientRect();
  const x=box.left-b.left,y=box.top-b.top,half=split?box.width*.5:box.width;
  pageFrom={x:x+(split?half:0),y,w:half,h:box.height};held=painted=clamp(progress)*.72;tweenStart=null;leftPage=split?{x,y,w:half,h:box.height}:null;
  const clone=source.cloneNode(true);clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  clone.querySelectorAll('button,.cal-turn,.cal-base-shadow,.cal-binding,.cal-punches').forEach(e=>e.remove());
  clone.hidden=false;clone.style.setProperty('inset','0','important');clone.style.setProperty('width','100%','important');clone.style.setProperty('height','100%','important');clone.style.setProperty('margin','0','important');clone.style.setProperty('transform','none','important');clone.style.setProperty('opacity','1','important');clone.style.setProperty('box-shadow','none','important');
  if(split){
   const leftClone=clone.cloneNode(true);
   Object.assign(rest.style,{left:x+'px',top:y+'px',width:half+'px',height:box.height+'px',transform:'none'});rest.replaceChildren(leftClone);rest.hidden=false;
   for(const cur of [leftClone,clone])cur.style.setProperty('width',box.width+'px','important');
   clone.style.setProperty('left',(-half)+'px','important');
  }
  if(phone){
   snapshotLastPrint(source,clone);
   calendarSource=source;calendarSourceOpacity=source.style.opacity;layer.setAttribute('data-mobile-leaf','');
   bridgeBinding.innerHTML=calBinding.innerHTML+calendarHoles();
   bridgeBinding.hidden=false;
   Object.assign(bridgeBinding.style,{display:'block',left:x+'px',top:y+'px',width:half+'px',opacity:'1'});
   bridgeBinding.style.setProperty('--cal-bind-y',calendarBindingY+'px');
  }
  ink.style.width=half+'px';ink.style.height=box.height+'px';ink.replaceChildren(clone);
  if(interactive){layer.setAttribute('aria-hidden','true');showPhase('scrub');layout();}
  else {showPhase('page');layout();go();}
 }
 return {open,hide,scrub,commit,retract};

}

}
