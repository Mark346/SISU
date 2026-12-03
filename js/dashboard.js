/* Script van dashboard.html (apart bestand vanwege de Content Security Policy).
   Dashboard over het gebruik van de app. Masterbeheerder: alle bedrijven en accounts (te filteren op één bedrijf).
   Bedrijfsbeheerder: alleen zijn eigen bedrijf. De database controleert de toegang ook (supabase/10-dashboard.sql). */
const $=id=>document.getElementById(id),main=$('main');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls=k=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}};
const DAG=864e5,nu=()=>Date.now();
const SOORT={inloggen:'Ingelogd',schouw_nieuw:'Nieuwe schouw',foto:'Foto gemaakt',naar_afronding:'Naar afronding',klaar:'Op klaar gezet',document:'Document gemaakt',onedrive:'Opgeslagen in OneDrive',opnamebon:'Opnamebon gedownload',word:'Word gedownload'};
const ROL={beheerder_bedrijf:'Bedrijfsbeheerder',gebruiker:'Medewerker'};
const PER=[['7','7 dagen'],['30','30 dagen'],['90','Kwartaal'],['365','Jaar'],['alles','Alles']];
const nlD=t=>t?new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'}):'–';
const nlDT=t=>t?new Date(t).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
const ts=v=>{const t=v?Date.parse(v):NaN;return isFinite(t)?t:0;};
const getal=n=>Number(n||0).toLocaleString('nl-NL');

const ROLNU=ls('sisu.rol'),MASTER=ROLNU==='beheerder',EIGEN=ls('sisu.bedrijf');
let D=null,st={per:'30',bedrijf:MASTER?'':EIGEN,zoek:'',rolF:'',sort:'laatst',acc:null};

async function laad(){
  if(!window.Online||!Online.beschikbaar){main.innerHTML='<p class="note">Online werken is niet beschikbaar.</p>';return;}
  if(!MASTER&&!(ROLNU==='beheerder_bedrijf'&&EIGEN)){main.innerHTML='<div class="fb"><p><b>Geen toegang</b></p><p class="note">Het dashboard is er voor de masterbeheerder en de bedrijfsbeheerder.</p></div>';return;}
  const p=MASTER?null:EIGEN,db=Online.db,van=new Date(nu()-400*DAG).toISOString();
  const [b,a,s,f,act,fb]=await Promise.all([
    db.rpc('dash_bedrijven',{p_bedrijf:p}),db.rpc('dash_accounts',{p_bedrijf:p}),db.rpc('dash_schouwen',{p_bedrijf:p}),db.rpc('dash_fotos',{p_van:van,p_bedrijf:p}),
    (()=>{let q=db.from('activiteit').select('tijd,user_id,bedrijf_id,soort,schouw_id,extra').gte('tijd',van).order('tijd',{ascending:false}).limit(20000);if(p)q=q.eq('bedrijf_id',p);return q;})(),
    MASTER?db.from('feedback').select('id',{count:'exact',head:true}).eq('status','open'):Promise.resolve({count:0})]);
  const fout=[b,a,s,f,act].find(r=>r.error);
  if(fout){const m=fout.error.message||'';main.innerHTML=`<div class="fb"><p><b>Het dashboard kon niet laden.</b></p><p class="note">${/function|does not exist|activiteit/i.test(m)?'Voer eerst supabase/10-dashboard.sql uit in Supabase (SQL Editor → New query).':esc(m)}</p></div>`;return;}
  D={bedrijven:b.data||[],accounts:a.data||[],schouwen:s.data||[],fotos:f.data||[],act:act.data||[],feedback:fb.count||0};
  D.naam={};D.bedrijven.forEach(x=>D.naam[x.id]=x.naam);D.mail={};D.accounts.forEach(x=>D.mail[x.user_id]=x.email);
  teken();}

/* ---------- filters ---------- */
const vanaf=()=>st.per==='alles'?0:nu()-(+st.per)*DAG;
const inB=x=>!st.bedrijf||x.bedrijf_id===st.bedrijf;
const accInB=a=>!st.bedrijf||(a.bedrijven||[]).some(b=>b.bedrijf_id===st.bedrijf);
const statusVan=s=>s.gearchiveerd?'archief':s.status==='klaar'?'klaar':s.status==='afronding'?'afronding':'uitvoering';

function teken(){
  const v=vanaf(),S=D.schouwen.filter(inB),A=D.accounts.filter(accInB),ACT=D.act.filter(x=>inB(x)&&ts(x.tijd)>=v),F=D.fotos.filter(x=>inB(x)&&ts(x.dag)>=v-DAG);
  const telA=k=>ACT.filter(x=>x.soort===k).length;
  const actief=new Set([...ACT.map(x=>x.user_id),...A.filter(x=>ts(x.laatst_ingelogd)>=v).map(x=>x.user_id)].filter(Boolean));
  const nieuw=S.filter(x=>ts(x.aangemaakt)>=v),klaar=S.filter(x=>ts(x.klaar_op)>=v);
  const fotos=F.reduce((a,x)=>a+Number(x.aantal||0),0);
  const open=S.filter(x=>!x.gearchiveerd&&x.status!=='klaar');
  const obn=telA('opnamebon')+ACT.filter(x=>x.soort==='onedrive'&&x.extra&&x.extra.opnamebon).length;
  const sinds=D.act.length?D.act[D.act.length-1].tijd:null;
  const B=D.bedrijven.filter(x=>!st.bedrijf||x.id===st.bedrijf);
  const nooit=A.filter(x=>!x.laatst_ingelogd),uitn=B.reduce((a,x)=>a+Number(x.uitnodigingen_open||0),0),zonderOd=B.filter(x=>!x.onedrive);
  const lang=open.filter(x=>ts(x.bijgewerkt)<nu()-14*DAG);
  main.innerHTML=`
    <div class="dk">
      <div class="seg" role="group" aria-label="Periode">${PER.map(([k,l])=>`<button data-per="${k}" aria-pressed="${st.per===k}" class="${st.per===k?'on':''}">${l}</button>`).join('')}</div>
      ${MASTER?`<label class="rechts"><span class="sr-only">Bedrijf</span><select id="bSel" aria-label="Bedrijf"><option value="">Alle bedrijven</option>${D.bedrijven.map(b=>`<option value="${esc(b.id)}"${st.bedrijf===b.id?' selected':''}>${esc(b.naam)}</option>`).join('')}</select></label>`:`<span class="rechts"><span class="lb b">${esc(D.naam[EIGEN]||'Eigen bedrijf')}</span></span>`}
    </div>
    <p class="wit">${sinds?`Activiteit wordt bijgehouden sinds ${esc(nlD(sinds))}. Schouwen, foto's, accounts en logins tellen ook van daarvoor.`:'Activiteit wordt vanaf nu bijgehouden. Schouwen, foto\'s, accounts en logins tellen ook van daarvoor.'}</p>
    <div class="tegels">
      ${MASTER&&!st.bedrijf?tegel('Bedrijven',D.bedrijven.length,''):''}
      ${tegel('Accounts',A.length,`${A.filter(x=>ts(x.laatst_ingelogd)>=nu()-30*DAG).length} ingelogd (30 d)`)}
      ${tegel('Actief in periode',actief.size,'accounts')}
      ${tegel('Nieuwe schouwen',nieuw.length,`${open.length} nu open`)}
      ${tegel('Klaar',klaar.length,'in periode')}
      ${tegel("Foto's",fotos,'in periode')}
      ${tegel('Documenten',telA('document'),`${telA('onedrive')} naar OneDrive`)}
      ${tegel('Opnamebonnen',obn,'gemaakt of gedownload')}
    </div>
    <div class="twee">
      <section class="kaart grafiek"><h2>Schouwen per ${eenheid()}</h2>${grafiek(S,v)}<div class="leg"><span><i class="s"></i>Nieuw</span><span><i class="k"></i>Klaar</span></div></section>
      <section class="kaart"><h2>Aandacht</h2><div class="aand">
        ${sig('nooit',nooit.length,'accounts nog nooit ingelogd')}
        ${sig('uitn',uitn,'uitnodigingen nog niet gebruikt')}
        ${sig('lang',lang.length,'schouwen langer dan 14 dagen niet bijgewerkt')}
        ${sig('od',zonderOd.length,`${zonderOd.length===1?'bedrijf':'bedrijven'} zonder OneDrive-koppeling`)}
        ${MASTER?sig('fb',D.feedback,'feedback open'):''}
      </div><div id="sigUit"></div></section>
    </div>
    ${st.acc?accountDetail():''}
    ${MASTER&&!st.bedrijf?bedrijvenKaart(S):''}
    ${accountsKaart(A,ACT)}
    ${activiteitKaart(ACT,F)}`;
  bind();}
const tegel=(l,n,sub)=>`<div class="tg"><small>${esc(l)}</small><b>${getal(n)}</b>${sub?`<span>${esc(sub)}</span>`:''}</div>`;
const sig=(k,n,l)=>`<button data-sig="${k}" ${n?'':'disabled'}><b>${getal(n)}</b><span class="${n?'':'geen'}">${esc(l)}</span></button>`;

/* ---------- grafiek: nieuw en klaar per dag / week / maand ---------- */
const eenheid=()=>st.per==='7'||st.per==='30'?'dag':st.per==='alles'?'maand':'week';
function bakjes(v){const e=eenheid(),eind=nu();let start=v||Math.min(...D.schouwen.map(x=>ts(x.aangemaakt)||eind),eind-180*DAG);
  const L=[];const d=new Date(start);d.setHours(0,0,0,0);
  if(e==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7));}if(e==='maand')d.setDate(1);
  while(d.getTime()<=eind&&L.length<60){const a=d.getTime();if(e==='dag')d.setDate(d.getDate()+1);else if(e==='week')d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);L.push([a,d.getTime()]);}
  return L;}
function grafiek(S,v){const L=bakjes(v),tel=(k,a,b)=>S.filter(x=>{const t=ts(x[k]);return t>=a&&t<b;}).length;
  const N=L.map(([a,b])=>[tel('aangemaakt',a,b),tel('klaar_op',a,b)]),max=Math.max(1,...N.flat()),W=640,H=200,pl=28,pb=22,bw=(W-pl)/Math.max(1,L.length);
  const lab=t=>{const d=new Date(t);return eenheid()==='maand'?d.toLocaleDateString('nl-NL',{month:'short'}):d.toLocaleDateString('nl-NL',{day:'numeric',month:'numeric'});};
  const stap=Math.max(1,Math.ceil(L.length/8));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Nieuwe en klare schouwen per ${eenheid()}"><line class="as" x1="${pl}" y1="${H-pb}" x2="${W}" y2="${H-pb}"/>
    <text x="0" y="12">${max}</text><text x="0" y="${H-pb}">0</text>
    ${N.map(([n,k],i)=>{const x=pl+i*bw,h1=(H-pb-8)*n/max,h2=(H-pb-8)*k/max,w=Math.max(1,bw/2-2);
      return `<rect class="bs" x="${x+1}" y="${H-pb-h1}" width="${w}" height="${h1}"><title>${esc(lab(L[i][0]))}: ${n} nieuw</title></rect><rect class="bk" x="${x+1+w+1}" y="${H-pb-h2}" width="${w}" height="${h2}"><title>${esc(lab(L[i][0]))}: ${k} klaar</title></rect>${i%stap===0?`<text x="${x+1}" y="${H-6}">${esc(lab(L[i][0]))}</text>`:''}`;}).join('')}</svg>`;}

/* ---------- bedrijven ---------- */
function bedrijvenKaart(S){const actB={};D.act.forEach(x=>{if(x.bedrijf_id)actB[x.bedrijf_id]=Math.max(actB[x.bedrijf_id]||0,ts(x.tijd));});
  const rij=b=>{const L=S.filter(s=>s.bedrijf_id===b.id),c=k=>L.filter(s=>statusVan(s)===k).length,og=k=>L.filter(s=>s.opdrachtgever===k).length,
    laatst=Math.max(actB[b.id]||0,...L.map(s=>ts(s.bijgewerkt)),0);
    return `<tr class="kl" tabindex="0" data-bed="${esc(b.id)}"><td><b>${esc(b.naam)}</b><br><small>sinds ${esc(nlD(b.gemaakt))}</small></td><td class="n">${getal(b.accounts)}</td><td class="n">${c('uitvoering')}</td><td class="n">${c('afronding')}</td><td class="n">${c('klaar')}</td><td class="n">${og('BAM')} / ${og('Circet')}</td><td>${b.onedrive?'<span class="lb ja">Gekoppeld</span>':'<span class="lb nee">Nee</span>'}</td><td>${laatst?esc(nlDT(laatst)):'–'}</td></tr>`;};
  return `<section class="kaart"><h2>Bedrijven</h2><p class="sub">Klik op een bedrijf om het dashboard op dat bedrijf te filteren.</p><div class="tw"><table class="dt"><thead><tr><th>Bedrijf</th><th class="n">Accounts</th><th class="n">Uitvoering</th><th class="n">Afronding</th><th class="n">Klaar</th><th class="n">BAM / Circet</th><th>OneDrive</th><th>Laatste activiteit</th></tr></thead><tbody>${D.bedrijven.map(rij).join('')}</tbody></table></div></section>`;}

/* ---------- accounts ---------- */
function accountsKaart(A,ACT){const nAct={};ACT.forEach(x=>{if(x.user_id)nAct[x.user_id]=(nAct[x.user_id]||0)+1;});
  const nS={};D.act.filter(x=>x.soort==='schouw_nieuw').forEach(x=>nS[x.user_id]=(nS[x.user_id]||0)+1);
  const q=st.zoek.trim().toLowerCase();
  let L=A.filter(a=>(!q||String(a.email||'').toLowerCase().includes(q)||(a.bedrijven||[]).some(b=>String(b.naam||'').toLowerCase().includes(q)))
    &&(!st.rolF||(st.rolF==='master'?a.master:st.rolF==='nooit'?!a.laatst_ingelogd:(a.bedrijven||[]).some(b=>b.rol===st.rolF))));
  const k={laatst:a=>-ts(a.laatst_ingelogd),email:a=>String(a.email||''),aangemaakt:a=>-ts(a.aangemaakt),act:a=>-(nAct[a.user_id]||0)}[st.sort];
  L=L.slice().sort((x,y)=>{const a=k(x),b=k(y);return typeof a==='string'?a.localeCompare(b):a-b;});
  const th=(s,l,cls)=>`<th class="${cls||''}"><button data-sort="${s}" aria-pressed="${st.sort===s}">${l}${st.sort===s?' ▾':''}</button></th>`;
  return `<section class="kaart"><h2>Accounts (${L.length})</h2>
    <div class="dk"><input class="zk" id="zk" type="search" placeholder="Zoek op e-mail of bedrijf" aria-label="Zoek op e-mail of bedrijf" value="${esc(st.zoek)}">
      <select id="rolF" aria-label="Filter op rol"><option value="">Alle rollen</option>${MASTER?'<option value="master">Masterbeheerder</option>':''}<option value="beheerder_bedrijf">Bedrijfsbeheerder</option><option value="gebruiker">Medewerker</option><option value="nooit">Nooit ingelogd</option></select>
      <span class="rechts"><button class="btn" id="csvA">Accounts naar Excel (.csv)</button></span></div>
    <div class="tw"><table class="dt"><thead><tr>${th('email','E-mail')}<th>Bedrijf en rol</th>${th('aangemaakt','Aangemaakt')}${th('laatst','Laatst ingelogd')}<th class="n">Nieuwe schouwen</th>${th('act','Activiteit (periode)','n')}</tr></thead>
    <tbody>${L.map(a=>`<tr class="kl" tabindex="0" data-acc="${esc(a.user_id)}"><td><b>${esc(a.email||'–')}</b></td><td>${a.master?'<span class="lb m">Masterbeheerder</span>':''}${(a.bedrijven||[]).map(b=>`<span class="lb${b.rol==='beheerder_bedrijf'?' b':''}">${esc(b.naam)} · ${esc(ROL[b.rol]||b.rol)}</span>`).join('')||(a.master?'':'<small>geen bedrijf</small>')}</td>
      <td>${esc(nlD(a.aangemaakt))}</td><td>${a.laatst_ingelogd?esc(nlDT(a.laatst_ingelogd)):'<span class="lb nee">Nooit</span>'}</td><td class="n">${getal(nS[a.user_id])}</td><td class="n">${getal(nAct[a.user_id])}</td></tr>`).join('')||'<tr><td colspan="6">Geen accounts gevonden.</td></tr>'}</tbody></table></div></section>`;}
function accountDetail(){const a=D.accounts.find(x=>x.user_id===st.acc);if(!a)return '';const L=D.act.filter(x=>x.user_id===a.user_id).slice(0,100);
  const tel={};D.act.filter(x=>x.user_id===a.user_id&&ts(x.tijd)>=vanaf()).forEach(x=>tel[x.soort]=(tel[x.soort]||0)+1);
  return `<section class="kaart det" id="accDet"><button class="x" id="accX">Sluiten</button><h2>${esc(a.email||'Account')}</h2>
    <p class="sub">Aangemaakt ${esc(nlD(a.aangemaakt))} · laatst ingelogd ${esc(nlDT(a.laatst_ingelogd))}${(a.bedrijven||[]).map(b=>' · '+esc(b.naam)+' ('+esc(ROL[b.rol]||b.rol)+')').join('')}</p>
    <p>${Object.keys(SOORT).filter(k=>tel[k]).map(k=>`<span class="lb">${esc(SOORT[k])}: ${tel[k]}</span>`).join('')||'<small>Geen activiteit in deze periode.</small>'}</p>
    <ul class="tl">${L.map(x=>`<li><time>${esc(nlDT(x.tijd))}</time><span>${esc(SOORT[x.soort]||x.soort)}${x.bedrijf_id&&D.naam[x.bedrijf_id]&&!st.bedrijf?' · '+esc(D.naam[x.bedrijf_id]):''}${x.schouw_id?' · '+esc(adres(x.schouw_id)):''}</span></li>`).join('')||'<li>Nog geen activiteit vastgelegd.</li>'}</ul></section>`;}
const adres=id=>{const s=D.schouwen.find(x=>x.id===id);return s&&s.adres?s.adres:'schouw';};

/* ---------- activiteit ---------- */
function activiteitKaart(ACT,F){const tel={};ACT.forEach(x=>tel[x.soort]=(tel[x.soort]||0)+1);
  const hm=Array.from({length:7},()=>Array(24).fill(0));ACT.forEach(x=>{const d=new Date(x.tijd);hm[(d.getDay()+6)%7][d.getHours()]++;});const mx=Math.max(1,...hm.flat());
  const niv=n=>!n?'':n/mx>.75?'a4':n/mx>.5?'a3':n/mx>.25?'a2':'a1';
  const top=(f,lab)=>{const m={};ACT.forEach(x=>{const k=f(x);if(k)m[k]=(m[k]||0)+1;});F.forEach(x=>{const k=f({user_id:x.door,bedrijf_id:x.bedrijf_id});if(k)m[k]=(m[k]||0)+Number(x.aantal||0);});
    return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>`<li><span>${esc(lab(k))}</span><b>${getal(n)}</b></li>`).join('')||'<li><span>Nog niets.</span></li>';};
  const dagen=['ma','di','wo','do','vr','za','zo'];
  return `<section class="kaart"><h2>Activiteit</h2><div class="twee">
    <div><table class="dt"><thead><tr><th>Wat</th><th class="n">Aantal</th></tr></thead><tbody>${Object.keys(SOORT).map(k=>`<tr><td>${esc(SOORT[k])}</td><td class="n">${getal(k==='foto'?Math.max(tel.foto||0,F.reduce((a,x)=>a+Number(x.aantal||0),0)):tel[k])}</td></tr>`).join('')}</tbody></table>
      <p><button class="btn" id="csvAct">Activiteit naar Excel (.csv)</button></p></div>
    <div><h2>Wanneer</h2><div class="hm" role="img" aria-label="Activiteit per dag en uur"><span></span>${Array.from({length:24},(_,u)=>`<span>${u%6===0?u:''}</span>`).join('')}
      ${hm.map((r,d)=>`<span>${dagen[d]}</span>`+r.map((n,u)=>`<i class="${niv(n)}" title="${dagen[d]} ${u}:00 · ${n}"></i>`).join('')).join('')}</div>
      <div class="twee"><div><h2>Top bedrijven</h2><ul class="top">${top(x=>x.bedrijf_id,k=>D.naam[k]||'onbekend')}</ul></div><div><h2>Top accounts</h2><ul class="top">${top(x=>x.user_id,k=>D.mail[k]||'onbekend')}</ul></div></div></div>
  </div></section>`;}

/* ---------- export ---------- */
function csv(naam,rijen){const c=v=>{const s=String(v==null?'':v);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const b=new Blob(['﻿'+rijen.map(r=>r.map(c).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=naam;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
const stamp=()=>new Date().toISOString().slice(0,10);

function bind(){
  main.querySelectorAll('[data-per]').forEach(b=>b.addEventListener('click',()=>{st.per=b.dataset.per;teken();}));
  if($('bSel'))$('bSel').addEventListener('change',e=>{st.bedrijf=e.target.value;teken();});
  main.querySelectorAll('[data-bed]').forEach(r=>{const go=()=>{st.bedrijf=r.dataset.bed;teken();window.scrollTo({top:0,behavior:'smooth'});};r.addEventListener('click',go);r.addEventListener('keydown',e=>{if(e.key==='Enter')go();});});
  main.querySelectorAll('[data-acc]').forEach(r=>{const go=()=>{st.acc=r.dataset.acc;teken();const d=$('accDet');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});};r.addEventListener('click',go);r.addEventListener('keydown',e=>{if(e.key==='Enter')go();});});
  if($('accX'))$('accX').addEventListener('click',()=>{st.acc=null;teken();});
  main.querySelectorAll('[data-sort]').forEach(b=>b.addEventListener('click',()=>{st.sort=b.dataset.sort;teken();}));
  if($('zk')){let t=null;$('zk').addEventListener('input',e=>{clearTimeout(t);t=setTimeout(()=>{st.zoek=e.target.value;teken();const z=$('zk');z.focus();z.setSelectionRange(z.value.length,z.value.length);},250);});}
  if($('rolF')){$('rolF').value=st.rolF;$('rolF').addEventListener('change',e=>{st.rolF=e.target.value;teken();});}
  main.querySelectorAll('[data-sig]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.sig;
    if(k==='fb'){location.href='feedback.html';return;}
    if(k==='nooit'){st.rolF='nooit';teken();const z=$('zk');if(z)z.scrollIntoView({behavior:'smooth',block:'center'});return;}
    const S=D.schouwen.filter(inB),B=D.bedrijven.filter(x=>!st.bedrijf||x.id===st.bedrijf),uit=$('sigUit');
    const L=k==='lang'?S.filter(x=>!x.gearchiveerd&&x.status!=='klaar'&&ts(x.bijgewerkt)<nu()-14*DAG).map(x=>`${x.adres||'schouw'} · ${D.naam[x.bedrijf_id]||''} · ${nlD(x.bijgewerkt)}`)
      :k==='od'?B.filter(x=>!x.onedrive).map(x=>x.naam):B.filter(x=>Number(x.uitnodigingen_open)).map(x=>`${x.naam}: ${x.uitnodigingen_open}`);
    uit.innerHTML=`<ul class="tl">${L.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul>`;}));
  if($('csvA'))$('csvA').addEventListener('click',()=>{const nAct={};D.act.filter(x=>ts(x.tijd)>=vanaf()).forEach(x=>nAct[x.user_id]=(nAct[x.user_id]||0)+1);
    csv(`zoofi-accounts-${stamp()}.csv`,[['E-mail','Masterbeheerder','Bedrijven en rollen','Aangemaakt','Laatst ingelogd','Activiteit (periode)']].concat(D.accounts.filter(accInB).map(a=>[a.email,a.master?'ja':'',(a.bedrijven||[]).map(b=>b.naam+' ('+(ROL[b.rol]||b.rol)+')').join(', '),nlD(a.aangemaakt),a.laatst_ingelogd?nlDT(a.laatst_ingelogd):'nooit',nAct[a.user_id]||0])));});
  if($('csvAct'))$('csvAct').addEventListener('click',()=>{const v=vanaf();
    csv(`zoofi-activiteit-${stamp()}.csv`,[['Tijd','Wat','Account','Bedrijf','Schouw']].concat(D.act.filter(x=>inB(x)&&ts(x.tijd)>=v).map(x=>[new Date(x.tijd).toLocaleString('nl-NL'),SOORT[x.soort]||x.soort,D.mail[x.user_id]||'',D.naam[x.bedrijf_id]||'',x.schouw_id?adres(x.schouw_id):''])));});}

laad().catch(e=>{main.innerHTML=`<p class="melding fout">${esc(e&&e.message||e)}</p>`;});
