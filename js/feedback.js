/* Script van feedback.html (apart bestand vanwege de Content Security Policy).
   Alleen voor de masterbeheerder: alle feedback lezen, afvinken (klaar), heropenen of verwijderen.
   De database laat anderen alleen hun eigen feedback zien en niets wijzigen (supabase/09-feedback.sql). */
const $=id=>document.getElementById(id),main=$('main');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let filter='open',lijst=[],namen={};
const datum=d=>d?new Date(d).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
function toestel(ua){ua=String(ua||'');return /iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac OS X/.test(ua)?'Mac':'';}

async function laad(){
  if(!window.Online||!Online.beschikbaar){main.innerHTML='<p class="note">Online werken is niet beschikbaar.</p>';return;}
  let r='';try{r=localStorage.getItem('sisu.rol')||'';}catch(e){}
  if(r!=='beheerder'){main.innerHTML='<div class="fb"><p class="tk">Geen toegang</p><small>Alleen de masterbeheerder ziet de feedback.</small></div>';return;}
  const {data,error}=await Online.db.from('feedback').select('id,email,bedrijf_id,tekst,pagina,versie,toestel,status,gemaakt,afgehandeld').order('gemaakt',{ascending:false}).limit(500);
  if(error){main.innerHTML=`<p class="melding fout">${esc(error.message)}</p>`;return;}
  lijst=data||[];
  const ids=[...new Set(lijst.map(f=>f.bedrijf_id).filter(Boolean))];
  if(ids.length){const b=await Online.db.from('bedrijven').select('id,naam').in('id',ids);(b.data||[]).forEach(x=>namen[x.id]=x.naam);}
  teken();}

function teken(){
  const n={open:lijst.filter(f=>f.status==='open').length,klaar:lijst.filter(f=>f.status==='klaar').length};
  const zicht=lijst.filter(f=>filter==='alles'||f.status===filter);
  main.innerHTML=`<div class="filt" role="group" aria-label="Toon">
      <button data-f="open" class="${filter==='open'?'on':''}">Open (${n.open})</button><button data-f="klaar" class="${filter==='klaar'?'on':''}">Klaar (${n.klaar})</button><button data-f="alles" class="${filter==='alles'?'on':''}">Alles</button></div>
    ${zicht.length?zicht.map(f=>`<div class="fb${f.status==='klaar'?' klaar':''}">
      <p class="tk">${esc(f.tekst)}</p>
      <small><span class="lbl">${f.status==='klaar'?'✓ klaar':'open'}</span>${esc(datum(f.gemaakt))} · ${esc(f.email||'onbekend')}${f.bedrijf_id&&namen[f.bedrijf_id]?' · '+esc(namen[f.bedrijf_id]):''}</small>
      <small>${esc(f.pagina||'')}${f.versie?' · versie '+esc(f.versie):''}${toestel(f.toestel)?' · '+esc(toestel(f.toestel)):''}${f.afgehandeld?' · afgevinkt '+esc(datum(f.afgehandeld)):''}</small>
      <div class="rij"><button class="btn${f.status==='open'?' pri':''}" data-af="${esc(f.id)}">${f.status==='open'?'Afvinken':'Heropenen'}</button><button class="btn" data-weg="${esc(f.id)}">Verwijderen</button></div></div>`).join('')
      :`<p class="note">${filter==='open'?'Geen open feedback.':filter==='klaar'?'Nog niets afgevinkt.':'Nog geen feedback.'}</p>`}`;
  main.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;teken();});
  main.querySelectorAll('[data-af]').forEach(b=>b.onclick=async()=>{const f=lijst.find(x=>x.id===b.dataset.af);if(!f)return;b.disabled=true;
    const klaar=f.status==='open',upd={status:klaar?'klaar':'open',afgehandeld:klaar?new Date().toISOString():null};
    const {error}=await Online.db.from('feedback').update(upd).eq('id',f.id);
    if(error){b.disabled=false;alert('Lukte niet: '+error.message);return;}Object.assign(f,upd);teken();});
  main.querySelectorAll('[data-weg]').forEach(b=>b.onclick=async()=>{if(!confirm('Deze feedback verwijderen?'))return;b.disabled=true;
    const {error}=await Online.db.from('feedback').delete().eq('id',b.dataset.weg);
    if(error){b.disabled=false;alert('Lukte niet: '+error.message);return;}lijst=lijst.filter(x=>x.id!==b.dataset.weg);teken();});
}
laad().catch(e=>{main.innerHTML=`<p class="melding fout">${esc(e.message||e)}</p>`;});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
