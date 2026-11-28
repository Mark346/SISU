/* Script van instellingen.html (apart bestand vanwege de Content Security Policy). */
const $=id=>document.getElementById(id);
/* Tekstgrootte; wordt onthouden in 'sisu.tekst' */
(function(){const k=[...document.querySelectorAll('#tgr [data-tg]')],zet=v=>{k.forEach(b=>b.setAttribute('aria-checked',b.dataset.tg===v));
  if(v)document.documentElement.dataset.tekst=v;else delete document.documentElement.dataset.tekst;};
  let v='';try{v=localStorage.getItem('sisu.tekst')||'';}catch(e){}zet(v);
  k.forEach(b=>b.onclick=()=>{v=b.dataset.tg;try{v?localStorage.setItem('sisu.tekst',v):localStorage.removeItem('sisu.tekst');}catch(e){}zet(v);});})();
/* Donkere stand: shared/thema.js regelt de schakelaar (data-thema-knop) en bewaart de keuze in 'sisu.thema' */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const OPT=[['verplicht','Verplicht'],['wenselijk','Wenselijk'],['nee','Nee']];
const VOLG=['verplicht','wenselijk','nee'],NAAM={verplicht:'Verplicht',wenselijk:'Wenselijk',nee:'Nee'};
function btn(f,kant,v){const vast=kant==='in'&&f.vast==='in',w=kant==='in'?'Input':'Output';
  return `<button class="cyc ${v}" data-k="${f.k}" data-kant="${kant}" ${vast?'disabled':''} aria-label="${w} voor ${esc(f.l)}: ${NAAM[v]}${vast?'':'. Tik om te wisselen'}">${NAAM[v]}</button>`;}
function totaal(){const c=Velden.cfg(),n=(k,v)=>Velden.VELDEN.filter(f=>c[f.k][k]===v).length;
  $('tot').innerHTML=`<span>Input: ${n('in','verplicht')} verplicht · ${n('in','wenselijk')} wenselijk</span><span>Output: ${n('uit','verplicht')} verplicht · ${n('uit','wenselijk')} wenselijk</span>`;}
function render(){
  const c=Velden.cfg();totaal();
  $('lijst').innerHTML=Velden.SECTIES.map(sc=>{const fs=Velden.VELDEN.filter(f=>Velden.groep(f)===sc.id&&!f.schakel);if(!fs.length)return'';
    return `<section class="sec"><div class="kop"><h2>${esc(sc.kort||sc.naam)}<small>${esc(Velden.MOMENT[sc.moment]||'')}</small></h2><span>Input</span><span>Output</span></div>${fs.map(f=>`<div class="veld"><div class="nm">${esc(f.l)}${f.vb?`<div class="vb">Bijv. ${esc(f.vb)}</div>`:''}${f.als?`<div class="vb">${f.als.niet==='ONNET'?'Niet bij ONNET (geen buiten tracé).':'Alleen als de klant geen eigenaar is.'}</div>`:''}${f.zelfde?'<div class="vb">Ingevuld via "zelfde als" als die aan staat.</div>':''}</div>${['in','uit'].map(kant=>btn(f,kant,c[f.k][kant])).join('')}${f.pre?`<label class="std">Standaard bij elke schouw (per schouw aan te passen)<input data-std="${f.k}" type="${f.t==='tel'?'tel':'text'}" value="${esc(Velden.standaard()[f.k]||'')}" placeholder="${esc(f.vb?'bijv. '+f.vb:'')}"></label>`:''}</div>`).join('')}</section>`;}).join('');
}
$('lijst').addEventListener('input',e=>{const i=e.target.closest('[data-std]');if(i)Velden.setStandaard(i.dataset.std,i.value);});
$('lijst').addEventListener('click',e=>{const b=e.target.closest('.cyc');if(!b||b.disabled)return;
  const f=Velden.VELDEN.find(x=>x.k===b.dataset.k),kant=b.dataset.kant,nv=VOLG[(VOLG.indexOf(Velden.cfg()[f.k][kant])+1)%3];
  Velden.setCfg(f.k,kant,nv);const n=document.createElement('div');n.innerHTML=btn(f,kant,nv);const nb=n.firstElementChild;b.replaceWith(nb);nb.focus();totaal();});
let sure=null;
$('reset').onclick=()=>{const b=$('reset');if(!sure){b.textContent='Zeker? Tik nog eens';sure=setTimeout(()=>{b.textContent='Standaard herstellen';sure=null;},3000);return;}
  clearTimeout(sure);sure=null;b.textContent='Standaard herstellen';Velden.resetCfg();render();};
render();
{const v=$('versie');v.textContent='';const a=document.createElement('span'),b=document.createElement('span');a.textContent='Versie '+SISU_VERSIE.nummer;b.textContent=SISU_VERSIE.datum;v.append(a,b);}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

/* Opruimen (definitief verwijderen) alleen tonen voor de bedrijfsbeheerder en de masterbeheerder; de database controleert het ook */
try{const r=localStorage.getItem('sisu.rol');if(r==='beheerder'||r==='beheerder_bedrijf')document.getElementById('opruimLink').hidden=false;}catch(e){}
