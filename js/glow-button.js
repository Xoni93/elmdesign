/* Boutons « Glow » — portage sans React du composant Glow Button (Louis Studios, via 21st.dev).
   Les lumières blanche, violette et cyan tournent sur le contour du bouton puis se posent en haut.
   Les calculs (pistes, tables de lumière, contour en pilule, dégradé conique) sont repris tels quels ;
   seuls changent l'enveloppe (JavaScript simple au lieu d'un composant React) et les couleurs du site.

   Utilisation : <a class="glow-btn">Texte</a> ou <button class="glow-btn">…</button>
   Options : data-glow-trigger="hover" (s'anime au survol), data-glow-duration="5.4",
             data-glow-colors="#8B5CF6,#22D3EE" (les deux teintes : [entrée, cœur]). */
(function () {
  "use strict";

  /* Couleurs du site : violet (#8B5CF6) en entrée, cyan (#22D3EE) au cœur de la lumière */
  var SITE_COLORS = ["#8B5CF6", "#22D3EE"];

  // Motion, measured from the reference at 30 fps: 163 frames per loop.
  var FRAMES = 163;

  // prettier-ignore
  var TRACKS = {
    white: [[0, 10], [12, 15], [20, 33], [30, 87], [40, 166], [48, 206], [56, 274], [62, 351], [66, 363], [70, 381],
            [80, 513], [88, 567], [96, 630], [104, 689], [110, 707], [124, 716], [140, 722], [152, 727]],
    lead: [[0, 89], [16, 91], [24, 88], [32, 76], [40, 64], [48, 60], [56, 56], [64, 49], [72, 47], [80, 46], [88, 38],
           [96, 26], [110, 30], [140, 42], [148, 46], [152, 62], [156, 80], [160, 90]],
    tint: [[0, 1], [30, 1], [50, 0.85], [54, 0.7], [57, 0.9], [62, 0.5], [68, 0.45], [76, 0.7], [84, 0.22], [94, 0.1],
           [100, 0], [142, 0], [148, 0.3], [154, 0.75], [160, 1]],
    bright: [[0, 0], [14, 0.05], [24, 0.5], [36, 1], [140, 1], [150, 0.6], [158, 0.15], [162, 0]]
  };

  // prettier-ignore
  var REST = [
    [0, 1, 0, 0], [0.165, 1, 0, 0], [0.22, 0.8, 0.15, 0], [0.27, 0.62, 0.18, 0], [0.32, 0.48, 0.15, 0.05],
    [0.37, 0.38, 0.15, 0.07], [0.42, 0.28, 0.2, 0.1], [0.47, 0.2, 0.2, 0.1], [0.52, 0.15, 0.2, 0.08],
    [0.62, 0.1, 0.2, 0.05], [0.72, 0.07, 0.17, 0.03], [0.87, 0.03, 0.15, 0.02], [1.03, 0, 0.14, 0.01],
    [1.2, 0, 0.08, 0], [1.32, 0, 0, 0]
  ];
  // prettier-ignore
  var BRIGHT = [
    [0, 1.2, 0, 0], [0.31, 1.2, 0, 0], [0.37, 0.85, 0.05, 0.2], [0.42, 0.55, 0.05, 0.45], [0.47, 0.32, 0.15, 0.5],
    [0.52, 0.18, 0.3, 0.45], [0.57, 0.1, 0.4, 0.35], [0.62, 0.06, 0.55, 0.2], [0.67, 0.05, 0.45, 0.12],
    [0.72, 0.06, 0.25, 0.08], [0.77, 0.08, 0.1, 0.03], [0.82, 0.06, 0.07, 0.02], [0.88, 0.04, 0.05, 0],
    [0.99, 0.015, 0.01, 0], [1.07, 0, 0, 0]
  ];
  // prettier-ignore
  var TINT = [
    [-1.1, 0, 0, 0], [-0.96, 0, 0.27, 0], [-0.83, 0, 0.6, 0], [-0.69, 0, 0.95, 0], [-0.56, 0, 1, 0],
    [-0.43, 0, 1, 0.12], [-0.36, 0, 0.9, 0.3], [-0.3, 0, 0.5, 0.6], [-0.23, 0, 0.3, 0.8], [-0.165, 0.03, 0.05, 1],
    [0.23, 0.03, 0.05, 1], [0.3, 0, 0.15, 0.8], [0.36, 0, 0.3, 0.6], [0.43, 0, 0.45, 0.35], [0.5, 0, 0.55, 0.22],
    [0.56, 0, 0.45, 0.18], [0.69, 0, 0.37, 0.17], [0.83, 0, 0.33, 0.15], [0.96, 0, 0.17, 0.15], [1.09, 0, 0.17, 0.1],
    [1.36, 0, 0.12, 0.07], [1.62, 0, 0.07, 0.04], [2.15, 0, 0, 0]
  ];

  // Frame where the colored light starts to move; hover playback begins here.
  var HOVER_START = 8;

  // Fritsch–Carlson monotone cubic over one periodic loop: smooth, no overshoot, no seam.
  function periodic(points, lap) {
    lap = lap || 0;
    var p = points.slice(-2).map(function (q) { return [q[0] - FRAMES, q[1] - lap]; })
      .concat(points)
      .concat(points.slice(0, 2).map(function (q) { return [q[0] + FRAMES, q[1] + lap]; }));
    var n = p.length;
    var h = p.slice(0, -1).map(function (q, i) { return p[i + 1][0] - q[0]; });
    var d = p.slice(0, -1).map(function (q, i) { return (p[i + 1][1] - q[1]) / h[i]; });
    var m = p.map(function (_, i) {
      if (i === 0) return d[0];
      if (i === n - 1) return d[n - 2];
      if (d[i - 1] * d[i] <= 0) return 0;
      return (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    });
    return function (x) {
      var i = 0;
      while (i < n - 2 && p[i + 1][0] <= x) i++;
      var t = (x - p[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] +
        (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }

  var CURVES = {
    white: periodic(TRACKS.white, 720),
    lead: periodic(TRACKS.lead),
    tint: periodic(TRACKS.tint),
    bright: periodic(TRACKS.bright)
  };

  // Linear lookup in a light table; zero outside it.
  function light(table, d, out, k) {
    if (d <= table[0][0] || d >= table[table.length - 1][0]) return;
    var i = 1;
    while (table[i][0] < d) i++;
    var a = table[i - 1], b = table[i], t = (d - a[0]) / (b[0] - a[0]);
    for (var c = 1; c < 4; c++) out[c - 1] += k * (a[c] + (b[c] - a[c]) * t);
  }

  // Pill rim of a w × h box: arc length (clockwise from top centre) ↔ point, conic angle → arc length.
  function pill(w, h) {
    var r = h / 2, L = Math.max(w - h, 0), P = 2 * L + 2 * Math.PI * r;
    function point(s) {
      s = ((s % P) + P) % P;
      if (s < L / 2) return [s, -r];
      s -= L / 2;
      if (s < Math.PI * r) return [L / 2 + r * Math.sin(s / r), -r * Math.cos(s / r)];
      s -= Math.PI * r;
      if (s < L) return [L / 2 - s, r];
      s -= L;
      if (s < Math.PI * r) return [-L / 2 - r * Math.sin(s / r), r * Math.cos(s / r)];
      return [-L / 2 + s - Math.PI * r, -r];
    }
    function along(deg) {
      var lap = Math.floor(deg / 360);
      var th = ((deg - lap * 360) * Math.PI) / 180;
      var dx = Math.sin(th), dy = -Math.cos(th);
      var t = Math.abs(dy) > 1e-9 ? r / Math.abs(dy) : Infinity;
      var s;
      if (Math.abs(t * dx) <= L / 2) {
        var x = t * dx;
        s = dy < 0 ? (x >= 0 ? x : P + x) : L / 2 + Math.PI * r + (L / 2 - x);
      } else {
        var ox = dx > 0 ? L / 2 : -L / 2, k = dx * ox;
        var u = k + Math.sqrt(k * k - ox * ox + r * r);
        var px = u * dx - ox, py = u * dy;
        s = dx > 0 ? L / 2 + r * Math.atan2(px, -py) : 1.5 * L + Math.PI * r + r * Math.atan2(-px, py);
      }
      return s + lap * P;
    }
    return { P: P, point: point, along: along };
  }

  function hex(c, fallback) {
    var m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(c).trim());
    if (!m) return fallback;
    var v = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
    return [0, 2, 4].map(function (i) { return parseInt(v.slice(i, i + 2), 16); });
  }

  function shape(rim, h, f, which) {
    var deg = function (t) { return CURVES.white(t) + (which ? CURVES.lead(t) : 0); };
    var a = deg(f);
    var v = Math.abs(rim.along(deg(f + 0.5)) - rim.along(deg(f - 0.5))) / h;
    var ends = 0.65 + 0.35 * Math.abs(Math.cos((a * Math.PI) / 180));
    return { s: rim.along(a), scale: ends * (1 + 1.6 * v), gain: 1 / (1 + Math.pow(v / 0.5, 4)) };
  }

  // One frame of the glow as a conic-gradient.
  function paint(rim, h, f, blue, magenta) {
    var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
    var bright = clamp(CURVES.bright(f)), tint = clamp(CURVES.tint(f));
    var A = shape(rim, h, f, 0), B = shape(rim, h, f, 1);
    var n = Math.ceil(rim.P / (h / 20));
    var wrap = function (d) { return ((((d + rim.P / 2) % rim.P) + rim.P) % rim.P) - rim.P / 2; };
    var colors = [], lit = [], deg = [];
    for (var i = 0; i <= n; i++) {
      var s = (i / n) * rim.P, pt = rim.point(s);
      deg.push(i === n ? 360 : ((Math.atan2(pt[0], -pt[1]) * 180) / Math.PI + 360) % 360);
      var c = [0, 0, 0];
      var dA = Math.abs(wrap(s - A.s)) / (h * A.scale);
      light(REST, dA, c, (1 - bright) * A.gain);
      light(BRIGHT, dA, c, bright * A.gain);
      light(TINT, wrap(s - B.s) / (h * B.scale), c, tint * B.gain);
      var rgb = [0, 1, 2].map(function (k) { return Math.min(255, 255 * c[0] + blue[k] * c[1] + magenta[k] * c[2]); });
      var al = Math.max.apply(null, rgb) / 255;
      lit.push(al > 0.004);
      colors.push(al > 0.004 ? "rgb(" + rgb.map(function (v) { return Math.round(v / al); }).join(" ") + " / " + al.toFixed(3) + ")" : "transparent");
    }
    var stops = [];
    for (var j = 0; j <= n; j++) {
      if (j === 0 || j === n || lit[j] || lit[j - 1] || lit[j + 1]) stops.push(colors[j] + " " + deg[j].toFixed(2) + "deg");
    }
    return "conic-gradient(" + stops.join(",") + ")";
  }

  /* Monte un bouton : ajoute les trois couches de lumière et l'étiquette, puis lance la boucle */
  function mount(el) {
    if (el.__glow) return;
    el.__glow = true;
    var label = document.createElement("span");
    label.className = "glow-label";
    while (el.firstChild) label.appendChild(el.firstChild);
    ["haze", "bloom", ""].forEach(function (layer) {
      var fx = document.createElement("span");
      fx.className = "glow-fx";
      if (layer) fx.setAttribute("data-layer", layer);
      fx.setAttribute("aria-hidden", "true");
      var ring = document.createElement("span");
      ring.className = "glow-ring";
      fx.appendChild(ring);
      el.appendChild(fx);
    });
    el.appendChild(label);

    var trigger = el.dataset.glowTrigger === "hover" ? "hover" : "always";
    var duration = parseFloat(el.dataset.glowDuration) || 5.4;
    var cols = (el.dataset.glowColors || "").split(",");
    var tints = [hex(cols[0] || SITE_COLORS[0], [139, 92, 246]), hex(cols[1] || SITE_COLORS[1], [34, 211, 238])];
    var fps = FRAMES / Math.max(duration, 0.5);
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var rim = pill(1, 1), h = 1, frame = 0, from = 0, start = 0, raf = 0;
    var hovered = false, visible = true, stopAt = Infinity;

    var draw = function () { el.style.setProperty("--glow-arcs", paint(rim, h, frame % FRAMES, tints[0], tints[1])); };
    function tick(now) {
      raf = 0;
      frame = from + (now - start) * 0.001 * fps;
      if (frame >= stopAt) { frame = 0; stopAt = Infinity; draw(); return; }
      draw();
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      var still = motion.matches || el.disabled || document.hidden;
      var play = !still && visible && (trigger === "always" || hovered || stopAt < Infinity);
      if (motion.matches || el.disabled) frame = 0;
      if (play && !raf) { from = frame; start = performance.now(); raf = requestAnimationFrame(tick); }
      if (!play && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!raf) draw();
    }
    var enter = function () {
      hovered = true;
      if (trigger === "hover" && frame % FRAMES === 0) frame = HOVER_START;
      stopAt = Infinity;
      sync();
    };
    var leave = function () {
      hovered = el.matches(":hover") || el.matches(":focus-visible");
      if (!hovered && trigger === "hover" && raf) stopAt = Math.ceil(frame / FRAMES) * FRAMES;
      sync();
    };
    var resize = function () {
      h = el.offsetHeight || 1;
      rim = pill(el.offsetWidth || 1, h);
      if (!raf) draw();
    };
    // Survol à la souris uniquement (pas de lumière « collée » après un toucher sur mobile)
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") enter(); });
    el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") leave(); });
    el.addEventListener("focus", enter);
    el.addEventListener("blur", leave);
    if (motion.addEventListener) motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ["disabled"] });
    new ResizeObserver(resize).observe(el);
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; sync(); }).observe(el);
    resize();
    sync();
  }

  function init() { document.querySelectorAll(".glow-btn").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
