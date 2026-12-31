const fs=require('fs'),vm=require('vm');
const w={}; const c={window:w,location:{protocol:'file:',hostname:'',search:''},document:{createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>({})})}),addEventListener(){}},console,setTimeout,matchMedia:()=>({matches:false}),performance,localStorage:{getItem(){return null}},navigator:{},addEventListener(){},URLSearchParams,Path2D:class{}};
c.window=c; vm.createContext(c);
const h=fs.readFileSync('index.html','utf8');
for(const [,f] of h.matchAll(/<script src="(js\/[^"]+)"/g)){ if(/machine|main|salle|visage|passage|pupitre|liaison/.test(f)) continue; try{vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});}catch(e){console.log('ERR',f,e.message)} }
const TP=c.TP; const en=s=>TP.anglais[s]||s;

require('./plan.js');
const out=segmentsDuPlan(TP).flatMap(s=>s.cues).flatMap(c=>c.def.sons.filter(s=>s[2]!==undefined).map(([o,,n])=>[+(c.b+o).toFixed(5),n])).sort((a,b)=>a[0]-b[0]);
const F=__dirname+'/jeu/tools/musique/appels.json'; const T=JSON.parse(fs.readFileSync(F)); T.trailer=out; fs.writeFileSync(F,JSON.stringify(T)); console.log(out.length,'appels');
for(const s of segmentsDuPlan(TP)) console.log(s.b0/4, s.jeu.id, s.cues.flatMap(q=>q.coups).map(k=>k.genre+(k.b-s.b0).toFixed(2)).join(' '));
