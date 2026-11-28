/* Script van opruimen.html. Alleen voor de bedrijfsbeheerder en de masterbeheerder.
   Toont alle schouwen van het actieve bedrijf (ook die een gebruiker heeft verwijderd), met wanneer ze zijn
   uitgevoerd, afgerond, geprint, gedeeld en gedownload. De gekozen schouwen worden definitief opgeruimd:
   1) ruim_schouw_op in de database (gegevens en fotoregels weg, er blijft een lege 'grafsteen' staan),
   2) de fotobestanden in de opslag wissen, 3) de schouw op dit toestel wissen.
   De database controleert zelf ook of je bedrijfsbeheerder bent (supabase/04-opruimen.sql). */
const $=id=>document.getElementById(id),main=$('main');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kl=c=>/^(#[0-9a-f]{3,8}|var\(--[a-z0-9-]+\))$/i.test(String(c))?c:'';
const VANAF='2026-11-28T22:30:00Z';           // vanaf versie 113 houdt de app printen, delen en downloaden bij
const REST='sisu.opruimen.rest';              // schouwen waarvan de bestanden nog gewist moeten worden
const ACTIES=[['geprint','Geprint'],['gedeeld','Gedeeld'],['gedownload','Gedownload']];
const WAT={pdf:'PDF',document:'document',fotos:"foto's"};
/* filters: statussen (meer kiezen = de ene óf de andere) en extra voorwaarden (maken de lijst kleiner); worden onthouden */
const STATUS=[['bezig','Bezig'],['klaar','Klaar'],['archief','Gearchiveerd'],['weg','Verwijderd door gebruiker']];
const EXTRA=[['uit','Geprint, gedeeld of gedownload'],['oud','Ouder dan 30 dagen']];
const FKEY='sisu.opruimen.filter';
let B=null,rijen=[],bezig=false;const gekozen=new Set(),fs=new Set(),fe=new Set();
try{const f=JSON.parse(localStorage.getItem(FKEY)||'{}');(f.s||[]).forEach(x=>{if(STATUS.some(([k])=>k===x))fs.add(x);});(f.e||[]).forEach(x=>{if(EXTRA.some(([k])=>k===x))fe.add(x);});}catch(e){}
const bewaarFilter=()=>{try{localStorage.setItem(FKEY,JSON.stringify({s:[...fs],e:[...fe]}));}catch(e){}};

const datum=d=>{const t=d?new Date(d):null;return t&&!isNaN(t)?t.toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'}):'';};
const tijd=d=>{const t=d?new Date(d):null;return t&&!isNaN(t)?t.toLocaleString('nl-NL',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';};
const leesRest=()=>{try{const a=JSON.parse(localStorage.getItem(REST)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}};
const bewaarRest=a=>{try{a.length?localStorage.setItem(REST,JSON.stringify(a)):localStorage.removeItem(REST);}catch(e){}};

/* alle rijen ophalen, in blokken van 1000 */
async function alles(q){const uit=[];for(let van=0;;van+=1000){const {data,error}=await q().range(van,van+999);if(error)throw new Error(error.message);uit.push(...(data||[]));if(!data||data.length<1000)break;}return uit;}

/* fotobestanden van één schouw uit de opslag wissen (map bedrijf_id/schouw_id) */
async function wisBestanden(b,id){const map=b+'/'+id,opslag=Online.db.storage.from('fotos');
  for(let ronde=0;ronde<50;ronde++){const {data,error}=await opslag.list(map,{limit:1000});if(error)throw new Error(error.message);
    const paden=(data||[]).filter(x=>x&&x.name).map(x=>map+'/'+x.name);if(!paden.length)return;
    for(let i=0;i<paden.length;i+=100){const {error:e}=await opslag.remove(paden.slice(i,i+100));if(e)throw new Error(e.message);}}}

/* bestanden die de vorige keer niet gewist konden worden, opnieuw proberen */
async function restWissen(){const rest=leesRest();if(!rest.length)return;const over=[];
  for(const r of rest){try{await wisBestanden(r.b,r.id);}catch(e){over.push(r);}}bewaarRest(over);}

function samenvatting(r,actie){
  const L=r.uitvoer.filter(u=>u&&u.actie===actie).sort((a,b)=>String(b.op).localeCompare(String(a.op)));
  if(!L.length)return (r.datum&&r.datum<VANAF)?{t:'onbekend',nooit:false}:{t:'nee',nooit:true};
  const l=L[0];return {t:`${tijd(l.op)}${l.door?' · '+l.door:''}${l.wat&&WAT[l.wat]?' ('+WAT[l.wat]+')':''}${L.length>1?' · '+L.length+'×':''}`,nooit:false};}
const ooitUit=r=>r.uitvoer.some(u=>u&&ACTIES.some(([a])=>a===u.actie));

function statusVan(r){
  if(r.verwijderd)return {t:'Verwijderd door gebruiker'+(r.bijgewerkt?' · '+datum(r.bijgewerkt):''),kleur:'var(--red)',weg:true};
  if(r.arch)return {t:'Gearchiveerd',kleur:'var(--mute)'};
  const m=window.Velden?Velden.statusMeta(Velden.statusOf({status:r.status})):{naam:r.status||'Uitwerking',kleur:''};return {t:m.naam,kleur:m.kleur};}

const soort=r=>r.verwijderd?'weg':r.arch?'archief':((window.Velden?Velden.statusOf({status:r.status}):r.status)==='klaar'?'klaar':'bezig');
function past(r){
  if(fs.size&&!fs.has(soort(r)))return false;
  if(fe.has('uit')&&!ooitUit(r))return false;
  if(fe.has('oud')&&!(r.datum&&new Date(r.datum).getTime()<Date.now()-30*864e5))return false;
  return true;}

async function laad(melding){
  main.innerHTML='<p class="note">Laden…</p>';
  if(!window.Online||!Online.beschikbaar){main.innerHTML='<p class="note">Online werken is nu niet beschikbaar.</p>';return;}
  let P;try{P=await Online.profiel();}catch(e){return fout(e);}
  B=P&&P.bedrijven.find(x=>x.id===P.actief);
  if(!P||!B||!(P.beheerder||B.rol==='beheerder_bedrijf')){
    main.innerHTML=`<div class="blok"><h2>Geen toegang</h2><p>Opruimen kan alleen een bedrijfsbeheerder of de masterbeheerder.</p><div class="rij"><a class="btn" href="account.html">Naar account</a></div></div>`;return;}
  try{
    await restWissen();
    const db=Online.db;
    const [S,F]=await Promise.all([
      alles(()=>db.from('schouwen').select('id,verwijderd,bijgewerkt,adres:data->>adres,datum:data->>datum,status:data->>status,gearchiveerd:data->>gearchiveerd,klaarOp:data->>klaarOp,uitvoer:data->uitvoer').eq('bedrijf_id',B.id).is('opgeruimd',null).order('id')),
      alles(()=>db.from('fotos').select('schouw_id').eq('bedrijf_id',B.id).eq('verwijderd',false).order('id'))]);
    const n={};F.forEach(f=>{n[f.schouw_id]=(n[f.schouw_id]||0)+1;});
    rijen=S.map(s=>({id:s.id,adres:s.adres,datum:s.datum,status:s.status,arch:s.gearchiveerd==='true'||(s.status==='archief'&&s.gearchiveerd!=='false'),klaarOp:s.klaarOp,verwijderd:!!s.verwijderd,bijgewerkt:s.bijgewerkt,
      uitvoer:Array.isArray(s.uitvoer)?s.uitvoer:[],fotos:n[s.id]||0})).sort((a,b)=>String(a.datum||'').localeCompare(String(b.datum||'')));
    for(const id of [...gekozen])if(!rijen.some(r=>r.id===id))gekozen.delete(id);
    teken(melding);
  }catch(e){fout(e);}
}
function fout(e){main.innerHTML=`<div class="blok"><h2>Geen verbinding</h2><p>${esc(e&&e.message||e)}</p><div class="rij"><button class="btn" id="opnieuw">Opnieuw</button></div></div>`;$('opnieuw').onclick=()=>laad();}

function teken(melding){
  const zicht=rijen.filter(past),alleAan=zicht.length>0&&zicht.every(r=>gekozen.has(r.id));
  main.innerHTML=`<div class="blok"><h2>${esc(B.naam)}</h2>
    <p class="uitleg">Vink schouwen aan die weg mogen. Opruimen wist de schouw en al zijn foto's definitief, bij iedereen in het bedrijf.</p>
    ${melding?`<p class="melding ${melding.ok?'ok':'fout'}">${esc(melding.t)}</p>`:''}
    <span class="flab" id="fsL">Status</span>
    <div class="filters" role="group" aria-labelledby="fsL">${STATUS.map(([k,l])=>`<button data-fs="${k}" aria-pressed="${fs.has(k)}">${esc(l)} <span class="fn">${rijen.filter(r=>soort(r)===k).length}</span></button>`).join('')}</div>
    <span class="flab" id="feL">En ook</span>
    <div class="filters" role="group" aria-labelledby="feL">${EXTRA.map(([k,l])=>`<button data-fe="${k}" aria-pressed="${fe.has(k)}">${esc(l)}</button>`).join('')}</div>
    <p class="fuitleg">Meer statussen kiezen toont de ene óf de andere; 'En ook' maakt de lijst kleiner.${fs.size||fe.size?' <button class="fwis" id="fwis">Filters wissen</button>':''}</p>
    <div class="telrij"><span>${zicht.length} schouw${zicht.length===1?'':'en'}</span>${zicht.length?`<button id="allen">${alleAan?'Niets kiezen':'Alles kiezen'}</button>`:''}</div>
    ${zicht.length?`<ul class="sch">${zicht.map(rij).join('')}</ul>`:'<p class="note">Geen schouwen bij deze filters.</p>'}</div>
    <div class="onder"><button class="btn gevaar" id="ruim"${gekozen.size&&!bezig?'':' disabled'}>${bezig?esc(bezig):`Opruimen (${gekozen.size})`}</button></div>`;
  main.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>{const k=b.dataset.fs;fs.has(k)?fs.delete(k):fs.add(k);bewaarFilter();teken();});
  main.querySelectorAll('[data-fe]').forEach(b=>b.onclick=()=>{const k=b.dataset.fe;fe.has(k)?fe.delete(k):fe.add(k);bewaarFilter();teken();});
  if($('fwis'))$('fwis').onclick=()=>{fs.clear();fe.clear();bewaarFilter();teken();};
  if($('allen'))$('allen').onclick=()=>{zicht.forEach(r=>alleAan?gekozen.delete(r.id):gekozen.add(r.id));teken();};
  main.querySelectorAll('[data-id]').forEach(c=>c.onchange=()=>{c.checked?gekozen.add(c.dataset.id):gekozen.delete(c.dataset.id);
    const k=$('ruim');k.disabled=!gekozen.size||!!bezig;k.textContent=`Opruimen (${gekozen.size})`;});
  $('ruim').onclick=vraag;
}
function rij(r){const s=statusVan(r);
  const geg=[['Uitgevoerd',datum(r.datum)||'onbekend'],...(r.klaarOp?[['Afgerond',datum(r.klaarOp)]]:[]),
    ...ACTIES.map(([a,l])=>{const x=samenvatting(r,a);return [l,x.t,x.nooit];}),['Foto\'s',String(r.fotos)]];
  return `<li><label><input type="checkbox" data-id="${esc(r.id)}"${gekozen.has(r.id)?' checked':''}><span class="w"><b>${esc(r.adres||'zonder adres')}</b>
    <span class="st${s.weg?' weg':''}"><i class="dot" style="background:${kl(s.kleur)}"></i>${esc(s.t)}</span>
    <dl class="geg">${geg.map(([k,v,nooit])=>`<dt>${esc(k)}</dt><dd${nooit?' class="nooit"':''}>${esc(v)}</dd>`).join('')}</dl></span></label></li>`;}

function vraag(){if(!gekozen.size||bezig)return;
  const kies=rijen.filter(r=>gekozen.has(r.id)),n=kies.length,zonder=kies.filter(r=>!r.verwijderd&&!ooitUit(r)),
    oud=zonder.filter(r=>!r.datum||r.datum<VANAF).length,nooit=zonder.length-oud;
  const d=document.createElement('div');d.className='dlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','dT');
  d.innerHTML=`<div class="vak"><h2 id="dT">${n} schouw${n===1?'':'en'} opruimen?</h2>
    <p>${n===1?'Deze schouw en al zijn':`Deze ${n} schouwen en al hun`} foto's worden definitief gewist, bij iedereen. Dit kan niet ongedaan worden en de PDF kan daarna niet opnieuw gemaakt worden.</p>
    ${nooit?`<p class="waarsch">${nooit===n?(n===1?'Deze is':'Deze zijn'):`${nooit} hiervan ${nooit===1?'is':'zijn'}`} nooit geprint, gedeeld of gedownload.</p>`:''}
    ${oud?`<p class="waarsch">Van ${oud===n?(n===1?'deze schouw':'deze schouwen'):`${oud} hiervan`} is niet bekend of ${oud===1?'hij':'ze'} geprint of gedeeld ${oud===1?'is':'zijn'}: ${oud===1?'hij is':'ze zijn'} van vóór het bijhouden (28 nov 2026).</p>`:''}
    <div class="rij"><button class="btn" id="dNee">Annuleren</button><button class="btn gevaar" id="dJa">Definitief opruimen</button></div></div>`;
  document.body.appendChild(d);const weg=()=>d.remove();
  $('dNee').onclick=weg;d.onclick=e=>{if(e.target===d)weg();};d.onkeydown=e=>{if(e.key==='Escape')weg();};$('dNee').focus();
  $('dJa').onclick=()=>{weg();ruimOp(kies.map(r=>r.id));};}

async function ruimOp(ids){
  const rest=leesRest(),mis=[];let ok=0,later=0;
  for(let i=0;i<ids.length;i++){const id=ids[i];bezig=`Bezig: ${i+1} van ${ids.length}…`;teken();
    const {error}=await Online.db.rpc('ruim_schouw_op',{p_id:id});
    if(error){mis.push((rijen.find(r=>r.id===id)||{}).adres||id);continue;}
    try{await wisBestanden(B.id,id);}catch(e){rest.push({b:B.id,id});bewaarRest(rest);later++;}
    try{if(window.Store)await Store.surveys.del(id);}catch(e){}
    gekozen.delete(id);ok++;}
  bezig=false;
  const nog=later?` Van ${later} schouw${later===1?'':'en'} worden de fotobestanden de volgende keer dat je dit scherm opent gewist.`:'';
  await laad(mis.length?{ok:false,t:`${ok} opgeruimd. Niet gelukt: ${mis.join(', ')}.${nog}`}:{ok:true,t:`${ok} schouw${ok===1?'':'en'} opgeruimd.${nog}`});
}
laad();
