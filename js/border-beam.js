/* Border Beam — deux comètes qui tournent sur le contour des cartes de services et des blocs
   marqués data-beam (fenêtre de code de l'accueil, bande des réalisations, simulateur, valeurs « À propos », formulaire et coordonnées de contact).
   Portage sans React du composant « Border Beam Panel » de Motiq (https://motiq.dev, licence MIT) :
   même dégradé conique en comète, même ressort sur la VITESSE (k=30, d=11), même vitesses
   (42°/s au repos, 240°/s au survol), même angle de départ déterministe et même pause hors écran.
   Couleurs du site : comète 1 en violet (#8B5CF6), comète 2 en cyan (#22D3EE).
   Les couleurs sont précalculées en rgba (au lieu de color-mix) pour fonctionner aussi sur les
   navigateurs plus anciens. */
(function () {
  "use strict";

  var COLORS = ["#8B5CF6", "#22D3EE"];
  var BEAMS = 2, IDLE = 42, HOVER = 240, STIFFNESS = 30, DAMPING = 11, PARKED_ANGLE = 40;

  function rgb(hex) { var v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  function alpha(hex, pct) { var c = rgb(hex); return "rgba(" + c.join(",") + "," + (pct / 100) + ")"; }
  function mixWhite(hex, pct) { // équivalent de color-mix(in srgb, hex pct%, #fff)
    var c = rgb(hex); return "rgb(" + c.map(function (x) { return Math.round(x * pct / 100 + 255 * (1 - pct / 100)); }).join(",") + ")";
  }
  // Une comète : une traîne d'environ 45° qui finit sur une tête lumineuse de 4°.
  function comet(color, tip, midAlpha, start) {
    return [
      alpha(color, 4) + " " + (start + 18) + "deg",
      alpha(color, midAlpha) + " " + (start + 46) + "deg",
      color + " " + (start + 56) + "deg",
      tip + " " + (start + 60) + "deg",
      "transparent " + (start + 63) + "deg"
    ].join(", ");
  }
  function ringGradient() {
    var stops = ["transparent 0deg", comet(COLORS[0], mixWhite(COLORS[0], 22), 55, 0)];
    if (BEAMS === 2) stops.push("transparent 198deg", comet(COLORS[1], mixWhite(COLORS[1], 26), 50, 198));
    stops.push("transparent 360deg");
    return "conic-gradient(from var(--mk-beam-a, 0deg), " + stops.join(", ") + ")";
  }

  function Spring(value, k, d) { this.x = value; this.v = 0; this.target = value; this.k = k; this.d = d; }
  Spring.prototype.step = function (dt) {
    var a = this.k * (this.target - this.x) - this.d * this.v;
    this.v += a * dt; this.x += this.v * dt; return this.x;
  };

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lite = matchMedia("(hover: none), (max-width: 1023px)").matches;
  // Taille du carré qui tourne = diagonale du bloc (pour couvrir tout le contour)
  var sizeObs = new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var r = en.target.getBoundingClientRect();
      en.target.style.setProperty("--mk-beam-d", Math.ceil(Math.hypot(r.width, r.height) + 8) + "px");
    });
  });
  var gradient = ringGradient();
  var panels = [];

  document.querySelectorAll(".service-card, [data-beam]").forEach(function (el, i) {
    el.classList.add("beam-panel");
    el.style.setProperty("--mk-beam-bg", gradient);
    var glow = document.createElement("div"); glow.className = "mk-beam-glow"; glow.setAttribute("aria-hidden", "true");
    var ring = document.createElement("div"); ring.className = "mk-beam-ring"; ring.setAttribute("aria-hidden", "true");
    // À la fin du bloc : placés en premier, ils décaleraient le contenu des blocs en space-y (formulaire).
    el.appendChild(glow);
    el.appendChild(ring);
    var seed = i + 1;
    var p = { el: el, angle: ((seed * 137.508) % 360 + 360) % 360, speed: new Spring(IDLE, STIFFNESS, DAMPING), visible: true };
    el.style.setProperty("--mk-beam-a", p.angle.toFixed(2) + "deg");
    if (reduce) { el.style.setProperty("--mk-beam-a", PARKED_ANGLE + "deg"); return; }
    if (lite) {
      // Mobile / tablette : la comète tourne par une rotation CSS (gérée par la carte graphique, sans
      // aucun calcul JavaScript ni repeint à chaque image). Le dégradé est posé sur un carré qui tourne
      // à l'intérieur de l'anneau masqué : visuellement identique, mais bien plus léger.
      el.classList.add("beam-css");
      var spin = document.createElement("div"); spin.className = "mk-beam-spin";
      spin.style.animationDelay = (-(p.angle / IDLE)).toFixed(2) + "s";
      ring.appendChild(spin);
      sizeObs.observe(el);
      return;
    }
    var surge = function () { p.speed.target = HOVER; };
    var settle = function () { p.speed.target = IDLE; };
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") surge(); });
    el.addEventListener("pointerleave", settle);
    el.addEventListener("focusin", surge);
    el.addEventListener("focusout", settle);
    panels.push(p);
  });
  if (reduce || !panels.length) return;

  // Une seule boucle pour toutes les cartes ; chaque carte se met en pause hors écran.
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      panels.forEach(function (p) { if (p.el === en.target) p.visible = en.isIntersecting; });
    });
    start();
  }, { threshold: 0.05 });
  panels.forEach(function (p) { io.observe(p.el); });

  var raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden) { last = 0; return; }
    var dt = last ? Math.min(Math.max((now - last) / 1000, 0), 0.05) : 0;
    last = now;
    var any = false;
    panels.forEach(function (p) {
      if (!p.visible) return;
      any = true;
      p.angle += p.speed.step(dt) * dt;
      p.el.style.setProperty("--mk-beam-a", (((p.angle % 360) + 360) % 360).toFixed(2) + "deg");
    });
    if (any) raf = requestAnimationFrame(frame); else last = 0;
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  start();
})();
