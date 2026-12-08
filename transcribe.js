/* Practice — Transcribe: a piano recording to a two-staff score.
   1. decodes the audio and resamples it to mono 22 050 Hz,
   2. Spotify's Basic Pitch model (Apache 2.0, runs in the browser with TensorFlow.js) finds the notes, several at once,
   3. notes that are only a louder note's overtone (an octave, a twelfth or two octaves above, at the same time) are dropped,
   4. a tempo is suggested from the gaps between note starts; notes snap to a grid and are cut at the bar line,
   5. the key is guessed from which notes sound most; notes from middle C up go to the treble staff, the rest to the bass,
   6. the result is written in ABC notation and drawn by abcjs (MIT).
   The libraries (about 3.4 MB) are only downloaded the first time a recording is transcribed. */
(()=>{'use strict';
const panel=document.getElementById('transcribePanel');if(!panel)return;
const V='vendor/';
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.append(s)});
let libs=null;
const loadLibs=()=>libs||(libs=(async()=>{if(!window.BasicPitchLib)await loadScript(V+'basic-pitch.bundle.js');if(!window.ABCJS)await loadScript(V+'abcjs-basic-min.js')})().catch(e=>{libs=null;throw e}));

panel.innerHTML=`
 <div class="tr-head"><h2>Transcribe</h2><p class="tr-sub">Listen to a recording and write it down: loop a passage, slow it down, and put the notes on the staff by clicking or by playing them.</p></div>
 <details class="tr-saved" id="trSaved" hidden><summary id="trSavedSum">My transcriptions</summary><div class="tr-saved-list" id="trSavedList"></div></details>
 <div class="tr-card tr-player">
  <label class="tr-drop tr-drop-sm" id="trDrop"><input type="file" id="trInput" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.mid,.midi,audio/midi" hidden>
   <b>Choose a recording</b><span id="trFile">or drop it here · MP3, WAV, M4A — or a MIDI file to start from</span></label>
  <div class="tr-under" id="trUnder"></div>
  <div class="tr-wave" id="trWaveBox" hidden><canvas id="trWave" height="96"></canvas><div class="tr-wave-hint">Drag on the sound to loop a passage · tap to jump there</div></div>
  <div class="tr-row tr-pctl" id="trPCtl" hidden>
   <button type="button" class="primary tr-pplay" id="trPPlay" aria-label="Play"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 3.2v13.6c0 .7.8 1.1 1.4.7l10.2-6.8c.5-.3.5-1.1 0-1.4L6.4 2.5C5.8 2.1 5 2.5 5 3.2z" fill="currentColor"/></svg></button><span class="tr-ptime" id="trPTime">0:00</span>
   <label class="tr-f tr-inline">Speed <select id="trPSpeed"><option value="1">100%</option><option value="0.9">90%</option><option value="0.8">80%</option><option value="0.75">75%</option><option value="0.7">70%</option><option value="0.6">60%</option><option value="0.5">50%</option><option value="0.4">40%</option><option value="0.3">30%</option><option value="0.25">25%</option></select></label>
   <button type="button" class="secondary" id="trPLoop" aria-pressed="false">Loop: off</button><button type="button" class="tr-link" id="trPClear" hidden>Clear loop</button>
  </div>
 </div>
 <div class="tr-prog" id="trProg" hidden><i></i></div>
 <p class="tr-status" id="trStatus"></p>
 <p class="tr-warn" id="trWarn" hidden></p>
 <div class="tr-tracks" id="trTracks" hidden></div>
 <button type="button" id="trGo" hidden disabled></button>
 <div class="tr-card tr-new" id="trNew">
  <h3>New sheet</h3>
  <div class="tr-row tr-wrap">
   <label class="tr-f">Title <input type="text" id="trNTitle" maxlength="80" placeholder="My transcription"></label>
   <label class="tr-f">Time <select id="trNMeter"><option>4/4</option><option>3/4</option><option>2/4</option><option>6/8</option></select></label>
   <label class="tr-f">Key <select id="trNKey"><option value="C">C major</option><option value="G">G major</option><option value="D">D major</option><option value="A">A major</option><option value="E">E major</option><option value="B">B major</option><option value="F#">F# major</option><option value="F">F major</option><option value="Bb">Bb major</option><option value="Eb">Eb major</option><option value="Ab">Ab major</option><option value="Db">Db major</option><option value="Gb">Gb major</option><option value="Am">A minor</option><option value="Em">E minor</option><option value="Bm">B minor</option><option value="F#m">F# minor</option><option value="C#m">C# minor</option><option value="G#m">G# minor</option><option value="Dm">D minor</option><option value="Gm">G minor</option><option value="Cm">C minor</option><option value="Fm">F minor</option><option value="Bbm">Bb minor</option><option value="Ebm">Eb minor</option></select></label>
   <label class="tr-f">Tempo <span class="tr-in"><input type="number" id="trNBpm" min="30" max="260" value="90"> bpm</span></label>
   <button type="button" class="primary" id="trNGo">Create sheet</button>
  </div>
 </div>
 <div class="tr-result" id="trResult" hidden>
  <div class="tr-bar">
   <button type="button" class="primary" id="trPlay">▶ Play</button>
   <button type="button" class="secondary" id="trShow" hidden>Show score</button>
   <button type="button" class="secondary" id="trPracticeBtn" aria-expanded="false">Practice</button>
   <details class="tr-adj tr-export"><summary>Export</summary><div class="tr-adj-body tr-export-body"><button type="button" class="secondary" data-exp="pdf">PDF (print)</button><button type="button" class="secondary" data-exp="midi">MIDI file</button><button type="button" class="secondary" data-exp="xml">MusicXML (MuseScore…)</button><button type="button" class="secondary" data-exp="fb">Chord chart → Fake Book</button><small>With your corrections.</small></div></details>
   <details class="tr-adj"><summary id="trAdjSum">Tempo · Time</summary>
    <div class="tr-adj-body"><label class="tr-f">Tempo <span class="tr-in"><input type="number" id="trBpm" min="30" max="260" step="1" value="90"> bpm</span><small id="trBpmHint"></small></label>
     <label class="tr-f" hidden>Start at <span class="tr-in"><input type="number" id="trStart0" min="0" step="0.1" value="0"> s</span><small id="trStartHint"></small></label>
     <label class="tr-f">Key <select id="trKey"><option value="C">C major</option><option value="G">G major</option><option value="D">D major</option><option value="A">A major</option><option value="E">E major</option><option value="B">B major</option><option value="F#">F# major</option><option value="F">F major</option><option value="Bb">Bb major</option><option value="Eb">Eb major</option><option value="Ab">Ab major</option><option value="Db">Db major</option><option value="Gb">Gb major</option><option value="Am">A minor</option><option value="Em">E minor</option><option value="Bm">B minor</option><option value="F#m">F# minor</option><option value="C#m">C# minor</option><option value="G#m">G# minor</option><option value="Dm">D minor</option><option value="Gm">G minor</option><option value="Cm">C minor</option><option value="Fm">F minor</option><option value="Bbm">Bb minor</option><option value="Ebm">Eb minor</option></select></label>
     <label class="tr-f">Time <select id="trMeter"><option value="4/4">4/4</option><option value="3/4">3/4</option><option value="2/4">2/4</option><option value="6/8">6/8</option></select></label>
     <button type="button" class="tr-link" id="trNewSheet">New sheet…</button></div>
   </details>
  </div>
  <div class="tr-entry" id="trEntry">
   <div class="tr-durs" role="radiogroup" aria-label="Note value"><button type="button" data-dur="16" title="Whole note (7)" aria-label="Whole note"><svg viewBox="-60 -1100 720 1300" height="30" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M195 -102C167 -102 148 -94 135 -69C122 -44 104 20 103 47C101 74 111 90 135 98C147 102 163 104 178 104C206 104 224 98 238 71C252 44 270 -20 270 -45C270 -94 236 -102 195 -102ZM187 136C49 136 0 66 0 1C0 -64 49 -134 187 -134C325 -134 373 -64 373 1C373 66 325 136 187 136Z"/></svg></button><button type="button" data-dur="8" title="Half note (6)" aria-label="Half note"><svg viewBox="-60 -1100 720 1300" height="30" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M300 102C279 122 248 133 213 133C116 133 0 52 0 -41C0 -84 31 -132 112 -132C216 -132 325 -47 325 41V875H300ZM75 -85C42 -85 35 -58 35 -49C35 0 203 86 250 86C274 86 290 72 290 50C290 0 121 -85 75 -85Z"/></svg></button><button type="button" data-dur="4" class="on" title="Quarter note (5)" aria-label="Quarter note"><svg viewBox="-60 -1100 720 1300" height="30" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M300 875V103C279 123 248 134 213 134C116 134 0 52 0 -40C0 -83 31 -131 112 -131C216 -131 325 -46 325 42V875Z"/></svg></button><button type="button" data-dur="2" title="Eighth note (4)" aria-label="Eighth note"><svg viewBox="-60 -1100 720 1300" height="30" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M325 630C438 576 549 431 549 302C549 230 530 156 504 84C502 78 500 73 500 69C500 63 505 59 511 59C517 59 523 63 527 70C577 159 589 273 589 334C589 463 522 539 510 558C498 577 418 681 391 723C353 780 336 837 335 841C334 844 325 879 325 880C324 884 318 888 313 888C306 888 300 882 300 875V101C279 121 248 132 213 132C116 132 0 50 0 -42C0 -85 31 -133 112 -133C216 -133 325 -48 325 40Z"/></svg></button><button type="button" data-dur="1" title="Sixteenth note (3)" aria-label="Sixteenth note"><svg viewBox="-60 -1100 720 1300" height="30" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M579 405C579 457 565 504 531 549C484 610 433 662 395 717C357 772 332 864 329 875C328 882 326 887 315 887C303 887 300 881 300 875V101C279 121 248 132 213 132C116 132 0 50 0 -42C0 -85 31 -133 112 -133C216 -133 325 -48 325 40V480C414 432 521 318 521 211C521 171 512 121 498 84C496 79 494 74 494 68C494 62 499 56 506 56C513 56 517 64 521 70C539 98 565 152 565 208C565 237 563 261 560 282C570 319 579 356 579 405ZM534 364C526 380 517 392 509 404C482 439 452 470 403 519C369 554 343 591 336 639C387 639 452 570 487 523C527 472 535 431 535 393C535 383 535 373 534 364Z"/></svg></button></div>
   <button type="button" class="tr-tog" id="trDot" aria-pressed="false" title="Dotted (.)" aria-label="Dotted"><svg viewBox="-20 -70 140 140" height="9" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M0 0C0 -28 22 -50 50 -50C78 -50 100 -28 100 0C100 28 78 50 50 50C22 50 0 28 0 0Z"/></svg></button>
   <span class="tr-accs" role="group" aria-label="Accidental"><button type="button" class="tr-tog" data-acc="1" title="Sharp (↑ also raises a half step)" aria-label="Sharp"><svg viewBox="-30 -364 304 727" height="22" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M78 74 167 92V-73L78 -92ZM233 105C239 106 244 113 244 119V178C244 186 238 192 230 192H228L195 185V334H167V179L78 161V302H50V155L11 147C5 146 0 139 0 133V75C0 67 6 61 14 61H17L50 68V-97L11 -105C5 -106 0 -113 0 -119V-177C0 -185 6 -191 14 -191H17L50 -184V-333H78V-178L167 -160V-301H195V-154L233 -147C239 -146 244 -139 244 -133V-74C244 -66 238 -60 230 -60H228L195 -67V98Z"/></svg></button><button type="button" class="tr-tog" data-acc="-1" title="Flat" aria-label="Flat"><svg viewBox="-30 -483 263 689" height="22" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M132 40C132 -39 91 -81 33 -127L36 68C38 77 53 106 93 106C129 106 132 72 132 51ZM120 155C70 155 41 124 36 118L40 439C40 447 34 453 26 453H14C6 453 0 447 0 439L5 -162C5 -170 11 -176 19 -176C21 -176 25 -175 27 -174C113 -131 203 -49 203 54C203 106 179 155 120 155Z"/></svg></button><button type="button" class="tr-tog" data-acc="0" title="Natural" aria-label="Natural"><svg viewBox="-30 -355 231 708" height="22" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M28 -97V67L144 100V-65ZM166 183C164 185 161 186 158 186C157 186 155 185 154 185L28 150V325H0V-170C0 -178 6 -183 14 -183H18L144 -148V-323H171V172C171 176 169 181 166 183Z"/></svg></button></span>
   <button type="button" class="secondary tr-restbtn" id="trRest" title="Rest (0)"><svg viewBox="-30 -431 295 792" height="22" aria-hidden="true" focusable="false"><path transform="scale(1,-1)" fill="currentColor" d="M230 -166C229 -165 227 -163 224 -159L109 -17C108 -16 107 -13 107 -11C107 -8 108 -4 109 -2L211 152C212 154 213 157 213 159V168C213 171 212 174 210 176L48 395C48 395 44 401 38 401C35 401 33 400 30 398C26 395 25 391 25 388C25 382 28 377 28 377L104 273C106 270 107 266 107 261C107 257 106 252 104 249L3 95C2 93 1 89 1 87V78C1 75 2 72 4 70L116 -69C112 -68 103 -66 91 -66C40 -66 0 -108 0 -159C0 -173 3 -187 11 -198C32 -230 107 -325 107 -325C107 -325 112 -331 119 -331C121 -331 123 -331 125 -329C130 -325 132 -321 132 -317C132 -313 130 -310 129 -308C126 -303 94 -245 94 -245C94 -245 87 -231 87 -213C87 -181 111 -155 143 -155C156 -155 167 -159 175 -164L214 -189C214 -189 218 -191 222 -191C226 -191 229 -190 232 -186C234 -182 235 -180 235 -177C235 -174 234 -172 232 -169Z"/></svg><span>Rest</span></button>
   <button type="button" class="tr-tog" id="trChord" aria-pressed="false" title="Add to the previous chord (or Shift + letter)">Chord</button>
   <button type="button" class="tr-tog tr-tiebtn" id="trTie" title="Tie to the next note of the same pitch (+)" aria-label="Tie"><svg viewBox="0 0 40 20" width="30" height="15" aria-hidden="true"><path d="M3 6 Q20 22 37 6 Q20 15 3 6Z" fill="currentColor"/></svg></button>
   <button type="button" class="tr-tog" id="trKbBtn" aria-pressed="false">Keyboard</button>
   <span class="tr-cur"><button type="button" class="tr-link" id="trCurL" aria-label="Cursor back">◀</button><span id="trCurTxt">Next: bar 1, beat 1</span><button type="button" class="tr-link" id="trCurR" aria-label="Cursor forward">▶</button></span>
  </div>
  <div class="tr-keys tr-ekeys" id="trEKeys" hidden></div>
  <div class="tr-scorebox" id="trScoreBox">
   <p class="tr-hint" id="trEditHint">Type <b>A–G</b> to write notes at the blue cursor (Shift + letter adds to the chord), <b>3–7</b> for the note value, <b>0</b> for a rest — or click on the staff, or play them. Click a rest (or a bar) to write from there; select a rest or a note and pick a value to change its length; <b>+</b> ties; click above or below a note to add to its chord. Drag a note to move it; ⌘Z undoes.</p>
   <div class="tr-edit" id="trEdit" hidden>
    <div class="tr-chips" id="trChips"></div>
    <div class="tr-edit-btns"><button type="button" class="secondary" data-ed="shorter" title="Shorter">◀ Shorter</button><button type="button" class="secondary" data-ed="longer" title="Longer">Longer ▶</button><button type="button" class="secondary" data-ed="add" title="Add a note">+ Note</button><button type="button" class="secondary tr-danger" data-ed="delete">Delete</button><button type="button" class="secondary" data-ed="undo" id="trUndo" disabled>Undo</button><button type="button" class="tr-link" data-ed="close">Done</button></div>
   </div>
   <div class="tr-score" id="trScore"></div>
   <p class="tr-statusline" id="trSL"></p>
  </div>
  <div class="tr-practice" id="trPractice" hidden>
   <div class="tr-mode" role="radiogroup" aria-label="What to practise"><button type="button" data-mode="melody" class="on">Melody</button><button type="button" data-mode="bass">Bass</button><button type="button" data-mode="chords">Chords</button><button type="button" data-mode="rhythm">Rhythm</button></div>
   <div class="tr-row"><span class="tr-lab">Bars</span><select id="trFrom"></select><span class="tr-lab">to</span><select id="trTo"></select>
    <select id="trSpeed" aria-label="Speed"><option value="1">100%</option><option value="0.75">75%</option><option value="0.5">50%</option></select>
    <button type="button" class="secondary" id="trListen">▶ Listen</button></div>
   <div class="tr-row"><button type="button" class="primary" id="trStart">Play the melody yourself</button><button type="button" class="secondary" id="trHint" disabled>Hint</button><button type="button" class="secondary" id="trReveal" disabled>Answer</button></div>
   <div class="tr-dots" id="trDots"></div>
   <p class="tr-status" id="trPStatus"></p>
   <div class="tr-keys" id="trKeys"></div>
   <div class="tr-qual" id="trQual" hidden></div>
   <button type="button" class="tr-tap" id="trTap" hidden>Tap</button>
  </div>
 </div>`;
const $=id=>document.getElementById(id);
let engine=(()=>{try{return localStorage.getItem('pp-tr-engine')||'piano'}catch(e){return 'piano'}})(),kong=null,audio16=null,pianoStart=0,startTouched=false,audio=null,notesRaw=null,fileName='',written=null,playing=null,playTimer=null,fileURL=null,last=null,visual=null,follow=null;
// while Play plays, the notes sounding light up in the score and the page follows them
const clearLit=()=>{for(const el of document.querySelectorAll('#trScore .tr-now'))el.classList.remove('tr-now')};
const stopPlay=()=>{if(playing){playing.stop();playing=null}clearTimeout(playTimer);if(follow){try{follow.stop()}catch(e){}follow=null}clearLit();const b=$('trPlay');if(b)b.textContent='▶ Play'};
function startFollow(delay){
 if(!visual||!window.ABCJS||!window.ABCJS.TimingCallbacks)return;
 follow=new window.ABCJS.TimingCallbacks(visual,{qpm:last.bpm,eventCallback:ev=>{clearLit();if(!ev)return;let first=null;
  for(const group of ev.elements||[])for(const el of group){el.classList.add('tr-now');if(!first)first=el}
  if(first){const r=first.getBoundingClientRect(),vh=innerHeight;if(r.top<90||r.bottom>vh-40)first.scrollIntoView({block:'center',behavior:'smooth'})}}});
 setTimeout(()=>{if(follow)follow.start()},Math.max(0,delay*1000));
}
const status=t=>{$('trStatus').textContent=t};
const prog=p=>{const b=$('trProg');b.hidden=p===null;if(p!==null)b.firstElementChild.style.width=Math.round(p*100)+'%'};

// drop a file on the box (computer)
{const d=$('trDrop');d.addEventListener('dragover',e=>{e.preventDefault();d.classList.add('over')});d.addEventListener('dragleave',()=>d.classList.remove('over'));
 d.addEventListener('drop',e=>{e.preventDefault();d.classList.remove('over');const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)readFile(f)})}
$('trInput').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(f)readFile(f)});
async function readFile(f){
 if(!f)return;startTouched=false;pianoStart=0;if(/\.midi?$/i.test(f.name)||/midi/.test(f.type)){return readMidiFile(f)}
 if(engine==='midi'){engine=engineBefore||'piano';engineBefore=null;midiNotes=null;$('trTracks').hidden=true}
 loadAudio(f);
}
// the model choice (remembered)
let engineNote='';
function setEngine(e,quiet){engine=e;try{if(!quiet)localStorage.setItem('pp-tr-engine',e)}catch(_){}for(const b of document.querySelectorAll('.tr-engine button')){const on=b.dataset.e===e;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))}const c=$('trCredit');if(c)c.hidden=e!=='piano'}
if(window.__trNoPiano){const pb=document.querySelector('.tr-engine [data-e="piano"]');if(pb){pb.disabled=true;pb.title='The piano model works on the published app (GitHub site)'}engine='fast'}
setEngine(engine,true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tr-engine button');if(!b||b.disabled||b.dataset.e===engine)return;setEngine(b.dataset.e);if(audio){$('trGo').disabled=false;$('trGo').click()}});
// a page can offer an example recording (the preview does)
if(window.__trExample){const x=document.createElement('button');x.type='button';x.className='tr-link';x.textContent='Try the example';$('trUnder').append(x);
 x.addEventListener('click',()=>{try{const ex=window.__trExample,m=/^data:([^;]+);base64,(.*)$/.exec(ex.url);let b;   // decoded here: published pages don't allow fetching it
  if(m){const s=atob(m[2]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);b=new Blob([u],{type:m[1]})}
  readFile(b?new File([b],ex.name,{type:b.type}):null)}catch(e){status('Could not load the example.')}})}
// ===== Piano model: Kong et al. (ByteDance), "High-resolution piano transcription with pedals by regressing onset and offset
// times" (2021), weights CC BY 4.0 — ONNX conversion of the note model, run with ONNX Runtime Web (MIT) =====
// two ONNX conversions of the same Kong note model: first the one its makers run in the browser with ONNX Runtime Web
// (musicnote.app: the model plus its weights in a separate file), then the Pianino one (a single file)
const HF='https://huggingface.co/';
const KONG_SOURCES=window.__kongSources||(window.__kongModelURL?[{name:'test',model:window.__kongModelURL}]:[
 {name:'musicnote',model:HF+'baroned/musicnote-ondevice-models/resolve/main/piano_kong.onnx',data:HF+'baroned/musicnote-ondevice-models/resolve/main/piano_kong.onnx.data',dataPath:'piano_kong.onnx.data'},
 {name:'pianino',model:HF+'Clement11800/pianino-model/resolve/main/piano-notes-v1.onnx'}]);
const KONG_URL=KONG_SOURCES[0].model;
const SEG=160000,HOP=80000;   // 10 s at 16 kHz, half-overlapping, as the authors do
// Kong et al. post-processing, ported line by line from piano_transcription_inference (utilities.py, piano_vad.py)
function binarize(reg,frames,K,thr,nb){const bin=new Uint8Array(frames*K),sh=new Float32Array(frames*K);
 for(let k=0;k<K;k++)for(let n=nb;n<frames-nb;n++){const x=i=>reg[i*K+k];if(!(x(n)>thr))continue;let mono=true;
  for(let i=0;i<nb;i++){if(x(n-i)<x(n-i-1))mono=false;if(x(n+i)<x(n+i+1))mono=false}
  if(!mono)continue;bin[n*K+k]=1;sh[n*K+k]=x(n-1)>x(n+1)?(x(n+1)-x(n-1))/(x(n)-x(n+1))/2:(x(n+1)-x(n-1))/(x(n)-x(n-1))/2}
 return [bin,sh]}
function detect(frame,onB,onS,offB,offS,vel,frames,K,k,fthr){const out=[];let bgn=null,fd=null,oo=null;
 for(let i=0;i<frames;i++){
  if(onB[i*K+k]===1){if(bgn!==null&&bgn!==0){const fin=Math.max(i-1,0);out.push([bgn,fin,onS[bgn*K+k],0,vel[bgn*K+k]]);fd=null;oo=null}bgn=i}
  if(bgn!==null&&bgn!==0&&i>bgn){
   if(frame[i*K+k]<=fthr&&fd===null)fd=i;
   if(offB[i*K+k]===1&&oo===null)oo=i;
   if(fd!==null){const fin=(oo!==null&&oo-bgn>fd-oo)?oo:fd;out.push([bgn,fin,onS[bgn*K+k],offS[fin*K+k],vel[bgn*K+k]]);bgn=null;fd=null;oo=null}
   if(bgn!==null&&(i-bgn>=600||i===frames-1)){const fin=i;out.push([bgn,fin,onS[bgn*K+k],offS[fin*K+k],vel[bgn*K+k]]);bgn=null;fd=null;oo=null}}}
 return out}
function decode(o,frames,K=88,fps=100,begin=21,on=.3,off=.3,fthr=.1){
 const [onB,onS]=binarize(o.onset,frames,K,on,2),[offB,offS]=binarize(o.offset,frames,K,off,4);const notes=[];
 for(let k=0;k<K;k++)for(const t of detect(o.frame,onB,onS,offB,offS,o.velocity,frames,K,k,fthr))notes.push({pitchMidi:k+begin,startTimeSeconds:(t[0]+t[2])/fps,durationSeconds:Math.max(.01,(t[1]+t[3])/fps-(t[0]+t[2])/fps),amplitude:t[4]});
 return notes.sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds||a.pitchMidi-b.pitchMidi)}


async function kongModelBytes(onProg,url=KONG_URL){
 let cache=null;try{cache=await caches.open('pp-models-v1');const hit=await cache.match(url);if(hit)return new Uint8Array(await hit.arrayBuffer())}catch(e){}
 const r=await fetch(url);if(!r.ok)throw new Error('the piano model could not be downloaded ('+r.status+')');
 const total=Number(r.headers.get('content-length'))||98689388;const rd=r.body&&r.body.getReader?r.body.getReader():null;let got=0;const parts=[];
 if(rd){for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProg(Math.min(1,got/total))}}else parts.push(new Uint8Array(await r.arrayBuffer()));
 const buf=new Uint8Array(parts.reduce((a,b)=>a+b.length,0));let o=0;for(const p of parts){buf.set(p,o);o+=p.length}
 try{if(cache)await cache.put(url,new Response(buf,{headers:{'content-type':'application/octet-stream'}}))}catch(e){}
 return buf;
}
let kongSession=null;
async function kongNotes(){
 if(!window.ort){await loadScript(V+'onnx/ort.wasm.min.js')}
 const ort=window.ort;ort.env.wasm.wasmPaths=new URL(V+'onnx/',location.href).href;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
 if(!kongSession){
  // each conversion in turn (download once, cached), then start it; starting shows the seconds, offers the fast model, gives up after 90 s
  let secs=0,phase='',skip=null;const skipped=new Promise(res=>{skip=res});
  const sk=document.createElement('button');sk.type='button';sk.className='tr-link';sk.textContent='Use the fast model';sk.addEventListener('click',()=>skip('you chose the fast model'));$('trUnder').append(sk);
  const tick=setInterval(()=>{if(phase!=='start')return;secs++;status('Starting the piano model… '+secs+' s');if(secs>=90)skip('it took more than 90 seconds to start on this device')},1000);
  const dl=p=>{prog(p*.5);status('Downloading the piano model… '+Math.round(p*100)+'%')};
  const tryAll=async()=>{let last=null;
   for(const src of KONG_SOURCES){
    try{phase='dl';status('Downloading the piano model (about 99 MB, only the first time)…');prog(0);
     const model=await kongModelBytes(dl,src.model),data=src.data?await kongModelBytes(dl,src.data):null;
     const ext=data?{externalData:[{path:src.dataPath,data}]}:{};
     phase='start';secs=0;status('Starting the piano model…');
     try{return await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all',...ext})}
     catch(e1){status('Starting the piano model (saving memory)…');return await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'disabled',enableCpuMemArena:false,enableMemPattern:false,...ext})}
    }catch(e){last=e}   // on to the next conversion
   }
   const m=String(last&&last.message||last);throw new Error(/^\d+$/.test(m.trim())?'it could not start in this browser (engine error '+m.trim()+')':m)};
  try{kongSession=await Promise.race([tryAll(),skipped.then(why=>{throw new Error(why)})])}
  finally{clearInterval(tick);sk.remove()}}
 const s=kongSession,inName=s.inputNames[0],outs=s.outputNames;
 const pick=(word,i)=>outs.find(n=>n.toLowerCase().includes(word)&&!n.toLowerCase().includes('pedal'))||outs[i];
 const names={onset:pick('onset',0),offset:pick('offset',1),frame:pick('frame',2),velocity:pick('velocity',3)};
 // audio at 16 kHz, padded to whole segments
 const x=audio16,len=Math.max(SEG,Math.ceil(x.length/SEG)*SEG),pad=new Float32Array(len);pad.set(x);
 const starts=[];for(let p=0;p+SEG<=len;p+=HOP)starts.push(p);
 const segs=[];
 for(let i=0;i<starts.length;i++){status('Listening for notes… '+Math.round(i/starts.length*100)+'%');prog(.5+.5*i/starts.length);
  let r;try{r=await s.run({[inName]:new ort.Tensor('float32',pad.subarray(starts[i],starts[i]+SEG),[1,SEG])})}catch(e){const m=String(e&&e.message||e);throw new Error(/^\d+$/.test(m.trim())?'this device ran out of memory for it — try it on a computer':m)}
  segs.push({onset:r[names.onset].data,offset:r[names.offset].data,frame:r[names.frame].data,velocity:r[names.velocity].data})}
 // stitch the segments back together: drop each one's extra last frame, keep the middle half (the first and last keep their outer quarter)
 const K=88,F=segs[0].frame.length/K,keep=[];
 if(segs.length===1)keep.push([0,0,F]);else{const L=F-1,q=Math.round(L*.25),h=Math.round(L*.75);segs.forEach((_,i)=>keep.push([i,i===0?0:q,i===segs.length-1?L:h]))}
 const total=keep.reduce((a,[,b,e])=>a+e-b,0),o={onset:new Float32Array(total*K),offset:new Float32Array(total*K),frame:new Float32Array(total*K),velocity:new Float32Array(total*K)};
 let at=0;for(const [i,b,e] of keep){for(const key of ['onset','offset','frame','velocity'])o[key].set(segs[i][key].subarray(b*K,e*K),at*K);at+=e-b}
 return decode(o,total);
}
// sensitivity: thresholds for a note start and a sounding note, and how strict the overtone filter is
const SENS=[{on:.8,fr:.45,h:.75},{on:.75,fr:.4,h:.7},{on:.7,fr:.3,h:.6},{on:.6,fr:.28,h:.5},{on:.5,fr:.25,h:0}];
$('trGo').addEventListener('click',async()=>{
 if(!audio)return;$('trGo').disabled=true;
 try{
  status('Getting ready (the first time downloads about 3 MB)…');prog(0);await loadLibs();
  const L=window.BasicPitchLib;
  if(engine==='midi'){prog(null);status('');render();return}
  if(engine==='piano'&&!kong){try{kong=await kongNotes()}catch(err){kong=null;engineNote='The piano model could not run, so the fast one was used. Reason: '+(err&&err.message||err);try{console.error('Piano model:',err)}catch(_){}setEngine('fast',true)}}
  if(engine==='fast'&&!notesRaw){status('Listening for notes…');
      const bp=new L.BasicPitch(window.__bpModel||V+'basic-pitch-model/model.json');const frames=[],onsets=[],contours=[];   // a page may hand over the model already loaded
   await bp.evaluateModel(audio,(f,o,c)=>{frames.push(...f);onsets.push(...o);contours.push(...c)},p=>{prog(p);status('Listening for notes… '+Math.round(p*100)+'%')});
   notesRaw={frames,onsets,contours}}
  prog(null);status('');render();
  // say which model wrote the score; if the piano model failed, keep its reason in plain view
  const w=$('trWarn');if(engineNote){w.textContent=engineNote;w.hidden=false;engineNote=''}else w.hidden=true;
 }catch(err){prog(null);const m=String(err&&err.message||err);status(/Could not load vendor\//.test(m)?'Transcribe needs the published app (the GitHub site): the transcription model isn’t available here.':'Could not transcribe: '+m)}
 finally{$('trGo').disabled=!audio}
});
$('trMeter').addEventListener('change',()=>sheetSettings('meter'));
$('trBpm').addEventListener('change',()=>sheetSettings('bpm'));
$('trKey').addEventListener('change',()=>sheetSettings('key'));

function pickNotes(){
 if(engine==='midi'&&midiNotes)return midiNotes;   // notes from an imported MIDI file, as they are
 if(engine==='piano'&&kong)return kong.filter(n=>n.pitchMidi>=21&&n.pitchMidi<=108);   // the piano model's own notes, as its authors decode them
 const L=window.BasicPitchLib,S=SENS[2];   // the setting that found every note with the fewest extra ones in testing
 let ns=L.noteFramesToTime(L.addPitchBendsToNoteEvents(notesRaw.contours,L.outputToNotesPoly(notesRaw.frames,notesRaw.onsets,S.on,S.fr,8,true,null,null,true)));
 // a note keeps going while the model still hears it a little (its frame value stays above 0.2): long notes then last as long as
 // they really do (tested: 84% → 98% of the true length, no extra notes)
 {const FPx=22050/256;ns=ns.map(n=>{const k=n.pitchMidi-21;let f=Math.round((n.startTimeSeconds+n.durationSeconds)*FPx);while(f<notesRaw.frames.length&&notesRaw.frames[f][k]>.2)f++;return {...n,durationSeconds:Math.max(n.durationSeconds,f/FPx-n.startTimeSeconds)}})}
 if(S.h)ns=ns.filter(n=>!ns.some(m=>m!==n&&[12,19,24].includes(n.pitchMidi-m.pitchMidi)&&Math.abs(m.startTimeSeconds-n.startTimeSeconds)<.08&&n.amplitude<m.amplitude*S.h));
 // a note that is the same pitch as one struck less than 0.8 s before, without a clear new attack (the model's own onset
 // strength), is that note still ringing, not a new one
 const FPS=22050/256,attack=n=>{const f=Math.round(n.startTimeSeconds*FPS),k=n.pitchMidi-21;let m=0;for(let d=-2;d<=2;d++){const row=notesRaw.onsets[f+d];if(row&&row[k]>m)m=row[k]}return m};
 ns=ns.map(n=>({...n})).sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds);const kept=[];
 for(const n of ns){let prev=null;for(let i=kept.length-1;i>=0;i--){const m=kept[i];if(n.startTimeSeconds-m.startTimeSeconds>=.8)break;if(m.pitchMidi===n.pitchMidi&&n.startTimeSeconds>m.startTimeSeconds+.03){prev=m;break}}
  if(prev&&attack(n)<.75)prev.durationSeconds=Math.max(prev.durationSeconds,n.startTimeSeconds+n.durationSeconds-prev.startTimeSeconds);else kept.push(n)}
 ns=kept;
 return kept.filter(n=>n.pitchMidi>=21&&n.pitchMidi<=108).sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds||a.pitchMidi-b.pitchMidi);
}
// a tempo from the gaps between note starts (the most common gap, folded into 60–180 bpm)
function guessTempo(ns){
 const starts=[];for(const n of ns)if(!starts.length||n.startTimeSeconds-starts[starts.length-1]>.06)starts.push(n.startTimeSeconds);
 if(starts.length<4)return null;
 // how well the note starts fall on the beats (and half beats) of a tempo; when twice or half a tempo fits as well,
 // the one nearer the most common tempos (around 100 bpm) wins
 const score=bpm=>{const b=60/bpm;let s=0;for(let i=1;i<starts.length;i++){const d=(starts[i]-starts[0])/b*2;s+=Math.exp(-Math.pow((d-Math.round(d))*3,2))}return s/(starts.length-1)};
 const prior=bpm=>Math.exp(-Math.pow(Math.log(bpm/100)/0.45,2)/2);
 let best=90,bs=-1;for(let bpm=50;bpm<=200;bpm+=1){const s=score(bpm)*(.55+.45*prior(bpm));if(s>bs){bs=s;best=bpm}}
 return best;
}
// key from the pitch classes (Krumhansl–Schmuckler); returns the ABC key and whether to spell with flats
const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const KEYS_MAJ=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'],KEYS_MIN=['Am','Bbm','Bm','Cm','C#m','Dm','D#m','Em','Fm','F#m','Gm','G#m'];
const FLAT_MAJ=new Set([1,3,5,6,8,10]);
function guessKey(ns){
 const h=new Array(12).fill(0);for(const n of ns)h[n.pitchMidi%12]+=n.durationSeconds*(n.amplitude||.5);
 const corr=(p,t)=>{const mx=h.reduce((a,b)=>a+b,0)/12,mt=p.reduce((a,b)=>a+b,0)/12;let a=0,b=0,c=0;for(let i=0;i<12;i++){const x=h[(i+t)%12]-mx,y=p[i]-mt;a+=x*y;b+=x*x;c+=y*y}return a/Math.sqrt(b*c||1)};
 let best={k:'C',flats:false,s:-2};
 for(let t=0;t<12;t++){const s=corr(MAJ,t);if(s>best.s)best={k:KEYS_MAJ[t],flats:FLAT_MAJ.has(t),s,tonic:t,mode:'maj'}
  const m=corr(MIN,t);if(m>best.s)best={k:KEYS_MIN[(t+3)%12],flats:FLAT_MAJ.has((t+3)%12),s:m,tonic:t,mode:'min'}}
 // a major key and its relative minor share their notes: when the two score close, the bass decides (first chord, last chord, most-heard bass note)
 {const majT=best.mode==='maj'?best.tonic:(best.tonic+3)%12,minT=(majT+9)%12,sMaj=corr(MAJ,majT),sMin=corr(MIN,minT);
  if(Math.abs(sMaj-sMin)<.3&&ns.length){const sorted=ns.slice().sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds),g=(t0)=>sorted.filter(n=>Math.abs(n.startTimeSeconds-t0)<.12);
   const first=g(sorted[0].startTimeSeconds),lastT=sorted[sorted.length-1].startTimeSeconds,lastG=sorted.filter(n=>n.startTimeSeconds>lastT-1.2);
   const lowOf=list=>list.reduce((a,b)=>b.pitchMidi<a.pitchMidi?b:a).pitchMidi%12,bw=new Array(12).fill(0);for(const n of ns)if(n.pitchMidi<55)bw[n.pitchMidi%12]+=n.durationSeconds;
   const votes=[lowOf(first),lowOf(first),lowOf(lastG),bw.indexOf(Math.max(...bw))];const lastBass=lowOf(lastG),vMin=votes.filter(v=>v===minT).length+(lastBass===(minT+7)%12?1:0),vMaj=votes.filter(v=>v===majT).length+(lastBass===(majT+7)%12?1:0);   // ending on the dominant points to its key   // the first chord's bass counts twice
   if(vMin>vMaj&&best.mode==='maj')best={k:KEYS_MIN[(minT+3)%12],flats:FLAT_MAJ.has(majT),s:sMin,tonic:minT,mode:'min'};
   else if(vMaj>vMin&&best.mode==='min')best={k:KEYS_MAJ[majT],flats:FLAT_MAJ.has(majT),s:sMaj,tonic:majT,mode:'maj'}}}
 // the key's own accidentals, as a map pitch class -> 'sharp'|'flat'
 const ORDER_S=[5,0,7,2,9,4,11],ORDER_F=[11,4,9,2,7,0,5];
 const majTonic=best.mode==='maj'?best.tonic:(best.tonic+3)%12;
 const COUNT={0:0,7:1,2:2,9:3,4:4,11:5,6:6,5:-1,10:-2,3:-3,8:-4,1:-5};let n=COUNT[majTonic];if(n===undefined)n=0;if(n===6&&best.flats)n=-6;
 const sig={};if(n>0)for(let i=0;i<n;i++)sig[ORDER_S[i]]='sharp';else for(let i=0;i<-n;i++)sig[ORDER_F[i]]='flat';
 return {abc:best.k,flats:n<0||best.flats,sig};
}
const LETTERS_S=[['C',0],['C',1],['D',0],['D',1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['A',1],['B',0]];
const LETTERS_F=[['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
const NAT={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
// one note in ABC, keeping track of the accidentals already written in this bar
function abcPitch(midi,key,state,letter){
 let L,alt,oct;
 if(letter&&NAT[letter]!=null){L=letter;const nat=NAT[L];oct=Math.round((midi-nat)/12)-1;alt=midi-((oct+1)*12+nat)}   // the letter the note was written on
 else{const pc=midi%12;[L,alt]=(key.flats?LETTERS_F:LETTERS_S)[pc];
 oct=Math.floor(midi/12)-1;   // MIDI 60 = C4
 if(L==='B'&&alt===1)oct=Math.floor((midi-1)/12)-1;if(L==='C'&&alt===-1)oct=Math.floor((midi+1)/12)-1}
 const keyAlt=key.sig[NAT[L]]==='sharp'?1:key.sig[NAT[L]]==='flat'?-1:0;
 const id=L+oct,cur=id in state?state[id]:keyAlt;let acc='';
 if(alt!==cur){acc=alt===2?'^^':alt===-2?'__':alt===1?'^':alt===-1?'_':'=';state[id]=alt}
 let s=oct>=5?L.toLowerCase():L;if(oct>=5)s+="'".repeat(oct-5);else s+=','.repeat(Math.max(0,4-oct));
 return acc+s;
}
// a length in grid units as ABC lengths joined by ties (units of the shortest note)
function splitLen(u,unitsPerQuarter){
 const ok=unitsPerQuarter===4?[16,12,8,6,4,3,2,1]:[8,6,4,3,2,1];const out=[];
 while(u>0){const p=ok.find(x=>x<=u);out.push(p);u-=p}return out;
}
function autoGrid(ns,bpm){
 const t0=ns[0].startTimeSeconds,beat=60/bpm;const starts=[];for(const n of ns)if(!starts.length||n.startTimeSeconds-starts[starts.length-1]>.05)starts.push(n.startTimeSeconds);
 const err=u=>{let e=0;for(const t of starts){const x=(t-t0)/beat*u;e+=Math.abs(x-Math.round(x))/u}return e/starts.length};   // average miss, in beats
 return err(2)<=.045||err(2)<=err(4)*1.6?2:4;
}
function render(){
 const ns=pickNotes().filter(n=>n.startTimeSeconds>=(engine==='midi'&&!startTouched?0:pianoStart)-.08);if(!ns.length){status('No notes were found. Try a clearer recording of piano alone.');$('trResult').hidden=true;return}
 const g=guessTempo(ns);if(g){$('trBpmHint').textContent='suggested: '+g;if(!$('trBpm').dataset.touched){$('trBpm').value=g}}
 const bpm=Math.min(260,Math.max(30,Number($('trBpm').value)||90)),meter=$('trMeter').value;
 // the shortest note is chosen from the playing: the simplest grid (eighths, else sixteenths) that the note starts fit
 const upq=autoGrid(ns,bpm);
 const [mn,md]=meter.split('/').map(Number),barQ=mn*4/md,unitsBar=Math.round(barQ*upq),secU=60/bpm/upq;
 const t0=ns[0].startTimeSeconds;
 const key=guessKey(ns);
 // snap to the grid: a note starts on the nearest unit and lasts at least one unit, never past its bar line
 const ev=ns.map(n=>{const s=Math.max(0,Math.round((n.startTimeSeconds-t0)/secU));let d=Math.max(1,Math.round(n.durationSeconds/secU));const bar=Math.floor(s/unitsBar),end=(bar+1)*unitsBar;d=Math.min(d,end-s);return {p:n.pitchMidi,s,d,bar,v:n.amplitude||.6}});
 const bars=Math.max(1,...ev.map(e=>e.bar+1));
 last={t0,secU,unitsBar,bars,ev,key,meter,bpm,upq};undo=[];sel=null;
 stopPlay();if(P.on)endTurn(false);draw();setupPractice();$('trResult').hidden=false;showScore(scoreShown);saveCurrent();
 $('trStart0').value=(engine==='midi'&&!startTouched?0:pianoStart).toFixed(1);$('trStartHint').textContent=engine==='midi'?'':pianoStart>0&&!startTouched?'piano detected here; earlier sounds are left out':startTouched?'set by you':'';
 status((engine==='piano'&&kong?'Piano model':'Fast model')+' · '+(pianoStart>0&&engine!=='midi'?'from '+pianoStart.toFixed(1)+' s · ':'')+ns.length+' notes · '+bars+' bars · '+key.abc.replace('m',' minor').replace(/^([A-G][b#]?)$/,'$1 major'));showSheetKey();
}
// ===== Drawing the score from a list of notes (the whole piece, or some bars) =====
const staffOf=e=>e.st||(e.p>=60?'RH':'LH');
// a snapshot for undo/redo: the notes, with the rests you wrote alongside
const tiedOn=(e,ev)=>!!e.tie&&ev.some(n=>n!==e&&n.p===e.p&&staffOf(n)===staffOf(e)&&n.s===e.s+e.d);
const tiedFrom=(e,ev)=>ev.some(n=>n!==e&&n.tie&&n.p===e.p&&staffOf(n)===staffOf(e)&&n.s+n.d===e.s);
// a tied chain as one long note, for playing and for MIDI
function soundingNotes(ev){const out=[];for(const e of ev){if(tiedFrom(e,ev))continue;let d=e.d,cur=e;for(let k=0;k<64&&tiedOn(cur,ev);k++){const nx=ev.find(n=>n!==cur&&n.p===cur.p&&staffOf(n)===staffOf(cur)&&n.s===cur.s+cur.d);d+=nx.d;cur=nx}out.push({...e,d})}return out}
const snapNow=()=>{const s=last.ev.map(e=>({...e}));s.rests=(last.rests||[]).map(r=>({...r}));return s};
const restoreSnap=s=>{last.ev=s;last.rests=s.rests||[]};   // a note stays on the staff it was written on (ledger lines beyond it)
let undo=[],redo=[],sel=null,marks=[],scoreShown=true,dragFrom=null;
// a note's place on the staff (letter steps from C0), and a move of k staff places within the key
const diat=m=>{const [L]=(last.key.flats?LETTERS_F:LETTERS_S)[m%12];return (Math.floor(m/12)-1)*7+'CDEFGAB'.indexOf(L)};
function moveDiatonic(m,k){const [L,alt]=(last.key.flats?LETTERS_F:LETTERS_S)[m%12];let i='CDEFGAB'.indexOf(L)+k,oct=Math.floor(m/12)-1;
 oct+=Math.floor(i/7);i=((i%7)+7)%7;const nat=NAT['CDEFGAB'[i]],ka=last.key.sig[nat]==='sharp'?1:last.key.sig[nat]==='flat'?-1:0;return (oct+1)*12+nat+ka}
function draw(o={}){
 const L=last;if(!L)return;const list=o.list||L.ev,from=o.from??0,to=o.to??L.bars-1,rest0=o.rest||'z',upq=L.upq,unitsBar=L.unitsBar,key=L.key;
 // one voice: notes starting together form a chord lasting until the next chord in the voice; remembers where each chord is written
 const beatU=L.meter==='6/8'?Math.round(upq*1.5):upq;   // notes within one beat are beamed together
 // a gap as rests: each piece starts where its length belongs (an eighth on an off-beat, a half on beat 1 or 3…); a whole empty bar is one rest
 const restPieces=(x,len)=>{const out=[],end=x+len,b0=Math.floor(x/unitsBar)*unitsBar;if(x===b0&&len===unitsBar)return [len];
  while(x<end){let pick=1;for(const sz of [16,8,4,2,1]){if(sz<=end-x&&(x-b0)%sz===0&&!(unitsBar%sz)){pick=sz;break}}out.push(pick);x+=pick}return out};
 const voiceAbc=(vlist,rest,hand)=>{let out='';const mk=[];
  for(let b=from;b<=to;b++){const state={};const inBar=vlist.filter(e=>e.bar===b);
   const starts=[...new Set(inBar.map(e=>e.s))].sort((x,y)=>x-y);let pos=b*unitsBar;let bar='';
   const sp=()=>{if(bar&&!bar.endsWith(' '))bar+=' '};const gap=at=>{if(at%beatU===0)sp();return ''};
   const mine=rest==='z'?(L.rests||[]).filter(r=>r.st===hand&&r.bar===b):[];
   const rests=(len,at)=>{let x=at;const end=at+len;while(x<end){const r=mine.find(q=>q.s===x),nb=mine.filter(q=>q.s>x&&q.s<end).reduce((m,q)=>Math.min(m,q.s),end),seg=r?Math.min(r.d,end-x):nb-x;
    for(const l of (r?splitLen(seg,upq):restPieces(x,seg))){gap(x);const a=out.length+bar.length;const r=rest+(l===1?'':l);bar+=r;if(rest==='z')mk.push({a,b:a+r.length,rest:true,s:x,d:l,hand,bar:Math.floor(x/unitsBar)});x+=l}}sp()};
   starts.forEach((s,i)=>{if(s>pos){rests(s-pos,pos);pos=s}
    const group=inBar.filter(e=>e.s===s).sort((x,y)=>x.p-y.p);const next=i+1<starts.length?starts[i+1]:(b+1)*unitsBar;
    const len=Math.max(1,Math.min(next-s,Math.max(...group.map(e=>e.d))));
    const ps=group.map(e=>abcPitch(e.p,key,state,e.sp));const head=ps.length>1?'['+ps.join('')+']':ps[0];
    gap(s);const at=out.length+bar.length;let x=s;const parts=splitLen(len,upq);
    const ties=group.map(e=>tiedOn(e,L.ev)),anyTie=ties.some(Boolean),lastHead=!anyTie?head:ps.length>1?'['+ps.map((q,k)=>q+(ties[k]?'-':'')).join('')+']':head;
    parts.forEach((l,k)=>{if(k)gap(x);const isLast=k===parts.length-1;bar+=(isLast?lastHead:head)+(l===1?'':l)+(!isLast?'-':anyTie&&ps.length===1?'-':'');x+=l});
    // a long note (a quarter or more) ends the beam group
    if(len>=beatU)sp();mk.push({a:at,b:at+head.length+2,events:group});pos=s+len});
   const endB=(b+1)*unitsBar;if(pos<endB)rests(endB-pos,pos);
   out+=bar.trimEnd()+((b-from)%4===3?' |\n':' | ')}
  out=out.trimEnd().replace(/\|\s*$/,'|]');return {text:out,marks:mk}};
 // a staff in two voices when one hand holds notes under moving ones (stems down, full length)
 const splitVoices=vl=>{const v1=[],v2=[];const starts=[...new Set(vl.map(e=>e.s))].sort((x,y)=>x-y);
  starts.forEach((s,i)=>{const g=vl.filter(e=>e.s===s),top=Math.max(...g.map(e=>e.p));const bar=Math.floor(s/unitsBar),next=i+1<starts.length?Math.min(starts[i+1],(bar+1)*unitsBar):(bar+1)*unitsBar;
   for(const e of g)(e.p!==top&&e.d>next-s+1?v2:v1).push(e)});return [v1,v2]};
 const inR=list.filter(e=>e.bar>=from&&e.bar<=to);
 const staves=[['RH','treble',inR.filter(e=>staffOf(e)==='RH')],['LH','bass',inR.filter(e=>staffOf(e)==='LH')]].map(([n,clef,vl])=>{const [a,b]=splitVoices(vl);return {n,clef,voices:b.length?[[n+'1',a,rest0,' stems=up'],[n+'2',b,'x',' stems=down']]:[[n+'1',a,rest0,'']]}});
 const scoreLine='%%score {'+staves.map(s=>s.voices.length>1?'('+s.voices.map(v=>v[0]).join(' ')+')':s.voices[0][0]).join(' ')+'}';
 const head=['X:1','T:'+(o.title||fileName||'Transcription').replace(/[\r\n]/g,' '),'M:'+L.meter,'L:1/'+(upq*4),'K:'+key.abc,scoreLine];
 for(const s of staves)for(const [id,,,stem] of s.voices)head.push('V:'+id+' clef='+s.clef+stem);
 let abc=head.join('\n');const all=[];
 for(const s of staves)for(const [id,vl,rest] of s.voices){const pre='\n[V:'+id+'] ';const r=voiceAbc(vl,rest,s.n);const off=abc.length+pre.length;abc+=pre+r.text;for(const m of r.marks)all.push({...m,a:m.a+off,b:m.b+off})}
 const box=$('trScore');box.innerHTML='';
 // the width comes from the tool's panel (always on screen), so the score is drawn at the same scale every time, hidden or not
 const W=(box.clientWidth||($('transcribePanel').clientWidth-28)||700);
 const opts={responsive:'resize',add_classes:true,paddingleft:0,paddingright:0,staffwidth:Math.max(300,Math.min(980,W)),wrap:{minSpacing:1.6,maxSpacing:2.6,preferredMeasuresPerLine:4}};
 // dragging a note up or down moves it along the key's scale, one staff position per step (▲/▼ in the bar do half steps)
 if(!o.practice){opts.dragging=true;opts.selectTypes=['note'];
  opts.clickListener=(ab,tn,cls,an,drag)=>{if(!drag||!drag.step||!ab)return;if(dragFrom&&dragFrom.type&&dragFrom.type!=='mouse')return;const c=ab.startChar;let m=all.find(x=>c>=x.a&&c<x.b);   // a finger is handled by our own drag (abcjs miscounts touch moves)
   if(!m){let d=4;for(const x of all){const k=Math.abs(x.a-c);if(k<d){d=k;m=x}}}if(!m||m.rest)return;
   // in a chord, the note nearest to where the drag started (by its place on the staff)
   const g=m.events.slice().sort((a,b)=>b.p-a.p);let pick=g[0];
   if(sel&&sel.length===1&&g.includes(sel[0]))pick=sel[0];
   else if(g.length>1&&dragFrom&&ab.abselem&&ab.abselem.elemset&&ab.abselem.elemset[0]&&ab.abselem.elemset[0].getBoundingClientRect){
    const r=ab.abselem.elemset[0].getBoundingClientRect(),f=Math.min(1,Math.max(0,(dragFrom.y-r.top)/Math.max(1,r.height)));
    const hi=diat(g[0].p),lo=diat(g[g.length-1].p),want=hi-(hi-lo)*f;pick=g.reduce((a,b)=>Math.abs(diat(b.p)-want)<Math.abs(diat(a.p)-want)?b:a)}
   const steps=-drag.step;edit(()=>{pick.p=Math.max(21,Math.min(108,moveDiatonic(pick.p,steps)));delete pick.sp});
   if(!sel||!sel.includes(pick))select(m.events.filter(e=>last.ev.includes(e)))};
  box.onpointerdown=e=>{dragFrom={x:e.clientX,y:e.clientY,type:e.pointerType}};box.addEventListener('touchstart',()=>{dragFrom={...(dragFrom||{}),type:'touch'}},{passive:true,capture:true})}
 const vis=window.ABCJS.renderAbc(box,abc,opts);const v0=vis&&vis[0];
 const paint=(evs,color)=>{for(const m of all)if(m.events&&m.events.some(e=>evs.includes(e))){const el=v0&&v0.getElementFromChar&&v0.getElementFromChar(m.a);if(el&&el.abselem)el.abselem.highlight(undefined,color)}};
 if(o.practice){if(o.found)paint(o.found,'#22a06b');if(o.shown)paint(o.shown,'#d08e00')}
 else{visual=v0;marks=all;window.__trAbc=abc;
  // tapping picks the nearest note head (or rest): one note at a time; tapping the selected note again takes its whole chord
  box.onclick=evt=>{const hit=nearestHead(v0,all,evt.clientX,evt.clientY,14);
   if(hit&&!hit.rest){const one=hit.event;if(sel&&sel.length===1&&sel[0]===one)select(hit.mark.events);else select([one]);ENT.cursor=one.s+one.d;ENT.lastS=one.s;updCur();return}
   const pc=pitchAt(evt.clientX,evt.clientY);if(!pc){if(sel)select(null);return}
   // where in the bar: the rest or the chord in that column of the staff clicked
   const col=columnAt(evt.clientX,evt.clientY,pc.st);
   if(col&&col.rest&&col.onGlyph){ENT.cursor=col.m.s;ENT.lastS=null;ENT.staff=pc.st;refOnStaff(pc.st,col.m.s);selectRest(col.m);updCur();return}
   if(sel&&!ENT.justEntered){select(null);return}   // with a note you selected, a tap on an empty spot just lets it go
   if(col&&col.rest){ENT.cursor=col.m.s;ENT.lastS=null;ENT.staff=pc.st;refOnStaff(pc.st,col.m.s);
    if(col.onGlyph){selectRest(col.m);updCur();return}   // on the rest itself: that is where the next notes go
    placeNotes([pc.p],pc.st);return}
   if(col&&!col.rest){placeNotes([pc.p],pc.st,{s:col.s,d:col.d});return}   // above or below a chord: add to it
   placeNotes([pc.p],pc.st)};
  written=soundingNotes(L.ev).map(e=>({m:e.p,t:e.s*L.secU,d:Math.max(1,e.d)*L.secU,v:.35+.55*Math.min(1,e.v||.6)}));
  if(sel)paint(sel,'#2a56e8');
  touchDrag(box,v0,all);setTimeout(()=>{drawCursor();statusLine();drawTempo()},0)}
}
// with a finger: touch a note that is already selected and drag it up or down (elsewhere the finger still scrolls the page)
const TD={};
function touchDrag(box,v0,all){
 const svg=box.querySelector('svg'),vb=svg&&svg.viewBox&&svg.viewBox.baseVal,scale=vb&&vb.width?svg.getBoundingClientRect().width/vb.width:1,stepPx=3.876*scale;
 let tip=document.getElementById('trTip');if(!tip){tip=document.createElement('div');tip.id='trTip';tip.className='tr-tip';tip.hidden=true;document.body.append(tip)}
 TD.v0=v0;TD.all=all;TD.stepPx=stepPx;TD.tip=tip;if(TD.bound)return;TD.bound=true;let drag=null;
 const near=(x,y)=>{const v0=TD.v0,sl=(v0&&v0.engraver&&v0.engraver.selectables)||[];let best=null,bd=30;
  for(const s of sl){const ab=s.absEl&&s.absEl.abcelem;if(!ab||ab.el_type!=='note'||!s.svgEl)continue;const r=s.svgEl.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));if(d<bd){bd=d;best={ab,r}}}return best};
 box.addEventListener('touchstart',e=>{if(!sel||e.touches.length!==1)return;const all=TD.all,t0=e.touches[0],hit=near(t0.clientX,t0.clientY);if(!hit)return;
  const c=hit.ab.startChar;let m=all.find(x=>c>=x.a&&c<x.b);if(!m){let d=4;for(const x of all){const k=Math.abs(x.a-c);if(k<d){d=k;m=x}}}
  if(!m||m.rest||!m.events.some(ev=>sel.includes(ev)))return;   // only the note already selected
  const g=m.events.slice().sort((a,b)=>b.p-a.p),f=Math.min(1,Math.max(0,(t0.clientY-hit.r.top)/Math.max(1,hit.r.height)));
  const hi=diat(g[0].p),lo=diat(g[g.length-1].p),want=hi-(hi-lo)*f;const pick=sel.length===1&&g.includes(sel[0])?sel[0]:g.reduce((a,b)=>Math.abs(diat(b.p)-want)<Math.abs(diat(a.p)-want)?b:a);
  drag={y0:t0.clientY,pick,steps:0};e.preventDefault()},{passive:false});
 box.addEventListener('touchmove',e=>{if(!drag)return;e.preventDefault();const t1=e.touches[0],tip=TD.tip;drag.steps=Math.round((drag.y0-t1.clientY)/TD.stepPx);
  const to=Math.max(21,Math.min(108,moveDiatonic(drag.pick.p,drag.steps)));tip.textContent=nm(to);tip.hidden=false;tip.style.left=(t1.clientX+18)+'px';tip.style.top=(t1.clientY-44)+'px'},{passive:false});
 const end=()=>{if(!drag)return;const d=drag;drag=null;TD.tip.hidden=true;if(d.steps)edit(()=>{d.pick.p=Math.max(21,Math.min(108,moveDiatonic(d.pick.p,d.steps)));delete d.pick.sp})};
 box.addEventListener('touchend',end);box.addEventListener('touchcancel',()=>{drag=null;TD.tip.hidden=true});
}
function showScore(on){on=true;scoreShown=on;$('trScoreBox').hidden=!on&&!P.on;$('trShow').textContent=on?'Hide score':'Show score';$('trShow').setAttribute('aria-expanded',String(on));$('trEditHint').hidden=P.on;if(!on&&!P.on)select(null,true)}
// ===== Editing: pick a note or chord, then change it =====
const NM=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],nm=m=>NM[m%12]+(Math.floor(m/12)-1);
let restSel=null;
// the octave reference for letters on a staff: the last note before this point on that staff, else the staff's middle (B4 treble, D3 bass)
function refOnStaff(st,s){const prev=last.ev.filter(e=>staffOf(e)===st&&e.s<=s).sort((a,b)=>b.s-a.s||b.p-a.p)[0];ENT.prevP=prev?prev.p:(st==='RH'?71:50)}
// the rest or chord in the column of a click, on the staff clicked (and the same line of music)
function columnAt(x,y,st){if(!visual||!marks.length)return null;const svg=$('trScore').querySelector('svg'),vb=svg&&svg.viewBox&&svg.viewBox.baseVal,sc=vb&&vb.width?svg.getBoundingClientRect().width/vb.width:1;
 let best=null,bs=1e9;
 for(const m of marks){const hand=m.rest?m.hand:m.events&&staffOf(m.events[0]);if(hand!==st)continue;
  const el=visual.getElementFromChar&&visual.getElementFromChar(m.a),node=el&&el.abselem&&el.abselem.elemset&&el.abselem.elemset[0];if(!node||!node.getBoundingClientRect)continue;
  const r=node.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;if(Math.abs(cy-y)>75*sc)continue;   // another line of music
  const sc2=Math.abs(cx-x);if(sc2<bs){bs=sc2;best={m,r}}}
 if(!best||bs>60*sc)return null;const m=best.m,r=best.r;
 if(m.rest)return {rest:true,m,onGlyph:x>=r.left-6&&x<=r.right+6&&y>=r.top-8&&y<=r.bottom+8};
 return {rest:false,m,s:m.events[0].s,d:Math.max(...m.events.map(e=>e.d))}}
// the note head (or rest) nearest to a point, within 24 px; in a chord, the head's height says which note it is
function nearestHead(v0,all,x,y,within){const sl=(v0&&v0.engraver&&v0.engraver.selectables)||[];let best=null,bd=within||24;
 // look only among rests for a rest, only among notes for a note (positions can be a character apart)
 const markAt=(c,rest)=>{const pool=all.filter(q=>!!q.rest===rest);let m=pool.find(q=>c>=q.a&&c<q.b);if(!m){let d=4;for(const q of pool){const k=Math.abs(q.a-c);if(k<d){d=k;m=q}}}return m};
 const dist=(r)=>Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
 for(const s of sl){const ab=s.absEl&&s.absEl.abcelem;if(!ab||ab.el_type!=='note'||!s.svgEl)continue;
  if(ab.rest){const d=dist(s.svgEl.getBoundingClientRect());if(d<bd){const m=markAt(ab.startChar,true);if(m){bd=d;best={rest:true,mark:m}}}continue}
  const heads=[...s.svgEl.querySelectorAll('.abcjs-notehead')];if(!heads.length)continue;
  const rs=heads.map(h=>h.getBoundingClientRect()),order=rs.map((r,i)=>[r.top+r.height/2,i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  rs.forEach((r,k)=>{const d=dist(r);if(d>=bd)return;const m=markAt(ab.startChar,false);if(!m||!m.events)return;
   const ev=m.events.slice().sort((a,b)=>b.p-a.p);bd=d;best={rest:false,mark:m,event:ev[Math.min(ev.length-1,order.indexOf(k))]}})}
 return best}
function selectRest(m){sel=null;restSel=m;const ed=$('trEdit');ed.hidden=false;$('trChips').innerHTML='<span class="tr-chip"><b>Rest</b><small>· + Note puts a note here</small></span>';$('trUndo').disabled=!undo.length;draw()}
// (only a selection made by tapping counts as yours: changes like accidentals keep the dot for the next note)
function select(evs,quiet){restSel=null;sel=evs&&evs.length?evs:null;if(typeof ENT!=='undefined'&&!quiet)ENT.justEntered=false;setTimeout(statusLine,0);const ed=$('trEdit');ed.hidden=!sel;
 if(sel)$('trChips').innerHTML=sel.slice().sort((a,b)=>b.p-a.p).map(e=>{const i=last.ev.indexOf(e);return '<span class="tr-chip"><b>'+nm(e.p)+'</b><button type="button" data-ed="up" data-i="'+i+'" aria-label="Up a half step">▲</button><button type="button" data-ed="down" data-i="'+i+'" aria-label="Down a half step">▼</button><button type="button" data-ed="del1" data-i="'+i+'" aria-label="Delete this note">✕</button></span>'}).join('');
 $('trUndo').disabled=!undo.length;if(!quiet)draw()}
// (after a change to one selected note, the next letter goes near that note as it now is)
function edit(fn){scheduleSave();undo.push(snapNow());redo=[];if(undo.length>60)undo.shift();fn();if(typeof ENT!=='undefined'&&sel&&sel.length===1){ENT.prevP=sel[0].p;ENT.staff=staffOf(sel[0])}stopPlay();if(P.on)endTurn(false);draw();select(sel&&sel.filter(e=>last.ev.includes(e)),true);if(sel)draw()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ed]');if(!b||!last)return;const k=b.dataset.ed,ev=last.ev,one=ev[Number(b.dataset.i)];
 if(k==='close'){select(null);return}
 if(k==='add'){
  if(restSel){const r=restSel,n={p:r.hand==='RH'?71:50,s:r.s,d:r.d,bar:r.bar,v:.6,st:r.hand==='RH'?'RH':'LH'};restSel=null;edit(()=>{ev.push(n);sel=[n]});select([n],true);draw();return}
  if(sel){const top=sel.reduce((a,b)=>b.p>a.p?b:a),n={p:Math.min(108,moveDiatonic(top.p,2)),s:top.s,d:Math.max(...sel.map(x=>x.d)),bar:top.bar,v:top.v||.6,st:staffOf(top)};edit(()=>{ev.push(n);sel=[...sel,n]});return}
  return}
 if(k==='undo'){if(!undo.length)return;redo.push(snapNow());restoreSnap(undo.pop());scheduleSave();sel=null;stopPlay();draw();select(null,true);$('trUndo').disabled=!undo.length;return}
 if(k==='delete'&&restSel){removeRest(restSel);return}
 if(!sel)return;
 if(k==='up'&&one)edit(()=>{one.p=Math.min(108,one.p+1);delete one.sp});
 else if(k==='down'&&one)edit(()=>{one.p=Math.max(21,one.p-1);delete one.sp});
 else if(k==='del1'&&one)edit(()=>{ev.splice(ev.indexOf(one),1);sel=sel.filter(x=>x!==one)});
 else if(k==='delete')edit(()=>{for(const x of sel)ev.splice(ev.indexOf(x),1);sel=null});
 else if(k==='shorter')edit(()=>{for(const x of sel)x.d=Math.max(1,x.d-1)});
 else if(k==='longer')edit(()=>{for(const x of sel){const end=(x.bar+1)*last.unitsBar;x.d=Math.min(end-x.s,x.d+1)}});
});
document.addEventListener('click',e=>{if(e.target&&e.target.id==='trShow')showScore(!scoreShown)});
// keys for the selected note or chord: Delete / Backspace removes it, ↑ / ↓ moves it a half step, Esc lets it go
document.addEventListener('keydown',e=>{
 if(restSel&&last&&!P.on&&(e.key==='Delete'||e.key==='Backspace')){const f=document.activeElement;if(!(f&&['INPUT','TEXTAREA','SELECT'].includes(f.tagName))){e.preventDefault();removeRest(restSel);return}}
 if(!sel||!last||P.on)return;const f=document.activeElement;if(f&&(f.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(f.tagName)))return;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();const ev=last.ev,gone=sel.slice();edit(()=>{for(const x of gone){const i=ev.indexOf(x);if(i>=0)ev.splice(i,1)}sel=null})}
 else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const d=e.key==='ArrowUp'?1:-1,which=sel.slice();edit(()=>{for(const x of which){x.p=Math.max(21,Math.min(108,x.p+d));delete x.sp}})}
 else if(e.key==='Escape'){select(null)}
});
$('trBpm').addEventListener('input',()=>{$('trBpm').dataset.touched='1'});
$('trStart0').addEventListener('change',()=>{const v=Math.max(0,Number($('trStart0').value)||0);pianoStart=v;startTouched=true;$('trBpm').dataset.touched='';if(notesRaw||kong||midiNotes)render();else if(last)noModel()});
$('trPlay').addEventListener('click',async()=>{
 if(playing){stopPlay();return}
 if(!written||!window.ppPiano)return;
 try{await window.ppPiano.load()}catch(e){status('The app’s piano could not be loaded.');return}
 playing=window.ppPiano.schedule(written);if(!playing)return;$('trPlay').textContent='■ Stop';if(scoreShown&&!P.on)startFollow(.08);
 playTimer=setTimeout(stopPlay,(playing.length+1.5)*1000);
});
// ===== Practice transcribing =====
const P={on:false,targets:[],idx:0,errors:0,hints:0,shown:new Set(),player:null,mode:'melody'};
const pst=t=>{$('trPStatus').textContent=t};
const segment=()=>{const a=Number($('trFrom').value)||0,b=Math.max(a,Number($('trTo').value)||0);return {a,b,start:last.t0+a*last.unitsBar*last.secU,end:last.t0+(b+1)*last.unitsBar*last.secU}};
function setupPractice(){
 const opts=Array.from({length:last.bars},(_,i)=>'<option value="'+i+'">'+(i+1)+'</option>').join('');
 const f=$('trFrom').value,to=$('trTo').value;$('trFrom').innerHTML=opts;$('trTo').innerHTML=opts;$('trFrom').value=f&&Number(f)<last.bars?f:'0';$('trTo').value=to&&Number(to)<last.bars?to:String(Math.min(1,last.bars-1));
 endTurn(false);
}
// the original recording, a few bars in a loop, slowed down without changing the pitch
function stopListen(){if(P.player){P.player.pause();P.player=null}$('trListen').textContent='▶ Listen'}
$('trListen')&&0;
document.addEventListener('click',e=>{if(e.target&&e.target.id==='trListen'&&PL.el&&PL.el.src){PL.el.paused?plPlay():PL.el.pause();return}
 if(e.target&&e.target.id==='trListen'){
 if(P.player){stopListen();return}if(!fileURL||!last)return;
 const s=segment(),a=new Audio(fileURL);a.preservesPitch=true;a.mozPreservesPitch=true;a.webkitPreservesPitch=true;a.playbackRate=Number($('trSpeed').value)||1;
 a.addEventListener('loadedmetadata',()=>{a.currentTime=s.start;a.play().catch(()=>{})},{once:true});
 a.addEventListener('timeupdate',()=>{const z=segment();if(a.currentTime>=z.end||a.currentTime<z.start-.05){a.currentTime=z.start}});
 P.player=a;$('trListen').textContent='■ Stop';
}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='trSpeed'&&P.player)P.player.playbackRate=Number(e.target.value)||1;
 if(e.target&&(e.target.id==='trFrom'||e.target.id==='trTo')){if(Number($('trTo').value)<Number($('trFrom').value))$('trTo').value=$('trFrom').value;if(P.on)startTurn()}});
// the melody: the highest note of each attack in the chosen bars (the notes themselves, so they can appear in the score)
function melody(){const s=segment(),from=s.a*last.unitsBar,to=(s.b+1)*last.unitsBar;const by=new Map(),low=P.mode==='bass';
 for(const e of last.ev)if(e.s>=from&&e.s<to&&(!low||e.p<64)){const cur=by.get(e.s);if(!cur||(low?e.p<cur.p:e.p>cur.p))by.set(e.s,e)}
 return [...by.entries()].sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
function drawDots(){$('trDots').innerHTML=P.targets.map((_,i)=>'<i class="'+(i<P.idx?(P.shown.has(i)?'shown':'ok'):i===P.idx?'now':'')+'"></i>').join('')}
const NAMES=NM;
// the practice score: the chosen bars, with only the melody notes found so far (green; shown by Answer: amber)
function drawPractice(full){const s=segment(),found=P.targets.slice(0,P.idx).filter((_,i)=>!P.shown.has(i)),shown=P.targets.filter((_,i)=>P.shown.has(i)&&i<P.idx);
 draw({practice:true,from:s.a,to:s.b,list:full?undefined:P.targets.slice(0,P.idx),rest:full?'z':'x',found,shown,title:'Bars '+(s.a+1)+'–'+(s.b+1)})}
function drawKeys(){
 const ps=P.targets.map(e=>e.p);const lo=Math.max(21,Math.floor((Math.min(...ps)-2)/12)*12),hi=Math.min(108,Math.ceil((Math.max(...ps)+3)/12)*12);let w='',b='';const whites=[];
 for(let m=lo;m<=hi;m++){if([1,3,6,8,10].includes(m%12))continue;whites.push(m)}
 const W=100/whites.length;
 whites.forEach((m,i)=>{w+='<button type="button" class="w" data-m="'+m+'" style="left:'+(i*W)+'%;width:'+W+'%" aria-label="'+NAMES[m%12]+(Math.floor(m/12)-1)+'"><span>'+(m%12===0?'C'+(Math.floor(m/12)-1):'')+'</span></button>';
  if(m+1<=hi&&[1,3,6,8,10].includes((m+1)%12))b+='<button type="button" class="b" data-m="'+(m+1)+'" style="left:'+((i+1)*W-W*.3)+'%;width:'+(W*.6)+'%" aria-label="'+NAMES[(m+1)%12]+'"></button>'});
 $('trKeys').innerHTML=w+b;
}
document.addEventListener('pointerdown',e=>{const k=e.target.closest&&e.target.closest('#trKeys button');if(!k)return;const m=Number(k.dataset.m);if(window.ppPiano)window.ppPiano.load().then(()=>window.ppPiano.play(m,700)).catch(()=>{});guess(m,k)});
addEventListener('pp-midi-note',e=>{if(P.on)guess(e.detail.m,document.querySelector('#trKeys button[data-m="'+e.detail.m+'"]'))});
function finish(){const n=P.targets.length,own=n-P.shown.size;const acc=Math.round(100*own/(n+P.errors+P.hints*.5));endTurn(true);drawPractice(true);if(window.ppHistoryScore)window.ppHistoryScore(P.mode==='bass'?'Bass practice':'Transcribe practice',acc);
 pst('Done: '+own+' of '+n+' notes found'+(P.shown.size?' ('+P.shown.size+' shown)':'')+', '+P.errors+' wrong, '+P.hints+' hint'+(P.hints===1?'':'s')+' · '+acc+'% · Here are the whole bars.')}
function startTurn(){
 if(!last)return;if(P.mode==='chords')return startChords();if(P.mode==='rhythm')return startRhythm();$('trKeys').hidden=false;$('trQual').hidden=true;$('trTap').hidden=true;stopListen();P.targets=melody();P.idx=0;P.errors=0;P.hints=0;P.shown=new Set();
 if(!P.targets.length){pst('There are no notes in these bars. Choose other bars.');return}
 P.on=true;stopPlay();select(null,true);$('trScoreBox').hidden=false;$('trEditHint').hidden=true;$('trHint').disabled=false;$('trReveal').disabled=false;$('trStart').textContent='Start again';
 drawDots();drawKeys();drawPractice(false);pst(P.targets.length+' notes in bars '+(segment().a+1)+'–'+(segment().b+1)+'. Play them in order.');
}
function endTurn(done){const was=P.on;P.on=false;clearTimeout(P.rt);P.rhythm=null;$('trTap').disabled=false;$('trHint').disabled=true;$('trReveal').disabled=true;$('trStart').textContent='Play the melody yourself';
 if(!done){$('trDots').innerHTML='';$('trKeys').innerHTML='';pst('');if(was&&last){draw();showScore(scoreShown)}}}
function flash(el,cls){if(!el)return;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),350)}
function guess(m,el){
 if(!P.on)return;const want=P.targets[P.idx];
 if(m===want.p){flash(el,'good');P.idx++;drawDots();drawPractice(false);
  if(P.idx>=P.targets.length)finish();
  else pst('Right. Next note ('+(P.idx+1)+' of '+P.targets.length+').')}
 else{P.errors++;flash(el,'bad');const d=$('trDots').children[P.idx];flash(d,'bad');
  pst(m%12===want.p%12?'Right note, wrong octave — try '+(m<want.p?'higher':'lower')+'.':'Not this one. '+(m<want.p?'Higher.':'Lower.'))}
}
document.addEventListener('click',e=>{if(e.target&&e.target.id==='trPracticeBtn'){const pr=$('trPractice'),on=pr.hidden;pr.hidden=!on;e.target.setAttribute('aria-expanded',String(on));e.target.classList.toggle('on',on);if(!on){endTurn(false);stopListen()}}});
document.addEventListener('click',e=>{const id=e.target&&e.target.id;
 if(id==='trStart')startTurn();
 else if(id==='trHint'&&P.on){P.hints++;if(window.ppPiano)window.ppPiano.load().then(()=>window.ppPiano.play(P.targets[P.idx].p,900)).catch(()=>{});pst('Listen: that is the next note.')}
 else if(id==='trReveal'&&P.on){   // Answer: one note at a time — its name, its key lit up, its sound; then on to the next
  const i=P.idx,m=P.targets[i].p;P.shown.add(i);P.idx++;
  const k=document.querySelector('#trKeys button[data-m="'+m+'"]');if(k){k.classList.add('show');setTimeout(()=>k.classList.remove('show'),1100)}
  if(window.ppPiano)window.ppPiano.load().then(()=>window.ppPiano.play(m,900)).catch(()=>{});
  drawDots();drawPractice(false);if(P.idx>=P.targets.length)finish();else pst('Answer: '+NAMES[m%12]+(Math.floor(m/12)-1)+'. Now note '+(P.idx+1)+' of '+P.targets.length+'.')}});
// ===== Export: the score as a PDF (the print dialog, score only) or the notes as a MIDI file — with any corrections =====
function exportPDF(){
 if(!last||!window.ABCJS)return;draw();const abc=window.__trAbc.replace(/^(T:.*)$/m,'$1\nT:♩ = '+last.bpm);
 const pr=document.createElement('div');pr.id='trPrint';document.body.append(pr);document.documentElement.classList.add('pp-print-score');
 window.ABCJS.renderAbc(pr,abc,{staffwidth:600,responsive:'resize',paddingtop:10,paddingbottom:10,paddingleft:6,paddingright:6,wrap:{minSpacing:1.6,maxSpacing:2.6,preferredMeasuresPerLine:4}});
 const done=()=>{document.documentElement.classList.remove('pp-print-score');pr.remove();removeEventListener('afterprint',done)};
 addEventListener('afterprint',done);setTimeout(()=>{try{window.print()}catch(e){}setTimeout(()=>{if(document.getElementById('trPrint')&&!matchMedia('print').matches)done()},60000)},60);
}
function midiBytes(){
 const L=last,TPQ=480,tpu=TPQ/L.upq,bytes=[];
 const vlq=n=>{const a=[n&127];n>>=7;while(n){a.unshift((n&127)|128);n>>=7}return a};
 const str=s=>[...s].map(c=>c.charCodeAt(0)&255);
 const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
 const track=(evs,name,withTempo)=>{const ev=[];
  if(withTempo){const us=Math.round(60000000/L.bpm);ev.push([0,[0xFF,0x51,3,(us>>16)&255,(us>>8)&255,us&255]]);const [mn,md]=L.meter.split('/').map(Number);ev.push([0,[0xFF,0x58,4,mn,Math.round(Math.log2(md)),24,8]])}
  ev.push([0,[0xFF,0x03,...vlq(name.length),...str(name)]]);ev.push([0,[0xC0,0]]);
  for(const e of evs){const on=Math.round(e.s*tpu),off=Math.round((e.s+Math.max(1,e.d))*tpu),v=Math.max(20,Math.min(127,Math.round((e.v||.6)*127)));ev.push([on,[0x90,e.p,v]]);ev.push([off,[0x80,e.p,0]])}
  ev.sort((a,b)=>a[0]-b[0]||((a[1][0]&0xF0)===0x80?-1:1));
  const out=[];let t=0;for(const [tt,d] of ev){out.push(...vlq(tt-t),...d);t=tt}out.push(0,0xFF,0x2F,0);
  return [...str('MTrk'),...u32(out.length),...out]};
 const sn=soundingNotes(L.ev),rh=sn.filter(e=>staffOf(e)==='RH'),lh=sn.filter(e=>staffOf(e)==='LH');
 bytes.push(...str('MThd'),...u32(6),0,1,0,3,(TPQ>>8)&255,TPQ&255,...track([],'Tempo',true),...track(rh,'Right hand',false),...track(lh,'Left hand',false));
 return new Uint8Array(bytes);
}
function exportMIDI(){if(!last)return;const blob=new Blob([midiBytes()],{type:'audio/midi'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(fileName||'transcription')+'.mid';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-exp]');if(!b)return;const d=b.closest('details');if(d)d.open=false;const k=b.dataset.exp;if(k==='pdf')exportPDF();else if(k==='midi')exportMIDI();else if(k==='xml')exportXML();else if(k==='fb')toFakeBook()});
// ===== My transcriptions: kept in this browser (the notes in localStorage, the recording in IndexedDB), and synced without the audio =====
const TKEY='pp-transcriptions-v1';let curId=null,fileBlob=null,saveT=null;
const tlist=()=>{try{return JSON.parse(localStorage.getItem(TKEY)||'[]')}catch(e){return []}};
const tput=l=>{try{localStorage.setItem(TKEY,JSON.stringify(l))}catch(e){status('This browser is out of space for saved transcriptions.')}};
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pp-transcribe',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbDo=(mode,fn)=>idb().then(db=>new Promise((ok,no)=>{const tx=db.transaction('audio',mode),st=tx.objectStore('audio');const q=fn(st);tx.oncomplete=()=>ok(q&&q.result);tx.onerror=()=>no(tx.error)})).catch(()=>null);
function saveCurrent(){
 if(!last)return;const l=tlist(),now=Date.now(),isNew=!curId;if(isNew)curId='t'+now.toString(36)+Math.random().toString(36).slice(2,6);
 const old=l.find(x=>x.id===curId);
 const rec={id:curId,title:(old&&old.title)||fileName||'Transcription',created:(old&&old.created)||now,updated:now,
  meta:{t0:last.t0,secU:last.secU,unitsBar:last.unitsBar,bars:last.bars,meter:last.meter,bpm:last.bpm,upq:last.upq,key:last.key},rests:(last.rests||[]).map(r=>[r.s,r.d,r.bar,r.st]),ev:last.ev.map(e=>e.st||e.sp||e.tie?[e.p,e.s,e.d,e.bar,+((e.v||.6).toFixed(2)),e.st||'',e.sp||'',e.tie?1:0]:[e.p,e.s,e.d,e.bar,+((e.v||.6).toFixed(2))])};
 const i=l.findIndex(x=>x.id===curId);if(i>=0)l[i]=rec;else l.unshift(rec);tput(l.slice(0,200));
 if(isNew&&fileBlob){const b=fileBlob,id=curId;idbDo('readwrite',st=>st.put(b,id))}
 drawSaved();
}
function scheduleSave(){clearTimeout(saveT);saveT=setTimeout(saveCurrent,400)}
function noModel(){status('To change the tempo or the time of a saved transcription, choose the recording again.');if(last){$('trBpm').value=last.bpm;$('trMeter').value=last.meter}}
async function openSaved(id){
 const rec=tlist().find(x=>x.id===id);if(!rec)return;stopPlay();if(P.on)endTurn(false);
 if(!window.ABCJS){status('Opening…');try{await loadScript(V+'abcjs-basic-min.js')}catch(e){status('The score library could not be loaded. Check the connection and try again.');return}}
 curId=id;fileName=rec.title;kong=null;notesRaw=null;audio=null;fileBlob=null;undo=[];sel=null;
 last={...rec.meta,ev:rec.ev.map(([p,s,d,bar,v,st,sp,tie])=>{const e={p,s,d,bar,v};if(st)e.st=st;if(sp)e.sp=sp;if(tie)e.tie=true;return e}),rests:(rec.rests||[]).map(([s,d,bar,st])=>({s,d,bar,st}))};
 if(fileURL){URL.revokeObjectURL(fileURL);fileURL=null}
 const blob=await idbDo('readonly',st=>st.get(id));if(blob){loadAudio(blob,false,rec.title)}else{PL.el&&PL.el.pause();$('trWaveBox').hidden=true;$('trPCtl').hidden=true}
 ENT.cursor=Math.max(0,...last.ev.map(e=>e.s+e.d),0);ENT.lastS=null;$('trNew').hidden=true;
 $('trFile').textContent=rec.title;$('trBpm').value=last.bpm;$('trMeter').value=last.meter;$('trWarn').hidden=true;
 draw();setupPractice();$('trResult').hidden=false;showScore(true);$('trSaved').open=false;showSheetKey();
 status('Saved transcription · '+last.ev.length+' notes · '+last.bars+' bars'+(blob?'':' · the recording isn’t on this device, so Listen is off'));$('trAdjSum').textContent='Tempo '+last.bpm+' · '+last.meter;
 $('trListen').disabled=!blob;
}
function delSaved(id){const l=tlist().filter(x=>x.id!==id);tput(l);idbDo('readwrite',st=>st.delete(id));
 try{const d=JSON.parse(localStorage.getItem('pp-transcriptions-deleted')||'[]');if(!d.includes(id))d.push(id);localStorage.setItem('pp-transcriptions-deleted',JSON.stringify(d.slice(-500)))}catch(e){}
 if(curId===id)curId=null;drawSaved()}
function drawSaved(){const l=tlist(),box=$('trSaved');box.hidden=!l.length;$('trSavedSum').textContent='My transcriptions ('+l.length+')';
 $('trSavedList').innerHTML=l.map(x=>'<div class="tr-saved-item'+(x.id===curId?' on':'')+'" data-id="'+x.id+'"><button type="button" class="tr-saved-open" data-open="'+x.id+'"><b></b><small>'+new Date(x.updated).toLocaleDateString(undefined,{day:'numeric',month:'short'})+' · '+x.ev.length+' notes</small></button><button type="button" class="tr-saved-del" data-del="'+x.id+'" aria-label="Delete">✕</button></div>').join('');
 for(const x of l){const el=$('trSavedList').querySelector('[data-open="'+x.id+'"] b');if(el)el.textContent=x.title}}
document.addEventListener('click',e=>{const o=e.target.closest&&e.target.closest('[data-open]');if(o){openSaved(o.dataset.open);return}
 const d=e.target.closest&&e.target.closest('[data-del]');if(d){if(d.dataset.sure){delSaved(d.dataset.del)}else{d.dataset.sure='1';d.textContent='Delete?';d.classList.add('sure');setTimeout(()=>{if(d.isConnected){delete d.dataset.sure;d.textContent='✕';d.classList.remove('sure')}},3000)}}});
window.ppTranscribeSync=drawSaved;drawSaved();
// ===== Chords: what each half bar (or bar) sounds like, named as the Fake Book writes chords =====
const QUALS=[['maj',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['m7b5',[0,3,6,10]],['dim',[0,3,6]],['dim7',[0,3,6,9]],['aug',[0,4,8]],['sus4',[0,5,7]],['6',[0,4,7,9]],['m6',[0,3,7,9]],['m9',[0,3,7,10,2]],['maj9',[0,4,7,11,2]],['9',[0,4,7,10,2]],['7sus4',[0,5,7,10]],['11',[0,7,10,2,5]]];
const QNAME={maj:'Major',m:'Minor','7':'Dominant 7',maj7:'Major 7',m7:'Minor 7',m7b5:'Half-diminished',dim:'Diminished',dim7:'Diminished 7',aug:'Augmented',sus4:'Sus4','6':'Major 6',m6:'Minor 6',m9:'Minor 9',maj9:'Major 9','9':'Dominant 9','7sus4':'7sus4','11':'11'};
const RF=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'],RS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function chordWindows(L){L=L||last;const per=L.unitsBar%2===0&&L.meter!=='3/4'&&L.meter!=='6/8'?L.unitsBar/2:L.unitsBar,out=[];
 for(let b=0;b<L.bars;b++)for(let w0=b*L.unitsBar;w0<(b+1)*L.unitsBar;w0+=per){const w1=w0+per,w=new Array(12).fill(0);let low=null,notes=[];
  for(const e of L.ev){const o=Math.min(w1,e.s+Math.max(1,e.d))-Math.max(w0,e.s);if(o<=0)continue;w[e.p%12]+=o*(.5+(e.v||.6));notes.push(e);if(!low||e.p<low.p)low=e}
  if(low)w[low.p%12]*=1.5;
  const tot=w.reduce((a,b)=>a+b,0),pcs=w.filter(x=>x>tot*.06).length;
  if(!tot||pcs<2){out.push({bar:b,w0,w1,name:null,notes});continue}
  let best=null;for(let r=0;r<12;r++)for(const [q,iv] of QUALS){if(iv.length>4&&!(low&&low.p%12===r))continue;   // 9 and 11 chords only over their own root in the bass
   const set=iv.map(i=>(r+i)%12);const inside=set.reduce((a,pc)=>a+w[pc],0),miss=set.filter(pc=>w[pc]<tot*.05).length;
   const sc=inside-.7*(tot-inside)-.22*tot*miss+(low&&low.p%12===r?.12*tot:0)-.045*tot*Math.max(0,iv.length-3);if(!best||sc>best.sc)best={sc,r,q}}
  out.push({bar:b,w0,w1,name:(L.key.flats?RF:RS)[best.r]+best.q,root:best.r,q:best.q,notes,pcs})}
 return out}
function chartBars(L){L=L||last;const win=chordWindows(L),bars=[];let prev='Cmaj';
 for(let b=0;b<L.bars;b++){const ws=win.filter(x=>x.bar===b).map(x=>x.name||prev);const c=ws.length===2&&ws[0]===ws[1]?[ws[0]]:ws;prev=c[c.length-1];bars.push({chords:c})}
 return bars}
function toFakeBook(){if(!last||!window.ppFakeBookAdd){status('The Fake Book isn’t available here.');return}
 const key=last.key.abc,id=window.ppFakeBookAdd({title:(fileName||'Transcription').slice(0,80),artist:'Transcribed',key,meter:last.meter,bpm:last.bpm,style:'swing',bars:chartBars()});
 if(!id){status('The Fake Book library is full.');return}
 const go=document.querySelector('.alt-switch button[data-tool="fakebook"],.alt-switch button[data-tool="repertoire"]');if(go)go.click();
 status('Chord chart added to the Fake Book.')}
// chord practice: hear each chord of the chosen bars and name its type
function startChords(){const s=segment();P.targets=chordWindows().filter(x=>x.bar>=s.a&&x.bar<=s.b&&x.name&&x.pcs>=3).reduce((acc,x)=>{const p=acc[acc.length-1];if(p&&p.name===x.name&&p.w1===x.w0){p.w1=x.w1;p.notes=p.notes.concat(x.notes)}else acc.push({...x});return acc},[]);   // the same chord over consecutive half bars counts onceP.idx=0;P.errors=0;P.hints=0;P.shown=new Set();
 if(!P.targets.length){pst('No clear chords in these bars. Choose other bars.');return}
 P.on=true;stopPlay();select(null,true);$('trScoreBox').hidden=false;$('trEditHint').hidden=true;$('trHint').disabled=false;$('trReveal').disabled=false;$('trStart').textContent='Start again';
 $('trKeys').hidden=true;$('trTap').hidden=true;const qs=[...new Set(['maj','m','7','maj7','m7','m7b5','dim','sus4',...P.targets.map(x=>x.q)])];
 $('trQual').hidden=false;$('trQual').innerHTML='<button type="button" class="tr-replay" data-q="__play">▶ Play the chord</button>'+qs.map(q=>'<button type="button" data-q="'+q+'">'+QNAME[q]+'</button>').join('');
 drawDots();draw({practice:true,from:s.a,to:s.b,list:[],rest:'x',title:'Bars '+(s.a+1)+'–'+(s.b+1)});playChord();pst(P.targets.length+' chords. What kind is this one?')}
function playChord(){const c=P.targets[P.idx];if(P.mode!=='chords'||!P.on||!c||!c.notes||!window.ppPiano)return;const ps=[...new Set(c.notes.map(e=>e.p))].sort((a,b)=>a-b).slice(0,6);
 window.ppPiano.load().then(()=>{const l=ps.map(m=>({m,t:0,d:1.6,v:.55}));const h=window.ppPiano.schedule?window.ppPiano.schedule(l):null;if(!h)ps.forEach(m=>window.ppPiano.play(m,1600))}).catch(()=>{})}
function chordGuess(q,el){if(!P.on||P.mode!=='chords')return;const c=P.targets[P.idx];
 if(q===c.q){flash(el,'good');P.idx++;drawDots();if(P.idx>=P.targets.length)return chordsDone();pst('Right: '+c.name+'. Next chord ('+(P.idx+1)+' of '+P.targets.length+').');setTimeout(playChord,350)}
 else{P.errors++;flash(el,'bad');const d=$('trDots').children[P.idx];flash(d,'bad');pst('Not '+QNAME[q].toLowerCase()+'. Listen again.')}}
function chordsDone(){const n=P.targets.length,own=n-P.shown.size,acc=Math.round(100*own/(n+P.errors+P.hints*.5));endTurn(true);drawPractice(true);$('trQual').hidden=true;
 if(window.ppHistoryScore)window.ppHistoryScore('Chord practice',acc);pst('Done: '+own+' of '+n+' chords named'+(P.shown.size?' ('+P.shown.size+' shown)':'')+', '+P.errors+' wrong · '+acc+'% · '+P.targets.map(x=>x.name).join(' · '))}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#trQual [data-q]');if(!b)return;if(b.dataset.q==='__play')playChord();else chordGuess(b.dataset.q,b)});
// rhythm practice: listen to the bars, then tap their rhythm (Tap button, space bar or any MIDI key) after a count-in
function startRhythm(){const s=segment(),from=s.a*last.unitsBar,to=(s.b+1)*last.unitsBar;
 P.targets=[...new Set(last.ev.filter(e=>e.s>=from&&e.s<to).map(e=>e.s))].sort((a,b)=>a-b).map(u=>({u,t:(u-from)*last.secU}));P.idx=0;P.errors=0;P.hints=0;P.shown=new Set();
 if(!P.targets.length){pst('There are no notes in these bars. Choose other bars.');return}
 P.on=true;stopPlay();stopListen();select(null,true);$('trScoreBox').hidden=false;$('trEditHint').hidden=true;$('trHint').disabled=true;$('trReveal').disabled=true;$('trStart').textContent='Start again';
 $('trKeys').hidden=true;$('trQual').hidden=true;$('trTap').hidden=false;$('trTap').disabled=true;drawDots();
 draw({practice:true,from:s.a,to:s.b,list:[],rest:'x',title:'Bars '+(s.a+1)+'–'+(s.b+1)});
 const beat=60/last.bpm,len=(to-from)*last.secU;pst('Count-in… then tap the rhythm.');
 if(window.ppPiano)window.ppPiano.load().then(()=>{const c=[0,1,2,3].map(i=>({m:i?96:100,t:i*beat,d:.08,v:.5}));if(window.ppPiano.schedule)window.ppPiano.schedule(c)}).catch(()=>{});
 const t0=performance.now()+4*beat*1000+80;P.rhythm={t0,len,taps:[]};
 setTimeout(()=>{if(P.rhythm){$('trTap').disabled=false;pst('Tap now.')}},Math.max(0,4*beat*1000-150));
 P.rt=setTimeout(rhythmDone,4*beat*1000+len*1000+700)}
function tap(){if(!P.on||P.mode!=='rhythm'||!P.rhythm)return;const t=(performance.now()-P.rhythm.t0)/1000;if(t<-.25)return;P.rhythm.taps.push(t);flash($('trTap'),'good')}
function rhythmDone(){const R=P.rhythm;if(!R)return;const tol=Math.max(.08,last.secU*.45),used=new Set();let hits=0;
 P.targets.forEach((x,i)=>{let bi=-1,bd=tol;R.taps.forEach((t,j)=>{if(used.has(j))return;const d=Math.abs(t-x.t);if(d<=bd){bd=d;bi=j}});if(bi>=0){used.add(bi);hits++;x.hit=true}else{x.hit=false;P.shown.add(i)}});
 const extra=R.taps.length-used.size,n=P.targets.length,acc=Math.round(100*hits/(n+extra));P.idx=n;endTurn(true);drawPractice(true);$('trTap').hidden=true;
 if(window.ppHistoryScore)window.ppHistoryScore('Rhythm practice',acc);pst('Done: '+hits+' of '+n+' notes on time'+(extra?', '+extra+' extra tap'+(extra===1?'':'s'):'')+' · '+acc+'%')}
document.addEventListener('pointerdown',e=>{if(e.target&&e.target.id==='trTap'){e.preventDefault();tap()}});
document.addEventListener('keydown',e=>{if(P.on&&P.mode==='rhythm'&&(e.code==='Space'||e.key===' ')){const f=document.activeElement;if(f&&['INPUT','TEXTAREA','SELECT'].includes(f.tagName))return;e.preventDefault();e.stopImmediatePropagation();tap()}},true);
addEventListener('pp-midi-note',()=>{if(P.on&&P.mode==='rhythm')tap()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tr-mode [data-mode]');if(!b)return;P.mode=b.dataset.mode;for(const x of document.querySelectorAll('.tr-mode [data-mode]'))x.classList.toggle('on',x===b);
 $('trStart').textContent=({melody:'Play the melody yourself',bass:'Play the bass line yourself',chords:'Name the chords',rhythm:'Tap the rhythm'})[P.mode];endTurn(false)});
// ===== MusicXML: the score with two staves and both voices, for MuseScore, Sibelius, Finale… =====
function exportXML(){if(!last)return;const L=last,div=L.upq,[mn,md]=L.meter.split('/').map(Number);
 const fifths={'C':0,'G':1,'D':2,'A':3,'E':4,'B':5,'F#':6,'C#':7,'F':-1,'Bb':-2,'Eb':-3,'Ab':-4,'Db':-5,'Gb':-6,'Cb':-7,'Am':0,'Em':1,'Bm':2,'F#m':3,'C#m':4,'G#m':5,'D#m':6,'Dm':-1,'Gm':-2,'Cm':-3,'Fm':-4,'Bbm':-5,'Ebm':-6}[L.key.abc]??0;
 const TYPE={1:'16th',2:'eighth',3:'eighth',4:'quarter',6:'quarter',8:'half',12:'half',16:'whole',24:'whole'},scaleU=4/div;   // in sixteenths
 const pitchXml=m=>{const [st,alt]=(L.key.flats?LETTERS_F:LETTERS_S)[m%12];return '<pitch><step>'+st+'</step>'+(alt?'<alter>'+alt+'</alter>':'')+'<octave>'+(Math.floor(m/12)-1)+'</octave></pitch>'};
 const noteXml=(ps,len,voice,staff,tS,tE,rest)=>{const sx=Math.round(len*scaleU),ty=TYPE[sx]||'quarter',dot=[3,6,12,24].includes(sx);
  return (rest?['']:ps).map((m,i)=>{const tieS=Array.isArray(tS)?tS[i]:tS,tieE=Array.isArray(tE)?tE[i]:tE;return '<note>'+(i?'<chord/>':'')+(rest?'<rest/>':pitchXml(m))+'<duration>'+len+'</duration>'+(tieS?'<tie type="start"/>':'')+(tieE?'<tie type="stop"/>':'')+'<voice>'+voice+'</voice><type>'+ty+'</type>'+(dot?'<dot/>':'')+'<staff>'+staff+'</staff>'+((tieS||tieE)&&!rest?'<notations>'+(tieE?'<tied type="stop"/>':'')+(tieS?'<tied type="start"/>':'')+'</notations>':'')+'</note>'}).join('')};
 const voiceBar=(list,b,voice,staff)=>{let x='',pos=b*L.unitsBar;const inBar=list.filter(e=>e.bar===b),starts=[...new Set(inBar.map(e=>e.s))].sort((a,c)=>a-c);
  starts.forEach((s,i)=>{if(s>pos){for(const l of splitLen(s-pos,div))x+=noteXml([],l,voice,staff,0,0,1);pos=s}
   const gEv=inBar.filter(e=>e.s===s).sort((a,c)=>a.p-c.p),g=gEv.map(e=>e.p),next=i+1<starts.length?starts[i+1]:(b+1)*L.unitsBar,len=Math.max(1,Math.min(next-s,Math.max(...inBar.filter(e=>e.s===s).map(e=>e.d))));
   const parts=splitLen(len,div);parts.forEach((l,k)=>{const lastP=k===parts.length-1;x+=noteXml(g,l,voice,staff,gEv.map(e=>!lastP||tiedOn(e,L.ev)),gEv.map(e=>k>0||tiedFrom(e,L.ev)),0)});pos=s+len});
  if(pos<(b+1)*L.unitsBar)for(const l of splitLen((b+1)*L.unitsBar-pos,div))x+=noteXml([],l,voice,staff,0,0,1);return x};
 const split=vl=>{const v1=[],v2=[];const starts=[...new Set(vl.map(e=>e.s))].sort((a,c)=>a-c);starts.forEach((s,i)=>{const g=vl.filter(e=>e.s===s),top=Math.max(...g.map(e=>e.p)),bar=Math.floor(s/L.unitsBar),next=i+1<starts.length?Math.min(starts[i+1],(bar+1)*L.unitsBar):(bar+1)*L.unitsBar;for(const e of g)(e.p!==top&&e.d>next-s+1?v2:v1).push(e)});return [v1,v2]};
 const [r1,r2]=split(L.ev.filter(e=>staffOf(e)==='RH')),[l1,l2]=split(L.ev.filter(e=>staffOf(e)==='LH'));let measures='';
 for(let b=0;b<L.bars;b++){let m='<measure number="'+(b+1)+'">';
  if(!b)m+='<attributes><divisions>'+div+'</divisions><key><fifths>'+fifths+'</fifths></key><time><beats>'+mn+'</beats><beat-type>'+md+'</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'+L.bpm+'</per-minute></metronome></direction-type><sound tempo="'+L.bpm+'"/></direction>';
  const back='<backup><duration>'+L.unitsBar+'</duration></backup>';
  m+=voiceBar(r1,b,1,1);if(r2.length)m+=back+voiceBar(r2,b,2,1);m+=back+voiceBar(l1,b,5,2);if(l2.length)m+=back+voiceBar(l2,b,6,2);measures+=m+'</measure>'}
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0"><work><work-title>'+esc(fileName||'Transcription')+'</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">'+measures+'</part></score-partwise>';
 window.__trXml=xml;const blob=new Blob([xml],{type:'application/vnd.recordare.musicxml+xml'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(fileName||'transcription')+'.musicxml';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
// ===== Import MIDI (e.g. from MuScriptor or Songscription): the file's notes become the transcription; pick the tracks =====
let midiNotes=null,midiTracks=null,engineBefore=null;
function parseMidi(buf){const d=new DataView(buf),u8=new Uint8Array(buf);let p=0;const str=n=>{let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(u8[p+i]);p+=n;return s};
 const u32=()=>{const v=d.getUint32(p);p+=4;return v},u16=()=>{const v=d.getUint16(p);p+=2;return v};
 const vlq=()=>{let v=0,b;do{b=u8[p++];v=(v<<7)|(b&127)}while(b&128);return v};
 if(str(4)!=='MThd')throw new Error('This is not a MIDI file.');const hl=u32(),fmt=u16(),nt=u16(),div=u16();p=8+hl;
 if(div&0x8000)throw new Error('This MIDI timing format isn’t supported.');
 const tempos=[],tracks=[];
 for(let k=0;k<nt&&p<u8.length;k++){if(str(4)!=='MTrk')break;const len=u32(),end=p+len;let tick=0,run=0,name='',prog=null,ch=null;const open=new Map(),notes=[];
  while(p<end){tick+=vlq();let st=u8[p];if(st&0x80){p++;run=st}else st=run;
   if(st===0xFF){const ty=u8[p++],l=vlq();if(ty===0x51)tempos.push([tick,(u8[p]<<16)|(u8[p+1]<<8)|u8[p+2]]);if(ty===0x03){let s='';for(let i=0;i<l;i++)s+=String.fromCharCode(u8[p+i]);name=s}p+=l;continue}
   if(st===0xF0||st===0xF7){p+=vlq();continue}
   const hi=st&0xF0,c=st&15;
   if(hi===0x80||hi===0x90){const n=u8[p++],v=u8[p++];const key=c*128+n;
    if(hi===0x90&&v>0){if(open.has(key)){const o=open.get(key);notes.push({n,t0:o.t,t1:tick,v:o.v,c})}open.set(key,{t:tick,v});if(ch===null)ch=c}
    else if(open.has(key)){const o=open.get(key);open.delete(key);notes.push({n,t0:o.t,t1:tick,v:o.v,c})}}
   else if(hi===0xC0){const pr=u8[p++];if(prog===null)prog=pr}
   else if(hi===0xD0)p+=1;else p+=2}
  p=end;for(const [key,o] of open)notes.push({n:key%128,t0:o.t,t1:tick,v:o.v,c:Math.floor(key/128)});
  tracks.push({name,prog,ch,notes})}
 // ticks → seconds through the tempo map
 tempos.sort((a,b)=>a[0]-b[0]);const map=[[0,500000,0]];
 for(const [tk,us] of tempos){const l=map[map.length-1];if(tk===l[0]){l[1]=us;continue}map.push([tk,us,l[2]+(tk-l[0])*l[1]/1e6/div])}
 const toSec=tk=>{let m=map[0];for(const x of map){if(x[0]<=tk)m=x;else break}return m[2]+(tk-m[0])*m[1]/1e6/div};
 return tracks.map((x,i)=>({x,i})).filter(o=>o.x.notes.length).map(({x},k)=>({i:k,name:x.name||(x.ch===9?'Drums':x.prog!=null?GM(x.prog):'Track '+(k+1)),drums:x.ch===9,notes:x.notes.map(q=>({pitchMidi:q.n,startTimeSeconds:toSec(q.t0),durationSeconds:Math.max(.03,toSec(q.t1)-toSec(q.t0)),amplitude:q.v/127}))}))}
function GM(pr){const g=['Piano','Chromatic percussion','Organ','Guitar','Bass','Strings','Ensemble','Brass','Reed','Pipe','Synth lead','Synth pad','Synth effects','Ethnic','Percussive','Sound effects'];return g[Math.floor(pr/8)]||'Track'}
async function readMidiFile(f){
 stopPlay();if(P.on)endTurn(false);curId=null;fileBlob=null;fileName=f.name.replace(/\.[^.]+$/,'');$('trFile').textContent=f.name;$('trResult').hidden=true;$('trWarn').hidden=true;scoreShown=true;
 if(fileURL){URL.revokeObjectURL(fileURL);fileURL=null}audio=null;notesRaw=null;kong=null;
 try{midiTracks=parseMidi(await f.arrayBuffer())}catch(e){status(String(e.message||e));return}
 if(!window.ABCJS){status('Opening…');try{await loadScript(V+'abcjs-basic-min.js')}catch(e){status('The score library could not be loaded. Check the connection and try again.');return}}
 const pitched=midiTracks.filter(x=>!x.drums);if(!pitched.length){status('This MIDI file has no notes to write.');return}
 // piano tracks are picked first; with one track there is nothing to choose
 const isPiano=x=>/piano|keys|keyboard|rhodes/i.test(x.name);const pre=pitched.filter(isPiano);
 const chosen=new Set((pre.length?pre:pitched.length===1?pitched:[pitched.reduce((a,b)=>b.notes.length>a.notes.length?b:a)]).map(x=>x.i));
 const box=$('trTracks');box.hidden=false;
 box.innerHTML=(midiTracks.length>1?'<p class="tr-sub">Tracks in this file — choose what to write:</p>':'')+midiTracks.map(x=>'<label class="tr-track'+(x.drums?' off':'')+'"'+(midiTracks.length>1?'':' hidden')+'><input type="checkbox" value="'+x.i+'"'+(chosen.has(x.i)?' checked':'')+(x.drums?' disabled':'')+'><span></span><small>'+x.notes.length+' notes'+(x.drums?' · drums are left out':'')+'</small></label>').join('')+'<button type="button" class="tr-link" id="trAddAudio">Add the recording too (for Listen)</button>';
 [...box.querySelectorAll('.tr-track span')].forEach((s,k)=>{s.textContent=midiTracks[k].name});
 box.querySelectorAll('input').forEach(c=>c.addEventListener('change',()=>useTracks()));
 engineBefore=engineBefore||engine;engine='midi';useTracks();
}
function useTracks(){const ids=new Set([...$('trTracks').querySelectorAll('input:checked')].map(c=>Number(c.value)));const ns=[];
 for(const x of midiTracks)if(ids.has(x.i)&&!x.drums)ns.push(...x.notes);
 if(!ns.length){status('Choose at least one track.');$('trResult').hidden=true;return}
 // the first note is the start (some exporters add a lead-in or an offset before the music)
 const t0=Math.min(...ns.map(n=>n.startTimeSeconds));midiNotes=ns.map(n=>({...n,startTimeSeconds:n.startTimeSeconds-t0})).filter(n=>n.pitchMidi>=21&&n.pitchMidi<=108).sort((a,b)=>a.startTimeSeconds-b.startTimeSeconds||a.pitchMidi-b.pitchMidi);
 $('trBpm').dataset.touched='';curId=null;render();
 status('MIDI file · '+midiNotes.length+' notes · '+last.bars+' bars · '+last.key.abc.replace('m',' minor').replace(/^([A-G][b#]?)$/,'$1 major'))}
document.addEventListener('click',e=>{if(e.target&&e.target.id==='trAddAudio'){const i=document.createElement('input');i.type='file';i.accept='audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac';
 i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;if(fileURL)URL.revokeObjectURL(fileURL);fileURL=URL.createObjectURL(f);fileBlob=f;$('trListen').disabled=false;if(curId)idbDo('readwrite',st=>st.put(f,curId));e.target.textContent='Recording added: '+f.name};i.click()}});
// ===== Where the piano starts: the first moment the next 2 s are loud, with bass and made of notes (speech or a noisy intro before it is left out) =====
function detectPianoStart(x,sr){if(!x||!x.length)return 0;
 const n=1024,hop=Math.round(sr*.1),win=new Float32Array(n).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1))),fr=[];
 const re=new Float32Array(n),im=new Float32Array(n);let prevL=null;
 for(let s=0;s+n<=x.length;s+=hop){let e=0;for(let i=0;i<n;i++){re[i]=x[s+i]*win[i];im[i]=0;e+=x[s+i]*x[s+i]}
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let q=re[i];re[i]=re[j];re[j]=q;q=im[i];im[i]=im[j];im[j]=q}}
  for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len;for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){const wr=Math.cos(a*k),wi=Math.sin(a*k),p2=i+k+len/2,xr=re[p2]*wr-im[p2]*wi,xi=re[p2]*wi+im[p2]*wr;re[p2]=re[i+k]-xr;im[p2]=im[i+k]-xi;re[i+k]+=xr;im[i+k]+=xi}}
  let tot=0,low=0;const lim=Math.round(250/sr*n),L=new Float32Array(255);for(let k=1;k<n/2;k++){const m=re[k]*re[k]+im[k]*im[k];tot+=m;if(k<=lim)low+=m;if(k<256)L[k-1]=Math.log(m+1e-10)}
  let st=0;if(prevL){let ma=0,mb=0;for(let k=0;k<255;k++){ma+=L[k];mb+=prevL[k]}ma/=255;mb/=255;let sab=0,saa=0,sbb=0;for(let k=0;k<255;k++){const a=L[k]-ma,b=prevL[k]-mb;sab+=a*b;saa+=a*a;sbb+=b*b}st=sab/Math.sqrt(saa*sbb+1e-12)}prevL=L;
  fr.push({db:10*Math.log10(e/n+1e-12),low:low/(tot+1e-12),st})}
 if(!fr.length)return 0;const top=[...fr].map(f=>f.db).sort((a,b)=>b-a)[Math.floor(fr.length*.05)]||0;
 // piano rings on: its spectrum stays steady from one tenth of a second to the next (measured: 65–100% of any 2 s with piano);
 // speech keeps changing (at most 10% of any 2 s). The piano starts in the first 2 s that are steady at least half the time.
 const on=fr.map(f=>f.db>top-45&&f.st>.72);const need=20;
 for(let i=0;i+need<=on.length;i++){let c=0;for(let k=i;k<i+need;k++)if(on[k])c++;if(c>=need*.5){let j=i;while(!on[j])j++;const t0=j*hop/sr-.35;return t0<.6?0:t0}}
 return 0}
// ===== The player: a recording to listen to, a passage to loop, slower without changing the pitch =====
const PL_PLAY='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 3.2v13.6c0 .7.8 1.1 1.4.7l10.2-6.8c.5-.3.5-1.1 0-1.4L6.4 2.5C5.8 2.1 5 2.5 5 3.2z" fill="currentColor"/></svg>',PL_PAUSE='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="4" y="3" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="11.8" y="3" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>';
const PL={el:null,peaks:null,dur:0,a:null,b:null,loop:false,raf:0,down:null};
const fmtT=s=>{s=Math.max(0,s||0);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};
async function loadAudio(f,store,title){fileBlob=f;if(fileURL)URL.revokeObjectURL(fileURL);fileURL=URL.createObjectURL(f);$('trFile').textContent=title||f.name||'Recording';
 if(!PL.el){PL.el=new Audio();PL.el.preload='auto';PL.el.addEventListener('play',()=>{$('trPPlay').innerHTML=PL_PAUSE;$('trPPlay').setAttribute('aria-label','Pause');tickPl()});
  for(const ev of ['pause','ended'])PL.el.addEventListener(ev,()=>{$('trPPlay').innerHTML=PL_PLAY;$('trPPlay').setAttribute('aria-label','Play');drawWave()})}
 PL.el.pause();PL.el.src=fileURL;PL.el.preservesPitch=true;PL.el.mozPreservesPitch=true;PL.el.webkitPreservesPitch=true;PL.el.playbackRate=Number($('trPSpeed').value)||1;
 PL.a=PL.b=null;PL.loop=false;updLoop();$('trWaveBox').hidden=false;$('trPCtl').hidden=false;$('trListen')&&($('trListen').disabled=false);
 if(store!==false&&curId)idbDo('readwrite',st=>st.put(f,curId));
 if(!$('trNTitle').value&&f.name)$('trNTitle').value=f.name.replace(/\.[^.]+$/,'');
 try{const ab=await f.arrayBuffer(),AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();const dec=await new Promise((ok,no)=>ctx.decodeAudioData(ab,ok,no));try{ctx.close()}catch(_){}
  const x=dec.getChannelData(0),N=1400,step=Math.max(1,Math.floor(x.length/N)),pk=new Float32Array(N);for(let i=0;i<N;i++){let m=0;for(let k=i*step;k<Math.min(x.length,(i+1)*step);k++){const v=Math.abs(x[k]);if(v>m)m=v}pk[i]=m}
  const mx=Math.max(...pk)||1;PL.peaks=pk.map(v=>v/mx);PL.dur=dec.duration;drawWave();status('')}
 catch(e){PL.peaks=null;drawWave();status('This recording plays, but its picture could not be drawn.')}}
function drawWave(){const c=$('trWave');if(!c||$('trWaveBox').hidden)return;const w=c.clientWidth||600,h=96,dpr=window.devicePixelRatio||1;if(c.width!==Math.round(w*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const css=getComputedStyle(c),acc=css.getPropertyValue('--accent').trim()||'#2a56e8',mut=css.getPropertyValue('--muted').trim()||'#8a93a0';
 const D=PL.dur||(PL.el&&PL.el.duration)||1;
 if(PL.a!=null&&PL.b!=null){g.fillStyle=acc;g.globalAlpha=PL.loop?.16:.08;g.fillRect(PL.a/D*w,0,(PL.b-PL.a)/D*w,h);g.globalAlpha=1}
 if(PL.peaks){const n=PL.peaks.length;g.fillStyle=mut;for(let i=0;i<w;i++){const v=PL.peaks[Math.min(n-1,Math.floor(i/w*n))],bh=Math.max(1,v*(h-8));g.fillRect(i,(h-bh)/2,1,bh)}}
 const t=PL.el?PL.el.currentTime:0;g.fillStyle=acc;g.fillRect(Math.round(t/D*w),0,2,h);$('trPTime').textContent=fmtT(t)+' / '+fmtT(D)+(PL.a!=null&&PL.b!=null?' · loop '+fmtT(PL.a)+'–'+fmtT(PL.b):'')}
function tickPl(){cancelAnimationFrame(PL.raf);const step=()=>{if(!PL.el||PL.el.paused){drawWave();return}if(PL.loop&&PL.a!=null&&PL.b!=null&&(PL.el.currentTime>=PL.b||PL.el.currentTime<PL.a-.05))PL.el.currentTime=PL.a;drawWave();PL.raf=requestAnimationFrame(step)};PL.raf=requestAnimationFrame(step)}
function plPlay(){if(!PL.el||!PL.el.src)return;if(PL.loop&&PL.a!=null&&(PL.el.currentTime<PL.a||PL.el.currentTime>=PL.b))PL.el.currentTime=PL.a;PL.el.play().catch(()=>{})}
function updLoop(){const b=$('trPLoop');b.textContent='Loop: '+(PL.loop?'on':'off');b.setAttribute('aria-pressed',String(PL.loop));b.classList.toggle('on',PL.loop);$('trPClear').hidden=PL.a==null;drawWave()}
{const c=$('trWave');const tAt=e=>{const r=c.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*(PL.dur||(PL.el&&PL.el.duration)||0)};
 c.addEventListener('pointerdown',e=>{if(!PL.el)return;c.setPointerCapture(e.pointerId);PL.down={x:e.clientX,t:tAt(e),moved:false}});
 c.addEventListener('pointermove',e=>{if(!PL.down)return;if(Math.abs(e.clientX-PL.down.x)>4)PL.down.moved=true;if(PL.down.moved){const t2=tAt(e);PL.a=Math.min(PL.down.t,t2);PL.b=Math.max(PL.down.t,t2);drawWave()}});
 c.addEventListener('pointerup',e=>{const d=PL.down;PL.down=null;if(!d||!PL.el)return;if(!d.moved){PL.el.currentTime=d.t;drawWave()}else if(PL.b-PL.a>.15){PL.loop=true;updLoop();if(!PL.el.paused)PL.el.currentTime=PL.a;else PL.el.currentTime=PL.a}});
 addEventListener('resize',()=>drawWave())}
$('trPPlay').addEventListener('click',()=>{if(!PL.el)return;PL.el.paused?plPlay():PL.el.pause()});
$('trPSpeed').addEventListener('change',()=>{if(PL.el)PL.el.playbackRate=Number($('trPSpeed').value)||1});
$('trPLoop').addEventListener('click',()=>{if(PL.a==null){status('Drag on the sound to choose the passage to loop.');return}PL.loop=!PL.loop;updLoop()});
$('trPClear').addEventListener('click',()=>{PL.a=PL.b=null;PL.loop=false;updLoop()});
// ===== A new sheet: an empty grand staff in the chosen time, key and tempo =====
function keyFromName(k){const minor=/m$/.test(k),root=k.replace(/m$/,'');const PC={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11}[root]??0;const majT=minor?(PC+3)%12:PC;
 const COUNT={0:0,7:1,2:2,9:3,4:4,11:5,6:6,5:-1,10:-2,3:-3,8:-4,1:-5};let n=COUNT[majT]??0;if(n===6&&/b/.test(root))n=-6;
 const ORDER_S=[5,0,7,2,9,4,11],ORDER_F=[11,4,9,2,7,0,5],sig={};if(n>0)for(let i=0;i<n;i++)sig[ORDER_S[i]]='sharp';else for(let i=0;i<-n;i++)sig[ORDER_F[i]]='flat';
 return {abc:k,flats:n<0,sig}}
async function newSheet(){const meter=$('trNMeter').value,[mn,md]=meter.split('/').map(Number),upq=4,unitsBar=Math.round(mn*4/md*upq),bpm=Math.min(260,Math.max(30,Number($('trNBpm').value)||90));
 if(!window.ABCJS){status('Opening…');try{await loadScript(V+'abcjs-basic-min.js')}catch(e){status('The score library could not be loaded. Check the connection and try again.');return}}
 stopPlay();if(P.on)endTurn(false);curId=null;midiNotes=null;if(engine==='midi'){engine=engineBefore||'piano';engineBefore=null}$('trTracks').hidden=true;
 fileName=$('trNTitle').value.trim()||'Transcription';last={t0:0,secU:60/bpm/upq,unitsBar,bars:4,ev:[],rests:[],key:keyFromName($('trNKey').value),meter,bpm,upq};undo=[];sel=null;ENT.cursor=0;ENT.lastS=null;
 $('trBpm').value=bpm;$('trMeter').value=meter;status('');showSheetKey();
 draw();setupPractice();$('trResult').hidden=false;$('trNew').hidden=true;showScore(true);updCur();saveCurrent()}
$('trNGo').addEventListener('click',newSheet);
$('trNewSheet').addEventListener('click',()=>{$('trNew').hidden=false;$('trNew').scrollIntoView({block:'center',behavior:'smooth'});for(const d of document.querySelectorAll('#transcribePanel .tr-adj'))d.open=false});
function showSheetKey(){if(!last)return;const s=$('trKey'),k=last.key.abc;if(![...s.options].some(o=>o.value===k)){const o=document.createElement('option');o.value=k;o.textContent=k;s.append(o)}s.value=k;
 $('trAdjSum').textContent=k.replace(/m$/,' minor').replace(/^([A-G][b#]?)$/,'$1 major')+' · '+last.bpm+' · '+last.meter}
function sheetSettings(what){if(!last)return;
 if(engine==='midi'&&midiNotes&&!undo.length){render();return}   // an untouched MIDI import is simply written again
 const L=last;if(what==='key'){L.key=keyFromName($('trKey').value)}
 else if(what==='bpm'){L.bpm=Math.min(260,Math.max(30,Number($('trBpm').value)||L.bpm));L.secU=60/L.bpm/L.upq}
 else{const [mn,md]=$('trMeter').value.split('/').map(Number);L.meter=$('trMeter').value;L.unitsBar=Math.round(mn*4/md*L.upq);for(const e of L.ev){e.bar=Math.floor(e.s/L.unitsBar);e.d=Math.max(1,Math.min(e.d,(e.bar+1)*L.unitsBar-e.s))}for(const r of L.rests||[]){r.bar=Math.floor(r.s/L.unitsBar);r.d=Math.max(1,Math.min(r.d,(r.bar+1)*L.unitsBar-r.s))}L.bars=Math.max(L.bars,...L.ev.map(e=>e.bar+2),1)}
 showSheetKey();stopPlay();draw();setupPractice();updCur();scheduleSave()}
// ===== Writing notes: the value, dotted, rest, chord; a click on the staff or a key played puts them at the cursor =====
const ENT={dur:4,dot:false,chord:false,cursor:0,lastS:null,buf:[],bt:null};
const entDur=()=>ENT.dot&&ENT.dur>1?ENT.dur*1.5:ENT.dur;
function updCur(){if(!last)return;setTimeout(()=>{drawCursor();statusLine()},0);const bu=last.meter==='6/8'?Math.round(last.upq*1.5):last.upq,c=ENT.cursor,bar=Math.floor(c/last.unitsBar),inb=c-bar*last.unitsBar,beat=Math.floor(inb/bu)+1,off=inb%bu;
 $('trCurTxt').textContent='Next: bar '+(bar+1)+', beat '+beat+(off?' +'+off+'/'+bu:'')+(ENT.chord?' (chord)':'')}
// the note a click on the staff means: its height from the staff's top line (treble: F5, bass: A3), in the key
function pitchAt(x,y){const box=$('trScore'),tops=[...box.querySelectorAll('path.abcjs-top-line')].map(el=>el.getBoundingClientRect());if(!tops.length||!last)return null;
 const svg=box.querySelector('svg'),vb=svg&&svg.viewBox&&svg.viewBox.baseVal,scale=vb&&vb.width?svg.getBoundingClientRect().width/vb.width:1,step=3.876*scale;
 let best=null,bd=1e9;tops.forEach((r,i)=>{const top=r.top+r.height/2,d=Math.abs(y-(top+4*step));if(d<bd){bd=d;best={i,top}}});if(!best||bd>11*step)return null;
 const treble=best.i%2===0,k=Math.round((y-best.top)/step),idx=(treble?5*7+3:3*7+5)-k,oct=Math.floor(idx/7),L='CDEFGAB'[((idx%7)+7)%7],nat=NAT[L];
 const acc=last.key.sig[nat]==='sharp'?1:last.key.sig[nat]==='flat'?-1:0;return {p:Math.max(21,Math.min(108,(oct+1)*12+nat+acc)),st:treble?'RH':'LH'}}
function placeNotes(ps,staff,at){if(!last||!ps.length||P.on)return;const L=last,d0=at&&at.d?at.d:entDur();
 const s=at&&at.s!=null?at.s:ENT.chord&&ENT.lastS!=null?ENT.lastS:ENT.cursor,bar=Math.floor(s/L.unitsBar),end=(bar+1)*L.unitsBar,d=Math.max(1,Math.min(d0,end-s));
 const over=at&&at.d?0:Math.max(0,d0-(end-s));
 const news=[],tails=[];for(const p of [...new Set(ps)]){const q=Math.max(21,Math.min(108,p)),st=staff||(q>=60?'RH':'LH'),n={p:q,s,d,bar,v:.7,st};news.push(n);
  if(over){n.tie=true;tails.push({p:q,s:end,d:Math.min(over,L.unitsBar),bar:bar+1,v:.7,st})}}
 edit(()=>{for(const n of [...news,...tails]){L.rests=(L.rests||[]).filter(r=>!(r.st===n.st&&r.s<n.s+n.d&&r.s+r.d>n.s));if(!L.ev.some(e=>e.s===n.s&&e.p===n.p))L.ev.push(n)}if(tails.length&&bar+3>L.bars)L.bars=bar+3;if(bar+2>L.bars)L.bars=bar+2;sel=news.filter(n=>L.ev.includes(n))});
 ENT.justEntered=true;ENT.lastS=s;ENT.prevP=Math.max(...news.map(n=>n.p));if(staff)ENT.staff=staff;else if(news.length===1)ENT.staff=news[0].st;if(!ENT.chord&&!(at&&at.d))ENT.cursor=tails.length?tails[0].s+tails[0].d:s+d;updCur();
 if(window.ppPiano)window.ppPiano.load().then(()=>news.forEach(n=>window.ppPiano.play(n.p,600))).catch(()=>{})}
function addRest(){if(!last)return;const L=last,s=ENT.cursor,bar=Math.floor(s/L.unitsBar),d=Math.max(1,Math.min(entDur(),(bar+1)*L.unitsBar-s)),st=ENT.staff||'RH';
 edit(()=>{L.ev=L.ev.filter(e=>!(staffOf(e)===st&&e.s>=s&&e.s<s+d));L.rests=(L.rests||[]).filter(r=>!(r.st===st&&r.s<s+d&&r.s+r.d>s));L.rests.push({s,d,bar,st});if(bar+2>L.bars)L.bars=bar+2;sel=null});
 ENT.cursor=s+d;ENT.lastS=null;updCur()}
function removeRest(m){if(!last||!m)return;const st=m.hand==='LH'?'LH':'RH';edit(()=>{last.rests=(last.rests||[]).filter(r=>!(r.st===st&&r.s<m.s+m.d&&r.s+r.d>m.s))});restSel=null;$('trEdit').hidden=true}
function gather(m){ENT.buf.push(m);clearTimeout(ENT.bt);ENT.bt=setTimeout(()=>{const ps=ENT.buf;ENT.buf=[];placeNotes(ps)},90)}   // keys played together make a chord
function dotSelection(){const which=sel.slice(),L=last;edit(()=>{for(const x of which){const dotted=[3,6,12,24].includes(x.d),end=(x.bar+1)*L.unitsBar-x.s;if(dotted)x.d=Math.round(x.d/1.5);else if(x.d>1&&x.d*1.5<=end)x.d=Math.round(x.d*1.5)}})}
function addTie(){if(!last)return;const L=last,src=sel&&sel.length?sel.slice():null;if(!src){status('Select a note (or write one) to tie it.');return}
 const allTied=src.every(x=>tiedOn(x,L.ev));const made=[];
 edit(()=>{for(const x of src){if(allTied){x.tie=false;continue}const st=staffOf(x),nx=L.ev.find(e=>e!==x&&e.p===x.p&&staffOf(e)===st&&e.s===x.s+x.d);x.tie=true;if(nx)continue;
   const s=x.s+x.d,bar=Math.floor(s/L.unitsBar),d=Math.max(1,Math.min(entDur(),(bar+1)*L.unitsBar-s)),n={p:x.p,s,d,bar,v:x.v||.7,st};if(x.sp)n.sp=x.sp;
   L.rests=(L.rests||[]).filter(r=>!(r.st===st&&r.s<s+d&&r.s+r.d>s));L.ev.push(n);made.push(n);if(bar+2>L.bars)L.bars=bar+2}
  if(made.length)sel=made});
 if(made.length){ENT.cursor=made[0].s+made[0].d;ENT.lastS=made[0].s;ENT.justEntered=true;updCur()}}
// a note value chosen while a rest or a note you selected is on: that rest or note takes it
function applyDurToSelection(){if(!last)return false;const L=last,nd=ENT.dot&&ENT.dur>1?ENT.dur*1.5:ENT.dur;
 if(restSel){const m=restSel,st=m.hand==='LH'?'LH':'RH',s=m.s,bar=Math.floor(s/L.unitsBar),d=Math.max(1,Math.min(nd,(bar+1)*L.unitsBar-s));
  edit(()=>{L.rests=(L.rests||[]).filter(r=>!(r.st===st&&r.s<s+d&&r.s+r.d>s));L.ev=L.ev.filter(e=>!(staffOf(e)===st&&e.s>s&&e.s<s+d));L.rests.push({s,d,bar,st})});
  restSel=null;$('trEdit').hidden=true;ENT.cursor=s+d;ENT.lastS=null;updCur();return true}
 if(sel&&sel.length&&!ENT.justEntered){const which=sel.slice();edit(()=>{for(const x of which)x.d=Math.max(1,Math.min(nd,(x.bar+1)*L.unitsBar-x.s))});return true}
 return false}
function setDur(d){ENT.dur=d;for(const b of document.querySelectorAll('.tr-durs [data-dur]'))b.classList.toggle('on',Number(b.dataset.dur)===d);if(d===1&&ENT.dot)toggleDot(false)}
function toggleDot(v){if(v==null&&sel&&sel.length&&!ENT.justEntered){dotSelection();return}
 ENT.dot=v==null?!ENT.dot:v;if(ENT.dur===1)ENT.dot=false;$('trDot').setAttribute('aria-pressed',String(ENT.dot));$('trDot').classList.toggle('on',ENT.dot)}
function toggleChord(v){ENT.chord=v==null?!ENT.chord:v;$('trChord').setAttribute('aria-pressed',String(ENT.chord));$('trChord').classList.toggle('on',ENT.chord);updCur()}
function drawEntryKeys(){const lo=36,hi=84;let w='',b='';const whites=[];for(let m=lo;m<=hi;m++)if(![1,3,6,8,10].includes(m%12))whites.push(m);const W=100/whites.length;
 whites.forEach((m,i)=>{w+='<button type="button" class="w" data-ek="'+m+'" style="left:'+(i*W)+'%;width:'+W+'%"><span>'+(m%12===0?'C'+(Math.floor(m/12)-1):'')+'</span></button>';if(m+1<=hi&&[1,3,6,8,10].includes((m+1)%12))b+='<button type="button" class="b" data-ek="'+(m+1)+'" style="left:'+((i+1)*W-W*.3)+'%;width:'+(W*.6)+'%"></button>'});
 $('trEKeys').innerHTML=w+b}
document.addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('.tr-durs [data-dur]');if(d){setDur(Number(d.dataset.dur));applyDurToSelection();return}
 const bt=e.target.closest&&e.target.closest('button'),id=bt&&bt.id;if(id==='trDot')toggleDot();else if(id==='trRest')addRest();else if(id==='trChord')toggleChord();else if(id==='trTie')addTie();
 else if(id==='trKbBtn'){const box=$('trEKeys'),on=box.hidden;box.hidden=!on;if(on&&!box.innerHTML)drawEntryKeys();bt.setAttribute('aria-pressed',String(on));bt.classList.toggle('on',on)}
 else if(id==='trCurL'){ENT.cursor=Math.max(0,ENT.cursor-entDur());ENT.lastS=null;updCur()}else if(id==='trCurR'){ENT.cursor+=entDur();ENT.lastS=null;updCur()}});
document.addEventListener('pointerdown',e=>{const k=e.target.closest&&e.target.closest('#trEKeys [data-ek]');if(!k)return;e.preventDefault();gather(Number(k.dataset.ek))});
addEventListener('pp-midi-note',e=>{if(!P.on&&last&&!$('trResult').hidden&&$('transcribePanel').offsetParent)gather(e.detail.m)});
// ⌘Z undoes, ⌘⇧Z (or ⌘Y) redoes; with a note selected ⌘↑ / ⌘↓ move it an octave
document.addEventListener('keydown',e=>{const pan=$('transcribePanel');if(!pan.offsetParent||P.on||!last||!(e.metaKey||e.ctrlKey))return;const f=document.activeElement;if(f&&(f.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(f.tagName)))return;
 const k=e.key.toLowerCase();
 if(k==='z'&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();const b=document.querySelector('[data-ed="undo"]');if(b&&undo.length)b.click()}
 else if((k==='z'&&e.shiftKey)||k==='y'){e.preventDefault();e.stopImmediatePropagation();doRedo()}
 else if(sel&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();e.stopImmediatePropagation();const d=e.key==='ArrowUp'?12:-12,which=sel.slice();edit(()=>{for(const x of which)x.p=Math.max(21,Math.min(108,x.p+d))})}},true);
function doRedo(){if(!redo.length||!last)return;undo.push(snapNow());restoreSnap(redo.pop());sel=null;scheduleSave();stopPlay();draw();select(null,true);$('trUndo').disabled=!undo.length}
// A–G write a note in the key, in the octave nearest the previous note (as MuseScore does); Shift + letter adds it to the chord, above its top note
function placeLetter(L,toChord){if(!last)return;const nat=NAT[L],acc=last.key.sig[nat]==='sharp'?1:last.key.sig[nat]==='flat'?-1:0,pc=((nat+acc)%12+12)%12;
 const ref=ENT.prevP||67;let p;
 if(toChord&&ENT.lastS!=null){const chord=last.ev.filter(e=>e.s===ENT.lastS),top=chord.length?Math.max(...chord.map(e=>e.p)):ref;p=top+1;while(((p%12)+12)%12!==pc)p++}
 else{p=ref-6;while(((p%12)+12)%12!==pc)p++}
 const was=ENT.chord,keep=ENT.prevP;if(toChord)ENT.chord=true;const q=Math.max(21,Math.min(108,p));placeNotes([q],ENT.staff||(q>=60?'RH':'LH'));ENT.chord=was;if(toChord)ENT.prevP=keep;updCur()}   // a note added to the chord doesn't move the octave reference
// ♯ ♭ ♮ on the selected notes (or the ones just written): the sharp, flat or natural of the letter they are written on
function applyAcc(a){if(!sel||!last)return;const which=sel.slice();edit(()=>{for(const x of which){const L=x.sp||(last.key.flats?LETTERS_F:LETTERS_S)[x.p%12][0],nat=NAT[L],base=Math.round((x.p-nat)/12)*12+nat;x.p=Math.max(21,Math.min(108,base+a));x.sp=L}});
 if(window.ppPiano)window.ppPiano.load().then(()=>which.forEach(n=>window.ppPiano.play(n.p,500))).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tr-accs [data-acc]');if(b)applyAcc(Number(b.dataset.acc))});
// the tempo, written above the first staff (the score itself leaves it out so the first bar lines up on both staves)
const TEMPO_Q='<svg viewBox="-60 -1100 720 1300" height="22" aria-hidden="true"><path transform="scale(1,-1)" fill="currentColor" d="M300 875V103C279 123 248 134 213 134C116 134 0 52 0 -40C0 -83 31 -131 112 -131C216 -131 325 -46 325 42V875Z"/></svg>';
function drawTempo(){const box=$('trScore');let tg=box.querySelector('.tr-tempo');if(!last){if(tg)tg.remove();return}
 const top=box.querySelector('path.abcjs-top-line');if(!top){if(tg)tg.remove();return}
 const r=top.getBoundingClientRect(),br=box.getBoundingClientRect();if(!tg){tg=document.createElement('div');tg.className='tr-tempo';box.append(tg)}box.style.position='relative';
 tg.innerHTML=TEMPO_Q+'<span>= '+last.bpm+'</span>';tg.style.left=Math.round(r.left-br.left+34)+'px';tg.style.top=Math.round(r.top-br.top-40)+'px'}
// the blue cursor: a line through both staves where the next note goes
function drawCursor(){const box=$('trScore');let ln=box.querySelector('.tr-cursor');if(!last||P.on||!visual||!marks.length){if(ln)ln.remove();return}
 const c=ENT.cursor;let best=null,bk=1e9;
 for(const m of marks){const s0=m.rest?m.s:m.events?m.events[0].s:null;if(s0==null)continue;const len=m.rest?m.d:Math.max(1,...m.events.map(e=>e.d));if(c>=s0&&c<s0+len&&c-s0<bk){bk=c-s0;best={m,s0,len}}}
 if(!best){if(ln)ln.remove();return}
 const el=visual.getElementFromChar&&visual.getElementFromChar(best.m.a),node=el&&el.abselem&&el.abselem.elemset&&el.abselem.elemset[0];if(!node||!node.getBoundingClientRect){if(ln)ln.remove();return}
 const r=node.getBoundingClientRect(),br=box.getBoundingClientRect(),svg=box.querySelector('svg'),vb=svg&&svg.viewBox&&svg.viewBox.baseVal,step=3.876*(vb&&vb.width?svg.getBoundingClientRect().width/vb.width:1);
 const tops=[...box.querySelectorAll('path.abcjs-top-line')].map(x=>x.getBoundingClientRect().top);let tr=null;for(let i=0;i+1<tops.length;i+=2)if(tops[i]<=r.top+r.height&&(tr==null||tops[i]>tr.t))tr={t:tops[i],b:tops[i+1]};if(!tr&&tops.length>1)tr={t:tops[0],b:tops[1]};if(!tr)return;
 const x=(best.s0===c?r.left-4:r.left+(c-best.s0)/best.len*r.width)-br.left;
 if(!ln){ln=document.createElement('div');ln.className='tr-cursor';box.append(ln)}box.style.position='relative';
 ln.style.left=Math.round(x)+'px';ln.style.top=Math.round(tr.t-br.top-3*step)+'px';ln.style.height=Math.round(tr.b-tr.t+11*step)+'px'}
// what is selected, or where the cursor is
const DNAME={16:'whole',8:'half',4:'quarter',2:'eighth',1:'sixteenth',24:'dotted whole',12:'dotted half',6:'dotted quarter',3:'dotted eighth'};
function statusLine(){const sl=$('trSL');if(!sl||!last)return;const bu=last.meter==='6/8'?Math.round(last.upq*1.5):last.upq,where=s=>'bar '+(Math.floor(s/last.unitsBar)+1)+', beat '+(Math.floor((s%last.unitsBar)/bu)+1)+(s%bu?' +'+(s%bu)+'/'+bu:'');
 if(sel&&sel.length){const s=sel[0];sl.textContent=(sel.length>1?'Chord: ':'Note: ')+sel.slice().sort((a,b)=>b.p-a.p).map(x=>nm(x.p)).join(' ')+' · '+(DNAME[s.d]||s.d+'/16')+' · '+where(s.s)}
 else sl.textContent='Cursor: '+where(ENT.cursor)+' · next note: '+(DNAME[entDur()]||'')+(ENT.chord?' · adding to the chord':'')}
// keys while writing: 1–5 note values, . dotted, R rest, C chord, ← → cursor, space plays or pauses the recording
document.addEventListener('keydown',e=>{const pan=$('transcribePanel');if(!pan.offsetParent||P.on||e.metaKey||e.ctrlKey||e.altKey)return;const f=document.activeElement;if(f&&(f.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(f.tagName)))return;
 const map={'3':1,'4':2,'5':4,'6':8,'7':16};   // as in MuseScore
 if(e.code==='Space'&&PL.el&&PL.el.src){e.preventDefault();e.stopImmediatePropagation();PL.el.paused?plPlay():PL.el.pause();return}
 if(!last)return;
 if(map[e.key]){setDur(map[e.key]);applyDurToSelection();e.preventDefault()}else if(e.key==='+'){addTie();e.preventDefault()}else if(e.key==='.'){toggleDot();e.preventDefault()}else if(e.key==='0'||e.key==='r'||e.key==='R'){addRest();e.preventDefault()}
 else if(/^[a-gA-G]$/.test(e.key)){placeLetter(e.key.toUpperCase(),e.shiftKey);e.preventDefault()}
 else if(!sel&&e.key==='ArrowLeft'){ENT.cursor=Math.max(0,ENT.cursor-entDur());ENT.lastS=null;updCur();e.preventDefault()}else if(!sel&&e.key==='ArrowRight'){ENT.cursor+=entDur();ENT.lastS=null;updCur();e.preventDefault()}},true);
window.ppTranscribe={render:()=>notesRaw&&render(),abc:()=>window.__trAbc||'',targets:()=>P.targets.map(e=>e.p),notes:()=>{try{return pickNotes().map(n=>[n.pitchMidi,+n.startTimeSeconds.toFixed(2),+n.durationSeconds.toFixed(2)])}catch(e){return []}},engine:()=>engine,start:()=>pianoStart,startOf:(x,sr)=>detectPianoStart(x,sr),midi:()=>last?Array.from(midiBytes()):[],chords:()=>last?chartBars().map(b=>b.chords.join(' ')):[],xml:()=>{exportXML();return window.__trXml||''},evs:()=>last?last.ev.map(e=>[e.p,e.s,e.d]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]):[]};
})();
