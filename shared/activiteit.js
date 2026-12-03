/* Activiteit bijhouden voor het dashboard (tabel activiteit, supabase/10-dashboard.sql).
   Activiteit.log(soort,{schouw,bedrijf,extra}): soort = inloggen | schouw_nieuw | foto | naar_afronding | klaar | document | onedrive | opnamebon | word.
   Wie en wanneer zet de database zelf. Zonder verbinding komt de regel in een wachtrij (sisu.act.wacht, max. 300) en gaat hij later mee;
   het oorspronkelijke moment staat dan in extra.t. Mislukt het, dan merkt de gebruiker er niets van. */
(function(){
  const K='sisu.act.wacht',MAX=300;
  const lees=()=>{try{return JSON.parse(localStorage.getItem(K)||'[]')||[];}catch(e){return [];}};
  const zet=a=>{try{a.length?localStorage.setItem(K,JSON.stringify(a.slice(-MAX))):localStorage.removeItem(K);}catch(e){}};
  const ingelogd=()=>{try{return !!localStorage.getItem('sisu.auth');}catch(e){return false;}};
  const bedrijfNu=()=>{try{return localStorage.getItem('sisu.bedrijf')||null;}catch(e){return null;}};
  const kan=()=>window.Online&&Online.beschikbaar&&ingelogd()&&navigator.onLine!==false;
  let bezig=false;
  async function stuur(){if(bezig||!kan())return;const a=lees();if(!a.length)return;bezig=true;
    try{const {error}=await Online.db.from('activiteit').insert(a);if(!error)zet([]);}catch(e){}finally{bezig=false;}}
  function log(soort,o={}){try{
    const r={soort,bedrijf_id:o.bedrijf||bedrijfNu(),schouw_id:o.schouw?String(o.schouw).slice(0,100):null,extra:{...(o.extra||{}),t:new Date().toISOString()}};
    if(!r.bedrijf_id||!/^[0-9a-f-]{36}$/i.test(r.bedrijf_id))r.bedrijf_id=null;
    zet(lees().concat([r]));stuur();}catch(e){}}
  window.addEventListener('online',stuur);
  setTimeout(stuur,3000);
  window.Activiteit={log,stuur};
})();
