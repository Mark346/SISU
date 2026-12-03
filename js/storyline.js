/* Script van shared/storyline.html (apart bestand vanwege de Content Security Policy). */
/* Afronding: de schouw in de vorm van het document, per regel en per foto aan te passen,
   voordat het echte document wordt gemaakt. Ontbrekende verplichte onderdelen krijgen een ! */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nl1=v=>(Math.round(v*10)/10).toLocaleString('nl-NL',{maximumFractionDigits:1});
const msg=t=>{$('msg').textContent=t||'';};
const id=new URLSearchParams(location.search).get('survey');
let S=null,P=[],urls={};
const PAGE={veeg:'index.html'};
/* tellers die de app zelf bepaalt */
const TEL={
  veeg:ph=>({invoeringen:ph.reduce((n,p)=>n+(((p.ann&&p.ann.syms)||[]).filter(x=>x.t==='dv').length),0)})
};
async function recount(){
  const ok=P.filter(p=>p.status!=='vervallen'),f=TEL.veeg;if(!f)return;
  S.tellers={meters:0,invoeringen:0,boringen:0,...S.tellers,...f(ok)};await Store.surveys.put(S);
}
async function load(){
  if(!id){$('doc').innerHTML='<p class="note">Geen schouw gekozen.</p>';$('make').disabled=true;return;}
  S=await Store.surveys.get(id);if(!S){$('doc').innerHTML='<p class="note">Deze schouw is niet gevonden.</p>';$('make').disabled=true;return;}
  $('back').href='../'+(PAGE[S.variant]||'index.html')+'?survey='+encodeURIComponent(S.id);
  await laadFotos();
  // naar afronding = status Afronding (vanaf Uitvoering)
  let ch=Velden.migreer(S);if(await Velden.herstelBlobs(S,P))ch=true;if(Velden.adresNaam(S))ch=true;if(window.KaartTrace&&KaartTrace.migreer(S))ch=true;
  for(const p of Velden.onnetFix(S,P)){await Store.photos.put(p);ch=true;} // ONNET: geen buiten tracé
  if(S.status==='archief'&&S.gearchiveerd==null){S.gearchiveerd=true;ch=true;}
  const cur=Velden.statusOf(S);if(S.status!==cur){S.status=cur;ch=true;}
  if(cur==='uitwerking'){S.status='afronding';if(!S.eersteFoto)S.eersteFoto=new Date().toISOString();ch=true;window.Activiteit&&Activiteit.log('naar_afronding',{schouw:S.id});}
  if(ch)await Velden.bewaar(S);
  // terug: naar de schouw (in de variant waarin hij gemaakt is)
  $('back').href='../index.html'+'?survey='+encodeURIComponent(S.id);
  // volgorde netjes doornummeren (1, 2, 3 …)
  for(let i=0;i<P.length;i++)if(P[i].volgorde!==i+1){P[i].volgorde=i+1;await Store.photos.put(P[i]);}
  await recount();render();
}
const UIT='<i class="ui" aria-hidden="true">!</i>';
const ONT=UIT+'<span class="ont">Ontbreekt</span>';
const fmtD=v=>{if(!v)return'';const d=new Date(v);return isNaN(d)?String(v):d.toLocaleDateString('nl-NL',{day:'2-digit',month:'2-digit',year:'numeric'});};
const pagina=x=>'../index.html'+'?survey='+encodeURIComponent(S.id)+(x?'&fotos='+x:'');
const ROLNAAM=r=>{const f=Velden.VELDEN.find(v=>v.rol===r);return f?(f.kort||f.l):'';};
let E=[]; // extra foto's (niet in het document)
async function laadFotos(){const a=await Store.photos.bySurvey(S.id,true);P=a.filter(p=>!p.extra);E=a.filter(p=>p.extra&&p.blob);}
const LOGO='<img class="blogo" src="eurofiber-logo.jpg" alt="">';
const VF=k=>Velden.VELDEN.find(f=>f.k===k);
/* Afronding: dezelfde opbouw en volgorde als het document (sjabloon IO-2-T03 Site survey), per blad.
   Elke regel en elke foto is hier aan te passen; ontbrekende verplichte onderdelen krijgen een ! */
function render(){
  Object.values(urls).forEach(u=>URL.revokeObjectURL(u));urls={};
  const U=(k,b)=>{if(!b)return'';if(!urls[k])urls[k]=URL.createObjectURL(b);return urls[k];};
  const c=Velden.cfg(),vo=Velden.voortgang(S,P,'uit'),T=S.tellers||{},on=Velden.onnet(S),nr=Velden.fotoNummers(S,P);
  const uitOk=k=>!c[k]||c[k].uit!=='nee';
  $('top').innerHTML=`<div class="prog"><span class="${vo.mist.length?'mis':'ok'}">Gegevens ${vo.klaar} van ${vo.totaal} compleet</span><i><b style="width:${vo.pct}%"></b></i></div>
    ${vo.mist.length?`<button class="btn naar" id="naar">${UIT.replace('class="ui"','class="ui" style="background:var(--warn);color:#1a1400"')}Naar eerste ontbrekende (${vo.mist.length})</button>`:''}
    <p class="hint">Zo komt het in het document. Tik of klik op een regel of foto om aan te passen.</p>`;
  volg=[];open=[];
  /* status van één veld */
  const st=k=>{const f=VF(k);if(!f)return{f:null};const act=Velden.actief(S,f),verpl=c[k]&&c[k].uit==='verplicht',vol=act&&Velden.gevuld(S,f,P),v=Velden.waarde(S,k);
    return{f,act,vol,mist:act&&verpl&&!vol,v};};
  const toon=(f,v)=>f.t==='datum'?fmtD(v):f.t==='janee'?String(v||''):(v==null?'':String(v));
  /* de waarde als klikbare cel (of de editor als hij open staat) */
  function dv(k,o={}){const {f,act,vol,mist,v}=st(k);if(!f)return'';
    if(!act)return `<button class="dv nvt" data-sec="${Velden.groep(f)}">N.v.t</button>`;
    const hier=kanHier(f);if(hier){volg.push(k);if(mist)open.push(k);}
    if(bewerk===k&&hier&&!o.geenEd)return editor(f,v);
    const t=o.tekst?o.tekst(v):esc(toon(f,v));
    return `<button class="dv${mist?' mist':''}" ${hier?`data-k="${k}"`:`data-sec="${Velden.groep(f)}"`} aria-label="${esc(f.l)}">${vol?t:mist?ONT:'<span class="leeg">&nbsp;</span>'}</button>`;}
  const rij=(l,k,o={})=>{const s=st(k);if(!s.f)return'';const ed=bewerk===k&&kanHier(s.f)&&s.act;
    return ed?`<tr class="er"><td colspan="${o.span||2}">${dv(k)}</td></tr>`:`<tr${s.mist?' class="mrij"':''}><th>${esc(l)}:</th><td colspan="${(o.span||2)-1}">${dv(k)}</td></tr>`;};
  const bar=(t,span=2)=>`<tr class="rb"><td colspan="${span}">${esc(t)}</td></tr>`;
  const blad=(inh,o={})=>`<section class="blad${o.cls?' '+o.cls:''}">${LOGO}${inh}</section>`;
  /* een beeldvak (kast, kaart, plattegrond): klik om te kiezen, maken of bewerken */
  function beeldVak(k,attr,leegTekst){const {f,act,mist,v}=st(k);if(!f)return'';
    const bp=P.find(p=>p.id===(S.bijlageBron||{})[k]&&p.status!=='vervallen'),b=bp?bp.blob:(S.bijlagen||{})[k];
    if(!act)return `<div class="vak leegvak"><b>N.v.t</b></div>`;
    return `<button class="vak${mist?' mist':''}" ${attr}>${b?(bp&&bp.ann?`<div class="phb" data-bron="${esc(bp.id)}"><img src="${U('b_'+k,b)}" alt="${esc(f.l)}"></div>`:`<img src="${U('b_'+k,b)}" alt="${esc(f.l)}">`)
      :v==='nvt'?`<b class="nb">${esc(f.nvt||'NIET BESCHIKBAAR')}</b>`:`<span class="gat${mist?'':' stil'}">${mist?'<i class="ui">!</i>':''}${esc(leegTekst)}</span>`}</button>`;}

  /* ---- blad 1: algemene gegevens, afhankelijkheden, klant, locatie, eigenaar, aanmelden ---- */
  let b1=`<h1 class="btitel">Site survey document</h1><p class="bsub">${esc(S.adres||'')}</p>`;
  { const gr=[['Organisatie','aanw_org'],['Aannemer','aanw_aan']],sfx=['_naam','_bedrijf','_tel'],ed=gr.flatMap(([,p])=>sfx.map(s=>p+s)).find(k=>k===bewerk);
    b1+=`<table class="tt t4"><colgroup><col class="cl"><col><col><col></colgroup>${bar('Algemene gegevens',4)}
      ${rij('Projectnummer','projectnummer',{span:4})}${rij('Type aansluiting','type_aansluiting',{span:4})}${rij('Datum site survey','datum_survey',{span:4})}
      <tr class="sh"><th>Aanwezig:</th><td>Naam:</td><td>Bedrijf:</td><td>Telefoonnummer:</td></tr>
      ${gr.map(([l,p])=>`<tr><th>${l}:</th>${sfx.map(s=>`<td>${dv(p+s,{geenEd:true})}</td>`).join('')}</tr>`).join('')}
      ${ed?`<tr class="er"><td colspan="4">${editor(VF(ed),Velden.waarde(S,ed))}</td></tr>`:''}</table>`; }
  { const regels=k=>{const L=String(Velden.waarde(S,k)||'').split('\n').map(x=>x.trim()).filter(Boolean);
      return v=>`<span class="afh">${L.map(t=>{const m=t.match(/^(.*?)[,;\s–-]+(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})\s*$/);return `<span><i>${esc(m?m[1]:t)}</i><em>${esc(m?m[2]:'')}</em></span>`;}).join('')}</span>`;};
    b1+=`<table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Afhankelijkheden voor haalbaarheid leverdatum:')}
      <tr class="sh"><th></th><td><span class="afh"><span><i>Onderwerp</i><em>Datum gereed</em></span></span></td></tr>
      ${[['Organisatie','afh_org'],['Aannemer','afh_aan']].map(([l,k])=>bewerk===k?`<tr class="er"><td colspan="2">${dv(k)}</td></tr>`:`<tr><th>${l}:</th><td>${dv(k,{tekst:regels(k)})}</td></tr>`).join('')}</table>`; }
  b1+=`<table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Gegevens klant')}${[['Organisatie','klant_org'],['Adres','klant_adres'],['Postcode','klant_postcode'],['Plaats','klant_plaats'],['Contactpersoon','klant_contact'],['Telefoonnummer','klant_tel'],['E-mail','klant_mail']].map(([l,k])=>rij(l,k)).join('')}</table>`;
  { const eig=Velden.waarde(S,'eig_klant_is_eigenaar'),kr=a=>a?'☒':'☐';
    b1+=`<table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Gegevens locatie')}
      ${[['Gebouwnaam','loc_gebouw'],['Soort gebouw','loc_soort'],['Adres','loc_adres'],['Postcode','loc_postcode'],['Plaats','loc_plaats']].map(([l,k])=>rij(l,k)).join('')}
      ${bewerk==='eig_klant_is_eigenaar'?`<tr class="er"><td colspan="2">${dv('eig_klant_is_eigenaar')}</td></tr>`:`<tr class="tus${st('eig_klant_is_eigenaar').mist?' mrij':''}"><th>Is de klant eigenaar van het gebouw:</th><td>${dv('eig_klant_is_eigenaar',{tekst:()=>`Ja ${kr(eig==='Ja')}&nbsp;&nbsp;&nbsp;Nee ${kr(eig==='Nee')}&nbsp;&nbsp;&nbsp;<small>Indien nee*:</small>`})}</td></tr>`}
      ${[['Naam','eig_naam'],['Adres','eig_adres'],['Postcode','eig_postcode'],['Plaats','eig_plaats'],['Contactpersoon','eig_contact'],['Telefoon','eig_tel'],['Mail','eig_mail']].map(([l,k])=>rij(l,k).replace('<th>','<th class="in">')).join('')}
      <tr class="tus"><th colspan="2">De werkzaamheden moeten worden aangemeld bij:</th></tr>
      ${[['Naam','aanm_naam'],['Telefoon','aanm_tel'],['E-mail','aanm_mail'],['Aantal dagen vooraf','aanm_dagen']].map(([l,k])=>rij(l,k)).join('')}</table>
      <p class="voetn">*Contactpersoon noteren die akkoord kan geven op de aanleg</p>`; }
  let html=blad(b1);

  /* ---- blad 2: afwerkpunt klantlocatie ---- */
  html+=blad(`<table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Afwerkpunt klantlocatie')}
    ${[['Plaatsbepaling 19” kast','afw_plaats'],['Ruimtebenaming','afw_ruimte'],['Kastbenaming','afw_kast'],['Type apparatuur','afw_apparatuur']].map(([l,k])=>rij(l,k)).join('')}
    <tr class="tus${st('afw_foto').mist?' mrij':''}"><th colspan="2">Afbeelding kast:</th></tr>
    <tr><td colspan="2" class="vc">${beeldVak('afw_foto','data-kast="1"','Foto van de kast · klik om te kiezen of te maken')}</td></tr></table>`);

  /* ---- blad 3: tracé (geografische weergave) ---- */
  html+=blad(`<h2 class="tkop">Tracé</h2><table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Geografische weergave')}
    <tr><td colspan="2" class="vc">${beeldVak('trace_geo',window.KaartTrace?'data-kaart="1"':'data-sec="trace"','Kaart met tracé · klik om te importeren')}</td></tr>
    ${rij('Opmerking bij tracé','trace_opm')}</table>`);

  /* ---- blad 4: plattegrond ---- */
  if(uitOk('plattegrond')){const pv=Velden.waarde(S,'plattegrond'),heeft=!!(S.bijlagen||{}).plattegrond;
    html+=blad(`<table class="tt"><colgroup><col class="cl"><col></colgroup>${bar('Plattegrond (indien beschikbaar)')}
      <tr><td colspan="2" class="vc">${beeldVak('plattegrond','data-plat="1"','Plattegrond · klik om te kiezen of te maken')}</td></tr></table>
      ${heeft?'':`<button class="lnk" data-pnvt="1">${pv==='nvt'?'Toch een plattegrond toevoegen':'Niet beschikbaar'}</button>`}`);}

  /* ---- buitentracé en binnentracé: twee kolommen, eerste vak met de tellers, dan de verplichte foto's, dan de rest ---- */
  const binnenAan_=!on&&(c.binnen_fotos.in!=='nee'||c.binnen_fotos.uit!=='nee');
  function fotoBlad(sx,kop,telHtml){
    const R=Velden.fotoReeks(S,P,sx),rollen=Velden.ROLLEN(S).filter(f=>f.sectie===sx),overig=R.filter(p=>!p.rol||!rollen.some(f=>f.rol===p.rol));
    const vv=P.filter(p=>p.status==='vervallen'&&(p.sectie||'buiten')===sx);
    const cellen=[`<div class="fc tc">${telHtml}</div>`];
    for(const f of rollen){const p=R.find(q=>q.rol===f.rol),{mist}=st(f.k);
      cellen.push(p?fotoKaart(p,nr,{rol:f,binnen:binnenAan_}):`<div class="fc"><button class="slot${mist?' mist':''}" data-rol="${f.k}">${mist?'<i class="ui">!</i>':''}<b>${esc(f.kort||f.l)}</b><small>Verplichte foto · klik om te kiezen of te maken</small></button></div>`);}
    overig.forEach((p,i)=>cellen.push(fotoKaart(p,nr,{binnen:binnenAan_,up:i>0,dn:i<overig.length-1})));
    vv.forEach(p=>cellen.push(fotoKaart(p,nr,{binnen:binnenAan_,vv:true})));
    if(cellen.length%2)cellen.push('<div class="fc leeg2"></div>');
    const {mist}=st(sx+'_fotos');
    const Ex=E.filter(p=>(p.sectie||'buiten')===sx);
    return `${kop}<div class="fgrid">${cellen.join('')}</div>
      ${mist&&!overig.length?`<p class="mfoto mist">${UIT}Nog geen foto's ${esc(sx)} tracé</p>`:''}
      <div class="facts"><button class="btn kies" data-kies="${sx}">Kies al gemaakte foto</button><button class="lnk" data-nieuw="${sx}">of maak een nieuwe foto</button></div>
      ${Ex.length?`<div class="exs"><span>Extra foto's ${esc(sx)} (${Ex.length}) · niet in het document. Via Kies al gemaakte foto maak je er een tracéfoto van.</span><div class="exl">${Ex.map(p=>`<span class="ext"><img src="${U(p.id,p.blob)}" alt=""></span>`).join('')}</div></div>`:''}`;}
  const telRij=(l,inh,k)=>{const {mist}=st(k);return `<div class="tr${mist?' mist':''}"${mist?` data-tk="${k}"`:''}><span>${esc(l)}:</span><span class="tv">${inh}</span></div>`;};
  if(!on&&uitOk('buiten_fotos')){
    const tel=telRij('Aantal meters buitentracé',`<input data-tel="meters" inputmode="decimal" value="${esc(T.meters||'')}" placeholder="0" aria-label="Aantal meters buitentracé"> m`,'buiten_meters')
      +telRij('Aantal invoeringen',`<b>${esc(T.invoeringen||0)}</b>`,'buiten_invoeringen')
      +telRij('Aantal boringen/persingen',`<button class="stp" data-bor="-1" aria-label="Eén minder">−</button><b id="tb">${esc(T.boringen||0)}</b><button class="stp" data-bor="1" aria-label="Eén meer">+</button>`,'buiten_boringen');
    html+=blad(fotoBlad('buiten','<h2 class="ikop">Buitentracé</h2>',tel),{cls:'fb'});}
  if(uitOk('binnen_fotos')){
    const kl=(l,k)=>{const s=st(k);return bewerk===k?`<div class="tr er">${dv(k)}</div>`:`<div class="tr${s.mist?' mist':''}"><span>${esc(l)}:</span><span class="tv">${dv(k)}</span></div>`;};
    const tel=telRij('Aantal meters binnentracé',`<input data-tel="metersBinnen" inputmode="decimal" value="${esc(T.metersBinnen!=null?T.metersBinnen:'')}" placeholder="0" aria-label="Aantal meters binnentracé"> m`,'binnen_meters')
      +kl('Nieuw aan te leggen kabelgoot','binnen_kabelgoot')+kl('Brandwerende doorvoeren','binnen_brandwerend')+kl('Stroomvoorziening','binnen_stroom');
    html+=blad(fotoBlad('binnen','<h2 class="tkop">Binnentracé</h2>',tel),{cls:'fb'});}

  /* ---- V&G ontwerpnota: alle aspecten, aangekruist wat van toepassing is ---- */
  if(uitOk('vg')){const it=((Velden.waarde(S,'vg')||{}).items)||{},{mist}=st('vg');
    html+=blad(`<button class="vgk${mist?' mist':''}" data-sec="vg" aria-label="V&amp;G ontwerpnota aanpassen"><table class="tt vgt"><colgroup><col style="width:34%"><col style="width:5%"><col style="width:30%"><col></colgroup>${bar('V&G ontwerpnota',4)}
      <tr class="sh"><td colspan="2"><b>Aspect</b> (aangekruiste aspecten zijn van toepassing)</td><td><b>Risico's</b></td><td><b>Afspraken / randvoorwaarden</b></td></tr>
      ${mist?`<tr><td colspan="4" class="vgm">${ONT} · V&amp;G nog niet nagelopen · klik om in te vullen</td></tr>`:''}
      ${[...new Set(Velden.VG.map(a=>a.groep))].map(g=>`<tr class="vgg"><td colspan="4">${esc(g)}</td></tr>`+Velden.VG.filter(a=>a.groep===g).map(a=>{const o=it[a.id]||{},aan=!!o.aan;
        return `<tr class="${aan?'aan':''}"><td class="asp">${esc(a.aspect)}</td><td class="kr">${aan?'☒':'☐'}</td><td>${esc(o.risico!=null?o.risico:a.risico)}</td><td>${esc(o.afspraak!=null?o.afspraak:a.afspraak)}</td></tr>`;}).join('')).join('')}</table></button>`);}

  /* ---- legenda ---- */
  if(uitOk('legenda'))html+=blad(`<h2 class="ikop">Legenda</h2><table class="tt lgt">${Legend.legendaItems().map(i=>`<tr><td class="lgs">${i.svg}</td><td>${esc(i.naam)}</td></tr>`).join('')}</table>`);

  /* ---- opnamebon straatwerk (na het document; wordt een eigen Excel-bon van BAM of Circet) ---- */
  if(window.Opnamebon&&!on)html+=blad(`<h2 class="ikop">Opnamebon straatwerk</h2><p class="obuit">Komt niet in de PDF: bij het opslaan gaat de bon van de opdrachtgever als Excel-bestand mee naar OneDrive.</p>${Opnamebon.tabel(S)}`,{cls:'obblad'});
  $('doc').innerHTML=html;
  document.querySelectorAll('.phb[data-bron]').forEach(el=>{const p=P.find(x=>x.id===el.dataset.bron);if(p&&p.ann)Legend.render(el,p.ann);});
  document.querySelectorAll('.pc .ph').forEach(el=>{const p=P.find(x=>x.id===el.dataset.ed);if(p&&p.ann)Legend.render(el,p.ann);});
  bind();
}
/* één foto als vak in het raster: foto met pijlen, nummer en bijschrift zoals in het document, met knoppen om aan te passen */
function fotoKaart(p,nr,o={}){
  const vv=o.vv,sx=p.sectie||'buiten',n=nr[p.id],u=urls[p.id]||(urls[p.id]=URL.createObjectURL(p.blob)),rn=o.rol?(o.rol.kort||o.rol.l):'';
  return `<article class="fc pc${vv?' vv':''}" data-id="${esc(p.id)}">
    <div class="ph${vv?' vv':''}" data-ed="${esc(p.id)}" role="button" tabindex="0" aria-label="${vv?'Vervallen foto':'Foto '+(n||'')} bewerken"><img src="${u}" alt=""></div>
    <div class="cap"><b>${vv?'Vervalt · niet in het document':`Foto ${n||''}${rn?' – '+esc(rn):''}`}</b></div>
    <textarea data-tx="${esc(p.id)}" ${vv?'disabled':''} aria-label="Bijschrift foto ${n||''}" placeholder="Bijschrift: schrijf wat hier gebeurt">${esc(p.bijschrift||'')}</textarea>
    <div class="saved" data-sv="${esc(p.id)}"></div>
    <div class="pa"><button data-ed="${esc(p.id)}">Bewerken</button>
      ${o.rol?`<button data-rolw="${esc(o.rol.k)}">Andere foto</button>`:vv?'':`<button class="mv" data-mv="${esc(p.id)}" data-d="-1" aria-label="Foto naar voren" ${o.up?'':'disabled'}>↑</button><button class="mv" data-mv="${esc(p.id)}" data-d="1" aria-label="Foto naar achteren" ${o.dn?'':'disabled'}>↓</button>`}
      ${o.binnen&&!vv?`<button class="sct${sx==='binnen'?' binnen':''}" data-sct="${esc(p.id)}" aria-label="Naar ${sx==='binnen'?'buiten':'binnen'}">${sx==='binnen'?'Binnen':'Buiten'}</button>`:''}
      ${vv?`<button data-vv="${esc(p.id)}">Terugzetten</button>`:''}<button class="del" data-del="${esc(p.id)}">Verwijderen</button></div>
  </article>`;
}
/* direct in de afronding invullen: één regel tegelijk, met "Volgende" naar het volgende lege verplichte veld */
let bewerk=null,volg=[],open=[],svT=null;
const kanHier=f=>!Velden.verborgen(S,f)&&['text','lang','datum','tel','mail','getal','keuze','janee'].includes(f.t);
function editor(f,v){
  const id='e_'+f.k,ph=esc(f.vb?'bijv. '+f.vb:'');
  const inv=f.t==='keuze'||f.t==='janee'?`<div class="dch" role="group" aria-labelledby="l_${f.k}">${(f.t==='janee'?['Ja','Nee']:f.opties).map(o=>`<button data-kz="${esc(o)}" class="${v===o?'on':''}" aria-pressed="${v===o}">${esc(o)}</button>`).join('')}</div>`
    :f.t==='lang'?`<textarea id="${id}" data-ein placeholder="${ph}">${esc(v||'')}</textarea>`
    :`<input id="${id}" data-ein type="${{datum:'date',tel:'tel',mail:'email',getal:'number'}[f.t]||'text'}" value="${esc(v==null?'':v)}" placeholder="${ph}" enterkeyhint="next"${f.t==='getal'?' inputmode="numeric"':''}>`;
  return `<div class="de" data-ek="${f.k}"><label class="l" id="l_${f.k}" for="${id}">${esc(f.l)}</label>${inv}
    ${f.zelfde?`<button class="dzelf" data-ed2="zelfde">${f.zelfde.veld==='klant_zelfde'?'Adres van de schouw overnemen':'Gegevens contactpersoon klant overnemen'}</button>`:''}
    <div class="deb"><button data-ed2="klaar">Klaar</button><button class="pri" data-ed2="volg">Volgende ›</button></div></div>`;
}
function opslaanNu(){clearTimeout(svT);svT=null;return S?Store.surveys.put(S):null;}
function bewerkOpen(k){bewerk=k;render();const el=document.querySelector(`.de[data-ek="${k}"]`);if(!el)return;
  el.scrollIntoView({block:'center',behavior:'smooth'});const i=el.querySelector('[data-ein]');if(i)i.focus({preventScroll:true});}
async function volgende(){const k=bewerk;await opslaanNu();bewerk=null;render(); // eerst opnieuw tellen wat nog leeg is
  const pos=volg.indexOf(k),na=open.find(x=>volg.indexOf(x)>pos)||open.find(x=>x!==k);
  if(na)bewerkOpen(na);else{msg('Alle tekstvelden zijn ingevuld.');const m=document.querySelector('#doc .mist');if(m)m.scrollIntoView({block:'center',behavior:'smooth'});}}
function bindEditor(){const el=document.querySelector('.de');if(!el)return;const k=el.dataset.ek,f=Velden.VELDEN.find(x=>x.k===k);
  const i=el.querySelector('[data-ein]');
  if(i){i.oninput=()=>{Velden.zet(S,k,i.value);clearTimeout(svT);svT=setTimeout(opslaanNu,400);};
    i.onkeydown=e=>{if(e.key==='Enter'&&f.t!=='lang'){e.preventDefault();volgende();}};}
  el.querySelectorAll('[data-kz]').forEach(b=>b.onclick=async()=>{const on=Velden.waarde(S,k)===b.dataset.kz;Velden.zet(S,k,on?'':b.dataset.kz);await opslaanNu();
    if(on){bewerkOpen(k);}else volgende();});
  el.querySelector('[data-ed2="klaar"]').onclick=async()=>{await opslaanNu();bewerk=null;render();};
  el.querySelector('[data-ed2="volg"]').onclick=volgende;
  // overnemen: de schakelaar "zelfde als" aanzetten, dan volgen adres, postcode en plaats het schouwadres (locatie)
  const zf=el.querySelector('[data-ed2="zelfde"]');if(zf)zf.onclick=async()=>{const f=Velden.VELDEN.find(x=>x.k===el.dataset.ek);
    Velden.zet(S,f.zelfde.veld,'Ja');for(const g of Velden.VELDEN)if(g.zelfde&&g.zelfde.veld===f.zelfde.veld&&S.velden)delete S.velden[g.k];
    await Store.surveys.put(S);bewerk=null;render();};
}
function bind(){
  bindEditor();
  if(window.Opnamebon)Opnamebon.bind($('doc'),S,()=>render());
  document.querySelectorAll('.dv[data-k]').forEach(b=>b.onclick=async()=>{if(bewerk)await opslaanNu();bewerkOpen(b.dataset.k);});
  const opnieuw=async()=>{S=await Store.surveys.get(S.id)||S;await laadFotos();await recount();render();};
  if($('naar'))$('naar').onclick=()=>{const m=document.querySelector('#doc .mist');if(m&&m.dataset.k){bewerkOpen(m.dataset.k);return;}if(m){m.scrollIntoView({block:'center',behavior:'smooth'});m.classList.remove('flash');void m.offsetWidth;m.classList.add('flash');}};
  document.querySelectorAll('[data-kaart]').forEach(b=>b.onclick=()=>KaartTrace.open(S,opnieuw));
  document.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>Gegevens.open(S,{filter:'alles',sectie:b.dataset.sec,onClose:opnieuw}));
  /* nieuwe foto: camera direct in de klik, je blijft in de afronding */
  const neem=(sx,na,gal)=>Camera.take({galerij:!!gal}).then(async r=>{if(!r||!r.blob)return;
    const p=await Store.photos.put({surveyId:S.id,blob:r.blob,ann:{orient:r.orient||'liggend'},bron:S.variant||'veeg',status:'ok',sectie:sx});
    if(window.OneDrive&&r.orig)try{OneDrive.bewaarOrigineel(r.orig,{survey:S,foto:p});}catch(e){}window.Activiteit&&Activiteit.log('foto',{schouw:S.id});
    if(na)await na(p);await opnieuw();edit(p.id);}).catch(()=>msg('Foto maken lukte niet'));
  /* kast en plattegrond: maken of kiezen zoals bij de uitvoering (foto bij binnen, plus de afbeelding) */
  const bijl=k=>gal=>neem('binnen',async p=>{S.bijlagen={...(S.bijlagen||{}),[k]:await Velden.kopie(p.blob)};S.bijlageBron={...(S.bijlageBron||{}),[k]:p.id};if(k==='afw_foto')S.kastGevraagd=true;
    if(Velden.waarde(S,k)==='nvt')Velden.zet(S,k,'');await Store.surveys.put(S);},gal);
  const rolOpen=f=>Gegevens.rolBlad(S,f,{upload:true,open:p=>edit(p.id),klaar:opnieuw,maak:gal=>neem(f.sectie,async p=>{await Gegevens.zetRol(p,f.rol,await Store.photos.bySurvey(S.id,true));},gal)});
  document.querySelectorAll('[data-rol]').forEach(b=>b.onclick=()=>rolOpen(VF(b.dataset.rol)));
  document.querySelectorAll('[data-rolw]').forEach(b=>b.onclick=async()=>{const f=VF(b.dataset.rolw),p=P.find(q=>q.rol===f.rol&&q.status!=='vervallen');if(p){delete p.rol;await Store.photos.put(p);}await laadFotos();rolOpen(f);});
  document.querySelectorAll('[data-kast]').forEach(b=>b.onclick=()=>Gegevens.rolBlad(S,VF('afw_foto'),{upload:true,open:p=>edit(p.id),klaar:opnieuw,maak:bijl('afw_foto')}));
  document.querySelectorAll('[data-plat]').forEach(b=>b.onclick=()=>Gegevens.rolBlad(S,VF('plattegrond'),{upload:true,uitleg:'Optioneel: een foto van de plattegrond, bijvoorbeeld met de vluchtroutes.',open:p=>edit(p.id),klaar:opnieuw,maak:bijl('plattegrond')}));
  document.querySelectorAll('[data-pnvt]').forEach(b=>b.onclick=async()=>{Velden.zet(S,'plattegrond',Velden.waarde(S,'plattegrond')==='nvt'?'':'nvt');await Store.surveys.put(S);render();});
  document.querySelectorAll('[data-kies]').forEach(b=>b.onclick=()=>Gegevens.kiesFoto(S,b.dataset.kies,{klaar:async c=>{await opnieuw();edit(c.id);}}));
  document.querySelectorAll('[data-nieuw]').forEach(b=>b.onclick=()=>neem(b.dataset.nieuw));
  document.querySelectorAll('[data-tk]').forEach(el=>el.onclick=e=>{if(e.target.closest('input,button'))return;const i=el.querySelector('input');if(i)i.focus();});
  document.querySelectorAll('[data-ed]').forEach(el=>{el.onclick=()=>edit(el.dataset.ed);el.onkeydown=e=>{if(e.key==='Enter')edit(el.dataset.ed);};});
  document.querySelectorAll('[data-sct]').forEach(b=>b.onclick=async()=>{const p=P.find(x=>x.id===b.dataset.sct);if(!p)return;p.sectie=p.sectie==='binnen'?'buiten':'binnen';if(p.rol){delete p.rol;}await Store.photos.put(p);await opnieuw();msg('Foto verplaatst naar '+p.sectie+'.');});
  document.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>move(b.dataset.mv,+b.dataset.d));
  document.querySelectorAll('[data-vv]').forEach(b=>b.onclick=()=>toggleVv(b.dataset.vv));
  document.querySelectorAll('[data-del]').forEach(b=>{let t=null;b.onclick=()=>{
    if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Zeker? Klik nog eens';t=setTimeout(()=>{b.classList.remove('sure');b.textContent='Verwijderen';},3000);return;}
    clearTimeout(t);del(b.dataset.del);};});
  document.querySelectorAll('[data-tx]').forEach(t=>{let tm=null;t.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>saveText(t.dataset.tx,t.value),400);};t.onblur=()=>{clearTimeout(tm);saveText(t.dataset.tx,t.value);};});
  document.querySelectorAll('[data-tel]').forEach(i=>i.onchange=async()=>{const v=parseFloat(i.value.replace(',','.'));S.tellers={...S.tellers,[i.dataset.tel]:isFinite(v)?v:0};await Store.surveys.put(S);msg('Opgeslagen');render();});
  document.querySelectorAll('[data-bor]').forEach(b=>b.onclick=async()=>{const n=Math.max(0,((S.tellers||{}).boringen||0)+(+b.dataset.bor));S.tellers={...S.tellers,boringen:n};await Store.surveys.put(S);render();});
  // hoofdknop: compleet = "Document maken", anders "Klaar (nog X open)"
  const vo=Velden.voortgang(S,P,'uit');
  $('make').textContent=Velden.statusOf(S)!=='klaar'&&vo.mist.length?`Klaar (nog ${vo.mist.length} open)`:'Document maken';
}
async function saveText(pid,v){
  const p=P.find(x=>x.id===pid);if(!p||(p.bijschrift||'')===v)return;
  p.bijschrift=v;p.cap={auto:false,sel:[],lo:'',vrij:v};await Store.photos.put(p);
  const s=document.querySelector(`[data-sv="${CSS.escape(pid)}"]`);if(s){s.textContent='Opgeslagen';setTimeout(()=>{if(s)s.textContent='';},1500);}
}
/* volgorde: alleen tussen de gewone foto's van dezelfde kant (de verplichte foto's staan vooraan, zoals in het document) */
async function move(pid,d){
  const p=P.find(x=>x.id===pid);if(!p)return;const sx=p.sectie||'buiten';
  const L=Velden.fotoReeks(S,P,sx).filter(q=>!q.rol),i=L.indexOf(p),q=L[i+d];if(i<0||!q)return;
  const a=P.indexOf(p),b=P.indexOf(q);[P[a],P[b]]=[P[b],P[a]];
  for(let k=0;k<P.length;k++)if(P[k].volgorde!==k+1){P[k].volgorde=k+1;await Store.photos.put(P[k]);}
  render();const el=document.querySelector(`.pc[data-id="${CSS.escape(pid)}"]`);if(el)el.scrollIntoView({block:'nearest'});
}
async function del(pid){
  const p=P.find(x=>x.id===pid);if(!p)return;const s=await Editor.verwijder(p,false);if(s)S=s;await laadFotos();
  for(let k=0;k<P.length;k++)if(P[k].volgorde!==k+1){P[k].volgorde=k+1;await Store.photos.put(P[k]);}
  await recount();render();msg('Foto verwijderd.');
}
async function toggleVv(pid){const p=P.find(x=>x.id===pid);if(!p)return;p.status=p.status==='vervallen'?'ok':'vervallen';await Store.photos.put(p);await recount();render();msg(p.status==='vervallen'?'Foto vervalt: niet in het document.':'Foto teruggezet.');}
function edit(pid){
  const p=P.find(x=>x.id===pid);if(p&&p.status==='vervallen'){msg('Zet de foto eerst terug om hem te bewerken.');return;} // nieuwe foto: staat misschien nog niet in P
  Editor.openEditor(pid,{onClose:async()=>{S=await Store.surveys.get(S.id)||S;await laadFotos();await recount();render();}}).catch(e=>msg('Kon de foto niet openen: '+(e.message||e)));
}
Gegevens.bron=k=>S&&S.id===k?S:null;
/* weergave: pc (breed, zoals het document) of mobiel; vanzelf op schermbreedte, met de knop rechtsboven om te wisselen (onthouden) */
(()=>{const K='sisu.afronding.weergave',b=$('weerg'),breed=matchMedia('(min-width:900px)');
  const keuze=()=>{try{return localStorage.getItem(K);}catch(e){return null;}};
  const zet=()=>{const k=keuze(),pc=k?k==='pc':breed.matches;document.body.classList.toggle('pcw',pc);
    b.hidden=!breed.matches&&k!=='pc';b.textContent=pc?'Mobiele weergave':'Pc-weergave';b.setAttribute('aria-pressed',String(pc));};
  b.onclick=()=>{const pc=!document.body.classList.contains('pcw');try{localStorage.setItem(K,pc?'pc':'mobiel');}catch(e){}zet();};
  breed.addEventListener('change',zet);zet();})();
function binnenAan(){const c=Velden.cfg().binnen_fotos;return c.in!=='nee'||c.uit!=='nee';}
/* Document maken: compleet -> status Klaar en naar het document; niet compleet -> één keer bevestigen, dan Klaar met de lijst wat open is */
$('make').onclick=async()=>{
  const a=document.activeElement;if(a&&a.dataset&&a.dataset.tx!=null)await saveText(+a.dataset.tx,a.value);
  await opslaanNu();S=Gegevens.bron(S.id)||S;
  const vo=Velden.voortgang(S,P,'uit');
  if(vo.mist.length){
    if(Velden.statusOf(S)!=='klaar'){
      const k=await Gegevens.vraag(`Op klaar zetten met nog ${vo.mist.length} open?`,'Nog niet ingevuld: '+vo.mist.slice(0,8).map(f=>f.kort||f.l).join(', ')+(vo.mist.length>8?' en '+(vo.mist.length-8)+' meer':'')+'. Je kunt het daarna nog aanvullen.',[['toch','Toch op klaar','pri'],['terug','Terug','']]);
      if(k!=='toch')return;}
    S.onvolledig={op:new Date().toISOString(),mist:vo.mist.map(f=>f.l)};
  }else delete S.onvolledig;
  if(Velden.statusOf(S)!=='klaar'){window.Activiteit&&Activiteit.log('klaar',{schouw:S.id});}
  window.Activiteit&&Activiteit.log('document',{schouw:S.id});
  if(Velden.statusOf(S)!=='klaar'||!S.klaarOp)S.klaarOp=new Date().toISOString(); // afgerond op (voor het opruimscherm)
  S.status='klaar';S.docVersie=Date.now(); // document.html zet deze versie als PDF in OneDrive (als gekoppeld)
  await Store.surveys.put(S);
  location.href='document.html?survey='+encodeURIComponent(S.id);
};
load().catch(e=>msg('Kon de opslag niet openen: '+(e.message||e)));
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('../sw.js').catch(()=>{});
