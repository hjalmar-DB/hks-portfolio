/* Forsíða: felur hero-merkið og fyrirsögnina fyrir fyrstu teikningu, svo brellan byrjar án þess að efnið blikki.
   Ef fp-fx.js ekki ræsist innan 2,5 s er allt sýnt aftur. Á öðrum síðum gerist ekkert. */
(function () {
  if (location.pathname !== "/") return;
  var d = document.documentElement;
  d.classList.add("fp-pre");
  setTimeout(function () { if (!window.__fpFx) d.classList.remove("fp-pre"); }, 2500);
})();
