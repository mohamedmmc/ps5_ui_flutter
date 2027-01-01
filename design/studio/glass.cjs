const fs=require('fs'),{createCanvas,loadImage,GlobalFonts}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
process.chdir(__dirname);const root='../../';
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
 // The logo of the game, hung from the top of the screen by its thread, then the genre and the button, in each language.
 const logo=await loadImage('hangon.png'),w0=600;
 c.drawImage(logo,66,0,w0,w0*logo.height/logo.width);
 const dark=c.canvas;
 for(const [lang,genre,open,wide] of [['fr','JEU D’ACTION 3D','Découvrir',354],['en','3D ACTION GAME','Discover',334]]){
  c=screen();c.drawImage(dark,0,0);
  text(c,genre,83,540,37,'#ffce76',2,'Outfit',5);act(c,590,open,wide);
  fs.writeFileSync(`glass0-title-${lang}.png`,c.canvas.toBuffer('image/png'));
  const whole=screen();whole.drawImage(under.canvas,0,0);whole.drawImage(c.canvas,0,0);save(whole,`0-${lang}`);
 }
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
})()
