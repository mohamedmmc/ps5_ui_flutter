const fs=require('fs');process.chdir(__dirname);
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
const home='/Users/macbook/Desktop/oiiai/';
const source=fs.readFileSync(home+'src/ui/logo.ts','utf8');
const code=require('node:module').stripTypeScriptTypes(source).replaceAll('export ','');
GlobalFonts.registerFromPath(home+'public/fonts/bangers.woff2','Bangers');
const drawLogo=Function('Path2D','document',code+'\nreturn drawLogo')(Path2D,{createElement:()=>createCanvas(5,5)});
const mark=drawLogo(1480,true);
fs.writeFileSync('hangon.png',mark.toBuffer('image/png'));
const out=createCanvas(1600,1200),ctx=out.getContext('2d');
const sky=ctx.createRadialGradient(800,590,70,800,540,1020);
['#fff1a0','#ffb12b','#ff6752'].forEach((col,i)=>sky.addColorStop(i*.5,col));
ctx.fillStyle=sky;ctx.fillRect(0,0,1600,1200);
ctx.fillStyle='#fff89258';
for(let i=0;i<24;i++){ctx.beginPath();ctx.moveTo(800,600);ctx.arc(800,600,1120,i*Math.PI/12,(i+.46)*Math.PI/12);ctx.fill()}
for(let i=0;i<85;i++)for(let j=0;j<62;j++){
 const x=(i+j%2*.5)*20,y=j*20;const r=(Math.hypot((x-800)*.92,y-590)-610)/68;
 if(r>0){ctx.fillStyle='#ce3c3d42';ctx.beginPath();ctx.arc(x,y,Math.min(r,9),0,7);ctx.fill()}}
ctx.shadowColor='#93233792';ctx.shadowBlur=32;ctx.shadowOffsetY=22;ctx.drawImage(mark,110,52,1380,1380*mark.height/mark.width);
fs.writeFileSync('frame-kitty.jpg',out.toBuffer('image/jpeg',95));
