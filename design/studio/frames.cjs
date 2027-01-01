// The pictures on the wall that are not Hang On, Kitty! (logo.cjs draws that one): Workiversary and Nightreign, in 4:3.
const fs=require('fs');process.chdir(__dirname);
const {createCanvas,loadImage}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
const keep=(c,name)=>fs.writeFileSync(name,c.canvas.toBuffer('image/jpeg',95)),sheet=()=>createCanvas(1600,1200).getContext('2d');
(async()=>{
 // Workiversary: the briefcase and the balloon of its icon, then its own logo.
 let c=sheet();c.fillStyle='#000';c.fillRect(0,0,1600,1200);
 const badge=await loadImage('../../src/assets/projects/workiversary/icon.webp');
 c.imageSmoothingQuality='high';c.drawImage(badge,365,20,870,870);
 // More confetti, so the party fills the frame.
 const bits=[[150,180,24],[270,420,-31],[120,660,12],[330,800,40],[1330,140,-22],[1470,400,33],[1290,560,-12],[1440,760,18],[230,70,-14],[1180,90,40],[1540,620,-38],[70,420,52]];
 bits.forEach(([x,y,a],i)=>{c.save();c.translate(x,y);c.rotate(a*Math.PI/180);c.fillStyle=['#ffbf4d','#ff4b50','#f4efe6'][i%3];c.beginPath();c.roundRect(-30,-12,60,24,6);c.fill();c.restore()});
 const logo=await loadImage(process.env.HOME+'/Desktop/workiversary/apps/web/public/brand/logo-negative.svg'),w=1390,h=w*logo.height/logo.width;
 c.drawImage(logo,(1600-w)/2,985-h/2,w,h);
 keep(c,'frame-work.jpg');
 c=sheet();
 const night=await loadImage('nightreign.png'),k=1200/night.height;
 c.imageSmoothingQuality='high';c.drawImage(night,800-night.width*k*.485,0,night.width*k,1200);
 keep(c,'frame-night.jpg')
})()
