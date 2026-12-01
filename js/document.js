/* Script van shared/document.html (apart bestand vanwege de Content Security Policy). */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=t=>{$('msg').textContent=t||'';};
let cur=null,urls=[];
/* na "Document maken": de PDF één keer per versie in de documentenmap van OneDrive zetten (shared/onedrive.js) */
async function naarOneDrive(s){
  try{if(!window.OneDrive||!window.PdfDoc||!s||s.status!=='klaar'||!s.docVersie||s.odDoc===s.docVersie||!OneDrive.aan('documenten'))return;
    const blob=await PdfDoc.make(s.id);
    if(await OneDrive.bewaarDocument(s,blob,PdfDoc.fileName(s))){const v=await Store.surveys.get(s.id);if(v){v.odDoc=s.docVersie;await Store.surveys.put(v);}}}
  catch(e){console.warn('OneDrive: document',e);}}

/* ---- testschouw met twee voorbeeldfoto's ---- */
function fakePhoto(W,H){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const hz=H*.42,sky=g.createLinearGradient(0,0,0,hz);sky.addColorStop(0,'#5f97de');sky.addColorStop(1,'#bcd6f2');g.fillStyle=sky;g.fillRect(0,0,W,hz);
  g.fillStyle='#4f7a3a';g.fillRect(0,hz-H*.06,W,H*.06);
  const gr=g.createLinearGradient(0,hz,0,H);gr.addColorStop(0,'#9a9a96');gr.addColorStop(1,'#6e6d69');g.fillStyle=gr;g.fillRect(0,hz,W,H-hz);
  g.strokeStyle='rgba(40,40,40,.35)';g.lineWidth=2;
  for(let i=1;i<14;i++){const y=hz+(H-hz)*Math.pow(i/14,1.7);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
  for(let i=-10;i<=10;i++){g.beginPath();g.moveTo(W/2+i*W*.02,hz);g.lineTo(W/2+i*W*.16,H);g.stroke();}
  g.fillStyle='#d9d6cf';g.beginPath();g.moveTo(W*.62,hz);g.lineTo(W*.66,hz);g.lineTo(W,H*.78);g.lineTo(W,H*.72);g.closePath();g.fill();
  return new Promise(res=>c.toBlob(res,'image/jpeg',.85));
}
async function makeTest(){
  const vb={};Velden.VELDEN.forEach(f=>{if(f.vb)vb[f.k]=f.vb;});
  Object.assign(vb,{type_aansluiting:'OFFNET',datum_survey:'2025-11-07',klant_org:'Woonstichting',klant_contact:'Dhr. R. Jansen',klant_tel:'06-00000000',klant_mail:'contact@voorbeeld.nl',loc_adres:'Oranjelaan 2',loc_postcode:'2341CC',loc_plaats:'Oegstgeest',eig_klant_is_eigenaar:'Ja',aanm_naam:'Dhr. R. Jansen',aanm_tel:'06-00000000',aanm_dagen:'5',plattegrond:'nvt',
    vg:{nagelopen:true,items:{a0:{aan:true},a5:{aan:true},a19:{aan:true},a26:{aan:true}}}});
  const s=await Store.surveys.put({adres:'Testschouw – Oranjelaan 2, Oegstgeest',variant:'veeg',status:'klaar',tellers:{meters:15,invoeringen:1,boringen:0},velden:vb});
  await Store.photos.put({surveyId:s.id,volgorde:1,blob:await fakePhoto(1600,1200),bron:'veeg',
    ann:{orient:'liggend',arrow:[[200,292],[200,205],[292,160]],syms:[{t:'kn',x:310,y:152}],buis:[[12,150],[388,140]]},
    bijschrift:'Vervolg tracé naar gemeentegrond. Vanaf koppeling te blazen naar bestaande HH.'});
  await Store.photos.put({surveyId:s.id,volgorde:2,blob:await fakePhoto(1200,1600),bron:'veeg',
    ann:{orient:'staand',arrow:[[20,300],[160,300],[215,215]],syms:[{t:'dv',x:226,y:196},{t:'lo',x:90,y:200}]},
    bijschrift:'Vervolg tracé langs parkeervakken naar de invoering.'});
  await Store.photos.put({surveyId:s.id,volgorde:3,blob:await fakePhoto(1600,1200),bron:'veeg',sectie:'binnen',ann:{orient:'liggend',arrow:[[200,290],[200,150]],syms:[{t:'lb',x:200,y:120,label:'CPE + WODF'}]},bijschrift:'Plaatsen apparatuur op de wand.'});
  return s;
}

async function fill(){
  let list=await Store.surveys.list();
  if(!list.length){msg('Nog geen schouw gevonden. Er is een testschouw gemaakt om te laten zien hoe het eruitziet.');await makeTest();list=await Store.surveys.list();}
  const want=new URLSearchParams(location.search).get('survey');
  $('sel').innerHTML=list.map(s=>`<option value="${esc(s.id)}">${esc(s.adres||'zonder adres')} · ${new Date(s.datum).toLocaleDateString('nl-NL')}${' · '+esc(Velden.statusMeta(Velden.statusOf(s)).naam)}</option>`).join('');
  if(want&&list.some(s=>s.id===want))$('sel').value=want;
  await show($('sel').value);
}
async function show(id){
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  const m=await DocModel.bouw(id);cur=m.S;
  naarOneDrive(cur);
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
$('test').addEventListener('click',async()=>{const s=await makeTest();history.replaceState(null,'','?survey='+s.id);await fill();bindPdf();msg('Testschouw gemaakt.');});
$('print').addEventListener('click',()=>{if(cur&&window.PdfDoc)PdfDoc.noteer(cur.id,'geprint','document');window.print();});
$('share').addEventListener('click',async()=>{
  if(!cur)return;const ph=await Store.photos.bySurvey(cur.id);if(!ph.length){msg('Geen foto\'s om te delen.');return;}
  $('share').disabled=true;msg('Pijlen in de foto\'s zetten…');
  try{
    const base=(cur.adres||'schouw').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,40)||'schouw';
    const files=[];for(let i=0;i<ph.length;i++){const b=ph[i].ann?await Legend.burnIn(ph[i].blob,ph[i].ann):ph[i].blob;files.push(new File([b],`${base}-foto-${i+1}.jpg`,{type:'image/jpeg'}));}
    if(navigator.canShare&&navigator.canShare({files})){
      try{await navigator.share({files,title:cur.adres||'Schouw'});msg('');if(window.PdfDoc)PdfDoc.noteer(cur.id,'gedeeld','fotos');}catch(e){msg(e&&e.name==='AbortError'?'':'Delen lukte niet.');}
    }else{
      for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}
      msg(files.length+' foto\'s gedownload.');if(window.PdfDoc)PdfDoc.noteer(cur.id,'gedownload','fotos');
    }
  }catch(e){msg('Er ging iets mis: '+(e&&e.message||e));}
  $('share').disabled=false;
});
fill().then(bindPdf).catch(e=>msg('Kon de opslag niet openen: '+(e&&e.message||e)));
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('../sw.js').catch(()=>{});
