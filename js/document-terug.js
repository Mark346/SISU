/* Script van shared/document.html (apart bestand vanwege de Content Security Policy). */
/* terug naar waar je vandaan kwam (storyline of startscherm) */
(()=>{try{const r=document.referrer,b=document.getElementById('dBack');if(r&&new URL(r).origin===location.origin&&!/document\.html/.test(r)){b.href=r;b.textContent=/storyline/.test(r)?'‹ Afronding':'‹ Terug';}}catch(e){}})();