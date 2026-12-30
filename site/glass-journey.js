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
 let breathOutput=null,endingOutputRefresh=false,endingMedia=null;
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
  breathPaperBank.length=0;breathNextCueAt=0;ac=bus=buf=breathOutput=null;lastPaper=-Infinity;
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
 // Long, tapered recordings span several leaves. One soft sweep, not a click for every sheet.
 const breathPaperClips=[
  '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+/8CAAwAEwATAA0AAgD3/+//6v/p/+7/9/8AAAgACwALAAkABwACAP7/+v/3//X/9//8/wIACQAMAAoABAD+//v/+//+/wAAAQD+//v//f8DAAsADwANAAgAAgD8//b/8v/y//P/9//9/wQACwAMAAkAAwAAAP7//v///wAAAAD+//z//P/+/wAAAwADAAEAAAD//wAAAwAFAAUAAwAAAPz/+f/4//v///8BAAEAAAAAAAAAAAABAAQABQAFAAMAAQD///7//v/+//7/AAABAAMAAgAAAP7//P/8//7/AAABAAIAAgABAP///v/+/wAAAQADAAQAAwACAAAA//////////////7//v///wAAAQABAAEAAQABAAAAAAABAAAAAAAAAP///////wAAAAABAAEAAAAAAAAA/////wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///7///8AAAEAAwADAAIAAAD9//z//P/+/wAAAgADAAIAAAD///7///8AAAAAAAD///7//v////////8BAAcACgAKAAUA///5//b/9v/6////AgAEAAUABAACAAAA/v/9//7/AQAEAAQAAQD+//3/AAAFAAkACAACAPz/9//0//P/9v///wsAFwAbABQABwD7//L/8f/2//z///8AAAAAAAAAAP///v/+//7/+P/v/+r/8P8AABAAGAAUAAUA9//y//f///8DAAEA/P/7/wAAAwAAAPf/8P/z/wAADgAXABcAEQALAAQA+//w/+7/+v8PACMAKQAdAAQA6f/a/9z/5//y//n///8FABEAHgAmACYAHAAIAO7/1f/H/8r/3v/+/xwAKAAZAPz/5v/m//3/HgA4AD0AKAACANr/vv+3/8f/5v8HACIAMAAyACcAEAD2/9r/wv+1/8D/5P8UADsASgBDADUAJAANAPT/3P/Q/9n/9P8MAA4A/f/r/+f/7f/x//H///8gAEYAUQAzAPv/xv+u/73/6v8XADEAKwAOAPP/6v/0/wwAHQATAPv/6P/p/wIAKABEAEcALwADANb/uv++/93//v8KAAMA8v/l/+z/BgAnADsAMgAMANz/uf+3/9T/+f8MAAoA/v/6/wMAEwAZABEAAgD9/wAAAgD+/wAAEwApACUAAADT/77/y//u/xEAJgAsACgAGwAJAPD/1P/F/8//5f/4/wUAGAAuAD8AQQAzAB8ABwDv/9v/1//m//r////s/8z/v//j/zMAhwCsAIUAIACr/1f/Tf+P/+//NwBCABEAzf+u/9T/LgCDAJsAcwAwAPH/v/+k/7X/8v8uADcA/v+u/4n/rv8AAEIATQAeANX/pf+w/+z/LwBZAGMAQgD0/5v/ev+9/0UAvwDgAJ4AHACT/zz/OP9v/7X/8P8PABoAIQAvAEUAYABkADMA0P+A/4v/8/9vAKQAbQAHAL3/pf+6//H/LABRAE0AFADG/6r/1/8oAGoAggBxADoA3P95/0r/Yv+k/9//6v+2/3L/bf+7/yYAgQDGAPsACAHTAHYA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AQDl/9n/6v8RADIAQwBIADcABgDF/4//ev+L/7T/6f8iAFIAZQBWACwAAADp/+z/+v8MACAAHAD5/83/uv/E/+P/DgA6AFEATgAuAAQA6f/i/+H/4P/n/wAAIAAyACcABQDo/93/3//m//L/AQARABYACADw/+P/6P/2/wkAIAAyADIAHgAAAOj/3f/d/+L/6f/2/wUACQACAPz//P8GABEAEAAEAPj/9f/9/wcAEQAdACEAFAD4/93/0P/O/9T/4//9/x0APQBPAEUAHwDs/8f/wf/T/+3/AgAOAAwAAQD5//j//v8KABcAGAAKAPf/6P/n/+7/9P/6/wUAEwAdACEAIgAiACEAHQAQAPf/1v/C/8f/3P/x////BwAKAAkACQAMAAsAAQD3//L/8//2//v/BQASABwAHQAVAA0ACQAIAAIA9f/g/9L/1v/p/wAAFAAdABsADgD///D/6f/w/wIAFgAhAB4AEQADAPj/8//2//7/AwAGAAcAAwD7/+//5P/d/+H/7v/8/wgAFAAaABgADAD+//b/9v/7/wIADgAXABcADQD+//P/7//x/+7/6f/s//3/EQAZABEAAwD6//f/+f///wcAEQAYABYADAD///X/8v/z//T/9//5//3///8AAAAAAQAAAP7//f/9//7/AAADAAQABQAFAAIA/f/5//n//P/9//7/AAAFAAcABgADAAAA//8AAAQACAAHAAIA/v/7//r/+v/7/wAABwAMAA0ACgAEAP3/9v/z//X/+v8AAAMABQAEAAIAAAD9//3/AAAEAAUAAgABAAAA/P/4//f/+P/7//7/AAADAAYABgAEAAEA///+//7///8AAAIAAgACAAAA///+////AAABAAMABQAEAAEA///9//z//P/+////AAAAAAEAAQACAAIAAAAAAAAAAQABAAAAAAAAAAAAAAD///7//v8AAAEAAgACAAEAAAD///////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=='
 ];
 const breathPaperBank=[];let breathSheet=0,breathNextCueAt=0;
 function breathPaper(){
  if(!ac||ac.state!=='running'||document.hidden||off||!living()||!breathOutput||breathVoices.size||ac.currentTime<breathNextCueAt)return 0;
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
   level.gain.value=[.86,.81,.88][which];
   source.connect(level);level.connect(breathOutput);
   detachSource(source,[level],breathVoices);source.start(at);
   breathNextCueAt=at+source.buffer.duration+[.086,.098,.074][which];
   // The mic must ignore the entire rustle and output delay, not just its onset.
   return Math.ceil((.019+source.buffer.duration+reportedLatency)*1000);
  }catch{return 0;}
 }
 function stopBreathPaper(){breathNextCueAt=0;stopVoices(breathVoices);}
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
 return{unlock,muted:()=>off,setEndingMedia:media=>{endingMedia=media;if(media)media.muted=off;},resumeNeeded:()=>!ac||ac.state==='suspended'||ac.state==='interrupted',hit,wind,stopWind,stop,startMusicBox,musicBoxBeat,setBookAudio,paperTurn,paperLand,breathPaper,stopBreathPaper,restorePlayback,noteCaptureRelease,completeCalendarCapture,prepareCaptureOutput,prepareEndingOutput,awaitEndingOutput,captureContext:()=>ac,
  setMuted(v){off=Boolean(v);if(endingMedia)endingMedia.muted=off;if(off)suspendSceneAudio();else{level();syncBox();syncBookAudio();}},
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
@font-face {font-family:'HB2U Traditional Kai Supplement';src:url('./zodiac-prints/HB2U-Traditional-Kai-supplement.woff?v=b751cde2c5') format('woff');font-style:normal;font-weight:400;font-display:block}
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
bookMotionStyle.textContent+='\n.room[data-tablet-spread][data-book=true] .postcard-letter{touch-action:pan-y} .room[data-tablet-spread][data-book=true] .page-corner{min-width:48px;min-height:48px}';
document.head.append(bookMotionStyle);
const frontPocket=document.createElement('div');frontPocket.className='paper-pocket foreground-pocket';frontPocket.setAttribute('aria-hidden','true');finale.append(frontPocket);
const postcardControl=document.createElement('button');postcardControl.type='button';postcardControl.className='postcard-turn';postcardControl.lang='zh-Hant';postcardControl.hidden=true;postcardControl.textContent='橫過來，或輕觸繼續';room.append(postcardControl);
let letterSettling=false,letterSettleToken=0;
const landscapeView=matchMedia('(orientation: landscape)');
const phoneLayoutTest=enter.get('phone-test')==='1';
const phoneQuery=matchMedia(phoneLayoutTest?'all':'(max-width: 600px), (pointer: coarse) and (max-width: 1024px)');
const tabletDevice=/iPad/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const tabletRoom=matchMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 560px)');
const tabletSpread=()=>!phoneLayoutTest&&tabletDevice&&tabletRoom.matches;
const wantsCalendar=()=>phoneLayoutTest||(tabletDevice?!tabletSpread():phoneQuery.matches);
let calendarMode=wantsCalendar();
const phoneView={get matches(){return calendarMode;}};
function isCalendar(){return calendarMode;}
if(phoneLayoutTest){room.style.setProperty('width','min(100%, 414px)','important');room.style.setProperty('margin-inline','auto','important');}
function syncPhoneLayout(){room.toggleAttribute('data-phone-flow',calendarMode);room.toggleAttribute('data-calendar',calendarMode);room.toggleAttribute('data-tablet-spread',tabletSpread());}
function flushPhoneLayout(){
 // A sheet keeps its current hinge axis until its animation settles.
 const next=wantsCalendar();
 if(calendarMode===next||turning||drag||viewPending||letterSettling||dominoShown)return false;
 if(!next&&(micMode!=='idle'||auditHeld))stopBookWind();
 calendarMode=next;syncPhoneLayout();
 if(cardReady&&!bookMode){
  postcard.toggleAttribute('data-letter-full',calendarMode);
  paintLetterLabel();
 }
 return true;
}
function adaptBookFormat(){if(flushPhoneLayout())updateBook();}
syncPhoneLayout();phoneQuery.addEventListener('change',adaptBookFormat);tabletRoom.addEventListener('change',adaptBookFormat);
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
 lift:gestureArrow(-90,'hbd-cue-icon'),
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
.carousel-credit{position:absolute;z-index:3;left:50%;bottom:max(24px,calc(env(safe-area-inset-bottom) + 16px));translate:-50% 0;
 margin:0;width:max-content;max-width:85%;white-space:normal;overflow-wrap:anywhere;text-align:center;pointer-events:none;
 color:#262321;font:400 .8rem/1.25 sans-serif;letter-spacing:normal;
 opacity:0;transition:opacity .23s ease}
[data-carousel-handoff=painted]:is([data-model-stage=musicbox-rises],[data-model-stage=carousel]) .carousel-credit{opacity:.7}
.carousel-credit .brand-x{color:#ff3e3e}
@media(prefers-reduced-motion:reduce){.carousel-credit{transition:none}}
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
/* All fixed calendar prose uses one complete Traditional face, never a per-character patchwork. */
.room .postcard-letter[lang=zh-Hant].reading-years .dedication-page .year-left-note,
.room .postcard-letter[lang=zh-Hant].reading-years .gilt-dedication-prefix{
 font-family:'HB2U Traditional Kai Supplement','Songti TC',serif;
 font-weight:400;font-synthesis:none;
}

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
function bookEdgeAt(x,y,input='mouse'){
 if(!canPressPage()||isCalendar()||!(input==='touch'?tabletSpread():mouseEdges.matches))return 0;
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
  &&bookEdgeAt(e.clientX,e.clientY,e.pointerType)===owner.dir;
 endPageHold(owner);
 if(shortEdge)turnYear(owner.dir,owner.dir>0&&owner.from===2026,e.isTrusted);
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
 if(!['mouse','touch'].includes(e.pointerType)||!e.isPrimary||e.button!==0)return;
 const dir=bookEdgeAt(e.clientX,e.clientY,e.pointerType);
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
const carouselStill=new Image(),carouselMini=new Image();
carouselStill.src="data:image/webp;base64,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";
carouselMini.src="data:image/webp;base64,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";
let carouselTurnArt=null;
function warmCycleArt(){
 if(carouselTurnArt)return carouselTurnArt;
 const im=new Image();im.decoding='async';im.fetchPriority='low';
 im.src='./assets/carousel-turn.webp?v=0a44a092e9';carouselTurnArt=im;return im;
}
const endingPosterURL='./carousel-cutout.webp?v=8fe89daa8d99';let endingPosterWarm=null;
const windQuery=enter,lastWindYear=2026-1;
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
let calendarWindFlight=null,waitForFreshExhale=false;
let micTicket=0,micStream=null,micContext=null,micRaf=0,micMode='idle',windAuditRaf=0,auditHeld=false,windPauseUntil=0,windLastSample=-Infinity;
let nativeMicPending=false,micOwnsContext=false,micGraph=[],captureSessionRestore=null,micPromptTimer=0;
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
  windPuffReady=false;windQuietSince=null;windPages=Math.max(windPages,11);windPuffAt=t;windTailAt=t+2850;
 }else if(isCalendar()&&!windPuffReady&&t-windPuffAt>320){
  // Fresh air outside the paper-echo window can carry a short lead.
  // Bridge the next rustle without pausing the paper, but do not self-feed.
  windPages=Math.max(windPages,3);windTailAt=Math.max(windTailAt,t+560);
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
 windUI.hidden=!bookMode||viewPending||nowYear>=lastWindYear;
 const unavailable=micUnavailable();
 windButton.hidden=Boolean(unavailable);
 windButton.disabled=dominoShown||(micMode==='idle'&&nativeMicPending);
 testWind.disabled=dominoShown;
 windButton.dataset.micMode=micMode;
 windButton.textContent=micMode==='pending'?'取消等待':micMode==='active'?'關閉麥克風':isCalendar()?'輕吹一下':'開啟吹氣翻頁';
 if(!windUI.hidden&&unavailable)setWindMessage(unavailable);
 windButton.setAttribute('aria-label',micMode==='idle'&&isCalendar()?'輕吹一下，啟用麥克風翻頁':windButton.textContent);
 windButton.setAttribute('aria-pressed',String(micMode==='active'));
}
function finishMic(msg=''){
 clearTimeout(micPromptTimer);micPromptTimer=0;
 const hadMic=micMode!=='idle'||calendarInputTracks.size>0;
 const retiredTicket=++micTicket;cancelAnimationFrame(micRaf);micRaf=0;
 releaseAllCalendarInputs();micStream=null;
 for(const node of micGraph)try{node.disconnect();}catch{}micGraph=[];
 if(hadMic)windMark('mic-released');
 if(micOwnsContext)micContext?.close().catch(()=>{});micOwnsContext=false;micContext=null;micMode='idle';windLastSample=-Infinity;burstStart=null;windNotBefore=0;windSettledAt=-Infinity;
 resetPuff();waitForFreshExhale=false;restoreCaptureSession();windEchoUntil=-Infinity;hbdSound.stopBreathPaper();setWindMessage(msg);syncWind();
 if(hadMic){
  hbdSound.noteCaptureRelease();
  // A deliberate stop before the end still restores ordinary paper sounds.
  // The penultimate leaf retires capture before the final, manual turn.
  if(nowYear<lastWindYear){
   hbdSound.restorePlayback();
   setTimeout(()=>{if(retiredTicket===micTicket)hbdSound.restorePlayback();},180);
  }
 }
}
function stopWindTest(){auditHeld=false;burstStart=null;windNotBefore=0;cancelAnimationFrame(windAuditRaf);windAuditRaf=0;}
function stopBookWind(msg=''){stopWindTest();finishMic(msg);}
function windTurnDuration(ms){
 // Ramp quickly once actual air is confirmed, without skipping any sheet.
 return isCalendar()?Math.round(179-59*smooth(ms/640)):Math.round(305-202*smooth(ms/820));
}
function freshBookWind(t){return auditHeld||(micMode==='active'&&t-windLastSample<=94);}
function windAdvance(t){
 const fresh=freshBookWind(t),coasting=micMode==='active'&&isCalendar()&&windPages>0&&t<windTailAt;
 // Retain acceleration through short dips but never start a page on stale input.
 if(!fresh&&!coasting){if(t-windLastSample>220){burstStart=null;windNotBefore=0;}return;}
 if(!bookMode||viewPending||drag||queuedTurns.length||pageHold||t<windPauseUntil||dominoShown||waitForFreshExhale){burstStart=null;return;}
 burstStart??=t;
 if(turning||t<windNotBefore||(!auditHeld&&!coasting&&windLastSample<=windSettledAt))return;
 // A confirmed short puff reserves eleven leaves. Further continuous turns need fresh air.
 if(nowYear>=lastWindYear)return;
 if(coasting)windPages--;
 const duration=windTurnDuration(t-burstStart);
 windNotBefore=t+duration;
 for(let i=1;i<=(isCalendar()?6:4);i++)warmPrint(nowYear+i);
 void runTurn(1,duration,{burst:burstStart,reserved:coasting?windPuffAt:null});
}
function manualWindPause(){
 if(micMode==='pending')finishMic();
 resetPuff();windPauseUntil=performance.now()+230;
 if(isCalendar()&&(micMode==='active'||auditHeld)){
  // A hand always owns the paper. Never spend a queued puff when the finger is down.
  waitForFreshExhale=micMode==='active';windLastSample=-Infinity;burstStart=null;windNotBefore=0;
  if(auditHeld)stopWindTest();
  hbdSound.stopBreathPaper();
  windMark('manual-hold');
 }
}
function handOwnsCalendar(t){
 return isCalendar()&&(Boolean(drag?.cal)||turning&&!calendarWindFlight||t<windPauseUntil);
}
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
 if(windUI.hidden||windButton.hidden||windButton.disabled||!bookMode||viewPending||dominoShown||nowYear>=lastWindYear)return;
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
  micPromptTimer=setTimeout(()=>{if(ticket===micTicket&&micMode==='pending')finishMic('也可直接上滑翻頁。');},9000);
  try{
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   }catch(err){
    if(!['OverconstrainedError','ConstraintNotSatisfiedError','NotSupportedError'].includes(err?.name)||ticket!==micTicket)throw err;
    stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   }
  }finally{
   clearTimeout(micPromptTimer);micPromptTimer=0;nativeMicPending=false;
   if(ticket!==micTicket)syncWind();
  }
  if(ticket!==micTicket||!bookMode||viewPending||dominoShown||nowYear>=lastWindYear){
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
   if(retried||ticket!==micTicket||nowYear>=lastWindYear)return;
   retried=recovering=true;nativeMicPending=true;windMark('retry-input');
   let next;
   try{
    // The first graph was granted but stayed silent. Try the platform's
    // default input once rather than leaving the control on an empty graph.
    next=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
    if(ticket!==micTicket||!bookMode||viewPending||dominoShown||nowYear>=lastWindYear){releaseInputStream(next);return;}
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
     if(handOwnsCalendar(t)){windQuietSince=null;}
     else{
      const air=gate.sample(v,t);
      if(air){
       windQuietSince=null;
       if(!waitForFreshExhale)markAir(t);
      }else if(gate.quietInput(v)){
       windQuietSince??=t;
       if(t-windQuietSince>=175){windPuffReady=true;waitForFreshExhale=false;}
      }else windQuietSince=null;
     }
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
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(micMode!=='idle'||auditHeld))stopBookWind();});
window.addEventListener('pagehide',()=>stopBookWind());
let dominoShown=false;
function launchDomino(fromDrag=null,trusted=false){
 if(dominoShown||!bookMode||nowYear!==2026)return;
 const box=postcard.getBoundingClientRect(),progress=fromDrag?.progress??0;
 const phone=isCalendar();
 dominoShown=true;hbdSound.setBookAudio(false);stopBookWind();hbdSound.prepareEndingOutput(trusted);resetLeaf();turning=false;queuedTurns=[];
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
 turnNav.toggleAttribute('data-calendar-cue-landmark',isCalendar()&&bookMode&&!turning&&(nowYear===birthYear||nowYear===lastWindYear||last));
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
  const currentAnimal=years.querySelector('.zodiac-art');if(currentAnimal.dataset.year!==String(nowYear))paintPrint(nowYear,isCalendar());
  paintYearLabel(nowYear);
  const yearText=years.querySelector('.year-number'),birthday=birthdayInYear(nowYear,giftProfile??{birthDate:previewActiveBirthDate});
  yearText.textContent=String(nowYear);
  if(birthday){yearText.dataset.anniversary=birthday;yearText.setAttribute('aria-label',birthday);}
  else {delete yearText.dataset.anniversary;yearText.removeAttribute('aria-label');}
  years.querySelector('.year-count').textContent=nowYear===birthYear?'出生 · 起點':(nowYear-birthYear)+' / '+(2026-birthYear);
 }
}
yrOpen.addEventListener('click',()=>{bookMode=!bookMode;turning=false;bookToken++;resetLeaf();if(bookMode)nowYear=birthYear;updateBook();if(bookMode)setTimeout(scheduleCalendarPrints,0);if(bookMode&&!yrNext.disabled)yrNext.focus({preventScroll:true});});
const printNames=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig'];
const digits='零一二三四五六七八九', stems='甲乙丙丁戊己庚辛壬癸', boughs='子丑寅卯辰巳午未申酉戌亥', clericalYear={"units":1024,"glyphs":{"零":"M273 642Q288 700 347 689Q415 681 592 684Q626 682 660 683Q698 676 703 669Q720 645 685 625Q676 622 647 622H557Q533 622 531 610Q529 597 551 597Q632 598 716 596Q763 598 807 580Q872 552 861 496Q861 478 866 456Q881 401 853 365Q819 340 801 383Q794 417 791 452Q792 482 777 515Q752 531 700 534Q636 541 553 540Q528 539 528 515Q536 441 517 403Q511 395 517 390Q525 384 545 378Q603 358 705 306Q841 244 965 205Q995 192 997 187Q997 170 961 149Q909 109 841 148Q661 289 521 326Q496 328 481 318Q269 193 161 159Q115 143 78 151Q48 165 43 198Q38 217 65 228Q171 246 265 280Q367 317 458 378Q477 394 465 427Q460 449 460 515Q460 539 430 538Q330 536 258 525Q238 520 230 514Q201 465 208 384Q197 332 158 340Q121 354 129 411Q148 519 164 562Q177 582 211 589Q272 599 437 597Q461 597 461 608Q459 623 436 623Q392 624 347 618Q325 612 292 618Q272 626 273 642ZM288 516Q339 522 379 515Q433 519 431 479Q427 462 407 460Q357 458 307 452Q282 453 267 463Q241 494 288 516ZM586 512Q610 524 687 515L717 510Q738 505 736 487Q731 452 687 457Q617 452 591 454Q574 453 565 480Q561 492 586 512ZM605 436Q653 442 713 432Q742 433 744 401Q736 378 716 379Q673 380 630 374Q570 358 571 414Q582 433 605 436ZM265 422Q302 445 400 428Q417 424 423 418Q441 382 396 374Q359 376 317 371Q281 358 258 385Q245 406 265 422ZM390 253Q409 279 472 276L532 273Q591 275 611 269Q649 258 628 223Q613 211 583 215Q500 218 438 209Q404 203 386 229Q382 237 390 253ZM314 155Q361 206 429 193Q524 193 623 190L663 185Q766 154 693 70Q647 -1 582 -21Q562 -28 543 -12Q528 7 550 29Q604 67 630 93Q645 105 640 117Q630 128 605 130Q577 138 538 137Q514 135 511 103Q510 75 514 34Q517 6 516 -22Q517 -54 499 -74Q458 -95 446 -44Q444 20 447 99Q445 129 415 125Q350 111 318 116Q296 130 314 155Z","一":"M70 318Q114 347 178 344Q540 346 863 328Q915 325 970 326Q991 321 992 308Q992 290 961 256Q913 193 862 222Q790 251 702 263Q399 294 117 240Q71 229 50 261Q38 288 70 318Z","二":"M282 476Q326 548 387 524Q530 510 677 515Q708 519 728 503Q754 464 709 440Q697 434 662 436Q465 451 341 429Q310 429 299 432Q276 442 282 476ZM138 197Q459 205 881 185L988 180Q1017 164 987 131Q937 46 868 80Q778 114 708 119Q407 150 126 96Q111 93 95 94Q47 106 64 150Q83 184 138 197Z","三":"M322 576Q346 588 379 580Q502 567 689 574Q719 574 739 567Q765 551 751 519Q735 492 687 497Q486 512 362 491Q322 479 302 486Q275 497 280 519Q283 552 322 576ZM301 334Q328 367 376 356Q430 352 487 352Q667 351 728 345Q771 335 755 297Q743 277 716 276Q509 280 319 267Q264 283 301 334ZM148 107Q492 116 984 96Q1012 94 1024 79Q1034 66 1012 41Q981 -3 946 -11Q911 -18 876 -2Q810 23 736 32Q555 58 338 39Q232 29 138 -5Q116 -14 87 -8Q36 28 94 83Q113 99 148 107Z","四":"M359 526Q696 536 858 518Q919 508 912 441Q897 304 902 154Q906 122 899 102Q887 53 832 48Q431 81 202 38Q141 24 125 97Q121 249 120 401Q113 468 135 507Q140 513 173 522Q260 522 359 526ZM487 468Q453 466 450 446L436 373Q414 273 328 212Q280 177 248 194Q224 201 224 227Q231 257 282 283Q292 284 312 296Q380 353 380 438Q380 465 351 464Q260 463 206 445Q202 441 198 421Q185 275 204 156Q212 131 242 121Q302 118 470 126Q559 130 765 125L785 128Q820 130 823 172Q839 244 824 412Q824 456 789 456Q731 466 633 467Q605 467 605 441Q600 387 600 348Q605 314 611 308Q624 299 658 297Q709 288 761 311Q798 322 804 316Q819 288 783 239Q757 212 723 213Q615 214 563 255Q549 267 536 295Q521 341 527 442Q528 468 505 468Z","五":"M254 594Q270 608 311 606Q547 607 787 605Q840 605 810 560Q779 523 736 530Q696 539 648 540Q624 541 616 511Q600 468 568 413Q551 386 574 386Q644 391 702 360Q752 341 726 290Q710 228 706 141Q706 117 736 115Q846 113 959 107Q1007 105 987 67Q943 -8 876 9Q816 35 716 49Q521 73 294 52Q208 41 134 14Q102 2 74 10Q43 27 61 67Q83 95 98 103Q127 118 192 117Q237 119 286 118Q310 118 325 148Q364 222 414 297Q432 324 409 323L286 318Q220 330 259 377Q293 407 339 404Q395 393 447 390Q471 388 490 418Q520 469 530 515Q535 543 514 543Q420 545 327 526Q278 510 245 517Q225 526 226 547Q222 571 254 594ZM642 308Q602 325 538 326Q514 326 494 296Q436 200 410 144Q400 119 423 119Q511 121 599 119Q629 120 633 150L653 272Q657 290 642 308Z","六":"M434 666Q512 688 526 609Q530 549 514 461Q510 437 534 437Q748 433 962 425Q994 400 943 355Q903 301 856 327Q784 355 696 367Q406 399 125 339Q73 327 53 342Q39 351 38 372Q49 414 113 431Q137 437 198 435Q308 440 418 438Q450 437 452 466Q458 520 440 570Q420 619 417 644Q417 657 434 666ZM344 241Q367 266 398 243Q424 227 430 198Q433 171 400 152Q357 125 319 85Q272 38 224 -1Q188 -33 160 -33Q141 -20 155 1Q169 27 216 81Q282 161 344 241ZM589 248Q615 262 653 224Q765 122 853 59Q911 17 846 -6Q826 -14 806 -17Q755 -26 712 41Q643 127 598 201Q579 227 589 248Z","七":"M447 657Q480 674 513 618Q529 594 517 558Q502 521 491 460Q487 434 510 434Q733 426 959 415Q1013 401 968 355Q914 296 860 321Q735 371 507 373Q481 373 478 343Q471 293 468 214Q460 178 496 154Q564 122 656 110Q734 99 805 128Q848 147 840 102Q791 -8 714 -2Q556 38 434 105Q403 119 397 156Q397 230 409 347Q411 371 387 371Q246 369 110 326Q94 318 70 325Q34 349 55 381Q78 418 110 427Q153 433 269 434H390Q418 434 420 454Q430 568 428 609Q423 639 447 657Z","八":"M514 545Q527 562 548 558Q616 536 608 465Q621 402 714 311Q837 188 953 145Q989 135 1001 128Q1014 119 1004 102Q956 57 872 63Q830 68 793 112Q656 268 547 431Q500 490 514 545ZM331 524Q355 539 376 522Q423 485 383 424Q336 262 134 111Q81 75 41 127Q30 165 71 183Q223 264 303 400Q322 443 322 490Q326 520 331 524Z","九":"M381 669Q397 684 422 678Q472 654 463 602Q464 539 453 472Q449 449 481 453Q529 457 594 473Q638 476 666 419Q666 404 652 390Q630 376 625 346Q600 244 599 169Q601 143 619 132Q679 97 779 89Q870 77 970 125Q1008 149 1011 117Q1001 53 923 -4Q893 -24 839 -13Q703 3 599 58Q530 92 525 146Q523 211 557 387Q555 401 526 394Q494 392 462 387Q438 383 430 351Q417 277 373 191Q346 146 299 100Q196 17 134 2Q111 2 91 10Q58 29 86 67Q106 85 126 90Q311 166 357 349Q364 375 334 371Q280 366 225 354Q179 336 166 378Q174 425 231 439Q290 438 349 441Q374 442 377 473Q383 511 378 613Q367 649 381 669Z","十":"M504 662Q528 669 549 632Q558 609 552 554Q547 473 546 392Q546 367 570 367Q756 364 942 357Q964 359 982 348Q1000 331 978 309Q943 250 885 255L805 277Q718 299 571 305Q546 305 546 281Q546 156 550 31Q553 -5 545 -26Q520 -92 472 -31Q466 -17 468 24Q474 168 473 280Q473 305 449 305Q264 304 119 255Q99 247 79 247Q38 253 42 291Q62 348 126 360Q290 366 447 367Q472 367 472 391Q469 504 470 618Q467 648 504 662Z"}};
function yearInCharacters(y){return String(y).replace(/[0-9]/g,x=>digits[Number(x)]);}
function ageChars(y){if(y<10)return digits[y];if(y<100){const q=Math.floor(y/10),r=y%10;return (q===1?'':digits[q])+'十'+(r?digits[r]:'');}const rest=y%100;return '一百'+(rest===0?'':rest<10?'零'+digits[rest]:rest<20?'一'+ageChars(rest):ageChars(rest));}
function yearHeading(y){const string=yearInCharacters(y),u=clericalYear.units;return '<svg class="date-clerical" aria-label="'+string+'" role="img" viewBox="0 0 '+4*u+' '+u+'">'+Array.from(string).map((c,i)=>'<path fill="currentColor" transform="translate('+i*u+' '+u*.86+') scale(1 -1)" d="'+clericalYear.glyphs[c]+'"/>').join('')+'</svg>';}
// In-document proofs show the identical art under the high-resolution print.
const printProofs=["data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,UklGRv5YAABXRUJQVlA4IPJYAABwHQGdASosAXcBPpk8mEiloyKiMxgcuLATCWJqn7UlwtwWLv0nxek/lf2Vm99oe5X+npm25faGdP8v/0+eH/xfv/7wP7F6WvR4/xXRQ+bnv23RK+jPg2f+e9Ifk7+3/wXjT+S/ZP7n/EcYDs3zO/oH5wzqf1vez82dQX8w/rn/H9PJ772i/M9AX4Q+/edF+F5ofwX/A9gHv5/BT9V9gT+jf5f0eNBL2L7Cf7Kdbn95v/p70q4rrkl8YGASg4+FW2weAbtQ9gIE8KBIhyraDjAv/TXy/kTUd3/5q2GR9tXO9rul/D0SdNAdYgAStJzRw3h1ipCFmHY8DrK1YkNSy1i6F45Ug/U0j80+Dg3bQmaqHH+68Cez5fWnp5/WXaV1VWMVpRYomCBLIIfj2ltoQbRkADgWoS2xaBt4shEX0c6BitRHhrusMfpGe61Dgl/7SWd8Anr3HVshe8RcTGCRpbCQ/sAJ24p+FHJOxmohP0Em3+bAUSdR/cnCtxGSPN/S8njMmcfXO7IA+eQcrY0agnVkXjkPrTP4LQ3TUw/nywtj3Zfu9iI4aUgDM4PMawntSycleAWIo8cUyWG2LjuuSELvlaBLrr4o2gV07SsBVMWmhWNk4ZVNjygUhuJoengd3US5ezjfQZ0TOLwgEgMKJa+X5FL0jJi+0xh+GPssAO7MhdNocNfqHNVvm/EbovW0k8VZ+qj8RoIZCu9dU7Bd2cIltc/Q2DEFPWLtl5fqBM11XQ2wEC52UVNF9UMy8vlpnzBEch3zpey9mYDKYKxJkLzfonpt8aaFD61qWfh/pKZ/8ABBRFKZann4ch+C+3n6bO2E74W6HrJFNR6375mcV0KdvbJ7Jvq65IN/ofUsk8z5xf/ccEab7d/ucaaZSrcfkQnIUUaHZ9SK+AwIVh1qbydXRA7hQgxMJohhBDb5l3V+aCOw3T3zfuMWiAeSs3onHGRnn2L3WMauaXUkppWMz9Oi+QS3UsKrLEg9s3VdcWvkuoJ+aL9+OspqKBjqCSuMIxRUKKZ+CEZ4ZipTmPcIiFybkPZnAVBKWnvTu5pPQpfojk9K4DZS+tcBzF/j+Pqf4BU2AFUZibT+Wboe0xKVxThAaYr2/Cc3U7tfQI39fajrg0MtZ/hQbsqRHScTscFoqnEdGwWI9OM+68eNIsx1S5Q8xHSJFFP7T9sqtI1vWFLAXZjsxXIWk/G8ARlGeaHHvdtud+oh+Tbsfy56h2dXH9Cy7s8DLu6CjY+QfTtPYj6JIZzraFpHfDfzc2cP183zH3XP3iQieVZ92zB12FYAns6dy1lX7pgDxwKeNJmDlfiNfKCGAMFPwNuGCKhpMw6i2DWH0L06vMlzglZXmvv3E58VoTm0QC/9CaSuCS/IhRHWkO6F8zzH3Q6efeBk1qs9izG8UGkpjwjZ0TeHOUjx/mJrphJ/rHM5GJJr80i6qhWNXEsqpf4tRhQvJBv02efwv6zPE1/KHvRLwlcZcCYzfnHjtOcuozMSRd+Hqq6PfrZSswuEAylSzPpmWal9kiaFXVd8BOeS1Ag2sLh8/gtBsGD7Qv2YJopfm8p6IXp3mkI2wSlfkoxR7sfi2Xmrl/kaT8PINCz5y/KN2TdNONncq7NJWmQMBPq/xOfYLvkj2JrNSnveQF3Vff2PeBM0LAuf/K6XJxhy9ou75AUspwfN5WKnkKNYQt15igvNUhXZKvhTZICx10Bq9kpqkOMW14rSjThKSf2bP5SF3FkmMbmgs4yz6tLPFIKfNaAK01+sjCrzdESJ/93rkaLbahA/tpUReMxnEdzOQl1VRmHha5HRsNBWOflHfGCsJ4C+iy0jMfTon9tR5Lv8nu3ij4hXzGhSMu6IlumQhWj4Ds6AwL+DqCiWORlVGH+wXn8nnBjWz2S4wZ31/XzBprw8akvocet7yRozrFxDOtvtjhOwQgJ6VVaDQNHl8GbW/0j8PKqHAWLBibs9qHxskv39z0UkdITw7Q/RMisXuIf0iPKZeEMMolU9AxSKzKbzRQaSLxSItdM/FjSa3uokzqgOHTGrIpe/dMDIQeix+fIVhvh3LSdfUrjBu96R/LsbyIXkvdCJrguyxFLM9gVf7deoDN+T8I7hzLIPRMYrnhPTTGwtNK3zjAV+L80zgr3q1bVW69+EY3wkJDA25xk+wtbl5GPRFAd/g1UWzRHInZmX+SduU7Zqa4z1pMYi1eBquXkyUCjHPh870cAZDH2kR/jmE+m4TkKWLURVxNjcyZTs8S0AipAnIkJDJXLz0KeAREpezzLMZ+P+qMpKXLvvfhJtUs7Bf0yjL0RqP21ILmfEXSg7+wrlVoaF+UBfXjE5jSD6tZs5gfE7g1mAgn0krHYPgrgga1w9Kg7zh/Zf4x/4Q3e2bb8yV0s7F8ZD/EJ0tbaxlOZTa1HFWJkmsjoiWGrO7qoTZbMmtPuEV2mAAZ+5I9VhV8DtgyyQpc+RGDXEOAd9BTkIwKu59RaM/ZoZpRZafVTQM3/uyxCpkGqOQyfPgjT8IYmT6Olx6/N3P1mcuWUlOwqrUYPdSzTeGYaRAfIWr/wPjKe54wa+wiR6AX+7+dnIWhC44rRL0trjQ4yDyh+4072NP8mQpCMAVx7Y1lpHLAvpVngIWtpD7pq+QsWeAB3AMGIOxfa638H9esPIWYJBaEnkgVxYR+CS0FlcdGfy7hGi9kQ1/VAHfsCSo3yfZgr++az+c9Y8uLOW73avu982wbRtkl/fM9Oc4pEDq/CkCeyvm2JUtBcqrTV394eUWEmeCOKDBVGrJETDVHQV0MGRR3skP5D8T/HTXJn3MSUVEiyQ3Pf9DiEiwXp8A2GqLp606c5EfxJWTA3go4PpB7jL7zBQKqHredObUJpT2UyTni2QS43FUMQRAwWzGyFfa1wA2AzQ9WP9v5PEEY9XwHcDyxzgbawaR1+fSNg+dgufDey8sE6udVjT7W+gPGCAjK5jpi0fG7BMe1MiuOXQ/wyOcE5JqF8tZcubUc6gtqpUZB7qSHY2Kg9ZXGgrjOdYCXNag03W0wpOjOURorXoV+FXgR8bcF6guOOpSwAA/vm09CRJ34qnFLU6Mxp+Ym33DqHI1cD2OOtEQM2fRGEdC1RR3to8CdmYVrMQY0oKg3cT5mtM9bOAwCfbovL1MC4+DA/OxyIbmN6wYbU5YXIfjyb0sEem5McsC44yrEv8ozmd8CL+Qc82WVlrKK0EKVhzmSsIDelLyKxPyl4PpNWRMMk9Lisf1o3kZ4WQm2RQbBOgYheaT0l3umGvFGqsfijqSlr31k5ejrkUbaanC92qmZpvk71KsyE+1rWXD+cDGoKLGfgF4smekZHrglNVAKvGLtX3+2qMCrhiFXKjZagrGZGrM9MrFBbmgodaGv1vA68sSCOY/zq3QyDmFZGuyauXlsIaHdbggQy6T6Bo9X8WMZxkzZYVRskUHMMmfdKGZpWQbKBIbZp1vERB6b2oIJizolnHVNIHf/8LFD2//mwi6iHGhtBdR7aCzvmmtIJj86h5HiSIKcYkLjOe4h0E6ry4NM8kBvUx4GqIazD/YRxHZqcf+VH8KKB96L0czhFhn6fv8ovA7g2NMUwEPmG/lSsafMwD64OYo+0oyfZOf2iRxb1KjrJ8Qj35O/w1gYCWGQ+CZUOqhgc4gD51XEFuaMrqQeFd3s4LettZ/nukhveziBZ3fvp9iaFPjrFTg3j/Pwnb1gxE83JDWur7Or8GckthsqqE5uZ9Srs8mJxVEmPWu8xknyNTFCROpY7tdYWmVoBFLWMV5YmZgwdMY0sw4NO74z3mAADCUiz5HYYnUJ7FcAh/E47v7B+owMXPR2VFmWiS8UTvUi64FnBQHLWRfBZmp9YCicXcEOdy/VMwdS3jI8zns+O30Tv7rfH8C45V6N2O6j1mXkkwFXbioCUP3JS7pJu6Us6hupZ0r1R7+eh3DDA9va2jUsKl74xR+ZQ95hAHVmj/zziaSUxElXY5mA4E1icSnFwliIp+n/TvQkkEwoGW1FFO4Y5jJoK2ainZwLitNlRRHKiisL6XA+q2syxlROs0+eS9rvBArSjJzBvflAaB/zuQdYH97mw1nVgU5iTSckMJv8G4IhUA1iJgRtRrWNcp1SjdOxt3I5mP0gm79OdlGSFpwP4GNA0+/FGpTJ4ug3ACROuk1k8ZU41FodhWSWpamIE0z45v6gZxsDkOoAC08gKygWLxmlBJfu2rpCwlhbgQxuj0YefGO16SucyRyd3FCY0YiTUUB+6TNmZbi2FTtdu1XQMAJmPN+iPLIRhdWHbQzDfvQrwnsO3mRPHksRtc2sZoVPXlZm0EDmlvYiJ5zcHxYvzh9B7lp3/X+RpVmJnEkoq8iFJfC0hEmXF1C3t8KA8YgCiSiHlIafzb3ViCCEHcPyGa3v8yhw5XR1QULsKwWkj6g0iBC3/Ganb84f5wBPiCiNzzeEoGzXb0VoM+GIMQiJuqua+Zmup0ZiOPgitRkp4GS8wdkehfv+FXrUwcJvuz0xhRW2xZil8bzFUxYBLQ9HgyCDAjB2V7gJ8QiBUHJeFu1NApvizm9IlA6nJqWhmdO7RVyDyGzd9gjjcxI8QrUkhWz6HvLMwZWJ9d5Q0xewMWU63zsm0gMSDw/IZBfPbhz4nQly3cLGAicXoXi+SQsSg+c/tYBhxcQzAQFRIo/Tt2Y0tCySXmtl8HC3U98FAWbApjzwDS/jv6z2nHKkINMrPfPA65JGajfMhOSzvOslJmJrHjxy8JkLPdV35vBA576VX2ruTtSo1dqo3yDOCpVtxhRdARIJftFb+ooMJojEYn4AXjouxeete0PmPzzVwubIIid59AMS8peYnaasjKer43CTM0IYwisRcWYiJobvPcMjxTHnOKNgA6EZqP7zcSi2Y7t8NCOeNURZCvMbRJxGGMKBNKowSVc8jk3UqNy2ph5spQKx0ilAoyH3hc/fCmvebAWjm/aXeoXpX6Ky3GmnyddqhsTxC6EjThLiT754GykgKsJcgIQIxPe0R9XeF5k19oR7lYWIp4eygADKy2rikTw2DHf8H1PUofRg8tl8Kw2sM5n+4e+nH6fRbL7fDhGZ95bYfiJE4NrjYy+n+bsuvmBMlSBRhSnbUUB137LrAgeQiisGhDA3ShdCtga0605Ig1Tk7Ozwbgr5qr8MrtWooHOv1pY/DHvowK6McxJ6L+FgngAU6eyv08WSfSK8pSuU2EvBtlaLi4O6omcAdnm/kfeh3VpwwavAeNudxeBL80DhnThkdFbC+ytIGCvhTHwdiexCyPYanSf/W4vcy1YqG7sPe5vDIAaRnucFkO8Abt44yjqEHipfEDGwq11Ljv0rTu1ULKglEPCNtKq7U9at8FjclZxaTwMEd+MaI0X4T/6IUoHwbopiG4FmA6nPhir6Y2oXw2SgS60mapZWdOy7WHVP7OAjhWEGHyGXAvIqJrgJInhusvxvvhenxvPGYyEYuZHlbkBYq+cJoKYvXm/HiO9rTFkiFe0rfidHEdxCv2AEfbeTXhaWi/XrPSDcB9yOXGkqBugTD35uy7BA5bRSS99nbqXpnLlKo7xtAT/ZY9u+e9qjtbDub/EdSFSGGjHPs5nGkMfEQpLnB7/7nDB3xTsCQvGTPehA+Mizg7a/+HUxAMNDVR05l92fcXp4zBaRA+G43LnP/JDkXY4zmYXR33wWZVscy/+f5KTYM2aJFSiuOA2m2MQ9HL3u+AhXja8Kj7CoAsp0HPY1gf8jsnjHqfPOvPAVC+/6ah9o4bFtVPGz43EQE6wdYfSFpUEZuyGvL4aKoirTOxNhfArgvb6f7lMkAHuj0LBEiw/GWfictxNyLacKiECsIgcNgCrA819ccDkGWitxs7pntFMKuCV0EYlAOG5c7wW1+eRpzxEjSvfuRYdnk2PzNRaZ6rYhpJtXJoYwNQ8ScmdpL6VnYBRQYacaC4v0dNw2Vc/PF8HyLmyJIBsHGxjVdI979OyE+GBSTO2xEfbePl6DC3wTE7rNt8sVk6gnAqa4And1TJ2db7nOe+miRHNisCADrENSL7Q0I3wfSg+byev3lmNrjNcy3JBxIyZAOREGPhes2mQFDE97hRNH2ZdvwPfKxChvlTWNHh8OZWxIyes28T/5WKuYFcy9KT1w0k3hk/JWnbOhpPo6M9c1KUfWbM9y1gtdyh+DLfG6LFEE0TY9TrO6SHWdb1gcxcW5zsotnHfFKddvmfnO5DpXippNFwy47qwIQ8ViFcveDT99GJYadqkRAjbmIxb7FWFSb/x5KHR902pveFXHbi7C0lXKPn8wAFUf4jhPcvEqXFBn8qS41wMydHWjZ84NMU/M6BaChP+lc4J1UON1jf9ZdKqAi04a90UdauML2hfZWzqV9wJpwdN8plrOdqSvEkCVPhzpvd69Blsmt2VBZDnAZAj9CBhw0WB3v2+gXAiKwO3xtDPmRnKn/Ih7KbGTlAiYSVtysQ62p9YGAwdy1Im3Ei7TJaKNc3ln4G9ZwfA4aafsi9FSo9lJYOPD9VCrO0k300X9hXCYGd5xX9TEETvPn9QA4k2BGhej37k1/F8VYVK68mH4BI/ieZuHKDUrpUQoRSlfIXY8J4RGFqLXX4/4/m0zVyyt41/3Ff6OuNHCzG1gyapEAKDwBHmzeEeeVxmvOBpNftBHRLZU0Mqura2NLo1SGHho70A5vsSQbPvPbSCx7Rhqso1klKTnwuWyMTy5uQo7rl0UQI02HVj7xfqzAKmswyUZnzfoxnSZPgjXgCcmefg/KS2NBo1eAiq5IltAu+CNq6G28v2og8mNKQxDTrBvMIozHkgPEyG6snxVXN+dY4H7ejwk/9Va7Dkp0SNyeDMe00T2lh37F/bQX73pvGVTF4jahr2qxpbkn3sVw8aGf6PeeOuO3IIWtFDbJGLQOUINVg5LR4LMe10tg6qrgKaz7d0HldL6XwkNG9HBOvxxVjrTTGNPQ9ZU3UuE2aB9yiQ7gtArh1T+mVNjjujcOAECYTPQUd3eX+YJuZmEMLJNkj1vUSYAOSLa6QXX8u8yuqPHwUAo9wvIoouley0eXpGfsJT5IdWX5l/SKO7Ei7M02RphJ2xW9sEyE0IV5nEvdxyLB4L+mPPcd/UZfrKcX4wxYYKz6kbaTH5RQJ4F53VyfBaiPmw3kpBXoPo6VgMLVJg9mWsWBhw9xk0Mkey1xrkAw+AeZWHkMkz1KtRC63KNl5cA42MeTQzzIgtgGlJUljCUdrlgxGrH+iajxoO0MQN6DmiOq3KZigp864VJ93ekx6/MddEnQneSOARHYXuKYf5m3nXzvBL6DMsa+aokPaSD1RcK4vGWlwePXW6fXK8LSEP6aTpOlbsSEHAUM7Y7zDFcO56d+DpBw8KGooAmebJUJdxB0r30zMsmpGeRn1xSQvlWCsDeFwOjsZggUXtAP8hwpGG02YyeE3CC/YUqtU8yaefJ1BAwUiN9k8g8kpyAlj0JgTer0eNBfM9jwKk+OBSw2OfQxFb95KObfL7YTYObcr/Y8jsOALDo92jbTzhevspJJx9gr2MDrGpyz342U2IFwzdLE+DIvXbF73FkOMeGmHWx/HRFCqpq7hOVoFzoh+mZNWOrzhQ+02Gr/I3HcFirrNt99qZaFERH+LlKn3DJ8juefhtORwvO9XebSNSD9vkWcrGW2rkhyXk9SJaBJynbsN67ED7H07bX2bFlK0/bgpQYazNvyM7f2jbToxBW9nuugUDF+skNCRm/QzK36P/nwhxGxi3isFkQ9+wi8V4+CLav9DiQ3s3N+YyS9d+hnFzH7uSzTuxXUBLzs+rhbw1d69J/YZuLhu7Wy5qNEnviGMvGyMbylkHRKeZd5pHejMAaOPNrIrETzDPfnMPtB9KA3gwW5qOom7NoHPnAZvCWZxr2sxApNPP7sMzkTyZw3crclE/oQpI1fqtCqAGIK6lpat+sflhFPfxgOz/nkKAJBwYDP7o1jlXYtXq5lIZVjKhIvpzG3S7s32raqMmbY0miUL4DieNTFrJLDcUc5bBnsEfSQE10BzzHiOMK22Fp0x8hs0PB8Q/4yn7cmNwb2/SbAt7yN0b33/bT/DRl6F9ixPPlWiAo2uuGXyjw767E7acYz1hGOIkQ90D8j4l/yNV1murWjRmwWT7arfmj2GD4nNxcZhCPh4NlZevQ2opdIZJ3JUsbw5W7Vn322kfxfcbz4KKg1gCW0khQtMG/KoPymqdi50cKIG72aiuoc6PfdcIfs/eBphiawyDoMCTVNPvNFhQ2GJ+bds94qBKrJfsj9n/ia1Yv0RJzVBuPUfRLNFhgpfdHzkhAS/buFnD1IWvgtqViN1ieQ+sH/730i8RfTz+cJRc2K84N5uXu7D4josLsWp5pDqXvNtV7Kttdf1O2nNjpW+Rs08wIBWgKB8+9sw/NLuh31M/rjWB4maxsDxgHpWW2LG7f/PwUy5cVQjdz61Gf1DpEDqo/uxgzFC++Lmv8NHBRgCInWM3nTTvyNIFKh87ElnSuR6e5a1UrGX6cz2Or38E5So/CkpQvbuoApNijkr0LTf11M+lR8Xr8QWiR8ZEq/0F83DDUrEOe1S5+0Mq5nSvuB1gFboazETwq/Krrb7dX+5PLTTH6sMeW7cjMYF82MF3Oh4Swa32lRFd6hDXZQVV/qkJxmK29N9V1993s+mAbBYcPLfGBEbF520nUO085/nai6jzscHxWSo50KOv4FzC1qC4aGJdEod9+zkSovgA/D59myRSBnWULZ89FTHKndmtdyfXQKvKTgV0RnGtkA1OP4eo6H1ndWxCKdEQZC1t25K9y61EJ2DCfBGgw+xiTTxWaFx/q2oXRkL1Uz2RxPsvq9q47ifgMCPwjNKAkLqZU505CJeoQ6uR0UIS6XjPXRJiky6HcyGHKN/fqy4RqC03SZeMM8rZExvFlPGnJE+ED1qwJ9unJkR+5aytO3xA+116QfyFiuh0waduxULO79xrfsAKcuC0PnRqRHtq+/tXWndemeigRCvNer55S/xxUBrUC6u+gVbOzbZNhPH0g3XlS6o3jLYDh+5J4hEtyXoec7h/4B0v4yS5Nk5qA36tv6WEYFoC1jqhEIb+Znc3WJqyUZTyiNYAdkWj33ksaSp9VCo1XVItjVe382Me6Ox69LYG0pKjTxwigOonwznPVxc8vUH2lHBhTVfOOajupDTw0ZvWm4KpC4nbSQ71IGZVH/nqUaUSce+SbQQ19kN3emwCOtTnyAAceW2Sr8BoBjuiiefJ59il3y7rShLZNlk2EUfui5Yp1VCrM51aG5NbsktWPefs0BE6+Y1RAk93+CyeRjuMnCI94PxLXKbx9BIxvYvWvCuQD+UO1svsjbwTtYJeiTQqYbatmrgbCkKrMPFc1y0vbP2A9W2M2Er4Gqz6em6kXVqO+KXUNK94kWHq02e/q97X5p2ln1PWuwI6rFTdbrd/EE7TyvL00CYMd7S284m91b1yRtO2NfUCQvnp7RsZDYBxD4Bw1tih4Dh6m0drwuH5S3aC0yuTXyTS1pEjEHDAJL5zYzy924GqcWugnm+3ueyvFQ/3pA2938G8TspODDLzOQoOEMQvsJgdACMHFaI/1bu9X+u/X/bjasjqorBSuHa5BLRbZddGQUODTc/ut7C63BXskJCgB6R2JP8eh/LRzv5BKVGIKQSYxmU9yRC0cgqnRpLMPloGAqMjBT3XsqPB/AFLcBcpTWXoCAtHlEoQKVPOfFq3jL+pysTgyF5NoDsbkcl2Oc5+DjKyjTlDmAigqLtebKxCU1HHMCzNffNe1BNu0QoDY9XD58m7+b30yJ20uPPM8jkxL6YbLY2mCs9BpByJwcyxJx+RQUC3DKFoa1AkngGmd0A/u7RY7H1NnJCAItVV0nua6FkhzLHzkJxXnRKz8YocUHRCM8+2g1AGqgMM2H2xW0I4AfBhapW9/EoN/7ty9MuHVwR0JiHmXELNfdHwWGpIMzVrL0uRKF3sezRH4WnJDKd8W+EmSfTQcn7IrLGzeotTP3hru0YkGxe9d9FotPrKQ+LcYo+G2sbC1jn7oITMuo/H0VkVcEGkv06efKWvHpj038rS9Zl3HT5g1mCGuWUhkhIqFitzk0/DVyQFimkB20AzEMdhjjCfPynV9b+e45bZv/3JaLzVDE5G3qSv3EAq8kR2eTiWB858qobjTM0RKWJeBMTte1cLTn3tGymuwgjEeEmr4FHoHitBZjjefLdeXvTJOc31RYnI3l2BjXsMJIjXijzq1uXyMosY6CL1EVL7G6+hC+YatlTsccVGjcydixRV8kkbmVkN5Ywj56iTptM6A9ZeglynHx234v2iGStRhXUMGC0J4ScASx4L7jlx5FJ6WWQ/oJstYgzYA8XcoYAg2FxXV7UaRV20urL+bkdXpN24rzzhTrrx374SSCjnzxYnf9lGd9wl5r7Y4uPGDzYfYRPcfPrFPd/4Me/TeF6Z25CG6Ayt5LmMWDfrigVWO67aqv5wYtDRkAN1ZkWDExeYTYRuhbaoj2AlouzIfkO6JwePHHJTr8pdtsnVFDUledg3NZf3b157d2gpbDdurAIkpw7vVm+mAFoT1TilBcqSJztsOXZrr9DiAy8joUH8RI8qoa5F4pePKxAmiYRB3mNWHvpOjRtcARxu1yjgZDtNCI1SrtIuVpax8CXGSRa0RYADN2l/rvfB16N/TfdnmYqdb5bXO+Rwn/4eG+t0O2zQepbukbRmGEHVYH5rbDp6sHqL45sniIPmVu2CKHCusz2MN+JahEerR/dWZIyyh/W1xDF2U2qjt980Sf8CA2bfhWJZaqc2S8UWuNMEyp4jLf2bQ0nkbt3un3xdL4iZoJ7SumkuGK9G8fJpTJc/Nl+H5//TlGWTeNf9agzMx2y7+slk51VkKvVnd0pQ73/5ZscWAn0VSJufbCY+xt1KX6oJ0g7ei7PRMHU9edAGP00DtA0IjixiLy831R+9+mY3yG8eG4VGuWuiqnQoD4G1UZrOVhth30nBxsUvkLQRmxZaFRMy3cWIdXAuegtfyTy1ob5Alm2YZpSzlWfJqNW32kPfs6jvQK73HpumE4l7ZnySBN4M36BougBBzqCn8K87slfrnGQJkMTPElfRzxjz47aZiLcMUME14lzxvjC7FFZOlG43AoaJHIEE0kPWQh36CFsGfmPwZKlnylzT2tqt9R3HlVLhJRt7sci7iok5Ndl+uevhuW5/Q7fxC+U/EFxgNRK0kFaSWg34yjaIBNPsC2IojP3ZzTp/N4A4YXbEtxs5/DaRWRlxY7DCIwv9v5bI+G7vwe6MznyqnBRfaIdNRnz1HjfKo574SO3+XEt5LY4v8C2OvoxxzV/1/ST6LDRUW9teJ/I0rksEn0ct2ynpFQE+Tu1qJRZLu0G8yw54l+Nc3owOYyOthe4LOR8UsB8LAnbB9J7kgNrnVOeGU9mrgV58Bvvzgg0eefETG4z3l2vcgR0LRavFHVNDuDRdRBPf8nlmcPFZVwFLykcoxMbz0y1WU8wIIE1lii2mpY6qa0mq3KcpW4KvgTgRJmSunm3KzvKNdpx3l6qWsVvIGrxXmLnuHeNN3nlURDM+evbEIHZJ7jrnWqWOoXqCriImvHISX9te3YceUW6tMGiv3Qfnub4am4jNp6HMBZ5kuN+SofrzIvYbYLeJpazExRU0dQipIPGUpS1bW9J2d9VxO/o5i9IsycFnsTGz6hFyRg38QuNxgugvPUMmIDCGpON/UkITF3fKtFXZgMrKLrD4zmd1xOl4YZK91d/FptPEVTVTh1GQR2KXnxTWbnW5VjeJYwfNZt4tKi0LHPw0oBalptCj+Ff18cng0O25EEhqiRQ05nTDkCxP6hgMy4jtI7oSk4ELk6VHcSLeF7+5iwyFFqrrwpEIWPRjgWy9hWMcn6ypTI1Zd+Y6UM3dpoVCxePfbx/sGev+QXtDXMDHEcHSmObUwmnwv7JBRP0XjoeoLC3tsMGGSevVpjQUoyZkRKBz8W3xyU6scU/8oc8Bq9uCMLmSk+O009y23wWlGs2ukvmb/R3GKjPEsBN+2QGBNesrBbD9ZTpAYKD6niy8WZHvD0x5pqlbdWRxjFjokDErt0+RwxUmWTzXe+TWTYlB+ad3WyHXe3HWq9ma6o81TdzgSRDGcxNw7tBQMgWsedCdPZpLlHw3l6z3yraUD5kSqOgd99jd5+nLDj0Q5DaQAy4K0yVEmTrLkTNiARXdntefdp3paQanCZMKRe6zp6S1lyZeeHjeLQXsPQwd68jDSnYOTJkZUFU0nbswlxu1oz13f/+Szz1IlU0PlHzRJ8m0UUESYCFYjh9rVATlv/HM+sXa1Gaq5NlHEaillUWZKOck2k6DpZcQVUoyh798y4hlARTccbFtV9qyui1l0/BxP09YgMB8msOSYCeaXCUqfaoSgZ2VM3OiIAM2MWdefPg88v8xeBdRHF6HS3n7F3TDhwOwkNy4XHwPLqwEzC+L7/i5VZF6GtlZwZ7Ay/bOTLO+7I46HjxfkcSWlSt1+SEittqNWzbyE9czcfMT5pIysSGQhRnPNN79cApjXT+C1t+J0LwI1YAwlJ4fqpehtlkHAOjZ+Ht8XaB08QWV75lqWyEDylFApUPd0uyVi317pR6rOoD41qlIjGuySsPqa1rObHoGKhD9DCjST3UjXX7LAbDUHZN87cEFpjiPX/K6AyfzqylK8urNKUZwcTewY0/kS5Af0voUajZCsJzIJpgV+z/X93ETTs3j9nHt6YJCbZ1ryS0r0zwf2bUzQAiACF8M1fst2IL/30b9fQ71dWQAdLImUCOnHxbD0p8t4+hJqFmz3PTa0ic8bxOds8nnFVtPDPz8MJ52kp7CZS9Q5SqS1RQjJsv4lkDHmxsTBoXoLZ4EegvZM6lvVYicfdSZ8PGOcmYG9JT+TpbtSZBgY6KGGjRZKwntebVUk2BdNDZop2kseEHNL6ClQJw2mCej/HnLE8BfaHKs3Emq/mxG584R9vMnWcubD7w5b+o1eH9PBQxp4sXZnXaLFFdmrIDIHNz0TQnnwFXQrRWOcs5X8tA1Mb+l4ER9mK7cRkzdPvVAy3G4vbVs0yoXic5I99V99bebrP0wpfTaTQgO+6Utv5ovx5akP3YRZ854s4pQy6L9f43TYYHs1chvGfovqcUwjx5iAwAyJEEbNx5bFJDD7WxFvf2m9J71YHYKA4K2+Wk6mNAn9vSnQArIW+UyI6xtr7DyGQa6sf1pNGGVnbeSMfwmCgdqlZFxuaivEhRwANj+XWhKUpWFjzQ84s5iuzatHpOdHdRv5+qVL38IAizQQ667JN6EHMbQ6agT+YJ7T1QYWPS08U0sdcaNh1C5EvNXxmo+NZiy78S1VOt50HLEREYdofwfHqx8hJY4QQOf4B3JkPCn/liFkqocY+AidUgqdYxhjGPwNj1fRStu3K2jWNYZS7KFUKRM115PU+aKMKgz3LQ3JlKn447vywriFeVEfdz9yrBdqZwFzRBeakL7zizB2khcRIXkUskk4F1ArAdquJ3onReKfgMv+Q9pJYxMcj8lSHNEVHJVXi4Dw7B6aSigjlQZS/A3sS/Y+I2BvtmI/tF4/nW7phOZo/9ckMhQvocXtW+75smpMc7KMtI+fgM2Ql7hCDmoZfxXBBYMuG8Gu7mvNdr2CPaP7hKilIKw9AQv6lzM1ddQb2Zlf9IYNPe2LvZmS+zyaoi3QS6ZcZVeO56jfjux2BoE3b3yMupZ1FVQav083k0wMrzV+byXQPDDr0fIKyF5at6Diu9SK2onUqhxlYpOM3od85lkVM3WkwjOLEO/x1lsJoFXtt5vrRaXSxnmMGqGisqs/CEHykjIRSnogEPuuBSDAi+BgRu1Tuh+hMygOHZ6I6T5egmBKhD+QGT27Q/Rfq9GknlHvVoW7m+XmlRvBkqdr1ZutSEEoA+uJe0sRHyyQcGkqvNbSDfoDOckxyFEpIakWaR0tu90YNSkc0fJ1cKlR/Jvp2s2pASqwbuikAsabGoKYwwLZ15ZpbAYdXo/jA1aIfJzJ5ks2lbhRIJR3lp/hTSVNS7DIqFAKJEJxPRV5v0GJuVA/5xEQCWmYrRu9BTu81bmKRxN4skUUOhltDYrf/puVJKIBeZa1GNjhrFf9gNNZj2QOviqUkD21xaQ0hHMAAREia0DzB3Bi2GQ/0AkhFD0XRYcC0kW4lBb1SmgHpXfpltX1t8Dg632GAqEp8PTXg2FjEmhCjN+h7JCXstPYjrz6/hHpbWeFvHpUbQxSg7AK52Sffg+YnfnRyMEs5HRNNXDBgjrTydPIIiaWO1U9JM3KKaRfuxmuln9g/rjXvSFpVvP4SjcvJpODnokpEf0qu6vw/0ATWFsXyyfdG8T7UOBMOfgSyeqo+zCOE8ZApyMjxrTrEXDgP9luee2Bpht3Sg2RHsTcZ9Bv+HZ7DK7vw9ba1ZzHdOF5UjUsfch3KErAfy2OBnlhboAkJJenjMNxpPf7VT4D6tg+Nq4wTdWnpAkmlrgV6HPOZHFGsA1P/8yYj072JXQH7g596zrvCiVdMVqJyn54dfT/QnCQzVOymHsC5I2GgbOPefAO+6RlL7uZkzRjxldadHF7zcKXym9Vkmw3y5nwOOEyyDJLVQCalcpfWQOA6iZw6pcnbZmTOXfT7kz0A+DfQssfES873Kg9TaeE8NDMeF8UwfrMQ6NcW6r6WyAUSNTxB8D3dT5p1jlmHggMHBoHmGvFP7pjSXu7HH8/H/Ha9lQknYRAHmywWPKaRnGUSHLGu2p4fmrmSl9q26Q35Ricp/TS/B9krhHAoCuWSsbwftnPy77Y5WY0YNibD9Yl2pM0OVjc7ZFR9N/XG4fdyLhpjNwBP2Q/JeRFhKmz7N4+Rgg1CRep/7rCKxgNkZ/Ak3ao49NfD1ZeqcT+yyre6wmTHZ7blPbGMQNQzLCG0bVS/fA5xvOdvuPkvlxefMrFmXnmDOdwzcPHTqsvouyO6tcYxGAX2BjRu52cJ9P1W1thcacLau0LTen1arzH9sPjtPtnt4/4fjRblrg7s3c0rQIjYho7lwCZqTjFj66liM3dqr2bVnUbt/mOEh/H/eDw0DvXeNbqHVwcLOwU6U4AE0Rx1xDLsG4IE5ksFcLl3z0QMdB6eXdZ2t0rCk1aN7QnPBCHqQ3rGD3uWYU9hyRb8+NyZmnkdcJFfwqrYPCXhGogR5XtZJFdGUALSfGWho+Yur2IgZNPZQg+iwhuWwEL9lM5AIjuuYH5MwmOpBNvB0yDhfApGxxuBepc15VN2VDAmgCcn+fKtYEvHanjA5AeD9f9fE5SEAop1Jdfi45ao56x72OB9reb2t3KHP6XEcw3Isy/iLGMZMb+O52aPOspsIQBdPE7dyPldzi7mSjHqS4ixDmAK5rfBI3xnjvKRNM7F5O7iYH/2+F8d8JEPQjI/LLNW4tgvxXK5rjyCI8k+KnPAi+C23Kf9s+4EewlBtVWq6rDoEYR9OR0gGSHY5aJJU5qeV9aKQiYnmzBn7eWO2WE0UdrIDqdsgRu7xmzOI0CS+mo7krBIWp+RETOAi1oNkWEYuwY5EWpFlgkL0yfL7XKauuZkKEx+cN9g6q5LDNtvSTIUenotHKI0SWzAUWTFBwF/UrsKD3p+PHSBRV0sKNgT9gieSqpAp9Cm+tbFOq1Cs2rtRtaimju8pY2T1mwDJr0ypNli7MBYNT3M9LygegKsggUI7V1hIry/Q/95dwyUTmr+VrhvfQC+ELBHkViSM9hX7jNmtMkRy3Ny5FZartouW6vSM932DlYsHJo3Ut2k8xv6X27VdkivrFxaUcRg2l6VgMkGEcaeCLcJHipnMg8u6cNGhGKqZig8FEd3+lCNWR921AVj0h35SSRsRAnl0QYlD76owOWEEsMA7VIKuXZ83Fhfl8xOMONNQTQf0JYDEtKXCd6SH/sNMhSTOCr0gF4kxTZKoafSvjpOO/fDpTjPCrii5EURyNSHz6b6gJ4lLlF8oZnALVoNw12vrsJg7PCYOTGCyStLORVr7KGM7JICYDDLCVquYK68K7trzGWz7NLQKY4edOnHT0M+3IfNIbVZsbes+jY8T6HBIy5bzAIredtAdiIhoPqIpORVfOlGUSfPcmftBYKRhJsN0sjupd5rSVx+7rIDuQLy81dPcf+2DcICcgq2netVxEdVYDR6OF9ukd45l14vEK7OSudczLC7CiDLTYiDc0JEyZWd6PIRBm2zbmquGKPkW17v3PYy7VIQZ1z5jqV02FMHnmHAgW1J1aGUN/Ur33LfwDjDHnWTBaBskCqV4EfAirkSyfC8efVCOY/jdtnop7PUvCbte/atff8W0H/uRXdiAP2lsQJkxZx5VyToxhGk7+YFJOdDN9Dh7zpO7o22m2H34m3WDNW8wructpu9brhHQU/YSJrgNaTK7DOqpaZUA+MvWGael9OiAqwPv3PVekvMFPCws7W0LLopkYOpAY8StYItpig8VhMNYRF6MCJ2Lo2ckyuKbJo3I0vOI6UEUt79i/Q+ChcxQtIhZae+amnS37ugpsuC2BJzdj6BLfhANOanokjey6d0tjcEe7AGyz0z0qmJvQ2hndCFqY9W4jVTjvatxvXSKO+DGHLxYKa9LZWf4JrzOX+J/aZWznuYe1f7mREqidQ7sIx+OBnIa9GWJLoey+kJq815xbXkPIMldZ2cu1uN5KPla4hKjng+uhmtcgJNqmhmU3/ipEwKti0VVGFQSs+e0Oguk0GOf7WVivoAs3JASSVkfpeFIDWf/MWjIkKcMycFf9DAz43qdvh1CTPKpVao5yk9XexfjwwnzxX3Fn8wC04MALnaFuaYDW5xepBxeR8SHxHLIuTogRq2gHbxlFKctX6CSRGrxlRp+rnGlvCZYXCyoZTZMII/tdXdwHvopX3K3ss2DgaNay5lNVeNQ4VE5XLyNVNizOvmNHDkCNv/WrTqIxX85pFUjdrS7LKfZ2ImfxgfkWLqYQq4ng8/JRUKuqxAPXs0PawhWWXxsZG5QxcSEQnOcU2KkkDzaEF2qQPk+iIW2U84+6DltCVwawpFqQh5HR8ZlqpcElnSrgwI7JS1z+8scnrB01sWQPhL6pzLxNUXsQXaPooX/rQXWEt81e1xJ1iiRccF5W4VM5+1+DZBENE2GowUKtv45PxsoEKKzQGmvCHqBCPl2bKN2VlJ5AhIwHcWIVUPqW+SGs2/bip3TP8HpO6zPLvjgK6pbFSk9hv2SG2I/RsdLu0ZbSyDlU3YfhNmdWtsOcQOup6cLKeF5LWfykSz5q3cJbV6N0tq6Q7cRrrgRqPrZVuh6pulAZuyn4TT56K0jpnyYWEp+vK/B2wtu01mCwOesm5bns+4TcJv3r1cR++OaQRUV0LoZvZBFJNtGSTC2NM/EDkmQyv+TBBhZ9karDnO0+/w94kaHfc5Mxiw1/gtr5Vm9vHljOISH4Y5Kr80P3nEXq3x18KQygFlKLTKrLTCd64QweTp/Q+bEq4yyYu3XnoCHd1GN/016hJWQscZdwpZf4ESNKTlKDzCYt5jU2brM5q+LyAeG2j7n4ZBLMme0ALTIy53OSHhhXxnG2cksQXfi2AT/creyyya+n98IXPk1PZYeAxhB1fesGkAKJrMu0wHyfu6G5kupxqilprmtglGnO2QDJ5su/0ByeFg1VOzPTSguvX80gppefAggjwaTeRGyGDiw/KSHK/DSrepjBmtVjdGTinV5s/PK/R0zTJsoQUmti6PrDyloHF9tEVzRzn9vG48q4GwzVWXZfC/1o8RstckA6cxDEJihtPi7kGhqWP8wGEp0CLyeQhKYEKyTJOSi0FGONltzvWMMD4YD0ZN+wUVaRIf408CBs+3V9qasNBbAJ8ywiwMAjBhKHAmcx+qcy93CX3VlRf9Avo32xdkVRFSBWHSRbkPbuagEmI2oEI+QsGleexhoG4WLL2qRKJcJC8YjPcAqP9fcUpnWLzhyHHx27m6TC7ekAvKq/IOnxoqz0dj1bXlDMQtTTqqGZ3YNWfIM9wHNUpZXYDh0fVXfAkTn1u2xZV47+ZYQ/d93jPlusdEJ4yNWVEM3Dxs5/dqlMYfC2aHtMA51fku+n7bMDFeGx5Yt75X0WHUcibwSeZs+r/jxjCi/6iGyqvwc3E/7Xc02F7boo4PHIpWKYDmAq4LXVmU/EjDc+O+2rQKdyJbcgoh8HiwcURWpIQy4bciq1+hW/T8aTUgkkBGpNekUlT4zJWsyCSJ4SffIBz9mlsuG/n9KYF1SoHDJGeGQ8MiaGN2PtT8DLNtD4z2F/rFESUgGOyPM+nJpl7JmlC2QB4gFSMVlHfEuHNe2lRW8s8lz84KTMpEUSUe9a3h1tXoYDyCU4Kz1gUJucqoIleR4/umlYS7bbnEt2vyz84NNAPQq1lUblyDJed3yHHOIxJoKgihjalSjftGxbaxU8gREGudir0a4R0wEvQfLAZwnrcStI50FPN4BE/Jqg5SkgXW0gbo/6D13H2s1QyKxMhmeytstKadrEK6jfnWiwj89ah6lUjPDU2Gvw9BDMU6GOyPakojAKHqUo3l+RLr9VMO+CV6hRr/11R10sn4MMSMurZRbLS7oCgAVAq8rWybwHfkLpI8ec/Av75XRSVzSy/mKQe46pIB8oYnovBUrXAeCcpSu1OZHwnRxGvzqGTvW60KRmlKfoW6COA5UpfBpO9hNWu1CgKWWGlDBBBB8SkttVTqBNoDho5rEflh/QCNFGMc9v2p7AAtlTMc4Mv4vpUXx7VpkTBaO4daDif9VV6pCPaqjb9Oub/zJaXZvPvgteSWWIdl+2fn9joYLor2fDNyYWbokiO3iQ705PCcJzTV7a4Myyq2PSdYXDACFC3nuu9iuUn0+eoJBWTVhOBd3CRsmIqqXSqN9ATYsB1OQSJMaHRPPaKemhPYmksU6tF29kW1/f6YfPI18mnzlx0MLlsMyXoVMnlHnOaqyADHQ8S6+Qpd/k6VgL5lcWhPzrDtpmzPAthyC2pot79DtFruDezstZR3pCrj+vWUi68Bqe2KjUPbzdNn8L6tCVcOkSABo5Ic/GUsNElvusAKYvWtwGTURJc4WV2ZsMyLG1coJJCODa0RBlfP4zhCwdMml5IAxWrZoeLE0aETbAJYB2hRT1SKHEY266v1LyoeOFALdW/iG1YcC2vXwVM9uPKsDO38weguKrpCym8iT2/rhEhA/aboaW9ytP1JblAYmTyDAN60bovFccf+inH+xBX5BailUD/Kg1JgmJhwMa1PTBRGg5+AbrlGLs0lBZmMwwMbt2k8xW7X2hQCnz+cbBScLDsZhCcqjJ8NOYgCVnjkRoe71eff3MtCUKYInlgYyyWkxHzVUaNzICCJ4inLptHPBg2anRWrMhsbk+c7gmzQL2uiU8U21iwDD1lAerYGGkcp/6SM4wxQdbOM3mK2oLNzoRhr10b7CFO7QXYVzdn+RxYodxKacyuQaO+wvYuLm5AoG9ZbgviyFgl/rhnffBfoDkBA7zMojMRzBgyWpJfs2D7V60Vnwj73kce/E90mYGpgxUcgBC+lnB9k20BaBl5QzVN3nN3eOG4mQ9Qkx07X1zzQFVc+5vha6vXjmnFRg/OvQ/SzcuRCovDRUyCZgS4biFfHkfPeSK00fm4QWlUNQqKbUhZoj0kRknVFEszNd0EboG6kvhN96RE12US067JqsHtDGVyltEKRh5oOAo8Ll5nkrTc0/JIdf8JWVXcmZTbAxAfy04S1hhgyBB0PS19SF2xi6MVFCf3DthmkUsVoazEneQ/xotn0aLdwdMsPOqdwvgbd4zaEEZRmUbHh0XFTk8Fw+Nnk1kcVu0aZMz3NAC+fKIUK4xXOyZHl7jDMGqHOBqZvbmyeYAi+Xx4k5ta4SiuKj8AtT0/eiXFEHoMNJrs5IPpt1Z62jtvAopRE2LtXt0+wnp2B2jrF84TzB8+hRHxGKbgj/bhUZAgPk/GHJiZ5aW7q9XU2T7spF8NdECmODiEKIYTVzXrIKiOzsmj7LTXKeqxNtO8eF3/d4aLF1D3OdbQ9c6zhxvXjOoIjVSfh56HVSbaOzaoXbOgvTdlsm9PowvWCPWLbmr7M41iDb7BZRfcOFlYeZTM2OIwK1AQqvAbwFHcbIC2W3H8Cxci6ejm/Iwyaoy0nYwMmgtqzdM4mPseMjo0yeCN4ulEFgxA/wTu4Bacgs1D5d5I132urBJZF9o+zfSGsVFFhwzarddMjlEG4PSdRj+lqt0WzrIxJRE2AvQ5FuocpdqqLAUYqaOaWoCGl1vyRTR/Pe5ZumFdz5iXHpNmFLgtbZAthmXiiAS2hKOXPzaAZ9ZYaKikneD8lz312iuqSEQ6l8pVoCs7h1X+KYIQ1U6KtQo1YOpCefMocgcvrfmdC6zTYsM6n2aQq6/JQTd2wfqO/DbI37LGMUfp0Dde3JIlccoiKuiDf1S8fl8avZrGkIylJ/aNtVErjIX3lQ+ZpbGiyH1BjfWqQ79c8TkUOAs3Uz4jGPYgtbTfZxQdX3n6ldz32AgnSS+1UzIjnd4RZ2SxfD4LLsZ5YvlXeGBk7YBFNkOkj3Yrmz3AkeQOqcK2YFK/36qjkcoW/WnqO6hYQ2lq6RNtIcuwZN8lu9HCZBn3ZLVyWs5gXhU7V5n32np7/9fgeqPzZXMirJooetxUsA/y+/QVi73PkhH6n5TDW0W1qujx0SYVhKg4ZFIMv/5cToOopkGtGvn4rF86jM0K98KtXtjK3teDrcyYbL7ceeYnDR1XQJLZgWVR+k/1GjshuKM+Wb2x3+9LPhm+EyeAxtVmiil5zPjz3C3NKxOv7g4DLKnqUhJV9N+Q+8rBLZhgMJhKAA5B2qYmyXQoB1CsM22zNJVHk6Q6GFbJUX/uKNqhGw5KD5srPoSDXhaIoRrqxksg4iQ58z2oGl5Kpd3cGwSeHVJCHxRFUH5eEdF2TQ3xYOo9XhR1ZD4VliIn6G67c3ev+4+GWnAWpOXC273TgmdZaeQWVV1RyoAxHwRP8WVDzA+hn1iSn0PScRp4U2b3SGTkwfLN+8F5CEtWioYPxRupbhpUFh8DY1d+828IwGMMIJkVcOsVsQTgD0TeSxs2Zab2SHwEQxGVw2WLIZxH5c3EsY+pT9rG9tubNNTSpWKjwoAdAAgq2oU2iqQgPfjY/odFA9yRTu+A7c7yn9JYlncyO9R3X6oQHuMfIQfLc5MbSV2OtmTdZMQ5VWqPMRdqPU1KOizDZ6Wsj9gxxJh4RAp1lb677wvIhmH4NgHS12D8wBG1rTr7Wx8E/jfE+axVq5hNkTy8nsrg/dZ0dwGyenJER2FSQJwsz9qyYUdJdYQ7jwCz1tZW1Ftaubi+OhxkukmTuzrGhcJfuQX+8NwRM3AQvELh/rOkMRbF977+stCtypWkD6y9e4VgqVFzEoFMTbwLuTkdFDFy4RIAFXcAsRHEoLIqHtMU7Zzh0NlDfcYFrHEkpLB9q5OZ4Oxqh/yUDi+XVAxc/VMGTsbx2KquKZNB8okInWN/sXlPvKSHylwScGeKkMGiKv6LR6VBaBZfgHtpTi6K/KKuMkvRB6uleqpzvE2yKOQcWXnVu68DVKbdQFv6iWKqPHqw8EHeacDmNGE4uQs5PJK8hSbH53VQSaetr90skc7u5qxbyvklk9YGqFKBMmrnA+lb/smlVdUKpxYNd/nymC+GXmWWegPhpbfChIWs5S5vId7dVCUWJ1cYyanW3TrAYx2pXZxwb/0afkAUxIQi3+0y8nMJ/9cuFS/qtZ4un8ofHmEqZnI1W0Bx80FAZRnLdu60rFuryeAFZTwKVEuOyB9MMbWT14CCS11pK5xqGwOkl5sVoBdKk9+vLzU6tnJ8+tVhamzreUVqthL37f7BPdYL5CZpG+Al7g8te+D/L3iisBNfNQgL3O1aHxGC7CHV9Ga8gtM79zhYKHhFDwJ1+wPLWQ4dgsQSPPbpEg3paz61jEIvBBizBmkUsawaWc7kzG+131b+uXzKbmB2MabGX6Ojx0G9NBW2A7GJAhc4qAlN19GT5KgFvayuEjT5vBoUEuC6ZlIoERGlA1r3WN8Snt35AYE/nRAm/Wx3dYuRATQTOUUSIV892gHwrt/rhJexeglEZ+nsU34cNgVaAwbTkKPhQr5aEHEXtgxh7GsidmhRoiQAQvfuG5KG73y/pbyzHLy/ttDzsQMKW7kj6Ilvcg0hd32TQaZN6NJL58Rf9qV2IHnSfvEpwuGGSTTWW2erkxzjz8wCAjiV2ih7BNE0HV1ym/u8ropCd3gb3HTJYsjbTJ7beQny8AlAlByMdLs8f3aVrMskAs2wRvnpL++16C9imXMzSNf70xhQ6YPHhP4oI4Tkbir7Zqp4Mw387SgGJOkgq9QHNhd2P8Nj01u3NeNZV07Cf1aLplLgzLi5nEjtJyB5cx6nJVmSdMYOjBELfmxWy3HIGrnWGohEmLqCWBarYRthUcqER4ei+kOE47SB0EVKvAM7BNMAnBuBrgN5nul+IvMlE6hpoUiNJmozy7d2bmXxXDRzSJ1K9VPz6iqWzXTPZcpLpZhTA75Yb2qEMKiWuRNLhQAtPJMcH4eOKXmzMBf9/Sbq62cnarBearLJ0MPn6JB6dLXre4aNU2j1IZ/ttORV5rqKJto2GdlVpyPr49brjqDjhz5qyZ1qj+ZbicqGHQsZihMh7kfmlu0cd56UTzR0NzZcElCNg0mWvi8+J5tuTG9QiKktCBu+VH8P5c1r0uXcRoY7/uUg4EQrG2vXSHaNodqDCbAM59qlbyxSnQpSO/fY0WzKp1nVpo2yBrkOXeauyTHEaasDZCt4i5dyQwvaSf5Y8FdyQBSpP9JuE+y8QgmVLr49fXIQ73gRRJlYIkV1D7aHv+p4ZpBXevmn2MJN2kWxZ1AxEHdqOWkqd8vPbc3sZfG07lXkiS+xawL0PujI2+ANeAEfjyD0PZ/IH1BQ5dIXLu1JIDkpBKAp/MR4yWVf8khvOh/X7zqW8RvxdDnJRMJ1e4NUulVqgw4K6M4HOKiq8vC/oZysUwGhmPp2l4emPVPk+SqUYMCuJrqT0ifdsJJ73XyvZM5pKNfkRzcxfZ05ycmFmli6UYN/yEacyi5Y/T+PClLJ5x0R1utxB1Gl7jXqcPCMNrBANAX51ekU2E5/R07fdtkHTQov6dOj1CybM3aI84kahclYEgYSiKCrZjRw84nspnR//jzf3ZgM2kPDWIDsDTNCiBtu+//he1Mc6lErGIJ5fD6Mp1zUsrsO8ZZSQp0DxM81mzb0uTToi3kB9/ZdZKfnrqyoJlUBtvMZO+yYkYAdDpa1x2M33o18tNsmEbe6L45q2Sgt2jQLEvdyp5MrVHmKOeEg80pzXZmQqbIs70I3bfJ7cbj/7GGkS9pv/QFa8Qbzmo7+eMd+cJQD5uUGZ6nNUASZXFTZT1MgS6wlk6kl3S080h8IOLFutIf5RNdP/A1b5N6ScCn/Q4T2+Kwm3NMVFhSBRi4XiZLdZDOuKmlIQKMjLKznUuBoRQzhfdNRc1zSKZvgGJbVxxAClyPZlnjxr5Fj0B1sMfWkLPoLF/+pJHECAEaeKDNn66Cum0/IGkj2cFuCklDLXXdFyqWNkH6INQb7he28KK9AY68tTdr25ZfXpM9dqK2ielVa0/tJKf5dBNTHi8nlZjFjQgpV5Xe4eG894buktNLh7G7mfbqteRmC39QW89KAuWo2nj8V8d85AWf8jkfH/9mlTzjNKOSQuURc4mIgEynSGI46Kd5SRpbZK5kXhB7IRuUTB2uV20glpPnyjtFTmZ09Knq3Ntnk8H8yP6MO+qoBDPm/CQiYxPhSFzQxriSq1SE6IgATUY6yFJkwXaAQ2cIYW/G0MLjSA8L9paHCGtSRp31D31ZnVVCCS5PFq1vDtdNye5d4o08yntNtoWsspikDtU7T35mfLOpDVTlPyU4HvOG/tsQ8ib6IxqGuWrKZvB5zjYWRtpYZECLpn1Bzlevr6e1rJDZIVvcGd4q44nUk3kzBJBXqL0e6gEUNRVdv4exDPsQFBQoASE9q+1DfrRmMc6bVCyc28h4xXtMySt/D5Hbsh5hZzrRavpcTyYJSzLjUU6aaqemnc8vA5QCTW0oBSP93ulHkeKYORKK34dEb8dGxUSdLDhMY0v3fMl9I92zhZUj5RFRTa8eeWkHaMRZUG0QJv5bmShb6vobFqglc0s9kkn4/gsTwm1WHQ0XIkhERHSl1ypRk2JHgHJrCtS5HkGBobM2jp9myKKGG1hCCBXGEg6k0lyu/N4ququhvTfy5Bms8JJzBBH8FOO09J2eppRzx1eFeR5wzivv6GgDoNGkFjWQpnDhVNSVQ5UOue6UXGnViVXgUHOkhMiDoGERz747mb03y5iVLv40s6bxgU5wl+y8q0dLSSfnFI2itOcNWpO3yp41J0VmNNVt2P6jrSQr0yBUhPvnMoEnwNJf5fznCOk4wYggwzmsXpkeCOSx0IHTKfYEuCL1zzDZ1N+/eBC6HNNWXtR0PuuRdMs/3Db4QWwDDQrPzsl65dRZU1tBk0Va2LunTioydaR1Yil8RVa8l53K4MlyR5L8NZzP8BWytmKWSnTWfnC+v8mmuqdnCbv4Kp/5WnmVL1sBLEmoHLNISDEEy/BoytKaKlz8uAk8NzUQlXvknWHn5Fq3Bo/nc2xIXNEI41bDKFjQ9QvlweU4/dXwZThvlo/a78k+h5mxNLH4j6U4yP/MmVrhkGOEq6dmxDHLQqkyeXv1CAxic5HOk793vmrOpkpyvKnpiHIsNzzk8xUjHktM7+KEeza6vjWIyr8b3y1++c5Yoa2bU5GEsMNQdZxnaKOx4FYqjVd53FhJk20l7v48iKp4wH/mOy9r8/zD2Ju2AkdkNB/hPWUaf6WhI+s5TblFSZUFe9yKQb7LRsvXkuF3a/PaA3Y0QJ5epFtr02XuvDZYZi93c6I6SYMosxNhgI0kpHFH668kEEsHlk6T7VDdz4d8jK4dhLEwaIdvsOhHPUObx8fI1EM52r97ImSJhMUbTLJWie1X6yVosBX1TtEfVAOgKaZKEqq6w5Z/WSdjTR6Ak/8rnHwvI+v59PDBl6AxHCl7blCuBA7CeOB9LhSMrLTYfPK3A5dFp3NZd3bC2/uOGrOcDuDsqWbGvSoavmaIKYDo1z/7mq5epsMEXBCOJZ2tLUZRcenv7htPq6lKqWF12Hxfy3UkAFCnoO25+PK4MeyZ09IrMoqF7HoEzckbRP3JHOeGSdYNC7gs2NQ00castiZ3i87alniem0MeHd///PCtvx34hwj5gJO+I7aWctx46twHhfu8ipHBeDM7MD1GVSVitIw3P0JTHg5qdzkFrkdmdC+vJ4Y4VGAJu1BdlAnOOrkH2vJ2puRlgkjcwHLWV8oKkrr/0S58CFnPtKc+vZCEZee4o6tkCr0+7RMGMSK27x5QZ1H9dnTQZeDHBhr4bscbmIfnWMu61kxV80NVpZr3WfvN31pGv3BRx0n9v/Z6FTAf8vK8tNZUtx7Rir7dtgl0zes1XI/mUJQgAQ3UNkD13Ta4vaShxqqwYD8Fken/AbSRzCaWTsJiSPoYAyp5irTqrrwXA8EXRGus1aTJQ9QgIvwikXL1SooiqUtnTdW87xdd8Ufxyt456osfkctfsE9cDKAmN8us5yzb6MKonpnhe5VyU5sz6f2rmkOpxLcIqBqyXI60+bcV0VUdfJEc+O0YdY0mMqxNGZSQ3+s3OnKvMEKxBAvDqJ8c/43TZCu2S8yEEbOe5W1bx+8PJubCQi0ZHVVp0PrzPU4TeRmKW7zldDps7mN3GNucMfiv0ZkhuoXpBdVULeJ6Elca1OWNgz6G83r9e96bJjm/OPZLDSixtUw9T1FfDPATeIiq4PhNG9m5Gf7IaXGnMX+9iEz09liUGmCVJYTzxd9zXoTHV5fzkwVvM9QjkLfC05dXp9BDlyP17ZpODGUjHIqtSOcUgbU1/xYbTAZUcYkeaUsSkfHESIB8O2N2f5HVrKhQ2ecAjhiR3LH7p/HWsvfM/nI6iJOetHxs3jLLpfmGbyAqNGxCFPwYOfZiaosHDNltC8A45wJnwOjabEyIv00iNPHLcEzGf5pHU1TfhyyqYMFwP4nzIqZT3w2RjLPE6tXgeiwNkWSki5NhLM8yLILV+KTofAbKZxglgDgdsiRl6L6WE/JZsP8vbxEv4hvoExFNBbjJyV6J0VCg22bN+OHGOc+66EtvhYrJ8yUdsObbO9zyh0Q8NzAq5U0hd8Bc9FTz5A+2YBNNNqdJojnG8DDgmLEhyP/VSRa8aU2J4caNF6daxoF+yEiO9w7tDN5AsB3nfUerk3o2t8iwinFPZhHQrVq78ruBpgZX2r4eOVEac7bENUQ5/LqWOdkuUX2nmI4m3qhf7ZC1fuYWcWAHzBAMtEYmim79kgOiQ6kkGhGVIXZ4vUPP0USlil3zXx7p0XC41Fp4jnLN5qjePCc67aEZ/1DcLrLDx0DWUPAL22+uYQY0ZdDz0fN/pcuTxarZ+hHQPHra9S31lLkE7mWvelxkHLsAkLkFneOKvQWExOO6hlE6ipO9GY2Qm8k7vCQR2oyEMjGbAOr08sNCNuVNq52qHRiRHkdwWU6akQJqa1CeR2ZQST0Ecob9U7lZCLJ3EwkiB7l8djQzs4qO76YlEH1LUBrfByDHKn0n87nDzXwhSddPc6dBEx3lvFEkhwOClW3ViBaWXIP3GOy88hobe5lKBwMOl0Vl1YuvUhNmNQ0arn3vyX/bcr9GKMZFK+YdD2RJfDPdkJ79AzQbtJijZKWbXuSERDKy4BiKx2r5Tl9WXYpFwVlWmyZn6HcBrQdHX9h2IvKXF1lAgNpbJPsRSLL+cVfwDuiCjdzeE1847oslm/HHhm4jJa20sPME+07IG1AC754qVynA1yAyAdrTygSIY6qxjvORzTb+oYWZMSIGifndtWMglZlRDH5JeltcAGnw5U2Cq0jiw67Bd1EH4Zd5sM9KwR6u2AH7KyyOzXzdOdM7R2U7Mf+jAcm7Yhv6ufn9lKkgIrX1rfYceNiBTTDOOtd2o29r0xW+Zsf3FdyNBqIbZriCR7a6fDBTQPUSNPOSMVGBF63smNHOTDaphZ2F6M+WAyhd3jRyhjYXwTDk/jHMjKKL3macA+9Av13srFAaLDQpswEakLrFEOHzJfXQ3rzUnAHEQQIX93e8G4qMW9HmvZPJML0MB1s6HFQxA2awx4Xu3q3t8V0bW9py6vPvlFslD3oNGptup44W0VcG/XC7LZZ2CmFy+Wd0HI8WkQEI28go2S2Q6MIrkCA1mBo3w7wyHoajTeNC7kTC5mmM+kUvTh3QQoC7jK/Dti9lbscjddvKwXk2DSZy/U05TkeBz8zqJ/n37a/NOXeut00b7ZcOce1+l7hVwmPxjdbM2pLvhDojjXOtg3d0fFNG4fZzeRxWwUVaVdGay84SEfLDS74cOzx1aA6psO/npbFxhWhW3Ox+EpyQ75w8f0l/GrJihydgMrYtzqJklJDIk/+WGTTqPLrgiH1smuab3t6XjPW/GrNlfGhqrAFm+1pkFBSx6lG4a+xE+8ycshUN7GoQ2pfs7/83BeFph7Z5ueFMpZbdoOyRTxDiqtByB9IGVluF47waNq59L6IRECfx6YUu46q+DdMirWZpUCEStj9enQ5/FZoFL4UF6mWZbQQ2xrCT0D4Io033fcRMivwsWFG+XSbtTe5+w3P4yaMj5IjYuAnUe9/xGNUgqc8Bu7zKEH/pWgeM6csN8X7v/l+yBIU4nBioBLTmfUDmb98v6RZA1FRJwxvfYAUWZ9TzXMeoHD6nUGi4ymalPSMCNUHViWzLGTK2FKjZFVQ4agVPjIXNwqdQCrigoBWNA7n1BPBWY2gZkhiTi8XAj/kd3LhEtPc4gxeMxBeTSppAerxXxfLyGVOc+e2A2or38SrNeUniIsT7WMbGj68uXLCMU30PVRggCF35ulCLlUb5qeblyzVLo+jrOlMQReMtca34klj+iw3qBZQ4LsiN7RsIiO2VuFAnYylh4zltWa55OZ0DN4PWl893Lp+9jqZQ5ooES4ysWzy3OGcXigw51ly7WZKnp6CsHQN0/OL5CwS2TBeb1N4jUNgZUwTPQR51GUJds7YbT4XwG7hQHRwaDTxecdFS4tNyJo+mGTzdHEqIIrmCSYznWfpXJodGbaW2dxUWEw1Q0RHEnfTXgf6X27BqvWUhzjqms0sbXRPclp8RC4CG5lQiGcN2XWzv7cOO7oZDQm0ji+/P1B1Vuk2mnQ+T1aiq4puz9mBot+l29lteFYSGmAoVtkOcn1qdx2liUetyu/iouOBBi7jP3Q30acdWKCXeWl7ekSTQchDtXFt2p7CPl+2LHkOq4wNEr+OsbRa6tc7311WyJyAtnwhU9TnvrNY+tRj5udEESR0xaXtuUg0hIrquHy1Y80qtOvNM7zTfKqm56rknzVWMTWZjFwC0bxiKtbCMUeApMtEvDvWRwkwOf3YQ0dZYpoZuUjjGJRAmTRfw8Z7wY9ClNiMW3fAva1d6Bz3UCDiIy6qJVs2iPFNlWaSZ8ogvMRTYEMBwXADu65DuaNLvcQYS8sHCBN5cXDe0AsUqnPL9wJoxvOHdEMaARdAQ2g2OnfKZtDRszKNhZp7TRUFwPki7tQdO+vjZLcj12oH9HJiPQcUd19pGXWHo8CL9p6KYeuQQizoIAyoNmVUqlS/jZtw0jhYQssGAvTo+OjcbKmLOuPt0v7VhivOZuaj7Wd7P8Dg0MnjZUeKd/YFbXpDcFtDa8g8UJM/HfJE3KNYMjBf6A4MydugkT3khh9VkCtpyG2cZeUYepFw4U610Sj3NBQzp0p4TfEoPFIsNB/AiRKGtjduG9d2+wO6daa9+qkzXYlONCySlE0bFAbzY48EAGun8Iv9hphzeUk5SSg5Bk7QbK61+4nmACHDF8qSqNuRWj2F/La9o7FSfif4m8m3D4/VrMmKzWcxcKkepuvlw5/Ow6OBFmCcZPqPkgqX1pyuh9UvSTJPwerPGk5GcNhRfVdejS+ZykvFtLts6Dj3pq1zBUSIxZwvLlIpe6QgujHxDeAKXNNnbdD5k8V8xEfJ2vu90MOL0Pa504MZj0LeHGpRiZl16k4m5HbHKHj2UIfkZzyc4VOpvokdSIGgvcVR8bhckwIuCnc8fedYw3XZvB6aCzPaqvRGvkQjICPrI2Nx8nKVX7qVFdgia1HDKyIfsGhJ37OzhM8dGAxn1xymeiEH5v+mdPIT5YZR20WePtASNGPF04LAI2+teuwYSilOW43dG35ow3yOsBSruvwp4UW6f6aWbBueP1ILgmL0BHGzo/Up7ie4+pUeKRSec00AO9QdmL9RIebaDN+2hhBiHnRUiMJLTlMORy/7a/zF9cw6eRK9cv209duBsemchXixmI1LJLtiMFxQTFGdyu8TwYrprG06CFzzUHSC84FdhmN9XFn9mnpkbsk5I9w3qg6RhG5sDH4OsjDhTInl5MD64zNtTjF1g7YjWeN7HtvS2BDNj1MPISpBnSCxTjp9JI9jSlkRH1PEx08NcOoLU0PS2lCoa/T82izelqaxOoE3qZ7jv3MlRFRdxrDisAlgQ//FymDlF97ETT3/7ERCnmtbPodVpTBaih0yqOWonCPbAHUH26kkjciu7qKO+mYEiS1+hX9pua7t/j+kA76kZuhW2F/L/Zz6wpCNQ2t2FUr++yDBz3TSli81SIU5ujKbmpD/exBhEIKeQgGaAsv13rwt+ZIy2yGuFl+Hp2Vl5Wbhq8i5mC8S92L2ykUH0lzPLFMFSiFdgVXoajCxMLYZiISDDF4GXUwtprnk9pzbwexsjdDyn5R1qfh6fUpH6g1kQY43u/mdsF2kWT+1CGCQHWTiRKMwX6Db/PjHapdiAopRZqWrMAJCaICNUNt3JdaV+SWLD4H/GYn2louTmRLtlJzbshhOPyZv+kCeF/Kt19AR3rnSZEsMwMzzLKhKOAYWliecXgKQg/Xgi22STiSxEtKVvyIJhvqYuxvomaHNAIRUGzyEPL3XRzhS+Z1sJA42rNHnh1kaWN+uzZqWR6gfRIkatxJwtMtqkP3GG4A561Lq/Ku5tSfeBbz2VuE3Xrj9+skF8v60oKCw/EhEh2GZmw2gOoRFAOeMA1slTfWhhU/VujqNx402DlWIQRYdx8BP6SfypnhDg0LT5BE9FWX341bMvzaYGXSC0bHHrR5pF1VIrI7p135+WatMrUCCAYhS9OxX3B9vaQ1vuWsxddqYbgs/8z7cTs/pVEB3BqxjrE3bEKoRttMf4Aw0dMGqxSZJg8bWCdJG6XnAJkcm2v5Ug38+cBk+L19oBETvV/UkVuC3X7syyfQYoY1VgCQSAgQNGcxhfZIDNa0wstAY2g2gqBH52BWhQNzdrz2DgGgw5wQAAAA=","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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"];
const printPreload=new Map();
let previewPrintPlan=[],previewLoads=0,previewPrintStarted=false;
function scheduleCalendarPrints(){
 if(!Number.isInteger(birthYear)||document.hidden||dominoShown)return;
 if(!previewPrintStarted){
  const seen=new Set(),connection=navigator.connection;
  const cap=connection?.saveData?4:12;
  for(let y=birthYear;y<=2026&&previewPrintPlan.length<cap;y++){
   const key=illustrationForYear(y);
   if(!seen.has(key)){seen.add(key);previewPrintPlan.push(y);}
  }
  previewPrintStarted=true;
 }
 const connection=navigator.connection,limit=connection?.saveData||['slow-2g','2g','3g'].includes(connection?.effectiveType)?1:2;
 while(previewLoads<limit&&previewPrintPlan.length){
  const y=previewPrintPlan.shift(),im=warmPrint(y,false,'low');
  if(!im||im.complete)continue;
  previewLoads++;
  let waiting=true;
  const next=()=>{
   if(!waiting)return;waiting=false;previewLoads--;
   im.removeEventListener('load',next);im.removeEventListener('error',next);
   setTimeout(scheduleCalendarPrints,45);
  };
  im.addEventListener('load',next,{once:true});im.addEventListener('error',next,{once:true});
  if(im.complete)next();
 }
}
window.addEventListener('pageshow',()=>{if(previewPrintStarted)scheduleCalendarPrints();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&previewPrintStarted)scheduleCalendarPrints();});
function warmPrint(y,recover=false,priority="auto"){
 if(!Number.isInteger(y)||y<1901||y>2026)return null;
 const src=illustrationForYear(y);
 if(!printPreload.has(src)){
  const im=new Image();im.draggable=false;im.decoding='async';im.fetchPriority=priority;im.alt='生肖'+zodiacFor(y,y===birthYear?zodiacBirthDate:null).name;im.src=src+(recover?'?retry='+y+'-'+recover:'');
  printPreload.set(src,im);
 }
 const im=printPreload.get(src);
 if(priority==='high'&&!im.complete){im.fetchPriority='high';try{void im.decode?.().catch(()=>{});}catch{}}
 return im;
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
const boundPrint=new WeakMap();
function bindPrint(panel,im,y,retried=0){
 const prior=boundPrint.get(panel);
 if(prior?.im===im&&prior.y===y){if(im.complete&&im.naturalWidth)panel.dataset.printReady='yes';return;}
 prior?.detach();
 let retry=0;
 const detach=()=>{clearTimeout(retry);im.removeEventListener('load',settled);im.removeEventListener('error',settled);};
 boundPrint.set(panel,{im,y,detach});
 if(panel.firstElementChild!==im)panel.replaceChildren(im);
 panel.dataset.year=String(y);
 if(isCalendar()){
  const index=zodiacFor(y,y===birthYear?zodiacBirthDate:null).i;
  panel.style.setProperty('--print-proof','url("'+printProofs[index]+'")');
  if(!im.complete&&panel.parentElement?.classList.contains('year-sheet'))im.fetchPriority='high';
 }
 if(im.complete&&im.naturalWidth){panel.dataset.printReady='yes';return;}
 panel.dataset.printReady='pending';
 function settled(){
  detach();
  if(panel.firstElementChild!==im||panel.dataset.year!==String(y))return;
  panel.dataset.printReady=im.naturalWidth?'yes':'unavailable';
  if(im.naturalWidth||retried>=2||!panel.parentElement?.classList.contains('year-sheet')||!isCalendar())return;
  retry=setTimeout(()=>{
   if((nowYear!==y&&activeTarget!==y)||!bookMode||dominoShown||panel.firstElementChild!==im||panel.dataset.year!==String(y))return;
   const key=illustrationForYear(y);
   if(printPreload.get(key)===im)printPreload.delete(key);
   const next=warmPrint(y,retried+1,'high');if(next&&next!==im)bindPrint(panel,next,y,retried+1);
  },350+retried*550);
 }
 im.addEventListener('load',settled,{once:true});im.addEventListener('error',settled,{once:true});
 if(im.complete)settled();
}
function paintPrint(y,defer=false){
 const im=warmPrint(y,false,defer?'high':'auto'),panel=years.querySelector('.zodiac-art');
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
 "若一句喜歡沒有迴音，不必把真心改口說成玩笑。你確實在乎過。",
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
 "不管這本書翻到多厚，這一頁仍寫的是你，不是那個數字。"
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
.room[data-calendar] .zodiac-art:is([data-print-ready=pending],[data-print-ready=unavailable])::before{
 content:'';position:absolute;inset:var(--print-inset,8px);pointer-events:none;
 background:var(--print-proof,none) center/contain no-repeat;
}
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
  const a=u*Math.PI,env=Math.sin(a),rot0=a;
  // A gust reaches the free edge first. Its curl then travels back toward
  // the rings, with a small phase variation from one sheet to the next.
  let y=calendarBindingY*(1-Math.cos(rot0)),z=-calendarBindingY*Math.sin(rot0);
  const tail=1-smooth((u-.75)/.23);
  for(let i=0;i<count;i++){
   const {band}=gustBands[i],v=i/(count-1),v2=(i+1)/(count-1);
   const flexWave=1.78*(1-smooth((u-.16)/.74))-.68*smooth((u-.43)/.40);
   const curl=flexWave*Math.pow(v,1.55);
   const ripple=.16*v*v*Math.sin(Math.PI*2*(.91*u-.39*v)+phase);
   const theta=a+env*(curl+ripple);
   const sway=v=>env*v*v*5.2*Math.sin(Math.PI*2*(.91*u-.36*v)+phase);
   const x=sway(v),shear=Math.atan2(sway(v2)-x,dy);
   band.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,'+z.toFixed(2)+'px) rotateX('+theta.toFixed(5)+'rad) skewX('+shear.toFixed(5)+'rad)';
   const side=Math.cos(theta)<0?'back':'front';if(band.dataset.face!==side)band.dataset.face=side;
   band.style.opacity=String(tail*(.74+.26*smooth(Math.abs(Math.cos(theta))/.17)));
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
function prepareCalendar(delta,old,target,deferArt=true,gust=false){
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
 if(nowYear>=lastWindYear){
  if(micMode!=='idle'||auditHeld)stopBookWind();
  hbdSound.completeCalendarCapture();
  if(!endingPosterWarm){endingPosterWarm=new Image();endingPosterWarm.fetchPriority='low';endingPosterWarm.src=endingPosterURL;}
 }
 paintPrint(target,isCalendar());updateBook();
 if(isCalendar()){
  warmPrint(target,false,'high');warmPrint(target+1,false,'high');idlePrint(target+2);
  const panel=years.querySelector('.zodiac-art'),mark=boundPrint.get(panel);
  if(mark?.y===target&&mark.im.complete&&mark.im.naturalWidth)panel.dataset.printReady='yes';
 }
 if(nowYear<lastWindYear&&micMode==='active')primeWindPrint();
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
 if(!bookMode||target<birthYear||target>2026||(windOrigin&&target>lastWindYear))return;
 const token=++bookToken;turning=true;activeTarget=target;
 const calendar=isCalendar(),liveWind=Boolean(windOrigin&&calendar&&micMode==='active');
 if(liveWind)syncYearControlBoundaries();else updateBook();
 if(windOrigin)windMark('print-check');
 // A missing/deferred illustration can load under the lifted paper; it must never delay the gesture.
 if(!calendar&&!(await readyPrint(target))){if(token===bookToken){if(pageHold===holdOrigin&&holdOrigin)endPageHold();queuedTurns=[];stopBookWind('插畫未載入，可點下一頁重試。');finishTurn(old,token);}return;}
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
   const paint=prepareCalendar(delta,old,target,true,Boolean(windOrigin));
   if(liveWind)setTimeout(()=>{if(token===bookToken)void readyPrint(target);},32);
   if(windOrigin&&!auditHeld)stageNextCalendarFaces(target,token);
   if(windOrigin){
    const flight={old,target,token,paint,progress:0};calendarWindFlight=flight;
    await animateCalendar(u=>{flight.progress=u;paint(u);},0,1,pageDuration,token,performance.now(),.45);
    if(calendarWindFlight===flight)calendarWindFlight=null;
    if(token!==bookToken)return;
   }else await animateCalendar(paint,0,1,pageDuration,token);
  }else if(narrowBook.matches){
   const panel=years.querySelector('.zodiac-art'), outgoing=panel.cloneNode(true);
   outgoing.classList.add('portrait-leaf');outgoing.setAttribute('aria-hidden','true');
   Object.assign(outgoing.style,{zIndex:'2',pointerEvents:'none'});panel.after(outgoing);
   paintPrint(target);
   const move=runPaper(outgoing,[{transform:'translateX(0)'},{transform:'translateX('+(delta>0?'-100%':'100%')+')'}],pageDuration,'cubic-bezier(.42,.08,.24,1)');
   await move?.finished.catch(()=>{});outgoing.remove();move?.cancel();
  }else await animateLeaf(prepareLeaf(delta,old,target),0,1,pageDuration,token);
 }else if(calendar){paintPrint(target,true);}
 finishTurn(target,token);
}
corners.forEach((el,i)=>el.addEventListener('click',e=>{if(!e.detail)turnYear(i===0?-1:1,true);}));
room.addEventListener('keydown',e=>{const keys=isCalendar()?['ArrowUp','ArrowDown']:['ArrowRight','ArrowLeft'];if(dominoShown||!bookMode||!keys.includes(e.key))return;e.preventDefault();turnYear(e.key===keys[0]?1:-1);});
// Solve the same projection used by the CSS hinge. At the grab point, the
// page follows the finger in screen space rather than in angular space.
function phoneLeafProgress(g,dy){
 const h=g.paperHeight,depth=4300;
 const pull=Math.max(0,dy-3),entry=smooth(pull/14);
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
 return entry*solve(span,Math.max(-.98,ratio))/Math.PI;
}
function phoneLeafIntent(g,e){
 const lift=g.y-e.clientY,side=Math.abs(g.x-e.clientX),distance=Math.abs(lift);
 if(distance<=side*1.18)return 0;
 const threshold=Math.min(60,Math.max(40,g.paperHeight*.108));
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
 if(dominoShown||turning&&!isCalendar())return;
 const corner=e.target.closest('.page-corner'),cal=isCalendar(),mobile=!cal&&narrowBook.matches&&e.pointerType==='touch';
 const tablet=!cal&&tabletSpread()&&e.pointerType==='touch';
 if(!corner&&!mobile&&!cal&&!tablet)return;
 // The last sheet requires a NEW deliberate gesture after 2026 has settled.
 const finalReady=!turning&&nowYear===2026&&(cal?e.pointerType==='touch':corner===corners[1]&&e.pointerType==='mouse');
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,delta:corner?(corner===corners[0]?-1:1):0,corner:Boolean(corner),mobile,tablet,cal,finalReady,queuedOnly:turning,progress:0,onCue};
 if(cal){
  const b=postcard.getBoundingClientRect();
  drag.paperHeight=b.height;drag.paperGrip=Math.max(64,Math.min(b.height-calendarBindingY,e.clientY-b.top-calendarBindingY));
  drag.samples=[{t:e.timeStamp,y:e.clientY}];
  const active=calendarWindFlight;
  if(active&&active.token===bookToken){
   // Continue the actual bending sheet from its last rendered pose, not
   // from the next year's start. The previous animation loses its token.
   const current=active.progress;calendarWindFlight=null;queuedTurns=[];
   Object.assign(drag,{handoff:true,handoffAt:current,progress:current,token:++bookToken,
    old:active.old,target:active.target,delta:1,paint:active.paint,queuedOnly:false});
  }
  manualWindPause();
 }
 try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
}
function moveLeafDrag(e){
 const g=drag;if(!g||g.id!==e.pointerId||g.mobile)return;
 if(g.cal){
  while(g.samples.length&&e.timeStamp-g.samples[0].t>110)g.samples.shift();
  g.samples.push({t:e.timeStamp,y:e.clientY});
  if(!g.paint){
   const lift=g.y-e.clientY,side=Math.abs(g.x-e.clientX);
   g.delta=Math.abs(lift)>5&&Math.abs(lift)>side*1.2?Math.sign(lift):0;
  }
 }
 if(g.cal&&(!turnNav.hasAttribute('data-calendar-cue-done')||turnNav.hasAttribute('data-calendar-cue-landmark'))){
  const lift=g.y-e.clientY;
  turnNav.toggleAttribute('data-calendar-cue-drag',g.delta>0&&lift>12&&lift>Math.abs(g.x-e.clientX)*1.2);
 }
 if(g.tablet&&!g.corner&&!g.paint){
  const x=g.x-e.clientX;
  g.delta=Math.abs(x)>9&&Math.abs(x)>Math.abs(g.y-e.clientY)*1.25?Math.sign(x):0;
 }
 if(!g.delta||reduced||g.queuedOnly)return;
 const dx=(g.cal?g.y-e.clientY:g.x-e.clientX)*g.delta,dy=Math.abs(g.cal?g.x-e.clientX:g.y-e.clientY);
 if(!g.paint){
  if(turning||dx<(g.cal?6:9)||dy>dx*1.25)return;
  const target=nowYear+g.delta,coda=g.finalReady&&target===2027&&nowYear===2026;
  if(target<birthYear||target>2026&&!coda)return;
  if(coda){
   g.old=nowYear;g.coda=true;g.token=++bookToken;turning=true;activeTarget=nowYear;manualWindPause();
   g.paint=podium.scrub;
   podium.open({source:postcard,box:postcard.getBoundingClientRect(),progress:0,phone:g.cal,split:!g.cal&&!narrowBook.matches,held:true});
  }else{
   if(!g.cal){const im=warmPrint(target);if(!im?.complete||!im.naturalWidth)return;}
   g.old=nowYear;g.target=target;g.token=++bookToken;turning=true;activeTarget=target;if(g.cal)manualWindPause();g.paint=g.cal?prepareCalendar(g.delta,g.old,g.target):prepareLeaf(g.delta,g.old,g.target);
  }
 }
 const next=g.handoff?clamp(g.handoffAt+dx/Math.max(126,g.paperGrip*.90)):
  g.cal?phoneLeafProgress(g,dx):clamp(dx/Math.max(84,years.clientWidth*.72))*.91;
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
  const advance=g.handoff?(direction===0?g.progress>=.48:direction===1):
   !cancel&&(g.cal?direction===g.delta:g.progress>.23);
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
  else if(g.mobile||g.tablet){if(Math.abs(dx)>32&&Math.abs(dx)>dy*1.2)turnYear(dx>0?1:-1);}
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
   if(!live())return;
   // The matching embedded print is ready even on the first uncached page.
   setTimeout(scheduleCalendarPrints,0);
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
 void podium.prewarm('letter');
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
   if(!phoneView.matches&&!isCalendar()&&!bookMode){
    const readyAt=performance.now(), timerToken=ticket;
    postcardControl.hidden=true;
    const next=async ()=>{
     if(timerToken!==letterSettleToken||stage!=='open-letter'||!cardReady||bookMode||viewPending)return;
     if(document.hidden||phoneView.matches){postcardControl.hidden=false;syncLetterCue();return;}
     if(performance.now()-readyAt<2450)return;
     try{await setPostcardView(true,{automatic:true});}finally{postcardControl.hidden=false;syncLetterCue();}
    };
    setTimeout(next,2500);
   }else if(autoOpenArmed&&landscapeView.matches)void setPostcardView(true,{automatic:true});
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
 // Start the small, prioritised queue during the natural opening holds.
 setTimeout(scheduleCalendarPrints,0);
 void podium.prewarm('opening');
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
  step(now,{fast=false,hidden=false,mediaTime=null}={}){
   if(hidden){last=null;return {time:elapsed,complete:false,count:next};}
   if(mediaTime!==null)elapsed=Math.max(elapsed,mediaTime);
   else if(last!==null)elapsed+=Math.min(cap,Math.max(0,now-last)*.001);
   last=now;
   if(fast){if(!fastCue&&elapsed>=.085){fastCue=true;hit(0);}return {time:elapsed,complete:elapsed>=.26,count:0};}
   if(mediaTime!==null){while(next<marks.length&&elapsed+1e-8>=marks[next])next++;}
   else if(next<marks.length&&elapsed+1e-8>=marks[next]){const id=next++;if(id===0||id%3===0||id%11===10)hit(id);}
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
 layer.innerHTML='<canvas aria-hidden="true"></canvas><div class="domino-rest-leaf domino-ink" aria-hidden="true" hidden></div><div class="domino-ink domino-first-leaf" aria-hidden="true"></div><button class="domino-push" type="button" aria-label="向右推第一塊骨牌，也可以輕點" hidden></button><span class="domino-push-copy" aria-hidden="true" hidden>向右推第一塊</span><footer><p class="hint" aria-live="polite"></p><div class="domino-end-controls"></div></footer>';
 host.append(layer);
 const ink=layer.querySelector('.domino-first-leaf'),rest=layer.querySelector('.domino-rest-leaf'),pushSurface=layer.querySelector('.domino-push');
 const pushCopy=layer.querySelector('.domino-push-copy');
 const endControls=layer.querySelector('.domino-end-controls');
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

const canvas=layer.querySelector('canvas'), g=canvas.getContext('2d'), hint=layer.querySelector('.hint'), reduce=matchMedia('(prefers-reduced-motion: reduce)');let w,h,dpr,view='mobile',phase='page',start=0,drag=0,gesture=null,hit=null,frame=0,launch=0;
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
 pushCopy.style.left=(cx+18)+'px';pushCopy.style.top=(cy-1)+'px';
}
function showPhase(p){phase=p;pushSurface.hidden=p!=='ready';layer.dataset.phase=p;layer.dataset.view=view;pushCopy.hidden=p!=='ready';hint.hidden=p==='cascade'||p==='done';hint.classList.toggle('sr-only',p==='ready');
hint.textContent={page:view==='mobile'?upSwipeCopy.domino:'把右頁向左翻',turn:'保留原來的紙邊',ready:'沿箭頭向右推，也可輕點第一塊',cascade:'',done:''}[p]}
// On iOS use the native media speaker route for impact sounds after mic capture.
 // The timeline starts from the same gesture and reads the media clock.
 const iosImpactRoute=/iPad|iPhone|iPod/i.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const impactMP3='data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/81jAAAAAAAAAAAAASW5mbwAAAA8AAACmAABeFAAECAkMDxEUFxgbHiAjJigrLi8yNTc6PT9CRUZJTE5RVFZZXF1gY2Voa21wc3R3enx/goSHiIuOkJOWl5qen6Klp6qtrrG0trm8vsHExcjLzdDT1djb3N/i5Ofq7O/y8/b5+/4AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJAQAAAAAAAAAXhTqpYglAAAAAAAAAAAAAAD/80jEAAAAA0gAAAAATEFNRVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVfQrueMAoNGFUAv0TIggfCEAIDFPmB5MzA0oTADRKDgcF1f0jQ8kXAtQI9DYQSAQbT+aWqQCx0LexwBlshSB/0FufZNxSIoIG8AYQD2RUwbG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tJKlctPZMTJXVg+/T1zDmAnGVT1drrNYsTQkKUKoMB+gKBVK4ZqWAs01R1v/80jE5RqRkoomA8xQllYzbBbREgGTpEqsVQej3a2f/f8x20xBTUVV2CBvOYV4Qh4cwVbFP1KBfGsytlM00HQfDDiRgNhGJSyjg5NKFg6OB0etSpQs1tZKB0H12TbWusXxK0wsczbFC1qb6r5Qs1zs21rRQCeIssOPaYdxE9RZ/ywdLfLX++DXluDQd8seg0D/80jE/SP6iklEgwb80DXLHpFQdUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jE6xux1i1EC9CkVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80jEfAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
 let pendingCascade=null,impactMedia=null,impactMediaRunning=false,impactMediaStamp=0,impactMediaTime=0;
 function preloadImpact(){
  if(!iosImpactRoute||view!=='mobile'||reduce.matches||impactMedia)return;
  impactMedia=document.createElement('audio');impactMedia.preload='auto';impactMedia.setAttribute('playsinline','');
  impactMedia.src=impactMP3;impactMedia.load();
 }
 function stopImpactMedia(){
  impactMediaRunning=false;
  if(impactMedia){impactMedia.pause();try{impactMedia.currentTime=0;}catch{}}
  hbdSound.setEndingMedia(null);
 }
 function getImpactTime(now){
  if(!impactMediaRunning)return null;
  const t=impactMedia.currentTime;
  if(t>impactMediaTime+.002){impactMediaTime=t;impactMediaStamp=now;}
  if(impactMedia.error||impactMedia.paused&&!impactMedia.ended||(!impactMedia.ended&&now-impactMediaStamp>660)){
   stopImpactMedia();impactClock.suspend();return null;
  }
  return Math.max(0,t-.16);
 }
 function go(event){
 if(phase==='page'||phase==='scrub'){commit();request();return;}
 if(phase!=='ready'||pendingCascade)return;
 hbdSound.prepareEndingOutput(event?.isTrusted===true);
 const run=()=>{launch=Math.max(drag*.30,.16);drag=0;start=performance.now();impactClock.start(start);showPhase('cascade');request();
  const link=navigator.connection;
  if(!link?.saveData&&!['slow-2g','2g','3g'].includes(link?.effectiveType))setTimeout(()=>{if(phase==='cascade'&&!document.hidden)loadCarouselModule().catch(()=>{});},170);
 };
 const gate=pendingCascade={};pushSurface.setAttribute('aria-busy','true');
 // React on the next paint even if iOS is still switching back to its speaker.
 drag=Math.max(drag,.54);pushCopy.hidden=true;request();
 const finish=()=>{
  if(pendingCascade!==gate)return;
  pendingCascade=null;pushSurface.removeAttribute('aria-busy');
  if(phase==='ready'&&!layer.hidden&&!document.hidden)run();else stopImpactMedia();
 };
 const fallback=()=>{
  if(pendingCascade!==gate)return;
  stopImpactMedia();
  const settling=hbdSound.awaitEndingOutput();
  if(settling)void settling.then(finish);else finish();
 };
 if(iosImpactRoute&&view==='mobile'&&!reduce.matches&&!hbdSound.muted()&&event?.isTrusted){
  preloadImpact();hbdSound.setEndingMedia(impactMedia);
  let timer;
  try{
   // Start within the push/tap. A late promise may not resurrect a cancelled cascade.
   const playing=impactMedia.play();
   timer=setTimeout(fallback,240);
   void Promise.resolve(playing).then(()=>{
    clearTimeout(timer);if(pendingCascade!==gate)return;if(impactMedia.paused){fallback();return;}
    impactMediaRunning=true;impactMediaTime=0;impactMediaStamp=performance.now();finish();
   },()=>{clearTimeout(timer);fallback();});
  }catch{clearTimeout(timer);fallback();}
 }else fallback();
}
function replay(){stopImpactMedia();hbdSound.stop();impactClock.suspend();launch=0;drag=0;gesture=null;hit=null;showPhase('page');request()}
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
 const fall=phase==='cascade'?impactClock.step(now,{fast,hidden:document.hidden,mediaTime:getImpactTime(now)}):null;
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
 if(fall?.complete){stopImpactMedia();hbdSound.hit('reveal');showPhase('done');scheduleCarouselWarm();}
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
   if(phase==='ready'&&!pendingCascade){positionHit();drawPushArrow(nearQuad);}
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
pushSurface.addEventListener('pointerdown',e=>{if(phase!=='ready'||pendingCascade||gesture||!e.isPrimary||e.button!==0||!hit?.length)return;if(e.cancelable)e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY};pushSurface.setPointerCapture(e.pointerId);});
function dist(e){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;return dx>Math.abs(dy)*1.16?dx:0;}
pushSurface.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;drag=clamp(dist(e)/65);request()});
pushSurface.addEventListener('pointerup',e=>{if(gesture?.id!==e.pointerId)return;const d=dist(e),tap=Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<12;gesture=null;if(d>=(view==='mobile'?22:28)||tap)go(e);else {drag=0;request()}});
for(const ev of ['pointercancel','lostpointercapture'])pushSurface.addEventListener(ev,()=>{if(!gesture)return;gesture=null;drag=0;request()});
for(const ev of ['contextmenu','selectstart','dragstart'])pushSurface.addEventListener(ev,e=>e.preventDefault());
pushSurface.addEventListener('click',e=>{if(e.detail===0&&phase==='ready')go(e);});

document.addEventListener('visibilitychange',()=>{if(document.hidden)stopImpactMedia();impactClock.suspend();});
// Small visual controls; the status paragraph remains for assistive technology.
const endSvg=body=>'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">'+body+'</svg>';
bookMotionStyle.textContent+=`
.domino-finale[data-phase=done][data-view=mobile]>canvas{touch-action:none;pointer-events:auto}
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
.domino-finale[data-phase=done][data-view=mobile] footer .end-lane::before,
.domino-finale[data-phase=done][data-view=mobile] footer .end-lane::after{content:none!important}
.domino-finale[data-phase=done][data-view=mobile] footer .end-lane .hbd-cue-icon{width:16px;height:16px;color:#42614e}
.domino-finale .domino-push-copy{position:absolute;z-index:2;transform:translateY(-50%);pointer-events:none;
 font:500 12px/1.2 'HB2U Traditional Kai Supplement','Songti TC',serif;letter-spacing:.06em;
 color:#345245;white-space:nowrap;text-shadow:0 1px 2px #fff5db;user-select:none}
.domino-finale .domino-push[aria-busy=true]{cursor:progress}
.domino-finale .end-drag{position:absolute;z-index:1;margin:0;padding:0;border:0;border-radius:0;background:none;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;color:#526956}
.domino-finale .end-drag:active{cursor:grabbing}
.domino-finale .end-drag:focus-visible{outline:1px solid #476654;outline-offset:3px}
.domino-finale .end-drag svg{position:absolute;bottom:4px;left:50%;transform:translateX(-50%);opacity:.82;pointer-events:none}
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
const finishSensor=document.createElement('button');finishSensor.type='button';finishSensor.className='end-lane';finishSensor.setAttribute('data-hbd-cue','');finishSensor.dataset.carouselSensor='';finishSensor.hidden=true;endControls.append(finishSensor);
const laneText={off:'輕觸啟用，或上滑繼續',permission:'輕觸或上滑繼續',waiting:'微抬手機，或輕觸繼續',tracking:'微抬手機，或輕觸繼續',hold:'微抬手機','no-data':'輕觸或上滑繼續',denied:'輕觸或上滑繼續',unavailable:'輕觸或上滑繼續',loading:'準備中'};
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
let desktopGrip=null,desktopWheel=0,desktopWheelAt=0,desktopDragReleased=-Infinity;
function positionDesktopLift(){
 const box=mosaic.bounds(w,h,dpr);
 Object.assign(desktopLift.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:(box.h+35)+'px'});
 // Match the CSS cue's 31px extension and the 46px Back button. Keep a gap
 // rather than letting an instructional arrow appear to belong to Back.
 const nearBack=box.y+box.h+31+8>h-desktopBackBottom-46;
 layer.toggleAttribute('data-desktop-back-side',nearBack||(h<=500&&w/h>=4/3));
}
function syncDesktopLift(){
 const show=phase==='done'&&view==='desktop'&&!layer.hidden;
 desktopLift.hidden=!show;
 if(!show){desktopWheel=desktopWheelAt=0;clearDesktopGrip();}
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
 if(desktopLift.hidden||closeCarousel||desktopGrip||!e.isPrimary||e.button!==0||!(e.pointerType==='mouse'||e.pointerType==='touch'&&tabletSpread()))return;
 if(e.cancelable)e.preventDefault();
 desktopGrip={id:e.pointerId,x:e.clientX,y:e.clientY};desktopLift.dataset.dragActive='';desktopLift.setPointerCapture(e.pointerId);
});
desktopLift.addEventListener('pointermove',e=>{
 if(desktopGrip?.id!==e.pointerId)return;
 if(e.pointerType==='mouse'&&!(e.buttons&1)){clearDesktopGrip();return;}
 const up=desktopTravel(e);
 desktopLift.toggleAttribute('data-drag-ready',up>=40);
});
desktopLift.addEventListener('pointerup',e=>{
 if(desktopGrip?.id!==e.pointerId)return;
 const travel=desktopTravel(e),distance=Math.hypot(e.clientX-desktopGrip.x,e.clientY-desktopGrip.y);
 const cue=desktopLift.querySelector('svg')?.getBoundingClientRect();
 const onCue=cue&&Math.abs(e.clientX-(cue.left+cue.width*.5))<=25&&Math.abs(e.clientY-(cue.top+cue.height*.5))<=20;
 desktopDragReleased=performance.now();clearDesktopGrip();
 if(travel>=40||(distance<9&&onCue))desktopReveal();
});
for(const ev of ['pointercancel','lostpointercapture'])desktopLift.addEventListener(ev,e=>{if(desktopGrip?.id===e.pointerId)clearDesktopGrip();});
for(const ev of ['selectstart','dragstart'])desktopLift.addEventListener(ev,e=>e.preventDefault());
desktopLift.addEventListener('keydown',e=>{if(e.key==='ArrowUp'&&!e.repeat){e.preventDefault();desktopReveal();}});
desktopLift.addEventListener('click',e=>{
 if(e.detail===0||performance.now()-desktopDragReleased>320)desktopReveal();
});
desktopLift.addEventListener('wheel',e=>{
 if(desktopLift.hidden||closeCarousel||e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
 const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1),now=performance.now();
 if(now-desktopWheelAt>260||Math.sign(dy)!==Math.sign(desktopWheel))desktopWheel=0;
 desktopWheelAt=now;desktopWheel+=dy;
 if(e.cancelable)e.preventDefault();
 if(Math.abs(desktopWheel)>=42)desktopReveal();
},{passive:false});
let closeCarousel=null,deliverTilt=null,finishTicket=0,finishMode='',motionWait=0,permissionWait=0,lastSensorTap=-Infinity,finishHold=0,finishHoldDir=0,finishAngle=null,finishReference=null,finishCarry=0,finishTilt=0,finishRaw=0,finishPolarity=0,finishLast=null,finishLimit=9,finishNear=false,finishSeen=false;
const isLandedMobile=()=>phase==='done'&&view==='mobile'&&!layer.hidden;
const canFinishSensor=()=>isLandedMobile()&&window.isSecureContext&&Boolean(window.DeviceOrientationEvent);
const trackedLiftDegrees=()=>finishPolarity*finishRaw;
function clearFinishTimers(){clearTimeout(motionWait);clearTimeout(permissionWait);clearTimeout(finishHold);motionWait=permissionWait=finishHold=0;}
function finishVisual(q=0,state='off'){
 finishSensor.dataset.motionState=state;
 const copy=laneText[state]??laneText.off;
 setCueContent(finishSensor,copy,['permission','loading'].includes(state)?'':'lift');
}
finishLabel('輕觸啟用動作感應，再微抬手機');finishVisual();
function stopFinishSensor(){
 ++finishTicket;window.removeEventListener('deviceorientation',senseFinish);window.removeEventListener('deviceorientation',probeMotion);
 clearFinishTimers();finishMode='';finishAngle=finishReference=finishLast=null;
 finishRaw=finishTilt=finishCarry=finishPolarity=0;finishNear=finishSeen=false;finishLimit=9;
 finishSensor.disabled=false;finishLabel('輕觸啟用動作感應，再微抬手機');finishVisual();
}
function syncFinishSensor(){
 syncDesktopLift();const show=isLandedMobile();finishSensor.hidden=!show;
 if(!show){if(finishMode)stopFinishSensor();return;}
 if(closeCarousel||finishMode||finishSensor.dataset.motionState!=='off')return;
 if(!canFinishSensor()){finishSensor.disabled=false;finishLabel('輕觸繼續');finishVisual(0,'unavailable');return;}
 // Browsers that expose orientation without a separate permission method
 // can listen at once; already-granted browsers can supply a valid reading.
 if(typeof window.DeviceOrientationEvent.requestPermission!=='function'){activateFinishMotion();return;}
 window.addEventListener('deviceorientation',probeMotion,{passive:true});
 // iOS only permits a fresh request inside a live user gesture.
 if(navigator.userActivation?.isActive===true)askFinishPermission(true);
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
  finishLabel('可微抬手機，也可輕觸繼續');finishVisual(0,'no-data');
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
  finishCarry=closeCarousel?finishRaw:0;finishRaw=finishTilt=finishCarry;
  if(!closeCarousel){
   finishNear=Math.abs(deg)>60&&Math.abs(deg)<115;finishLimit=finishNear?6:9;
   hint.textContent='已感應。讓手機上緣稍微仰起，不用整台往上移。';
   finishLabel('微抬手機，也可輕觸繼續');finishVisual(0,'tracking');
  }else deliverTilt?.(trackedLiftDegrees());
  return;
 }
 const offset=((deg-finishReference+540)%360)-180;
 const raw=finishCarry+offset;
 const dt=Math.max(8,Math.min(170,now-finishLast));finishLast=now;
 finishRaw=raw;finishTilt+=(finishRaw-finishTilt)*(1-Math.exp(-dt/82));
 if(closeCarousel){deliverTilt?.(trackedLiftDegrees());return;}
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
function activateFinishMotion(){
 if(closeCarousel||!canFinishSensor())return;
 window.removeEventListener('deviceorientation',probeMotion);
 finishMode='active';finishSeen=false;finishSensor.disabled=false;
 hbdSound.startMusicBox();finishLabel('微抬手機，也可輕觸繼續');finishVisual(0,'waiting');
 hint.textContent='讓手機上緣稍微往上抬。';
 window.addEventListener('deviceorientation',senseFinish,{passive:true});
 waitForFinishData();
}
function probeMotion(e){
 if(finishMode||document.hidden||!canFinishSensor()||finishScreenPitch(e,0)===null)return;
 activateFinishMotion();senseFinish(e);
}
function askFinishPermission(automatic=false){
 if(finishMode||closeCarousel||!canFinishSensor())return;
 const D=window.DeviceOrientationEvent;
 if(typeof D.requestPermission!=='function'){activateFinishMotion();return;}
 const ticket=++finishTicket;
 finishMode='pending';finishLabel('等待動作感應授權');finishVisual(0,'permission');
 finishLabel('輕觸或上滑繼續，不必等待方向感應');
 hint.textContent='可輕觸或上滑繼續，不必等待方向感應。';
 permissionWait=setTimeout(()=>{if(ticket!==finishTicket||finishMode!=='pending')return;stopFinishSensor();finishLabel('感應未回覆，輕觸繼續');finishVisual(0,'no-data');},6500);
 const finish=(result,error)=>{
  if(ticket!==finishTicket||closeCarousel||!canFinishSensor())return;
  clearTimeout(permissionWait);permissionWait=0;
  if(result==='granted'){activateFinishMotion();return;}
  stopFinishSensor();
  if(automatic&&error?.name==='NotAllowedError'){
   window.addEventListener('deviceorientation',probeMotion,{passive:true});return;
  }
  finishLabel('未開啟動作感應，輕觸繼續');finishVisual(0,'denied');
  hint.textContent='未開啟方向感應，仍可輕觸繼續。';
 };
 try{Promise.resolve(D.requestPermission()).then(result=>finish(result),error=>finish(null,error));}
 catch(error){finish(null,error);}
}
finishSensor.addEventListener('click',e=>{
 if(!e.isTrusted||!isLandedMobile()||closeCarousel)return;
 hbdSound.prepareEndingOutput(true);
 if(finishMode==='pending'){manualMobile();return;}
 const now=performance.now();if(now-lastSensorTap<280)return;lastSensorTap=now;
 if(!canFinishSensor()||finishMode==='active'||['no-data','denied','unavailable'].includes(finishSensor.dataset.motionState)){manualMobile();return;}
 askFinishPermission();
});
let finishSwipe=null;
canvas.addEventListener('pointerdown',e=>{
 if(e.isTrusted&&isLandedMobile()&&!closeCarousel&&e.isPrimary&&e.pointerType==='touch'){
  finishSwipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{canvas.setPointerCapture(e.pointerId);}catch{}
 }
});
canvas.addEventListener('pointerup',e=>{
 const start=finishSwipe;if(!start||start.id!==e.pointerId)return;
 finishSwipe=null;const dy=start.y-e.clientY;
 if(dy>=43&&dy>Math.abs(start.x-e.clientX)*1.23){hbdSound.prepareEndingOutput(true);manualMobile();}
});
for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(finishSwipe?.id===e.pointerId)finishSwipe=null;});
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
 if(!carouselModuleJob)carouselModuleJob=import('./carousel-vinish.js?v=cc22c15cfa').then(m=>(carouselModule=m)).catch(e=>{carouselModuleJob=null;throw e;});
 return carouselModuleJob;
}
let openingCarouselWarm=false,letterCarouselWarm=false;
function earlyCarouselWarm(step){
 if(document.hidden)return;
 if(step==='opening'){
  if(openingCarouselWarm)return;openingCarouselWarm=true;
  // Start the smaller sharp fallback during the first natural hold.
  warmCycleArt();
 }else{
  if(letterCarouselWarm)return;letterCarouselWarm=true;warmCycleArt();
 }
 const run=()=>{
  if(document.hidden)return;
  void loadCarouselModule().then(m=>m.prewarmCarouselModel({reduced:reduce.matches,early:true})).catch(()=>{});
 };
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:900});
 else setTimeout(run,step==='opening'?520:180);
}
function clearCarouselWarm(){
 if(carouselWarmTask){
  if(carouselWarmKind==='idle')window.cancelIdleCallback?.(carouselWarmTask);else clearTimeout(carouselWarmTask);
  carouselWarmTask=0;
 }
 carouselModule?.dropCarouselWarm();
}
function scheduleCarouselWarm(){
 warmCycleArt();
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
function lightCarousel(shell,snap,motionDriven,firstPitch,waitingForModel=false){
 const sheet=document.createElement('canvas');sheet.setAttribute('aria-hidden','true');
 Object.assign(sheet.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'});
 shell.prepend(sheet);
 const ctx=sheet.getContext('2d'),art=carouselStill,poster=document.createElement('canvas'),atlas=warmCycleArt();
 poster.width=280;poster.height=201;
 const pp=poster.getContext('2d');let imageReady=false,pitch=firstPitch,display=0,id=0,then=0,elapsed=0,disposed=false;
 const usePoster=()=>{
  if(disposed||!pp||imageReady||!art.naturalWidth)return;
  pp.drawImage(art,0,0,280,201);
  imageReady=true;
  if(reduce.matches&&then)paint(performance.now());
 };
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 const paint=t=>{
  if(disposed||!ctx)return;
  const w=shell.clientWidth,h=shell.clientHeight;
  if(w&&h){
   const d=Math.min(devicePixelRatio||1,view==='mobile'?2.6:2),ww=Math.round(w*d),hh=Math.round(h*d);
   if(sheet.width!==ww)sheet.width=ww;if(sheet.height!==hh)sheet.height=hh;
   const dt=then?Math.min(48,Math.max(0,t-then)):0;then=t;elapsed+=dt;
   const q=motionDriven?pitch:1,cap=waitingForModel?.265:(imageReady||carouselMini.complete&&carouselMini.naturalWidth)?1:.30;
   const target=Math.min(q,cap);
   if(reduce.matches)display=target;
   else{
    const ramp=smooth(elapsed/820);
    const delta=Math.max(-dt/510,Math.min(dt/620,(Math.min(target,ramp)-display)*.28));
    display=Math.max(0,Math.min(1,display+delta));
    if(Math.abs(Math.min(target,ramp)-display)<.004)display=Math.min(target,ramp);
   }
   const p=display, sx=w/snap.w,sy=h/snap.h, box=snap.box, bw=box.w*sx,bh=box.h*sy;
   const desk=view==='desktop',deck=smooth((p-.02)/.53)*(desk?1:.80);
   const cx=(box.x+box.w*.5)*sx,cy=(box.y+box.h*.50)*sy+bh*.115*deck;
   const mobile=view==='mobile';
   const opening=smooth((p-.025)/.47)*(1-smooth((p-.78)/.22)),lift=mobile?smooth((p-.30)/.61):smooth((p-.19)/.70);
   const rx=bw*.245*opening,ry=bh*.165*opening;
   const size=Math.min(w*.73,bw*.56),artH=size*201/280, visibleH=(.36+.64*lift)*artH;
   ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
   if(deck>.001){
    ctx.drawImage(snap.ground,0,0,w,h);
    const deckH=bh*(1-.43*deck),top=cy-deckH*.5;
    ctx.imageSmoothingEnabled=true;
    const bands=42;
    for(let k=0;k<bands;k++){
     const v=(k+.5)/bands,scale=1+(.33*(v-.5))*deck,dw=bw*scale;
     ctx.drawImage(snap.ink,0,snap.ink.height*k/bands,snap.ink.width,snap.ink.height/bands,cx-dw*.5+deck*(v-.5)*bw*.22,top+deckH*k/bands,dw,deckH/bands+.45);
    }
   }else ctx.drawImage(snap.exact,0,0,w,h);
   if(rx>.5){
    // Open the hole in the captured plaque, then draw only what is above
    // its lip. Late art still starts behind the surface, never at full size.
    ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip();
    const well=ctx.createLinearGradient(cx,cy-ry,cx,cy+ry);
    well.addColorStop(0,'#867452');well.addColorStop(.47,'#aa9370');well.addColorStop(1,'#d3bf96');
    ctx.fillStyle=well;ctx.fillRect(cx-rx,cy-ry,rx*2,ry*2);ctx.restore();
    }
   {
    const rim=cy+bh*.085*smooth((p-.025)/.47);
    // Move original printed faces out of the paper plane before the
    // carousel can appear; the uncovered wells and shadows read as depth.
    let kicked=0;
    for(const face of snap.liftFaces){
     const v=1-face.v1,deckH=bh*(1-.43*deck),rowScale=1+.33*(v-.5)*deck;
     const x=cx+(face.u0-.5)*bw*rowScale+deck*(v-.5)*bw*.22,y=cy+(v-.5)*deckH;
     const dw=(face.u1-face.u0)*bw,dh=(face.v1-face.v0)*bh;
     const dx=x+dw*.5-cx,dy=y+dh*.5-cy;
     if(Math.abs(dy)<bh*(mobile?.027:.055)||Math.abs(dy)>bh*.24||Math.abs(dx)>bw*(mobile?.27:.18))continue;
     const rimTile=mobile&&Math.abs(dx)>bw*.14&&Math.abs(dy)>bh*.08;
     const rimLift=rimTile?.92*smooth((p-.31)/.31):0;
     const pulse=mobile?Math.max(rimLift,smooth((p-.055)/.115)*(1-smooth((p-.35)/.44))):smooth(opening)*(1-smooth((p-.46)/.37));
     const edge=pulse*Math.max(0,1-Math.abs(face.near-.40)*1.9);
     if(edge<.02)continue;
     const px=face.u0*snap.ink.width,py=(1-face.v1)*snap.ink.height;
     const pw=(face.u1-face.u0)*snap.ink.width,ph=(face.v1-face.v0)*snap.ink.height;
     if(pw<=0||ph<=0||px<0||py<0)continue;
     if(mobile){
      kicked++;
      const tilt=dy>0?1:-1,x0=x+dx*.35*edge,y0=y-(rimTile?19:12)*edge+tilt*dh*.17*edge;
      ctx.fillStyle='#b19d75';ctx.fillRect(x+.35,y+.35,Math.max(1,dw-.7),Math.max(1,dh-.7));
      ctx.save();ctx.translate(x0,y0);ctx.transform(1,tilt*.16*edge,.20*edge,1-.44*edge,0,0);
      ctx.shadowColor='#614b32ad';ctx.shadowBlur=6*edge;ctx.shadowOffsetY=4*edge;
      ctx.fillStyle='#dbc7a1';ctx.fillRect(0,0,dw,dh);ctx.shadowColor='transparent';
      ctx.drawImage(snap.ink,px,py,pw,ph,0,0,dw,dh);
      ctx.strokeStyle='#fff8e4';ctx.lineWidth=.9;ctx.strokeRect(.45,.45,dw-.9,dh-.9);
      ctx.restore();
     }else ctx.drawImage(snap.ink,px,py,pw,ph,x+dx*.22*edge,y+(dy>0?1:-1)*dh*.20*edge,dw,dh*(1-.38*edge));
    }
    if(mobile)shell.dataset.raisedTiles=String(kicked);
    if(cap===1&&lift>.004){
     const reveal=visibleH*lift,l=cx-size*.5,top=rim-reveal;
     const full=atlas.complete&&atlas.naturalWidth,small=carouselMini.complete&&carouselMini.naturalWidth;
     const period=14500,spin=reduce.matches?0:((elapsed/period)%1);
     const frames=full?72:small?12:1,f=spin*frames,cell=Math.floor(f);
     const image=full?atlas:small?carouselMini:poster,cols=full?9:small?4:1,rows=full?8:small?3:1;
     const iw=image.width/cols,ih=image.height/rows;
     ctx.save();ctx.beginPath();ctx.rect(cx-size*.53,0,size*1.06,rim);ctx.clip();
     const paintFrame=k=>ctx.drawImage(image,(k%cols)*iw,Math.floor(k/cols)*ih,iw,ih,l,top,size,artH);
     paintFrame(cell);
     // A short interpolation between nearby high-resolution frames keeps
     // the turn regular without double-image ghosting for the full interval.
     if(frames>1&&f-cell>.68){ctx.globalAlpha=smooth((f-cell-.68)/.32);paintFrame((cell+1)%frames);ctx.globalAlpha=1;}
     shell.dataset.fallbackSpin=String(spin*Math.PI*2);
     // The body actually turns; the flag belongs to its stationary pole.
     const flagX=cx+size*.013,flagY=top-size*.033;
     const flutter=reduce.matches?0:Math.sin(elapsed*.004)*size*.011;
     ctx.fillStyle='#af935a';ctx.fillRect(flagX,flagY,size*.006,size*.062);
     ctx.beginPath();ctx.moveTo(flagX,flagY);ctx.quadraticCurveTo(flagX+size*.13,flagY+flutter,flagX+size*.247,flagY-size*.008);
     ctx.lineTo(flagX+size*.222,flagY+size*.024);ctx.lineTo(flagX+size*.247,flagY+size*.047);
     ctx.quadraticCurveTo(flagX+size*.13,flagY+size*.057+flutter,flagX,flagY+size*.051);ctx.closePath();
     ctx.fillStyle='#364a37';ctx.fill();ctx.strokeStyle='#b39460';ctx.lineWidth=.75;ctx.stroke();
     ctx.fillStyle='#f5d895';ctx.font='600 '+Math.max(6,size*.033)+'px Georgia,serif';ctx.textAlign='left';ctx.textBaseline='middle';
     ctx.fillText(greetingName||'Happy Birthday',flagX+size*.022,flagY+size*.027+flutter*.35,size*.192);
     ctx.restore();
     shell.dataset.fallbackRotor=String(cell);
    }
   }
   shell.dataset.modelPose=p.toFixed(3);shell.dataset.modelStage=p>.97?'carousel':p>.3?'musicbox-rises':'board-floor';
   shell.dataset.revealLip=lift.toFixed(3);
  }
  if(!reduce.matches)id=requestAnimationFrame(paint);
 };
 if(art.complete&&art.naturalWidth)usePoster();
 else {art.addEventListener('load',usePoster,{once:true});if(!art.src)art.src=endingPosterURL;}
 shell.dataset.modelRenderer='2d';shell.dataset.modelFallback='network';shell.dataset.flagName=greetingName;
 return {sheet,allowRise(){waitingForModel=false;},start(){paint(performance.now());},setPitch(q){pitch=q;if(reduce.matches)paint(performance.now());},
  dispose(){disposed=true;cancelAnimationFrame(id);art.removeEventListener('load',usePoster);sheet.remove();}};
}
function openCarousel(motionDriven){
 if(closeCarousel||phase!=='done')return;
 if(view==='desktop')desktopLift.setAttribute('aria-busy','true');
 else {finishSensor.setAttribute('aria-busy','true');finishLabel('正在準備');finishVisual(0,'loading');finishSensor.disabled=true;}
 const shell=document.createElement('section');shell.setAttribute('aria-label',greetingName?'生日結尾 · '+greetingName:'生日結尾');shell.setAttribute('aria-hidden','true');shell.inert=true;shell.dataset.carouselHandoff='waiting';
 shell.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:50;visibility:hidden;pointer-events:none';
 const close=document.createElement('button');close.type='button';close.className='hbd-carousel-replay';close.textContent='從頭重看';close.style.cssText='position:absolute;top:max(12px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));z-index:3;color:#514439;background:#f5ecdc;border:1px solid #a79d88;border-radius:22px;padding:7px 12px';shell.append(close);
 const label=document.createElement('p');label.className='carousel-credit';
 label.lang='en';label.setAttribute('aria-label','Powered by WonderX');
 const x=document.createElement('span');x.className='brand-x';x.textContent='𝙓';
 label.append('powered by 𝙒𝙊𝙉𝘿𝙀𝙍',x);shell.append(label);
 let mounted=null,light=null,cancelled=false,fadeTimer=0,modelGrace=0,soundHome=null,shown=false;
 const dockSound=()=>{
  soundHome=document.createComment('sound control');audioToggle.before(soundHome);
  shell.append(audioToggle);
 };
 const undockSound=()=>{
  if(!soundHome)return;
  soundHome.replaceWith(audioToggle);soundHome=null;
 };
 const cleanup=()=>{
  cancelled=true;clearTimeout(fadeTimer);clearTimeout(modelGrace);mounted?.dispose();light?.dispose();stopFinishSensor();undockSound();
  hbdSound.stop();clearCarouselWarm();shell.remove();layer.inert=false;closeCarousel=deliverTilt=null;
  finishSensor.removeAttribute('aria-busy');desktopLift.removeAttribute('aria-busy');
 };
 closeCarousel=cleanup;host.append(shell);
 close.addEventListener('click',()=>{cleanup();if(giftProfile||/^\/(?!full\.html$)[^/]+\/?$/i.test(location.pathname))window.location.reload();else window.location.assign('./full.html');});
 const snap=mosaic.snapshot(w,h,dpr);
 // Follow the actual lowering angle. One final orientation event is enough;
 // the visual renderer already damps the motion. Do not smooth the sensor
 // value twice or require more events after the phone has stopped moving.
 let highAngle=motionDriven?Math.max(0,trackedLiftDegrees()):0,lowAngle=null,lastTarget=1;
 const pitch=()=>motionDriven?lastTarget:1;
 const humanPitch=degrees=>{
  if(!Number.isFinite(degrees))return lastTarget;
  const limit=finishNear?7.5:9;
  if(lowAngle!==null){
   lowAngle=Math.min(lowAngle,degrees);
   const lift=degrees-lowAngle;
   lastTarget=Math.max(0,Math.min(1,(lift-1.25)/(limit-1.25)));
   if(lastTarget>=.96){highAngle=degrees;lowAngle=null;lastTarget=1;}
  }else{
   highAngle=Math.max(highAngle,degrees);
   const drop=highAngle-degrees;
   lastTarget=degrees<2.1?0:1-Math.max(0,Math.min(1,(drop-1.75)/(limit-1.75)));
   if(lastTarget<=.02){lowAngle=degrees;lastTarget=0;}
  }
  return lastTarget;
 };
 // The full renderer is built off the visible tree; a timed fallback cannot
 // collide with a slow model or a late promise from the first renderer.
 const stage=document.createElement('div');stage.style.cssText='position:absolute;inset:0;visibility:hidden';shell.prepend(stage);
 function showShell(){
  if(shown||cancelled)return;shown=true;
  shell.dataset.carouselHandoff='painted';shell.style.visibility='visible';shell.style.pointerEvents='';
  shell.removeAttribute('aria-hidden');shell.inert=false;layer.inert=true;dockSound();close.focus({preventScroll:true});
  finishSensor.removeAttribute('aria-busy');desktopLift.removeAttribute('aria-busy');hbdSound.startMusicBox();
 }
 function useLight(){
  if(cancelled||mounted||light)return;
  light=lightCarousel(shell,snap,motionDriven,pitch(),view==='mobile'&&!reduce.matches);
  if(motionDriven){deliverTilt=x=>light?.setPitch(humanPitch(x));light.setPitch(pitch());}
  light.start();showShell();
 }
 useLight();
 const openedAt=performance.now();
 if(view==='mobile')modelGrace=setTimeout(()=>light?.allowRise(),900);
 loadCarouselModule().then(async ({mountCarousel})=>{
  if(cancelled)return;
  const instance=await mountCarousel({shell:stage,snap,reduce,recipientName:greetingName,motion:motionDriven,pitch:pitch(),mobileVisual:view==='mobile',onTurn:()=>hbdSound.startMusicBox(),musicBeat:hbdSound.musicBoxBeat});
  if(cancelled){instance.dispose();return;}
  // Let the board start opening before handing off, even when cached.
  if(!reduce.matches){
   const wait=540-(performance.now()-openedAt);
   if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait));
  }
  if(cancelled){instance.dispose();return;}
  if(stage.dataset.modelRenderer!=='webgl'){instance.dispose();stage.remove();light?.allowRise();return;}
  clearTimeout(modelGrace);
  const last=light?Number(shell.dataset.modelPose):0;
  instance.primePose?.(last);
  instance.primeSpin?.(Number(shell.dataset.fallbackSpin)||0);
  const reflect=()=>{for(const k of ['modelPose','modelStage','modelPitch','modelRenderer','boardFits','flagName','musicRipple'])if(stage.dataset[k]!=null)shell.dataset[k]=stage.dataset[k];};
  const observer=new MutationObserver(reflect);observer.observe(stage,{attributes:true});
  mounted={dispose(){observer.disconnect();instance.dispose();}};
  if(motionDriven){deliverTilt=x=>instance.setPitch(humanPitch(x));instance.setPitch(pitch());}
  const first=light;
  if(first&&!reduce.matches){
   first.sheet.style.zIndex='1';first.sheet.style.transition='opacity 65ms ease-out';
   requestAnimationFrame(()=>{if(!cancelled)first.sheet.style.opacity='0';});
   fadeTimer=setTimeout(()=>{first.dispose();if(light===first)light=null;},105);
  }else {first?.dispose();light=null;}
  delete shell.dataset.modelFallback;
  stage.style.visibility='visible';reflect();showShell();instance.start();
 }).catch(()=>{useLight();light?.allowRise();});
}

new ResizeObserver(layout).observe(canvas);
 function hide(){
  pendingCascade=null;pushSurface.removeAttribute('aria-busy');stopImpactMedia();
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
  layer.hidden=false;view=phone?'mobile':'desktop';preloadImpact();const b=layer.getBoundingClientRect();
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
 return {open,hide,scrub,commit,retract,prewarm:earlyCarouselWarm};

}

}
