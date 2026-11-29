/* Script van paf.html (apart bestand vanwege de Content Security Policy). */
/* omgekeerd: per veld van de schouw kiezen welk PAF-item het invult (de koppeling wordt per PAF-item bewaard) */
/* PAF-instellingen alleen voor de bedrijfsbeheerder en de masterbeheerder (rol in 'sisu.rol', bijgewerkt bij openen van de app).
   PAF inlezen bij een schouw kan iedereen. */
const pafMaster=(()=>{try{const r=localStorage.getItem('sisu.rol');return r==='beheerder'||r==='beheerder_bedrijf';}catch(e){return false;}})();
if(!pafMaster){document.querySelector('main').innerHTML='<div class="uitleg"><h2>Geen toegang</h2><p>De PAF-instellingen kan alleen een bedrijfsbeheerder of de masterbeheerder aanpassen. Een PAF inlezen bij een schouw kan iedereen.</p></div><a class="btn" href="instellingen.html">Terug naar instellingen</a>';}
else{
const opslaan=()=>{if(window.BedrijfInst)BedrijfInst.plan((x,f)=>meld(x,f));};
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAMEN={'@adres_klant':{naam:'Adres klant',sub:'Straat, postcode en plaats in één keer',na:'klant_adres'},'@adres_loc':{naam:'Adres locatie',sub:'Straat, postcode en plaats in één keer',na:'loc_adres'}};
const vbNaam=i=>`${i.groep} › ${i.sectie} › ${i.label}`;
function itemOpties(L,sel,leeg){let g='',h=`<option value="">${esc(leeg||'Niet uit PAF')}</option>`;
  L.forEach(i=>{const grp=i.groep+' › '+i.sectie;if(grp!==g){if(g)h+='</optgroup>';g=grp;h+=`<optgroup label="${esc(grp)}">`;}
    h+=`<option value="${esc(i.key)}"${i.key===sel?' selected':''}>${esc(i.label)} (${esc(i.groep)}, ${esc(i.sectie)})</option>`;});
  return h+(g?'</optgroup>':'');}
/* één regel: links het veld van de site survey, rechts het PAF-item */
function rij(doel,naam,sub,L,id,via){
  const it=L.find(i=>Paf.koppeling(i.key)===doel);
  if(SAMEN[doel]){const a=it&&it.vb&&Paf.adres(it.vb);
    if(a)sub=(sub?sub+' · ':'')+`${a.adres}, ${a.postcode} ${a.plaats}`;
    else if(!it&&doel==='@adres_loc'){const kan=L.find(i=>i.vb&&Paf.adres(i.vb));if(kan){const b=Paf.adres(kan.vb);
      return `<div class="kr"><label class="kl" for="${id}"><b>${esc(naam)}</b><small>${esc(SAMEN[doel].sub)}</small>
        <small class="vbw">In de PAF: ${esc(kan.label)} (${esc(kan.groep)}) → ${esc(b.adres)}, ${esc(b.postcode)} ${esc(b.plaats)}</small>
        <button class="btn gebr" data-gebruik="${esc(kan.key)}" data-doel2="${esc(doel)}">Gebruik dit</button></label>
        <select id="${id}" data-doel="${esc(doel)}">${itemOpties(L,null)}</select></div>`;}}
    return `<div class="kr${it?' aan':''}"><label class="kl" for="${id}"><b>${esc(naam)}</b>${sub?`<small${a?' class="vbw"':''}>${esc(sub)}</small>`:''}</label>
    <select id="${id}" data-doel="${esc(doel)}">${itemOpties(L,it&&it.key)}</select></div>`;}
  // straat, postcode of plaats die al via "Adres klant/locatie" komt: groen, met "Uit Adres …" als keuze
  const deel=!it&&via&&via.it&&via.it.vb&&Paf.adres(via.it.vb),dk=doel.split('_')[1];
  return `<div class="kr${it||via&&via.it?' aan':''}"><label class="kl" for="${id}"><b>${esc(naam)}</b>${sub?`<small>${esc(sub)}</small>`:''}${it&&it.vb?`<small class="vbw">${esc(it.vb)}</small>`:deel?`<small class="vbw">${esc(deel[dk==='adres'?'adres':dk])}</small>`:''}</label>
    <select id="${id}" data-doel="${esc(doel)}">${itemOpties(L,it&&it.key,!it&&via&&via.it?'Uit '+via.naam:null)}</select></div>`;}
function render(){
  const L=Paf.bekend(),D=Paf.doelen(),c=Velden.cfg();let n=0;
  let html='';
  D.forEach(x=>{
    let rows='';
    Object.entries(SAMEN).forEach(([d,o])=>{if(x.velden.some(f=>f.k===o.na))rows+=rij(d,o.naam,o.sub,L,'d'+d.slice(1));});
    x.velden.filter(f=>c[f.k]&&(c[f.k].in!=='nee'||c[f.k].uit!=='nee')).forEach(f=>{const via=f.k.match(/^(klant|loc)_(adres|postcode|plaats)$/)?(f.k.startsWith('klant')?'@adres_klant':'@adres_loc'):null;
      const viaIt=via&&L.find(i=>Paf.koppeling(i.key)===via);
      const verpl=c[f.k]&&(c[f.k].in==='verplicht'||c[f.k].uit==='verplicht');
      rows+=rij(f.k,f.kort||f.l,verpl?'Verplicht':'',L,'d_'+f.k,via?{naam:SAMEN[via].naam,it:viaIt}:null);});
    if(rows)html+=`<section class="grp"><h2>${esc(x.sc.kort||x.sc.naam)}</h2><div class="kh"><span>Veld site survey</span><span>Uit de PAF</span></div>${rows}</section>`;});
  $('lijst').innerHTML=html;
  const gek=new Set(L.filter(i=>!['info','nee'].includes(Paf.koppeling(i.key))).map(i=>i.key));
  const rest=L.filter(i=>!gek.has(i.key)),uit=rest.filter(i=>Paf.koppeling(i.key)==='nee').length;
  $('tot').innerHTML=`<span>${gek.size} velden uit PAF</span><span>${rest.length-uit} als info</span><span>${uit} niet importeren</span>`;
  $('restN').textContent=`(${rest.length})`;
  let g='';$('rest').innerHTML=rest.map(i=>{const h=i.groep+' › '+i.sectie,kop=h!==g?`<h3>${esc(h)}</h3>`:'';g=h;const aan=Paf.koppeling(i.key)!=='nee';
    return `${kop}<div class="it sw2"><div class="nm"><b id="r_${btoa(unescape(encodeURIComponent(i.key))).replace(/[^a-z0-9]/gi,'')}">${esc(i.label)}</b>
      <button class="sw" role="switch" aria-checked="${aan}" aria-label="${esc(i.label)} bewaren als info" data-info="${esc(i.key)}"><i></i></button></div>${i.vb?`<div class="vb">Laatst: ${esc(i.vb)}</div>`:''}</div>`;}).join('');
  document.querySelectorAll('select[data-doel]').forEach(x=>x.onchange=()=>{const d=x.dataset.doel;
    Paf.bekend().filter(i=>Paf.koppeling(i.key)===d).forEach(i=>Paf.zetKoppeling(i.key,'info')); // het vorige item voor dit veld wordt weer info
    if(x.value)Paf.zetKoppeling(x.value,d);render();opslaan();});
  document.querySelectorAll('[data-gebruik]').forEach(b=>b.onclick=e=>{e.preventDefault();const d=b.dataset.doel2;
    Paf.bekend().filter(i=>Paf.koppeling(i.key)===d).forEach(i=>Paf.zetKoppeling(i.key,'info'));Paf.zetKoppeling(b.dataset.gebruik,d);render();opslaan();});
  document.querySelectorAll('[data-info]').forEach(b=>b.onclick=()=>{const k=b.dataset.info;Paf.zetKoppeling(k,Paf.koppeling(k)==='nee'?'info':'nee');render();opslaan();});
}
$('restK').onclick=()=>{const o=$('rest').hidden;$('rest').hidden=!o;$('restU').hidden=!o;$('restK').setAttribute('aria-expanded',o);};
$('lees').onclick=()=>Paf.kies().then(async f=>{$('res').textContent='PAF lezen…';
  try{const r=await Paf.lees(f);$('res').textContent=`${r.items.length} items gevonden in ${f.name} (${r.items.filter(i=>i.waarde).length} met een waarde).`;render();opslaan();}
  catch(e){$('res').textContent='Deze pdf kon niet gelezen worden.';}}).catch(()=>{});
let zeker=false;$('reset').onclick=()=>{if(!zeker){zeker=true;$('reset').textContent='Zeker? Tik nog eens';setTimeout(()=>{zeker=false;$('reset').textContent='Standaard herstellen';},3000);return;}
  Paf.resetKoppelingen();zeker=false;$('reset').textContent='Standaard herstellen';render();opslaan();};
const meld=(x,fout)=>{const m=$('opsl');if(m){m.textContent=x;m.style.fontWeight=fout?'700':'';}};
$('res').textContent='Bijwerken…';
BedrijfInst.haal().then(ok=>{$('res').textContent='';render();meld(ok?'Deze instellingen gelden voor het hele bedrijf.':'Geen verbinding: je ziet de instellingen van dit toestel.',!ok);})
  .catch(()=>{$('res').textContent='';render();meld('Geen verbinding: je ziet de instellingen van dit toestel.',true);});
}
