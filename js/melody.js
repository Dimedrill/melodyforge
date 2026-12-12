// Генерация мелодии: подбор параметров и сочинение нот (чистая логика, без DOM и звука).
import {rnd,ri,pick,wpick,mod7,NOTE_NAMES} from './util.js';
import {SCALES,GENRES,MOODS,CHORD_INST,CH} from './data.js';

/* ---------- выбор параметров (с автоподбором) ---------- */
// u — выбор пользователя: {genre,mood,style,inst,root,scale,bars,bpm}; пустая строка = «Авто».
function resolveParams(u){
  var bpmIn=parseInt(u.bpm,10);
  var hasBpm=isFinite(bpmIn);
  var auto={},k,w;
  var genre=u.genre;
  if(!genre){
    w={};
    for(k in GENRES){
      var g=GENRES[k],x=1;
      if(u.mood)x*=(g.moods[u.mood]||.15);
      if(u.style)x*=(g.styles[u.style]||.3);
      if(u.inst)x*=(g.inst[u.inst]||.3);
      if(hasBpm)x*=(bpmIn>=g.bpm[0]-5&&bpmIn<=g.bpm[1]+5)?5:.3;
      w[k]=x;
    }
    genre=wpick(w);auto.genre=true;
  }
  var G=GENRES[genre];
  var mood=u.mood;
  if(!mood){
    w={};
    for(k in G.moods)w[k]=G.moods[k]*(u.scale?(MOODS[k].scales[u.scale]||.1):1);
    mood=wpick(w);auto.mood=true;
  }
  var scale=u.scale;
  if(!scale){scale=wpick(MOODS[mood].scales);auto.scale=true;}
  var root;
  if(u.root===''){root=ri(0,11);auto.root=true;}else root=parseInt(u.root,10);
  var bpm;
  if(hasBpm){bpm=Math.max(50,Math.min(220,bpmIn));}
  else{bpm=ri(G.bpm[0],G.bpm[1]);auto.bpm=true;}
  var style=u.style;
  if(!style){style=wpick(G.styles);auto.style=true;}
  var inst=u.inst;
  if(!inst){inst=wpick(G.inst);auto.inst=true;}
  var bars;
  if(u.bars)bars=parseInt(u.bars,10);else{bars=bpm>=110?8:4;auto.bars=true;}
  return {genre:genre,mood:mood,scale:scale,root:root,bpm:bpm,style:style,inst:inst,bars:bars,auto:auto};
}

/* ---------- генерация нот ---------- */
function generate(P){
  var S=SCALES[P.scale],G=GENRES[P.genre],M=MOODS[P.mood];
  var rootMidi=(P.root<=5?60:48)+P.root;
  var prog=pick(S.prog);
  var use7=rnd()<G.seventh;
  var pw=P.style==='chords'&&(P.inst==='guitar'||P.inst==='overdrive');
  var notes=[];
  function d2m(d){return rootMidi+12*Math.floor(d/7)+S.iv[mod7(d)];}
  function add(start,len,deg,vel,layer){notes.push({start:start,len:len,pitch:d2m(deg),vel:Math.max(30,Math.min(127,Math.round(vel))),layer:layer});}
  function snap(deg,c){
    var set=[mod7(c),mod7(c+2),mod7(c+4)],tries=[0,-1,1,-2,2];
    for(var i=0;i<tries.length;i++){if(set.indexOf(mod7(deg+tries[i]))>=0)return deg+tries[i];}
    return deg;
  }
  function clampD(d){while(d>15)d-=7;while(d<3)d+=7;return d;}

  function addChords(pattern,vel){
    for(var b=0;b<P.bars;b++){
      var c=prog[b%4];
      var r0=mod7(c);if(r0>4)r0-=7;
      var tones=pw?[r0-7,r0-3,r0]:[0,2,4].concat(use7?[6]:[]).map(function(x){var r=mod7(c+x);return r>4?r-7:r;});
      for(var j=0;j<pattern.length;j++){
        var pr=pattern[j];
        for(var t=0;t<tones.length;t++)add(b*16+pr[0],pr[1],tones[t],vel+(pr[0]%4===0?4:-4)+ri(-3,3),'ch');
      }
    }
  }

  var TEMPL=[[0,3,6],[0,3,6,10],[0,3,6,8,11,14],[0,6,8,14],[0,4,7,10],[0,2,3,6,8],[0,3,6,9,12],[0,4,6,8,12],[0,2,4,8,10],[2,4,6,8,12]];
  function rhythm(kind){
    var pos=[];
    if(kind==='simple'&&rnd()<.4)return pick(TEMPL).slice();
    var pr=kind==='busy'?[.95,.8,.75,.65,.25]:[.9,.55,.45,.35,.07];
    for(var s=0;s<16;s++){
      var p=s===0?pr[0]:s===8?pr[1]:s%4===0?pr[2]:s%2===0?pr[3]:pr[4];
      if(rnd()<Math.min(.97,p*M.dens))pos.push(s);
    }
    var mn=kind==='busy'?6:3,mx=kind==='busy'?12:6,guard=0;
    while(pos.length<mn&&guard++<80){var q=ri(0,7)*2;if(pos.indexOf(q)<0)pos.push(q);}
    while(pos.length>mx)pos.splice(ri(1,pos.length-1),1);
    pos.sort(function(a,b){return a-b;});
    return pos;
  }
  function lens(pos,kind){
    return pos.map(function(p,i){
      var gap=(i<pos.length-1?pos[i+1]:16)-p;
      if(kind==='busy')return Math.min(gap,4);
      return gap<=4?gap:(rnd()<.5?Math.min(gap,8):4);
    });
  }
  var STEP_W={'-4':.2,'-3':.4,'-2':1,'-1':3,'0':1.4,'1':3,'2':1,'3':.4,'4':.2};
  function contour(n){
    var st=[0],cur=0;
    for(var i=1;i<n;i++){
      var d=parseInt(wpick(STEP_W),10);
      if(cur+d>5||cur+d<-4)d=-d;
      cur+=d;st.push(cur);
    }
    return st;
  }
  function motif(kind,pos){pos=pos||rhythm(kind);return {pos:pos,len:lens(pos,kind),step:contour(pos.length)};}
  function vary(m){
    var v={pos:m.pos.slice(),len:m.len.slice(),step:m.step.slice()};
    var k=Math.min(v.step.length-1,ri(1,2));
    for(var i=v.step.length-k;i<v.step.length;i++){if(i>0)v.step[i]+=pick([-2,-1,1,2]);}
    return v;
  }
  function ending(m){
    var v={pos:[],len:[],step:[]};
    for(var i=0;i<m.pos.length;i++){
      if(m.pos[i]<8){v.pos.push(m.pos[i]);v.len.push(Math.min(m.len[i],8-m.pos[i]));v.step.push(m.step[i]);}
    }
    v.pos.push(8);v.len.push(pick([6,8]));v.step.push(pick([0,0,-1,2]));
    return v;
  }
  function addMelody(kind){
    var A=motif(kind),B=rnd()<.5?motif(kind,A.pos.slice()):motif(kind),A2=vary(A),E=ending(A);
    var seq=pick([[A,A2,A,B],[A,B,A,E],[A,A,B,E],[A,B,A2,B]]);
    if(P.bars===8){
      var sec=seq.slice();sec[3]=E;
      if(rnd()<.5)sec[1]=vary(seq[1]);
      seq=seq.concat(sec);
    }
    for(var b=0;b<P.bars;b++){
      var m=seq[b],c=prog[b%4],anchor=snap(9,c);
      for(var i=0;i<m.pos.length;i++){
        var p=m.pos[i],d=anchor+m.step[i];
        if(i===0||p%8===0||m.len[i]>=4)d=snap(d,c);
        d=clampD(d);
        add(b*16+p,m.len[i],d,(p%4===0?104:p%2===0?92:84)+ri(-5,5),'mel');
      }
    }
  }
  function addArp(){
    var fast=['techno','synthwave','edm','house'].indexOf(P.genre)>=0||P.bpm<105;
    var sz=fast?(rnd()<.75?1:2):(rnd()<.8?2:1);
    var n=16/sz,i;
    var shape=pick([[0,1,2,3],[3,2,1,0],[0,1,2,3,2,1],[0,2,1,3],[0,1,2,0,1,2,0,1],[0,2,3,2,4,2,3,2],[0,1,2,3,4,3,2,1]]);
    if(rnd()<.2){shape=[0];for(i=1;i<8;i++)shape.push(ri(0,4));}
    var mask=[];
    for(i=0;i<n;i++)mask.push(i===0||rnd()<.88);
    for(var b=0;b<P.bars;b++){
      var c=mod7(prog[b%4]),base=c<=3?c+7:c;
      var tones=[base,base+2,base+4,base+7,base+9];
      for(i=0;i<n;i++){
        if(!mask[i])continue;
        add(b*16+i*sz,sz,clampD(tones[shape[i%shape.length]]),((i*sz)%4===0?102:86)+ri(-4,4),'mel');
      }
    }
  }

  if(P.style==='arp')addArp();
  else if(P.style==='chords'){
    var dance=['house','edm','techno'].indexOf(P.genre)>=0,latin=['reggaeton','afrobeats'].indexOf(P.genre)>=0,rk=P.genre==='rock';
    var pat=dance?pick([CH.offbeat,CH.tresillo,CH.push,CH.stab]):latin?pick([CH.tresillo,CH.push,CH.half]):rk?pick([CH.eighths,CH.eighths,CH.drive,CH.rock,CH.push,CH.half]):pick([CH.whole,CH.half,CH.tresillo,CH.push]);
    addChords(pat,92);
  }
  else if(P.style==='combo'){addChords(P.bpm>=120?CH.whole:pick([CH.whole,CH.half]),66);addMelody('simple');}
  else addMelody(P.style);

  notes.sort(function(a,b){return a.start-b.start||a.pitch-b.pitch;});
  var seen={},out=[];
  for(var z=0;z<notes.length;z++){var key=notes[z].start+':'+notes[z].pitch;if(seen[key])continue;seen[key]=1;out.push(notes[z]);}

  var chordNames=prog.map(function(c){
    var i=mod7(c);
    function iv(x){return S.iv[mod7(i+x)]+(i+x>=7?12:0)-S.iv[i];}
    var t=iv(2),f=iv(4),sv=iv(6);
    var nm=NOTE_NAMES[(P.root+S.iv[i])%12]+(f===6?'dim':f===8?'aug':t===3?'m':'');
    if(pw)nm=NOTE_NAMES[(P.root+S.iv[i])%12]+'5';
    else if(use7)nm+=(sv===11?'maj7':'7');
    return nm;
  });

  return {genre:P.genre,mood:P.mood,scale:P.scale,root:P.root,bpm:P.bpm,style:P.style,inst:P.inst,bars:P.bars,auto:P.auto,
    notes:out,chordNames:chordNames,chordInst:P.style==='combo'?CHORD_INST[P.inst]:P.inst,pcm:null};
}

export {resolveParams,generate};
