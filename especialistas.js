/* =====================================================================
   ESPECIALISTAS DE ACCESORIOS
   Accesorios → Especialistas → (Paulina | Maricarmen González) →
     · Check-list especialistas de accesorios (semanal, se genera como imagen para compartir)
     · Accesorios por día (accesorios / AppleCare / bocinas y audífonos, semana domingo–sábado)
   Todo se guarda en el teléfono (semana por semana) y se respalda en Firebase solo cuando
   hay cambios (sin oyentes ni lecturas). No toca ningún otro dato de la app.
   ===================================================================== */
(function () {
  "use strict";

  const PERS = [{ k: "paulina", n: "Paulina" }, { k: "maricarmen", n: "Maricarmen González" }];
  const MARI = { nombre: "Maricarmen Guadalupe Gonzalez Rodriguez", emp: "642001-5", nomRep: "MARI GONZALEZ", fotoChk: "imágenes/especialistas/mari_checklist.jpg", fotoRep: "imágenes/especialistas/mari_reporte.jpg" };
  const DIAS = ["D", "L", "M", "M", "J", "V", "S"], DIAS_L = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  // tipo: d = diaria (meta = días laborales) · s = semanal (meta fija) · c = contador · ac = toma las ventas de AppleCare de "Accesorios por día"
  const TAREAS = [
    { id: "t1", tipo: "d", t: "Revisar limpieza de muebles, cajas de accesorios, evitando que se acumule polvo en los mismos, alineación de ganchos", b: "(Revisión Diaria, Poner énfasis en cajas blancas)" },
    { id: "t2", tipo: "d", t: "Revisar estado de etiquetas de manera que no queden rastros de pegamento en las cajas y de ser necesario cambiarlas", b: "(Revisión Diaria)" },
    { id: "t3", tipo: "d", t: "Elaboración diaria de ofertas vencidas, aplicadas y/o cambios de costo", b: "(Rev. Diaria)" },
    { id: "t4", tipo: "d", t: "Revisión diaria de sensores con la intención que suenen las antenas de la entrada", b: "(Revisión Diaria)" },
    { id: "t5", tipo: "d", t: "Revisión visual diaria de muebles en todo momento, evitando que queden huecos en los mismos", b: "(Rev. Diaria)" },
    { id: "t6", tipo: "d", t: "Kardex 5 artículos diarios", b: "(Revisión. Diaria)" },
    { id: "t7", tipo: "s", meta: 1, t: "Reporte de lento desplazamiento", b: "(Rev. Mensual)" },
    { id: "t8", tipo: "d", t: "Listas de costos mesas", b: "" },
    { id: "t9", tipo: "s", meta: 2, t: "Conteo de micas", b: "(2 veces por semana cotejando los dummy's, Lunes y Jueves)" },
    { id: "t10", tipo: "s", meta: 1, t: "Envío de fotos de todos los muebles de accesorios", b: "( de acuerdo al calendario establecido )" },
    { id: "t11", tipo: "s", meta: 1, t: "Capacitación continua a asesores respecto a nuevos productos y aquellos con lento desplazamientos a manera de clínicas o juntas, haciendo demostraciones si el producto lo amerita", b: "(Una vez a la semana)" },
    { id: "t12", tipo: "c", meta: 125, t: "Venta de cubos RokaCase, teniendo como objetivo incremento de ventas y se haga mención en el boletín", b: "(Buscar crecimiento mensual con apoyo de Gerencia, Supervisor de Zona y Supervisor de Accesorios)" },
    { id: "t13", tipo: "ac", meta: 3, t: "Venta de al menos 3 Apple Care a la semana", b: "(Apple Care general de acuerdo al tipo de tienda)" },
  ];

  /* ---------- utilidades ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const p2 = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  const semIni = off => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay() + (off || 0) * 7); return d; };
  const semTxt = off => { const a = semIni(off), b = new Date(a); b.setDate(a.getDate() + 6); return a.getMonth() === b.getMonth() ? a.getDate() + " al " + b.getDate() + " de " + MESES[b.getMonth()] : a.getDate() + " de " + MESES[a.getMonth()] + " al " + b.getDate() + " de " + MESES[b.getMonth()]; };
  const semCorta = off => { const a = semIni(off), b = new Date(a); b.setDate(a.getDate() + 6); const m = x => MESES[x.getMonth()].slice(0, 3); return a.getDate() + " " + m(a) + " – " + b.getDate() + " " + m(b); };
  const num7 = (a, v) => { const r = Array.isArray(a) ? a.slice(0, 7) : []; while (r.length < 7) r.push(v); return r; };
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  /* ---------- datos de la semana ---------- */
  const kSem = (k, off) => "ishop_esp_" + k + "_" + ymd(semIni(off));
  function leer(k, off) {
    const o = jget(kSem(k, off), {}) || {}, c = {};
    TAREAS.forEach(t => { c[t.id] = num7(o.c && o.c[t.id], 0); });
    return { c, de: num7(o.de, 0), a: num7(o.a, null), ac: num7(o.ac, null), b: num7(o.b, null) };
  }
  const timers = {};
  function guardar(k, off, d) {
    jset(kSem(k, off), d);
    clearTimeout(timers[k + off]);   // respaldo en Firebase 4 s después del último cambio (1 escritura)
    timers[k + off] = setTimeout(() => { try { if (typeof window.ishopLimSet === "function") window.ishopLimSet("esp_" + k + "_" + ymd(semIni(off)), { d: JSON.stringify(d), ts: Date.now() }); } catch (_) {} }, 4000);
  }

  /* ---------- perfiles ---------- */
  const perfil = k => k === "maricarmen" ? MARI : Object.assign({ nombre: "", emp: "", nomRep: "", foto: "" }, jget("ishop_esp_perfil_" + k, {}));
  const perfilSet = (k, o) => jset("ishop_esp_perfil_" + k, Object.assign(perfil(k), o));
  const fotoChk = p => p.fotoChk || p.foto || "", fotoRep = p => p.fotoRep || p.foto || "";
  const saltado = {};   // "Saltar" vale solo por esta visita (para pruebas)

  function aDataURL(file, max, q) {
    return new Promise(res => {
      const r = new FileReader();
      r.onerror = () => res(null);
      r.onload = () => { const im = new Image(); im.onerror = () => res(null); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", q)); }; im.src = r.result; };
      r.readAsDataURL(file);
    });
  }
  const cargarImg = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

  /* ---------- cálculo del check-list ---------- */
  function calc(d) {
    const lab = 7 - d.de.filter(Boolean).length;
    return TAREAS.map(t => {
      const vals = t.tipo === "ac" ? d.ac.map(v => v || 0) : d.c[t.id];
      const P = vals.reduce((a, b) => a + (+b || 0), 0), M = t.tipo === "d" ? Math.max(1, lab) : t.meta;
      return { P, M, pct: Math.round(P / M * 100), vals };
    });
  }
  const totalPct = r => r.length ? Math.round(r.reduce((a, x) => a + Math.min(100, x.pct), 0) / r.length) : 0;

  /* ---------- dibujo (canvas) ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function cover(c, im, x, y, w, h) { if (!im) return; const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); }
  function cen(c, t, x, y, w) { c.textAlign = "center"; c.fillText(t, x + w / 2, y); c.textAlign = "left"; }
  function envolver(c, partes, x, y, w, lh) {   // partes: [{t, bold}] → párrafo con negritas; devuelve alto usado
    const pal = []; partes.forEach(p => String(p.t || "").split(/\s+/).filter(Boolean).forEach(s => pal.push({ s, b: p.bold })));
    let cx = x, cy = y, n = 1;
    pal.forEach(p => { c.font = (p.b ? "bold " : "") + "21px Helvetica, Arial, sans-serif"; const ww = c.measureText(p.s + " ").width; if (cx + ww > x + w && cx > x) { cx = x; cy += lh; n++; } c.fillText(p.s, cx, cy); cx += ww; });
    return n;
  }
  function paloma(c, cx, cy, s) { c.save(); c.strokeStyle = "#111"; c.lineWidth = Math.max(3, s / 7); c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(cx - s * .36, cy + s * .02); c.lineTo(cx - s * .1, cy + s * .3); c.lineTo(cx + s * .4, cy - s * .32); c.stroke(); c.restore(); }
  const colorPct = p => p >= 75 ? "#b3e69b" : p >= 40 ? "#e6e98f" : p >= 15 ? "#f7c98b" : "#f7a191";

  async function dibujarChk(p, off, d) {
    const rows = calc(d), W = 1600, RH = 59, TOP = 300, H = TOP + 40 + TAREAS.length * RH + 46 + 24;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic";
    const im = await cargarImg(fotoChk(p));
    c.fillStyle = "#ddd"; c.fillRect(22, 14, 208, 250); cover(c, im, 24, 16, 204, 246);
    c.fillStyle = "#222"; c.font = "22px Helvetica, Arial, sans-serif";
    c.fillText("Nombre:", 250, 40); c.fillText("#Empleado:", 250, 128); c.fillText("Tienda:", 250, 168);
    const nom = (p.nombre || "").trim().split(/\s+/); const l1 = []; let ln = "";
    nom.forEach(w => { if (c.measureText((ln + " " + w).trim()).width > 420 && ln) { l1.push(ln); ln = w; } else ln = (ln + " " + w).trim(); }); if (ln) l1.push(ln);
    l1.slice(0, 3).forEach((t, i) => c.fillText(t, 380, 40 + i * 24));
    c.fillText(p.emp || "", 380, 128); c.fillText("2665 iShop Morelia", 380, 168);
    c.font = "bold 36px Helvetica, Arial, sans-serif"; const tt = "Checklist especialistas de accesorios"; cen(c, tt, 520, 232, W - 520);
    const tw = c.measureText(tt).width; c.fillStyle = "#111"; c.fillRect(520 + (W - 520 - tw) / 2, 240, tw, 3);
    // encabezado verde
    const X0 = 18, DW = 48, xP = X0 + 7 * DW, xM = xP + 48, xPc = xM + 48, xT = xPc + 70, WT = W - 32 - xT;
    c.fillStyle = "#62d62f"; c.fillRect(X0, TOP - 38, W - 32 - X0, 38);
    c.fillStyle = "#111"; c.font = "bold 22px Helvetica, Arial, sans-serif";
    DIAS.forEach((l, i) => cen(c, l, X0 + i * DW, TOP - 11, DW)); cen(c, "P", xP, TOP - 11, 48); cen(c, "M", xM, TOP - 11, 48); cen(c, "%", xPc, TOP - 11, 70);
    cen(c, "Semana del  -  " + semTxt(off), xT, TOP - 11, WT);
    // filas
    TAREAS.forEach((t, i) => {
      const y = TOP + i * RH, r = rows[i];
      c.strokeStyle = "#9a9a9a"; c.lineWidth = 1;
      for (let j = 0; j < 7; j++) {
        const x = X0 + j * DW; c.fillStyle = d.de[j] ? "#c9f2ef" : (t.tipo === "c" || t.tipo === "ac") ? "#fff" : "#e6e6e6"; c.fillRect(x, y, DW, RH); c.strokeRect(x, y, DW, RH);
        if (d.de[j]) { c.fillStyle = "#16335a"; c.font = "bold 20px Helvetica, Arial, sans-serif"; cen(c, "DE", x, y + 36, DW); }
        else if (t.tipo === "c" || t.tipo === "ac") { c.fillStyle = "#111"; c.font = "22px Helvetica, Arial, sans-serif"; cen(c, String(r.vals[j] || 0), x, y + 36, DW); }
        else { c.fillStyle = "#fff"; rr(c, x + 11, y + 17, 26, 26, 5); c.fill(); c.strokeStyle = "#8a8a8a"; c.stroke(); if (r.vals[j]) paloma(c, x + 24, y + 31, 26); }
      }
      [[xP, 48, "#ffd04a", r.P], [xM, 48, "#ffd04a", r.M]].forEach(z => { c.fillStyle = z[2]; c.fillRect(z[0], y, z[1], RH); c.strokeStyle = "#9a9a9a"; c.strokeRect(z[0], y, z[1], RH); c.fillStyle = "#111"; c.font = "bold 24px Helvetica, Arial, sans-serif"; cen(c, String(z[3]), z[0], y + 37, z[1]); });
      c.fillStyle = colorPct(r.pct); c.fillRect(xPc, y, 70, RH); c.strokeStyle = "#9a9a9a"; c.strokeRect(xPc, y, 70, RH); c.fillStyle = "#111"; c.font = "22px Helvetica, Arial, sans-serif"; cen(c, r.pct + "%", xPc, y + 36, 70);
      c.fillStyle = "#fff"; c.fillRect(xT, y, WT, RH); c.strokeStyle = "#9a9a9a"; c.strokeRect(xT, y, WT, RH);
      c.fillStyle = "#111"; const n = (() => { c.save(); const k = envolver(c, [{ t: t.t }, { t: t.b, bold: true }], xT + 8, y + 24, WT - 16, 24); c.restore(); return k; })();
    });
    const yt = TOP + TAREAS.length * RH;
    c.fillStyle = "#62d62f"; c.fillRect(X0, yt, W - 32 - X0, 46); c.strokeStyle = "#9a9a9a"; c.strokeRect(X0, yt, W - 32 - X0, 46);
    c.fillStyle = colorPct(totalPct(rows)); c.fillRect(xPc, yt, 70, 46); c.strokeRect(xPc, yt, 70, 46);
    c.fillStyle = "#111"; c.font = "bold 24px Helvetica, Arial, sans-serif"; cen(c, totalPct(rows) + "%", xPc, yt + 31, 70);
    return cv;
  }

  async function dibujarRep(p, off, d) {
    const W = 1600, H = 760, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#02020a"); g.addColorStop(.45, "#12124d"); g.addColorStop(1, "#3a37d8"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fff"; c.font = "500 50px Helvetica, Arial, sans-serif"; cen(c, "REPORTE DE VENTAS SEMANAL ISHOP MORELIA ACCESORIOS", 0, 82, W);
    c.fillStyle = "rgba(255,255,255,.72)"; c.font = "28px Helvetica, Arial, sans-serif"; cen(c, "Semana del " + semTxt(off), 0, 128, W);
    const im = await cargarImg(fotoRep(p));
    if (im) { c.fillStyle = "#fff"; c.fillRect(56, 156, 176, 226); cover(c, im, 60, 160, 168, 218); }
    c.fillStyle = "#fff"; c.font = "44px Helvetica, Arial, sans-serif"; c.textAlign = "right"; c.fillText("ESPECIALISTA: " + (p.nomRep || p.nombre || "").toUpperCase(), W - 60, 215); c.textAlign = "left";
    const LX = 60, LW = 190, GAP = 12, CW = (W - 60 - LX - LW - GAP * 8) / 8, hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const ini = semIni(off), box = (x, y, w, h, t, f, col) => { c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 10; c.shadowOffsetY = 3; rr(c, x, y, w, h, 12); c.fill(); c.shadowColor = "transparent"; c.fillStyle = col || "#111"; c.font = f; cen(c, t, x, y + h / 2 + 10, w); };
    const hdr = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO", "TOTAL"], Y0 = 400;
    hdr.forEach((t, j) => box(LX + LW + GAP + j * (CW + GAP), Y0, CW, 66, t, j === 7 ? "bold 21px Helvetica, Arial, sans-serif" : "20px Helvetica, Arial, sans-serif"));
    [["N. ACCESORIOS", d.a], ["AC", d.ac], ["BOCINAS / AUDÍFONOS", d.b]].forEach((f, i) => {
      const y = Y0 + 84 + i * 90; box(LX, y, LW, 74, f[0], f[0].length > 10 ? "bold 17px Helvetica, Arial, sans-serif" : "bold 24px Helvetica, Arial, sans-serif");
      let tot = 0;
      for (let j = 0; j < 7; j++) {
        const dia = new Date(ini); dia.setDate(ini.getDate() + j); let t = "", col = "#111";
        if (d.de[j]) { t = "D"; col = "#16335a"; } else if (f[1][j] != null) { t = String(f[1][j]); tot += +f[1][j] || 0; } else if (dia < hoy) { t = "X"; col = "#b0b0b0"; }
        box(LX + LW + GAP + j * (CW + GAP), y, CW, 74, t, "30px Helvetica, Arial, sans-serif", col);
      }
      box(LX + LW + GAP + 7 * (CW + GAP), y, CW, 74, String(tot), "bold 32px Helvetica, Arial, sans-serif", "#2b28c9");
    });
    c.fillStyle = "rgba(255,255,255,.6)"; c.font = "22px Helvetica, Arial, sans-serif"; c.fillText("D = descanso   ·   X = sin registro", 60, 720);
    return cv;
  }

  async function compartir(cv, nombre) {
    const blob = await new Promise(r => cv.toBlob(r, "image/png")); if (!blob) return;
    const f = new File([blob], nombre + ".png", { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre + ".png"; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- interfaz ---------- */
  const css = `
  #espOv{ position:fixed; inset:0; z-index:2147483000; display:flex; flex-direction:column; background:var(--bg,#f2f2f7); color:var(--text,#111); }
  #espOv .top{ display:flex; align-items:center; justify-content:space-between; padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px; border-bottom:1px solid var(--border,#e5e5ea); }
  #espOv .top b{ font-size:17px; } #espOv .top button{ border:0; background:none; color:var(--accent,#0071e3); font:inherit; font-size:16px; font-weight:600; padding:8px 4px; min-width:64px; }
  #espOv .top button:last-child{ text-align:right; }
  #espOv .body{ flex:1; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:14px 14px calc(env(safe-area-inset-bottom,0px) + 40px); }
  .es-h{ margin:4px 2px 14px; } .es-h h2{ margin:0; font-size:26px; font-weight:800; letter-spacing:-.02em; } .es-h p{ margin:3px 0 0; color:var(--text-secondary); font-size:14.5px; }
  .es-card{ display:flex; align-items:center; gap:12px; width:100%; margin-bottom:10px; padding:16px; border:1px solid var(--border,#e5e5ea); border-radius:18px; background:var(--surface,#fff); color:inherit; font:inherit; text-align:left; }
  .es-card:active{ transform:scale(.985); } .es-card b{ display:block; font-size:18px; } .es-card small{ display:block; margin-top:2px; color:var(--text-secondary); font-size:13.5px; }
  .es-ic{ flex:none; width:44px; height:44px; border-radius:13px; display:grid; place-items:center; font-size:22px; background:linear-gradient(135deg,#5a7cff,#3b3fd0); color:#fff; }
  .es-ic.o{ background:linear-gradient(135deg,#ff9f0a,#e0561b); } .es-ic.g{ background:linear-gradient(135deg,#34c759,#1a8f4a); }
  .es-sem{ display:flex; gap:8px; margin-bottom:12px; } .es-sem button{ flex:1; padding:10px; border:0; border-radius:12px; font:inherit; font-size:14.5px; font-weight:650; background:rgba(120,120,128,.16); color:inherit; } .es-sem button.on{ background:var(--accent,#0071e3); color:#fff; }
  .es-de{ display:flex; gap:6px; margin-bottom:14px; flex-wrap:wrap; } .es-de button{ flex:1; min-width:40px; padding:9px 0; border:1px solid var(--border,#d1d1d6); border-radius:11px; background:var(--surface,#fff); color:inherit; font:inherit; font-size:13px; font-weight:700; } .es-de button.on{ background:#c9f2ef; border-color:#7fd6cf; color:#16335a; }
  .es-t{ margin-bottom:10px; padding:12px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); }
  .es-t p{ margin:0 0 10px; font-size:14px; line-height:1.35; } .es-t p b{ font-weight:700; }
  .es-g{ display:grid; grid-template-columns:repeat(7,1fr); gap:5px; } .es-g button,.es-g div{ height:44px; border:0; border-radius:10px; background:rgba(120,120,128,.14); color:inherit; font:inherit; font-size:18px; font-weight:700; position:relative; -webkit-user-select:none; user-select:none; }
  .es-g small{ display:block; font-size:10.5px; color:var(--text-secondary); font-weight:600; margin-bottom:3px; text-align:center; }
  .es-g .v{ background:#b3e69b; color:#111; } .es-g .z{ background:#c9f2ef; color:#16335a; font-size:14px; } .es-g .n{ background:rgba(0,113,227,.16); color:var(--accent,#0071e3); }
  .es-r{ display:flex; justify-content:space-between; margin-top:9px; font-size:13.5px; color:var(--text-secondary); } .es-r b{ color:var(--text); }
  .es-tot{ margin:12px 0; padding:14px; border-radius:16px; background:linear-gradient(135deg,#62d62f,#2fae4a); color:#fff; display:flex; justify-content:space-between; font-size:17px; font-weight:800; }
  .es-go{ width:100%; padding:15px; border:0; border-radius:15px; background:var(--accent,#0071e3); color:#fff; font:inherit; font-size:16.5px; font-weight:750; margin-top:6px; } .es-go.s{ background:rgba(120,120,128,.18); color:inherit; }
  .es-day{ margin-bottom:12px; padding:14px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); } .es-day.hoy{ border-color:var(--accent,#0071e3); }
  .es-day h3{ margin:0 0 10px; font-size:16px; display:flex; justify-content:space-between; } .es-day h3 span{ font-size:12.5px; font-weight:600; color:var(--text-secondary); }
  .es-f{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:8px; } .es-f label{ font-size:15px; font-weight:600; flex:1; }
  .es-st{ display:flex; align-items:center; gap:8px; } .es-st button{ width:38px; height:38px; border:0; border-radius:11px; background:rgba(120,120,128,.18); color:inherit; font-size:20px; font-weight:700; } .es-st span{ min-width:34px; text-align:center; font-size:18px; font-weight:800; }
  .es-in{ width:96px; box-sizing:border-box; padding:9px 10px; border:1px solid var(--border,#c7c7cc); border-radius:11px; background:transparent; color:inherit; font:inherit; font-size:17px; font-weight:700; text-align:center; }
  .es-pv{ display:block; width:100%; border-radius:12px; margin-bottom:12px; border:1px solid var(--border,#e5e5ea); }
  .es-mod{ position:fixed; inset:0; z-index:2147483600; display:flex; align-items:flex-end; justify-content:center; background:rgba(0,0,0,.45); } .es-mod>div{ width:100%; max-width:520px; box-sizing:border-box; padding:20px 18px calc(env(safe-area-inset-bottom,0px) + 20px); border-radius:22px 22px 0 0; background:var(--surface,#fff); color:var(--text,#111); }
  .es-mod h3{ margin:0 0 4px; font-size:20px; } .es-mod p{ margin:0 0 12px; color:var(--text-secondary); font-size:14px; }
  .es-mod input[type=text]{ width:100%; box-sizing:border-box; margin-bottom:10px; padding:13px 14px; border:1px solid var(--border,#c7c7cc); border-radius:13px; background:transparent; color:inherit; font:inherit; font-size:17px; }
  .es-ph{ display:flex; align-items:center; gap:12px; margin-bottom:12px; } .es-ph img{ width:56px; height:70px; object-fit:cover; border-radius:10px; background:rgba(120,120,128,.2); } .es-ph button{ padding:10px 14px; border:0; border-radius:12px; background:rgba(120,120,128,.18); color:inherit; font:inherit; font-weight:650; }
  .es-err{ color:#e5392e; font-size:13.5px; min-height:18px; margin-bottom:4px; }
  .es-row2{ display:flex; gap:10px; } .es-row2 button{ flex:1; padding:14px; border:0; border-radius:14px; font:inherit; font-size:16px; font-weight:700; background:rgba(120,120,128,.18); color:inherit; } .es-row2 .ok{ background:var(--accent,#0071e3); color:#fff; }
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function modalPerfil({ titulo, sub, campos, foto, valores, validar }) {   // devuelve Promise<valores | null> (null = saltar)
    return new Promise(res => {
      const m = document.createElement("div"); m.className = "es-mod"; let fotoV = valores.foto || "";
      m.innerHTML = `<div><h3>${esc(titulo)}</h3><p>${esc(sub)}</p>${campos.map(c => `<input type="text" data-c="${c.id}" placeholder="${esc(c.ph)}" value="${esc(valores[c.id] || "")}" autocomplete="off" autocapitalize="words">`).join("")}
        ${foto ? `<div class="es-ph"><img alt="" ${fotoV ? `src="${fotoV}"` : ""}><button type="button" data-ph="1">📷 ${fotoV ? "Cambiar foto" : "Subir foto"}</button><input type="file" accept="image/*" hidden></div>` : ""}
        <div class="es-err"></div><div class="es-row2"><button type="button" data-sk="1">Saltar</button><button type="button" class="ok" data-ok="1">Aceptar</button></div></div>`;
      document.body.appendChild(m);
      const fi = m.querySelector("input[type=file]"), im = m.querySelector(".es-ph img");
      if (fi) { m.querySelector("[data-ph]").addEventListener("click", () => fi.click()); fi.addEventListener("change", async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; const u = await aDataURL(f, 480, .72); if (u) { fotoV = u; im.src = u; m.querySelector("[data-ph]").textContent = "📷 Cambiar foto"; } }); }
      m.addEventListener("click", e => {
        if (e.target.closest("[data-sk]")) { m.remove(); res(null); }
        else if (e.target.closest("[data-ok]")) {
          const v = { foto: fotoV }; m.querySelectorAll("[data-c]").forEach(i => { v[i.dataset.c] = i.value.trim().replace(/\s+/g, " "); });
          const err = validar(v); if (err) { m.querySelector(".es-err").textContent = err; return; } m.remove(); res(v);
        }
      });
    });
  }

  window.ishopEspecialistas = function () {
    const old = document.getElementById("espOv"); if (old) old.remove();
    const ov = document.createElement("div"); ov.id = "espOv";
    ov.innerHTML = `<div class="top"><button type="button" data-back="1">Atrás</button><b></b><button type="button" data-close="1">Cerrar</button></div><div class="body"></div>`;
    document.body.appendChild(ov);
    const body = ov.querySelector(".body"), tit = ov.querySelector("b"), back = ov.querySelector("[data-back]");
    let vista = "pick", k = null, off = new Date().getDay() === 0 ? -1 : 0, datos = null, prev = null;   // domingo: por defecto la semana que acaba de cerrar

    const ir = (v, ant) => { vista = v; prev = ant === undefined ? prev : ant; pinta(); body.scrollTop = 0; };
    const persona = () => PERS.find(x => x.k === k);
    const sv = () => guardar(k, off, datos);

    function pinta() {
      back.style.visibility = vista === "pick" ? "hidden" : "visible";
      if (vista === "pick") { tit.textContent = "Especialistas"; body.innerHTML = `<div class="es-h"><h2>¿Quién entra?</h2><p>Elige tu usuario.</p></div>${PERS.map(x => `<button type="button" class="es-card" data-p="${x.k}"><span class="es-ic">${esc(x.n[0])}</span><span><b>${esc(x.n)}</b><small>Especialista de accesorios</small></span></button>`).join("")}`; return; }
      if (vista === "menu") { tit.textContent = persona().n; body.innerHTML = `<div class="es-h"><h2>${esc(persona().n)}</h2><p>Elige un apartado.</p></div>
        <button type="button" class="es-card" data-v="chk"><span class="es-ic g">✓</span><span><b>Check-list especialistas de accesorios</b><small>Semanal · se genera el documento para compartir</small></span></button>
        <button type="button" class="es-card" data-v="dia"><span class="es-ic o">#</span><span><b>Accesorios por día</b><small>Accesorios, AppleCare, bocinas y audífonos · reporte semanal</small></span></button>`; return; }
      datos = datos || leer(k, off);
      const semBar = `<div class="es-sem"><button type="button" data-w="-1" class="${off === -1 ? "on" : ""}">Semana anterior</button><button type="button" data-w="0" class="${off === 0 ? "on" : ""}">Esta semana</button></div>`;
      if (vista === "chk") {
        tit.textContent = "Check-list"; const r = calc(datos);
        body.innerHTML = `<div class="es-h"><h2>Check-list</h2><p>Semana del ${esc(semTxt(off))}</p></div>${semBar}
          <div class="es-h" style="margin-bottom:6px"><p style="font-weight:700">Días de descanso (DE)</p></div>
          <div class="es-de">${DIAS_L.map((n, i) => `<button type="button" data-de="${i}" class="${datos.de[i] ? "on" : ""}">${n.slice(0, 3)}</button>`).join("")}</div>
          ${TAREAS.map((t, i) => { const x = r[i], auto = t.tipo === "ac"; return `<div class="es-t"><p>${esc(t.t)} <b>${esc(t.b)}</b></p><div class="es-g">${DIAS.map((l, j) => `<small>${l}</small>`).join("")}${x.vals.map((v, j) => datos.de[j] ? `<div class="z">DE</div>` : (t.tipo === "c" ? `<button type="button" data-n="${t.id}" data-j="${j}" class="${v ? "n" : ""}">${v || ""}</button>` : auto ? `<div class="${v ? "n" : ""}">${v || ""}</div>` : `<button type="button" data-ck="${t.id}" data-j="${j}" class="${v ? "v" : ""}">${v ? "✓" : ""}</button>`)).join("")}</div>
            <div class="es-r"><span>${auto ? "Se toma de “Accesorios por día” (AC)" : t.tipo === "c" ? "Toca +1 · mantén presionado −1" : ""}</span><span><b>${x.P}</b> de ${x.M} · <b>${x.pct}%</b></span></div></div>`; }).join("")}
          <div class="es-tot"><span>Total</span><span>${totalPct(r)}%</span></div>
          <button type="button" class="es-go" data-gen="chk">Generar documento</button>`; return;
      }
      if (vista === "dia") {
        tit.textContent = "Accesorios por día"; const hoyI = new Date().getDay(), ini = semIni(off);
        body.innerHTML = `<div class="es-h"><h2>Accesorios por día</h2><p>Semana del ${esc(semTxt(off))}</p></div>${semBar}
          ${DIAS_L.map((n, j) => { const f = new Date(ini); f.setDate(ini.getDate() + j); const hoy = off === 0 && j === hoyI, des = datos.de[j];
            return `<div class="es-day ${hoy ? "hoy" : ""}"><h3>${n}${hoy ? " · hoy" : ""}<span>${f.getDate()} ${MESES[f.getMonth()].slice(0, 3)}</span></h3>
            ${des ? `<div class="es-f"><label>Día de descanso</label><button type="button" class="es-go s" style="width:auto;margin:0;padding:9px 14px" data-de="${j}">Quitar descanso</button></div>` : `
            <div class="es-f"><label>N. Accesorios</label><input class="es-in" inputmode="numeric" data-f="a" data-j="${j}" value="${datos.a[j] == null ? "" : datos.a[j]}" placeholder="0"></div>
            <div class="es-f"><label>AppleCare</label><div class="es-st"><button type="button" data-s="ac" data-j="${j}" data-d="-1">−</button><span>${datos.ac[j] == null ? "–" : datos.ac[j]}</span><button type="button" data-s="ac" data-j="${j}" data-d="1">+</button></div></div>
            <div class="es-f"><label>Bocinas / audífonos</label><div class="es-st"><button type="button" data-s="b" data-j="${j}" data-d="-1">−</button><span>${datos.b[j] == null ? "–" : datos.b[j]}</span><button type="button" data-s="b" data-j="${j}" data-d="1">+</button></div></div>`}</div>`; }).join("")}
          <button type="button" class="es-go" data-gen="rep">Generar reporte semanal</button>`; return;
      }
      if (vista === "pv") { body.innerHTML = `<div class="es-h"><h2>${prev === "chk" ? "Documento" : "Reporte"}</h2><p>Listo para compartir.</p></div><img class="es-pv" id="espImg" alt=""><button type="button" class="es-go" data-share="1">Compartir</button><button type="button" class="es-go s" data-share="1" data-dl="1">Guardar imagen</button>`; return; }
    }

    let ultimo = null;
    async function generar(tipo) {
      const p = perfil(k);
      if (k === "paulina") {
        if (tipo === "chk" && !p.nombre && !saltado.chk) {
          const v = await modalPerfil({ titulo: "Tu nombre completo", sub: "Nombre y dos apellidos. Se usa en el documento.", campos: [{ id: "nombre", ph: "Nombre y dos apellidos" }, { id: "emp", ph: "# de empleado (opcional)" }], foto: true, valores: { nombre: p.nombre, emp: p.emp, foto: p.foto }, validar: v => v.nombre.split(" ").length < 3 ? "Escribe tu nombre y los dos apellidos." : "" });
          if (v) perfilSet(k, { nombre: v.nombre, emp: v.emp, foto: v.foto || p.foto }); else saltado.chk = true;
        }
        if (tipo === "rep" && !p.nomRep && !saltado.rep) {
          const v = await modalPerfil({ titulo: "Tu nombre", sub: "Nombre y un apellido. Sale en el reporte semanal.", campos: [{ id: "nomRep", ph: "Nombre y apellido" }], foto: !p.foto, valores: { nomRep: p.nomRep, foto: p.foto }, validar: v => v.nomRep.split(" ").length < 2 ? "Escribe tu nombre y un apellido." : "" });
          if (v) perfilSet(k, { nomRep: v.nomRep, foto: v.foto || p.foto }); else saltado.rep = true;
        }
      }
      const q = perfil(k), pf = tipo === "chk" ? { nombre: q.nombre || persona().n, emp: q.emp, fotoChk: fotoChk(q) } : { nomRep: q.nomRep || q.nombre || persona().n, fotoRep: fotoRep(q) };
      const cv = tipo === "chk" ? await dibujarChk(pf, off, datos) : await dibujarRep(pf, off, datos);
      ultimo = { cv, nombre: (tipo === "chk" ? "Checklist-" : "Reporte-") + persona().n.replace(/\s+/g, "") + "-" + ymd(semIni(off)) };
      ir("pv", tipo); document.getElementById("espImg").src = cv.toDataURL("image/jpeg", .9);
    }

    ov.addEventListener("click", e => {
      const t = e.target; let b;
      if (t.closest("[data-close]")) { ov.remove(); return; }
      if (t.closest("[data-back]")) { if (vista === "pv") ir(prev === "chk" ? "chk" : "dia"); else if (vista === "chk" || vista === "dia") ir("menu"); else ir("pick"); return; }
      if ((b = t.closest("[data-p]"))) { k = b.dataset.p; datos = null; ir("menu"); }
      else if ((b = t.closest("[data-v]"))) { datos = leer(k, off); ir(b.dataset.v); }
      else if ((b = t.closest("[data-w]"))) { off = +b.dataset.w; datos = leer(k, off); pinta(); }
      else if ((b = t.closest("[data-de]"))) { const j = +b.dataset.de; datos.de[j] = datos.de[j] ? 0 : 1; sv(); pinta(); }
      else if ((b = t.closest("[data-ck]"))) { const a = datos.c[b.dataset.ck], j = +b.dataset.j; a[j] = a[j] ? 0 : 1; sv(); pinta(); }
      else if ((b = t.closest("[data-n]"))) { if (Date.now() - lpAt < 800) return; const a = datos.c[b.dataset.n], j = +b.dataset.j; a[j] = (a[j] || 0) + 1; sv(); pinta(); }
      else if ((b = t.closest("[data-s]"))) { const a = datos[b.dataset.s], j = +b.dataset.j; a[j] = Math.max(0, (a[j] || 0) + (+b.dataset.d)); sv(); pinta(); }
      else if ((b = t.closest("[data-gen]"))) generar(b.dataset.gen);
      else if ((b = t.closest("[data-share]")) && ultimo) compartir(ultimo.cv, ultimo.nombre);
    });
    ov.addEventListener("input", e => { const i = e.target.closest("[data-f]"); if (!i) return; const v = i.value.replace(/[^0-9]/g, ""); datos.a[+i.dataset.j] = v === "" ? null : +v; sv(); });
    // mantener presionado en un contador = −1
    let lp = null, lpAt = 0;
    ov.addEventListener("touchstart", e => { const b = e.target.closest("[data-n]"); if (!b) return; lp = setTimeout(() => { lpAt = Date.now(); const a = datos.c[b.dataset.n], j = +b.dataset.j; a[j] = Math.max(0, (a[j] || 0) - 1); sv(); pinta(); }, 550); }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach(ev => ov.addEventListener(ev, () => { clearTimeout(lp); }, { passive: true }));
    pinta();
  };
})();
