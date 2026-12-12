// Мелкие помощники для работы со страницей.
var $=function(id){return document.getElementById(id);};
function dbg(e,where){try{document.documentElement.setAttribute('data-err',where+' | '+String(e&&e.stack?e.stack:e));}catch(x){}}
function ctx2d(c){return c._g||(c._g=c.getContext('2d'));}

export {$,dbg,ctx2d};
