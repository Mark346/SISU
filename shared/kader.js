/* Zoofi mag niet binnen een frame van een andere website draaien (bescherming tegen clickjacking).
   Een CSP in een <meta>-tag kan frame-ancestors niet instellen; daarom dit stukje.
   Pagina's van Zoofi zelf mogen elkaar wel in een frame laden. */
(function(){if(window.top===window.self)return;var zelfde=false;try{zelfde=window.top.location.origin===location.origin;}catch(e){}
  if(!zelfde){document.documentElement.style.display='none';try{window.top.location=location.href;}catch(e){}}})();
