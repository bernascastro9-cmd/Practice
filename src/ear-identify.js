// Ear Training — "Name it": hear an interval and say which it is (for when there's no piano at hand).
// Uses the page's interval list (INTERVALS: [semitones, name, level]) and the app's piano (window.ppPiano).
(function(){
const panel=document.getElementById('earTraining');if(!panel||typeof INTERVALS==='undefined')return;
const $=id=>document.getElementById(id);
const KEY='pp-ear-name-v1';
const LIST=INTERVALS.filter(x=>x[0]>0);                 // unison left out: nothing to hear
const SHORT={1:'m2',2:'M2',3:'m3',4:'M3',5:'P4',6:'TT',7:'P5',8:'m6',9:'M6',10:'m7',11:'M7',12:'P8'};
const EASY=[3,4,5,7,12];
let cfg={on:LIST.filter(x=>EASY.includes(x[0])).map(x=>x[0]),dir:'up'};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.on))cfg={...cfg,...s}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};

// ---- the mode switch at the top of Ear Training ----
const top=panel.querySelector('.ear-top');
const sw=document.createElement('div');sw.className='ear-mode';sw.setAttribute('role','radiogroup');sw.setAttribute('aria-label','Ear Training mode');
sw.innerHTML='<button type="button" data-m="sing" role="radio">Sing it</button><button type="button" data-m="name" role="radio">Name it</button>';
top.after(sw);

// ---- the "Name it" section ----
const box=document.createElement('div');box.className='ear-name';box.hidden=true;
box.innerHTML=
 '<button type="button" class="ear-name-play" id="earNPlay"><svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M5 3.2v13.6c0 .7.8 1.1 1.4.7l10.2-6.8c.5-.3.5-1.1 0-1.4L6.4 2.5C5.8 2.1 5 2.5 5 3.2z" fill="currentColor"/></svg><span>Play an interval</span></button>'+
 '<div class="ear-name-answers" id="earNAnswers"></div>'+
 '<div class="ear-name-row ear-name-fbrow"><p class="ear-name-feedback" id="earNFeedback" aria-live="polite"></p><button type="button" class="ear-name-again" id="earNAgain" hidden>Hear it again</button></div>'+
 '<details class="ear-name-pick"><summary>Settings</summary><p class="ear-name-lab">How to hear them</p><div class="ear-seg" role="radiogroup" aria-label="Direction"><button type="button" data-d="up">Up</button><button type="button" data-d="down">Down</button><button type="button" data-d="updown">Up + Down</button><button type="button" data-d="together">Together</button><button type="button" data-d="mix">Mix</button></div><p class="ear-name-lab">Intervals</p><div class="ear-name-chips" id="earNChips"></div>'+
  '<div class="ear-name-presets"><button type="button" data-p="easy">Thirds, 4th, 5th, octave</button><button type="button" data-p="all" id="earNAll">All</button></div></details>';
panel.append(box);
// the score sits in the header, where the singing game's counter is (shown only in Name it)
{const sc=document.createElement('span');sc.className='pill ear-name-score';sc.id='earNScore';sc.textContent='0 / 0';top.append(sc)}

const S={q:null,answered:false,right:0,total:0,setRight:0,setTotal:0};
const nameOf=s=>(LIST.find(x=>x[0]===s)||[0,''])[1];
function drawChips(){$('earNChips').innerHTML=LIST.map(x=>'<label class="ear-chip"><input type="checkbox" value="'+x[0]+'"'+(cfg.on.includes(x[0])?' checked':'')+'><span>'+x[1]+'</span></label>').join('')}
// the answers: columns and size from how many there are (a row that isn't full sits in the middle)
function fitAnswers(){const el=$('earNAnswers'),n=el.querySelectorAll('button').length;if(!n)return;const wide=el.clientWidth>=520;
 const cols=n<=3?n:n===4?2:n<=6?3:n===9?3:wide?4:3;el.style.setProperty('--cols',cols);el.dataset.size=n<=4?'l':n<=6?'m':'s'}
addEventListener('resize',fitAnswers);
if(window.ResizeObserver)new ResizeObserver(()=>fitAnswers()).observe(document.getElementById('earNAnswers')||box);
function drawAnswers(){const on=LIST.filter(x=>cfg.on.includes(x[0]));const all=$('earNAll');if(all)all.textContent=cfg.on.length===LIST.length?'None':'All';
 const few=on.length<2;$('earNPlay').disabled=few;$('earNPlay').classList.toggle('is-off',few);if(few){S.q=null;$('earNAnswers').innerHTML='<p class="ear-name-few">Choose at least two intervals in Settings.</p>';return}$('earNAnswers').innerHTML=on.map(x=>'<button type="button" data-s="'+x[0]+'"><b>'+SHORT[x[0]]+'</b><span>'+x[1]+'</span></button>').join('');fitAnswers()}
function drawDir(){for(const b of box.querySelectorAll('[data-d]')){const on=b.dataset.d===cfg.dir;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}}
function score(){$('earNScore').textContent=S.right+' / '+S.total}
function play(q){if(!q||!window.ppPiano)return;const lo=q.root,hi=q.root+q.semi,d=q.dir;
 const notes=d==='together'?[{m:lo,t:0,d:1.6,v:.6},{m:hi,t:0,d:1.6,v:.6}]:d==='down'?[{m:hi,t:0,d:1,v:.6},{m:lo,t:.95,d:1.3,v:.6}]:[{m:lo,t:0,d:1,v:.6},{m:hi,t:.95,d:1.3,v:.6}];
 window.ppPiano.load().then(()=>{if(!window.ppPiano.schedule||!window.ppPiano.schedule(notes))notes.forEach(n=>setTimeout(()=>window.ppPiano.play(n.m,n.d*1000),n.t*1000))}).catch(()=>{$('earNFeedback').textContent='The piano sound could not be loaded.'})}
function newQ(){if(cfg.on.length<2)return;const pool=cfg.on,semi=pool[Math.floor(Math.random()*pool.length)];
 const dir=cfg.dir==='mix'?['up','down','together'][Math.floor(Math.random()*3)]:cfg.dir==='updown'?(Math.random()<.5?'up':'down'):cfg.dir,root=48+Math.floor(Math.random()*(84-12-48+1));
 S.q={semi,root,dir};S.answered=false;$('earNAgain').hidden=true;$('earNFeedback').textContent='';
 for(const b of $('earNAnswers').querySelectorAll('button'))b.classList.remove('good','bad','was');
 bigLabel('Play again');play(S.q)}
function bigLabel(t){$('earNPlay').querySelector('span').textContent=t;$('earNPlay').classList.toggle('is-next',t==='Next')}
function answer(s,btn){if(!S.q){newQ();return}if(S.answered)return;S.answered=true;S.total++;S.setTotal++;
 const ok=s===S.q.semi,right=$('earNAnswers').querySelector('[data-s="'+S.q.semi+'"]');
 if(ok){S.right++;S.setRight++;btn.classList.add('good');$('earNFeedback').textContent='Right — '+nameOf(S.q.semi)+'.'}
 else{btn.classList.add('bad');if(right)right.classList.add('was');$('earNFeedback').textContent='It was a '+nameOf(S.q.semi)+'.';setTimeout(()=>play(S.q),350)}
 score();if(window.ppEarRecord)window.ppEarRecord('name',nameOf(S.q.semi),ok);bigLabel('Next');$('earNAgain').hidden=false;
 // every 10 answers: the set's result goes to the History
 if(S.setTotal===10){const pct=Math.round(100*S.setRight/10);if(window.ppHistoryScore)window.ppHistoryScore('Ear Training — name it',pct);$('earNFeedback').textContent+=' Set of 10: '+pct+'%.';S.setRight=0;S.setTotal=0}}

box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!box.contains(t))return;
 if(t.id==='earNPlay'){S.q&&!S.answered?play(S.q):newQ()}
 else if(t.id==='earNAgain')play(S.q);
 else if(t.dataset.d){cfg.dir=t.dataset.d;save();drawDir();if(S.q&&!S.answered){S.q.dir=cfg.dir==='mix'||cfg.dir==='updown'?S.q.dir:cfg.dir;play(S.q)}}
 else if(t.dataset.s)answer(Number(t.dataset.s),t);
 else if(t.dataset.p){cfg.on=t.dataset.p==='all'?(cfg.on.length===LIST.length?[]:LIST.map(x=>x[0])):EASY.slice();save();drawChips();drawAnswers();S.q=null;bigLabel('Play an interval');$('earNAgain').hidden=true;$('earNFeedback').textContent=''}});
box.addEventListener('change',e=>{if(e.target.closest('#earNChips')){const on=[...box.querySelectorAll('#earNChips input:checked')].map(i=>Number(i.value));
 cfg.on=on;save();drawAnswers();S.q=null;bigLabel('Play an interval');$('earNAgain').hidden=true;$('earNFeedback').textContent=''}});
// keys: space plays (or plays again), Enter goes to the next one
document.addEventListener('keydown',e=>{if(box.hidden||!box.offsetParent)return;const f=document.activeElement;if(f&&['INPUT','TEXTAREA','SELECT'].includes(f.tagName))return;
 if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();S.q&&!S.answered?play(S.q):(S.answered?play(S.q):newQ())}
 else if(e.key==='Enter'&&S.answered){e.preventDefault();newQ()}},true);

function setMode(m){const name=m==='name';box.hidden=!name;const ed=document.getElementById('earDesc');if(ed)ed.textContent=name?'Hear an interval and name it. No piano needed.':'Hear a starting note, sing the interval, then check it on the keys.';if(name)setTimeout(fitAnswers,0);panel.classList.toggle('ear-naming',name);   // the singing game is hidden by a class, so its own show/hide keeps working
 for(const b of sw.querySelectorAll('button')){const on=b.dataset.m===m;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}try{localStorage.setItem('pp-ear-mode',m)}catch(e){}}
sw.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)});
drawChips();drawAnswers();drawDir();score();
let m0='sing';try{m0=localStorage.getItem('pp-ear-mode')||'sing'}catch(e){}setMode(m0);
})();
