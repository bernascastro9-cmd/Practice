// Practice — the app works offline and updates itself.
// The app's own code (page, styles, scripts) comes from the network first, so a new version arrives on its own;
// without a connection the saved copy is used. Sounds and libraries are big and don't change: saved copy first.
const VERSION='pp-20261231zl';
const CORE=['./','index.html','theme.css','interface.css','fake-book.css','interface.js','fake-book.js','import-songs.js','pdf-import.js','transcribe.js','ear-identify.js','pieces.js','pieces.css','dice-progress.js','music-theory.js','dice-keys.js','dice-band.js','progressions-puzzle.js','midi-play.js','ear-progress.js','history-extra.js','favicon.svg','manifest.webmanifest','samples/manifest.json','icons/apple-touch-icon.png','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pp-')&&k!==VERSION&&k!=='pp-assets').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const isCode=u=>u.mode==='navigate'||/\.(html|js|css|webmanifest)$/.test(new URL(u.url).pathname)||new URL(u.url).pathname.endsWith('/')||/samples\/manifest\.json$/.test(u.url);
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const url=new URL(r.url);if(url.origin!==location.origin)return;
 if(r.headers.has('range'))return;
 if(isCode(r)&&!/\/vendor\//.test(url.pathname)){
  // the app's code: always ask the server whether the file changed (no-cache), the saved copy when offline
  e.respondWith((async()=>{const c=await caches.open(VERSION);
   try{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000);const res=await fetch(r.url,{signal:ctl.signal,cache:'no-cache',credentials:'same-origin'});clearTimeout(tm);if(res.ok)c.put(r,res.clone());return res}
   catch(err){const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('index.html'):null);if(hit)return hit;throw err}})());
  return}
 // sounds, libraries, icons: the saved copy first, saved the first time they are used
 e.respondWith((async()=>{const c=await caches.open('pp-assets');const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;
  const res=await fetch(r);if(res.ok&&res.status===200)c.put(r,res.clone()).catch(()=>{});return res})());
});
