/* Script van origineel.html (apart bestand vanwege de Content Security Policy). */
{
const BR='#943a22',GR='#3bdc5a',TE='#0d7380',YE='#ffe600';let OR='#ff6a13';
const ITEMS={hh_n:{l:'Nieuwe handhole',sh:'sq',f:BR,s:GR,g:'Nieuw'},kp_n:{l:'Nieuwe koppeling',sh:'ci',f:BR,s:GR,g:'Nieuw'},
 inv:{l:'Invoering (gat boren)',sh:'ci',f:BR,s:GR,t:'IN',g:'Nieuw'},brw:{l:'Invoer brandwerend',sh:'ci',f:BR,s:GR,dash:1,g:'Nieuw'},
 gmb:{l:'Boring met mantelbuis',sh:'ci',f:BR,s:GR,t:'GmB',g:'Boring / persing'},gzb:{l:'Boring zonder buis',sh:'ci',f:BR,s:GR,t:'GzB',g:'Boring / persing'},
 per:{l:'Persing',sh:'ci',f:BR,s:GR,t:'P',g:'Boring / persing'},lmb:{l:'Leggen mantelbuis',sh:'ci',f:BR,s:GR,t:'L',g:'Boring / persing'},bb:{l:'Boogboring',sh:'ci',f:BR,s:GR,t:'BB',g:'Boring / persing'},
 hh_b:{l:'Bestaande handhole',sh:'sq',f:TE,s:YE,g:'Bestaand'},kp_b:{l:'Bestaande koppeling',sh:'ci',f:TE,s:YE,g:'Bestaand'},
 srv:{l:'Serverkast',sh:'rc',f:'#fff',s:GR,g:'Binnen'},fdb:{l:'FDB lasbox',sh:'rc',f:BR,s:GR,t:'FDB',g:'Binnen'}};
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- opslag (IndexedDB) ---------- */
let db;
const openDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('schouw',1);r.onupgradeneeded=()=>{r.result.createObjectStore('projects',{keyPath:'id'});r.result.createObjectStore('blobs');};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
const st=(store,mode,fn)=>new Promise((res,rej)=>{const t=db.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});
const getAll=()=>st('projects','readonly',s=>s.getAll());
const putProj=p=>{p.updated=Date.now();return st('projects','readwrite',s=>s.put(p));};
const delProj=id=>st('projects','readwrite',s=>s.delete(id));
const putBlob=(k,b)=>st('blobs','readwrite',s=>s.put(b,k));
const getBlob=k=>st('blobs','readonly',s=>s.get(k));
const delBlob=k=>st('blobs','readwrite',s=>s.delete(k));
const urls={};
async function url(k){if(!k)return'';if(!urls[k]){const b=await getBlob(k);urls[k]=b?URL.createObjectURL(b):'';}return urls[k];}
async function shrink(file,max=1600){const img=await loadImg(URL.createObjectURL(file));const sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);return new Promise(r=>c.toBlob(r,'image/jpeg',.82));}
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
let saveT=null;const save=()=>{clearTimeout(saveT);const c=cur;saveT=setTimeout(()=>{saveT=null;if(c)putProj(c);},300);};

/* ---------- symbolen ---------- */
function sym(it,cx,cy,s,num){let o='';const I=ITEMS[it],r=10*s;
 if(!I){if(num)o+=`<circle cx="${cx}" cy="${cy}" r="${11*s}" fill="#fff" stroke="${OR}" stroke-width="${3.2*s}"/><text x="${cx}" y="${cy+4*s}" font-size="${11.5*s}" font-weight="700" text-anchor="middle" fill="#1b1b1b" font-family="Barlow,sans-serif">${num}</text>`;
  else o+=`<circle cx="${cx}" cy="${cy}" r="${5*s}" fill="#fff" stroke="#1b1b1b" stroke-width="${1.8*s}"/>`;return o;}
 const sw=2.4*s;
 if(I.sh==='sq')o+=`<rect x="${cx-r}" y="${cy-r}" width="${2*r}" height="${2*r}" fill="${I.f}" stroke="${I.s}" stroke-width="${sw}"/>`;
 else if(I.sh==='rc')o+=`<rect x="${cx-r*.8}" y="${cy-r*1.15}" width="${1.6*r}" height="${2.3*r}" fill="${I.f}" stroke="${I.s}" stroke-width="${sw}"/>`;
 else o+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${I.f}" stroke="${I.s}" stroke-width="${sw}" ${I.dash?`stroke-dasharray="${2*s} ${1.5*s}"`:''}/>`;
 if(I.t)o+=`<text x="${cx}" y="${cy+(I.t.length>2?3:4)*s}" font-size="${(I.t.length>2?7.5:11)*s}" font-weight="700" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif">${I.t}</text>`;
 if(num)o+=`<circle cx="${cx+r*.95}" cy="${cy-r*.95}" r="${7.5*s}" fill="${OR}" stroke="#fff" stroke-width="${1.6*s}"/><text x="${cx+r*.95}" y="${cy-r*.95+3.3*s}" font-size="${9.5*s}" font-weight="700" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif">${num}</text>`;
 return o;}
const icon=(it,num,w=40,h=34)=>`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${sym(it,w/2-(ITEMS[it]&&num?3:0),h/2+(ITEMS[it]&&num?3:0),1,num)}</svg>`;
const endKind=p=>{const P=cur&&cur.pts;if(!P||P.length<2)return'';return p===P[0]?'net':p===P[P.length-1]?'pand':'';};
const END={net:'Aansluiting netwerk',pand:'Invoer pand'};
const label=p=>ITEMS[p.it]?.l||END[endKind(p)]||(p.photo?'Fotopunt':'Routepunt');
function endSym(k,x,y,s){if(k==='net')return`<circle cx="${x}" cy="${y}" r="${9*s}" fill="#1d2529" stroke="#fff" stroke-width="${2.2*s}"/><circle cx="${x}" cy="${y}" r="${3.4*s}" fill="#ff6a13"/>`;
 const r=9*s;return`<path d="M${x} ${y-r*1.15} L${x+r} ${y-r*.2} L${x+r} ${y+r} L${x-r} ${y+r} L${x-r} ${y-r*.2}Z" fill="#1d2529" stroke="#fff" stroke-width="${2*s}" stroke-linejoin="round"/><rect x="${x-r*.32}" y="${y+r*.15}" width="${r*.64}" height="${r*.85}" fill="#ff6a13"/>`;}
function endTag(k,x,y,s){const txt=k==='net'?'Netwerk':'Pand',fs=10.5*s,w=(txt.length*5.6+10)*s,h=15*s;let tx=x+13*s,ty=y-22*s;if(tx+w>cur.W-2)tx=x-13*s-w;if(ty<2)ty=y+8*s;
 return`<rect x="${tx}" y="${ty}" width="${w}" height="${h}" rx="${3*s}" fill="#1d2529" fill-opacity=".9"/><text x="${tx+5*s}" y="${ty+11*s}" font-size="${fs}" font-weight="600" fill="#fff" font-family="Barlow,sans-serif">${txt}</text>`;}

/* ---------- geometrie & gps ---------- */
const cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cd=(a,b)=>{const q=b[0]**2+b[1]**2;return[(a[0]*b[0]+a[1]*b[1])/q,(a[1]*b[0]-a[0]*b[1])/q];};
let T=null;
function solve(){let A=cur.anchors.filter(a=>a.la!=null),via='gps';if(A.length<2){if(cur.addrFit&&cur.addrFit.v){A=cur.addrFit.v;via='adres';}else{T=null;return;}}
 const la0=A[0].la,lo0=A[0].lo,cl=Math.cos(la0*Math.PI/180),toEN=(la,lo)=>[(lo-lo0)*cl*111320,(la-la0)*110540];
 const Q=A.map(a=>({a:[a.x,-a.y],b:toEN(a.la,a.lo)}));
 const m=cd([Q[1].b[0]-Q[0].b[0],Q[1].b[1]-Q[0].b[1]],[Q[1].a[0]-Q[0].a[0],Q[1].a[1]-Q[0].a[1]]);
 if(!isFinite(m[0])){T=null;return;}const z=cm(m,Q[0].a),t=[Q[0].b[0]-z[0],Q[0].b[1]-z[1]];
 T={via,m,t,scale:Math.hypot(...m),rot:Math.atan2(m[1],m[0])*180/Math.PI,toEN,
  toLL:(e,n)=>[la0+n/110540,lo0+e/(cl*111320)],
  err:Q.slice(2).map(q=>{const w=cm(m,q.a);return Math.hypot(w[0]+t[0]-q.b[0],w[1]+t[1]-q.b[1]);})};}
const img2ll=(x,y)=>{const z=cm(T.m,[x,-y]);return T.toLL(z[0]+T.t[0],z[1]+T.t[1]);};
const ll2img=(la,lo)=>{const[e,n]=T.toEN(la,lo),a=cd([e-T.t[0],n-T.t[1]],T.m);return[a[0],-a[1]];};
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function meters(){if(!T)return null;let s=0;const o=[0];for(let i=1;i<cur.pts.length;i++){s+=len(cur.pts[i-1],cur.pts[i])*T.scale;o.push(s);}return o;}
let gps=null,watch=null,gpsErr='',gpsListeners=[];
function gpsOn(){if(watch!==null)return;if(!navigator.geolocation){gpsErr='Deze browser heeft geen gps';return;}
 watch=navigator.geolocation.watchPosition(p=>{gps={la:p.coords.latitude,lo:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};gpsErr='';gpsListeners.forEach(f=>f(gps));if(view==='proj'){drawHead();drawMap();navOnGps();}},
  e=>{gpsErr=e.code===1?'Geen toestemming voor locatie. Zet locatie aan voor deze site in je instellingen.':'Gps niet beschikbaar ('+e.message+')';gpsListeners.forEach(f=>f(null));if(view==='proj')drawHead();},{enableHighAccuracy:true,maximumAge:2000,timeout:20000});}
function gpsOff(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;gps=null;}

/* ---------- toestand ---------- */
let editRoute=false,trace=null,progScroll=false,wiz=null,ghost=null,pendingAdd=null,view='home',cur=null,drawUrl='',mask=null,sel=null,addMode=false,snap=true,zoom=1,follow=false,hist=[],placeHere=false;
const push=()=>{hist.push(JSON.stringify(cur.pts));hist.length>50&&hist.shift();};
function nums(){let n=0;const m={};cur.pts.forEach(p=>{if(p.photo)m[p.id]=++n;});return m;}

/* ---------- start ---------- */
async function init(){applyContrast();try{db=await openDB();}catch(e){app.innerHTML='<p class="sec warn">Opslag niet beschikbaar in deze browser (privémodus?).</p>';return;}
 navigator.storage?.persist?.();
 const all=await getAll();if(!all.length&&!localStorage.getItem('demoMade')){await makeDemo();localStorage.setItem('demoMade','1');}
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
 home();}
async function makeDemo(){try{const b=await (await fetch('voorbeeld-tekening.jpg')).blob();const k='d_'+uid();await putBlob(k,b);
 const pts=[[400,466,'hh_n','Nieuw te leggen DB7 vanuit nieuwe handhole uit ander project.'],[349,416,'','Nieuw te leggen DB7.'],[319,390,'',''],[271,345,'','Nieuw te leggen DB7.'],[234,297,'',''],[200,249,'','Nieuw te leggen DB7.'],[163,200,'','Nieuw te leggen DB7.'],[143,170,'',''],[124,179,'kp_n','Nieuw te leggen DB7 en nieuw te plaatsen buiskoppeling en nieuw te leggen DB2.'],[96,188,'inv','Nieuw te leggen DB2 en hier komt de invoering door middel van een gat te boren.'],[54,173,'srv','Nieuw te plaatsen ODF-lade op hoogte 1 HE.']].map(a=>({id:uid(),x:a[0],y:a[1],it:a[2],c:a[3],photo:''}));
 await putProj({id:uid(),name:'Voorbeeld – Opaallaan 372',addr:'Hoofddorp · HFD0388',sid:'SID000892476',draw:k,W:429,H:640,pts,anchors:[],created:Date.now()});}catch(e){}}

/* ---------- home ---------- */
let showArch=false;const fotos=n=>n+(n===1?' foto':" foto's");
async function home(){view='home';stopSensors();document.body.classList.remove('indoor');cur=null;gpsOff();hist=[];ends=null;document.body.classList.remove('wiz','trace','ends');
 const V2=ls.get('v2',false);document.body.classList.toggle('v2',V2);
 const all=(await getAll()).filter(p=>!!p.v2===V2).sort((a,b)=>b.updated-a.updated),act=all.filter(p=>!p.archived),arc=all.filter(p=>p.archived);
 const th={};await Promise.all(all.map(async p=>th[p.id]=await url(p.draw)));
 const row=p=>`<div class="proj" data-p="${p.id}"><div class="th">${th[p.id]?`<img src="${th[p.id]}" alt="">`:''}</div><div><b>${esc(p.name)}</b><span>${esc(p.addr)}${p.addr?' · ':''}${p.pts.length} punten · ${fotos(p.pts.filter(q=>q.photo).length)} · ${new Date(p.updated).toLocaleDateString('nl-NL')}</span></div><button class="btn more" data-m="${p.id}" aria-label="Opties voor ${esc(p.name)}">⋯</button></div>`;
 const row2=p=>`<div class="card2" data-p="${p.id}"><div class="th2">${th[p.id]?`<img src="${th[p.id]}" alt="">`:''}</div><div class="cb"><b>${esc(p.name)}</b><span>${esc(p.addr)||'&nbsp;'}</span><span>${p.pts.length?p.pts.length+' punten · '+fotos(p.pts.filter(q=>q.photo).length):'Nog geen route'}</span></div><button class="more2" data-m="${p.id}" aria-label="Opties voor ${esc(p.name)}">⋯</button></div>`;
 if(V2){app.innerHTML=`<div class="h2top"><div><a class="hubL" href="opties.html">‹ Opties</a><br><span class="tag">Nieuw ontwerp · proef</span><h1>Buitentracé</h1></div><button class="pill ghost" id="v1B">Oud ontwerp</button></div>
 <div class="sec2"><button class="big2" id="newP"><span>＋</span>Nieuwe tekening</button>
 <div class="grid2">${act.map(row2).join('')}</div>${act.length?'':'<p class="note">Nog geen projecten in het nieuwe ontwerp. Begin met een foto of PDF van de tekening.</p>'}
 ${arc.length?`<button class="pill ghost" id="arcT" style="margin-top:16px">${showArch?'▾':'▸'} Archief (${arc.length})</button>${showArch?`<div class="grid2">${arc.map(row2).join('')}</div>`:''}`:''}
 <p class="note">Proefversie: alleen het buitentracé, zonder gps. Projecten hier staan los van het oude ontwerp.</p></div>`;
  $('v1B').onclick=()=>{ls.set('v2',false);home();};}
 else{ app.innerHTML=`<div class="top"><a class="hubL" href="opties.html">‹ Opties</a><small>Schouw · veldtest</small><h1>Projecten</h1></div>
 <div class="sec"><button class="btn pri" id="newP" style="width:100%">+ Nieuw project</button>
 ${act.map(row).join('')||'<p class="note" style="margin-top:14px">Geen actieve projecten.</p>'}
 ${arc.length?`<button class="btn" id="arcT" style="width:100%;margin-top:16px">${showArch?'▾':'▸'} Archief (${arc.length})</button>${showArch?`<div class="arch">${arc.map(row).join('')}</div>`:''}`:''}
 <p class="note" style="margin-top:20px">Alles wordt alleen op deze telefoon bewaard, in de opslag van de app. Tip: zet de app op je beginscherm via Delen → "Zet op beginscherm".</p></div>
 <div class="sec"><button class="btn" id="v2B" style="width:100%">✨ Nieuw ontwerp uitproberen</button></div>`;$('v2B').onclick=()=>{ls.set('v2',true);home();};}
 $('newP').onclick=newProject;$('arcT')&&($('arcT').onclick=()=>{showArch=!showArch;home();});
 app.querySelectorAll('[data-p]').forEach(e=>e.onclick=ev=>{if(ev.target.closest('[data-m]'))return;openProject(e.dataset.p);});
 app.querySelectorAll('[data-m]').forEach(e=>e.onclick=()=>projActions(all.find(p=>p.id===e.dataset.m)));}
function projActions(p){const n=p.pts.filter(q=>q.photo).length,b=$('sheetBody');
 b.innerHTML=`<h2 style="font-size:22px">${esc(p.name)}</h2><p class="note">${p.pts.length} punten · ${fotos(n)}${p.archived?' · gearchiveerd':''}</p>
 <div class="meth" style="margin-top:12px">${n?`<button class="btn" id="aSh"><b>Foto's bewaren op telefoon</b><small>Via delen: kies "Bewaar afbeeldingen" (iPhone) of "Opslaan" (Android).</small></button>`:''}
 <button class="btn" id="aArc"><b>${p.archived?'Terugzetten uit archief':'Archiveren'}</b><small>${p.archived?'Het project komt weer bij de actieve projecten.':'Het project verdwijnt uit de lijst, maar blijft met alle foto\'s bewaard.'}</small></button>
 <button class="btn red" id="aDel"><b>Verwijderen</b><small>Tekening, punten en ${fotos(n)} worden uit de app gewist. Foto's die je uit je galerij hebt gekozen, blijven daar gewoon staan.</small></button></div>
 <p class="note warn" id="conf"></p><div class="row2"><button class="btn dk" id="aClose">Sluiten</button></div>`;
 $('sheet').hidden=false;$('aClose').onclick=closeSheet;
 $('aSh')&&($('aSh').onclick=()=>sharePhotos(p));
 $('aArc').onclick=async()=>{p.archived=!p.archived;await putProj(p);closeSheet();if(p.archived)showArch=false;home();};
 let armed=false;$('aDel').onclick=async()=>{if(!armed){armed=true;$('aDel').querySelector('b').textContent='Zeker weten? Tik nog een keer';$('conf').textContent=n?'Tip: bewaar eerst de foto\'s of maak het rapport als PDF.':'';return;}
  await deleteProject(p);closeSheet();home();};}
async function deleteProject(p){clearTimeout(saveT);saveT=null;if(p.indoor)for(const h of p.indoor.haltes)for(const k of h.fotos)await delBlob(k).catch(()=>{});for(const q of p.pts)if(q.photo){await delBlob(q.photo).catch(()=>{});if(urls[q.photo]){URL.revokeObjectURL(urls[q.photo]);delete urls[q.photo];}}
 await delBlob(p.draw).catch(()=>{});await delProj(p.id);}
async function sharePhotos(p){const N={};let n=0;p.pts.forEach(q=>{if(q.photo)N[q.id]=++n;});const files=[];
  for(const q of p.pts)if(q.photo){const b=await getBlob(q.photo);if(b)files.push(new File([b],`${(p.sid||p.name).replace(/[^\w-]+/g,'_')}_foto${String(N[q.id]).padStart(2,'0')}.jpg`,{type:'image/jpeg'}));}
 if(p.indoor){let j=0;for(const h of p.indoor.haltes)for(const k of h.fotos){const b=await getBlob(k);j++;if(b)files.push(new File([b],`${(p.sid||p.name).replace(/[^\w-]+/g,'_')}_binnen_halte${h.nummer}_foto${String(j).padStart(2,'0')}.jpg`,{type:'image/jpeg'}));}}
 if(!files.length)return toast('Geen foto\'s gevonden');
 if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:p.name});}catch(e){}return;}
 for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();await sleep(300);}}
function newProject(){let draw=null,pdoc=null;
 const body=$('sheetBody');body.innerHTML=`<h2 style="font-size:22px">Nieuw project</h2>
 <label for="pn">Naam / adres</label><input id="pn" placeholder="bv. Opaallaan 372"><label for="pa">Plaats / gebouw</label><input id="pa" placeholder="bv. Hoofddorp · HFD0388"><label for="ps">Projectnummer (optioneel)</label><input id="ps">
 <span class="lab">Tekening</span><div class="ph"><div class="th" id="dTh">geen</div><div class="col"><label class="btn" for="fDraw" style="margin:0;color:var(--ink)">Foto, screenshot of PDF kiezen</label><span class="note" id="dNote">Een screenshot van alleen de kaart werkt het best.</span></div></div>
 <div id="pdfPages"></div>
 <div class="row2"><button class="btn" id="pc">Annuleren</button><button class="btn pri" id="pok">Aanmaken</button></div>`;
 $('sheet').hidden=false;$('pc').onclick=closeSheet;
 $('fDraw').value='';$('fDraw').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  if(f.type==='application/pdf'){$('dNote').textContent='PDF laden…';try{await pickPdfPage(f,async(b,n)=>{draw=b;showDraw(b);try{pdoc=await readSisu(f,n,2.5);if(pdoc.adres||pdoc.projectnummer){if(!$('pn').value)$('pn').value=pdoc.adres||'';if(!$('pa').value)$('pa').value=[pdoc.plaats,pdoc.gebouwnaam].filter(Boolean).join(' · ');if(!$('ps').value)$('ps').value=pdoc.projectnummer||'';$('dNote').textContent='Tekening gekozen. Gegevens uit het SISU-document ingevuld.';}}catch(e){}});}catch(err){$('dNote').textContent='PDF kon niet worden gelezen.';}}
  else{draw=await shrink(f,2400);showDraw(draw);}};
 function showDraw(b){$('dTh').innerHTML=`<img src="${URL.createObjectURL(b)}" alt="">`;$('dNote').textContent='Tekening gekozen.';$('pdfPages').innerHTML='';}
 $('pok').onclick=async()=>{const name=$('pn').value.trim()||'Nieuw project';if(!draw){$('dNote').innerHTML='<span class="warn">Kies eerst een tekening.</span>';return;}
  const k='d_'+uid();await putBlob(k,draw);const im=await loadImg(URL.createObjectURL(draw));
  const p={id:uid(),name,addr:$('pa').value.trim(),sid:$('ps').value.trim(),draw:k,W:im.naturalWidth,H:im.naturalHeight,pts:[],anchors:[],created:Date.now()};if(ls.get('v2',false))p.v2=true;if(pdoc)p.doc=pdoc;await putProj(p);closeSheet();openProject(p.id);};}
let pdfjs=null;
async function pickPdfPage(file,done){
 await loadPdfjs();
 const pdf=await pdfjs.getDocument({isEvalSupported:false,data:await file.arrayBuffer()}).promise;const box=$('pdfPages');
 box.innerHTML='<span class="lab">Op welke pagina staat de kaart?</span><div class="pages" id="pg"></div>';$('dNote').textContent=pdf.numPages+' pagina\'s';
 const render=async(n,scale)=>{const pg=await pdf.getPage(n),vp=pg.getViewport({scale}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return c;};
 for(let n=1;n<=pdf.numPages;n++){const c=await render(n,.35),b=document.createElement('button');b.innerHTML=`<img src="${c.toDataURL()}" alt="">Pagina ${n}`;b.onclick=async()=>{$('dNote').textContent='Pagina '+n+' wordt scherp gemaakt…';const big=await render(n,2.5);big.toBlob(bl=>done(bl,n),'image/jpeg',.88);};$('pg').appendChild(b);}}

/* ---------- project ---------- */
async function openProject(id){cur=(await getAll()).find(p=>p.id===id);if(!cur)return home();view='proj';hist=[];sel=null;zoom=1;follow=false;drawUrl=await url(cur.draw);
 await Promise.all(cur.pts.map(p=>url(p.photo)));if(cur.indoor)await Promise.all(cur.indoor.haltes.flatMap(h=>h.fotos).map(url));document.body.classList.remove('indoor');
 cur.anchors=(cur.anchors||[]).map((a,i)=>{if(a.id){const p=cur.pts.find(q=>q.id===a.id);return p?{k:'AB'[i]||'C',x:p.x,y:p.y,la:a.la,lo:a.lo,acc:a.acc,src:a.src}:null;}return a;}).filter(Boolean).slice(0,2);
 addrPick=false;addrManual=false;addrOverlay=null;pausedTrace=false;document.body.classList.remove('bigmap');wiz=null;ghost=null;pendingAdd=null;editRoute=false;navIdx=-1;userMoved=false;askFor=null;compassUp=false;follow=false;document.body.classList.remove('editing');document.body.classList.remove('wiz');solve();buildMask();
 app.innerHTML=`<div class="top" id="head"></div>
 <div class="stick"><div class="tool one1"><button class="btn rt" id="rtBtn" aria-pressed="false" aria-label="Route verleggen"><span class="sw2"><i></i></span>Route</button><button class="btn ic" id="snapBtn" aria-pressed="true" aria-label="Magneet: bolletjes naar de lijn trekken" title="Magneet" hidden>🧲</button><button class="btn ic" id="meBtn" aria-label="Locatie en binnentracé" title="Locatie en binnentracé">📍</button><button class="btn ic lf" id="lfBtn" aria-pressed="false" aria-label="Luchtfoto aan of uit" title="Luchtfoto" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l9-5 9 5-9 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button><span class="sp"></span><button class="btn ic" id="zOut" aria-label="Uitzoomen" hidden>−</button><button class="btn ic" id="zIn" aria-label="Inzoomen" hidden>+</button><button class="btn ic" id="undo" aria-label="Ongedaan maken" hidden>↶</button><button class="ib" id="infoBtn" aria-label="Legenda en uitleg" aria-expanded="false">i</button></div>
  <div class="info" id="info" hidden></div></div><div class="mapWrap"><div class="mapS" id="mapS"><div class="mapI" id="mapI"><svg id="svg" viewBox="0 0 ${cur.W} ${cur.H}" style="aspect-ratio:${cur.W}/${cur.H}"><g id="base"></g><image id="drawImg" href="${drawUrl}" width="${cur.W}" height="${cur.H}"/><g id="lay"></g></svg></div></div><div class="ov" id="ov"></div><button class="fab" id="fab" hidden aria-label="Foto op mijn positie">📷</button></div>
 <div class="lower" id="lower"><div class="lhead"><h2>Punten langs de route</h2><div id="pnBox"></div></div><div class="lscroll"><div class="sec" id="list"></div>
 <div class="sec noprint"><div class="row2" style="margin-top:4px"><button class="btn" id="repBtn">Rapport / PDF</button><button class="btn" id="editP">Project</button></div></div></div></div>
 <div class="guide" id="guide" hidden></div><div class="bubble" id="bubble" hidden></div><div class="toast" id="toast" hidden></div>`;
 $('infoBtn').onclick=()=>{const i=$('info');i.hidden=!i.hidden;$('infoBtn').setAttribute('aria-expanded',!i.hidden);if(!i.hidden)drawInfo();applyZoom();drawMap();};
 bindProject();drawAll();
 trace=null;ends=null;document.body.classList.remove('trace','ends');document.body.classList.toggle('v2',!!cur.v2);if(!cur.pts.length)(cur.v2?startEnds:startTrace)();else requestAnimationFrame(()=>{viewTo(navRect(cur.nav||'alles'),false);drawNav();});}
function drawHead(){const M=meters(),N=nums(),inv=cur.pts.findIndex(p=>p.it==='inv'||p.it==='brw');
 const st=T?(T.via==='adres'?(cur.addrFit&&cur.addrFit.iou!=null?`Gekoppeld via adres, overlap ${pct(cur.addrFit.iou)}`:'Gekoppeld via adres, zelf gepast'):'Gekoppeld aan gps'):wiz?'Bezig met koppelen':'Niet gekoppeld aan gps';
 const gtxt=watch!==null?(gpsErr?'gps-fout':gps?`± ${Math.round(gps.acc)} m`:'gps…'):'';
 $('head').className='top slim';
 $('head').innerHTML=`<div class="hrow"><button class="home" id="bk" aria-label="Terug naar projecten" title="Projecten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 9.5V20h5v-6h3v6h5V9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg></button><h1>${esc(cur.name)}</h1>
 <button class="gdot ${T?'on':''} ${gpsErr?'err':''}" id="geoBtn" aria-label="${st}${gtxt?', '+gtxt:''}" title="${st}">${gtxt?`<span>${gtxt}</span>`:''}<i></i></button></div>
 ${!T&&!wiz?`<div class="krow"><button class="kbtn" id="kopB">Koppelen</button></div>`:''}${gpsErr?`<p class="note" style="color:#ffb3ad;margin:0 0 4px 10px">${esc(gpsErr)}</p>`:''}`;
 $('bk').onclick=()=>{save();home();};$('geoBtn').onclick=()=>{if(!wiz)geoMenu();};if($('kopB'))$('kopB').onclick=()=>{if(!wiz)geoMenu();};
 $('fab').hidden=true;drawGuide();}
function drawMap(){drawBase();const s=cur.W/($('svg').getBoundingClientRect().width||cur.W),N=nums();
 let o=cur.pts.length>1?`<polyline points="${cur.pts.map(p=>p.x+','+p.y).join(' ')}" fill="none"  stroke="${OR}" stroke-width="${(contrast?5.5:3)*s}" stroke-opacity="${contrast?.95:.55}" stroke-linejoin="round"/>`:'';
 if(trace&&trace.stroke&&trace.stroke.length>1)o+=`<polyline points="${trace.stroke.map(q=>q[0]+','+q[1]).join(' ')}" fill="none" stroke="${OR}" stroke-width="${5*s}" stroke-linecap="round" stroke-linejoin="round"/>`;
 if(!wiz&&(editRoute||trace))for(let i=0;i<cur.pts.length-1;i++){const a=cur.pts[i],b=cur.pts[i+1];if(len(a,b)/s<46)continue;const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,r=8*s;
  o+=`<g class="pl" data-seg="${i}"><circle cx="${mx}" cy="${my}" r="${r}" fill="#fff" fill-opacity=".92" stroke="#1d2529" stroke-width="${1.6*s}"/><path d="M${mx-r*.55} ${my}H${mx+r*.55}M${mx} ${my-r*.55}V${my+r*.55}" stroke="#1d2529" stroke-width="${2*s}" stroke-linecap="round"/><circle cx="${mx}" cy="${my}" r="${18*s}" fill="transparent"/></g>`;}
 if(T&&gps&&watch!==null){const[x,y]=ll2img(gps.la,gps.lo);o+=`<circle cx="${x}" cy="${y}" r="${gps.acc/T.scale}" fill="#1a73e8" fill-opacity=".14" stroke="#1a73e8" stroke-opacity=".4" stroke-width="${s}"/><circle id="meDot" cx="${x}" cy="${y}" r="${7*s}" fill="#1a73e8" stroke="#fff" stroke-width="${2.2*s}"/>`;
}
 o+=manLayer(s);
 if(addrOverlay)o+=`<image href="${addrOverlay.url}" x="${addrOverlay.x}" y="${addrOverlay.y}" width="${addrOverlay.w}" height="${addrOverlay.h}" style="image-rendering:pixelated"/>`;
 if(T&&cur.addrFit&&!addrPick){const rp=(r,w,d)=>`<polygon points="${r.map(([lo,la])=>ll2img(la,lo).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#1a73e8" stroke-width="${w*s}" stroke-dasharray="${d*s} ${d*s*.8}"/>`;if(cur.addrFit.nbRing)o+=rp(cur.addrFit.nbRing,1.2,3);o+=rp(cur.addrFit.ring,2.4,6);}
 if(ghost)o+=`<circle cx="${ghost.x}" cy="${ghost.y}" r="${9*s}" fill="${OR}" fill-opacity=".35" stroke="${OR}" stroke-width="${2*s}"/>`;
 const last=cur.pts.length-1;
 cur.pts.forEach((p,pi)=>{const isA=false,end=cur.pts.length>1&&(pi===0||pi===last)?(pi===0?'net':'pand'):'';if(!editRoute&&!trace&&!wiz&&!p.photo&&!p.it&&!end&&p.id!==sel)return;
  if(p.id===flash)o+=`<circle class="pulse" cx="${p.x}" cy="${p.y}" r="${16*s}" fill="none" stroke="#ff6a13" stroke-width="${4*s}"/>`;
  o+=`<g class="mk" data-id="${p.id}">${p.id===sel?`<circle cx="${p.x}" cy="${p.y}" r="${17*s}" fill="none" stroke="#1d2529" stroke-width="${2*s}" stroke-dasharray="${4*s} ${3*s}"/>`:''}${isA?`<path d="M${p.x} ${p.y-14*s} l${4*s} ${-8*s} h${-8*s}z" fill="#1d2529"/>`:''}${end&&!p.it&&!p.photo?endSym(end,p.x,p.y,s):sym(p.it,p.x,p.y,s,N[p.id])}${end&&!trace?endTag(end,p.x,p.y,s):''}<circle cx="${p.x}" cy="${p.y}" r="${20*s}" fill="transparent"/></g>`;});
 if(wiz)cur.anchors.forEach((a,i)=>{const c=a.la!=null?'#1f7a4a':'#1d2529',h=30*s;
  o+=`<g class="mk af" data-a="${i}"><circle cx="${a.x}" cy="${a.y}" r="${4*s}" fill="${c}" stroke="#fff" stroke-width="${1.5*s}"/><line x1="${a.x}" y1="${a.y}" x2="${a.x}" y2="${a.y-h}" stroke="${c}" stroke-width="${2.4*s}"/><rect x="${a.x}" y="${a.y-h}" width="${20*s}" height="${15*s}" rx="${2*s}" fill="${c}" stroke="#fff" stroke-width="${1.2*s}"/><text x="${a.x+10*s}" y="${a.y-h+11.5*s}" font-size="${11*s}" font-weight="700" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif">${a.la!=null?'✓':a.k}</text><circle cx="${a.x+6*s}" cy="${a.y-14*s}" r="${20*s}" fill="transparent"/></g>`;});
 if(ends&&!ends.done)o+=endsLayer(s);
 o+=camLayer(s);
 $('lay').innerHTML=o;}
const thumb=p=>p.photo&&urls[p.photo]?`<img src="${urls[p.photo]}" alt="">`:'geen foto';
const keyPts=()=>cur.pts.map((p,i)=>({p,i})).filter(({p,i})=>i===0||i===cur.pts.length-1||p.photo||p.it);
function drawList(){const M=meters(),N=nums(),K=keyPts(),knik=cur.pts.length-K.length;
 $('list').innerHTML=(K.map(({p,i},n)=>{const e=endKind(p);
  return`<div class="row${p.id===sel?' on':''}" data-hl="${p.id}">${e&&!p.it&&!p.photo?`<svg viewBox="0 0 40 34" aria-hidden="true">${endSym(e,20,18,1.15)}</svg>`:icon(p.it,N[p.id])}<div><div class="t">${n+1}. ${label(p)}</div><div class="d">${M?Math.round(M[i])+' m · ':''}${esc(p.c||(e==='net'?'begin van de route':e==='pand'?'eind van de route':p.photo?'':''))}</div></div><div class="th">${thumb(p)}</div><button class="btn det" data-open="${p.id}" aria-label="Details van ${esc(label(p))}">›</button></div>`;}).join('')
 ||'<p class="note">Nog geen route. Trek de lijn over de tekening.</p>')+(knik>0?`<p class="note" style="margin-top:8px">+ ${knik} knikpunt${knik===1?'':'en'} in de lijn. Die zie je met de knop Route aan.</p>`:'');}
let flash=null,flashT=null;
function highlight(id){sel=id;flash=id;clearTimeout(flashT);flashT=setTimeout(()=>{flash=null;drawMap();},2600);
 const S=$('mapS'),st=document.querySelector('.stick');scrollTo({top:S.getBoundingClientRect().top+scrollY-st.offsetHeight,behavior:RED()?'auto':'smooth'});focusPoint(id);}
function drawAll(){drawHead();drawBaseBar();drawMap();drawList();drawNav();$('undo').disabled=!hist.length;}
function buildMask(){mask=null;loadImg(drawUrl).then(im=>{const c=document.createElement('canvas');c.width=cur.W;c.height=cur.H;const g=c.getContext('2d');g.drawImage(im,0,0,cur.W,cur.H);const d=g.getImageData(0,0,cur.W,cur.H).data;mask=new Uint8Array(cur.W*cur.H);for(let i=0;i<mask.length;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];mask[i]=(r<70&&gg<70&&b<70)||(r>150&&gg<80&&b<80)?1:0;}}).catch(()=>{});}
function snapTo(x,y){if(!snap||!mask)return[x,y];const R=Math.max(5,Math.round(cur.W/60));let sx=0,sy=0,n=0;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=Math.round(x+i),Y=Math.round(y+j);if(X<0||Y<0||X>=cur.W||Y>=cur.H||i*i+j*j>R*R)continue;if(mask[Y*cur.W+X]){sx+=X;sy+=Y;n++;}}return n>4?[sx/n,sy/n]:[x,y];}
function insertAt(x,y,extra={}){const P=cur.pts,np={id:uid(),x:Math.round(x),y:Math.round(y),it:'',c:'',photo:'',...extra};
 if(P.length<2){P.push(np);return np;}let best=0,bd=1e9,bt=0;
 for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/((dx*dx+dy*dy)||1))),d=Math.hypot(a.x+t*dx-x,a.y+t*dy-y);if(d<bd){bd=d;best=i;bt=t;}}
 if(best===P.length-2&&bt>=1)P.push(np);else if(best===0&&bt<=0)P.unshift(np);else P.splice(best+1,0,np);return np;}
let traceBase=null;
const ZMAX=14,zPos=()=>Math.round(Math.log(Math.max(1,zoom))/Math.log(ZMAX)*100);
let padX=0,padY=0;
function applyZoom(){const I=$('mapI'),S=$('mapS');if(!I)return;const tr=trace&&traceBase,base=tr?traceBase:S.clientWidth;I.style.width=Math.round(base*zoom)+'px';
 padX=tr?0:Math.round(S.clientWidth*.5);padY=tr?0:Math.round(S.clientHeight*.5);I.style.padding=`${padY}px ${padX}px`;const zr=$('zR');if(zr&&document.activeElement!==zr)zr.value=zPos();}
function setZoomAt(z,cx,cy){const S=$('mapS'),sv=$('svg');z=Math.max(1,Math.min(6,z));if(Math.abs(z-zoom)<1e-3)return;const r=S.getBoundingClientRect(),rx=cx-r.left,ry=cy-r.top,W0=sv.clientWidth||1,fx=(S.scrollLeft-padX+rx)/W0,fy=(S.scrollTop-padY+ry)/W0;
 zoom=z;applyZoom();const W1=sv.clientWidth;S.scrollLeft=fx*W1+padX-rx;S.scrollTop=fy*W1+padY-ry;drawMap();}
function bindProject(){const svg=$('svg'),S=$('mapS'),P=new Map();let g=null;
 const pt=(cx,cy)=>{const q=svg.createSVGPoint();q.x=cx;q.y=cy;const r=q.matrixTransform(svg.getScreenCTM().inverse());return[Math.max(0,Math.min(cur.W,r.x)),Math.max(0,Math.min(cur.H,r.y))];};
 const panBy=(dx,dy)=>{S.scrollLeft-=dx;S.scrollTop-=dy;};
 const two=()=>{const[a,b]=[...P.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2};};
 const endDrag=()=>{if(g.kind==='anc'){const a=cur.anchors[+g.a];a.x=Math.round(a.x);a.y=Math.round(a.y);}else{const p=cur.pts.find(q=>q.id===g.id);if(p){[p.x,p.y]=snapTo(p.x,p.y);p.x=Math.round(p.x);p.y=Math.round(p.y);}}solve();save();drawAll();};
 const activate=()=>{clearTimeout(g.timer);g.mode='drag';if(g.kind==='plus'){const np=splitSeg(g.seg);g.kind='pt';g.id=np.id;}else if(g.kind==='pt'){push();sel=g.id;}
  if(navigator.vibrate)navigator.vibrate(25);document.body.classList.add('dragging');drawMap();};
 S.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(addrManual&&addrLocked){e.preventDefault();fitPtr(e,'down');return;}hideBubble();try{S.setPointerCapture(e.pointerId);}catch(_){}
  P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===2&&addrPick&&addrLocked){g={mode:'frozen'};return;}
  if(P.size===2){if(g){clearTimeout(g.timer);if(g.mode==='drag')endDrag();if(g.mode==='stroke'&&trace)trace.stroke=null;}document.body.classList.remove('dragging');const t=two();g={mode:'pinch',d0:t.d,z0:zoom,lx:t.x,ly:t.y};userPanned();drawMap();return;}
  if(P.size>2)return;
  const mk=!(wiz||addrPick||dirPick)&&e.target.closest&&e.target.closest('.mk'),pl=!(wiz||addrPick||dirPick)&&e.target.closest&&e.target.closest('.pl'),mouse=e.pointerType==='mouse';
  g={mode:'pending',sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,mouse};
  if(pl&&!wiz){g.kind='plus';g.seg=+pl.dataset.seg;}
  else if(mk){g.kind=mk.dataset.a!=null?'anc':'pt';g.id=mk.dataset.id;g.a=mk.dataset.a;g.locked=!editRoute&&!trace;}
  else if(trace){g.mode='stroke';trace.stroke=[pt(e.clientX,e.clientY)];return;}
  else g.kind='bg';
  if(g.kind!=='bg'&&!mouse&&!g.locked)g.timer=setTimeout(()=>{if(g&&g.mode==='pending')activate();},300);});
 S.addEventListener('pointermove',e=>{if(addrManual&&addrLocked){fitPtr(e,'move');return;}if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!g)return;
  if(addrPick&&addrLocked){if(g.mode==='pending'&&Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>8)g.mode='frozen';return;}
  if(g.mode==='pinch'){if(P.size<2)return;const t=two();setZoomAt(g.z0*t.d/g.d0,t.x,t.y);panBy(t.x-g.lx,t.y-g.ly);g.lx=t.x;g.ly=t.y;return;}
  const dx=e.clientX-g.lx,dy=e.clientY-g.ly;g.lx=e.clientX;g.ly=e.clientY;
  if(g.mode==='stroke'){const q=pt(e.clientX,e.clientY),l=trace.stroke[trace.stroke.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>1.5*cur.W/svg.getBoundingClientRect().width){trace.stroke.push(q);drawMap();}return;}
  if(g.mode==='pending'&&Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>8){
   if(g.mouse&&g.kind!=='bg'&&!g.locked)activate();else{clearTimeout(g.timer);g.mode='pan';userPanned();panBy(e.clientX-g.sx,e.clientY-g.sy);return;}}
  if(g.mode==='pan'){panBy(dx,dy);return;}
  if(g.mode==='drag'){const[x,y]=pt(e.clientX,e.clientY);if(g.kind==='anc'){const a=cur.anchors[+g.a];a.x=x;a.y=y;}else{const p=cur.pts.find(q=>q.id===g.id);if(p){p.x=x;p.y=y;}}drawMap();}});
 const up=e=>{if(addrManual&&addrLocked){fitPtr(e,'up');P.delete(e.pointerId);g=null;return;}if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!g)return;const cancel=e.type==='pointercancel';
  if(g.mode==='pinch'){if(!P.size)g=null;return;}
  if(P.size)return;const d=g;g=null;clearTimeout(d.timer);document.body.classList.remove('dragging');
  if(d.mode==='stroke'){if(cancel){trace.stroke=null;drawMap();}else finishStroke();return;}
  if(d.mode==='drag'){g=d;endDrag();g=null;return;}
  if(d.mode!=='pending'||cancel)return;lastTap=Date.now();
  if(d.kind==='bg'){const xy=pt(e.clientX,e.clientY),cx=e.clientX,cy=e.clientY,now=Date.now();{const sr=svg.getBoundingClientRect();if(cx<sr.left||cx>sr.right||cy<sr.top||cy>sr.bottom)return;}if(wiz||trace||addrPick||dirPick){mapTap(xy,cx,cy);return;}
   if(lastBgTap&&now-lastBgTap.t<320&&Math.hypot(cx-lastBgTap.x,cy-lastBgTap.y)<40){clearTimeout(tapT);lastBgTap=null;hideBubble();zoomCloser(cx,cy);return;}
   lastBgTap={t:now,x:cx,y:cy};clearTimeout(tapT);tapT=setTimeout(()=>{lastBgTap=null;mapTap(xy,cx,cy);},300);}
  else if(d.kind==='pt'){if((cur.nav||'alles')==='alles'&&!editRoute&&!trace)focusPoint(d.id);else{sel=d.id;drawMap();pointSheet(d.id);}}
  else if(d.kind==='plus'){const np=splitSeg(d.seg);if(!trace)pointBubble(np,e.clientX,e.clientY);}};
 S.addEventListener('pointerup',up);S.addEventListener('pointercancel',up);
 S.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();setZoomAt(zoom*Math.exp(-e.deltaY*.01),e.clientX,e.clientY);}},{passive:false});
 document.addEventListener('gesturestart',e=>e.preventDefault());
 addEventListener('resize',()=>{if(view==='proj'){applyZoom();drawMap();}});
 $('mapS').addEventListener('scroll',()=>{if(!progScroll)hideBubble();requestAnimationFrame(miniRect);},{passive:true});
 $('rtBtn').onclick=()=>{setEdit(!editRoute);toast(editRoute?'Route verleggen aan: sleep bolletjes of gebruik de plusjes':'Route vast. Tik op de lijn voor een foto of item.');};
 $('snapBtn').onclick=()=>{snap=!snap;$('snapBtn').setAttribute('aria-pressed',snap);};
 const zc=f=>{if(addrPick&&addrLocked){toast('De kaart staat vast');return;}const[cx,cy]=curCenter(),z=Math.max(1,Math.min(14,zoom*f)),k=B0()*z/cur.W;viewTo({cx,cy,w:S.clientWidth/k,h:S.clientHeight/k});};$('zIn').onclick=()=>zc(1.5);$('zOut').onclick=()=>zc(1/1.5);
 $('undo').onclick=()=>{if(!hist.length)return;cur.pts=JSON.parse(hist.pop());solve();save();drawAll();};
 $('meBtn').onclick=locMenu;
 $('list').onclick=e=>{const d=e.target.closest('[data-open]');if(d){sel=d.dataset.open;drawMap();pointSheet(sel);return;}const r=e.target.closest('[data-hl]');if(r)highlight(r.dataset.hl);};
 $('repBtn').onclick=report;$('editP').onclick=projSheet;
 $('fab').onclick=()=>{if(gps&&gps.acc>8){$('sheetBody').innerHTML=`<h2 style="font-size:22px">Gps is onnauwkeurig</h2><p>Gps is nu onnauwkeurig (±${Math.round(gps.acc)} m). Tik liever het punt aan op de tekening.</p><div class="row2"><button class="btn" id="faT">Toch hier</button><button class="btn pri" id="faD">Op de tekening tikken</button></div>`;$('sheet').hidden=false;
  $('faD').onclick=()=>{closeSheet();toast('Tik op de lijn waar je staat');};$('faT').onclick=()=>{closeSheet();placeHere=true;$('fCam').value='';$('fCam').click();};return;}
  placeHere=true;$('fCam').value='';$('fCam').click();};
 $('fCam').onchange=e=>photoChosen(e.target.files[0]);$('fPick').onchange=e=>photoChosen(e.target.files[0]);
 new ResizeObserver(()=>view==='proj'&&drawMap()).observe(svg);}
let photoFor=null;
async function photoChosen(f){if(!f){pendingAdd=null;ghost=null;drawMap();return;}const b=await shrink(f),k='f_'+uid();await putBlob(k,b);await url(k);push();
 if(placeHere&&T&&gps){const[x,y]=ll2img(gps.la,gps.lo);const np=insertAt(x,y,{photo:k});sel=np.id;placeHere=false;save();solve();drawAll();photoToast(np);return;}
 if(pendingAdd){const np=insertAt(pendingAdd.x,pendingAdd.y,{photo:k});if(pendingAdd.cam)np.cam=pendingAdd.cam;pendingAdd=null;ghost=null;sel=np.id;save();solve();drawAll();if(cur.v2)startDir(np);else photoToast(np);return;}
 placeHere=false;const p=cur.pts.find(q=>q.id===photoFor);if(!p)return;if(p.photo)delBlob(p.photo);p.photo=k;delete p.mark;save();drawAll();if(cur.v2)startDir(p);else pointSheet(p.id);}

/* ---------- puntvenster ---------- */
function closeSheet(){$('sheet').hidden=true;gpsListeners=[];}
let lastTap=0;$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet'&&Date.now()-lastTap>600)closeSheet();});
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const CAPS=['Nieuw te leggen DB7.','Nieuw te leggen DB2.','Nieuw te leggen DB1 door de kruipruimte heen.','Nieuw te plaatsen buiskoppeling.','Hier komt de invoering door middel van een gat te boren.'];
function byUse(list,key){const u=ls.get(key,{});return list.map((v,i)=>({v,i,n:u[v]||0})).sort((a,b)=>b.n-a.n||a.i-b.i);}
const bump=(key,v)=>{if(!v)return;const u=ls.get(key,{});u[v]=(u[v]||0)+1;ls.set(key,u);};
function pointSheet(id,panel=''){const p=cur.pts.find(q=>q.id===id);if(!p)return;const N=nums(),i=cur.pts.indexOf(p),M=meters(),ll=T?img2ll(p.x,p.y):null,I=ITEMS[p.it];
 const head=`<div class="sh-h">${icon(p.it,N[p.id]||0,64,52)}<div><h2 style="font-size:22px">Punt ${i+1} · ${label(p)}</h2><div class="note">${M?Math.round(M[i])+' m vanaf start':'Koppel aan gps voor meters'}${ll?` · ${ll[0].toFixed(6)}, ${ll[1].toFixed(6)}`:''}</div></div></div>`;
 const b=$('sheetBody');$('sheet').hidden=false;
 if(panel==='items'){ // extra menu: item kiezen
  const list=byUse(Object.keys(ITEMS).filter(k=>k!==p.it),'itemUse'),used=list.filter(x=>x.n>0),rest=list.filter(x=>!x.n);
  const row=x=>`<button class="it wide" data-it="${x.v}">${icon(x.v,0,30,26)}<span>${ITEMS[x.v].l}<small>${ITEMS[x.v].g}${x.n?` · ${x.n}× gebruikt`:''}</small></span></button>`;
  b.innerHTML=`<div class="subh"><button class="btn" id="iBack">‹ Terug</button><h2 style="font-size:21px">${p.it?'Ander item kiezen':'Item kiezen'}</h2></div>
  ${used.length?`<div class="grp">Meest gebruikt</div><div class="ilist">${used.map(row).join('')}</div><div class="grp">Overige</div>`:''}<div class="ilist">${rest.map(row).join('')}</div>`;
  $('iBack').onclick=()=>pointSheet(id,'item');
  b.querySelectorAll('[data-it]').forEach(x=>x.onclick=()=>{push();p.it=x.dataset.it;bump('itemUse',p.it);save();drawAll();pointSheet(id);toast(ITEMS[p.it].l+' gekozen');});
  return;}
 const cap=p.c?(p.c.length>22?p.c.slice(0,21)+'…':p.c):'';
 let body='';
 if(panel==='foto')body=`<div class="pan">${p.photo?`<div class="bigph">${photoHtml(p)}</div><div class="row2" style="margin-top:10px"><button class="btn pri" id="mkB">✎ ${p.mark?'Markering aanpassen':'Markeren'}</button>${cur.v2?'<button class="btn" id="dirB">🧭 Kijkrichting</button>':''}</div>`:''}<div class="row2" style="margin-top:${p.photo?8:0}px"><button class="btn ${p.photo?'':'pri'}" id="cam">📷 Camera</button><button class="btn" id="gal">Uit galerij</button>${p.photo?'<button class="btn red" id="noPh">Weghalen</button>':''}</div></div>`;
 else if(panel==='cap')body=`<div class="pan"><input id="cap" value="${esc(p.c)}" placeholder="Typ of kies hieronder"><div class="qcap">${byUse(CAPS,'capUse').map(x=>`<button class="btn" data-cap="${esc(x.v)}">${esc(x.v)}</button>`).join('')}</div></div>`;
 else if(panel==='item')body=`<div class="pan">${I?`<div class="cur">${icon(p.it,0,40,34)}<div><b>${I.l}</b><br><span class="note">${I.g}</span></div></div><div class="row2"><button class="btn" id="noIt">Item weghalen</button><button class="btn pri" id="chIt">Ander item kiezen</button></div>`:''}</div>`;
 else if(p.photo)body=`<div class="bigph" style="margin-top:12px">${photoHtml(p)}</div>`;
 b.innerHTML=head+`<div class="tiles">
  <button class="tile${panel==='foto'?' on':''}" data-pan="foto"><span class="tv">${p.photo&&urls[p.photo]?`<img src="${urls[p.photo]}" alt="">`:'📷'}</span><b>Foto</b><small>${p.photo?'foto '+N[p.id]:'toevoegen'}</small></button>
  <button class="tile${panel==='cap'?' on':''}" data-pan="cap"><span class="tv">✎</span><b>Bijschrift</b><small>${cap?esc(cap):'toevoegen'}</small></button>
  <button class="tile${panel==='item'?' on':''}" data-pan="item"><span class="tv">${I?icon(p.it,0,36,30):'◇'}</span><b>Item</b><small>${I?I.l:'kiezen'}</small></button></div>
  ${body}${isEntry(p)?indoorItems():''}<div class="row2"><button class="btn red" id="del">Punt verwijderen</button><button class="btn dk" id="ok">Klaar</button></div>`;
 const keep=()=>{if($('cap'))p.c=$('cap').value;};
 b.querySelectorAll('[data-pan]').forEach(x=>x.onclick=()=>{keep();save();const pn=x.dataset.pan;
  if(pn==='item'&&!p.it)return pointSheet(id,'items');
  if(pn==='foto'&&!p.photo){photoFor=id;$('fCam').value='';$('fCam').click();return;}
  pointSheet(id,panel===pn?'':pn);if(pn==='cap')setTimeout(()=>$('cap')?.focus(),50);});
 b.querySelectorAll('[data-cap]').forEach(x=>x.onclick=()=>{p.c=x.dataset.cap;bump('capUse',p.c);save();drawList();pointSheet(id,'');});
 $('cap')&&($('cap').onchange=()=>{keep();save();drawList();});
 $('cam')&&($('cam').onclick=()=>{photoFor=id;$('fCam').value='';$('fCam').click();});$('gal')&&($('gal').onclick=()=>{photoFor=id;$('fPick').value='';$('fPick').click();});
 $('mkB')&&($('mkB').onclick=()=>markEditor(p));$('dirB')&&($('dirB').onclick=()=>startDir(p));
 $('noPh')&&($('noPh').onclick=()=>{push();delBlob(p.photo);p.photo='';save();drawAll();pointSheet(id);});
 $('chIt')&&($('chIt').onclick=()=>pointSheet(id,'items'));$('noIt')&&($('noIt').onclick=()=>{push();p.it='';save();drawAll();pointSheet(id);});
 $('del').onclick=()=>{push();if(p.photo)delBlob(p.photo);cur.pts=cur.pts.filter(q=>q!==p);sel=null;solve();save();closeSheet();drawAll();};
 $('ok').onclick=()=>{keep();save();closeSheet();drawAll();};
 if(isEntry(p))bindIndoorItems(p.id);}
const isEntry=p=>endKind(p)==='pand'||p.it==='inv'||p.it==='brw';

/* ---------- tikken op de kaart: foto eerst ---------- */
function hideBubble(){const b=$('bubble');if(b&&!b.hidden){b.hidden=true;if(!pendingAdd){ghost=null;drawMap();}}}
function mapTap([x,y],cx,cy){
 if(addrPick){if(!addrLocked){toast('Zet eerst de kaart vast');return;}if(addrManual)return;pickAt(x,y);return;}
 if(dirPick){dirTap(x,y);return;}
 if(ends&&!ends.done){endsTap(x,y);return;}
 if(wiz){wizTap(x,y);return;}
 if(!editRoute&&cur.pts.length>1){const s=cur.W/$('svg').getBoundingClientRect().width;let bd=1e9,bp=null;
  for(let i=0;i<cur.pts.length-1;i++){const a=cur.pts[i],q=cur.pts[i+1],dx=q.x-a.x,dy=q.y-a.y,tt=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/((dx*dx+dy*dy)||1))),px=a.x+tt*dx,py=a.y+tt*dy,d=Math.hypot(px-x,py-y);if(d<bd){bd=d;bp=[px,py];}}
  if(bd/s>32){if(cur.v2){offBubble(x,y,bp,cx,cy);return;}toast('Tik op de lijn om daar een punt te zetten');return;}
  ghost={x:bp[0],y:bp[1]};drawMap();lockedBubble(cx,cy);return;}
 if(editRoute){hideBubble();return;}
 [x,y]=snapTo(x,y);ghost={x,y};drawMap();
 const b=$('bubble');b.innerHTML=`<button class="btn pri" id="bFoto">📷 Foto</button><button class="btn" id="bGal">Foto uit galerij</button><button class="btn" id="bPunt">Alleen een punt</button><button class="btn" id="bItem">Punt met item…</button><button class="btn red" id="bX">✕ Annuleren</button>`;
 b.hidden=false;const w=200,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2))+'px';b.style.top=(cy+16+h<innerHeight-8?cy+16:Math.max(8,cy-h-16))+'px';
 const add=extra=>{push();const np=insertAt(ghost.x,ghost.y,extra);ghost=null;b.hidden=true;sel=np.id;save();solve();drawAll();return np;};
 $('bFoto').onclick=()=>{pendingAdd={x:ghost.x,y:ghost.y};b.hidden=true;$('fCam').value='';$('fCam').click();};
 $('bGal').onclick=()=>{pendingAdd={x:ghost.x,y:ghost.y};b.hidden=true;$('fPick').value='';$('fPick').click();};
 $('bPunt').onclick=()=>{add({});toast('Punt toegevoegd');};
 $('bItem').onclick=()=>{const np=add({});pointSheet(np.id,'items');};$('bX').onclick=()=>{b.hidden=true;ghost=null;drawMap();};}
function lockedBubble(cx,cy){const b=$('bubble');b.innerHTML=`<button class="btn pri" id="bFoto">📷 Foto</button><button class="btn" id="bGal">Foto uit galerij</button><button class="btn" id="bItem">Item kiezen…</button><button class="btn red" id="bX">✕ Annuleren</button>`;
 b.hidden=false;const w=200,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2))+'px';b.style.top=(cy+16+h<innerHeight-8?cy+16:Math.max(8,cy-h-16))+'px';
 $('bFoto').onclick=()=>{pendingAdd={x:ghost.x,y:ghost.y};b.hidden=true;$('fCam').value='';$('fCam').click();};
 $('bGal').onclick=()=>{pendingAdd={x:ghost.x,y:ghost.y};b.hidden=true;$('fPick').value='';$('fPick').click();};
 $('bItem').onclick=()=>{push();const np=insertAt(ghost.x,ghost.y,{});ghost=null;b.hidden=true;sel=np.id;save();solve();drawAll();pointSheet(np.id,'items');};
 $('bX').onclick=()=>{b.hidden=true;ghost=null;drawMap();};}
function setEdit(v){editRoute=v;const b=$('rtBtn');if(!b)return;b.setAttribute('aria-pressed',v);$('snapBtn').hidden=!v;document.body.classList.toggle('editing',v);hideBubble();sel=null;drawMap();}
let toastT=null;
function toast(msg,btn,fn){const t=$('toast');if(!t)return;t.innerHTML=`<span>${msg}</span>${btn?`<button class="btn" id="tBtn">${btn}</button>`:''}`;t.hidden=false;if(btn)$('tBtn').onclick=()=>{t.hidden=true;fn();};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,4500);}
function photoToast(p){toast(`Foto ${nums()[p.id]} toegevoegd`,'✎ Markeren',()=>markEditor(p));const t=$('toast'),b=document.createElement('button');b.className='btn';b.textContent='Meer';b.onclick=()=>{t.hidden=true;pointSheet(p.id);};t.appendChild(b);}

/* ---------- gps koppelen: in één keer lopen ---------- */
let measT=null;
function startWiz(){closeSheet();cur.anchors=[];T=null;wiz={step:'A'};document.body.classList.add('wiz');gpsOn();save();drawAll();const m=$('mapS'),tb=document.querySelector('.stick');scrollTo({top:m.getBoundingClientRect().top+scrollY-tb.offsetHeight,behavior:'smooth'});}
function stopWiz(){clearInterval(measT);wiz=null;document.body.classList.remove('wiz');drawAll();}
function geoMenu(){if(!T)return koppelMenu();const A=cur.anchors.filter(a=>a.la!=null),AF=cur.addrFit,dv=addrDev();let h='';
 if(T.via==='adres')h=`<p>Via adres: <b>${esc(AF.label)}</b></p><div class="kv"><span>Overlap</span><b class="${AF.iou<.85?'warn':'ok'}">${pct(AF.iou)}</b><span>Schaal</span><b>1 px ≈ ${AF.scale.toFixed(3).replace('.',',')} m</b><span>Draaiing</span><b>${Math.round(AF.rot)}°</b><span>Buurpand</span><b>${AF.nbIou==null?'–':'overlap '+pct(AF.nbIou)}</b></div>${A.length===1&&dv!=null?`<p>Jouw gps-anker A ligt <b>${dv.toFixed(1).replace('.',',')} m</b> van de adreskoppeling.</p>`:''}`;
 else{const dm=gpsDist(A[0],A[1]);h=`<p>Vlag A en B liggen ${Math.round(dm)} m uit elkaar. Op de tekening is 1 pixel ongeveer ${T.scale.toFixed(3)} m.</p>${A.map(a=>`<div class="anc"><span><b>${a.k}</b> · ${a.src}${a.acc?` · ± ${Math.round(a.acc)} m`:''}</span><span class="note">${a.la.toFixed(5)}, ${a.lo.toFixed(5)}</span></div>`).join('')}${AF&&dv!=null?`<p class="note">Er is ook een adreskoppeling. De twee gps-ankers gaan voor; anker A ligt ${dv.toFixed(1).replace('.',',')} m van de adreskoppeling.</p>`:''}`;}
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">${T.via==='adres'?'Gekoppeld via adres':'Gekoppeld aan gps'}</h2>${h}
 <p class="note" style="margin-top:10px">Klopt de blauwe stip niet goed? Kies Opnieuw koppelen.</p><p class="note warn" id="conf"></p>
 <div class="row2"><button class="btn" id="gRe">Opnieuw koppelen</button><button class="btn red" id="gDel">Koppeling wissen</button></div><div class="row2"><button class="btn dk" id="gClose">Klaar</button></div>`;
 $('sheet').hidden=false;$('gRe').onclick=koppelMenu;$('gClose').onclick=closeSheet;
 confirmTwice0($('gDel'),'Ook de adreskoppeling wordt gewist.',()=>{cur.anchors=[];cur.addrFit=null;solve();save();closeSheet();drawAll();toast('Koppeling gewist');});}
function gpsDist(a,b){const cl=Math.cos(a.la*Math.PI/180);return Math.hypot((b.lo-a.lo)*cl*111320,(b.la-a.la)*110540);}
function placeFlag(k,x,y){cur.anchors=cur.anchors.filter(a=>a.k!==k);cur.anchors.push({k,x:Math.round(x),y:Math.round(y)});cur.anchors.sort((a,b)=>a.k<b.k?-1:1);T=null;save();}
function wizTap(x,y){const s=wiz.step;
 if(s==='A'||s==='B'||s==='measA'||s==='measB'){const k=s.slice(-1);placeFlag(k,x,y);startMeas(k);return;}
 if(s==='pA'){placeFlag('A',x,y);wiz.step='pB';drawAll();return;}
 if(s==='pB'){placeFlag('B',x,y);drawAll();pasteSheet();}}
function drawGuide(){const g=$('guide');if(!g)return;if(dirPick)return dirGuide(g);if(ends)return endsGuide(g);if(trace)return traceGuide(g);if(addrPick)return addrGuide(g);if(!wiz){g.hidden=true;return;}g.hidden=false;
 const s=wiz.step,phase=/A$/.test(s)?0:/B$/.test(s)?1:2;
 const dots=`<div class="steps">${[0,1,2].map(j=>`<i class="${j<phase?'done':j===phase?'on':''}"></i>`).join('')}</div>`;
 const live=gpsErr?`<p class="gw">${esc(gpsErr)}</p>`:gps?`<div class="live"><b>± ${Math.round(gps.acc)} m</b><span>${gps.acc<=10?'Gps is goed':gps.acc<=20?'Gps is redelijk':'Gps is nog onnauwkeurig, ga onder de open hemel staan'}</span></div>`:`<div class="live"><span>Gps zoeken… Sta je buiten?</span></div>`;
 const A=cur.anchors.find(a=>a.k==='A'),B=cur.anchors.find(a=>a.k==='B');let h='';
 if(s==='A')h=`<h3>Tik op de kaart voor punt A</h3><p>Ga op een herkenbare plek staan, bijvoorbeeld een putdeksel, een handhole of de hoek van een stoep. Tik op de kaart precies waar je staat; het meten begint meteen.</p>${live}<div class="row2"><button class="btn" id="wStop">Stoppen</button></div>`;
 else if(s==='B'){const d=A&&gps?gpsDist(A,gps):null;h=`<h3>✓ A staat vast. Tik op de kaart voor punt B</h3>${cur.addrFit&&addrDev()!=null?`<p>Afwijking ten opzichte van de adreskoppeling: <b>${addrDev().toFixed(1).replace('.',',')} m</b></p>`:''}<p>Loop naar een tweede herkenbare plek, <b>zo ver mogelijk van A</b>, en tik op de kaart precies waar je staat.</p><div class="live">${d!=null?`<b>${Math.round(d)} m</b><span>van A${d<20?', liefst nog verder':''}</span>`:''}</div>${gpsErr?`<p class="gw">${esc(gpsErr)}</p>`:''}<div class="row2"><button class="btn" id="wRedoA">A opnieuw</button>${cur.addrFit?'<button class="btn" id="wKeep">Alleen dit anker</button>':''}<button class="btn" id="wStop">Stoppen</button></div>`;}
 else if(s==='measA'||s==='measB'){const m=wiz.meas,k=m.k;
  if(!m.t0)h=`<h3>Vlag ${k} staat. Wachten op gps…</h3><p>Blijf staan. Het meten begint zodra het signaal goed genoeg is.</p>${live}`;
  else{const sec=(Date.now()-m.t0)/1000;h=`<h3>Blijf stilstaan bij ${k}…</h3><p>Nog ${Math.max(0,Math.ceil(10-sec))} seconden. Staat de vlag niet precies goed? Tik opnieuw op de kaart.</p><div class="bar"><i style="width:${Math.min(100,sec*10)}%"></i></div>${live}${sec>10?`<p class="note" style="color:#b8c2c6">Nog niet nauwkeurig genoeg, even geduld…</p>`:''}`;}
  h+=`<div class="row2"><button class="btn" id="wAbort">Afbreken</button></div>`;}
 else if(s==='pA'||s==='pB')h=`<h3>Tik op de kaart de plek van ${s.slice(-1)}</h3><p>Kies plekken die je ook in Google Maps goed ziet, zo ver mogelijk uit elkaar. Daarna plak je de coördinaten.</p><div class="row2"><button class="btn" id="wGpsM">Toch met gps meten</button><button class="btn" id="wStop">Stoppen</button></div>`;
 else if(s==='done'){const dm=gpsDist(A,B);h=`<h3>Gekoppeld ✓</h3><p>De blauwe stip is nu jouw positie op de tekening. <b>Controle:</b> loop een paar stappen. Beweegt de stip mee en staat hij goed?</p>${dm<15?`<p class="gw">A en B liggen maar ${Math.round(dm)} m uit elkaar. De koppeling kan scheef zijn. Kies liever plekken verder uit elkaar.</p>`:''}<div class="row2"><button class="btn" id="wAgain">Opnieuw</button><button class="btn pri" id="wOk">Klopt, klaar</button></div>`;}
 g.innerHTML=dots+h;
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('wStop',()=>{clearInterval(measT);cur.anchors=[];save();stopWiz();});
 on('wPaste',()=>{wiz.step='pA';drawGuide();});on('wGpsM',()=>{cur.anchors=[];wiz.step='A';save();drawAll();});
 on('wKeep',()=>{clearInterval(measT);save();stopWiz();toast('Anker A bewaard naast de adreskoppeling');});
 on('wRedoA',()=>{cur.anchors=cur.anchors.filter(a=>a.k!=='A');wiz.step='A';solve();drawAll();});
 on('wAbort',()=>{clearInterval(measT);const k=wiz.meas.k;cur.anchors=cur.anchors.filter(a=>a.k!==k);wiz.step=k;drawAll();});
 on('wAgain',startWiz);on('wOk',()=>{follow=true;$('meBtn').setAttribute('aria-pressed',true);stopWiz();toast('Gekoppeld. Tik op de kaart om een foto toe te voegen.');});}
function startMeas(k){wiz.step='meas'+k;wiz.meas={k,got:[],good:0,t0:null};clearInterval(measT);gpsOn();
 measT=setInterval(()=>{const m=wiz&&wiz.meas;if(!m||!wiz.step.startsWith('meas'))return clearInterval(measT);
  navigator.geolocation.getCurrentPosition(q=>{gps={la:q.coords.latitude,lo:q.coords.longitude,acc:q.coords.accuracy,t:Date.now()};},()=>{},{enableHighAccuracy:true,maximumAge:1000,timeout:3000});
  const fresh=gps&&Date.now()-gps.t<10000&&gps.acc<40;if(!m.t0){if(fresh)m.t0=Date.now();else return drawGuide();}
  if(fresh)m.got.push({...gps});
  const minAcc=Math.min(...m.got.map(q=>q.acc),99),best=m.got.filter(q=>q.acc<=Math.max(8,minAcc*1.5));m.good=best.length;const sec=(Date.now()-m.t0)/1000;
  if((sec>=10&&best.length>=4&&minAcc<=20)||(sec>=40&&best.length>=2)){clearInterval(measT);
   const w=best.map(q=>1/(q.acc*q.acc)),W=w.reduce((a,c)=>a+c,0),a=cur.anchors.find(x=>x.k===k);
   a.la=best.reduce((s,q,j)=>s+q.la*w[j],0)/W;a.lo=best.reduce((s,q,j)=>s+q.lo*w[j],0)/W;a.acc=minAcc;a.src='gps ter plekke';
   wiz.step=k==='A'?'B':'done';solve();save();if(k==='B')follow=true;drawAll();if(navigator.vibrate)navigator.vibrate(k==='A'?120:[120,80,120]);return;}
  drawGuide();},1000);drawAll();}
function parseLL(s){s=(s||'').replace(/[°NnEeOo]/g,' ').trim();const m=s.match(/(-?\d{1,2}(?:[.,]\d+)?)\s*(?:[,;]\s*|\s+)(-?\d{1,3}(?:[.,]\d+)?)/);if(!m)return null;const la=+m[1].replace(',','.'),lo=+m[2].replace(',','.');return la>-90&&la<90&&lo>-180&&lo<180&&!(la===0&&lo===0)?[la,lo]:null;}
function pasteSheet(){const b=$('sheetBody');
 b.innerHTML=`<h2 style="font-size:22px">Coördinaten voor A en B</h2><p class="note">Per vlag: tik <b>Ik sta hier</b> als je op die plek staat, of plak de getallen uit Google Maps (druk lang op de plek en kopieer, bijvoorbeeld 52.29180, 4.68950).</p>
 ${['A','B'].map(k=>`<label for="ll${k}">Vlag ${k}</label><input id="ll${k}" placeholder="52.29180, 4.68950" autocomplete="off"><div class="row2" style="margin-top:6px"><button class="btn" data-here="${k}">📍 Ik sta hier</button><button class="btn" data-paste="${k}">Plakken</button></div>`).join('')}
 <p class="note" id="llErr"></p>
 <div class="row2"><button class="btn" id="pc2">Toch met gps meten</button><button class="btn pri" id="ps2">Koppelen</button></div>`;
 $('sheet').hidden=false;gpsOn();
 b.querySelectorAll('[data-here]').forEach(x=>x.onclick=()=>{const k=x.dataset.here;if(!gps){$('llErr').innerHTML=`<span class="warn">${esc(gpsErr||'Nog geen gps-signaal. Wacht even en probeer opnieuw.')}</span>`;return;}
  $('ll'+k).value=gps.la.toFixed(6)+', '+gps.lo.toFixed(6);$('llErr').textContent=`Vlag ${k}: huidige gps-positie ingevuld (± ${Math.round(gps.acc)} m).`;});
 b.querySelectorAll('[data-paste]').forEach(x=>x.onclick=async()=>{const k=x.dataset.paste;try{const s=await navigator.clipboard.readText();if(parseLL(s)){$('ll'+k).value=s.trim();$('llErr').textContent='';}else $('llErr').innerHTML=`<span class="warn">Op het klembord staan geen coördinaten.</span>`;}catch(e){$('ll'+k).focus();$('llErr').textContent='Houd je vinger in het veld en kies Plakken.';}});
 $('pc2').onclick=()=>{closeSheet();cur.anchors=[];wiz.step='A';save();drawAll();};
 $('ps2').onclick=()=>{const v={};for(const k of['A','B']){const raw=$('ll'+k).value;const r=parseLL(raw);if(!r){$('llErr').innerHTML=`<span class="warn">${raw.trim()?`Vlag ${k}: dit herken ik niet. Gebruik de vorm 52.29180, 4.68950.`:`Vlag ${k} is nog leeg. Tik op "Ik sta hier" of plak de coördinaten.`}</span>`;return;}v[k]=r;}
  if(gpsDist({la:v.A[0],lo:v.A[1]},{la:v.B[0],lo:v.B[1]})<3){$('llErr').innerHTML='<span class="warn">A en B hebben (bijna) dezelfde coördinaten. Vul voor elke vlag zijn eigen plek in.</span>';return;}
  for(const a of cur.anchors){a.la=v[a.k][0];a.lo=v[a.k][1];a.acc=0;a.src='vooraf ingevoerd';}solve();save();closeSheet();wiz.step='done';drawAll();};}

/* ---------- route trekken & plusjes ---------- */
function confirmTwice0(btn,msg,fn){let armed=!msg;btn.onclick=()=>{if(!armed){armed=true;btn.textContent='Zeker? Tik nog een keer';$('conf').textContent=msg;return;}fn();};}
function splitSeg(i){push();const a=cur.pts[i],b=cur.pts[i+1],np={id:uid(),x:Math.round((a.x+b.x)/2),y:Math.round((a.y+b.y)/2),it:'',c:'',photo:''};cur.pts.splice(i+1,0,np);sel=np.id;solve();save();drawAll();return np;}
function pointBubble(p,cx,cy){const b=$('bubble');b.innerHTML=`<button class="btn pri" id="bFoto">📷 Foto</button><button class="btn" id="bItem">Item kiezen…</button><button class="btn" id="bKlaar">Alleen een punt</button><button class="btn red" id="bDel">🗑 Verwijderen</button>`;
 b.hidden=false;const w=200,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2))+'px';b.style.top=(cy+16+h<innerHeight-8?cy+16:Math.max(8,cy-h-16))+'px';
 $('bFoto').onclick=()=>{b.hidden=true;photoFor=p.id;$('fCam').value='';$('fCam').click();};$('bItem').onclick=()=>{b.hidden=true;pointSheet(p.id,'items');};$('bKlaar').onclick=()=>{b.hidden=true;};$('bDel').onclick=()=>{b.hidden=true;push();cur.pts=cur.pts.filter(q=>q!==p);sel=null;solve();save();drawAll();};}
function rdp(P,eps){if(P.length<3)return P.slice();const a=P[0],b=P[P.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let dm=0,ix=0;
 for(let i=1;i<P.length-1;i++){const d=L>1e-6?Math.abs(dy*P[i][0]-dx*P[i][1]+b[0]*a[1]-b[1]*a[0])/L:Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(d>dm){dm=d;ix=i;}}
 return dm>eps?rdp(P.slice(0,ix+1),eps).slice(0,-1).concat(rdp(P.slice(ix),eps)):[a,b];}
function fitTrace(on){const I=$('mapI'),S=$('mapS');if(!I)return;traceBase=null;I.style.margin='';S.style.maxHeight='';
 if(on){applyZoom();requestAnimationFrame(()=>{const z=Math.max(1,S.clientHeight/(S.clientWidth*cur.H/cur.W));let cx=cur.W/2,cy=cur.H/2;
  if(cur.pts.length){const X=cur.pts.map(p=>p.x),Y=cur.pts.map(p=>p.y);cx=(Math.min(...X)+Math.max(...X))/2;cy=(Math.min(...Y)+Math.max(...Y))/2;}
  setView(z,cx,cy);drawMap();drawNav();});}
 else{zoom=1;applyZoom();}}
function startTrace(){trace={stroke:null};document.body.classList.add('trace');zoom=1;drawAll();fitTrace(true);drawMap();}
function endTrace(){trace=null;setEdit(false);document.body.classList.remove('trace');fitTrace(false);drawAll();if(cur.pts.length)toast('Route vast. Tik op de lijn voor een foto of item.');}
function finishStroke(){const S=trace.stroke;trace.stroke=null;const s=cur.W/$('svg').getBoundingClientRect().width;
 if(!S||S.length<3||Math.hypot(S[0][0]-S[S.length-1][0],S[0][1]-S[S.length-1][1])<12*s){drawMap();return;}
 let V=rdp(S,4*s).filter((q,i,A)=>i===0||Math.hypot(q[0]-A[i-1][0],q[1]-A[i-1][1])>10*s);
 V=V.map(q=>snapTo(q[0],q[1]));
 const last=cur.pts[cur.pts.length-1],first=cur.pts[0];push();
 const mk=q=>({id:uid(),x:Math.round(q[0]),y:Math.round(q[1]),it:'',c:'',photo:''});
 if(last&&Math.hypot(V[0][0]-last.x,V[0][1]-last.y)<28*s)cur.pts.push(...V.slice(1).map(mk));
 else if(first&&Math.hypot(V[V.length-1][0]-first.x,V[V.length-1][1]-first.y)<28*s)cur.pts.unshift(...V.slice(0,-1).map(mk));
 else cur.pts=V.map(mk);
 solve();save();drawAll();}
function traceGuide(g){g.hidden=false;requestAnimationFrame(()=>document.body.style.setProperty('--gh',g.offsetHeight+'px'));const n=cur.pts.length;
 g.innerHTML=n<2?`<h3>Trek de route</h3><p>Trek met je vinger over de rode lijn, van het begin tot het eind. Bij elke hoek en bocht komt een bolletje, midden op elke lijn een plusje.</p><div class="row2"><button class="btn" id="tSkip">Later</button></div>`
 :`<h3>Klopt de lijn?</h3><p>${n} bolletjes. Sleep een bolletje als het niet goed ligt. Met een <b>plusje</b> zet je er een punt bij. Trek vanaf het eind verder om de lijn te verlengen.</p><div class="row2"><button class="btn" id="tRe">Opnieuw trekken</button><button class="btn pri" id="tOk">Klaar ✓</button></div>`;
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('tSkip',endTrace);on('tOk',endTrace);on('tRe',()=>{push();cur.pts=[];save();drawAll();});}

/* ---------- nieuw ontwerp: begin en eind aantikken, rode lijn volgen ---------- */
let ends=null,redD=null;
async function redData(){if(redD&&redD.url===drawUrl)return redD;const im=await loadImg(drawUrl),f=Math.min(1,1200/Math.max(cur.W,cur.H)),W=Math.max(1,Math.round(cur.W*f)),H=Math.max(1,Math.round(cur.H*f));
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);const d=g.getImageData(0,0,W,H).data,N=W*H,red=new Uint8Array(N),near=new Uint8Array(N);
 for(let i=0;i<N;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];if(r>130&&r-gg>60&&r-b>55&&gg<130)red[i]=1;}
 const R=3;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!red[y*W+x])continue;for(let j=-R;j<=R;j++){const yy=y+j;if(yy<0||yy>=H)continue;for(let k=-R;k<=R;k++){const xx=x+k;if(xx>=0&&xx<W&&j*j+k*k<=R*R)near[yy*W+xx]=1;}}}
 redD={url:drawUrl,f,W,H,red,near};return redD;}
function nearestRed(D,x,y,rad){const cx=Math.round(x*D.f),cy=Math.round(y*D.f);let best=null,bd=1e9;
 for(let j=-rad;j<=rad;j++){const yy=cy+j;if(yy<0||yy>=D.H)continue;for(let k=-rad;k<=rad;k++){const xx=cx+k;if(xx<0||xx>=D.W)continue;const dd=j*j+k*k;if(dd<bd&&dd<=rad*rad&&D.red[yy*D.W+xx]){bd=dd;best=[xx,yy];}}}
 return best;}
function redPath(D,a,b){const W=D.W,H=D.H,N=W*H,dist=new Int32Array(N).fill(2147483647),prev=new Int32Array(N).fill(-1),s=a[1]*W+a[0],t=b[1]*W+b[0];
 const MAXC=360,B=[];for(let i=0;i<=MAXC;i++)B.push([]);dist[s]=0;B[0].push(s);let cur0=0,pending=1,done=new Uint8Array(N);
 const nb=[[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
 while(pending>0){const bk=B[cur0%(MAXC+1)];if(!bk.length){cur0++;continue;}const u=bk.pop();pending--;if(done[u]||dist[u]!==cur0)continue;done[u]=1;if(u===t)break;
  const ux=u%W,uy=(u-ux)/W;for(const[dx,dy,c]of nb){const x=ux+dx,y=uy+dy;if(x<0||y<0||x>=W||y>=H)continue;const v=y*W+x;if(done[v])continue;
   const w=D.red[v]?c:D.near[v]?c*2:c*25,nd=cur0+w;if(nd<dist[v]){dist[v]=nd;prev[v]=u;B[nd%(MAXC+1)].push(v);pending++;}}}
 if(prev[t]<0&&t!==s)return null;const P=[];let off=0;for(let v=t;v!==-1;v=prev[v]){P.push([v%W,(v-v%W)/W]);if(!D.red[v]&&!D.near[v])off++;}
 P.reverse();return{P,off,len:P.length};}
function startEnds(){ends={s:null,e:null,busy:false,done:false};trace=null;document.body.classList.remove('trace');document.body.classList.add('ends');setEdit(false);drawAll();
 requestAnimationFrame(()=>{const S=$('mapS');if(!S)return;const z=Math.max(1,S.clientHeight/(S.clientWidth*cur.H/cur.W));setView(z,cur.W/2,cur.H/2);drawMap();drawNav();});}
function endEnds(){ends=null;document.body.classList.remove('ends');setEdit(false);drawAll();if(cur.pts.length)toast('Route vast. Tik op de lijn voor een foto of item.');}
async function endsTap(x,y){if(ends.busy)return;let D=null;try{D=await redData();}catch(e){}
 const q=D&&nearestRed(D,x,y,Math.max(6,Math.round(30*D.f*cur.W/$('svg').getBoundingClientRect().width)));const pt=q?[q[0]/D.f,q[1]/D.f]:[x,y];
 if(!ends.s){ends.s=pt;ends.sq=q;if(!q)toast('Hier ligt geen rode lijn. Het punt staat waar je tikte.');drawMap();drawGuide();return;}
 ends.e=pt;ends.eq=q;if(!q)toast('Hier ligt geen rode lijn. Het punt staat waar je tikte.');ends.busy=true;drawMap();drawGuide();
 await sleep(60);let R=null;try{if(D){const a=ends.sq||[Math.round(ends.s[0]*D.f),Math.round(ends.s[1]*D.f)],b=q||[Math.round(x*D.f),Math.round(y*D.f)];R=redPath(D,a,b);}}catch(e){R=null;}
 ends.busy=false;const mk=p=>({id:uid(),x:Math.round(p[0]),y:Math.round(p[1]),it:'',c:'',photo:''});push();
 let V;if(R&&R.P.length>1){V=rdp(R.P,4.5).map(p=>[p[0]/D.f,p[1]/D.f]);V[0]=ends.s;V[V.length-1]=ends.e;V=V.filter((p,i,A)=>i===0||i===A.length-1||Math.hypot(p[0]-A[i-1][0],p[1]-A[i-1][1])>6/D.f);
  ends.off=R.off/Math.max(1,R.len);}else{V=[ends.s,ends.e];ends.off=1;}
 cur.pts=V.map(mk);ends.done=true;setEdit(true);solve();save();drawAll();requestAnimationFrame(()=>{try{viewTo(navRect('alles'));}catch(e){}});}
function endsLayer(s){let o='';const pin=(p,t,c)=>{if(!p)return;o+=`<circle cx="${p[0]}" cy="${p[1]}" r="${10*s}" fill="${c}" stroke="#fff" stroke-width="${3*s}"/><text x="${p[0]}" y="${p[1]-16*s}" font-size="${13*s}" font-weight="700" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="${3*s}" paint-order="stroke" font-family="system-ui,sans-serif">${t}</text>`;};
 pin(ends.s,'Begin','#1b1b1f');pin(ends.e,'Eind','#2f4fe0');return o;}
function endsGuide(g){g.hidden=false;requestAnimationFrame(()=>document.body.style.setProperty('--gh',g.offsetHeight+'px'));const n=cur.pts.length;
 g.innerHTML=ends.busy?`<h3>Rode lijn volgen…</h3><p>Even geduld, de app zoekt de lijn tussen begin en eind.</p>`
 :!ends.s?`<div class="stp"><b>1</b><span>van 2</span></div><h3>Tik op het begin</h3><p>Zoom en schuif naar de <b>aansluiting op het netwerk</b> en tik precies op de rode lijn.</p><div class="row2"><button class="btn" id="eHand">Zelf trekken</button></div>`
 :!ends.done?`<div class="stp"><b>2</b><span>van 2</span></div><h3>Tik op het eindpunt</h3><p>Tik op de rode lijn bij de <b>invoer van het pand</b>. De app volgt dan de lijn.</p><div class="row2"><button class="btn" id="eBack">Begin opnieuw</button></div>`
 :`<h3>Klopt de lijn?</h3><p>${ends.off>.25?'<b>Let op:</b> de app kon de rode lijn niet overal volgen. Kijk de lijn goed na. ':''}${n} bolletjes. Sleep een bolletje als het niet goed ligt, met een <b>plusje</b> zet je er een punt bij.</p><div class="row2"><button class="btn" id="eRe">Opnieuw aantikken</button><button class="btn pri" id="eOk">Klaar ✓</button></div><button class="lnk" id="eHand">Liever zelf trekken</button>`;
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('eBack',()=>{ends.s=null;ends.e=null;drawMap();drawGuide();});
 on('eRe',()=>{push();cur.pts=[];save();startEnds();});
 on('eOk',endEnds);
 on('eHand',()=>{ends=null;document.body.classList.remove('ends');push();cur.pts=[];save();startTrace();});}

/* ---------- nieuw ontwerp: kijkrichting en automatisch markeren ---------- */
let dirPick=null;
const routePx=()=>{let s=0;for(let i=1;i<cur.pts.length;i++)s+=len(cur.pts[i-1],cur.pts[i]);return s;};
const camScale=()=>cur.mpp||(T?T.scale:null);
const HFOV=q=>2*Math.atan(Math.min(q.w,q.h)/2/(0.71*Math.max(q.w,q.h)));
function autoMark(p,w,h){const c=p.cam,mpp=camScale();if(!c||c.dir==null||!mpp)return null;
 const Hc=1.5,th=(c.pitch??10)*Math.PI/180,f=0.71*Math.max(w,h),cx=w/2,cy=h/2,F=[Math.cos(c.dir),Math.sin(c.dir)],R=[-F[1],F[0]],NEAR=1,FAR=32,cs=Math.cos(th),sn=Math.sin(th);
 const c3=(x,y)=>{const dx=(x-c.x)*mpp,dy=(y-c.y)*mpp,X=dx*R[0]+dy*R[1],Z=dx*F[0]+dy*F[1];return[X,Hc*cs-Z*sn,Z*cs+Hc*sn];};
 const prj=q=>[cx+f*q[0]/q[2],cy+f*q[1]/q[2]];
 const clipZ=(a,b)=>{let t0=0,t1=1;const dz=b[2]-a[2];for(const[lim,sg]of[[NEAR,1],[FAR,-1]]){const v=sg*(a[2]-lim),dv=sg*dz;if(Math.abs(dv)<1e-9){if(v<0)return null;continue;}const t=-v/dv;if(dv>0)t0=Math.max(t0,t);else t1=Math.min(t1,t);}if(t0>=t1)return null;const L=t=>a.map((v,i)=>v+(b[i]-v)*t);return[L(t0),L(t1)];};
 const clip2=(a,b)=>{let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const[pp,q]of[[-dx,a[0]],[dx,w-a[0]],[-dy,a[1]],[dy,h-a[1]]]){if(pp===0){if(q<0)return null;continue;}const r=q/pp;if(pp<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);}if(t0>=t1)return null;return[[a[0]+dx*t0,a[1]+dy*t0],[a[0]+dx*t1,a[1]+dy*t1]];};
 const P=rdp(cur.pts.map(q=>[q.x,q.y]),1.2/mpp),arrows=[];
 for(let i=0;i<P.length-1;i++){const z=clipZ(c3(...P[i]),c3(...P[i+1]));if(!z)continue;const s2=clip2(prj(z[0]),prj(z[1]));if(!s2)continue;
  if(Math.hypot(s2[1][0]-s2[0][0],s2[1][1]-s2[0][1])<.05*w)continue;arrows.push([s2[0][0]/w,s2[0][1]/h,s2[1][0]/w,s2[1][1]/h]);}
 const symAt=q=>{const v=c3(q.x,q.y);if(v[2]<NEAR||v[2]>FAR)return null;const[u,vv]=prj(v);if(u<0||u>w||vv<0||vv>h)return null;return{x:u/w,y:vv/h,s:Math.max(.03,Math.min(.25,f*.4/v[2]/w))};};
 const extra=[];cur.pts.forEach(q=>{if(q===p||!ITEMS[q.it])return;const s=symAt(q);if(s)extra.push({it:q.it,...s});});
 return{w,h,sym:ITEMS[p.it]?symAt(p):null,arrows,extra,auto:1};}
function startDir(p){if(!p||!p.photo)return;closeSheet();hideBubble();
 if(!p.cam)p.cam={x:p.x,y:p.y};
 if(p.cam.dir==null){const i=cur.pts.indexOf(p),a=cur.pts[i-1]||p,b=cur.pts[i+1]||p;p.cam.dir=(a===b)?-Math.PI/2:Math.atan2(b.y-a.y,b.x-a.x);}
 dirPick={id:p.id,old:JSON.stringify(p.cam)};setEdit(false);document.body.classList.add('dirpick');drawAll();
 const mpp=camScale(),wd=mpp?70/mpp:cur.W/3;requestAnimationFrame(()=>{viewTo({cx:p.cam.x,cy:p.cam.y,w:wd,h:wd});drawMap();});}
function dirP(){return dirPick&&cur.pts.find(q=>q.id===dirPick.id);}
function dirTap(x,y){const p=dirP();if(!p)return;if(Math.hypot(x-p.cam.x,y-p.cam.y)<2)return;p.cam.dir=Math.atan2(y-p.cam.y,x-p.cam.x);drawMap();}
function endDir(){dirPick=null;document.body.classList.remove('dirpick');drawAll();}
function coneSvg(p,s,big){const c=p.cam;if(!c||c.dir==null)return'';const mpp=camScale(),L=big?(mpp?Math.max(25/mpp,90*s):150*s):34*s,ha=0.49;
 const a1=c.dir-ha,a2=c.dir+ha,P1=[c.x+L*Math.cos(a1),c.y+L*Math.sin(a1)],P2=[c.x+L*Math.cos(a2),c.y+L*Math.sin(a2)];
 let o='';if(Math.hypot(c.x-p.x,c.y-p.y)>3*s)o+=`<line x1="${c.x}" y1="${c.y}" x2="${p.x}" y2="${p.y}" stroke="#2f4fe0" stroke-width="${1.6*s}" stroke-dasharray="${4*s} ${3*s}"/>`;
 o+=`<path d="M${c.x} ${c.y}L${P1[0]} ${P1[1]}A${L} ${L} 0 0 1 ${P2[0]} ${P2[1]}Z" fill="#2f4fe0" fill-opacity="${big?.22:.16}" stroke="#2f4fe0" stroke-opacity=".7" stroke-width="${(big?2:1.2)*s}" pointer-events="none"/>`;
 o+=`<circle cx="${c.x}" cy="${c.y}" r="${(big?8:5)*s}" fill="#2f4fe0" stroke="#fff" stroke-width="${2*s}" pointer-events="none"/>`;return o;}
function camLayer(s){if(!cur.v2)return'';let o='';const dp=dirP();cur.pts.forEach(p=>{if(p.photo&&p.cam&&p!==dp)o+=coneSvg(p,s,false);});if(dp)o+=coneSvg(dp,s,true);return o;}
function dirGuide(g){const p=dirP();if(!p){dirPick=null;g.hidden=true;return;}g.hidden=false;requestAnimationFrame(()=>document.body.style.setProperty('--gh',g.offsetHeight+'px'));
 const need=!camScale();
 g.innerHTML=`<div class="dirh"><div class="dth">${urls[p.photo]?`<img src="${urls[p.photo]}" alt="">`:''}</div><div><h3>Welke kant keek je op?</h3><p>Tik op de kaart in de richting waarin je de foto maakte.</p></div></div>
 ${need?`<label class="dlab" for="rLen">Hoe lang is de hele route ongeveer? (meter)</label><input id="rLen" inputmode="decimal" placeholder="bv. 120">`:''}
 <div class="row2" style="margin-top:8px"><button class="btn" id="dL" aria-label="15 graden linksom">⟲ 15°</button><button class="btn" id="dR" aria-label="15 graden rechtsom">⟳ 15°</button></div>
 <div class="row2" style="margin-top:8px"><button class="btn" id="dX">Overslaan</button><button class="btn pri" id="dOk">Klaar ✓</button></div>`;
 const on=(id,fn)=>{const e=$(id);if(e)e.onclick=fn;};
 on('dL',()=>{p.cam.dir-=Math.PI/12;drawMap();});on('dR',()=>{p.cam.dir+=Math.PI/12;drawMap();});
 on('dX',()=>{try{p.cam=JSON.parse(dirPick.old);}catch(e){}endDir();pointSheet(p.id,'foto');});
 on('dOk',async()=>{if(need){const v=parseFloat(($('rLen').value||'').replace(',','.')),L=routePx();if(!(v>0)||!L){toast('Vul de lengte van de route in');return;}cur.mpp=v/L;}
  let m=null;try{const im=await loadImg(urls[p.photo]);m=autoMark(p,im.naturalWidth,im.naturalHeight);}catch(e){}
  push();if(m)p.mark=m;save();endDir();pointSheet(p.id,'foto');
  if(m&&!m.arrows.length&&!m.sym&&!(m.extra||[]).length)toast('De route is vanaf hier niet in beeld. Klopt de richting?');else toast('Pijlen automatisch gezet','✎ Aanpassen',()=>markEditor(p));});}
function offBubble(x,y,bp,cx,cy){ghost={x,y};drawMap();const b=$('bubble');
 b.innerHTML=`<button class="btn pri" id="bFoto">📷 Foto vanaf hier</button><button class="btn" id="bGal">Foto uit galerij</button><button class="btn red" id="bX">✕ Annuleren</button>`;
 b.hidden=false;const w=200,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2))+'px';b.style.top=(cy+16+h<innerHeight-8?cy+16:Math.max(8,cy-h-16))+'px';
 const go=id=>{pendingAdd={x:bp[0],y:bp[1],cam:{x:Math.round(x),y:Math.round(y)}};b.hidden=true;$(id).value='';$(id).click();};
 $('bFoto').onclick=()=>go('fCam');$('bGal').onclick=()=>go('fPick');$('bX').onclick=()=>{b.hidden=true;ghost=null;drawMap();};}

/* ---------- foto markeren ---------- */
function arrowPoly(a,w){const[x1,y1,x2,y2]=a.map((v,i)=>v*(i%2?1:1)),L=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/L,uy=(y2-y1)/L,nx=-uy,ny=ux,t=.014*w,hl=Math.min(.05*w,L*.5),hw=.034*w,bx=x2-ux*hl,by=y2-uy*hl;
 return[[x1+nx*t,y1+ny*t],[bx+nx*t,by+ny*t],[bx+nx*hw,by+ny*hw],[x2,y2],[bx-nx*hw,by-ny*hw],[bx-nx*t,by-ny*t],[x1-nx*t,y1-ny*t]].map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ');}
function symSvg(I,cx,cy,rx,w){if(!I)return'';const ry=rx*.45,sw=.008*w;let o='';
  if(I.sh==='ci')o+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${I.f}" stroke="${I.s}" stroke-width="${sw}" ${I.dash?`stroke-dasharray="${sw*2} ${sw*1.5}"`:''}/>`;
  else o+=`<polygon points="${[[cx-rx*.75,cy-ry],[cx+rx*.75,cy-ry],[cx+rx,cy+ry],[cx-rx,cy+ry]].map(q=>q.join(',')).join(' ')}" fill="${I.f}" stroke="${I.s}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if(I.t)o+=`<text x="${cx}" y="${cy+ry*.35}" font-size="${ry*.95}" font-weight="700" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif">${I.t}</text>`;
 return o;}
function markLayer(p,m){if(!m)return'';const w=m.w,h=m.h,I=ITEMS[p.it];let o='';
 const col=I&&!m.auto?{f:I.f,s:I.s}:{f:'#943a22',s:'#3bdc5a'};
 for(const a of m.arrows){const A=[a[0]*w,a[1]*h,a[2]*w,a[3]*h];o+=`<polygon points="${arrowPoly(A,w)}" fill="${col.f==='#fff'?'#943a22':col.f}" stroke="${col.s}" stroke-width="${.007*w}" stroke-linejoin="round"/>`;}
 if(I&&m.sym)o+=symSvg(I,m.sym.x*w,m.sym.y*h,m.sym.s*w,w);
 (m.extra||[]).forEach(e=>{o+=symSvg(ITEMS[e.it],e.x*w,e.y*h,e.s*w,w);});
 return o;}
function photoHtml(p){const u=urls[p.photo];if(!u)return'geen foto';const m=p.mark;
 return`<div class="mph"><img src="${u}" alt="">${m?`<svg viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="xMidYMid slice">${markLayer(p,m)}</svg>`:''}</div>`;}
function proposal(p,w,h){if(p.cam&&p.cam.dir!=null){const a=autoMark(p,w,h);if(a)return a;}const i=cur.pts.indexOf(p),pr=cur.pts[i-1],nx=cur.pts[i+1];
 let d=0;if(pr&&nx){d=Math.atan2(nx.y-p.y,nx.x-p.x)-Math.atan2(p.y-pr.y,p.x-pr.x);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;}
 const has=!!ITEMS[p.it],arrows=[];
 if(pr||!nx)arrows.push([.5,.99,.5,has?.81:.74]);
 if(nx){const sx=.5+Math.sin(d)*.06,ex=Math.max(.06,Math.min(.94,.5+Math.sin(d)*.34)),ey=Math.max(.2,.64-Math.max(.12,Math.cos(d))*.28);arrows.push([sx,has?.63:.7,ex,ey]);}
 return{w,h,sym:{x:.5,y:.72,s:.13},arrows};}
function markEditor(p){const u=urls[p.photo];if(!u)return;closeSheet();
 loadImg(u).then(im=>{const w=im.naturalWidth,h=im.naturalHeight;let m=p.mark?JSON.parse(JSON.stringify(p.mark)):proposal(p,w,h);m.w=w;m.h=h;let selA=m.arrows.length-1;
  const ov=document.createElement('div');ov.className='med';ov.innerHTML=`<div class="medtop"><b>Markeren · foto ${nums()[p.id]||''}</b><span>${ITEMS[p.it]?esc(ITEMS[p.it].l):'Geen item gekozen, alleen pijlen'}</span></div>
   <div class="stage"><div class="sw"><img src="${u}" alt=""><svg id="msvg" viewBox="0 0 ${w} ${h}"></svg></div></div>
   <p class="mhint">Sleep de bolletjes. Grote bolletjes zijn pijlpunten.</p>
   <div class="medbar">${ITEMS[p.it]?`<button class="btn" id="sMin" aria-label="Symbool kleiner">◯−</button><button class="btn" id="sPlus" aria-label="Symbool groter">◯+</button>`:''}<button class="btn" id="aAdd">+ Pijl</button><button class="btn" id="aDel">Pijl weg</button><button class="btn" id="mReset">Voorstel</button></div>
   <div class="medbar"><button class="btn" id="mCancel">Annuleren</button>${p.mark?'<button class="btn red" id="mOff">Wissen</button>':''}<button class="btn pri" id="mOk">Klaar</button></div>`;
  document.body.appendChild(ov);const S=ov.querySelector('#msvg');
  const sc=()=>w/S.getBoundingClientRect().width;
  const draw=()=>{const k=sc(),r=13*k;let o=markLayer(p,m);if(ITEMS[p.it]&&m.sym)o+=`<ellipse cx="${m.sym.x*w}" cy="${m.sym.y*h}" rx="${m.sym.s*w}" ry="${m.sym.s*w*.45}" fill="transparent" data-h="sym"/>`;
   m.arrows.forEach((a,i)=>{o+=`<line x1="${a[0]*w}" y1="${a[1]*h}" x2="${a[2]*w}" y2="${a[3]*h}" stroke="transparent" stroke-width="${30*k}" data-sel="${i}"/>`;
    o+=`<circle cx="${a[0]*w}" cy="${a[1]*h}" r="${r*.8}" fill="#fff" stroke="${i===selA?'#ff6a13':'#1d2529'}" stroke-width="${3*k}" data-h="a${i}s"/><circle cx="${a[2]*w}" cy="${a[3]*h}" r="${r}" fill="${i===selA?'#ff6a13':'#fff'}" stroke="#1d2529" stroke-width="${3*k}" data-h="a${i}e"/>`;});
   if(ITEMS[p.it]&&m.sym){const rx=m.sym.s*w;o+=`<circle cx="${m.sym.x*w+rx*.62}" cy="${m.sym.y*h}" r="${r*.85}" fill="#fff" fill-opacity=".9" stroke="#ff6a13" stroke-width="${3*k}" data-h="sym"/>`;}
   (m.extra||[]).forEach((e,i)=>{o+=`<circle cx="${e.x*w}" cy="${e.y*h}" r="${r*.85}" fill="#fff" fill-opacity=".85" stroke="#2f4fe0" stroke-width="${3*k}" data-h="x${i}"/>`;});
   S.innerHTML=o;};
  draw();addEventListener('resize',draw);
  let dr=null;const P=e=>{const q=S.createSVGPoint();q.x=e.clientX;q.y=e.clientY;const r=q.matrixTransform(S.getScreenCTM().inverse());return[Math.max(0,Math.min(1,r.x/w)),Math.max(0,Math.min(1,r.y/h))];};
  S.addEventListener('pointerdown',e=>{const t=e.target;if(t.dataset.sel){selA=+t.dataset.sel;draw();return;}if(!t.dataset.h)return;e.preventDefault();S.setPointerCapture(e.pointerId);dr=t.dataset.h;const mm=dr.match(/^a(\d+)/);if(mm)selA=+mm[1];});
  S.addEventListener('pointermove',e=>{if(!dr)return;const[x,y]=P(e);if(dr==='sym'){m.sym.x=x;m.sym.y=y;}else if(dr[0]==='x'){const e=m.extra[+dr.slice(1)];e.x=x;e.y=y;}else{const mm=dr.match(/^a(\d+)([se])$/),a=m.arrows[+mm[1]];if(mm[2]==='s'){a[0]=x;a[1]=y;}else{a[2]=x;a[3]=y;}}draw();});
  const end=()=>{dr=null;};S.addEventListener('pointerup',end);S.addEventListener('pointercancel',end);
  const on=(id,f)=>{const el=ov.querySelector('#'+id);if(el)el.onclick=f;};
  const close=()=>{removeEventListener('resize',draw);ov.remove();};
  on('sMin',()=>{if(!m.sym)return;m.sym.s=Math.max(.04,m.sym.s/1.2);draw();});on('sPlus',()=>{if(!m.sym)return;m.sym.s=Math.min(.4,m.sym.s*1.2);draw();});
  on('aAdd',()=>{m.arrows.push([.35,.6,.65,.4]);selA=m.arrows.length-1;draw();});
  on('aDel',()=>{if(selA>=0&&m.arrows.length){m.arrows.splice(selA,1);selA=m.arrows.length-1;draw();}});
  on('mReset',()=>{m=proposal(p,w,h);selA=m.arrows.length-1;draw();});
  on('mCancel',()=>{close();pointSheet(p.id,'foto');});
  on('mOff',()=>{push();delete p.mark;save();close();drawAll();pointSheet(p.id,'foto');});
  on('mOk',()=>{push();p.mark=m;save();close();drawAll();pointSheet(p.id,'foto');toast('Markering opgeslagen');});});}

/* ---------- locatiemenu ---------- */
function togglePos(){if(watch!==null&&follow){follow=false;gpsOff();$('meBtn').setAttribute('aria-pressed',false);drawAll();return;}gpsOn();follow=!!T;userMoved=false;$('meBtn').setAttribute('aria-pressed',true);drawAll();if(T)setNav('hier');}
const ICO={pos:'<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="#ff6a13"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>',
 geo:'<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h10l-2 3 2 3H5" fill="none" stroke="#1d2529" stroke-width="2" stroke-linejoin="round"/><circle cx="19" cy="19" r="2.5" fill="#1d2529"/></svg>',
 metro:'<svg viewBox="0 0 24 24"><path d="M3 17h6V7h6v10h6" fill="none" stroke="#ff6a13" stroke-width="2.6" stroke-linejoin="round"/><circle cx="3" cy="17" r="2.2" fill="#1d2529"/><circle cx="12" cy="7" r="2.2" fill="#1d2529"/><circle cx="21" cy="17" r="2.2" fill="#1d2529"/></svg>',
 kruim:'<svg viewBox="0 0 24 24"><ellipse cx="8" cy="15" rx="2.6" ry="4" fill="#1d2529"/><ellipse cx="16" cy="8" rx="2.6" ry="4" fill="#1d2529"/><circle cx="4" cy="22" r="1" fill="#ff6a13"/><circle cx="12" cy="20" r="1" fill="#ff6a13"/><circle cx="20" cy="15" r="1" fill="#ff6a13"/></svg>'};
const miBtn=(id,ic,t,s)=>`<button class="mi" id="${id}"><span class="mic">${ic}</span><span><b>${t}</b><small>${s}</small></span></button>`;
function indoorItems(){const I=cur.indoor,n=I?I.haltes.length:0,cont=I?` · verder gaan (${n} halte${n===1?'':'s'})`:'';
 return`<div class="msep">Binnentracé vanaf hier</div><div class="mlist">${miBtn('lmMetro',ICO.metro,'Indoor metrolijn','Ruimte voor ruimte, zonder sensoren'+cont)}${miBtn('lmKruim',ICO.kruim,'Indoor broodkruimelspoor','Telefoon meet afstand en richting'+cont)}</div>`;}
function bindIndoorItems(ptId){$('lmMetro').onclick=()=>{closeSheet();openIndoor('metrolijn',ptId);};$('lmKruim').onclick=()=>{closeSheet();openIndoor('broodkruimel',ptId);};}
function locMenu(){const it=miBtn;
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Locatie</h2><div class="mlist">
 ${it('lmPos',ICO.pos,'Mijn positie op de tekening',watch!==null&&follow?'Staat aan · tik om uit te zetten':T?'Blauwe stip volgen':'Werkt na koppelen aan gps')}
 ${it('lmGeo',ICO.geo,T?'Gps-koppeling':'Koppel aan gps',T?'Gekoppeld · bekijken of opnieuw koppelen':'Tekening koppelen met twee punten')}
 </div>
 <div class="row2"><button class="btn dk" id="lmClose">Sluiten</button></div>`;
 $('sheet').hidden=false;$('lmClose').onclick=closeSheet;
 $('lmPos').onclick=()=>{closeSheet();togglePos();};$('lmGeo').onclick=()=>{closeSheet();geoMenu();};
}

/* ---------- binnentracé: data ---------- */
const ROOMS=['Gang','Kelder','Schacht','MER','Trappenhuis','Plafond','Doorvoer','Patchkast'];
const VERB=['kabelgoot','buis','boven plafond','onder vloer','door wand/vloer (doorvoer)','anders'];
const isDoor=v=>v&&v.type==='door wand/vloer (doorvoer)';
const isKast=h=>/^(MER|Patchkast|Serverkast)$/i.test(h.ruimtetype||'');
const r1=v=>Math.round(v*10)/10,fmtM=v=>String(r1(v)).replace('.',',');
let IND=null,sens=null,wl=null;
function ensureIndoor(mode){const inv=cur.pts.find(p=>p.it==='inv'||p.it==='brw');
 if(!cur.indoor)cur.indoor={id:uid(),schouwId:cur.id,modus:mode,startpunt:inv?{type:'IN',ptId:inv.id}:{type:'voordeur'},haltes:[],spoor:[],floor:0};
 else if(cur.indoor.startpunt.type==='voordeur'&&inv)cur.indoor.startpunt={type:'IN',ptId:inv.id};
 return cur.indoor;}
const renum=()=>IND.haltes.forEach((h,i)=>h.nummer=i+1);
function fotoNrs(){let n=0;const m={};IND.haltes.forEach(h=>h.fotos.forEach(k=>m[k]=++n));return m;}
function roomList(){const u=ls.get('roomUse',{}),all=[...ROOMS,...ls.get('roomCustom',[])];return all.map((v,i)=>({v,i,n:u[v]||0})).sort((a,b)=>b.n-a.n||a.i-b.i).map(x=>x.v);}
function segLen(k){const prev=k>0?IND.haltes[k-1].anker:null;let x=prev?prev.x:0,y=prev?prev.y:0,L=0,any=false;
 for(const s of IND.spoor){if(s.seg!==k)continue;any=true;if(s.pause){L+=s.len||0;continue;}L+=Math.hypot(s.x-x,s.y-y);x=s.x;y=s.y;}return any?L:null;}
const curPos=()=>{for(let i=IND.spoor.length-1;i>=0;i--)if(!IND.spoor[i].pause)return IND.spoor[i];return{x:0,y:0,c:0};};

/* ---------- binnentracé: doorsnede ---------- */
const DS={dx:72,x0:54,bh:62,top:8};
function dsSvg(hl=-1,drag=null){const H=IND.haltes,fl=[0,IND.floor,...H.map(h=>h.verdieping)],mn=Math.min(...fl),mx=Math.max(...fl),nb=mx-mn+1;
 const W=Math.max(DS.x0+(H.length+1)*DS.dx+20,Math.min(560,(document.querySelector('.app')||{}).clientWidth||360)),Ht=DS.top*2+nb*DS.bh,yF=f=>DS.top+(mx-f)*DS.bh+DS.bh/2,xI=i=>DS.x0+i*DS.dx;
 let o='';for(let f=mx;f>=mn;f--){const y=DS.top+(mx-f)*DS.bh;o+=`<rect x="0" y="${y}" width="${W}" height="${DS.bh}" fill="${f%2?'#eef0ee':'#f7f8f7'}"/><line x1="0" x2="${W}" y1="${y+DS.bh}" y2="${y+DS.bh}" stroke="#d9ddda"/><g class="fl" data-f="${f}"><rect x="0" y="${y}" width="58" height="26" fill="transparent"/><text x="8" y="${y+17}" font-size="13" font-weight="700" fill="${contrast?'#000':'#5d676c'}" font-family="Barlow,sans-serif">${f<0?'−'+(-f):f}${f===-1?' kelder':''}</text></g>`;}
 // spoor: grijze stippellijn achter de route
 if(IND.spoor.length){let d='';for(let k=0;k<=H.length;k++){const pts=IND.spoor.filter(s=>s.seg===k&&!s.pause);if(!pts.length)continue;
   const a=k>0?H[k-1].anker||{x:0,y:0}:{x:0,y:0},b=k<H.length&&H[k].anker?H[k].anker:pts[pts.length-1],L=segLen(k)||1,bx=b.x-a.x,by=b.y-a.y,bl=Math.hypot(bx,by)||1;
   const xa=xI(k),xb=k<H.length?xI(k+1):xI(k)+DS.dx*.8,fa=k>0?H[k-1].verdieping:0;let c=0,px=a.x,py=a.y;d+=`M${xa} ${yF(fa)+9}`;
   for(const s of pts){c+=Math.hypot(s.x-px,s.y-py);px=s.x;py=s.y;const off=Math.max(-14,Math.min(14,((s.x-a.x)*by-(s.y-a.y)*bx)/bl*2));d+=` L${(xa+(xb-xa)*Math.min(1,c/L)).toFixed(1)} ${(yF(s.verdieping)+9+off).toFixed(1)}`;}}
  o+=`<path d="${d}" fill="none" stroke="#8a9397" stroke-width="1.6" stroke-dasharray="3 3"/>`;}
 // route
 let p=`M${xI(0)} ${yF(0)}`,pf=0;H.forEach((h,i)=>{const x=xI(i+1);if(h.verdieping!==pf)p+=` L${x} ${yF(pf)} L${x} ${yF(h.verdieping)}`;else p+=` L${x} ${yF(h.verdieping)}`;pf=h.verdieping;});
 o+=`<path d="${p}" fill="none" stroke="${OR}" stroke-width="${contrast?10:7}" stroke-linejoin="round" stroke-linecap="round"/>`;DS.last={W,Ht,mx,mn,path:p};
 // start
 const sx=xI(0),sy=yF(0);o+=IND.startpunt.type==='IN'?`<circle cx="${sx}" cy="${sy}" r="13" fill="#943a22" stroke="#3bdc5a" stroke-width="3"/><text x="${sx}" y="${sy+4.5}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff" font-family="Barlow,sans-serif">IN</text>`
  :`<path d="M${sx} ${sy-14} L${sx+13} ${sy-3} V${sy+12} H${sx-13} V${sy-3}Z" fill="#1d2529" stroke="#fff" stroke-width="2"/><rect x="${sx-4}" y="${sy+2}" width="8" height="10" fill="#ff6a13"/>`;
 o+=`<text x="${sx}" y="${sy+28}" font-size="11" text-anchor="middle" fill="#5d676c" font-family="Barlow,sans-serif">${IND.startpunt.type==='IN'?'Invoering':'Voordeur'}</text>`;
 H.forEach((h,i)=>{let x=xI(i+1);const y=yF(h.verdieping),ph=h.fotos.length>0,hi=i===hl,st=ph?'#ff6a13':'#1d2529',sw=ph?4:2.5;
  if(drag&&drag.i===i)x=drag.x;
  o+=`<g class="hl" data-h="${i}">${hi?`<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#1d2529" stroke-width="2" stroke-dasharray="4 3"/>`:''}`;
  o+=isKast(h)?`<rect x="${x-13}" y="${y-11}" width="26" height="22" rx="2" fill="#fff" stroke="${ph?'#ff6a13':'#3bdc5a'}" stroke-width="${sw}"/>`:`<circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="${st}" stroke-width="${sw}"/>`;
  o+=`<text x="${x}" y="${y+4.5}" font-size="12.5" font-weight="700" text-anchor="middle" fill="#1b1b1b" font-family="Barlow,sans-serif">${i+1}</text>`;
  o+=`<text x="${x}" y="${y+28}" font-size="11" text-anchor="middle" fill="#5d676c" font-family="Barlow,sans-serif">${esc((h.ruimtetype||'Halte').slice(0,11))}</text><circle cx="${x}" cy="${y}" r="24" fill="transparent"/></g>`;});
 return`<svg viewBox="0 0 ${W} ${Ht}" width="${W}" height="${Ht}" class="dsv">${o}</svg>`;}

/* ---------- binnentracé: scherm ---------- */
function openIndoor(mode,ptId){IND=ensureIndoor(mode);dzi=1;dsFollow=true;dsMoved=false;dsFloor=null;dsFocus=null;IND._n=-1;compassUp=false;if(ptId)IND.startpunt={type:'IN',ptId};if(IND.modus!==mode){IND.modus=mode;if(mode==='metrolijn')stopSensors();}save();
 view='indoor';follow=false;gpsOff();document.body.classList.remove('wiz','trace','editing');
 $('fCam').onchange=e=>indoorPhoto(e.target.files[0]);$('fPick').onchange=e=>indoorPhoto(e.target.files[0]);renderIndoor();scrollTo({top:0});}
function lastText(){const H=IND.haltes;if(!H.length){const L=sens&&!sens.calib?segLen(0):null;return`Nog geen haltes. Start bij ${IND.startpunt.type==='IN'?'de invoering':'de voordeur'}.`+(L!=null?`<br><span class="note">Nu onderweg: ca. ${fmtM(L)} m sinds de start</span>`:'');}
 const h=H[H.length-1],v=h.verbinding,from=H.length>1?'halte '+(H.length-1):(IND.startpunt.type==='IN'?'invoering':'voordeur');
 let s=`<b>Laatste stuk:</b> ${from} → halte ${H.length}`;if(v.type)s+=` · ${v.type}`;if(v.lengte!=null)s+=` · ${v.lengteBron==='geschat'?'ca. ':''}${fmtM(v.lengte)} m`;if(isDoor(v)&&v.brandwerend!=null)s+=` · brandwerend ${v.brandwerend?'ja':'nee'}`;
 if(sens&&!sens.calib){const L=segLen(H.length);if(L!=null)s+=`<br><span class="note">Nu onderweg: ca. ${fmtM(L)} m sinds halte ${H.length}</span>`;}return s;}
function sensBar(){if(IND.modus!=='broodkruimel')return'';
 if(!sens)return`<div class="sbar"><span class="spst off">Spoor uit</span><button class="btn pri" id="sStart">Spoor starten</button><button class="btn" id="sCal">⚙ Kalibreren</button></div>`;
 return`<div class="sbar"><span class="spst ${sens.paused?'off':'on'}">${sens.paused?'Spoor gepauzeerd':'Spoor aan'}</span><button class="btn" id="sPause">${sens.paused?'▶ Hervat':'⏸ Pauze'}</button><button class="btn" id="sHome">Terug bij start</button><button class="btn" id="sCal">⚙</button></div>${!wl&&sens?`<p class="wakew" id="wakeW">Scherm kan uitgaan. Dan stopt het meten. <button class="btn" id="sWake">Scherm aan houden</button></p>`:''}`;}
function renderIndoor(){if(view!=='indoor')return;const prevC=$('dsw')&&$('dsw').querySelector('svg')?dsCenter():null;const n=IND.haltes.length;
 app.innerHTML=`<div class="top"><button class="back" id="iBk">‹ Buitentracé</button><br><small>${esc(cur.addr||'')}${cur.addr?' · ':''}${esc(cur.name)}</small><h1>Binnentracé</h1>
  <div class="chips"><span class="geo on"><i></i>${IND.modus==='metrolijn'?'Indoor metrolijn':'Indoor broodkruimelspoor'}</span><button class="geo" id="iMode">Modus wisselen</button></div>${sensBar()}</div>
 <div class="mapWrap"><div class="dsw" id="dsw">${dsSvg()}</div><div class="ov" id="ovIn"></div></div>
 <div class="sec"><p class="last" id="iLast">${lastText()}</p>
  <span class="lab">Ruimtetype · tik maakt een nieuwe halte</span><div class="rchips">${roomList().map(r=>`<button class="btn rc" data-room="${esc(r)}">${esc(r)}</button>`).join('')}<button class="btn rc" id="rPlus" aria-label="Eigen ruimtenaam">+</button></div>
  <span class="lab">Verdieping voor de volgende halte</span><div class="step"><button class="btn" id="fMin" aria-label="Verdieping lager">–</button><b id="fVal">${IND.floor<0?'−'+(-IND.floor):IND.floor}${IND.floor===-1?' (kelder)':''}</b><button class="btn" id="fPlus" aria-label="Verdieping hoger">+</button></div>
  <p class="note" style="margin-top:14px">Tik op een halte om hem te openen. Houd een halte vast om te wijzigen, te verwijderen of te verslepen.</p>
  <div class="row2"><button class="btn" id="iRep">Rapport / PDF</button></div></div>
 <div class="ibar"><button class="btn big" id="iFoto">📷 Foto</button><button class="btn pri big" id="iHalte">Halte hier</button></div>`;
 document.body.classList.add('indoor');
 $('iBk').onclick=()=>{stopSensors();document.body.classList.remove('indoor');openProject(cur.id);};
 $('iMode').onclick=()=>{IND.modus=IND.modus==='metrolijn'?'broodkruimel':'metrolijn';if(IND.modus==='metrolijn'){stopSensors();toast('Metrolijn: sensoren uit. Het spoor blijft bewaard.');}save();renderIndoor();};
 document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>newHalte(b.dataset.room));
 $('rPlus').onclick=customRoom;
 $('fMin').onclick=()=>{IND.floor--;save();renderIndoor();};$('fPlus').onclick=()=>{IND.floor++;save();renderIndoor();};
 $('iHalte').onclick=()=>newHalte('');
 $('iFoto').onclick=()=>{if(!n){toast('Maak eerst een halte, dan hoort de foto daarbij.');return;}photoHalte=n-1;$('fCam').value='';$('fCam').click();};
 $('iRep').onclick=()=>{stopSensors();document.body.classList.remove('indoor');report();};
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('sStart',startSpoor);on('sCal',()=>calibrate(false));on('sPause',togglePause);on('sHome',backAtStart);on('sWake',keepAwake);
 bindDs();const ch=IND.haltes.length!==IND._n;IND._n=IND.haltes.length;dsAfterRender.c=prevC;dsAfterRender(ch);}
function refreshIndoor(){if(view!=='indoor')return;const w=$('dsw'),c=dsCenter();w.innerHTML=dsSvg();$('iLast').innerHTML=lastText();const ch=IND.haltes.length!==IND._n;IND._n=IND.haltes.length;dsAfterRender.c=c;dsAfterRender(ch);}
function customRoom(){$('sheetBody').innerHTML=`<h2 style="font-size:22px">Eigen ruimtenaam</h2><label for="rn">Naam</label><input id="rn" placeholder="bv. Meterkast"><div class="row2"><button class="btn" id="rc">Annuleren</button><button class="btn pri" id="ro">Halte maken</button></div>`;
 $('sheet').hidden=false;setTimeout(()=>$('rn').focus(),50);$('rc').onclick=closeSheet;
 $('ro').onclick=()=>{const v=$('rn').value.trim();if(!v)return;const c=ls.get('roomCustom',[]);if(!c.includes(v)&&!ROOMS.includes(v)){c.push(v);ls.set('roomCustom',c);}closeSheet();newHalte(v);};}
function newHalte(type){const k=IND.haltes.length,h={id:uid(),nummer:k+1,ruimtetype:type,verdieping:IND.floor,fotos:[],notitie:'',verbinding:{type:'',lengte:null,lengteBron:'',brandwerendDichtzetten:null}};
 if(IND.modus==='broodkruimel'&&IND.spoor.some(s=>s.seg===k)){const L=segLen(k);if(L!=null){h.verbinding.lengte=r1(L);h.verbinding.lengteBron='geschat';}}
 if(sens){const p=curPos();h.anker={x:p.x,y:p.y,c:p.c||0};}
 if(type)bump('roomUse',type);dsFollow=true;dsMoved=false;dsFocus=null;dsFloor=null;IND.haltes.push(h);renum();save();renderIndoor();connSheet(k,true);}
function connSheet(i,isNew){const h=IND.haltes[i],v=h.verbinding,from=i>0?'halte '+i:(IND.startpunt.type==='IN'?'de invoering':'de voordeur');
 const draw=()=>{$('sheetBody').innerHTML=`<h2 style="font-size:22px">Hoe loopt de kabel hierheen?</h2><p class="note">Van ${from} naar halte ${i+1}${h.ruimtetype?' · '+esc(h.ruimtetype):''}</p>
  <div class="vchips">${VERB.map(t=>`<button class="btn vc" data-v="${t}" aria-pressed="${v.type===t}">${t}</button>`).join('')}</div>
  <label for="vl">Lengte in meters (mag leeg)</label><input id="vl" inputmode="decimal" value="${v.lengte!=null?fmtM(v.lengte):''}" placeholder="bv. 12">${v.lengteBron==='geschat'?'<p class="note">Geschat met het broodkruimelspoor. Pas aan als je het beter weet.</p>':''}
  ${isDoor(v)?`<span class="lab">Brandwerend dichtzetten?</span><div class="row2" style="margin-top:0"><button class="btn vc" data-b="1" aria-pressed="${v.brandwerendDichtzetten===true}">Ja</button><button class="btn vc" data-b="0" aria-pressed="${v.brandwerendDichtzetten===false}">Nee</button></div>`:''}
  <div class="row2"><button class="btn" id="vSkip">${isNew?'Overslaan':'Annuleren'}</button><button class="btn pri" id="vOk">Opslaan</button></div>`;
  $('sheet').hidden=false;
  $('sheetBody').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{keepL();v.type=v.type===b.dataset.v?'':b.dataset.v;if(!isDoor(v))v.brandwerendDichtzetten=null;draw();});
  $('sheetBody').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{keepL();v.brandwerendDichtzetten=b.dataset.b==='1';draw();});
  $('vSkip').onclick=()=>{closeSheet();save();refreshIndoor();};$('vOk').onclick=()=>{keepL();save();closeSheet();refreshIndoor();};};
 const keepL=()=>{const s=$('vl').value.trim().replace(',','.');if(s===''){if(v.lengteBron!=='geschat'){v.lengte=null;v.lengteBron='';}return;}const x=parseFloat(s);if(isFinite(x)&&x>=0&&(v.lengte==null||Math.abs(x-v.lengte)>.04)){v.lengte=x;v.lengteBron='handmatig';}};
 draw();}
let photoHalte=null;
async function indoorPhoto(f){if(!f||photoHalte==null)return;const h=IND.haltes[photoHalte];if(!h)return;const b=await shrink(f),k='f_'+uid();await putBlob(k,b);await url(k);h.fotos.push(k);save();
 const nr=fotoNrs()[k];toast(`Foto ${nr} bij halte ${photoHalte+1}`);if(!$('sheet').hidden)halteSheet(photoHalte);refreshIndoor();}
function halteSheet(i){const h=IND.haltes[i];if(!h)return;const v=h.verbinding,FN=fotoNrs();
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Halte ${i+1}${h.ruimtetype?' · '+esc(h.ruimtetype):''}</h2>
 <span class="lab">Ruimtetype</span><div class="rchips">${roomList().map(r=>`<button class="btn rc" data-rt="${esc(r)}" aria-pressed="${h.ruimtetype===r}">${esc(r)}</button>`).join('')}</div>
 <span class="lab">Verdieping</span><div class="step"><button class="btn" id="hfMin">–</button><b>${h.verdieping<0?'−'+(-h.verdieping):h.verdieping}</b><button class="btn" id="hfPlus">+</button></div>
 <span class="lab">Foto's</span><div class="hfotos">${h.fotos.map(k=>`<div class="hf">${urls[k]?`<img src="${urls[k]}" alt="">`:''}<span class="fn">${FN[k]}</span><button class="fx" data-del="${k}" aria-label="Foto ${FN[k]} weghalen">×</button></div>`).join('')}</div>
 <div class="row2" style="margin-top:8px"><button class="btn pri" id="hCam">📷 Camera</button><button class="btn" id="hGal">Uit galerij</button></div>
 <span class="lab">Verbinding vanaf ${i>0?'halte '+i:(IND.startpunt.type==='IN'?'invoering':'voordeur')}</span>
 <div class="hverb">${v.type||'nog niet gekozen'}${v.lengte!=null?` · ${v.lengteBron==='geschat'?'ca. ':''}${fmtM(v.lengte)} m`:''}${isDoor(v)&&v.brandwerendDichtzetten!=null?` · brandwerend ${v.brandwerendDichtzetten?'ja':'nee'}`:''} <button class="btn" id="hVerb">Wijzigen</button></div>
 <label for="hn">Notitie</label><textarea id="hn" rows="3">${esc(h.notitie)}</textarea>
 <div class="row2"><button class="btn red" id="hDel">Halte verwijderen</button><button class="btn dk" id="hOk">Klaar</button></div>`;
 $('sheet').hidden=false;const keep=()=>{h.notitie=$('hn').value;};
 $('sheetBody').querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{keep();h.ruimtetype=h.ruimtetype===b.dataset.rt?'':b.dataset.rt;if(h.ruimtetype)bump('roomUse',h.ruimtetype);save();refreshIndoor();halteSheet(i);});
 $('hfMin').onclick=()=>{keep();h.verdieping--;save();refreshIndoor();halteSheet(i);};$('hfPlus').onclick=()=>{keep();h.verdieping++;save();refreshIndoor();halteSheet(i);};
 $('sheetBody').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{keep();h.fotos=h.fotos.filter(k=>k!==b.dataset.del);delBlob(b.dataset.del);save();refreshIndoor();halteSheet(i);});
 $('hCam').onclick=()=>{keep();photoHalte=i;$('fCam').value='';$('fCam').click();};$('hGal').onclick=()=>{keep();photoHalte=i;$('fPick').value='';$('fPick').click();};
 $('hVerb').onclick=()=>{keep();save();connSheet(i,false);};
 confirmTwice0($('hDel'),'De foto\'s van deze halte worden ook gewist.',()=>{h.fotos.forEach(k=>delBlob(k));IND.haltes.splice(i,1);IND.spoor.forEach(s=>{if(s.seg>i)s.seg--;});renum();save();closeSheet();renderIndoor();});
 $('hOk').onclick=()=>{keep();save();closeSheet();refreshIndoor();};}
function halteMenu(i){const h=IND.haltes[i];
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Halte ${i+1}${h.ruimtetype?' · '+esc(h.ruimtetype):''}</h2><div class="meth" style="margin-top:12px">
 <button class="btn" id="mW"><b>Wijzigen</b><small>Ruimte, verdieping, foto's, verbinding en notitie</small></button>
 <button class="btn" id="mL"><b>◀ Eerder in de volgorde</b><small>Of: houd de halte vast en schuif hem opzij</small></button>
 <button class="btn" id="mR"><b>Later in de volgorde ▶</b></button>
 <button class="btn red" id="mD"><b>Verwijderen</b><small>Ook de foto's van deze halte</small></button></div><p class="note warn" id="conf"></p>
 <div class="row2"><button class="btn dk" id="mC">Sluiten</button></div>`;
 $('sheet').hidden=false;$('mC').onclick=closeSheet;$('mW').onclick=()=>halteSheet(i);
 $('mL').onclick=()=>{moveHalte(i,i-1);closeSheet();};$('mR').onclick=()=>{moveHalte(i,i+1);closeSheet();};
 let armed=false;$('mD').onclick=()=>{if(!armed){armed=true;$('mD').querySelector('b').textContent='Zeker? Tik nog een keer';return;}h.fotos.forEach(k=>delBlob(k));IND.haltes.splice(i,1);IND.spoor.forEach(s=>{if(s.seg>i)s.seg--;});renum();save();closeSheet();renderIndoor();};}
function moveHalte(a,b){const H=IND.haltes;if(b<0||b>=H.length||a===b)return;const[h]=H.splice(a,1);H.splice(b,0,h);renum();save();refreshIndoor();toast(`Halte staat nu op plek ${b+1}`);}


/* ---------- broodkruimelspoor: sensoren ---------- */
const stride=()=>ls.get('stride',null);
async function askSensors(){try{if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){if(await DeviceMotionEvent.requestPermission()!=='granted')return'Je hebt geen toestemming gegeven voor de bewegingssensoren.';}
  if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){if(await DeviceOrientationEvent.requestPermission()!=='granted')return'Je hebt geen toestemming gegeven voor het kompas.';}}
 catch(e){return'De bewegingssensoren konden niet worden gestart.';}
 if(typeof DeviceMotionEvent==='undefined')return'Deze telefoon of browser heeft geen bewegingssensoren.';return'';}
function sensorFail(msg){stopSensors();$('sheetBody').innerHTML=`<h2 style="font-size:22px">Spoor werkt hier niet</h2><p>${esc(msg)}</p><div class="row2"><button class="btn" id="sfX">Sluiten</button><button class="btn pri" id="sfM">Doorgaan als metrolijn</button></div>`;
 $('sheet').hidden=false;$('sfX').onclick=closeSheet;$('sfM').onclick=()=>{IND.modus='metrolijn';save();closeSheet();renderIndoor();};}
async function startSpoor(){if(!stride())return calibrate(true);const err=await askSensors();if(err)return sensorFail(err);beginSensors(false);}
function beginSensors(calib){const p=curPos();sens={paused:false,calib,steps:0,x:p.x,y:p.y,c:p.c||0,heading:null,fast:9.81,slow:9.81,armed:true,last:0,got:false,lastDraw:0};
 addEventListener('devicemotion',onMotion);addEventListener(ORI,onOrient);keepAwake();
 setTimeout(()=>{if(sens&&!sens.got)sensorFail('De telefoon geeft geen bewegingsgegevens door.');},4000);if(!calib)renderIndoor();}
function stopSensors(){removeEventListener('devicemotion',onMotion);removeEventListener(ORI,onOrient);sens=null;if(wl){const w=wl;wl=null;w.release().catch(()=>{});}}
const ORI='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation';
function onOrient(e){const h=e.webkitCompassHeading!=null?e.webkitCompassHeading:e.alpha!=null?(360-e.alpha)%360:null;if(sens&&h!=null)sens.heading=h;}
function onMotion(e){if(!sens)return;const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;sens.got=true;
 const m=Math.hypot(a.x,a.y,a.z),now=e.timeStamp||performance.now();sens.fast+=(m-sens.fast)*.35;sens.slow+=(m-sens.slow)*.02;const d=sens.fast-sens.slow;
 if(sens.armed&&d>1.1&&now-sens.last>280){sens.armed=false;sens.last=now;onStep();}if(d<.3)sens.armed=true;}
function onStep(){sens.steps++;if(sens.calib){const c=$('calN');if(c)c.textContent=sens.steps;return;}if(sens.paused)return;
 const L=stride()||.7,h=(sens.heading||0)*Math.PI/180;sens.x+=L*Math.sin(h);sens.y+=L*Math.cos(h);sens.c+=L;
 IND.spoor.push({x:r1(sens.x*10)/10,y:r1(sens.y*10)/10,verdieping:IND.floor,tijd:Date.now(),seg:IND.haltes.length,c:sens.c});save();
 const now=Date.now();if(now-sens.lastDraw>400){sens.lastDraw=now;refreshIndoor();}}
function togglePause(){if(!sens)return;if(!sens.paused){sens.paused=true;renderIndoor();toast('Spoor gepauzeerd. Handig in een lift, kruipruimte of op een ladder.');return;}
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Hoe lang was het gepauzeerde stuk?</h2><p class="note">Bijvoorbeeld de hoogte van de lift of de lengte van de kruipruimte. Mag leeg blijven.</p><label for="pl">Meters</label><input id="pl" inputmode="decimal" placeholder="bv. 6"><div class="row2"><button class="btn" id="plS">Weet ik niet</button><button class="btn pri" id="plO">Hervatten</button></div>`;
 $('sheet').hidden=false;const go=len=>{IND.spoor.push({pause:true,len:len||0,seg:IND.haltes.length,tijd:Date.now()});sens.paused=false;save();closeSheet();renderIndoor();};
 $('plS').onclick=()=>go(0);$('plO').onclick=()=>{const x=parseFloat($('pl').value.replace(',','.'));go(isFinite(x)&&x>0?x:0);};}
function backAtStart(){if(!sens)return;const p=curPos(),L=p.c||0,ex=p.x,ey=p.y,err=Math.hypot(ex,ey);if(!L||err<.5){toast('Geen afwijking om te verdelen.');return;}
 IND.spoor.forEach(s=>{if(s.pause)return;const f=(s.c||0)/L;s.x=r1((s.x-ex*f)*10)/10;s.y=r1((s.y-ey*f)*10)/10;});
 IND.haltes.forEach(h=>{if(h.anker){const f=(h.anker.c||0)/L;h.anker.x-=ex*f;h.anker.y-=ey*f;}});
 IND.haltes.forEach((h,k)=>{if(h.verbinding.lengteBron==='geschat'){const s=segLen(k);if(s!=null)h.verbinding.lengte=r1(s);}});
 sens.x=0;sens.y=0;save();refreshIndoor();toast(`Afwijking van ca. ${fmtM(err)} m verdeeld over de route.`);}
async function keepAwake(){if(!('wakeLock' in navigator)){if(view==='indoor')toast('Houd het scherm zelf aan, anders stopt het meten.');return;}
 try{wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null;if(sens&&view==='indoor')renderIndoor();});if(view==='indoor'&&$('wakeW'))renderIndoor();}catch(e){wl=null;}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&sens&&!wl)keepAwake();});
async function calibrate(thenStart){const old=stride();
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Kalibreren</h2><p>Loop 10 meter langs een meetlint, in je gewone tempo, met de telefoon voor je.</p><p class="note">${old?`Huidige staplengte: ${fmtM(old)} m.`:'Zonder kalibratie gebruikt de app 0,7 m per stap.'}</p>
 <p class="big" style="margin:10px 0"><span id="calN">0</span> stappen</p><div class="row2"><button class="btn" id="cSkip">${old?'Annuleren':'Overslaan (0,7 m)'}</button><button class="btn pri" id="cGo">Start</button></div>`;
 $('sheet').hidden=false;
 $('cSkip').onclick=async()=>{closeSheet();if(!old)ls.set('stride',.7);if(thenStart){const err=await askSensors();if(err)return sensorFail(err);beginSensors(false);}};
 $('cGo').onclick=async()=>{const err=await askSensors();if(err)return sensorFail(err);const wasOn=!!sens;stopSensors();beginSensors(true);
  $('cGo').textContent='Stop bij 10 m';$('cGo').onclick=()=>{const n=sens?sens.steps:0;stopSensors();
   if(n<6){$('calN').textContent=n;$('cGo').textContent='Opnieuw';$('cGo').onclick=()=>calibrate(thenStart);toast('Te weinig stappen gemeten. Probeer het nog een keer.');return;}
   const s=Math.round(10/n*100)/100;ls.set('stride',s);closeSheet();toast(`Staplengte opgeslagen: ${fmtM(s)} m`);if(thenStart||wasOn)beginSensors(false);else renderIndoor();};};}


/* ---------- rapport: binnentracé ---------- */
function indoorReport(){const I=cur.indoor;if(!I||!I.haltes.length)return'';IND=I;const FN=fotoNrs(),H=I.haltes;
 const blocks=H.map((h,i)=>{const v=h.verbinding,from=i>0?'halte '+i:(I.startpunt.type==='IN'?'invoering':'voordeur');
  return`<div class="hblk"><h3>Halte ${i+1}${h.ruimtetype?' · '+esc(h.ruimtetype):''}</h3><div class="dsr">${dsSvg(i)}</div>
  <table><tr><td>Ruimte</td><td>${esc(h.ruimtetype||'–')}</td></tr><tr><td>Verdieping</td><td>${h.verdieping}${h.verdieping===-1?' (kelder)':''}</td></tr>
  <tr><td>Verbinding vanaf ${from}</td><td>${esc(v.type||'niet ingevuld')}</td></tr><tr><td>Lengte</td><td>${v.lengte!=null?`${v.lengteBron==='geschat'?'ca. ':''}${fmtM(v.lengte)} m`:'onbekend'}</td></tr>
  ${isDoor(v)?`<tr><td>Brandwerend dichtzetten</td><td>${v.brandwerendDichtzetten==null?'niet ingevuld':v.brandwerendDichtzetten?'ja':'nee'}</td></tr>`:''}
  ${h.notitie?`<tr><td>Notitie</td><td>${esc(h.notitie)}</td></tr>`:''}</table>
  ${h.fotos.length?`<div class="pgrid">${h.fotos.filter(k=>urls[k]).map(k=>`<figure class="nf"><img src="${urls[k]}" alt=""><span class="fn">${FN[k]}</span></figure>`).join('')}</div>`:''}</div>`;}).join('');
 const door=H.filter(h=>isDoor(h.verbinding)),bw=door.filter(h=>h.verbinding.brandwerendDichtzetten===true).length;
 const known=H.filter(h=>h.verbinding.lengte!=null),tot=known.reduce((s,h)=>s+h.verbinding.lengte,0),est=known.some(h=>h.verbinding.lengteBron==='geschat'),unk=H.length-known.length;
 return`<h2>Binnentracé</h2><p class="note">${I.modus==='metrolijn'?'Indoor metrolijn':'Indoor broodkruimelspoor'} · start bij ${I.startpunt.type==='IN'?'de invoering':'de voordeur'}</p><div class="dsr">${dsSvg()}</div>${blocks}
 <h2>Totaaloverzicht binnen</h2><table><tr><td>Aantal haltes</td><td class="n">${H.length}</td></tr><tr><td>Aantal doorvoeren</td><td class="n">${door.length} (waarvan ${bw} brandwerend)</td></tr>
 <tr><td>Totale kabellengte</td><td class="n">${known.length?`${est?'ca. ':''}${fmtM(tot)} m`:'onbekend'}${unk&&known.length?` · ${unk} stuk${unk===1?'':'ken'} zonder lengte`:''}</td></tr></table>`;}

/* ---------- ondergrond (PDOK) ---------- */
const BASES={foto:{l:'Luchtfoto',url:(z,x,y)=>`https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/${String(z).padStart(2,'0')}/${x}/${y}.jpeg`,max:20,attr:'Luchtfoto: Beeldmateriaal.nl / PDOK'},
 kaart:{l:'Kaart',url:(z,x,y)=>`https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:3857/${String(z).padStart(2,'0')}/${x}/${y}.png`,max:19,attr:'Kaart: Kadaster / PDOK'}};
const lon2t=(lo,z)=>(lo+180)/360*2**z,lat2t=(la,z)=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z;};
const t2lon=(x,z)=>x/2**z*360-180,t2lat=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*180/Math.PI;
function baseSvg(screenW,eb=cur.base){const B=BASES[eb];if(!T||!B)return{key:'',html:''};
 const cs=[[0,0],[cur.W,0],[0,cur.H],[cur.W,cur.H]].map(([x,y])=>img2ll(x,y)),las=cs.map(c=>c[0]),los=cs.map(c=>c[1]),lat=(Math.min(...las)+Math.max(...las))/2;
 const pxPerM=screenW/(cur.W*T.scale);let z=Math.max(14,Math.min(B.max,Math.round(Math.log2(156543.03*Math.cos(lat*Math.PI/180)*pxPerM*(devicePixelRatio>1?1.5:1)))));
 let x0,x1,y0,y1;const rng=()=>{x0=Math.floor(lon2t(Math.min(...los),z));x1=Math.floor(lon2t(Math.max(...los),z));y0=Math.floor(lat2t(Math.max(...las),z));y1=Math.floor(lat2t(Math.min(...las),z));};
 rng();while((x1-x0+1)*(y1-y0+1)>90&&z>14){z--;rng();}
 const key=[eb,z,T.m.map(v=>v.toFixed(7)),T.t.map(v=>v.toFixed(2))].join('|');let h='';
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const tl=ll2img(t2lat(y,z),t2lon(x,z)),tr=ll2img(t2lat(y,z),t2lon(x+1,z)),bl=ll2img(t2lat(y+1,z),t2lon(x,z)),k=1.004/256;
  h+=`<image href="${B.url(z,x,y)}" width="256" height="256" preserveAspectRatio="none" transform="matrix(${((tr[0]-tl[0])*k).toFixed(5)} ${((tr[1]-tl[1])*k).toFixed(5)} ${((bl[0]-tl[0])*k).toFixed(5)} ${((bl[1]-tl[1])*k).toFixed(5)} ${tl[0].toFixed(2)} ${tl[1].toFixed(2)})"/>`;}
 return{key,html:h};}
let baseKey='';
const blurry=()=>!!T&&(($('svg').getBoundingClientRect().width||1)/cur.W)*(devicePixelRatio||1)>2.6;
function effBase(){if(cur.base==='none')return'';if(BASES[cur.base])return cur.base;return blurry()?'foto':'';}
function drawBase(){const g=$('base'),im=$('drawImg');if(!g)return;const eb=effBase(),on=T&&BASES[eb];
 if(!on){if(baseKey){g.innerHTML='';baseKey='';}if(im)im.style.opacity=1;const lb=$('lfBtn');if(lb)lb.setAttribute('aria-pressed',false);return;}
 const r=baseSvg($('svg').getBoundingClientRect().width||400,eb);if(r.key!==baseKey){g.innerHTML=r.html;baseKey=r.key;}
 const lb=$('lfBtn');if(lb)lb.setAttribute('aria-pressed',true);const bl=blurry();if(im)im.style.opacity=bl?Math.min(cur.drawOp??.55,.3):(cur.drawOp??.55);}
function lfOn(){return effBase()==='foto'||effBase()==='kaart';}
function drawBaseBar(){const b=$('lfBtn');if(!b)return;b.hidden=!T;if(!T)return;b.setAttribute('aria-pressed',lfOn());
 b.onclick=()=>{cur.base=lfOn()?'none':'foto';save();drawBaseBar();drawBase();if(!$('info').hidden)drawInfo();toast(cur.base==='foto'?'Luchtfoto aan':'Luchtfoto uit');if(cur.base==='foto'&&!navigator.onLine)toast('Geen internet: alleen eerder bekeken stukken luchtfoto zijn te zien.');};}
function drawInfo(){const i=$('info');if(!i)return;const eb=effBase();
 i.innerHTML=`<div class="legend2">${[['',0,'Leeg'],['',3,'Leeg + foto'],['kp_n',0,'Item'],['hh_n',4,'Item + foto']].map(([it,n,a])=>`<span class="lg"><svg viewBox="0 0 34 30">${sym(it,it&&n?15:17,it&&n?17:15,.8,n)}</svg>${a}</span>`).join('')}</div>
 <b>Oranje = foto</b>, met het fotonummer van het rapport. Vorm en kleur van een item volgen de legenda van de tekening: bruin met groene rand is nieuw, blauwgroen met gele rand is bestaand.
 ${T&&BASES[eb]?`<label class="op"><span>Tekening over luchtfoto</span><input type="range" id="opR" min="0" max="100" value="${Math.round((cur.drawOp??.55)*100)}" aria-label="Doorzichtigheid tekening"></label><span class="attr">${BASES[eb].attr}</span>`:''}`;
 i.insertAdjacentHTML('beforeend',`<div class="row2" style="margin-top:10px"><button class="btn" id="conX" aria-pressed="${contrast}">Contrastmodus ${contrast?'uit':'aan'}</button></div>`);$('conX').onclick=()=>{toggleContrast();drawInfo();};
 const r=$('opR');if(r)r.oninput=()=>{cur.drawOp=r.value/100;$('drawImg').style.opacity=cur.drawOp;save();};}

/* ---------- zoomen en navigeren: gedeeld ---------- */
const ease=t=>1-Math.pow(1-t,3),RED=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const NI={max:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 focus:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2.2"/></svg>',
 comp:a=>`<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(${a.toFixed(1)} 12 12)"><path d="M12 2l4.5 10h-9z" fill="#c62828"/><path d="M12 22l-4.5-10h9z" fill="currentColor"/></g></svg>`,
 con:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>'};
let contrast=ls.get('contrast',false);
function applyContrast(){document.body.classList.toggle('contrast',contrast);OR=contrast?'#c24400':'#ff6a13';}
function toggleContrast(){contrast=!contrast;ls.set('contrast',contrast);applyContrast();if(view==='proj')drawAll();else if(view==='indoor')refreshIndoor();toast(contrast?'Contrastmodus aan':'Contrastmodus uit');}

/* ---------- buiten ---------- */
let anim=null,navIdx=-1,compassUp=false,heading=null,userMoved=false,tapT=null,lastBgTap=null,askFor=null,lastStuk='';
const B0=()=>$('mapS').clientWidth;
function curCenter(){const S=$('mapS'),k=B0()*zoom/cur.W;return[(S.scrollLeft-padX+S.clientWidth/2)/k,(S.scrollTop-padY+S.clientHeight/2)/k];}
function setView(z,cx,cy){const S=$('mapS');zoom=Math.max(1,Math.min(14,z));applyZoom();const k=B0()*zoom/cur.W;progScroll=true;S.scrollLeft=cx*k-S.clientWidth/2+padX;S.scrollTop=cy*k-S.clientHeight/2+padY;requestAnimationFrame(()=>requestAnimationFrame(()=>progScroll=false));applyRot();}
function viewTo(r,animate=true){const S=$('mapS');if(!S||trace)return;const Sw=S.clientWidth,Sh=S.clientHeight||Sw;
 const z1=Math.max(1,Math.min(14,Math.min((Sw-16)/r.w,Math.max(80,Sh-76)/r.h)*cur.W/B0())),[cx0,cy0]=curCenter(),z0=zoom;cancelAnimationFrame(anim);
 if(!animate||RED()){setView(z1,r.cx,r.cy);drawMap();drawNav();return;}
 const t0=performance.now();const step=t=>{const f=ease(Math.min(1,(t-t0)/330));setView(z0*Math.pow(z1/z0,f),cx0+(r.cx-cx0)*f,cy0+(r.cy-cy0)*f);drawMap();miniRect();if(f<1)anim=requestAnimationFrame(step);else drawNav();};anim=requestAnimationFrame(step);}
const gpsImg=()=>T&&gps&&watch!==null?ll2img(gps.la,gps.lo):null;
function focusXY(){const g=gpsImg();if(follow&&g)return g;const p=cur.pts.find(q=>q.id===cur.navFocus)||cur.pts.find(q=>q.id===sel);if(p)return[p.x,p.y];return g||curCenter();}
function bboxOf(P,m=.15,min=60){if(!P.length)return{cx:cur.W/2,cy:cur.H/2,w:cur.W,h:cur.H};const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 return{cx:(x0+x1)/2,cy:(y0+y1)/2,w:Math.max(min,(x1-x0)*(1+2*m)),h:Math.max(min,(y1-y0)*(1+2*m))};}
function stukRange(c){let bi=0,bd=1e9;cur.pts.forEach((p,i)=>{const d=Math.hypot(p.x-c[0],p.y-c[1]);if(d<bd){bd=d;bi=i;}});
 const K=keyPts().map(k=>k.i);let a=0,b=cur.pts.length-1;K.forEach(i=>{if(i<=bi&&i>a)a=i;});const nx=K.find(i=>i>bi);if(nx!=null)b=nx;else{const pv=K.filter(i=>i<a);if(pv.length)a=pv[pv.length-1];}return[a,b];}
function navRect(lv,c=focusXY()){
 if(lv==='hier'){const s=T?40/T.scale:90;return{cx:c[0],cy:c[1],w:s,h:s};}
 if(lv==='stuk'&&cur.pts.length>1){const[a,b]=stukRange(c);return bboxOf(cur.pts.slice(a,b+1).map(p=>[p.x,p.y]).concat(follow&&gpsImg()?[gpsImg()]:[]),.2,T?25/T.scale:70);}
 if(cur.pts.length<2)return{cx:cur.W/2,cy:cur.H/2,w:cur.W,h:cur.H};return bboxOf(cur.pts.map(p=>[p.x,p.y]),.12);}
function setNav(lv,c){cur.nav=lv;save();viewTo(navRect(lv,c));}
function userPanned(){if(!userMoved){userMoved=true;}follow=false;if(compassUp){compassUp=false;applyRot();}drawNav();}
function goPoint(i){const K=keyPts();if(!K.length)return;navIdx=(i+K.length)%K.length;const p=K[navIdx].p;cur.navFocus=p.id;sel=p.id;follow=false;userMoved=false;cur.nav='hier';save();viewTo(navRect('hier',[p.x,p.y]));drawList();}
function focusPoint(id){const K=keyPts(),i=K.findIndex(k=>k.p.id===id);if(i>=0)goPoint(i);else{const p=cur.pts.find(q=>q.id===id);cur.navFocus=id;sel=id;follow=false;cur.nav='hier';viewTo(navRect('hier',[p.x,p.y]));}}
function zoomCloser(cx,cy){const S=$('mapS'),r=S.getBoundingClientRect(),[ccx,ccy]=curCenter(),k=B0()*zoom/cur.W,c=[ccx+(cx-r.left-S.clientWidth/2)/k,ccy+(cy-r.top-S.clientHeight/2)/k];follow=false;
 const lv=cur.nav||'alles';if(lv==='alles'){cur.nav='stuk';save();viewTo(navRect('stuk',c));}else if(lv==='stuk'){cur.nav='hier';save();viewTo(navRect('hier',c));}else{const z=zoom*1.6;viewTo({cx:c[0],cy:c[1],w:S.clientWidth/(B0()*z/cur.W),h:S.clientHeight/(B0()*z/cur.W)});}}
function inPt(){return cur.pts.find(p=>p.it==='inv'||p.it==='brw')||(cur.pts.length>1?cur.pts[cur.pts.length-1]:null);}
const distM=(p)=>{const g=gpsImg();return g&&T?Math.hypot(g[0]-p.x,g[1]-p.y)*T.scale:1e9;};
function navOnGps(){if(view!=='proj'||!T||!gps)return;
 if(follow&&!userMoved&&!wiz&&!trace){const lv=cur.nav||'hier';if(lv==='hier')viewTo(navRect('hier'),true);else if(lv==='stuk'){const k=stukRange(gpsImg()).join('-');if(k!==lastStuk){lastStuk=k;viewTo(navRect('stuk'));}}}
 cur.prompted=cur.prompted||[];
 if(!askFor&&!wiz&&!trace){const near=keyPts().map(k=>k.p).find(p=>!cur.prompted.includes(p.id)&&distM(p)<=10);
  if(near){cur.prompted.push(near.id);save();askFor=near.id;cur.navFocus=near.id;cur.nav='hier';follow=true;userMoved=false;viewTo(navRect('hier'));}}
 drawNav();}
function drawNav(){const o=$('ov');if(!o||view!=='proj')return;const lv=cur.nav||'alles',K=keyPts(),ip=inPt(),near=ip&&distM(ip)<=10;
 const ask=askFor&&cur.pts.find(p=>p.id===askFor);
 const LV=['hier','stuk','alles'],li=Math.max(0,LV.indexOf(lv));
 o.innerHTML=`<div class="zsl"><input type="range" id="zR" min="0" max="100" step="1" value="${zPos()}" aria-label="Zoom: kleiner of groter"></div>
 ${lv!=='alles'?`<button class="mini" id="mini" aria-label="Hele route tonen"><svg viewBox="0 0 ${cur.W} ${cur.H}"><image href="${drawUrl}" width="${cur.W}" height="${cur.H}" opacity=".7"/>${cur.pts.length>1?`<polyline points="${cur.pts.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="${OR}" stroke-width="${cur.W/40}"/>`:''}<rect id="miniR" fill="none" stroke="#1d2529" stroke-width="${cur.W/50}"/></svg></button>`:''}
 ${near&&!wiz&&!trace?`<button class="inb" id="inB">Naar binnen</button>`:''}
 ${userMoved&&T?`<button class="chipb" id="backB">Terug naar mij</button>`:''}
 ${ask&&!wiz?`<div class="askc"><span><b>Foto van dit punt?</b><br>${esc(label(ask))}</span><button class="btn pri" id="askF">Foto</button><button class="btn" id="askL">Later</button></div>`:''}
 <button class="one" id="oneB" aria-label="${lv==='alles'?'Volg mij':'Hele route'}">${lv==='alles'?NI.focus:NI.max}</button>`;
 const pb=$('pnBox');if(pb)pb.innerHTML=K.length?`<div class="pn2"><button id="pvB" aria-label="Vorig punt">‹</button><span>${navIdx>=0?`${navIdx+1} van ${K.length}`:`${K.length} punten`}</span><button id="nxB" aria-label="Volgend punt">›</button></div>`:'';
 const pick=v=>{if(v==='hier'&&T&&gps){follow=true;userMoved=false;}setNav(v);};
 const zr=$('zR');if(zr){zr.oninput=()=>{cancelAnimationFrame(anim);if(follow)userPanned();const[cx,cy]=curCenter();setView(Math.pow(ZMAX,zr.value/100),cx,cy);drawMap();miniRect();};zr.onchange=()=>drawNav();}
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('mini',()=>setNav('alles'));on('oneB',()=>{if((cur.nav||'alles')==='alles'){if(T){gpsOn();follow=true;userMoved=false;$('meBtn').setAttribute('aria-pressed',true);}setNav('hier');}else setNav('alles');});
 on('pvB',()=>goPoint(navIdx<0?K.length-1:navIdx-1));on('nxB',()=>goPoint(navIdx+1));
 on('backB',()=>{follow=true;userMoved=false;gpsOn();setNav(cur.nav==='alles'?'hier':cur.nav||'hier');});
 on('inB',goInside);
 on('askF',()=>{photoFor=askFor;askFor=null;drawNav();$('fCam').value='';$('fCam').click();});on('askL',()=>{askFor=null;drawNav();});
 miniRect();}
function miniRect(){const r=$('miniR'),S=$('mapS');if(!r||!S)return;const k=B0()*zoom/cur.W;r.setAttribute('x',(S.scrollLeft-padX)/k);r.setAttribute('y',(S.scrollTop-padY)/k);r.setAttribute('width',S.clientWidth/k);r.setAttribute('height',S.clientHeight/k);}
function goInside(){const ip=inPt();if(!ip)return;if(cur.indoor)return openIndoor(cur.indoor.modus,ip.id);
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Naar binnen</h2><p class="note">Kies hoe je het binnentracé wilt vastleggen.</p>${indoorItems()}<div class="row2"><button class="btn" id="giX">Annuleren</button></div>`;$('sheet').hidden=false;bindIndoorItems(ip.id);$('giX').onclick=closeSheet;}
function northAng(){if(!T)return 0;const c=img2ll(cur.W/2,cur.H/2),a=ll2img(c[0],c[1]),b=ll2img(c[0]+.0005,c[1]);return Math.atan2(b[0]-a[0],-(b[1]-a[1]))*180/Math.PI;}
function onHead(e){const h=e.webkitCompassHeading!=null?e.webkitCompassHeading:e.alpha!=null?(360-e.alpha)%360:null;if(h==null)return;
 if(heading==null)heading=h;else{let d=h-heading;if(d>180)d-=360;if(d<-180)d+=360;heading=(heading+d*.25+360)%360;}if(compassUp)applyRot();}
async function toggleCompass(){if(compassUp){compassUp=false;applyRot();drawNav();toast('Tekening boven');return;}
 if(!T){toast('Koppel eerst aan gps, dan weet de app waar het noorden is.');return;}
 try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){toast('Geen toestemming voor het kompas.');return;}}catch(e){toast('Het kompas kon niet worden gestart.');return;}
 removeEventListener(ORI,onHead);addEventListener(ORI,onHead);compassUp=true;toast('Looprichting boven');setTimeout(()=>{if(compassUp&&heading==null){compassUp=false;applyRot();drawNav();toast('Deze telefoon geeft geen kompasrichting door.');}},3000);applyRot();drawNav();}
function applyRot(){const s=$('svg'),S=$('mapS');if(!s||!S)return;if(!compassUp||heading==null){s.style.transform='';return;}
 s.style.transformOrigin=`${S.scrollLeft-padX+S.clientWidth/2}px ${S.scrollTop-padY+S.clientHeight/2}px`;s.style.transform=`rotate(${-(northAng()+heading)}deg)`;const c=$('cmpB');if(c)c.innerHTML=NI.comp(-(northAng()+heading)+northAng());}

/* ---------- binnen ---------- */
let dzi=1,dsAnim=null,dsFollow=true,dsMoved=false,dsFloor=null,dsFocus=null;
const dsW=()=>$('dsw');
function dsCenter(){const w=dsW();return[(w.scrollLeft+w.clientWidth/2)/dzi,(w.scrollTop+w.clientHeight/2)/dzi];}
function dsSet(z,cx,cy){const w=dsW(),s=w&&w.querySelector('svg');if(!s)return;dzi=Math.max(.25,Math.min(5,z));s.setAttribute('width',DS.last.W*dzi);s.setAttribute('height',DS.last.Ht*dzi);w.scrollLeft=cx*dzi-w.clientWidth/2;w.scrollTop=cy*dzi-w.clientHeight/2;dsMini();}
function dsViewTo(r,animate=true){const w=dsW();if(!w)return;const z1=Math.max(.25,Math.min(5,Math.min((w.clientWidth-16)/r.w,Math.max(80,w.clientHeight-128)/r.h))),[cx0,cy0]=dsCenter(),z0=dzi;cancelAnimationFrame(dsAnim);
 if(!animate||RED()){dsSet(z1,r.cx,r.cy);drawNavIn();return;}const t0=performance.now();
 const step=t=>{const f=ease(Math.min(1,(t-t0)/330));dsSet(z0*Math.pow(z1/z0,f),cx0+(r.cx-cx0)*f,cy0+(r.cy-cy0)*f);if(f<1)dsAnim=requestAnimationFrame(step);else drawNavIn();};dsAnim=requestAnimationFrame(step);}
function dsRect(lv){const L=DS.last,w=dsW(),asp=w.clientWidth/(w.clientHeight||1),n=IND.haltes.length,i=dsFocus!=null?Math.min(dsFocus,n):n,xI=k=>DS.x0+k*DS.dx;
 const fl=i>0?IND.haltes[i-1].verdieping:0,yF=f=>DS.top+(L.mx-f)*DS.bh+DS.bh/2;
 if(lv==='alles')return{cx:L.W/2,cy:L.Ht/2,w:L.W*1.03,h:L.Ht*1.06};
 if(lv==='verdieping'){const f=dsFloor!=null?dsFloor:fl,h=DS.bh*1.8;return{cx:Math.max(xI(i),h*asp/2),cy:yF(f),w:h*asp,h};}
 const x1=xI(i),x0=xI(Math.max(0,i-1)),wd=(x1-x0)+DS.dx*1.5,h=Math.max(DS.bh*1.5,wd/asp);return{cx:(x0+x1)/2,cy:yF(fl),w:wd,h};}
function setNavIn(lv){IND.nav=lv;save();dsViewTo(dsRect(lv));}
function dsAfterRender(changed){const w=dsW();if(!w)return;if(dsAfterRender.c){const[cx,cy]=dsAfterRender.c;dsSet(dzi,cx,cy);}
 if(changed&&dsFollow){dsFocus=null;dsFloor=null;dsViewTo(dsRect(IND.nav||'halte'));}else if(!dsAfterRender.c)dsViewTo(dsRect(IND.nav||'halte'),false);drawNavIn();}
function drawNavIn(){const o=$('ovIn');if(!o)return;const lv=IND.nav||'halte',L=DS.last;
 o.innerHTML=`<div class="seg" role="group" aria-label="Zoomniveau">${[['halte','Halte'],['verdieping','Verdieping'],['alles','Alles']].map(([k,l])=>`<button data-lv="${k}" aria-pressed="${lv===k}">${l}</button>`).join('')}</div>
 ${lv!=='alles'?`<button class="mini" id="miniIn" aria-label="Hele doorsnede tonen"><svg viewBox="0 0 ${L.W} ${L.Ht}"><rect width="${L.W}" height="${L.Ht}" fill="#f2f3f2"/><path d="${L.path}" fill="none" stroke="${OR}" stroke-width="${Math.max(6,L.W/30)}"/><rect id="miniRIn" fill="none" stroke="#1d2529" stroke-width="${Math.max(4,L.W/45)}"/></svg></button>`:''}
 <div class="rtc"><button class="rb" id="conI" aria-label="Contrastmodus" aria-pressed="${contrast}">${NI.con}</button></div>
 ${dsMoved?`<button class="chipb" id="backI">Terug naar halte</button>`:''}
 <button class="one" id="oneI" aria-label="${lv==='alles'?'Naar de halte':'Hele doorsnede'}">${lv==='alles'?NI.focus:NI.max}</button>`;
 o.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{dsFocus=null;dsFloor=null;dsMoved=false;dsFollow=true;setNavIn(b.dataset.lv);});
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('miniIn',()=>setNavIn('alles'));on('oneI',()=>{dsFocus=null;dsFloor=null;dsMoved=false;dsFollow=true;setNavIn((IND.nav||'halte')==='alles'?'halte':'alles');});
 on('backI',()=>{dsFocus=null;dsFloor=null;dsMoved=false;dsFollow=true;setNavIn(IND.nav==='alles'?'halte':IND.nav||'halte');});on('conI',toggleContrast);dsMini();}
function dsMini(){const r=$('miniRIn'),w=dsW();if(!r||!w)return;r.setAttribute('x',w.scrollLeft/dzi);r.setAttribute('y',w.scrollTop/dzi);r.setAttribute('width',w.clientWidth/dzi);r.setAttribute('height',w.clientHeight/dzi);}
function dsZoomAt(z,cx,cy){const w=dsW(),r=w.getBoundingClientRect(),rx=cx-r.left,ry=cy-r.top,c=[(w.scrollLeft+rx)/dzi,(w.scrollTop+ry)/dzi];z=Math.max(.25,Math.min(5,z));
 const s=w.querySelector('svg');dzi=z;s.setAttribute('width',DS.last.W*dzi);s.setAttribute('height',DS.last.Ht*dzi);w.scrollLeft=c[0]*dzi-rx;w.scrollTop=c[1]*dzi-ry;dsMini();}
function bindDs(){const w=dsW();if(!w||w.dataset.bound)return;w.dataset.bound='1';const P=new Map();let g=null,lastT=null;
 const svgX=e=>{const s=w.querySelector('svg'),q=s.createSVGPoint();q.x=e.clientX;q.y=e.clientY;return q.matrixTransform(s.getScreenCTM().inverse());};
 const moved=()=>{if(!dsMoved){dsMoved=true;}dsFollow=false;drawNavIn();};
 const two=()=>{const[a,b]=[...P.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2};};
 w.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;try{w.setPointerCapture(e.pointerId);}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===2){if(g)clearTimeout(g.timer);const t=two();g={mode:'pinch',d0:t.d,z0:dzi,lx:t.x,ly:t.y};moved();return;}if(P.size>2)return;
  const hl=e.target.closest&&e.target.closest('.hl'),fl=e.target.closest&&e.target.closest('.fl');
  g={mode:'pending',sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,kind:hl?'h':fl?'f':'bg',i:hl?+hl.dataset.h:null,f:fl?+fl.dataset.f:null};
  if(hl)g.timer=setTimeout(()=>{if(g&&g.mode==='pending'){g.mode='lp';if(navigator.vibrate)navigator.vibrate(25);}},450);});
 w.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!g)return;
  if(g.mode==='pinch'){if(P.size<2)return;const t=two();dsZoomAt(g.z0*t.d/g.d0,t.x,t.y);w.scrollLeft-=t.x-g.lx;w.scrollTop-=t.y-g.ly;g.lx=t.x;g.ly=t.y;dsMini();return;}
  const dx=e.clientX-g.lx,dy=e.clientY-g.ly;g.lx=e.clientX;g.ly=e.clientY;
  if(g.mode==='pending'&&Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>8){clearTimeout(g.timer);g.mode='pan';moved();w.scrollLeft-=e.clientX-g.sx;w.scrollTop-=e.clientY-g.sy;return;}
  if(g.mode==='pan'){w.scrollLeft-=dx;w.scrollTop-=dy;dsMini();return;}
  if((g.mode==='lp'||g.mode==='drag')&&Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>6){g.mode='drag';const s=w.querySelector('svg');s.innerHTML=new DOMParser().parseFromString(dsSvg(-1,{i:g.i,x:svgX(e).x}),'image/svg+xml').documentElement.innerHTML;}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!g)return;if(g.mode==='pinch'){if(!P.size)g=null;return;}if(P.size)return;
  const d=g;g=null;clearTimeout(d.timer);const cancel=e.type==='pointercancel';if(cancel){if(d.mode==='drag')refreshIndoor();return;}
  if(d.mode==='drag'){const to=Math.max(0,Math.min(IND.haltes.length-1,Math.round((svgX(e).x-DS.x0)/DS.dx)-1));if(to!==d.i)moveHalte(d.i,to);else refreshIndoor();return;}
  if(d.mode==='lp'){lastTap=Date.now();halteMenu(d.i);return;}if(d.mode!=='pending')return;lastTap=Date.now();
  if(d.kind==='h'){if((IND.nav||'halte')==='alles'){dsFocus=d.i+1;dsFloor=null;dsMoved=false;IND.nav='halte';save();dsViewTo(dsRect('halte'));}else halteSheet(d.i);return;}
  if(d.kind==='f'){dsFloor=d.f;dsFocus=null;IND.nav='verdieping';save();dsViewTo(dsRect('verdieping'));return;}
  const now=Date.now();if(lastT&&now-lastT.t<320&&Math.hypot(e.clientX-lastT.x,e.clientY-lastT.y)<40){lastT=null;const lv=IND.nav||'halte';dsMoved=true;dsFollow=false;
   if(lv==='alles'){IND.nav='verdieping';const c=svgX(e);dsFloor=Math.round(DS.last.mx-(c.y-DS.top-DS.bh/2)/DS.bh);dsViewTo(dsRect('verdieping'));}else if(lv==='verdieping'){IND.nav='halte';dsViewTo(dsRect('halte'));}else dsZoomAt(dzi*1.5,e.clientX,e.clientY);save();drawNavIn();return;}
  lastT={t:now,x:e.clientX,y:e.clientY};};
 w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up);
 w.addEventListener('scroll',()=>requestAnimationFrame(dsMini),{passive:true});}

/* ---------- SISU-document inlezen ---------- */
async function loadPdfjs(){if(pdfjs)return pdfjs;const dir=new URL('shared/vendor/pdfjs/',location.href); // eigen kopie, geen code van een andere site
 pdfjs=await import(new URL('pdf.min.mjs',dir).href);pdfjs.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',dir).href;return pdfjs;}
async function pdfLines(pdf){const lines=[];for(let n=1;n<=pdf.numPages;n++){const pg=await pdf.getPage(n),tc=await pg.getTextContent(),rows=[];
  tc.items.filter(it=>it.str&&it.str.trim()).map(it=>({y:it.transform[5],x:it.transform[4],w:it.width||0,s:it.str})).sort((a,b)=>b.y-a.y).forEach(it=>{const r=rows[rows.length-1];if(r&&r.y-it.y<=4)r.its.push(it);else rows.push({y:it.y,its:[it]});});
  rows.forEach(({its:R})=>{const its=R.sort((a,b)=>a.x-b.x),segs=[];let cur_=null;
   for(const it of its){if(cur_&&it.x-(cur_.x+cur_.w)<6){cur_.s+=(it.x-(cur_.x+cur_.w)>1.5?' ':'')+it.s;cur_.w=it.x+it.w-cur_.x;}else{cur_={x:it.x,w:it.w,s:it.s};segs.push(cur_);}}
   lines.push({page:n,segs:segs.map(s=>s.s.trim()).filter(Boolean)});});}return lines;}
function parseSisu(lines){const find=re=>lines.findIndex(l=>re.test(l.segs.join(' ')));
 const iK=find(/Gegevens klant/i),iL=find(/Gegevens locatie/i),iW=find(/werkzaamheden moeten/i),iA=find(/Afwerkpunt/i);
 const val=(lab,a=0,b=lines.length)=>{for(let i=Math.max(0,a);i<(b<0?lines.length:b);i++){const s=lines[i].segs;for(let j=0;j<s.length-1;j++)if(s[j].toLowerCase()===lab.toLowerCase())return s[j+1];}return'';};
 const d={projectnummer:val('Projectnummer:'),organisatie:val('Organisatie:',iK,iL),contactpersoon:val('Contactpersoon:',iK,iL),telefoon:val('Telefoonnummer:',iK,iL),email:val('E-mail:',iK,iL),
  gebouwnaam:val('Gebouwnaam:',iL,iW),adres:val('Adres:',iL,iW),postcode:val('Postcode:',iL,iW).replace(/\s/g,''),plaats:val('Plaats:',iL,iW),ruimte:val('Ruimtebenaming:',iA),kast:val('Kastbenaming:',iA)};
 const ie=find(/Is de klant eigenaar/i);d.eigenaarIsKlant=ie>=0?/\bja\b/i.test(lines[ie].segs.slice(1).join(' ')):null;d.eigenaar=d.eigenaarIsKlant?d.organisatie:(ie>=0?val('Naam:',ie,ie+3):'');
 if(/@/.test(d.plaats))d.plaats='';Object.keys(d).forEach(k=>{if(typeof d[k]==='string')d[k]=d[k].replace(/\.$/,'').trim();});return d;}
async function readSisu(file,pageNo,scale){const L=await loadPdfjs(),pdf=await L.getDocument({isEvalSupported:false,data:await file.arrayBuffer()}).promise,doc=parseSisu(await pdfLines(pdf));
 if(pageNo&&doc.gebouwnaam){const pg=await pdf.getPage(pageNo),vp=pg.getViewport({scale}),tc=await pg.getTextContent();
  const it=tc.items.find(i=>i.str&&i.str.includes(doc.gebouwnaam));if(it){const[x,y]=vp.convertToViewportPoint(it.transform[4]+(it.width||0)/2,it.transform[5]+(it.height||8)/2);doc.codePos={x:Math.round(x),y:Math.round(y)};}}
 return doc;}
function applyDoc(p,d){p.doc=d;if(!p.sid&&d.projectnummer)p.sid=d.projectnummer;}

/* ---------- koppelen: menu ---------- */
const ICO_ADR='<svg viewBox="0 0 24 24"><path d="M4 21V9l8-5 8 5v12z" fill="none" stroke="#1d2529" stroke-width="2" stroke-linejoin="round"/><path d="M9 21v-6h6v6" fill="#ff6a13"/><circle cx="18" cy="5" r="3" fill="#1a73e8"/></svg>';
function koppelMenu(){$('sheetBody').innerHTML=`<h2 style="font-size:22px">Tekening koppelen aan gps</h2><div class="mlist">
 ${miBtn('kmAdr',ICO_ADR,'Automatisch uit het adres','Pand opzoeken in de BAG en passen op de tekening')}
 ${miBtn('kmGps',ICO.geo,'Ter plekke met gps','Op twee plekken staan en tikken waar je staat (Ik sta hier)')}</div>
 <div class="row2"><button class="btn dk" id="kmX">Sluiten</button></div>`;$('sheet').hidden=false;
 $('kmAdr').onclick=addrForm;$('kmGps').onclick=startWiz;$('kmX').onclick=closeSheet;}

/* ---------- koppelen via adres ---------- */
const PDOK_LS='https://api.pdok.nl/bzk/locatieserver/search/v3_1/free',PDOK_BAG='https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items',PDOK_WFS='https://service.pdok.nl/lv/bag/wfs/v2_0';
let AD=null,addrPick=false,gMask=null,addrOverlay=null;
function guessAddr(){const d=cur.doc||{},a=(cur.name+' ').match(/([A-Za-zÀ-ÿ'.\-]+(?:\s[A-Za-zÀ-ÿ'.\-]+)*\s\d+\s?[a-zA-Z]?)(?=\W)/),pl=(cur.addr||'').split('·')[0].trim(),code=((cur.addr||'')+' '+cur.name).match(/\b[A-Z]{3}\d{4}\b/);
 return{adres:d.adres||(a?a[1].trim():''),postcode:d.postcode||((cur.name+' '+cur.addr).match(/\b\d{4}\s?[A-Z]{2}\b/)||[''])[0].replace(' ',''),plaats:d.plaats||(/\d/.test(pl)?'':pl),code:d.gebouwnaam||(code?code[0]:'')};}
function addrForm(msg){const g=AD&&AD.form||guessAddr();
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Automatisch uit het adres</h2>${msg?`<p class="warn">${esc(msg)}</p>`:`<p class="note">${cur.doc?'Gegevens uit het SISU-document.':'Controleer het adres, of lees het SISU-document in.'}</p>`}
 <label for="aA">Adres</label><input id="aA" value="${esc(g.adres)}" placeholder="bv. Opaallaan 372">
 <div class="row2" style="margin-top:0"><div style="flex:1"><label for="aP">Postcode</label><input id="aP" value="${esc(g.postcode)}" placeholder="2132LE"></div><div style="flex:1.4"><label for="aPl">Plaats</label><input id="aPl" value="${esc(g.plaats)}" placeholder="Hoofddorp"></div></div>
 <label for="aC">Locatiecode (optioneel)</label><input id="aC" value="${esc(g.code)}" placeholder="HFD0388">
 <div class="row2"><label class="btn" style="margin:0;color:var(--ink)">SISU-document inlezen<input type="file" id="aDoc" accept="application/pdf"></label></div>
 <p class="note" id="aNote"></p><div class="row2"><button class="btn" id="aBack">Terug</button><button class="btn pri" id="aGo">Pand zoeken</button></div>`;
 $('sheet').hidden=false;const form=()=>({adres:$('aA').value.trim(),postcode:$('aP').value.trim().replace(/\s/g,'').toUpperCase(),plaats:$('aPl').value.trim(),code:$('aC').value.trim().toUpperCase()});
 $('aBack').onclick=koppelMenu;
 $('aDoc').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('aNote').textContent='Document lezen…';try{const d=await readSisu(f);applyDoc(cur,Object.assign({},cur.doc||{},d,{codePos:(cur.doc||{}).codePos}));save();AD={form:null};addrForm();}catch(err){$('aNote').innerHTML='<span class="warn">Het document kon niet worden gelezen'+(navigator.onLine?'':' (geen internet)')+'.</span>';}};
 $('aGo').onclick=()=>{const f=form();if(!f.adres){$('aNote').innerHTML='<span class="warn">Vul eerst het adres in.</span>';return;}AD={form:f};addrSearch();};}
function addrFail(msg){endAddrMode();
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Koppelen via adres lukt niet</h2><p>${esc(msg)}</p><p class="note">Je kunt het adres aanpassen of ter plekke koppelen met gps.</p><div class="row2"><button class="btn" id="afA">Adres aanpassen</button><button class="btn pri" id="afG">Ter plekke met gps</button></div>`;
 $('sheet').hidden=false;$('afA').onclick=()=>addrForm();$('afG').onclick=startWiz;}
async function fetchJSON(u,ms=12000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('http '+r.status);return await r.json();}finally{clearTimeout(t);}}
const ringOf=g=>!g?null:g.type==='Polygon'?g.coordinates[0]:g.type==='MultiPolygon'?g.coordinates[0][0]:null;
async function fetchPanden(lon,lat){const dla=30/110540,dlo=30/(111320*Math.cos(lat*Math.PI/180)),b=[lon-dlo,lat-dla,lon+dlo,lat+dla];
 try{const j=await fetchJSON(`${PDOK_BAG}?bbox=${b.map(v=>v.toFixed(6)).join(',')}&f=json&limit=50`);if(!j.features)throw 0;
  return j.features.map(f=>({id:f.properties.identificatie||f.id,status:f.properties.status||'',bouwjaar:f.properties.bouwjaar,ring:ringOf(f.geometry)})).filter(p=>p.ring);}
 catch(e){const j=await fetchJSON(`${PDOK_WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=bag:pand&outputFormat=application/json&srsName=EPSG:4326&count=50&bbox=${b[1]},${b[0]},${b[3]},${b[2]},urn:ogc:def:crs:EPSG::4326`);
  return(j.features||[]).map(f=>{let r=ringOf(f.geometry);if(r&&r[0][0]>40)r=r.map(c=>[c[1],c[0]]);return{id:f.properties.identificatie,status:f.properties.status||'',bouwjaar:f.properties.bouwjaar,ring:r};}).filter(p=>p.ring);}}
const enOf=(ring,la0,lo0)=>{const cl=Math.cos(la0*Math.PI/180);return ring.map(([lo,la])=>[(lo-lo0)*cl*111320,(la-la0)*110540]);};
function polyArea(P){let a=0;for(let i=0,j=P.length-1;i<P.length;j=i++)a+=(P[j][0]*P[i][1]-P[i][0]*P[j][1]);return a/2;}
function polyCentroid(P){const A=polyArea(P);let x=0,y=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const f=P[j][0]*P[i][1]-P[i][0]*P[j][1];x+=(P[j][0]+P[i][0])*f;y+=(P[j][1]+P[i][1])*f;}return[x/(6*A),y/(6*A)];}
function pip(P,x,y){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
function segDist(P,x,y){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const[ax,ay]=P[j],[bx,by]=P[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/((dx*dx+dy*dy)||1)));m=Math.min(m,Math.hypot(ax+t*dx-x,ay+t*dy-y));}return m;}
async function addrSearch(){const f=AD.form;$('sheetBody').innerHTML=`<h2 style="font-size:22px">Adres opzoeken…</h2><p class="note">${esc(f.adres)} ${esc(f.postcode)} ${esc(f.plaats)}</p>`;
 if(!navigator.onLine)return addrFail('Er is geen internet. Het adres en het pand kunnen nu niet worden opgezocht.');
 let doc;try{const q=encodeURIComponent(`${f.adres} ${f.postcode||f.plaats}`.trim());const j=await fetchJSON(`${PDOK_LS}?q=${q}&fq=type:adres&rows=1`);doc=j.response&&j.response.docs&&j.response.docs[0];}
 catch(e){return addrFail('De adreszoeker van PDOK reageert niet. Controleer je internet.');}
 if(!doc||!doc.centroide_ll)return addrFail(`Het adres "${f.adres} ${f.postcode||f.plaats}" is niet gevonden.`);
 const m=doc.centroide_ll.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/);if(!m)return addrFail('Het adres heeft geen bruikbare locatie.');
 const lon=+m[1],lat=+m[2];let P;try{P=await fetchPanden(lon,lat);}catch(e){return addrFail('De BAG-panden konden niet worden opgehaald.');}
 P=P.filter(p=>!/gesloopt|niet gerealiseerd|ingetrokken/i.test(p.status));
 P.forEach(p=>{p.en=enOf(p.ring,lat,lon);p.area=Math.abs(polyArea(p.en));p.c=polyCentroid(p.en);});
 let pand=P.find(p=>pip(p.en,0,0));if(!pand){const n=P.map(p=>({p,d:segDist(p.en,0,0)})).sort((a,b)=>a.d-b.d)[0];if(n&&n.d<=15)pand=n.p;}
 if(!pand)return addrFail('Op dit adres is geen pand gevonden in de BAG.');
 const nbs=P.filter(p=>p!==pand).sort((a,b)=>Math.hypot(...a.c.map((v,i)=>v-pand.c[i]))-Math.hypot(...b.c.map((v,i)=>v-pand.c[i])));
 Object.assign(AD,{label:doc.weergavenaam||`${f.adres}, ${f.postcode} ${f.plaats}`,lat,lon,pand,nbs});
 const E=pand.en,xs=E.map(p=>p[0]),ys=E.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sc=Math.min(200/(x1-x0||1),130/(y1-y0||1));
 const svg=`<svg viewBox="-10 -10 ${(x1-x0)*sc+20} ${(y1-y0)*sc+20}" class="pandsvg"><polygon points="${E.map(([x,y])=>`${((x-x0)*sc).toFixed(1)},${((y1-y)*sc).toFixed(1)}`).join(' ')}" fill="#cfe0ff" stroke="#1a73e8" stroke-width="2.5"/><circle cx="${((-x0)*sc).toFixed(1)}" cy="${((y1)*sc).toFixed(1)}" r="4" fill="#ff6a13"/></svg>`;
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Pand gevonden</h2><p><b>${esc(AD.label)}</b><br>Oppervlak ${Math.round(pand.area)} m²${pand.bouwjaar?` · bouwjaar ${pand.bouwjaar}`:''}</p>${svg}<p class="note">Noord is boven. De oranje stip is het adrespunt.</p>
 <div class="row2"><button class="btn" id="pgB">Terug</button><button class="btn pri" id="pgG">Op de tekening aanwijzen</button></div>`;
 $('pgB').onclick=()=>addrForm();$('pgG').onclick=()=>{closeSheet();startPick();};}

/* ---------- pand op de tekening ---------- */
async function greenMask(){if(gMask&&gMask.url===drawUrl)return gMask;gMask=null;const im=await loadImg(drawUrl),f=Math.min(1,1400/Math.max(cur.W,cur.H)),W=Math.max(1,Math.round(cur.W*f)),H=Math.max(1,Math.round(cur.H*f)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,0,0,W,H);
 const d=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];m[i]=gg>r+25&&gg>b+25?1:0;}
 c.width=c.height=1;gMask={url:drawUrl,f,W,H,raw:m,px:d,dil:morph(m,W,H,2,1)};return gMask;}
function morph(m,W,H,r,isMax){const t=new Uint8Array(W*H),o=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=isMax?0:1;for(let k=-r;k<=r;k++){const xx=x+k;const p=xx<0||xx>=W?0:m[y*W+xx];if(isMax?p:!p){v=isMax?1:0;break;}}t[y*W+x]=v;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=isMax?0:1;for(let k=-r;k<=r;k++){const yy=y+k;const p=yy<0||yy>=H?0:t[yy*W+x];if(isMax?p:!p){v=isMax?1:0;break;}}o[y*W+x]=v;}return o;}
function regionAt(G,sx,sy,dilOverride){const{W,H}=G,dil=dilOverride||G.dil;sx=Math.round(sx*G.f);sy=Math.round(sy*G.f);let s=-1;
 for(let r=0;r<=30&&s<0;r++)for(let dy=-r;dy<=r&&s<0;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=sx+dx,y=sy+dy;if(x>=0&&y>=0&&x<W&&y<H&&dil[y*W+x]){s=y*W+x;break;}}
 if(s<0)return null;const reg=new Uint8Array(W*H),st=[s];reg[s]=1;let n=0,x0=W,x1=0,y0=H,y1=0;
 const lim=W*H*.35;while(st.length){const i=st.pop(),x=i%W,y=(i-x)/W;if(++n>lim)return null;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&!reg[j]&&dil[j]){reg[j]=1;st.push(j);}}
 if(n<40||n>W*H*.35)return null;
 const bx0=Math.max(0,x0-1),bx1=Math.min(W-1,x1+1),by0=Math.max(0,y0-1),by1=Math.min(H-1,y1+1),bw=bx1-bx0+1,bh=by1-by0+1,out=new Uint8Array(bw*bh),q=[];
 for(let x=0;x<bw;x++){q.push(x,(bh-1)*bw+x);}for(let y=0;y<bh;y++){q.push(y*bw,y*bw+bw-1);}
 for(const k of q)if(!reg[(by0+((k/bw)|0))*W+bx0+k%bw]&&!out[k])out[k]=1;const st2=q.filter(k=>out[k]);
 while(st2.length){const k=st2.pop(),x=k%bw,y=(k-x)/bw;for(const j of[x>0?k-1:-1,x<bw-1?k+1:-1,y>0?k-bw:-1,y<bh-1?k+bw:-1])if(j>=0&&!out[j]&&!reg[(by0+((j/bw)|0))*W+bx0+j%bw]){out[j]=1;st2.push(j);}}
 const loc=new Uint8Array(bw*bh);for(let k=0;k<bw*bh;k++)loc[k]=out[k]?0:1;const er=morph(loc,bw,bh,2,0);let N=0,cx=0,cy=0;for(let k=0;k<bw*bh;k++)if(er[k]){N++;cx+=k%bw;cy+=(k/bw)|0;}
 if(N<30)return null;return{f:G.f,x0:bx0,y0:by0,w:bw,h:bh,m:er,N,cx:bx0+cx/N,cy:by0+cy/N};}
function regionOverlay(R,col=[26,115,232]){const c=document.createElement('canvas');c.width=R.w;c.height=R.h;const g=c.getContext('2d'),id=g.createImageData(R.w,R.h);
 for(let k=0;k<R.w*R.h;k++)if(R.m[k]){id.data[k*4]=col[0];id.data[k*4+1]=col[1];id.data[k*4+2]=col[2];id.data[k*4+3]=150;}g.putImageData(id,0,0);return{x:R.x0/R.f,y:R.y0/R.f,w:R.w/R.f,h:R.h/R.f,url:c.toDataURL()};}
let addrManual=false;
let pausedTrace=false,addrLocked=false;
function setBig(on){document.body.classList.toggle('bigmap',on);if(!on){const S=$('mapS');if(S)S.style.height='';applyZoom();drawMap();return;}
 const fit=()=>{const S=$('mapS'),st=document.querySelector('.stick'),g=$('guide');if(!S||!st)return;const h=Math.max(220,innerHeight-st.offsetHeight-(g&&!g.hidden?g.offsetHeight:0)-6);S.style.height=h+'px';scrollTo({top:0});applyZoom();drawMap();};
 fit();requestAnimationFrame(fit);}
function endAddrMode(){addrLocked=false;document.body.classList.remove('maplock');addrPick=false;addrManual=false;addrOverlay=null;document.body.classList.remove('wiz');setBig(false);drawAll();if(pausedTrace){pausedTrace=false;if(!cur.pts.length)startTrace();}}
async function startPick(){if(trace){pausedTrace=true;trace=null;document.body.classList.remove('trace');fitTrace(false);}
 addrPick=true;addrManual=false;addrLocked=false;document.body.classList.remove('maplock');document.body.classList.add('wiz');AD.region=null;addrOverlay=null;drawAll();setBig(true);setNav('alles');
 const d=cur.doc||{},code=(AD.form&&AD.form.code)||'';if(d.codePos&&(!code||code===d.gebouwnaam)){try{await greenMask();const R=regionAt(gMask,d.codePos.x,d.codePos.y);if(R){showRegion(R);return;}}catch(e){}}
 drawGuide();}
function colorRegion(xi,yi){const G=gMask,{W,H,px}=G,x=Math.round(xi*G.f),y=Math.round(yi*G.f);if(x<0||y<0||x>=W||y>=H)return null;
 let r=0,g=0,b=0,n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const i=(yy*W+xx)*4;r+=px[i];g+=px[i+1];b+=px[i+2];n++;}r/=n;g/=n;b/=n;
 if(r>235&&g>235&&b>235)return null;const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const dr=px[i*4]-r,dg=px[i*4+1]-g,db=px[i*4+2]-b;m[i]=dr*dr+dg*dg+db*db<30*30?1:0;}
 return regionAt(G,xi,yi,morph(m,W,H,1,1));}
function showRegion(R){AD.region=R;addrOverlay=regionOverlay(R);const o=addrOverlay,pad=Math.max(o.w,o.h)*.6;if(!addrLocked)viewTo({cx:o.x+o.w/2,cy:o.y+o.h/2,w:o.w+pad*2,h:o.h+pad*2});drawMap();drawGuide();}
function pandExt(){const E=AD.pand.en,xs=E.map(p=>p[0]),ys=E.map(p=>p[1]);return Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));}
async function pickAt(x,y){if(addrManual){AD.man.cx=x;AD.man.cy=y;drawMap();return;}
 if(!gMask||gMask.url!==drawUrl){const g=$('guide');if(g)g.querySelector('p')&&(g.querySelector('p').textContent='Tekening bekijken…');try{await greenMask();}catch(e){startManual(x,y,null);return;}}
 let R0=null;try{R0=pickRegion(x,y);}catch(e){R0=null;}if(R0)showRegion(R0);else startManual(x,y,null);}
function pickRegion(x,y){
 const G=gMask,i=Math.round(y*G.f)*G.W+Math.round(x*G.f);let R=(G.raw[i]||G.dil[i])?regionAt(G,x,y):null;if(!R)R=colorRegion(x,y);
 const ok=R&&R.N>60&&R.N/(R.w*R.h)>.4&&Math.max(R.w,R.h)*Math.sqrt(AD.pand.area/R.N)<pandExt()*2.2;
 return ok?R:null;}
function startManual(x,y,R){addrManual=true;if(R)AD.region=R;addrOverlay=null;const ext=pandExt();
 const visW=$('mapS').clientWidth*cur.W/($('svg').getBoundingClientRect().width||1);
 const s=R?Math.sqrt(AD.pand.area/R.N)*R.f:(T?T.scale:ext/(visW*.35));AD.man={cx:x,cy:y,s,th:0};
 if(!addrLocked){const v=ext/s;viewTo({cx:x,cy:y,w:v*4,h:v*4});}drawMap();drawGuide();}
function manToImg(e,n){const M=AD.man,C=AD.pand.c,c=Math.cos(M.th),s=Math.sin(M.th),E=e-C[0],N=n-C[1];return[M.cx+(c*E+s*N)/M.s,M.cy+(s*E-c*N)/M.s];}
function manLayer(s){if(!addrManual||!AD||!AD.man)return'';const poly=(en,st)=>`<polygon points="${en.map(([e,n])=>manToImg(e,n).map(v=>v.toFixed(1)).join(',')).join(' ')}" ${st}/>`;
 let o='';AD.nbs.slice(0,6).forEach(q=>{o+=poly(q.en,`fill="none" stroke="#1a73e8" stroke-width="${1.4*s}" stroke-dasharray="${4*s} ${3*s}"`);});
 o+=poly(AD.pand.en,`fill="#1a73e8" fill-opacity=".25" stroke="#1a73e8" stroke-width="${2.6*s}"`);const M=AD.man;o+=`<path d="M${M.cx-8*s} ${M.cy}H${M.cx+8*s}M${M.cx} ${M.cy-8*s}V${M.cy+8*s}" stroke="#1a73e8" stroke-width="${2*s}"/>`;return o;}
let fitP=new Map(),fitG=null;
function fitPtr(e,type){const k=cur.W/$('svg').getBoundingClientRect().width;
 if(type==='down'){try{$('mapS').setPointerCapture(e.pointerId);}catch(_){}fitP.set(e.pointerId,{x:e.clientX,y:e.clientY});const P=[...fitP.values()];
  fitG=P.length>=2?{two:true,d0:Math.hypot(P[0].x-P[1].x,P[0].y-P[1].y)||1,a0:Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),s0:AD.man.s,th0:AD.man.th,mx:(P[0].x+P[1].x)/2,my:(P[0].y+P[1].y)/2}:{two:false,lx:e.clientX,ly:e.clientY};return;}
 if(type==='move'){if(!fitP.has(e.pointerId)||!fitG)return;fitP.set(e.pointerId,{x:e.clientX,y:e.clientY});const P=[...fitP.values()];
  if(fitG.two&&P.length>=2){const d=Math.hypot(P[0].x-P[1].x,P[0].y-P[1].y)||1,a=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),mx=(P[0].x+P[1].x)/2,my=(P[0].y+P[1].y)/2;
   AD.man.s=fitG.s0*fitG.d0/d;AD.man.th=fitG.th0+(a-fitG.a0);AD.man.cx+=(mx-fitG.mx)*k;AD.man.cy+=(my-fitG.my)*k;fitG.mx=mx;fitG.my=my;drawMap();return;}
  if(!fitG.two){AD.man.cx+=(e.clientX-fitG.lx)*k;AD.man.cy+=(e.clientY-fitG.ly)*k;fitG.lx=e.clientX;fitG.ly=e.clientY;drawMap();}return;}
 fitP.delete(e.pointerId);if(!fitP.size)fitG=null;else{const P=[...fitP.values()];fitG={two:false,lx:P[0].x,ly:P[0].y};}}
function setLock(v){addrLocked=v;document.body.classList.toggle('maplock',v);drawGuide();}
function addrGuide(g){g.hidden=false;const R=AD&&AD.region,a=esc(AD.form.adres),L=addrLocked;const dots=`<div class="steps"><i class="done"></i><i class="on"></i><i></i></div>`;
 const lockB=L?'<button class="btn" id="apU">🔓 Kaart losmaken</button>':'<button class="btn pri" id="apL">🔒 Kaart vastzetten</button>';
 if(!L&&!addrManual&&!R)g.innerHTML=`${dots}<h3>Zoom naar het pand van ${a}</h3><p>Knijp en schuif tot het pand groot in beeld staat. Zet de kaart daarna vast.</p><div class="row2"><button class="btn" id="apX">Annuleren</button>${lockB}</div>`;
 else if(addrManual)g.innerHTML=`${dots}<h3>${L?'Leg de blauwe omtrek over het pand':'Kaart is los: zoom of schuif'}</h3><p>${L?'Sleep met één vinger om de omtrek te schuiven. Met twee vingers draai en schaal je.':'Zet de kaart weer vast om de omtrek verder te verplaatsen.'}</p>
  ${L?`<div class="row2 fitb" style="margin-top:0"><button class="btn" data-f="r-5" aria-label="5 graden linksom">⟲5°</button><button class="btn" data-f="r-1" aria-label="1 graad linksom">⟲</button><button class="btn" data-f="r1" aria-label="1 graad rechtsom">⟳</button><button class="btn" data-f="r5" aria-label="5 graden rechtsom">⟳5°</button><button class="btn" data-f="s-" aria-label="Kleiner">−</button><button class="btn" data-f="s+" aria-label="Groter">+</button></div>`:''}
  <div class="row2">${lockB}</div><div class="row2" style="margin-top:6px"><button class="btn" id="apX">Annuleren</button><button class="btn pri" id="apOk">Klopt, koppelen</button></div>`;
 else g.innerHTML=`${dots}${R?`<h3>Is dit het pand van ${a}?</h3><p>Het blauwe vlak is het gevonden pand. Tik anders op het juiste pand, of leg de omtrek zelf.</p>`
  :`<h3>Tik op het adrespunt van ${a}</h3><p>Tik op het pand. Herkent de app het niet vanzelf, dan leg je daarna de blauwe omtrek zelf over het pand.</p>`}
  <div class="row2">${lockB}${R?'<button class="btn" id="apM">Zelf passen</button>':''}</div><div class="row2" style="margin-top:6px"><button class="btn" id="apX">Annuleren</button><button class="btn pri" id="apOk" ${R?'':'disabled'}>Klopt, koppelen</button></div>`;
 g.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const f=b.dataset.f,M=AD.man;if(f[0]==='r')M.th+=(+f.slice(1))*Math.PI/180;else M.s*=f==='s-'?1.03:1/1.03;drawMap();});
 const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
 on('apX',endAddrMode);on('apL',()=>setLock(true));on('apU',()=>setLock(false));on('apM',()=>startManual(R.cx/R.f,R.cy/R.f,R));
 on('apOk',()=>{if(addrManual){manualFit();return;}g.innerHTML=`<h3>Passen…</h3><p>De omtrek uit de BAG wordt over het pand gelegd.</p>`;setTimeout(runFit,30);});
 requestAnimationFrame(()=>{if(document.body.classList.contains('bigmap'))setBig(true);});}
function manualFit(){const M=AD.man,pd=AD.pand;let iou=null;
 if(AD.region){const ring=pd.en.map(([e,n])=>manToImg(e,n));iou=imgIou(ring,AD.region);}
 finishFit({p:{th:M.th,s:M.s},C:pd.c,toImg:manToImg},iou,true);}

/* ---------- omtrek passen ---------- */
function fitPoly(EN,R,area){const C=polyCentroid(EN),P0=EN.map(([e,n])=>[e-C[0],n-C[1]]);
 const mg=Math.round(Math.max(R.w,R.h)*.35),W2=R.w+2*mg,H2=R.h+2*mg,ox=R.x0-mg,oy=R.y0-mg,cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const g=cv.getContext('2d',{willReadFrequently:true});
 const reg=new Uint8Array(W2*H2);for(let y=0;y<R.h;y++)for(let x=0;x<R.w;x++)if(R.m[y*R.w+x])reg[(y+mg)*W2+x+mg]=1;
 const toImg=(p,e,n)=>{const c=Math.cos(p.th),s=Math.sin(p.th);return[R.cx+p.dx+(c*e+s*n)/p.s,R.cy+p.dy+(s*e-c*n)/p.s];};
 const iou=p=>{g.clearRect(0,0,W2,H2);g.beginPath();P0.forEach(([e,n],i)=>{const[x,y]=toImg(p,e,n);i?g.lineTo(x-ox,y-oy):g.moveTo(x-ox,y-oy);});g.closePath();g.fillStyle='#000';g.fill();
  const d=g.getImageData(0,0,W2,H2).data;let I=0,U=0;for(let k=0;k<W2*H2;k++){const a=d[k*4+3]>127,b=reg[k];if(a&&b)I++;if(a||b)U++;}return U?I/U:0;};
 let best={th:0,s:Math.sqrt(area/R.N),dx:0,dy:0},bi=-1;for(let a=0;a<360;a+=3){const p={...best,th:a*Math.PI/180},v=iou(p);if(v>bi){bi=v;best=p;}}
 const D=Math.PI/180,steps=[['th',D],['th',.25*D],['s',.01],['dx',2],['dy',2],['dx',.5],['dy',.5]];let it=0,imp=true;
 while(imp&&it++<80){imp=false;for(const[k,st]of steps)for(const sg of[1,-1]){const p={...best};if(k==='s')p.s*=1+sg*st;else p[k]+=sg*st;const v=iou(p);if(v>bi+1e-5){bi=v;best=p;imp=true;}}}
 const f=R.f||1;return{p:{...best,s:best.s*f},iou:bi,C,toImg:(e,n)=>toImg(best,e-C[0],n-C[1]).map(v=>v/f)};}
function runFit(){const R=AD.region,pd=AD.pand;if(!R)return;const F=fitPoly(pd.en,R,pd.area);finishFit(F,F.iou,false);}
function finishFit(F,iou,manual){const pd=AD.pand,la0=AD.lat,lo0=AD.lon,cl=Math.cos(la0*Math.PI/180),toLL=(e,n)=>[la0+n/110540,lo0+e/(cl*111320)];
 const vA=[F.C[0],F.C[1]],vB=[F.C[0]+50,F.C[1]],v=[vA,vB].map(([e,n])=>{const[x,y]=F.toImg(e,n),[la,lo]=toLL(e,n);return{x,y,la,lo};});
 let nb=null;const N1=AD.nbs.find(q=>Math.hypot(q.c[0]-pd.c[0],q.c[1]-pd.c[1])<120);
 if(N1){const pc=F.toImg(N1.c[0],N1.c[1]),RN=manual?null:regionAt(gMask,pc[0],pc[1]);if(RN){const ring=N1.en.map(([e,n])=>F.toImg(e,n));nb={iou:imgIou(ring,RN),id:N1.id};}else nb={iou:null,id:N1.id};}
 let deg=(F.p.th*180/Math.PI)%360;if(deg<0)deg+=360;
 addrPick=false;addrManual=false;addrOverlay=null;document.body.classList.remove('wiz');setBig(false);if(pausedTrace){pausedTrace=false;}
 cur.addrFit={v,iou,manual,scale:F.p.s,rot:deg,nbIou:nb?nb.iou:null,ring:pd.ring,nbRing:N1?N1.ring:null,label:AD.label,area:Math.round(pd.area),pandId:pd.id,at:Date.now()};
 solve();drawAll();addrResult();}
function imgIou(ring,R){ring=ring.map(([x,y])=>[x*(R.f||1),y*(R.f||1)]);const mg=10,W2=R.w+2*mg,H2=R.h+2*mg,cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const g=cv.getContext('2d');g.beginPath();ring.forEach(([x,y],i)=>{i?g.lineTo(x-R.x0+mg,y-R.y0+mg):g.moveTo(x-R.x0+mg,y-R.y0+mg);});g.closePath();g.fill();
 const d=g.getImageData(0,0,W2,H2).data;let I=0,U=0,out=0;ring.forEach(([x,y])=>{if(x<R.x0-mg||y<R.y0-mg||x>R.x0+R.w+mg||y>R.y0+R.h+mg)out++;});
 for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const a=d[(y*W2+x)*4+3]>127,yy=y-mg,xx=x-mg,b=xx>=0&&yy>=0&&xx<R.w&&yy<R.h&&R.m[yy*R.w+xx];if(a&&b)I++;if(a||b)U++;}return out>ring.length/3?0:U?I/U:0;}
const pct=v=>v==null?'–':Math.round(v*100)+'%';
function addrResult(){const A=cur.addrFit;if(!A)return;
 $('sheetBody').innerHTML=`<h2 style="font-size:22px">Gekoppeld via adres</h2><p class="note">${esc(A.label)}</p>
 <div class="kv"><span>Overlap met de BAG-omtrek</span><b class="${A.iou!=null&&A.iou<.85?'warn':'ok'}">${A.manual&&A.iou==null?'zelf gepast':pct(A.iou)}</b><span>Schaal</span><b>1 px ≈ ${A.scale.toFixed(3).replace('.',',')} m</b><span>Draaiing</span><b>${Math.round(A.rot)}°</b><span>Controle buurpand</span><b>${A.nbIou==null?(A.manual?'zelf te controleren (stippellijn)':A.nbRing?'niet gevonden op de tekening':'geen buurpand'):'overlap '+pct(A.nbIou)}</b></div>
 ${A.iou!=null&&A.iou<.85?`<p class="warn">Heb je het juiste pand aangewezen?</p>`:''}${A.manual?'<p class="note">Zelf gepast: controleer de koppeling ter plekke met één gps-anker (Ter plekke met gps → Alleen dit anker).</p>':''}<p class="note">De BAG-omtrek staat blauw gestippeld op de tekening, het buurpand dunner gestippeld.</p>
 <div class="row2"><button class="btn" id="arRe">Opnieuw aanwijzen</button><button class="btn pri" id="arOk">Klopt</button></div>`;$('sheet').hidden=false;
 $('arRe').onclick=()=>{if(!AD||!AD.pand){closeSheet();addrForm();return;}cur.addrFit=null;solve();closeSheet();startPick();};
 $('arOk').onclick=()=>{save();closeSheet();drawAll();setNav('alles');if(!cur.pts.length)startTrace();toast(A.iou==null?'Gekoppeld via adres (zelf gepast)':`Gekoppeld via adres · overlap ${pct(A.iou)}`);};}
function addrDev(){const a=cur.anchors.find(q=>q.la!=null);if(!a||!cur.addrFit)return null;const V=cur.addrFit.v,la0=V[0].la,lo0=V[0].lo,cl=Math.cos(la0*Math.PI/180),toEN=(la,lo)=>[(lo-lo0)*cl*111320,(la-la0)*110540];
 const Q=V.map(q=>({a:[q.x,-q.y],b:toEN(q.la,q.lo)})),m=cd([Q[1].b[0]-Q[0].b[0],Q[1].b[1]-Q[0].b[1]],[Q[1].a[0]-Q[0].a[0],Q[1].a[1]-Q[0].a[1]]),z=cm(m,Q[0].a),t=[Q[0].b[0]-z[0],Q[0].b[1]-z[1]],p=cm(m,[a.x,-a.y]),e=[p[0]+t[0],p[1]+t[1]],g=toEN(a.la,a.lo);
 return Math.hypot(e[0]-g[0],e[1]-g[1]);}

function docRows(){const d=cur.doc||{};return[['Projectnummer',d.projectnummer],['Eigenaar',d.eigenaar||(d.eigenaarIsKlant===false?'niet de klant':'')],['Contactpersoon',d.contactpersoon],['Telefoon',d.telefoon],['E-mail',d.email],['Afwerkpunt',[d.ruimte,d.kast].filter(Boolean).join(' / ')],['Eindpunt route',d.kast]].filter(r=>r[1]);}
function docTable(){if(!cur.doc)return'';return`<h2>Algemene gegevens</h2><table>${docRows().map(([k,v])=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;}
/* ---------- project-instellingen ---------- */
function projSheet(){const b=$('sheetBody'),n=cur.pts.filter(p=>p.photo).length;
 b.innerHTML=`<h2 style="font-size:22px">Project</h2><label for="pn">Naam / adres</label><input id="pn" value="${esc(cur.name)}"><label for="pa">Plaats / gebouw</label><input id="pa" value="${esc(cur.addr)}"><label for="ps">Projectnummer</label><input id="ps" value="${esc(cur.sid)}">
 <div class="row2"><button class="btn dk" id="pSave">Opslaan</button></div>
 <span class="lab">Route</span><div class="row2" style="margin-top:0"><button class="btn" id="reTr">Route opnieuw trekken</button></div><span class="lab">Weergave</span><div class="row2" style="margin-top:0"><button class="btn" id="conP" aria-pressed="${contrast}">Contrastmodus voor fel zonlicht: ${contrast?'aan':'uit'}</button></div><span class="lab">SISU-document</span>${cur.doc?`<div class="kv">${docRows().map(([k,v])=>`<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>`:'<p class="note">Nog niet ingelezen.</p>'}<div class="row2" style="margin-top:6px"><label class="btn" style="margin:0;color:var(--ink)">SISU-document inlezen<input type="file" id="psDoc" accept="application/pdf"></label></div><span class="lab">Foto's en opruimen</span><div class="row2" style="margin-top:0"><button class="btn" id="shP" ${n?'':'disabled'}>Foto's bewaren op telefoon</button><button class="btn" id="arcP">Archiveren</button></div><div class="row2"><button class="btn red" id="wipe" ${n?'':'disabled'}>${n} foto's wissen</button><button class="btn red" id="delP">Project verwijderen</button></div><p class="note" id="conf"></p>`;
 $('sheet').hidden=false;
 confirmTwice0($('reTr'),cur.pts.some(p=>p.photo||p.it)?'Punten met foto of item gaan verloren.':'',()=>{closeSheet();push();cur.pts.forEach(p=>p.photo&&delBlob(p.photo));cur.pts=[];save();startTrace();});
 $('conP').onclick=()=>{toggleContrast();closeSheet();};
 $('psDoc').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=await readSisu(f);applyDoc(cur,Object.assign({},cur.doc||{},d,{codePos:(cur.doc||{}).codePos}));save();projSheet();toast('SISU-document ingelezen');}catch(err){toast('Het document kon niet worden gelezen.');}};
 $('pSave').onclick=()=>{cur.name=$('pn').value.trim()||cur.name;cur.addr=$('pa').value.trim();cur.sid=$('ps').value.trim();save();closeSheet();drawHead();};
 const confirmTwice=(btn,msg,fn)=>{let armed=false;btn.onclick=()=>{if(!armed){armed=true;btn.textContent='Zeker? Tik nog een keer';$('conf').textContent=msg;return;}fn();};};
 confirmTwice($('wipe'),'Maak eerst het rapport als PDF. Daarna zijn de foto\'s weg.',async()=>{for(const p of cur.pts)if(p.photo){await delBlob(p.photo);p.photo='';}if(cur.indoor)for(const h of cur.indoor.haltes){for(const k of h.fotos)await delBlob(k);h.fotos=[];}await putProj(cur);closeSheet();drawAll();});
 confirmTwice($('delP'),'Tekening, punten en foto\'s worden uit de app gewist. Foto\'s uit je galerij blijven daar staan.',async()=>{await deleteProject(cur);closeSheet();home();});
 $('shP').onclick=()=>sharePhotos(cur);$('arcP').onclick=async()=>{cur.archived=true;await putProj(cur);closeSheet();toast('Gearchiveerd');home();};}

/* ---------- rapport ---------- */
function report(){view='rep';gpsOff();const M=meters(),N=nums(),s=cur.W/700;
 const bs=T&&BASES[cur.base]?baseSvg(700):null;const mapSvg=`<svg viewBox="0 0 ${cur.W} ${cur.H}">${bs?bs.html:''}<image href="${drawUrl}" width="${cur.W}" height="${cur.H}" opacity="${bs?(cur.drawOp??.55):1}"/>${cur.pts.length>1?`<polyline points="${cur.pts.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="${OR}" stroke-width="${3*s}" stroke-opacity=".6"/>`:''}${cur.pts.map(p=>sym(p.it,p.x,p.y,s*1.4,N[p.id])).join('')}</svg>`;
 const inv=cur.pts.findIndex(p=>p.it==='inv'||p.it==='brw');
 app.innerHTML=`<div class="tool noprint"><button class="btn" id="rb">‹ Terug</button><span class="sp"></span><button class="btn pri" id="pr">Afdrukken / PDF</button></div>
 <div class="rep"><h1 style="font-size:28px">${esc(cur.name)}</h1><p class="note">${esc(cur.sid)} · ${esc(cur.addr)} · ${new Date().toLocaleDateString('nl-NL')}</p>${docTable()}
 <table><tr><td>Lengte route</td><td class="n">${M?Math.round(M[M.length-1])+' m':'niet gekoppeld'}</td></tr>${inv>0&&M?`<tr><td>Buitentracé tot invoering</td><td class="n">${Math.round(M[inv])} m</td></tr>`:''}<tr><td>Punten / foto's</td><td class="n">${keyPts().length} / ${Object.keys(N).length}</td></tr><tr><td>Gps-koppeling</td><td class="n">${T&&T.via==='adres'?`via adres, overlap ${pct(cur.addrFit.iou)}`:T?`${cur.anchors.length} ankers${T.err.length?`, afwijking ${T.err.map(e=>e.toFixed(1)).join('/')} m`:''}`:'geen'}</td></tr></table>
 <h2>Tracé</h2><div class="mapc">${mapSvg}</div>${bs?`<p class="note">${BASES[cur.base].attr}</p>`:''}
 <h2>Punten</h2><table><tr><th>#</th><th>Item</th><th>Omschrijving</th><th class="n">m</th></tr>${keyPts().map(({p,i},n)=>`<tr><td>${n+1}</td><td>${label(p)}${N[p.id]?` · foto ${N[p.id]}`:''}</td><td>${esc(p.c)}</td><td class="n">${M?Math.round(M[i]):''}</td></tr>`).join('')}</table>
 <h2>Foto's</h2><div class="pgrid">${cur.pts.filter(p=>p.photo&&urls[p.photo]).map(p=>`<figure>${photoHtml(p)}<figcaption><b>Foto ${N[p.id]}</b> · ${esc(p.c||label(p))}</figcaption></figure>`).join('')||'<p class="note">Geen foto\'s.</p>'}</div>${indoorReport()}</div>`;
 $('rb').onclick=()=>openProject(cur.id);$('pr').onclick=()=>window.print();}

window.addEventListener('error',e=>{try{toast('Er ging iets mis: '+(e.message||'onbekende fout'));}catch(_){}});
window.addEventListener('unhandledrejection',e=>{try{toast('Er ging iets mis: '+((e.reason&&e.reason.message)||e.reason||'onbekende fout'));}catch(_){}});
init();
}
