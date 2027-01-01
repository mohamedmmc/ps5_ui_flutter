// The two pictures of the globe of Guess the Flag: the countries of Natural Earth (public domain, from the world-atlas
// package of The Landlord's website, on this Mac) laid flat, and the yellow flag of the game's icon.
const fs=require('fs'),{createCanvas}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
process.chdir(__dirname);
const W=2048,H=1024,map=JSON.parse(fs.readFileSync('/Users/macbook/Desktop/.landlord-film/website/node_modules/world-atlas/countries-110m.json'));
const {scale:[kx,ky],translate:[tx,ty]}=map.transform;
const arcs=map.arcs.map(a=>{let x=0,y=0;return a.map(([u,v])=>[(x+=u)*kx+tx,(y+=v)*ky+ty])});
const ring=r=>r.flatMap((n,k)=>{const a=n<0?arcs[~n].slice().reverse():arcs[n];return k?a.slice(1):a});
const c=createCanvas(W,H).getContext('2d');
const sea=c.createLinearGradient(0,0,0,H);['#7fdcff','#2f9cec','#136fd0','#2f9cec','#7fdcff'].forEach((col,i)=>sea.addColorStop(i/4,col));
c.fillStyle=sea;c.fillRect(0,0,W,H);
c.strokeStyle='#ffffff2e';c.lineWidth=2;
for(let i=0;i<24;i++){c.beginPath();c.moveTo(i*W/24,0);c.lineTo(i*W/24,H);c.stroke()}
for(let j=1;j<12;j++){c.beginPath();c.moveTo(0,j*H/12);c.lineTo(W,j*H/12);c.stroke()}
const greens=['#22bd66','#45cf7e','#1aa558','#74d873','#33b974','#ffc52e'];
const trace=g=>{
 c.beginPath();
 for(const poly of g.type==='Polygon'?[g.arcs]:g.arcs||[])for(const r of poly){
  let last=null;
  ring(r).forEach(([lon,lat])=>{
   // A ring that crosses the date line goes on past the edge; it is drawn again on the other side.
   if(last!==null){while(lon-last>180)lon-=360;while(lon-last<-180)lon+=360}
   const x=(lon+180)*W/360,y=(90-lat)*H/180;last===null?c.moveTo(x,y):c.lineTo(x,y);last=lon
  });c.closePath()
 }
};
c.lineJoin='round';
for(const pass of ['shore','land'])map.objects.countries.geometries.forEach((g,n)=>{
 for(const side of [-W,0,W]){
  c.save();c.translate(side,0);trace(g);
  if(pass==='shore'){c.strokeStyle='#c9f4ff';c.lineWidth=9;c.stroke()}
  else{c.fillStyle=g.id==='010'?'#f2fbff':greens[(n*7+Number(g.id||0))%greens.length];c.fill('evenodd');c.strokeStyle='#f4fff2';c.lineWidth=2.2;c.stroke()}
  c.restore()
 }
});
fs.writeFileSync('earth.jpg',c.canvas.toBuffer('image/jpeg',93));
const f=createCanvas(1020,660).getContext('2d'),cloth=f.createLinearGradient(0,0,1020,0);
[['#e79200',0],['#ffc21a',.2],['#ffbd12',.45],['#eb9a00',.72],['#ffc524',1]].forEach(([col,t])=>cloth.addColorStop(t,col));
f.fillStyle=cloth;f.fillRect(0,0,1020,660);
// The question mark of design/guess-the-flag-icon.svg, in the middle of the cloth.
f.translate(510,330);f.scale(2.5,2.5);f.translate(-287,-169);f.strokeStyle=f.fillStyle='#101b45';f.lineWidth=38;f.lineCap=f.lineJoin='round';
f.beginPath();f.arc(287,129,41,Math.PI,2*Math.PI+1.04);f.quadraticCurveTo(287,177,287,195);f.stroke();
f.beginPath();f.arc(287,246,21.500,0,7);f.fill();
fs.writeFileSync('question.jpg',f.canvas.toBuffer('image/jpeg',94));
