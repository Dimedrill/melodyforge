// Интерфейс: формы, кнопки, воспроизведение. Точка входа приложения.
import {SR,NOTE_NAMES} from './util.js';
import {$,dbg} from './dom.js';
import {SCALES,GENRES,MOODS,STYLES,INST,LEVELS} from './data.js';
import {resolveParams,generate} from './melody.js';
import {resolveDrumParams,genDrums} from './drums.js';
import {neededSamples,renderAudio,renderDrums} from './audio.js';
import {loadSamples,allLoaded} from './sampler.js';
import {wavBlob,mp3Blob,midiBlob,drumMidiBlob,download} from './exporters.js';
import {drawRoll,drawDrumGrid} from './draw.js';

/* ---------- интерфейс ---------- */
var song=null,lastParams=null,actx=null,startedAt=0,busy=false;
var beat=null,lastDrumParams=null,srcs=[],playMode=null,dbusy=false;

function status(msg,err){var el=$('status');el.textContent=msg||'';el.className=err?'err':'';}
function fill(id,items,autoLabel){
  var el=$(id),o=document.createElement('option');
  o.value='';o.textContent=autoLabel||'Авто';el.appendChild(o);
  for(var i=0;i<items.length;i++){o=document.createElement('option');o.value=items[i][0];o.textContent=items[i][1];el.appendChild(o);}
}
function entries(obj,f){return Object.keys(obj).map(function(k){return [k,f(obj[k])];});}
function nm(x){return x.n;}
fill('genre',entries(GENRES,nm));
fill('mood',entries(MOODS,nm));
fill('style',entries(STYLES,function(x){return x;}));
fill('inst',entries(INST,nm));
fill('root',NOTE_NAMES.map(function(n,i){return [String(i),n];}));
fill('scale',entries(SCALES,nm));

function ensureCtx(){
  try{
    if(!actx){var AC=window.AudioContext||window.webkitAudioContext;if(AC)actx=new AC();}
    if(actx&&actx.state==='suspended')actx.resume();
  }catch(e){}
}
function loopDur(){return song.bars*4*60/song.bpm;}
function draw(ph){drawRoll($('roll'),song,ph);}
function drawDrums(ph){drawDrumGrid($('droll'),beat,ph);}
function stop(){
  for(var i=0;i<srcs.length;i++){try{srcs[i].stop();}catch(e){}try{srcs[i].disconnect();}catch(e2){}}
  srcs=[];playMode=null;
  $('play').textContent='▶ Играть';$('dplay').textContent='▶ Играть';$('bplay').textContent='▶ Вместе с мелодией';
  redraw();
}
function redraw(){try{draw(-1);}catch(e){dbg(e,'draw');}try{drawDrums(-1);}catch(e2){dbg(e2,'drawDrums');}}
function addSrc(pcm,gain,t0){
  var b=actx.createBuffer(2,pcm[0].length,SR);
  b.getChannelData(0).set(pcm[0]);b.getChannelData(1).set(pcm[1]);
  var s=actx.createBufferSource(),g=actx.createGain();
  s.buffer=b;s.loop=true;g.gain.value=gain;s.connect(g);g.connect(actx.destination);s.start(t0);srcs.push(s);
}
var rafOn=false;
function tick(){
  if(!playMode||!actx){rafOn=false;return;}
  try{
    var el=Math.max(0,actx.currentTime-startedAt),d;
    if(playMode!=='drum'&&song){d=loopDur();draw((el%d)/d);}
    if(playMode!=='mel'&&beat){d=beat.bars*4*60/beat.bpm;drawDrums((el%d)/d);}
  }catch(e){dbg(e,'tick');}
  requestAnimationFrame(tick);
}
function startMode(mode){
  stop();ensureCtx();
  if(!actx)return;
  var t0=actx.currentTime+.05,both=mode==='both';
  if(mode!=='drum')addSrc(song.pcm,both?.6:1,t0);
  if(mode!=='mel')addSrc(beat.pcm,both?.75:1,t0);
  startedAt=t0;playMode=mode;
  $(mode==='mel'?'play':mode==='drum'?'dplay':'bplay').textContent='■ Стоп';
  if(!rafOn){rafOn=true;tick();}
}
function play(){if(song&&song.pcm)startMode('mel');}
function chip(label,value,isAuto){
  var c=document.createElement('span');c.className='chip';
  var i=document.createElement('i');i.textContent=label;c.appendChild(i);
  var b=document.createElement('b');b.textContent=value;c.appendChild(b);
  if(isAuto){var e=document.createElement('em');e.textContent='авто';c.appendChild(e);}
  return c;
}
function showResult(){
  var s=song,a=s.auto,box=$('chips');
  box.textContent='';
  box.appendChild(chip('Жанр',GENRES[s.genre].n,a.genre));
  box.appendChild(chip('Настроение',MOODS[s.mood].n,a.mood));
  box.appendChild(chip('Стиль',STYLES[s.style],a.style));
  box.appendChild(chip('Инструмент',INST[s.inst].n,a.inst));
  box.appendChild(chip('Тональность',NOTE_NAMES[s.root]+' '+SCALES[s.scale].n.toLowerCase(),a.root||a.scale));
  box.appendChild(chip('BPM',String(s.bpm),a.bpm));
  box.appendChild(chip('Длина',s.bars===4?'4 такта':'8 тактов',a.bars));
  var ch=$('chords');ch.textContent='Аккорды (по такту): ';
  var b=document.createElement('b');b.textContent=s.chordNames.join(' → ');ch.appendChild(b);
  $('result').hidden=false;updateBoth();
  redraw();
}
function baseName(){
  return 'MelodyForge_'+song.genre+'_'+NOTE_NAMES[song.root]+SCALES[song.scale].short+'_'+song.bpm+'bpm';
}
function setBusy(b){busy=b;$('gen').disabled=b;$('again').disabled=b||!lastParams;}
function readForm(){
  return {genre:$('genre').value,mood:$('mood').value,style:$('style').value,inst:$('inst').value,root:$('root').value,scale:$('scale').value,bars:$('bars').value,bpm:$('bpm').value};
}
function go(reroll){
  if(busy)return;
  ensureCtx();
  try{
    if(reroll||!lastParams){
      lastParams=resolveParams(readForm());
      if(!lastParams.auto.bpm)$('bpm').value=lastParams.bpm;
    }
  }catch(e){status('Ошибка: '+e.message,true);return;}
  setBusy(true);
  var s;
  try{s=generate(lastParams);}catch(e){setBusy(false);status('Ошибка генерации: '+e.message,true);return;}
  var need=neededSamples(s),fallback=false;
  status(need.length&&!allLoaded(need)?'Загружаю сэмплы гитары…':'Генерирую мелодию…');
  loadSamples(need).then(function(ok){
    fallback=!ok;status('Генерирую мелодию…');
    return renderAudio(s);
  }).then(function(pcm){
    s.pcm=pcm;stop();song=s;showResult();
    status('Готово: '+s.notes.length+' нот. Нажмите «Ещё вариант», чтобы получить другую мелодию с теми же параметрами.'+(fallback?' Сэмплы гитары загрузить не удалось — звучит синтезаторная замена.':''));
    try{play();}catch(e){}
  }).catch(function(e){
    dbg(e,'go');status('Ошибка синтеза звука: '+(e&&e.message?e.message:e),true);
  }).then(function(){setBusy(false);});
}

$('gen').addEventListener('click',function(){go(true);});
$('again').addEventListener('click',function(){go(false);});
$('reset').addEventListener('click',function(){
  ['genre','mood','style','inst','root','scale','bars'].forEach(function(id){$(id).value='';});
  $('bpm').value='';status('Все параметры сброшены на «Авто».');
});
$('play').addEventListener('click',function(){if(playMode==='mel')stop();else play();});
$('dlWav').addEventListener('click',function(){
  if(!song||!song.pcm)return;
  download(wavBlob(song.pcm),baseName()+'.wav');status('WAV сохранён.');
});
$('dlMid').addEventListener('click',function(){
  if(!song)return;
  download(midiBlob(song),baseName()+'.mid');status('MIDI сохранён.');
});
$('dlMp3').addEventListener('click',function(){
  if(!song||!song.pcm)return;
  var btn=$('dlMp3'),s=song,name=baseName()+'.mp3';
  btn.disabled=true;status('Кодирую MP3…');
  setTimeout(function(){
    mp3Blob(s.pcm).then(function(blob){download(blob,name);status('MP3 сохранён.');})
      .catch(function(e){status('Ошибка MP3: '+(e&&e.message?e.message:e),true);})
      .then(function(){btn.disabled=false;});
  },30);
});
window.addEventListener('resize',function(){if(!playMode)redraw();});
/* ================= барабаны ================= */
function dstatus(msg,err){var el=$('dstatus');el.textContent=msg||'';el.className=err?'err':'';}
fill('dgenre',entries(GENRES,nm));
fill('dlevel',[['1',LEVELS['1']],['2',LEVELS['2']],['3',LEVELS['3']]]);
function canBoth(){return !!(song&&song.pcm&&beat&&beat.pcm&&song.bpm===beat.bpm);}
function updateBoth(){
  if(!beat)return;
  var h=$('bhint');
  $('bplay').disabled=!canBoth();
  if(!song)h.textContent='Сгенерируйте мелодию во вкладке «Мелодия», чтобы слушать барабаны вместе с ней.';
  else if(song.bpm!==beat.bpm)h.textContent='Темп барабанов ('+beat.bpm+' BPM) не совпадает с темпом мелодии ('+song.bpm+' BPM). Оставьте жанр и BPM на «Авто» и сгенерируйте барабаны заново — тогда их можно будет слушать вместе.';
  else h.textContent='Темп совпадает с мелодией ('+song.bpm+' BPM) — можно слушать вместе.';
}
function chip2(label,value,tag){
  var c=document.createElement('span');c.className='chip';
  var i=document.createElement('i');i.textContent=label;c.appendChild(i);
  var b=document.createElement('b');b.textContent=value;c.appendChild(b);
  if(tag){var e=document.createElement('em');e.textContent=tag;c.appendChild(e);}
  return c;
}
function showDrums(){
  var s=beat,a=s.auto,box=$('dchips');
  box.textContent='';
  box.appendChild(chip2('Жанр',GENRES[s.genre].n,a.genre));
  box.appendChild(chip2('Сложность',LEVELS[String(s.level)],a.level));
  box.appendChild(chip2('BPM',String(s.bpm),a.bpm));
  box.appendChild(chip2('Длина',s.bars===4?'4 такта':'8 тактов',a.bars));
  $('dresult').hidden=false;
  updateBoth();redraw();
}
function dName(){return 'MelodyForge_drums_'+beat.genre+'_'+beat.bpm+'bpm';}
function dgo(reroll){
  if(dbusy)return;
  ensureCtx();
  try{
    if(reroll||!lastDrumParams){
      lastDrumParams=resolveDrumParams({genre:$('dgenre').value,level:$('dlevel').value,bars:$('dbars').value,bpm:$('dbpm').value},song);
      if(lastDrumParams.auto.bpm===undefined)$('dbpm').value=lastDrumParams.bpm;
    }
  }catch(e){dstatus('Ошибка: '+e.message,true);return;}
  var s;
  try{s=genDrums(lastDrumParams);}catch(e){dstatus('Ошибка генерации: '+e.message,true);return;}
  dbusy=true;$('dgen').disabled=true;$('dagain').disabled=true;dstatus('Генерирую барабаны…');
  renderDrums(s).then(function(pcm){
    var wasBoth=playMode==='both';
    s.pcm=pcm;stop();beat=s;showDrums();
    dstatus('Готово, ударов в партии: '+s.hits.length+'. Нажмите «Ещё вариант», чтобы получить другую партию с теми же параметрами.');
    try{startMode(wasBoth&&canBoth()?'both':'drum');}catch(e){}
  }).catch(function(e){
    dbg(e,'dgo');dstatus('Ошибка синтеза звука: '+(e&&e.message?e.message:e),true);
  }).then(function(){dbusy=false;$('dgen').disabled=false;$('dagain').disabled=!lastDrumParams;});
}
function showTab(drums){
  $('tabMel').hidden=drums;$('tabDrum').hidden=!drums;
  $('tMel').className=drums?'tab':'tab on';$('tDrum').className=drums?'tab on':'tab';
  redraw();
}
$('tMel').addEventListener('click',function(){showTab(false);});
$('tDrum').addEventListener('click',function(){showTab(true);});
$('dgen').addEventListener('click',function(){dgo(true);});
$('dagain').addEventListener('click',function(){dgo(false);});
$('dplay').addEventListener('click',function(){if(playMode==='drum')stop();else if(beat&&beat.pcm)startMode('drum');});
$('bplay').addEventListener('click',function(){if(playMode==='both')stop();else if(canBoth())startMode('both');});
$('ddlWav').addEventListener('click',function(){
  if(!beat||!beat.pcm)return;
  download(wavBlob(beat.pcm),dName()+'.wav');dstatus('WAV сохранён.');
});
$('ddlMid').addEventListener('click',function(){
  if(!beat)return;
  download(drumMidiBlob(beat),dName()+'.mid');dstatus('MIDI сохранён.');
});
$('ddlMp3').addEventListener('click',function(){
  if(!beat||!beat.pcm)return;
  var btn=$('ddlMp3'),name=dName()+'.mp3',pcm=beat.pcm;
  btn.disabled=true;dstatus('Кодирую MP3…');
  setTimeout(function(){
    mp3Blob(pcm).then(function(blob){download(blob,name);dstatus('MP3 сохранён.');})
      .catch(function(e){dstatus('Ошибка MP3: '+(e&&e.message?e.message:e),true);})
      .then(function(){btn.disabled=false;});
  },30);
});
window.addEventListener('error',function(e){dbg(e.error||e.message,'window@'+e.lineno+':'+e.colno);status('Ошибка: '+e.message,true);});
