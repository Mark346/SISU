/* Zoofi – OneDrive / SharePoint per bedrijf (Edge Functions 'onedrive' en 'onedrive-terug', supabase/07-onedrive.sql).
   - Een bedrijfsbeheerder koppelt één keer een Microsoft-account en kiest twee mappen: documenten en foto's, en PAF's.
   - Per schouw komt er een map <projectnummer - straat - plaats> in de map voor documenten en foto's:
     de PDF bij "Document maken" komt daar direct in, de foto's (volle grootte, zonder pijlen) in de submap Foto's.
     Foto's heten <projectnummer - straat - plaats> - Buiten <datum tijd>.jpg; de app zelf bewaart alleen de verkleinde versie.
   - Bij een nieuwe schouw kun je een PAF kiezen uit de PAF-map.
   Zonder verbinding wachten foto's en documenten in de opslag 'sisu-onedrive' op dit toestel; de synchronisatieronde
   (shared/sync.js) zet ze er later alsnog neer. De status van de koppeling staat in 'sisu.onedrive'.
   Dit bestand gebruikt Online (shared/online.js) alleen voor het versturen; klaarzetten werkt ook zonder. */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ls={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}}};
  const actief=()=>ls.get('sisu.bedrijf');
  const info=()=>{try{const o=JSON.parse(ls.get('sisu.onedrive')||'null');return o&&o.bedrijf===actief()?o:null;}catch(e){return null;}};
  // foto's en documenten gaan samen naar de map 'schouwen' (oude status kan nog fotos/documenten hebben)
  const aan=soort=>{const o=info(),m=o&&o.gekoppeld&&o.mappen;if(!m)return false;
    return soort==='paf'?!!m.paf:!!(m.schouwen||m.fotos||m.documenten);};
  const online=()=>window.Online&&Online.beschikbaar;

  /* ---------- Edge Function aanroepen ---------- */
  async function roep(actie,extra){
    if(!online())throw new Error('Online werken is niet beschikbaar.');
    const {data,error}=await Online.db.functions.invoke('onedrive',{body:{actie,bedrijf:actief(),...(extra||{})}});
    if(error){let m='';try{m=(await error.context.json()).fout;}catch(e){}
      throw new Error(m||(/Failed to fetch|NetworkError|Load failed/i.test(String(error.message))?'Geen verbinding.':'OneDrive is nu niet bereikbaar.'));}
    return data;}
  async function status(){
    const b=actief();if(!b)return null;
    const d=await roep('status');const o={bedrijf:b,gekoppeld:!!d.gekoppeld,account:d.account||'',mappen:d.mappen||{},t:Date.now()};
    ls.set('sisu.onedrive',JSON.stringify(o));return o;}

  /* ---------- wachtrij op dit toestel (IndexedDB 'sisu-onedrive') ---------- */
  let dbp=null;
  const db=()=>dbp||(dbp=new Promise((res,rej)=>{const q=indexedDB.open('sisu-onedrive',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('wacht',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);}));
  const tx=async(m,f)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction('wacht',m),r=f(t.objectStore('wacht'));
    t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error);});};
  const nieuwId=()=>Date.now().toString(36)+'-'+[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join('');
  async function zet(item){ // Blob als ArrayBuffer bewaren (WebKit raakt Blobs in IndexedDB soms kwijt)
    const buf=await item.blob.arrayBuffer();const {blob,...rest}=item;
    await tx('readwrite',s=>s.put({...rest,id:nieuwId(),bin:buf,type:blob.type||'application/octet-stream',gemaakt:Date.now(),pogingen:0}));}

  /* mapnaam per schouw: projectnummer - straat - plaats; vast na de eerste foto (s.odMap) */
  const schoon=s=>String(s||'').replace(/[\\/:*?"<>|#%]+/g,' ').replace(/\s+/g,' ').trim().slice(0,190);
  function naamVan(s){const w=k=>{const v=window.Velden?Velden.waarde(s,k):'';return v&&v!=='nvt'?String(v).trim():'';};
    let straat=w('loc_adres'),plaats=w('loc_plaats');
    if((!straat||!plaats)&&s.adres){const d=String(s.adres).split(',');if(!straat)straat=(d[0]||'').trim();if(!plaats)plaats=(d.slice(1).join(',')||'').trim();}
    return schoon([w('projectnummer'),straat,plaats].filter(Boolean).join(' - '))||'Schouw '+String(s.id).slice(-6);}
  async function mapVan(s){
    if(s.odMap)return s.odMap;
    const n=naamVan(s);const vers=window.Store&&await Store.surveys.get(s.id);
    if(vers&&!vers.odMap){vers.odMap=n;await Store.surveys.put(vers);}
    s.odMap=(vers&&vers.odMap)||n;return s.odMap;}
  const stempel=d=>{const p=x=>String(x).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;};
  const ext=t=>/png/.test(t)?'png':/heic/.test(t)?'heic':/heif/.test(t)?'heif':'jpg';

  /* foto op volle grootte klaarzetten (alleen als het bedrijf een fotomap heeft en de schouw van dit bedrijf is) */
  async function bewaarOrigineel(file,o){
    try{const s=o&&o.survey;if(!file||!s||!aan('fotos')||s.bedrijf!==actief())return false;
      const sx=o.foto&&(o.foto.sectie==='binnen'||o.foto.sectie==='buiten')?o.foto.sectie:'';
      const kant=o.foto&&o.foto.extra?('Extra '+sx).trim():sx?sx[0].toUpperCase()+sx.slice(1):'';
      const map=await mapVan(s); // naam van de foto: zelfde als de map (projectnummer - straat - plaats) + kant/onderdeel + tijd
      const naam=schoon(map+' - '+[o.label||kant||'Foto',stempel(new Date())].filter(Boolean).join(' '))+'.'+ext(file.type||'');
      await zet({bedrijf:s.bedrijf,soort:'fotos',map,naam,blob:file});plan();return true;}
    catch(e){console.warn('OneDrive: foto klaarzetten',e);return false;}}
  /* PDF van het definitieve document klaarzetten */
  async function bewaarDocument(s,blob,naam){
    try{if(!blob||!s||!aan('documenten')||s.bedrijf!==actief())return false;
      await zet({bedrijf:s.bedrijf,soort:'documenten',map:await mapVan(s),naam:(n=>{const e=(n.match(/\.(pdf|docx|xlsx)$/i)||['.pdf'])[0].toLowerCase();return schoon(n.replace(/\.(pdf|docx|xlsx)$/i,''))+e;})(String(naam||'Site survey.pdf')),blob});plan();return true;}
    catch(e){console.warn('OneDrive: document klaarzetten',e);return false;}}

  /* versturen: één voor één, oudste eerst; stopt bij geen verbinding */
  let bezig=null,timer=null;
  function plan(ms=3000){clearTimeout(timer);timer=setTimeout(()=>verwerk().catch(()=>{}),ms);}
  async function aantal(){try{return (await tx('readonly',s=>s.count()))||0;}catch(e){return 0;}}
  async function verwerk(){
    if(bezig)return bezig;
    bezig=(async()=>{
      if(!online()||!actief())return 0;
      const o=info();if(!o||Date.now()-(o.t||0)>5*60000){try{await status();}catch(e){return 0;}}
      const alles=(await tx('readonly',s=>s.getAll()))||[];let n=0;
      for(const it of alles.filter(x=>x.bedrijf===actief()).sort((a,b)=>a.gemaakt-b.gemaakt)){
        if(!aan(it.soort)){await tx('readwrite',s=>s.delete(it.id));continue;} // map niet (meer) gekozen: niet bewaren
        const {error}=await Online.db.functions.invoke('onedrive',{body:new Blob([it.bin],{type:it.type}),headers:{
          'Content-Type':it.type,'x-actie':'upload','x-bedrijf':it.bedrijf,'x-soort':it.soort,'x-map':encodeURIComponent(it.map||''),'x-naam':encodeURIComponent(it.naam)}});
        if(error){let st=0;try{st=error.context&&error.context.status;}catch(e){}
          if(!st||st>=500||st===401)break; // geen verbinding of tijdelijk: later opnieuw
          it.pogingen=(it.pogingen||0)+1;
          if(it.pogingen>=5)await tx('readwrite',s=>s.delete(it.id));else await tx('readwrite',s=>s.put(it));
          if(st===409){try{await status();}catch(e){}}
          continue;}
        await tx('readwrite',s=>s.delete(it.id));n++;}
      return n;})().finally(()=>{bezig=null;});
    return bezig;}

  /* ---------- venster (lijst met keuzes) ---------- */
  function stijl(){if(document.getElementById('odstijl'))return;const st=document.createElement('style');st.id='odstijl';st.textContent=`
.odv{position:fixed;inset:0;z-index:60;background:rgba(10,12,16,.55);display:flex;align-items:flex-end;justify-content:center}
.odv .odb{background:var(--panel,#fff);color:var(--ink,#111);width:min(560px,100%);max-height:86vh;display:flex;flex-direction:column;border-radius:20px 20px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
@media(min-width:700px){.odv{align-items:center}.odv .odb{border-radius:20px}}
.odv h2{font-size:1.25rem;margin:0 0 4px}.odv .odp{color:var(--mute,#555);font-size:.875rem;margin:0 0 10px;overflow-wrap:anywhere}
.odv ul{list-style:none;margin:0 0 12px;padding:0;overflow:auto;flex:1;border:1.5px solid var(--line2,#ccc);border-radius:14px}
.odv li button{display:flex;width:100%;gap:10px;align-items:center;text-align:left;border:0;border-bottom:1px solid var(--line2,#ddd);background:none;color:inherit;font:inherit;padding:13px 14px;min-height:48px;cursor:pointer}
.odv li:last-child button{border-bottom:0}.odv li small{color:var(--mute,#555);margin-left:auto;font-size:.8125rem;white-space:nowrap}
.odv li .leeg{padding:14px;color:var(--mute,#555)}
.odv .odk{display:flex;flex-wrap:wrap;gap:8px}.odv .odk .btn{flex:1 1 auto}.odv .odm{min-height:20px;font-size:.875rem;margin:6px 0 0;color:var(--mute,#555)}`;document.head.appendChild(st);}
  function venster(html){stijl();const v=document.createElement('div');v.className='odv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');
    v.innerHTML=`<div class="odb">${html}</div>`;document.body.appendChild(v);return v;}
  const MAP='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 7h6l2 2h10v10H3z"/></svg>';
  const PDF='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>';

  /* ---------- PAF kiezen uit de PAF-map (anders/ook: uit Bestanden) ---------- */
  function kiesPaf(){
    return new Promise(res=>{
      const v=venster(`<h2>PAF kiezen</h2><p class="odp">Uit de PAF-map in OneDrive${info()&&info().mappen.paf&&info().mappen.paf.pad?': '+esc(info().mappen.paf.pad):''}</p>
        <ul id="odl"><li><div class="leeg">Laden…</div></li></ul><div class="odk"><button class="btn" id="odbest">Uit Bestanden kiezen</button><button class="btn" id="odweg">Annuleren</button></div><p class="odm" id="odm" role="status"></p>`);
      const klaar=f=>{v.remove();res(f);};
      v.querySelector('#odweg').onclick=()=>klaar(null);
      v.querySelector('#odbest').onclick=()=>{v.remove();res(window.Paf?Paf.kies():null);};
      v.addEventListener('click',e=>{if(e.target===v)klaar(null);});
      roep('pafLijst').then(d=>{const l=v.querySelector('#odl'),it=(d&&d.items)||[];
        if(!it.length){l.innerHTML='<li><div class="leeg">Geen pdf\'s in deze map.</div></li>';return;}
        const dat=x=>x?new Date(x).toLocaleDateString('nl-NL',{day:'numeric',month:'short'}):'';
        l.innerHTML=it.map((x,i)=>`<li><button data-i="${i}">${PDF}<span>${esc(x.naam)}</span><small>${esc(dat(x.datum))}</small></button></li>`).join('');
        l.querySelectorAll('button').forEach(b=>b.onclick=async()=>{const x=it[+b.dataset.i];v.querySelector('#odm').textContent='Ophalen…';
          l.querySelectorAll('button').forEach(k=>k.disabled=true);
          try{const {data,error}=await Online.db.functions.invoke('onedrive',{body:{actie:'pafHaal',bedrijf:actief(),itemId:x.itemId}});
            if(error)throw error;const blob=data instanceof Blob?data:new Blob([data]);
            klaar(new File([blob],x.naam,{type:'application/pdf'}));}
          catch(e){v.querySelector('#odm').textContent='Ophalen lukte niet. Probeer het opnieuw of kies uit Bestanden.';l.querySelectorAll('button').forEach(k=>k.disabled=false);}});})
      .catch(e=>{v.querySelector('#odl').innerHTML=`<li><div class="leeg">${esc(e.message)}</div></li>`;});
    });}

  /* ---------- map kiezen (beheerder) ---------- */
  function kiesMap(titel){
    return new Promise(res=>{
      const v=venster(`<h2>${esc(titel)}</h2><p class="odp" id="odpad"></p><ul id="odl"></ul>
        <div class="odk"><button class="btn pri" id="odkies" disabled>Deze map kiezen</button><button class="btn" id="odnieuw" disabled>Nieuwe map</button></div>
        <div class="odk" style="margin-top:8px"><button class="btn" id="odterug">Terug</button><button class="btn" id="odweg">Annuleren</button></div><p class="odm" id="odm" role="status"></p>`);
      const pad=[];const $=s=>v.querySelector(s);
      const klaar=x=>{v.remove();res(x);};
      async function laad(){const top=pad[pad.length-1];
        $('#odpad').textContent=pad.length?pad.map(x=>x.naam).join(' / '):'Kies waar je begint';
        $('#odkies').disabled=$('#odnieuw').disabled=!pad.length;$('#odterug').disabled=!pad.length;
        $('#odl').innerHTML='<li><div class="leeg">Laden…</div></li>';$('#odm').textContent='';
        try{const d=await roep('mappen',top?{driveId:top.driveId,itemId:top.itemId}:{});const it=(d&&d.items)||[];
          $('#odl').innerHTML=it.length?it.map((x,i)=>`<li><button data-i="${i}">${MAP}<span>${esc(x.naam)}</span>${x.soort==='sharepoint'?'<small>SharePoint</small>':x.soort==='gedeeld'?'<small>gedeeld</small>':''}</button></li>`).join(''):'<li><div class="leeg">Geen submappen.</div></li>';
          $('#odl').querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=it[+b.dataset.i];pad.push({naam:x.naam,driveId:x.driveId,itemId:x.itemId});laad();});}
        catch(e){$('#odl').innerHTML=`<li><div class="leeg">${esc(e.message)}</div></li>`;}}
      $('#odweg').onclick=()=>klaar(null);
      $('#odterug').onclick=()=>{pad.pop();laad();};
      $('#odkies').onclick=()=>{const t=pad[pad.length-1];klaar({driveId:t.driveId,itemId:t.itemId,pad:pad.map(x=>x.naam).join(' / ')});};
      $('#odnieuw').onclick=async()=>{const n=(prompt('Naam van de nieuwe map')||'').trim();if(!n)return;const t=pad[pad.length-1];
        try{const x=await roep('maakMap',{driveId:t.driveId,itemId:t.itemId,naam:n});pad.push({naam:x.naam,driveId:x.driveId,itemId:x.itemId});laad();}
        catch(e){$('#odm').textContent=e.message;}};
      laad();
    });}

  /* ---------- beheerblok in Account en beheer ---------- */
  const SOORT={schouwen:["Documenten en foto's","Per schouw een map met de PDF en het Word-bestand, en een submap Foto's met alle foto's op volle grootte (zonder pijlen)"],paf:["PAF's",'Hieruit kies je een PAF bij een nieuwe schouw']};
  const UITSLAG={ok:['OneDrive is gekoppeld. Kies nu de twee mappen.',1],geweigerd:['Koppelen afgebroken: er is geen toestemming gegeven.',0],verlopen:['Koppelen duurde te lang. Probeer het opnieuw.',0],fout:['Koppelen is niet gelukt. Probeer het opnieuw.',0]};
  async function beheer(el){
    if(!el)return;
    const q=new URLSearchParams(location.search).get('onedrive');
    if(q)history.replaceState(null,'',location.pathname);
    const melding=(t,ok)=>{const m=el.querySelector('#odmeld');if(m){m.textContent=t||'';m.className='melding '+(ok?'ok':'fout');m.hidden=!t;}};
    el.innerHTML='<h2>OneDrive of SharePoint</h2><p>Laden…</p>';
    let st;try{st=await status();}catch(e){el.innerHTML=`<h2>OneDrive of SharePoint</h2><p class="melding fout">${esc(e.message)}</p>`;return;}
    if(!st.gekoppeld){
      el.innerHTML=`<h2>OneDrive of SharePoint</h2><p>Koppel een Microsoft-account (persoonlijk of zakelijk). Daarna kies je waar de documenten en foto's (volle grootte) komen en waar de PAF's staan. Dit geldt voor het hele bedrijf.</p>
        <div class="rij"><button class="btn pri" id="odkop">Koppel OneDrive of SharePoint</button></div><p class="melding" id="odmeld" hidden></p>`;
    }else{
      el.innerHTML=`<h2>OneDrive of SharePoint</h2><p>Gekoppeld met <b style="color:var(--ink)">${esc(st.account||'Microsoft-account')}</b>.</p>
        <ul class="lijst">${Object.entries(SOORT).map(([k,[n,uitleg]])=>{const m=k==='schouwen'?(st.mappen.schouwen||st.mappen.fotos||st.mappen.documenten):st.mappen[k];
          return `<li><span class="w"><b style="color:var(--ink)">${esc(n)}</b><br><small>${m?esc(m.pad||'(gekozen)'):'Nog geen map gekozen'}</small><br><small>${esc(uitleg)}</small></span><button class="btn klein" data-od="${k}">${m?'Wijzig':'Kies map'}</button></li>`;}).join('')}</ul>
        <div class="rij"><button class="btn klein" id="odkop">Opnieuw koppelen</button><button class="btn klein" id="odont">Ontkoppelen</button></div><p class="melding" id="odmeld" hidden></p>`;
    }
    if(q&&UITSLAG[q])melding(UITSLAG[q][0],UITSLAG[q][1]);
    el.querySelector('#odkop').onclick=async e=>{e.target.disabled=true;try{const d=await roep('start');location.href=d.url;}catch(x){melding(x.message);e.target.disabled=false;}};
    if(el.querySelector('#odont'))el.querySelector('#odont').onclick=async e=>{
      if(!confirm('OneDrive ontkoppelen? Foto\'s en documenten gaan dan niet meer naar OneDrive.'))return;
      try{await roep('ontkoppel');await beheer(el);}catch(x){melding(x.message);}};
    el.querySelectorAll('[data-od]').forEach(b=>b.onclick=async()=>{const k=b.dataset.od;
      const m=await kiesMap('Map voor '+SOORT[k][0].toLowerCase());if(!m)return;
      try{await roep('kies',{soort:k,...m});await beheer(el);melding('Map voor '+SOORT[k][0].toLowerCase()+' opgeslagen.',1);}catch(x){melding(x.message);}});
  }

  window.OneDrive={info,aan,status,bewaarOrigineel,bewaarDocument,verwerk,aantal,kiesPaf,beheer};
})();
