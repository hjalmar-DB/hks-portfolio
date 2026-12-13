/* Wobo: tíu vefbrellur (tilraunasíða, /demo/effektar/). Vanilla JS, ekkert ytra safn. */
(function () {
  "use strict";
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  if (RM) { var n = document.querySelector(".fx-rm"); if (n) n.hidden = false; }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function onScroll(fn) {
    var q = false;
    function h() { if (q) return; q = true; requestAnimationFrame(function () { q = false; fn(); }); }
    window.addEventListener("scroll", h, { passive: true });
    window.addEventListener("resize", h);
  }
  function stickyProgress(sec) {
    var r = sec.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return span <= 0 ? 0 : clamp(-r.top / span, 0, 1);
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
  function fitCanvas(c) {
    var w = c.clientWidth, h = c.clientHeight;
    c.width = Math.max(1, Math.round(w * DPR));
    c.height = Math.max(1, Math.round(h * DPR));
    var ctx = c.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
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

  var FX = {};

  /* 1. Exploded view */
  FX.explode = function (sec) {
    var obj = sec.querySelector(".ex-obj");
    if (RM) { obj.style.setProperty("--p", "1"); return; }
    function upd() {
      var p = stickyProgress(sec);
      var e = clamp((p - 0.12) / 0.6, 0, 1);
      e = e * e * (3 - 2 * e);
      obj.style.setProperty("--p", e.toFixed(4));
    }
    onScroll(upd);
    upd();
  };

  /* 2. Before/after slider */
  FX.beforeafter = function (sec) {
    var ba = sec.querySelector(".ba");
    var pos = 50, drag = false;
    function set(v) {
      pos = clamp(v, 0, 100);
      ba.style.setProperty("--x", pos.toFixed(2) + "%");
      ba.setAttribute("aria-valuenow", String(Math.round(pos)));
    }
    function fromEv(e) { var p = localPoint(ba, e); set((p.x / p.w) * 100); }
    ba.addEventListener("pointerdown", function (e) {
      drag = true;
      try { ba.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      fromEv(e);
    });
    ba.addEventListener("pointermove", function (e) { if (drag) fromEv(e); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      ba.addEventListener(t, function () { drag = false; });
    });
    ba.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 10 : 4;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { set(pos - step); e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { set(pos + step); e.preventDefault(); }
      if (e.key === "Home") { set(0); e.preventDefault(); }
      if (e.key === "End") { set(100); e.preventDefault(); }
    });
    ba.__set = set;
    if (RM) return;
    // A short hint so people see it moves.
    var t0 = 0, keys = [50, 28, 72, 50];
    function hint(t) {
      if (drag) return;
      if (!t0) t0 = t;
      var k = (t - t0) / 700;
      var i = Math.floor(k);
      if (i >= keys.length - 1) { set(50); return; }
      var f = k - i; f = f * f * (3 - 2 * f);
      set(lerp(keys[i], keys[i + 1], f));
      requestAnimationFrame(hint);
    }
    setTimeout(function () { requestAnimationFrame(hint); }, 500);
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
        var far = !lastP || Math.hypot(p.x - lastP.x, p.y - lastP.y) > 28;
        if (t - lastAdd > 70 && far) { addWave(mouse.x, mouse.y, 1); lastAdd = t; lastP = p; }
        loop.wake();
      }
      box.addEventListener("pointermove", move);
      box.addEventListener("pointerdown", function (e) { move(e); addWave(mouse.x, mouse.y, 1.6); });
      box.addEventListener("pointerleave", function () { hoverT = 0; });
      box.addEventListener("pointercancel", function () { hoverT = 0; });
      var idleT = 0;
      var loop = visLoop(box, function (t, dt) {
        hover = lerp(hover, hoverT, 0.08);
        idleT += dt;
        if (hoverT === 0 && idleT > 2200) { // gentle drop when nobody touches it
          idleT = 0;
          addWave(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5, 0.8);
        }
        if (hoverT) idleT = 0;
        gl.uniform2f(U.R, c.width, c.height);
        gl.uniform2f(U.M, mouse.x, mouse.y);
        gl.uniform1f(U.H, hover);
        gl.uniform1f(U.N, now());
        gl.uniform4fv(U.W, waves);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
      addWave(0.5, 0.5, 1.2);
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
    var N = 11, blobs = [];
    for (var i = 0; i < N; i++) {
      var el = document.createElementNS(NS, "circle");
      g.appendChild(el);
      blobs.push({ el: el, x: 0, y: 0, vx: 0, vy: 0, r: 0, t: (i + 1) / N, k: lerp(0.09, 0.022, i / (N - 1)) });
    }
    var drips = [];
    for (var d = 0; d < 4; d++) {
      var de = document.createElementNS(NS, "circle");
      g.appendChild(de);
      drips.push({ el: de, x: 0, y: 0, vy: 0, r: 0, life: -Math.random() * 3000 });
    }
    var ptr = { x: 0, y: 0, on: false, last: -1e9 }, scale = 1;
    function size() {
      W = box.clientWidth; H = box.clientHeight;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      blobs.forEach(function (b) { b.x = W / 2; b.y = H / 2; });
    }
    size();
    onResize(box, size);
    function setPtr(e) { var p = localPoint(box, e); ptr.x = p.x; ptr.y = p.y; ptr.on = true; ptr.last = performance.now(); }
    box.addEventListener("pointermove", setPtr);
    box.addEventListener("pointerdown", setPtr);
    box.addEventListener("pointerleave", function () { ptr.on = false; });
    box.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { ptr.on = false; }, 700); });
    box.addEventListener("pointercancel", function () { ptr.on = false; });
    function draw(t) {
      var cx = W / 2, cy = H / 2;
      var px = ptr.x, py = ptr.y, active = ptr.on;
      if (!RM && !active && t - ptr.last > 2500) { // idle: an invisible finger circles the button
        var a = t / 1400;
        px = cx + Math.cos(a) * Math.min(W * 0.36, 260);
        py = cy + Math.sin(a * 1.3) * Math.min(H * 0.34, 140);
        active = true;
      }
      var hx = clamp(px, cx - BW / 2 + BH / 2, cx + BW / 2 - BH / 2);
      var dx = px - hx, dy = py - cy, dist = Math.hypot(dx, dy) || 1;
      var inside = Math.abs(px - cx) < BW / 2 && Math.abs(py - cy) < BH / 2;
      var reach = active && !inside && dist < 330 ? 1 : 0;
      var ex = hx + (dx / dist) * (BH / 2 - 6), ey = cy + (dy / dist) * (BH / 2 - 6);
      var len = Math.min(dist - BH / 2 + 6, 220);
      scale = lerp(scale, inside && active ? 1.08 : 1, 0.15);
      var bw = BW * scale, bh = BH * scale;
      pill.setAttribute("x", (cx - bw / 2).toFixed(1));
      pill.setAttribute("y", (cy - bh / 2).toFixed(1));
      pill.setAttribute("width", bw.toFixed(1));
      pill.setAttribute("height", bh.toFixed(1));
      pill.setAttribute("rx", (bh / 2).toFixed(1));
      blobs.forEach(function (b, i) {
        var tx, ty, tr;
        if (reach) {
          var s = b.t * len;
          var wob = Math.sin(t / 220 + i) * 5 * b.t;
          tx = ex + (dx / dist) * s - (dy / dist) * wob;
          ty = ey + (dy / dist) * s + (dx / dist) * wob;
          tr = lerp(24, 9, b.t) * (1 + 0.15 * Math.sin(t / 300 + i * 1.7));
        } else {
          var ang = i * 2.4 + t / 900;
          tx = cx + Math.cos(ang) * (BW / 2 - BH / 2) * 0.8;
          ty = cy + Math.sin(ang) * 10;
          tr = 20;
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
        if (dr.life < 16 * 2) { dr.x = cx + (Math.random() - 0.5) * (BW - BH); dr.y = cy + BH / 2 - 8; dr.vy = 0; dr.r = 9 + Math.random() * 5; }
        dr.vy += 0.05; dr.y += dr.vy; dr.r *= 0.992;
        if (dr.y > cy + 150 || dr.r < 3) dr.life = -1500 - Math.random() * 3000;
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
      d.style.margin = "0";
      var im = document.createElement("img");
      im.src = "/assets/" + s[0] + ".webp"; im.alt = s[1]; im.decoding = "async"; im.loading = "lazy";
      var cap = document.createElement("span");
      cap.textContent = s[1];
      d.appendChild(im); d.appendChild(cap);
      helix.appendChild(d);
      return d;
    });
    var STEP = 36, w = 240, R = 380, dy = 30, rot = 0, drag = 0, vel = 0, dragging = false, lastX = 0;
    function layout() {
      var sw = stage.clientWidth;
      w = clamp(sw * 0.26, 150, 270);
      R = Math.min(w * 1.75, sw * 0.62);
      dy = w * 0.13;
      helix.style.setProperty("--w", w + "px");
      items.forEach(function (it) { it.style.setProperty("--w", w + "px"); });
    }
    layout();
    onResize(stage, layout);
    function render() {
      var p = RM ? 0 : stickyProgress(sec);
      var base = -p * 360 * 1.15 + drag;
      var lift = (items.length - 1) * dy * (p - 0.5);
      items.forEach(function (it, i) {
        var a = i * STEP + base;
        var y = i * dy - (items.length - 1) * dy / 2 - lift;
        it.style.transform = "rotateY(" + a.toFixed(2) + "deg) translateZ(" + R.toFixed(1) + "px) translateY(" + y.toFixed(1) + "px)";
        var c = Math.cos(a * Math.PI / 180);
        it.style.opacity = (0.18 + 0.82 * Math.max(0, (c + 0.35) / 1.35)).toFixed(3);
      });
      helix.style.transform = "translateZ(" + (-R * 0.55).toFixed(1) + "px) rotateX(-8deg)";
    }
    stage.addEventListener("pointerdown", function (e) {
      dragging = true; lastX = e.clientX; vel = 0;
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var d = (e.clientX - lastX) * 0.35;
      lastX = e.clientX; drag += d; vel = d;
      render();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { stage.addEventListener(t, function () { dragging = false; }); });
    render();
    if (RM) return;
    onScroll(render);
    visLoop(stage, function () {
      if (!dragging && Math.abs(vel) > 0.02) { drag += vel; vel *= 0.94; render(); }
    });
  };

  /* 6. Particle wordmark */
  FX.particles = function (sec) {
    var c = sec.querySelector(".pt-canvas");
    var ptr = { x: -9999, y: -9999, last: -1e9 };
    var P = [], ctx, W, H, svgUrl = null, gap = 4, settled = false;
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
            var col = "rgb(" + (data[k] & 0xf0) + "," + (data[k + 1] & 0xf0) + "," + (data[k + 2] & 0xf0) + ")";
            var q = old[P.length];
            P.push({ hx: x, hy: y, x: q ? q.x : (RM ? x : Math.random() * W), y: q ? q.y : (RM ? y : Math.random() * H), vx: 0, vy: 0, c: col });
          }
        }
        P.sort(function (a, b) { return a.c < b.c ? -1 : a.c > b.c ? 1 : 0; });
        settled = false;
      });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var cur = "", s = gap - 1;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (p.c !== cur) { cur = p.c; ctx.fillStyle = cur; }
        ctx.fillRect(p.x, p.y, s, s);
      }
    }
    function step(t) {
      var px = ptr.x, py = ptr.y;
      if (!RM && t - ptr.last > 3000) { // idle sweep so the effect shows without a mouse
        var k = ((t / 4200) % 1.6);
        px = k <= 1 ? lerp(-60, W + 60, k) : -9999;
        py = H / 2 + Math.sin(t / 700) * H * 0.18;
      }
      var R = W < 600 ? 55 : 85, R2 = R * R, moving = 0;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          var d = Math.sqrt(d2) || 1, f = (R - d) / R;
          p.vx += (dx / d) * f * 5; p.vy += (dy / d) * f * 5;
        }
        p.vx = (p.vx + (p.hx - p.x) * 0.055) * 0.84;
        p.vy = (p.vy + (p.hy - p.y) * 0.055) * 0.84;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05) moving++;
      }
      draw();
      return moving;
    }
    function setPtr(e) { var p = localPoint(c, e); ptr.x = p.x; ptr.y = p.y; ptr.last = performance.now(); loop && loop.wake(); }
    c.addEventListener("pointermove", setPtr);
    c.addEventListener("pointerdown", setPtr);
    c.addEventListener("pointerleave", function () { ptr.x = ptr.y = -9999; });
    c.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { ptr.x = ptr.y = -9999; }, 400); });
    var loop = null;
    fetch("/brand/wordmark.svg").then(function (r) { return r.text(); }).then(function (txt) {
      txt = txt.replace("<svg ", "<svg width=\"2491\" height=\"800\" ");
      svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt);
      return build();
    }).then(function () {
      if (RM) { draw(); return; }
      loop = visLoop(c, function (t) { step(t); });
      onResize(c, function () { build(); });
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
    var CH = ".,-~:;=!*#$@";
    var ctx, W, H, cols, rows, cw, chH, fsz;
    var A = 0.6, B = 0.2, vA = 0.018, vB = 0.009, dragV = 0, dragging = false, lx = 0, ly = 0, acc = 0;
    function setup() {
      var f = fitCanvas(c); ctx = f.ctx; W = f.w; H = f.h;
      fsz = W < 600 ? 8 : 12;
      ctx.font = fsz + "px \"IBM Plex Mono\", ui-monospace, monospace";
      cw = ctx.measureText("M").width || fsz * 0.6;
      chH = fsz * 1.15;
      cols = Math.floor(W / cw); rows = Math.floor(H / chH);
      ctx.textBaseline = "top";
    }
    var palette = ["#2c3a12", "#3f5615", "#557517", "#6c9616", "#86b912", "#a2df0b", "#c3f046", "#e4fbb0"];
    function frame() {
      var n = cols * rows, out = new Int8Array(n).fill(-1), zb = new Float32Array(n);
      var cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
      var K2 = 5, R1 = 1, R2 = 2;
      var K1 = Math.min(cols * cw, rows * chH) * K2 * 0.44 / (R1 + R2);
      for (var th = 0; th < 6.283; th += 0.06) {
        var ct = Math.cos(th), st = Math.sin(th);
        for (var ph = 0; ph < 6.283; ph += 0.018) {
          var cp = Math.cos(ph), sp = Math.sin(ph);
          var cx = R2 + R1 * ct, cy = R1 * st;
          var x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB;
          var y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
          var z = K2 + cA * cx * sp + cy * sA;
          var oz = 1 / z;
          var xp = Math.floor((W / 2 + K1 * oz * x) / cw);
          var yp = Math.floor((H / 2 - K1 * oz * y) / chH);
          if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;
          var L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
          var idx = xp + yp * cols;
          if (L > 0 && oz > zb[idx]) { zb[idx] = oz; out[idx] = Math.min(11, Math.floor(L * 8)); }
        }
      }
      ctx.clearRect(0, 0, W, H);
      for (var b = 0; b < palette.length; b++) {
        ctx.fillStyle = palette[b];
        for (var j = 0; j < n; j++) {
          var v = out[j];
          if (v < 0 || Math.floor(v * palette.length / 12) !== b) continue;
          ctx.fillText(CH[v], (j % cols) * cw, Math.floor(j / cols) * chH);
        }
      }
    }
    setup();
    onResize(box, function () { setup(); frame(); });
    box.addEventListener("pointerdown", function (e) {
      dragging = true; lx = e.clientX; ly = e.clientY;
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    box.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      B += (e.clientX - lx) * 0.01; A += (e.clientY - ly) * 0.01;
      dragV = (e.clientX - lx) * 0.004;
      lx = e.clientX; ly = e.clientY;
      if (RM) frame();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { box.addEventListener(t, function () { dragging = false; }); });
    if (RM) { frame(); return; }
    visLoop(box, function (t, dt) {
      acc += dt;
      if (acc < 33) return;
      acc = 0;
      if (!dragging) { A += vA; B += vB + dragV; dragV *= 0.95; }
      frame();
    });
  };

  /* 9. 3D parallax */
  FX.parallax = function (sec) {
    var box = sec.querySelector(".px");
    var layers = Array.prototype.slice.call(box.querySelectorAll(".px-l")).map(function (el) {
      return { el: el, d: parseFloat(el.getAttribute("data-depth")) || 0 };
    });
    var tx = 0, ty = 0, mx = 0, my = 0, last = -1e9;
    function setPtr(e) { var p = localPoint(box, e); tx = (p.x / p.w) * 2 - 1; ty = (p.y / p.h) * 2 - 1; last = performance.now(); }
    box.addEventListener("pointermove", setPtr);
    box.addEventListener("pointerdown", setPtr);
    box.addEventListener("pointerleave", function () { tx = 0; ty = 0; });
    function apply(sy) {
      var amp = box.clientWidth < 600 ? 18 : 34;
      layers.forEach(function (l) {
        var x = -mx * l.d * amp, y = -my * l.d * amp * 0.7 + sy * l.d * -70;
        l.el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
      });
    }
    if (RM) { apply(0); return; }
    visLoop(box, function (t) {
      if (t - last > 2500) { tx = Math.sin(t / 1900) * 0.6; ty = Math.cos(t / 2300) * 0.4; }
      mx = lerp(mx, tx, 0.07); my = lerp(my, ty, 0.07);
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
        var cols = mobile ? 110 : 210;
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
      var s = Math.max(1, cell * 0.92);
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
        var sp = (RM ? 4 : 7) + Math.random() * (RM ? 6 : 16);
        p.vx = (dx / d) * sp + (Math.random() - 0.5) * 3;
        p.vy = (dy / d) * sp + (Math.random() - 0.5) * 3 - 2;
        p.dl = Math.random() * 260;
      }
      state = "out"; t0 = performance.now();
      if (loop) loop.wake();
    }
    function step(t) {
      if (state === "home") return false;
      var el = t - t0, moving = 0;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (el < 750) { p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy = p.vy * 0.93 + 0.12; moving++; }
        else if (el > 750 + p.dl) {
          p.vx = (p.vx + (p.hx - p.x) * 0.06) * 0.78;
          p.vy = (p.vy + (p.hy - p.y) * 0.06) * 0.78;
          p.x += p.vx; p.y += p.vy;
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
      loop = visLoop(box, function (t) { return step(t); });
      onResize(box, function () { build(); });
      if (RM) return;
      new IntersectionObserver(function (es, ob) {
        if (es[0].isIntersecting && !autoDone) { autoDone = true; ob.disconnect(); setTimeout(function () { burst(); }, 400); }
      }, { threshold: 0.6 }).observe(box);
    }).catch(function (err) { console.warn("dither", err); });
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
