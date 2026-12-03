/* Gedeelde schermen voor een variant: startscherm (nieuw / doorgaan) en het schouwoverzicht
   (fotostrook met "Vervalt", tellers, naar document). Gebruikt door Veeg & Klik en Richt & Zet.
   SurveyUI.init({
     variant:'veeg', naam:'Veeg & Klik',
     acties:(survey,aantal)=>[{label,pri,fn}],   // knoppen bovenaan het overzicht
     tellen:(survey,fotos)=>({meters?,metersNote?,invoeringen}),  // tellers die de app zelf bepaalt
     metersZelf:true,                             // meters zelf invullen (anders telt de app)
     openFoto:(survey,photoId)=>{},              // tik op een foto in de strook
   })  Vereist store.js en editor.js (voor stripBind). */
(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtD=d=>d?new Date(d).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'}):'';
  const kl=c=>/^(#[0-9a-f]{3,8}|var\(--[a-z0-9-]+\))$/i.test(String(c))?c:''; // alleen een echte kleur in style=
  const nl1=v=>(Math.round(v*10)/10).toLocaleString('nl-NL',{minimumFractionDigits:1,maximumFractionDigits:1});
  const CSS=`
.sui h2{font-size:1.375rem;font-weight:800;margin:24px 0 10px}
.sui label{display:block;font-weight:700;margin:14px 0 6px}
.sui input.f{width:100%;min-height:54px;border-radius:14px;border:1px solid var(--line2);background:var(--well);padding:0 16px;font-size:1.0625rem}
.sui .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.sui .row .btn{flex:1}
.sui .big{width:100%;min-height:64px;font-size:1.1875rem}
/* startscherm (Glasvezel) */
.sui .shead{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin:8px 0 14px}
.sui .shead h2{margin:0;font-size:2.25rem;line-height:1;font-weight:800;letter-spacing:-.02em}
.sui .shead span{color:var(--mute);font-size:0.9375rem;white-space:nowrap}
.sui .ssync{display:inline-flex;align-items:center;gap:8px;max-width:100%;margin:-6px 0 14px;padding:6px 12px 6px 10px;border-radius:999px;border:1.5px solid var(--line2);background:var(--well);color:var(--mute);font:inherit;font-size:0.875rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.sui .ssync::before{content:'';flex:none;width:9px;height:9px;border-radius:50%;background:var(--mute)}
.sui .ssync.ok::before{background:var(--st-klaar,#2e8b57)}.sui .ssync.bezig::before{background:#2f6fde}.sui .ssync.uit::before{background:#c58a00}.sui .ssync.fout{color:var(--ink)}.sui .ssync.fout::before{background:#c0392b}
.sui .snew{width:100%;min-height:60px;font-size:1.1875rem}
.sui .snp{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:16px}
.sui .snp label{margin:0 0 8px}
.sui .snp .styp{display:block;font-weight:700;margin:0 0 8px}
.sui .snp .tseg{margin-bottom:16px}
.sui .snp .tseg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sui .snp .tseg button{min-height:60px;border-radius:16px;border:1px solid var(--line2);background:transparent;color:var(--ink);font-size:1.0625rem;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.sui .snp .tseg button small{font-size:0.8125rem;font-weight:600;color:var(--mute)}
.sui .snp .tseg button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}.sui .snp .tseg button.on small{color:var(--on-acc)}
.sui .snp .take{display:block;width:100%;margin-top:10px;text-align:left;font-weight:600;min-height:48px;border-radius:14px;padding:12px 16px;line-height:1.3}
.sui .snp .take span{color:var(--mute);font-weight:400;margin-right:4px}
.sui .surv{display:flex;flex-direction:column;gap:12px;margin-top:14px}
.sui .sv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px 8px;width:100%;padding:16px;border-radius:var(--r);background:var(--card);border:1px solid var(--line);color:var(--ink);text-align:left;cursor:pointer;font:inherit}
.sui .sv:active{background:var(--card2)}
.sui .sv b{display:block;font-size:1.25rem;font-weight:600;line-height:1.15}
.sui .sst{display:flex;align-items:center;gap:7px;color:var(--mute);font-size:0.9375rem;margin-top:4px}
.sui .dot{flex:none;display:inline-block;width:10px;height:10px;border-radius:5px}
.sui .sv .go{align-self:start;margin-top:3px;color:var(--mute)}
.sui .sdoc{display:block;color:var(--mute);font-size:0.9375rem;margin-top:4px}
.sui .sst .wrn{color:var(--warn);font-weight:700}
.sui .slink{display:flex;justify-content:center;align-items:center;min-height:44px;margin:18px auto 0;color:var(--mute);font-weight:600;font-size:0.9375rem;text-decoration:none}
.sui .sleeg{color:var(--mute);margin:14px 2px 0}
/* schouwoverzicht (Glasvezel) */
.sui .fhead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:24px 0 10px}.sui .fhead h2{margin:0}.sui .fhead span{color:var(--mute);font-size:0.875rem}
.sui .strip{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px}
.sui .th{position:relative;flex:none;width:104px;height:78px;border-radius:var(--r-thumb);overflow:hidden;border:0;background:var(--card);padding:0;cursor:pointer}
.sui .th img{width:100%;height:100%;object-fit:cover;display:block}
.sui .th.vv{outline:1px dashed var(--line2);outline-offset:-1px}.sui .th.vv img{filter:grayscale(1) brightness(.4)}
.sui .th span{position:absolute;left:6px;bottom:6px;height:22px;min-width:22px;border-radius:11px;background:var(--overlay);color:#fff;font-weight:800;font-size:0.8125rem;display:flex;align-items:center;justify-content:center;padding:0 7px;white-space:nowrap}
.sui .tel{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.sui .tel .r{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line);min-height:68px}.sui .tel .r:last-child{border-bottom:0}
.sui .tel .r .l{flex:1;font-weight:600}.sui .tel .r .l small{display:block;color:var(--mute);font-size:0.875rem;font-weight:400}
.sui .tel input{width:92px;min-height:46px;border-radius:14px;border:1px solid var(--line2);background:var(--well);text-align:right;padding:0 12px;font-size:1.125rem;font-weight:800}
.sui .tel .v{min-width:40px;text-align:center;font-size:1.375rem;font-weight:800;white-space:nowrap}
.sui .step{flex:none;width:44px;height:44px;border-radius:22px;border:1px solid var(--line2);background:var(--well);font-size:1.375rem;font-weight:800;cursor:pointer;padding:0}
.sui .step:active{background:var(--card2)}
.sui .sacts{display:flex;gap:8px;margin-top:14px}.sui .sacts .btn.pri{flex:1;min-height:60px;font-size:1.1875rem}
.sui .sacts .rnd{flex:none;width:60px;min-height:60px;padding:0;border-radius:30px;background:var(--card);border-color:var(--line)}
.sui .sfoot{display:flex;flex-direction:column;gap:8px;margin-top:22px}.sui .sfoot .btn{width:100%}
.sui button.slink{border:0;background:none;cursor:pointer;margin:0 auto}
.sui .sdel2{border-color:var(--red)}
.sui .sgev{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);text-align:center}
.sui .sdelx{min-height:44px;padding:0 16px;border:0;background:none;color:var(--danger-tekst);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.sdlg{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px}
.sdlgb{width:100%;max-width:400px;background:var(--card,#1b1e23);border:1px solid var(--line,#2E323A);border-radius:18px;padding:20px;color:var(--ink,#fff)}
.sdlgb h3{margin:0 0 8px;font-size:1.25rem}.sdlgb p{margin:0 0 18px;color:var(--mute,#9aa1ab)}
.sdlgk{display:flex;gap:10px}.sdlgk .btn{flex:1}.sdlgb .sdlgrood{background:var(--red,#dc2626);border-color:var(--red,#dc2626);color:#fff}
.stoast:not([hidden]){display:flex;align-items:center;gap:4px}.stoast .stk{white-space:nowrap;margin-left:8px;border:0;background:none;color:var(--toast-link);font:inherit;font-weight:800;text-decoration:underline;min-height:32px}
.sui .sfold{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:18px;border:0;border-radius:0;background:transparent;color:var(--ink);font-size:.8125rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;padding:0 2px;cursor:pointer;text-align:left}
.sui .sfold .dot{flex:none;width:10px;height:10px;border-radius:50%}
.sui .sfold small{margin-left:6px;font-size:.8125rem;font-weight:600;letter-spacing:0;text-transform:none;color:var(--mute)}
.sui .sfold .fc{flex:none;min-width:24px;height:22px;padding:0 7px;border-radius:11px;background:var(--card);border:1px solid var(--line);font-size:.75rem;font-weight:800;letter-spacing:0;display:inline-flex;align-items:center;justify-content:center}
.sui .sfold .fln{flex:1;min-width:12px;height:1px;background:var(--line)}
.sui .sfold svg{color:var(--mute)}
.sui .sfold svg{flex:none;transition:transform .15s}.sui .sfold[aria-expanded="true"] svg{transform:rotate(90deg)}
.sui .sfold+.surv{margin-top:4px}
.sui .sdone{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:14px}
.sui .sdone .sh b{display:block;font-size:1.125rem;font-weight:600;line-height:1.2}
.sui .sdone .sb{display:flex;gap:8px;margin-top:10px}.sui .sdone .sb .btn{flex:1;min-height:48px;padding:0 8px}
@media (prefers-reduced-motion:reduce){.sui .sfold svg{transition:none}}
.sui .shd{margin-top:2px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation;cursor:pointer}
.sui .sht{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.sui .sht b{flex:1;min-width:0;font-size:1.0625rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sui .sht span{flex:none;color:var(--mute);font-size:0.875rem}
.sui .sstep{display:flex;list-style:none;margin:8px 0 0;padding:0;gap:4px}
.sui .sstep li{flex:1 1 auto;display:flex;flex-direction:column;gap:5px;font-size:0.8125rem;color:var(--mute);line-height:1.15;min-width:0}
.sui .sstep li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sui .sstep li small{margin-top:-3px;font-size:0.75rem;font-weight:500;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sui .sstep li i{display:block;width:100%;height:4px;border-radius:2px;background:var(--track)}
.sui .sstep li.nu{color:var(--ink);font-weight:800}
.sui .snext{display:flex;align-items:center;gap:12px;margin-top:12px;background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:12px 12px 12px 16px}
.sui .snext.wrn{border-color:var(--warn)}
.sui .snext .t{flex:1;min-width:0}.sui .snext .t b{display:block;font-size:1.0625rem;font-weight:800;line-height:1.2}
.sui .snext.wrn .t b{color:var(--warn)}
.sui .snext .t small{display:block;color:var(--mute);font-size:0.875rem;margin-top:3px;line-height:1.3}
.sui .snext .btn{flex:none;min-height:48px;padding:0 16px;font-size:0.9375rem}
.sui .svt{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.sui .styb{flex:none;font-style:normal;font-size:0.75rem;font-weight:800;letter-spacing:.04em;padding:3px 8px;border-radius:6px;background:rgba(34,197,94,.16);color:var(--ok-tekst);margin-top:2px}
.sui .styb.on{background:rgba(139,92,246,.18);color:var(--binnen-tekst)}
.sui .spnoot{border:1px solid var(--line);border-left:3px solid var(--info);border-radius:var(--r);background:var(--card);padding:10px 14px}
.sui .spnoot small{display:block;color:var(--mute);font-size:0.8125rem;margin-bottom:3px}
.sui .spnoot p{margin:0;font-size:0.9375rem;line-height:1.4;white-space:pre-line}
.sstat{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.sui .stodo{margin-top:4px}
.sui .kapot{position:relative;background:var(--danger-vlak)!important}.sui .kapot img{opacity:0}.sui .kapot::after{content:'Beschadigd';position:absolute;inset:0;display:grid;place-items:center;font-size:0.6875rem;font-weight:700;color:var(--danger-tekst)}
.sui .ferr{margin:6px 2px 0;color:var(--danger-tekst);font-weight:700;font-size:0.9375rem}.sui .tseg+.ferr{margin:-8px 2px 14px}
.sui input.f.fout,.sui .tseg.fout button{border-color:var(--danger-tekst);border-width:2px}
.sui .opth{font-size:0.9375rem;color:var(--mute);margin:14px 0 6px}
.sui .uitr.opt{background:transparent;border:2px dashed var(--mute);color:var(--mute)}
.sui .spaf{width:100%;margin-top:0}
.sui .shand{margin-top:8px;border-top:1px solid var(--line);padding-top:4px}
.sui .shand>summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;font-weight:700;cursor:pointer;list-style:none}
.sui .shand>summary::-webkit-details-marker{display:none}
.sui .shand>summary::after{content:'›';font-size:1.375rem;line-height:1;color:var(--mute);transition:transform .15s}
.sui .shand[open]>summary::after{transform:rotate(90deg)}
.sui .shandb{display:flex;flex-direction:column;gap:inherit;padding-top:4px}
.sui .stip{margin-top:6px;font-size:0.875rem}
.sui .stip summary{display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--warn);font-weight:700;cursor:pointer;list-style:none}
.sui .stip summary::-webkit-details-marker{display:none}
.sui .stip summary::after{content:'›';font-size:1.125rem;line-height:1;transition:transform .15s}
.sui .stip[open] summary::after{transform:rotate(90deg)}
.sui .stip ol{margin:0 0 4px;padding-left:20px;color:var(--mute);line-height:1.45}
.sui .stip li{margin-bottom:6px}
@media (prefers-reduced-motion:reduce){.sui .stip summary::after{transition:none}}
.sui .kastk{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:14px;display:flex;flex-direction:column;gap:10px}
.sui .kastk.wrn{border-color:var(--warn)}
.sui .kastk .kh{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:1.0625rem}
.sui .kastk img{width:100%;max-height:200px;object-fit:cover;border-radius:var(--r-thumb,14px)}
.sui .kastk .row{margin:0}.sui .kastk .row .btn{flex:1}
.sui .kastk .gopt{margin:0}
.sui .gopt.gw{border-color:var(--warn)}
.sui .kveld{padding:0 12px 4px}
/* kastfoto en gegevens kast samen in één kader (geel zolang er iets ontbreekt) */
.sui .kgrp{margin-top:8px;border:1px solid var(--line);border-radius:16px;background:var(--card);overflow:hidden}
.sui .kgrp.wrn{border-color:var(--warn)}
.sui .kgrp .rolk{border:0;border-radius:0;background:transparent}
.sui .kgrp .gin{border-top:1px solid var(--line)}
.sui .kgrp .gopt{margin:0;border:0;border-radius:0;min-height:56px;background:transparent;padding:0 16px}
.sui .vink2{width:26px;height:26px;border-radius:50%;background:var(--ok);color:#0b1a10;font-style:normal;font-weight:800;display:grid;place-items:center}
.sui .wrn2{color:var(--warn);font-weight:700;font-size:0.875rem}
.sui .rolg{display:flex;flex-direction:column;gap:8px}
.sui .rolk{display:flex;align-items:center;gap:12px;width:100%;min-height:72px;padding:8px 12px 8px 8px;border-radius:16px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.sui .rolk.wrn{border-color:var(--warn)}
.sui .rolk .rt{flex:none;width:72px;height:54px;border-radius:10px;overflow:hidden;background:var(--well);display:grid;place-items:center}
.sui .rolk .rt img{width:100%;height:100%;object-fit:cover;display:block}
.sui .rolk .rn{flex:1;min-width:0}.sui .rolk .rn b{display:block;font-size:1rem}
html .sui .skaart .plt b{font-size:1rem}html .sui .skaart .plv{min-height:72px;padding:8px 12px}.sui .rolk .rn small{display:block;color:var(--mute);font-size:0.875rem;margin-top:2px}
.sui .rolk>svg{flex:none;color:var(--mute)}
.sui .uitr{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--warn);color:#1a1400;font-style:normal;font-weight:900;font-size:1.25rem}
.sui .kleeg{display:flex;align-items:center;gap:12px;min-height:72px;padding:10px 12px;border-radius:12px;background:var(--well);color:var(--mute);font-weight:600}
.sui #bVeld .fr,.sui #kVeld .fr{margin-bottom:8px}
.sui .sect{display:flex;align-items:center;gap:10px;margin-top:16px}.sui .sect>span{color:var(--mute);font-size:0.9375rem;white-space:nowrap}
.sui .sect .seg{flex:1;display:flex;background:var(--card);border:1px solid var(--line);border-radius:var(--r-pill);padding:3px}
.sui .sect button{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border:0;border-radius:var(--r-pill);background:transparent;color:var(--ink);font-weight:600;font-size:0.9375rem;cursor:pointer}
.sui .sect button.on{background:var(--acc);color:var(--on-acc);font-weight:800}
.sconf{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.sconfb{width:100%;max-width:560px;max-height:85vh;overflow-y:auto;background:var(--card);border:1px solid var(--line);border-radius:var(--r) var(--r) 0 0;padding:18px calc(16px + env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));display:flex;flex-direction:column;gap:10px}
.sconfb h3{margin:0;font-size:1.3125rem}.sconfb p{margin:0;color:var(--mute)}
.sconfb li small{color:var(--mute)}
.sconfb ul{margin:0 0 6px;padding-left:20px;color:var(--warn);font-size:1rem;line-height:1.5}
.sconfb .btn{width:100%}
.sconfb .sstk{justify-content:flex-start;gap:12px}.sconfb .sstk .dot{flex:none;width:12px;height:12px;border-radius:50%;display:block}
.sconfb .sdanger{border-color:var(--warn);color:var(--warn)}.sconfb .sdanger.sure{background:var(--warn);color:var(--on-acc)}
.stoast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;background:var(--ink);color:var(--bg);font-weight:700;padding:12px 18px;border-radius:14px;max-width:92vw;box-shadow:0 8px 24px #000a}`;
  let wachtRol=null;const neemRol=()=>{const r=wachtRol;wachtRol=null;return r;}; // verplichte foto die met de camera gemaakt wordt
  const uf=p=>urls[p.id]||(urls[p.id]=URL.createObjectURL(p.blob)); // foto-adres, zo nodig alsnog maken
  let cfg=null,survey=null,urls={},main=null,showDone=false,showArch=false,showUit=true,showAfr=true,newOpen=false,view=null; // view: null = schouw, 'buiten'/'binnen' = fotoscherm
  /* "vandaag", "gisteren", "24 nov" of "24 nov 2025" */
  function relD(d){if(!d)return'';const t=new Date(d),n=new Date();if(isNaN(t))return'';
    const dag=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),v=Math.round((dag(n)-dag(t))/864e5);
    if(v===0)return'vandaag';if(v===1)return'gisteren';
    return t.toLocaleDateString('nl-NL',t.getFullYear()===n.getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'});}
  const ICO={
    plus:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
    pijl:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    camera:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg>',
    galerij:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg>'
  };
  function css(){if($('suicss'))return;const s=document.createElement('style');s.id='suicss';s.textContent=CSS;document.head.appendChild(s);}
  let tT=null;
  function toast(t,o={}){let e=$('stoast');if(!e){e=document.createElement('div');e.id='stoast';e.className='stoast';e.setAttribute('role','status');document.body.appendChild(e);}
    e.textContent=t;if(o.knop){const k=document.createElement('button');k.className='stk';k.textContent=o.knop;k.onclick=()=>{clearTimeout(tT);e.hidden=true;o.actie&&o.actie();};e.appendChild(k);}
    e.hidden=false;clearTimeout(tT);tT=setTimeout(()=>e.hidden=true,o.duur||2600);}
  function binnenAan(){const c=Velden.cfg().binnen_fotos;return c.in!=='nee'||c.uit!=='nee';}
  function title(t){const h=$('ttl');if(h)h.textContent=t;}

  async function init(c){
    cfg=c;css();main=$('main');main.classList.add('sui');
    try{await start();}catch(e){main.innerHTML=`<p class="note">Kon de opslag niet openen: ${esc(e.message||e)}</p>`;}
  }
  async function start(){
    view=null;verversRol();
    const want=new URLSearchParams(location.search).get('survey');
    if(want){const s=await Store.surveys.get(want);if(s){const zf=new URLSearchParams(location.search).get('fotos')||(history.state&&history.state.zf);
      if(cfg.fotoVakken&&(zf==='buiten'||zf==='binnen'))view=zf;
      if(cfg.fotoVakken&&!(history.state&&history.state.s)){const u='?survey='+encodeURIComponent(s.id);history.replaceState(null,'',location.pathname);
        history.pushState({s:1},'',u);if(view)history.pushState({s:1,zf:view,via:1},'',u);}
      return show(s);}}
    const all=await Store.surveys.list(),st=x=>Velden.statusOf(x);
    for(const x of all)if(Velden.adresNaam(x))await Store.surveys.put(x); // naam = adres en plaats van de klant
    const arch=all.filter(x=>Velden.gearchiveerd(x)),rest=all.filter(x=>!Velden.gearchiveerd(x));
    const open=rest.filter(x=>st(x)!=='klaar'),done=rest.filter(x=>st(x)==='klaar'),lastOpen=open[0];
    title(cfg.startTitel||cfg.naam);survey=null;if(cfg.onScreen)cfg.onScreen('start');
    const fotos={};for(const x of all)fotos[x.id]=await Store.photos.bySurvey(x.id,true);
    const nOpen=newOpen||!all.length; // lege lijst: formulier open, maar niet blijvend
    // statusregel: gekleurd bolletje + "Uitwerking · vandaag" (+ "gemaakt in …" als het uit een andere variant komt);
    // klaar met open velden: "Klaar · 3 open" in waarschuwingskleur
    const sst=x=>{const m=Velden.statusMeta(st(x)),vo=Velden.voortgang(x,fotos[x.id],'uit'),onv=m.id==='klaar'&&x.onvolledig&&vo.mist.length;
      return `<span class="sst"><i class="dot" style="background:${kl(m.kleur)}"></i><span>${onv?`<span class="wrn">Klaar · ${vo.mist.length} open</span>`:esc(m.naam)} · ${esc(relD(x.datum))}${x.variant&&x.variant!==cfg.variant?' · gemaakt in '+esc(NAMEN[x.variant]||x.variant):''}</span></span>`;};
    const typB=x=>{const v=cfg.typeKiezen&&x.velden&&x.velden.type_aansluiting;return v==='OFFNET'||v==='ONNET'?`<em class="styb ${v==='ONNET'?'on':''}">${v}</em>`:'';};
    const docr=x=>{const v=Velden.voortgang(x,fotos[x.id],'uit');return `<span class="sdoc">Gegevens ${v.klaar}/${v.totaal}</span>`;};
    // groepskop: bolletje, naam (+ toevoeging), aantal, lijn, pijl
    const fold=(id,open,naam,bij,lijst,kleur)=>`<button class="sfold" id="${id}" aria-expanded="${open}" aria-label="${esc(naam)}${bij?' ('+esc(bij)+')':''}, ${lijst.length} ${lijst.length===1?'schouw':'schouwen'}"><i class="dot" style="background:${kl(kleur)}"></i><span>${esc(naam)}${bij?`<small>${esc(bij)}</small>`:''}</span><span class="fc">${lijst.length}</span><span class="fln"></span>${ICO.pijl}</button>`;
    const kaart=(x,knoppen)=>`<div class="sdone"><div class="sh"><b>${esc(x.adres||'zonder adres')}</b>${sst(x)}</div>${knoppen}</div>`;
    const pafMenu=!!(window.Paf&&cfg.typeKiezen);
    main.innerHTML=`
     <div class="shead"><h2>Schouwen</h2>${open.length?`<span>${open.length} bezig</span>`:''}</div><button class="ssync" id="ssync" type="button" hidden></button>
     <button class="btn pri snew" id="new" aria-expanded="${nOpen}" aria-controls="snp"${nOpen?' hidden':''}>${ICO.plus}Nieuwe schouw</button>
     <div class="snp" id="snp"${nOpen?'':' hidden'}>
       ${window.Opnamebon?`<span class="styp" id="sogL">Opdrachtgever</span><div class="tseg sog" role="group" aria-labelledby="sogL">${Object.keys(Opnamebon.OG).map(k=>`<button data-og="${k}" aria-pressed="false">${k}</button>`).join('')}</div><p class="ferr" id="ogErr" hidden></p>`:''}
       ${pafMenu?`<button class="btn pri spaf" id="gopaf">Start met een PAF (pdf)</button><p class="note">De gegevens uit de PAF worden ingevuld; wat ontbreekt vul je daarna aan.</p><details class="stip"><summary>Doe je dit op je iPhone? Hier een tip</summary><ol>
         <li>Maak op de iPhone in de app Opdrachten een nieuwe opdracht (bijvoorbeeld "PAF naar Zoofi") en zet aan dat hij in het deelmenu staat, alleen voor pdf's.</li>
         <li>Voeg de actie Bewaar bestand toe, naar een vaste map in iCloud Drive, bijvoorbeeld "Zoofi PAF", en laat hem bestaande bestanden vervangen.</li>
         <li>Gebruik: tik in Outlook op de bijlage, kies Deel, kies PAF naar Zoofi. Open daarna Zoofi en tik Start met een PAF. De bestandskiezer toont de laatst bewaarde pdf meestal bovenaan bij Recent.</li></ol></details>
       <details class="shand"><summary>Handmatig invullen</summary><div class="shandb">`:''}
       ${cfg.typeKiezen?`<span class="styp" id="stypL">Type aansluiting</span><div class="tseg" role="group" aria-labelledby="stypL"><button data-typ="OFFNET" aria-pressed="false">OFFNET<small>buiten en binnen</small></button><button data-typ="ONNET" aria-pressed="false">ONNET<small>alleen binnen</small></button></div><p class="ferr" id="typErr" hidden></p>`:''}
       <label for="adr">Adres van de nieuwe schouw</label>
       <input class="f" id="adr" autocomplete="street-address" placeholder="Straat en huisnummer, plaats">
       <p class="ferr" id="adrErr" hidden></p>
       ${!pafMenu&&lastOpen&&lastOpen.adres?`<button class="btn take" id="take"><span>Adres overnemen:</span>${esc(lastOpen.adres)}</button>`:''}
       <div class="row">${all.length?'<button class="btn" id="cancel">Annuleren</button>':''}<button class="btn pri" id="go" style="flex:1.4">Start schouw</button></div>
       ${pafMenu?'</div></details>':''}
     </div>
     ${open.length?[['foldU','uitwerking',showUit],['foldF','afronding',showAfr]].map(([fid,sid,toon])=>{const L=open.filter(x=>st(x)===sid),m=Velden.statusMeta(sid);if(!L.length)return'';
         return fold(fid,toon,m.kort||m.naam,m.bij,L,m.kleur)+(toon?`<div class="surv">${L.map(x=>`<button class="sv" data-id="${esc(x.id)}"><span><span class="svt"><b>${esc(x.adres||'zonder adres')}</b>${typB(x)}</span>${sst(x)}${docr(x)}</span><span class="go">${ICO.pijl}</span></button>`).join('')}</div>`:'');}).join('')
       :(all.length?'<p class="sleeg">Niets bezig. Tik op Nieuwe schouw om te beginnen.</p>':'')}
     ${done.length?fold('fold',showDone,'Klaar','',done,'var(--st-klaar)')+(showDone?`<div class="surv">${done.map(x=>kaart(x,`
         <div class="sb"><a class="btn pri" href="shared/document.html?survey=${encodeURIComponent(x.id)}">Document</a><button class="btn" data-share="${esc(x.id)}">Delen (PDF)</button></div>
         <div class="sb"><button class="btn" data-open="${esc(x.id)}">Openen</button><button class="btn" data-arch="${esc(x.id)}">Archiveren</button></div>`)).join('')}</div>`:''):''}
     ${arch.length?fold('foldA',showArch,'Gearchiveerd','',arch,'var(--st-archief)')+(showArch?`<div class="surv">${arch.map(x=>kaart(x,`
         <div class="sb"><a class="btn" href="shared/document.html?survey=${encodeURIComponent(x.id)}">Document</a><button class="btn" data-share="${esc(x.id)}">Delen (PDF)</button></div>
         <div class="sb"><button class="btn" data-unarch="${esc(x.id)}">Terugzetten</button></div>`)).join('')}</div>`:''):''}
     ${cfg.startExtra||''}`;
    if(window.Sync&&Sync.teken)Sync.teken();
    main.querySelectorAll('.sv,[data-open]').forEach(b=>b.onclick=async()=>{const x=await Store.surveys.get(b.dataset.id||b.dataset.open);
      if(b.classList.contains('sv')&&x&&Velden.statusOf(x)==='afronding'&&cfg.fotoVakken){location.href='shared/storyline.html?survey='+encodeURIComponent(x.id);return;} // in afronding: direct naar de afronding
      openSchouw(x);});
    main.querySelectorAll('[data-arch]').forEach(b=>b.onclick=async()=>{const x=await Store.surveys.get(b.dataset.arch);x.gearchiveerd=true;x.status=Velden.statusOf(x);await Store.surveys.put(x);toast('Gearchiveerd');start();});
    main.querySelectorAll('[data-unarch]').forEach(b=>b.onclick=async()=>{const x=await Store.surveys.get(b.dataset.unarch);x.gearchiveerd=false;x.status=Velden.statusOf(x);await Store.surveys.put(x);toast(x.status==='klaar'?'Terug bij Klaar':'Teruggezet');start();});
    main.querySelectorAll('[data-share]').forEach(b=>{if(window.PdfDoc)PdfDoc.bindShare(b,b.dataset.share,toast);else b.hidden=true;});
    if($('foldU'))$('foldU').onclick=()=>{showUit=!showUit;start();};
    if($('foldF'))$('foldF').onclick=()=>{showAfr=!showAfr;start();};
    if($('fold'))$('fold').onclick=()=>{showDone=!showDone;start();};
    if($('foldA'))$('foldA').onclick=()=>{showArch=!showArch;start();};
    // Nieuwe schouw: de knop klapt het adresblok open (geen los blad onderin: op de iPhone schuift het toetsenbord daar overheen)
    $('new').onclick=()=>{newOpen=true;$('new').hidden=true;$('new').setAttribute('aria-expanded','true');$('snp').hidden=false;($('gopaf')||main.querySelector('[data-typ]')||$('adr')).focus();};
    if($('cancel'))$('cancel').onclick=()=>{newOpen=false;$('adr').value='';$('snp').hidden=true;$('new').hidden=false;$('new').setAttribute('aria-expanded','false');$('new').focus();};
    $('adr').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('go').click();}};
    if($('take'))$('take').onclick=()=>{$('adr').value=lastOpen.adres;};
    /* formulierfout onder het veld; blijft staan tot hij is opgelost */
    const fout=(el,id,t)=>{const p=$(id);if(!p)return;p.textContent=t;p.hidden=!t;if(!el)return;
      if(t){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',id);el.classList.add('fout');}else{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');el.classList.remove('fout');}};
    const tg=main.querySelector('.tseg');
    $('adr').addEventListener('input',()=>{if($('adr').value.trim())fout($('adr'),'adrErr','');});
    let og=null;const sg=main.querySelector('.sog');
    main.querySelectorAll('[data-og]').forEach(b=>b.onclick=()=>{og=b.dataset.og;fout(sg,'ogErr','');main.querySelectorAll('[data-og]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});});
    const ogMist=()=>{const m=!!sg&&!og;fout(sg,'ogErr',m?'Kies de opdrachtgever.':'');if(m)main.querySelector('[data-og]').focus();return m;};
    let typ=null;main.querySelectorAll('[data-typ]').forEach(b=>b.onclick=()=>{typ=b.dataset.typ;fout(tg,'typErr','');main.querySelectorAll('[data-typ]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});});
    $('go').onclick=async()=>{const a=$('adr').value.trim();
      const geenTyp=cfg.typeKiezen&&!typ;
      fout(tg,'typErr',geenTyp?'Kies OFFNET of ONNET.':'');fout($('adr'),'adrErr',a?'':'Vul het adres in.');
      if(ogMist())return;if(geenTyp){main.querySelector('[data-typ]').focus();return;}if(!a){$('adr').focus();return;}
      newOpen=false;
      const x=await Store.surveys.put({adres:a,variant:cfg.variant,status:'uitwerking',...(og?{opdrachtgever:og}:{}),...(typ?{velden:{type_aansluiting:typ},sectie:typ==='ONNET'?'binnen':'buiten'}:{})});window.Activiteit&&Activiteit.log('schouw_nieuw',{schouw:x.id,extra:{og:og||''}});await openSchouw(x);
      // eerst wat je vooraf moet weten (alleen als daar iets verplicht is)
      const i=Velden.voortgang(x,[],'in');if(i.mist.length)Gegevens.open(x,{filter:'todo',moment:'vooraf',onClose:()=>show(x)});};
    // nieuwe schouw vanuit een PAF: adres, klant, type aansluiting enz. komen uit de pdf
    if($('gopaf'))$('gopaf').onclick=()=>ogMist()?Promise.resolve():(window.OneDrive&&OneDrive.aan('paf')?OneDrive.kiesPaf():Paf.kies()).then(async f=>{if(!f)return;toast('PAF lezen…');let r;
      try{r=await Paf.lees(f);}catch(e){toast('Deze pdf kon niet gelezen worden');return;}
      const x={variant:cfg.variant,status:'uitwerking',velden:{},...(og?{opdrachtgever:og}:{})};const res=Paf.toepassen(x,r.items,{bestand:f.name});
      if(!x.velden.type_aansluiting&&typ)x.velden.type_aansluiting=typ;
      const a=$('adr').value.trim();if(a&&!x.adres)x.adres=a;if(!x.adres)x.adres=''; // geen adres in de PAF: leeg laten (niet de bestandsnaam), het klantadres blijft open
      x.sectie=Velden.onnet(x)?'binnen':'buiten';newOpen=false;
      const y=await Store.surveys.put(x);window.Activiteit&&Activiteit.log('schouw_nieuw',{schouw:y.id,extra:{og:og||'',paf:true}});await openSchouw(y);toast(`${res.gevuld.length} gegevens uit de PAF ingevuld`);
      const i=Velden.voortgang(y,[],'in');if(i.mist.length)Gegevens.open(y,{filter:'todo',moment:'vooraf',onClose:()=>show(y)});}).catch(()=>{});
  }

  /* oude status omzetten (alleen samen met een andere wijziging opslaan) */
  function norm(s){let ch=false;if(s.status==='archief'&&s.gearchiveerd==null){s.gearchiveerd=true;ch=true;}
    const n=Velden.statusOf(s);if(s.status!==n){s.status=n;ch=true;}return ch;}
  /* bij de eerste foto: datum onthouden (datum van de schouw); aantal foto's bijhouden */
  function naFoto(s,n){let ch=false;
    if(n>0&&!s.eersteFoto){s.eersteFoto=new Date().toISOString();ch=true;}
    if(n!==s.nFoto){s.nFoto=n;ch=true;}
    if(ch)norm(s);return ch;}

  /* blad "Status wijzigen" (tik op de statusbalk): naar elke andere status, vooruit of terug */
  function statusBlad(s,klaar){
    if(document.querySelector('.sconf'))return;
    const cur=Velden.statusOf(s),ander=Velden.STATUS.filter(x=>x.id!==cur);
    const d=document.createElement('div');d.className='sconf';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','scT');
    d.innerHTML=`<div class="sconfb"><h3 id="scT">Status wijzigen</h3>
      <p>Nu: <b>${esc(Velden.statusMeta(cur).naam)}</b>. Kies de nieuwe status.</p>
      ${ander.map(x=>`<button class="btn sstk" data-to="${esc(x.id)}"><i class="dot" style="background:${kl(x.kleur)}"></i>${esc(x.naam)}</button>`).join('')}
      <button class="btn" data-x>Annuleren</button></div>`;
    document.body.appendChild(d);d.querySelector('[data-to]').focus();
    const weg=()=>d.remove();
    d.querySelector('[data-x]').onclick=weg;d.addEventListener('click',e=>{if(e.target===d)weg();});
    d.querySelectorAll('[data-to]').forEach(b=>{b.onclick=async()=>{const to=b.dataset.to;
      const ph=await Store.photos.bySurvey(s.id);norm(s);s.status=to;s.nFoto=ph.length;delete s.onvolledig;
      if(to==='klaar'){if(!s.klaarOp)s.klaarOp=new Date().toISOString();}else delete s.klaarOp;
      if(to==='klaar'||to==='afronding')window.Activiteit&&Activiteit.log(to==='klaar'?'klaar':'naar_afronding',{schouw:s.id,extra:{hand:true}});
      await Store.surveys.put(s);weg();toast('Status: '+Velden.statusMeta(to).naam);klaar();};});
  }
  /* lang drukken (ca. 0,6 s) */
  function langDruk(el,fn){let t=null,x0=0,y0=0,klaar=0;const stop=()=>{clearTimeout(t);t=null;};
    const vuur=()=>{stop();if(Date.now()-klaar<1000)return;klaar=Date.now();if(navigator.vibrate)try{navigator.vibrate(15);}catch(_){}fn();};
    el.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;stop();t=setTimeout(vuur,600);});
    el.addEventListener('pointermove',e=>{if(t&&Math.hypot(e.clientX-x0,e.clientY-y0)>10)stop();});
    ['pointerup','pointercancel','pointerleave'].forEach(k=>el.addEventListener(k,stop));
    // Android/Chrome: lang drukken geeft een contextmenu-event (en breekt de pointer af)
    el.addEventListener('contextmenu',e=>{e.preventDefault();vuur();});
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});}

  /* ---------- status en "volgende stap" van één schouw ---------- */
  /* "PAF overige informatie" altijd zichtbaar boven de vakken */
  function pafNoot(s){const it=s.paf&&(s.paf.info||[]).find(x=>/overige informatie/i.test(x.label||'')&&String(x.waarde||'').trim());
    return it?`<div class="spnoot"><small>PAF overige informatie</small><p>${esc(it.waarde)}</p></div>`:'';}
  async function statusBlock(el,s,na){
    let ch=Velden.migreer(s);if(window.KaartTrace&&KaartTrace.migreer(s))ch=true;if(await Velden.herstelBlobs(s,await Store.photos.bySurvey(s.id,true)))ch=true;
    let ph=await Store.photos.bySurvey(s.id,true);
    /* kastfoto die alleen als bijlage bestond: ook als foto binnen bewaren (telt mee, legenda erop mogelijk) */
    const kb=(s.bijlagen||{}).afw_foto,kbron=(s.bijlageBron||{}).afw_foto;
    if(cfg.fotoVakken&&kb&&!(kbron&&ph.some(p=>p.id===kbron))){const p=await Store.photos.put({surveyId:s.id,blob:await Velden.kopie(kb),ann:{orient:'liggend'},bron:'veeg',status:'ok',sectie:'binnen'});
      s.bijlageBron={...(s.bijlageBron||{}),afw_foto:p.id};ch=true;ph=await Store.photos.bySurvey(s.id,true);}
    const ok=ph.filter(p=>p.status!=='vervallen');
    if(naFoto(s,ok.length))ch=true;
    if(ch){norm(s);await Velden.bewaar(s);}
    const cur=Velden.statusOf(s),idx=Velden.STATUS.findIndex(x=>x.id===cur);
    const reopen=()=>{if(na)na();else show(s);};
    // fase Uitwerking en Afronding: nog te doen, informatie en foto's apart
    let kaart='';
    if(cur==='klaar'){const vo=Velden.voortgang(s,ph,'uit');
      if(vo.mist.length)kaart=`<div class="snext wrn"><div class="t"><b>Klaar · ${vo.mist.length} open</b><small>Gegevens ${vo.klaar} van ${vo.totaal} compleet</small></div><a class="btn" href="shared/storyline.html?survey=${encodeURIComponent(s.id)}">Aanvullen</a></div>`;}
    const obVak=cfg.fotoVakken&&window.Opnamebon&&!Velden.onnet(s)?`<button class="tdr tdfo${Opnamebon.og(s)?'':' wrn'}" data-ob="1" aria-label="Opnamebon: ${esc(Opnamebon.samenvatting(s))}"><span class="tdk"><span class="tdi">${Gegevens.sig(!!Opnamebon.og(s)&&(s.opname||[]).length>0)}</span><span class="tdt"><b>Opnamebon</b><small>${esc(Opnamebon.samenvatting(s))}</small></span><span class="tdp">${ICO.pijl}</span></span></button>`:'';
    if(cfg.fotoVakken)kaart+=`<div class="stodo">${Gegevens.vakkenHtml(s,ph,cur==='afronding'?'uit':undefined,{na:obVak})}</div>`;
    else if(cur!=='klaar'){kaart=`<div class="stodo">${Gegevens.todoHtml(s,ph,cur==='afronding'?'uit':undefined)}</div>`;}
    if(cur!=='klaar'&&!cfg.fotoVakken){
      if(cur==='afronding'){const vo=Velden.voortgang(s,ph,'uit');kaart+=`<div class="snext"><div class="t"><b>Gegevens ${vo.klaar} van ${vo.totaal} compleet</b></div><a class="btn pri" href="shared/storyline.html?survey=${encodeURIComponent(s.id)}">Naar afronding</a></div>`;}}
    el.innerHTML=`<div class="sstat"><div class="shd" id="sbH" tabindex="0" role="group" aria-label="Status ${esc(Velden.statusMeta(cur).naam)}, stap ${idx+1} van ${Velden.STATUS.length}. Tik om de status te wijzigen.">
      <div class="sht"><b>${esc(s.adres||'Schouw')}</b><span>stap ${idx+1} van ${Velden.STATUS.length}</span></div>
      <ol class="sstep" aria-hidden="true">${Velden.STATUS.map((x,i)=>`<li class="${i===idx?'nu':''}"><i style="${i<=idx&&kl(x.kleur)?'background:'+kl(x.kleur):''}"></i><span>${esc(x.kort||x.naam)}</span>${x.bij?`<small>${esc(x.bij)}</small>`:''}</li>`).join('')}</ol></div>${pafNoot(s)}${kaart}</div>`;
    if(!el.isConnected)return;{const h=el.querySelector('#sbH');langDruk(h,()=>statusBlad(s,reopen));h.addEventListener('click',()=>statusBlad(s,reopen));}
    if(window.KaartTrace)KaartTrace.bind(el,s,reopen);
    if(cfg.fotoVakken)tegels(el,ph);
    const td=el.querySelector('.stodo');if(td&&cfg.fotoVakken)Gegevens.vakkenBind(td,s,reopen,{kant:cur==='afronding'?'uit':undefined,naar:naarFotos});
    const obB=el.querySelector('[data-ob]');if(obB)obB.onclick=()=>Opnamebon.open(s,{onClose:reopen});
    else if(td)Gegevens.todoBind(td,s,reopen,{kant:cur==='afronding'?'uit':undefined,camera:()=>{const a=(cfg.acties(s,0)||[]).find(x=>x.pri);if(a)a.fn(s);else document.querySelector('.sacts .btn.pri')?.click();}});
  }
  /* Vanuit een schouw kan niemand meer verwijderen: iedereen archiveert (met 'Ongedaan maken').
     Definitief verwijderen kan alleen een bedrijfsbeheerder of de masterbeheerder, in het opruimscherm (opruimen.html).
     De database weigert 'verwijderd' van een medewerker ook (supabase/05-archiveren.sql). */
  let rolVers=false;
  function verversRol(){if(rolVers||!window.Online||!Online.beschikbaar||!Online.profiel)return;rolVers=true;Online.profiel().catch(()=>{});} // houdt 'sisu.rol' bij (o.a. voor Instellingen)
  async function archiveerSchouw(id,na){const s=await Store.surveys.get(id);if(!s)return;
    s.gearchiveerd=true;s.status=Velden.statusOf(s);await Store.surveys.put(s);if(na)na();
    toast('Schouw gearchiveerd',{knop:'Ongedaan maken',duur:10000,actie:async()=>{const x=await Store.surveys.get(id);if(!x)return;x.gearchiveerd=false;x.status=Velden.statusOf(x);await Store.surveys.put(x);toast('Teruggezet');if(!survey)start();}});}
  function bindDel(btn,s,voor){if(!btn)return;btn.textContent='Schouw archiveren';
    btn.onclick=()=>archiveerSchouw(s.id,()=>{if(voor)voor();survey=null;history.replaceState(null,'',location.pathname);start();});}
  async function recount(){
    if(!survey)return;const ph=await Store.photos.bySurvey(survey.id),t=cfg.tellen(survey,ph)||{};
    const T={meters:0,invoeringen:0,boringen:0,...survey.tellers,...t};let ch=false;
    if(JSON.stringify(T)!==JSON.stringify(survey.tellers)){survey.tellers=T;ch=true;}
    if(naFoto(survey,ph.filter(p=>p.status!=='vervallen').length))ch=true;
    if(ch)await Store.surveys.put(survey);
    {const b=$('stblk');if(b&&b.firstChild)statusBlock(b,survey);} // nog te doen bijwerken
    const i=$('ti');if(i)i.textContent=T.invoeringen||0;const m=$('tmv');if(m)m.textContent=nl1(T.meters||0)+' m';
    return T;
  }
  async function show(s){
    { // eerder als adres gebruikte bestandsnaam van een PAF weghalen; adres van de schouw volgt het klantadres als dat er (later) is
      if(Velden.adresNaam(s))await Store.surveys.put(s);}
    survey=s;{const cur=history.state||{},hou={};['geg','ed','pg'].forEach(k=>{if(cur[k])hou[k]=cur[k];});
      const st=view?{zf:view,via:!!cur.via}:{};if(cfg.fotoVakken)st.s=1;
      history.replaceState(Object.keys(st).length||Object.keys(hou).length?{...st,...hou}:null,'','?survey='+encodeURIComponent(s.id));}
    title(s.adres||cfg.naam);
    if(s.variant!==cfg.variant){s.variant=cfg.variant;await Store.surveys.put(s);} // oude schouw uit een vroegere variant
    if(view==='buiten'&&Velden.onnet(s))view=null;
    title(view?(view==='buiten'?"Foto's buiten":"Foto's binnen"):(s.adres||cfg.naam));if(cfg.onScreen)cfg.onScreen(view?'fotos':'survey');
    const ph=await Store.photos.bySurvey(s.id,true),ok=ph.filter(p=>p.status!=='vervallen');
    // oude adressen pas later vrijgeven: een render die nog loopt mag ze nog gebruiken (anders een kapotte tegel)
    {const oud=urls;setTimeout(()=>Object.values(oud).forEach(u=>URL.revokeObjectURL(u)),4000);}urls={};ph.forEach(p=>urls[p.id]=URL.createObjectURL(p.blob));
    let wijz=Velden.migreer(s);const naarBinnen=Velden.onnetFix(s,ph);if(naarBinnen.length||(Velden.onnet(s)&&s.sectie==='binnen'))wijz=true;
    for(const p of naarBinnen)await Store.photos.put(p);
    if(wijz)await Store.surveys.put(s);
    const on=Velden.onnet(s);
    if(cfg.fotoVakken&&view){await fotoScherm(s,view,ph);return;}
    const T=await recount(),acts=cfg.acties(s,ok.length);
    const seg=binnenAan()&&!on?`<div class="sect" role="group" aria-label="Foto's voor"><span>Foto's voor</span><div class="seg">${['buiten','binnen'].map(x=>`<button data-sect="${x}" class="${(s.sectie||'buiten')===x?'on':''}" aria-pressed="${(s.sectie||'buiten')===x}"><i class="dot" style="background:var(--sec-${x})"></i>${x==='buiten'?'Buiten':'Binnen'}</button>`).join('')}</div></div>`:'';
    if(cfg.fotoVakken){ // schouwscherm met vakken: foto's maken zit in Foto's buiten / Foto's binnen
      main.innerHTML=`<div id="stblk"></div>${voet(s)}`;statusBlock($('stblk'),s);bindVoet(s);window.scrollTo(0,0);return;}
    main.innerHTML=`
     <div id="stblk"></div>
     ${(()=>{ // hoofdactie als grote pil met camera, "uit galerij" als ronde knop ernaast, de rest eronder
        const isGal=a=>/galerij/i.test(a.label),boven=acts.map((a,i)=>({a,i})).filter(x=>x.a.pri||isGal(x.a)),onder=acts.map((a,i)=>({a,i})).filter(x=>!x.a.pri&&!isGal(x.a));
        return (boven.length?`<div class="sacts">${boven.map(({a,i})=>a.pri?`<button class="btn pri" data-a="${i}">${ICO.camera}${esc(a.label)}</button>`:`<button class="btn rnd" data-a="${i}" aria-label="${esc(a.label)}">${ICO.galerij}</button>`).join('')}</div>`:'')
          +onder.map(({a,i})=>`<div class="row"><button class="btn" data-a="${i}">${esc(a.label)}</button></div>`).join('');})()}
     ${seg}
     <div class="fhead"><h2>Foto's</h2>${ph.length?`<span>${ok.length} van ${ph.length} in document</span>`:''}</div>
     ${ph.length?`<div class="strip">${ph.map((p,i)=>`<button class="th${p.status==='vervallen'?' vv':''}" data-id="${esc(p.id)}" aria-label="Foto ${i+1}${p.sectie==='binnen'?', binnen':''}${p.status==='vervallen'?', vervalt':''}"><img src="${uf(p)}" alt=""><span>${i+1}${p.sectie==='binnen'?' · binnen':''}${p.status==='vervallen'?' · vervalt':''}</span></button>`).join('')}</div>
     <p class="note">Tik om te bewerken. Lang drukken: vervalt (ander tracé) of terugzetten.</p>`:'<p class="note">Nog geen foto\'s. Begin bij de aansluiting op het netwerk.</p>'}
     <h2>Tellers</h2>
     <div class="tel">
       ${on?'':cfg.metersZelf
         ?`<div class="r"><div class="l"><label for="tm" style="margin:0">Meters buiten tracé</label><small>Zelf invullen: deze variant meet niet.</small></div><input id="tm" inputmode="decimal" value="${esc(T.meters||'')}" placeholder="0"></div>`
         :`<div class="r"><div class="l">Meters buiten tracé<small>${esc(T.metersNote||'')}</small></div><span class="v" id="tmv">${esc(nl1(+T.meters||0))} m</span></div>`}
       ${on?'':`<div class="r"><div class="l">Invoeringen<small>${esc(cfg.invoerUitleg||'Telt de app.')}</small></div><span class="v" id="ti">${esc(T.invoeringen||0)}</span></div>
       <div class="r"><div class="l">Boringen/persingen</div><button class="step" id="bm" aria-label="Eén minder">−</button><span class="v" id="tb">${esc(T.boringen||0)}</span><button class="step" id="bp" aria-label="Eén meer">+</button></div>`}
       ${binnenAan()||on?`<div class="r"><div class="l"><label for="tmb" style="margin:0">Meters binnen tracé</label><small>Zelf invullen.</small></div><input id="tmb" inputmode="decimal" value="${esc(T.metersBinnen!=null?T.metersBinnen:'')}" placeholder="0"></div>`:''}
     </div>
     ${voet(s)}`;
    statusBlock($('stblk'),s);
    bindDel($('sdel'),s);
    main.querySelectorAll('[data-sect]').forEach(b=>b.onclick=async()=>{s.sectie=b.dataset.sect;await Store.surveys.put(s);main.querySelectorAll('[data-sect]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});toast("Nieuwe foto's: "+(s.sectie==='binnen'?'binnen':'buiten'));});
    main.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>acts[+b.dataset.a].fn(survey));
    tegels(main,ph);
    main.querySelectorAll('.th').forEach(b=>Editor.stripBind(b,b.dataset.id,id=>cfg.openFoto(survey,id),()=>ph.find(p=>p.id===b.dataset.id),async p=>{
      await Store.photos.put(p);toast(p.status==='vervallen'?'Foto vervalt: telt niet mee en komt niet in het document':'Foto teruggezet');show(survey);},
      async(p,s)=>{toast('Foto verwijderd');show(s);}));
    if($('tmb'))$('tmb').onchange=async()=>{const v=parseFloat($('tmb').value.replace(',','.'));survey.tellers={...survey.tellers,metersBinnen:isFinite(v)?v:0};await Store.surveys.put(survey);toast('Opgeslagen');statusBlock($('stblk'),survey);};
    if($('tm'))$('tm').onchange=async()=>{const v=parseFloat($('tm').value.replace(',','.'));survey.tellers={...survey.tellers,meters:isFinite(v)?v:0};await Store.surveys.put(survey);toast('Opgeslagen');};
    const step=async d=>{const n=Math.max(0,(survey.tellers.boringen||0)+d);survey.tellers={...survey.tellers,boringen:n};$('tb').textContent=n;await Store.surveys.put(survey);};
    if($('bm')){$('bm').onclick=()=>step(-1);$('bp').onclick=()=>step(1);}
    bindVoet(s);
  }
  const voet=s=>`<div class="sfoot">
       <a class="btn pri" href="shared/storyline.html?survey=${encodeURIComponent(s.id)}">Naar afronding</a>
       ${window.Paf?'<button class="slink" id="spaf">PAF inlezen</button>':''}
     </div>
     <div class="sgev"><button class="sdelx" id="sdel">Schouw archiveren</button></div>`;
  function bindVoet(s){bindDel($('sdel'),s);
    // PAF in een bestaande schouw: alleen lege velden worden ingevuld
    if($('spaf'))$('spaf').onclick=()=>Paf.kies().then(async f=>{toast('PAF lezen…');let r;
      try{r=await Paf.lees(f);}catch(e){toast('Deze pdf kon niet gelezen worden');return;}
      const res=Paf.toepassen(s,r.items,{bestand:f.name});if(Velden.onnet(s))Velden.onnetFix(s,[]);await Store.surveys.put(s);
      toast(`${res.gevuld.length} ingevuld${res.bestond.length?` · ${res.bestond.length} al ingevuld, niet vervangen`:''}`);show(s);}).catch(()=>{});}

  /* ---------- fotoscherm buiten / binnen (hoofdapp) ---------- */
  /* schouw openen als eigen stap in de geschiedenis: de terug-veeg (Safari) of terugknop (Android) gaat dan terug naar de lijst */
  function openSchouw(s){if(!s)return;view=null;if(cfg.fotoVakken&&!(history.state&&history.state.s))history.pushState({s:1},'','?survey='+encodeURIComponent(s.id));return show(s);}
  function naarFotos(x){if(!survey)return;view=x;history.pushState({s:1,zf:x,via:1},'','?survey='+encodeURIComponent(survey.id));show(survey);}
  /* terugknop bovenin: van fotoscherm naar de schouw, van de schouw naar de lijst (gelijk aan het terug-gebaar) */
  function terug(){if(view){if(history.state&&history.state.zf&&history.length>1&&history.state.via)history.back();else{view=null;show(survey);}return;}
    if(cfg.fotoVakken&&history.state&&history.state.s&&history.length>1){history.back();return;}
    history.replaceState(null,'',location.pathname);start();}
  /* foto verwijderd: meteen overal uit beeld halen en daarna het scherm opnieuw opbouwen vanuit de opslag */
  addEventListener('foto-weg',e=>{const id=e.detail&&e.detail.id;if(!id)return;
    document.querySelectorAll(`[data-id="${CSS.escape(id)}"],[data-pid="${CSS.escape(id)}"]`).forEach(el=>{const k=el.closest('.rolk');if(k&&el.classList.contains('rt')){el.innerHTML='<i class="uitr" aria-hidden="true">!</i>';const sm=k.querySelector('small');if(sm)sm.textContent='Ontbreekt · tik om te maken';k.classList.add('wrn');}else el.remove();});
    if(survey&&e.detail.surveyId===survey.id)setTimeout(async()=>{const s=await Store.surveys.get(survey.id);if(s&&!document.querySelector('.ved'))show(s);},350);});
  addEventListener('popstate',e=>{if(!cfg||!cfg.fotoVakken)return;const st=e.state||{};if(st.geg||st.ed||st.pg)return;
    if(!st.s){if(survey){survey=null;view=null;start();}return;}   // terug naar de lijst
    if(!survey){start();return;}                                     // vooruit naar een schouw
    const v=st.zf||null;if(v!==view){view=v;show(survey);}});
  /* pijlen en legenda-items ook op de kleine tegels */
  function tegels(root,ph){root.querySelectorAll('.th img,.rt img,.tdti img').forEach(i=>i.onerror=()=>{const t=i.parentElement;if(t)t.classList.add('kapot');});
if(!window.Legend||!Legend.thumb)return;root.querySelectorAll('.th[data-id],.rt[data-pid],.tdti[data-pid]').forEach(el=>{const p=ph.find(q=>q.id===(el.dataset.id||el.dataset.pid));if(p&&p.ann)Legend.thumb(el,p.ann);});}
  async function fotoScherm(s,x,ph){
    const ok=ph.filter(p=>p.status!=='vervallen'),L=ph.filter(p=>(p.sectie||'buiten')===x),T=await recount();
    // de witte knop telt alleen de foto's van deze kant, zonder plattegrond of kaart
    // nummers per kant, zoals in het keuzeblad (vervallen foto's tellen niet)
    const Lok=L.filter(p=>p.status!=='vervallen'),nr=p=>Lok.indexOf(p)+1;
    const bb=s.bijlageBron||{},geenFoto=new Set([bb.plattegrond,bb.trace_geo].filter(Boolean));
    const nHier=L.filter(p=>p.status!=='vervallen'&&!geenFoto.has(p.id)).length;
    const V=Velden.vakken(s,ph,Velden.statusOf(s)==='afronding'?'uit':undefined)[x];
    const kast=x==='binnen'; // afwerkpunt (kast) hoort bij binnen
    const kp=ph.find(p=>p.id===(s.bijlageBron||{}).afw_foto&&p.status!=='vervallen'); // kastfoto uit de foto's: dezelfde tegel als in de strook
    // overige foto's: zonder de foto's die bovenaan al als verplichte foto staan
    const pp=kast&&ph.find(p=>p.id===bb.plattegrond&&p.status!=='vervallen'),pb=(s.bijlagen||{}).plattegrond,pu=pp?uf(pp):pb?URL.createObjectURL(pb):'';if(pu&&!pp)urls._pl=pu;
    // extra foto's (komen niet in het document, wel in OneDrive): apart, onder 'Extra foto's'
    const Lex=L.filter(p=>p.extra);
    const Lov=L.filter(p=>!p.extra&&!(p.status!=='vervallen'&&(p.rol||(kast&&kp&&p.id===kp.id)||(pp&&p.id===pp.id))));
    // telling en nummers alleen over de overige foto's (de verplichte tellen niet mee)
    const LovOk=Lov.filter(p=>p.status!=='vervallen'),nOv=LovOk.length,nrO=p=>LovOk.indexOf(p)+1;
    const acts=cfg.acties(s,nOv),pri=acts.find(a=>a.pri),gal=acts.find(a=>/galerij/i.test(a.label)&&!a.pri);
    const kb=(s.bijlagen||{}).afw_foto,ku=kp?uf(kp):kb?URL.createObjectURL(kb):'';if(ku&&!kp)urls._kast=ku;
    const kOpen=['afw_plaats','afw_ruimte','afw_kast','afw_apparatuur'].filter(k=>!Velden.gevuld(s,Velden.VELDEN.find(f=>f.k===k),ph)).length;
    main.innerHTML=`
     ${V.length?`<div class="snext wrn"><div class="t"><b>${V.length} nog te doen</b></div></div>`:'<div class="snext"><div class="t"><b style="color:var(--ok)">✓ Compleet</b><small>Alles wat verplicht is, is er.</small></div></div>'}
     ${(()=>{const R=Velden.ROLLEN(s).filter(f=>f.sectie===x);if(!R.length&&!kast)return'';
       return `<h2>Verplichte foto's</h2><div class="rolg">${R.map(f=>{const p=ph.find(q=>q.status!=='vervallen'&&q.rol===f.rol);
         return `<button class="rolk${p?'':' wrn'}" data-rol="${f.k}"><span class="rt"${p?` data-pid="${esc(p.id)}"`:''}>${p?`<img src="${uf(p)}" alt="">`:'<i class="uitr" aria-hidden="true">!</i>'}</span><span class="rn"><b>${esc(f.kort||f.l)}</b><small>${p?'✓ Gemaakt · tik om te bewerken':'Ontbreekt · tik om te maken'}</small></span>${ICO.pijl}</button>`;}).join('')}</div>`;})()}
     ${kast?`<div class="kgrp${kb&&!kOpen?'':' wrn'}"><button class="rolk" id="kSlot"><span class="rt"${kb&&(s.bijlageBron||{}).afw_foto?` data-pid="${esc(s.bijlageBron.afw_foto)}"`:''}>${kb?`<img src="${ku}" alt="">`:'<i class="uitr" aria-hidden="true">!</i>'}</span><span class="rn"><b>Afwerkpunt klantlocatie (kast)</b><small>${kp?'✓ Gemaakt · tik om te bewerken':kb?'✓ Foto van de kast':'Ontbreekt · tik om te maken'}</small></span>${ICO.pijl}</button>
     <div class="gin"><button class="gopt" id="kMeer" aria-expanded="false"><span>Gegevens kast${kOpen?` · ${kOpen} open`:' · ✓'}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
     <div id="kVeld" class="kveld" hidden></div></div>`:''}
     ${kast?`<h2 class="opth">Optioneel</h2><button class="rolk" id="pSlot"><span class="rt"${pp?` data-pid="${esc(pp.id)}"`:''}>${pb?`<img src="${pu}" alt="">`:`<i class="uitr opt" aria-hidden="true">+</i>`}</span><span class="rn"><b>Plattegrond</b><small>${pp?'✓ Gemaakt · tik om te bewerken':pb?'✓ Foto van de plattegrond':'Bijv. de plattegrond met vluchtroutes'}</small></span>${ICO.pijl}</button>`:''}
     <div class="fhead"><h2>Foto's tracé ${x}</h2>${Lov.length?`<span>${Lov.filter(p=>p.status!=='vervallen').length} in document</span>`:''}</div>
     <div class="sacts" style="margin-bottom:4px">${pri?`<button class="btn pri" id="fCam" style="flex:1;width:100%">${ICO.camera}${esc(pri.label)}</button>`:''}</div>
     <button class="slink" id="fKies" type="button" style="margin:0 auto 12px">Kies al gemaakte foto</button>
     ${Lov.length?`<div class="strip">${Lov.map(p=>{const i=nrO(p)-1;return `<button class="th${p.status==='vervallen'?' vv':''}" data-id="${esc(p.id)}" aria-label="Foto ${i+1}${p.status==='vervallen'?', vervalt':''}"><img src="${uf(p)}" alt=""><span>${i+1}${p.status==='vervallen'?' · vervalt':''}</span></button>`;}).join('')}</div>
     <p class="note">Tik om te bewerken. Lang drukken om te verwijderen.</p>`:`<p class="note">Nog geen foto's tracé ${x}.</p>`}
     <div class="fhead"><h2>Extra foto's ${x}</h2>${Lex.length?`<span>${Lex.length} · niet in document</span>`:''}</div>
     <p class="note" style="margin-top:0">Komen niet in het document${window.OneDrive&&OneDrive.aan('fotos')?', wel in OneDrive':''}.</p>
     <div class="sacts" style="margin:8px 0 12px"><button class="btn" id="eCam" style="flex:1">${ICO.camera}Extra foto maken</button></div>
     ${Lex.length?`<div class="strip">${Lex.map(p=>`<button class="th ex" data-id="${esc(p.id)}" aria-label="Extra foto"><img src="${uf(p)}" alt=""></button>`).join('')}</div>
     <p class="note">Tik om te bekijken. Lang drukken om te verwijderen.</p>`:''}
     <h2>Tellers ${x}</h2>
     ${x==='buiten'?`<div class="tel">
       ${cfg.metersZelf
         ?`<div class="r"><div class="l"><label for="tm" style="margin:0">Meters buiten tracé</label><small>Zelf invullen.</small></div><input id="tm" inputmode="decimal" value="${esc(T.meters||'')}" placeholder="0"></div>`
         :`<div class="r"><div class="l">Meters buiten tracé<small>${esc(T.metersNote||'')}</small></div><span class="v" id="tmv">${esc(nl1(+T.meters||0))} m</span></div>`}
       <div class="r"><div class="l">Invoeringen<small>${esc(cfg.invoerUitleg||'Telt de app.')}</small></div><span class="v" id="ti">${esc(T.invoeringen||0)}</span></div>
       <div class="r"><div class="l">Boringen/persingen</div><button class="step" id="bm" aria-label="Eén minder">−</button><span class="v" id="tb">${esc(T.boringen||0)}</span><button class="step" id="bp" aria-label="Eén meer">+</button></div></div>`
      :`<div id="bVeld"></div>`}
     ${x==='buiten'&&window.KaartTrace&&(s.velden||{}).type_aansluiting==='OFFNET'?`<h2>Kaart met tracé</h2><div class="skaart">${KaartTrace.html(s)}</div>`:''}
     <div class="sfoot"><button class="btn pri" id="fTerug">${x==='binnen'?'Binnen':'Buiten'} klaar</button></div>`;
    window.scrollTo(0,0);
    // camera direct in de tik openen (iOS opent hem niet meer na een await), daarna pas opslaan
    const neem=a=>{s.sectie=x;a.fn(s);Store.surveys.put(s);};
    if($('fCam'))$('fCam').onclick=()=>neem(pri);if($('fGal'))$('fGal').onclick=()=>neem(gal);
    // kies al gemaakte foto (ook extra foto's): wordt een nieuwe, lege tracéfoto
    if($('fKies'))$('fKies').onclick=()=>Gegevens.kiesFoto(s,x,{klaar:c=>{s.sectie=x;Store.surveys.put(s);cfg.openFoto(s,c.id);}});
    // extra foto: camera direct in de tik openen; telt niet mee en komt niet in het document (status vervallen + extra)
    const extra=g=>Camera.take({galerij:g}).then(async r=>{if(!r||!r.blob)return;
      const p=await Store.photos.put({surveyId:s.id,blob:r.blob,ann:{orient:r.orient||'liggend'},bron:'veeg',status:'vervallen',extra:true,sectie:x});
      if(window.OneDrive)OneDrive.bewaarOrigineel(r.orig,{survey:s,foto:p});toast('Extra foto bewaard');show(survey);}).catch(()=>toast('Foto maken lukte niet'));
    $('eCam').onclick=()=>extra(false);
    if(window.KaartTrace)KaartTrace.bind(main,s,()=>show(survey));
    tegels(main,ph);
    main.querySelectorAll('.th.ex').forEach(b=>Editor.stripBind(b,b.dataset.id,id=>cfg.openFoto(survey,id),()=>{const p=ph.find(q=>q.id===b.dataset.id);return p&&{...p,status:'ok'};},()=>{},
      async(p,s)=>{toast('Foto verwijderd');show(s);}));
    main.querySelectorAll('.th:not(.ex)').forEach(b=>Editor.stripBind(b,b.dataset.id,id=>cfg.openFoto(survey,id),()=>ph.find(p=>p.id===b.dataset.id),async p=>{
      await Store.photos.put(p);toast(p.status==='vervallen'?'Foto vervalt: telt niet mee en komt niet in het document':'Foto teruggezet');show(survey);},
      async(p,s)=>{toast('Foto verwijderd');show(s);}));
    // Afgerond: alleen terug naar het schouwscherm; met open verplichte punten eerst waarschuwen
    $('fTerug').onclick=async()=>{const s2=await Store.surveys.get(s.id)||s,ph2=await Store.photos.bySurvey(s.id,true),open=Velden.vakken(s2,ph2,Velden.statusOf(s2)==='afronding'?'uit':undefined)[x];
      if(open.length&&!(await Gegevens.bevestigAf(open)))return;s2.afgerond={...(s2.afgerond||{}),[x]:true};await Store.surveys.put(s2);survey=s2;terug();};
    main.querySelectorAll('[data-rol]').forEach(b=>b.onclick=()=>{const f=Velden.VELDEN.find(v=>v.k===b.dataset.rol);
      Gegevens.rolBlad(s,f,{open:p=>cfg.openFoto(s,p.id),klaar:async()=>show(await Store.surveys.get(s.id)||s),maak:g=>{const a=g?(gal||pri):pri;if(!a)return;wachtRol=f.rol;s.sectie=x;a.fn(s);Store.surveys.put(s);}});});
    if(kast){
      const kf=(g,k='afw_foto')=>Camera.take({galerij:g}).then(async r=>{if(!r||!r.blob)return;const p=await Store.photos.put({surveyId:s.id,blob:r.blob,ann:{orient:r.orient||'liggend'},bron:'veeg',status:'ok',sectie:'binnen'});s.bijlagen={...(s.bijlagen||{}),[k]:await Velden.kopie(r.blob)};if(k==='afw_foto')s.kastGevraagd=true;s.bijlageBron={...(s.bijlageBron||{}),[k]:p.id};if(Velden.waarde(s,k)==='nvt')Velden.zet(s,k,'');await Store.surveys.put(s);await show(s);cfg.openFoto(s,p.id);});
      // optioneel: plattegrond (bijv. vluchtroutes), werkt als de kastfoto
      if($('pSlot'))$('pSlot').onclick=()=>Gegevens.rolBlad(s,Velden.VELDEN.find(v=>v.k==='plattegrond'),{uitleg:'Optioneel: een foto van de plattegrond, bijvoorbeeld met de vluchtroutes.',open:p=>cfg.openFoto(s,p.id),klaar:async()=>show(await Store.surveys.get(s.id)||s),maak:g=>kf(g,'plattegrond')});
      // zelfde werking als de andere verplichte foto's: maken of kiezen uit de foto's binnen
      $('kSlot').onclick=()=>Gegevens.rolBlad(s,Velden.VELDEN.find(v=>v.k==='afw_foto'),{open:p=>cfg.openFoto(s,p.id),klaar:async()=>show(await Store.surveys.get(s.id)||s),maak:g=>kf(g)});
      const km=$('kMeer'),kv=$('kVeld');
      const KK=['afw_plaats','afw_ruimte','afw_kast','afw_apparatuur'];
      Gegevens.inline(kv,s,KK,{kant:'uit',onChange:()=>{const n=KK.filter(k=>!Velden.gevuld(s,Velden.VELDEN.find(f=>f.k===k),ph)).length;km.querySelector('span').textContent='Gegevens kast'+(n?` · ${n} open`:' · ✓');}});
      km.onclick=()=>{const o=kv.hidden;kv.hidden=!o;km.setAttribute('aria-expanded',o);};
    }
    if(x==='binnen')Gegevens.inline($('bVeld'),s,['binnen_meters','binnen_kabelgoot','binnen_brandwerend','binnen_stroom'],{kant:'uit'});
    if($('tm'))$('tm').onchange=async()=>{const v=parseFloat($('tm').value.replace(',','.'));s.tellers={...s.tellers,meters:isFinite(v)?v:0};await Store.surveys.put(s);toast('Opgeslagen');};
    const step=async d=>{const n=Math.max(0,(s.tellers.boringen||0)+d);s.tellers={...s.tellers,boringen:n};$('tb').textContent=n;await Store.surveys.put(s);};
    if($('bm')){$('bm').onclick=()=>step(-1);$('bp').onclick=()=>step(1);}
  }
  if(window.Gegevens)Gegevens.bron=id=>survey&&survey.id===id?survey:null;
  window.SurveyUI={init,naFoto,terug,neemRol,statusBlock,binnenAan,bindDel,show:s=>show(s||survey),start:()=>{history.replaceState(null,'',location.pathname);return start();},recount,toast,current:()=>survey};
})();
