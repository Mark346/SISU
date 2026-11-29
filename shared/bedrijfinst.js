/* Instellingen per bedrijf, online in Supabase (tabel bedrijf_instellingen, zie supabase/06-bedrijfsinstellingen.sql).
   Het gaat om: In- en output ('sisu.velden'), standaardwaarden ('sisu.standaard'), PAF-koppelingen ('sisu.paf')
   en de bekende PAF-items ('sisu.paf.items'). De app leest ze zoals altijd uit localStorage; dit bestand houdt
   die lokale kopie gelijk aan wat het bedrijf online heeft staan.
   - haal(): online -> lokaal (iedereen). Nog niets online en jij bent beheerder? Dan gaan jouw lokale instellingen online.
   - bewaar(): lokaal -> online (alleen bedrijfsbeheerder en masterbeheerder; de database controleert het ook).
     Lukt dat niet (geen verbinding), dan wordt het bij de volgende haal() opnieuw geprobeerd ('sisu.inst.wacht'). */
(function(){
  const SLEUTELS={velden:'sisu.velden',standaard:'sisu.standaard',paf:'sisu.paf',pafItems:'sisu.paf.items'};
  const lees=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
  const schrijf=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
  const actief=()=>lees('sisu.bedrijf');
  const isBeheerder=()=>{const r=lees('sisu.rol');return r==='beheerder'||r==='beheerder_bedrijf';};
  const db=()=>window.Online&&Online.beschikbaar?Online.db:null;
  function verzamel(){const o={};for(const [n,k] of Object.entries(SLEUTELS)){const v=lees(k);if(v!=null){try{o[n]=JSON.parse(v);}catch(e){}}}return o;}
  function toepassen(data){data=data&&typeof data==='object'?data:{};
    for(const [n,k] of Object.entries(SLEUTELS))schrijf(k,data[n]==null?null:JSON.stringify(data[n]));
    schrijf('sisu.inst.bedrijf',actief());}
  async function bewaar(){const b=actief(),d=db();if(!b||!d||!isBeheerder())return false;
    schrijf('sisu.inst.wacht',b);
    const {error}=await d.from('bedrijf_instellingen').upsert({bedrijf_id:b,data:verzamel()});
    if(error)throw new Error(Online.fout?Online.fout(error):error.message);
    if(lees('sisu.inst.wacht')===b)schrijf('sisu.inst.wacht',null);
    return true;}
  async function haal(){const b=actief(),d=db();if(!b||!d)return false;
    if(lees('sisu.inst.wacht')===b&&isBeheerder()){try{await bewaar();}catch(e){return false;}} // eerst eigen wijziging wegschrijven
    const {data,error}=await d.from('bedrijf_instellingen').select('data').eq('bedrijf_id',b).maybeSingle();
    if(error)return false;
    if(!data){ // nog niets online voor dit bedrijf
      if(isBeheerder()&&lees('sisu.inst.bedrijf')!==b&&Object.keys(verzamel()).length){try{await bewaar();schrijf('sisu.inst.bedrijf',b);}catch(e){}return true;}
      if(lees('sisu.inst.bedrijf')!==b||!isBeheerder())toepassen({});
      return true;}
    toepassen(data.data);return true;}
  let timer=null;
  /* na een wijziging op het instellingenscherm: even wachten (meerdere tikken) en dan opslaan; meldt het resultaat */
  function plan(melding){clearTimeout(timer);timer=setTimeout(async()=>{
    try{await bewaar();melding&&melding('Opgeslagen voor het hele bedrijf.');}
    catch(e){melding&&melding('Nog niet online opgeslagen (geen verbinding?). Wordt later opnieuw geprobeerd.',true);}},700);}
  window.BedrijfInst={haal,bewaar,plan,isBeheerder};
})();
