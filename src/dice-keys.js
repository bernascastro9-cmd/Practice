// Chord Dice "in a key": the dice draws the seventh chords of the chosen keys, and asks either
// the degree (ii in E♭ → play Fm7) or the chord (Fm7 in E♭ → which degree?). The full 36-chord deck stays as it was.
(function(){
 const T=window.ppTheory,$=id=>document.getElementById(id);
 if(!T||!$('chordDice')||typeof resetChordDice!=='function')return;
 const KEY='pp-dice-keys';
 let cfg={mode:'all',keys:['C'],ask:'both'};
 try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.keys))cfg={...cfg,...s}}catch(e){}
 // "both" (the degree and its chord) is the standard; "degree" hides the chord to test yourself. Once: everyone starts on "both".
 if(!cfg.v2){cfg.ask='both';cfg.v2=1;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}}
 if(cfg.ask!=='degree')cfg.ask='both';
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 // for the band: the keys chosen in "In a key" mode (null in All 36)
 window.ppDiceKeys=()=>cfg.mode==='key'?cfg.keys.slice():null;
 // the deck for resetChordDice: null keeps the 36 chords
 window.ppDiceDeck=()=>{
  if(cfg.mode!=='key')return null;
  const ks=T.keys.filter(k=>cfg.keys.includes(k.id));if(!ks.length)return null;
  const out=[];
  for(const k of ks)for(const c of T.chords(k)){
   const kl=T.keyLabel(k),notes=c.notes.join(' ');
   const base={key:k.id,symbol:c.symbol,notes,quality:c.quality,formula:c.formula};
   if(cfg.ask==='degree')out.push({...base,face:c.roman,ask:'in '+kl,chip:c.roman+' · '+k.id,
    answer:'<strong>'+esc(c.symbol)+'</strong> · '+esc(c.quality)+'<br>Notes: <strong>'+esc(notes)+'</strong>'});
   else out.push({...base,face:c.roman+' · '+c.symbol,ask:'in '+kl,chip:c.roman+' '+c.symbol,
    answer:'The '+esc(c.degName)+' · '+esc(c.quality)+'<br>Notes: <strong>'+esc(notes)+'</strong>'})}
  return out};

 // ---------- the settings, under the tool's title ----------
 const box=document.createElement('details');box.className='dice-keys';
 const anchor=$('diceMidi')||document.querySelector('#chordDice .tool-desc');
 anchor.after(box);
 // the circle of fifths: majors outside, their relative minors inside
 const ORDER=['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'],MORDER=['Am','Em','Bm','F♯m','C♯m','G♯m','E♭m','B♭m','Fm','Cm','Gm','Dm'];
 function wheel(){const P=(r,a)=>[(150+r*Math.cos(a)).toFixed(1),(150+r*Math.sin(a)).toFixed(1)];
  const seg=(r0,r1,a0,a1)=>{const [x0,y0]=P(r1,a0),[x1,y1]=P(r1,a1),[x2,y2]=P(r0,a1),[x3,y3]=P(r0,a0);return 'M'+x0+','+y0+'A'+r1+','+r1+' 0 0 1 '+x1+','+y1+'L'+x2+','+y2+'A'+r0+','+r0+' 0 0 0 '+x3+','+y3+'Z'};
  let out='';
  for(const [list,r0,r1,cls] of [[ORDER,98,148,'maj'],[MORDER,50,96,'min']])list.forEach((id,i)=>{const a0=(i-.5)/12*2*Math.PI-Math.PI/2+.012,a1=(i+.5)/12*2*Math.PI-Math.PI/2-.012,am=(a0+a1)/2,rm=(r0+r1)/2,[tx,ty]=P(rm,am),on=cfg.keys.includes(id);
   out+='<g class="dk-seg-'+cls+(on?' on':'')+'" data-key="'+esc(id)+'" role="checkbox" aria-checked="'+on+'" tabindex="0" aria-label="'+esc(T.keyLabel(T.keys.find(k=>k.id===id)))+'"><path d="'+seg(r0,r1,a0,a1)+'"/><text x="'+tx+'" y="'+ty+'" dy=".35em" text-anchor="middle">'+esc(id)+'</text></g>'});
  return '<svg class="dk-wheel" viewBox="0 0 300 300" aria-label="Circle of fifths: major keys outside, minor keys inside">'+out+'<text class="dk-mid" x="150" y="146" text-anchor="middle">'+cfg.keys.length*7+'</text><text class="dk-mid2" x="150" y="164" text-anchor="middle">chords</text></svg>'}
 function draw(){
  const n=cfg.keys.length;
  box.innerHTML='<summary><span class="dk-sum-lab">Chords</span> <b>'+(cfg.mode==='all'?'All 36':(n===1?esc(T.keyLabel(T.keys.find(k=>k.id===cfg.keys[0])||T.keys[0])):n+' keys'))+'</b>'+(cfg.mode==='key'&&cfg.ask==='degree'?' <span class="dk-sum-ask">· test</span>':'')+'</summary>'+
   '<div class="dk-body"><div class="ear-seg dk-seg" role="radiogroup" aria-label="Which chords"><button type="button" data-mode="all" role="radio">All 36 chords</button><button type="button" data-mode="key" role="radio">In a key</button></div>'+
   '<div class="dk-keyopts"'+(cfg.mode==='key'?'':' hidden')+'>'+
    '<p class="dk-help">Tap the keys you want. Major keys outside, their relative minors inside (minor keys take V7 and vii°7 from the harmonic minor).</p>'+wheel()+
    '<div class="dk-row"><button type="button" class="dk-test" role="switch" aria-checked="'+(cfg.ask==='degree')+'"><span class="dk-sw" aria-hidden="true"></span><span><b>Hide the chord</b><small>Only the degree shows: you find the chord</small></span></button>'+'</div></div></div>';   // closing: tap "Chords" again
  for(const b of box.querySelectorAll('[data-mode]')){const on=b.dataset.mode===cfg.mode;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}
  for(const b of box.querySelectorAll('[data-ask]')){const on=b.dataset.ask===cfg.ask;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}
 }
 const toggleKey=id=>{const on=cfg.keys.includes(id);if(on){if(cfg.keys.length===1)return;cfg.keys=cfg.keys.filter(x=>x!==id)}else cfg.keys=[...cfg.keys,id];restart()};
 // the line under the title follows the mode
 const desc=()=>{const d=document.querySelector('#chordDice .tool-desc');if(d)d.textContent=cfg.mode==='key'?(cfg.ask==='degree'?'Roll a degree in one of your keys and play its chord.':'Roll a degree and see its chord, to learn the key.'):'Roll a chord symbol and play it. A round has 36 chords.'};
 const restart=()=>{save();desc();dispatchEvent(new Event('pp-dice-keys'));const open=box.open;draw();box.open=open;resetChordDice()};
 box.addEventListener('click',e=>{const g=e.target.closest('[data-key]');if(g){toggleKey(g.dataset.key);return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mode){cfg.mode=b.dataset.mode;restart()}
  else if(b.classList.contains('dk-test')){cfg.ask=cfg.ask==='degree'?'both':'degree';restart()}});
 box.addEventListener('keydown',e=>{const g=e.target.closest('[data-key]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleKey(g.dataset.key);setTimeout(()=>{const n=box.querySelector('[data-key="'+g.dataset.key+'"]');if(n)n.focus()},0)}});
 draw();desc();
 if(cfg.mode==='key')resetChordDice();
 // ---------- layout: piano as a small tag by the title; the options and Restart in one row ----------
 {const panel=$('chordDice'),head=panel.querySelector('.dice-head'),midi=$('diceMidi');
  if(midi){midi.textContent='Piano';midi.title='Piano connected: play the chord (root, 3rd and 7th; the 5th is optional) and the next one comes by itself.';head.append(midi)}
  const row=document.createElement('div');row.className='dice-toolbar';head.after(row);row.append(box);
  const rs=$('reshuffleDice');if(rs){rs.textContent='↺ Restart';rs.title='Start the round again';rs.closest('.dice-actions').classList.add('dice-actions-empty');row.append(rs)}
  // the drawn chords: one line, newest at the end, kept in view
  const hist=$('diceHistory');if(hist)new MutationObserver(()=>{hist.scrollLeft=hist.scrollWidth}).observe(hist,{childList:true})}
})();
