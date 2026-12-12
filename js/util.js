// Общие константы и маленькие помощники (без DOM — работают и в Node).
var SR=44100;
var rnd=Math.random;
// Подмена генератора случайных чисел (нужна тестам, чтобы результат был воспроизводим).
function setRandom(fn){rnd=fn||Math.random;}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
function wpick(w){var t=0,k;for(k in w)t+=w[k];var r=rnd()*t;for(k in w){r-=w[k];if(r<=0)return k;}return Object.keys(w)[0];}
function mod7(x){return((x%7)+7)%7;}
function midiHz(m){return 440*Math.pow(2,(m-69)/12);}

var NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

export {SR,rnd,setRandom,ri,pick,wpick,mod7,midiHz,NOTE_NAMES};
