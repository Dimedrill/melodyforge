// Экспорт: WAV, MP3 (lamejs подгружается по требованию), MIDI.
import {SR} from './util.js';
import {DR} from './data.js';

/* ---------- экспорт ---------- */
function toI16(f){
  var o=new Int16Array(f.length);
  for(var i=0;i<f.length;i++){var x=Math.max(-1,Math.min(1,f[i]));o[i]=x<0?x*32768:x*32767;}
  return o;
}
function wavBlob(pcm){
  var n=pcm[0].length,ab=new ArrayBuffer(44+n*4),dv=new DataView(ab);
  function w(str,o){for(var i=0;i<str.length;i++)dv.setUint8(o+i,str.charCodeAt(i));}
  w('RIFF',0);dv.setUint32(4,36+n*4,true);w('WAVE',8);w('fmt ',12);
  dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);
  dv.setUint32(24,SR,true);dv.setUint32(28,SR*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);
  w('data',36);dv.setUint32(40,n*4,true);
  var L=toI16(pcm[0]),R=toI16(pcm[1]),p=44;
  for(var i=0;i<n;i++){dv.setInt16(p,L[i],true);dv.setInt16(p+2,R[i],true);p+=4;}
  return new Blob([ab],{type:'audio/wav'});
}
var lamePromise=null;
function loadLame(){
  if(window.lamejs)return Promise.resolve();
  if(lamePromise)return lamePromise;
  var urls=['https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js','https://unpkg.com/lamejs@1.2.1/lame.min.js'];
  lamePromise=new Promise(function(res,rej){
    var i=0;
    (function next(){
      if(i>=urls.length){lamePromise=null;rej(new Error('не удалось загрузить MP3-кодировщик, проверьте интернет'));return;}
      var sc=document.createElement('script');
      sc.src=urls[i++];
      sc.onload=function(){if(window.lamejs)res();else next();};
      sc.onerror=next;
      document.head.appendChild(sc);
    })();
  });
  return lamePromise;
}
function mp3Blob(pcm){
  return loadLame().then(function(){
    var enc=new window.lamejs.Mp3Encoder(2,SR,192);
    var L=toI16(pcm[0]),R=toI16(pcm[1]),parts=[],B=1152;
    for(var i=0;i<L.length;i+=B){
      var b=enc.encodeBuffer(L.subarray(i,i+B),R.subarray(i,i+B));
      if(b.length)parts.push(new Int8Array(b));
    }
    var e=enc.flush();
    if(e.length)parts.push(new Int8Array(e));
    return new Blob(parts,{type:'audio/mpeg'});
  });
}
function midiBlob(s){
  var PPQ=96,T=PPQ/4,ev=[],i;
  for(i=0;i<s.notes.length;i++){
    var n=s.notes[i];
    ev.push({t:n.start*T,on:1,p:n.pitch,v:n.vel});
    ev.push({t:(n.start+n.len)*T,on:0,p:n.pitch,v:0});
  }
  ev.sort(function(a,b){return a.t-b.t||a.on-b.on;});
  function vlq(x){var b=[x&127];x>>=7;while(x>0){b.unshift((x&127)|128);x>>=7;}return b;}
  var d=[],us=Math.round(60000000/s.bpm),name='MelodyForge';
  d.push(0,255,3,name.length);
  for(i=0;i<name.length;i++)d.push(name.charCodeAt(i));
  d.push(0,255,81,3,(us>>16)&255,(us>>8)&255,us&255);
  d.push(0,255,88,4,4,2,24,8);
  var last=0;
  for(i=0;i<ev.length;i++){
    var e=ev[i],q=vlq(e.t-last);
    for(var j=0;j<q.length;j++)d.push(q[j]);
    d.push(e.on?144:128,e.p,e.v);
    last=e.t;
  }
  var endQ=vlq(Math.max(0,s.bars*16*T-last));
  for(i=0;i<endQ.length;i++)d.push(endQ[i]);
  d.push(255,47,0);
  var len=d.length;
  var head=[77,84,104,100,0,0,0,6,0,0,0,1,(PPQ>>8)&255,PPQ&255,77,84,114,107,(len>>>24)&255,(len>>16)&255,(len>>8)&255,len&255];
  return new Blob([new Uint8Array(head.concat(d))],{type:'audio/midi'});
}
function download(blob,name){
  var a=document.createElement('a'),url=URL.createObjectURL(blob);
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},8000);
}
function drumMidiBlob(s){
  var T=24,ev=[],i,j;
  for(i=0;i<s.hits.length;i++){
    var t=Math.round(s.hits[i].start*T),p=DR[s.hits[i].inst].midi;
    ev.push({t:t,on:1,p:p,v:s.hits[i].vel});
    ev.push({t:t+12,on:0,p:p,v:0});
  }
  ev.sort(function(a,b){return a.t-b.t||a.on-b.on;});
  function vlq(x){var b=[x&127];x>>=7;while(x>0){b.unshift((x&127)|128);x>>=7;}return b;}
  var d=[],us=Math.round(60000000/s.bpm),name='MelodyForge Drums',q;
  d.push(0,255,3,name.length);
  for(i=0;i<name.length;i++)d.push(name.charCodeAt(i));
  d.push(0,255,81,3,(us>>16)&255,(us>>8)&255,us&255);
  d.push(0,255,88,4,4,2,24,8);
  var last=0;
  for(i=0;i<ev.length;i++){
    q=vlq(ev[i].t-last);
    for(j=0;j<q.length;j++)d.push(q[j]);
    d.push(ev[i].on?153:137,ev[i].p,ev[i].v);
    last=ev[i].t;
  }
  q=vlq(Math.max(0,s.bars*16*T-last));
  for(j=0;j<q.length;j++)d.push(q[j]);
  d.push(255,47,0);
  var len=d.length;
  var head=[77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,(len>>>24)&255,(len>>16)&255,(len>>8)&255,len&255];
  return new Blob([new Uint8Array(head.concat(d))],{type:'audio/midi'});
}

export {wavBlob,mp3Blob,midiBlob,drumMidiBlob,download};
