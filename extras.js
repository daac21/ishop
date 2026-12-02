/* =====================================================================
   EXTRAS (solo visual — no lee ni escribe datos, no usa Firebase ni localStorage)
   1) Ajuste para Android: agrega la clase "is-android" y reglas que SOLO aplican a Android.
      iPhone, iPad y computadora no cambian en nada.
   2) Tema navideño: nieve suave + foquitos en el borde superior. Funciona en tema claro y oscuro.
      Solo aparece en diciembre de 2026 y se quita solo el 1 de enero. No recibe toques ni tapa nada.
   ===================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ------------------------------------------------------------------
     1) ANDROID
     ------------------------------------------------------------------ */
  var esAndroid = /Android/i.test(navigator.userAgent || "");
  if (esAndroid) {
    root.classList.add("is-android");

    var css = [
      /* Que Chrome no agrande los textos por su cuenta */
      "html.is-android{ -webkit-text-size-adjust:100%; text-size-adjust:100%; overflow-x:hidden; }",
      /* Android no trae la fuente de Apple: usa Roboto para que no se desacomoden los textos */
      "html.is-android, html.is-android body{ font-family:Roboto,'Noto Sans','Segoe UI','Helvetica Neue',Arial,sans-serif; }",
      "html.is-android input, html.is-android textarea, html.is-android select, html.is-android button{ font-family:inherit; }",
      /* Alto real visible (la barra de direcciones de Chrome sube y baja). Se calcula abajo con JS */
      "html.is-android #app{ height:100%; height:var(--app-h,100%); max-width:100vw; }",
      "html.is-android body{ overflow-x:hidden; max-width:100vw; }",
      /* Que nada se salga hacia los lados */
      "html.is-android .screen{ overflow-x:hidden; overscroll-behavior-y:contain; }",
      "html.is-android img, html.is-android video, html.is-android canvas, html.is-android svg{ max-width:100%; }"
    ].join("\n");
    var st = document.createElement("style");
    st.id = "ishopAndroidCss"; st.textContent = css;
    (document.head || root).appendChild(st);

    var tmr = 0;
    var fijarAlto = function () {
      var h = Math.round(window.innerHeight || 0);
      if (h > 200) root.style.setProperty("--app-h", h + "px");
    };
    fijarAlto();
    window.addEventListener("resize", function () { clearTimeout(tmr); tmr = setTimeout(fijarAlto, 120); });
    window.addEventListener("orientationchange", function () { setTimeout(fijarAlto, 350); });
  }

  /* ------------------------------------------------------------------
     2) NAVIDAD (solo diciembre de 2026; el 1 de enero desaparece sola)
     ------------------------------------------------------------------ */
  var NAVIDAD_ANIO = 2026;
  var activaNavidad = function () { var d = new Date(); return d.getFullYear() === NAVIDAD_ANIO && d.getMonth() === 11; };
  if (!activaNavidad()) return;

  var CSS_NAV = [
    "#ishopNavidad{ position:fixed; left:0; top:0; right:0; bottom:0; pointer-events:none; z-index:9000; }",
    "#ishopNavidad canvas{ position:absolute; left:0; top:0; width:100%; height:100%; pointer-events:none; }",
    "#ishopLuces{ position:fixed; left:0; right:0; top:0; height:9px; pointer-events:none; z-index:100000; }",
    "#ishopLuces b{ position:absolute; left:0; right:0; top:0; bottom:0; background-repeat:repeat-x; animation:ishopTw 1.8s ease-in-out infinite; }",
    "#ishopLuces .b{ animation-delay:.9s; }",
    "#ishopLuces .a{ background-size:104px 9px, 104px 9px; background-position:0 0, 52px 0;",
    "  background-image:radial-gradient(circle 5px at 7px 4.5px,#ff3b30 0 48%,rgba(255,59,48,.30) 62%,transparent 100%),",
    "                   radial-gradient(circle 5px at 7px 4.5px,#ffcc00 0 48%,rgba(255,204,0,.30) 62%,transparent 100%); }",
    "#ishopLuces .b{ background-size:104px 9px, 104px 9px; background-position:26px 0, 78px 0;",
    "  background-image:radial-gradient(circle 5px at 7px 4.5px,#34c759 0 48%,rgba(52,199,89,.30) 62%,transparent 100%),",
    "                   radial-gradient(circle 5px at 7px 4.5px,#0a84ff 0 48%,rgba(10,132,255,.30) 62%,transparent 100%); }",
    "@keyframes ishopTw{ 0%,100%{ opacity:1; } 50%{ opacity:.35; } }",
    "@media (prefers-reduced-motion: reduce){ #ishopLuces b{ animation:none; } }"
  ].join("\n");

  var activo = false, raf = 0, parar = null;

  function montar() {
    if (activo || !document.body) return;
    activo = true;

    var s = document.createElement("style");
    s.id = "ishopNavidadCss"; s.textContent = CSS_NAV;
    document.head.appendChild(s);

    var luces = document.createElement("div");
    luces.id = "ishopLuces"; luces.setAttribute("aria-hidden", "true");
    luces.innerHTML = '<b class="a"></b><b class="b"></b>';
    document.body.appendChild(luces);

    var cont = document.createElement("div");
    cont.id = "ishopNavidad"; cont.setAttribute("aria-hidden", "true");
    document.body.appendChild(cont);

    var reducir = false;
    try { reducir = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (reducir) { parar = function () { luces.remove(); cont.remove(); s.remove(); activo = false; }; return; }   // sin movimiento: solo los foquitos

    var cv = document.createElement("canvas");
    cont.appendChild(cv);
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, copos = [];

    function medir() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = W < 600 ? 26 : 46;
      while (copos.length < n) copos.push(nuevo(true));
      copos.length = n;
    }
    function nuevo(alAzar) {
      return { x: Math.random() * W, y: alAzar ? Math.random() * H : -8, r: 1.2 + Math.random() * 2.2, v: 0.35 + Math.random() * 0.75, f: Math.random() * 6.28, a: 0.55 + Math.random() * 0.4 };
    }
    medir();
    window.addEventListener("resize", medir);

    var ultimo = 0;
    function cuadro(t) {
      raf = requestAnimationFrame(cuadro);
      if (t - ultimo < 33) return;          // ~30 cuadros por segundo: cuida la batería
      var dt = Math.min((t - ultimo) / 16.7, 3); ultimo = t;
      ctx.clearRect(0, 0, W, H);
      var oscuro = root.dataset.mode === "dark";
      for (var i = 0; i < copos.length; i++) {
        var c = copos[i];
        c.y += c.v * dt; c.f += 0.02 * dt; c.x += Math.sin(c.f) * 0.35 * dt;
        if (c.y > H + 8) { copos[i] = nuevo(false); copos[i].x = Math.random() * W; continue; }
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.2832);
        ctx.fillStyle = "rgba(255,255,255," + c.a + ")"; ctx.fill();
        if (!oscuro) { ctx.lineWidth = 0.9; ctx.strokeStyle = "rgba(110,165,230,.55)"; ctx.stroke(); }   // en fondo claro se ve el contorno azul
      }
    }
    function arrancar() { if (!raf) { ultimo = 0; raf = requestAnimationFrame(cuadro); } }
    function detener() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    document.addEventListener("visibilitychange", function () { if (document.hidden) detener(); else if (activo) arrancar(); });
    arrancar();

    parar = function () { detener(); window.removeEventListener("resize", medir); luces.remove(); cont.remove(); s.remove(); activo = false; };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();

  /* Si la app se queda abierta pasada la medianoche del 31 de diciembre, se quita sola */
  setInterval(function () { if (activo && !activaNavidad() && parar) parar(); }, 60000);
})();
