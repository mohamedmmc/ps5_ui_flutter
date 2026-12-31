// the real menu, frame by frame on a virtual clock: menu.cjs <frames>
const {chromium}=require('/Users/macbook/Desktop/workiversary/node_modules/playwright');const fs=require('fs');
const N=+process.argv[2]; const O=__dirname+'/jeu/menu'; fs.mkdirSync(O,{recursive:true});
const V=fs.readFileSync('/Users/macbook/Desktop/a envoyer/ps5_ui_flutter/scripts/capture/vclock.js','utf8').replace('__EPOCH__',String(Date.UTC(2026,11,30,18)));
(async()=>{const b=await chromium.launch({headless:true});const x=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1.5});const p=await x.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(V);await p.goto('http://127.0.0.1:4711/');const c=await x.newCDPSession(p);
const tick=async(n,dt=1000/60)=>{for(let i=0;i<n;i++)await p.evaluate((d)=>window.__vtick(d),dt)};
await p.evaluate(()=>{TP.audio.charge=()=>new Promise(()=>{});TP.audio.synchro=()=>{};TP.audio.demarre=()=>(TP.audio.ctx??={currentTime:0,state:'running',createGain:()=>({gain:{},connect(){}})});TP.audio.banque=async()=>{};for(const k of Object.keys(TP.X.machine))TP.X.machine[k]=()=>{};TP.audio.musique={gain:{}};TP.audio.bruitages={gain:{}};TP.audio.precharge=()=>Promise.resolve();TP.partitions.menu.tempo=[[0,140]];});
await p.waitForTimeout(600);await tick(30);await p.evaluate(()=>document.getElementById('entrer').click());
for(let i=0;i<90;i++){await tick(1);await p.waitForTimeout(3)}
console.log(await p.evaluate(()=>document.body.dataset.ecran));
// let the speech bubble go and every can get a picture, then line the pulse up on the film's beat
for(let i=0;i<260;i++)await tick(1);
const now=await p.evaluate(()=>performance.now());const beat=60000/140;await p.evaluate((d)=>window.__vtick(d),beat-(now%beat)+beat*8-(now%beat>0?0:0));
const pts=[[430,360],[430,560],[880,560],[890,800],[1440,890],[1630,890],[960,520]];
let n=0;for(let i=0;i<N;i++){const k=i/N*(pts.length-1);const a=Math.floor(k),u=k-a,e=u*u*(3-2*u);const A=pts[a],B=pts[Math.min(pts.length-1,a+1)];await p.mouse.move(A[0]+(B[0]-A[0])*e,A[1]+(B[1]-A[1])*e);
await tick(1);const {data}=await c.send('Page.captureScreenshot',{format:'jpeg',quality:90});fs.writeFileSync(`${O}/${String(n++).padStart(4,'0')}.jpg`,Buffer.from(data,'base64'));}
fs.writeFileSync(O+'/n.txt',String(n));console.log(n);await b.close()})().catch(e=>{console.log(e);process.exit(1)});
