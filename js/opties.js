/* Script van opties.html (apart bestand vanwege de Content Security Policy). */
const V=[
  {id:'origineel',href:'origineel.html',nm:'Origineel',ex:'Route van de tekening, punten slepen, gps-koppeling.',lab:'vertrouwd'},
  {id:'veeg',href:'index.html',nm:'Veeg & Klik',ex:'Foto maken, route vegen: de app maakt er een nette pijl van.',lab:'tekenen'},
  {id:'richt',href:'richt.html',nm:'Richt & Zet',ex:'De pijl ligt in perspectief op de grond in je camerabeeld.',lab:'kantel-AR'},
  {id:'loop',href:'loop.html',nm:'Loop-spoor',ex:'Jij loopt, de app tekent de richting en telt de meters.',lab:'gps'}
];
const KEY='sisu.lastVariant';
let last=null;try{last=localStorage.getItem(KEY);}catch(e){}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('tiles').innerHTML=V.map(v=>`<a class="tile${v.id===last?' last':''}" href="${v.href}" data-v="${v.id}">
  <span class="nm">${v.nm}</span><span class="ex">${v.ex}</span><span class="lab">${v.lab}</span>${v.id===last?'<span class="lastb">laatst gebruikt</span>':''}</a>`).join('');
document.querySelectorAll('.tile').forEach(a=>a.addEventListener('click',()=>{try{localStorage.setItem(KEY,a.dataset.v);}catch(e){}}));
(async()=>{try{
  const s=await Store.surveys.lastOpen();if(!s)return;
  const v=V.find(x=>x.id===s.variant)||V[0],c=document.getElementById('cont');
  const d=s.datum?new Date(s.datum).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'}):'';
  c.href=v.href+'?survey='+encodeURIComponent(s.id);
  c.innerHTML=`<div><b>Doorgaan met:</b><span>${esc(s.adres||'schouw zonder adres')}, ${esc(d)}</span></div><span class="go" aria-hidden="true">›</span>`;
  c.addEventListener('click',()=>{try{localStorage.setItem(KEY,v.id);}catch(e){}});
  c.hidden=false;
}catch(e){}})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
