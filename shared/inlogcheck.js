/* Zonder inlog en bedrijf: alleen het inlogscherm. Werkt vanuit de hoofdmap en vanuit shared/. */
try{if(!localStorage.getItem('sisu.auth')||!localStorage.getItem('sisu.bedrijf'))location.replace(new URL('../account.html',(document.currentScript&&document.currentScript.src)||location.href).href);}catch(e){}
