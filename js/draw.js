// Отрисовка нот на canvas.
import {ctx2d} from './dom.js';
import {DR,DR_ROWS} from './data.js';

// Пиано-ролл мелодии; ph — положение курсора 0..1 (или -1, если не играет).
function drawRoll(c,song,ph){
  if(!song)return;
  var dpr=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  var W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
  var g=ctx2d(c);
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#0d0f1a';g.fillRect(0,0,w,h);
  var lo=127,hi=0,i;
  for(i=0;i<song.notes.length;i++){var p0=song.notes[i].pitch;if(p0<lo)lo=p0;if(p0>hi)hi=p0;}
  lo-=2;hi+=2;
  var rows=hi-lo+1,rh=h/rows,total=song.bars*16,sw=w/total;
  g.fillStyle='rgba(255,255,255,.03)';
  for(var p=lo;p<=hi;p++){if([1,3,6,8,10].indexOf(p%12)>=0)g.fillRect(0,(hi-p)*rh,w,rh);}
  for(var s=0;s<=total;s+=4){g.fillStyle=s%16===0?'rgba(255,255,255,.22)':'rgba(255,255,255,.07)';g.fillRect(Math.round(s*sw),0,1,h);}
  for(i=0;i<song.notes.length;i++){
    var n=song.notes[i];
    g.fillStyle=n.layer==='ch'?'rgba(56,189,248,.75)':'#a78bfa';
    g.fillRect(n.start*sw+1,(hi-n.pitch)*rh+1,Math.max(2,n.len*sw-2),Math.max(2,rh-2));
  }
  if(ph>=0){g.fillStyle='#fff';g.fillRect(ph*w,0,2,h);}
}
// Сетка барабанов.
function drawDrumGrid(c,beat,ph){
  if(!beat)return;
  var dpr=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  var W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
  var g=ctx2d(c);
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#0d0f1a';g.fillRect(0,0,w,h);
  var rows=DR_ROWS.filter(function(r){return beat.used[r];});
  // На узком экране подписи мельче, а поле под них — ровно по самой длинной подписи.
  var narrow=w<480,lm=78,lx=8,i,s;
  g.font=(narrow?11:12)+'px system-ui,sans-serif';g.textBaseline='middle';
  if(narrow){
    lm=0;lx=6;
    for(i=0;i<rows.length;i++)lm=Math.max(lm,g.measureText(DR[rows[i]].n).width);
    lm=Math.ceil(lm)+lx+8;
  }
  var gw=w-lm,total=beat.bars*16,sw=gw/total,rh=h/rows.length;
  for(i=0;i<rows.length;i++){
    if(i%2){g.fillStyle='rgba(255,255,255,.03)';g.fillRect(0,i*rh,w,rh);}
    g.fillStyle='#8f94b8';g.fillText(DR[rows[i]].n,lx,i*rh+rh/2);
  }
  for(s=0;s<=total;s+=4){g.fillStyle=s%16===0?'rgba(255,255,255,.22)':'rgba(255,255,255,.07)';g.fillRect(Math.round(lm+s*sw),0,1,h);}
  var bw=Math.max(2,sw*.45);
  for(i=0;i<beat.hits.length;i++){
    var ht=beat.hits[i],r=rows.indexOf(ht.inst);
    g.globalAlpha=.4+.6*ht.vel/127;g.fillStyle=DR[ht.inst].c;
    g.fillRect(lm+ht.start*sw+1,r*rh+rh*.2,bw,rh*.6);
  }
  g.globalAlpha=1;
  if(ph>=0){g.fillStyle='#fff';g.fillRect(lm+ph*gw,0,2,h);}
}

export {drawRoll,drawDrumGrid};
