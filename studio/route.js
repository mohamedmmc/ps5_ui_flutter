// One address per view. Each level (library, sheet, media, full screen) adds an entry to the browser's history, so its
// Back button goes up one level and never leaves the studio by mistake.
const slugs=D.items.map(p=>p.slug);
const tabs={home:'',tour:'details',cinema:'medias'};
const rooms={library:'projets',about:'a-propos',contact:'contact',help:'aide',console:'ps5',worlds:'fonds-animes'};
let trail=[{v:'desk'}],shownRoute='';
const here=()=>trail.at(-1);
const addressOf=(i,tab='home')=>'#'+slugs[i]+(tabs[tab]?'/'+tabs[tab]:'');
function address(r){
 return location.pathname+location.search+(r.v==='sheet'?addressOf(r.i,r.tab):r.v==='worlds'?'#'+rooms.worlds+'/'+D.worlds[r.i].id:rooms[r.v]?'#'+rooms[r.v]:'')
}
function parse(hash){
 let name='',tab='';
 try{[name,tab]=decodeURIComponent(hash.slice(1)).split('/')}catch{}
 const i=slugs.indexOf(name);
 if(i>=0)return {v:'sheet',i,from:'desk',tab:Object.keys(tabs).find(k=>tabs[k]&&tabs[k]===tab)||'home'};
 const v=Object.keys(rooms).find(k=>rooms[k]===name);
 return v==='worlds'?{v,i:Math.max(0,D.worlds.findIndex(w=>w.id===tab))}:v?{v}:null
}
function save(way){try{history[way]({trail},'',address(here()))}catch{}}
function enter(r){trail=[...trail,r];save('pushState');render()}
function swap(r){trail=[...trail.slice(0,-1),r];save('replaceState');render()}
// Up to the nearest level of that kind, or one level up.
function up(v){
 const end=trail.length-1;
 const k=v?trail.slice(0,end).map(r=>r.v).lastIndexOf(v):end-1;
 if(k<0){swap({v:v||'desk'});return}
 trail=trail.slice(0,k+1);render();history.go(k-end)
}
window.addEventListener('popstate',e=>{
 if(e.state?.trail)trail=e.state.trail;
 else{trail=[...trail,parse(location.hash)||{v:'desk'}];save('replaceState')}
 render()
});
// A direct link opens its sheet above the desk: going back then shows the desk. The PS5 and the
// wallpapers wait for the 3D desk.
function firstRoute(){
 const old=history.state?.trail;
 if(old){trail=old;if(['console','worlds'].includes(here().v))swap({v:'desk'});return}
 const r=parse(location.hash);
 save('replaceState');
 if(r?.v==='console'||r?.v==='worlds')return ()=>{if(here().v==='desk')enter(r)};
 if(r){if(r.v==='sheet'&&r.tab!=='home')trail=[...trail,{...r,tab:'home'}],save('pushState');trail=[...trail,r];save('pushState')}
}
function render(){
 const r=here(),key=JSON.stringify(r);
 if(key===shownRoute)return;
 shownRoute=key;
 document.title=(r.v==='sheet'?D.items[r.i].n+' · ':{library:'Mes projets · ',about:'À propos · ',contact:'Contact · ',worlds:'Fonds animés · '}[r.v]||'')+'Le studio de Mohamed Melek Chtourou';
 if(r.v!=='console'&&signal&&!signal.back)leaveConsole();
 if(r.v!=='worlds')leaveWorlds();
 if(r.v==='desk'||r.v==='console'||r.v==='worlds'){
  if(panel.open)panel.close();
  if(r.v==='console')playConsole();
  if(r.v==='worlds')openWorlds(r);
  return
 }
 ({sheet,library,about,contact,help})[r.v](r)
}
