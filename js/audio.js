// Звук: синтезатор инструментов и барабанов + рендер петли в PCM через OfflineAudioContext.
import {SR,midiHz} from './util.js';
import {INST} from './data.js';
import {hasSample,sampleVoice} from './sampler.js';

/* ---------- синтез звука ---------- */
var DRV={};
function driveCurve(k){
  if(DRV[k])return DRV[k];
  var n=1024,c=new Float32Array(n),i;
  for(i=0;i<n;i++)c[i]=Math.tanh(k*(i*2/(n-1)-1));
  DRV[k]=c;return c;
}
function voice(ctx,out,I,f,t,dur,vel){
  var v=Math.pow(vel/127,1.4);
  var off=Math.max(t+dur,t+I.a+.01),end=off+I.r*2.5+.05;
  var amp=ctx.createGain();
  amp.gain.setValueAtTime(0,t);
  amp.gain.linearRampToValueAtTime(I.peak*v,t+I.a);
  amp.gain.setTargetAtTime(I.peak*v*I.s,t+I.a,I.d/3);
  amp.gain.setTargetAtTime(0,off,I.r/3);
  amp.connect(out);
  var dest=amp;
  if(I.lp){
    var fl=ctx.createBiquadFilter();
    fl.type='lowpass';fl.Q.value=I.lp.q||.7;
    var f0=I.lp.abs||Math.min(I.lp.max,f*I.lp.m);
    fl.frequency.setValueAtTime(f0,t);
    if(I.lp.to)fl.frequency.setTargetAtTime(Math.min(f0,f*I.lp.to),t,I.lp.tc);
    fl.connect(amp);dest=fl;
  }
  if(I.drive){
    var ws=ctx.createWaveShaper();
    ws.curve=driveCurve(I.drive);ws.oversample='2x';
    ws.connect(dest);dest=ws;
  }
  var mod=null,vib=null;
  if(I.fm){
    var m=ctx.createOscillator(),mg=ctx.createGain();
    m.frequency.value=f*I.fm.ratio;
    var bright=Math.min(1,700/f);
    mg.gain.setValueAtTime(f*I.fm.idx*bright*(.5+.5*v),t);
    mg.gain.setTargetAtTime(f*I.fm.end,t,I.fm.tc);
    m.connect(mg);m.start(t);m.stop(end);mod=mg;
  }
  if(I.vib){
    var l=ctx.createOscillator(),lg=ctx.createGain();
    l.frequency.value=I.vib.rate;
    lg.gain.setValueAtTime(0,t);
    lg.gain.linearRampToValueAtTime(f*I.vib.depth,t+.25);
    l.connect(lg);l.start(t);l.stop(end);vib=lg;
  }
  for(var i=0;i<I.osc.length;i++){
    var o=I.osc[i],os=ctx.createOscillator(),og=ctx.createGain();
    os.type=o[0];os.frequency.value=f*o[1];os.detune.value=o[2];og.gain.value=o[3];
    os.connect(og);og.connect(dest);
    if(mod)mod.connect(os.frequency);
    if(vib)vib.connect(os.frequency);
    os.start(t);os.stop(end);
  }
}
function impulse(ctx,sec){
  var n=Math.floor(sec*SR),b=ctx.createBuffer(2,n,SR);
  for(var ch=0;ch<2;ch++){
    var d=b.getChannelData(ch);
    for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  }
  return b;
}
// Какие сэмплы нужны мелодии: [{dir,midi}] — передайте в loadSamples() перед renderAudio().
function neededSamples(s){
  var seen={},out=[];
  for(var i=0;i<s.notes.length;i++){
    var nt=s.notes[i],I=INST[nt.layer==='ch'?s.chordInst:s.inst];
    if(!I.sample)continue;
    var key=I.sample.dir+'/'+nt.pitch;
    if(!seen[key]){seen[key]=1;out.push({dir:I.sample.dir,midi:nt.pitch});}
  }
  return out;
}
// Инструмент играет сэмплами, только если загружены ВСЕ его ноты — иначе целиком синтезаторная замена.
function sampledInstruments(s){
  var ok={};
  for(var i=0;i<s.notes.length;i++){
    var nt=s.notes[i],key=nt.layer==='ch'?s.chordInst:s.inst,I=INST[key];
    if(!I.sample){ok[key]=false;continue;}
    if(ok[key]===false)continue;
    ok[key]=hasSample(I.sample.dir,nt.pitch);
  }
  return ok;
}
function renderAudio(s){
  var OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!OAC)return Promise.reject(new Error('Браузер не поддерживает Web Audio'));
  var s16=60/s.bpm/4,n=Math.round(s.bars*16*s16*SR),tailN=Math.round(3.5*SR);
  var ctx=new OAC(2,n+tailN,SR);
  var bus=ctx.createGain(),master=ctx.createGain();
  master.connect(ctx.destination);bus.connect(master);
  var dl=ctx.createDelay(2),fb=ctx.createGain(),ds=ctx.createGain();
  dl.delayTime.value=Math.min(1.9,s16*3);fb.gain.value=.3;ds.gain.value=.16;
  bus.connect(ds);ds.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(master);
  var cv=ctx.createConvolver(),rs=ctx.createGain();
  cv.buffer=impulse(ctx,2.4);rs.gain.value=.3;
  bus.connect(rs);rs.connect(cv);cv.connect(master);
  var ready=sampledInstruments(s),lastStart=-1,k=0;
  for(var i=0;i<s.notes.length;i++){
    var nt=s.notes[i],key=nt.layer==='ch'?s.chordInst:s.inst,I=INST[key];
    var t=nt.start*s16,dur=nt.len*s16*.98;
    if(ready[key]){
      // аккорд на гитаре берётся не одновременно, а боем — струна за струной
      if(nt.layer==='ch'){k=nt.start===lastStart?k+1:0;lastStart=nt.start;t+=Math.min(k,5)*I.sample.strum;}
      sampleVoice(ctx,bus,I.sample,nt.pitch,t,dur,nt.vel);
    }
    else voice(ctx,bus,I,midiHz(nt.pitch),t,dur,nt.vel);
  }
  return ctx.startRendering().then(function(buf){
    var out=[new Float32Array(n),new Float32Array(n)],peak=0,ch,i2;
    for(ch=0;ch<2;ch++){
      var d=buf.getChannelData(Math.min(ch,buf.numberOfChannels-1)),o=out[ch];
      o.set(d.subarray(0,n));
      for(i2=n;i2<d.length;i2++)o[(i2-n)%n]+=d[i2];
      for(i2=0;i2<n;i2++){var a=Math.abs(o[i2]);if(a>peak)peak=a;}
    }
    if(peak>0){
      var k=.89/peak;
      for(ch=0;ch<2;ch++){var o2=out[ch];for(i2=0;i2<n;i2++)o2[i2]*=k;}
    }
    return out;
  });
}

/* ---------- синтез барабанов ---------- */
function nz(ctx,out,nb,t,dur,ftype,freq,q,peak,tc){
  var s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=nb;s.loop=true;f.type=ftype;f.frequency.value=freq;f.Q.value=q;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.001);g.gain.setTargetAtTime(0,t+.003,tc);
  s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.8);s.stop(t+dur);
}
function tone(ctx,out,type,f0,f1,sweep,t,dur,peak,tc){
  var o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+sweep);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.002);g.gain.setTargetAtTime(0,t+.01,tc);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur);
}
function drumVoice(ctx,out,nb,inst,t,v){
  var f,g,k;
  if(inst==='kick'){tone(ctx,out,'sine',170,46,.1,t,.7,v,.1);nz(ctx,out,nb,t,.03,'highpass',1500,.7,v*.25,.006);}
  else if(inst==='snare'){tone(ctx,out,'triangle',210,170,.05,t,.25,v*.5,.04);nz(ctx,out,nb,t,.4,'highpass',1800,.7,v*.6,.065);}
  else if(inst==='clap'){
    var s=ctx.createBufferSource();
    f=ctx.createBiquadFilter();g=ctx.createGain();
    s.buffer=nb;s.loop=true;f.type='bandpass';f.frequency.value=1300;f.Q.value=1.1;
    for(k=0;k<3;k++){g.gain.setValueAtTime(v*.8,t+k*.011);g.gain.exponentialRampToValueAtTime(v*.12,t+k*.011+.009);}
    g.gain.setValueAtTime(v*.9,t+.033);g.gain.setTargetAtTime(0,t+.034,.07);
    s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.8);s.stop(t+.5);
  }
  else if(inst==='ch'){nz(ctx,out,nb,t,.15,'highpass',7500,.7,v*.4,.016);}
  else if(inst==='oh'){nz(ctx,out,nb,t,.7,'highpass',6500,.7,v*.34,.1);}
  else if(inst==='crash'){nz(ctx,out,nb,t,1.4,'highpass',4500,.6,v*.3,.3);nz(ctx,out,nb,t,.9,'bandpass',5200,.9,v*.22,.14);}
  else if(inst==='tom1'||inst==='tom2'||inst==='tom3'){
    var tf=inst==='tom1'?215:inst==='tom2'?160:112;
    tone(ctx,out,'sine',tf*1.45,tf,.09,t,.6,v*.85,.085);nz(ctx,out,nb,t,.05,'bandpass',tf*6,1,v*.2,.008);
  }
  else if(inst==='rim'){tone(ctx,out,'triangle',900,900,0,t,.08,v*.5,.012);nz(ctx,out,nb,t,.06,'bandpass',2600,3,v*.5,.008);}
  else if(inst==='cow'){
    f=ctx.createBiquadFilter();g=ctx.createGain();
    f.type='bandpass';f.frequency.value=1100;f.Q.value=1.2;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.55,t+.002);
    g.gain.setTargetAtTime(v*.2,t+.004,.015);g.gain.setTargetAtTime(0,t+.05,.09);
    [540,800].forEach(function(fr){var o=ctx.createOscillator();o.type='square';o.frequency.value=fr;o.connect(f);o.start(t);o.stop(t+.6);});
    f.connect(g);g.connect(out);
  }
}
function foldLoop(buf,n){
  var out=[new Float32Array(n),new Float32Array(n)],peak=0,ch,i,o,d,a;
  for(ch=0;ch<2;ch++){
    d=buf.getChannelData(Math.min(ch,buf.numberOfChannels-1));o=out[ch];
    o.set(d.subarray(0,n));
    for(i=n;i<d.length;i++)o[(i-n)%n]+=d[i];
    for(i=0;i<n;i++){a=Math.abs(o[i]);if(a>peak)peak=a;}
  }
  if(peak>0){var k=.89/peak;for(ch=0;ch<2;ch++){o=out[ch];for(i=0;i<n;i++)o[i]*=k;}}
  return out;
}
function renderDrums(s){
  var OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!OAC)return Promise.reject(new Error('Браузер не поддерживает Web Audio'));
  var s16=60/s.bpm/4,n=Math.round(s.bars*16*s16*SR),i;
  var ctx=new OAC(2,n+Math.round(1.5*SR),SR);
  var master=ctx.createGain(),bus=ctx.createGain(),cv=ctx.createConvolver(),rs=ctx.createGain();
  master.connect(ctx.destination);bus.connect(master);
  cv.buffer=impulse(ctx,.7);rs.gain.value=.12;bus.connect(rs);rs.connect(cv);cv.connect(master);
  var nb=ctx.createBuffer(1,SR,SR),nd=nb.getChannelData(0);
  for(i=0;i<SR;i++)nd[i]=Math.random()*2-1;
  for(i=0;i<s.hits.length;i++){
    var h=s.hits[i];
    drumVoice(ctx,h.inst==='kick'?master:bus,nb,h.inst,h.start*s16,Math.pow(h.vel/127,1.5));
  }
  return ctx.startRendering().then(function(buf){return foldLoop(buf,n);});
}

export {neededSamples,sampledInstruments,renderAudio,renderDrums};
