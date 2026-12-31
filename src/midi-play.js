// The MIDI keyboard for the whole app (Chrome/Edge): every key goes out as a 'pp-midi' event
// ({note, vel, on}), and playing while the plan's timer is stopped is counted in History as "Free play".
(function(){
 if(!navigator.requestMIDIAccess)return;
 const FREE='Free play',GAP=20000;   // a pause longer than 20 s ends a stretch of playing
 let inputs=0,last=0,pend=0;
 window.ppMidi={connected:()=>inputs>0};
 const timerOn=()=>(typeof running!=='undefined'&&running)||(typeof free!=='undefined'&&free&&free.running);
 function onMsg(e){const d=e.data;if(!d||d.length<2)return;const st=d[0]&0xf0,note=d[1],vel=d[2]||0;
  const on=st===0x90&&vel>0,off=st===0x80||(st===0x90&&vel===0);if(!on&&!off)return;
  try{window.dispatchEvent(new CustomEvent('pp-midi',{detail:{note,vel,on}}))}catch(err){}
  if(!on)return;
  const t=Date.now();
  if(timerOn()){last=0;return}   // the timer already counts this time
  if(last&&t-last<=GAP)pend+=(t-last)/1000;
  last=t}
 // the time goes to History every few seconds (and when the page is hidden)
 const flush=()=>{if(pend>=1&&window.ppHistoryAdd){const s=Math.floor(pend);pend-=s;window.ppHistoryAdd(FREE,s)}};
 setInterval(flush,5000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});addEventListener('pagehide',flush);
 const bound=new WeakSet();
 function bind(a){let n=0;for(const inp of a.inputs.values()){if(inp.state&&inp.state!=='connected')continue;n++;if(!bound.has(inp)){bound.add(inp);inp.addEventListener('midimessage',onMsg)}}
  const was=inputs;inputs=n;if(was!==n)try{window.dispatchEvent(new CustomEvent('pp-midi-state',{detail:{connected:n>0}}))}catch(e){}}
 let asked=false;
 const ask=()=>{if(asked)return;asked=true;navigator.requestMIDIAccess({sysex:false}).then(a=>{bind(a);a.onstatechange=()=>bind(a)}).catch(()=>{asked=false})};
 ask();setTimeout(ask,1500);addEventListener('pointerdown',ask);
})();
