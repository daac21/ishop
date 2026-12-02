/* =====================================================================
   EXTRAS
   1) Android: clase "is-android" y reglas que SOLO aplican a Android.
   2) Navidad (solo diciembre de 2026, se quita sola el 1 de enero): nieve + foquitos + sonido de 5 s.
   3) Usuarios de la app: mantener presionado el título "Ajustes" abre la lista de quién usa la app.
   ===================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ------------------------------ 1) ANDROID ------------------------------ */
  if (/Android/i.test(navigator.userAgent || "")) {
    root.classList.add("is-android");
    var css = [
      "html.is-android{ -webkit-text-size-adjust:100%; text-size-adjust:100%; overflow-x:hidden; }",
      "html.is-android, html.is-android body{ font-family:Roboto,'Noto Sans','Segoe UI','Helvetica Neue',Arial,sans-serif; }",
      "html.is-android input, html.is-android textarea, html.is-android select, html.is-android button{ font-family:inherit; }",
      "html.is-android #app{ height:100%; height:var(--app-h,100%); max-width:100vw; }",
      "html.is-android body{ overflow-x:hidden; max-width:100vw; }",
      "html.is-android .screen{ overflow-x:hidden; overscroll-behavior-y:contain; }",
      "html.is-android img, html.is-android video, html.is-android canvas, html.is-android svg{ max-width:100%; }"
    ].join("\n");
    var st = document.createElement("style"); st.id = "ishopAndroidCss"; st.textContent = css;
    (document.head || root).appendChild(st);
    var tmr = 0, fijarAlto = function () { var h = Math.round(window.innerHeight || 0); if (h > 200) root.style.setProperty("--app-h", h + "px"); };
    fijarAlto();
    window.addEventListener("resize", function () { clearTimeout(tmr); tmr = setTimeout(fijarAlto, 120); });
    window.addEventListener("orientationchange", function () { setTimeout(fijarAlto, 350); });
  }

  /* ------------------------------ 3) USUARIOS ------------------------------ */
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var norm = function (t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
  var devId = function () { try { var d = localStorage.getItem("ishop_lim_dev"); if (!d) { d = "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem("ishop_lim_dev", d); } return d; } catch (e) { return "x"; } };
  var nombreApp = function () { try { return String(JSON.parse(localStorage.getItem("ishop_ajustes") || "{}").nombre || "").trim(); } catch (e) { return ""; } };
  var plataforma = function () { var u = navigator.userAgent || ""; if (/Android/i.test(u)) return "Android"; if (/iPad/i.test(u) || (/Macintosh/i.test(u) && navigator.maxTouchPoints > 1)) return "iPad"; if (/iPhone|iPod/i.test(u)) return "iPhone"; return "Computadora"; };
  var mesActual = function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  var firmadoMes = function () { try { return localStorage.getItem("ishop_lim_f2_" + mesActual()) || ""; } catch (e) { return ""; } };

  /* Registro: 1 escritura por día por teléfono (documento "limpieza/usuarios"); no hay lecturas ni escuchas abiertas */
  var regBusy = false, regInt = 0;
  function registrar() {
    var n = nombreApp(); if (!n) return;
    var hoy = new Date().toDateString(), f = firmadoMes(), last = {};
    try { last = JSON.parse(localStorage.getItem("ishop_reg_ok") || "{}"); } catch (e) {}
    if (last.dia === hoy && last.n === n && last.f === f) return;
    if (typeof window.ishopLimSet !== "function") { if (regInt < 4) { regInt++; setTimeout(registrar, 5000 * regInt); } return; }
    if (regBusy) return; regBusy = true;
    var d = {}; d[devId()] = { n: n, t: Date.now(), p: plataforma(), f: f };
    Promise.resolve(window.ishopLimSet("usuarios", { d: d }))
      .then(function () { try { localStorage.setItem("ishop_reg_ok", JSON.stringify({ dia: hoy, n: n, f: f })); } catch (e) {} })
      .catch(function (e) { console.warn("Registro de usuario", e); })
      .then(function () { regBusy = false; });
  }
  window.addEventListener("load", function () { setTimeout(registrar, 2500); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(registrar, 1500); });

  var CSS_USR = [
    "#screenTitle, .set-page .home-heading h2{ -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }",
    "#ishopUsr{ position:fixed; left:0; top:0; right:0; bottom:0; z-index:100001; display:flex; flex-direction:column; background:#f5f5f7; color:#111; font-family:-apple-system,system-ui,Roboto,'Segoe UI',sans-serif; }",
    "html[data-mode=dark] #ishopUsr{ background:#000; color:#fff; }",
    "#ishopUsr .u-top{ display:flex; align-items:center; justify-content:space-between; gap:8px; padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px; border-bottom:1px solid rgba(128,128,128,.3); }",
    "#ishopUsr .u-top b{ font-size:17px; }",
    "#ishopUsr .u-top button{ border:0; background:transparent; color:var(--accent,#0071e3); font-family:inherit; font-size:16px; font-weight:600; padding:8px 6px; }",
    "#ishopUsr .u-body{ flex:1; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:14px 14px calc(28px + env(safe-area-inset-bottom,0px)); }",
    "#ishopUsr .u-res{ font-size:14px; opacity:.7; margin:0 2px 12px; }",
    "#ishopUsr .u-row{ display:flex; justify-content:space-between; align-items:center; gap:10px; padding:12px 14px; margin-bottom:8px; border-radius:14px; background:rgba(128,128,128,.14); }",
    "#ishopUsr .u-n{ font-size:17px; font-weight:700; word-break:break-word; }",
    "#ishopUsr .u-s{ font-size:13px; opacity:.7; margin-top:2px; }",
    "#ishopUsr .u-f{ font-size:12.5px; font-weight:700; text-align:right; white-space:nowrap; color:#248a3d; }",
    "#ishopUsr .u-msg{ text-align:center; opacity:.75; padding:30px 10px; }",
    "#ishopUsr .u-pie{ font-size:12.5px; opacity:.6; margin:14px 4px 0; }"
  ].join("\n");

  (function () { var st2 = document.createElement("style"); st2.id = "ishopUsrCss"; st2.textContent = CSS_USR; (document.head || root).appendChild(st2); })();

  function fmtFecha(t) {
    var d = new Date(t), h = new Date(), p = function (x) { return String(x).padStart(2, "0"); }, hora = p(d.getHours()) + ":" + p(d.getMinutes());
    if (d.toDateString() === h.toDateString()) return "hoy " + hora;
    var ayer = new Date(h); ayer.setDate(h.getDate() - 1);
    if (d.toDateString() === ayer.toDateString()) return "ayer " + hora;
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + " " + hora;
  }

  function abrirUsuarios() {
    if (document.getElementById("ishopUsr")) return;
    if (!document.getElementById("ishopUsrCss")) { var s = document.createElement("style"); s.id = "ishopUsrCss"; s.textContent = CSS_USR; document.head.appendChild(s); }
    var ov = document.createElement("div"); ov.id = "ishopUsr";
    ov.innerHTML = '<div class="u-top"><button type="button" class="u-x">Cerrar</button><b>Usuarios de la app</b><button type="button" class="u-re">Actualizar</button></div><div class="u-body"><p class="u-msg">Cargando…</p></div>';
    document.body.appendChild(ov);
    var body = ov.querySelector(".u-body");
    var msg = function (t) { body.innerHTML = '<p class="u-msg">' + esc(t) + "</p>"; };
    var cerrar = function () { ov.remove(); };
    ov.querySelector(".u-x").addEventListener("click", cerrar);
    async function cargar() {
      msg("Cargando…");
      if (typeof window.ishopLimGet !== "function") { msg("Todavía no hay conexión con Firebase. Intenta en unos segundos."); return; }
      try {
        var r = await window.ishopLimGet("usuarios"), d = (r && r.d) || {}, grupos = {};
        Object.keys(d).forEach(function (k) {
          var u = d[k]; if (!u || !u.n) return;
          var g = norm(u.n); if (!g) return;
          var G = grupos[g] || (grupos[g] = { n: u.n, t: 0, eq: [], f: "", tf: 0 });
          G.eq.push(u); if ((u.t || 0) >= G.t) { G.t = u.t || 0; G.n = u.n; }
          if (u.f && (u.t || 0) >= G.tf) { G.f = u.f; G.tf = u.t || 0; }
        });
        var lista = Object.keys(grupos).map(function (k) { return grupos[k]; }).sort(function (a, b) { return b.t - a.t; });
        if (!lista.length) { msg("Todavía no hay nadie registrado. Aparecen conforme abren la app actualizada."); return; }
        var equipos = lista.reduce(function (a, g) { return a + g.eq.length; }, 0);
        var h = '<p class="u-res">' + lista.length + (lista.length === 1 ? " persona" : " personas") + " · " + equipos + (equipos === 1 ? " equipo" : " equipos") + "</p>";
        lista.forEach(function (g) {
          var tipos = g.eq.map(function (e) { return e.p || "?"; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ");
          h += '<div class="u-row"><div><div class="u-n">' + esc(g.n) + '</div><div class="u-s">' + esc(tipos) + (g.eq.length > 1 ? " (" + g.eq.length + " equipos)" : "") + " · " + (g.t ? esc(fmtFecha(g.t)) : "—") + '</div></div>' + (g.f ? '<div class="u-f">Limpieza:<br>' + esc(g.f) + "</div>" : "") + "</div>";
        });
        h += '<p class="u-pie">Se actualiza una vez al día por teléfono, cuando abren la app.</p>';
        body.innerHTML = h;
      } catch (e) { msg("No se pudo leer (" + ((e && (e.code || e.message)) || "error") + ")."); }
    }
    ov.querySelector(".u-re").addEventListener("click", cargar);
    cargar();
  }

  /* Mantener presionado el título "Ajustes" ~2 segundos */
  var HOLD = 2000, holdP = 0, holdT = 0, sx = 0, sy = 0;
  var esAjustes = function (t) { var h = t && t.closest ? t.closest("#screenTitle, .set-page .home-heading h2") : null; return !!h && /^\s*Ajustes\s*$/.test(h.textContent); };
  var abrir = function () { holdP = 0; holdT = 0; try { if (navigator.vibrate) navigator.vibrate(20); } catch (x) {} abrirUsuarios(); };
  document.addEventListener("pointerdown", function (e) {
    if (!esAjustes(e.target)) return;
    sx = e.clientX; sy = e.clientY; clearTimeout(holdP); holdP = setTimeout(abrir, HOLD);
  }, true);
  ["pointerup", "pointercancel"].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(holdP); holdP = 0; }, true); });
  document.addEventListener("pointermove", function (e) { if (holdP && (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12)) { clearTimeout(holdP); holdP = 0; } }, true);
  /* Respaldo con eventos táctiles: iOS a veces cancela el "pointer" al mantener presionado; este no se cancela por eso */
  document.addEventListener("touchstart", function (e) {
    var t = e.touches && e.touches[0]; if (!t || !esAjustes(e.target)) return;
    sx = t.clientX; sy = t.clientY; clearTimeout(holdT); holdT = setTimeout(abrir, HOLD);
  }, { capture: true, passive: true });
  document.addEventListener("touchmove", function (e) { var t = e.touches && e.touches[0]; if (holdT && t && (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12)) { clearTimeout(holdT); holdT = 0; } }, { capture: true, passive: true });
  document.addEventListener("touchend", function () { clearTimeout(holdT); holdT = 0; }, true);
  document.addEventListener("contextmenu", function (e) { if (esAjustes(e.target)) e.preventDefault(); }, true);

  /* ------------------------------ 2) NAVIDAD ------------------------------ */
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
    var s = document.createElement("style"); s.id = "ishopNavidadCss"; s.textContent = CSS_NAV; document.head.appendChild(s);
    var luces = document.createElement("div"); luces.id = "ishopLuces"; luces.setAttribute("aria-hidden", "true");
    luces.innerHTML = '<b class="a"></b><b class="b"></b>'; document.body.appendChild(luces);
    var cont = document.createElement("div"); cont.id = "ishopNavidad"; cont.setAttribute("aria-hidden", "true"); document.body.appendChild(cont);

    var reducir = false;
    try { reducir = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (reducir) { parar = function () { luces.remove(); cont.remove(); s.remove(); activo = false; }; return; }

    var cv = document.createElement("canvas"); cont.appendChild(cv);
    var ctx = cv.getContext("2d"), W = 0, H = 0, copos = [];
    function medir() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = W < 600 ? 26 : 46;
      while (copos.length < n) copos.push(nuevo(true));
      copos.length = n;
    }
    function nuevo(alAzar) { return { x: Math.random() * W, y: alAzar ? Math.random() * H : -8, r: 1.2 + Math.random() * 2.2, v: 0.35 + Math.random() * 0.75, f: Math.random() * 6.28, a: 0.55 + Math.random() * 0.4 }; }
    medir(); window.addEventListener("resize", medir);

    var ultimo = 0;
    function cuadro(t) {
      raf = requestAnimationFrame(cuadro);
      if (t - ultimo < 33) return;
      var dt = Math.min((t - ultimo) / 16.7, 3); ultimo = t;
      ctx.clearRect(0, 0, W, H);
      var oscuro = root.dataset.mode === "dark";
      for (var i = 0; i < copos.length; i++) {
        var c = copos[i];
        c.y += c.v * dt; c.f += 0.02 * dt; c.x += Math.sin(c.f) * 0.35 * dt;
        if (c.y > H + 8) { copos[i] = nuevo(false); copos[i].x = Math.random() * W; continue; }
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.2832);
        ctx.fillStyle = "rgba(255,255,255," + c.a + ")"; ctx.fill();
        if (!oscuro) { ctx.lineWidth = 0.9; ctx.strokeStyle = "rgba(110,165,230,.55)"; ctx.stroke(); }
      }
    }
    function arrancar() { if (!raf) { ultimo = 0; raf = requestAnimationFrame(cuadro); } }
    function detener() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    document.addEventListener("visibilitychange", function () { if (document.hidden) detener(); else if (activo) arrancar(); });
    arrancar();
    parar = function () { detener(); window.removeEventListener("resize", medir); luces.remove(); cont.remove(); s.remove(); activo = false; };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
  setInterval(function () { if (activo && !activaNavidad() && parar) parar(); }, 60000);

  /* ---- Sonido de 5 segundos (una vez por apertura). iPhone/Android exigen un toque antes de permitir audio,
         así que suena en el primer toque. Si existe "navidad.mp3" en la carpeta de la app, usa ese archivo;
         si no, suena un repiqueteo de campanitas generado aquí mismo. ---- */
  var sonado = false, DUR = 5000;
  function campanitas() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var ctx; try { ctx = new AC(); } catch (e) { return; }
    if (ctx.state === "suspended") ctx.resume();
    var t0 = ctx.currentTime + 0.05, out = ctx.createGain();
    out.gain.setValueAtTime(0.5, t0); out.gain.setValueAtTime(0.5, t0 + 4.2); out.gain.linearRampToValueAtTime(0.0001, t0 + 5);
    out.connect(ctx.destination);
    function campana(f, t, v) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o2.type = "sine"; o.frequency.value = f; o2.frequency.value = f * 2.76;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); o2.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
    }
    function cascabel(t) {
      var len = Math.floor(ctx.sampleRate * 0.12), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 5500;
      var g = ctx.createGain(); g.gain.value = 0.22; src.connect(f); f.connect(g); g.connect(out); src.start(t);
    }
    var notas = [784, 988, 1175, 988, 880, 1047, 1319, 1047, 784, 988, 1175, 1568];
    notas.forEach(function (f, i) { campana(f, t0 + i * 0.4, 0.28); cascabel(t0 + i * 0.4); cascabel(t0 + i * 0.4 + 0.2); });
    setTimeout(function () { try { ctx.close(); } catch (e) {} }, DUR + 1500);
  }
  var quitarToque = function () { document.removeEventListener("touchend", sonar, true); document.removeEventListener("click", sonar, true); };
  var intentando = false;
  function sonar() {
    if (sonado || intentando) return;     // touchend y click llegan casi juntos: solo se acepta el primero
    intentando = true;
    var a;
    try { a = new Audio("navidad.mp3?v=1"); a.volume = 0.7; a.preload = "auto"; } catch (e) { sonado = true; quitarToque(); campanitas(); return; }
    var p = a.play();
    if (!p || !p.then) { intentando = false; return; }
    p.then(function () {
      sonado = true; quitarToque();
      setTimeout(function () { var v = a.volume; var iv = setInterval(function () { v -= 0.1; if (v <= 0.02) { clearInterval(iv); try { a.pause(); } catch (e) {} } else a.volume = v; }, 70); }, DUR - 700);
    }).catch(function (err) {
      if (err && err.name === "NotAllowedError") { intentando = false; return; }      // iOS aún no lo permite: se reintenta en el siguiente toque
      sonado = true; quitarToque(); campanitas();            // el archivo no existe o no se pudo cargar
    });
  }
  /* iPhone solo permite audio dentro de "touchend" o "click" (no de "pointerdown") */
  document.addEventListener("touchend", sonar, true);
  document.addEventListener("click", sonar, true);
})();
