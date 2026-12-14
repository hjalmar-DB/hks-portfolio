/* Wobo: tuttugu vefbrellur (tilraunasíða, /demo/effektar/). Vanilla JS, ekkert ytra safn. */
(function () {
  "use strict";
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  document.documentElement.classList.add("js");
  if (RM) { var n = document.querySelector(".fx-rm"); if (n) n.hidden = false; }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  // Frame-rate independent smoothing: k is the fraction per 60fps frame.
  function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.pow(1 - k, dt / 16.667)); }
  var scrollFns = [], scrollQ = false;
  function runScroll() { scrollQ = false; for (var i = 0; i < scrollFns.length; i++) scrollFns[i](); }
  function onScroll(fn) { scrollFns.push(fn); }
  window.addEventListener("scroll", function () { if (!scrollQ) { scrollQ = true; requestAnimationFrame(runScroll); } }, { passive: true });
  window.addEventListener("resize", function () { if (!scrollQ) { scrollQ = true; requestAnimationFrame(runScroll); } });
  function stickyProgress(sec) {
    var r = sec.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return span <= 0 ? 0 : clamp(-r.top / span, 0, 1);
  }
  // 0 when el's top enters the bottom of the viewport, 1 when its bottom leaves the top.
  function viewProgress(el, start, end) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    var p = (vh * start - r.top) / (vh * (start - end) + r.height * 0.0 + (end < 0 ? 0 : 0));
    return p;
  }
  // Runs frame(t, dt) only while el is on screen.
  function visLoop(el, frame) {
    var vis = false, raf = 0, last = 0;
    function tick(t) {
      raf = 0;
      if (!vis) return;
      var dt = last ? Math.min(50, t - last) : 16;
      last = t;
      if (frame(t, dt) === false) { last = 0; return; }
      raf = requestAnimationFrame(tick);
    }
    var api = { wake: function () { if (vis && !raf) { last = 0; raf = requestAnimationFrame(tick); } } };
    new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; api.wake(); }).observe(el);
    return api;
  }
  function onResize(el, fn) {
    var t = 0, w = el.clientWidth;
    new ResizeObserver(function () {
      if (el.clientWidth === w) return;
      w = el.clientWidth;
      clearTimeout(t);
      t = setTimeout(fn, 150);
    }).observe(el);
  }
  function fitCanvas(c, maxDpr) {
    var w = c.clientWidth, h = c.clientHeight;
    var d = Math.min(DPR, maxDpr || 2);
    c.width = Math.max(1, Math.round(w * d));
    c.height = Math.max(1, Math.round(h * d));
    var ctx = c.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var i = new Image();
      i.decoding = "async";
      i.onload = function () { res(i); };
      i.onerror = rej;
      i.src = src;
    });
  }
  function localPoint(el, e) {
    var r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }
  function once(el, threshold, fn) {
    new IntersectionObserver(function (es, ob) {
      if (es[es.length - 1].isIntersecting) { ob.disconnect(); fn(); }
    }, { threshold: threshold }).observe(el);
  }
  // Horizontal drag helper that leaves vertical swipes to the page.
  function hDrag(el, o) {
    var id = null, sx = 0, sy = 0, lx = 0, active = false, touch = false;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId; sx = lx = e.clientX; sy = e.clientY; touch = e.pointerType !== "mouse";
      active = !touch;
      if (active) { try { el.setPointerCapture(id); } catch (err) { /* ignore */ } if (o.start) o.start(); }
    });
    el.addEventListener("pointermove", function (e) {
      if (id !== e.pointerId) return;
      if (!active && touch) {
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          active = true;
          try { el.setPointerCapture(id); } catch (err) { /* ignore */ }
          if (o.start) o.start();
          lx = e.clientX;
        } else if (Math.abs(dy) > 10) { id = null; }
        return;
      }
      if (active && o.move) o.move(e.clientX - lx, e);
      lx = e.clientX;
    });
    function end(e) {
      if (id !== e.pointerId) return;
      var was = active;
      id = null; active = false;
      if (was && o.end) o.end();
    }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { el.addEventListener(t, end); });
  }

  var FX = {};

  /* 1. Exploded view */
  FX.explode = function (sec) {
    var stage = sec.querySelector(".ex-stage");
    if (RM) { stage.style.setProperty("--p", "1"); return; }
    function upd() {
      var p = stickyProgress(sec);
      stage.style.setProperty("--p", ease((p - 0.1) / 0.62).toFixed(4));
    }
    onScroll(upd);
    upd();
  };

  /* 2. Before/after slider */
  FX.beforeafter = function (sec) {
    var ba = sec.querySelector(".ba");
    var pos = 50, drag = false, touched = false;
    function set(v) {
      pos = clamp(v, 0, 100);
      ba.style.setProperty("--x", pos.toFixed(2) + "%");
      ba.setAttribute("aria-valuenow", String(Math.round(pos)));
    }
    function fromEv(e) { var p = localPoint(ba, e); set((p.x / p.w) * 100); }
    ba.addEventListener("pointerdown", function (e) {
      touched = true; drag = true;
      try { ba.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      fromEv(e);
    });
    ba.addEventListener("pointermove", function (e) { if (drag) fromEv(e); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      ba.addEventListener(t, function () { drag = false; });
    });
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
    // One short hint so people see that it moves.
    once(ba, 0.6, function () {
      var t0 = 0, keys = [50, 32, 68, 50];
      function hint(t) {
        if (touched) return;
        if (!t0) t0 = t;
        var k = (t - t0) / 750;
        var i = Math.floor(k);
        if (i >= keys.length - 1) { set(50); return; }
        set(lerp(keys[i], keys[i + 1], ease(k - i)));
        requestAnimationFrame(hint);
      }
      setTimeout(function () { requestAnimationFrame(hint); }, 400);
    });
  };

  /* 3. Liquid distortion (WebGL) */
  FX.liquid = function (sec) {
    var box = sec.querySelector(".lq");
    var img = box.querySelector(".lq-fallback");
    var c = box.querySelector(".lq-canvas");
    if (RM) return;
    var gl = c.getContext("webgl", { antialias: false, premultipliedAlpha: false }) || c.getContext("experimental-webgl");
    if (!gl) return;
    var vs = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
    var fs = [
      "precision mediump float;",
      "uniform sampler2D T;uniform vec2 R;uniform vec2 I;uniform vec2 M;uniform float H;uniform float N;",
      "uniform vec4 W[12];varying vec2 v;",
      "vec2 cover(vec2 u){float ra=R.x/R.y,ia=I.x/I.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);return (u-.5)*s+.5;}",
      "void main(){vec2 u=v;vec2 a=vec2(R.x/R.y,1.);vec2 o=vec2(0.);",
      "for(int i=0;i<12;i++){vec4 w=W[i];float age=N-w.z;if(age<0.||age>2.6)continue;",
      "vec2 d=(u-w.xy)*a;float l=length(d)+1e-4;",
      "float wave=sin(l*42.-age*10.)*exp(-l*4.5)*exp(-age*1.7)*w.w;o+=(d/l)/a*wave*.022;}",
      "vec2 dm=(u-M)*a;float md=dot(dm,dm);o-=dm/a*exp(-md*30.)*.08*H;",
      "vec2 t=cover(u+o);float ca=length(o)*.5;",
      "vec3 col=vec3(texture2D(T,t+vec2(ca,0.)).r,texture2D(T,t).g,texture2D(T,t-vec2(ca,0.)).b);",
      "col+=vec3(.635,.875,.043)*clamp(length(o)*3.,0.,.25);",
      "gl_FragColor=vec4(col,1.);}"
    ].join("\n");
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ["T", "R", "I", "M", "H", "N", "W"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var waves = new Float32Array(48), wi = 0;
    for (var i = 0; i < 12; i++) waves[i * 4 + 2] = -99;
    var mouse = { x: 0.5, y: 0.5 }, hover = 0, hoverT = 0, lastAdd = 0, lastP = null, start = performance.now();
    function now() { return (performance.now() - start) / 1000; }
    function addWave(x, y, s) {
      waves[wi * 4] = x; waves[wi * 4 + 1] = y; waves[wi * 4 + 2] = now(); waves[wi * 4 + 3] = s;
      wi = (wi + 1) % 12;
    }
    function size() {
      c.width = Math.round(box.clientWidth * DPR);
      c.height = Math.round(box.clientHeight * DPR);
      gl.viewport(0, 0, c.width, c.height);
    }
    function ready() {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U.T, 0);
      gl.uniform2f(U.I, img.naturalWidth, img.naturalHeight);
      size();
      onResize(box, size);
      box.classList.add("is-gl");
      function move(e) {
        var p = localPoint(box, e);
        mouse.x = p.x / p.w; mouse.y = 1 - p.y / p.h;
        hoverT = 1;
        var t = performance.now();
        var far = !lastP || Math.hypot(p.x - lastP.x, p.y - lastP.y) > 26;
        if (t - lastAdd > 70 && far) { addWave(mouse.x, mouse.y, 1); lastAdd = t; lastP = p; }
        loop.wake();
      }
      box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.buttons || e.pressure > 0) move(e); });
      box.addEventListener("pointerdown", function (e) { move(e); addWave(mouse.x, mouse.y, 1.6); });
      function leave(e) { if (!e || e.pointerType === "mouse") hoverT = 0; }
      box.addEventListener("pointerleave", leave);
      box.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") hoverT = 0; });
      box.addEventListener("pointercancel", function () { hoverT = 0; });
      var loop = visLoop(box, function () {
        hover = lerp(hover, hoverT, 0.08);
        gl.uniform2f(U.R, c.width, c.height);
        gl.uniform2f(U.M, mouse.x, mouse.y);
        gl.uniform1f(U.H, hover);
        gl.uniform1f(U.N, now());
        gl.uniform4fv(U.W, waves);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        // Sleep once the ripples have faded and nothing is hovering.
        if (hover < 0.01 && hoverT === 0 && now() - waves[0 * 4 + 2] > 0) {
          var newest = -99;
          for (var k = 0; k < 12; k++) newest = Math.max(newest, waves[k * 4 + 2]);
          if (now() - newest > 2.8) return false;
        }
      });
      // One gentle drop when the image first appears, to show that it reacts.
      once(box, 0.5, function () { addWave(0.5, 0.5, 1.1); loop.wake(); });
    }
    if (img.complete && img.naturalWidth) ready();
    else { img.loading = "eager"; img.addEventListener("load", ready, { once: true }); }
  };

  /* 4. Venom button (SVG goo) */
  FX.venom = function (sec) {
    var box = sec.querySelector(".vn");
    var svg = box.querySelector(".vn-svg");
    var g = box.querySelector(".vn-g");
    var btn = box.querySelector(".vn-btn");
    var NS = "http://www.w3.org/2000/svg";
    var W = 0, H = 0, BW = 230, BH = 70;
    var pill = document.createElementNS(NS, "rect");
    g.appendChild(pill);
    var N = 12, blobs = [];
    for (var i = 0; i < N; i++) {
      var el = document.createElementNS(NS, "circle");
      g.appendChild(el);
      blobs.push({ el: el, x: 0, y: 0, vx: 0, vy: 0, r: 0, t: (i + 1) / N, k: lerp(0.1, 0.024, i / (N - 1)) });
    }
    var drips = [];
    for (var d = 0; d < 3; d++) {
      var de = document.createElementNS(NS, "circle");
      g.appendChild(de);
      drips.push({ el: de, x: 0, y: 0, vy: 0, r: 0, life: -800 - Math.random() * 2500 });
    }
    var ptr = { x: 0, y: 0, on: false }, userSeen = false, intro = -1;
    function size() {
      W = box.clientWidth; H = box.clientHeight;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      blobs.forEach(function (b) { b.x = W / 2; b.y = H / 2; });
    }
    size();
    onResize(box, size);
    function setPtr(e) { var p = localPoint(box, e); ptr.x = p.x; ptr.y = p.y; ptr.on = true; userSeen = true; }
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") setPtr(e); else if (ptr.on) setPtr(e); });
    box.addEventListener("pointerdown", setPtr);
    box.addEventListener("pointerleave", function () { ptr.on = false; });
    box.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { ptr.on = false; }, 700); });
    box.addEventListener("pointercancel", function () { ptr.on = false; });
    // One short demo when the button comes into view, if nobody has touched it yet.
    if (!RM) once(box, 0.6, function () { if (!userSeen) intro = performance.now(); });
    function draw(t) {
      var cx = W / 2, cy = H / 2;
      var px = ptr.x, py = ptr.y, active = ptr.on;
      if (intro > 0 && !userSeen) {
        var k = (t - intro) / 3600;
        if (k < 1) {
          var a = -0.9 + k * 3.4;
          px = cx + Math.cos(a) * Math.min(W * 0.34, 250);
          py = cy + Math.sin(a) * Math.min(H * 0.32, 130);
          active = k > 0.05 && k < 0.95;
        } else intro = -1;
      }
      var hx = clamp(px, cx - BW / 2 + BH / 2, cx + BW / 2 - BH / 2);
      var dx = px - hx, dy = py - cy, dist = Math.hypot(dx, dy) || 1;
      var inside = Math.abs(px - cx) < BW / 2 && Math.abs(py - cy) < BH / 2;
      var reach = active && !inside && dist < 340 ? 1 : 0;
      var ex = hx + (dx / dist) * (BH / 2 - 6), ey = cy + (dy / dist) * (BH / 2 - 6);
      var len = Math.min(dist - BH / 2 + 6, 230);
      var sc = inside && active ? 1.06 : 1;
      pill.sc = lerp(pill.sc || 1, sc, 0.15);
      var bw = BW * pill.sc, bh = BH * pill.sc;
      pill.setAttribute("x", (cx - bw / 2).toFixed(1));
      pill.setAttribute("y", (cy - bh / 2).toFixed(1));
      pill.setAttribute("width", bw.toFixed(1));
      pill.setAttribute("height", bh.toFixed(1));
      pill.setAttribute("rx", (bh / 2).toFixed(1));
      blobs.forEach(function (b, i) {
        var tx, ty, tr;
        if (reach) {
          var s = b.t * len;
          var wob = Math.sin(t / 240 + i * 0.9) * 6 * b.t;
          tx = ex + (dx / dist) * s - (dy / dist) * wob;
          ty = ey + (dy / dist) * s + (dx / dist) * wob;
          tr = lerp(25, 7, Math.pow(b.t, 0.8)) * (1 + 0.12 * Math.sin(t / 300 + i * 1.7));
        } else {
          var ang = i * 2.4 + t / 1100;
          tx = cx + Math.cos(ang) * (BW / 2 - BH / 2) * 0.8;
          ty = cy + Math.sin(ang) * 8;
          tr = 22;
        }
        if (RM) { b.x = tx; b.y = ty; b.r = tr; }
        else {
          b.vx = (b.vx + (tx - b.x) * b.k) * 0.84;
          b.vy = (b.vy + (ty - b.y) * b.k) * 0.84;
          b.x += b.vx; b.y += b.vy;
          b.r = lerp(b.r, tr, 0.12);
        }
        b.el.setAttribute("cx", b.x.toFixed(1));
        b.el.setAttribute("cy", b.y.toFixed(1));
        b.el.setAttribute("r", Math.max(0, b.r).toFixed(1));
      });
      drips.forEach(function (dr) {
        if (RM) { dr.el.setAttribute("r", "0"); return; }
        dr.life += 16;
        if (dr.life < 0) { dr.el.setAttribute("r", "0"); return; }
        if (dr.life < 32) { dr.x = cx + (Math.random() - 0.5) * (BW - BH); dr.y = cy + BH / 2 - 8; dr.vy = 0; dr.r = 8 + Math.random() * 4; }
        dr.vy += 0.045; dr.y += dr.vy; dr.r *= 0.993;
        if (dr.y > cy + 140 || dr.r < 3) dr.life = -2500 - Math.random() * 4000;
        dr.el.setAttribute("cx", dr.x.toFixed(1));
        dr.el.setAttribute("cy", dr.y.toFixed(1));
        dr.el.setAttribute("r", dr.r.toFixed(1));
      });
    }
    if (RM) { draw(0); return; }
    visLoop(box, function (t) { draw(t); });
    btn.addEventListener("focus", function () { ptr.on = false; });
  };

  /* 5. Spiral gallery (CSS 3D helix) */
  FX.spiral = function (sec) {
    var stage = sec.querySelector(".sp-stage");
    var helix = sec.querySelector(".sp-helix");
    var shots = [
      ["hero-Draum27b", "Draumabílar"], ["hero-Kjarn27", "Kjarnaverk"], ["hero-Thruman28", "Þruman"], ["hero-Jarn29", "Járnverk"],
      ["jol-Draum28", "Draumabílar · jól"], ["thjonusta-Kjarn27", "Kjarnaverk · þjónusta"], ["flokkar-Thruman28", "Þruman · flokkar"], ["taeki-Jarn29", "Járnverk · tæki"],
      ["merki-Kjarn27", "Kjarnaverk · merki"], ["thjonusta-Jarn29", "Járnverk · þjónusta"], ["tilbod-Jarn29", "Járnverk · tilboð"], ["services-GKRGQt-U", "Járnverk · síða"]
    ];
    var items = shots.map(function (s) {
      var d = document.createElement("figure");
      d.className = "sp-item";
      var im = document.createElement("img");
      im.src = "/assets/" + s[0] + ".webp"; im.alt = ""; im.decoding = "async"; im.loading = "lazy";
      var cap = document.createElement("figcaption");
      cap.textContent = s[1];
      d.appendChild(im); d.appendChild(cap);
      helix.appendChild(d);
      return d;
    });
    var N = items.length, STEP = 360 / N * 1.0;
    var w = 240, R = 380, dy = 30, drag = 0, vel = 0, dragging = false, smooth = null, turns = 1, S = 1, CAP = 26;
    var CAP = 26;
    function layout() {
      var sw = stage.clientWidth, sh = stage.clientHeight || 500;
      var narrow = sw < 760;
      if (narrow) {
        w = clamp(sw * 0.5, 140, 210);
        R = w * 0.98;
        dy = w * 0.2;
        turns = 1;
      } else {
        w = clamp(sw * 0.22, 170, 280);
        R = w * 1.6;
        dy = w * 0.17;
        turns = 1.1;
      }
      items.forEach(function (it) { it.style.setProperty("--w", w + "px"); });
      CAP = items[0].querySelector("figcaption").offsetHeight || 26;
      // Scale the whole helix so it fits the stage, both across and down.
      var ih = w * 0.625 + CAP;
      var halfW = R + w * 0.5, halfH = ((N - 1) * dy + ih) / 2;
      S = Math.min(1.15, (sw * 0.47) / halfW, (sh * 0.47) / halfH);
      if (!isFinite(S) || S <= 0) S = 1;
    }
    layout();
    onResize(stage, function () { layout(); render(true); });
    function target() {
      var p = RM ? 0.5 : stickyProgress(sec);
      return { base: -p * 360 * turns + drag, p: p };
    }
    function render(force) {
      var tg = target();
      if (smooth === null || RM || force) smooth = tg.base;
      else smooth = lerp(smooth, tg.base, 0.14);
      var base = smooth;
      var lift = (N - 1) * dy * (tg.p - 0.5) * 1.0;
      for (var i = 0; i < N; i++) {
        var it = items[i];
        var a = i * STEP + base;
        var y = i * dy - (N - 1) * dy / 2 - lift;
        it.style.transform = "rotateY(" + a.toFixed(2) + "deg) translateZ(" + R.toFixed(1) + "px) translateY(" + y.toFixed(1) + "px)";
        var c = Math.cos(a * Math.PI / 180);
        var depth = (c + 1) / 2;
        it.style.opacity = (0.12 + 0.88 * Math.pow(depth, 1.6)).toFixed(3);
        it.style.filter = depth < 0.6 ? "brightness(" + (0.45 + depth * 0.8).toFixed(3) + ")" : "";
      }
      helix.style.transform = "scale(" + S.toFixed(3) + ") translateZ(" + (-R * 0.35).toFixed(1) + "px) rotateX(-6deg)";
      return Math.abs(tg.base - smooth) > 0.05;
    }
    hDrag(stage, {
      start: function () { dragging = true; vel = 0; loop && loop.wake(); },
      move: function (dx) { var d = dx * 0.32; drag += d; vel = d; loop && loop.wake(); },
      end: function () { dragging = false; loop && loop.wake(); }
    });
    render(true);
    if (RM) { onScroll(function () { render(true); }); return; }
    var loop = null;
    onScroll(function () { loop && loop.wake(); });
    loop = visLoop(stage, function (t, dt) {
      if (!dragging && Math.abs(vel) > 0.02) { drag += vel; vel *= Math.pow(0.94, dt / 16.667); }
      var moving = render(false);
      if (!moving && !dragging && Math.abs(vel) <= 0.02) return false;
    });
    loop.wake();
  };

  /* 6. Particle wordmark */
  FX.particles = function (sec) {
    var c = sec.querySelector(".pt-canvas");
    var ptr = { x: -9999, y: -9999 };
    var P = [], ctx, W, H, svgUrl = null, gap = 4, intro = -1, userSeen = false;
    function build() {
      var f = fitCanvas(c); ctx = f.ctx; W = f.w; H = f.h;
      gap = W < 600 ? 3 : 4;
      var bw = Math.min(W * 0.82, 900), bh = bw * 800 / 2491;
      if (bh > H * 0.6) { bh = H * 0.6; bw = bh * 2491 / 800; }
      var off = document.createElement("canvas");
      off.width = Math.ceil(W); off.height = Math.ceil(H);
      var o = off.getContext("2d", { willReadFrequently: true });
      return loadImg(svgUrl).then(function (img) {
        o.drawImage(img, (W - bw) / 2, (H - bh) / 2, bw, bh);
        var data = o.getImageData(0, 0, off.width, off.height).data;
        var old = P; P = [];
        for (var y = 0; y < off.height; y += gap) {
          for (var x = 0; x < off.width; x += gap) {
            var k = (y * off.width + x) * 4;
            if (data[k + 3] < 128) continue;
            var col = "rgb(" + data[k] + "," + data[k + 1] + "," + data[k + 2] + ")";
            var q = old[P.length];
            P.push({ hx: x, hy: y, x: q ? q.x : (RM ? x : x + (Math.random() - 0.5) * W * 0.6), y: q ? q.y : (RM ? y : y + (Math.random() - 0.5) * H * 0.9), vx: 0, vy: 0, c: col });
          }
        }
        P.sort(function (a, b) { return a.c < b.c ? -1 : a.c > b.c ? 1 : 0; });
      });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var cur = "", s = Math.max(1.2, gap - 1.1);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (p.c !== cur) { cur = p.c; ctx.fillStyle = cur; }
        ctx.fillRect(p.x, p.y, s, s);
      }
    }
    function step(t) {
      var px = ptr.x, py = ptr.y;
      if (intro > 0 && !userSeen) {
        var k = (t - intro) / 2600;
        if (k < 1) { px = lerp(-40, W + 40, ease(k)); py = H / 2 + Math.sin(k * 6.28) * H * 0.12; }
        else intro = -1;
      }
      var R = W < 600 ? 50 : 80, R2 = R * R, moving = 0;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          var d = Math.sqrt(d2) || 1, f = (R - d) / R;
          p.vx += (dx / d) * f * 4.2; p.vy += (dy / d) * f * 4.2;
        }
        p.vx = (p.vx + (p.hx - p.x) * 0.05) * 0.85;
        p.vy = (p.vy + (p.hy - p.y) * 0.05) * 0.85;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.04 || Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > 0.1) moving++;
      }
      draw();
      return moving || intro > 0;
    }
    function setPtr(e) { var p = localPoint(c, e); ptr.x = p.x; ptr.y = p.y; userSeen = true; loop && loop.wake(); }
    c.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || ptr.down) setPtr(e); });
    c.addEventListener("pointerdown", function (e) { ptr.down = true; setPtr(e); });
    c.addEventListener("pointerleave", function () { ptr.x = ptr.y = -9999; });
    function up(e) { ptr.down = false; if (e.pointerType !== "mouse") setTimeout(function () { ptr.x = ptr.y = -9999; }, 300); }
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", function () { ptr.down = false; ptr.x = ptr.y = -9999; });
    var loop = null;
    fetch("/brand/wordmark.svg").then(function (r) { return r.text(); }).then(function (txt) {
      txt = txt.replace("<svg ", "<svg width=\"2491\" height=\"800\" ");
      svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt);
      return build();
    }).then(function () {
      if (RM) { draw(); return; }
      loop = visLoop(c, function (t) { return step(t); });
      once(c, 0.5, function () { if (!userSeen) intro = performance.now(); loop.wake(); });
      onResize(c, function () { build().then(function () { loop.wake(); }); });
    }).catch(function (err) { console.warn("particles", err); });
  };

  /* 7. Image accordion */
  FX.accordion = function (sec) {
    var panels = Array.prototype.slice.call(sec.querySelectorAll(".ac-p"));
    function open(p) { panels.forEach(function (q) { q.classList.toggle("is-open", q === p); }); }
    panels.forEach(function (p) {
      var a = p.querySelector("a");
      p.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") open(p); });
      a.addEventListener("focus", function () { var kb = true; try { kb = a.matches(":focus-visible"); } catch (err) { /* old browser */ } if (kb) open(p); });
      a.addEventListener("click", function (e) { if (!p.classList.contains("is-open")) { e.preventDefault(); open(p); } });
    });
  };

  /* 8. ASCII torus */
  FX.ascii = function (sec) {
    var box = sec.querySelector(".as");
    var c = sec.querySelector(".as-canvas");
    var CH = " .,:;+*xX#%@";
    var ctx, W, H, cols, rows, cw, chH, fsz;
    var A = 1.0, B = 0.3, vA = 0.00045, vB = 0.00028, dragV = 0, dragging = false, lx = 0, ly = 0;
    function setup() {
      var f = fitCanvas(c); ctx = f.ctx; W = f.w; H = f.h;
      fsz = W < 600 ? 10 : 14;
      ctx.font = "600 " + fsz + "px \"IBM Plex Mono\", ui-monospace, monospace";
      cw = ctx.measureText("M").width || fsz * 0.6;
      chH = fsz * 1.05;
      cols = Math.floor(W / cw); rows = Math.floor(H / chH);
      ctx.textBaseline = "top";
    }
    var palette = ["#4f6b14", "#5f8013", "#719912", "#84b20f", "#96c90d", "#a8dc0b", "#bfec3c", "#d6f77a", "#e9fcb0"];
    function frame() {
      var n = cols * rows, out = new Int8Array(n).fill(-1), zb = new Float32Array(n);
      var cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
      var K2 = 5, R1 = 1, R2 = 2;
      var K1 = Math.min(cols * cw, rows * chH * 0.95) * K2 * 0.46 / (R1 + R2);
      for (var th = 0; th < 6.283; th += 0.035) {
        var ct = Math.cos(th), st = Math.sin(th);
        for (var ph = 0; ph < 6.283; ph += 0.01) {
          var cp = Math.cos(ph), sp = Math.sin(ph);
          var cx = R2 + R1 * ct, cy = R1 * st;
          var x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB;
          var y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
          var z = K2 + cA * cx * sp + cy * sA;
          var oz = 1 / z;
          var xp = Math.floor((W / 2 + K1 * oz * x) / cw);
          var yp = Math.floor((H / 2 - K1 * oz * y * 1.0) / chH);
          if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;
          var L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
          var idx = xp + yp * cols;
          if (L > 0 && oz > zb[idx]) { zb[idx] = oz; out[idx] = clamp(1 + Math.floor(L * 7.5), 1, 11); }
        }
      }
      ctx.clearRect(0, 0, W, H);
      var nb = palette.length;
      for (var b = 0; b < nb; b++) {
        ctx.fillStyle = palette[b];
        for (var j = 0; j < n; j++) {
          var v = out[j];
          if (v < 1 || Math.min(nb - 1, Math.floor((v - 1) * nb / 11)) !== b) continue;
          ctx.fillText(CH[v], (j % cols) * cw, Math.floor(j / cols) * chH);
        }
      }
    }
    setup();
    onResize(box, function () { setup(); frame(); });
    if (document.fonts && document.fonts.load) document.fonts.load("600 14px \"IBM Plex Mono\"").then(function () { setup(); frame(); }, function () {});
    hDrag(box, {
      start: function () { dragging = true; },
      move: function (dx, e) {
        B += dx * 0.01;
        dragV = dx * 0.00025;
        if (RM) frame(); else loop && loop.wake();
      },
      end: function () { dragging = false; }
    });
    if (RM) { frame(); return; }
    var loop = visLoop(box, function (t, dt) {
      if (!dragging) { A += vA * dt; B += vB * dt + dragV * dt; dragV *= Math.pow(0.95, dt / 16.667); }
      frame();
    });
  };

  /* 9. 3D parallax */
  FX.parallax = function (sec) {
    var box = sec.querySelector(".px");
    var layers = Array.prototype.slice.call(box.querySelectorAll(".px-l")).map(function (el) {
      return { el: el, d: parseFloat(el.getAttribute("data-depth")) || 0 };
    });
    var tx = 0, ty = 0, mx = 0, my = 0, userSeen = false, intro = -1, touchT = 0;
    function setPtr(e) { var p = localPoint(box, e); tx = (p.x / p.w) * 2 - 1; ty = (p.y / p.h) * 2 - 1; userSeen = true; loop && loop.wake(); }
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") setPtr(e); });
    box.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") { setPtr(e); touchT = performance.now(); } });
    box.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" && touchT) setPtr(e); });
    box.addEventListener("pointerup", function () { touchT = 0; });
    box.addEventListener("pointerleave", function () { tx = 0; ty = 0; });
    function apply(sy) {
      var amp = box.clientWidth < 600 ? 16 : 32;
      layers.forEach(function (l) {
        var x = -mx * l.d * amp, y = -my * l.d * amp * 0.7 + sy * l.d * -60;
        l.el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
      });
    }
    var loop = null;
    if (RM) { apply(0); return; }
    once(box, 0.5, function () { if (!userSeen) intro = performance.now(); loop && loop.wake(); });
    loop = visLoop(box, function (t, dt) {
      var gx = tx, gy = ty;
      if (intro > 0 && !userSeen) {
        var k = (t - intro) / 4200;
        if (k < 1) { var s = Math.sin(k * Math.PI); gx = Math.sin(k * Math.PI * 2) * 0.7 * s; gy = Math.cos(k * Math.PI * 2) * 0.35 * s; }
        else intro = -1;
      }
      mx = damp(mx, gx, 0.07, dt); my = damp(my, gy, 0.07, dt);
      var r = box.getBoundingClientRect();
      var sy = clamp((r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight, -1, 1);
      apply(sy);
    });
  };

  /* 10. Dither explosion */
  FX.dither = function (sec) {
    var box = sec.querySelector(".dt");
    var c = sec.querySelector(".dt-canvas");
    var btn = sec.querySelector(".dt-btn");
    var ctx, W, H, cell, P = [], state = "home", t0 = 0, loop = null, autoDone = false;
    var LIME = "#a2df0b";
    function build() {
      var f = fitCanvas(c); ctx = f.ctx; W = f.w; H = f.h;
      var mobile = W < 600;
      var src = mobile ? "/assets/mobile-Thruman28.webp" : "/assets/hero-Thruman28.webp";
      return loadImg(src).then(function (img) {
        var cols = mobile ? 96 : 200;
        cell = W / cols;
        var rows = Math.ceil(H / cell);
        var off = document.createElement("canvas");
        off.width = cols; off.height = rows;
        var o = off.getContext("2d", { willReadFrequently: true });
        var ir = img.naturalWidth / img.naturalHeight, cr = cols / rows, sw, sh, sx, sy;
        if (ir > cr) { sh = img.naturalHeight; sw = sh * cr; sx = (img.naturalWidth - sw) / 2; sy = 0; }
        else { sw = img.naturalWidth; sh = sw / cr; sx = 0; sy = 0; }
        o.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
        var d = o.getImageData(0, 0, cols, rows).data;
        var g = new Float32Array(cols * rows);
        for (var i = 0; i < g.length; i++) {
          var l = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
          g[i] = clamp((l - 0.5) * 1.35 + 0.5, 0, 1);
        }
        P = [];
        for (var y = 0; y < rows; y++) {
          for (var x = 0; x < cols; x++) {
            var k = y * cols + x, v = g[k], on = v > 0.5 ? 1 : 0, err = v - on;
            if (x + 1 < cols) g[k + 1] += err * 7 / 16;
            if (y + 1 < rows) {
              if (x > 0) g[k + cols - 1] += err * 3 / 16;
              g[k + cols] += err * 5 / 16;
              if (x + 1 < cols) g[k + cols + 1] += err * 1 / 16;
            }
            if (on) P.push({ hx: x * cell, hy: y * cell, x: x * cell, y: y * cell, vx: 0, vy: 0, dl: 0 });
          }
        }
        state = "home";
        draw();
      });
    }
    function draw() {
      ctx.fillStyle = "#0c0e0d";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = LIME;
      var s = Math.max(1, cell * 0.86);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        ctx.fillRect(Math.round(p.x / cell) * cell, Math.round(p.y / cell) * cell, s, s);
      }
    }
    function burst(ox, oy) {
      if (!P.length) return;
      if (ox == null) { ox = W / 2; oy = H / 2; }
      for (var i = 0; i < P.length; i++) {
        var p = P[i], dx = p.hx - ox, dy = p.hy - oy, d = Math.hypot(dx, dy) || 1;
        var sp = (RM ? 4 : 7) + Math.random() * (RM ? 6 : 15);
        p.vx = (dx / d) * sp + (Math.random() - 0.5) * 3;
        p.vy = (dy / d) * sp + (Math.random() - 0.5) * 3 - 2;
        p.dl = Math.random() * 260;
      }
      state = "out"; t0 = performance.now();
      if (loop) loop.wake();
    }
    function step(t, dt) {
      if (state === "home") return false;
      var el = t - t0, moving = 0, f = dt / 16.667;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (el < 750) { p.x += p.vx * f; p.y += p.vy * f; p.vx *= Math.pow(0.93, f); p.vy = p.vy * Math.pow(0.93, f) + 0.12 * f; moving++; }
        else if (el > 750 + p.dl) {
          p.vx = (p.vx + (p.hx - p.x) * 0.06 * f) * Math.pow(0.78, f);
          p.vy = (p.vy + (p.hy - p.y) * 0.06 * f) * Math.pow(0.78, f);
          p.x += p.vx * f; p.y += p.vy * f;
          if (Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > 0.3) moving++; else { p.x = p.hx; p.y = p.hy; }
        } else moving++;
      }
      draw();
      if (!moving) { state = "home"; return false; }
    }
    box.addEventListener("click", function (e) {
      if (e.target === btn) return;
      var p = localPoint(c, e);
      burst(p.x, p.y);
    });
    btn.addEventListener("click", function () { burst(); });
    build().then(function () {
      loop = visLoop(box, step);
      onResize(box, function () { build(); });
      if (RM) return;
      once(box, 0.6, function () { autoDone = true; setTimeout(function () { burst(); }, 450); });
    }).catch(function (err) { console.warn("dither", err); });
  };

  /* 11. Magnetic buttons + cursor follower */
  FX.magnetic = function (sec) {
    var box = sec.querySelector(".mg");
    var cur = box.querySelector(".mg-cursor");
    var btns = Array.prototype.slice.call(box.querySelectorAll(".mg-btn")).map(function (el) {
      return { el: el, label: el.querySelector("span"), x: 0, y: 0, tx: 0, ty: 0 };
    });
    if (RM || !FINE) return;
    box.classList.add("has-cursor");
    var m = { x: 0, y: 0, cx: 0, cy: 0, in: false };
    var loop = null;
    function pt(e) { var p = localPoint(box, e); return p; }
    box.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var p = pt(e);
      m.x = p.x; m.y = p.y;
      if (!m.in) { m.cx = m.x; m.cy = m.y; }
      m.in = true;
      cur.classList.add("is-on");
      var big = false;
      btns.forEach(function (b) {
        var r = b.el.getBoundingClientRect(), br = box.getBoundingClientRect();
        var bx = r.left - br.left + r.width / 2 - b.x, by = r.top - br.top + r.height / 2 - b.y;
        var dx = m.x - bx, dy = m.y - by, d = Math.hypot(dx, dy);
        var range = Math.max(r.width, r.height) * 0.5 + 90;
        if (d < range) {
          var f = 1 - d / range;
          b.tx = dx * 0.38 * (0.4 + f * 0.6); b.ty = dy * 0.5 * (0.4 + f * 0.6);
          if (Math.abs(m.x - (bx + b.x)) < r.width / 2 + 6 && Math.abs(m.y - (by + b.y)) < r.height / 2 + 6) big = true;
        } else { b.tx = 0; b.ty = 0; }
      });
      cur.classList.toggle("is-big", big);
      loop.wake();
    });
    box.addEventListener("pointerleave", function () {
      m.in = false; cur.classList.remove("is-on", "is-big");
      btns.forEach(function (b) { b.tx = 0; b.ty = 0; });
      loop.wake();
    });
    loop = visLoop(box, function (t, dt) {
      var moving = false;
      m.cx = damp(m.cx, m.x, 0.22, dt); m.cy = damp(m.cy, m.y, 0.22, dt);
      cur.style.transform = "translate3d(" + m.cx.toFixed(1) + "px," + m.cy.toFixed(1) + "px,0)";
      btns.forEach(function (b) {
        b.x = damp(b.x, b.tx, 0.16, dt); b.y = damp(b.y, b.ty, 0.16, dt);
        if (Math.abs(b.x - b.tx) + Math.abs(b.y - b.ty) > 0.05) moving = true;
        b.el.style.transform = "translate3d(" + b.x.toFixed(2) + "px," + b.y.toFixed(2) + "px,0)";
        b.label.style.transform = "translate3d(" + (b.x * 0.35).toFixed(2) + "px," + (b.y * 0.35).toFixed(2) + "px,0)";
      });
      if (!moving && Math.abs(m.cx - m.x) + Math.abs(m.cy - m.y) < 0.1) return false;
    });
  };

  /* 12. Text scramble */
  FX.scramble = function (sec) {
    var box = sec.querySelector(".sc");
    var out = box.querySelector(".sc-text span");
    var btn = box.querySelector(".sc-btn");
    var TEXT = out.textContent;
    var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$?!*+<>/";
    var raf = 0;
    function render(chars) {
      out.textContent = "";
      var span = null, cls = null;
      chars.forEach(function (c) {
        if (!span || c.r !== cls) { span = document.createElement("span"); cls = c.r; if (c.r) span.className = "sc-r"; out.appendChild(span); }
        span.textContent += c.c;
      });
    }
    function run() {
      cancelAnimationFrame(raf);
      if (RM) { out.textContent = TEXT; return; }
      var t0 = performance.now(), n = TEXT.length;
      var plan = [];
      for (var i = 0; i < n; i++) plan.push({ start: 150 + i * 45 + Math.random() * 120, end: 650 + i * 55 + Math.random() * 250 });
      var lastSwap = 0, rnd = [];
      function tick(t) {
        var el = t - t0, done = true, chars = [];
        if (t - lastSwap > 45) { lastSwap = t; for (var j = 0; j < n; j++) rnd[j] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; }
        for (var i = 0; i < n; i++) {
          var ch = TEXT[i];
          if (ch === " ") { chars.push({ c: " ", r: false }); continue; }
          if (el >= plan[i].end) chars.push({ c: ch, r: false });
          else { done = false; chars.push({ c: el < plan[i].start ? (rnd[i] || GLYPHS[i % GLYPHS.length]) : (rnd[i] || ch), r: true }); }
        }
        render(chars);
        if (!done) raf = requestAnimationFrame(tick);
        else out.textContent = TEXT;
      }
      raf = requestAnimationFrame(tick);
    }
    // Placeholder: random glyphs until it runs.
    if (!RM) render(TEXT.split("").map(function (ch, i) { return { c: ch === " " ? " " : GLYPHS[(i * 7) % GLYPHS.length], r: true }; }));
    var started = false;
    once(box, 0.55, function () { started = true; setTimeout(run, 250); });
    btn.addEventListener("click", function () { started = true; run(); });
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && started) run(); });
  };

  /* 13. Spotlight reveal */
  FX.spotlight = function (sec) {
    var box = sec.querySelector(".sl");
    var x = 0.5, y = 0.5, tx = 0.5, ty = 0.5, r = 0, tr = 0, userSeen = false, intro = -1, loop = null;
    function radius() { return clamp(box.clientWidth * 0.17, 90, 200); }
    function apply() {
      box.style.setProperty("--x", (x * 100).toFixed(2) + "%");
      box.style.setProperty("--y", (y * 100).toFixed(2) + "%");
      box.style.setProperty("--r", r.toFixed(1) + "px");
    }
    function setPtr(e) { var p = localPoint(box, e); tx = p.x / p.w; ty = p.y / p.h; tr = radius(); userSeen = true; box.classList.add("is-on"); loop && loop.wake(); }
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.buttons || down) setPtr(e); });
    var down = false;
    box.addEventListener("pointerdown", function (e) { down = true; setPtr(e); });
    box.addEventListener("pointerup", function (e) { down = false; if (e.pointerType !== "mouse") { tr = 0; box.classList.remove("is-on"); loop && loop.wake(); } });
    box.addEventListener("pointercancel", function () { down = false; });
    box.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { tr = 0; box.classList.remove("is-on"); loop && loop.wake(); } });
    apply();
    if (RM) { x = 0.62; y = 0.5; r = radius(); apply(); box.classList.add("is-on"); return; }
    once(box, 0.5, function () { if (!userSeen) intro = performance.now(); loop && loop.wake(); });
    loop = visLoop(box, function (t, dt) {
      if (intro > 0 && !userSeen) {
        var k = (t - intro) / 5200;
        if (k < 1) {
          tx = 0.5 + Math.cos(k * Math.PI * 2 - 1.2) * 0.28; ty = 0.5 + Math.sin(k * Math.PI * 2 - 1.2) * 0.22;
          tr = radius() * Math.sin(Math.min(1, k * 1.15) * Math.PI);
          box.classList.toggle("is-on", tr > 4);
        } else { intro = -1; tr = 0; box.classList.remove("is-on"); }
      }
      x = damp(x, tx, 0.18, dt); y = damp(y, ty, 0.18, dt); r = damp(r, tr, 0.12, dt);
      apply();
      if (intro <= 0 && Math.abs(x - tx) + Math.abs(y - ty) < 0.001 && Math.abs(r - tr) < 0.2) return false;
    });
  };

  /* 14. 3D tilt cards */
  FX.tilt = function (sec) {
    var cards = Array.prototype.slice.call(sec.querySelectorAll(".tl-card"));
    var armed = null;
    cards.forEach(function (card) {
      var inner = card.querySelector(".tl-in");
      var touchUsed = false;
      // On touch, the first tap tilts the card; the second tap opens the project.
      card.querySelector("a").addEventListener("click", function (e) {
        if (!touchUsed) return;
        touchUsed = false;
        if (armed !== card) { e.preventDefault(); armed = card; }
      });
      var rx = 0, ry = 0, trx = 0, trry = 0, raf = 0, hot = false;
      var MAX = 12;
      function frame() {
        raf = 0;
        rx = lerp(rx, trx, 0.14); ry = lerp(ry, trry, 0.14);
        inner.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        if (Math.abs(rx - trx) + Math.abs(ry - trry) > 0.02) raf = requestAnimationFrame(frame);
        else if (!hot) inner.style.transform = "";
      }
      function wake() { if (!raf) raf = requestAnimationFrame(frame); }
      function move(e) {
        var p = localPoint(inner, e);
        var nx = clamp(p.x / p.w, 0, 1), ny = clamp(p.y / p.h, 0, 1);
        trry = (nx - 0.5) * 2 * MAX; trx = -(ny - 0.5) * 2 * MAX;
        inner.style.setProperty("--gx", (nx * 100).toFixed(1) + "%");
        inner.style.setProperty("--gy", (ny * 100).toFixed(1) + "%");
        wake();
      }
      function enter() { hot = true; card.classList.add("is-hot"); }
      function leave() { hot = false; card.classList.remove("is-hot"); trx = 0; trry = 0; wake(); }
      if (RM) return;
      card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { enter(); move(e); } });
      var down = false;
      card.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") { down = true; touchUsed = true; enter(); move(e); } });
      card.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || down) move(e); });
      card.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") leave(); });
      card.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") { down = false; setTimeout(leave, 250); } });
      card.addEventListener("pointercancel", function () { down = false; leave(); });
    });
  };

  /* 15. Horizontal scroll */
  FX.horizontal = function (sec) {
    var view = sec.querySelector(".hz-view");
    var track = sec.querySelector(".hz-track");
    var bar = sec.querySelector(".hz-bar");
    if (RM) return;
    var max = 0, drag = 0, vel = 0, dragging = false, cur = 0, loop = null;
    function measure() { max = Math.max(0, track.scrollWidth - view.clientWidth); }
    measure();
    onResize(view, function () { measure(); loop && loop.wake(); });
    setTimeout(measure, 800);
    function target() { return clamp(stickyProgress(sec) * max + drag, 0, max); }
    function frame(dt) {
      if (!dragging && Math.abs(vel) > 0.05) { drag += vel; vel *= Math.pow(0.92, dt / 16.667); }
      var tg = target();
      cur = damp(cur, tg, 0.16, dt);
      if (Math.abs(cur - tg) < 0.1) cur = tg;
      track.style.transform = "translate3d(" + (-cur).toFixed(2) + "px,0,0)";
      bar.style.setProperty("--hp", (max ? cur / max : 0).toFixed(4));
      return !(cur === tg && (dragging || Math.abs(vel) <= 0.05));
    }
    loop = visLoop(sec, function (t, dt) { return frame(dt); });
    onScroll(function () { loop.wake(); });
    hDrag(view, {
      start: function () { dragging = true; vel = 0; loop.wake(); },
      move: function (dx) { drag -= dx; vel = -dx; loop.wake(); },
      end: function () { dragging = false; loop.wake(); }
    });
    // Don't navigate when the drag ended on a card.
    var moved = 0;
    view.addEventListener("pointerdown", function () { moved = 0; });
    view.addEventListener("pointermove", function (e) { if (e.buttons) moved += Math.abs(e.movementX || 0); });
    view.addEventListener("click", function (e) { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  };

  /* 16. Infinite marquee */
  FX.marquee = function (sec) {
    var rows = Array.prototype.slice.call(sec.querySelectorAll(".mq-row"));
    var names = ["Draumabílar", "Kjarnaverk", "Þruman", "Járnverk"];
    var SPARK = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><path d="M12 0c.6 6.6 5.4 11.4 12 12-6.6.6-11.4 5.4-12 12-.6-6.6-5.4-11.4-12-12C6.6 11.4 11.4 6.6 12 0z" fill="currentColor"/></svg>';
    var tracks = rows.map(function (row, ri) {
      var track = row.querySelector(".mq-track");
      var html = "";
      for (var k = 0; k < 2; k++) {
        html += '<span class="mq-item">';
        for (var j = 0; j < 4; j++) html += "<span>" + names[(j + ri) % 4] + "</span><i>" + SPARK + "</i>";
        html += "</span>";
      }
      track.innerHTML = html;
      return { row: row, track: track, x: 0, w: 0, dir: ri ? -1 : 1, speed: ri ? 0.7 : 1, copies: 2 };
    });
    function measure() {
      tracks.forEach(function (t) {
        var item = t.track.firstElementChild;
        t.w = item.getBoundingClientRect().width;
        // Make sure the track is wider than the viewport plus one item.
        var need = Math.ceil((window.innerWidth + t.w) / t.w) + 1;
        while (t.copies < need) { t.track.appendChild(item.cloneNode(true)); t.copies++; }
      });
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    onResize(sec, measure);
    if (RM) return;
    var lastY = window.scrollY, scrollDir = 1, boost = 0, hover = false, curDir = 1;
    onScroll(function () {
      var y = window.scrollY, d = y - lastY;
      if (Math.abs(d) > 1) scrollDir = d > 0 ? 1 : -1;
      boost = Math.min(6, boost + Math.abs(d) * 0.06);
      lastY = y;
      loop.wake();
    });
    sec.querySelector(".mq").addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    sec.querySelector(".mq").addEventListener("pointerleave", function () { hover = false; loop.wake(); });
    var rate = 1;
    var loop = visLoop(sec, function (t, dt) {
      var f = dt / 16.667;
      rate = damp(rate, hover ? 0 : 1, 0.08, dt);
      curDir = damp(curDir, scrollDir, 0.05, dt);
      boost *= Math.pow(0.94, f);
      tracks.forEach(function (tr) {
        if (!tr.w) return;
        tr.x -= (0.9 + boost) * tr.speed * tr.dir * curDir * rate * f;
        tr.x = ((tr.x % tr.w) + tr.w) % tr.w - tr.w;
        tr.track.style.transform = "translate3d(" + tr.x.toFixed(2) + "px,0,0)";
      });
      if (hover && rate < 0.01) return false;
    });
  };

  /* 17. SVG line drawing on scroll */
  FX.draw = function (sec) {
    var paths = Array.prototype.slice.call(sec.querySelectorAll(".dw-p"));
    var dw = sec.querySelector(".dw");
    var lens = paths.map(function (p) { var l = p.getTotalLength(); p.style.strokeDasharray = l + " " + l; return l; });
    function set(p) {
      var n = paths.length, span = 0.8 / n, each = span * 2.2;
      paths.forEach(function (el, i) {
        var s = i * span;
        var k = clamp((p - s) / each, 0, 1);
        el.style.strokeDashoffset = (lens[i] * (1 - k)).toFixed(2);
      });
      var f = ease((p - 0.82) / 0.16);
      dw.style.setProperty("--f", f.toFixed(3));
      dw.style.setProperty("--dp", p.toFixed(4));
      paths.forEach(function (el) { el.style.opacity = (1 - f).toFixed(3); });
    }
    if (RM) { set(1); return; }
    function upd() { set(ease((stickyProgress(sec) - 0.04) / 0.9)); }
    onScroll(upd);
    upd();
  };

  /* 18. Glitch text */
  FX.glitch = function (sec) {
    var box = sec.querySelector(".gl");
    if (RM) return;
    var timer = 0, busy = false;
    function go() {
      if (busy) return;
      busy = true;
      box.classList.remove("is-glitch");
      void box.offsetWidth;
      box.classList.add("is-glitch");
      setTimeout(function () { box.classList.remove("is-glitch"); busy = false; }, 520);
    }
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") go(); });
    box.addEventListener("pointerdown", go);
    box.addEventListener("focus", go);
    box.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    var vis = false;
    new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; }).observe(box);
    setInterval(function () { if (vis && !document.hidden) go(); }, 4200);
    once(box, 0.6, function () { setTimeout(go, 500); });
  };

  /* 19. Aurora / gradient mesh */
  FX.aurora = function (sec) {
    var box = sec.querySelector(".au");
    var c = box.querySelector(".au-canvas");
    var ctx = c.getContext("2d");
    var W = 0, H = 0, SC = 0.25;
    function size() {
      W = box.clientWidth; H = box.clientHeight;
      c.width = Math.max(1, Math.round(W * SC)); c.height = Math.max(1, Math.round(H * SC));
    }
    size();
    onResize(box, function () { size(); draw(performance.now()); });
    var blobs = [
      { c: "162,223,11", x: 0.25, y: 0.45, r: 0.55, sx: 0.00021, sy: 0.00017, p: 0.0, a: 0.55 },
      { c: "60,190,150", x: 0.65, y: 0.35, r: 0.5, sx: 0.00016, sy: 0.00023, p: 1.7, a: 0.5 },
      { c: "120,110,220", x: 0.8, y: 0.75, r: 0.45, sx: 0.00019, sy: 0.00014, p: 3.1, a: 0.38 },
      { c: "201,209,216", x: 0.4, y: 0.8, r: 0.4, sx: 0.00013, sy: 0.0002, p: 4.6, a: 0.22 }
    ];
    var mx = 0, my = 0, tmx = 0, tmy = 0;
    function draw(t) {
      var w = c.width, h = c.height;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#0a0c0b";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      blobs.forEach(function (b, i) {
        var x = (b.x + Math.sin(t * b.sx + b.p) * 0.18 + mx * (0.05 + i * 0.02)) * w;
        var y = (b.y + Math.cos(t * b.sy + b.p * 1.3) * 0.2 + my * (0.06 + i * 0.015)) * h;
        var r = b.r * Math.max(w, h) * 0.75;
        var g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(" + b.c + "," + b.a + ")");
        g.addColorStop(1, "rgba(" + b.c + ",0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
    }
    function setPtr(e) { var p = localPoint(box, e); tmx = (p.x / p.w) * 2 - 1; tmy = (p.y / p.h) * 2 - 1; loop && loop.wake(); }
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.buttons) setPtr(e); });
    box.addEventListener("pointerdown", setPtr);
    box.addEventListener("pointerleave", function () { tmx = 0; tmy = 0; });
    var loop = null;
    if (RM) { draw(0); return; }
    var last = 0;
    loop = visLoop(box, function (t, dt) {
      mx = damp(mx, tmx, 0.05, dt); my = damp(my, tmy, 0.05, dt);
      if (t - last < 32) return;
      last = t;
      draw(t);
    });
  };

  /* 20. Split-text reveal */
  FX.split = function (sec) {
    var p = sec.querySelector(".sp-text");
    var words = p.textContent.trim().split(/\s+/);
    p.textContent = "";
    var spans = words.map(function (w, i) {
      var o = document.createElement("span");
      o.className = "sp-w";
      var s = document.createElement("span");
      s.textContent = w;
      o.appendChild(s);
      p.appendChild(o);
      if (i < words.length - 1) p.appendChild(document.createTextNode(" "));
      return s;
    });
    p.classList.add("is-split");
    if (RM) { spans.forEach(function (s) { s.style.setProperty("--wp", "1"); }); return; }
    function upd() {
      var r = p.getBoundingClientRect(), vh = window.innerHeight;
      var prog = clamp((vh * 0.88 - r.top) / (vh * 0.42 + r.height * 0.5), 0, 1);
      var n = spans.length;
      spans.forEach(function (s, i) {
        var k = clamp(prog * (n + 4) - i, 0, 1);
        s.style.setProperty("--wp", ease(k).toFixed(3));
      });
    }
    onScroll(upd);
    upd();
  };

  // Lazy start: each effect wakes when it comes near the screen.
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var fn = FX[e.target.getAttribute("data-fx")];
      if (!fn) return;
      try { fn(e.target); e.target.setAttribute("data-ready", "1"); } catch (err) { console.warn(err); }
    });
  }, { rootMargin: "300px 0px" });
  Array.prototype.forEach.call(document.querySelectorAll("[data-fx]"), function (s) { io.observe(s); });
})();
