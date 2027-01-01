const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),el=tag=>document.createElement(tag);
const icon=(name,cls='')=>'<svg aria-hidden="true" class="'+cls+'"><use href="#'+name+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const initial=[0,24,22,27,13,18,26,14,15,28,8,19,20,21,16,17,1,2,3,4,5,12,11,9,10,7,6,23,25],featured=[0,24,22];
// A picture is inside the page (data:), beside it (media/) or in the site.
const at=url=>/^(data:|media\/)/.test(url)?url:contentURL(url);
const picture=(shot,size)=>shot.url||at(shot[size]);

const frm=$('#frame'),area=$('#studio'),panel=$('#panel'),body=$('#inside'),tip=$('#bubble');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)'),upright=window.matchMedia('(max-aspect-ratio:11/10)'),coarse=window.matchMedia('(pointer:coarse)');
// The two monitors, the MacBook, and the two pictures on the wall.
const screens=[[1440,810],[1440,810],[1120,698],[1040,780],[1040,780]].map(([w,h])=>Object.assign(el('canvas'),{width:w,height:h}));
let chosen=0,filter=0,query='',sound=false,context,artist,clock=0;
let canvas=$('#space'),paintDriver,shots,icons=[],photos=[],photoToken=0;
// A browser does not decode the pictures of a tab that it does not show: once the file is there, this does not wait for it.
const loadPic=async src=>{
 const i=new Image();i.src=src;
 const there=new Promise((ok,no)=>{i.onload=()=>setTimeout(ok,400);i.onerror=()=>no(new Error('Image absente : '+src.slice(0,90)))});
 await Promise.race([i.decode(),there]);return i
};
const face=new FontFace('Outfit','url('+at(D.fonts)+')',{weight:'100 900',display:'swap'});document.fonts.add(face);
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
 if([0,22,24].includes(index)){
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
function loadArt(n){
 const p=D.items[n],all=list=>Promise.all(list.map(u=>loadPic(at(u))));
 return photos[n]??={tiny:p.art[0].startsWith('data:')?null:all(p.tiny).catch(()=>null),sharp:all(p.art).catch(()=>null)}
}
async function screenPreview(n){
 stopPreview(false);
 const serial=++photoToken,art=loadArt(n);
 $('#readTitle span').textContent=D.items[n].title;
 let done=false;
 const put=(pics,last)=>{if(!pics||done||serial!==photoToken||!icons.length)return;done=last;drawProject(n,pics)};
 art.tiny?.then(pics=>put(pics,false));
 put(await art.sharp,true);
 if(serial===photoToken)cuePreview(n)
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
// These are only the sounds of the desk. Each video keeps its own controls, and its own volume.
async function toggleSound(){
 if(!sound){
  try{context=context||new AudioContext();await context.resume()}catch(e){notice('Le son est indisponible');return}
 }
 sound=!sound;
 const say=sound?'Couper les sons du bureau':'Activer les sons du bureau';
 $$('[data-sound]').forEach(b=>{b.innerHTML=icon(sound?'sound':'mute');b.setAttribute('aria-pressed',sound);b.title=say;b.setAttribute('aria-label',say)});
 if(sound)tone(441);notice(sound?'Sons du bureau activés':'Sons du bureau coupés')
}
$$('[data-sound]').forEach(b=>b.onclick=toggleSound);
const facets=[
 ['Tous',()=>true],
 ['À la une',(_,i)=>featured.includes(i)],
 ['Apps',p=>p.mobile],
 ['Jeux',p=>p.game],
 ['Web',p=>p.web&&!p.game],
 ['The Landlord',p=>p.cat===0],
 ['Archives',p=>p.archived]
];
const filtered=(f=filter)=>initial.filter(i=>facets[f][1](D.items[i],i));
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase();
// Everything the cards and the sheets say: names, year, role, state, chapters…
const words=D.items.map(p=>fold([p.n,p.title,p.genre,p.year,p.role,p.state,p.shelf,p.tech,p.desc,...p.platforms,...p.chapters.flatMap(c=>[c.title,c.text])].join(' ')));
function results(f=filter){
 const keys=fold(query).trim().split(/\s+/);
 return filtered(f).filter(i=>keys.every(k=>words[i].includes(k)))
}
const dock=$('#icons'),menu=$('#menu'),filterBtn=$('#filterBtn');
function closeMenu(){menu.hidden=true;filterBtn.setAttribute('aria-expanded','false')}
function setFilter(f){
 lastFilter=performance.now();tip.hidden=true;active=-1;filter=f;
 const list=filtered();
 choose(list.includes(chosen)?chosen:list[0])
}
for(let j=0;j<facets.length;j++){
 const b=el('button');b.type='button';b.tabIndex=-1;
 b.setAttribute('role','menuitemradio');
 b.innerHTML='<span>'+facets[j][0]+'</span><small>'+filtered(j).length+'</small>';
 b.onclick=()=>{query='';setFilter(j);closeMenu();filterBtn.focus({preventScroll:true})};
 menu.append(b)
}
filterBtn.onclick=()=>{
 if(!menu.hidden){closeMenu();return}
 menu.hidden=false;filterBtn.setAttribute('aria-expanded','true');menu.children[filter].focus({preventScroll:true})
};
// While the menu is open, the keys belong to it.
function menuKeys(e){
 const all=[...menu.children],k=all.indexOf(document.activeElement);
 const to={ArrowDown:(k+1)%all.length,ArrowUp:(k<0?0:k-1+all.length)%all.length,Home:0,End:all.length-1}[e.key];
 if(to!==undefined){e.preventDefault();all[to].focus({preventScroll:true});all[to].scrollIntoView({block:'nearest'})}
 else if(e.key==='Escape'){e.preventDefault();closeMenu();filterBtn.focus({preventScroll:true})}
 else if(e.key==='Tab'){closeMenu();filterBtn.focus({preventScroll:true})}
 else if(e.key!=='Enter'&&e.key!==' ')e.preventDefault()
}
window.addEventListener('pointerdown',e=>{if(!e.target.closest('#filterWrap'))closeMenu()});
document.addEventListener('focusin',e=>{if(!e.target.closest('#filterWrap'))closeMenu()});
let previewID=-1,lastFilter=-Infinity,aimTimer=0;
// The project under the pointer becomes the chosen one as soon as the pointer rests on it: it is still there when the
// pointer reaches the monitor, and the title, the icon and the click all speak of the same project.
function aim(n){clearTimeout(aimTimer);previewID=-1;if(chosen===n)return;chosen=n;paintDock()}
function paintDock(){
 const list=filtered(),pos=list.indexOf(chosen);
 const limit=Math.min(list.length,innerWidth<355?3:innerWidth<432?4:innerWidth<630?5:innerWidth<925?6:7);
 const now=dock.dataset.key?dock.dataset.key.split(',').map(Number):[];
 const stay=dock.dataset.filter===String(filter)&&now.length===limit&&now.includes(chosen);
 const first=stay?list.indexOf(now[0]):Math.max(0,Math.min(Math.floor(pos/limit)*limit,list.length-limit));
 const ids=list.slice(first,first+limit);
 const key=ids.join(',');
 dock.dataset.filter=filter;
 if(dock.dataset.key!==key){
  dock.dataset.key=key;dock.replaceChildren();
  ids.forEach(n=>{
   const p=D.items[n],b=el('button');b.dataset.icon=n;
   b.innerHTML='<img alt="" src="'+p.icon+'">';
   b.setAttribute('aria-label','Ouvrir '+p.title);
   b.onpointerenter=e=>{
    if(e.pointerType!=='mouse'||panel.open)return;
    previewID=n;screenPreview(n);
    clearTimeout(aimTimer);aimTimer=setTimeout(()=>{if(previewID===n)aim(n)},130)
   };
   b.onpointerleave=()=>{
    clearTimeout(aimTimer);
    if(previewID===n){previewID=-1;screenPreview(chosen)}
   };
   b.onfocus=()=>{if(b.matches(':focus-visible')&&chosen!==n){aim(n);screenPreview(n)}};
   b.onclick=()=>detail(n);
   dock.append(b)
  })
 }
 Array.from(dock.children).forEach((b,i)=>b.setAttribute('aria-current',ids[i]===chosen));
 Array.from(menu.children).forEach((b,i)=>b.setAttribute('aria-checked',i===filter));
 filterBtn.querySelector('span').textContent=filter===5?'Landlord':facets[filter][0];
 filterBtn.setAttribute('aria-label','Filtrer les projets · '+facets[filter][0]+' · '+list.length);
 filterBtn.title=facets[filter][0]+' · '+list.length+' projets';
 filterBtn.classList.toggle('selected',filter!==0);
 $('#readTitle span').textContent=D.items[chosen].title;
 paintSpot()
}
const focusIcon=()=>dock.querySelector('[data-icon="'+chosen+'"]')?.focus({preventScroll:true});
// On a phone the monitor is too small to read: the chosen project is shown again under the desk, in large.
const spot=$('#spot');
featured.forEach(n=>{
 const b=el('button'),p=D.items[n];b.type='button';b.dataset.pick=n;
 b.innerHTML='<img alt="" src="'+p.icon+'"><span>'+p.title+'</span>';
 b.onclick=()=>choose(n);$('#trio').append(b)
});
$('#spotOpen').onclick=$('#spotArt').onclick=()=>detail(chosen);
$('#allWork small').textContent=D.items.length;
function paintSpot(){
 const k=featured.indexOf(chosen),p=D.items[chosen];
 $$('#trio button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.pick)===chosen));
 if(!upright.matches||spot.dataset.for===String(chosen))return;
 spot.dataset.for=chosen;spot.style.setProperty('--tint',p.accent);
 $('#spotHead').textContent=k<0?'Dernier projet ouvert':'À la une';
 $('#spotCount').innerHTML=k<0?'':'0'+(k+1)+'<i>/</i>0'+featured.length;
 const shot=p.gallery[0],image=$('#spotArt img');
 spot.classList.toggle('phone',shot.ar<.8);image.src=picture(shot,'mid');
 $('#spotKind').innerHTML=esc(chosen===24?'Oiiai':chosen===27?'Inspiré d’Elden Ring Nightreign':p.genre)+'<i>/</i>'+esc(chosen===24?p.genre:chosen===27?'Outil web':p.year);
 $('#spotName').textContent=p.n;
 $('#spotOpen').setAttribute('aria-label','Voir le projet · '+p.n)
}
let swipe=null;
spot.addEventListener('touchstart',e=>{swipe=e.touches.length===1&&e.target.closest('#spotCard')?e.touches[0]:null},{passive:true});
spot.addEventListener('touchend',e=>{
 if(!swipe)return;
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;swipe=null;
 if(Math.abs(dx)<48||Math.abs(dy)>Math.abs(dx)*.6)return;
 choose(featured[(Math.max(0,featured.indexOf(chosen))+(dx<0?1:-1)+featured.length)%featured.length])
},{passive:true});
function choose(n,play=true){
 if(!filtered().includes(n)){filter=0;query=''}
 chosen=n;previewID=-1;clearTimeout(aimTimer);
 if(play)tone(336+initial.indexOf(chosen)*7);
 paintDock();return screenPreview(n)
}
function skip(d,list=filtered()){return list[(list.indexOf(chosen)+list.length+d)%list.length]}
$('#prev').onclick=()=>choose(skip(-1));$('#next').onclick=()=>choose(skip(1));$('#readTitle').onclick=()=>detail(chosen);
const detail=(i,from='desk')=>enter({v:'sheet',i,from,tab:'home'});
function show(cls,html){
 stopPreview();
 panel.removeAttribute('aria-label');
 endSheet();body.innerHTML=html;panel.className=cls;
 body.scrollTop=0;tip.hidden=true;
 if(!panel.open){panel.showModal();tone(527)}
 else if(cls!=='project')$('#exit').focus({preventScroll:true})
}
$('#exit').onclick=()=>up('desk');
panel.onclick=e=>{if(e.target!==panel||!e.detail)return;const b=panel.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)up('desk')};
// Android's Back button asks the dialog to close: that is one level up, like everywhere else.
panel.addEventListener('cancel',e=>{if(e.target===panel){e.preventDefault();up()}});
panel.onclose=()=>{
 if(panel.open)return;
 body.replaceChildren();tone(291);invalidate();
 if(!['desk','console','worlds'].includes(here().v))up('desk');
 if(!signal&&!dive&&(document.activeElement===document.body||dock.contains(document.activeElement)))focusIcon()
};
// The button itself says it is done: a message outside the dialog would stay behind it.
function copyOn(b,text,done){
 const old=b.innerHTML;
 b.onclick=async()=>{
  let ok=true;
  try{await navigator.clipboard.writeText(text)}
  catch{
   const t=el('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';b.after(t);t.select();
   try{ok=document.execCommand('copy')}catch{ok=false}
   t.remove();b.focus({preventScroll:true})
  }
  b.innerHTML=icon(ok?'check':'x')+' '+(ok?done:'Copie impossible');b.classList.toggle('done',ok);
  clearTimeout(b.timer);b.timer=setTimeout(()=>{b.innerHTML=old;b.classList.remove('done')},2200)
 }
}
function link(url,text,cls='outline',glyph='open'){
 return '<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' '+icon(glyph)+'</a>'
}
// What the library looked like when a sheet was opened from it.
const shelf={card:-1,top:0};
function openLibrary(){query='';shelf.card=-1;shelf.top=0;enter({v:'library'})}
function library(){
 closeMenu();
 const back=shelf.card;
 show('library','<div class="shelfTop"><div class="gridTop"><h2 id="panelTitle">Mes projets</h2><label>'+icon('search')+'<input id="term" type="search" aria-label="Rechercher un projet" placeholder="Nom, année, rôle…" autocomplete="off" enterkeyhint="search"></label><button type="button" id="foldFilters" aria-expanded="false" aria-controls="facets">'+icon('funnel')+'<span></span></button></div><div class="filters" id="facets" role="group" aria-label="Catégories"></div><p id="found" role="status"></p></div><div id="cards"></div>');
 const cards=$('#cards'),term=$('#term'),row=$('#facets'),foldBtn=$('#foldFilters');
 const wipe=()=>{query=term.value='';draw();term.focus({preventScroll:true})};
 function draw(){
  const list=results(),q=query.trim();
  cards.replaceChildren();cards.scrollTop=0;
  list.forEach(i=>{
   const p=D.items[i],b=el('button');b.type='button';b.dataset.card=i;
   b.innerHTML='<img alt="" src="'+p.icon+'"><span>'+esc(p.title)+'<small>'+p.year+' · '+esc(p.n===p.title?p.genre:p.n)+'</small></span>';
   b.onclick=()=>{shelf.card=i;shelf.top=cards.scrollTop;detail(i,'library')};cards.append(b)
  });
  $('#found').textContent=(list.length||'0')+(list.length>1?' projets':list.length||!q?' projet':' résultat')+(q?' pour « '+q+' »':'')+(filter?' dans '+facets[filter][0]:'');
  if(!list.length){
   const empty=el('div');empty.className='nothing';
   const all=results(0).length;
   empty.innerHTML='<p>Rien pour « '+esc(q)+' » dans '+(filter?esc(facets[filter][0]):'mes projets')+'.</p><div class="row"><button type="button" class="outline" id="wipe">Effacer la recherche</button>'+(filter&&all?'<button type="button" class="primary" id="wider">Voir toutes les catégories · '+all+'</button>':'')+'</div>';
   cards.append(empty);$('#wipe').onclick=wipe;
   if($('#wider'))$('#wider').onclick=()=>{const keepQ=query;setFilter(0);query=keepQ;draw();term.focus({preventScroll:true})}
  }
  [...row.children].forEach((b,j)=>{
   const n=results(j).length;
   b.innerHTML=esc(facets[j][0])+' <small>'+n+'</small>';b.setAttribute('aria-pressed',filter===j);b.classList.toggle('none',!n)
  });
  foldBtn.querySelector('span').textContent=facets[filter][0];foldBtn.classList.toggle('selected',filter!==0)
 }
 facets.forEach((_,j)=>{
  const b=el('button');b.type='button';
  b.onclick=()=>{const q=query;setFilter(j);query=q;draw();b.scrollIntoView({block:'nearest',inline:'center'})};row.append(b)
 });
 foldBtn.onclick=()=>{const on=row.classList.toggle('unfolded');foldBtn.setAttribute('aria-expanded',on);if(on)row.children[filter].scrollIntoView({block:'nearest',inline:'center'})};
 term.value=query;term.oninput=()=>{query=term.value;draw()};
 term.onkeydown=e=>{
  if(e.key==='Escape'&&term.value){e.preventDefault();e.stopPropagation();wipe()}
  if(e.key==='ArrowDown'){e.preventDefault();cards.querySelector('button')?.focus()}
 };
 draw();
 if(back>=0){
  const list=results();
  cards.scrollTop=shelf.top;
  const card=cards.querySelector('[data-card="'+(list.includes(chosen)?chosen:back)+'"]');
  card?.focus({preventScroll:true});card?.scrollIntoView({block:'nearest'})
 }
}
function about(){
 show('bio','<div class="detail"><img class="portrait" src="'+at(D.me.photo)+'" alt="Mohamed Melek Chtourou"><section class="stack"><span class="label">Développeur full-stack &amp; game dev</span><h2 id="panelTitle">Mohamed Melek Chtourou</h2><p>Je crée des jeux, des applications mobiles et des outils pour le Web et le bureau. J’interviens sur l’interface, les services côté serveur et le déploiement.</p><p>Chez The Landlord, je développe la plateforme et je pilote le produit avec une équipe de deux développeurs full-stack.</p><div class="row">'+link(D.me.cv,'Mon CV','primary','cv')+'<button id="talk" class="outline">Me contacter</button></div></section></div>');$('#talk').onclick=()=>enter({v:'contact'});
 const credits=el('div');credits.className='creditLine';
 credits.innerHTML='PS5 de <a href="https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6" target="_blank" rel="noopener noreferrer">Unconid</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · Édition standard, échelle et éclairage adaptés.';
 $('.bio .stack').append(credits)
}
function contact(){
 const [name,domain]=D.me.email.split('@');
 show('tiny','<section class="stack"><div class="label">Contact</div><h2 id="panelTitle">Parlons de ton projet.</h2><div class="lines"><a href="mailto:'+esc(D.me.email)+'"><span class="mail">'+esc(name)+'<wbr>@'+esc(domain)+'</span>'+icon('open')+'</a>'+link(D.me.linkedin,'LinkedIn','')+link(D.me.github,'GitHub','')+'</div><div class="row">'+link(D.me.cv,'Consulter le CV','primary','cv')+'<button type="button" id="copyMail" class="outline" aria-live="polite">'+icon('copy')+' Copier l’adresse</button></div></section>');
 copyOn($('#copyMail'),D.me.email,'Adresse copiée')
}
function help(){
 const line=(a,b)=>'<span>'+a+'<small>'+b+'</small></span>';
 show('tiny helpBox','<div class="stack"><h2 id="panelTitle">Dans le studio</h2><div class="lines">'+(paintDriver?.flat?'':line('Changer de point de vue','Glisser')+line('Zoomer','Molette ou pincement')+line('Revenir à la vue de départ','Bouton Recentrer'))+line('Changer de projet','← &nbsp; →')+line('Ouvrir la fiche','Entrée')+line('Bibliothèque','G')+line('Revenir d’un niveau','Échap')+line('Quitter la PS5','Maj + Échap, ou bouton Studio')+'</div><p>Survole une icône : le projet s’affiche à gauche et y reste. Sa vidéo se lance toute seule, sans le son : clique pour ouvrir la fiche. Le MacBook montre mes fonds animés pour Mac : clique dessus pour les voir en grand et les télécharger. Le bouton pause arrête tous les écrans. Dans la PS5, Échap ouvre le menu rapide de la console. Le haut-parleur ne règle que les sons du bureau.</p></div>')
}
$$('[data-help]').forEach(b=>b.onclick=()=>enter({v:'help'}));
$$('[data-contact]').forEach(b=>b.onclick=()=>enter({v:'contact'}));$$('[data-about]').forEach(b=>b.onclick=()=>enter({v:'about'}));$$('[data-grid]').forEach(b=>b.onclick=openLibrary);
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){notice('Plein écran indisponible')}
};
if(!document.fullscreenEnabled)$('#full').hidden=true;
document.addEventListener('fullscreenchange',()=>{let b=$('#full');b.innerHTML=icon(document.fullscreenElement?'small':'big');b.title=document.fullscreenElement?'Quitter le plein écran':'Plein écran';b.setAttribute('aria-label',b.title);resize()});
// A short camera rail keeps the desk and screens in view, even on a trackpad.
const view={x:0,z:0,zoom:0,px:0,pz:0},go={...view},points=[],pointers=new Map();
let intro=0,active=-1,moved=false,lastT=0,frameId,queued=false,frameDirty=true,restTimer=0,startDist=0,startZoom=0,seen=null;
function wake(){if(!queued&&!document.hidden){queued=true;frameId=requestAnimationFrame(frame)}}
function invalidate(){frameDirty=true;wake()}
function camera(v,ratio){
 const [eye,to,lens]=D.cams[0],x=v.x+v.px,z=v.z+v.pz,q=v.zoom;
 return matrix([x,eye[1]+q*3.44+x*x*.032,eye[2]+z],[x*.137,to[1],to[2]+z*.075],lens*(1+q*.07),ratio)
}
// The part of the window the header and the dock leave free, from the top of the page.
function freeZone(){
 if(upright.matches){const r=frm.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}
 return {left:0,right:innerWidth,top:$('header').getBoundingClientRect().bottom,bottom:$('#dock').getBoundingClientRect().top}
}
// `name` is a text, or a function when what the object shows changes.
function hotspot(name,center,w,h,action,tag=0){
 const label=typeof name==='string'?()=>name:name;
 const b=el('button');b.type='button';b.setAttribute('aria-label',typeof name==='string'?name:'');b.onclick=e=>{if(!moved||e.detail===0)action()};
 $('#hot').append(b);
 const point={b,center,w,h,tag,mid:[0,0],real:[0,0],box:[0,0,0,0]};
 const enterSpot=()=>{if(!pointers.size&&!intro){if(tag===3)laptop.hold(true);if(tag===13)wall.held=true;active=tag;tip.textContent=label();tip.hidden=false;placeTip();invalidate()}};
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&performance.now()-lastFilter>280&&menu.hidden&&!panel.open)enterSpot()};
 b.onfocus=()=>{if(b.matches(':focus-visible')){bring(point);enterSpot()}};
 b.onpointerleave=b.onblur=()=>{if(tag===3)laptop.hold(false);if(tag===13)wall.held=false;active=-1;tip.hidden=true;invalidate()};
 points.push(point);
 return ()=>{b.setAttribute('aria-label',label());if(active===tag&&!tip.hidden){tip.textContent=label();placeTip()}}
}
// The place of a screen or of a picture, read from the geometry.
function around(k,more=0){
 const q=D.planes[k],mid=[0,1,2].map(j=>q.reduce((s,p)=>s+p[j],0)/4);
 return [mid,q[1][0]-q[0][0]+more,q[2][2]-q[0][2]+more]
}
hotspot('Voir le projet',...around(0),()=>detail(chosen),1);
hotspot('À propos de Melek',...around(1),()=>enter({v:'about'}),2);
const nameMac=hotspot(()=>'Fonds animés pour Mac · '+worlds[laptop.now].name,[-2.82,-.38,.817],2.12,1.46,()=>enter({v:'worlds',i:laptop.now}),3);
$('#hot').lastChild.dataset.mac='';
hotspot('Les sons du bureau',[0,.704,.55],1.15,.914,toggleSound,8);
hotspot('Botsitter · Bip',[-1.04,-.18,.5],.99,.76,()=>detail(13),6);
hotspot('TEMPORA!',[3.03,-.73,1.01],1.19,1.84,()=>detail(22),7);
hotspot('The Landlord',[-4.79,-.55,.6],1.27,1.16,()=>detail(0),9);
hotspot('Me contacter',[3.77,-1.58,.34],.8,.66,()=>enter({v:'contact'}),10);
hotspot('Atlas · Guess the Flag',[1.43,0,.79],1.06,1.56,()=>detail(26),11);
hotspot('Workiversary',...around(3,.26),()=>detail(20),12);
const nameWall=hotspot(()=>wall.night?'Elden Ring Nightreign · Nightfarer Ledger':'Oiiai · Hang On, Kitty!',...around(4,.26),()=>detail(wall.night?27:24),13);
hotspot('MouseCraft',[1.456,-1.325,.193],.493,.359,()=>detail(15),14);
hotspot('Entrer dans la PS5 · HDMI 2',[4.96,.25,1.221],1.073,2.391,()=>enter({v:'console'}),15);
function measure(p,m,W,H){
 const [x,y]=project(m,p.center),[u]=project(m,[p.center[0]+p.w*.5,p.center[1],p.center[2]]),[,v]=project(m,[p.center[0],p.center[1],p.center[2]+p.h*.5]);
 return [x*W,y*H,Math.abs(u-x)*W,Math.abs(v-y)*H]
}
// Two objects side by side share the space between their centres, in proportion to their size: each keeps its own.
function share(a,b){
 if(Math.min(a.box[2],b.box[2])<=Math.max(a.box[0],b.box[0])||Math.min(a.box[3],b.box[3])<=Math.max(a.box[1],b.box[1]))return;
 const gap=k=>Math.abs(a.mid[k]-b.mid[k])/(a.real[k]+b.real[k]+.01),k=gap(0)>gap(1)?0:1;
 const [p,q]=a.mid[k]<b.mid[k]?[a,b]:[b,a],edge=p.mid[k]+(q.mid[k]-p.mid[k])*p.real[k]/(p.real[k]+q.real[k]+.01);
 p.box[k+2]=Math.min(p.box[k+2],edge);q.box[k]=Math.max(q.box[k],edge)
}
function updateSpots(m){
 const W=frm.clientWidth,H=frm.clientHeight,least=(coarse.matches?42:32)/2;
 for(const p of points){
  const [x,y,rx,ry]=measure(p,m,W,H),hx=Math.max(rx,least),hy=Math.max(ry,least);
  p.mid=[x,y];p.real=[rx,ry];p.box=[x-hx,y-hy,x+hx,y+hy]
 }
 const small=points.filter(p=>p.tag>2);
 small.forEach((a,i)=>small.slice(i+1).forEach(b=>share(a,b)));
 for(const {b,box} of points){
  const s=b.style;s.left=box[0]+'px';s.top=box[1]+'px';s.width=box[2]-box[0]+'px';s.height=box[3]-box[1]+'px'
 }
 placeTip()
}
function placeTip(){
 const p=points.find(p=>p.tag===active);
 if(!p||tip.hidden)return;
 const rect=frm.getBoundingClientRect();
 tip.style.left=clamp(rect.left+p.mid[0],tip.offsetWidth*.5+6,innerWidth-tip.offsetWidth*.5-6)+'px';
 tip.style.top=clamp(rect.top+p.mid[1]-p.real[1]-7,55,innerHeight-45)+'px'
}
// The keyboard can reach an object the camera has left: bring it back gently, with the smallest move that shows it.
function bring(p){
 if(!paintDriver||paintDriver.flat)return;
 const W=frm.clientWidth,H=frm.clientHeight,rect=frm.getBoundingClientRect(),zone=freeZone();
 const fits=v=>{
  const [x,y,rx,ry]=measure(p,camera(v,canvas.width/canvas.height),W,H),X=rect.left+x,Y=rect.top+y;
  return X-rx*.9>=zone.left&&X+rx*.9<=zone.right&&Y-ry*.8>=zone.top-6&&Y+ry*.8<=zone.bottom+6
 };
 const still={...go,px:0,pz:0};
 if(fits(still))return;
 let best=null,cost=1/0;
 for(let zoom=go.zoom;;zoom=Math.max(0,zoom-.1)){
  for(const z of new Set([go.z,go.z*.5,0]))for(let x=-2.5;x<=2.5;x+=.25){
   const price=Math.abs(x-go.x)+(go.zoom-zoom)*2.4+Math.abs(z-go.z);
   if(price<cost&&fits({x,z,zoom,px:0,pz:0})){best={x,z,zoom};cost=price}
  }
  if(best||zoom<=0)break
 }
 Object.assign(go,best||{x:0,z:0,zoom:0},{px:0,pz:0});intro=0;mark();invalidate()
}
// « Recentrer » appears as soon as the view is no longer the first one.
function mark(){area.classList.toggle('adjusted',Math.abs(go.x)+Math.abs(go.z)+go.zoom>.03)}
const sameView=m=>seen&&m.every((v,i)=>v===seen[i]);
function frame(ms){
 queued=false;
 if(!paintDriver||document.hidden)return;
 const dt=clamp((ms-lastT)*.001,0,.034);lastT=ms;
 if(intro&&!paintDriver.flat){
  const u=clamp((ms-intro-80)/1550);view.zoom=.86*(1-u*u*(3-2*u));view.z=.34*view.zoom;
  if(u>=1){intro=0;view.z=0;view.zoom=0}
 }
 let anim=false;
 if(!intro)for(const k in view){
  const d=go[k]-view[k];if(Math.abs(d)>.00025){view[k]+=d*(reduced.matches?1:1-Math.exp(-dt*(pointers.size?26:10)));anim=true}
  else view[k]=go[k]
 }
 const light=paintDriver.flat,ratio=canvas.width/canvas.height;
 frameDirty=false;
 let m=camera(light?{x:0,z:0,zoom:0,px:0,pz:0}:view,ratio);
 if(signal)m=driveHDMI(m,ratio,light,ms);else if(dive)m=driveWorlds(m,ratio,light,ms);
 paintDriver.paint(m,ms*.001,active,reduced.matches);
 // The clickable zones only follow the camera and the window, not the lights of the room.
 if(!sameView(m)){seen=m;updateSpots(m)}
 clearTimeout(restTimer);
 if(anim||intro||signal?.moving||dive?.moving||frameDirty)wake();
 else if(!light&&!reduced.matches&&!panel.open&&!signal&&!dive)restTimer=setTimeout(wake,1000/12)
}
function home(){
 intro=0;
 Object.keys(go).forEach(k=>go[k]=0);
 mark();invalidate()
}
$$('[data-home]').forEach(b=>b.onclick=()=>{home();if(upright.matches)area.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})});
// From the lamps of the two pictures on the wall to the front of the mug, as a share of the width of the picture.
const above=.184,below=.217;
function frameDesk(){
 const s=frm.style;
 if(upright.matches){s.width=s.height=s.top='';frm.classList.remove('soft','narrow');return}
 const {top,bottom}=freeZone(),wide=innerWidth,high=innerHeight,base=bottom-8;
 const W=Math.min(wide,(base-top)/(above+below));
 const middle=Math.max(Math.min(high/2,base-below*W),top+above*W);
 const H=Math.min(2*Math.max(middle,high-middle),W*.66);
 s.width=W+'px';s.height=H+'px';s.top=middle-H/2+'px';
 frm.classList.toggle('soft',middle-H/2>1||middle+H/2<high-1);frm.classList.toggle('narrow',W<wide-1)
}
function resize(){
 paintDock();frameDesk();
 const W=frm.clientWidth,H=frm.clientHeight,scale=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2860000/(W*H||1)));
 canvas.width=Math.max(1,Math.round(W*scale));canvas.height=Math.max(1,Math.round(H*scale));seen=null;invalidate()
}
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||signal)return;
 if(!menu.hidden){menuKeys(e);return}
 if(dive)return;
 if(panel.open){
  if(e.key==='Escape'){e.preventDefault();up()}
  else if(panel.classList.contains('project'))sheetKeys(e);
  return
 }
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();
  const move=document.activeElement?.closest('#icons,#hot,#trio');
  choose(skip(e.key==='ArrowLeft'?-1:1));
  // Entrée must open the project that has just been announced, not the one the focus was on.
  if(move)upright.matches?$('#spotOpen').focus({preventScroll:true}):focusIcon()
 }
 if(e.key==='Enter'&&!e.target.closest('button,a,input'))detail(chosen);
 if(e.key.toLowerCase()==='g'&&!e.repeat)openLibrary();
 if(e.key==='Escape'||e.key==='Home')home()
});
const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
frm.onpointerdown=e=>{
 if(e.button!==0)return;intro=0;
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
 moved=true;area.classList.add('moving');
 if(pointers.size===2)go.zoom=clamp(startZoom+(distance()-startDist)/300,0,1);
 else{
  go.x=clamp(go.x-dx*6.2/frm.clientWidth,-2.52,2.52);
  go.z=clamp(go.z+dy*4.5/frm.clientHeight,-.63,1.71)
 }
 mark();invalidate()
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
 mark();invalidate()
},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frameId);queued=false}else invalidate()});
reduced.addEventListener('change',()=>{home();invalidate()});
async function begin(){
 const then=firstRoute();
 nameMac();nameWall();
 resize();render();
 const open=$('#loading');
 const [rooms3D,signature,tiles]=await Promise.all([Promise.all(D.maps.map(u=>loadPic(at(u)))),loadPic(at(D.signature)),Promise.all(D.items.map(p=>loadPic(p.icon))),face.load().catch(()=>{}),loadArt(chosen).sharp,wall.load(),laptop.ready()]);
 shots=rooms3D;icons=tiles;
 screens[1].getContext('2d').drawImage(signature,0,0,1440,810);
 await screenPreview(chosen);
 const fallback=()=>{
  const next=el('canvas');next.id='space';next.setAttribute('aria-label','Studio de Melek');canvas.replaceWith(next);canvas=next;
  paintDriver=flatView(D,canvas,shots[0],screens);
  area.dataset.mode='image';canvas.style.cursor='default';intro=0;resize()
 };
 try{
  paintDriver=await setupGL(D,canvas,shots,screens);
  canvas.addEventListener('webglcontextlost',fallback,{once:true});
  // No approach when the visitor asked for less motion, or when a direct link opens on a sheet.
  area.dataset.mode='3d';intro=reduced.matches||panel.open?0:performance.now()
 }catch(e){console.warn(e);fallback()}
 invalidate();
 open.style.opacity=0;open.style.pointerEvents='none';setTimeout(()=>open.hidden=true,430);
 then?.();stir();wall.more();
 // Then the pictures of the icons in the dock, so they are sharp before the pointer gets there.
 (window.requestIdleCallback||setTimeout)(()=>{if(!navigator.connection?.saveData)[...dock.children].forEach(b=>loadArt(Number(b.dataset.icon)))})
}
const launchStudio=()=>begin().catch(e=>{console.error(e);$('#loading').hidden=true;if(here().v==='desk')openLibrary()});
