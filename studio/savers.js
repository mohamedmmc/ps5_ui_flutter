// The MacBook of the desk: nobody is using it, so it shows the screen savers of the site's PC, the same drawings as in
// src/systems/xp/apps/screensavers.ts (3D Pipes, Starfield, 3D Text, Mystify, a slide show of the projects).
// It wakes up on « Mes projets » when the pointer or the keyboard reaches it.
const laptop=(()=>{
 const out=screens[2],c=out.getContext('2d'),W=out.width,H=out.height;
 const own=el('canvas');own.width=W;own.height=H;
 const g=own.getContext('2d'),any=n=>Math.floor(Math.random()*n);
 const black=()=>{g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,W,H)};
 function pipes(){
  const N=14,cell=Math.min(W,H)/N,colors=['#d94a3a','#3a8fd9','#e0b43a','#3ab36a','#b25ad9','#d9d9d9','#d9823a'];
  const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],side=(W/H-1)*N/2,used=new Set();
  const proj=([x,y,z])=>{const f=900/(900+z*cell);return [W/2+(x-N/2)*cell*f,H/2+(y-N/2)*cell*f,f]};
  const joint=(p,col)=>{
   const [x,y,f]=proj(p),r=cell*.36*f,s=g.createRadialGradient(x-r/3,y-r/3,r/6,x,y,r);
   s.addColorStop(0,'#fff');s.addColorStop(.3,col);s.addColorStop(1,'#111');
   g.fillStyle=s;g.beginPath();g.arc(x,y,r,0,7);g.fill()
  };
  const part=(a,b,col)=>{
   const [x,y,f]=proj(a),[u,v,k]=proj(b),w=cell*.5*(f+k)/2;
   for(const [tint,size,off] of [['#111',w,0],[col,w*.8,0],['#ffffff8c',w*.22,w*.15]]){
    g.strokeStyle=tint;g.lineWidth=size;g.beginPath();g.moveTo(x-off,y-off);g.lineTo(u-off,v-off);g.stroke()
   }
  };
  let at,col,way,length=0,wait=0;
  const fresh=()=>{at=[any(N+2*side)-side,2+any(N-4),any(8)];col=colors[any(colors.length)];way=any(6);length=0;joint(at,col)};
  const grow=()=>{
   if(Math.random()<.25)way=any(6);
   let to,tries=0;
   const taken=([x,y,z])=>x<-side||y<0||z<0||x>N+side||y>N||z>10||used.has(x+','+y+','+z);
   while(taken(to=at.map((v,i)=>v+dirs[way][i]))&&tries++<8)way=any(6);
   if(tries>8||length>60){fresh();return}
   part(at,to,col);if(Math.random()<.3)joint(to,col);
   used.add(to.join());at=to;length++
  };
  black();g.lineCap='butt';fresh();
  // It starts with a few pipes already there, never on an empty screen.
  for(let i=0;i<130;i++)grow();
  return dt=>{for(wait+=dt;wait>45;wait-=45)grow()}
 }
 function stars(){
  const far=()=>({x:(Math.random()-.5)*W,y:(Math.random()-.5)*H,z:Math.random()*W}),sky=Array.from({length:420},far);
  return dt=>{
   black();
   for(const s of sky){
    s.z-=dt*.36;if(s.z<=1)Object.assign(s,far(),{z:W});
    const k=260/s.z,r=Math.max(2,8-s.z/(W/7));
    g.fillStyle='rgba(255,255,255,'+Math.min(1,1.4-s.z/W)+')';g.fillRect(W/2+s.x*k,H/2+s.y*k,r,r)
   }
  }
 }
 function words(){
  let t=0;const text='MMC';
  return dt=>{
   t+=dt*.001;black();
   const turn=Math.sin(t*.9)*.95,x=W/2+Math.sin(t*.53)*W*.13,y=H/2+Math.sin(t*.71)*H*.14;
   g.save();g.translate(x,y);g.transform(Math.cos(turn),.1*Math.sin(turn),0,1,0,0);
   g.font='900 300px Outfit, sans-serif';g.textAlign='center';g.textBaseline='middle';
   const deep=Math.sin(turn)*2.6/Math.cos(turn);
   for(let k=16;k>0;k--){g.fillStyle='hsl(222,'+(34+k)+'%,'+(36-k*1.3)+'%)';g.fillText(text,-k*deep,k*.9)}
   const shine=g.createLinearGradient(0,-120,0,120);
   [['#fff',0],['#9aa7c4',.45],['#3b4a74',.55],['#cfd8ee',1]].forEach(([col,at])=>shine.addColorStop(at,col));
   g.fillStyle=shine;g.fillText(text,0,0);g.restore()
  }
 }
 function mystify(){
  const speed=()=>(Math.random()*2+1)*(Math.random()<.5?-1:1)*.14;
  const shapes=[0,160].map(hue=>({hue,trail:[],p:Array.from({length:4},()=>({x:Math.random()*W,y:Math.random()*H,u:speed(),v:speed()}))}));
  let t=0,wait=0;
  return dt=>{
   black();t+=dt;wait+=dt;const mark=wait>45;if(mark)wait=0;
   g.lineWidth=4;g.lineJoin='round';
   for(const s of shapes){
    for(const p of s.p){
     p.x+=p.u*dt;p.y+=p.v*dt;
     if(p.x<0||p.x>W){p.u=-p.u;p.x=clamp(p.x,0,W)}if(p.y<0||p.y>H){p.v=-p.v;p.y=clamp(p.y,0,H)}
    }
    if(mark){s.trail.unshift(s.p.map(p=>[p.x,p.y]));s.trail.length=Math.min(s.trail.length,9)}
    [s.p.map(p=>[p.x,p.y]),...s.trail].forEach((q,i)=>{
     g.strokeStyle='hsla('+(t*.018+s.hue)%360+',90%,62%,'+(1-i/10)+')';
     g.beginPath();q.forEach(p=>g.lineTo(...p));g.closePath();g.stroke()
    })
   }
  }
 }
 function slides(){
  // Five captures at random each time, as « Mes images » does on the PC.
  const all=D.items.flatMap(p=>p.gallery.filter(g=>g.ar>1.2)),ready=[];
  for(let k=0;k<5;k++)loadPic(picture(all[any(all.length)],'mid')).then(a=>ready.push(a),()=>{});
  let t=0;
  return dt=>{
   black();if(!ready.length)return;
   t+=dt;
   const long=3400,u=t%long,pic=ready[Math.floor(t/long)%ready.length],f=Math.min(W*.9/pic.width,H*.9/pic.height)*(1+u*.000012);
   g.globalAlpha=clamp(Math.min(u/520,(long-u)/520));
   g.drawImage(pic,(W-pic.width*f)/2,(H-pic.height*f)/2,pic.width*f,pic.height*f);g.globalAlpha=1
  }
 }
 const savers=[pipes,slides,stars,words,mystify],stay=15000;
 let n=0,age=0,step=null,desktop=null,held=false,wake=0,idle=0;
 const compose=()=>{
  c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,W,H);
  c.globalAlpha=clamp(Math.min(age/600,(stay-age)/600));if(n===0&&age<600)c.globalAlpha=1;
  c.drawImage(own,0,0);
  if(wake>0&&desktop){c.globalAlpha=wake;c.drawImage(desktop,0,0,W,H)}
  c.globalAlpha=1
 };
 return {
  step(dt){
   step??=savers[n]();
   wake=clamp(wake+(held?dt:(idle+=dt)>1600?-dt:0)/240);
   if(wake<1){
    age+=dt;step(dt);
    if(age>=stay){n=(n+1)%savers.length;age=0;step=savers[n]();step(0)}
   }
   compose()
  },
  // Somebody reaches the keyboard: the desktop comes back, and the saver waits a moment before it returns.
  hold(on){
   held=on&&!!desktop;idle=0;
   if(!playing()){wake=held?1:0;compose();paintDriver?.screen(2);invalidate()}
  },
  async ready(){desktop=await loadPic(at(D.desktop)).catch(()=>null)}
 }
})();
