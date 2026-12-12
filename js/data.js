// Музыкальные таблицы: лады, жанры, настроения, инструменты, ритмы аккордов, барабаны.
var SCALES={
  minor:{n:'Минор',short:'min',iv:[0,2,3,5,7,8,10],prog:[[0,5,2,6],[0,5,6,0],[0,3,5,4],[0,6,5,6],[0,2,6,5],[5,6,0,0],[0,0,5,6],[0,4,5,3],[0,5,3,4],[3,5,0,6]]},
  major:{n:'Мажор',short:'maj',iv:[0,2,4,5,7,9,11],prog:[[0,4,5,3],[0,5,3,4],[5,3,0,4],[0,3,5,4],[3,4,5,0],[0,2,3,4],[3,0,4,5],[0,3,0,4]]},
  harmonicMinor:{n:'Гармонический минор',short:'harm-min',iv:[0,2,3,5,7,8,11],prog:[[0,3,4,0],[0,5,4,4],[0,0,5,4],[0,5,3,4],[0,3,5,4],[0,4,0,4]]},
  phrygian:{n:'Фригийский',short:'phryg',iv:[0,1,3,5,7,8,10],prog:[[0,1,0,1],[0,0,1,0],[0,1,6,0],[0,5,1,0],[0,3,1,0],[0,6,1,0]]},
  dorian:{n:'Дорийский',short:'dor',iv:[0,2,3,5,7,9,10],prog:[[0,3,0,3],[0,3,6,0],[0,2,3,0],[0,6,3,0],[0,3,4,3],[0,1,2,1]]}
};

var GENRES={
  trap:{n:'Trap',bpm:[130,160],moods:{dark:4,sad:3,aggressive:2,mysterious:2,dreamy:1.5,epic:1},styles:{simple:3,arp:2,busy:2,combo:2,chords:.5},inst:{bell:3,pluck:2,piano:2,flute:2,kalimba:1,pad:.5,nylon:1.5,clean:1},seventh:.1},
  drill:{n:'Drill',bpm:[138,146],moods:{dark:5,aggressive:3,mysterious:2,sad:2,epic:1},styles:{simple:3,busy:2,arp:1.5,combo:2,chords:.5},inst:{piano:4,bell:2,pad:1,flute:1,pluck:1,nylon:1},seventh:.1},
  hiphop:{n:'Hip-Hop / Boom Bap',bpm:[84,98],moods:{chill:3,sad:2,dark:2,dreamy:1,happy:1,romantic:1},styles:{combo:3,chords:2,simple:2,busy:1},inst:{piano:3,ep:3,flute:1,pluck:1,nylon:1,clean:.5},seventh:.6},
  lofi:{n:'Lo-Fi',bpm:[70,90],moods:{chill:4,dreamy:3,sad:2,romantic:2},styles:{combo:3,chords:3,simple:2},inst:{ep:4,piano:3,kalimba:1,pad:1,nylon:1.5,clean:1},seventh:.9},
  rnb:{n:'R&B',bpm:[65,95],moods:{romantic:4,chill:3,dreamy:2,sad:2},styles:{combo:3,chords:2,simple:2,arp:1},inst:{ep:4,pad:2,piano:2,pluck:1,bell:1,clean:1.5,nylon:1},seventh:.8},
  phonk:{n:'Phonk',bpm:[125,160],moods:{dark:4,aggressive:4,mysterious:2},styles:{simple:4,busy:2,arp:1},inst:{bell:5,lead:2,pluck:1,piano:1},seventh:0},
  house:{n:'House',bpm:[120,128],moods:{happy:3,dreamy:2,chill:2,romantic:1,epic:1,sad:1},styles:{chords:4,arp:2,combo:2,simple:1},inst:{piano:3,pluck:3,pad:1,ep:1,lead:1},seventh:.5},
  techno:{n:'Techno',bpm:[126,140],moods:{dark:4,mysterious:3,aggressive:2,epic:1},styles:{arp:5,simple:2,busy:1},inst:{lead:3,pluck:4,bell:1},seventh:0},
  pop:{n:'Pop',bpm:[95,125],moods:{happy:4,romantic:2,sad:2,dreamy:2,epic:1,chill:1},styles:{combo:3,simple:3,chords:2,arp:1,busy:1},inst:{piano:3,pluck:3,lead:1,ep:1,bell:1,acoustic:1.5,clean:1},seventh:.2},
  reggaeton:{n:'Reggaeton',bpm:[88,100],moods:{romantic:3,happy:2,sad:2,dark:2,chill:1},styles:{simple:3,arp:2,combo:2,chords:1},inst:{pluck:4,kalimba:2,piano:1,flute:1,lead:1,nylon:2},seventh:.1},
  afrobeats:{n:'Afrobeats',bpm:[98,116],moods:{happy:4,chill:3,romantic:3,dreamy:1},styles:{simple:3,busy:2,combo:2,arp:1,chords:1},inst:{kalimba:4,pluck:3,ep:1,flute:1,clean:1.5,acoustic:1},seventh:.4},
  synthwave:{n:'Synthwave',bpm:[84,118],moods:{dreamy:3,epic:3,sad:2,mysterious:2,romantic:1},styles:{arp:4,combo:2,simple:2,chords:1},inst:{lead:4,pluck:3,pad:2,bell:1},seventh:.2},
  edm:{n:'EDM',bpm:[124,132],moods:{epic:4,happy:3,dreamy:1,aggressive:1,sad:1},styles:{chords:2,combo:3,simple:2,arp:2,busy:1},inst:{lead:4,pluck:3,pad:1,piano:1},seventh:.1},
  rock:{n:'Rock',bpm:[100,150],moods:{aggressive:3,epic:3,sad:2.5,dark:2,happy:2,dreamy:1,romantic:1,mysterious:.5},styles:{simple:3,combo:2.5,chords:2.5,busy:1.5,arp:1},inst:{guitar:4,overdrive:2.5,clean:2.5,acoustic:1.5,piano:1,lead:.5},seventh:.05}
};

var MOODS={
  dark:{n:'Тёмное',scales:{minor:3,phrygian:2,harmonicMinor:2},dens:.9},
  sad:{n:'Грустное',scales:{minor:4,dorian:1,harmonicMinor:1},dens:.8},
  dreamy:{n:'Мечтательное',scales:{major:3,dorian:2,minor:2},dens:.8},
  aggressive:{n:'Агрессивное',scales:{phrygian:3,harmonicMinor:2,minor:2},dens:1.2},
  happy:{n:'Весёлое',scales:{major:5,dorian:.5},dens:1.1},
  epic:{n:'Эпичное',scales:{minor:3,harmonicMinor:2,major:1},dens:1},
  chill:{n:'Спокойное',scales:{major:3,dorian:2,minor:2},dens:.75},
  romantic:{n:'Романтичное',scales:{major:3,minor:3,dorian:1},dens:.85},
  mysterious:{n:'Загадочное',scales:{harmonicMinor:3,phrygian:2,dorian:2,minor:1},dens:.9}
};

var STYLES={simple:'Простая цепляющая мелодия',busy:'Насыщенная мелодия',arp:'Арпеджио',chords:'Аккорды',combo:'Мелодия + аккорды'};

var INST={
  piano:{n:'Пианино',osc:[['triangle',1,0,1],['sine',2,0,.3],['sine',3,0,.08]],lp:{m:6,max:7000},a:.004,d:1.6,s:0,r:.25,peak:.5},
  ep:{n:'Электропиано (Rhodes)',osc:[['sine',1,0,1]],fm:{ratio:1,idx:1.4,end:.15,tc:.3},a:.004,d:2.2,s:0,r:.3,peak:.45},
  bell:{n:'Колокольчики (Bell)',osc:[['sine',1,0,1]],fm:{ratio:3.5,idx:2.2,end:0,tc:.35},a:.002,d:2.0,s:0,r:.7,peak:.36},
  pluck:{n:'Плак (Pluck)',osc:[['sawtooth',1,-6,.6],['square',1,6,.35]],lp:{m:9,max:9000,to:1.4,tc:.07,q:2},a:.003,d:.55,s:0,r:.15,peak:.32},
  pad:{n:'Пэд (Pad)',osc:[['sawtooth',1,-9,.5],['sawtooth',1,9,.5],['sine',.5,0,.4]],lp:{abs:1500,q:.5},a:.12,d:.6,s:.8,r:.5,peak:.15},
  lead:{n:'Синт-лид',osc:[['sawtooth',1,-5,.55],['square',1,5,.4]],lp:{m:5,max:5200,q:1},a:.008,d:.25,s:.7,r:.12,peak:.2},
  flute:{n:'Флейта',osc:[['sine',1,0,1],['triangle',1,0,.25],['sine',2,0,.08]],vib:{rate:5.2,depth:.006},a:.05,d:.3,s:.85,r:.14,peak:.4},
  kalimba:{n:'Калимба',osc:[['sine',1,0,1]],fm:{ratio:4,idx:1.6,end:0,tc:.025},a:.002,d:.8,s:0,r:.25,peak:.5},
  /* Гитары играют записанными сэмплами из samples/<dir>/ (gain — громкость, r — затухание после снятия ноты,
     strum — сдвиг между струнами в аккорде, сек). Остальные поля — синтезаторная замена, если сэмплы не загрузились. */
  guitar:{n:'Электрогитара (перегруз)',sample:{dir:'distortion',gain:2.3,r:.07,strum:.006},osc:[['sawtooth',1,-3,.65],['square',1,3,.35]],drive:4,lp:{abs:3400,q:.9},a:.004,d:1.2,s:.6,r:.08,peak:.17},
  overdrive:{n:'Электрогитара (овердрайв)',sample:{dir:'overdrive',gain:2.6,r:.08,strum:.008},osc:[['sawtooth',1,-3,.65],['square',1,3,.35]],drive:2.5,lp:{abs:3400,q:.9},a:.004,d:1.2,s:.6,r:.08,peak:.17},
  clean:{n:'Электрогитара (чистая)',sample:{dir:'clean',gain:5,r:.16,strum:.012},osc:[['sawtooth',1,0,.45],['triangle',1,0,.6],['sine',2,0,.12]],lp:{m:8,max:6000,to:2.2,tc:.22,q:1},a:.003,d:1.3,s:0,r:.18,peak:.42},
  acoustic:{n:'Акустическая гитара',sample:{dir:'steel',gain:5.5,r:.2,strum:.014},osc:[['sawtooth',1,0,.45],['triangle',1,0,.6],['sine',2,0,.12]],lp:{m:8,max:6000,to:2.2,tc:.22,q:1},a:.003,d:1.3,s:0,r:.18,peak:.42},
  nylon:{n:'Классическая гитара (нейлон)',sample:{dir:'nylon',gain:5.2,r:.2,strum:.014},osc:[['sawtooth',1,0,.45],['triangle',1,0,.6],['sine',2,0,.12]],lp:{m:8,max:4200,to:2.2,tc:.22,q:1},a:.003,d:1.3,s:0,r:.18,peak:.42}
};
var CHORD_INST={piano:'pad',ep:'pad',bell:'pad',pluck:'pad',pad:'ep',lead:'pad',flute:'piano',kalimba:'ep',guitar:'clean',overdrive:'clean',clean:'pad',acoustic:'acoustic',nylon:'nylon'};

var CH={
  whole:[[0,16]],
  half:[[0,8],[8,8]],
  tresillo:[[0,6],[6,6],[12,4]],
  offbeat:[[2,2],[6,2],[10,2],[14,2]],
  push:[[0,4],[6,2],[8,4],[14,2]],
  stab:[[0,2],[3,2],[6,2],[10,2],[12,2]],
  eighths:[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],
  drive:[[0,3],[3,3],[6,2],[8,3],[11,3],[14,2]],
  rock:[[0,4],[4,2],[6,2],[8,4],[12,2],[14,2]]
};

/* ---------- барабаны ---------- */
var DR={
  kick:{n:'Kick',midi:36,c:'#f472b6'},
  snare:{n:'Snare',midi:38,c:'#fbbf24'},
  clap:{n:'Clap',midi:39,c:'#fb923c'},
  rim:{n:'Rim',midi:37,c:'#34d399'},
  cow:{n:'Cowbell',midi:56,c:'#c084fc'},
  ch:{n:'Hi-hat',midi:42,c:'#38bdf8'},
  oh:{n:'Open hat',midi:46,c:'#a5f3fc'},
  crash:{n:'Crash',midi:49,c:'#fde68a'},
  tom1:{n:'Tom high',midi:50,c:'#fca5a5'},
  tom2:{n:'Tom mid',midi:47,c:'#f87171'},
  tom3:{n:'Tom floor',midi:43,c:'#dc2626'}
};
var DR_ROWS=['crash','oh','ch','cow','rim','clap','tom1','tom2','tom3','snare','kick'];
var LEVELS={'1':'Простой','2':'Средний','3':'Насыщенный'};
var DFAM={trap:'trap',drill:'trap',hiphop:'boom',lofi:'boom',rnb:'boom',pop:'boom',phonk:'four',house:'four',techno:'four',edm:'four',synthwave:'four',reggaeton:'latin',afrobeats:'latin',rock:'rock'};

export {SCALES,GENRES,MOODS,STYLES,INST,CHORD_INST,CH,DR,DR_ROWS,LEVELS,DFAM};
