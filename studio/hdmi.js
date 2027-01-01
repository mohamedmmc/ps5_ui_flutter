// The portfolio build ships beside /studio/ on the preview server. Both pages keep their own controls.
const localBase='http://127.0.0.1:63454',publicBase='https://mohamedmelekchtourou.com';
const hosted=location.pathname.startsWith('/studio/')&&location.protocol.startsWith('http');
const base=hosted?location.origin:localBase;
let available=hosted;
if(!hosted){
 const ping=new Image();
 ping.onload=()=>available=true;
 ping.src=base+'/favicon-32.png'
}
const contentURL=pathname=>(available?base:publicBase)+pathname;
const source=$('#source'),signalScreen=$('#inputSignal'),tv=$('#tv'),desk=$('#desk'),mask=$('#tunnel');
let signal=null;
const easeInOut=t=>t*t*(3-2*t);
const blend=(a,b,t)=>a+(b-a)*t;
const phase=(t,lo,hi)=>easeInOut(clamp((t-lo)/(hi-lo)));
// Exact four-corner projection of a browser surface onto the 3D display.
function displayMatrix(points,W,H){
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=points;
 const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3;
 const a=x1-x2,b=x3-x2,c=y1-y2,d=y3-y2,det=a*d-b*c;
 if(Math.abs(det)<.1)return 'none';
 const g=(dx*d-b*dy)/det,h=(a*dy-dx*c)/det;
 return 'matrix3d('+[(x1*(1+g)-x0)/W,(y1*(1+g)-y0)/W,0,g/W,
   (x3*(1+h)-x0)/H,(y3*(1+h)-y0)/H,0,h/H,0,0,1,0,x0,y0,0,1].join(',')+')'
}
function driveHDMI(normal,ar,flat,now){
 const s=signal;
 let t=s.moving?clamp((now-s.at)/s.duration):1;
 if(s.back)t=s.from*(1-t);
 // The camera waits in front of the monitor until the console has answered, one way or the other.
 else if(s.moving&&!s.answer&&t>.6){t=.6;s.at=now-.6*s.duration}
 s.t=t;
 // The console stays inside the border of the monitor until the camera has reached it.
 const k=phase(t,.155,.84),morph=phase(t,.84,.999);
 const camera=!flat&&k>0?matrix(...toward(facing(D.planes[0],ar),k),ar):normal;
 const bounds=frm.getBoundingClientRect(),W=source.clientWidth,H=source.clientHeight;
 const dest=[[0,0],[W,0],[W,H],[0,H]];
 const points=D.planes[0].slice().reverse().map((pt,i)=>{
  const [x,y]=project(camera,pt);
  return [blend(bounds.left+x*bounds.width,dest[i][0],morph),blend(bounds.top+y*bounds.height,dest[i][1],morph)]
 });
 mask.style.opacity=String(phase(t,.29,.92));
 // Keep the receiver in its final responsive layout. Counter the letterboxing
 // during the approach so the boot logo and HDMI badge stay circular.
 const w=(points[1][0]+points[2][0]-points[0][0]-points[3][0])*.5;
 const h=(points[2][1]+points[3][1]-points[0][1]-points[1][1])*.5;
 const ratio=Math.max(.15,w*H/(h*W));
 const y=Math.max(1,ratio),x=Math.max(1,1/ratio);
 tv.style.transform=morph===1?'none':'scale('+x+','+y+')';
 $('#osd').style.transform='scaleY('+ratio+')';
 signalScreen.style.transform=morph===1?'none':displayMatrix(points,W,H);
 if(!s.back){
  if(!s.switched&&(t>.14||s.quick)){s.switched=true;changeInput(2);tone(544)}
  if(!s.launched&&(t>.213||s.quick)){s.launched=true;startReceiver(s)}
  source.classList.toggle('clean',(t>.499||s.quick)&&!!s.answer);
  if(t>=1&&s.moving){
   s.moving=false;source.classList.add('active');
   if(s.answer==='live'){s.receiver?.focus({preventScroll:true});wayBack()}else $('#again')?.focus({preventScroll:true})
  }
 }else if(t<=0){
  tv.replaceChildren();source.hidden=true;source.className='';signal=null;area.inert=false;
  if(!panel.open)$('.ps').focus({preventScroll:true});invalidate();stir();
  if(here().v==='console')playConsole();else if(here().v==='worlds')openWorlds(here())
 }
 return camera
}
function changeInput(channel){
 $('#osd b').textContent=channel;$('#osd small').textContent=channel===2?'PS5':'MacBook Pro';
 source.classList.toggle('switched',channel===2)
}
// Says once, when the console has started, how to come back from it.
let wayTimer=0;
function wayBack(){source.classList.add('told');clearTimeout(wayTimer);wayTimer=setTimeout(()=>source.classList.remove('told'),6500)}
const consolePath='/fr/?os=console&intro=1';
// No console behind the screen: say so, and leave the visitor three ways out. Nothing opens by itself.
function noConsole(s){
 if(signal!==s||s.back||s.answer)return;
 clearTimeout(s.timeout);s.answer='none';s.receiver=null;
 tv.innerHTML='<div class="bridge">'+icon('orbit')+'<strong>La console ne répond pas</strong><p>'+(available?'Le site n’est pas à côté du studio, ou il met trop de temps à répondre.':'Elle a besoin du site, et il n’est pas lancé à côté du studio.')+'</p><div class="row"><button type="button" id="again" class="primary">'+icon('reset')+' Réessayer</button><button type="button" id="giveUp" class="outline">'+icon('arr','left')+' Retour au studio</button><a class="outline" href="'+publicBase+consolePath+'" target="_blank" rel="noopener noreferrer">Ouvrir le site '+icon('open')+'</a></div></div>';
 $('#again').onclick=()=>{s.answer=null;startReceiver(s);desk.focus({preventScroll:true})};
 $('#giveUp').onclick=()=>up('desk');
 if(!s.moving)$('#again').focus({preventScroll:true})
}
function startReceiver(s){
 const receiver=el('iframe');s.receiver=receiver;receiver.title='Console MMC · PS5';
 receiver.allow='fullscreen; autoplay; gamepad';receiver.allowFullscreen=true;
 clearTimeout(s.timeout);s.timeout=setTimeout(()=>noConsole(s),9000);
 const arrived=()=>{
  if(signal!==s||s.back||s.receiver!==receiver||s.answer==='none')return;
  let doc=null;try{doc=receiver.contentDocument}catch{}
  // On the same address the page can be read: it must be the console, not an error page.
  if(hosted&&!s.answer&&!doc?.querySelector('#console')){noConsole(s);return}
  clearTimeout(s.timeout);
  const first=!s.answer;s.answer='live';
  receiver.classList.add('live');
  if(!s.moving){receiver.focus({preventScroll:true});if(first)wayBack()}
  doc?.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&e.shiftKey){e.stopImmediatePropagation();e.preventDefault();closeConsole()}
  },true);
  invalidate()
 };
 receiver.onload=arrived;receiver.onerror=()=>noConsole(s);
 const begin=()=>{if(signal===s&&!s.back){receiver.src=base+consolePath;tv.innerHTML='<div class="bridge wait">'+icon('orbit')+'</div>';tv.append(receiver)}};
 if(hosted)begin();
 else{
  // The studio opened as a file: is the site running on this computer?
  const ping=new Image();
  ping.onload=()=>{available=true;begin()};ping.onerror=()=>{available=false;noConsole(s)};
  ping.src=base+'/favicon-32.png?'+Date.now()
 }
}
function playConsole(){
 if(signal||dive||!paintDriver)return;
 stopPreview();
 closeMenu();tip.hidden=true;active=-1;intro=0;pointers.clear();go.px=go.pz=0;
 signal={moving:true,at:performance.now(),duration:reduced.matches?1:3220,quick:reduced.matches,t:0};
 source.hidden=false;source.className='';changeInput(1);
 tv.style.opacity='0';tv.style.transition='opacity .19s';tv.replaceChildren();
 area.inert=true;area.classList.add('engaged');
 area.scrollTop=0;desk.focus({preventScroll:true});tone(292);invalidate();
 const ref=signal;requestAnimationFrame(()=>{if(signal===ref&&!ref.back)tv.style.opacity=1})
}
function leaveConsole(){
 if(!signal||signal.back)return;
 const s=signal;
 clearTimeout(s.timeout);clearTimeout(wayTimer);s.back=true;s.from=s.t;s.at=performance.now();
 s.duration=reduced.matches?1:Math.max(250,1390*s.t);s.moving=true;
 source.classList.remove('active','clean','told');changeInput(1);
 tv.style.transition='opacity .38s';tv.style.opacity='0';
 s.receiver?.contentDocument?.querySelectorAll('video,audio').forEach(v=>v.pause());
 area.classList.remove('engaged');desk.focus({preventScroll:true});tone(368);invalidate()
}
// The console has its own pages: they pile up in the history above ours, so leaving replaces our entry instead of going back.
const closeConsole=()=>{if(here().v==='console')swap({v:'desk'});else leaveConsole()};
$('.ps').onclick=()=>enter({v:'console'});desk.onclick=closeConsole;
// Inside the console Échap opens its own menu. Maj + Échap leaves it, here and there.
window.addEventListener('keydown',e=>{
 if(!signal||e.key!=='Escape')return;
 e.preventDefault();
 if(e.shiftKey||signal.moving||signal.answer!=='live')closeConsole();else signal.receiver?.focus({preventScroll:true})
});
// The screens of the desk live on their own: a silent film on the left monitor, the wallpapers on the MacBook, a picture
// that changes on the wall. One button stops them, and they also stop behind a window, in the PS5, in a hidden tab or out of sight.
const store='studio:ecrans';
let screensOn=(()=>{try{return localStorage.getItem(store)??(reduced.matches?'0':'1')}catch{return reduced.matches?'0':'1'}})()==='1';
let inView=true,ticking=0,tickAt=0,lastTick=0,pace=16;
const playing=()=>screensOn&&inView&&!document.hidden&&!panel.open&&!signal&&!dive&&!!paintDriver&&!paintDriver.flat;
function tick(now){
 if(!playing()){ticking=0;laptop.rest();return}
 ticking=requestAnimationFrame(tick);
 // Thirty pictures a second, or fifteen on a computer that has trouble keeping up.
 pace+=(Math.min(now-lastTick,120)-pace)*.04;lastTick=now;
 const dt=now-tickAt;if(dt<(pace>27?64:31))return;
 tickAt=now;laptop.step(Math.min(dt,400));paintDriver.screen(2);wall.step(Math.min(dt,400));reel?.draw?.();invalidate()
}
function stir(){
 if(!playing())return;
 if(!ticking){tickAt=lastTick=performance.now();ticking=requestAnimationFrame(tick)}
 if(!reel)cuePreview(previewID<0?chosen:previewID)
}
function nameScreens(){
 const say=screensOn?'Mettre les écrans en pause':'Animer les écrans';
 $$('[data-screens]').forEach(b=>{b.innerHTML=icon(screensOn?'pause':'play');b.title=say;b.setAttribute('aria-label',say)})
}
$$('[data-screens]').forEach(b=>b.onclick=()=>{
 screensOn=!screensOn;try{localStorage.setItem(store,screensOn?'1':'0')}catch{}
 nameScreens();if(screensOn)stir();else{stopPreview();laptop.rest()}
});
nameScreens();
let previewTimer=0,reel=null;
function stopPreview(restore=true){
 clearTimeout(previewTimer);
 if(!reel)return;
 const r=reel;reel=null;
 r.video.pause();r.video.removeAttribute('src');r.video.load();
 if(restore&&r.art&&r.token===photoToken){
  screens[0].getContext('2d').drawImage(r.art,0,0);
  paintDriver?.screen(0);invalidate()
 }
}
function cuePreview(i){
 stopPreview();
 const p=D.items[i],loop=p.loop;
 if(!(hosted||loop?.startsWith('data:'))||!(loop||p.video.length)||navigator.connection?.saveData)return;
 previewTimer=setTimeout(async()=>{
  if(!playing())return;
  const media=loop?null:p.video[({1:2,2:2,3:1,4:1,5:1,13:1,17:1,22:3,23:2,27:2})[i]??0];
  if(!loop&&!media)return;
  const token=photoToken,video=el('video'),r=reel={video,token};
  const title=loop&&p.over?await loadPic(at(p.over)).catch(()=>null):null;
  if(reel!==r)return;
  video.muted=true;video.playsInline=true;video.preload='auto';video.loop=!!loop;video.src=loop?at(loop):contentURL(media.url);
  video.onerror=()=>{if(reel===r)stopPreview()};
  try{
   // The trailer waits behind its logo until enough of it is there to play to the end in one go.
   if(i===0&&video.readyState<4)await new Promise(go=>{video.addEventListener('canplaythrough',go,{once:true});setTimeout(go,20000)});
   if(reel!==r)return;
   await video.play();
   if(reel!==r)return;
   const art=r.art=el('canvas');art.width=1440;art.height=810;
   art.getContext('2d').drawImage(screens[0],0,0);
   const c=screens[0].getContext('2d'),born=performance.now();
   let previous=-1,rest=0;
   r.draw=()=>{
    const t=video.currentTime,end=Math.min(video.duration||10,10);
    // Between two turns, the title of the project comes back for a moment.
    if(!loop&&(video.ended||t>=end-.03)){
     if(!rest){rest=performance.now();video.pause();c.drawImage(art,0,0);paintDriver.screen(0)}
     else if(performance.now()-rest>1900){rest=0;previous=-1;video.currentTime=0;video.play().catch(()=>{})}
     return
    }
    if(rest||video.readyState<2||Math.abs(t-previous)<1/31)return;
    previous=t;
    const w=video.videoWidth,h=video.videoHeight,tall=w<h;
    const scale=tall?744/h:(loop?Math.max:Math.min)(1440/w,810/h),W=w*scale,H=h*scale;
    c.save();
    c.drawImage(art,0,0);c.globalAlpha=loop?clamp((performance.now()-born)/700):clamp(Math.min(t*2.6,(end-t)*2.6));
    if(tall){
     c.fillStyle='#131321';c.fillRect(750,0,696,810);glow(c,1084,425,498,p.accent+'6f');
     round(c,1090-W/2-9,24,W+18,H+18,46,'#111219','#cecedf',4);
     c.beginPath();c.roundRect(1090-W/2,33,W,H,37);c.clip();
     c.drawImage(video,1090-W/2,33,W,H)
    }else{
     c.fillStyle='#060718';c.fillRect(0,0,1440,810);
     c.drawImage(video,(1440-W)/2,(810-H)/2,W,H);
     // Hang On, Kitty! keeps its title above the swing. The trailer of The Landlord needs none.
     if(title)c.drawImage(title,0,0,1440,810);
     else if(!loop){
      c.fillStyle=gradient(c,0,585,0,810,'#04051200','#040512f1');c.fillRect(0,585,1440,225);
      label(c,p.n,60,742,59,'#fff',555,-1.4);arrow(c,1320,692,45,'#fff')
     }
    }
    c.restore();paintDriver.screen(0)
   }
  }catch{if(reel===r)stopPreview()}
 },730)
}
panel.addEventListener('close',()=>{if(!panel.open)stir()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview();laptop.rest()}else stir()});
new IntersectionObserver(([e])=>{inView=e.isIntersecting;if(inView)stir();else{stopPreview();laptop.rest()}},{threshold:.05}).observe(frm);


launchStudio()
