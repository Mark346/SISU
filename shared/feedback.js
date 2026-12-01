/* Zoofi – tijdelijke feedbackknop (rechtsonder, zwevend). Gebruikers sturen hiermee verbeterpunten.
   Opslag: tabel 'feedback' in Supabase (supabase/09-feedback.sql). De masterbeheerder leest, vinkt af of verwijdert
   in feedback.html (via Instellingen). Zonder verbinding wacht de feedback in 'sisu.feedback.wacht' en gaat later mee.
   Uitzetten: FEEDBACK_AAN hieronder op false zetten (of dit script van de pagina's halen). */
(function(){
  const FEEDBACK_AAN=true;
  if(!FEEDBACK_AAN||window.ZoofiFeedback)return;
  const ls={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}}};
  if(!ls.get('sisu.auth'))return; // alleen voor ingelogde gebruikers
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const wacht=()=>{try{return JSON.parse(ls.get('sisu.feedback.wacht')||'[]');}catch(e){return [];}};
  const zetWacht=a=>ls.set('sisu.feedback.wacht',a.length?JSON.stringify(a.slice(-50)):null);
  const online=()=>window.Online&&Online.beschikbaar;

  /* versturen (ook wat nog wachtte); geeft true als alles weg is */
  async function stuur(){
    const a=wacht();if(!a.length)return true;if(!online())return false;
    const rest=[];
    for(const f of a){const {error}=await Online.db.from('feedback').insert(f);if(error)rest.push(f);}
    zetWacht(rest);return !rest.length;}

  function context(){
    const sui=window.SurveyUI&&SurveyUI.current&&SurveyUI.current();
    const pad=location.pathname.split('/').pop()||'index.html';
    return {pagina:(pad+(location.search||'')+(sui&&sui.adres?' · '+sui.adres:'')).slice(0,300),
      versie:String((window.SISU_VERSIE&&(window.SISU_VERSIE.nummer||window.SISU_VERSIE))||'').slice(0,40),
      toestel:String(navigator.userAgent||'').slice(0,300),bedrijf_id:ls.get('sisu.bedrijf')||null};}

  function stijl(){const st=document.createElement('style');st.textContent=`
.zfb{position:fixed;right:0;bottom:calc(150px + env(safe-area-inset-bottom));z-index:50;width:30px;padding:12px 0;border:2px solid var(--line2,#999);border-right:0;
  border-radius:12px 0 0 12px;background:var(--card,#fff);color:var(--ink,#111);display:flex;flex-direction:column;align-items:center;gap:6px;
  box-shadow:-2px 3px 12px rgba(0,0,0,.18);cursor:pointer;font:inherit;font-size:.75rem;font-weight:800;letter-spacing:.04em}
.zfb span{writing-mode:vertical-rl;transform:rotate(180deg)}
.zfb:active{background:var(--well,#eee)}
.zfv{position:fixed;inset:0;z-index:95;background:rgba(10,12,16,.55);display:flex;align-items:flex-end;justify-content:center}
.zfv .zfp{background:var(--panel,var(--card,#fff));color:var(--ink,#111);width:min(560px,100%);border-radius:20px 20px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
@media(min-width:700px){.zfv{align-items:center}.zfv .zfp{border-radius:20px}}
.zfv h2{font-size:1.25rem;margin:0 0 4px}.zfv p{color:var(--mute,#555);margin:0 0 10px;font-size:.9375rem}
.zfv textarea{width:100%;min-height:140px;box-sizing:border-box;font:inherit;padding:12px;border-radius:14px;border:1.5px solid var(--line2,#bbb);background:var(--well,#fff);color:inherit}
.zfv .zfk{display:flex;gap:8px;margin-top:12px}.zfv .zfk .btn{flex:1}.zfv .zfm{min-height:20px;font-size:.875rem;margin:8px 0 0;color:var(--mute,#555)}`;document.head.appendChild(st);}

  function open(){
    const v=document.createElement('div');v.className='zfv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-labelledby','zfT');
    v.innerHTML=`<div class="zfp"><h2 id="zfT">Feedback</h2><p>Wat kan er beter aan de app? Schrijf het zo concreet mogelijk: wat deed je, wat ging er mis of wat zou je willen?</p>
      <textarea id="zfTekst" maxlength="4000" placeholder="Bijv. op het scherm Foto's binnen is de knop … te klein"></textarea>
      <div class="zfk"><button class="btn pri" id="zfStuur">Versturen</button><button class="btn" id="zfWeg">Annuleren</button></div><p class="zfm" id="zfM" role="status"></p></div>`;
    document.body.appendChild(v);const t=v.querySelector('#zfTekst');setTimeout(()=>t.focus(),50);
    const dicht=()=>v.remove();
    v.addEventListener('click',e=>{if(e.target===v)dicht();});
    v.querySelector('#zfWeg').onclick=dicht;
    v.querySelector('#zfStuur').onclick=async e=>{const tekst=t.value.trim();if(!tekst){v.querySelector('#zfM').textContent='Schrijf eerst je verbeterpunt.';return;}
      e.target.disabled=true;zetWacht([...wacht(),{tekst:tekst.slice(0,4000),...context()}]);
      const ok=await stuur().catch(()=>false);
      v.querySelector('#zfM').textContent=ok?'Bedankt! Je feedback is verstuurd.':'Bewaard: wordt verstuurd zodra er verbinding is.';
      setTimeout(dicht,1300);};
  }

  function knop(){
    if(document.querySelector('.zfb'))return;stijl();
    const b=document.createElement('button');b.className='zfb';b.type='button';b.setAttribute('aria-label','Feedback geven');b.title='Feedback geven';
    b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Feedback</span>';
    b.onclick=open;document.body.appendChild(b);}

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',knop);else knop();
  // wat nog wachtte meesturen zodra het kan
  setTimeout(()=>stuur().catch(()=>{}),4000);window.addEventListener('online',()=>stuur().catch(()=>{}));
  window.ZoofiFeedback={open,stuur};
})();
