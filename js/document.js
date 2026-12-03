/* Script van shared/document.html (apart bestand vanwege de Content Security Policy). */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=t=>{$('msg').textContent=t||'';};
let cur=null,urls=[];
/* OneDrive (shared/onedrive.js): na "Document maken" gaat de PDF er één keer per versie vanzelf heen; met de knop kan het altijd */
const eigenBedrijf=s=>{try{return !!s&&!!s.bedrijf&&s.bedrijf===localStorage.getItem('sisu.bedrijf');}catch(e){return false;}};
function odKnop(){const k=$('od');if(!k)return;k.hidden=!(window.OneDrive&&OneDrive.aan('documenten')&&cur);
  if(!k.hidden)k.textContent=cur.odDoc&&cur.odDoc===cur.docVersie?'Opnieuw opslaan in OneDrive':'Opslaan in OneDrive';}
async function naarOneDrive(handmatig){
  const s=cur,k=$('od');if(!s||!window.OneDrive||!window.PdfDoc)return;
  if(!OneDrive.aan('documenten')){if(handmatig)msg('Er is nog geen documentenmap gekozen (Instellingen → Account en beheer → OneDrive).');return;}
  if(!eigenBedrijf(s)){if(handmatig)msg('Deze schouw staat alleen op dit toestel (gemaakt vóór het inloggen) en kan niet naar OneDrive.');return;}
  if(!handmatig&&(s.status!=='klaar'||!s.docVersie||s.odDoc===s.docVersie))return;
  if(k)k.disabled=true;msg('PDF en Word maken voor OneDrive…');
  try{const naam=PdfDoc.fileName(s),blob=await PdfDoc.make(s.id);
    if(!await OneDrive.bewaarDocument(s,blob,naam)){msg('Opslaan in OneDrive lukte niet.');return;}
    // Word-versie in dezelfde map (lukt die niet, dan gaat de PDF wel gewoon)
    if(window.WordDoc){try{await OneDrive.bewaarDocument(s,await WordDoc.make(s.id),WordDoc.fileName(s));}catch(e){console.warn('Word maken',e);}}
    // opnamebon straatwerk van de opdrachtgever (alleen OFFNET)
    if(window.Opnamebon&&Opnamebon.og(s)&&!Velden.onnet(s)){try{await OneDrive.bewaarDocument(s,await Opnamebon.xlsx(s),Opnamebon.fileName(s));}catch(e){console.warn('Opnamebon maken',e);}}
    const v=await Store.surveys.get(s.id);if(v){v.odDoc=v.docVersie||Date.now();if(!v.docVersie)v.docVersie=v.odDoc;await Store.surveys.put(v);cur.odDoc=v.odDoc;cur.docVersie=v.docVersie;}
    msg('Opslaan in OneDrive…');
    const n=await OneDrive.verwerk().catch(()=>0);
    window.Activiteit&&Activiteit.log('onedrive',{schouw:s.id,extra:{word:!!window.WordDoc,opnamebon:!!(window.Opnamebon&&Opnamebon.og(s)&&!Velden.onnet(s))}});
    msg(n>0?'Opgeslagen in OneDrive: '+naam+(window.WordDoc?' (en Word)':''):'Klaargezet: de PDF'+(window.WordDoc?' en Word':'')+' gaan naar OneDrive zodra er verbinding is.');}
  catch(e){msg('Opslaan in OneDrive lukte niet: '+(e&&e.message||e));}
  finally{if(k)k.disabled=false;odKnop();}}
async function fill(){
  let list=await Store.surveys.list();
  if(!list.length){msg('Nog geen schouw gevonden.');return;}
  const want=new URLSearchParams(location.search).get('survey');
  $('sel').innerHTML=list.map(s=>`<option value="${esc(s.id)}">${esc(s.adres||'zonder adres')} · ${new Date(s.datum).toLocaleDateString('nl-NL')}${' · '+esc(Velden.statusMeta(Velden.statusOf(s)).naam)}</option>`).join('');
  if(want&&list.some(s=>s.id===want))$('sel').value=want;
  await show($('sel').value);
}
async function show(id){
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  const m=await DocModel.bouw(id);cur=m.S;if($('obon'))$('obon').hidden=!(window.Opnamebon&&!Velden.onnet(cur));
  odKnop();naarOneDrive(false);
  const ont=DocModel.ontbreekt(m),st=Velden.statusMeta(Velden.statusOf(cur));
  const U=b=>{const u=URL.createObjectURL(b);urls.push(u);return u;};
  let nr=0;
  const html=m.blokken.map(b=>{switch(b.t){
    case 'kop':return `<h2>${esc(b.tekst)}</h2>`;
    case 'rijen':return `<table class="tel">${b.rijen.map(r=>`<tr class="${r.mist?'mist':''}"><td>${esc(r.l)}</td><td class="n">${r.v?esc(r.v):(r.mist?'<span class="ont">ontbreekt</span>':'')}</td></tr>`).join('')}</table>`;
    case 'beeld':return `<div class="beeld"><div class="bl">${esc(b.l)}</div>${b.blob?`<img src="${U(b.blob)}" alt="${esc(b.l)}">`:b.tekst?`<p class="nvt">${esc(b.tekst)}</p>`:(b.mist?'<p><span class="ont">ontbreekt</span></p>':'<p class="leeg">—</p>')}</div>`;
    case 'fotos':return b.fotos.length?`<div class="grid">${b.fotos.map(p=>{nr++;const o=(p.ann&&p.ann.orient)==='staand'?'staand':'liggend';
      return `<figure class="vak" style="margin:0"><div class="box"><div class="ph ${o}" data-id="${esc(p.id)}"><img src="${U(p.blob)}" alt="Foto ${nr}"></div></div><figcaption class="cap"><b>Foto ${nr}</b>${esc(p.bijschrift||'')}</figcaption></figure>`;}).join('')}</div>`
      :`<p>${b.mist?'<span class="ont">'+esc(b.l)+' ontbreken</span>':''}</p>`;
    case 'vg':return b.items.length?`<table class="vgt"><tr><th>Aspect</th><th>Risico's</th><th>Afspraken / randvoorwaarden</th></tr>${b.items.map(a=>`<tr><td><small>${esc(a.groep)}</small><br>${esc(a.aspect)}</td><td>${esc(a.risico)}</td><td>${esc(a.afspraak)}</td></tr>`).join('')}</table>`
      :`<p>${b.mist?'<span class="ont">V&amp;G nog niet nagelopen</span>':'Geen aspecten aangekruist.'}</p>`;
    case 'legenda':return `<div class="leg">${Legend.legendaItems().map(i=>`<div>${i.svg}<span>${esc(i.naam)}</span></div>`).join('')}</div>`;
  }return'';}).join('');
  $('doc').innerHTML=`<p class="sd">Site survey document</p><h1>${esc(cur.adres||'Schouw')}</h1><p class="sub">${new Date(cur.datum).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'})} · <span class="noprint">status: ${esc(st.naam)}</span></p>
    ${ont.length?`<div class="ontb noprint"><b>Nog ${ont.length} verplicht${ont.length===1?'':'e'} onderde${ont.length===1?'el':'len'} leeg:</b> ${ont.map(esc).join(', ')}.</div>`:''}${html}`;
  const byId={};m.fotos.forEach(p=>byId[p.id]=p);
  document.querySelectorAll('.ph').forEach(el=>{const p=byId[el.dataset.id];if(p&&p.ann)Legend.render(el,p.ann);});
}
$('sel').addEventListener('change',e=>{show(e.target.value);bindPdf();});
function bindPdf(){const o=$('pdf'),n=o.cloneNode(true);o.replaceWith(n);n.textContent='Delen als PDF';PdfDoc.bindShare(n,$('sel').value,msg);}
$('print').addEventListener('click',()=>{if(cur&&window.PdfDoc)PdfDoc.noteer(cur.id,'geprint','document');window.print();});
if($('od'))$('od').addEventListener('click',()=>naarOneDrive(true));
/* Word-bestand: maken en delen (telefoon) of downloaden; vraagt de telefoon om een nieuwe tik, dan deelt de volgende tik hetzelfde bestand */
let wordF=null;
/* opnamebon (Excel van de opdrachtgever) downloaden of delen; vraagt de telefoon om een nieuwe tik, dan deelt de volgende tik hetzelfde bestand */
let obF=null;
if($('obon'))$('obon').addEventListener('click',async()=>{const b=$('obon');if(b.disabled||!cur||!window.Opnamebon)return;
  if(!Opnamebon.og(cur)){msg('Kies eerst de opdrachtgever in de afronding.');return;}
  if(!obF||obF.id!==cur.id){b.disabled=true;try{obF={id:cur.id,f:new File([await Opnamebon.xlsx(cur)],Opnamebon.fileName(cur),{type:Opnamebon.MIME})};}
    catch(e){obF=null;msg('Opnamebon maken lukte niet: '+(e&&e.message||e));}finally{b.disabled=false;}if(!obF)return;}
  const r=await PdfDoc.shareFile(obF.f);
  if(r==='opnieuw'){b.textContent='Tik om te delen';return;}
  b.textContent='Opnamebon downloaden';if(r==='gedeeld'||r==='gedownload'){window.Activiteit&&Activiteit.log('opnamebon',{schouw:cur.id});obF=null;if(r==='gedownload')msg('Opnamebon gedownload');}});
if($('word'))$('word').addEventListener('click',async()=>{const b=$('word');if(b.disabled||!cur||!window.WordDoc)return;
  if(!wordF||wordF.id!==cur.id){b.disabled=true;b.textContent='Word maken…';
    try{wordF={id:cur.id,f:await WordDoc.prepare(cur.id)};}catch(e){msg('Word maken lukte niet: '+(e&&e.message||e));wordF=null;}
    finally{b.disabled=false;b.textContent='Word downloaden';}if(!wordF)return;}
  const r=await PdfDoc.shareFile(wordF.f);
  if(r==='opnieuw'){b.textContent='Tik om te delen';return;}
  b.textContent='Word downloaden';
  if(r==='gedeeld'||r==='gedownload'){PdfDoc.noteer(cur.id,r,'word');window.Activiteit&&Activiteit.log('word',{schouw:cur.id});wordF=null;if(r==='gedownload')msg('Word-bestand gedownload');}});
if(window.OneDrive&&window.Online&&Online.beschikbaar)OneDrive.status().then(odKnop).catch(()=>{});
fill().then(bindPdf).catch(e=>msg('Kon de opslag niet openen: '+(e&&e.message||e)));
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('../sw.js').catch(()=>{});
