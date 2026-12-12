// Сэмплер гитар: настоящие записи нот (FluidR3_GM, CC BY 3.0) из папки samples/.
// На каждый полутон — свой MP3-файл samples/<dir>/<midi>.mp3, поэтому тембр не искажается транспонированием.
import {SR} from './util.js';

var BASE=new URL('../samples/',import.meta.url);
var LO=36,HI=93;        // диапазон записанных нот (MIDI): C2..A6
var TIMEOUT=15000;      // мс: дольше не ждём, играем синтезатором
var cache={};           // 'dir/midi' -> {buf:AudioBuffer, skip:сек тишины в начале файла}
var pending={};         // 'dir/midi' -> Promise<boolean>
var dctx=null;

// Какой файл играть для ноты: вне записанного диапазона берём крайний и подстраиваем скорость.
function locate(midi){
  var file=Math.max(LO,Math.min(HI,midi));
  return {file:file,rate:Math.pow(2,(midi-file)/12)};
}
function keyOf(dir,file){return dir+'/'+file;}

function decode(ab){
  if(!dctx){
    var OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!OAC)return Promise.reject(new Error('нет Web Audio'));
    dctx=new OAC(2,1,SR);
  }
  // старый Safari понимает только вариант с колбэками
  return new Promise(function(res,rej){
    var p=dctx.decodeAudioData(ab,res,rej);
    if(p&&p.then)p.then(res,rej);
  });
}
// MP3 начинается с нескольких миллисекунд тишины — пропускаем их, чтобы атака попадала точно в долю.
function leadSilence(buf){
  var d=buf.getChannelData(0),lim=Math.min(d.length,Math.floor(buf.sampleRate*.06)),i;
  for(i=0;i<lim;i++)if(Math.abs(d[i])>.004)break;
  return Math.max(0,i/buf.sampleRate-.002);
}
function loadOne(dir,file){
  var k=keyOf(dir,file);
  if(cache[k])return Promise.resolve(true);
  if(!pending[k]){
    pending[k]=fetch(new URL(dir+'/'+file+'.mp3',BASE)).then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      return r.arrayBuffer();
    }).then(decode).then(function(buf){
      cache[k]={buf:buf,skip:leadSilence(buf)};
      return true;
    }).catch(function(e){
      console.warn('MelodyForge: не удалось загрузить сэмпл '+k+'.mp3 —',e&&e.message?e.message:e);
      return false;
    }).then(function(ok){delete pending[k];return ok;});
  }
  return pending[k];
}

// need — [{dir,midi}] из neededSamples(). Всегда завершается успешно: true — всё загружено,
// false — чего-то не хватает (тогда renderAudio сам переключится на синтезатор).
function loadSamples(need){
  if(!need||!need.length)return Promise.resolve(true);
  var all=Promise.all(need.map(function(x){return loadOne(x.dir,locate(x.midi).file);}))
    .then(function(rs){return rs.every(Boolean);});
  var timer=new Promise(function(res){setTimeout(function(){res(false);},TIMEOUT);});
  return Promise.race([all,timer]);
}
function hasSample(dir,midi){return !!cache[keyOf(dir,locate(midi).file)];}
function allLoaded(need){
  for(var i=0;i<need.length;i++)if(!hasSample(need[i].dir,need[i].midi))return false;
  return true;
}

// Сыграть одну ноту сэмплом. cfg — INST[...].sample: {dir,gain,r,strum}.
function sampleVoice(ctx,out,cfg,midi,t,dur,vel){
  var loc=locate(midi),smp=cache[keyOf(cfg.dir,loc.file)];
  if(!smp)return false;
  var v=Math.pow(vel/127,1.4)*cfg.gain;
  var life=(smp.buf.duration-smp.skip)/loc.rate;            // сколько звучит сама запись
  var off=Math.min(t+Math.max(dur,.04),t+life-.2);           // момент глушения струны
  var end=Math.min(t+life,off+cfg.r*2.5+.05);
  var src=ctx.createBufferSource(),amp=ctx.createGain();
  src.buffer=smp.buf;src.playbackRate.value=loc.rate;
  amp.gain.setValueAtTime(0,t);
  amp.gain.linearRampToValueAtTime(v,t+.002);
  amp.gain.setTargetAtTime(0,off,Math.min(cfg.r,.06+(end-off)/4)/3);
  src.connect(amp);amp.connect(out);
  src.start(t,smp.skip);src.stop(end);
  return true;
}

export {LO,HI,loadSamples,allLoaded,hasSample,sampleVoice};
