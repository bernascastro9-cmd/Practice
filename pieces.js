// Repertoire — your pieces as PDF scores: a shelf of covers, the details of each piece, and a full-screen reader for the piano.
// The list lives in localStorage (pp-pieces-v1) and syncs with the rest; each PDF lives in IndexedDB on the device and,
// with sync on, in a secret Gist of its own in the person's GitHub account (up to about 7 MB, GitHub's limit for reading it back).
(function boot(tries){
'use strict';
// the app builds its tabs after the page loads: wait for them (and for History's tab, so Repertoire sits before it)
const shell=document.querySelector('.alt-shell'),nav0=shell&&shell.querySelector('.alt-tabs');
if(!nav0||!nav0.querySelector('[data-view="history"]')){if((tries||0)<200)setTimeout(()=>boot((tries||0)+1),50);return}
const nav=nav0;
const PK='pp-pieces-v1',PDL='pp-pieces-deleted',MAXSYNC=7.3e6,GFILE='score.pdf.b64',GDESC='Practice app score (do not edit)';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const STATUS=[['learning','Learning'],['polishing','Polishing'],['ready','Ready']];
const KEYS=['C major','C minor','D♭ major','C♯ minor','D major','D minor','E♭ major','E♭ minor','E major','E minor','F major','F minor','F♯ major','F♯ minor','G major','G minor','A♭ major','G♯ minor','A major','A minor','B♭ major','B♭ minor','B major','B minor'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=()=>{try{const a=JSON.parse(ls.get(PK)||'[]');return Array.isArray(a)?a.filter(p=>p&&p.id):[]}catch(e){return []}};
let pieces=load();
const save=()=>ls.set(PK,JSON.stringify(pieces));
const byId=id=>pieces.find(p=>p.id===id);
const mb=n=>n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const statusName=s=>(STATUS.find(x=>x[0]===s)||STATUS[0])[1];

// ---------- storage of the PDFs and their covers (IndexedDB) ----------
const idb=(()=>{let dbp=null;
 const open=()=>dbp||(dbp=new Promise((res,rej)=>{let r;try{r=indexedDB.open('pp-pieces',1)}catch(e){rej(e);return}
  r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('pdf'))db.createObjectStore('pdf');if(!db.objectStoreNames.contains('thumb'))db.createObjectStore('thumb')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>{dbp=null;rej(r.error)}}));
 const run=async(store,mode,fn)=>{const db=await open();return new Promise((res,rej)=>{const t=db.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>res(q?q.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
 return {get:(s,k)=>run(s,'readonly',o=>o.get(k)),put:(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),del:(s,k)=>run(s,'readwrite',o=>o.delete(k)),keys:s=>run(s,'readonly',o=>o.getAllKeys())}})();
const local=new Set();        // pieces whose PDF is on this device
const thumbs=new Map();       // id → object URL of its cover
const state={};               // id → 'up' | 'down' while a PDF moves to or from GitHub

// ---------- PDF.js (already in the app, for the Fake Book's PDF import) ----------
let libP=null;
const pdfjs=()=>libP||(libP=new Promise((res,rej)=>{const done=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';res(window.pdfjsLib)};
 if(window.pdfjsLib){done();return}const s=document.createElement('script');s.src='vendor/pdf.min.js';s.onload=done;s.onerror=()=>{libP=null;rej(new Error('PDF reader not available'))};document.head.append(s)}));
const openDoc=async blob=>(await pdfjs()).getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
async function makeThumb(id,blob){
 const doc=await openDoc(blob);try{const pg=await doc.getPage(1),v1=pg.getViewport({scale:1}),v=pg.getViewport({scale:520/v1.width});
  const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:x,viewport:v}).promise;const tb=await new Promise(r=>c.toBlob(r,'image/jpeg',.84));
  if(tb){await idb.put('thumb',id,tb);setThumb(id,tb)}return {pages:doc.numPages,ratio:v1.height/v1.width}}finally{doc.destroy()}}
function setThumb(id,blob){const old=thumbs.get(id);if(old)URL.revokeObjectURL(old);thumbs.set(id,URL.createObjectURL(blob))}

// ---------- the tab and the view ----------
const tab=document.createElement('button');tab.type='button';tab.setAttribute('role','tab');tab.dataset.view='pieces';
tab.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15.5H6.5A1.5 1.5 0 0 0 5 20z"/><path d="M5 20a1.5 1.5 0 0 0 1.5 1.5H19"/><path d="M13.6 6.6v6.2"/><circle cx="12.1" cy="13" r="1.6"/><path d="M13.6 6.6q2.2.6 2.4 2.6"/></svg>Repertoire';
const hist=nav.querySelector('[data-view="history"]');nav.insertBefore(tab,hist||null);
const view=document.createElement('section');view.className='alt-view alt-pieces';view.id='piecesView';
view.innerHTML=
 '<div class="pc-head"><div><h2 class="alt-h">Repertoire</h2><p class="pc-count" id="pcCount"></p></div>'+
 '<button type="button" class="pc-add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Add PDFs</button></div>'+
 '<div class="pc-tools"><label class="pc-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input type="search" id="pcSearch" placeholder="Search pieces" autocomplete="off"></label>'+
 '<div class="pc-seg" role="radiogroup" aria-label="Show"></div>'+
 '<label class="pc-sort"><span class="pc-vh">Sort</span><select id="pcSort"><option value="recent">Newest</option><option value="title">Title</option><option value="composer">Composer</option></select></label></div>'+
 '<div class="pc-grid" id="pcGrid"></div>'+
 '<div class="pc-empty" id="pcEmpty" hidden><div class="pc-empty-art" aria-hidden="true"><span></span><span></span><span></span></div><h3>Your repertoire starts here</h3>'+
  '<p>Add the PDFs of the pieces you play. Each one gets its cover, its details and a full-screen reader for the piano.</p><button type="button" class="pc-add pc-add-big">Add PDFs</button><p class="pc-drophint">or drop them here</p></div>'+
 '<p class="pc-none" id="pcNone" hidden>No pieces match.</p>'+
 '<input type="file" id="pcFile" accept="application/pdf,.pdf" multiple hidden>'+
 '<div class="pc-drop" aria-hidden="true"><div>Drop PDFs to add them</div></div>'+
 '<div class="pc-toast" id="pcToast" role="status" aria-live="polite"></div>';
shell.append(view);
const $=id=>document.getElementById(id);
let filter='all',query='',sortBy=ls.get('pp-pieces-sort')||'recent';$('pcSort').value=sortBy;
const toast=t=>{const e=$('pcToast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),3200)};

// selecting the tab (the other tabs reset it through the shell's own code)
const select=()=>{shell.dataset.view='pieces';nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b===tab));
 try{const s=JSON.parse(localStorage.getItem('pp-alt-shell')||'{}');s.view='pieces';localStorage.setItem('pp-alt-shell',JSON.stringify(s))}catch(e){}window.scrollTo({top:0});render()};
tab.addEventListener('click',select);
new MutationObserver(()=>tab.setAttribute('aria-selected',shell.dataset.view==='pieces')).observe(shell,{attributes:true,attributeFilter:['data-view']});
if(shell.dataset.view==='pieces')setTimeout(select,0);

// ---------- the shelf ----------
const tok=()=>ls.get('pp-sync-token');
function sorted(){const list=pieces.filter(p=>(filter==='all'||p.status===filter)&&(!query||(p.title+' '+(p.composer||'')).toLowerCase().includes(query)));
 const k=s=>String(s||'').toLocaleLowerCase();
 if(sortBy==='title')list.sort((a,b)=>k(a.title).localeCompare(k(b.title)));
 else if(sortBy==='composer')list.sort((a,b)=>(k(a.composer)||'￿').localeCompare(k(b.composer)||'￿')||k(a.title).localeCompare(k(b.title)));
 else list.sort((a,b)=>(b.added||0)-(a.added||0));return list}
function cover(p){const u=thumbs.get(p.id);
 if(u)return '<img src="'+u+'" alt="" loading="lazy" decoding="async">';
 return '<div class="pc-ph"><span class="pc-ph-c">'+esc(p.composer||'')+'</span><span class="pc-ph-t">'+esc(p.title||'Untitled')+'</span><span class="pc-ph-o" aria-hidden="true"></span></div>'}
function badge(p){if(state[p.id]==='down')return '<span class="pc-badge"><i class="pc-spin"></i>Downloading</span>';
 if(p.pdf&&!local.has(p.id)&&!p.pdf.gist)return '<span class="pc-badge">On another device</span>';
 if(!p.pdf)return '<span class="pc-badge">No PDF yet</span>';return ''}
function render(){
 const counts={all:pieces.length};for(const [s] of STATUS)counts[s]=pieces.filter(p=>p.status===s).length;
 $('pcCount').textContent=pieces.length?pieces.length+(pieces.length===1?' piece':' pieces')+(counts.ready?' · '+counts.ready+' ready to play':''):'';
 view.querySelector('.pc-seg').innerHTML=[['all','All'],...STATUS].map(([k,l])=>'<button type="button" role="radio" data-f="'+k+'" aria-checked="'+(filter===k)+'"'+(k!=='all'?' class="s-'+k+'"':'')+'>'+(k!=='all'?'<i></i>':'')+l+'<span>'+counts[k]+'</span></button>').join('');
 view.querySelector('.pc-tools').hidden=!pieces.length;view.querySelector('.pc-head .pc-add').hidden=!pieces.length;
 $('pcEmpty').hidden=!!pieces.length;
 const list=sorted();$('pcNone').hidden=!pieces.length||!!list.length;
 $('pcGrid').innerHTML=list.map(p=>{const more=[p.key,p.tempo?p.tempo+' bpm':'',p.pdf&&p.pdf.pages?p.pdf.pages+(p.pdf.pages===1?' page':' pages'):''].filter(Boolean).join(' · ');
  return '<article class="pc-card" data-id="'+p.id+'"><div class="pc-coverwrap"><button type="button" class="pc-cover" aria-label="Open '+esc(p.title)+'">'+cover(p)+badge(p)+'</button>'+
  '<button type="button" class="pc-edit" aria-label="Details of '+esc(p.title)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg></button></div>'+
  '<div class="pc-info"><h3 class="pc-title">'+esc(p.title||'Untitled')+'</h3>'+(p.composer?'<p class="pc-comp">'+esc(p.composer)+'</p>':'')+
  '<p class="pc-line"><span class="pc-status s-'+esc(p.status||'learning')+'"><i></i>'+statusName(p.status)+'</span>'+(more?'<span class="pc-more">'+esc(more)+'</span>':'')+'</p></div></article>'}).join('');
}
view.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!view.contains(t))return;
 if(t.classList.contains('pc-add'))$('pcFile').click();
 else if(t.dataset.f){filter=t.dataset.f;render()}
 else if(t.classList.contains('pc-cover'))openPiece(t.closest('.pc-card').dataset.id);
 else if(t.classList.contains('pc-edit'))openDetails(t.closest('.pc-card').dataset.id)});
$('pcSearch').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();render()});
$('pcSort').addEventListener('change',e=>{sortBy=e.target.value;ls.set('pp-pieces-sort',sortBy);render()});
$('pcFile').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)addFiles(f)});
// drop PDFs anywhere on the tab
let dragN=0;
view.addEventListener('dragenter',e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();dragN++;view.classList.add('pc-dragging')});
view.addEventListener('dragover',e=>{if(view.classList.contains('pc-dragging'))e.preventDefault()});
view.addEventListener('dragleave',()=>{if(--dragN<=0){dragN=0;view.classList.remove('pc-dragging')}});
view.addEventListener('drop',e=>{if(!view.classList.contains('pc-dragging'))return;e.preventDefault();dragN=0;view.classList.remove('pc-dragging');addFiles([...e.dataTransfer.files])});

// ---------- adding, changing, deleting ----------
const newId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const titleFrom=n=>{const t=n.replace(/\.pdf$/i,'').replace(/[_]+/g,' ').replace(/\s*-\s*/g,' – ').replace(/\s+/g,' ').trim();return t?t.charAt(0).toUpperCase()+t.slice(1):'Untitled'};
const isPdf=f=>f&&(f.type==='application/pdf'||/\.pdf$/i.test(f.name||''));
async function storePdf(id,file){const blob=new Blob([await file.arrayBuffer()],{type:'application/pdf'});await idb.put('pdf',id,blob);local.add(id);return blob}
async function addFiles(files){const pdfs=files.filter(isPdf);if(!pdfs.length){toast('Choose PDF files.');return}
 const made=[];
 for(const f of pdfs){const id=newId(),now=Date.now();const p={id,title:titleFrom(f.name),composer:'',status:'learning',key:'',tempo:'',notes:'',added:now+made.length,updated:now,pdf:{name:f.name,size:f.size,pages:0,gist:null}};
  let blob;try{blob=await storePdf(id,f)}catch(e){toast('This browser couldn’t keep the PDF. Try again outside a private window.');continue}
  pieces.push(p);made.push(p);save();render();
  try{const m=await makeThumb(id,blob);const c=byId(id);if(c&&c.pdf){c.pdf.pages=m.pages;c.pdf.ratio=m.ratio;c.updated=Date.now();save()}render()}catch(e){toast('“'+p.title+'” was added, but its first page couldn’t be read.')}}
 if(!made.length)return;
 if(made.length===1)openDetails(made[0].id,true);else toast(made.length+' pieces added. Tap ••• on each to fill in its details.');
 syncSoon()}
function change(p,fields){Object.assign(p,fields,{updated:Date.now()});save();render();syncSoon()}
async function removePiece(p){
 pieces=pieces.filter(x=>x!==p);save();
 const del=JSON.parse(ls.get(PDL)||'[]');if(!del.includes(p.id)){del.push(p.id);ls.set(PDL,JSON.stringify(del.slice(-1000)))}
 dropLocal(p.id);if(p.pdf&&p.pdf.gist)dropGist(p.pdf.gist);render();syncSoon()}
function dropLocal(id){local.delete(id);idb.del('pdf',id).catch(()=>{});idb.del('thumb',id).catch(()=>{});const u=thumbs.get(id);if(u){URL.revokeObjectURL(u);thumbs.delete(id)}}
async function replacePdf(p,file){if(!isPdf(file)){toast('Choose a PDF file.');return}
 const old=p.pdf&&p.pdf.gist;let blob;try{blob=await storePdf(p.id,file)}catch(e){toast('This browser couldn’t keep the PDF.');return}
 p.pdf={name:file.name,size:file.size,pages:0,gist:null};change(p,{});if(old)dropGist(old);
 try{const m=await makeThumb(p.id,blob);const c=byId(p.id);if(c&&c.pdf){c.pdf.pages=m.pages;c.pdf.ratio=m.ratio;change(c,{})}}catch(e){}
 const c=byId(p.id);if(c&&dlg.open&&dlg.dataset.id===c.id)fillDetails(c)}
let syncT=null;const syncSoon=()=>{if(!tok())return;clearTimeout(syncT);syncT=setTimeout(()=>{window.ppSyncNow&&window.ppSyncNow()},1500)};

// ---------- moving the PDFs to and from the person's GitHub ----------
const gh=async(path,opt={})=>{const r=await fetch('https://api.github.com'+path,{...opt,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+tok(),'X-GitHub-Api-Version':'2022-11-28',...(opt.body?{'Content-Type':'application/json'}:{})}});
 if(!r.ok)throw new Error('GitHub answered '+r.status);return r.status===204?null:r.json()};
const dropGist=id=>{if(tok())gh('/gists/'+id,{method:'DELETE'}).catch(()=>{})};
const toB64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});
const fromB64=s=>{const bin=atob(s.replace(/\s+/g,''));const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:'application/pdf'})};
let moving=false;
async function transfer(){if(moving||!tok())return;moving=true;let changed=false;
 try{for(const p of pieces.slice()){if(!p.pdf)continue;
   if(local.has(p.id)&&!p.pdf.gist&&p.pdf.size<=MAXSYNC){state[p.id]='up';refreshDetails(p);
    try{const blob=await idb.get('pdf',p.id);const g=await gh('/gists',{method:'POST',body:JSON.stringify({description:GDESC+' · '+p.title,public:false,files:{[GFILE]:{content:await toB64(blob)}}})});
     const c=byId(p.id);if(c&&c.pdf&&!c.pdf.gist){c.pdf.gist=g.id;c.updated=Date.now();save();changed=true}else dropGist(g.id)}catch(e){}finally{delete state[p.id];refreshDetails(p)}}
   else if(!local.has(p.id)&&p.pdf.gist){state[p.id]='down';render();refreshDetails(p);
    try{const g=await gh('/gists/'+p.pdf.gist);const f=g.files&&g.files[GFILE];if(!f)throw new Error('missing');
     const txt=f.truncated?await (await fetch(f.raw_url)).text():f.content;const blob=fromB64(txt);
     if(byId(p.id)){await idb.put('pdf',p.id,blob);local.add(p.id);try{await makeThumb(p.id,blob)}catch(e){}}}catch(e){console.warn('Repertoire: download failed',p.title,String(e&&e.stack||e))}finally{delete state[p.id];render();refreshDetails(p)}}}}
 finally{moving=false;if(changed)syncSoon()}}
window.ppPiecesAfterSync=transfer;
// after a sync: the merged list, without the PDFs of pieces deleted on another device
window.ppPiecesSync=()=>{pieces=load();for(const id of [...local])if(!byId(id))dropLocal(id);render();if(dlg.open){const p=byId(dlg.dataset.id);if(p)fillDetails(p);else dlg.close()}};

// ---------- details ----------
const dlg=document.createElement('dialog');dlg.className='pc-dlg';dlg.setAttribute('aria-label','Piece details');
dlg.innerHTML='<form method="dialog" class="pc-dlg-in">'+
 '<div class="pc-dlg-top"><div class="pc-dlg-cover" aria-hidden="true"></div><div class="pc-dlg-names">'+
  '<label class="pc-vh" for="pcTitle">Title</label><input id="pcTitle" class="pc-in-title" placeholder="Title" autocomplete="off">'+
  '<label class="pc-vh" for="pcComp">Composer</label><input id="pcComp" class="pc-in-comp" placeholder="Composer" autocomplete="off"></div>'+
  '<button type="submit" class="pc-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'+
 '<div class="pc-field"><span class="pc-lab">Status</span><div class="pc-seg pc-seg-st" role="radiogroup" aria-label="Status">'+STATUS.map(([k,l])=>'<button type="button" role="radio" class="s-'+k+'" data-st="'+k+'"><i></i>'+l+'</button>').join('')+'</div></div>'+
 '<div class="pc-row"><label class="pc-field"><span class="pc-lab">Key</span><select id="pcKey"><option value="">—</option>'+KEYS.map(k=>'<option>'+k+'</option>').join('')+'</select></label>'+
  '<label class="pc-field"><span class="pc-lab">Tempo</span><span class="pc-tempo"><b aria-hidden="true">♩ =</b><input id="pcTempo" type="number" inputmode="numeric" min="20" max="320" placeholder="—"></span></label></div>'+
 '<label class="pc-field"><span class="pc-lab">Notes</span><textarea id="pcNotes" rows="4" placeholder="Fingerings, tricky bars, what to practise next"></textarea></label>'+
 '<div class="pc-filebox"><div class="pc-fileinfo"><b id="pcFileName"></b><span id="pcFileMeta"></span><span class="pc-sync" id="pcSync"></span></div>'+
  '<div class="pc-filebtns"><button type="button" class="pc-open">Open score</button><button type="button" class="pc-replace">Replace PDF</button></div></div>'+
 '<div class="pc-dlg-foot"><button type="button" class="pc-del">Delete piece</button><button type="submit" class="pc-done">Done</button></div>'+
 '<input type="file" id="pcReplace" accept="application/pdf,.pdf" hidden></form>';
document.body.append(dlg);
function syncLine(p){
 if(!p.pdf)return '';
 if(state[p.id]==='up')return '<i class="pc-spin"></i>Copying to your GitHub…';
 if(state[p.id]==='down')return '<i class="pc-spin"></i>Downloading from your GitHub…';
 if(!local.has(p.id))return p.pdf.gist?'Not on this device yet. It downloads at the next sync.':'This PDF is only on another device (over 7 MB, too big to sync).';
 if(p.pdf.size>MAXSYNC)return 'Only on this device: PDFs over 7 MB can’t sync.';
 if(!tok())return 'On this device. Turn on sync in History to have it on your other devices.';
 return p.pdf.gist?'<i class="pc-ok"></i>On all your devices':'Waiting to copy to your GitHub…'}
function fillDetails(p){
 dlg.dataset.id=p.id;const u=thumbs.get(p.id);dlg.querySelector('.pc-dlg-cover').innerHTML=u?'<img src="'+u+'" alt="">':cover(p);
 const f=(id,v)=>{const e=$(id);if(editT||document.activeElement===e)return;e.value=v==null?'':v};   // never over what is being typed
 f('pcTitle',p.title);f('pcComp',p.composer);f('pcKey',p.key||'');f('pcTempo',p.tempo||'');f('pcNotes',p.notes);
 dlg.querySelectorAll('[data-st]').forEach(b=>b.setAttribute('aria-checked',b.dataset.st===(p.status||'learning')));
 $('pcFileName').textContent=p.pdf?p.pdf.name:'No PDF yet';
 $('pcFileMeta').textContent=p.pdf?[p.pdf.pages?p.pdf.pages+(p.pdf.pages===1?' page':' pages'):'',mb(p.pdf.size)].filter(Boolean).join(' · '):'';
 $('pcSync').innerHTML=syncLine(p);
 dlg.querySelector('.pc-open').hidden=!local.has(p.id);dlg.querySelector('.pc-replace').textContent=p.pdf?'Replace PDF':'Add PDF';
 const d=dlg.querySelector('.pc-del');d.textContent='Delete piece';d.classList.remove('sure')}
const refreshDetails=p=>{const c=byId(p.id);if(c&&dlg.open&&dlg.dataset.id===c.id)fillDetails(c)};
function openDetails(id,fresh){const p=byId(id);if(!p)return;fillDetails(p);dlg.showModal();if(fresh){const t=$('pcTitle');t.focus();t.select()}}
let editT=null;
const edits=()=>{editT=null;const p=byId(dlg.dataset.id);if(!p)return;const tempo=$('pcTempo').value.trim();
 change(p,{title:$('pcTitle').value.trim()||'Untitled',composer:$('pcComp').value.trim(),key:$('pcKey').value,tempo:tempo?String(Math.round(+tempo)):'',notes:$('pcNotes').value})};
dlg.addEventListener('input',e=>{if(e.target.matches('input:not([type=file]),textarea,select')){clearTimeout(editT);editT=setTimeout(edits,500)}});
dlg.addEventListener('change',e=>{if(e.target.matches('select')){clearTimeout(editT);edits()}});
dlg.addEventListener('close',()=>{if(editT){clearTimeout(editT);editT=null;edits()}});
const flush=()=>{if(editT){clearTimeout(editT);editT=null;edits()}};
dlg.addEventListener('click',e=>{if(e.target===dlg){dlg.close();return}const t=e.target.closest('button');if(!t)return;const p=byId(dlg.dataset.id);if(!p)return;
 if(t.dataset.st){if(editT){clearTimeout(editT);editT=null;edits()}change(p,{status:t.dataset.st});fillDetails(p)}
 else if(t.classList.contains('pc-open')){clearTimeout(editT);edits();dlg.close();openReader(p.id)}
 else if(t.classList.contains('pc-replace'))$('pcReplace').click();
 else if(t.classList.contains('pc-del')){if(!t.classList.contains('sure')){t.classList.add('sure');t.textContent='Delete for good?';clearTimeout(t._t);t._t=setTimeout(()=>{t.classList.remove('sure');t.textContent='Delete piece'},4000);return}
  clearTimeout(editT);editT=null;dlg.close();removePiece(p);toast('“'+p.title+'” deleted.')}});
$('pcReplace').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';const p=byId(dlg.dataset.id);if(f&&p)replacePdf(p,f)});
function openPiece(id){const p=byId(id);if(!p)return;
 if(local.has(id)){openReader(id);return}
 if(state[id]==='down'){toast('Still downloading — one moment.');return}
 openDetails(id)}

// ---------- the reader: full screen, a tap on the right turns the page ----------
const rd=document.createElement('div');rd.className='pc-reader';rd.hidden=true;rd.setAttribute('role','dialog');rd.setAttribute('aria-modal','true');rd.setAttribute('aria-label','Score');
rd.innerHTML='<div class="pc-stage" id="pcStage"></div>'+
 '<button type="button" class="pc-zone pc-zprev" aria-label="Previous page"></button><button type="button" class="pc-zone pc-zmid" aria-label="Show or hide the controls"></button><button type="button" class="pc-zone pc-znext" aria-label="Next page"></button>'+
 '<div class="pc-rbar"><button type="button" class="pc-rbtn pc-rclose" aria-label="Close score"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'+
  '<div class="pc-rtitle"><b id="pcRT"></b><span id="pcRC"></span></div><span class="pc-rpage" id="pcRP"></span>'+
  '<button type="button" class="pc-rbtn pc-rfs" aria-label="Full screen" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>'+
 '<div class="pc-rhint" id="pcRH">Tap the right side to turn the page</div>';
document.body.append(rd);
const R={doc:null,id:null,page:1,n:0,cache:new Map(),token:0,wake:null};
const spread=()=>R.n>1&&innerWidth>innerHeight*1.2&&innerWidth>=760;
const step=()=>spread()?2:1;
async function pageCanvas(num,boxW,boxH){const dpr=Math.min(window.devicePixelRatio||1,2.5),key=num+'@'+boxW+'x'+boxH+'@'+dpr;
 if(R.cache.has(key))return R.cache.get(key);
 const pr=(async()=>{const pg=await R.doc.getPage(num),v1=pg.getViewport({scale:1}),s=Math.min(boxW/v1.width,boxH/v1.height);
  const v=pg.getViewport({scale:s*dpr}),c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=Math.floor(v1.width*s)+'px';c.style.height=Math.floor(v1.height*s)+'px';
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;return c})();
 R.cache.set(key,pr);if(R.cache.size>10)R.cache.delete(R.cache.keys().next().value);return pr}
async function show(){if(!R.doc)return;const t=++R.token,two=spread(),gap=two?10:0,W=Math.floor(two?(innerWidth-gap)/2:innerWidth),H=innerHeight;
 if(two&&R.page%2===0)R.page=Math.max(1,R.page-1);
 const nums=[R.page];if(two&&R.page+1<=R.n)nums.push(R.page+1);
 const cs=await Promise.all(nums.map(n=>pageCanvas(n,W,H)));if(t!==R.token)return;
 const st=$('pcStage');st.replaceChildren(...cs.map(c=>{const w=document.createElement('div');w.className='pc-page';w.append(c);return w}));st.classList.toggle('two',two);
 $('pcRP').textContent=(nums.length>1?nums[0]+'–'+nums[1]:nums[0])+' / '+R.n;
 rd.querySelector('.pc-zprev').disabled=R.page<=1;rd.querySelector('.pc-znext').disabled=R.page+nums.length>R.n;
 for(const n of [R.page+step(),R.page+step()+1].slice(0,two?2:1))if(n<=R.n)pageCanvas(n,W,H).catch(()=>{})}   // the next page is ready before it's needed
const turn=d=>{if(!R.doc)return;const s=step(),np=R.page+d*s;if(np<1||np>R.n)return;R.page=np;show();hideHint()};
let barT=null;const bar=on=>{rd.classList.toggle('bar',on);clearTimeout(barT);if(on)barT=setTimeout(()=>rd.classList.remove('bar'),2600)};
const hideHint=()=>{if(!$('pcRH').hidden){$('pcRH').hidden=true;ls.set('pp-pieces-hint','1')}};
async function openReader(id){const p=byId(id);if(!p)return;let blob;try{blob=await idb.get('pdf',id)}catch(e){}
 if(!blob){local.delete(id);toast('The PDF isn’t on this device.');render();return}
 R.id=id;R.page=1;R.cache=new Map();$('pcRT').textContent=p.title;$('pcRC').textContent=p.composer||'';$('pcStage').replaceChildren();$('pcRP').textContent='';
 $('pcRH').hidden=!!ls.get('pp-pieces-hint');rd.hidden=false;document.documentElement.classList.add('pc-reading');bar(true);
 const fsOK=!!(rd.requestFullscreen||rd.webkitRequestFullscreen);rd.querySelector('.pc-rfs').hidden=!fsOK;
 try{history.pushState({pcReader:1},'')}catch(e){}
 try{if(navigator.wakeLock)R.wake=await navigator.wakeLock.request('screen')}catch(e){}   // keep the screen on at the piano
 try{R.doc=await openDoc(blob);R.n=R.doc.numPages;const c=byId(id);if(c&&c.pdf&&!c.pdf.pages){c.pdf.pages=R.n;save()}await show()}catch(e){closeReader();toast('This PDF couldn’t be opened.')}}
function closeReader(fromPop){if(rd.hidden)return;rd.hidden=true;document.documentElement.classList.remove('pc-reading');
 if(R.doc){R.doc.destroy();R.doc=null}R.cache=new Map();$('pcStage').replaceChildren();
 try{if(R.wake){R.wake.release();R.wake=null}}catch(e){}
 try{if(document.fullscreenElement)document.exitFullscreen();else if(document.webkitFullscreenElement)document.webkitExitFullscreen()}catch(e){}
 if(!fromPop&&history.state&&history.state.pcReader)try{history.back()}catch(e){}}
addEventListener('popstate',()=>{if(!rd.hidden)closeReader(true)});
rd.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.classList.contains('pc-znext'))turn(1);else if(t.classList.contains('pc-zprev'))turn(-1);else if(t.classList.contains('pc-zmid'))bar(!rd.classList.contains('bar'));
 else if(t.classList.contains('pc-rclose'))closeReader();
 else if(t.classList.contains('pc-rfs')){try{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else (rd.requestFullscreen||rd.webkitRequestFullscreen).call(rd)}catch(e){}bar(true)}});
// swipe left or right on a touch screen
let sx=null,sy=0;rd.addEventListener('touchstart',e=>{if(e.touches.length===1){sx=e.touches[0].clientX;sy=e.touches[0].clientY}else sx=null},{passive:true});
rd.addEventListener('touchend',e=>{if(sx==null)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;sx=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){e.preventDefault();turn(dx<0?1:-1)}});
// keys, and Bluetooth page-turner pedals (they send the arrow or page keys)
addEventListener('keydown',e=>{if(rd.hidden)return;const k=e.key;
 if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(k)){e.preventDefault();turn(1)}
 else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)){e.preventDefault();turn(-1)}
 else if(k==='Escape'){e.preventDefault();closeReader()}
 else if(k==='Home'){R.page=1;show()}else if(k==='End'){R.page=Math.max(1,R.n-(spread()?1:0));show()}},true);
rd.addEventListener('mousemove',()=>{if(matchMedia('(hover:hover)').matches)bar(true)});
let rsT=null;addEventListener('resize',()=>{if(rd.hidden)return;clearTimeout(rsT);rsT=setTimeout(()=>{R.cache=new Map();show()},150)});
document.addEventListener('visibilitychange',async()=>{if(!rd.hidden&&document.visibilityState==='visible'&&navigator.wakeLock&&!R.wake)try{R.wake=await navigator.wakeLock.request('screen')}catch(e){}});

// ---------- start: which PDFs and covers are on this device ----------
(async()=>{try{const [pk,tk]=await Promise.all([idb.keys('pdf'),idb.keys('thumb')]);for(const k of pk)local.add(k);
  for(const k of tk){if(!byId(k)){idb.del('thumb',k).catch(()=>{});continue}const b=await idb.get('thumb',k);if(b)setThumb(k,b)}
  for(const k of pk)if(!byId(k))dropLocal(k);
  // a PDF without a cover (e.g. made before the cover could be read): make it now
  for(const p of pieces)if(local.has(p.id)&&!thumbs.has(p.id)){const b=await idb.get('pdf',p.id);if(b)makeThumb(p.id,b).then(m=>{const c=byId(p.id);if(c&&c.pdf&&!c.pdf.pages){c.pdf.pages=m.pages;save()}render()}).catch(()=>{})}
 }catch(e){}render();if(tok())setTimeout(transfer,4000)})();
render();
window.ppPieces={list:()=>pieces,local:()=>[...local],open:openReader,details:openDetails,add:addFiles};
})(0);
