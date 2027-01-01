const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),el=tag=>document.createElement(tag);
const icon=(name,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+name+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const initial=[24,22,27,0,13,18,26,14,15,28,8,19,20,21,16,17,1,2,3,4,5,12,11,9,10,7,6,23,25];


const frm=$('#frame'),area=$('#studio'),panel=$('#panel'),body=$('#inside'),tip=$('#bubble');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
const screens=[el('canvas'),el('canvas'),el('canvas')];
screens.forEach((c,i)=>{c.width=i===2?1120:1440;c.height=i===2?698:810});
let chosen=24,filter=0,query='',sound=false,context,artist,clock=0;
let canvas=$('#space'),paintDriver,shots,icons=[],photos=[],photoToken=0;
const loadPic=async src=>{const i=new Image();i.src=src;await i.decode();return i};
const face=new FontFace('Outfit','url('+D.fonts+')',{weight:'100 900',display:'swap'});document.fonts.add(face);
function round(c,x,y,w,h,r,fill,stroke,sw=1){
 c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
}
function label(c,t,x,y,size,col='#fff',wt=450,spacing=0){
 c.fillStyle=col;c.font=wt+' '+size+'px Outfit, sans-serif';c.letterSpacing=spacing+'px';c.fillText(t,x,y);c.letterSpacing='0px'
}
function fit(c,im,x,y,w,h,r=0,contain=false){
 const f=(contain?Math.min:Math.max)(w/im.width,h/im.height);
 c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();c.drawImage(im,x+(w-im.width*f)/2,y+(h-im.height*f)/2,im.width*f,im.height*f);c.restore()
}
function gradient(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g
}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function arrow(c,x,y,s,color){c.save();c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(4,s/8);c.strokeStyle=color;c.beginPath();c.moveTo(x,y+s);c.lineTo(x+s,y);c.lineTo(x,y);c.moveTo(x+s,y);c.lineTo(x+s,y+s);c.stroke();c.restore()}
// Artwork is composed at the screen's native resolution, independently of the camera.
function drawProject(index,imgs){
 const p=D.items[index], c=screens[0].getContext('2d'), [main,alt]=imgs;
 c.save();c.fillStyle='#0d111e';c.fillRect(0,0,1440,810);
 const button=(x,y,w,bg='#fff9ed')=>{
  round(c,x,y,w,104,55,bg);label(c,'Découvrir',x+45,y+68,47,'#151325',570,-.7);arrow(c,x+w-77,y+37,32,'#151325')
 };
 if(index===24||index===22){
  fit(c,main,0,0,1440,810);
 }else if(index===27){
  fit(c,main,0,0,1440,810);
  c.fillStyle=gradient(c,0,420,0,810,'#05081c00','#060818e6');c.fillRect(0,420,1440,395);
  c.textAlign='center';c.font='68px Georgia,serif';c.fillStyle='#fff2cb';c.fillText('Nightfarer Ledger',720,718);arrow(c,1017,675,38,'#fff2cb')
 }else{
  let film=p.layout==='film';
  if(film){
   fit(c,main,70,-60,1710,958);
   c.fillStyle=gradient(c,0,0,1160,20,'#0c0719fc','#0b0815a9','#11071a00');c.fillRect(0,0,1190,810)
  }else{
   c.fillStyle=gradient(c,0,0,1420,700,'#0c0f20','#15192c',p.accent+'b0');c.fillRect(0,0,1440,810);
   glow(c,1195,350,678,p.accent+'80');
   for(let j=0;j<4;j++){c.beginPath();c.arc(1130,455,390+j*64,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=p.accent+'64';c.stroke()}
   const device=(pic,X,Y,w,tilt,phone=false)=>{
    const h=w*pic.height/pic.width,r=phone?42:14;
    c.save();c.translate(X,Y);c.rotate(tilt);
    c.shadowOffsetY=29;c.shadowBlur=64;c.shadowColor='#04051bbf';
    round(c,-w/2-12,-h/2-12,w+24,h+24,r+12,'#111318','#adb2bc',3);c.shadowColor='transparent';
    fit(c,pic,-w/2,-h/2,w,h,r);c.restore()
   };
   if(p.layout==='mobiles'){
    device(alt,1300,453,315,.151,true);device(main,992,405,Math.min(368,704*main.width/main.height),-.085,true)
   }else if(p.layout==='tools'){
    device(alt,1195,302,490,.04);device(main,1042,497,535,-.044)
   }else{
    device(main,1176,398,821,-.059);
    if(p.layout==='combo')device(alt,899,528,206,.059,true)
   }
  }
  const name=p.n.replace('The Landlord ','The Landlord|').replace('Atlas · ','Atlas|').replace('Max Muscle Coaching','Max Muscle|Coaching').replace('Crimson Keep','Crimson|Keep').replace('Witch: ','Witch|').replace('Grandpa Is Fine','Grandpa|Is Fine');
  let lines=name.split('|');
  if(lines.length===1&&name.length>13){
   const words=name.split(' ');if(words.length>1)lines=[words.slice(0,-1).join(' '),words.at(-1)]
  }
  const color=p.accent;
  fit(c,icons[index],79,92,102,102,26);
  label(c,p.year,216,160,48,'#fff8ea',500,2);
  c.font='615 130px Outfit';
  const size=Math.min(142,130*690/Math.max(...lines.map(l=>c.measureText(l).width)));
  lines.forEach((l,k)=>label(c,l,74,lines.length>1?316+k*Math.min(size*1.02,128):388,size,'#fff',615,-.046*size));
  label(c,p.genre,80,526,47,'#fff7f4',410,-.75);button(79,606,369,color)
 }
 c.restore();paintDriver?.screen(0);invalidate()
}
async function screenPreview(n){
 stopPreview(false);
 const p=D.items[n],serial=++photoToken;
 $('#readTitle span').textContent=p.title;
 if(!photos[n])photos[n]=Promise.all([p.key||p.gallery[0].url,p.gallery[1].url].map(loadPic));
 const imgs=await photos[n];
 if(serial===photoToken&&icons.length)drawProject(n,imgs)
}
function updateClock(){ $('#clock').textContent=new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Tunis',hour:'2-digit',minute:'2-digit'}).format(new Date()) }
updateClock();setInterval(updateClock,10000);
function tone(hz=372){
 if(!sound||!context)return;
 const t=context.currentTime;
 for(const f of [hz,hz*1.501]){
  const osc=context.createOscillator(),g=context.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*1.018,t+.155);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.036,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.23);
  osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+.25)
 }
}
let timer;
function notice(t){const n=$('#notice');n.textContent=t;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,1800)}
$('#audio').onclick=async()=>{
 if(!sound){
  try{context=context||new AudioContext();await context.resume()}catch(e){notice('Le son est indisponible');return}
 }
 sound=!sound;
 const b=$('#audio');b.innerHTML=icon(sound?'sound':'mute');b.setAttribute('aria-pressed',sound);b.title=sound?'Couper le son':'Activer le son';b.setAttribute('aria-label',b.title);
 if(sound)tone(441);notice(sound?'Son activé':'Son désactivé')
};
const facets=[
 ['Tous',()=>true],
 ['À la une',(_,i)=>[24,22,27].includes(i)],
 ['Apps',p=>p.mobile],
 ['Jeux',p=>p.game],
 ['Web',p=>p.web&&!p.game],
 ['The Landlord',p=>p.cat===0],
 ['Archives',p=>p.archived]
];
const filtered=(f=filter)=>initial.filter(i=>facets[f][1](D.items[i],i));
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function results(){
 const keys=fold(query).trim().split(/\s+/);
 return filtered().filter(i=>{
  const p=D.items[i],txt=fold([p.n,p.title,p.genre,p.tech,p.desc,...p.platforms].join(' '));
  return keys.every(k=>txt.includes(k))
 })
}
const dock=$('#icons'),menu=$('#menu'),filterBtn=$('#filterBtn');
function closeMenu(){menu.hidden=true;filterBtn.setAttribute('aria-expanded','false')}
function pick(f){
 lastFilter=performance.now();tip.hidden=true;active=-1;filter=f;query='';
 const list=filtered();
 choose(list.includes(chosen)?chosen:list[0]);
 closeMenu()
}
for(let j=0;j<facets.length;j++){
 const b=el('button');
 b.innerHTML='<span>'+facets[j][0]+'</span><small>'+filtered(j).length+'</small>';
 b.onclick=()=>{pick(j);filterBtn.focus({preventScroll:true})};
 menu.append(b)
}
filterBtn.onclick=()=>{
 if(menu.hidden){menu.hidden=false;filterBtn.setAttribute('aria-expanded','true')}
 else closeMenu()
};
window.addEventListener('pointerdown',e=>{if(!e.target.closest('#filterWrap'))closeMenu()});
document.addEventListener('focusin',e=>{if(!e.target.closest('#filterWrap'))closeMenu()});
let previewID=-1,lastFilter=-Infinity;
function paintDock(){
 const list=filtered(),pos=list.indexOf(chosen);
 const limit=Math.min(list.length,innerWidth<355?3:innerWidth<432?4:innerWidth<630?5:innerWidth<925?6:7);
 const first=Math.max(0,Math.min(Math.floor(pos/limit)*limit,list.length-limit));
 const ids=list.slice(first,first+limit);
 const key=ids.join(',');
 if(dock.dataset.key!==key){
  dock.dataset.key=key;dock.replaceChildren();
  ids.forEach(n=>{
   const p=D.items[n],b=el('button');
   b.innerHTML='<img alt="" src="'+p.icon+'">';
   b.setAttribute('aria-label','Ouvrir '+p.title);
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!panel.open){previewID=n;screenPreview(n);cuePreview(n)}};
   b.onpointerleave=()=>{if(previewID===n){previewID=-1;screenPreview(chosen)}};
   b.onclick=()=>detail(n);
   dock.append(b)
  })
 }
 Array.from(dock.children).forEach((b,i)=>b.setAttribute('aria-current',ids[i]===chosen));
 Array.from(menu.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===filter));
 filterBtn.querySelector('span').textContent=filter===5?'Landlord':facets[filter][0];
 filterBtn.setAttribute('aria-label','Filtrer les projets · '+facets[filter][0]+' · '+list.length);
 filterBtn.title=facets[filter][0]+' · '+list.length+' projets';
 filterBtn.classList.toggle('selected',filter!==0);
 $('#readTitle span').textContent=D.items[chosen].title
}
function choose(n,play=true){
 if(!filtered().includes(n)){filter=0;query=''}
 chosen=n;previewID=-1;
 if(play)tone(336+initial.indexOf(chosen)*7);
 paintDock();return screenPreview(n)
}
function skip(d,list=filtered()){return list[(list.indexOf(chosen)+list.length+d)%list.length]}
$('#prev').onclick=()=>choose(skip(-1));$('#next').onclick=()=>choose(skip(1));$('#readTitle').onclick=()=>detail(chosen);
function show(cls,html){
 stopPreview();
 panel.removeAttribute('aria-label');
 body.innerHTML=html;panel.className=cls;
 panel.scrollTop=0;tip.hidden=true;
 if(!panel.open){panel.showModal();tone(527)}
 else $('#exit').focus({preventScroll:true})
}
$('#exit').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target!==panel||!e.detail)return;const b=panel.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)panel.close()};
panel.onclose=()=>{body.replaceChildren();tone(291);invalidate()};
function link(url,text,cls='outline',glyph='open'){
 return '<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' '+icon(glyph)+'</a>'
}
function library(keep=false){
 if(!keep)query='';
 closeMenu();
 show('library','<div class="gridTop"><h2 id="panelTitle">Mes projets</h2><label>'+icon('search')+'<input id="term" type="search" aria-label="Rechercher un projet" placeholder="Rechercher…" autocomplete="off"></label></div><div class="filters" role="group" aria-label="Catégories"></div><div id="cards"></div>');
 function draw(){
  const cards=$('#cards');cards.replaceChildren();
  results().forEach(i=>{
   const p=D.items[i], b=el('button');
   b.innerHTML='<img alt="" src="'+p.icon+'"><span>'+esc(p.title)+'<small>'+p.year+' · '+esc(p.n===p.title?p.genre:p.n)+'</small></span>';
   b.onclick=()=>detail(i,'library');cards.append(b)
  });
  if(!cards.children.length)cards.innerHTML='<p>Aucun projet trouvé.</p>';
  $$('.filters button').forEach((b,i)=>b.setAttribute('aria-pressed',filter===i))
 }
 $('#term').value=query;$('#term').oninput=e=>{query=e.target.value;draw()};
 facets.forEach(([t],j)=>{const b=el('button');b.textContent=t+' · '+filtered(j).length;b.onclick=()=>{const q=query;pick(j);query=q;draw()};$('.filters').append(b)});
 draw()
}
function about(){
 show('bio','<div class="detail"><img class="portrait" src="'+D.me.photo+'" alt="Mohamed Melek Chtourou"><section class="stack"><span class="label">Développeur full-stack &amp; game dev</span><h2 id="panelTitle">Mohamed Melek Chtourou</h2><p>Je crée des jeux, des applications mobiles et des outils pour le Web et le bureau. J’interviens sur l’interface, les services côté serveur et le déploiement.</p><p>Chez The Landlord, je développe la plateforme et je pilote le produit avec une équipe de deux développeurs full-stack.</p><div class="row">'+link(D.me.cv,'Mon CV','primary','cv')+'<button id="talk" class="outline">Me contacter</button></div></section></div>');$('#talk').onclick=contact;
 const credits=el('div');credits.className='creditLine';
 credits.innerHTML='PS5 de <a href="https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6" target="_blank" rel="noopener noreferrer">Unconid</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · Édition standard, échelle et éclairage adaptés.';
 $('.bio .stack').append(credits)
}
function contact(){
 show('tiny','<section class="stack"><div class="label">Contact</div><h2 id="panelTitle">Parlons de ton projet.</h2><div class="lines">'+link('mailto:'+D.me.email,D.me.email,'')+link(D.me.linkedin,'LinkedIn','')+link(D.me.github,'GitHub','')+'</div>'+link(D.me.cv,'Consulter le CV','primary','cv')+'</section>')
}
function help(){
 show('tiny','<div class="stack"><h2 id="panelTitle">Dans le studio</h2><div class="lines">'+(paintDriver?.flat?'':'<span>Changer de point de vue<small>Glisser</small></span><span>Zoomer<small>Molette ou pincement</small></span>')+'<span>Changer de projet<small>← &nbsp; →</small></span><span>Ouvrir la fiche<small>Entrée</small></span><span>Bibliothèque<small>G</small></span><span>Revenir au bureau<small>Échap</small></span></div><p>Survole les icônes pour changer le projet à gauche. Laisse la souris sur l’écran pour voir un extrait quand une vidéo est disponible. Clique pour ouvrir le projet. La PS5 bascule sur HDMI 2. Le bouton Studio te ramène au bureau.</p></div>')
}
$('#help').onclick=help;
$$('[data-contact]').forEach(b=>b.onclick=contact);$$('[data-about]').forEach(b=>b.onclick=about);$$('[data-grid]').forEach(b=>b.onclick=()=>library());
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){notice('Plein écran indisponible')}
};
if(!document.fullscreenEnabled)$('#full').hidden=true;
document.addEventListener('fullscreenchange',()=>{let b=$('#full');b.innerHTML=icon(document.fullscreenElement?'small':'big');b.title=document.fullscreenElement?'Quitter le plein écran':'Plein écran';b.setAttribute('aria-label',b.title);resize()});
// A short camera rail keeps the desk and screens in view, even on a trackpad.
const view={x:0,z:0,zoom:0,px:0,pz:0},go={...view},points=[],pointers=new Map();
let intro=0,active=-1,moved=false,lastT=0,frameId,queued=false,frameDirty=true,nextTick=0,startDist=0,startZoom=0;
function invalidate(){frameDirty=true;if(!queued&&!document.hidden){queued=true;frameId=requestAnimationFrame(frame)}}
function hotspot(label,center,w,h,action,tag=0){
 const b=el('button');b.type='button';b.setAttribute('aria-label',label);b.onclick=e=>{if(!moved||e.detail===0)action()};
 $('#hot').append(b);
 const enter=()=>{if(!pointers.size&&!intro){if(tag===1)cuePreview(chosen);active=tag;tip.textContent=typeof label==='function'?label():label;tip.hidden=false;invalidate()}};
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&performance.now()-lastFilter>280&&menu.hidden&&!panel.open)enter()};b.onfocus=()=>{if(b.matches(':focus-visible'))enter()};
 b.onpointerleave=b.onblur=()=>{if(tag===1)stopPreview();active=-1;tip.hidden=true;invalidate()};
 points.push({b,center,w,h,tag})
}
hotspot('Voir le projet',[-1.91,.922,2.87],3.69,2.06,()=>detail(chosen),1);
hotspot('À propos de Melek',[1.91,.922,2.87],3.68,2.06,about,2);
hotspot('Tous les projets',[-2.97,-.44,.817],2.12,1.46,()=>library(),3);
hotspot('Le son du studio',[0,.704,.55],1.15,.914,()=>$('#audio').click(),8);
hotspot('Botsitter · Bip',[1.655,-.324,.49],.94,.72,()=>detail(13),6);
hotspot('TEMPORA!',[4.71,-.113,1.249],1.46,2.26,()=>detail(22),7);
hotspot('The Landlord',[3.045,-.61,.627],1.263,1.17,()=>detail(0),9);
hotspot('Me contacter',[4.313,-1.613,.372],.721,.616,contact,10);
hotspot('Oiiai · Hang On, Kitty!',[-1.135,-.075,.682],.921,1.191,()=>detail(24),11);
hotspot('Elden Ring Nightreign · Nightfarer Ledger',[5.808,2.124,3.556],2.19,1.34,()=>detail(27),12);
hotspot('Affiche de Hang On, Kitty!',[-5.808,2.124,3.556],2.19,1.34,()=>detail(24),13);
hotspot('MouseCraft',[1.456,-1.325,.193],.493,.359,()=>detail(15),14);
hotspot('Entrer dans la PS5 · HDMI 2',[-5.148,.333,1.221],1.073,2.391,()=>$('.ps').click(),15);
function updateSpots(m){
 const W=frm.clientWidth,H=frm.clientHeight,rect=frm.getBoundingClientRect();

 for(const {b,center,w,h,tag} of points){
  const [x,y]=project(m,center),[u]=project(m,[center[0]+w*.5,center[1],center[2]]),[,v]=project(m,[center[0],center[1],center[2]+h*.5]);
  const sx=2*Math.abs(u-x),sy=2*Math.abs(v-y);
  b.style.left=x*100+'%';b.style.top=y*100+'%';b.style.width=sx*100+'%';b.style.height=sy*100+'%';
  if(active===tag&&!tip.hidden){
   tip.style.left=clamp(rect.left+x*W,tip.offsetWidth*.5+6,innerWidth-tip.offsetWidth*.5-6)+'px';
   tip.style.top=clamp(rect.top+(y-sy*.5)*H-7,55,innerHeight-45)+'px'
  }
 }
}
function frame(ms){
 queued=false;
 if(!paintDriver||document.hidden)return;
 const dt=clamp((ms-lastT)*.001,0,.08);lastT=ms;
 const t=ms*.001;
 if(!reduced.matches&&intro&&!paintDriver.flat){
 const u=clamp((ms-intro-80)/1550);view.zoom=.86*(1-u*u*(3-2*u));view.z=.34*view.zoom;
 if(u>=1){intro=0;view.z=0;view.zoom=0}else frameDirty=true;
 }
 let anim=false;
 for(const k in view){
  const d=go[k]-view[k];if(Math.abs(d)>.00025){view[k]+=d*(reduced.matches?1:1-Math.exp(-dt*(pointers.size?26:10)));anim=true}
  else view[k]=go[k]
 }
 const light=paintDriver.flat, live=!light&&!reduced.matches&&!panel.open&&!signal;
 if(!signal?.moving&&!anim&&!frameDirty&&(!live||ms<nextTick)){
  if(live){queued=true;frameId=requestAnimationFrame(frame)}
  return
 }
 nextTick=ms+1000/22;frameDirty=false;
 const W=canvas.width,H=canvas.height,ar=W/H;
 const x=light?0:view.x+view.px,z=light?0:view.z+view.pz,q=light?0:view.zoom;
 const [eye,at,lens]=D.cams[0];let m=matrix([x,eye[1]+q*3.44+x*x*.032,eye[2]+z],[x*.137,at[1],at[2]+z*.075],lens*(1+q*.07),ar);
 if(signal)m=driveHDMI(m,ar,light,ms);
 paintDriver.paint(m,t,active,reduced.matches);
 updateSpots(m);
 if(anim||live||signal?.moving||intro&&!reduced.matches){queued=true;frameId=requestAnimationFrame(frame)}
}
function home(){
 intro=0;
 Object.keys(go).forEach(k=>go[k]=0);
 area.classList.remove('adjusted');invalidate()
}
$$('[data-home]').forEach(b=>b.onclick=home);
function resize(){
 const W=frm.clientWidth,H=frm.clientHeight,scale=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2860000/(W*H)));
 canvas.width=Math.max(1,Math.round(W*scale));canvas.height=Math.max(1,Math.round(H*scale));paintDock();invalidate()
}
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||signal)return;
 if(!menu.hidden&&e.key==='Escape'){closeMenu();filterBtn.focus();return}
 if(panel.open){
  if(panel.classList.contains('project'))cinemaKeys(e);return
 }
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(skip(e.key==='ArrowLeft'?-1:1))}
 if(e.key==='Enter'&&!e.target.closest('button,a,input'))detail(chosen);
 if(e.key.toLowerCase()==='g')library();
 if(e.key==='Escape'||e.key==='Home')home()
});
const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
frm.onpointerdown=e=>{
 if(e.button!==0)return;stopPreview();intro=0;
 if(!pointers.size)moved=false;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
 if(pointers.size===2){startDist=distance();startZoom=go.zoom}
 if(e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId);
 tip.hidden=true;active=-1;invalidate()
};
frm.onpointermove=e=>{
 if(paintDriver?.flat)return;
 let p=pointers.get(e.pointerId);
 if(!p){
  if(!reduced.matches&&!pointers.size&&e.pointerType==='mouse'){
   go.px=(e.clientX/innerWidth-.5)*.47;go.pz=(.5-e.clientY/innerHeight)*.21;invalidate()
  }return
 }
 let dx=e.clientX-p.x,dy=e.clientY-p.y;
 p.x=e.clientX;p.y=e.clientY;
 if(!moved&&pointers.size<2&&Math.abs(p.x-p.sx)+Math.abs(p.y-p.sy)<5)return;
 moved=true;area.classList.add('moving','adjusted');
 if(pointers.size===2)go.zoom=clamp(startZoom+(distance()-startDist)/300,0,1);
 else{
  go.x=clamp(go.x-dx*6.2/frm.clientWidth,-2.52,2.52);
  go.z=clamp(go.z+dy*4.5/frm.clientHeight,-.63,1.71)
 }
 invalidate()
};
function endPointer(e){
 pointers.delete(e.pointerId);
 if(!pointers.size)area.classList.remove('moving')
}
frm.onpointerup=frm.onpointercancel=frm.onlostpointercapture=endPointer;
frm.onpointerleave=()=>{go.pz=go.px=0;invalidate()};
frm.addEventListener('wheel',e=>{
 if(paintDriver?.flat||panel.open)return;
 e.preventDefault();intro=0;go.zoom=clamp(go.zoom-e.deltaY*(e.ctrlKey?.01:.0016),0,1);
 area.classList.add('adjusted');invalidate()
},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frameId);queued=false}else invalidate()});
reduced.addEventListener('change',()=>{home();invalidate()});
async function begin(){
 resize();
 frm.style.backgroundImage='url('+D.maps[0]+')';
 const [a,b,c,d]=await Promise.all([Promise.all(D.maps.map(loadPic)),loadPic(D.signature),loadPic(D.desktop),Promise.all(D.items.map(p=>loadPic(p.icon))),face.load().catch(()=>{} )]);
 shots=a;icons=d;
 screens[1].getContext('2d').drawImage(b,0,0,1440,810);
 screens[2].getContext('2d').drawImage(c,0,0,1120,698);
 await choose(chosen,false);
 const fallback=()=>{
  const next=el('canvas');next.id='space';next.setAttribute('aria-label','Studio de Melek');canvas.replaceWith(next);canvas=next;
  paintDriver=flatView(D,canvas,shots[0],screens);
  area.dataset.mode='image';canvas.style.cursor='default';resize()
 };
 try{
  paintDriver=await setupGL(D,canvas,shots,screens);
  canvas.addEventListener('webglcontextlost',fallback,{once:true});
  area.dataset.mode='3d';intro=performance.now()
 }catch(e){console.warn(e);fallback()}
 invalidate();

 const start=$('#loading');start.style.opacity=0;start.style.pointerEvents='none';setTimeout(()=>start.hidden=true,430)
}
const launchStudio=()=>begin().catch(e=>{console.error(e);$('#loading').hidden=true;library()});
