// Chord Dice progress: times each round (from the first roll to the last chord) and keeps the rounds with every key chosen (48 chords),
// shown in History. With a MIDI keyboard connected (Chrome), playing the chord on the screen moves on to the next one.
(function(){
 const $=id=>document.getElementById(id);
 const FULLN=48;   // every key, each chord once (natural minor)
 const KEY='pp-dice-rounds',MAXMS=60*60*1000,MINMS=20*1000;   // longer than an hour or shorter than 20 s isn't a real round
 const load=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(r=>r&&r.at&&r.ms>0&&r.n===FULLN):[]}catch(e){return []}};
 const all=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};   // older rounds included
 const store=a=>{try{localStorage.setItem(KEY,JSON.stringify(a.slice(-500)))}catch(e){}};
 const mmss=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 if(!$('drawChord')||typeof chordDeck==='undefined')return;

 // ---------- timing a round ----------
 let roundStart=0,lastWaiting=false,inputs=0,shownAt=0;
 const count=()=>typeof chordDrawn!=='undefined'?chordDrawn.length:0;
 const btn=$('drawChord');
 // the first roll of a round starts the clock
 btn.addEventListener('click',e=>{
  if(lastWaiting){e.stopImmediatePropagation();finishRound();return}   // after the last chord: "tap when done"
  if(count()===0&&!roundStart)roundStart=Date.now();
 },true);
 function finishRound(){
  if(!roundStart||!lastWaiting)return;
  const ms=Date.now()-roundStart,at=roundStart;roundStart=0;lastWaiting=false;
  btn.disabled=true;btn.setAttribute('aria-label','Round complete');
  const full=!!(window.ppDiceAllKeys&&window.ppDiceAllKeys())&&diceDeckSize===FULLN;   // only rounds with every key go on the chart
  const ok=full&&ms>=MINMS&&ms<=MAXMS;let best=null;
  if(ok){const a=load();best=a.length?Math.min(...a.map(r=>r.ms)):null;store([...all(),{at,ms,midi:inputs>0,n:FULLN}]);drawHistory();try{window.ppSyncNow&&window.ppSyncNow()}catch(e){}}
  $('diceEyebrow').textContent='ROUND COMPLETE';
  // the round's time takes the chord's place, big
  if(ok){$('diceChord').textContent=mmss(ms);$('dicePrompt').textContent=best==null?'First timed round':ms<best?'New best!':'Best '+mmss(best)}
  else if(!full){$('diceChord').textContent=mmss(ms);$('dicePrompt').textContent='Not every key · not on the chart'}else $('dicePrompt').textContent='Not timed';
  const rv=$('revealChord');if(rv){rv.hidden=true;rv.disabled=true}
  // the plan's Chord Dice exercise is done too, as if ✓ had been pressed (the timer stops and the next exercise comes up)
  try{if(typeof plan!=='undefined'&&typeof exerciseTool==='function'&&exerciseTool(plan[index])==='dice'&&!completedExercises.has(index)){
   const name=plan[index].name;$('finishEarly').click();$('dicePrompt').textContent+=' · '+name+' done';
   const t=document.createElement('div');t.className='dice-done';t.textContent='✓ '+name+' marked done in the plan';$('diceMidi').after(t);setTimeout(()=>t.remove(),6000)}}catch(e){}
 }
 // follow the count: a new round, a new chord on screen, the last chord
 new MutationObserver(()=>{
  const n=count();shownAt=performance.now();held.forEach((t,k)=>held.set(k,-1));   // keys already down don't count for the new chord
  if(n===0){roundStart=0;lastWaiting=false;return}
  if(n===1&&!roundStart)roundStart=Date.now()-750;
  if(n===diceDeckSize&&chordDeck.length===0&&roundStart){
   lastWaiting=true;
   // with the piano the last chord ends the round by itself; without it, a tap does
   setTimeout(()=>{if(!lastWaiting)return;btn.disabled=false;btn.setAttribute('aria-label','Finish the round');$('diceEyebrow').textContent=inputs>0?'PLAY IT TO FINISH':'TAP WHEN DONE'},0);
  }
 }).observe($('diceCount'),{childList:true,characterData:true,subtree:true});

 // ---------- the round's clock, beside the count ----------
 {const row=$('diceRemaining');const clk=document.createElement('span');clk.id='diceClock';clk.className='dice-clock';if(row)row.after(clk);
  setInterval(()=>{const full=!!(window.ppDiceAllKeys&&window.ppDiceAllKeys())&&diceDeckSize===FULLN,a=full?load():[],best=a.length?Math.min(...a.map(r=>r.ms)):null;
   const running=roundStart&&(lastWaiting||count()<diceDeckSize||chordDeck.length>0);
   clk.textContent=running?mmss(Date.now()-roundStart)+(best?' · best '+mmss(best):''):(best?'Best '+mmss(best):'');
   clk.classList.toggle('on',!!running)},500)}
 // ---------- MIDI: play the chord to move on ----------
 const held=new Map();   // note number -> when it was pressed (-1: pressed before this chord appeared)
 const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const pc=name=>{let v=PC[name[0]];for(const ch of name.slice(1))v+=ch==='#'||ch==='♯'?1:ch==='b'||ch==='♭'?-1:ch==='x'||ch==='𝄪'?2:ch==='𝄫'?-2:0;return ((v%12)+12)%12};
 const diceOpen=()=>{const sh=document.querySelector('.alt-shell');return !sh||(sh.dataset.view==='tools'&&sh.dataset.tool==='dice')};
 let hitT=null;
 function matches(){
  if(!currentChord||diceRolling||!diceOpen()||currentChord.midi===false)return false;   // "chord → degree": nothing to play
  const tones=currentChord.notes.split(/\s+/).map(pc);   // root, 3rd, 5th, 7th
  const play=new Set();for(const [n,t] of held)if(t>=shownAt)play.add(n%12);
  if(!play.size)return false;
  for(const p of play)if(!tones.includes(p))return false;   // a wrong note: not yet
  return [tones[0],tones[1],tones[3]].every(p=>play.has(p));   // root, 3rd and 7th; the 5th may be left out
 }
 function check(){clearTimeout(hitT);if(!matches())return;
  hitT=setTimeout(()=>{if(!matches())return;   // both hands have landed
   btn.classList.remove('dice-hit');void btn.offsetWidth;btn.classList.add('dice-hit');
   if(chordDeck.length===0){finishRound();return}
   drawChord();clearTimeout(diceRollTimer);diceRollTimer=setTimeout(finishChordRoll,220);   // a quick roll when playing
  },90)}
 function onMsg(e){const d=e.data;if(!d||d.length<2)return;const st=d[0]&0xf0,n=d[1],v=d[2]||0;
  if(st===0x90&&v>0){held.set(n,performance.now());check()}
  else if(st===0x80||(st===0x90&&v===0)){held.delete(n)}}
 const bound=new WeakSet();
 function bind(access){let live=0;for(const inp of access.inputs.values()){if(inp.state&&inp.state!=='connected')continue;live++;if(!bound.has(inp)){bound.add(inp);inp.addEventListener('midimessage',onMsg)}}
  inputs=live;const m=$('diceMidi');if(m)m.hidden=!live}
 let asked=false;
 const ask=()=>{if(asked||!navigator.requestMIDIAccess)return;asked=true;navigator.requestMIDIAccess({sysex:false}).then(a=>{bind(a);a.onstatechange=()=>bind(a)}).catch(()=>{asked=false})};
 {const tag=document.createElement('div');tag.id='diceMidi';tag.className='dice-midi';tag.hidden=true;tag.textContent='Piano connected: play the chord (root, 3rd and 7th; the 5th is optional) and the next one comes by itself.';
  const desc=document.querySelector('#chordDice .tool-desc');if(desc)desc.after(tag)}
 ask();setTimeout(ask,1500);addEventListener('pointerdown',ask);

 // ---------- History: the rounds ----------
 let card=null;
 function drawHistory(){
  const grid=document.querySelector('.alt-history .alt-hgrid');if(!grid)return;
  if(!card){card=document.createElement('div');card.className='alt-hcard alt-dice';grid.after(card)}
  const a=load().sort((x,y)=>x.at-y.at);
  if(!a.length){card.innerHTML='<h3>Chord Dice rounds</h3><p class="alt-sync-p">No rounds yet. Finish a round with every key chosen in Chord Dice (48 chords) and its time shows here, so you can see it come down.</p>';return}
  const last=a[a.length-1],best=Math.min(...a.map(r=>r.ms)),recent=a.slice(-5),avg=recent.reduce((s,r)=>s+r.ms,0)/recent.length;
  const pts=a.slice(-30),W=600,H=170,P={l:62,r:12,t:14,b:30};
  const lo=Math.min(...pts.map(r=>r.ms)),hi=Math.max(...pts.map(r=>r.ms)),span=Math.max(hi-lo,30000),y0=lo-span*.1,y1=hi+span*.1;
  const X=i=>P.l+(pts.length<2?(W-P.l-P.r)/2:i*(W-P.l-P.r)/(pts.length-1)),Y=ms=>P.t+(y1-ms)/(y1-y0)*(H-P.t-P.b);   // faster rounds sit lower
  const d=pts.map((r,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(r.ms).toFixed(1)).join(' ');
  const day=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
  const svg='<svg class="alt-dice-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Round times, last '+pts.length+' rounds">'+
   [hi,lo].map(v=>'<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" class="g"/><text x="'+(P.l-6)+'" y="'+(Y(v)+4).toFixed(1)+'" text-anchor="end">'+mmss(v)+'</text>').join('')+
   '<path d="'+d+'" class="l"/>'+pts.map((r,i)=>'<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(r.ms).toFixed(1)+'" r="4" class="'+(r.midi?'m':'t')+(r.ms===best?' b':'')+'"><title>'+day(r.at)+' · '+mmss(r.ms)+(r.midi?' · with the piano':'')+'</title></circle>').join('')+
   '<text x="'+P.l+'" y="'+(H-6)+'">'+day(pts[0].at)+'</text><text x="'+(W-P.r)+'" y="'+(H-6)+'" text-anchor="end">'+day(last.at)+'</text></svg>';
  card.innerHTML='<h3>Chord Dice rounds</h3><div class="alt-dice-stats"><div><span>Last round</span><b>'+mmss(last.ms)+'</b></div><div><span>Best</span><b>'+mmss(best)+'</b></div><div><span>Average of last '+recent.length+'</span><b>'+mmss(avg)+'</b></div><div><span>Rounds</span><b>'+a.length+'</b></div></div>'+svg+
   '<p class="alt-sync-p">Time from the first roll to the 48th chord, with every key; lower is better. <span class="alt-dice-key"><i class="m"></i>with the piano</span> <span class="alt-dice-key"><i class="t"></i>tapping</span></p>';
 }
 window.ppDiceAfterSync=drawHistory;
 (function wait(n){if(document.querySelector('.alt-history .alt-hgrid'))drawHistory();else if(n<100)setTimeout(()=>wait(n+1),100)})(0);
})();
