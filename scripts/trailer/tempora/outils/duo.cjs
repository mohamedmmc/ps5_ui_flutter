// a real two-player room on a local server: two browsers, one room, one game
const {chromium}=require('/Users/macbook/Desktop/workiversary/node_modules/playwright');const {spawn}=require('child_process');
(async()=>{const s=spawn('node',['serveur.js'],{cwd:__dirname+'/jeu',env:{...process.env,PORT:'4720',HOST:'127.0.0.1',TEMPORA_DONNEES:__dirname+'/donnees'},stdio:'ignore'});await new Promise(r=>setTimeout(r,1200));
const b=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const P=[];for(const n of ['Melek','Kitty']){const x=await b.newContext({viewport:{width:1920,height:1080}});const p=await x.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message));P.push(p)}
const [a,c]=P;const U='http://127.0.0.1:4720/?auto=14';
await a.goto(U);await a.waitForTimeout(500);await a.click('#entrer');await a.waitForSelector('#machine',{state:'visible'});await a.waitForTimeout(700);await a.click('#duo-ouvre');await a.fill('#s-nom','Melek');await a.click('#s-cree');await a.waitForFunction(()=>/^[A-Z]{4}$/.test(document.getElementById('s-grand').textContent.trim()),null,{timeout:8000});
const code=(await a.textContent('#s-grand')).trim();console.log('salle',code);
await c.goto(U+'&salle='+code);await c.waitForTimeout(500);await c.click('#entrer');await c.waitForSelector('#s-nom',{state:'visible',timeout:8000});await c.fill('#s-nom','Kitty');await c.click('#s-rejoint');await c.waitForTimeout(1500);
await a.screenshot({path:'stills/salle.png'});
for(const p of P){const f=await p.$('#s-ferme');if(f&&await f.isVisible())await f.click()}await a.waitForTimeout(400);
const contre=await a.$('#duo-barre [data-mode=contre]');if(contre)await contre.click();await a.waitForTimeout(300);
const d=await c.$('#d-accord');if(d&&await d.isVisible())await d.click();await a.waitForTimeout(400);
await a.click('#jouer');await a.waitForTimeout(400);await c.evaluate(()=>{const e=document.querySelector('.bande[data-id=tampon]');if(e&&e.getAttribute('aria-checked')!=='true')e.click()});await c.waitForTimeout(300);await c.click('#jouer');
for(let i=0;i<9;i++){await a.waitForTimeout(3000);await a.screenshot({path:`stills/duo${i}.jpg`,type:'jpeg',quality:92})}
console.log(await a.evaluate(()=>document.body.dataset.ecran))}finally{await b.close();s.kill()}})().catch(e=>{console.log(e.message);process.exit(1)});
