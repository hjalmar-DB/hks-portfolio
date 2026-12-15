/* Forsíða wobo.is: fjórar brellur úr /demo/effektar/ (aðeins preview).
   1) Hero: WOBO-orðmerkið teiknast sem línur og fyrirsögnin birtist orð fyrir orð.
   2) Fyrir og eftir sleði: gamli vefur viðskiptavinar (raunveruleg mynd úr Wayback Machine)
      og núverandi vefur, með flipum til að velja viðskiptavin.
   3) Segulmagnaðir "Hafa samband" hnappar (í hero og á sambandsreitnum).
   Allt er sett inn með JS eftir að React hefur vökvað síðuna, svo ekkert í frum-HTML breytist. */
(function () {
  "use strict";
  window.__fpFx = 1;
  var doc = document, root = doc.documentElement;
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";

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

  /* ---------- 2. Fyrir og eftir ---------- */
  function beforeAfter() {
    var work = doc.getElementById("verkefni");
    if (!work || !work.querySelector(".flip-grid")) return;
    if (doc.querySelector(".fp-ba-sec")) return;
    var sec = doc.createElement("section");
    sec.className = "fp-ba-sec";
    sec.setAttribute("aria-labelledby", "fp-ba-title");
    var CLIENTS = [
      { id: "draumabilar", name: "Draumabílar", domain: "draumabilar.is", href: "/verkefni/draumabilar/",
        before: "/assets/fp-ba-draum-fyrir.webp", after: "/assets/fp-ba-draum-eftir.webp",
        altBefore: "Gamli vefur Draumabíla á draumabilar.is, eins og hann leit út áður en Wobo endurgerði hann (mynd úr Wayback Machine frá 22. september 2026)",
        altAfter: "Núverandi vefur Draumabíla á draumabilar.is" },
      { id: "thruman", name: "Þruman", domain: "thruman.is", href: "/verkefni/thruman/",
        before: "/assets/fp-ba-thruman-fyrir.webp", after: "/assets/fp-ba-thruman-eftir.webp",
        altBefore: "Gamli vefur Þrumunnar á thruman.is, eins og hann leit út áður en Wobo endurgerði hann (mynd úr Wayback Machine frá 11. apríl 2026)",
        altAfter: "Núverandi vefur Þrumunnar á thruman.is" }
    ];
    var tabs = CLIENTS.length > 1
      ? '<div class="fp-ba-tabs" role="tablist" aria-label="Veldu viðskiptavin">' + CLIENTS.map(function (c, i) {
          return '<button type="button" role="tab" id="fp-ba-tab-' + c.id + '" aria-controls="fp-ba-panel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + c.name + "</button>";
        }).join("") + "</div>"
      : "";
    sec.innerHTML =
      '<div class="fp-ba-grid"><div class="fp-ba-copy"><h3 id="fp-ba-title">Fyrir og eftir</h3>' +
      '<p>Svona litu vefir viðskiptavina okkar út áður en við tókum við þeim. Dragðu sleðann til hliðar og berðu gamla vefinn saman við þann nýja.</p>' +
      tabs +
      '<a class="text-link fp-ba-link" href="' + CLIENTS[0].href + '">Skoða verkefnið ' + CLIENTS[0].name + "</a></div>" +
      '<div class="fp-ba-wrap" id="fp-ba-panel"' + (tabs ? ' role="tabpanel" aria-labelledby="fp-ba-tab-' + CLIENTS[0].id + '"' : "") + '><div class="fp-ba" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">' +
      '<img class="fp-ba-after" src="' + CLIENTS[0].after + '" alt="" width="1440" height="900" loading="lazy" decoding="async">' +
      '<div class="fp-ba-before"><img class="fp-ba-beforeimg" src="' + CLIENTS[0].before + '" alt="" width="1440" height="900" loading="lazy" decoding="async"></div>' +
      '<span class="fp-ba-label fp-ba-l">Fyrir</span><span class="fp-ba-label fp-ba-r">Eftir</span>' +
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
    var cur = -1;
    var imgAfter = ba.querySelector(".fp-ba-after"), imgBefore = ba.querySelector(".fp-ba-beforeimg");
    var link = sec.querySelector(".fp-ba-link"), panel = sec.querySelector("#fp-ba-panel");
    var tabEls = Array.prototype.slice.call(sec.querySelectorAll('[role="tab"]'));
    function show(i) {
      if (i === cur) return;
      cur = i;
      var c = CLIENTS[i];
      imgAfter.src = c.after; imgAfter.alt = c.altAfter;
      imgBefore.src = c.before; imgBefore.alt = c.altBefore;
      ba.setAttribute("aria-label", "Fyrir og eftir sleði fyrir " + c.name + ": gamli vefurinn á " + c.domain + " og núverandi vefur");
      link.href = c.href; link.textContent = "Skoða verkefnið " + c.name;
      tabEls.forEach(function (t, k) {
        t.setAttribute("aria-selected", String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      if (tabEls[i]) panel.setAttribute("aria-labelledby", tabEls[i].id);
      set(50);
    }
    tabEls.forEach(function (t, k) {
      t.addEventListener("click", function () { show(k); });
      t.addEventListener("keydown", function (e) {
        var n = tabEls.length, to = -1;
        if (e.key === "ArrowRight") to = (k + 1) % n;
        else if (e.key === "ArrowLeft") to = (k + n - 1) % n;
        else if (e.key === "Home") to = 0;
        else if (e.key === "End") to = n - 1;
        if (to < 0) return;
        e.preventDefault(); show(to); tabEls[to].focus();
      });
    });
    // Hlaða myndum hinna viðskiptavinanna fyrir fram svo skiptin séu hnökralaus.
    CLIENTS.slice(1).forEach(function (c) { [c.before, c.after].forEach(function (u) { var im = new Image(); im.src = u; }); });
    show(0);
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

  /* ---------- 3. Segulmagnaðir hnappar ---------- */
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
