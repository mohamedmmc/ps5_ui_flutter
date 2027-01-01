// A capture over the whole window: double tap or wheel to zoom, drag to look around, then back to where it was opened.
function openLens(host,images,first,name){
 const box=el('section');box.id='lens';box.setAttribute('aria-label','Capture en plein écran');
 box.innerHTML=`<div class="glass"><img draggable="false" alt=""></div>
  <p id="lensName" aria-live="polite"></p>
  <div class="lensTools"><button id="lensLess" class="icon" aria-label="Réduire" title="Réduire">${icon('less')}</button><button id="lensMore" class="icon" aria-label="Zoomer" title="Zoomer">${icon('more')}</button></div>
  ${images.length>1?`<button id="lensPrev" class="icon" aria-label="Capture précédente" title="Capture précédente">${icon('chevron','left')}</button><button id="lensNext" class="icon" aria-label="Capture suivante" title="Capture suivante">${icon('chevron')}</button>`:''}
  <button id="lensClose" aria-label="Fermer la capture">${icon('x')}</button>`;
 host.append(box);
 const q=s=>box.querySelector(s),glass=q('.glass'),image=q('img'),fingers=new Map();
 let at=first,k=1,x=0,y=0,gap=0,base=1,last=0,lastX=0,lastY=0,slid=false,startX=0,startY=0;
 const limit=()=>Math.max(2.5,Math.min(6,image.naturalWidth/(image.clientWidth||1)*1.4));
 function place(smooth=false){
  const w=Math.max(0,(image.clientWidth*k-glass.clientWidth)/2),h=Math.max(0,(image.clientHeight*k-glass.clientHeight)/2);
  x=clamp(x,-w,w);y=clamp(y,-h,h);
  image.style.transition=smooth&&!reduced.matches?'transform .26s cubic-bezier(.2,.7,.3,1)':'none';
  image.style.transform=`translate(${x}px,${y}px) scale(${k})`;
  box.classList.toggle('near',k>1.01);q('#lensLess').disabled=k<=1.01;q('#lensMore').disabled=k>=limit()-.01
 }
 // Keeps the point under the finger or the pointer where it is.
 function zoomTo(to,cx=glass.clientWidth/2,cy=glass.clientHeight/2,smooth=true){
  const next=clamp(to,1,limit()),ox=cx-glass.clientWidth/2,oy=cy-glass.clientHeight/2;
  x=ox-(ox-x)*next/k;y=oy-(oy-y)*next/k;k=next;place(smooth)
 }
 function show(n){
  at=(n+images.length)%images.length;k=1;x=y=0;
  const g=images[at],src=picture(g,'full');
  image.src=picture(g,'mid');image.alt=g.title;
  if(src!==image.src){const full=new Image();full.onload=()=>{if(image.isConnected&&images[at]===g)image.src=src};full.src=src}
  q('#lensName').textContent=g.title+(images.length>1?' · '+(at+1)+' sur '+images.length:'');
  place()
 }
 const middle=()=>{const v=[...fingers.values()];return [(v[0].x+v[1].x)/2,(v[0].y+v[1].y)/2,Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y)]};
 glass.onpointerdown=e=>{
  if(e.button)return;
  glass.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(fingers.size===1){slid=false;startX=e.clientX;startY=e.clientY}
  if(fingers.size===2){gap=middle()[2];base=k;slid=true}
 };
 glass.onpointermove=e=>{
  const p=fingers.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(fingers.size===2){const [cx,cy,d]=middle();x+=dx/2;y+=dy/2;zoomTo(base*d/gap,cx,cy,false);return}
  if(Math.hypot(p.x-startX,p.y-startY)>7)slid=true;
  if(k>1.01){x+=dx;y+=dy;place()}
 };
 const lift=e=>{
  if(!fingers.delete(e.pointerId)||fingers.size||e.type!=='pointerup')return;
  const dx=e.clientX-startX,dy=e.clientY-startY;
  if(slid){if(k<=1.01&&e.pointerType!=='mouse'&&Math.abs(dx)>54&&Math.abs(dx)>1.5*Math.abs(dy)&&images.length>1)show(at+(dx<0?1:-1));return}
  if(e.timeStamp-last<330&&Math.hypot(e.clientX-lastX,e.clientY-lastY)<34){last=0;zoomTo(k>1.01?1:Math.min(limit(),2.5),e.clientX,e.clientY)}
  else{last=e.timeStamp;lastX=e.clientX;lastY=e.clientY}
 };
 glass.onpointerup=glass.onpointercancel=lift;
 glass.addEventListener('wheel',e=>{e.preventDefault();zoomTo(k*Math.exp(-e.deltaY*(e.ctrlKey?.012:.0022)),e.clientX,e.clientY,false)},{passive:false});
 q('#lensLess').onclick=()=>zoomTo(k/1.6);q('#lensMore').onclick=()=>zoomTo(k*1.6);
 if(images.length>1){q('#lensPrev').onclick=()=>show(at-1);q('#lensNext').onclick=()=>show(at+1)}
 q('#lensClose').onclick=()=>up();
 const fitAgain=()=>place();window.addEventListener('resize',fitAgain);
 show(first);q('#lensClose').focus({preventScroll:true});
 return {
  key(e){
   const d={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(e.key==='+'||e.key==='='){e.preventDefault();zoomTo(k*1.6)}
   else if(e.key==='-'){e.preventDefault();zoomTo(k/1.6)}
   else if(d){
    e.preventDefault();
    if(k>1.01){x+=d[0]*90;y+=d[1]*90;place(true)}
    else if(d[0]&&images.length>1)show(at-d[0])
   }
  },
  close(){window.removeEventListener('resize',fitAgain);box.remove()}
 }
}
