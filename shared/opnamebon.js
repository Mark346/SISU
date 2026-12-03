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
  /* totalen per grond en soort: alle regels opgeteld (eraf = negatief), alleen totalen boven 0 */
  function totalen(s){const t={prive:{},gemeente:{}};for(const x of (s&&s.opname)||[])if(t[x.grond]&&SOORT[x.soort])t[x.grond][x.soort]=(t[x.grond][x.soort]||0)+(+x.m||0);
    for(const g in t)for(const k in t[g]){t[g][k]=r1(t[g][k]);if(!(t[g][k]>0))delete t[g][k];}return t;}
  const som=o=>r1(Object.values(o).reduce((a,b)=>a+b,0));
  /* nieuw totaal zetten: één regel met het verschil (bron 'pc'); niets wissen */
  function zetTotaal(s,grond,soort,m){const nu=Math.max(0,r1(((s.opname)||[]).filter(x=>x.grond===grond&&x.soort===soort).reduce((a,x)=>a+(+x.m||0),0))),d=r1(r1(m)-nu);
    if(d)s.opname=(s.opname||[]).concat([{grond,soort,m:d,t:Date.now(),bron:'pc'}]);}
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
/* invoerscherm (uitvoering): draaiwiel; het scherm staat vast */
html.oblock{overflow:hidden}
.obs{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;overflow:hidden;touch-action:none;overscroll-behavior:none;background:var(--bg);color:var(--ink);font-family:var(--font);
  --obpos:var(--info);--obneg:#C2410C}
html[data-thema="donker"] .obs{--obneg:#FB923C}
.obs button{font-family:inherit}
.obs button:focus-visible,.obc button:focus-visible,.obw:focus-visible{outline:3px solid var(--info);outline-offset:2px}
.obh{flex:none;display:flex;align-items:center;gap:8px;height:46px;box-sizing:content-box;padding:env(safe-area-inset-top) 8px 0;border-bottom:1px solid var(--line)}
.obh .obu{flex:none;min-width:88px;min-height:44px;border:0;background:none;color:var(--info);font-size:16px;font-weight:700;text-align:left;padding:0 8px;cursor:pointer}
.obh .obu:disabled{color:var(--mute);opacity:.5;cursor:default}
.obh .obt1{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;font-size:17px;font-weight:800;min-width:0}
.obh .obog{font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;background:var(--acc);color:var(--on-acc)}
.obh .obslot{flex:none;width:88px;display:flex;justify-content:flex-end;padding-right:8px;color:var(--mute)}
.obtabs{flex:none;display:flex;gap:6px;padding:8px 10px 0}
.obtab{min-height:48px;border:2px solid var(--line2);border-radius:14px;background:var(--card);color:var(--ink);font-size:17px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 8px;cursor:pointer;white-space:nowrap}
.obtab.ge{flex:1.6}.obtab.pr{flex:1;font-size:16px}
.obtab .m{font-weight:600}
.obtab.on{border-radius:14px 14px 0 0;border-bottom:0;position:relative;z-index:1;margin-bottom:-2px}
.obtab.on.ge{background:#E6F2D6;border-color:#5E9E1E}.obtab.on.pr{background:#FFF3C7;border-color:#B58A00}
.obdot{width:10px;height:10px;border-radius:50%;flex:none}.obdot.ge{background:#5E9E1E}.obdot.pr{background:#E0B000}
.obvak{flex:1;min-height:0;display:flex;flex-direction:column;margin:0 10px;padding:10px;border:2px solid;border-radius:0 0 14px 14px;color:#111}
.obvak.ge{background:#E6F2D6;border-color:#5E9E1E;--vak:#E6F2D6}.obvak.pr{background:#FFF3C7;border-color:#B58A00;--vak:#FFF3C7}
.obvak.ge.l{border-radius:0 14px 14px 14px}.obvak.pr.r{border-radius:14px 0 14px 14px}
html[data-thema="donker"] .obtab.on.ge,html[data-thema="donker"] .obvak.ge{background:#1F2A17;border-color:#6FB52A;--vak:#1F2A17}
html[data-thema="donker"] .obtab.on.pr,html[data-thema="donker"] .obvak.pr{background:#2E2812;border-color:#E0B000;--vak:#2E2812}
html[data-thema="donker"] .obvak{color:var(--ink)}
.obsrt{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.obsrt button{position:relative;height:clamp(66px,10dvh,80px);min-height:44px;border-radius:14px;border:2px solid var(--line2);background:var(--card);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px;cursor:pointer;min-width:0}
.obsrt .n{font-size:min(17px,4.4vw,calc((100vw - 72px) / 3 / 6.1));letter-spacing:-.01em;font-weight:700;line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.obsrt .t{font-size:20px;font-weight:800;line-height:1.1}.obsrt .t.leeg{color:var(--line)}
.obsrt button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}.obsrt button.on .t.leeg{color:var(--on-acc);opacity:.4}
.obsrt button.lw{border-color:var(--info)}.obsrt button.lw.on{box-shadow:0 0 0 3px var(--info)}
.obsrt .bd{position:absolute;top:-8px;right:-6px;min-width:26px;padding:2px 6px;border-radius:99px;background:var(--info);color:#fff;font-size:12px;font-weight:800;line-height:1.3}
.obkop{flex:none;display:flex;align-items:baseline;gap:10px;margin:12px 2px 4px}
.obkop b{flex:1;font-size:22px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.obkop span{font-size:17px;font-weight:700;white-space:nowrap}
.obwiel{position:relative;flex:1 1 auto;min-height:156px;max-height:300px;border-radius:14px;overflow:hidden}
.obband{position:absolute;left:0;right:0;top:50%;height:52px;margin-top:-26px;background:var(--card);border-radius:12px;pointer-events:none}
.obband i{position:absolute;left:calc(50% + 46px);top:0;line-height:52px;font-style:normal;font-size:18px;font-weight:800;color:var(--mute)}
.obw{position:absolute;inset:0;overflow-y:scroll;scroll-snap-type:y mandatory;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.obw::-webkit-scrollbar{display:none}
.obw div{height:52px;line-height:52px;text-align:center;scroll-snap-align:center;font-size:20px;font-weight:700;opacity:.2;font-variant-numeric:tabular-nums}
.obw div.p{color:var(--obpos)}.obw div.g{color:var(--obneg)}
.obw div.c0{font-size:36px;font-weight:800;opacity:1}.obw div.c1{font-size:26px;opacity:.6}.obw div.c2{font-size:22px;opacity:.35}
.obfade{position:absolute;left:0;right:0;height:36px;pointer-events:none;z-index:2}
.obfade.b{top:0;background:linear-gradient(var(--vak),transparent)}.obfade.o{bottom:0;background:linear-gradient(transparent,var(--vak))}
.obhint{flex:none;margin:8px 2px 0;font-size:13px;color:inherit;opacity:.75;text-align:center}
.obvoet{flex:none;padding:10px 10px calc(10px + env(safe-area-inset-bottom))}
.obvoet button{display:block;width:100%;min-height:58px;border-radius:29px;border:0;background:var(--acc);color:var(--on-acc);font-size:18px;font-weight:800;cursor:pointer}
.obkies{flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:20px}
.obkies p{margin:0;font-size:20px;font-weight:800;text-align:center}
.obkies button{min-height:72px;border-radius:16px;border:2px solid var(--line2);background:var(--card);color:var(--ink);font-size:22px;font-weight:800;cursor:pointer}
/* bevestiging bij Klaar */
.obc{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;touch-action:pan-y}
.obcb{width:100%;max-width:560px;max-height:88vh;max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r,18px) var(--r,18px) 0 0;padding:18px calc(16px + env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));display:flex;flex-direction:column;gap:10px;font-family:var(--font)}
.obcb h3{margin:0 0 2px;font-size:20px}
.obcv{border:2px solid;border-radius:14px;padding:10px 12px;color:#111}
.obcv.ge{background:#E6F2D6;border-color:#5E9E1E}.obcv.pr{background:#FFF3C7;border-color:#B58A00}
html[data-thema="donker"] .obcv{color:var(--ink)}html[data-thema="donker"] .obcv.ge{background:#1F2A17;border-color:#6FB52A}html[data-thema="donker"] .obcv.pr{background:#2E2812;border-color:#E0B000}
.obcv .r{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800}.obcv .r span{flex:1}
.obcv small{display:block;margin-top:3px;font-size:13px;opacity:.7}
.obct{display:flex;align-items:baseline;gap:8px;padding:4px 2px;font-weight:800}.obct span{flex:1;font-size:16px}.obct b{font-size:24px}
.oblnk{align-self:flex-start;min-height:44px;border:0;background:none;color:var(--info);font-size:16px;font-weight:700;text-decoration:underline;padding:0 2px;cursor:pointer}
.obcb textarea{display:block;width:100%;box-sizing:border-box;min-height:90px;border-radius:12px;border:1.5px solid var(--line2);padding:8px 12px;font:inherit;font-size:16px;background:var(--card);color:var(--ink)}
.obcb .ja{min-height:56px;border-radius:28px;border:0;background:var(--acc);color:var(--on-acc);font-size:18px;font-weight:800;cursor:pointer}
.obcb .nee{min-height:52px;border-radius:26px;border:1.5px solid var(--line2);background:var(--card);color:var(--ink);font-size:17px;font-weight:800;cursor:pointer}
/* tabel zoals de bon (afronding) */
.obt{overflow-x:auto;-webkit-overflow-scrolling:touch}
.obt table{border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;min-width:720px;width:100%}
.obt td,.obt th{border:1px solid #000;padding:2px 4px;text-align:center;font-weight:400}
.obt .gk td{font-weight:700}.obt .gk.pr td{background:#ffff00;color:#c00000}.obt .gk.ge td{background:#92d050}
.obt th{background:#fff;font-size:11px}.obt td.l{text-align:left;width:92px}
.obt td.obcel{position:relative;padding:0;background:#fffbe6}
.obt input{display:block;width:100%;box-sizing:border-box;height:36px;border:0;background:transparent;text-align:center;font:inherit;font-size:14px;color:#111;padding:0 18px;outline:0}
.obt td.obcel:hover{background:#fff4c2}
.obt td.obcel:focus-within{background:#fff;box-shadow:inset 0 0 0 2px #FF7A1A}
.obt td.obcel.lw{box-shadow:inset 0 0 0 2px #1D4ED8}.obt td.obcel.lw:focus-within{box-shadow:inset 0 0 0 2px #FF7A1A}
.obt td.obcel.fout,.obt td.obcel.fout:focus-within{background:#FDECEC;box-shadow:inset 0 0 0 2px #C81E1E}
.obt td.obcel.flits{animation:obfl 1.4s ease-out}
@keyframes obfl{0%{background:#cfe0ff}100%{background:#fffbe6}}
@media (prefers-reduced-motion:reduce){.obt td.obcel.flits{animation:none}}
.obn{position:absolute;top:2px;right:2px;height:16px;min-width:18px;padding:0 4px;box-sizing:border-box;border:0;border-radius:8px;background:#E8EEFC;color:#1D4ED8;font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:11px;line-height:16px;cursor:pointer}
.obn:hover{background:#1D4ED8;color:#fff}
.obtip{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);z-index:5;white-space:nowrap;background:#111;color:#fff;font-family:Archivo,Arial,sans-serif;font-size:12px;font-weight:700;padding:4px 8px;border-radius:6px;pointer-events:none}
.obtip::before{content:"";position:absolute;left:50%;top:-5px;margin-left:-5px;border:5px solid transparent;border-top:0;border-bottom-color:#111}
.obtip .p{color:#93C5FD}.obtip .g{color:#FDBA74}
.obtip.f{background:#C81E1E}.obtip.f::before{border-bottom-color:#C81E1E}
.obt .st td{font-weight:700}.obt .st.pr td{background:#ffff00}.obt .st.ge td{background:#92d050}.obt .tg td{font-weight:800}.obt .tg td:last-child{background:#ffc000}
.obuitleg{margin:0 0 10px;padding:8px 12px;background:#EEF1F4;border-radius:10px;font-family:Archivo,Arial,sans-serif;font-size:14px;color:#111;line-height:1.5}
.obuitleg kbd,.oblog kbd{display:inline-block;padding:0 5px;border:1px solid #9aa1ab;border-bottom-width:2px;border-radius:4px;background:#fff;font-family:Archivo,Arial,sans-serif;font-size:12px;line-height:17px;color:#111}
.oblw{margin:8px 0 0;font-family:Archivo,Arial,sans-serif;font-size:14px;color:#111}.oblw .d{color:#1D4ED8}
.obund{border:0;background:none;color:#1D4ED8;text-decoration:underline;font:inherit;font-weight:700;cursor:pointer;padding:4px}
.obkop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.obkop .pn{margin-left:auto;font-size:13px}
.obkop button{min-height:36px;padding:0 14px;border-radius:18px;border:1.5px solid #999;background:#fff;color:#111;font:inherit;font-weight:800;cursor:pointer}
.obkop button.on{background:#111;border-color:#111;color:#fff}
.obopm{margin-top:10px}.obopm label{display:block;font-size:13px;margin-bottom:4px}
.obopm textarea{display:block;width:100%;box-sizing:border-box;min-height:80px;border:1px solid #999;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px;color:#111;background:#fff}
.obmist{background:#fff3e8;color:#c2410c;font-weight:800;padding:8px;border-radius:6px;margin-bottom:8px}
/* logboek */
.oblog{position:absolute;z-index:90;box-sizing:border-box;max-width:calc(100vw - 24px);background:#fff;color:#111;border:1px solid #6B7480;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:12px;font-family:Archivo,Arial,sans-serif;font-size:13px}
.oblog .olh{display:flex;align-items:flex-start;gap:8px;margin-bottom:8px}.oblog .olh>div{flex:1}
.oblog .olh b{display:block;font-size:17px;font-weight:800}.oblog .olh small{color:#555}
.oblx{width:36px;height:36px;border-radius:18px;border:1px solid #c5cad1;background:#fff;color:#111;font-size:20px;line-height:1;cursor:pointer}
.oblog table{width:100%;border-collapse:collapse}
.oblog th{text-align:left;font-size:11px;color:#555;font-weight:700;padding:4px 4px;border-bottom:1px solid #d6dae0}
.oblog td{padding:5px 4px;border-bottom:1px solid #eef0f3;vertical-align:middle}
.oblog tr.ses td{background:#F5F8FF}
.oblog .bl{display:inline-block;margin-left:4px;padding:0 6px;border-radius:99px;background:#EEF0F3;color:#555;font-size:11px;font-weight:700;line-height:17px}
.oblog .bl.pc{background:#E0E7FF;color:#3730A3}
.oblog .mu{font-weight:800}.oblog .mu.p{color:#1D4ED8}.oblog .mu.g{color:#C2410C}
.obdel{min-width:34px;height:30px;border-radius:15px;border:1px solid #c5cad1;background:#fff;color:#555;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0 6px;font:inherit;font-weight:800;font-size:12px}
.obdel.zeker{background:#C81E1E;border-color:#C81E1E;color:#fff}
.oblx:focus-visible,.obdel:focus-visible,.obn:focus-visible,.obund:focus-visible{outline:3px solid #1D4ED8;outline-offset:2px}
.oblog .olv{display:flex;justify-content:space-between;margin-top:6px;padding-top:6px;border-top:2px solid #111;font-weight:800;font-size:14px}
.oblog p{margin:6px 0 0;color:#555;font-size:12px}
.oblog .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}`;
    document.head.appendChild(st);}

  /* ---------- invoerscherm (uitvoering): draaiwiel ----------
     Grond als tabbladen, soorten als grote knoppen, de afstand van deze keer op een draaiwiel (begint op 0).
     Bewaren bij: andere soort, dezelfde soort nog eens, ander tabblad, Ja, klaar. Eén regel per bewaarde afstand (eraf = negatief). */
  const KORT={berm:'Berm/gras',bomen:'Bij bomen'};
  const RIJ=52,MAX=500;
  let laatsteGrond='gemeente';
  const somRuw=(s,g,k)=>r1(((s&&s.opname)||[]).filter(x=>x.grond===g&&x.soort===k).reduce((a,x)=>a+(+x.m||0),0));
  const laatsteOp=(s,g)=>((s&&s.opname)||[]).filter(x=>x.grond===g).reduce((a,x)=>!a||(+x.t||0)>=(+a.t||0)?x:a,null);
  const tekenM=v=>v>0?'+'+v:v<0?'−'+(-v):'0';
  const SLOT='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function open(s,o={}){css();
    /* scherm vastzetten: de pagina eronder scrolt niet mee */
    const sy=window.scrollY||0,html=document.documentElement,bs=document.body.style,oud={pos:bs.position,top:bs.top,w:bs.width};
    html.classList.add('oblock');bs.position='fixed';bs.top=(-sy)+'px';bs.width='100%';
    const d=document.createElement('div');d.className='obs';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Opnamebon');document.body.appendChild(d);
    d.addEventListener('touchmove',e=>{if(!e.target.closest('.obw,.obc'))e.preventDefault();},{passive:false});
    let grond=laatsteGrond,soort=null,v=0,min=0,sessie=[],conf=null,dicht=false,raf=0,styl=[];
    const def=()=>OG[og(s)];
    const kiesStart=()=>{const L=laatsteOp(s,grond);soort=L&&def().kol.includes(L.soort)?L.soort:def().kol[0];v=0;};
    const tot=(g,k)=>Math.max(0,somRuw(s,g,k));
    const totW=(g,k)=>r1(tot(g,k)+(g===grond&&k===soort?v:0));          // met de afstand op het wiel
    const grondW=g=>r1(def().kol.reduce((a,k)=>a+totW(g,k),0));
    const alles=()=>r1(grondW('gemeente')+grondW('prive'));
    const bewaar=async()=>{await Store.surveys.put(s);};
    /* de afstand op het wiel bewaren (op 0 niets) */
    async function vastleggen(){if(!v||!soort)return;const x={grond,soort,m:v,t:Date.now(),bron:'veld'};s.opname=(s.opname||[]).concat([x]);sessie.push(x);v=0;await bewaar();}
    function sluit(){if(dicht)return;dicht=true;document.removeEventListener('keydown',toets,true);window.removeEventListener('resize',meet);
      d.remove();if(conf)conf.remove();html.classList.remove('oblock');bs.position=oud.pos;bs.top=oud.top;bs.width=oud.w;window.scrollTo(0,sy);if(o.onClose)o.onClose();requestAnimationFrame(()=>window.scrollTo(0,sy));setTimeout(()=>window.scrollTo(0,sy),300);}
    const toets=e=>{if(e.key!=='Escape')return;e.preventDefault();e.stopPropagation();if(conf)sluitConf();else if(og(s))openConf();else sluit();};
    document.addEventListener('keydown',toets,true);
    const $=sel=>d.querySelector(sel);

    function kopBalk(){return `<div class="obh"><button class="obu" id="obUndo">Ongedaan</button><div class="obt1"><span>Opnamebon</span>${og(s)?`<span class="obog">${esc(og(s))}</span>`:''}</div><span class="obslot" role="img" aria-label="Scherm staat vast">${SLOT}</span></div>`;}
    function teken(){
      if(!og(s)){d.innerHTML=kopBalk()+`<div class="obkies"><p id="obKq">Kies de opdrachtgever</p>${Object.keys(OG).map(k=>`<button data-og="${k}" aria-describedby="obKq">${k}</button>`).join('')}</div>`;
        $('#obUndo').disabled=true;
        d.querySelectorAll('[data-og]').forEach(b=>b.onclick=async()=>{s.opdrachtgever=b.dataset.og;const kol=OG[s.opdrachtgever].kol;s.opname=(s.opname||[]).filter(x=>kol.includes(x.soort));await bewaar();kiesStart();teken();});
        const f=$('[data-og]');if(f)f.focus();return;}
      const D=def(),L=laatsteOp(s,grond),g2=grond==='gemeente'?'ge':'pr';
      min=-Math.floor(tot(grond,soort));
      d.innerHTML=kopBalk()+`<div class="obtabs" role="tablist" aria-label="Grond">${GROND.map(([g,l])=>{const c=g==='gemeente'?'ge':'pr';return `<button role="tab" class="obtab ${c}${g===grond?' on':''}" data-gr="${g}" aria-selected="${g===grond}"><i class="obdot ${c}" aria-hidden="true"></i>${l.replace(' grond','')} <span class="m" data-gt="${g}"></span></button>`;}).join('')}</div>
        <div class="obvak ${g2} ${grond==='gemeente'?'l':'r'}" role="tabpanel">
          <div class="obsrt" role="group" aria-label="Soort">${D.kol.map(k=>{const lw=L&&L.soort===k;return `<button data-so="${k}" class="${k===soort?'on':''}${lw?' lw':''}" aria-pressed="${k===soort}"><span class="n">${esc(KORT[k]||SOORT[k])}</span><span class="t" data-st="${k}"></span>${lw?`<span class="bd" aria-hidden="true">${esc(tekenM(r1(L.m)))}</span>`:''}</button>`;}).join('')}</div>
          <div class="obkop"><b>${esc(SOORT[soort])}</b><span id="obKt"></span></div>
          <div class="obwiel"><div class="obband"><i>m</i></div><div class="obw" id="obW" tabindex="0" role="spinbutton" aria-label="Afstand ${esc(SOORT[soort])} deze keer" aria-valuemin="${min}" aria-valuemax="${MAX}">${Array.from({length:MAX-min+1},(_,i)=>{const w=min+i;return `<div class="${w>0?'p':w<0?'g':''}">${tekenM(w)}</div>`;}).join('')}</div><span class="obfade b"></span><span class="obfade o"></span></div>
          <p class="obhint">Omhoog erbij · omlaag eraf · soort tikken bewaart</p>
        </div>
        <div class="obvoet"><button id="obKlaar"></button></div>`;
      d.querySelectorAll('[data-gr]').forEach(b=>b.onclick=async()=>{if(b.dataset.gr===grond)return;await vastleggen();grond=laatsteGrond=b.dataset.gr;kiesStart();teken();});
      d.querySelectorAll('[data-so]').forEach(b=>b.onclick=async()=>{await vastleggen();if(b.dataset.so!==soort){soort=b.dataset.so;}v=0;teken();const n=$(`[data-so="${soort}"]`);if(n)n.focus();});
      $('#obUndo').onclick=ongedaan;$('#obKlaar').onclick=openConf;
      const w=$('#obW');
      w.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;leesWiel();});},{passive:true});
      w.addEventListener('keydown',e=>{const st={ArrowUp:1,ArrowDown:-1,PageUp:10,PageDown:-10}[e.key];if(!st)return;e.preventDefault();zetWiel(v+st);});
      meet();bij();}
    function meet(){const w=$('#obW');if(!w)return;const p=Math.max(0,(w.clientHeight-RIJ)/2);w.style.paddingTop=p+'px';w.style.paddingBottom=p+'px';w.scrollTop=(v-min)*RIJ;opmaak();}
    function zetWiel(n){n=Math.max(min,Math.min(MAX,n));const w=$('#obW');v=n;if(w)w.scrollTop=(v-min)*RIJ;opmaak();bij();}
    function leesWiel(){const w=$('#obW');if(!w)return;const n=Math.max(min,Math.min(MAX,min+Math.round(w.scrollTop/RIJ)));if(n!==v){v=n;bij();}opmaak();}
    /* alleen de 5 regels rond het midden opmaken */
    function opmaak(){const w=$('#obW');if(!w)return;styl.forEach(el=>el.classList.remove('c0','c1','c2'));styl=[];const i=v-min,R=w.children;
      for(let k=-2;k<=2;k++){const el=R[i+k];if(el){el.classList.add('c'+Math.abs(k));styl.push(el);}}}
    function bij(){if(!og(s)||!$('#obW'))return;const D=def(),t0=tot(grond,soort),t1=totW(grond,soort),w=$('#obW');
      D.kol.forEach(k=>{const el=$(`[data-st="${k}"]`),t=totW(grond,k),b=el&&el.parentNode;if(!el)return;el.textContent=t>0?nl(t)+' m':'–';el.classList.toggle('leeg',!(t>0));
        if(b)b.setAttribute('aria-label',`${SOORT[k]}, ${t>0?nl(t)+' meter':'nog niets'}`);});
      GROND.forEach(([g])=>{const el=$(`[data-gt="${g}"]`);if(el)el.textContent=nl(grondW(g))+' m';});
      $('#obKt').textContent=v?`${nl(t0)} → ${nl(t1)} m`:`${nl(t0)} m`;
      w.setAttribute('aria-valuenow',v);w.setAttribute('aria-valuetext',`${tekenM(v).replace('−','min ')} meter, totaal ${nl(t1)} meter`);
      $('#obKlaar').textContent=`Klaar (totaal ${nl(alles())} m)`;
      $('#obUndo').disabled=!v&&!sessie.length;}
    async function ongedaan(){if(v){zetWiel(0);return;}const x=sessie.pop();if(!x)return;s.opname=(s.opname||[]).filter(y=>y!==x);await bewaar();
      grond=laatsteGrond=x.grond;soort=x.soort;v=0;teken();}
    /* ---- bevestiging ---- */
    function sluitConf(){if(!conf)return;conf.remove();conf=null;const k=$('#obKlaar');if(k)k.focus();}
    function openConf(){if(conf||!og(s))return;const D=def();
      const vak=(g,l,c)=>{const L=D.kol.filter(k=>totW(g,k)>0).map(k=>`${KORT[k]||SOORT[k]} ${nl(totW(g,k))}`);
        return `<div class="obcv ${c}"><div class="r"><i class="obdot ${c}" aria-hidden="true"></i><span>${l}</span><b>${nl(grondW(g))} m</b></div><small>${esc(L.join(' · ')||'Nog niets')}</small></div>`;};
      const nOpm=String(s.opnameOpm||'').split('\n').filter(x=>x.trim()).length;
      conf=document.createElement('div');conf.className='obc';conf.setAttribute('role','dialog');conf.setAttribute('aria-modal','true');conf.setAttribute('aria-labelledby','obcT');
      conf.innerHTML=`<div class="obcb"><h3 id="obcT">Opnamebon klaar?</h3>${vak('gemeente','Gemeente','ge')}${vak('prive','Privé','pr')}
        <div class="obct"><span>Totaal (gemeente + privé)</span><b>${nl(alles())} m</b></div>
        ${D.opm?`<button class="oblnk" id="obcO" aria-expanded="false">${nOpm?`Opmerkingen (${nOpm})`:'Opmerking toevoegen'}</button><textarea id="obcTa" hidden aria-label="Opmerkingen" placeholder="Eén opmerking per regel (max. 10)">${esc(s.opnameOpm||'')}</textarea>`:''}
        <button class="ja" id="obcJa">Ja, klaar</button><button class="nee" id="obcNee">Nog niet</button></div>`;
      document.body.appendChild(conf);
      conf.addEventListener('click',e=>{if(e.target===conf)sluitConf();});
      const q=x=>conf.querySelector(x);
      if(q('#obcO'))q('#obcO').onclick=()=>{const t=q('#obcTa');t.hidden=!t.hidden;q('#obcO').setAttribute('aria-expanded',String(!t.hidden));if(!t.hidden)t.focus();};
      q('#obcNee').onclick=sluitConf;
      q('#obcJa').onclick=async()=>{const t=q('#obcTa');if(t)s.opnameOpm=t.value;await vastleggen();await bewaar();sluit();};
      q('#obcJa').focus();}
    if(og(s))kiesStart();teken();window.addEventListener('resize',meet);}

  /* ---------- tabel zoals de bon (afronding): rekenen in het vakje en een logboek per vakje ----------
     Elke wijziging is een regel in s.opname (bron 'pc'); het draaiwiel maakt regels met bron 'veld'. */
  const sessiePc=new Set(); // regels die in deze sessie op de pc zijn gemaakt (sleutel)
  const sleutel=x=>`${x.grond}|${x.soort}|${x.t}|${x.m}`;
  const regels=(s,g,k)=>((s&&s.opname)||[]).filter(x=>x.grond===g&&x.soort===k).slice().sort((a,b)=>(+a.t||0)-(+b.t||0));
  const MND=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
  const wanneer=t=>{if(!t)return '–';const d=new Date(+t),n=new Date(),hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
    return d.toDateString()===n.toDateString()?'vandaag '+hm:`${d.getDate()} ${MND[d.getMonth()]} ${hm}`;};
  const mTekst=m=>(m>0?'+':m<0?'−':'')+nl(Math.abs(m));
  const BRON={veld:'Veld',pc:'Pc'};
  /* invoer lezen: "20" nieuw totaal, "+5" erbij, "-3"/"−3" eraf, leeg/0 = 0 */
  function lees(txt,nu){const t=String(txt).replace(/\s+/g,'').replace(/[−–]/g,'-').replace(',','.');
    if(t==='')return{nieuw:0};
    const m=t.match(/^([+-]?)(\d+(?:\.\d+)?|\.\d+)$/);if(!m)return{fout:'Typ een getal, of + / − met een getal'};
    const g=parseFloat(m[2]),n=r1(m[1]==='+'?nu+g:m[1]==='-'?nu-g:g);
    if(n<0)return{fout:`Kan niet onder 0 (nu ${nl(nu)} m)`};return{nieuw:n};}
  const PRUL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  function tabel(s){css();const o_=og(s),def=OG[o_],pn=window.Velden?Velden.waarde(s,'projectnummer'):'';
    const kop=`<div class="obkop"><span>Opdrachtgever:</span>${Object.keys(OG).map(k=>`<button data-obog="${k}" aria-pressed="${o_===k}" class="${o_===k?'on':''}">${k}</button>`).join('')}<span class="pn">Projectnummer: <b>${esc(pn||'–')}</b></span></div>`;
    if(!def)return kop+'<p class="obmist">Kies de opdrachtgever (BAM of Circet). Dat is verplicht: daarmee wordt de juiste opnamebon gemaakt.</p>';
    const kbd=t=>`<kbd>${t}</kbd>`;
    const blok=(g,l,cls)=>`<tr class="gk ${cls}"><td colspan="${def.kol.length+2}">${l}</td></tr>
      <tr><th class="l">Omschrijving</th>${def.kol.map(k=>`<th>${esc(SOORT[k])}</th>`).join('')}<th>Totaal</th></tr>
      <tr><td class="l">mtr</td>${def.kol.map(k=>`<td class="obcel" data-cel="${g}|${k}"><input data-obv="${g}|${k}" inputmode="text" enterkeyhint="done" autocomplete="off" aria-label="${esc(l)}, ${esc(SOORT[k])}, meters"><button class="obn" data-log="${g}|${k}" tabindex="-1" hidden></button><span class="obtip" role="status" hidden></span></td>`).join('')}<td data-gs="${g}"></td></tr>
      <tr class="st ${cls}"><td class="l">Subtotaal</td>${def.kol.map(k=>`<td data-sub="${g}|${k}"></td>`).join('')}<td data-gsub="${g}"></td></tr>`;
    return kop+`<p class="obuitleg">Typ een <b>nieuw totaal</b> (20) of <b>+5</b> / <b>−3</b>. ${kbd('Enter')} of ${kbd('Tab')} bewaart, ${kbd('Esc')} herstelt. Het blauwe getal opent de mutaties (${kbd('Alt')} ${kbd('↓')}).</p>
      <div class="obt"><table>${GROND.slice().reverse().map(([g,l])=>blok(g,l,g==='prive'?'pr':'ge')).join('')}
      <tr class="tg"><td class="l">Totaal generaal</td>${def.kol.map(k=>`<td data-tg="${k}"></td>`).join('')}<td data-tgt="1"></td></tr></table></div>
      <p class="oblw" data-oblw="1"></p>
      ${def.opm?`<div class="obopm"><label for="obOpmA">Opmerkingen (één per regel, max. 10)</label><textarea id="obOpmA" data-obopm="1">${esc(s.opnameOpm||'')}</textarea></div>`:''}`;}
  function bind(el,s,klaar){
    el.querySelectorAll('[data-obog]').forEach(b=>b.addEventListener('click',async()=>{s.opdrachtgever=b.dataset.obog;const kol=OG[s.opdrachtgever].kol;s.opname=(s.opname||[]).filter(x=>kol.includes(x.soort));await Store.surveys.put(s);klaar();}));
    el.querySelectorAll('[data-obopm]').forEach(t=>t.addEventListener('change',async()=>{s.opnameOpm=t.value;await Store.surveys.put(s);}));
    const def=OG[og(s)];if(!def||!el.querySelector('[data-obv]'))return;
    const q=sel=>el.querySelector(sel),nu=(g,k)=>Math.max(0,somRuw(s,g,k));
    let log=null; // open logboek {g,k,d}
    /* de hele tabel bijwerken zonder de afronding opnieuw op te bouwen (dan blijft Tab werken) */
    function bijwerken(behalve){const t=totalen(s);let tg=0;
      for(const [g] of GROND){const L=laatsteOp(s,g);let gs=0;
        for(const k of def.kol){const v=t[g][k]||0;gs+=v;const i=q(`[data-obv="${g}|${k}"]`),c=q(`[data-cel="${g}|${k}"]`),n=q(`[data-log="${g}|${k}"]`),aantal=regels(s,g,k).length;
          if(i){const nv=v?nl(v):'';if(i.value!==nv&&!(i===document.activeElement&&i.value!==i.dataset.oud))i.value=nv;i.dataset.oud=nv;} // focus en selectie in het volgende vakje blijven staan
          if(c)c.classList.toggle('lw',!!(L&&L.soort===k));
          if(n){n.hidden=!aantal;n.textContent=aantal;n.setAttribute('aria-label',`${aantal} ${aantal===1?'mutatie':'mutaties'} ${SOORT[k]}, ${g==='prive'?'privé':'gemeente'} grond`);}
          const sb=q(`[data-sub="${g}|${k}"]`);if(sb)sb.textContent=nl(v);}
        gs=r1(gs);tg+=gs;const a=q(`[data-gs="${g}"]`),b=q(`[data-gsub="${g}"]`);if(a)a.innerHTML=`<b>${nl(gs)}</b>`;if(b)b.textContent=nl(gs);}
      def.kol.forEach(k=>{const c=q(`[data-tg="${k}"]`);if(c)c.textContent=nl(r1((t.prive[k]||0)+(t.gemeente[k]||0)));});
      const tt=q('[data-tgt]');if(tt)tt.textContent=nl(r1(tg));
      /* laatste wijziging */
      const lw=q('[data-oblw]'),x=((s.opname)||[]).reduce((a,y)=>!a||(+y.t||0)>=(+a.t||0)?y:a,null);
      if(lw){if(!x)lw.innerHTML='<span class="d">●</span> Nog niets opgenomen.';
        else{const R=regels(s,x.grond,x.soort),i=R.indexOf(x),voor=r1(R.slice(0,i).reduce((a,y)=>a+(+y.m||0),0)),na=r1(voor+(+x.m||0));
          lw.innerHTML=`<span class="d">●</span> Laatste wijziging: <b>${esc(SOORT[x.soort]||x.soort)}</b> · ${x.grond==='prive'?'privé':'gemeente'} ${nl(Math.max(0,voor))} → ${nl(Math.max(0,na))} m${x.bron?' · '+esc(x.bron):''} · ${esc(wanneer(x.t))}${x.bron==='pc'&&sessiePc.has(sleutel(x))?' <button class="obund" data-obund="1">Ongedaan</button>':''}`;
          const u=lw.querySelector('[data-obund]');if(u)u.addEventListener('click',async()=>{verwijder(x);await Store.surveys.put(s);bijwerken();if(log)tekenLog();});}}
      if(log)tekenLog();}
    function verwijder(x){s.opname=(s.opname||[]).filter(y=>y!==x);sessiePc.delete(sleutel(x));}
    const tip=(i,html,soort)=>{const sp=i.parentNode.querySelector('.obtip');if(!sp)return;clearTimeout(sp._t);if(!html){sp.hidden=true;sp.className='obtip';return;}sp.innerHTML=html;sp.className='obtip'+(soort?' '+soort:'');sp.hidden=false;};
    const fout=(i,m)=>{i.parentNode.classList.toggle('fout',!!m);if(m)tip(i,esc(m),'f');else tip(i,'');};
    function voorbeeld(i){const [g,k]=i.dataset.obv.split('|'),h=nu(g,k),r=lees(i.value,h);
      if(i.value===i.dataset.oud){fout(i,'');return;}
      if(r.fout){i.parentNode.classList.add('fout');tip(i,esc(r.fout),'f');return;}
      i.parentNode.classList.remove('fout');const d=r1(r.nieuw-h);
      tip(i,`${nl(h)} → ${nl(r.nieuw)} m <span class="${d>0?'p':d<0?'g':''}">(${d?mTekst(d):'gelijk'})</span>`);}
    async function bewaarCel(i,{wegklik}={}){if(i._bezig)return;const [g,k]=i.dataset.obv.split('|'),h=nu(g,k);
      if(i.value===i.dataset.oud){fout(i,'');return;}
      const r=lees(i.value,h);
      if(r.fout){if(wegklik){i.value=i.dataset.oud;fout(i,'');}else fout(i,r.fout);return;}
      const d=r1(r.nieuw-h);fout(i,'');
      if(!d){i.value=r.nieuw?nl(r.nieuw):'';i.dataset.oud=i.value;tip(i,'');return;}
      i._bezig=true;const x={grond:g,soort:k,m:d,t:Date.now(),bron:'pc'};s.opname=(s.opname||[]).concat([x]);sessiePc.add(sleutel(x));
      await Store.surveys.put(s);i._bezig=false;
      i.value=r.nieuw?nl(r.nieuw):'';i.dataset.oud=i.value;bijwerken();
      const c=i.parentNode;c.classList.remove('flits');void c.offsetWidth;c.classList.add('flits');
      tip(i,`${nl(h)} → ${nl(r.nieuw)} m <span class="${d>0?'p':'g'}">(${mTekst(d)})</span>`);const sp=c.querySelector('.obtip');sp._t=setTimeout(()=>tip(i,''),1800);}
    el.querySelectorAll('[data-obv]').forEach(i=>{
      let net=false; // net gefocust: de klik mag de selectie niet opheffen (typen vervangt het getal)
      i.addEventListener('focus',()=>{i.select();net=true;setTimeout(()=>{net=false;},400);});
      i.addEventListener('mouseup',e=>{if(net||i.value===i.dataset.oud){e.preventDefault();net=false;i.select();}}); // klik in een ongewijzigd vakje: alles geselecteerd
      i.addEventListener('input',()=>voorbeeld(i));
      i.addEventListener('keydown',e=>{
        if(e.key==='Enter'){e.preventDefault();bewaarCel(i).then(()=>{if(document.activeElement===i)i.select();});}
        else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();i.value=i.dataset.oud||'';fout(i,'');i.select();}
        else if(e.key==='ArrowDown'&&e.altKey){e.preventDefault();openLog(i.dataset.obv);}});
      i.addEventListener('change',()=>bewaarCel(i,{wegklik:document.activeElement!==i}));
      i.addEventListener('blur',()=>bewaarCel(i,{wegklik:true}));});
    el.querySelectorAll('[data-log]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();openLog(b.dataset.log);}));
    /* ---- logboek per vakje ---- */
    function sluitLog(terug){if(!log)return;const k=log.key;log.d.remove();document.removeEventListener('mousedown',buiten,true);document.removeEventListener('keydown',esc_,true);window.removeEventListener('resize',sluitLog_);log=null;
      if(terug){const i=q(`[data-obv="${k}"]`);if(i)i.focus();}}
    const sluitLog_=()=>sluitLog(false);
    const buiten=e=>{if(log&&!log.d.contains(e.target)&&!e.target.closest(`[data-cel="${log.key}"]`))sluitLog(false);};
    const esc_=e=>{if(e.key==='Escape'&&log&&log.d.contains(document.activeElement)){e.preventDefault();e.stopPropagation();sluitLog(true);}};
    function openLog(key){if(log&&log.key===key){sluitLog(true);return;}sluitLog(false);
      const d=document.createElement('div');d.className='oblog';d.setAttribute('role','dialog');d.setAttribute('aria-labelledby','oblogT');document.body.appendChild(d);
      log={key,d};tekenLog();plaats();d.querySelector('.oblx').focus();
      document.addEventListener('mousedown',buiten,true);document.addEventListener('keydown',esc_,true);window.addEventListener('resize',sluitLog_);}
    function plaats(){if(!log)return;const c=q(`[data-cel="${log.key}"]`);if(!c)return;const r=c.getBoundingClientRect(),d=log.d,w=Math.min(340,window.innerWidth-24);d.style.width=w+'px';
      const h=d.offsetHeight,onder=window.innerHeight-r.bottom>=h+8||r.top<h+8;
      const top=(onder?r.bottom+6:r.top-h-6)+window.scrollY,links=Math.max(12,Math.min(r.left,window.innerWidth-w-12))+window.scrollX;
      d.style.top=top+'px';d.style.left=links+'px';}
    function tekenLog(){if(!log)return;const [g,k]=log.key.split('|'),R=regels(s,g,k);let st=0;
      const rijen=R.map(x=>{st=r1(st+(+x.m||0));const m=+x.m||0,w=wanneer(x.t);
        return `<tr class="${sessiePc.has(sleutel(x))?'ses':''}"><td>${esc(w)}${x.bron&&BRON[x.bron]?` <span class="bl ${x.bron==='pc'?'pc':''}">${BRON[x.bron]}</span>`:''}</td><td class="mu ${m>0?'p':m<0?'g':''}">${esc(mTekst(m))}</td><td>${nl(Math.max(0,st))}</td>
          <td><button class="obdel" data-i="${R.indexOf(x)}" aria-label="Mutatie ${esc(mTekst(m))} van ${esc(w)} verwijderen">${PRUL}</button></td></tr>`;}).join('');
      log.d.innerHTML=`<div class="olh"><div><b id="oblogT">${esc(SOORT[k])}</b><small>${g==='prive'?'Privé':'Gemeente'} grond · ${R.length} ${R.length===1?'mutatie':'mutaties'}</small></div><button class="oblx" aria-label="Mutaties sluiten">×</button></div>
        <table><thead><tr><th>Wanneer</th><th>Mutatie</th><th>Stand</th><th><span class="sr">Verwijderen</span></th></tr></thead><tbody>${rijen||'<tr><td colspan="4">Geen mutaties.</td></tr>'}</tbody></table>
        <div class="olv"><span>Totaal</span><b>${nl(nu(g,k))} m</b></div><p>Een mutatie verwijderen past het totaal meteen aan.</p>`;
      log.d.querySelector('.oblx').addEventListener('click',()=>sluitLog(true));
      log.d.querySelectorAll('.obdel').forEach(b=>b.addEventListener('click',async()=>{
        if(!b.classList.contains('zeker')){b.classList.add('zeker');b.textContent='Zeker?';return;}
        verwijder(R[+b.dataset.i]);await Store.surveys.put(s);bijwerken();tekenLog();plaats();log.d.querySelector('.oblx').focus();}));}
    bijwerken();}

  window.Opnamebon={OG,SOORT,totalen,zetTotaal,samenvatting,og,open,tabel,bind,xlsx,fileName,MIME};
})();
