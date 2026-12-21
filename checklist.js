/* =====================================================================
   CHECKLIST DE RECOMPRA TRADE IN — Asesores → Checklist (iPhone · Mac · Watch · iPad)
   · Equipo: se elige del catálogo de Existencias (datos/escaner.json): modelo, capacidad y color.
   · Serie / IMEI 1 / IMEI 2: se escriben o se escanean con la cámara (recuadro de lectura + botón "Usar este código").
   · Genera un PDF tamaño carta. El borrador queda guardado en el teléfono. No usa Firebase.
   ===================================================================== */
(function () {
  "use strict";
  const KEY = "ishop_ck_v1", TIENDA = "ISHOP MORELIA", SC = 2.5, W = 1320, H = 1708;
  const BAT = "4) CONDICION DE BATERIA 85%", TECH = "DIAGNOSTICO TECHPEOPLE", EST = "1) CONDICIÓN ESTETICA", PANT = "ESTADO DE LA PANTALLA";
  const TIPOS = {
    iphone: { t: "iPhone", ic: "📱", sec: "iPhone", g: "linear-gradient(125deg,#0a84ff,#5e5ce6)", imei: true,
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) " + TECH, "6) SIN BLOQUEO DE COMPAÑIA TELEFONICA", "7) RESTAURACIÓN DEL EQUIPO\nSIN REPORTE DE ROBO Y SIN APPLE ID", "8) EQUIPO CON APPLE ID DE TIENDA"] },
    mac: { t: "Mac", ic: "💻", sec: "Mac", g: "linear-gradient(125deg,#30b0c7,#0a84ff)",
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) CARGADOR Y CABLE", "6) " + TECH, "7) RESTAURACIÓN DEL EQUIPO\nSIN APPLE ID", "8) EQUIPO CON APPLE ID DE TIENDA"] },
    watch: { t: "Watch", ic: "⌚", sec: "Watch", g: "linear-gradient(125deg,#ff375f,#ff9f0a)",
      items: [EST, "2) ESTADO DIGITAL CROWN Y BOTON", "3) ESTADO DE LA PANTALLA Y SENSORES", BAT, "5) " + TECH, "6) RESTAURACIÓN DEL EQUIPO SIN APPLE ID", "7) ENLACE CON APPLE ID DE TIENDA"] },
    ipad: { t: "iPad", ic: "▭", sec: "iPad", g: "linear-gradient(125deg,#8e5bd0,#5e5ce6)",
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) " + TECH, "6) RESTAURACIÓN DEL EQUIPO SIN APPLE ID", "7) EQUIPO CON APPLE ID DE TIENDA"] },
  };
  const ORDEN = ["iphone", "mac", "watch", "ipad"];
  const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

  /* ---------- utilidades ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const fechaHoy = () => { const d = new Date(); return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear(); };
  const miNombre = () => { try { return String((typeof ishopAjustes === "function" ? ishopAjustes().nombre : JSON.parse(localStorage.getItem("ishop_ajustes") || "{}").nombre) || "").trim(); } catch (_) { return ""; } };
  const gerentes = () => { try { const c = JSON.parse(localStorage.getItem("ishop_cfg") || "{}"); const a = JSON.parse(c.cotAut || "[]"); return Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : []; } catch (_) { return []; } };
  const VALID = {
    serie: c => /^[A-Z0-9]{8,14}$/i.test(c) && !/^\d{15}$/.test(c),
    imei: c => /^\d{15}$/.test(c),
  };
  const capTxt = c => { c = String(c || "").trim(); if (!c) return ""; try { return typeof exCap === "function" ? exCap(c) : c; } catch (_) { return c; } };

  /* ---------- catálogo ---------- */
  function catalogo(sec) {
    const out = {}; let c = {};
    try { c = typeof exCatalogo === "function" ? exCatalogo() : {}; } catch (_) {}
    Object.keys(c).forEach(upc => {
      const e = c[upc]; if (!e || !e.modelo || (e.seccion || "Otros") !== sec || /^caja\b/i.test(e.modelo)) return;
      const m = (out[e.modelo] = out[e.modelo] || { caps: [], colores: [] });
      const cap = String(e.capacidad || "").trim(), col = String(e.color || "").trim();
      if (cap && !/^n\/?a$/i.test(cap) && !m.caps.includes(cap)) m.caps.push(cap); if (col && !m.colores.includes(col)) m.colores.push(col);
    });
    Object.keys(out).forEach(k => { const m = out[k]; try { if (typeof exCapNum === "function") m.caps.sort((a, b) => exCapNum(a) - exCapNum(b)); } catch (_) {} });
    return out;
  }

  /* ---------- estado (un borrador por tipo) ---------- */
  const vacio = () => ({ otro: 0, modelo: "", cap: "", color: "", eq: "", serie: "", imei1: "", imei2: "", nombre: "", cel: "", rfc: "", bat: "", gerente: "", asesor: "", asEd: 0, firma: "" });
  const leer = t => { const D = Object.assign(vacio(), (jget(KEY, {}) || {})[t] || {}); if (!D.asEd) D.asesor = miNombre(); return D; };
  const guardar = (t, D) => { const a = jget(KEY, {}) || {}; a[t] = D; jset(KEY, a); };

  /* ---------- estilos ---------- */
  function css() {
    if (document.getElementById("ckCss")) return;
    const st = document.createElement("style"); st.id = "ckCss";
    st.textContent = `
    .ck-w{ padding:6px 2px 80px; --ckb:rgba(120,120,128,.34); }
    .ck-w h2{ margin:6px 2px 2px; font-size:30px; letter-spacing:-.02em; } .ck-w .ck-s{ margin:0 2px 14px; color:var(--text-secondary); font-size:14px; }
    .ck-m{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .ck-mc{ border:0; color:#fff; text-align:left; border-radius:22px; padding:18px 16px; min-height:128px; display:flex; flex-direction:column; justify-content:space-between; font:inherit; box-shadow:0 12px 26px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.22); }
    .ck-mc:active{ transform:scale(.97); } .ck-mc span{ font-size:34px; line-height:1; } .ck-mc b{ font-size:21px; letter-spacing:-.01em; } .ck-mc small{ opacity:.85; font-size:12.5px; }
    .ck-c{ background:var(--surface,#fff); border:1px solid var(--ckb); border-radius:20px; padding:14px; margin:0 0 14px; }
    .ck-c>b.ck-t{ display:block; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--text-secondary); margin:0 0 10px; }
    .ck-f{ display:block; font-size:12px; font-weight:700; color:var(--text-secondary); margin:10px 2px 4px; } .ck-f:first-of-type{ margin-top:0; }
    .ck-w input,.ck-w select{ width:100%; box-sizing:border-box; font:inherit; font-size:16px; padding:11px 12px; border:1px solid var(--ckb); border-radius:13px; background:var(--bg,#f5f5f7); color:var(--text); text-transform:none; }
    .ck-r{ display:flex; gap:8px; } .ck-r>*{ flex:1; min-width:0; }
    .ck-sc-r{ display:flex; gap:8px; } .ck-sc-r input{ flex:1; } .ck-cam{ flex:none; width:52px; border:0; border-radius:13px; background:var(--accent,#0071e3); color:#fff; font-size:22px; }
    .ck-ban{ display:flex; justify-content:space-between; gap:10px; padding:12px 14px; border-radius:16px; background:rgba(120,120,128,.14); font-size:13px; font-weight:800; letter-spacing:.03em; margin-bottom:14px; }
    .ck-sig{ width:100%; height:150px; border:1px dashed var(--ckb); border-radius:14px; background:#fff; touch-action:none; display:block; }
    .ck-lnk{ border:0; background:none; color:var(--accent); font:inherit; font-weight:700; padding:8px 2px; }
    .ck-go{ width:100%; border:0; border-radius:16px; padding:16px; font:inherit; font-size:17px; font-weight:800; background:var(--accent,#0071e3); color:#fff; margin-top:6px; }
    .ck-go.s{ background:rgba(120,120,128,.16); color:var(--text); } .ck-go:disabled{ opacity:.55; }
    .ck-nt{ font-size:12.5px; color:var(--text-secondary); margin:6px 4px 0; line-height:1.4; }
    .ck-ov{ position:fixed; inset:0; z-index:100010; display:flex; flex-direction:column; background:#000; color:#fff; }
    .ck-ov .top{ display:flex; align-items:center; justify-content:space-between; padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px; background:rgba(28,28,30,.96); }
    .ck-ov .top button{ border:0; background:none; color:#0a84ff; font:inherit; font-size:16px; font-weight:600; padding:8px 4px; }
    .ck-ov .bd{ flex:1; overflow-y:auto; padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 24px); background:var(--bg,#f2f2f7); color:var(--text); }
    .ck-ov .bd img{ display:block; width:100%; height:auto; border-radius:6px; box-shadow:0 4px 18px rgba(0,0,0,.2); margin:0 0 12px; background:#fff; }
    .ck-rd{ flex:1; display:flex; flex-direction:column; justify-content:center; min-height:0; } .ck-rd #ckRd{ width:100%; }
    .ck-bt{ padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 16px); background:rgba(28,28,30,.96); text-align:center; }
    .ck-chip{ font-size:20px; font-weight:800; letter-spacing:.04em; min-height:28px; margin-bottom:6px; word-break:break-all; } .ck-chip.no{ font-size:14px; font-weight:600; opacity:.7; }
    .ck-hint{ font-size:13px; opacity:.75; margin-bottom:10px; }
    .ck-use{ width:100%; border:0; border-radius:16px; padding:15px; font:inherit; font-size:17px; font-weight:800; background:#30d158; color:#000; } .ck-use:disabled{ background:#3a3a3c; color:#8e8e93; }`;
    document.head.appendChild(st);
  }

  /* ---------- menú: 4 tarjetas ---------- */
  window.buildChecklistMenu = function () {
    css();
    const w = document.createElement("div"); w.className = "ck-w";
    w.innerHTML = `<h2>Checklist</h2><p class="ck-s">Recompra Trade In · elige el tipo de equipo.</p><div class="ck-m">${ORDEN.map(k => `<button type="button" class="ck-mc" data-k="${k}" style="background:${TIPOS[k].g}"><span>${TIPOS[k].ic}</span><div><b>${TIPOS[k].t}</b><br><small>${TIPOS[k].items.length} puntos</small></div></button>`).join("")}</div>`;
    w.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) navigate({ screen: "checklistForm", title: "Checklist " + TIPOS[b.dataset.k].t, tipo: b.dataset.k }); });
    return w;
  };

  /* ---------- formulario ---------- */
  window.buildChecklistForm = function (tipo) {
    css(); tipo = TIPOS[tipo] ? tipo : "iphone"; const T = TIPOS[tipo];
    let D = leer(tipo), CAT = catalogo(T.sec);
    const w = document.createElement("div"); w.className = "ck-w";
    const opts = (arr, sel, vacio) => (vacio != null ? `<option value="">${esc(vacio)}</option>` : "") + arr.map(v => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
    const sv = () => guardar(tipo, D);
    const equipoTxt = () => D.otro ? D.eq.trim() : [D.modelo, capTxt(D.cap), D.color].filter(Boolean).join(" · ");

    function pintaEquipo() {
      const modelos = Object.keys(CAT), m = CAT[D.modelo];
      w.querySelector("#ckEq").innerHTML = D.otro
        ? `<label class="ck-f">Equipo</label><input data-f="eq" value="${esc(D.eq)}" placeholder="Modelo, capacidad y color"><button type="button" class="ck-lnk" data-a="cat">← Elegir de la lista</button>`
        : `<label class="ck-f">Modelo</label><select data-f="modelo"><option value="__otro">✎ Escribirlo a mano</option>${opts(modelos, D.modelo, "Elige el modelo")}</select>`
          + (m ? `<div class="ck-r"><div><label class="ck-f">Almacenamiento</label><select data-f="cap">${opts(m.caps, D.cap, m.caps.length ? null : "—")}</select></div><div><label class="ck-f">Color</label><select data-f="color">${opts(m.colores, D.color, m.colores.length ? null : "—")}</select></div></div>` : "");
    }
    function pintaGer() {
      const g = gerentes(); w.querySelector("#ckGer").innerHTML = g.length
        ? `<select data-f="gerente"><option value="">Sin nombre (se firma a mano)</option>${g.map(n => `<option value="${esc(n)}"${n === D.gerente ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>`
        : `<input data-f="gerente" value="${esc(D.gerente)}" placeholder="Opcional">`;
    }
    const scanRow = (f, lbl, ph) => `<label class="ck-f">${lbl}</label><div class="ck-sc-r"><input data-f="${f}" value="${esc(D[f])}" placeholder="${ph}" autocapitalize="characters" autocomplete="off" spellcheck="false"><button type="button" class="ck-cam" data-sc="${f}" aria-label="Escanear">📷</button></div>`;

    w.innerHTML = `<h2>Checklist ${esc(T.t)}</h2><p class="ck-s">Recompra Trade In. Se genera en hoja carta.</p>
      <div class="ck-ban"><span>FECHA: ${fechaHoy()}</span><span>TIENDA: ${TIENDA}</span></div>
      <div class="ck-c"><b class="ck-t">Condición de la batería</b><label class="ck-f">Porcentaje</label><input data-f="bat" inputmode="numeric" maxlength="3" value="${esc(D.bat)}" placeholder="Ej. 91"><p class="ck-nt">Sale en la fila 4 del checklist (mínimo 85%).</p></div>
      <div class="ck-c"><b class="ck-t">Equipo</b><div id="ckEq"></div></div>
      <div class="ck-c"><b class="ck-t">Identificación</b>${scanRow("serie", "Número de serie", "Escribe o escanea")}${T.imei ? scanRow("imei1", "Número IMEI 1", "15 dígitos") + scanRow("imei2", "Número IMEI 2", "15 dígitos (si aplica)") : ""}</div>
      <div class="ck-c"><b class="ck-t">Cliente</b><label class="ck-f">Nombre del cliente</label><input data-f="nombre" value="${esc(D.nombre)}" placeholder="Nombre completo"><div class="ck-r"><div><label class="ck-f">Número cel</label><input data-f="cel" type="tel" inputmode="tel" value="${esc(D.cel)}" placeholder="10 dígitos"></div><div><label class="ck-f">RFC</label><input data-f="rfc" value="${esc(D.rfc)}" placeholder="RFC" autocapitalize="characters" autocomplete="off"></div></div></div>
      <div class="ck-c"><b class="ck-t">Firmas (opcional)</b><label class="ck-f">Gerente</label><div id="ckGer"></div><label class="ck-f">Asesor</label><input data-f="asesor" value="${esc(D.asesor)}" placeholder="Tu nombre">
        <label class="ck-f">Firma del asesor</label><canvas class="ck-sig" id="ckSig"></canvas><button type="button" class="ck-lnk" data-a="borrarfirma">Borrar firma</button></div>
      <button type="button" class="ck-go" data-a="pdf">Generar PDF</button><button type="button" class="ck-go s" data-a="limpiar">Limpiar formulario</button>
      <p class="ck-nt">Se guarda solo en este teléfono mientras lo llenas.</p>`;
    pintaEquipo(); pintaGer();

    /* firma */
    const cv = w.querySelector("#ckSig");
    function initFirma() {
      const r = cv.getBoundingClientRect(), k = window.devicePixelRatio || 1; if (!r.width) return;
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
      const c = cv.getContext("2d"); c.scale(k, k); c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#111";
      if (D.firma) { const im = new Image(); im.onload = () => c.drawImage(im, 0, 0, r.width, r.height); im.src = D.firma; }
      let dib = false, ult = null, tocado = false;
      const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      cv.onpointerdown = e => { dib = true; tocado = true; ult = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} c.beginPath(); c.moveTo(ult[0], ult[1]); c.lineTo(ult[0] + .1, ult[1] + .1); c.stroke(); e.preventDefault(); };
      cv.onpointermove = e => { if (!dib) return; const p = pt(e); c.beginPath(); c.moveTo(ult[0], ult[1]); c.lineTo(p[0], p[1]); c.stroke(); ult = p; e.preventDefault(); };
      const fin = () => { if (!dib) return; dib = false; try { D.firma = cv.toDataURL("image/png"); sv(); } catch (_) {} };
      cv.onpointerup = fin; cv.onpointercancel = fin; cv.onpointerleave = fin;
      w._borrar = () => { c.clearRect(0, 0, r.width, r.height); D.firma = ""; sv(); };
    }
    const iniciar = () => { if (w.isConnected && cv.getBoundingClientRect().width) initFirma(); else if (!w._fin) requestAnimationFrame(iniciar); };
    requestAnimationFrame(iniciar); setTimeout(() => { if (!cv.width || cv.width === 300) initFirma(); }, 400);

    /* eventos */
    w.addEventListener("input", e => {
      const el = e.target.closest("[data-f]"); if (!el || el.tagName === "SELECT") return; const f = el.dataset.f;
      if (["serie", "imei1", "imei2", "rfc"].includes(f)) { const p = el.selectionStart; el.value = el.value.toUpperCase().replace(/\s+/g, ""); try { el.setSelectionRange(p, p); } catch (_) {} }
      if (f === "bat") el.value = el.value.replace(/\D/g, "").slice(0, 3);
      if (f === "imei1" || f === "imei2") el.value = el.value.replace(/\D/g, "").slice(0, 15);
      D[f] = el.value; if (f === "asesor") D.asEd = 1; sv();
    });
    w.addEventListener("change", e => {
      const el = e.target.closest("select[data-f]"); if (!el) return; const f = el.dataset.f;
      if (f === "modelo") { if (el.value === "__otro") { D.otro = 1; D.eq = equipoTxt(); } else { D.modelo = el.value; const m = CAT[D.modelo]; D.cap = m && m.caps[0] || ""; D.color = m && m.colores[0] || ""; } pintaEquipo(); }
      else if (f === "cap" || f === "color") D[f] = el.value; else if (f === "gerente") D.gerente = el.value;
      sv();
    });
    w.addEventListener("click", e => {
      const sc = e.target.closest("[data-sc]"); if (sc) { escanear(sc.dataset.sc, w.querySelector(`[data-f="${sc.dataset.sc}"]`), v => { D[sc.dataset.sc] = v; sv(); }); return; }
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "cat") { D.otro = 0; D.eq = ""; pintaEquipo(); sv(); }
      else if (a === "borrarfirma") { if (w._borrar) w._borrar(); }
      else if (a === "limpiar") { if (confirm("¿Borrar todo lo capturado en este checklist?")) { guardar(tipo, vacio()); w.replaceWith(window.buildChecklistForm(tipo)); window.scrollTo(0, 0); } }
      else if (a === "pdf") generar(b);
    });
    const onCfg = () => { if (w.isConnected) pintaGer(); else window.removeEventListener("ishop-config", onCfg); };
    window.addEventListener("ishop-config", onCfg);
    if (typeof dataReady !== "undefined" && dataReady && dataReady.then) dataReady.then(() => { if (!w.isConnected) return; CAT = catalogo(T.sec); const ae = document.activeElement; if (!(ae && w.contains(ae) && ae.tagName === "SELECT")) pintaEquipo(); });

    async function generar(btn) {
      if (!equipoTxt()) { alert("Elige o escribe el equipo."); return; }
      btn.disabled = true; const t0 = btn.textContent; btn.textContent = "Generando…";
      try {
        const D2 = Object.assign({}, D, { equipo: equipoTxt() });
        const cvp = await dibujar(tipo, D2), blob = await hacerPdf(cvp);
        const nom = "Checklist-" + T.t + "-" + (String(D.nombre || "cliente").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "cliente") + "-" + new Date().toISOString().slice(0, 10) + ".pdf";
        vista(cvp, blob, nom);
      } catch (err) { alert("No se pudo generar el PDF: " + (err && err.message || err)); }
      btn.disabled = false; btn.textContent = t0;
    }
    return w;
  };

  /* ---------- escáner con recuadro ---------- */
  let inst = null;
  function pararCam() { const i = inst; inst = null; if (i) { try { i.stop().then(() => { try { i.clear(); } catch (_) {} }).catch(() => {}); } catch (_) {} } }
  function escanear(campo, input, alUsar) {
    const esImei = /^imei/.test(campo), val = esImei ? VALID.imei : VALID.serie, nombre = esImei ? "IMEI" : "número de serie";
    const ov = document.createElement("div"); ov.className = "ck-ov";
    ov.innerHTML = `<div class="top"><b>Escanear ${nombre}</b><button type="button" data-x>Cancelar</button></div><div class="ck-rd"><div id="ckRd"></div></div>
      <div class="ck-bt"><div class="ck-chip no" id="ckChip">Buscando código…</div><div class="ck-hint">Pon el código que quieres dentro del recuadro. Solo se lee lo que queda adentro.</div><button type="button" class="ck-use" id="ckUse" disabled>Usar este código</button></div>`;
    document.body.appendChild(ov);
    let cand = "";
    const chip = ov.querySelector("#ckChip"), use = ov.querySelector("#ckUse");
    const cerrar = () => { pararCam(); ov.remove(); };
    ov.querySelector("[data-x]").onclick = cerrar;
    use.onclick = () => { if (!cand) return; alUsar(cand); if (input) input.value = cand; cerrar(); };
    const lib = typeof loadScannerLib === "function" ? loadScannerLib() : Promise.reject(new Error("sin lector"));
    lib.then(() => {
      if (!ov.isConnected) return;
      const W0 = Math.min(window.innerWidth - 40, 340);
      inst = new Html5Qrcode("ckRd", { formatsToSupport: [Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.CODE_39, Html5QrcodeSupportedFormats.ITF, Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.UPC_A, Html5QrcodeSupportedFormats.QR_CODE], experimentalFeatures: { useBarCodeDetectorIfSupported: true }, verbose: false });
      return inst.start({ facingMode: "environment" }, { fps: 12, qrbox: { width: W0, height: 110 } }, txt => {
        const t = String(txt || "").trim().toUpperCase();
        if (val(t)) { cand = t; chip.className = "ck-chip"; chip.textContent = t; use.disabled = false; if (navigator.vibrate) navigator.vibrate(30); }
        else if (!cand) { chip.className = "ck-chip no"; chip.textContent = "Se ve " + t + " — no parece un " + nombre; }
      }, () => {});
    }).catch(() => { chip.textContent = "No se pudo abrir la cámara. Revisa los permisos o escribe el código a mano."; });
  }

  /* ---------- vista previa + compartir ---------- */
  function vista(pag, blob, nombre) {
    const ov = document.createElement("div"); ov.className = "ck-ov";
    ov.innerHTML = `<div class="top"><b>Vista previa</b><button type="button" data-x>Cerrar</button></div><div class="bd"><img alt="Checklist"><button type="button" class="ck-go" data-sh>Compartir / guardar PDF</button><button type="button" class="ck-go s" data-dl>Descargar PDF</button></div>`;
    document.body.appendChild(ov);
    pag.toBlob(b => { const im = ov.querySelector("img"); if (im && b) { const u = URL.createObjectURL(b); im.src = u; im.onload = () => URL.revokeObjectURL(u); } }, "image/jpeg", .85);
    const bajar = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
    ov.addEventListener("click", async e => {
      if (e.target.closest("[data-x]")) { ov.remove(); return; }
      if (e.target.closest("[data-dl]")) { bajar(); return; }
      if (e.target.closest("[data-sh]")) {
        const f = new File([blob], nombre, { type: "application/pdf" });
        try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return; } } catch (er) { if (er && er.name === "AbortError") return; }
        bajar();
      }
    });
  }
  async function hacerPdf(cv) {
    const L = await docsLoadPdfLib(), doc = await L.PDFDocument.create();
    const bytes = await new Promise((ok, bad) => cv.toBlob(b => b ? b.arrayBuffer().then(ok, bad) : bad(new Error("sin imagen")), "image/jpeg", .93));
    const img = await doc.embedJpg(bytes), pg = doc.addPage([612, 792]); pg.drawImage(img, { x: 0, y: 0, width: 612, height: 792 });
    return new Blob([await doc.save()], { type: "application/pdf" });
  }

  /* ---------- hoja carta (igual que el formato de Excel) ---------- */
  const FONT = "Helvetica, Arial, sans-serif", LN = "#b5b5b5";
  function ajusta(c, s, w, px, peso) { let p = px; c.font = (peso || "") + " " + p + "px " + FONT; while (c.measureText(s).width > w && p > 12) { p -= .5; c.font = (peso || "") + " " + p + "px " + FONT; } }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const imagen = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

  async function dibujar(tipo, D) {
    const T = TIPOS[tipo], firma = await imagen(D.firma);
    const cv = document.createElement("canvas"); cv.width = W * SC; cv.height = H * SC; const c = cv.getContext("2d"); c.scale(SC, SC);
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.textBaseline = "middle";
    const X = 60, TW = 1200, C1 = 345, C2 = 620, C3 = TW - C1 - C2, RH = 58;
    const xs = [X, X + C1, X + C1 + C2, X + TW];
    /* alturas */
    const filas = [];
    filas.push({ k: "title", h: 112 }, { k: "head1", h: RH }, { k: "head2", h: RH });
    T.items.forEach((t, i) => filas.push({ k: "item", h: t.includes("\n") ? RH + 34 : RH, t, i }));
    filas.push({ k: "gris", h: RH });
    const campos = [["EQUIPO:", D.equipo], ["NUMERO SERIE :", D.serie]];
    if (T.imei) campos.push(["NUMERO IMEI 1 :", D.imei1], ["NUMERO IMEI 2 :", D.imei2]);
    campos.push(["NOMBRE DEL CLIENTE :", D.nombre], ["NUMERO CEL :", D.cel], ["RFC :", D.rfc]);
    campos.forEach(f => filas.push({ k: "campo", h: RH, f }));
    filas.push({ k: "gris", h: RH }, { k: "firma", h: 96, f: ["GERENTE :", D.gerente] }, { k: "firma", h: 96, f: ["ASESOR :", D.asesor], sig: true });
    const total = filas.reduce((a, f) => a + f.h, 0), top = Math.max(60, Math.round((H - total) / 2 - 20));
    let y = top;
    const cel = (x, yy, w, h, fill, stroke) => { if (fill) { c.fillStyle = fill; c.fillRect(x, yy, w, h); } c.strokeStyle = stroke || LN; c.lineWidth = 1.4; c.strokeRect(x + .7, yy + .7, w - 1.4, h - 1.4); };
    const tx = (s, x, yy, w, o) => { o = o || {}; c.fillStyle = o.color || "#000"; ajusta(c, s, w - 22, o.px || 27, o.peso == null ? "bold" : o.peso); c.textAlign = o.al || "left"; const px = o.al === "center" ? x + w / 2 : x + 12; c.fillText(s, px, yy); c.textAlign = "left"; };
    filas.forEach((f, idx) => {
      const mid = y + f.h / 2;
      if (f.k === "title") { cel(X, y, TW, f.h, "#fff", "#a8a8a8"); c.fillStyle = "#000"; c.font = "bold 44px " + FONT; c.textAlign = "center"; c.fillText("Check List - Recompra Trade In - " + T.t, X + TW / 2, mid); c.textAlign = "left"; }
      else if (f.k === "head1") { cel(X, y, C1, f.h, "#000", "#000"); cel(xs[1], y, C2 + C3, f.h, "#000", "#000"); tx("FECHA: " + fechaHoy(), X, mid, C1, { color: "#fff", px: 28 }); tx("TIENDA : " + TIENDA, xs[1], mid, C2 + C3, { color: "#fff", px: 28 }); }
      else if (f.k === "head2") { cel(xs[0], y, C1, f.h, "#000", "#000"); cel(xs[1], y, C2, f.h, "#000", "#000"); cel(xs[2], y, C3, f.h, "#000", "#000"); tx("STATUS", xs[0], mid, C1, { color: "#fff", px: 28 }); tx("PUNTOS A CONFIRMAR", xs[1], mid, C2, { color: "#fff", px: 28 }); tx("OBSERVACIONES", xs[2], mid, C3, { color: "#fff", px: 25, al: "center" }); }
      else if (f.k === "item") {
        cel(xs[0], y, C1, f.h); cel(xs[1], y, C2, f.h); cel(xs[2], y, C3, f.h);
        c.fillStyle = "#d9d9d9"; c.strokeStyle = "#bdbdbd"; c.lineWidth = 1.5; rr(c, xs[0] + C1 / 2 - 15, y + f.h / 2 - 15, 30, 30, 8); c.fill(); c.stroke();
        const ls = f.t.split("\n"); c.fillStyle = "#000";
        if (ls.length === 1) tx(ls[0], xs[1], y + 20, C2, { px: 27 }); else { tx(ls[0], xs[1], y + 20, C2, { px: 27 }); tx(ls[1], xs[1], y + 54, C2, { px: 27 }); }
        if (/BATERIA/.test(f.t) && D.bat) tx(D.bat + " %", xs[2], mid, C3, { al: "center", px: 30 });
      }
      else if (f.k === "gris") { [[xs[0], C1], [xs[1], C2], [xs[2], C3]].forEach(a => cel(a[0], y, a[1], f.h, "#d6d6d6")); }
      else if (f.k === "campo" || f.k === "firma") {
        cel(xs[0], y, C1, f.h); cel(xs[1], y, C2, f.h); cel(xs[2], y, C3, f.h);
        tx(f.f[0], xs[0], f.k === "firma" ? y + 26 : mid, C1, { px: 27 });
        if (f.f[1]) tx(String(f.f[1]).toUpperCase(), xs[1], f.k === "firma" ? y + 26 : mid, C2, { px: 27, peso: "600", color: "#0a2a66" });
        if (f.sig && firma) { const s = Math.min((C3 - 24) / firma.width, (f.h - 14) / firma.height); c.drawImage(firma, xs[2] + (C3 - firma.width * s) / 2, y + (f.h - firma.height * s) / 2, firma.width * s, firma.height * s); }
      }
      y += f.h;
    });
    c.strokeStyle = "#a8a8a8"; c.lineWidth = 2; c.strokeRect(X + 1, top + 1, TW - 2, total - 2);
    return cv;
  }
})();
