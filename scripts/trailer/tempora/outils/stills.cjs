const {chromium}=require('/Users/macbook/Desktop/workiversary/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({headless:true});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.addInitScript(()=>{window.SANS_MENU=1});await p.goto('http://127.0.0.1:4711/film.html');await p.evaluate(()=>window.pret);
const T={stamp:7.62,granny:12.42,toilets:17.35,kaiju:42.72,meeting:49.62,sumo:55.9,llama:35.82,ghost:46.72,henhouse:25.98,fifty:52.55,dino:28.22,goats:31.9,avocado:54.3,title:61.95,tempora:59.35,cow:33.62};
for(const [n,t] of Object.entries(T)){const u=await p.evaluate(([t,n])=>{for(const s of P.segs)if(s.o.gros)s.o.gros=0;for(let i=20;i>=0;i--)image(t-i/60);return document.getElementById('film').toDataURL('image/png')},[t,n]);fs.writeFileSync(`stills/${n}.png`,Buffer.from(u.split(',')[1],'base64'))}
await b.close()})().catch(e=>{console.log(e);process.exit(1)});
