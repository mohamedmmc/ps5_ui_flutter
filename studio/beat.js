// TEMPORA! in four beats: watch four lights, then answer on the same beat. The lights are enough, the sound is a choice.
function beatTry(host){
 const beat=600,names=['Un','Deux','Trois','Quatre'];
 host.innerHTML=`<div class="beatTop"><strong>Essaie en quatre temps</strong><button type="button" id="beatSound" aria-pressed="false">${icon('mute')}<span>Son coupé</span></button></div>
  <div class="lamps" aria-hidden="true">${names.map((_,i)=>`<i style="--n:${i}"><b></b></i>`).join('')}</div>
  <p id="beatSay" role="status">Regarde les quatre lumières, puis réponds en rythme.</p>
  <button type="button" id="beatGo">Commencer</button>`;
 const go=host.querySelector('#beatGo'),say=host.querySelector('#beatSay'),lamps=[...host.querySelectorAll('.lamps i')],mute=host.querySelector('#beatSound');
 let run=0,t0=0,on=false,marks=[],sung=-1,spoken='';
 const tell=t=>{if(t!==spoken){spoken=t;say.textContent=t}};
 function note(hz,long=.12){
  if(!on||!context)return;
  const t=context.currentTime,o=context.createOscillator(),g=context.createGain();
  o.type='triangle';o.frequency.value=hz;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+long);
  o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+long+.02)
 }
 mute.onclick=async()=>{
  if(!on){try{context=context||new AudioContext();await context.resume()}catch{return}}
  on=!on;mute.setAttribute('aria-pressed',on);mute.innerHTML=icon(on?'sound':'mute')+'<span>'+(on?'Son activé':'Son coupé')+'</span>';if(on)note(660)
 };
 function end(){
  cancelAnimationFrame(run);run=0;
  const good=marks.filter(m=>m>0).length,best=marks.every(m=>m===2);
  lamps.forEach((l,i)=>{l.style.setProperty('--k',0);l.className=marks[i]===2?'perfect':marks[i]===1?'good':'miss'});
  tell(best?'4 sur 4, pile sur le temps !':good===4?'4 sur 4, bien joué !':good+' sur 4. '+(good>1?'Presque, réessaie.':'Laisse venir le cercle, puis appuie.'));
  go.textContent='Recommencer';host.classList.remove('reply');note(good===4?880:330,.3)
 }
 function tick(now){
  if(!host.isConnected){run=0;return}
  const t=(now-t0)/beat,n=Math.floor(t);
  if(n>=0&&n<8&&n!==sung){sung=n;note(n<4?[523,523,523,784][n]:262,.09)}
  const reply=t>=3.55;host.classList.toggle('reply',reply);
  if(t<0)tell('Prêt ?');else if(!reply)tell('Regarde.');else tell('À toi !');
  go.textContent=reply?'Appuie':'Regarde…';
  lamps.forEach((l,i)=>{
   if(!reply)l.className=t>=i&&t<i+.45?'lit':'';
   else{
    const d=i+4-t;
    if(marks[i]===undefined&&d<-.36)marks[i]=0;
    l.className=marks[i]===undefined?(Math.abs(d)<.16?'due':''):['miss','good','perfect'][marks[i]];
    l.style.setProperty('--k',marks[i]===undefined&&d<1?clamp(1-d,0,1).toFixed(3):0)
   }
  });
  if(t>7.5||marks.filter(m=>m!==undefined).length===4){end();return}
  run=requestAnimationFrame(tick)
 }
 function press(now){
  if(!run){marks=[];sung=-1;t0=now+500;go.textContent='Regarde…';run=requestAnimationFrame(tick);return}
  const t=(now-t0)/beat-4;
  if(t<-.4)return;
  const i=clamp(Math.round(t),0,3);
  if(marks[i]!==undefined)return;
  const gap=Math.abs(t-i)*beat;
  marks[i]=gap<75?2:gap<170?1:0;note(marks[i]?[523,587,659,784][i]:196)
 }
 go.onpointerdown=e=>{if(!e.button){go.dataset.hand='1';press(performance.now())}};
 go.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();e.stopPropagation();press(performance.now())}};
 // A click without a pointer comes from assistive technology.
 go.onclick=()=>{if(!go.dataset.hand)press(performance.now());delete go.dataset.hand}
}
