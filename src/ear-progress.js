// Ear Training progress: right answers and percentage today, the run of right answers (and the record),
// each interval's accuracy over the last 30 days, and the direction for "Sing it".
// "Sing it" is marked after revealing (Got it / Missed), or checked by itself when the note is played on a MIDI piano.
(function(){
 const panel=document.getElementById('earTraining');if(!panel||typeof INTERVALS==='undefined')return;
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const SK='pp-ear-streak';
 let st={sing:{cur:0,best:0},name:{cur:0,best:0}};
 try{const s=JSON.parse(localStorage.getItem(SK)||'null');if(s&&s.sing&&s.name)st=s}catch(e){}
 const saveSt=()=>{try{localStorage.setItem(SK,JSON.stringify(st))}catch(e){}};
 const session={sing:{r:0,t:0},name:{r:0,t:0}};
 const mode=()=>panel.classList.contains('ear-naming')?'name':'sing';
 const pct=(r,t)=>t?Math.round(100*r/t):0;

 // ---------- recording ----------
 window.ppEarRecord=(m,iv,ok)=>{
  const S=session[m];S.t++;if(ok)S.r++;
  const k=st[m];k.cur=ok?k.cur+1:0;k.best=Math.max(k.best,k.cur);saveSt();
  if(window.ppHistoryEar)window.ppHistoryEar(m,iv,ok);
  if(m==='sing')$('earScore').textContent=S.r+' / '+S.t;
  draw()};

 // ---------- Sing it: mark the answer ----------
 let graded=false;
 const grade=document.createElement('div');grade.className='ear-grade';grade.hidden=true;
 grade.innerHTML='<span>Did you get it?</span><button type="button" data-g="1">✓ Got it</button><button type="button" data-g="0">✗ Missed</button>';
 $('earChallenge').after(grade);
 const markSing=ok=>{if(graded||!earQuestion)return;graded=true;grade.hidden=true;window.ppEarRecord('sing',earQuestion.interval,ok)};
 grade.addEventListener('click',e=>{const b=e.target.closest('button');if(b)markSing(b.dataset.g==='1')});
 window.ppEarQuestion=()=>{graded=false;grade.hidden=true;const S=session.sing;$('earScore').textContent=S.t?S.r+' / '+S.t:'0 / 0'};
 // after revealing, ask (unless the piano already answered)
 new MutationObserver(()=>{grade.hidden=!(typeof earPhase!=='undefined'&&earPhase==='revealed'&&earQuestion&&!graded)}).observe($('earHint'),{childList:true,characterData:true,subtree:true});
 // with a MIDI piano: the first key played (other than the starting note) is the answer, in any octave
 addEventListener('pp-midi',e=>{const d=e.detail;if(!d||!d.on||mode()!=='sing'||!panel.offsetParent)return;
  if(typeof earPhase==='undefined'||earPhase!=='question'||!earQuestion||graded)return;
  if(d.note===earQuestion.root)return;   // checking the starting note
  const ok=((d.note-earQuestion.target)%12+12)%12===0;
  markSing(ok);
  revealEarAnswer();
  $('earFeedback').textContent=ok?'Right — '+noteName(earQuestion.target)+'.':'You played '+noteName(d.note)+'; it was '+noteName(earQuestion.target)+'.'});

 // ---------- the panel under the exercise ----------
 const box=document.createElement('div');box.className='ear-stats';
 box.innerHTML='<div class="ear-dir"><span class="ear-dir-lab">Direction</span><div class="ear-seg" role="radiogroup" aria-label="Direction"><button type="button" data-sd="up" role="radio">Up</button><button type="button" data-sd="down" role="radio">Down</button><button type="button" data-sd="both" role="radio">Both</button></div></div>'+
  '<p class="ear-sum" aria-live="polite"></p>';   // each interval's accuracy is in History
 panel.append(box);
 const drawDir=()=>{for(const b of box.querySelectorAll('[data-sd]')){const on=b.dataset.sd===earSingDir;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}};
 box.addEventListener('click',e=>{const b=e.target.closest('[data-sd]');if(!b)return;earSingDir=b.dataset.sd;try{localStorage.setItem('pp-ear-sing-dir',earSingDir)}catch(err){}drawDir()});
 function draw(){
  const m=mode(),days=window.ppHistoryDays?window.ppHistoryDays():{},tk=window.ppHistoryToday?window.ppHistoryToday():'';
  const T=(days[tk]&&days[tk].ear&&days[tk].ear[m])||{r:0,t:0},k=st[m];
  const sum=box.querySelector('.ear-sum');
  if(!T.t)sum.innerHTML='<b>Today</b> no answers yet'+(m==='sing'?' <span class="ear-muted">· after revealing, mark it; with the piano connected, play the note and it’s checked for you</span>':'')+(k.best?' <span class="ear-muted">· best run '+k.best+'</span>':'');
  else sum.innerHTML='<b>Today</b> '+T.r+' of '+T.t+' right · <b>'+pct(T.r,T.t)+'%</b><span class="ear-sep">·</span>'+k.cur+' in a row <span class="ear-muted">(best '+k.best+')</span>';
  drawDir()}
 window.ppEarDraw=draw;
 // redraw when the mode changes, and once History has loaded
 new MutationObserver(draw).observe(panel,{attributes:true,attributeFilter:['class']});
 (function wait(n){if(window.ppHistoryDays){draw();window.ppEarQuestion()}else if(n<100)setTimeout(()=>wait(n+1),100)})(0);
})();
