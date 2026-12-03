/* Script van index.html (apart bestand vanwege de Content Security Policy). */
/* Veeg & Klik: foto maken, route vegen, editor uit shared/editor.js */
/* eenmalig: resten van de vroegere schouwmanieren (Origineel, Richt & Zet, Loop-spoor) van dit toestel halen */
try{if(!localStorage.getItem('sisu.opgeruimd.v119')){
  try{indexedDB.deleteDatabase('schouw');}catch(e){}
  ['demoMade','contrast','roomCustom','roomUse','stride','v2','sisu.loop.stap','sisu.sensors','sisu.lastVariant'].forEach(k=>localStorage.removeItem(k));
  localStorage.setItem('sisu.opgeruimd.v119','1');}}catch(e){}
function newPhoto(survey,galerij){
  Camera.take({galerij}).then(async r=>{
    const rol=SurveyUI.neemRol(); // verplichte foto (aansluitpunt, invoer pand, beginpunt)
    if(!r||!r.blob)return;
    const p=await Store.photos.put({surveyId:survey.id,blob:r.blob,ann:{orient:r.orient||'liggend'},bron:'veeg',status:'ok',sectie:Velden.onnet(SurveyUI.current()||survey)?'binnen':((SurveyUI.current()||survey).sectie||'buiten')});
    if(rol)await Gegevens.zetRol(p,rol,await Store.photos.bySurvey(survey.id,true));
    if(window.OneDrive)OneDrive.bewaarOrigineel(r.orig,{survey:SurveyUI.current()||survey,foto:p}); // volle grootte naar OneDrive (als gekoppeld)
    window.Activiteit&&Activiteit.log('foto',{schouw:survey.id});
    edit(survey,p.id);
  }).catch(()=>{SurveyUI.neemRol();SurveyUI.toast('Foto maken lukte niet');});
}
function edit(survey,id){
  Editor.openEditor(id,{
    onClose:async()=>SurveyUI.show(await Store.surveys.get(survey.id)||survey), // vers lezen: de foto kan verwijderd zijn
    onChange:()=>SurveyUI.recount(),
    onNext:()=>{Editor.close();newPhoto(survey,false);},
    onDoc:()=>{location.href='shared/storyline.html?survey='+encodeURIComponent(survey.id);}
  }).catch(e=>SurveyUI.toast('Kon de foto niet openen: '+(e.message||e)));
}
SurveyUI.init({
  variant:'veeg',naam:'Veeg & Klik',startTitel:'Zoofi',metersZelf:true,typeKiezen:true,fotoVakken:true,
  onScreen:w=>{const $=id=>document.getElementById(id),st=w==="start",b=$("hb");b.hidden=w!=="fotos";$("hhome").hidden=st;$("hlogo").hidden=!st;$("hset").hidden=!st;$("hband").hidden=false;$("hbar").classList.toggle("start",st);b.lastChild.textContent=w==="fotos"?"Schouw":"Schouwen";b.onclick=()=>SurveyUI.terug();},
  invoerUitleg:"Telt de app: IN-symbolen op geldige foto's.",
  acties:(s,n)=>[{label:`Foto ${n+1} maken`,pri:1,fn:s=>newPhoto(s,false)}], // alleen de camera, niet uit de galerij
  tellen:(s,ph)=>({invoeringen:ph.reduce((n,p)=>n+(((p.ann&&p.ann.syms)||[]).filter(x=>x.t==='dv').length),0)}),
  openFoto:(s,id)=>edit(s,id)
});
/* nieuwe schouwen of foto's van collega's binnen: werklijst verversen als je erop staat en niets aan het typen bent */
document.addEventListener('sisu-sync-nieuw',()=>{const adr=document.getElementById('adr');if(!SurveyUI.current()&&!(adr&&adr.value.trim())&&!document.querySelector('input:focus,textarea:focus'))SurveyUI.start();});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
