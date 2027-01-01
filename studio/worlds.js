// The MacBook shows the four animated wallpapers of « Médias » (Matrix, Nokron, Shinjuku Neon, Graphite), like a locked Mac.
// A click walks up to its screen until the wallpaper fills the window: there they are large, with their Mac download.
const worlds=D.worlds,many=worlds.length;
const wallDate=()=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Tunis',weekday:'long',day:'numeric',month:'long'}).format(new Date());
const wallTime=()=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Tunis',hour:'2-digit',minute:'2-digit'}).format(new Date());
const laptop=(()=>{
 const out=screens[2],c=out.getContext('2d'),W=out.width,H=out.height,turn=D.stay*many;
 const tiny=[],large=[];
 // `held` : the picture to show until the film is there, or until it has reached it.
 let film=null,now=0,held=0,lit=0,over=false,saw=-1;
 const cover=pic=>{
  const w=pic.videoWidth||pic.width,h=pic.videoHeight||pic.height,f=Math.max(W/w,H/h);
  c.drawImage(pic,(W-w*f)/2,(H-h*f)/2,w*f,h*f)
 };
 const indexAt=t=>Math.floor(t/D.stay)%many;
 // The film cuts from one wallpaper to the next: here the switch of the site plays between the last picture of one and the
 // first ones of the other. Without WebGL the last picture fades away.
 const snap=Object.assign(el('canvas'),{width:960,height:602}),mix=Object.assign(el('canvas'),{width:960,height:602});
 const sctx=snap.getContext('2d'),mctx=mix.getContext('2d');
 let kept=-1,melting='',gone=0,engine=null;
 function melt(k){
  gone=1;
  if(!engine){
   // The engine measures its canvas on the page, so it lives there, out of sight.
   const room=el('div'),gl=el('canvas');room.className='backstage';room.setAttribute('aria-hidden','true');room.append(gl);document.body.append(room);
   try{engine=new Shared.Renderer(gl)}catch{engine={}}
  }
  if(!engine.ok||pace>27){melting='fade';return}
  melting='fx';mctx.drawImage(snap,0,0);
  engine.run(worlds[k].fx,()=>({el:snap,w:960,h:602}),()=>film?.readyState>1?{el:film,w:film.videoWidth,h:film.videoHeight}:null,
   {origin:[.5,.5],ms:Shared.DURATION[worlds[k].fx],onFirst(){},onDraw(){mctx.drawImage(engine.canvas,0,0,960,602)}})
   .then(ok=>melting=ok?'':'fade',()=>melting='')
 }
 function draw(){
  c.globalAlpha=1;
  if(melting==='fx')cover(mix);
  else if(held<0&&film.readyState>1){cover(film);if(melting){c.globalAlpha=gone;cover(snap);c.globalAlpha=1}}
  else{const pic=large[now]||tiny[now];if(pic)cover(pic);else{c.fillStyle='#000';c.fillRect(0,0,W,H)}}
  c.fillStyle=gradient(c,0,0,0,H,'#0008','#0000','#0000','#000000b0');c.fillRect(0,0,W,H);
  c.textAlign='center';
  label(c,wallDate(),W/2,88,37,'#ffffffe0',520);label(c,wallTime(),W/2,206,134,'#ffffffdb',600,-3);
  c.textAlign='left';
  const w=148,h=92,gap=22,x0=(W-many*w-(many-1)*gap)/2,y=H-h-34;
  worlds.forEach((_,k)=>{
   const x=x0+k*(w+gap),on=k===now;
   c.globalAlpha=on?1:.88;if(tiny[k])fit(c,tiny[k],x,y,w,h,17);
   c.globalAlpha=1;round(c,x,y,w,h,17,null,on?'#fff':'#ffffff66',on?6:2.5)
  });
  if(lit>0){
   // Under the pointer: this screen opens.
   c.globalAlpha=lit;c.fillStyle='#0006';c.fillRect(0,0,W,H);
   round(c,W/2-64,H/2-38,128,128,64,'#fff');
   c.strokeStyle='#15151f';c.lineWidth=9;c.lineCap=c.lineJoin='round';
   for(const s of [-1,1]){const a=W/2,b=H/2+26;c.beginPath();c.moveTo(a+s*8,b-s*8);c.lineTo(a+s*27,b-s*27);c.moveTo(a+s*6,b-s*27);c.lineTo(a+s*27,b-s*27);c.lineTo(a+s*27,b-s*6);c.stroke()}
   c.globalAlpha=1
  }
 }
 const push=()=>{draw();paintDriver?.screen(2);invalidate()};
 return {
  get now(){return now},
  step(dt){
   lit=clamp(lit+(over?dt:-dt)/180);
   if(film){
    if(film.paused)film.play().catch(()=>{});
    if(held>=0&&!film.seeking&&film.readyState>2&&indexAt(film.currentTime)===held)held=-1;
    if(held<0){
     const k=indexAt(film.currentTime),left=D.stay-film.currentTime%D.stay;
     if(k===now&&left<.3&&film.readyState>1){sctx.drawImage(film,0,0,960,602);kept=k}
     if(k!==now){if(kept===now&&!reduced.matches)melt(k);kept=-1;now=k}
     if(melting==='fade'){gone-=dt/650;if(gone<=0)melting=''}
    }
   }else if((hosted||D.veille?.startsWith('data:'))&&D.veille&&!navigator.connection?.saveData){
    film=el('video');film.muted=film.loop=film.playsInline=true;film.preload='auto';film.src=at(D.veille);
    film.onerror=()=>{film=null;D.veille=null;held=now}
   }
   draw();
   if(saw!==now){saw=now;nameMac?.()}
  },
  rest(){if(film&&!film.paused)film.pause()},
  // The pointer or the keyboard is on it: the sharp picture of this wallpaper is fetched, in case it opens.
  hold(on){over=on;if(on)this.fetch(now);if(!playing()){lit=on?1:0;push()}},
  fetch(k){return loadPic(contentURL(worlds[k].poster)).then(pic=>large[k]=pic).catch(()=>null)},
  // Back from the large view: the same wallpaper is on the desk.
  show(k){
   now=held=k;lit=0;over=false;melting='';kept=-1;nameMac?.();
   if(film)film.currentTime=(k*D.stay+D.stay*.35)%turn;
   push()
  },
  async ready(){await Promise.all(worlds.map(async(w,k)=>tiny[k]=await loadPic(w.tiny).catch(()=>null)));push()}
 }
})();

// ---------- The large view
const wView=$('#worlds'),wFilm=$('#wFilm'),wUi=$('#wUi'),wHow=$('#wHow'),wName=$('#wName'),macRatio=1.6;
// A Mac, and neither an iPhone nor an iPad that asks for the desktop site: only there does the download start at once.
const isMac=/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints<2;
let dive=null,wShown=-1,wMoving=!reduced.matches,idleTimer=0;
// Where to stand to face a screen of the desk, so close that it just fills the picture and its border leaves it.
function facing(plane,ar,lens=46){
 const mid=[0,1,2].map(k=>plane.reduce((s,p)=>s+p[k],0)/4),[u,v]=[plane[1],plane[3]].map(p=>p.map((a,k)=>a-plane[0][k]));
 const n=norm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]),far=Math.min(Math.hypot(...u),Math.hypot(...v)*ar)*.49*lens/18;
 return [mid.map((a,k)=>a+n[k]*far),mid,lens]
}
function toward(pose,k){
 const [eye,to,lens]=D.cams[0],x=view.x+view.px,z=view.z+view.pz,mix=(a,b)=>a.map((v,j)=>v+(b[j]-v)*k);
 return [mix([x,eye[1]+view.zoom*3.44+.032*x*x,eye[2]+z],pose[0]),mix([x*.137,to[1],to[2]+z*.075],pose[1]),lens*(1+view.zoom*.07)*(1-k)+pose[2]*k]
}
function driveWorlds(normal,ar,flat,now){
 const s=dive;
 let t=s.moving?clamp((now-s.at)/s.duration):1;if(s.back)t=s.from*(1-t);
 s.t=t;
 // The film stays inside the border of the MacBook until the camera has reached it. Only then does it take the window.
 const k=phase(t,0,.8),morph=phase(t,.8,1);
 const cam=!flat&&k>0?matrix(...toward(facing(D.planes[2],ar),k),ar):normal;
 // The picture keeps its own proportions all the way.
 const bounds=frm.getBoundingClientRect(),W=Math.max(innerWidth,innerHeight*macRatio),H=W/macRatio,X=(innerWidth-W)/2,Y=(innerHeight-H)/2;
 const end=[[X,Y],[X+W,Y],[X+W,Y+H],[X,Y+H]];
 const points=D.planes[2].slice().reverse().map((pt,i)=>{
  const [x,y]=project(cam,pt);
  return [blend(bounds.left+x*bounds.width,end[i][0],morph),blend(bounds.top+y*bounds.height,end[i][1],morph)]
 });
 wFilm.style.width=W+'px';wFilm.style.height=H+'px';
 wFilm.style.transform=morph===1?'translate('+X+'px,'+Y+'px)':displayMatrix(points,W,H);
 wFilm.style.opacity=phase(t,.3,.5);$('#wDark').style.opacity=phase(t,.25,.9);
 wView.classList.toggle('there',t>.86&&!s.back);
 if(!s.back){
  if(t>=1&&s.moving){s.moving=false;if(!wHow.contains(document.activeElement))wName.focus({preventScroll:true});rewind();lively();clockGlass()}
 }else if(t<=0){
  dive=null;wView.hidden=true;glass?.stop();if(!carousel.busy)carousel.release();else carousel.pause();queue=null;wShown=-1;area.inert=false;area.classList.remove('engaged');
  if(!panel.open)$('#hot [data-mac]')?.focus({preventScroll:true});
  invalidate();stir();
  if(here().v==='console')playConsole()
 }
 return cam
}
function openWorlds(r){
 if(signal||!paintDriver)return;
 if(!dive){
  stopPreview();closeMenu();tip.hidden=true;active=-1;intro=0;pointers.clear();go.px=go.pz=0;
  dive={moving:true,at:performance.now(),duration:reduced.matches?1:1500,t:0};
  wMoving=!reduced.matches;wView.hidden=false;wView.className='';wHow.hidden=true;
  area.inert=true;area.classList.add('engaged');tone(318)
 }else if(dive.back){dive.back=false;dive.moving=true;dive.at=performance.now()-dive.t*1500;dive.duration=1500;area.inert=true;area.classList.add('engaged')}
 showWorld(r.i??0);openHow(!!r.how);invalidate()
}
function leaveWorlds(){
 if(!dive||dive.back)return;
 clearTimeout(idleTimer);wView.className=wView.classList.contains('glass')?'glass':'';openHow(false);
 laptop.show(Math.max(0,wShown));
 dive.back=true;dive.from=dive.t;dive.at=performance.now();dive.moving=true;
 dive.duration=reduced.matches?1:Math.max(220,1050*dive.t);tone(300);invalidate()
}
const size=w=>w.mb+' Mo';
// The switch is the one of the PS5's « Médias » (src/scripts/media/worlds.ts, packed by shared.ts): each wallpaper arrives
// with its own effect, and a click opens a portal where the pointer is. Quick presses add up instead of getting lost.
let carousel=null,queue=null,portal=null,byItself=false,glass=null;
const cards=[];
function showWorld(k){
 if(k===wShown&&carousel)return;
 const first=wShown<0;wShown=k;
 if(!carousel){
  wFilm.style.backgroundImage='url('+worlds[k].tiny+')';
  carousel=new Shared.Worlds(wFilm,worlds.map(w=>({video:contentURL(w.video),videoSmall:contentURL(w.small),poster:contentURL(w.poster),fx:w.fx})),{start:k,still:!!navigator.connection?.saveData});
  carousel.onFrame=c=>glass?.through(c,carousel.video);
  carousel.vids.forEach((v,j)=>v.addEventListener('timeupdate',()=>{if(v.duration)cards[j].style.setProperty('--pos',(v.currentTime/v.duration).toFixed(3))}));
  if(!wMoving)carousel.pause();
  if(!reduced.matches)carousel.warm([worlds[(k+1)%many].fx,'portal',...worlds.map(w=>w.fx)].filter((f,j,all)=>all.indexOf(f)===j))
 }else if(first){
  wFilm.style.backgroundImage='url('+worlds[k].tiny+')';
  if(carousel.busy)queue=[k,null];else carousel.jump(k);
  if(wMoving)carousel.resume()
 }else turn(k,portal);
 portal=null;
 if(first||reduced.matches)fillWorld(k);
 else{wView.classList.add('turning');setTimeout(()=>{wView.classList.remove('turning');if(wShown===k)fillWorld(k)},420)}
}
async function turn(k,from){
 if(carousel.busy){queue=k===carousel.target?null:[k,from];return}
 if(k===carousel.i)return;
 if(!wMoving)carousel.prefetch(k);
 hold();
 await carousel.go(k,reduced.matches?'fade':from?'portal':worlds[k].fx,from||undefined);
 if(!dive){carousel.release();return}
 carousel.prefetch((k+1)%many);rewind();
 if(queue){const [j,f]=queue;queue=null;turn(j,f)}
}
function fillWorld(k){
 const w=worlds[k];
 wName.textContent=w.name;$('#wText').textContent=w.text;$('#wNote').textContent=w.note||'';$('#wCount').textContent='0'+(k+1)+' / 0'+many;
 $('#wGet').innerHTML=icon('cv')+' Télécharger<small>'+size(w)+'</small>';$('#wGet').setAttribute('aria-label','Télécharger '+w.name+' pour Mac · '+size(w));
 cards.forEach((b,i)=>b.setAttribute('aria-current',i===k));
 if(!byItself)$('#wSaid').textContent='Fond '+(k+1)+' sur '+many+' : '+w.name;
 byItself=false;
 if(!wHow.hidden)fillHow()
}
const upcoming=()=>queue?queue[0]:wShown;
function goWorld(d,from=null,alone=false){
 if(!dive||dive.back||dive.t<.86)return;
 const k=(upcoming()+d+many)%many;byItself=alone;portal=from;
 if(!alone)tone(340+k*22);
 swap({v:'worlds',i:k});if(!alone)lively()
}
// The slideshow: the bar of the card fills in twelve seconds, then the next wallpaper comes. It waits while someone reads,
// points at the controls or uses the keyboard, behind another window, and when the wallpapers are stopped.
function hold(){
 const on=!wMoving||!dive||dive.back||!wHow.hidden||document.hidden||!!carousel?.busy||!!wUi.querySelector(':focus-visible:not(h2)')||!!wUi.querySelector('#wInfo:hover,#wNav:hover,.step:hover');
 wView.classList.toggle('held',on)
}
function rewind(){wView.classList.remove('auto');void wView.offsetWidth;wView.classList.toggle('auto',wMoving);hold()}
// A still pointer: only the wallpaper and the time remain, as on a locked screen. Anything brings the rest back.
function lively(){
 wView.classList.remove('idle');clearTimeout(idleTimer);hold();
 if(!dive||dive.back||!wHow.hidden||coarse.matches)return;
 idleTimer=setTimeout(()=>{if(dive&&!dive.back&&wHow.hidden&&!wUi.querySelector(':focus-visible:not(h2)')&&!wUi.querySelector('#wInfo:hover,#wNav:hover'))wView.classList.add('idle')},5200)
}
['pointermove','pointerdown','keydown','focusin','focusout'].forEach(k=>wView.addEventListener(k,()=>k==='focusout'?setTimeout(hold):lively()));
document.addEventListener('visibilitychange',()=>{if(!dive)return;if(document.hidden)carousel?.pause();else if(wMoving)carousel?.resume();hold()});
worlds.forEach((w,k)=>{
 const b=el('button');b.type='button';b.innerHTML='<img alt="" src="'+w.tiny+'"><span class="nm">'+esc(w.name)+'</span><span class="bar"></span>';
 const middle=()=>{const r=b.getBoundingClientRect();return [(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]};
 b.onclick=()=>{if(k!==upcoming())goWorld(k-upcoming()+many,middle())};
 b.onpointerenter=b.onfocus=()=>carousel?.prefetch(k);
 b.querySelector('.bar').onanimationend=()=>goWorld(1,null,true);
 cards.push(b);$('#wRail').append(b)
});
$('#wPrev').onclick=()=>goWorld(-1);$('#wNext').onclick=()=>goWorld(1);$('#wLeave').onclick=()=>up('desk');
// The wallpaper itself: the next one opens where it was clicked.
wUi.addEventListener('click',e=>{if(e.target===wUi)goWorld(1,[e.clientX/innerWidth,e.clientY/innerHeight])});
function nameMoving(){
 const b=$('#wStill'),say=wMoving?'Mettre les fonds en pause':'Animer les fonds';
 b.innerHTML=icon(wMoving?'pause':'play');b.title=say;b.setAttribute('aria-label',say)
}
$('#wStill').onclick=()=>{
 wMoving=!wMoving;nameMoving();
 if(wMoving)carousel?.resume();else carousel?.pause();
 rewind()
};
nameMoving();
// ---------- « Télécharger » : on a Mac the file comes at once, and the panel says how to install it, as on the site.
const zipOf=w=>publicBase+w.zip;
function fetchZip(w){
 const a=el('a');a.href=zipOf(w);a.download=w.zip.split('/').pop();a.hidden=true;document.body.append(a);a.click();a.remove()
}
$('#wGet').onclick=()=>{
 if(isMac)fetchZip(worlds[wShown]);
 enter({v:'worlds',i:wShown,how:true})
};
function fillHow(){
 const w=worlds[wShown],h=D.how,say=t=>esc(t).replaceAll('{t}',esc(w.name));
 $('#wHowIn').innerHTML='<p class="label">'+esc(h.kicker)+'</p><h2 id="wHowTitle" tabindex="-1">'+say(h.title)+'</h2><p>'+esc(h.lead)+'</p>'
  +'<ul class="needs"><li>'+esc(h.needs)+'</li><li>'+size(w)+'</li><li>'+esc(h.time)+'</li></ul>'
  +'<p class="said">'+esc(isMac?h.started:h.notMac)+'</p>'
  +'<div class="row"><a class="primary" href="'+esc(zipOf(w))+'" download>'+icon('cv')+' '+esc(h.get)+' · '+size(w)+'</a>'+(isMac?'':'<button type="button" class="outline" id="wCopy" aria-live="polite">'+icon('copy')+' '+esc(h.copy)+'</button>')+'</div>'
  +'<ol>'+h.steps.map(s=>'<li><b>'+say(s.t)+'</b><span>'+say(s.d)+'</span>'+(s.keys?'<span class="keys">'+s.keys.map(k=>'<kbd>'+esc(k)+'</kbd>').join('')+'</span>':'')+'</li>').join('')+'</ol>'
  +'<details><summary>'+esc(h.good)+'</summary><ul>'+h.goodItems.map(t=>'<li>'+say(t)+'</li>').join('')+'</ul></details>'
  +(w.note||w.credit?'<p class="credit">'+esc([w.note,w.credit].filter(Boolean).join(' '))+' '+w.links.map(l=>'<a href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(l.t)+'</a>').join(', ')+'</p>':'');
 if($('#wCopy'))copyOn($('#wCopy'),zipOf(w),h.copied)
}
function openHow(on){
 if(on===!wHow.hidden)return;
 wHow.hidden=!on;wView.classList.toggle('how',on);wUi.inert=on;hold();
 if(on){fillHow();$('#wHowIn').scrollTop=0;$('#wHowTitle').focus({preventScroll:true})}
 else if(dive&&!dive.back)$('#wGet').focus({preventScroll:true});
 lively()
}
$('#wHowClose').onclick=()=>up();
wView.addEventListener('pointerdown',e=>{if(!wHow.hidden&&!wHow.contains(e.target)){e.preventDefault();up()}});
window.addEventListener('keydown',e=>{
 if(!dive||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){e.preventDefault();up()}
 else if(wHow.hidden&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();goWorld(e.key==='ArrowLeft'?-1:1)}
});
let wSwipe=null;
wView.addEventListener('touchstart',e=>{wSwipe=e.touches.length===1&&!wHow.contains(e.target)?e.touches[0]:null},{passive:true});
wView.addEventListener('touchend',e=>{
 if(!wSwipe)return;
 const dx=e.changedTouches[0].clientX-wSwipe.clientX,dy=e.changedTouches[0].clientY-wSwipe.clientY;wSwipe=null;
 if(Math.abs(dx)>46&&Math.abs(dy)<Math.abs(dx)*.7)goWorld(dx<0?1:-1)
},{passive:true});
const wallClock=()=>{$('#wDay').textContent=wallDate();$('#wHour').textContent=wallTime();glass?.set(wallTime())};
wallClock();setInterval(wallClock,10000);
// The time in liquid glass, as on the locked Mac of « Médias »: the wallpaper bends through the digits. Otherwise the text stays.
function clockGlass(){
 // A page opened as a file may not read the pixels of the site's videos.
 if(!hosted)return;
 if(glass===null){
  glass=Shared.glassClock($('#wGlass'),'Outfit, sans-serif');
  if(!glass.ok){glass=undefined;return}
  glass.set(wallTime())
 }
 if(!glass||!dive||dive.back)return;
 wView.classList.add('glass');glass.start(carousel.video);glass.intro(reduced.matches?0:700)
}
window.addEventListener('resize',()=>{if(dive&&glass?.ok)glass.resize()});

// ---------- The pictures on the wall: Workiversary on the side of the work, and on the side of the games Hang On, Kitty!
// in turn with Nightreign. The picture under the pointer stays, so the click opens the one that is seen.
const wall=(()=>{
 const pics=[],last=9000,melt=900;let k=0,age=0;
 const put=(n,pic)=>{if(!pic)return;screens[n].getContext('2d').drawImage(pic,0,0,1040,780);paintDriver?.screen(n)};
 return {
  get night(){return k===1},held:false,
  step(dt){
   if(this.held||!pics[2])return;
   age+=dt;if(age<last)return;
   const c=screens[4].getContext('2d'),u=clamp((age-last)/melt);
   c.globalAlpha=1;c.drawImage(pics[1+k],0,0,1040,780);c.globalAlpha=u;c.drawImage(pics[2-k],0,0,1040,780);c.globalAlpha=1;
   if(u===1){k=1-k;age=0;nameWall?.()}
   paintDriver.screen(4)
  },
  async load(){[pics[0],pics[1]]=await Promise.all(D.walls.slice(0,2).map(u=>loadPic(at(u)).catch(()=>null)));put(3,pics[0]);put(4,pics[1])},
  async more(){pics[2]=await loadPic(at(D.walls[2])).catch(()=>null)}
 }
})();
