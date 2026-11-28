/* Donkere stand en tekstgrootte meteen zetten, vóór de pagina getekend wordt (voorkomt een flits). */
try{if(localStorage.getItem('sisu.thema')==='donker')document.documentElement.dataset.thema='donker';const tg=localStorage.getItem('sisu.tekst');if(tg==='groot'||tg==='extra')document.documentElement.dataset.tekst=tg;}catch(e){}
