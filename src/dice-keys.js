// Chord Dice: the dice draws the seventh chords of the chosen keys (all 24 to start with), each chord once a round:
// a chord found in several of them (Fm7: ii in E♭, iii in D♭, vi in A♭, iv in C minor…) comes with one of its keys at random.
// All 24 keys make 48 chords: 12 roots × maj7, m7, 7 and m7♭5 (minor keys are natural minor, so they share their relative major's chords).
(function(){
 const T=window.ppTheory,$=id=>document.getElementById(id);
 if(!T||!$('chordDice')||typeof resetChordDice!=='function')return;
 const KEY='pp-dice-keys';
 const ALL=T.keys.map(k=>k.id);
 let cfg={keys:ALL.slice(),ask:'both'};
 try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.keys))cfg={...cfg,...s}}catch(e){}
 // "both" (the degree and its chord) is the standard; "degree" hides the chord to test yourself. Once: everyone starts on "both".
 if(!cfg.v2){cfg.ask='both';cfg.v2=1;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}}
 if(cfg.ask!=='degree')cfg.ask='both';
 // the old "All 36" mode is gone: whoever used it starts with every key
 if(!cfg.v3){if(cfg.mode!=='key')cfg.keys=ALL.slice();cfg.v3=1;delete cfg.mode;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}}
 cfg.keys=cfg.keys.filter(id=>ALL.includes(id));
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 // for the band: the chosen keys
 window.ppDiceKeys=()=>cfg.keys.slice();
 // every key chosen: only those rounds go on the History chart
 window.ppDiceAllKeys=()=>cfg.keys.length===ALL.length;
 // the deck for resetChordDice: each chord once, with one of its keys at random
 window.ppDiceDeck=()=>{
  const ks=T.keys.filter(k=>cfg.keys.includes(k.id)),byChord=new Map();
  for(const k of ks)for(const c of T.chords(k)){const id=c.pc+'|'+c.q;if(!byChord.has(id))byChord.set(id,[]);byChord.get(id).push([k,c])}
  const out=[],one=ks.length===1;
  for(const list of byChord.values()){const [k,c]=list[Math.floor(Math.random()*list.length)];
   const kl=T.keyLabel(k),notes=c.notes.join(' ');
   const base={key:k.id,symbol:c.symbol,notes,quality:c.quality,formula:c.formula};
   // a degree only means something in one key: with several keys the chord shows on its own
   if(!one)out.push({...base,face:c.symbol,ask:'',chip:c.symbol,answer:esc(c.quality)+'<br>Notes: <strong>'+esc(notes)+'</strong>'});
   else if(cfg.ask==='degree')out.push({...base,face:c.roman,ask:'in '+kl,chip:c.roman+' · '+k.id,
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
  // on a phone the minor ring is wider (smaller middle) so the minor keys are easier to tap
  const ph=matchMedia('(max-width:700px)').matches,R=ph?{maj:[93,149],min:[39,91],mid:37}:{maj:[98,148],min:[50,96],mid:46};
  for(const [list,r0,r1,cls] of [[ORDER,...R.maj,'maj'],[MORDER,...R.min,'min']])list.forEach((id,i)=>{const a0=(i-.5)/12*2*Math.PI-Math.PI/2+.012,a1=(i+.5)/12*2*Math.PI-Math.PI/2-.012,am=(a0+a1)/2,rm=(r0+r1)/2,[tx,ty]=P(rm,am),on=cfg.keys.includes(id);
   out+='<g class="dk-seg-'+cls+(on?' on':'')+'" data-key="'+esc(id)+'" role="checkbox" aria-checked="'+on+'" tabindex="0" aria-label="'+esc(T.keyLabel(T.keys.find(k=>k.id===id)))+'"><path d="'+seg(r0,r1,a0,a1)+'"/><text x="'+tx+'" y="'+ty+'" dy=".35em" text-anchor="middle">'+esc(id)+'</text></g>'});
  return '<svg class="dk-wheel" viewBox="0 0 300 300" aria-label="Circle of fifths: major keys outside, minor keys inside">'+out+'<g class="dk-centre" role="button" tabindex="0" aria-label="'+(cfg.keys.length===ALL.length?'Clear all keys':'Choose every key')+'"><circle cx="150" cy="150" r="'+R.mid+'"/><text class="dk-mid" x="150" y="'+(ph?148:146)+'" text-anchor="middle">'+(window.ppDiceDeck?window.ppDiceDeck().length:cfg.keys.length*7)+'</text><text class="dk-mid2" x="150" y="'+(ph?161:164)+'" text-anchor="middle">'+(cfg.keys.length===ALL.length?'tap to clear':'tap for all')+'</text></g></svg>'}
 function draw(){
  const n=cfg.keys.length;
  box.innerHTML='<summary><span class="dk-sum-lab">Chords</span> <b>'+(n===ALL.length?'All keys':!n?'No keys':n===1?esc(T.keyLabel(T.keys.find(k=>k.id===cfg.keys[0])||T.keys[0])):n+' keys')+'</b>'+(n===1&&cfg.ask==='degree'?' <span class="dk-sum-ask">· test</span>':'')+'</summary>'+
   '<div class="dk-body"><div class="dk-keyopts">'+
    '<p class="dk-help">Tap keys to choose them, or the middle for all (again to clear). Majors outside, their relative minors inside (natural minor).</p>'+wheel()+
    '<div class="dk-row"'+(n===1?'':' hidden')+'><button type="button" class="dk-test" role="switch" aria-checked="'+(cfg.ask==='degree')+'"><span class="dk-sw" aria-hidden="true"></span><span><b>Hide the chord</b><small>Only the degree shows: you find the chord</small></span></button>'+'</div></div></div>';   // closing: tap "Chords" again
  for(const b of box.querySelectorAll('[data-ask]')){const on=b.dataset.ask===cfg.ask;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}
 }
 const toggleKey=id=>{cfg.keys=cfg.keys.includes(id)?cfg.keys.filter(x=>x!==id):[...cfg.keys,id];restart()};
 const toggleAll=()=>{cfg.keys=cfg.keys.length===ALL.length?[]:ALL.slice();restart()};
 // the line under the title follows the mode
 const desc=()=>{const d=document.querySelector('#chordDice .tool-desc');if(d)d.textContent=cfg.keys.length!==1?'Roll a chord and play it. Choose one key to see the degrees.':cfg.ask==='degree'?'Roll a degree in the key and play its chord.':'Roll a degree and see its chord, to learn the key.'};
 const noKeys=()=>{if(!cfg.keys.length){const e=$('diceEyebrow');if(e)e.textContent='Choose keys in Chords'}};
 const restart=()=>{save();desc();dispatchEvent(new Event('pp-dice-keys'));const open=box.open;draw();box.open=open;resetChordDice();noKeys()};
 box.addEventListener('click',e=>{if(e.target.closest('.dk-centre')){toggleAll();return}const g=e.target.closest('[data-key]');if(g){toggleKey(g.dataset.key);return}
  const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('dk-test')){cfg.ask=cfg.ask==='degree'?'both':'degree';restart()}});
 box.addEventListener('keydown',e=>{if(e.target.closest('.dk-centre')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleAll();setTimeout(()=>{const n=box.querySelector('.dk-centre');if(n)n.focus()},0);return}const g=e.target.closest('[data-key]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleKey(g.dataset.key);setTimeout(()=>{const n=box.querySelector('[data-key="'+g.dataset.key+'"]');if(n)n.focus()},0)}});
 draw();desc();
 resetChordDice();noKeys();
 // ---------- layout: piano as a small tag by the title; the options and Restart in one row ----------
 {const panel=$('chordDice'),head=panel.querySelector('.dice-head'),midi=$('diceMidi');
  if(midi){midi.textContent='Piano';midi.title='Piano connected: play the chord (root, 3rd and 7th; the 5th is optional) and the next one comes by itself.';head.append(midi)}
  const row=document.createElement('div');row.className='dice-toolbar';head.after(row);row.append(box);
  const rs=$('reshuffleDice');if(rs){rs.textContent='↺ Restart';rs.title='Start the round again';rs.closest('.dice-actions').classList.add('dice-actions-empty');row.append(rs)}
  // the drawn chords: one line, newest at the end, kept in view
  const hist=$('diceHistory');if(hist)new MutationObserver(()=>{hist.scrollLeft=hist.scrollWidth}).observe(hist,{childList:true})}
})();
