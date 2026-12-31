// History extras: a week panel like the iPhone's Screen Time (bars per day, total, daily average,
// the change from the week before, time per exercise, arrows to earlier weeks) and Ear Training's accuracy over the days.
(function(){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const pad=n=>String(n).padStart(2,'0');
 const dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
 const fmt=s=>{const m=Math.round(s/60);if(m<60)return m+' min';return Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'')};
 const secs=D=>D?Object.values(D.ex||{}).reduce((a,b)=>a+b,0):0;
 const monday=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
 let back=0;   // weeks back from this one
 let week=null,ear=null;

 function weekCard(days,sel){
  const hv=document.querySelector('.alt-history');if(!hv)return;
  if(!week){week=document.createElement('div');week.className='alt-week';const st=hv.querySelector('.alt-hstats');(st||hv.firstElementChild).after(week);
   week.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.w){back=Math.max(0,back+Number(b.dataset.w));weekCard(window.ppHistoryDays(),null)}
    else if(b.dataset.day&&window.ppHistorySelect){sec='overview';window.ppHistorySelect(b.dataset.day)}})}
  const now=new Date(),m0=monday(now);m0.setDate(m0.getDate()-7*back);
  const ks=[...Array(7)].map((_,i)=>{const d=new Date(m0);d.setDate(m0.getDate()+i);return d});
  const vals=ks.map(d=>secs(days[dkey(d)]));
  const prev=[...Array(7)].map((_,i)=>{const d=new Date(m0);d.setDate(m0.getDate()-7+i);return secs(days[dkey(d)])}).reduce((a,b)=>a+b,0);
  const total=vals.reduce((a,b)=>a+b,0);
  // the daily average counts the days already reached in this week
  const reached=back?7:((now.getDay()+6)%7)+1,avg=total/reached;
  const maxV=Math.max(avg,...vals,1);
  const title=back===0?'This week':back===1?'Last week':ks[0].toLocaleDateString(undefined,{day:'numeric',month:'short'})+' – '+ks[6].toLocaleDateString(undefined,{day:'numeric',month:'short'});
  // compared by daily average, so a week still under way is fair to the full week before
  const pavg=prev/7,diff=avg-pavg,cmp=!prev&&!total?'':!prev?'Nothing the week before':Math.abs(diff)<60?'Same daily average as the week before':(diff>0?'▲ ':'▼ ')+fmt(Math.abs(diff))+' a day '+(diff>0?'more':'less')+' than the week before';
  // time per exercise this week
  const per={};for(const d of ks){const D=days[dkey(d)];if(D)for(const [n,s] of Object.entries(D.ex||{}))per[n]=(per[n]||0)+s}
  const top=Object.entries(per).filter(([,s])=>s>=30).sort((a,b)=>b[1]-a[1]);
  const tk=dkey(now);
  // like Screen Time: thin bars stacked by exercise (the week's top three in colour, the rest grey), a scale on the right
  const COL=['var(--accent)','#2bb3a6','#f29d38'],OTHER='#a3aab8',topN=top.slice(0,3).map(([n])=>n);
  const colOf=n=>{const k=topN.indexOf(n);return k<0?OTHER:COL[k]};
  const step=[900,1800,3600,7200,10800].find(st=>Math.ceil(maxV/st)<=3)||Math.ceil(maxV/3/3600)*3600,scaleTop=Math.max(step,Math.ceil(maxV/step)*step);
  const tick=v=>v>=3600?(v/3600)+' h':Math.round(v/60)+' min';
  const grid=[...Array(scaleTop/step+1)].map((_,n)=>{const v=n*step;return '<div class="wk-gl'+(v?'':' base')+'" style="bottom:'+(v/scaleTop*100)+'%"><span>'+(v?tick(v):'0')+'</span></div>'}).join('');
  const bars=ks.map((d,i)=>{const k=dkey(d),fut=d>now&&k!==tk,D=days[k];
   const parts=[];if(D){const by={};for(const [n,s2] of Object.entries(D.ex||{})){const c=colOf(n);by[c]=(by[c]||0)+s2}for(const c of [...COL,OTHER])if(by[c])parts.push([c,by[c]])}
   const segs=parts.map(([c,v])=>'<i style="height:'+(v/scaleTop*100)+'%;background:'+c+'"></i>').join('');
   return '<button type="button" class="wk-day'+(k===tk?' today':'')+(k===sel?' sel':'')+'" data-day="'+k+'"'+(fut?' disabled':'')+' title="'+esc(d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'})+(vals[i]?' · '+fmt(vals[i]):''))+'"><span class="wk-col">'+segs+'</span></button>'}).join('');
  const labs=ks.map(d=>'<span class="'+(dkey(d)===tk?'today':'')+'">'+d.toLocaleDateString(undefined,{weekday:'narrow'})+'</span>').join('');
  week.innerHTML='<div class="wk-head"><button type="button" class="wk-nav" data-w="1" aria-label="Previous week"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><h3>'+esc(title)+'</h3><button type="button" class="wk-nav" data-w="-1" aria-label="Next week"'+(back?'':' disabled')+'><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>'+
   '<div class="wk-top"><div><span>Daily average</span><b>'+fmt(avg)+'</b></div><div><span>Total</span><b>'+fmt(total)+'</b></div></div>'+
   (cmp?'<p class="wk-cmp'+(diff>=60?' up':diff<=-60?' down':'')+'">'+esc(cmp)+'</p>':'')+
   '<div class="wk-chart">'+grid+(avg?'<div class="wk-avg" style="bottom:'+(avg/scaleTop*100)+'%"><span>avg</span></div>':'')+'<div class="wk-bars">'+bars+'</div></div><div class="wk-labs">'+labs+'</div>'+
   (top.length?'<h4 class="wk-sub">By exercise</h4><div class="wk-list">'+top.map(([n,s])=>'<div class="wk-row"><span class="n"><b class="wk-dot" style="background:'+colOf(n)+'"></b>'+esc(n)+'</span><span class="bar"><i style="width:'+Math.max(3,Math.round(s/top[0][1]*100))+'%;background:'+colOf(n)+'"></i></span><span class="v">'+fmt(s)+'</span></div>').join('')+'</div>':'<p class="wk-empty">No practice this week.</p>');
 }

 // each interval's right/total over the last 30 days for one mode, the weakest first
 function ivList(days,md){
  const from=new Date();from.setDate(from.getDate()-29);const fk=dkey(from),iv={};
  for(const [d,D] of Object.entries(days))if(d>=fk&&D.ear&&D.ear[md])for(const [n,a] of Object.entries(D.ear[md].iv||{})){const x=iv[n]||(iv[n]=[0,0]);x[0]+=a[0];x[1]+=a[1]}
  const order=typeof INTERVALS!=='undefined'?INTERVALS.map(x=>x[1]):[],p=a=>a[1]?Math.round(100*a[0]/a[1]):0;
  const rows=Object.entries(iv).filter(([,a])=>a[1]>0).sort((a,b)=>p(a[1])-p(b[1])||order.indexOf(a[0])-order.indexOf(b[0]));
  if(!rows.length)return '<p class="alt-sync-p">No answers in the last 30 days.</p>';
  return rows.map(([n,a])=>{const v=p(a);return '<div class="ear-iv"><span class="n">'+esc(n)+'</span><span class="bar"><i class="'+(v<60?'lo':v<80?'mid':'hi')+'" style="width:'+Math.max(3,v)+'%"></i></span><span class="v">'+a[0]+' / '+a[1]+' · '+v+'%</span></div>'}).join('')}
 function earCard(days){
  const hv=document.querySelector('.alt-history');if(!hv)return;
  const list=Object.entries(days).filter(([,D])=>D.ear&&((D.ear.sing&&D.ear.sing.t)||(D.ear.name&&D.ear.name.t))).sort((a,b)=>a[0]<b[0]?-1:1).slice(-30);
  if(!ear){ear=document.createElement('div');ear.className='alt-hcard alt-earh';const after=hv.querySelector('.alt-dice')||hv.querySelector('.alt-hgrid');after.after(ear)}
  else{const after=hv.querySelector('.alt-dice');if(after&&ear.previousElementSibling!==after)after.after(ear)}
  if(!list.length){ear.innerHTML='<h3>Ear Training</h3><p class="alt-sync-p">No answers yet. Each day’s accuracy in Sing it and Name it shows here.</p>';return}
  const sum=(md,n)=>{let r=0,t=0;for(const [,D] of list.slice(-n)){const E=D.ear[md];if(E){r+=E.r;t+=E.t}}return t?Math.round(100*r/t)+'%<small>'+t+' answers</small>':'—'};
  const W=600,H=170,P={l:62,r:12,t:14,b:30},n=list.length;
  const X=i=>P.l+(n<2?(W-P.l-P.r)/2:i*(W-P.l-P.r)/(n-1)),Y=p=>P.t+(100-p)/100*(H-P.t-P.b);
  const line=md=>{const pts=list.map(([,D],i)=>D.ear[md]&&D.ear[md].t?[X(i),Y(100*D.ear[md].r/D.ear[md].t),D.ear[md]]:null);
   const segs=pts.filter(Boolean);if(!segs.length)return '';
   return '<path class="'+md+'" d="'+segs.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')+'"/>'+segs.map(p=>'<circle class="'+md+'" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3.5"><title>'+(md==='sing'?'Sing it':'Name it')+': '+p[2].r+' of '+p[2].t+'</title></circle>').join('')};
  const day=k=>new Date(k+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});
  ear.innerHTML='<h3>Ear Training</h3><div class="alt-dice-stats ear-h-stats"><div><span>Sing it · last 7 days</span><b>'+sum('sing',7)+'</b></div><div><span>Name it · last 7 days</span><b>'+sum('name',7)+'</b></div></div>'+
   '<svg class="alt-dice-chart ear-h-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Accuracy per day">'+
   [100,50,0].map(v=>'<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="g"/><text x="'+(P.l-6)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+v+'%</text>').join('')+
   line('sing')+line('name')+'<text x="'+P.l+'" y="'+(H-6)+'">'+day(list[0][0])+'</text><text x="'+(W-P.r)+'" y="'+(H-6)+'" text-anchor="end">'+day(list[n-1][0])+'</text></svg>'+
   '<p class="alt-sync-p">Right answers each day. <span class="alt-dice-key"><i class="sing"></i>Sing it</span> <span class="alt-dice-key"><i class="name"></i>Name it</span></p>'+
   '<h4 class="wk-sub">By interval · last 30 days</h4><div class="ear-h-ivs">'+['sing','name'].map(md=>'<div><p class="ear-h-mode">'+(md==='sing'?'Sing it':'Name it')+'</p>'+ivList(days,md)+'</div>').join('')+'</div>';
 }

 // History in three parts: Overview (week, calendar, the day), Progress (Chord Dice, Ear Training), Data (sync, back up)
 const SECK='pp-history-section';let sec='overview';try{sec=localStorage.getItem(SECK)||'overview'}catch(e){}
 function sections(){const hv=document.querySelector('.alt-history');if(!hv)return;
  let seg=hv.querySelector('.alt-hsec');
  if(!seg){seg=document.createElement('div');seg.className='alt-hsec';seg.setAttribute('role','tablist');seg.setAttribute('aria-label','History sections');
   seg.innerHTML=[['overview','Overview'],['progress','Progress'],['data','Data']].map(([k,l])=>'<button type="button" role="tab" data-sec="'+k+'">'+l+'</button>').join('');
   (hv.querySelector('.alt-h')||hv.firstElementChild).after(seg);
   seg.addEventListener('click',e=>{const b=e.target.closest('[data-sec]');if(!b)return;sec=b.dataset.sec;try{localStorage.setItem(SECK,sec)}catch(err){}sections()})}
  const of=el=>el.matches('.alt-hstats,.alt-week,.alt-hgrid')?'overview':el.matches('.alt-dice,.alt-earh')?'progress':el.matches('.alt-sync,.alt-backup')?'data':null;
  for(const el of hv.children){const k=of(el);if(k)el.classList.toggle('alt-hsec-off',k!==sec)}
  for(const b of seg.querySelectorAll('[data-sec]')){const on=b.dataset.sec===sec;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))}}
 window.ppHistorySection=k=>{sec=k;sections()};
 window.ppHistoryExtra=(days,sel)=>{weekCard(days,sel);earCard(days);sections()};
 // the sync and back-up cards come a moment later; sort them into Data when they appear
 {const hv=document.querySelector('.alt-history');if(hv)new MutationObserver(()=>sections()).observe(hv,{childList:true})}
 (function wait(n){if(window.ppHistoryDays&&document.querySelector('.alt-history .alt-hstats'))window.ppHistoryExtra(window.ppHistoryDays(),null);else if(n<100)setTimeout(()=>wait(n+1),100)})(0);
})();
