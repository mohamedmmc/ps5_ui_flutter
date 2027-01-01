// Each edition brings together the project, its media, and a guided tour of the product.
let cinemaKeys=()=>{};
const pad=v=>String(v).padStart(2,'0');
function detail(i,origin='home'){
 closeMenu();choose(i,false);
 const p=D.items[i],list=origin==='library'&&results().includes(i)?results():filtered();
 const images=p.gallery;
 const media=[...p.video.map(x=>({...x,movie:true})),...images];
 const v=p.video.length,film=p.layout==='film',name=esc(p.n);
 const svgButton=(id,desc,which,cls='')=>`<button type="button" id="${id}" class="icon" aria-label="${desc}" title="${desc}">${icon(which,cls)}</button>`;
 const art=i===27?p.back:i===0?D.hero:images[0].url;
 const title=i===24?`<img src="${D.catlogo}" alt="Hang On, Kitty!">`:i===27?'Nightfarer<br>Ledger':name.replace('The Landlord ','The Landlord <br>').replace('Atlas · ','Atlas <br><em>')+(i===26?'</em>':'');
 const genre=i===27?'Elden Ring Nightreign':i===24?'Oiiai · Jeu d’action 3D':p.genre;
 const action=p.site?link(p.site,i===27?'Ouvrir le journal':p.play&&p.game?'Jouer':i===13?'Découvrir Bip':'Voir le site','act mainAct'):p.source?link(p.source,'Code source','act mainAct'):'';
 const videoText=v?(p.video[0].film?'Bande-annonce':'Voir la démo'):'Parcourir les écrans';
 const secondary=`<button id="watch" class="act ${action?'':'mainAct'}">${icon(v?'play':'big')} ${videoText}</button>`;
 const {role,tech}=p;
 const device=(j,extra='')=>{
  const item=images[j];
  return `<button data-frame="${j}" class="device ${extra} ${item.ar<.68?'handset':'widescreen'}" style="--ratio:${item.ar}" aria-label="Agrandir · ${esc(item.title)}">
     <img draggable="false" alt="" src="${item.url}"></button>`;
 };
 const devices=film?'':`<div id="showroom" class="${p.layout}"><div id="models">
    ${p.layout==='mobiles'?device(2,'second')+device(1,'third')+device(0,'first'):device(0,'first')+(p.layout==='combo'||p.layout==='tools'?device(1,'second'):'')}
    </div></div>`;
 const metric=p.metric?`<span class="measure"><strong>${esc(p.metric.value)}</strong>${esc(p.metric.label)}</span>`:'';
 const jump=list.length<=1?'':`${svgButton('back','Projet précédent','chevron','left')}<span>${pad(list.indexOf(i)+1)} <i>/</i> ${pad(list.length)}</span>${svgButton('forward','Projet suivant','chevron')}`;
 const banner=`<div id="bar">
    <div class="route"><button id="return">${icon('arr','left')}<span>Studio</span></button>${svgButton('collection','Tous les projets','grid')}</div>
    <div class="switches" role="group" aria-label="Parcourir le projet">
     <button data-tab="home">Présentation</button><button data-tab="tour">En détail</button><button data-tab="cinema">Médias <small>${media.length}</small></button>
    </div>
    <div class="paging">${jump}</div>
  </div>`;
 const bar=`<div id="rushes">
   <div class="rushTitle"><span id="caption"></span>
   <div class="counter">${svgButton('shotPrev','Média précédent','chevron','left')}<span id="counter"></span>${svgButton('shotNext','Média suivant','chevron')}</div></div>
   <div id="filmstrip" role="group" aria-label="Captures et vidéos">${media.map((item,j)=>
   `<button data-reel="${j}" aria-label="${item.movie?'Lire':'Voir'} · ${esc(item.title)}" title="${esc(item.title)}" class="${item.movie?'movie':''} ${item.ar<.8?'vertical':''}">
    <img src="${item.poster||item.url}" alt="" draggable="false">${item.movie?icon('play'):''}</button>`).join('')}</div>
 </div>`;
 const hero=`<section id="showcase">
   <div class="introCopy">
    <div class="kicker">${esc(genre)}<i></i>${p.year}</div>
    <h2 id="panelTitle">${title}</h2>
    <p>${esc(p.desc)}</p>
    <div class="calls">${action}${secondary}</div>
   </div>
   ${devices}
 </section>`;
 const chapters=p.chapters.map((ch,index)=>`<button data-chapter="${index}" aria-pressed="false"><span>${pad(index+1)}</span>${esc(ch.title)}${icon('arr')}</button>`).join('');
 const tour=`<section id="tour" hidden>
   <section id="context">
    <div class="kicker">${p.year} <i></i> ${esc(p.state)}</div>
    <h3>${name}</h3>
    <p>${esc(role)}</p>
    <div class="techLine">${esc(tech)}</div>
    <div id="features" role="group" aria-label="Parcours du projet">${chapters}</div>
    <div class="further">${link(p.href,'Fiche complète','sheetLink')}${p.source&&p.site?link(p.source,'Code source','sheetLink'):''}</div>
   </section>
   <div id="focusShot"><button id="inspect" aria-label="Agrandir la capture">${icon('big')}<img alt=""></button>
     <div class="chapterInfo" aria-live="polite"><div><h4></h4><p></p></div>${metric}</div>
   </div>
  </section>`;
 const cinema=`<section id="theatre" hidden aria-label="Visionneuse">
   <div id="playback"></div>
   <button id="minimize" aria-label="Quitter le plein écran">${icon('small')}</button>
   <button id="leaveMedia">${icon('arr','left')} Retour au projet</button>
 </section>`;
 show('project',`<div id="edition" data-index="${i}" class="edition-${i} ${film?'scenic':'product'}" style="--tint:${p.accent}">
    <div class="exterior"><div class="panorama"><img src="${art}" alt=""></div><div class="grain"></div></div>
    ${banner}${hero}${tour}${cinema}${bar}
   </div>`);
 panel.setAttribute('aria-label',p.n);
 const ed=$('#edition'),stage=$('#playback'),thumbnails=$$('[data-reel]'),chap=$$('[data-chapter]');
 let mode='home',slot=0,step=0,prior='home',zoom=false,down;
 const focusBtn=button=>button?.focus({preventScroll:true});
 $('#return').onclick=()=>panel.close();
 $('#collection').onclick=()=>library(origin==='library');
 if(list.length>1){
  $('#back').onclick=()=>detail(skip(-1,list),origin);
  $('#forward').onclick=()=>detail(skip(1,list),origin)
 }
 function setMode(to){
  if(to!=='cinema')panel.setAttribute('aria-label',p.n);
  if(mode!=='cinema')prior=mode;
  if(to!=='cinema'){stage.replaceChildren();enlarge(false)}
  mode=to;ed.dataset.page=to;
  $('#showcase').hidden=to!=='home';$('#tour').hidden=to!=='tour';$('#theatre').hidden=to!=='cinema';
  $('#rushes').hidden=to==='tour';
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===to));
  $('#caption').textContent=to==='home'?(v?'Vidéos et captures':'Captures du projet'):'';
  $('#counter').textContent=to==='home'?media.length+' médias':'';
  if(to==='home'){thumbnails.forEach(b=>b.removeAttribute('aria-current'));$('#filmstrip').scrollLeft=0}
  ed.scrollTop=0
 }
 function chapter(n){
  step=(n+chap.length)%chap.length;
  const item=p.chapters[step],photo=images[item.shot];
  const pic=$('#inspect img');
  pic.src=photo.url;pic.alt=photo.title;
  $('#inspect').classList.toggle('tall',photo.ar<.8);
  $('.chapterInfo h4').textContent=item.title;
  $('.chapterInfo p').textContent=item.text;
  chap.forEach((button,k)=>button.setAttribute('aria-pressed',k===step));
  if(!reduced.matches)pic.animate([{opacity:.28,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:330});
  if(mode==='tour'){
   const row=$('#features'),b=chap[step];
   if(row.scrollWidth>row.clientWidth)row.scrollLeft=b.offsetLeft-(row.clientWidth-b.clientWidth)/2
  }
 }
 function enlarge(on){
  zoom=on;$('#bar').inert=on;$('#rushes').inert=on;ed.classList.toggle('zoomed',zoom);
  if(zoom)focusBtn($('#minimize'));
  else if(mode==='cinema')focusBtn($('#still'))
 }
 function screen(n){
  slot=(n+media.length)%media.length;
  if(mode!=='cinema')setMode('cinema');
  const a=media[slot];
  panel.setAttribute('aria-label',p.n+' · '+a.title);
  $('#caption').textContent=a.title;
  $('#counter').textContent=pad(slot+1)+' / '+pad(media.length);
  thumbnails.forEach((b,k)=>b.setAttribute('aria-current',slot===k));
  const rail=$('#filmstrip'),b=thumbnails[slot];
  rail.scrollTo({left:b.offsetLeft-(rail.clientWidth-b.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  stage.replaceChildren();
  if(a.movie){
   if(zoom)enlarge(false);
   const video=el('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.poster=a.poster;
   video.setAttribute('aria-label',a.title);video.src=contentURL(a.url);stage.append(video);
   let retry=available;
   video.onerror=()=>{
    if(!video.isConnected)return;
    if(retry){retry=false;video.src=publicBase+a.url;video.play().catch(()=>{});return}
    stage.innerHTML=`<div class="unavailable">Vidéo indisponible. <button class="act" id="instead">Voir les captures</button></div>`;
    $('#instead').onclick=()=>screen(v)
   };
   video.play().catch(()=>{})
  }else{
   const still=el('button');still.id='still';still.setAttribute('aria-label','Agrandir la capture');
   const image=el('img');image.src=a.url;image.alt=a.title;image.draggable=false;
   still.append(image);still.insertAdjacentHTML('beforeend',icon('big'));
   still.onclick=()=>enlarge(!zoom);stage.append(still);
   if(available){
    const full=new Image();full.onload=()=>{if(image.isConnected)image.src=full.src};full.src=contentURL(a.full)
   }
  }
 }
 function chooseTab(tab){
  if(tab==='cinema')screen(slot);
  else{setMode(tab);if(tab==='tour')chapter(step)}
 }
 function shift(d){
  if(mode==='tour')chapter(step+d);
  else if(mode==='cinema')screen(slot+d);
  else{
   let rail=$('#filmstrip');
   if(rail.scrollWidth-rail.clientWidth<4){screen(d===1?0:media.length-1);return}
   const end=rail.scrollWidth-rail.clientWidth;
   const x=d===1&&rail.scrollLeft>=end-3?0:d===-1&&rail.scrollLeft<=3?end:rail.scrollLeft+rail.clientWidth*d*.83;
   rail.scrollTo({left:x,behavior:reduced.matches?'instant':'smooth'})
  }
 }
 const goBack=()=>{chooseTab(prior);focusBtn($('[data-tab="'+prior+'"]'))};
 $('#shotPrev').onclick=()=>shift(-1);$('#shotNext').onclick=()=>shift(1);
 $('#leaveMedia').onclick=goBack;$('#minimize').onclick=()=>enlarge(false);
 $('#watch').onclick=()=>screen(0);$('#inspect').onclick=()=>screen(v+p.chapters[step].shot);
 $$('[data-frame]').forEach(b=>b.onclick=()=>screen(v+Number(b.dataset.frame)));
 $$('[data-tab]').forEach(b=>b.onclick=()=>chooseTab(b.dataset.tab));
 thumbnails.forEach((b,j)=>b.onclick=()=>screen(j));
 chap.forEach((b,j)=>b.onclick=()=>chapter(j));
 ed.onpointermove=e=>{
  if(mode!=='home'||reduced.matches||e.pointerType!=='mouse')return;
  const x=e.clientX/ed.clientWidth-.5,y=e.clientY/ed.clientHeight-.5;
  ed.style.setProperty('--rx',(-y*10)+'deg');ed.style.setProperty('--ry',(x*13)+'deg');
  ed.style.setProperty('--sx',(-x*16)+'px');ed.style.setProperty('--sy',(-y*12)+'px')
 };
 ed.addEventListener('touchstart',e=>{
  if(e.touches.length===1&&!e.target.closest('#filmstrip,#features,video,#bar'))down=e.touches[0];else down=null
 },{passive:true});
 ed.addEventListener('touchend',e=>{
  if(!down)return;
  const dx=e.changedTouches[0].clientX-down.clientX,dy=e.changedTouches[0].clientY-down.clientY;down=null;
  if(Math.abs(dx)<54||Math.abs(dy)>Math.abs(dx)*.68)return;
  if(mode==='home')$(dx>0?'#back':'#forward')?.click();else shift(dx>0?-1:1)
 },{passive:true});
 cinemaKeys=e=>{
  if(e.key==='Escape'){
   if(zoom){e.preventDefault();enlarge(false)}
   else if(mode==='cinema'){e.preventDefault();goBack()}
   else if(mode==='tour'){e.preventDefault();chooseTab('home')}
   return
  }
  if(e.target.tagName==='VIDEO')return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const d=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
  if(mode==='home'||['ArrowUp','ArrowDown'].includes(e.key))$(d===1?'#forward':'#back')?.click();
  else shift(d)
 };
 setMode('home');focusBtn($('#return'))
}
panel.addEventListener('close',()=>{cinemaKeys=()=>{}});
