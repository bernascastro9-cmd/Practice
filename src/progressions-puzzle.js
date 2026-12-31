// Progressions: when a key comes up, its seven chords appear as puzzle pieces (roman numeral + chord),
// coloured by function (tonic, subdominant, dominant). Tap or drag a piece into the progression; common moves
// (ii→V, V→I…) lock in with a snap. Progressions are saved as degrees, so they play in whatever key comes up.
(function(){
 const T=window.ppTheory,$=id=>document.getElementById(id),panel=$('progressionGenerator'),gk=$('generateKey');
 if(!T||!panel||!gk)return;
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const SK='pp-progressions',DK='pp-progressions-deleted',MAXLEN=12;
 const loadSaved=()=>{try{const a=JSON.parse(localStorage.getItem(SK)||'[]');return Array.isArray(a)?a.filter(x=>x&&x.id&&Array.isArray(x.degs)).map(x=>({...x,degs:x.degs.filter(okDeg)})).filter(x=>x.degs.length):[]}catch(e){return []}};
 const storeSaved=a=>{try{localStorage.setItem(SK,JSON.stringify(a))}catch(e){}};
 // common moves between degrees (0 = I … 6 = vii), with a name where it has one
 const LINKS={'1-4':'ii–V','4-0':'V–I','6-0':'vii–I','3-4':'IV–V','5-1':'vi–ii','0-5':'I–vi','2-5':'iii–vi','0-3':'I–IV','4-5':'deceptive','3-0':'plagal','0-4':'I–V','5-3':'vi–IV','3-1':'IV–ii','5-4':'♭VI–V','2-3':'iii–IV','1-0':'ii–I'};
 // chords from outside the key are kept as "x<letter step>.<semitones from the tonic>.<quality>", e.g. x6.10.dom7 = ♭VII7,
 // so they move with the key like the degrees do
 const OUTRE=/^x([0-6])\.(\d|1[01])\.(maj7|m7|dom7|m7b5|dim7|aug|dom7s5|maj7s5|dom9|maj9|m9|m11|dom13|dom7b9)$/,okDeg=d=>(Number.isInteger(d)&&d>=0&&d<7)||(typeof d==='string'&&OUTRE.test(d));
 const QSYM={maj7:'maj7',m7:'m7',dom7:'7',m7b5:'m7♭5',dim7:'°7',aug:'+',dom7s5:'7♯5',maj7s5:'maj7♯5',dom9:'9',maj9:'maj9',m9:'m9',m11:'m11',dom13:'13',dom7b9:'7♭9'};
 const QIV={maj7:[0,4,7,11],m7:[0,3,7,10],dom7:[0,4,7,10],m7b5:[0,3,6,10],dim7:[0,3,6,9],aug:[0,4,8],dom7s5:[0,4,8,10],maj7s5:[0,4,8,11],dom9:[0,4,7,10,14],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],m11:[0,3,7,10,14,17],dom13:[0,4,10,14,21],dom7b9:[0,4,7,10,13]};
 const QBASIC=['maj7','m7','dom7','m7b5','dim7'],QMORE=['aug','dom7s5','maj7s5','dom9','maj9','m9','m11','dom13','dom7b9'],DOMQ=['dom7','dom7s5','dom9','dom13','dom7b9'],LOWQ=['m7','m7b5','dim7','m9','m11'];
 const QROM={maj7:'maj7',m7:'',dom7:'7',m7b5:'',dim7:'°',aug:'+',dom7s5:'+7',maj7s5:'+maj7',dom9:'9',maj9:'maj9',m9:'9',m11:'11',dom13:'13',dom7b9:'7♭9'},NUM=['I','II','III','IV','V','VI','VII'],MAJST=[0,2,4,5,7,9,11];
 const LETTER_OF_ST=[0,1,1,2,2,3,3,4,5,5,6,6];   // ♭II ♭III ♯IV ♭VI ♭VII
 const outTok=(lo,st,q)=>'x'+lo+'.'+st+'.'+q;
 function outRoman(t){const m=t.match(OUTRE),lo=+m[1],st=+m[2],q=m[3],acc=((st-MAJST[lo])%12+18)%12-6;
  const n=NUM[lo];return (acc<0?'♭'.repeat(-acc):'♯'.repeat(acc))+(LOWQ.includes(q)?n.toLowerCase():n)+QROM[q]}
 let HINT={};   // token → its name in the suggestions (V/ii, borrowed…)
 function chordOf(t){if(typeof t==='number')return chords[t];if(!key||!OUTRE.test(t))return null;
  const m=t.match(OUTRE),lo=+m[1],st=+m[2],q=m[3],li=(key.li+lo)%7,pc=(key.pc+st)%12,root=T.name(li,pc);
  return {i:t,roman:outRoman(t),fn:'X',q,root,pc,symbol:root+QSYM[q],hint:HINT[t]||'outside',midi:QIV[q].map(iv=>pc+iv)}}
 const romOf=t=>typeof t==='number'?(chords[t]?chords[t].roman:ROM_MAJ[t]):outRoman(t);
 // common moves; a dominant going down a fifth (V/ii → ii) counts too
 // an extended chord on a degree of the key (Dm9 in C) links like the degree itself
 const FAM={maj9:'maj7',m9:'m7',m11:'m7',dom9:'dom7',dom13:'dom7',dom7b9:'dom7',dom7s5:'dom7'};
 function degOf(t){if(typeof t==='number')return t;const c=chordOf(t);if(!c)return null;const f=FAM[c.q]||c.q,k=chords.findIndex(d=>d.pc===c.pc&&d.q===f);return k<0?null:k}
 const bare=r=>r.replace(/(maj7|7|°)$/,'');
 function linkOf(a,b){const da=degOf(a),db=degOf(b);if(da!=null&&db!=null&&LINKS[da+'-'+db]){const L=LINKS[da+'-'+db];return /^[a-z]{4,}$/.test(L)?L:bare(chords[da].roman)+'–'+bare(chords[db].roman)}   // named in this key's own degrees (ii–V, iiø… v–i in minor)if(typeof a==='number'&&typeof b==='number')return null;
  const A=chordOf(a),B=chordOf(b);if(A&&B&&DOMQ.includes(A.q)&&((A.pc-B.pc+12)%12)===7)return 'V/'+B.roman.replace(/(maj7|maj9|\+maj7|\+7|7♭9|7|9|11|13|°|\+)$/,'');return null}
 let key=null,chords=[],track=[],playing=null;
 const ROM_MAJ=['I','ii','iii','IV','V','vi','vii'];
 const PATH='M10,6 Q10,0 16,0 H84 Q90,0 90,6 V23 A9,9 0 1 1 90,41 V58 Q90,64 84,64 H16 Q10,64 10,58 V41 A9,9 0 1 0 10,23 Z';
 // a domino: the chord on one half, its degree and function on the other
 const FNAME={T:'tonic',S:'subdominant',D:'dominant',X:'outside'},FSHORT={T:'tonic',S:'subdom.',D:'dominant'};
 // a card: the degree in the corners (like a card's rank), the chord in the middle, the function as its suit
 const SUIT={T:'●',S:'◆',D:'▲',X:'✦'};
 const piece=(c,extra='',style='')=>'<button type="button" class="pz-piece pz-card fn-'+c.fn+extra+'" data-i="'+c.i+'"'+(style?' style="'+style+'"':'')+' aria-label="'+esc(c.roman+', '+c.symbol+', '+(c.hint||FNAME[c.fn]))+'"><span class="pz-cr pz-tl"><span class="r">'+esc(c.roman)+'</span><span class="pz-suit">'+SUIT[c.fn]+'</span></span><span class="c">'+esc(c.symbol)+'</span><span class="pz-fname">'+esc(c.hint||FNAME[c.fn])+'</span><span class="pz-cr pz-br" aria-hidden="true">'+SUIT[c.fn]+'</span></button>';

 const box=document.createElement('div');box.className='pz';box.hidden=true;
 box.innerHTML='<div class="pz-work" hidden><p class="pz-lab pz-keyname"></p><div class="pz-palette"></div><p class="pz-legend" aria-hidden="true"><span><i style="color:#1f9d6a">●</i> tonic</span><span><i style="color:#d68a19">◆</i> subdominant</span><span><i style="color:#d9534f">▲</i> dominant</span><span><i style="color:#7b6fd6">✦</i> outside</span></p><div class="pz-more" hidden></div>'+
  '<div class="pz-build"><div class="pz-buildhead"><p class="pz-lab">Progression</p><div class="pz-actions"><button type="button" class="pz-undo" disabled aria-label="Undo" title="Undo"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button><button type="button" class="pz-clear" disabled aria-label="Clear" title="Clear">✕</button><button type="button" class="pz-save" disabled>Save</button><button type="button" class="pz-play" disabled>▶ Play</button></div></div>'+
  '<div class="pz-track" aria-live="polite"></div><p class="pz-trackhint" hidden>Tap to hear · double-tap to remove · drag to move</p>'+
  '<form class="pz-saveform" hidden><input type="text" maxlength="40" aria-label="Name of the progression"><button type="submit">Save</button><button type="button" class="pz-cancel">Cancel</button></form></div></div>'+
  '<div class="pz-saved"></div>';
 gk.after(box);
 const pal=box.querySelector('.pz-palette'),trk=box.querySelector('.pz-track'),more=box.querySelector('.pz-more');

 // ---------- sound ----------
 function voicing(c,t,d){const bass=36+c.pc+(c.pc<4?12:0),up=c.midi.slice(1).map(m=>52+((m-52)%12+12)%12);
  return [{m:bass,t,d,v:.5},...up.map(m=>({m,t:t+.012,d,v:.42}))]}
 function sound(list){if(!window.ppPiano)return null;return window.ppPiano.load().then(()=>window.ppPiano.schedule(list)).catch(()=>null)}
 const same=(a,b)=>a.length===b.length&&a.every((x,k)=>x===b[k]);
 function stopPlay(){if(playing){clearTimeout(playing.t);playing.timers.forEach(clearTimeout);if(playing.h&&playing.h.stop)playing.h.stop();trk.querySelectorAll('.playing').forEach(e=>e.classList.remove('playing'));box.querySelector('.pz-play').textContent='▶ Play';playing=null}}
 function playTrack(degs){stopPlay();if(!degs.length)return;const STEP=1.5,list=[];degs=degs.filter(chordOf);if(!degs.length)return;degs.forEach((i,k)=>list.push(...voicing(chordOf(i),k*STEP,STEP-.08)));
  const P={timers:[],h:null};playing=P;box.querySelector('.pz-play').textContent='■ Stop';
  sound(list).then(h=>{if(playing!==P){if(h&&h.stop)h.stop();return}P.h=h;const off=h&&h.start!=null?.08:0;
   degs.forEach((_,k)=>P.timers.push(setTimeout(()=>{trk.querySelectorAll('.playing').forEach(e=>e.classList.remove('playing'));const el=trk.children[k];if(el&&same(degs,track))el.classList.add('playing')},(off+k*STEP)*1000)));
   P.t=setTimeout(stopPlay,(off+degs.length*STEP)*1000+200)})}

 // ---------- drawing ----------
 function drawPalette(){const n=chords.length+1,mm=(n-1)/2,fan=k=>'--rot:'+((k-mm)*5).toFixed(1)+'deg;--ty:'+(Math.pow(k-mm,2)*2.2).toFixed(1)+'px;--z:'+(k+1);
  pal.innerHTML=chords.map((c,k)=>piece(c,'',fan(k))).join('')+'<button type="button" class="pz-piece pz-card pz-addout'+(more.hidden?'':' on')+'" style="'+fan(chords.length)+'" aria-expanded="'+!more.hidden+'" aria-label="Chords outside the key"><span class="p">'+(more.hidden?'+':'×')+'</span><span class="pz-fname">outside<br>the key</span></button>';box.querySelector('.pz-keyname').textContent='Chords in '+T.keyLabel(key)+' · tap to add'}
 function drawTrack(){
  track=track.filter(chordOf);trk.innerHTML=track.length?track.map((i,k)=>{const l=k?linkOf(track[k-1],i):null;return piece(chordOf(i),l?' linked':'').replace('<button ','<button data-k="'+k+'" ').replace(/<\/button>$/,l?'<span class="pz-bridge" aria-hidden="true">'+esc(l)+'</span></button>':'</button>')}).join(''):'<p class="pz-empty">Tap the chords above, or drag them here.</p>';
  const n=track.length;for(const s of ['.pz-play','.pz-undo','.pz-clear','.pz-save'])box.querySelector(s).disabled=!n;box.querySelector('.pz-trackhint').hidden=!n;
 }
 let savedMin=false;try{savedMin=!!localStorage.getItem('pp-pz-saved-min')}catch(e){}
 function drawSaved(){const a=loadSaved(),el=box.querySelector('.pz-saved');
  if(!a.length){el.innerHTML='';return}
  const rom=romOf;
  const FN0=['T','S','T','S','D','T','D'],mc=i=>{const c=key?chordOf(i):null,fn=c?c.fn:(typeof i==='number'?FN0[i]:'X');return '<span class="pz-mc fn-'+fn+'"><b>'+esc(rom(i))+'</b>'+(c?'<i>'+esc(c.symbol)+'</i>':'')+'</span>'};
  el.innerHTML='<button type="button" class="pz-savedhead" aria-expanded="'+!savedMin+'"><span class="pz-lab">Saved</span><span class="pz-count">'+a.length+'</span><span class="pz-chev" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button>'+
   '<div class="pz-savedlist"'+(savedMin?' hidden':'')+'>'+a.map(p=>'<div class="pz-row" data-id="'+esc(p.id)+'">'+
   '<button type="button" class="pz-rowmain" data-act="'+(key?'play':'')+'"'+(key?' title="Play"':' disabled')+'>'+(p.name===p.degs.map(rom).join(' – ')?'':'<span class="n">'+esc(p.name)+'</span>')+'<span class="pz-mcs">'+p.degs.map(mc).join('')+'</span></button>'+
   (key?'<button type="button" class="pz-use" data-act="load">Use</button>':'')+'<button type="button" class="pz-del" data-act="del" aria-label="Delete '+esc(p.name)+'" title="Delete">✕</button></div>').join('')+'</div>';
  // fold / unfold in place (no redraw), so the arrow turns and the list slides at once
  const hd=el.querySelector('.pz-savedhead'),ls=el.querySelector('.pz-savedlist');
  hd.onclick=()=>{savedMin=!savedMin;try{localStorage.setItem('pp-pz-saved-min',savedMin?'1':'')}catch(e){}
   hd.setAttribute('aria-expanded',String(!savedMin));ls.hidden=savedMin;
   if(!savedMin&&ls.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)ls.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})}}

 // ---------- adding, with the snap ----------
 function add(i,from){
  if(track.length>=MAXLEN)return;
  const prev=track[track.length-1];track.push(i);drawTrack();
  const el=trk.lastElementChild,link=track.length>1&&linkOf(prev,i);
  sound(voicing(chordOf(i),0,1.1));
  if(from&&el){   // fly from where it was picked up
   const a=from.getBoundingClientRect(),b=el.getBoundingClientRect(),fly=from.cloneNode(true);fly.classList.add('pz-fly');
   Object.assign(fly.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',transform:'none'});document.body.append(fly);el.style.visibility='hidden';
   // a short flight (150 ms, starts at once) so the card lands as you let go
   const done=()=>{fly.remove();el.style.visibility='';snap(el,link)};
   if(fly.animate){const an=fly.animate([{transform:'translate(0,0)'},{transform:'translate('+(b.left-a.left)+'px,'+(b.top-a.top)+'px)'}],{duration:150,easing:'cubic-bezier(.2,.8,.3,1)',fill:'forwards'});an.onfinish=done;an.oncancel=done}else done()}
  else if(el)snap(el,link)}
 function snap(el,link){el.classList.add('snap');if(link){const b=el.querySelector('.pz-bridge');if(b){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}}setTimeout(()=>el.classList.remove('snap'),260)}

 // tap or drag from the palette
 pal.addEventListener('pointerdown',e=>{const p=e.target.closest('.pz-piece');if(!p||e.button>0)return;
  const x0=e.clientX,y0=e.clientY,i=Number(p.dataset.i);if(!Number.isInteger(i))return;let ghost=null;
  const move=ev=>{if(!ghost&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<8)return;
   if(!ghost){ghost=p.cloneNode(true);ghost.classList.add('pz-ghost');const r=p.getBoundingClientRect();ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';document.body.append(ghost);document.body.classList.add('pz-dragging')}
   ghost.style.left=(ev.clientX-p.offsetWidth/2)+'px';ghost.style.top=(ev.clientY-p.offsetHeight/2)+'px';
   const tr=trk.getBoundingClientRect();trk.classList.toggle('over',ev.clientX>=tr.left&&ev.clientX<=tr.right&&ev.clientY>=tr.top-20&&ev.clientY<=tr.bottom+20);ev.preventDefault()};
  const up=ev=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);document.body.classList.remove('pz-dragging');
   if(!ghost){if(ev.type==='pointerup')add(i,p);return}
   const over=trk.classList.contains('over');trk.classList.remove('over');
   if(over&&ev.type==='pointerup'){add(i,ghost);ghost.remove()}else{ghost.classList.add('pz-drop');setTimeout(()=>ghost.remove(),200)}};
  addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up)});
 pal.addEventListener('click',e=>{if(e.target.closest('.pz-piece'))e.preventDefault()});
 // placed cards: one tap plays the chord, two quick taps take it out, drag to move it in the progression
 let lastTap={el:null,t:0};
 const cardsOf=()=>[...trk.querySelectorAll(':scope>.pz-piece')];
 function removeCard(p){const k=cardsOf().indexOf(p);if(k<0)return;stopPlay();p.classList.add('pz-out');setTimeout(()=>{track.splice(k,1);drawTrack()},160)}
 trk.addEventListener('pointerdown',e=>{const p=e.target.closest('.pz-piece');if(!p||e.button>0||!trk.contains(p))return;
  const x0=e.clientX,y0=e.clientY;let dragging=false,dx=0,dy=0,base=null;
  // the dragged card follows the pointer; when it passes another card's centre it takes that place, the others slide aside
  const move=ev=>{if(!dragging&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<8)return;
   if(!dragging){dragging=true;stopPlay();p.classList.add('pz-moving');document.body.classList.add('pz-dragging');p.style.transform='';const r=p.getBoundingClientRect();base={x:r.left,y:r.top,ox:x0-r.left,oy:y0-r.top}}
   ev.preventDefault();
   const cx=ev.clientX,cy=ev.clientY,others=cardsOf().filter(c=>c!==p);
   // where it goes: in reading order, before the first card of the pointer's row whose middle is right of the pointer
   // (layout positions, so cards still sliding aside don't make it jump back and forth)
   const tr=trk.getBoundingClientRect(),px=cx-tr.left+trk.scrollLeft,py=cy-tr.top,rows=[];
   for(const c of others){const top=c.offsetTop,row=rows.find(r=>Math.abs(r.top-top)<8);if(row)row.cards.push(c);else rows.push({top,h:c.offsetHeight,cards:[c]})}
   rows.sort((a,b)=>a.top-b.top);
   let want=others.length;
   if(rows.length){let row=rows.find(r=>py<r.top+r.h+6)||rows[rows.length-1];
    const nx=row.cards.find(c=>px<c.offsetLeft+c.offsetWidth/2);
    want=nx?others.indexOf(nx):others.indexOf(row.cards[row.cards.length-1])+1}
   const cards=cardsOf(),from=cards.indexOf(p);
   if(want!==from){const before=new Map(others.map(c=>[c,c.getBoundingClientRect()]));
    if(want>=others.length)others[others.length-1].after(p);else others[want].before(p);
    for(const [c,r0] of before){const r1=c.getBoundingClientRect(),mx=r0.left-r1.left,my=r0.top-r1.top;if(mx||my)c.animate([{transform:'translate('+mx+'px,'+my+'px)'},{transform:'none'}],{duration:160,easing:'ease-out'})}
    p.style.transform='';const r=p.getBoundingClientRect();base.x=r.left;base.y=r.top}
   dx=cx-base.ox-base.x;dy=cy-base.oy-base.y;p.style.transform='translate('+dx+'px,'+dy+'px) scale(1.06)'};
  const up=ev=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);document.body.classList.remove('pz-dragging');
   if(dragging){p.classList.remove('pz-moving');p.style.transform='';const order=cardsOf().map(c=>+c.dataset.k);track=order.map(k=>track[k]);drawTrack();return}
   if(ev.type!=='pointerup')return;
   const now=Date.now();
   if(lastTap.el===p&&now-lastTap.t<320){lastTap={el:null,t:0};removeCard(p);return}
   lastTap={el:p,t:now};const c=chordOf(track[cardsOf().indexOf(p)]);if(c){stopPlay();sound(voicing(c,0,1.1))}};
  addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up)});
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('pz-play')){playing?stopPlay():playTrack(track)}
  else if(b.classList.contains('pz-undo')){stopPlay();track.pop();drawTrack()}
  else if(b.classList.contains('pz-clear')){stopPlay();track=[];drawTrack()}
  else if(b.classList.contains('pz-save')){const f=box.querySelector('.pz-saveform'),inp=f.querySelector('input');f.hidden=false;inp.value=track.map(romOf).join(' – ');inp.focus();inp.select()}
  else if(b.classList.contains('pz-cancel'))box.querySelector('.pz-saveform').hidden=true;
  else if(b.dataset.act){const id=b.closest('.pz-row').dataset.id,a=loadSaved(),p=a.find(x=>x.id===id);if(!p)return;
   if(b.dataset.act==='play'){if(key)playTrack(p.degs)}
   else if(b.dataset.act==='load'){stopPlay();track=p.degs.slice(0,MAXLEN);drawTrack();trk.querySelectorAll('.pz-piece').forEach((el,k)=>{el.style.animationDelay=(k*60)+'ms';el.classList.add('snap')})}
   else if(b.dataset.act==='del'){const go=()=>{storeSaved(a.filter(x=>x.id!==id));let d=[];try{d=JSON.parse(localStorage.getItem(DK)||'[]')}catch(err){}d.push(id);try{localStorage.setItem(DK,JSON.stringify(d.slice(-300)))}catch(err){}drawSaved()};
    window.ppConfirm?window.ppConfirm('Delete “'+p.name+'”?','Delete').then(ok=>{if(ok)go()}):go()}}});
 box.querySelector('.pz-saveform').addEventListener('submit',e=>{e.preventDefault();const f=e.target,name=f.querySelector('input').value.trim()||track.map(romOf).join(' – ');
  const a=loadSaved();a.push({id:'pg'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:name.slice(0,40),degs:track.slice(),at:Date.now()});storeSaved(a);f.hidden=true;drawSaved();
  const b=box.querySelector('.pz-save');b.textContent='Saved ✓';setTimeout(()=>{b.textContent='Save'},1400)});

 // ---------- chords outside the key: suggestions first, then any chord ----------
 // [letter step, semitones, quality, name]
 const SUGG={major:[[5,9,'dom7','V/ii'],[6,11,'dom7','V/iii'],[0,0,'dom7','V/IV'],[1,2,'dom7','V/V'],[2,4,'dom7','V/vi'],[1,1,'dom7','tritone sub'],[3,5,'m7','borrowed iv'],[6,10,'dom7','borrowed'],[5,8,'maj7','borrowed'],[2,3,'maj7','borrowed'],[3,6,'m7b5','♯iv m7♭5'],[4,8,'dim7','passing °']],
  minor:[[4,7,'dom7','harmonic V'],[6,11,'dim7','harmonic vii°'],[0,0,'dom7','V/iv'],[1,2,'dom7','V/V'],[3,5,'dom7','dorian IV'],[1,2,'m7','dorian ii'],[1,1,'maj7','Neapolitan'],[1,1,'dom7','tritone sub'],[0,0,'maj7','Picardy I'],[6,10,'maj7','♭VII']]};
 let anyRoot=null,anyQ='dom7';
 function drawMore(){if(!key)return;const list=SUGG[key.minor?'minor':'major'];HINT={};list.forEach(([lo,st,q,h])=>{HINT[outTok(lo,st,q)]=h});
  const mini=t=>{const c=chordOf(t);return '<button type="button" class="pz-mini" data-t="'+t+'"><span class="r">'+esc(c.roman)+'</span><span class="c">'+esc(c.symbol)+'</span><span class="h">'+esc(c.hint)+'</span></button>'};
  const roots=[...Array(12)].map((_,st)=>{const lo=LETTER_OF_ST[st];return {st,lo,n:T.name((key.li+lo)%7,(key.pc+st)%12)}}).sort((a,b)=>((key.pc+a.st)%12)-((key.pc+b.st)%12));
  if(anyRoot==null)anyRoot=0;
  const tok=outTok(LETTER_OF_ST[anyRoot],anyRoot,anyQ),diat=chords.findIndex(c=>c.pc===(key.pc+anyRoot)%12&&c.q===anyQ),preview=chordOf(tok);
  more.innerHTML='<p class="pz-lab">Outside the key · tap to add</p><div class="pz-sugg">'+list.map(([lo,st,q])=>mini(outTok(lo,st,q))).join('')+'</div>'+
   '<p class="pz-lab">Any chord</p><div class="pz-any"><div class="pz-chips pz-roots" role="group" aria-label="Root">'+roots.map(r=>'<button type="button" data-root="'+r.st+'" aria-pressed="'+(r.st===anyRoot)+'">'+esc(r.n)+'</button>').join('')+'</div>'+
   [QBASIC,QMORE].map((g,k)=>'<div class="pz-chips pz-quals" role="group" aria-label="'+(k?'Augmented and extended chords':'Seventh chords')+'">'+g.map(q=>'<button type="button" data-q="'+q+'" aria-pressed="'+(q===anyQ)+'">'+esc(QSYM[q])+'</button>').join('')+'</div>').join('')+
   '<button type="button" class="pz-anyadd" data-t="'+(diat>=0?diat:tok)+'">Add '+esc(preview.symbol)+'</button></div>'}
 more.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.root!=null){anyRoot=+b.dataset.root;drawMore();return}
  if(b.dataset.q){anyQ=b.dataset.q;drawMore();return}
  if(b.dataset.t!=null){const t=/^\d$/.test(b.dataset.t)?+b.dataset.t:b.dataset.t;add(t,b)}});
 pal.addEventListener('click',e=>{if(!e.target.closest('.pz-addout'))return;more.hidden=!more.hidden;drawPalette();if(!more.hidden)more.scrollIntoView({block:'nearest',behavior:'smooth'})});

 // ---------- follow the key on the big button ----------
 // before the first key: a fanned, striped deck sits in the button (like the idle die in Chord Dice)
 function idleDeck(){const st=gk.querySelector('.starter-stack');if(st&&!st.querySelector('.pz-idle-deck')){const d=document.createElement('span');d.className='pz-idle-deck';d.setAttribute('aria-hidden','true');d.innerHTML='<span></span>'.repeat(3);st.prepend(d)}}
 function onKey(){idleDeck();const k=gk.classList.contains('key-empty')?null:T.findKey(gk.textContent);box.hidden=false;if(!k){box.querySelector('.pz-work').hidden=true;key=null;chords=[];drawSaved();return}   // the starting button ("Generate…") isn't a key
  const want=k.id.replace(/m$/,'')+(k.minor?' Minor':' Major');if(gk.textContent!==want){gk.textContent=want;gk.setAttribute('aria-label','Current key: '+want+'. Tap to generate another key')}   // spelled as written (C♯ minor, not D♭ minor)
  if(key&&k.id===key.id)return;stopPlay();key=k;chords=T.chords(k);box.querySelector('.pz-work').hidden=false;drawMore();drawPalette();drawTrack();drawSaved();deal()}
 // tapping the key button: the deck shuffles inside it (like the dice rolls), then the key comes up
 // and its seven cards are dealt from the button into the hand
 const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!gk.animate;
 let shuffling=false,dealT=[];
 gk.addEventListener('click',e=>{
  if(gk._go||still())return;
  e.stopImmediatePropagation();e.preventDefault();if(shuffling)return;shuffling=true;
  const d=document.createElement('span');d.className='pz-shuffle';d.setAttribute('aria-hidden','true');d.innerHTML='<span></span>'.repeat(6);
  gk.classList.add('pz-shuffling');gk.append(d);
  [...d.children].forEach((b,i)=>{const dir=i%2?1:-1;b.style.zIndex=i;
   b.animate([{transform:'translate(0,'+(-i)+'px)'},{transform:'translate('+dir*26+'px,'+(-i-3)+'px) rotate('+dir*12+'deg)',offset:.25},{transform:'translate(0,'+(-i)+'px)',offset:.5},{transform:'translate('+dir*20+'px,'+(-i-2)+'px) rotate('+dir*9+'deg)',offset:.72},{transform:'translate(0,'+(-i)+'px)'}],{duration:720,easing:'ease-in-out',delay:i*10})});
  d.animate([{transform:'translateY(-22px) rotate(-18deg) scale(.7)',opacity:.4},{transform:'translateY(8px) rotate(8deg) scale(1.08)',opacity:1,offset:.38},{transform:'translateY(-6px) rotate(-4deg) scale(1)',offset:.7},{transform:'none',opacity:1}],{duration:720,easing:'cubic-bezier(.23,.7,.3,1)'});
  setTimeout(()=>{shuffling=false;d.remove();gk.classList.remove('pz-shuffling');dealNext=true;gk._go=true;try{gk.click()}finally{gk._go=false}},720);
 },true);
 let dealNext=false;const backOK=typeof KeyframeEffect!=='undefined'&&'pseudoElement' in KeyframeEffect.prototype&&CSS.supports('rotate','y 10deg');
 function deal(){
  if(!dealNext||still())return;dealNext=false;
  const cards=[...pal.querySelectorAll('.pz-card')];if(!cards.length)return;
  const g=gk.getBoundingClientRect();pal.classList.add('pz-dealing');
  cards.forEach((c,k)=>{const fin=getComputedStyle(c).transform,r=c.getBoundingClientRect();
   const dx=g.left+g.width/2-(r.left+r.width/2),dy=g.top+g.height/2-(r.top+r.height/2),T={duration:460,delay:k*80,easing:'cubic-bezier(.2,.8,.3,1)',fill:'both'};
   // the card travels face down and turns over on the way (its back is the ::after layer)
   const a=c.animate([{translate:dx+'px '+dy+'px',rotate:(backOK?'y 180deg':'y 90deg'),scale:.6,opacity:0},{opacity:1,offset:.12},{translate:'0px 0px',rotate:'y 0deg',scale:1,opacity:1}],T);
   if(backOK)c.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0,offset:.5},{opacity:0}],{...T,pseudoElement:'::after'});
   if(k===cards.length-1)a.onfinish=()=>{pal.classList.remove('pz-dealing');cards.forEach(x=>x.getAnimations().forEach(an=>an.cancel()))}});
 }
 new MutationObserver(onKey).observe(gk,{childList:true,characterData:true,subtree:true});
 window.ppProgressionsAfterSync=()=>{if(key)drawSaved()};
 onKey();
})();
