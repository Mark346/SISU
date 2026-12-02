/* Opnamebon straatwerk: stukjes straatwerk per grond (privé / gemeente) en soort, voor opdrachtgever BAM of Circet.
   Opslag in de schouw: s.opdrachtgever ('BAM'|'Circet'), s.opname [{grond,soort,m,t}], s.opnameOpm (tekst, alleen op de BAM-bon).
   Uitvoer: de originele Excel-bon van de opdrachtgever (shared/opnamebon/*.xlsx) met de totalen per grond en soort ingevuld.
   Opnamebon.open(s,{onClose})  : invoerscherm met snelknoppen (uitvoering)
   Opnamebon.tabel(s)/bind(el,s,klaar) : tabel zoals de bon (afronding)
   Opnamebon.xlsx(s) -> Blob, Opnamebon.fileName(s) */
(function(){
  const BASE=(document.currentScript&&document.currentScript.src)||location.href;
  const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const SOORT={tegels:'Tegels',klinkers:'Klinkers',sierwerk:'Sierwerk',tuin:'Tuin',berm:'Berm / gras',asfalt:'Asfalt',persing:'Persing',bomen:'Handmatig graven bij bomen',boring:'Boring',boogzinker:'Boogzinker'};
  /* kolommen B t/m J in de volgorde van de bon; rij = de regel waar het totaal per grond komt */
  const OG={
    BAM:{kol:['tegels','klinkers','sierwerk','tuin','berm','asfalt','persing','boring','boogzinker'],bestand:'bam.xlsx',rij:{prive:7,gemeente:15},project:'D3',rijTotaal:'K',opm:{kol:'B',van:30,tot:39}},
    Circet:{kol:['tegels','klinkers','sierwerk','tuin','berm','asfalt','bomen','boring','boogzinker'],bestand:'circet.xlsx',rij:{prive:5,gemeente:6},project:'B3',rijTotaal:'K'}};
  const GROND=[['gemeente','Gemeente grond'],['prive','Privé grond']];
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const r1=v=>Math.round((+v||0)*10)/10;
  const nl=v=>r1(v).toLocaleString('nl-NL',{maximumFractionDigits:1});
  const og=s=>OG[s&&s.opdrachtgever]?s.opdrachtgever:'';
  function totalen(s){const t={prive:{},gemeente:{}};for(const x of (s&&s.opname)||[])if(t[x.grond]&&SOORT[x.soort])t[x.grond][x.soort]=r1((t[x.grond][x.soort]||0)+(+x.m||0));return t;}
  const som=o=>r1(Object.values(o).reduce((a,b)=>a+b,0));
  function zetTotaal(s,grond,soort,m){s.opname=(s.opname||[]).filter(x=>!(x.grond===grond&&x.soort===soort));m=r1(m);if(m>0)s.opname.push({grond,soort,m,t:Date.now()});}
  /* korte samenvatting voor het vak op het schouwscherm */
  function samenvatting(s){if(!og(s))return 'Kies de opdrachtgever';const t=totalen(s),n=Object.keys(t.prive).length+Object.keys(t.gemeente).length,m=som(t.prive)+som(t.gemeente);
    return og(s)+' · '+(n?`${n} ${n===1?'regel':'regels'} · ${nl(m)} m`:'nog niets opgenomen');}

  /* ---------- zip lezen (opgeslagen of deflate) en schrijven (opgeslagen) ---------- */
  async function unzip(buf){const v=new DataView(buf),u=new Uint8Array(buf),uit=[];let p=0;const dec=new TextDecoder();
    while(p+30<=u.length&&v.getUint32(p,true)===0x04034b50){const fl=v.getUint16(p+6,true),meth=v.getUint16(p+8,true);let cs=v.getUint32(p+18,true);
      const nl_=v.getUint16(p+26,true),xl=v.getUint16(p+28,true),naam=dec.decode(u.subarray(p+30,p+30+nl_)),st=p+30+nl_+xl;
      if(fl&8)throw new Error('Sjabloon niet leesbaar');
      let d=u.slice(st,st+cs);
      if(meth===8){const ds=new DecompressionStream('deflate-raw');d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(ds)).arrayBuffer());}
      else if(meth!==0)throw new Error('Sjabloon niet leesbaar');
      uit.push({naam,data:d});p=st+cs;}
    return uit;}
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
  function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
    for(const f of files){const nm=enc.encode(f.naam),d=f.data,crc=crc32(d);
      const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
      parts.push(new Uint8Array(h.buffer),nm,d);
      const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
      cd.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length;}
    const cdLen=cd.reduce((n,b)=>n+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdLen,true);e.setUint32(16,off,true);
    return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:MIME});}

  /* ---------- de bon invullen ---------- */
  const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const kolNr=ref=>ref.replace(/\d+/g,'').split('').reduce((a,c)=>a*26+c.charCodeAt(0)-64,0);
  function cel(doc,ref){const rn=+ref.replace(/\D/g,''),sd=doc.getElementsByTagNameNS(NS,'sheetData')[0];
    let row=[...sd.getElementsByTagNameNS(NS,'row')].find(r=>+r.getAttribute('r')===rn);
    if(!row){row=doc.createElementNS(NS,'row');row.setAttribute('r',rn);const na=[...sd.getElementsByTagNameNS(NS,'row')].find(r=>+r.getAttribute('r')>rn);sd.insertBefore(row,na||null);}
    let c=[...row.getElementsByTagNameNS(NS,'c')].find(x=>x.getAttribute('r')===ref);
    if(!c){c=doc.createElementNS(NS,'c');c.setAttribute('r',ref);const na=[...row.getElementsByTagNameNS(NS,'c')].find(x=>kolNr(x.getAttribute('r'))>kolNr(ref));row.insertBefore(c,na||null);}
    while(c.firstChild)c.removeChild(c.firstChild);c.removeAttribute('t');return c;}
  function getal(doc,ref,v){const c=cel(doc,ref),x=doc.createElementNS(NS,'v');x.textContent=String(r1(v));c.appendChild(x);}
  function tekst(doc,ref,t){const c=cel(doc,ref);c.setAttribute('t','inlineStr');const is=doc.createElementNS(NS,'is'),x=doc.createElementNS(NS,'t');x.setAttribute('xml:space','preserve');x.textContent=String(t);is.appendChild(x);c.appendChild(is);}
  async function xlsx(s){const o=og(s);if(!o)throw new Error('Geen opdrachtgever gekozen');const def=OG[o];
    const r=await fetch(new URL('opnamebon/'+def.bestand,BASE).href);if(!r.ok)throw new Error('Sjabloon niet gevonden');
    const files=await unzip(await r.arrayBuffer()),dec=new TextDecoder(),enc=new TextEncoder();
    const blad=files.find(f=>/^xl\/worksheets\/sheet1\.xml$/.test(f.naam)),wb=files.find(f=>f.naam==='xl/workbook.xml');
    const doc=new DOMParser().parseFromString(dec.decode(blad.data),'application/xml');
    const t=totalen(s),pn=window.Velden?Velden.waarde(s,'projectnummer'):'';
    if(pn)tekst(doc,def.project,pn);
    for(const [g] of GROND){def.kol.forEach((k,i)=>{if(t[g][k])getal(doc,'BCDEFGHIJ'[i]+def.rij[g],t[g][k]);});
      if(def.rijTotaal&&som(t[g]))getal(doc,def.rijTotaal+def.rij[g],som(t[g]));}
    if(def.opm){const L=String(s.opnameOpm||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,def.opm.tot-def.opm.van+1);L.forEach((x,i)=>tekst(doc,def.opm.kol+(def.opm.van+i),x));}
    // formules opnieuw laten rekenen: oude uitkomsten weg
    for(const f of [...doc.getElementsByTagNameNS(NS,'f')]){const c=f.parentNode;[...c.getElementsByTagNameNS(NS,'v')].forEach(v=>c.removeChild(v));}
    const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(doc).replace(/^\s*<\?xml[^>]*\?>\s*/,''); // één declaratie, anders weigert Excel het bestand
    blad.data=enc.encode(xml);
    let w=dec.decode(wb.data);w=/<calcPr\b/.test(w)?w.replace(/<calcPr\b/,'<calcPr fullCalcOnLoad="1"'):w.replace('</workbook>','<calcPr fullCalcOnLoad="1"/></workbook>');wb.data=enc.encode(w);
    return zip(files);}
  const fileName=s=>(window.PdfDoc?PdfDoc.fileName(s):'Site survey.pdf').replace(/\.pdf$/i,'')+' - Opnamebon '+(og(s)||'')+'.xlsx';

  /* ---------- stijl ---------- */
  let cssKlaar=false;
  function css(){if(cssKlaar)return;cssKlaar=true;const st=document.createElement('style');st.textContent=`
.obs{position:fixed;inset:0;z-index:60;background:var(--bg,#fff);color:var(--ink,#111);overflow:auto;-webkit-overflow-scrolling:touch}
.obs .obh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 14px 8px;background:var(--bg,#fff);border-bottom:1px solid var(--line,#ddd)}
.obs .obh h2{flex:1;margin:0;font-size:1.25rem}
.obs .obb{max-width:640px;margin:0 auto;padding:14px 14px calc(110px + env(safe-area-inset-bottom))}
.obs h3{margin:18px 0 8px;font-size:.8125rem;text-transform:uppercase;letter-spacing:.05em;color:var(--mute,#666)}
.obseg{display:flex;gap:6px}.obseg button{flex:1;min-height:48px;border-radius:12px;border:1.5px solid var(--line2,#999);background:var(--card,#fff);color:var(--ink,#111);font:inherit;font-weight:800;font-size:1rem;cursor:pointer}
.obseg button.on{background:var(--ink,#111);border-color:var(--ink,#111);color:var(--bg,#fff)}
.obsrt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.obsrt button{min-height:56px;border-radius:12px;border:1.5px solid var(--line2,#999);background:var(--card,#fff);color:var(--ink,#111);font:inherit;font-weight:700;font-size:.875rem;line-height:1.15;padding:4px;cursor:pointer}
.obsrt button.on{background:var(--ink,#111);border-color:var(--ink,#111);color:var(--bg,#fff)}
.obm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.obm button{min-height:56px;border-radius:28px;border:0;background:var(--ink,#111);color:var(--bg,#fff);font:inherit;font-weight:900;font-size:1.125rem;cursor:pointer}
.obm button:disabled{opacity:.35}
.oban{display:flex;gap:6px;margin-top:6px}.oban input{flex:1;min-width:0;min-height:48px;border-radius:12px;border:1.5px solid var(--line2,#999);padding:0 12px;font-size:1rem;background:var(--card,#fff);color:var(--ink,#111)}
.oban button{min-height:48px;padding:0 16px;border-radius:24px;border:1.5px solid var(--line2,#999);background:var(--card,#fff);color:var(--ink,#111);font:inherit;font-weight:800;cursor:pointer}
.oblast{min-height:24px;margin:10px 2px 0;font-weight:700;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.oblast button{border:0;background:none;color:inherit;text-decoration:underline;font:inherit;font-weight:600;cursor:pointer;padding:4px}
.obtot{border:1.5px solid var(--line2,#999);border-radius:12px;overflow:hidden;margin-bottom:10px}
.obtot b.k{display:block;padding:8px 12px;font-size:.875rem;color:#1a1400}.obtot b.k.ge{background:#9acd32}.obtot b.k.pr{background:#ffeb3b}
.obtot div{display:flex;align-items:center;gap:8px;padding:6px 12px;border-top:1px solid var(--line,#ddd)}.obtot div span{flex:1}
.obtot div button{width:32px;height:32px;border-radius:16px;border:1px solid var(--line2,#999);background:var(--card,#fff);color:var(--ink,#111);cursor:pointer}
.obtot p{margin:0;padding:8px 12px;color:var(--mute,#666)}
.obs textarea{display:block;width:100%;box-sizing:border-box;min-height:90px;border-radius:12px;border:1.5px solid var(--line2,#999);padding:8px 12px;font:inherit;background:var(--card,#fff);color:var(--ink,#111)}
.obs .oberr{color:#c2410c;font-weight:800;margin:6px 2px 0}
.obvoet{position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:var(--bg,#fff);border-top:1px solid var(--line,#ddd)}
.obvoet button{display:block;width:100%;max-width:640px;margin:0 auto;min-height:56px;border-radius:28px;border:0;background:var(--ink,#111);color:var(--bg,#fff);font:inherit;font-size:1.125rem;font-weight:800;cursor:pointer}
/* tabel zoals de bon (afronding) */
.obt{overflow-x:auto;-webkit-overflow-scrolling:touch}
.obt table{border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;min-width:720px;width:100%}
.obt td,.obt th{border:1px solid #000;padding:2px 4px;text-align:center;font-weight:400}
.obt .gk td{font-weight:700}.obt .gk.pr td{background:#ffff00;color:#c00000}.obt .gk.ge td{background:#92d050}
.obt th{background:#fff;font-size:11px}.obt td.l{text-align:left;width:92px}
.obt input{width:100%;box-sizing:border-box;min-height:30px;border:0;background:#fffbe6;text-align:center;font:inherit;font-size:13px;color:#111}
.obt input:focus{outline:2px solid #FF7A1A}
.obt .st td{font-weight:700}.obt .st.pr td{background:#ffff00}.obt .st.ge td{background:#92d050}.obt .tg td{font-weight:800}.obt .tg td:last-child{background:#ffc000}
.obkop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.obkop .pn{margin-left:auto;font-size:13px}
.obkop button{min-height:36px;padding:0 14px;border-radius:18px;border:1.5px solid #999;background:#fff;color:#111;font:inherit;font-weight:800;cursor:pointer}
.obkop button.on{background:#111;border-color:#111;color:#fff}
.obopm{margin-top:10px}.obopm label{display:block;font-size:13px;margin-bottom:4px}
.obopm textarea{display:block;width:100%;box-sizing:border-box;min-height:80px;border:1px solid #999;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px;color:#111;background:#fff}
.obmist{background:#fff3e8;color:#c2410c;font-weight:800;padding:8px;border-radius:6px;margin-bottom:8px}`;
    document.head.appendChild(st);}

  /* ---------- invoerscherm (uitvoering): snelknoppen ---------- */
  let laatsteGrond='gemeente';
  function open(s,o={}){css();let grond=laatsteGrond,soort=null,laatste=null;
    const d=document.createElement('div');d.className='obs';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Opnamebon');document.body.appendChild(d);
    const bewaar=async()=>{await Store.surveys.put(s);};
    const teken=()=>{const o_=og(s),def=OG[o_],t=totalen(s);
      d.innerHTML=`<div class="obh"><h2>Opnamebon</h2></div><div class="obb">
        <h3 id="obOg">Opdrachtgever</h3><div class="obseg" role="group" aria-labelledby="obOg">${Object.keys(OG).map(k=>`<button data-og="${k}" aria-pressed="${o_===k}" class="${o_===k?'on':''}">${k}</button>`).join('')}</div>
        ${o_?`<h3 id="obGr">Grond</h3><div class="obseg" role="group" aria-labelledby="obGr">${GROND.map(([g,l])=>`<button data-gr="${g}" aria-pressed="${grond===g}" class="${grond===g?'on':''}">${l.replace(' grond','')}</button>`).join('')}</div>
        <h3 id="obSo">Soort</h3><div class="obsrt" role="group" aria-labelledby="obSo">${def.kol.map(k=>`<button data-so="${k}" aria-pressed="${soort===k}" class="${soort===k?'on':''}">${esc(SOORT[k])}</button>`).join('')}</div>
        <h3>Meters erbij</h3><div class="obm">${[1,2,5,10].map(m=>`<button data-m="${m}" ${soort?'':'disabled'} aria-label="${m} meter erbij">+${m}</button>`).join('')}</div>
        <div class="oban"><input id="obAnd" inputmode="decimal" placeholder="Ander aantal meters" aria-label="Ander aantal meters"><button id="obAndB" ${soort?'':'disabled'}>Erbij</button></div>
        <div class="oblast" aria-live="polite">${laatste?`<span>${esc(laatste.tekst)}</span><button id="obUndo">Ongedaan maken</button>`:soort?'':'<span>Kies eerst een soort.</span>'}</div>
        <h3>Totaal</h3>${GROND.map(([g,l])=>`<div class="obtot"><b class="k ${g==='prive'?'pr':'ge'}">${l} · ${nl(som(t[g]))} m</b>${def.kol.filter(k=>t[g][k]).map(k=>`<div><span>${esc(SOORT[k])}</span><b>${nl(t[g][k])} m</b><button data-wis="${g}|${k}" aria-label="${esc(SOORT[k])} op ${esc(l)} wissen">✕</button></div>`).join('')||'<p>Nog niets.</p>'}</div>`).join('')}
        ${def.opm?`<h3><label for="obOpm">Opmerkingen</label></h3><textarea id="obOpm" placeholder="Eén opmerking per regel (max. 10)">${esc(s.opnameOpm||'')}</textarea>`:''}`
        :'<p class="oberr">Kies eerst de opdrachtgever: daarmee kies je welke bon er gemaakt wordt.</p>'}
        </div><div class="obvoet"><button id="obKlaar">Klaar</button></div>`;
      d.querySelectorAll('[data-og]').forEach(b=>b.onclick=async()=>{s.opdrachtgever=b.dataset.og;const kol=OG[s.opdrachtgever].kol;s.opname=(s.opname||[]).filter(x=>kol.includes(x.soort));if(soort&&!kol.includes(soort))soort=null;await bewaar();teken();});
      d.querySelectorAll('[data-gr]').forEach(b=>b.onclick=()=>{grond=laatsteGrond=b.dataset.gr;teken();});
      d.querySelectorAll('[data-so]').forEach(b=>b.onclick=()=>{soort=b.dataset.so;teken();});
      const erbij=async m=>{m=r1(m);if(!soort||!(m>0))return;const x={grond,soort,m,t:Date.now()};s.opname=(s.opname||[]).concat([x]);await bewaar();
        laatste={x,tekst:`${GROND.find(g=>g[0]===grond)[1].replace(' grond','')} · ${SOORT[soort]} +${nl(m)} m`};teken();};
      d.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>erbij(+b.dataset.m));
      if(d.querySelector('#obAndB')){const go=()=>{const v=parseFloat(String(d.querySelector('#obAnd').value).replace(',','.'));if(v>0)erbij(v);};d.querySelector('#obAndB').onclick=go;d.querySelector('#obAnd').onkeydown=e=>{if(e.key==='Enter')go();};}
      if(d.querySelector('#obUndo'))d.querySelector('#obUndo').onclick=async()=>{const x=laatste&&laatste.x;s.opname=(s.opname||[]).filter(y=>y!==x&&!(y.t===x.t&&y.soort===x.soort&&y.grond===x.grond));laatste=null;await bewaar();teken();};
      d.querySelectorAll('[data-wis]').forEach(b=>b.onclick=async()=>{const [g,k]=b.dataset.wis.split('|');if(!confirm(`${SOORT[k]} op ${g==='prive'?'privé':'gemeente'} grond wissen?`))return;zetTotaal(s,g,k,0);laatste=null;await bewaar();teken();});
      if(d.querySelector('#obOpm'))d.querySelector('#obOpm').onchange=async e=>{s.opnameOpm=e.target.value;await bewaar();};
      d.querySelector('#obKlaar').onclick=async()=>{const t_=d.querySelector('#obOpm');if(t_){s.opnameOpm=t_.value;await bewaar();}d.remove();if(o.onClose)o.onClose();};};
    teken();const f=d.querySelector('button');if(f)f.focus();}

  /* ---------- tabel zoals de bon (afronding): totalen per grond en soort, aan te passen ---------- */
  function tabel(s){css();const o_=og(s),def=OG[o_],t=totalen(s),pn=window.Velden?Velden.waarde(s,'projectnummer'):'';
    const kop=`<div class="obkop"><span>Opdrachtgever:</span>${Object.keys(OG).map(k=>`<button data-obog="${k}" aria-pressed="${o_===k}" class="${o_===k?'on':''}">${k}</button>`).join('')}<span class="pn">Projectnummer: <b>${esc(pn||'–')}</b></span></div>`;
    if(!def)return kop+'<p class="obmist">Kies de opdrachtgever (BAM of Circet). Dat is verplicht: daarmee wordt de juiste opnamebon gemaakt.</p>';
    const tot={};def.kol.forEach(k=>tot[k]=r1((t.prive[k]||0)+(t.gemeente[k]||0)));
    const blok=(g,l,cls)=>`<tr class="gk ${cls}"><td colspan="${def.kol.length+2}">${l}</td></tr>
      <tr><th class="l">Omschrijving</th>${def.kol.map(k=>`<th>${esc(SOORT[k])}</th>`).join('')}<th>Totaal</th></tr>
      <tr><td class="l">mtr</td>${def.kol.map(k=>`<td><input data-obv="${g}|${k}" inputmode="decimal" value="${t[g][k]?nl(t[g][k]):''}" aria-label="${esc(l)}, ${esc(SOORT[k])}, meters"></td>`).join('')}<td><b>${nl(som(t[g]))}</b></td></tr>
      <tr class="st ${cls}"><td class="l">Subtotaal</td>${def.kol.map(k=>`<td>${nl(t[g][k]||0)}</td>`).join('')}<td>${nl(som(t[g]))}</td></tr>`;
    return kop+`<div class="obt"><table>${GROND.slice().reverse().map(([g,l])=>blok(g,l,g==='prive'?'pr':'ge')).join('')}
      <tr class="tg"><td class="l">Totaal generaal</td>${def.kol.map(k=>`<td>${nl(tot[k])}</td>`).join('')}<td>${nl(Object.values(tot).reduce((a,b)=>a+b,0))}</td></tr></table></div>
      ${def.opm?`<div class="obopm"><label for="obOpmA">Opmerkingen (één per regel, max. 10)</label><textarea id="obOpmA" data-obopm="1">${esc(s.opnameOpm||'')}</textarea></div>`:''}`;}
  function bind(el,s,klaar){
    el.querySelectorAll('[data-obog]').forEach(b=>b.onclick=async()=>{s.opdrachtgever=b.dataset.obog;const kol=OG[s.opdrachtgever].kol;s.opname=(s.opname||[]).filter(x=>kol.includes(x.soort));await Store.surveys.put(s);klaar();});
    el.querySelectorAll('[data-obv]').forEach(i=>i.onchange=async()=>{const [g,k]=i.dataset.obv.split('|'),v=parseFloat(String(i.value).replace(',','.'));zetTotaal(s,g,k,isFinite(v)?v:0);await Store.surveys.put(s);klaar();});
    el.querySelectorAll('[data-obopm]').forEach(t=>t.onchange=async()=>{s.opnameOpm=t.value;await Store.surveys.put(s);});}

  window.Opnamebon={OG,SOORT,totalen,zetTotaal,samenvatting,og,open,tabel,bind,xlsx,fileName,MIME};
})();
