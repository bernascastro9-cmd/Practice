// Keys and their seventh chords, spelled properly (E♭ major: Fm7 is F A♭ C E♭).
// Minor keys use the natural minor (for now no harmonic or melodic minor): v m7 and ♭VII7.
(function(){
 const LET=['C','D','E','F','G','A','B'],LPC=[0,2,4,5,7,9,11];
 const name=(li,pc)=>{const acc=((pc-LPC[li])%12+18)%12-6;return LET[li]+(acc===2?'𝄪':acc===-2?'𝄫':acc>0?'♯'.repeat(acc):'♭'.repeat(-acc))};
 // [letter index, pitch class] of each tonic, as usually written
 const MAJ=[[0,0],[4,7],[1,2],[5,9],[2,4],[6,11],[3,6],[1,1],[5,8],[2,3],[6,10],[3,5]];
 const MIN=[[5,9],[2,4],[6,11],[3,6],[0,1],[4,8],[2,3],[6,10],[3,5],[0,0],[4,7],[1,2]];
 const Q={maj7:{iv:[0,4,7,11],sym:'maj7',name:'Major 7th',f:'1 3 5 7'},m7:{iv:[0,3,7,10],sym:'m7',name:'Minor 7th',f:'1 ♭3 5 ♭7'},
  dom7:{iv:[0,4,7,10],sym:'7',name:'Dominant 7th',f:'1 3 5 ♭7'},m7b5:{iv:[0,3,6,10],sym:'m7♭5',name:'Minor 7th ♭5',f:'1 ♭3 ♭5 ♭7'},
  dim7:{iv:[0,3,6,9],sym:'°7',name:'Diminished 7th',f:'1 ♭3 ♭5 𝄫7'}};
 // degree: roman numeral, semitones from the tonic, quality, function (T tonic, S subdominant, D dominant)
 const DEG={major:[['I',0,'maj7','T'],['ii',2,'m7','S'],['iii',4,'m7','T'],['IV',5,'maj7','S'],['V',7,'dom7','D'],['vi',9,'m7','T'],['vii',11,'m7b5','D']],
  minor:[['i',0,'m7','T'],['ii',2,'m7b5','S'],['♭III',3,'maj7','T'],['iv',5,'m7','S'],['v',7,'m7','D'],['♭VI',8,'maj7','S'],['♭VII',10,'dom7','D']]};
 const DEGNAME=['tonic','supertonic','mediant','subdominant','dominant','submediant','leading tone'];
 const keys=[...MAJ.map(([l,p])=>({id:name(l,p),li:l,pc:p,minor:false})),...MIN.map(([l,p])=>({id:name(l,p)+'m',li:l,pc:p,minor:true}))];
 const keyLabel=k=>k.id.replace(/m$/,'')+(k.minor?' minor':' major');
 function chords(key){
  return DEG[key.minor?'minor':'major'].map(([roman,st,q,fn],i)=>{
   const li=(key.li+i)%7,pc=(key.pc+st)%12,root=name(li,pc),Qd=Q[q];
   const notes=Qd.iv.map((iv,j)=>name((li+2*j)%7,(pc+iv)%12));
   return {i,roman,fn,q,root,pc,symbol:root+Qd.sym,notes,quality:Qd.name,formula:Qd.f,degName:DEGNAME[i],midi:Qd.iv.map(iv=>pc+iv)}});
 }
 // a key from text like "E♭ major", "Eb Major", "F# Minor", "Cm"
 function findKey(text){const t=String(text||'').trim().replace(/b/g,'♭').replace(/#/g,'♯').replace(/^([a-g])/,c=>c.toUpperCase());
  const m=t.match(/^([A-G][♭♯]?)\s*(m(?:in(?:or)?)?|maj(?:or)?|M(?:ajor|inor)?)?/i);if(!m)return null;
  const rest=t.slice(m[1].length).trim(),minor=/^(m|min|minor)\b/i.test(rest)&&!/^maj/i.test(rest);
  const li=LET.indexOf(m[1][0]);let pc=LPC[li];for(const c of m[1].slice(1))pc+=c==='♯'?1:-1;pc=(pc+12)%12;
  return keys.find(k=>k.minor===minor&&k.pc===pc)||null}
 window.ppTheory={keys,keyLabel,chords,findKey,name};
})();
