(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function apply() {
    document.querySelectorAll("video[data-shot-video]").forEach(function (video) {
      if (reduce.matches) {
        video.pause();
        video.removeAttribute("autoplay");
        return;
      }
      video.muted = true;
      video.setAttribute("muted", "");
      video.setAttribute("autoplay", "");
      var play = video.play();
      if (play && play.catch) play.catch(function () {});
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply);
  else apply();
  if (reduce.addEventListener) reduce.addEventListener("change", apply);
  else if (reduce.addListener) reduce.addListener(apply);
})();
