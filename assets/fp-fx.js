/* Forsíða wobo.is: fjórar brellur úr /demo/effektar/ (aðeins preview).
   1) Hero: WOBO-orðmerkið teiknast sem línur og fyrirsögnin birtist orð fyrir orð.
   2) Viðskiptavinaborði með nöfnum viðskiptavina.
   3) Fyrir og eftir sleði á Draumabílum (venjulegt / jólaútlit).
   4) Segulmagnaðir "Hafa samband" hnappar (í hero og á sambandsreitnum).
   Allt er sett inn með JS eftir að React hefur vökvað síðuna, svo ekkert í frum-HTML breytist. */
(function () {
  "use strict";
  window.__fpFx = 1;
  var doc = document, root = doc.documentElement;
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";
  var NAMES = ["Draumabílar", "Kjarnaverk", "Þruman", "Járnverk"];
  var SPARK = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><path d="M12 0c.6 6.6 5.4 11.4 12 12-6.6.6-11.4 5.4-12 12-.6-6.6-5.4-11.4-12-12C6.6 11.4 11.4 6.6 12 0z" fill="currentColor"/></svg>';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.pow(1 - k, dt / 16.667)); }
  function hydrated() {
    var r = doc.getElementById("root");
    if (!r) return false;
    for (var k in r) if (k.indexOf("__reactContainer") === 0) return true;
    return false;
  }

  /* ---------- 1a. Orðmerkið teiknast ---------- */
  function heroMark() {
    var mark = doc.querySelector(".hero-studio .hero-mark");
    if (!mark || mark.classList.contains("fp-draw")) return;
    var svg = mark.querySelector("svg");
    var g = svg && svg.querySelector(":scope > g");
    if (!g) { root.classList.remove("fp-pre"); return; }
    var fill = doc.createElementNS(SVGNS, "g");
    fill.setAttribute("class", "fp-fill");
    while (g.firstChild) fill.appendChild(g.firstChild);
    g.appendChild(fill);
    if (RM) { mark.classList.add("fp-draw", "is-filled"); root.classList.remove("fp-pre"); return; }
    var lines = doc.createElementNS(SVGNS, "g");
    lines.setAttribute("class", "fp-lines");
    lines.setAttribute("aria-hidden", "true");
    var i = 0;
    Array.prototype.forEach.call(fill.querySelectorAll("path, circle"), function (el) {
      var c = el.cloneNode(false);
      var col = el.getAttribute("fill") || "#EDEDEA";
      if (el.tagName.toLowerCase() === "circle" && el.getAttribute("r") === "112") col = "#C9D1D8";
      c.removeAttribute("fill");
      c.setAttribute("stroke", col);
      c.setAttribute("pathLength", "1");
      c.style.setProperty("--i", String(i++));
      lines.appendChild(c);
    });
    // Sami hnitakerfi og upprunalega lagið (speglun um y).
    if (fill.getAttribute("transform")) lines.setAttribute("transform", fill.getAttribute("transform"));
    g.appendChild(lines);
    mark.classList.add("fp-draw");
    root.classList.remove("fp-pre");
    setTimeout(function () { mark.classList.add("is-filled"); }, 1250);
  }

  /* ---------- 1b. Fyrirsögnin orð fyrir orð ---------- */
  function heroTitle() {
    var h = doc.getElementById("hero-title");
    if (!h || h.classList.contains("fp-split")) return;
    if (RM) { h.classList.add("fp-split", "is-in"); root.classList.remove("fp-pre"); return; }
    var idx = 0;
    function splitNode(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.data.split(/(\s+)/);
          var frag = doc.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(p)); return; }
            var o = doc.createElement("span"), s = doc.createElement("span");
            o.className = "fp-w";
            s.textContent = p;
            s.style.setProperty("--i", String(idx++));
            o.appendChild(s);
            frag.appendChild(o);
          });
          node.replaceChild(frag, n);
        }
      });
    }
    splitNode(h);
    h.classList.add("fp-split");
    root.classList.remove("fp-pre");
    requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add("is-in"); }); });
  }

  /* ---------- 2. Viðskiptavinaborði ---------- */
  var mq = null;
  function marquee() {
    var hero = doc.querySelector("main > .hero-studio");
    if (!hero) return;
    if (mq && mq.el.isConnected) return;
    var el = doc.createElement("div");
    el.className = "fp-marquee";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Viðskiptavinir: " + NAMES.join(", "));
    var row = doc.createElement("div"), track = doc.createElement("div");
    row.className = "fp-mq-row"; track.className = "fp-mq-track";
    var html = "";
    for (var k = 0; k < 2; k++) {
      html += '<span class="fp-mq-item">';
      for (var j = 0; j < 4; j++) html += "<span>" + NAMES[j] + "</span><i>" + SPARK + "</i>";
      html += "</span>";
    }
    track.innerHTML = html;
    row.appendChild(track); el.appendChild(row);
    hero.insertAdjacentElement("afterend", el);
    var st = { el: el, track: track, x: 0, w: 0, copies: 2, hover: false, rate: 1, dir: 1, curDir: 1, boost: 0, lastY: window.scrollY, vis: false, raf: 0, last: 0 };
    mq = st;
    function measure() {
      var item = track.firstElementChild;
      st.w = item.getBoundingClientRect().width;
      if (!st.w) return;
      var need = Math.ceil((window.innerWidth + st.w) / st.w) + 1;
      while (st.copies < need) { track.appendChild(item.cloneNode(true)); st.copies++; }
    }
    measure();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    var rw = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth !== rw) { rw = window.innerWidth; measure(); } });
    if (RM) return;
    function tick(t) {
      st.raf = 0;
      if (!st.vis || !el.isConnected) return;
      var dt = st.last ? Math.min(50, t - st.last) : 16;
      st.last = t;
      var f = dt / 16.667;
      st.rate = damp(st.rate, st.hover ? 0 : 1, 0.08, dt);
      st.curDir = damp(st.curDir, st.dir, 0.05, dt);
      st.boost *= Math.pow(0.94, f);
      if (st.w) {
        st.x -= (0.8 + st.boost) * st.curDir * st.rate * f;
        st.x = ((st.x % st.w) + st.w) % st.w - st.w;
        track.style.transform = "translate3d(" + st.x.toFixed(2) + "px,0,0)";
      }
      if (st.hover && st.rate < 0.01) { st.last = 0; return; }
      st.raf = requestAnimationFrame(tick);
    }
    function wake() { if (st.vis && !st.raf && el.isConnected) { st.last = 0; st.raf = requestAnimationFrame(tick); } }
    new IntersectionObserver(function (es) { st.vis = es[es.length - 1].isIntersecting; wake(); }).observe(el);
    window.addEventListener("scroll", function () {
      var y = window.scrollY, d = y - st.lastY;
      if (Math.abs(d) > 1) st.dir = d > 0 ? 1 : -1;
      st.boost = Math.min(5, st.boost + Math.abs(d) * 0.05);
      st.lastY = y;
      wake();
    }, { passive: true });
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") st.hover = true; });
    el.addEventListener("pointerleave", function () { st.hover = false; wake(); });
  }

  /* ---------- 3. Fyrir og eftir ---------- */
  function beforeAfter() {
    var work = doc.getElementById("verkefni");
    if (!work || !work.querySelector(".flip-grid")) return;
    if (doc.querySelector(".fp-ba-sec")) return;
    var sec = doc.createElement("section");
    sec.className = "fp-ba-sec";
    sec.setAttribute("aria-labelledby", "fp-ba-title");
    sec.innerHTML =
      '<div class="fp-ba-grid"><div class="fp-ba-copy"><h3 id="fp-ba-title">Draumabílar</h3>' +
      '<p>Dragðu sleðann til hliðar og berðu saman venjulegt útlit Draumabíla og jólaútlitið.</p>' +
      '<a class="text-link" href="/verkefni/draumabilar/">Skoða verkefni</a></div>' +
      '<div class="fp-ba-wrap"><div class="fp-ba" tabindex="0" role="slider" aria-label="Fyrir og eftir sleði: venjulegt útlit og jólaútlit Draumabíla" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">' +
      '<picture><source media="(max-width: 700px)" srcset="/assets/fp-jol-mobile-aligned.webp"><img src="/assets/fp-jol-aligned.webp" alt="Forsíða Draumabíla með jólaútliti" width="1400" height="834" loading="lazy" decoding="async"></picture>' +
      '<div class="fp-ba-before"><picture><source media="(max-width: 700px)" srcset="/assets/mobile-Draum27b.webp"><img src="/assets/hero-Draum27b.webp" alt="Forsíða Draumabíla með venjulegu útliti" width="1400" height="875" loading="lazy" decoding="async"></picture></div>' +
      '<span class="fp-ba-label fp-ba-l">Venjulegt</span><span class="fp-ba-label fp-ba-r">Jólaútlit</span>' +
      '<span class="fp-ba-handle" aria-hidden="true"><span></span></span>' +
      '</div></div></div>';
    work.insertAdjacentElement("afterend", sec);
    var ba = sec.querySelector(".fp-ba");
    var pos = 50, id = null, sx = 0, sy = 0, active = false, touch = false, touched = false;
    function set(v) {
      pos = clamp(v, 0, 100);
      ba.style.setProperty("--x", pos.toFixed(2) + "%");
      ba.setAttribute("aria-valuenow", String(Math.round(pos)));
    }
    function fromEv(e) { var r = ba.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); }
    ba.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      touched = true; id = e.pointerId; sx = e.clientX; sy = e.clientY;
      touch = e.pointerType !== "mouse";
      active = !touch;
      if (active) { try { ba.setPointerCapture(id); } catch (err) {} fromEv(e); }
    });
    ba.addEventListener("pointermove", function (e) {
      if (id !== e.pointerId) return;
      if (!active && touch) {
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { active = true; try { ba.setPointerCapture(id); } catch (err) {} }
        else if (Math.abs(dy) > 10) { id = null; return; }
      }
      if (active) fromEv(e);
    });
    function end(e) {
      if (id !== e.pointerId) return;
      // Stutt snerting (tap) án hreyfingar færir sleðann þangað.
      if (!active && touch && Math.abs(e.clientX - sx) < 6 && Math.abs(e.clientY - sy) < 6) fromEv(e);
      id = null; active = false;
    }
    ["pointerup", "pointercancel"].forEach(function (t) { ba.addEventListener(t, end); });
    ba.addEventListener("keydown", function (e) {
      touched = true;
      var step = e.shiftKey ? 10 : 4;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { set(pos - step); e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { set(pos + step); e.preventDefault(); }
      if (e.key === "Home") { set(0); e.preventDefault(); }
      if (e.key === "End") { set(100); e.preventDefault(); }
    });
    set(50);
    if (RM) return;
    // Ein stutt vísbending um að sleðinn hreyfist.
    new IntersectionObserver(function (es, ob) {
      if (!es[es.length - 1].isIntersecting) return;
      ob.disconnect();
      var t0 = 0, keys = [50, 34, 66, 50];
      function hint(t) {
        if (touched || !ba.isConnected) return;
        if (!t0) t0 = t;
        var k = (t - t0) / 750, i = Math.floor(k);
        if (i >= keys.length - 1) { set(50); return; }
        set(lerp(keys[i], keys[i + 1], ease(k - i)));
        requestAnimationFrame(hint);
      }
      setTimeout(function () { requestAnimationFrame(hint); }, 400);
    }, { threshold: 0.6 }).observe(ba);
  }

  /* ---------- 4. Segulmagnaðir hnappar ---------- */
  function magnet(btn) {
    if (btn.__fpMag) return;
    btn.__fpMag = 1;
    btn.classList.add("fp-magnet");
    var label = doc.createElement("span");
    while (btn.firstChild) label.appendChild(btn.firstChild);
    btn.appendChild(label);
    if (RM) return;
    var x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, pressed = false;
    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(50, t - last) : 16;
      last = t;
      x = damp(x, tx, 0.18, dt); y = damp(y, ty, 0.18, dt);
      btn.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
      label.style.transform = "translate3d(" + (x * 0.35).toFixed(2) + "px," + (y * 0.35).toFixed(2) + "px,0)";
      if (Math.abs(x - tx) + Math.abs(y - ty) > 0.05) raf = requestAnimationFrame(frame);
      else { last = 0; if (!tx && !ty) { btn.style.transform = ""; label.style.transform = ""; } }
    }
    function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function pull(cx, cy, strength) {
      var r = btn.getBoundingClientRect();
      var bx = r.left + r.width / 2 - x, by = r.top + r.height / 2 - y;
      tx = clamp((cx - bx) * strength, -22, 22);
      ty = clamp((cy - by) * strength, -14, 14);
      wake();
    }
    function release() { tx = 0; ty = 0; wake(); }
    if (FINE) {
      var range = 90, near = false;
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = btn.getBoundingClientRect();
        if (!r.width) return;
        var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        var dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        if (Math.hypot(dx, dy) < range) { near = true; pull(e.clientX, e.clientY, 0.32); }
        else if (near) { near = false; release(); }
      }, { passive: true });
      doc.addEventListener("pointerleave", function () { if (near) { near = false; release(); } });
    }
    btn.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      pressed = true;
      pull(e.clientX, e.clientY, 0.3);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) {
      btn.addEventListener(t, function (e) { if (pressed && e.pointerType !== "mouse") { pressed = false; release(); } });
    });
  }
  function magnets() {
    var list = doc.querySelectorAll('.hero-studio .hero-actions a.button.solid[href="#hafa-samband"], #hafa-samband .hero-actions a.button.solid');
    Array.prototype.forEach.call(list, magnet);
  }

  /* ---------- Ræsing ---------- */
  function isHome() { return !!doc.querySelector("main > .hero-studio #hero-title"); }
  function apply() {
    if (!isHome()) return;
    try { heroMark(); } catch (e) { root.classList.remove("fp-pre"); }
    try { heroTitle(); } catch (e) { root.classList.remove("fp-pre"); }
    try { marquee(); } catch (e) {}
    try { beforeAfter(); } catch (e) {}
    try { magnets(); } catch (e) {}
  }
  var tries = 0;
  function start() {
    if (!hydrated() && tries++ < 200) { setTimeout(start, 25); return; }
    // Ein umferð eftir vökvun, svo React sé búið.
    requestAnimationFrame(function () { apply(); });
    var q = false;
    new MutationObserver(function () {
      if (q) return;
      q = true;
      requestAnimationFrame(function () { q = false; apply(); });
    }).observe(doc.body, { childList: true, subtree: true });
  }
  // Bíða eftir að React hafi lokið vökvun: ef DOM er breytt of snemma kemur hydration-villa #418.
  // load-atburðurinn kemur á eftir vökvun; þóknun ef load dregst (hægar myndir).
  var begin = function () { setTimeout(start, 60); };
  if (doc.readyState === "complete") begin();
  else {
    window.addEventListener("load", begin, { once: true });
    setTimeout(begin, 1200);
  }
  var started = false;
  var start0 = start;
  start = function () { if (started) return; started = true; start0(); };
})();
