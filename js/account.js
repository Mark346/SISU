/* Script van account.html (apart bestand vanwege de Content Security Policy). */
const $=id=>document.getElementById(id),main=$('main');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROL={beheerder:'Masterbeheerder',beheerder_bedrijf:'Bedrijfsbeheerder',gebruiker:'Medewerker'};
const melding=(id,t,ok)=>{const e=$(id);if(e){e.textContent=t||'';e.className='melding '+(ok?'ok':'fout');e.hidden=!t;}};
// uitnodiging uit de link onthouden (ook als je eerst nog moet inloggen)
{const c=new URLSearchParams(location.search).get('uitnodiging');if(c){try{localStorage.setItem('sisu.uitnodiging',c.toUpperCase());}catch(e){}history.replaceState(null,'',location.pathname);}}
const open=()=>{try{return localStorage.getItem('sisu.uitnodiging');}catch(e){return null;}};
const vergeet=()=>{try{localStorage.removeItem('sisu.uitnodiging');}catch(e){}};

async function render(){
  if(!window.Online||!Online.beschikbaar){main.innerHTML='<p class="note">Online werken is nu niet beschikbaar.</p>';return;}
  let p=null;try{p=await Online.profiel();}catch(e){let ok=false;try{ok=!!(localStorage.getItem('sisu.auth')&&localStorage.getItem('sisu.bedrijf'));}catch(x){}$('terug').hidden=!ok;main.innerHTML=`<div class="blok"><h2>Geen verbinding</h2><p>${esc(e.message)}</p><button class="btn" id="opnieuw">Opnieuw</button></div>`;$('opnieuw').onclick=()=>render();return;}
  $('terug').hidden=!(p&&p.actief);
  if(!p)return inlogScherm();
  // openstaande uitnodiging: eerst tonen voor welk bedrijf en welke rol; pas na "Accepteren" gebruiken
  let ufout='',uvraag=null;const oc=open();
  if(oc){const info=await Online.uitnodigingInfo(oc).catch(()=>null);
    if(info&&info.geldig)uvraag={code:oc,bedrijf:info.bedrijf,rol:info.rol};
    else{vergeet();ufout='Deze uitnodiging is verlopen, al gebruikt of bestaat niet. Vraag zo nodig een nieuwe aan.';}}
  const b=p.bedrijven.find(x=>x.id===p.actief),magBeheren=p.beheerder||(b&&b.rol==='beheerder_bedrijf');
  main.innerHTML=`${ufout?`<div class="blok"><h2>Uitnodiging</h2><p class="melding fout">${esc(ufout)}</p></div>`:''}
  ${uvraag?`<div class="blok"><h2>Uitnodiging</h2><p>Je bent uitgenodigd voor <b style="color:var(--ink)">${esc(uvraag.bedrijf)}</b> als <span class="label">${esc(ROL[uvraag.rol]||uvraag.rol)}</span>.</p>
    <div class="rij"><button class="btn pri" id="uja">Accepteren</button><button class="btn" id="unee">Weigeren</button></div><p class="melding" id="uvm" hidden></p></div>`:''}
  <div class="blok"><h2>Ingelogd</h2><p>${esc(p.user.email)}${p.beheerder?' · <span class="label">Masterbeheerder</span>':''}</p>
    ${p.actief?'<div class="rij"><a class="btn pri" href="index.html">Naar de schouwen</a></div>':''}<div class="rij"><button class="btn klein" id="uit">Uitloggen</button></div></div>
  ${p.bedrijven.length?`<div class="blok"><h2>Bedrijf</h2>
    ${p.bedrijven.length>1?`<label for="kies">Werken voor</label><select id="kies">${p.bedrijven.map(x=>`<option value="${esc(x.id)}"${x.id===p.actief?' selected':''}>${esc(x.naam)}</option>`).join('')}</select>`:`<p><b style="color:var(--ink)">${esc(b.naam)}</b></p>`}
    <p style="margin-top:10px">Jouw rol: <span class="label">${esc(ROL[b.rol]||b.rol)}</span></p></div>`
  :`<div class="blok"><h2>Nog geen bedrijf</h2><p>Je hoort nog niet bij een bedrijf. Vraag een uitnodiging aan de beheerder van je bedrijf, of vul hier je code in.</p>
    <label for="ucode">Uitnodigingscode</label><input id="ucode" class="code" autocapitalize="characters" autocomplete="off" placeholder="bijv. K7M2Q9XA">
    <div class="rij"><button class="btn pri" id="ugo">Meedoen</button></div><p class="melding" id="um" hidden></p>
    ${p.beheerder?'':`<div id="wbvak" hidden><p style="margin-top:16px">Ben jij de eerste gebruiker en zet je Zoofi op? Maak jezelf dan masterbeheerder (dat kan maar één persoon).</p><div class="rij"><button class="btn" id="wb">Ik ben de masterbeheerder</button></div><p class="melding" id="wbm" hidden></p></div>`}</div>`}
  ${p.beheerder?`<div class="blok"><h2>Bedrijf aanmaken</h2><p>Alleen de beheerder van Zoofi kan bedrijven aanmaken.</p>
    <label for="bnaam">Naam</label><input id="bnaam" placeholder="bijv. Glasvezel Noord BV"><div class="rij"><button class="btn" id="bgo">Aanmaken</button></div><p class="melding" id="bm" hidden></p></div>`:''}
  ${b&&magBeheren?`<div class="blok"><h2>Collega uitnodigen</h2><p>Je maakt een link die 7 dagen geldig is en één keer gebruikt kan worden. Deel hem via WhatsApp, mail of sms.</p>
    <label for="nrol">Rol</label><select id="nrol"><option value="gebruiker">Medewerker</option><option value="beheerder_bedrijf">Bedrijfsbeheerder</option></select>
    <div class="rij"><button class="btn pri" id="ngo">Uitnodiging maken</button></div><div id="nres"></div><p class="melding" id="nm" hidden></p></div>
    <div class="blok"><h2>Collega's</h2><ul class="lijst" id="leden"><li><span class="w">Laden…</span></li></ul></div>
    <div class="blok"><h2>Open uitnodigingen</h2><ul class="lijst" id="uitn"><li><span class="w">Laden…</span></li></ul></div>
    <div class="blok" id="odblok"></div>
    <div class="blok"><h2>Opruimen</h2><p>Schouwen en foto's van ${esc(b.naam)} definitief opruimen. Per schouw zie je wanneer hij is uitgevoerd, afgerond, geprint, gedeeld en gedownload.</p><div class="rij"><a class="btn" href="opruimen.html">Opruimen</a></div></div>`:''}`;
  $('uit').onclick=async()=>{const k=$('uit');k.disabled=true;k.textContent='Even bijwerken…';
    if(window.Sync&&Sync.aan){await Sync.nu().catch(()=>{});const i=Sync.info();
      if((i.wacht||i.fout)&&!confirm('Niet alles staat al online'+(i.wacht?` (${i.wacht} wijziging${i.wacht===1?'':'en'})`:'')+'. Als je nu uitlogt, gaat dat van dit toestel verloren. Toch uitloggen?')){k.disabled=false;k.textContent='Uitloggen';return;}
      await Sync.wisLokaal();}
    await Online.uitloggen();render();};
  if($('uja'))$('uja').onclick=async()=>{const k=$('uja');k.disabled=true;try{await Online.accepteer(uvraag.code);render();}catch(e){vergeet();melding('uvm',e.message);}};
  if($('unee'))$('unee').onclick=()=>{vergeet();render();};
  if($('kies'))$('kies').onchange=()=>{Online.kiesBedrijf($('kies').value);render();};
  if($('ugo'))$('ugo').onclick=async()=>{const c=$('ucode').value.trim();if(!c)return melding('um','Vul de code in.');try{await Online.accepteer(c);render();}catch(e){melding('um',e.message);}};
  // alleen tonen als er nog geen masterbeheerder is (lukt de vraag niet, dan tonen zoals vroeger)
  if($('wbvak'))Promise.resolve(Online.db.rpc('er_is_masterbeheerder')).then(r=>{if(!r||r.error||r.data!==true)$('wbvak').hidden=false;}).catch(()=>{$('wbvak').hidden=false;});
  if($('wb'))$('wb').onclick=async()=>{try{const ok=await Online.wordBeheerder();if(ok)render();else melding('wbm','Er is al een masterbeheerder. Vraag om een uitnodiging.');}catch(e){melding('wbm',e.message);}};
  if($('bgo'))$('bgo').onclick=async()=>{const n=$('bnaam').value.trim();if(!n)return melding('bm','Vul een naam in.');try{const x=await Online.maakBedrijf(n);Online.kiesBedrijf(x.id);render();}catch(e){melding('bm',e.message);}};
  if(b&&magBeheren&&window.OneDrive)OneDrive.beheer($('odblok'));
  if(b&&magBeheren){
    $('ngo').onclick=async()=>{const rol=$('nrol').value;try{const u=await Online.maakUitnodiging(b.id,rol);
      const tekst=`Je bent uitgenodigd voor Zoofi (${b.naam}) als ${ROL[rol].toLowerCase()}. Open deze link en maak een account (of log in): ${u.link}  (code: ${u.code})`;
      $('nres').innerHTML=`<div class="linkvak">${esc(u.link)}<br>Code: <b>${esc(u.code)}</b></div><div class="rij">
        <a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(tekst)}" target="_blank" rel="noopener">Via WhatsApp</a>
        <button class="btn" id="ndeel">Delen…</button><button class="btn" id="nkop">Kopiëren</button></div>`;
      $('ndeel').onclick=()=>{if(navigator.share)navigator.share({title:'Uitnodiging Zoofi',text:tekst}).catch(()=>{});else location.href='mailto:?subject='+encodeURIComponent('Uitnodiging Zoofi')+'&body='+encodeURIComponent(tekst);};
      $('nkop').onclick=async()=>{try{await navigator.clipboard.writeText(tekst);melding('nm','Gekopieerd',true);}catch(e){melding('nm','Kopiëren lukte niet; houd de link ingedrukt.');}};
      lijsten(b,p);}catch(e){melding('nm',e.message);}};
    lijsten(b,p);}
}
async function lijsten(b,p){
  try{const L=await Online.leden(b.id);$('leden').innerHTML=L.length?L.map(l=>`<li><span class="w"><b>${esc(l.email||'—')}</b>${l.user_id===p.user.id?'<small>jij</small>':''}</span>
      <select data-rol="${esc(l.user_id)}" aria-label="Rol van ${esc(l.email)}"><option value="gebruiker"${l.rol==='gebruiker'?' selected':''}>Medewerker</option><option value="beheerder_bedrijf"${l.rol==='beheerder_bedrijf'?' selected':''}>Bedrijfsbeheerder</option></select>
      ${l.user_id===p.user.id?'':`<button class="btn klein rood" data-weg="${esc(l.user_id)}" aria-label="${esc(l.email)} verwijderen">Weg</button>`}</li>`).join(''):'<li><span class="w">Nog geen collega\'s. Nodig iemand uit.</span></li>';
    document.querySelectorAll('[data-rol]').forEach(s=>s.onchange=async()=>{try{await Online.zetRol(b.id,s.dataset.rol,s.value);}catch(e){alert(e.message);}});
    document.querySelectorAll('[data-weg]').forEach(k=>k.onclick=async()=>{if(!confirm('Deze collega uit het bedrijf halen?'))return;try{await Online.verwijderLid(b.id,k.dataset.weg);lijsten(b,p);}catch(e){alert(e.message);}});
  }catch(e){$('leden').innerHTML=`<li><span class="w rood">${esc(e.message)}</span></li>`;}
  try{const U=(await Online.uitnodigingen(b.id)).filter(u=>!u.gebruikt_door);const nu=Date.now();
    $('uitn').innerHTML=U.length?U.map(u=>`<li><span class="w"><b>${esc(u.code)}</b><small>${esc(ROL[u.rol]||u.rol)} · ${new Date(u.verloopt)<nu?'verlopen':'geldig tot '+new Date(u.verloopt).toLocaleDateString('nl-NL')}</small></span><button class="btn klein" data-in="${esc(u.code)}">Intrekken</button></li>`).join(''):'<li><span class="w">Geen open uitnodigingen.</span></li>';
    document.querySelectorAll('[data-in]').forEach(k=>k.onclick=async()=>{try{await Online.trekIn(k.dataset.in);lijsten(b,p);}catch(e){alert(e.message);}});
  }catch(e){$('uitn').innerHTML=`<li><span class="w rood">${esc(e.message)}</span></li>`;}
}
/* inloggen met e-mail en wachtwoord; nieuw? dan 'Account maken' */
async function inlogScherm(){const oc=open();let info=null;if(oc)info=await Online.uitnodigingInfo(oc).catch(()=>null);
  let mail='';try{mail=localStorage.getItem('sisu.mail')||'';}catch(e){}
  let nieuw=!!oc&&!mail;
  const teken=()=>{
  main.innerHTML=`${oc?`<div class="blok"><h2>Je bent uitgenodigd</h2><p>${info?`Voor <b style="color:var(--ink)">${esc(info.bedrijf)}</b>. `:''}${nieuw?'Maak hieronder een account; daarna doe je meteen mee.':'Log hieronder in; daarna doe je meteen mee.'}</p></div>`:''}
  <div class="blok"><h2>${nieuw?'Account maken':'Inloggen'}</h2>
    <label for="mail">E-mailadres</label><input id="mail" type="email" autocomplete="email" inputmode="email" value="${esc(mail)}" placeholder="naam@bedrijf.nl">
    <label for="ww">Wachtwoord${nieuw?' (minstens 8 tekens)':''}</label><input id="ww" type="password" autocomplete="${nieuw?'new-password':'current-password'}">
    ${nieuw?'<label for="ww2">Wachtwoord nog een keer</label><input id="ww2" type="password" autocomplete="new-password">':''}
    <div class="rij"><button class="btn pri" id="ok">${nieuw?'Account maken':'Inloggen'}</button></div><p class="melding" id="cm" hidden></p>
    <p style="margin-top:14px">${!oc?'Nog geen account? Neem contact op met <a href="mailto:contact@zoofi.app">contact@zoofi.app</a>.':nieuw?'Heb je al een account? <a href="#" id="wissel">Inloggen</a>':'Nog geen account? <a href="#" id="wissel">Account maken</a>'}</p>
    ${nieuw?'':'<p style="margin-top:8px">Wachtwoord vergeten? Neem contact op met je beheerder of met contact@zoofi.app.</p>'}</div>`;
  if($('wissel'))$('wissel').onclick=e=>{e.preventDefault();mail=$('mail').value;nieuw=!nieuw;teken();};
  $('ok').onclick=async()=>{const m=$('mail').value.trim(),w=$('ww').value;
    if(!/^\S+@\S+\.\S+$/.test(m))return melding('cm','Vul een geldig e-mailadres in.');
    if(nieuw&&w.length<8)return melding('cm','Kies een wachtwoord van minstens 8 tekens.');
    if(nieuw&&w!==$('ww2').value)return melding('cm','De twee wachtwoorden zijn niet gelijk.');
    if(!w)return melding('cm','Vul je wachtwoord in.');
    $('ok').disabled=true;try{nieuw?await Online.registreer(m,w):await Online.inloggen(m,w);window.Activiteit&&Activiteit.log('inloggen');try{localStorage.setItem('sisu.mail',m);}catch(e){}render();}catch(e){melding('cm',e.message);}$('ok').disabled=false;};
  main.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')$('ok').click();});
  };teken();
}
Online.onAuth&&Online.onAuth(e=>{if(e==='SIGNED_IN'||e==='SIGNED_OUT')render();});
render();
