// clip.cjs <stage> <seconds> <out> : a real game of the real page (title card, count, verdicts, streak), stepped at 60 fps; « resultat » plays it to the end and keeps the result screen
const {chromium,devices}=require('/Users/macbook/Desktop/workiversary/node_modules/playwright');const fs=require('fs');const {spawn}=require('child_process');
const [,,id,sec,out,mode='film']=process.argv;
const V=fs.readFileSync('/Users/macbook/Desktop/a envoyer/ps5_ui_flutter/scripts/capture/vclock.js','utf8').replace('__EPOCH__',String(Date.UTC(2026,11,30,18)));
(async()=>{const b=await chromium.launch({headless:true});const tel=mode==='telephone';
const x=await b.newContext(tel?{viewport:{width:390,height:844},deviceScaleFactor:2.5,hasTouch:true,isMobile:true}:{viewport:{width:mode==='film'?1600:1920,height:mode==='film'?900:1080},deviceScaleFactor:1});const p=await x.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(V);await p.goto('http://127.0.0.1:4711/?auto=26');
await p.evaluate(()=>{const nul=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:nul,apply:()=>nul,set:()=>true});const A=TP.audio;
A.ctx={get currentTime(){return performance.now()/1000},state:'running',outputLatency:0,baseLatency:0,suspend(){},resume(){return Promise.resolve()}};A.ctx=new Proxy(A.ctx,{get:(t,k)=>k in t?t[k]:nul});
A.demarre=()=>A.ctx;A.sortie=A.bruitages=A.musique=nul;A.charge=async()=>({buf:null,zero:0});A.banque=async()=>{};A.creuse=()=>{};A.precharge=async()=>{};A.joue=()=>({g:nul,stop(){}});A.assure=()=>false;
for(const o of [TP.X,TP.X.machine])for(const k of Object.keys(o))if(typeof o[k]==='function'&&!['hz','degre','banque'].includes(k))o[k]=()=>{};
for(const J of Object.values(TP.jeux)){J.surCoup=()=>{};J.surLache=()=>{};if(J.surRate)J.surRate=()=>{};if(J.surVide)J.surVide=()=>{}} });
await p.waitForTimeout(500);await p.evaluate(()=>{for(let i=0;i<30;i++)__vtick(1000/60)});
await p.evaluate((id)=>{TP.essai.lance(id,'jeu')},id);await p.waitForTimeout(50);
if(mode==='film'){
 const info=await p.evaluate(()=>{const p=TP.essai.partie;return {t0:p.t0,maintenant:performance.now()/1000}});
 fs.writeFileSync(out.replace('.mp4','.txt'),String(info.maintenant-info.t0));
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','-','-vf','scale=out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','14',out],{stdio:['pipe','inherit','inherit']});
 const N=Math.round(+sec*60);for(let i=0;i<N;i+=6){const L=await p.evaluate(async(m)=>{const f=document.getElementById('toile');const o=[];for(let j=0;j<m;j++){__vtick(1000/60);const bl=await new Promise(r=>f.toBlob(r,'image/jpeg',.95));const u=new Uint8Array(await bl.arrayBuffer());let s='';for(let q=0;q<u.length;q+=32768)s+=String.fromCharCode.apply(null,u.subarray(q,q+32768));o.push(btoa(s))}return o},Math.min(6,N-i));for(const y of L)if(!ff.stdin.write(Buffer.from(y,'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));
}else{ const N=Math.round(+sec*60);for(let i=0;i<N;i+=60){await p.evaluate((n)=>{for(let j=0;j<n;j++)__vtick(1000/60)},Math.min(60,N-i));await p.waitForTimeout(4);} await p.screenshot({path:out,type:'png'});console.log(await p.evaluate(()=>document.body.dataset.ecran+' '+document.getElementById('r-note').textContent)); }
console.log('ok',out);await b.close()})().catch(e=>{console.log(e);process.exit(1)});
