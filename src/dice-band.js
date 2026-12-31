// Chord Dice · band. In "In a key" mode a Roll / Band switch sits above the die.
// Band: the Fake Book band (bass and drums — the chords are yours to play) goes through the key and the die rolls on each new chord,
// landing as the band gets there — mostly along the usual paths (ii→V→I, IV→V…), now and then somewhere unexpected.
// The band's options live in a "Band ▾" pill next to "Chords ▾", so the page keeps one die and one toolbar.
(function(){
 const T=window.ppTheory,$=id=>document.getElementById(id),panel=$('chordDice');
 if(!T||!panel)return;
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const SK='pp-dice-band';
 let cfg={style:'swing',bpm:100,bars:2,mode:'roll'};
 try{const s=JSON.parse(localStorage.getItem(SK)||'null');if(s)cfg={...cfg,...s}}catch(e){}
 const save=()=>{try{localStorage.setItem(SK,JSON.stringify(cfg))}catch(e){}};
 // where each degree likes to go (0 = I … 6 = vii)
 const PATHS={0:[3,4,5,1],1:[4,4,6],2:[5,3],3:[4,1,0,6],4:[0,0,5],5:[1,3],6:[0,2]};
 const SUF={maj7:'maj7',m7:'m7',dom7:'7',m7b5:'m7b5',dim7:'dim7'},FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
 const bandSym=c=>{const r=c.root.replace(/♭/g,'b').replace(/♯/g,'#');return (/^[A-G][b#]?$/.test(r)?r:FLAT[c.pc])+SUF[c.q]};
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function choose(d){if(Math.random()<.65)return pick(PATHS[d]);let n;do{n=Math.floor(Math.random()*7)}while(n===d);return n}
 const styleName=()=>{const o=(window.ppStyleOptions?window.ppStyleOptions():[]).find(([v])=>v===cfg.style);return o?o[1]:'Jazz Swing'};

 // ---- Roll / Band switch (above the die) ----
 const seg=document.createElement('div');seg.className='ear-seg db-mode';seg.setAttribute('role','radiogroup');seg.setAttribute('aria-label','Roll yourself or play with the band');
 seg.innerHTML='<button type="button" role="radio" data-mode="roll">Roll</button><button type="button" role="radio" data-mode="band">Band</button>';
 // the switch comes first, under the description (like Sing it / Name it), before the options and the count
 const tb0=panel.querySelector('.dice-toolbar');(tb0||$('drawChord')).before(seg);

 // ---- Band options: a pill like "Chords ▾" ----
 const box=document.createElement('details');box.className='dice-keys db-box';
 box.innerHTML='<summary><span class="dk-sum-lab">Band</span> <b class="db-sum"></b></summary><div class="dk-body db-opts">'+
  '<label class="db-opt"><span>Style</span><select class="db-style" aria-label="Style"></select></label>'+
  '<div class="db-opt"><span>Tempo</span><div class="db-tempo"><button type="button" data-t="-5" aria-label="Slower">−</button><b class="db-bpm"></b><button type="button" data-t="5" aria-label="Faster">+</button></div></div>'+
  '<div class="db-opt"><span>Bars per chord</span><div class="ear-seg db-bars" role="radiogroup" aria-label="Bars per chord">'+[1,2,4].map(n=>'<button type="button" role="radio" data-bars="'+n+'">'+n+'</button>').join('')+'</div></div>'+
  '<div class="db-opt db-keyopt"><span>Key</span><button type="button" class="db-key" title="Another of your keys"></button></div></div>';
 const bar=panel.querySelector('.dice-toolbar');if(bar){const keys=bar.querySelector('.dice-keys');(keys||bar.firstChild)?(keys||bar.firstChild).after(box):bar.append(box)}else seg.after(box);

 // ---- the band's die: same die and throw as Roll ----
 const stage=document.createElement('button');stage.type='button';stage.className='db-stage';stage.hidden=true;
 stage.innerHTML='<div class="alt-die alt-die-roll" aria-hidden="true"><div class="alt-die-body">'+[1,2,3,4,5,6,7,8,9].map(i=>'<i data-p="'+i+'"></i>').join('')+'</div><div class="alt-die-shadow"></div></div>'+
  '<div class="db-cur" aria-live="polite"><span class="r"></span><span class="c"></span></div><div class="db-next"></div><div class="db-dots"></div><span class="db-go">▶ Play</span>';
 $('drawChord').before(stage);   // in the die's place, under the options
 const q=s=>(box.querySelector(s)||stage.querySelector(s)),die=stage.querySelector('.alt-die');
 const PIPS={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
 const face=n=>die.querySelectorAll('i').forEach(p=>p.classList.toggle('on',PIPS[n].includes(+p.dataset.p)));face(5);
 let spin=0;
 // drop the throw class once it has played, so showing the box again doesn't replay it
 die.querySelector('.alt-die-body').addEventListener('animationend',()=>die.classList.remove('go'));
 // switching Roll ⇄ Band: the die turns over, one way into Band and back the other way into Roll
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function turn(body,dir){if(!body||reduce()||!body.animate)return;
  body.animate([{rotate:'0deg',translate:'0 0',scale:'1'},{rotate:(dir*200)+'deg',translate:'0 -12px',scale:'.94',offset:.5},{rotate:(dir*360)+'deg',translate:'0 0',scale:'1'}],{duration:560,easing:'cubic-bezier(.3,.7,.3,1)'})}
 function roll(final){clearInterval(spin);die.classList.remove('go');void die.offsetWidth;die.classList.add('go');
  let k=0;spin=setInterval(()=>{if(++k>7){clearInterval(spin);face(final);return}face(1+Math.floor(Math.random()*6))},90)}

 let keyId=null,pendingKey=null,run=null,watch=0,rollT=0;
 const keyList=()=>window.ppDiceKeys?window.ppDiceKeys():null;
 const keyOf=id=>T.keys.find(k=>k.id===id)||T.keys[0];
 function drawOpts(){
  const sel=q('.db-style');if(!sel.options.length){const opts=window.ppStyleOptions?window.ppStyleOptions():[['swing','Jazz Swing']];sel.innerHTML=opts.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')}
  sel.value=cfg.style;if(sel.value!==cfg.style){cfg.style=sel.options[0]?sel.options[0].value:'swing';sel.value=cfg.style}
  q('.db-bpm').textContent=cfg.bpm+' bpm';
  box.querySelectorAll('[data-bars]').forEach(b=>{const on=+b.dataset.bars===cfg.bars;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});
  const ks=keyList()||[],k=keyOf(pendingKey||keyId);
  q('.db-key').textContent=T.keyLabel(k)+(ks.length>1?' ↻':'');q('.db-key').disabled=ks.length<2;
  q('.db-sum').textContent=styleName()+' · '+cfg.bpm;
  if(!run){q('.db-cur .r').textContent='';q('.db-cur .c').textContent='in '+T.keyLabel(k)}
 }
 function drawMode(){const ks=keyList(),band=!!ks&&cfg.mode==='band';stage.disabled=!(ks&&ks.length);
  seg.hidden=!ks;box.hidden=!band;stage.hidden=!band;panel.classList.toggle('db-band-mode',band);
  seg.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===(band?'band':'roll');b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});
  if(!band&&run)stop()}
 function sync(){const ks=keyList();if(ks&&!ks.includes(keyId)){keyId=ks[0];pendingKey=null;if(run)run.key=keyOf(keyId)}drawMode();drawOpts()}

 function stop(){if(window.ppBand)window.ppBand.stop();ended()}
 function ended(){run=null;clearInterval(watch);clearTimeout(rollT);stage.classList.remove('on');q('.db-go').textContent='▶ Play';q('.db-next').textContent='';q('.db-dots').innerHTML='';drawOpts()}
 function start(){if(!window.ppBand)return;
  const R={key:keyOf(keyId),deg:0,up:null,left:0,degAt:[],posAt:[],upAt:[],keyAt:[],size:[],first:true};run=R;
  stage.classList.add('on');q('.db-go').textContent='Loading…';box.open=false;
  window.ppBand.start({style:cfg.style,bpm:cfg.bpm,piano:false,onStop:()=>{if(run===R)ended()},
   next:i=>{if(R.left<=0){if(pendingKey){keyId=pendingKey;pendingKey=null;R.key=keyOf(keyId);R.deg=0;R.up=null;drawOpts()}else if(!R.first)R.deg=R.up;R.first=false;R.left=cfg.bars;R.up=choose(R.deg)}
    R.left--;R.degAt[i]=R.deg;R.upAt[i]=R.up;R.posAt[i]=cfg.bars-1-R.left;R.keyAt[i]=R.key;R.size[i]=cfg.bars;return bandSym(T.chords(R.key)[R.deg])},
   onBar:(i,_c,_n,dur)=>{if(run!==R)return;const ch=T.chords(R.keyAt[i]),c=ch[R.degAt[i]],n=ch[R.upAt[i]];
    if(i===0)q('.db-go').textContent='■ Stop';
    q('.db-cur .r').textContent=c.roman;q('.db-cur .c').textContent=c.symbol;
    q('.db-next').textContent=n?'next '+n.roman+' · '+n.symbol:'';
    q('.db-dots').innerHTML=Array.from({length:R.size[i]},(_,k)=>'<i'+(k<=R.posAt[i]?' class="on"':'')+'></i>').join('');
    // in the last bar of a chord, throw the die so it lands on the next downbeat
    clearTimeout(rollT);if(R.posAt[i]===R.size[i]-1&&n){const up=R.upAt[i];rollT=setTimeout(()=>{if(run===R)roll(up<6?up+1:6)},Math.max(0,dur*1000-900))}}
  }).catch(()=>{if(run===R)ended()});
  roll(1);   // the count-in measure: the die lands on I
  clearInterval(watch);watch=setInterval(()=>{if(run&&!panel.offsetParent)stop()},800)}

 seg.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||b.dataset.mode===cfg.mode)return;cfg.mode=b.dataset.mode;save();drawMode();drawOpts();
  if(cfg.mode==='band')turn(die.querySelector('.alt-die-body'),1);else turn(document.querySelector('#drawChord .alt-die:not([hidden]) .alt-die-body'),-1)});
 stage.addEventListener('click',()=>{run?stop():start()});
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('db-key')){const ks=keyList()||[];if(ks.length<2)return;const cur=pendingKey||keyId,nx=ks[(ks.indexOf(cur)+1)%ks.length];if(run)pendingKey=nx;else keyId=nx;drawOpts()}
  else if(b.dataset.t){cfg.bpm=Math.min(240,Math.max(40,cfg.bpm+Number(b.dataset.t)));save();drawOpts();if(window.ppBand)window.ppBand.setBpm(cfg.bpm)}
  else if(b.dataset.bars){cfg.bars=+b.dataset.bars;save();drawOpts()}});
 q('.db-style').addEventListener('change',e=>{cfg.style=e.target.value;save();drawOpts();if(run){stop();start()}});
 addEventListener('pp-dice-keys',sync);
 sync();
})();
