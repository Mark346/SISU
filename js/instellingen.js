/* Script van instellingen.html (apart bestand vanwege de Content Security Policy). */
const $=id=>document.getElementById(id);
/* Tekstgrootte; wordt onthouden in 'sisu.tekst' */
(function(){const k=[...document.querySelectorAll('#tgr [data-tg]')],zet=v=>{k.forEach(b=>b.setAttribute('aria-checked',b.dataset.tg===v));
  if(v)document.documentElement.dataset.tekst=v;else delete document.documentElement.dataset.tekst;};
  let v='';try{v=localStorage.getItem('sisu.tekst')||'';}catch(e){}zet(v);
  k.forEach(b=>b.onclick=()=>{v=b.dataset.tg;try{v?localStorage.setItem('sisu.tekst',v):localStorage.removeItem('sisu.tekst');}catch(e){}zet(v);});})();
/* Donkere stand: shared/thema.js regelt de schakelaar (data-thema-knop) en bewaart de keuze in 'sisu.thema' */
{const v=$('versie');v.textContent='';const a=document.createElement('span'),b=document.createElement('span');a.textContent='Versie '+SISU_VERSIE.nummer;b.textContent=SISU_VERSIE.datum;v.append(a,b);}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

/* Opruimen (definitief verwijderen) alleen tonen voor de bedrijfsbeheerder en de masterbeheerder; de database controleert het ook */
try{const r=localStorage.getItem('sisu.rol');if(r==='beheerder'||r==='beheerder_bedrijf')document.getElementById('opruimLink').hidden=false;
  /* PAF-instellingen alleen voor de bedrijfsbeheerder en de masterbeheerder */
  if(r==='beheerder'||r==='beheerder_bedrijf'){document.getElementById('pafLink').hidden=false;document.getElementById('ioLink').hidden=false;}
  if(r==='beheerder'||r==='beheerder_bedrijf')document.getElementById('dashLink').hidden=false; /* dashboard: master alles, bedrijfsbeheerder eigen bedrijf */
  if(r==='beheerder')document.getElementById('feedbackLink').hidden=false; /* feedback lezen: alleen de masterbeheerder */
}catch(e){}
