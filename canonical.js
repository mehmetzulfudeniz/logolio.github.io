'use strict';
if(location.protocol!=='https:'||location.hostname!=='logolio.lumivexsoft.com'){
 const path=location.pathname.replace(/^\/logolio\.github\.io(?=\/|$)/,'')||'/';
 location.replace('https://logolio.lumivexsoft.com'+path+location.search+location.hash);
}
