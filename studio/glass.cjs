const fs=require('fs'),{createCanvas,loadImage,GlobalFonts}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
process.chdir(__dirname);const root='../';
const D=JSON.parse(fs.readFileSync('dist/assets.json'));
GlobalFonts.registerFromPath(root+'node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2','Outfit');
GlobalFonts.registerFromPath('/Users/macbook/Desktop/oiiai/public/fonts/bangers.woff2','Bangers');
const screen=(w=1440,h=810)=>createCanvas(w,h).getContext('2d');
function fade(c,x,y,r,s,...cols){
 const g=c.createLinearGradient(x,y,r,s);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height)
}
function text(c,t,x,y,sz,col='#fff',weight=0,face='Outfit',kern=-1){
 c.font=sz+'px '+face; c.letterSpacing=kern+'px';c.lineWidth=weight;c.lineJoin='round';c.fillStyle=c.strokeStyle=col;if(weight)c.strokeText(t,x,y);c.fillText(t,x,y)
}
function rect(c,x,y,w,h,r,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function act(c,y,title='Découvrir',w=354,color='#ffcf75'){
 rect(c,77,y,w,103,53,color);
 text(c,title,117,y+68,46,'#170f1a',2);c.lineWidth=6;c.beginPath();c.moveTo(w+2,y+67);c.lineTo(w+32,y+37);c.lineTo(w+4,y+37);c.moveTo(w+32,y+37);c.lineTo(w+32,y+65);c.stroke()
}
function save(c,i){fs.writeFileSync('glass'+i+'.jpg',c.canvas.toBuffer('image/jpeg',98))}
(async()=>{
 let c=screen(),under=c;
 let city=await loadImage(root+'src/assets/projects/hang-on-kitty/gargoyle.webp');
 c.drawImage(city,-182,-204,2190,1232);
 // The title on its own: the video of the thread can turn behind it.
 c=screen();
 fade(c,0,440,888,447,'#1b101ce8','#2b141db5','#29172100');
 fade(c,0,460,0,834,'#27122400','#25132683');
 text(c,'JEU D’ACTION 3D',83,140,37,'#ffce76',2,'Outfit',5);
 c.save();c.translate(69,423);c.rotate(-.079);
 text(c,'OIIAI',10,13,296,'#9a122b',15,'Bangers',6);
 text(c,'OIIAI',0,0,296,'#fff5d6',4,'Bangers',6);c.restore();
 text(c,'Hang On, Kitty!',84,522,65,'#fff3e0',2);act(c,601);
 fs.writeFileSync('glass0-title.png',c.canvas.toBuffer('image/png'));under.drawImage(c.canvas,0,0);save(under,0);
 c=screen();
 const portrait=await loadImage(root+'src/assets/me/melek.jpg');
 const w=807;
 c.drawImage(portrait,715,0,w,w*portrait.height/portrait.width);
 fade(c,510,250,1144,365,'#131124','#231629e8','#43253900');
 fade(c,505,500,505,810,'#04051b00','#100818a6');
 c.strokeStyle='#ffd8ae';c.lineWidth=5;c.beginPath();c.arc(114,130,34,0,6.28);c.stroke();c.beginPath();c.arc(114,130,22,-1.57,3.16);c.stroke();rect(c,83,98,16,16,8,'#ffd59f');
 text(c,'MMC',175,147,48,'#ffe9ce',2,'Outfit',6);
 text(c,'Mohamed Melek',76,324,116,'#fff8f7',7,'Outfit',-4);
 text(c,'Chtourou',76,453,140,'#fff8f7',8,'Outfit',-5);
 rect(c,632,428,26,26,14,'#ffac77');
 text(c,'Développeur full-stack & game dev',81,552,49,'#ffeadd',1.3);
 act(c,611,'À propos',321,'#ffddbc');save(c,1);
 c=screen(1120,698);let sky=await loadImage('gold.jpg');c.drawImage(sky,-55,0,1347,698);fade(c,220,0,861,773,'#250c58d5','#17032970','#090825bb');
 rect(c,0,0,1120,61,0,'#170c31af');text(c,'MMC    /    Studio',36,41,30,'#fff7ff',1);text(c,'MacBook Pro',900,41,30);
 c.textAlign='center';text(c,'Mes projets',560,231,102,'#fffbfc',6,'Outfit',-4);
 for(const [j,id] of [24,22,27,0,13,18,26,14,15,28].entries()){
  const img=await loadImage(Buffer.from(D.items[id].icon.split(',')[1],'base64')),x=153+170*(j%5),y=306+Math.floor(j/5)*160;
  c.save();c.beginPath();c.roundRect(x,y,129,129,31);c.clip();c.drawImage(img,x,y,129,129);c.restore()
 }
 rect(c,517,638,58,9,5,'#fff');rect(c,588,638,14,9,5,'#ffffff80');save(c,2);
})()
