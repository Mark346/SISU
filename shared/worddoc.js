/* Maakt van een schouw een Word-bestand (.docx), in dezelfde opbouw als de PDF (pdfdoc.js):
   kop met logo, rode balken boven de tabellen, foto's twee naast elkaar, V&G en legenda, voettekst met paginanummer.
   Tekst en tabellen zijn in Word aan te passen; foto's staan erin als plaatje met de pijlen en symbolen ingebrand.
   Werkt zonder internet en zonder bibliotheek: de .docx (een zip) wordt hier zelf in elkaar gezet.
   WordDoc.make(surveyId) -> Blob,  WordDoc.fileName(S) -> naam.docx
   Vereist store.js, legend.js, velden.js en pdfdoc.js (voor de bestandsnaam). */
(function(){
  const BASE=(document.currentScript&&document.currentScript.src)||location.href;
  const MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const INK='51534A',ROOD='963821',TEAL='007886';
  /* A4 in twips (1/20 pt); 1 twip = 635 EMU */
  const PW=11906,PH=16838,ML=960,MR=960,BW=PW-ML-MR,EMU=635;
  const LW=Math.round(BW*.27);
  const nl=v=>(Math.round((+v||0)*10)/10).toLocaleString('nl-NL',{maximumFractionDigits:1});
  const x=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Afbeelding laden mislukt'));i.src=src;});

  /* ---------- zip (zonder compressie) ---------- */
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
  function zip(files){ // files: [{naam, data:Uint8Array}]
    const enc=new TextEncoder(),parts=[],cd=[];let off=0;
    for(const f of files){const nm=enc.encode(f.naam),d=f.data,crc=crc32(d);
      const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,0,true);h.setUint16(12,0x21,true); // datum 1-1-1980
      h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
      parts.push(new Uint8Array(h.buffer),nm,d);
      const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(14,0x21,true);
      c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
      cd.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length;}
    const cdLen=cd.reduce((n,b)=>n+b.length,0),e=new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdLen,true);e.setUint32(16,off,true);
    return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:MIME});
  }

  /* ---------- WordprocessingML-bouwstenen ---------- */
  function run(t,o={}){const pr=(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+(o.serif?'<w:rFonts w:ascii="Cambria" w:hAnsi="Cambria"/>':'')+(o.kleur?`<w:color w:val="${o.kleur}"/>`:'')+(o.pt?`<w:sz w:val="${Math.round(o.pt*2)}"/><w:szCs w:val="${Math.round(o.pt*2)}"/>`:'');
    return String(t==null?'':t).split('\n').map((s,i)=>`<w:r>${pr?`<w:rPr>${pr}</w:rPr>`:''}${i?'<w:br/>':''}<w:t xml:space="preserve">${x(s)}</w:t></w:r>`).join('');}
  function par(inh,o={}){const pr=(o.keep?'<w:keepNext/>':'')+(o.voor?'<w:pageBreakBefore/>':'')+`<w:spacing w:before="${o.sb||0}" w:after="${o.sa==null?0:o.sa}"/>`+(o.jc?`<w:jc w:val="${o.jc}"/>`:'')+(o.ind?`<w:ind w:left="${o.ind}"/>`:'');
    return `<w:p><w:pPr>${pr}</w:pPr>${inh||''}</w:p>`;}
  const leeg=(sa=200)=>par('',{sa});
  const B=v=>`w:val="single" w:sz="${v}" w:space="0" w:color="000000"`;
  /* cel: w = breedte (twips), o.span, o.fill, o.onder (lijn onder), o.vm ('start'|'door') */
  function cel(inh,w,o={}){const rand=o.onder?`<w:tcBorders><w:bottom ${B(8)}/></w:tcBorders>`:'';
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span>1?`<w:gridSpan w:val="${o.span}"/>`:''}${o.vm?`<w:vMerge${o.vm==='start'?' w:val="restart"':''}/>`:''}${rand}${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:''}<w:vAlign w:val="${o.va||'center'}"/></w:tcPr>${inh&&inh.startsWith('<w:p')?inh:par(inh||'')}</w:tc>`;}
  const rij=(cellen,o={})=>`<w:tr><w:trPr><w:cantSplit/>${o.h?`<w:trHeight w:val="${o.h}"/>`:''}${o.kop?'<w:tblHeader/>':''}</w:trPr>${cellen.join('')}</w:tr>`;
  function tabel(grid,rijen,o={}){const rand=o.geen?'':`<w:tblBorders><w:top ${B(12)}/><w:left ${B(12)}/><w:bottom ${B(12)}/><w:right ${B(12)}/>${o.binnen?`<w:insideH ${B(8)}/><w:insideV ${B(8)}/>`:''}</w:tblBorders>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${grid.reduce((a,b)=>a+b,0)}" w:type="dxa"/>${rand}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid.map(g=>`<w:gridCol w:w="${g}"/>`).join('')}</w:tblGrid>${rijen.join('')}</w:tbl>`+leeg(o.na==null?240:o.na);}
  /* rode balk als eerste rij van een tabel */
  const balk=(t,grid,pt=10)=>rij([cel(run(t,{b:pt>9.5,kleur:'FFFFFF',pt}),grid.reduce((a,b)=>a+b,0),{span:grid.length,fill:ROOD})],{h:380});
  const lbl=l=>run(l+(/[?:]$/.test(l)?'':':'));
  /* eenvoudige tabel: rode kop, rijen label: waarde met een lijn onder de waarde */
  function lijst(kop,rijen){const g=[LW,BW-LW];return tabel(g,[balk(kop,g),...rijen.map(([l,v])=>rij([cel(lbl(l),LW),cel(run(v,{kleur:'111111'}),BW-LW,{onder:1})],{h:300}))]);}

  /* ---------- plaatjes ---------- */
  async function main(surveyId){
    const S=await Store.surveys.get(surveyId);if(!S)throw new Error('Schouw niet gevonden');
    const alle=await Store.photos.bySurvey(surveyId),fotos=alle.filter(p=>p.status!=='vervallen'),c=Velden.cfg();
    const V=k=>{const v=Velden.waarde(S,k);if(v==='nvt')return 'N.v.t';if(v==null)return '';const f=Velden.VELDEN.find(q=>q.k===k);
      if(f&&f.t==='datum'&&v){const d=new Date(v);if(!isNaN(d))return d.toLocaleDateString('nl-NL',{day:'2-digit',month:'2-digit',year:'numeric'});}
      if(f&&f.t==='teller'&&f.teller&&/meters/i.test(f.teller))return +v>0?nl(v)+' m':'';
      return String(v);};
    const uit=k=>!c[k]||c[k].uit!=='nee';
    const media=[];let docPr=1;
    /* plaatje als JPEG (max. 1600 px, pijlen en symbolen ingebrand) in word/media; geeft {id,w,h} terug */
    async function beeld(blob,ann,max=1600){if(!blob)return null;let b=blob;try{if(ann&&window.Legend)b=await Legend.burnIn(blob,ann);}catch(e){}
      const u=URL.createObjectURL(b);try{const im=await loadImg(u),sc=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*sc)),h=Math.max(1,Math.round(im.naturalHeight*sc));
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
        const j=await new Promise(r=>cv.toBlob(r,'image/jpeg',.85));const id='rIm'+(media.length+1);
        media.push({id,naam:'image'+(media.length+1)+'.jpg',data:new Uint8Array(await j.arrayBuffer())});return{id,w,h};}
      catch(e){return null;}finally{URL.revokeObjectURL(u);}}
    /* inline plaatje, passend in maxW x maxH (twips), verhouding blijft */
    function tek(im,maxW,maxH,jc){if(!im)return '';const sc=Math.min(maxW/im.w,maxH/im.h),cx=Math.round(im.w*sc*EMU),cy=Math.round(im.h*sc*EMU),n=docPr++;
      return par(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Afbeelding ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="Afbeelding ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${im.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,{jc:jc||'center'});}
    const bijlage=k=>{const bp=fotos.find(p=>p.id===(S.bijlageBron||{})[k]);return bp?{blob:bp.blob,ann:bp.ann}:(S.bijlagen||{})[k]?{blob:S.bijlagen[k]}:null;};
    const kruis=a=>a?'☒':'☐';
    const D=[];

    /* ---- pagina 1 ---- */
    D.push(par(run('Site survey document',{b:true,pt:14,kleur:'595959'}),{sa:240}));
    { const cw=Math.round((BW-LW)/3),g=[LW,cw,cw,BW-LW-2*cw],R=[balk('Algemene gegevens',g)];
      for(const [l,k] of [['Projectnummer','projectnummer'],['Type aansluiting','type_aansluiting'],['Datum site survey','datum_survey']])
        R.push(rij([cel(lbl(l),LW),cel(run(V(k),{kleur:'111111'}),BW-LW,{span:3,onder:1})],{h:300}));
      R.push(rij([cel(lbl('Aanwezig'),LW),...['Naam:','Bedrijf:','Telefoonnummer:'].map((h,i)=>cel(run(h,{pt:9,kleur:'595959'}),g[i+1],{onder:1}))],{h:300}));
      for(const [l,p] of [['Organisatie','aanw_org'],['Aannemer','aanw_aan']])
        R.push(rij([cel(lbl(l),LW),...['_naam','_bedrijf','_tel'].map((s,i)=>cel(run(V(p+s),{kleur:'111111'}),g[i+1],{onder:1}))],{h:300}));
      D.push(tabel(g,R)); }
    { const DW=Math.round(BW*.2),g=[LW,BW-LW-DW,DW],R=[balk('Afhankelijkheden voor haalbaarheid leverdatum:',g,9.5),
        rij([cel('',LW),cel(run('Onderwerp',{pt:9,kleur:'595959'}),g[1],{onder:1}),cel(run('Datum gereed',{pt:9,kleur:'595959'}),DW,{onder:1})],{h:300})];
      for(const [l,k] of [['Organisatie','afh_org'],['Aannemer','afh_aan']]){const regels=String(Velden.waarde(S,k)||'').split('\n').map(q=>q.trim()).filter(Boolean);
        for(let r=0;r<Math.max(3,regels.length);r++){const t=regels[r]||'',m=t.match(/^(.*?)[,;\s–-]+(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})\s*$/);
          R.push(rij([cel(r===0?lbl(l):'',LW,{vm:r===0?'start':'door'}),cel(run(m?m[1]:t,{kleur:'111111'}),g[1],{onder:1}),cel(run(m?m[2]:'',{kleur:'111111'}),DW,{onder:1})],{h:300}));}}
      D.push(tabel(g,R)); }
    D.push(lijst('Gegevens klant',[['Organisatie',V('klant_org')],['Adres',V('klant_adres')],['Postcode',V('klant_postcode')],['Plaats',V('klant_plaats')],['Contactpersoon',V('klant_contact')],['Telefoonnummer',V('klant_tel')],['E-mail',V('klant_mail')]]));
    { const g=[LW,BW-LW],R=[balk('Gegevens locatie',g)],r2=(l,v)=>rij([cel(lbl(l),LW),cel(run(v,{kleur:'111111'}),BW-LW,{onder:1})],{h:300});
      for(const [l,k] of [['Gebouwnaam','loc_gebouw'],['Soort gebouw','loc_soort'],['Adres','loc_adres'],['Postcode','loc_postcode'],['Plaats','loc_plaats']])R.push(r2(l,V(k)));
      const eig=Velden.waarde(S,'eig_klant_is_eigenaar'),ja=eig==='Ja',nee=eig==='Nee';
      R.push(rij([cel(lbl('Is de klant eigenaar van het gebouw'),LW),cel(run(`Ja ${kruis(ja)}    Nee ${kruis(nee)}    Indien nee*:`),BW-LW,{onder:1})],{h:400}));
      for(const [l,k] of [['Naam','eig_naam'],['Adres','eig_adres'],['Postcode','eig_postcode'],['Plaats','eig_plaats'],['Contactpersoon','eig_contact'],['Telefoon','eig_tel'],['Mail','eig_mail']])
        R.push(rij([cel(run(l+':'),LW,{}),cel(run(ja?'N.v.t':V(k),{kleur:'111111'}),BW-LW,{onder:1})],{h:300}));
      R.push(rij([cel(run('De werkzaamheden moeten worden aangemeld bij:'),BW,{span:2})],{h:400}));
      for(const [l,k] of [['Naam','aanm_naam'],['Telefoon','aanm_tel'],['E-mail','aanm_mail'],['Aantal dagen vooraf','aanm_dagen']])R.push(r2(l,V(k)));
      D.push(tabel(g,R,{na:120}));
      D.push(par(run('*Contactpersoon noteren die akkoord kan geven op de aanleg',{pt:9}),{ind:400,sa:0})); }

    /* ---- pagina 2: afwerkpunt klantlocatie ---- */
    { const g=[LW,BW-LW],R=[balk('Afwerkpunt klantlocatie',g)];
      for(const [l,k] of [['Plaatsbepaling 19” kast','afw_plaats'],['Ruimtebenaming','afw_ruimte'],['Kastbenaming','afw_kast'],['Type apparatuur','afw_apparatuur']])
        R.push(rij([cel(lbl(l),LW),cel(run(V(k),{kleur:'111111'}),BW-LW,{onder:1})],{h:300}));
      const bk=bijlage('afw_foto'),im=bk?await beeld(bk.blob,bk.ann):null;
      R.push(rij([cel(lbl('Afbeelding kast'),BW,{span:2})],{h:300}));
      R.push(rij([cel(im?tek(im,BW-400,8200):par(''),BW,{span:2})],{h:im?0:4000}));
      D.push(par('',{voor:true}));D.push(tabel(g,R)); }

    /* ---- pagina 3: tracé ---- */
    { D.push(par(run('Tracé',{b:true,pt:12,kleur:TEAL}),{voor:true,sa:200}));
      const g=[BW],kg=bijlage('trace_geo'),im=kg?await beeld(kg.blob,kg.ann,2000):null,opm=String(Velden.waarde(S,'trace_opm')||'').trim();
      const R=[balk('Geografische weergave',g,8),rij([cel(im?tek(im,BW-300,10500):par(''),BW)],{h:im?0:6000})];
      if(opm)R.push(rij([cel(run(opm,{kleur:'111111'}),BW)]));
      D.push(tabel(g,R)); }

    /* ---- pagina 4: plattegrond ---- */
    if(uit('plattegrond')){const g=[BW],pl=bijlage('plattegrond'),im=pl?await beeld(pl.blob,pl.ann,2000):null;
      D.push(par('',{voor:true}));
      D.push(tabel(g,[balk('Plattegrond (indien beschikbaar)',g,8),rij([cel(im?tek(im,BW-300,10500):par(run(Velden.waarde(S,'plattegrond')==='nvt'?'NIET BESCHIKBAAR':'',{b:true,pt:12}),{jc:'center'}),BW)],{h:im?0:4000})]));}

    /* ---- buitentracé en binnentracé: twee kolommen, eerste vak met de tellers ---- */
    const bron=new Set(Object.values(S.bijlageBron||{}));
    const ROLNAAM={aansluit:'Aansluitpunt netwerk',invoer:'Invoer pand',begin:'Beginpunt / invoer'};
    let fnr=0;
    async function raster(kop,sectie,tel){
      const L2=fotos.filter(p=>(p.sectie||'buiten')===sectie&&!bron.has(p.id)).sort((a,b)=>(b.rol?1:0)-(a.rol?1:0));
      const cw=Math.floor(BW/2),g=[cw,BW-cw],vak=[par(tel.map((r,i)=>run(r,{pt:9,kleur:'111111'})+(i<tel.length-1?'<w:r><w:br/></w:r>':'')).join(''))];
      const cellen=[cel(vak.join(''),cw,{va:'top'})];
      for(const p of L2){fnr++;const im=await beeld(p.blob,p.ann);
        const cap=par(run(`Foto ${fnr}${p.rol&&ROLNAAM[p.rol]?' – '+ROLNAAM[p.rol]:''}`,{b:true,pt:8,kleur:'111111'})+(p.bijschrift?'<w:r><w:br/></w:r>'+run(p.bijschrift,{pt:8,kleur:'111111'}):''),{sb:60});
        cellen.push(cel((im?tek(im,cw-260,4300):par(''))+cap,cw,{va:'top'}));}
      if(cellen.length%2)cellen.push(cel('',cw));
      const R=[];for(let i=0;i<cellen.length;i+=2)R.push(rij([cellen[i],cellen[i+1]],{h:5600}));
      D.push(par('',{voor:true}));D.push(kop);D.push(tabel(g,R,{binnen:true}));}
    if(!Velden.onnet(S)&&uit('buiten_fotos'))await raster(par(run('Buitentracé',{b:true,i:true,serif:true,pt:12,kleur:'111111'}),{sa:200}),'buiten',
      [`Aantal meters buitentracé: ${V('buiten_meters')}`,`Aantal invoeringen: ${V('buiten_invoeringen')}`,`Aantal boringen/persingen: ${V('buiten_boringen')}`]);
    if(uit('binnen_fotos')){const st=String(Velden.waarde(S,'binnen_stroom')||'').trim();
      await raster(par(run('Binnentracé',{b:true,pt:10,kleur:TEAL}),{sa:160}),'binnen',
        [`Aantal meters binnentracé: ${V('binnen_meters')}`,`Nieuw aan te leggen kabelgoot: ${V('binnen_kabelgoot')}`,`Brandwerende doorvoeren: ${V('binnen_brandwerend')}`].concat(st?['',`Stroomvoorziening: ${st}`]:[]));}

    /* ---- V&G ontwerpnota ---- */
    if(uit('vg')){const it=((Velden.waarde(S,'vg')||{}).items)||{};
      const a1=Math.round(BW*.33),a2=420,a3=Math.round(BW*.30),g=[a1,a2,a3,BW-a1-a2-a3],kl=(t,w,o)=>cel(run(t,{pt:7.5,...o}),w);
      const R=[balk('V&G ontwerpnota',g,9.5),rij([cel(run('Aspect (aangekruiste aspecten zijn van toepassing)',{pt:7.5,b:true}),a1+a2,{span:2}),kl("Risico's",a3,{b:true}),kl('Afspraken / randvoorwaarden',g[3],{b:true})],{kop:true})];
      for(const grp of [...new Set(Velden.VG.map(a=>a.groep))]){R.push(rij([cel(run(grp,{b:true,pt:7.5}),BW,{span:4,fill:'F2F2F2'})]));
        for(const a of Velden.VG.filter(q=>q.groep===grp)){const o=it[a.id]||{},aan=!!o.aan,ri=o.risico!=null?o.risico:a.risico,af=o.afspraak!=null?o.afspraak:a.afspraak;
          R.push(rij([kl(a.aspect,a1,{b:aan,kleur:aan?'111111':INK}),cel(run(kruis(aan),{pt:10}),a2),kl(ri||'',a3,{kleur:'111111'}),kl(af||'',g[3],{kleur:'111111'})]));}}
      D.push(par('',{voor:true}));D.push(tabel(g,R,{binnen:true})); }

    /* ---- legenda ---- */
    if(uit('legenda')){const sw=Math.round(BW*.26),nw=Math.round(BW*.46),g=[sw,nw],R=[];
      for(const l of Legend.legendaItems()){let im=null;
        try{const pic=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(l.svg.replace('width="90" height="36"','width="270" height="108"')));
          const cv=document.createElement('canvas');cv.width=270;cv.height=108;const gg=cv.getContext('2d');gg.fillStyle='#fff';gg.fillRect(0,0,270,108);gg.drawImage(pic,0,0,270,108);
          const j=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));const id='rIm'+(media.length+1);media.push({id,naam:'image'+(media.length+1)+'.jpg',data:new Uint8Array(await j.arrayBuffer())});im={id,w:270,h:108};}catch(e){}
        R.push(rij([cel(im?tek(im,1500,600):par(''),sw),cel(run(l.naam,{pt:9.5}),nw)],{h:560}));}
      D.push(par(run('Legenda',{b:true,i:true,serif:true,pt:12,kleur:'111111'}),{voor:true,sa:160}));D.push(tabel(g,R,{binnen:true})); }

    /* ---- kop (logo) en voet (bedrijfsgegevens en paginanummer), zoals het sjabloon ---- */
    let logo=null;try{const r=await fetch(new URL('eurofiber-logo.jpg',BASE).href);if(r.ok){const d=new Uint8Array(await r.arrayBuffer());const im=await loadImg(new URL('eurofiber-logo.jpg',BASE).href);logo={d,w:im.naturalWidth,h:im.naturalHeight};}}catch(e){}
    const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    let kop='';
    if(logo){const hh=640,ww=Math.round(logo.w*hh/logo.h),sav=docPr;docPr=900;kop=tek({id:'rLogo',w:ww,h:hh},ww,hh,'left');docPr=sav;}
    const header=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${kop||par('')}</w:hdr>`;
    const vt=(regels)=>regels.map((t,i)=>run(t,{pt:7.5})+(i<regels.length-1?'<w:r><w:br/></w:r>':'')).join('');
    const vc=(inh,w,jc)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="BFBFBF"/></w:tcBorders></w:tcPr>${par(inh,{jc})}</w:tc>`;
    const pnr=`<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
    const f1=2600,f2=3400,f3=BW-f1-f2;
    const footer=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:tbl><w:tblPr><w:tblW w:w="${BW}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${f1}"/><w:gridCol w:w="${f2}"/><w:gridCol w:w="${f3}"/></w:tblGrid><w:tr>${vc(vt(['Safariweg 25-31','3605 MA, Maarssen','www.eurofiber.nl']),f1)}${vc(vt(['Kvk: 34134377','BTWnr: NL.8088.51.524 B 01','IBAN: NL90 ABNA 0569 2038 64']),f2)}${vc(pnr,f3,'right')}</w:tr></w:tbl>${par('')}</w:ftr>`;

    const body=D.join('')+`<w:sectPr><w:headerReference w:type="default" r:id="rKop"/><w:footerReference w:type="default" r:id="rVoet"/><w:pgSz w:w="${PW}" w:h="${PH}"/><w:pgMar w:top="1500" w:right="${MR}" w:bottom="1500" w:left="${ML}" w:header="560" w:footer="400" w:gutter="0"/></w:sectPr>`;
    const document_=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}</w:body></w:document>`;
    const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="${INK}"/><w:sz w:val="19"/><w:szCs w:val="19"/><w:lang w:val="nl-NL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Standaard"><w:name w:val="Normal"/></w:style><w:style w:type="table" w:default="1" w:styleId="StandaardTabel"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
    const rel=(id,type,doel)=>`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${doel}"/>`;
    const docRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rel('rStijl','styles','styles.xml')}${rel('rKop','header','header1.xml')}${rel('rVoet','footer','footer1.xml')}${media.map(m=>rel(m.id,'image','media/'+m.naam)).join('')}</Relationships>`;
    const kopRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${logo?rel('rLogo','image','media/logo.jpg'):''}</Relationships>`;
    const types=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
    const rootRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
    const nu=new Date().toISOString().replace(/\.\d+Z$/,'Z');
    const core=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x('Site survey '+(S.adres||''))}</dc:title><dc:creator>Zoofi</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${nu}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${nu}</dcterms:modified></cp:coreProperties>`;
    const e=new TextEncoder();
    const files=[{naam:'[Content_Types].xml',data:e.encode(types)},{naam:'_rels/.rels',data:e.encode(rootRels)},{naam:'docProps/core.xml',data:e.encode(core)},
      {naam:'word/document.xml',data:e.encode(document_)},{naam:'word/_rels/document.xml.rels',data:e.encode(docRels)},{naam:'word/styles.xml',data:e.encode(styles)},
      {naam:'word/header1.xml',data:e.encode(header)},{naam:'word/_rels/header1.xml.rels',data:e.encode(kopRels)},{naam:'word/footer1.xml',data:e.encode(footer)},
      ...(logo?[{naam:'word/media/logo.jpg',data:logo.d}]:[]),...media.map(m=>({naam:'word/media/'+m.naam,data:m.data}))];
    return zip(files);
  }
  const fileName=S=>(window.PdfDoc?PdfDoc.fileName(S):'Site survey.pdf').replace(/\.pdf$/i,'')+'.docx';
  async function prepare(surveyId){const S=await Store.surveys.get(surveyId),blob=await main(surveyId);return new File([blob],fileName(S),{type:MIME});}
  window.WordDoc={make:main,prepare,fileName,MIME};
})();
