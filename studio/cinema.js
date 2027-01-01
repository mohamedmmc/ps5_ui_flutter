// Each edition brings together the project, its media, and a guided tour of the product.
let sheetKeys=()=>{},edition=null,wantPlay=false;
const pad=v=>String(v).padStart(2,'0');
// The player remembers its volume from one video to the next, and from one visit to the next.
const voice=(()=>{try{return {volume:1,muted:false,...JSON.parse(localStorage.getItem('studio:lecteur'))}}catch{return {volume:1,muted:false}}})();
// The six products of The Landlord, by the people who use them.
const family=[['Voyageurs',[0,1,2]],['Gérants',[3]],['Équipe terrain',[4]],['Propriétaires',[5]]];
// A sheet ends the same way whatever follows it: the desk, another sheet, or another window in its place.
function endSheet(){edition?.stop();edition=null;sheetKeys=()=>{}}
function sheet(r){
 if(edition?.i===r.i&&panel.open&&panel.classList.contains('project')){edition.apply(r);return}
 endSheet();
 const i=r.i,from=r.from;
 closeMenu();choose(i,false);
 const p=D.items[i],list=from==='library'&&results().includes(i)?results():filtered();
 const images=p.gallery;
 const media=[...p.video.map(x=>({...x,movie:true})),...images];
 const v=p.video.length,film=p.layout==='film',name=esc(p.n),searched=from==='library'&&query.trim();
 const svgButton=(id,desc,which,cls='')=>`<button type="button" id="${id}" class="icon" aria-label="${desc}" title="${desc}">${icon(which,cls)}</button>`;
 const art=i===27?at(p.back):i===0?at(D.hero):picture(images[0],film?'full':'small');
 const title=i===24?`<img src="${at(D.catlogo)}" alt="Hang On, Kitty!">`:i===27?'Nightfarer<br>Ledger':name.replace('The Landlord ','The Landlord <br>').replace('Atlas · ','Atlas <br><em>')+(i===26?'</em>':'');
 const genre=i===27?'Site compagnon · Outil web':i===24?'Oiiai · Jeu d’action 3D':p.genre;
 const open=p.site?link(p.site,i===27?'Ouvrir le journal':p.play&&p.game?'Jouer':i===13?'Découvrir Bip':'Voir le site','act mainAct'):'';
 const visit=p.closed?`<button type="button" id="guided" class="act mainAct">${icon('steps')} Visite guidée</button>`:'';
 const watch=`<button type="button" id="watch" class="act">${icon(v?'play':'big')} ${v?(p.video[0].film?'Bande-annonce':'Voir la démo'):'Parcourir les écrans'}</button>`;
 const code=p.closed&&p.source?link(p.source,'Code source','act'):'';
 const device=(j,extra='')=>{
  const item=images[j];
  return `<button type="button" data-frame="${j}" class="device ${extra} ${item.ar<.68?'handset':'widescreen'}" style="--ratio:${item.ar}" aria-label="Agrandir · ${esc(item.title)}">
     <img draggable="false" alt="" src="${picture(item,'mid')}"></button>`;
 };
 const devices=film?'':`<div id="showroom" class="${p.layout}"><div id="models">
    ${p.layout==='mobiles'?device(2,'second')+device(1,'third')+device(0,'first'):device(0,'first')+(p.layout==='combo'||p.layout==='tools'?device(1,'second'):'')}
    </div></div>`;
 const metric=p.metric?`<span class="measure"><strong>${esc(p.metric.value)}</strong>${esc(p.metric.label)}</span>`:'';
 const proofLine=`<p class="proof"><span>${esc(i===24?'Créateur et développeur solo':p.role)}</span>${p.metric?`<span><b>${esc(p.metric.value)}</b> ${esc(p.metric.label)}</span>`:''}</p>`;
 const why=p.closed?`<p class="why">${esc(p.closed)} La visite : ${p.chapters.length} étapes, ${images.length} captures${v?' et '+v+(v>1?' vidéos':' vidéo'):''}.</p>`:'';
 // What makes four projects different from a list of captures.
 const more={
  24:()=>`<div id="picks" role="group" aria-label="Découvrir le jeu">${[0,1,4].map(k=>`<button type="button" data-pick-chapter="${k}">${esc(p.chapters[k].title)}${icon('arr')}</button>`).join('')}</div>`,
  27:()=>`<p class="why">Le site est mon travail. Le jeu, son univers et le tableau de fond sont de FromSoftware et Bandai Namco.</p>`
 }[i]?.()||'';
 const kin=p.cat===0?`<div id="family"><p>Six produits, un seul système. Je les développe et je pilote le produit.</p><div role="group" aria-label="Les six produits The Landlord">${family.map(([who,ids])=>`<div class="kin" style="--n:${ids.length}"><span>${who.replace(" terrain","<i> terrain</i>")}</span><div>${ids.map(n=>`<button type="button" data-kin="${n}" ${n===i?'aria-current="true"':''} aria-label="${esc(D.items[n].n)} · ${who}" title="${esc(D.items[n].n)}"><img alt="" src="${D.items[n].icon}"><small>${esc(D.items[n].genre.split(' · ')[0])}</small></button>`).join('')}</div></div>`).join('')}</div></div>`:'';
 const side=i===22?'<div id="beat" role="group" aria-label="Essai de rythme"></div>':i===27?`<ol id="proofs">${[['Une capture de fin de partie',p.video.findIndex(x=>x.url.endsWith('/reading.mp4')),'La lire en vidéo'],['La carte reconnue',0,'Agrandir'],['Les statistiques',2,'Agrandir']].map(([t,k,verb],n)=>`<li><button type="button" data-${n?'frame':'clip'}="${k}" aria-label="${verb} · ${t}"><img alt="" src="${n?picture(images[k],'mid'):at(p.video[k].card)}">${n?'':icon('play')}</button><span><b>${n+1}</b>${t}</span></li>`).join('')}</ol>`:'';
 const jump=list.length<=1?'':`${svgButton('back','Projet précédent','chevron','left')}<span>${pad(list.indexOf(i)+1)} <i>/</i> ${pad(list.length)}</span>${svgButton('forward','Projet suivant','chevron')}`;
 const banner=`<div id="bar">
    <div class="route"><button type="button" id="return">${icon('arr','left')}<span>${searched?'<em>Retour aux </em><span>résultats</span>':from==='library'?'<em>Retour aux </em><span>projets</span>':'Studio'}</span></button>${from==='library'?svgButton('toDesk','Retour au studio','orbit'):svgButton('collection','Tous les projets','grid')}</div>
    <div class="switches" role="group" aria-label="Parcourir le projet">
     <button type="button" data-tab="home">Présentation</button><button type="button" data-tab="tour">En détail</button><button type="button" data-tab="cinema">Médias <small>${media.length}</small></button>
    </div>
    <div class="paging">${jump}</div>
  </div>`;
 const bar=`<div id="rushes">
   <div class="rushTitle"><span id="caption"></span>
   <div class="counter">${svgButton('shotPrev','','chevron','left')}<span id="counter"></span>${svgButton('shotNext','','chevron')}</div></div>
   <div id="filmstrip" role="group" aria-label="Captures et vidéos">${media.map((item,j)=>
   `<button type="button" data-reel="${j}" aria-label="${item.movie?'Lire':'Voir'} · ${esc(item.title)}" title="${esc(item.title)}" class="${item.movie?'movie':''} ${item.ar<.8?'vertical':''}">
    <img src="${item.movie?at(item.card):picture(item,'small')}" alt="" draggable="false" loading="lazy" decoding="async">${item.movie?icon('play'):''}</button>`).join('')}</div>
 </div>`;
 const hero=`<section id="showcase">
   <div class="introCopy">
    <div class="kicker">${esc(genre)}<i></i>${p.year}</div>
    <h2 id="panelTitle">${title}</h2>
    ${proofLine}
    <p class="lead">${esc(p.desc)}</p>
    <div class="calls">${open||visit}${watch}${code}</div>
    ${more}${why}${kin}
   </div>
   ${devices}${side}
 </section>`;
 const chapterRow=p.chapters.map((ch,index)=>`<button type="button" data-chapter="${index}" aria-pressed="false"><span>${pad(index+1)}</span>${esc(ch.title)}${icon('arr')}</button>`).join('');
 const tour=`<section id="tour" hidden>
   <section id="context">
    <div class="kicker">${p.year} <i></i> ${esc(p.state)}</div>
    <h3>${name}</h3>
    <p>${esc(p.role)}</p>
    <div class="techLine">${esc(p.tech)}</div>
    <div class="steps"><span id="stepName"></span>${svgButton('stepPrev','Chapitre précédent','chevron','left')}<button type="button" id="stepNext">Suivant ${icon('chevron')}</button></div>
    <div id="features" role="group" aria-label="Parcours du projet">${chapterRow}</div>
    <div class="further">${link(p.href,'Fiche complète','sheetLink')}${p.source?link(p.source,'Code source','sheetLink'):''}<button type="button" id="share" class="sheetLink" aria-live="polite">${icon('copy')} Copier le lien</button></div>
   </section>
   <div id="focusShot"><button type="button" id="inspect">${icon('big')}<img alt=""></button>
     <div class="chapterInfo" aria-live="polite"><div><h4></h4><p></p></div>${metric}</div>
   </div>
  </section>`;
 const cinema=`<section id="theatre" hidden aria-label="Visionneuse">
   <div id="playback"></div>
   <button type="button" id="leaveMedia">${icon('arr','left')} Retour au projet</button>
 </section>`;
 show('project',`<div id="edition" data-index="${i}" class="edition-${i} ${film?'scenic':'product'}${p.cat===0?' kinship':''}" style="--tint:${p.accent}">
    <div class="exterior"><div class="panorama"><img src="${art}" alt=""></div><div class="grain"></div></div>
    ${banner}${hero}${tour}${cinema}${bar}
   </div>`);
 panel.setAttribute('aria-label',p.n);
 const ed=$('#edition'),stage=$('#playback'),rail=$('#filmstrip'),thumbnails=$$('[data-reel]'),chap=$$('[data-chapter]');
 let mode='',slot=0,step=0,prior='home',lens=null,back=null,down;
 const focusBtn=button=>button?.focus({preventScroll:true});
 const route=(tab,extra)=>({v:'sheet',i,from,tab,...extra});
 // Présentation is the first level of a sheet; the two other tabs are one level above it, and share it.
 function chooseTab(tab){
  if(tab===mode)return;
  if(tab!=='home'){mode==='home'?enter(route(tab)):swap(route(tab));return}
  const below=trail.at(-2);
  if(below?.v==='sheet'&&below.i===i&&below.tab==='home')up();else swap(route('home'))
 }
 const enlarge=(j,button)=>{back=button;enter({...here(),lens:j})};
 $('#return').onclick=()=>up(from==='library'?'library':'desk');
 if($('#collection'))$('#collection').onclick=openLibrary;
 if($('#toDesk'))$('#toDesk').onclick=()=>up('desk');
 const turn=n=>swap({v:'sheet',i:n,from,tab:'home'});
 if(list.length>1){
  [['#back',-1],['#forward',1]].forEach(([id,d])=>$(id).onclick=()=>{const held=document.activeElement===$(id);turn(skip(d,list));if(held)focusBtn($(id))})
 }
 function setMode(to){
  if(mode&&mode!=='cinema')prior=mode;
  if(to!=='cinema'){panel.setAttribute('aria-label',p.n);stage.replaceChildren()}
  mode=to;ed.dataset.page=to;
  $('#showcase').hidden=to!=='home';$('#tour').hidden=to!=='tour';$('#theatre').hidden=to!=='cinema';
  $('#rushes').hidden=to==='tour';
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===to));
  const say=to==='home'?['Faire défiler vers la gauche','Faire défiler vers la droite']:['Média précédent','Média suivant'];
  [$('#shotPrev'),$('#shotNext')].forEach((b,k)=>{b.title=say[k];b.setAttribute('aria-label',say[k])});
  if(to==='home'){
   $('#caption').textContent=v?'Vidéos et captures':'Captures du projet';$('#counter').textContent=media.length+(media.length>1?' médias':' média');
   thumbnails.forEach(b=>b.removeAttribute('aria-current'));rail.scrollLeft=0
  }
  const swing=ed.querySelector('.panorama video');
  if(swing)to==='home'?swing.play().catch(()=>{}):swing.pause();
  ed.scrollTop=0;railEnds()
 }
 // On the presentation the arrows only move the strip: they go away when everything fits, and stop at both ends.
 function railEnds(){
  const all=rail.scrollWidth-rail.clientWidth,home=mode==='home';
  ed.classList.toggle('whole',home&&all<4);
  $('#shotPrev').disabled=home&&rail.scrollLeft<4;$('#shotNext').disabled=home&&rail.scrollLeft>all-4
 }
 rail.addEventListener('scroll',railEnds,{passive:true});
 function chapter(n){
  step=(n+chap.length)%chap.length;
  const item=p.chapters[step],photo=images[item.shot],pic=$('#inspect img');
  pic.src=picture(photo,'mid');pic.alt=photo.title;
  if(!photo.url){const full=new Image();full.onload=()=>{if(pic.isConnected&&images[p.chapters[step].shot]===photo)pic.src=full.src};full.src=picture(photo,'full')}
  $('#inspect').setAttribute('aria-label','Ouvrir en plein écran · '+photo.title);
  $('#inspect').classList.toggle('tall',photo.ar<.8);
  $('.chapterInfo h4').textContent=item.title;
  $('.chapterInfo p').textContent=item.text;
  $('#stepName').innerHTML='Chapitre <b>'+(step+1)+'</b> sur '+chap.length;
  chap.forEach((button,k)=>button.setAttribute('aria-pressed',k===step));
  if(!reduced.matches)pic.animate([{opacity:.28,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:330});
  const row=$('#features'),b=chap[step];
  if(row.scrollWidth>row.clientWidth+2)row.scrollTo({left:b.offsetLeft-(row.clientWidth-b.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  chapterEnds()
 }
 function chapterEnds(){const row=$('#features'),all=row.scrollWidth-row.clientWidth;row.classList.toggle('before',row.scrollLeft>6);row.classList.toggle('after',row.scrollLeft<all-6)}
 $('#features').addEventListener('scroll',chapterEnds,{passive:true});
 $('#stepPrev').onclick=()=>chapter(step-1);$('#stepNext').onclick=()=>chapter(step+1);
 function player(a,play){
  const box=el('div');box.className='player';
  const video=el('video');video.playsInline=true;video.preload='none';video.poster=at(a.poster);video.volume=voice.volume;video.muted=voice.muted;
  video.setAttribute('aria-label',a.title);video.src=contentURL(a.url);
  const start=el('button');start.type='button';start.id='start';start.innerHTML=icon('play')+'<span>Lecture</span>';start.setAttribute('aria-label','Lire · '+a.title);
  const launch=()=>{
   const had=document.activeElement===start;
   start.remove();video.controls=true;if(had)focusBtn(video);
   video.play().catch(e=>{if(e.name==='NotAllowedError'&&video.isConnected){video.controls=false;box.append(start)}})
  };
  start.onclick=launch;box.append(video,start);stage.append(box);
  video.onvolumechange=()=>{
   Object.assign(voice,{volume:video.volume,muted:video.muted});
   try{localStorage.setItem('studio:lecteur',JSON.stringify(voice))}catch{}
  };
  let retry=available;
  video.onerror=()=>{
   if(!video.isConnected)return;
   if(retry){retry=false;video.src=publicBase+a.url;if(video.controls)video.play().catch(()=>{});return}
   stage.innerHTML='<div class="unavailable">Vidéo indisponible. <button type="button" class="act" id="instead">Voir les captures</button></div>';
   $('#instead').onclick=()=>screen(v)
  };
  if(play)launch()
 }
 function screen(n,play=false){
  slot=(n+media.length)%media.length;
  const a=media[slot];
  panel.setAttribute('aria-label',p.n+' · '+a.title);
  $('#caption').textContent=a.title;
  $('#counter').textContent=pad(slot+1)+' / '+pad(media.length);
  thumbnails.forEach((b,k)=>b.setAttribute('aria-current',slot===k));
  const b=thumbnails[slot];
  rail.scrollTo({left:b.offsetLeft-(rail.clientWidth-b.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  stage.replaceChildren();
  if(a.movie){player(a,play);return}
  const still=el('button');still.type='button';still.id='still';still.setAttribute('aria-label','Ouvrir en plein écran · '+a.title);
  const image=el('img');image.src=picture(a,'mid');image.alt=a.title;image.draggable=false;
  still.append(image);still.insertAdjacentHTML('beforeend',icon('big'));
  still.onclick=()=>enlarge(slot-v,still);stage.append(still);
  if(!a.url){const full=new Image();full.onload=()=>{if(image.isConnected)image.src=full.src};full.src=picture(a,'full')}
 }
 const watchMedia=(n,play)=>{slot=n;wantPlay=play;if(mode==='cinema'){wantPlay=false;screen(n,play)}else chooseTab('cinema')};
 function shift(d){
  if(mode==='tour')chapter(step+d);
  else if(mode==='cinema')screen(slot+d);
  else rail.scrollBy({left:rail.clientWidth*d*.83,behavior:reduced.matches?'instant':'smooth'})
 }
 $('#shotPrev').onclick=()=>shift(-1);$('#shotNext').onclick=()=>shift(1);
 $('#leaveMedia').onclick=()=>chooseTab(prior);
 $('#watch').onclick=()=>watchMedia(0,v>0);
 $('#inspect').onclick=()=>enlarge(p.chapters[step].shot,$('#inspect'));
 if($('#guided'))$('#guided').onclick=()=>chooseTab('tour');
 $$('[data-pick-chapter]').forEach(b=>b.onclick=()=>{step=Number(b.dataset.pickChapter);chooseTab('tour')});
 $$('[data-kin]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.kin);if(n!==i){turn(n);focusBtn($('[data-kin="'+n+'"]'))}});
 $$('[data-clip]').forEach(b=>b.onclick=()=>watchMedia(Number(b.dataset.clip),true));
 $$('[data-frame]').forEach(b=>b.onclick=()=>enlarge(Number(b.dataset.frame),b));
 $$('[data-tab]').forEach(b=>b.onclick=()=>chooseTab(b.dataset.tab));
 thumbnails.forEach((b,j)=>b.onclick=()=>watchMedia(j,j<v));
 chap.forEach((b,j)=>b.onclick=()=>chapter(j));
 copyOn($('#share'),location.href.split('#')[0]+addressOf(i),'Lien copié');
 if(i===22)beatTry($('#beat'));
 if(p.loop&&!reduced.matches&&!navigator.connection?.saveData){
  const swing=el('video');swing.muted=swing.loop=swing.playsInline=true;swing.src=at(p.loop);swing.setAttribute('aria-hidden','true');
  swing.oncanplay=()=>swing.classList.add('on');ed.querySelector('.panorama').append(swing)
 }
 ed.onpointermove=e=>{
  if(mode!=='home'||reduced.matches||e.pointerType!=='mouse')return;
  const x=e.clientX/ed.clientWidth-.5,y=e.clientY/ed.clientHeight-.5;
  ed.style.setProperty('--rx',(-y*10)+'deg');ed.style.setProperty('--ry',(x*13)+'deg');
  ed.style.setProperty('--sx',(-x*16)+'px');ed.style.setProperty('--sy',(-y*12)+'px')
 };
 ed.addEventListener('touchstart',e=>{
  if(e.touches.length===1&&!e.target.closest('#filmstrip,#features,video,#bar,#lens,#beat,#family'))down=e.touches[0];else down=null
 },{passive:true});
 ed.addEventListener('touchend',e=>{
  if(!down)return;
  const dx=e.changedTouches[0].clientX-down.clientX,dy=e.changedTouches[0].clientY-down.clientY;down=null;
  if(Math.abs(dx)<54||Math.abs(dy)>Math.abs(dx)*.68)return;
  if(mode==='home')$(dx>0?'#back':'#forward')?.click();else shift(dx>0?-1:1)
 },{passive:true});
 sheetKeys=e=>{
  if(lens){lens.key(e);return}
  if(e.target.tagName==='VIDEO'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  const across=e.key==='ArrowLeft'||e.key==='ArrowRight',d=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
  if(!across&&ed.scrollHeight>ed.clientHeight+4)return;
  e.preventDefault();
  if(mode==='home'||!across)$(d===1?'#forward':'#back')?.click();
  else shift(d)
 };
 // The address decides what is shown: a click, a shared link and the browser's Back button all come through here.
 const size=()=>{railEnds();chapterEnds()};
 window.addEventListener('resize',size);
 edition={i,apply(to){
  if(lens&&to.lens===undefined){
   lens.close();lens=null;ed.classList.remove('zoomed');[...ed.children].forEach(c=>c.inert=false);
   focusBtn(back?.isConnected?back:$('#return'));back=null
  }
  if(to.tab!==mode){
   const was=mode;setMode(to.tab);
   if(to.tab==='tour')chapter(step);
   if(to.tab==='cinema'){screen(slot,wantPlay);wantPlay=false}
   if(was)focusBtn($('[data-tab="'+to.tab+'"]'))
  }
  if(to.lens!==undefined&&!lens){
   [...ed.children].forEach(c=>c.inert=true);ed.classList.add('zoomed');
   lens=openLens(ed,images,clamp(to.lens,0,images.length-1),p.n)
  }
 },stop(){lens?.close();window.removeEventListener('resize',size);stage.replaceChildren()}};
 focusBtn($('#return'));edition.apply(r)
}
panel.addEventListener('close',()=>{if(!panel.open)endSheet()});
