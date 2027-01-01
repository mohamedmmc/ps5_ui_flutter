// The picture on the left wall: the artwork of Elden Ring Nightreign, cut to 4:3. (logo.cjs draws Hang On, Kitty!, on the right.)
const fs=require('fs');process.chdir(__dirname);
const {createCanvas,loadImage}=require('/Users/macbook/Desktop/The-Landlord-Manager/node_modules/@napi-rs/canvas');
(async()=>{
 const c=createCanvas(1600,1200).getContext('2d'),night=await loadImage('nightreign.png'),k=1200/night.height;
 c.imageSmoothingQuality='high';c.drawImage(night,800-night.width*k*.485,0,night.width*k,1200);
 fs.writeFileSync('frame-night.jpg',c.canvas.toBuffer('image/jpeg',95))
})()
