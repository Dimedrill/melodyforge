// Генерация барабанной партии (чистая логика, без DOM и звука).
import {rnd,ri,pick,wpick} from './util.js';
import {GENRES,DFAM} from './data.js';

// u — выбор пользователя: {genre,level,bars,bpm}; song — текущая мелодия (или null), под неё подстраивается «Авто».
function resolveDrumParams(u,song){
  var ug=u.genre,ul=u.level,ub=u.bars;
  var bpmIn=parseInt(u.bpm,10),hasBpm=isFinite(bpmIn);
  var auto={},genre=ug,k,w;
  if(!genre){
    if(song){genre=song.genre;auto.genre='как в мелодии';}
    else{
      w={};
      for(k in GENRES)w[k]=hasBpm?((bpmIn>=GENRES[k].bpm[0]-5&&bpmIn<=GENRES[k].bpm[1]+5)?5:.3):1;
      genre=wpick(w);auto.genre='авто';
    }
  }
  var G=GENRES[genre],bpm;
  if(hasBpm){bpm=Math.max(50,Math.min(220,bpmIn));}
  else if(song&&(song.genre===genre||(song.bpm>=G.bpm[0]-10&&song.bpm<=G.bpm[1]+10))){bpm=song.bpm;auto.bpm='как в мелодии';}
  else{bpm=ri(G.bpm[0],G.bpm[1]);auto.bpm='авто';}
  var level;
  if(ul)level=parseInt(ul,10);else{level=parseInt(wpick({'1':1,'2':3,'3':2}),10);auto.level='авто';}
  var bars;
  if(ub)bars=parseInt(ub,10);else{bars=song?song.bars:4;auto.bars=song?'как в мелодии':'авто';}
  return {genre:genre,bpm:bpm,level:level,bars:bars,auto:auto};
}

function genDrums(P){
  var L=P.level,g=P.genre,fam=DFAM[g],A=[],B=[],hits=[],b,s,i,kA,kB;
  function maybe(p){return rnd()<p;}
  function sub(arr,n){var a=arr.slice(),o=[];while(a.length&&o.length<n)o.push(a.splice(ri(0,a.length-1),1)[0]);return o;}
  function put(bar,step,inst,vel){(bar?B:A).push([step,inst,vel]);}
  function both(step,inst,vel){put(0,step,inst,vel);put(1,step,inst,vel);}
  function hatVel(x){return x%4===0?100:x%2===0?82:62;}
  function kicks(arr,bar){for(var q=0;q<arr.length;q++)put(bar,arr[q],'kick',arr[q]===0?118:106);}
  function roll(bar,s0,type){
    var pts=type==='trip'?[0,2/3,4/3]:type==='32'?[0,.5,1,1.5]:[0,1],up=maybe(.5);
    for(var q=0;q<pts.length;q++)put(bar,s0+pts[q],'ch',up?64+q*(36/pts.length):100-q*(36/pts.length));
  }

  if(fam==='trap'){
    var drill=g==='drill';
    kA=[0].concat(sub(drill?[3,6,7,10,11,13]:[3,6,7,10,11,14],L+(maybe(.5)?1:0)));
    kB=(maybe(.75)?[0]:[2]).concat(sub(drill?[3,5,7,10,13,14]:[3,6,7,10,11,14],L));
    kicks(kA,0);kicks(kB,1);
    var sB=drill?12:8;
    put(0,8,'snare',112);put(1,sB,'snare',112);
    if(L>=2){put(0,8,'clap',96);put(1,sB,'clap',96);}
    if(drill){
      [0,3,6,8,11,14].forEach(function(x){both(x,'ch',x%8===0?100:84);});
      if(L>=2){put(0,10,'ch',64);put(1,2,'ch',64);}
      if(L>=3){roll(0,12,'trip');roll(1,4,'trip');}
    }else{
      var slots=sub([[0,6],[0,10],[0,14],[1,2],[1,6],[1,10],[1,12],[1,14]],L-1+(maybe(.5)?1:0)),rs={};
      slots.forEach(function(x){rs[x[0]+':'+x[1]]=1;});
      for(b=0;b<2;b++)for(s=0;s<16;s+=2){
        if(rs[b+':'+s])roll(b,s,pick(['trip','32','32','16']));
        else put(b,s,'ch',hatVel(s));
      }
    }
    if(L>=2&&maybe(.7))put(maybe(.5)?0:1,pick([6,14]),'oh',88);
    if(L>=3){put(0,pick([5,13]),'rim',72);put(1,pick([3,11,15]),'rim',72);}
  }
  else if(fam==='boom'){
    var KS={
      hiphop:[[0,10],[0,7,10],[0,3,10],[0,10,11],[0,6,10,11],[0,7,10,13]],
      lofi:[[0,10],[0,7,10],[0,10,11],[0,3,10]],
      rnb:[[0,10],[0,7,10],[0,3,10],[0,10,15],[0,6,10,13]],
      pop:[[0,8],[0,6,8],[0,8,10],[0,3,8,11],[0,8,11]]
    }[g];
    kA=pick(KS.filter(function(x){return x.length<=L+1;})).slice();
    kB=kA.slice();
    if(maybe(.7)){
      var free=[7,14,11,3].filter(function(x){return kB.indexOf(x)<0;});
      if(free.length)kB.push(pick(free));
    }
    kicks(kA,0);kicks(kB,1);
    var sn=(g==='lofi'&&maybe(.4))?'rim':'snare';
    [4,12].forEach(function(x){
      both(x,sn,sn==='rim'?104:110);
      if(g==='rnb'||(g==='pop'&&L>=2))both(x,'clap',90);
    });
    if(L===3&&sn==='snare'){put(0,pick([7,9]),'snare',44);put(1,15,'snare',48);}
    var h16=L===3||(g==='rnb'&&L===2);
    for(b=0;b<2;b++)for(s=0;s<16;s++){
      if(s%2===0)put(b,s,'ch',hatVel(s));
      else if(h16?maybe(.8):(L===2&&maybe(.18)))put(b,s,'ch',56);
    }
    if(L>=2&&maybe(.6))put(1,14,'oh',84);
  }
  else if(fam==='four'){
    var sw=g==='synthwave',half=sw&&maybe(.5);
    if(half){
      both(0,'kick',118);both(8,'kick',114);
      if(L>=2){put(0,10,'kick',100);put(1,7,'kick',100);}
    }else{
      [0,4,8,12].forEach(function(x){both(x,'kick',x===0?120:114);});
      if(L===3&&g==='techno')put(1,14,'kick',98);
    }
    if(!(g==='techno'&&L===1)){both(4,sw?'snare':'clap',108);both(12,sw?'snare':'clap',108);}
    if(sw){
      for(b=0;b<2;b++)for(s=0;s<16;s++){
        if(s%2===0)put(b,s,'ch',hatVel(s));
        else if(L===3||(L===2&&maybe(.4)))put(b,s,'ch',58);
      }
      if(L>=2)put(1,14,'oh',86);
    }else{
      var openOff=L>=2||g==='house';
      [2,6,10,14].forEach(function(x){both(x,openOff?'oh':'ch',openOff?92:96);});
      if(L>=2){
        for(b=0;b<2;b++)for(s=0;s<16;s++){
          if(s%2===1){if(maybe(.85))put(b,s,'ch',60);}
          else if(s%4===0&&L===3)put(b,s,'ch',72);
        }
      }
      if(g==='phonk'){
        var cw=pick([[0,3,6,8,11,14],[0,3,6,10,12,14],[0,2,3,6,8,11,14],[0,3,4,6,10,11,14]]);
        if(L===1)cw=cw.slice(0,4);
        cw.forEach(function(x){both(x,'cow',x%4===0?104:88);});
      }else{
        sub([3,7,9,11,13,15],L===3?3:(g==='techno'&&L===2?1:0)).forEach(function(x){both(x,'rim',76);});
      }
    }
  }
  else if(fam==='rock'){
    var halfT=maybe(.2),sp=halfT?[8]:[4,12],kmin=halfT?L:L+1;
    var KR=halfT?[[0],[0,6],[0,10],[0,3,10],[0,6,10],[0,10,14],[0,3,6,10],[0,6,10,14]]:[[0,8],[0,8,10],[0,6,8],[0,2,8],[0,7,8],[0,6,8,10],[0,2,8,10],[0,3,8,10],[0,8,10,14],[0,2,6,8,10],[0,6,8,10,14],[0,3,6,8,10]];
    kA=pick(KR.filter(function(x){return x.length>=kmin&&x.length<=kmin+1;})).slice();
    kB=kA.slice();
    if(maybe(.7)){
      var fr=[14,7,2,6].filter(function(x){return kB.indexOf(x)<0&&sp.indexOf(x)<0;});
      if(fr.length)kB.push(pick(fr));
    }
    kicks(kA,0);kicks(kB,1);
    sp.forEach(function(x){both(x,'snare',116);});
    if(L===3){put(0,pick(halfT?[6,11]:[7,9]),'snare',42);put(1,pick(halfT?[11,14]:[9,15]),'snare',46);}
    var hm=L===1?'c8':L===2?pick(['c8','c8','o4']):pick(['c8','o4',P.bpm<=120?'c16':'o4']);
    for(b=0;b<2;b++)for(s=0;s<16;s++){
      if(hm==='o4'){if(s%4===0)put(b,s,'oh',100);else if(s%2===0&&L===3)put(b,s,'ch',66);}
      else if(hm==='c16')put(b,s,'ch',s%4===0?102:s%2===0?80:56);
      else if(s%2===0)put(b,s,'ch',hatVel(s));
    }
    if(hm!=='o4'&&L>=2&&maybe(.7))put(1,14,'oh',92);
  }
  else if(g==='reggaeton'){
    [0,4,8,12].forEach(function(x){both(x,'kick',x===0?120:112);});
    [3,6,11,14].forEach(function(x){both(x,'snare',x%8===6?110:100);});
    if(L===1){[2,6,10,14].forEach(function(x){both(x,'ch',90);});}
    else{
      for(b=0;b<2;b++)for(s=0;s<16;s++){
        if(s%2===0)put(b,s,'ch',hatVel(s));
        else if(L===3&&maybe(.35))put(b,s,'ch',56);
      }
    }
    if(L===3){both(10,'rim',74);put(1,15,'snare',70);}
  }
  else{
    kA=pick([[0,10],[0,6,10],[0,7,10],[0,3,10]].filter(function(x){return x.length<=L+1;})).slice();
    kB=kA.slice();
    if(L>=2&&maybe(.6))kB.push(14);
    kicks(kA,0);kicks(kB,1);
    both(4,'snare',98);both(12,'snare',108);
    if(L>=2)both(12,'clap',92);
    (L===1?[]:L===2?[3,10]:[3,6,10]).forEach(function(x){both(x,'rim',90);});
    for(b=0;b<2;b++)for(s=0;s<16;s++){
      if(L===1){if(s%2===0)put(b,s,'ch',hatVel(s));}
      else put(b,s,'ch',[0,3,6,8,11,14].indexOf(s)>=0?96:56);
    }
    if(L===3)put(1,14,'oh',84);
  }

  var RF=[
    [[12,'snare'],[13,'snare'],[14,'tom1'],[15,'tom2']],
    [[12,'tom1'],[13,'tom1'],[14,'tom2'],[15,'tom3']],
    [[12,'snare'],[13,'tom1'],[14,'tom2'],[15,'tom3']],
    [[12,'snare'],[14,'tom2'],[15,'tom3']],
    [[12,'snare'],[13,'snare'],[14,'snare'],[15,'snare']],
    [[12,'snare'],[14,'snare'],[15,'tom3']],
    [[8,'snare'],[9,'snare'],[10,'tom1'],[11,'tom1'],[12,'tom2'],[13,'tom2'],[14,'tom3'],[15,'tom3']],
    [[8,'snare'],[10,'snare'],[11,'tom1'],[12,'tom1'],[13,'tom2'],[14,'tom3'],[15,'tom3']],
    [[8,'snare'],[10,'tom1'],[12,'tom2'],[13,'tom2'],[14,'tom3'],[15,'tom3']]
  ];
  var fillOn=fam==='rock'?maybe(L===1?.5:.9):(L===1?maybe(.3):maybe(.85)),ff=12,rf=null;
  if(fillOn&&fam==='rock'){
    rf=pick(RF.filter(function(x){return L>=2||x[0][0]>=12;}));
    ff=rf[0][0]<12?8:12;
  }
  for(b=0;b<P.bars;b++){
    var pat=b%2?B:A,last=fillOn&&b===P.bars-1;
    for(i=0;i<pat.length;i++){
      var x=pat[i];
      if(last&&x[0]>=ff&&x[1]!=='kick')continue;
      hits.push({start:b*16+x[0],inst:x[1],vel:Math.max(20,Math.min(127,Math.round(x[2]+ri(-4,4))))});
    }
    if(last&&rf){
      for(i=0;i<rf.length;i++)hits.push({start:b*16+rf[i][0],inst:rf[i][1],vel:Math.round(84+34*(i+1)/rf.length)});
    }
    else if(last){
      var fp=pick(fam==='trap'?[[12,13,14,14.5,15,15.5],[14,14.5,15,15.5],[12,14,15],[13,14,15]]:[[12,13,14,15],[12,14,15],[13,14,15],[12,13,14,14.5,15,15.5]]);
      for(i=0;i<fp.length;i++)hits.push({start:b*16+fp[i],inst:'snare',vel:Math.round(70+45*(i+1)/fp.length)});
    }
  }
  if(fam==='rock'&&(L>=2||maybe(.5))){
    hits.push({start:0,inst:'crash',vel:112});
    if(P.bars===8&&L>=2)hits.push({start:64,inst:'crash',vel:104});
  }
  hits.sort(function(a,c){return a.start-c.start;});
  var seen={},out=[],used={};
  for(i=0;i<hits.length;i++){
    var key=Math.round(hits[i].start*24)+':'+hits[i].inst;
    if(seen[key])continue;
    seen[key]=1;used[hits[i].inst]=1;out.push(hits[i]);
  }
  return {genre:g,bpm:P.bpm,level:L,bars:P.bars,auto:P.auto,hits:out,used:used,pcm:null};
}

export {resolveDrumParams,genDrums};
