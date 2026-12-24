/* =====================================================================
   CHECKLIST DE RECOMPRA TRADE IN — Asesores → Checklist (iPhone · Mac · Watch · iPad)
   · Equipo: se elige de los modelos de Trade In (datos/tradein.json) de ese tipo: modelo, capacidad, etc.
   · Serie / IMEI 1 / IMEI 2: se escriben o se escanean con la cámara (recuadro de lectura + botón "Usar este código").
   · Genera un PDF tamaño carta. El borrador queda guardado en el teléfono. No usa Firebase.
   ===================================================================== */
(function () {
  "use strict";
  const KEY = "ishop_ck_v1", TIENDA = "ISHOP MORELIA", SC = 2.5, W = 1320, H = 1708;
  const BAT = "4) CONDICION DE BATERIA 85%", TECH = "DIAGNOSTICO TECHPEOPLE", EST = "1) CONDICIÓN ESTETICA", PANT = "ESTADO DE LA PANTALLA";
  const TIPOS = {
    iphone: { t: "iPhone", ic: "📱", td: "iPhone", etq: ["Modelo", "Almacenamiento"], g: "linear-gradient(125deg,#0a84ff,#5e5ce6)", imei: true,
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) " + TECH, "6) SIN BLOQUEO DE COMPAÑIA TELEFONICA", "7) RESTAURACIÓN DEL EQUIPO\nSIN REPORTE DE ROBO Y SIN APPLE ID", "8) EQUIPO CON APPLE ID DE TIENDA"] },
    mac: { t: "Mac", ic: "💻", td: "Mac", etq: ["Modelo", "Almacenamiento", "Memoria"], g: "linear-gradient(125deg,#30b0c7,#0a84ff)",
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) CARGADOR Y CABLE", "6) " + TECH, "7) RESTAURACIÓN DEL EQUIPO\nSIN APPLE ID", "8) EQUIPO CON APPLE ID DE TIENDA"] },
    watch: { t: "Watch", ic: "⌚", td: "Apple Watch", etq: ["Modelo", "Tamaño", "Material"], g: "linear-gradient(125deg,#ff375f,#ff9f0a)",
      items: [EST, "2) ESTADO DIGITAL CROWN Y BOTON", "3) ESTADO DE LA PANTALLA Y SENSORES", BAT, "5) " + TECH, "6) RESTAURACIÓN DEL EQUIPO SIN APPLE ID", "7) ENLACE CON APPLE ID DE TIENDA"] },
    ipad: { t: "iPad", ic: "📱", td: "iPad", etq: ["Modelo", "Almacenamiento"], g: "linear-gradient(125deg,#8e5bd0,#5e5ce6)",
      items: [EST, "2) ESTADO DE LA CAMARA", "3) " + PANT, BAT, "5) " + TECH, "6) RESTAURACIÓN DEL EQUIPO SIN APPLE ID", "7) EQUIPO CON APPLE ID DE TIENDA"] },
  };
  /* Formatos de iPhone: se agregan sus puntos antes de "Equipo con Apple ID de tienda", que siempre queda al final. */
  const FORMATOS = {
    trade: { n: "Trade In", titulo: "", extra: ["COPIA INE DE CLIENTE"] },
    switch: { n: "Switch Up", titulo: "Envío y recepción switch up", extra: ["FORMATO CÓDIGOS SWITCH UP\n(CESIÓN DE DERECHOS)", "COPIA INE Y TICKET DE RENOVACIÓN"] },
    cancel: { n: "Cancelación For Life", titulo: "Envío y recepción cancelación For Life", extra: ["COPIA INE Y TICKET DE CANCELACIÓN"] },
    fltrade: { n: "For Life comprado por Trade In", titulo: "Envío y recepción For Life comprado por Trade in", extra: ["COPIA INE Y TICKET DE DEVOLUCIÓN", "FORMATO VALOR RESIDUAL\nENTREGADO AL CLIENTE"] },
  };
  const formatosDe = tipo => tipo === "iphone" ? Object.keys(FORMATOS) : ["trade", "cancel", "fltrade"];
  const formatoDe = (tipo, D) => { const k = formatosDe(tipo).includes(D.formato) ? D.formato : "trade"; return k === "trade" && tipo !== "iphone" ? Object.assign({}, FORMATOS.trade, { extra: [] }) : FORMATOS[k]; };
  function puntos(tipo, D) {
    const f = formatoDe(tipo, D), base = TIPOS[tipo].items;
    if (!f.extra.length) return base;
    return base.slice(0, -1).concat(f.extra, base.slice(-1)).map((t, i) => (i + 1) + ") " + t.replace(/^\d+\) /, ""));
  }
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
  
  /* ---------- modelos de Trade In (datos/tradein.json): modelo → capacidad → … hasta llegar a los precios ---------- */
  const limpia = k => String(k).replace(/[\u00a0\u200b-\u200f\u2060\ufeff]/g, " ").replace(/\s+/g, " ").trim();
  const esPrecio = o => o && typeof o === "object" && ("ÓPTIMO" in o || "BATERÍA" in o || "PANTALLA" in o || "B Y P" in o);
  function nodoTrade(t) {
    let td = null; try { td = typeof TRADEIN_DATA !== "undefined" ? TRADEIN_DATA : null; } catch (_) {}
    if (!td) return null; const want = t.td.toLowerCase();
    const k = Object.keys(td).find(x => limpia(x).toLowerCase() === want); return k ? td[k] : null;
  }
  /* niveles que se pueden elegir a partir de lo ya elegido (lv): [{etq, opciones[]}] */
  function niveles(t, lv) {
    const out = []; let n = nodoTrade(t);
    for (let i = 0; i < t.etq.length && n && typeof n === "object" && !esPrecio(n); i++) {
      const ks = Object.keys(n); if (!ks.length) break;
      out.push({ etq: t.etq[i], ks }); if (!lv[i] || !(lv[i] in n)) break; n = n[lv[i]];
    }
    return out;
  }

  /* ---------- estado (un borrador por tipo) ---------- */
  const vacio = () => ({ otro: 0, lv: [], eq: "", serie: "", imei1: "", imei2: "", nombre: "", cel: "", rfc: "", correo: "", formato: "trade", fcompra: "", firmaCli: "", regId: "", regSerie: "", bat: "", gerente: "", asesor: "", asEd: 0, firma: "" });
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
    .ck-vid{ flex:1; position:relative; overflow:hidden; background:#000; min-height:0; } .ck-vid video{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
    .ck-ret{ position:absolute; left:50%; top:42%; width:min(88%,380px); height:72px; transform:translate(-50%,-50%); border:3px solid #30d158; border-radius:14px; box-shadow:0 0 0 9999px rgba(0,0,0,.55); }
    .ck-bt{ padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 16px); background:rgba(28,28,30,.96); text-align:center; }
    .ck-chip{ font-size:20px; font-weight:800; letter-spacing:.04em; min-height:28px; margin-bottom:6px; word-break:break-all; } .ck-chip.no{ font-size:14px; font-weight:600; opacity:.7; }
    .ck-hint{ font-size:13px; opacity:.75; margin-bottom:10px; }
    .ck-use{ width:100%; border:0; border-radius:16px; padding:15px; font:inherit; font-size:17px; font-weight:800; background:#30d158; color:#000; } .ck-use:disabled{ background:#3a3a3c; color:#8e8e93; }`;
    st.textContent += `
    .ck-fms{ display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; margin:0 0 14px; border-radius:16px; background:rgba(120,120,128,.14); }
    .ck-fms button{ border:0; background:none; color:var(--text); border-radius:12px; font:inherit; font-size:14px; font-weight:700; padding:12px 8px; }
    .ck-fms button.on{ background:var(--surface,#fff); box-shadow:0 2px 8px rgba(0,0,0,.16); }
    .ck-chips{ display:flex; flex-wrap:wrap; gap:7px; }
    .ck-chips button{ border:1px solid var(--ckb); background:none; color:var(--text); border-radius:12px; font:inherit; font-size:14px; font-weight:700; padding:9px 13px; }
    .ck-chips button.on{ background:var(--text); border-color:var(--text); color:var(--bg,#fff); }
    .ck-aviso{ margin:0 0 12px; padding:10px 12px; border-radius:13px; background:rgba(120,120,128,.14); color:var(--text); font-size:13px; font-weight:600; }`;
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
    let D = leer(tipo);
    const w = document.createElement("div"); w.className = "ck-w";
    w.style.setProperty("--ac", { iphone: "#2f6fe4", mac: "#1b8a9e", watch: "#d9486a", ipad: "#7a56c8" }[tipo]);
    const opts = (arr, sel, vacio) => (vacio != null ? `<option value="">${esc(vacio)}</option>` : "") + arr.map(v => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
    const sv = () => guardar(tipo, D);
    const fmSel = formatosDe(tipo).includes(D.formato) ? D.formato : "trade", hayReg = fmSel === "fltrade" && tipo !== "watch";
    const equipoTxt = () => D.otro ? D.eq.trim() : (D.lv || []).filter(Boolean).map(limpia).join(" · ");

    function pintaEquipo() {
      const box = w.querySelector("#ckEq"); if (!Array.isArray(D.lv)) D.lv = [];
      if (D.otro) { box.innerHTML = `<label class="ck-f">Equipo</label><input data-f="eq" value="${esc(D.eq)}" placeholder="Modelo y capacidad"><button type="button" class="ck-lnk" data-a="cat">← Elegir de la lista de Trade In</button>`; return; }
      const nv = niveles(T, D.lv), selects = nv.map((n, i) => {
        const o = n.ks.map(k => `<option value="${esc(k)}"${k === D.lv[i] ? " selected" : ""}>${esc(limpia(k))}</option>`).join("");
        return `<label class="ck-f">${esc(n.etq)}</label><select data-lv="${i}">${i === 0 ? `<option value="__otro">✎ Escribirlo a mano</option>` : ""}<option value=""${D.lv[i] ? "" : " selected"}>Elige…</option>${o}</select>`;
      }).join("");
      box.innerHTML = selects || `<p class="ck-nt">Cargando los modelos de Trade In…</p><button type="button" class="ck-lnk" data-a="otro">✎ Escribirlo a mano</button>`;
    }
    function pintaGer() {
      const g = gerentes(); w.querySelector("#ckGer").innerHTML = g.length
        ? `<div class="ck-chips">${g.map(n => `<button type="button" data-ger="${esc(n)}" class="${n === D.gerente ? "on" : ""}">${esc(n)}</button>`).join("")}</div>`
        : `<input data-f="gerente" value="${esc(D.gerente)}" placeholder="Opcional">`;
    }
    const scanRow = (f, lbl, ph) => `<label class="ck-f">${lbl}</label><div class="ck-sc-r"><input data-f="${f}" value="${esc(D[f])}" placeholder="${ph}" autocapitalize="characters" autocomplete="off" spellcheck="false"><button type="button" class="ck-cam" data-sc="${f}" aria-label="Escanear">📷</button></div>`;

    w.innerHTML = `<h2>Checklist ${esc(T.t)}</h2><p class="ck-s">Recompra Trade In. Se genera en hoja carta.</p>
      <div class="ck-ban"><span>FECHA: ${fechaHoy()}</span><span>TIENDA: ${TIENDA}</span></div>
      <div class="ck-fms">${formatosDe(tipo).map(k => `<button type="button" data-fm="${k}" class="${k === fmSel ? "on" : ""}">${FORMATOS[k].n}</button>`).join("")}</div>
      ${hayReg ? `<p class="ck-aviso">✅ Al tocar Siguiente también se llena la hoja en Registros.</p>` : ""}
      <div class="ck-c"><b class="ck-t">Condición de la batería</b><label class="ck-f">Porcentaje</label><input data-f="bat" inputmode="numeric" maxlength="3" value="${esc(D.bat)}" placeholder="Ej. 91"><p class="ck-nt">Sale en la fila 4 del checklist (mínimo 85%).</p></div>
      <div class="ck-c"><b class="ck-t">Equipo</b><div id="ckEq"></div></div>
      <div class="ck-c"><b class="ck-t">Identificación</b>${scanRow("serie", "Número de serie", "Escribe o lee con la cámara")}${T.imei ? scanRow("imei1", "Número IMEI 1", "15 dígitos") + scanRow("imei2", "Número IMEI 2", "15 dígitos (si aplica)") : ""}</div>
      <div class="ck-c"><b class="ck-t">Cliente</b><label class="ck-f">Nombre del cliente</label><input data-f="nombre" value="${esc(D.nombre)}" placeholder="Nombre completo"><div class="ck-r"><div><label class="ck-f">Número cel</label><input data-f="cel" type="tel" inputmode="tel" value="${esc(D.cel)}" placeholder="10 dígitos"></div><div><label class="ck-f">RFC</label><input data-f="rfc" value="${esc(D.rfc)}" placeholder="RFC" autocapitalize="characters" autocomplete="off"></div></div><label class="ck-f">Correo electrónico</label><input data-f="correo" type="email" inputmode="email" value="${esc(D.correo)}" placeholder="correo@ejemplo.com" autocapitalize="none" autocomplete="off" spellcheck="false"></div>
      <div class="ck-c"><b class="ck-t">Firmas</b><label class="ck-f">Gerente</label><div id="ckGer"></div><label class="ck-f">Asesor</label><input data-f="asesor" value="${esc(D.asesor)}" placeholder="Tu nombre">
        <label class="ck-f">Firma del asesor</label><canvas class="ck-sig" id="ckSig"></canvas><button type="button" class="ck-lnk" data-a="borrarfirma">Borrar firma</button></div>
      ${hayReg ? `<div class="ck-c"><b class="ck-t">Datos para Registros</b><label class="ck-f">Fecha de compra</label><input data-f="fcompra" type="date" value="${esc(D.fcompra)}"><label class="ck-f">Firma del cliente</label><canvas class="ck-sig" id="ckSigC"></canvas><button type="button" class="ck-lnk" data-a="borrarcli">Borrar firma</button></div>` : ""}
      <button type="button" class="ck-go" data-a="pdf">Siguiente</button><button type="button" class="ck-go s" data-a="limpiar">Limpiar formulario</button>
      <p class="ck-nt">Se guarda solo en este teléfono mientras lo llenas.</p>`;
    pintaEquipo(); pintaGer();

    /* botoncito de copiar dentro de cada dato de identificación y cliente */
    const icoCopiar = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>`;
    ["serie", "imei1", "imei2", "nombre", "cel", "rfc", "correo"].forEach(k => {
      const inp = w.querySelector(`input[data-f="${k}"]`); if (!inp) return;
      const caja = document.createElement("div"); caja.style.cssText = "position:relative;flex:1;min-width:0";
      inp.before(caja); caja.appendChild(inp); inp.style.paddingRight = "40px"; inp.style.width = "100%"; inp.style.boxSizing = "border-box";
      const bt = document.createElement("button"); bt.type = "button"; bt.innerHTML = icoCopiar; bt.setAttribute("aria-label", "Copiar");
      bt.style.cssText = "position:absolute;right:2px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;background:none;padding:0;display:flex;align-items:center;justify-content:center;color:var(--text-secondary)";
      caja.appendChild(bt);
      let t = 0;
      bt.addEventListener("click", async () => {
        const v = inp.value.trim(); if (!v) return;
        let ok = false;
        try { await navigator.clipboard.writeText(v); ok = true; }
        catch (_) { const x = document.createElement("textarea"); x.value = v; x.readOnly = true; x.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(x); x.select(); x.setSelectionRange(0, v.length); ok = document.execCommand("copy"); x.remove(); }
        if (!ok) return;
        bt.textContent = "✓"; bt.style.color = "#34c759"; clearTimeout(t);
        t = setTimeout(() => { bt.innerHTML = icoCopiar; bt.style.color = "var(--text-secondary)"; }, 1200);
      });
    });

    /* firma */
    const cv = w.querySelector("#ckSig"), cvC = w.querySelector("#ckSigC");
    function initFirma(cv = w.querySelector("#ckSig"), kf = "firma") {
      const r = cv.getBoundingClientRect(), k = window.devicePixelRatio || 1; if (!r.width) return;
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
      const c = cv.getContext("2d"); c.scale(k, k); c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#111";
      if (D[kf]) { const im = new Image(); im.onload = () => c.drawImage(im, 0, 0, r.width, r.height); im.src = D[kf]; }
      let dib = false, ult = null, tocado = false;
      const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      cv.onpointerdown = e => { dib = true; tocado = true; ult = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} c.beginPath(); c.moveTo(ult[0], ult[1]); c.lineTo(ult[0] + .1, ult[1] + .1); c.stroke(); e.preventDefault(); };
      cv.onpointermove = e => { if (!dib) return; const p = pt(e); c.beginPath(); c.moveTo(ult[0], ult[1]); c.lineTo(p[0], p[1]); c.stroke(); ult = p; e.preventDefault(); };
      const fin = () => { if (!dib) return; dib = false; try { D[kf] = cv.toDataURL("image/png"); sv(); } catch (_) {} };
      cv.onpointerup = fin; cv.onpointercancel = fin; cv.onpointerleave = fin;
      w["_b" + kf] = () => { c.clearRect(0, 0, r.width, r.height); D[kf] = ""; sv(); };
    }
    const iniciar = () => { if (w.isConnected && cv.getBoundingClientRect().width) initFirma(); else if (!w._fin) requestAnimationFrame(iniciar); };
    requestAnimationFrame(iniciar); setTimeout(() => { if (!cv.width || cv.width === 300) initFirma(); }, 400);

    if (cvC) setTimeout(() => initFirma(cvC, "firmaCli"), 450);

    /* eventos */
    w.addEventListener("input", e => {
      const el = e.target.closest("[data-f]"); if (!el || el.tagName === "SELECT") return; const f = el.dataset.f;
      if (["serie", "imei1", "imei2", "rfc"].includes(f)) { const p = el.selectionStart; el.value = el.value.toUpperCase().replace(/\s+/g, ""); try { el.setSelectionRange(p, p); } catch (_) {} }
      if (f === "bat") el.value = el.value.replace(/\D/g, "").slice(0, 3);
      if (f === "imei1" || f === "imei2") el.value = el.value.replace(/\D/g, "").slice(0, 15);
      D[f] = el.value; if (f === "asesor") D.asEd = 1; sv();
    });
    w.addEventListener("change", e => {
      const lvEl = e.target.closest("select[data-lv]");
      if (lvEl) { const i = +lvEl.dataset.lv; if (lvEl.value === "__otro") { D.otro = 1; D.eq = equipoTxt(); } else { D.lv = D.lv.slice(0, i); if (lvEl.value) D.lv[i] = lvEl.value; } pintaEquipo(); sv(); return; }
      const el = e.target.closest("select[data-f]"); if (!el) return; const f = el.dataset.f;
      if (f === "gerente") D.gerente = el.value;
      if (f === "formato") D.formato = el.value;
      sv();
    });
    w.addEventListener("click", e => {
      const ger = e.target.closest("[data-ger]"); if (ger) { D.gerente = D.gerente === ger.dataset.ger ? "" : ger.dataset.ger; pintaGer(); sv(); return; }
      const fm = e.target.closest("[data-fm]"); if (fm) { D.formato = fm.dataset.fm; sv(); const y = window.scrollY; w.replaceWith(window.buildChecklistForm(tipo)); window.scrollTo(0, y); return; }
      const sc = e.target.closest("[data-sc]"); if (sc) { escanear(sc.dataset.sc, w.querySelector(`[data-f="${sc.dataset.sc}"]`), v => { D[sc.dataset.sc] = v; sv(); }); return; }
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "cat") { D.otro = 0; D.eq = ""; pintaEquipo(); sv(); }
      else if (a === "otro") { D.otro = 1; D.eq = ""; pintaEquipo(); sv(); }
      else if (a === "borrarfirma") { if (w._bfirma) w._bfirma(); }
      else if (a === "borrarcli") { if (w._bfirmaCli) w._bfirmaCli(); }
      else if (a === "limpiar") { if (confirm("¿Borrar todo lo capturado en este checklist?")) { guardar(tipo, vacio()); w.replaceWith(window.buildChecklistForm(tipo)); window.scrollTo(0, 0); } }
      else if (a === "pdf") generar(b);
    });
    const onCfg = () => { if (w.isConnected) pintaGer(); else window.removeEventListener("ishop-config", onCfg); };
    window.addEventListener("ishop-config", onCfg);
    if (typeof dataReady !== "undefined" && dataReady && dataReady.then) dataReady.then(() => { if (!w.isConnected) return; const ae = document.activeElement; if (!(ae && w.contains(ae) && ae.tagName === "SELECT")) pintaEquipo(); });

    async function crearRegistro() {
      if (!D.regId || D.regSerie !== D.serie + D.nombre) { D.regId = Date.now() + "-" + Math.random().toString(36).slice(2, 7); D.regSerie = D.serie + D.nombre; sv(); }
      const datos = { nombre: D.nombre.trim().toUpperCase(), paterno: "", materno: "", telefono: D.cel.trim(), email: D.correo.trim(), serie: D.serie, fechaCompra: D.fcompra ? docsIsoLarga(D.fcompra) : "", dispositivo: T.t, sucursal: DOCS_SUCURSAL, fechaTexto: docsFechaHoy() };
      const rec = { id: D.regId, nombre: datos.nombre || "Sin nombre", programa: DOCS_TC, empleado: miNombre(), fecha: new Date().toISOString(), datos,
        firma: D.firmaCli ? await docsDataUrlToWhitePng(D.firmaCli) : null, firmaAsesor: null, usuarioFrente: null, usuarioReverso: null, ticket: null };
      await docsPut(rec);
      return docsMakePdf(rec);
    }
    async function generar(btn) {
      if (!equipoTxt()) { alert("Elige o escribe el equipo."); return; }
      btn.disabled = true; const t0 = btn.textContent; btn.textContent = "Generando…";
      try {
        const D2 = Object.assign({}, D, { equipo: equipoTxt() });
        const cvp = await dibujar(tipo, D2); let blob = await hacerPdf(cvp), reg = false;
        if (formatoDe(tipo, D) === FORMATOS.fltrade && tipo !== "watch") {
          try { blob = await unirPdf([blob, await crearRegistro()]); reg = true; }
          catch (er) { alert("El checklist sí se generó, pero la hoja de Registros no: " + (er && er.message || er)); }
        }
        const fm = formatoDe(tipo, D), nom = "Checklist-" + T.t + (fm ? "-" + fm.n.replace(/ /g, "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "") : "") + "-" + (String(D.nombre || "cliente").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "cliente") + "-" + new Date().toISOString().slice(0, 10) + ".pdf";
        pasoIne(cvp, blob, nom, reg);
      } catch (err) { alert("No se pudo generar el PDF: " + (err && err.message || err)); }
      btn.disabled = false; btn.textContent = t0;
    }
    return w;
  };

  /* ---------- lector de texto con la cámara (OCR): el número de serie / IMEI son letras y números impresos, no códigos de barras ---------- */
  const luhn = s => { let t = 0; for (let i = 0; i < s.length; i++) { let d = +s[s.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; } return t % 10 === 0; };
  const LIB = "libs/tesseract/";
  let ocrP = null;
  function cargaOcr() {
    if (ocrP) return ocrP;
    ocrP = new Promise((ok, bad) => { if (window.Tesseract) return ok(); const s = document.createElement("script"); s.src = LIB + "tesseract.min.js?v=1"; s.onload = ok; s.onerror = () => bad(new Error("lib")); document.head.appendChild(s); })
      .then(() => { const abs = p => new URL(LIB + p, location.href).href; return Tesseract.createWorker("eng", 1, { workerPath: abs("worker.min.js"), corePath: abs(""), langPath: abs(""), gzip: true, workerBlobURL: true }); })
      .catch(e => { ocrP = null; throw e; });
    return ocrP;
  }
  /* limpia el recorte: escala de grises, invierte si es tema oscuro y estira el contraste */
  function preparar(src, sx, sy, sw, sh) {
    const k = Math.min(3, Math.max(1, 900 / sw)), cv = document.createElement("canvas"); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    const c = cv.getContext("2d", { willReadFrequently: true }); c.imageSmoothingQuality = "high"; c.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, n = d.length / 4, g = new Uint8Array(n); let sum = 0, mn = 255, mx = 0;
    for (let i = 0; i < n; i++) { const v = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; g[i] = v; sum += v; }
    const inv = sum / n < 128, h = new Uint32Array(256); for (let i = 0; i < n; i++) { if (inv) g[i] = 255 - g[i]; h[g[i]]++; }
    let a = 0; for (let v = 0; v < 256; v++) { a += h[v]; if (a >= n * .01) { mn = v; break; } } a = 0; for (let v = 255; v >= 0; v--) { a += h[v]; if (a >= n * .01) { mx = v; break; } }
    const r = Math.max(30, mx - mn);
    for (let i = 0; i < n; i++) { let v = Math.round((g[i] - mn) * 255 / r); v = v < 0 ? 0 : v > 255 ? 255 : v; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    c.putImageData(im, 0, 0); return cv;
  }
  /* del texto leído saca el mejor candidato para el campo */
  function extraer(txt, imei) {
    const t = String(txt || "").toUpperCase();
    if (imei) {
      const dig = t.replace(/[OQD]/g, "0").replace(/[IL|]/g, "1").replace(/S/g, "5").replace(/B/g, "8");
      const toks = dig.split(/[^0-9]+/).filter(Boolean), all = toks.join("");
      const m = (all.match(/\d{15}/g) || []).concat(toks.filter(x => x.length === 15)), ok = m.find(luhn) || m[0];
      return { val: ok || "", ok: !!ok, crudo: all.slice(0, 20) };
    }
    const toks = t.split(/[^A-Z0-9]+/).filter(x => x.length >= 8 && x.length <= 14 && !/^\d{15}$/.test(x));
    const pt = x => (/\d/.test(x) ? 2 : 0) + (/[A-Z]/.test(x) ? 2 : 0) + (x.length >= 10 && x.length <= 12 ? 3 : 0);
    toks.sort((a, b) => pt(b) - pt(a));
    return { val: toks[0] || "", ok: !!toks[0], crudo: t.replace(/[^A-Z0-9 ]+/g, " ").trim().slice(0, 24) };
  }
  window.__ck = { preparar, extraer, cargaOcr };

  function escanear(campo, input, alUsar) {
    const imei = /^imei/.test(campo), nombre = imei ? "IMEI" : "número de serie";
    const ov = document.createElement("div"); ov.className = "ck-ov";
    ov.innerHTML = `<div class="top"><b>Leer ${nombre}</b><button type="button" data-x>Cancelar</button></div>
      <div class="ck-vid" id="ckVid"><video playsinline muted autoplay></video><div class="ck-ret" id="ckRet"></div></div>
      <div class="ck-bt"><div class="ck-chip no" id="ckChip">Abriendo cámara…</div><div class="ck-hint">Pon el recuadro sobre el ${nombre}. Verás lo que lee antes de capturar.</div><button type="button" class="ck-use" id="ckUse" disabled>Capturar</button></div>`;
    document.body.appendChild(ov);
    const vid = ov.querySelector("video"), box = ov.querySelector("#ckVid"), ret = ov.querySelector("#ckRet"), chip = ov.querySelector("#ckChip"), use = ov.querySelector("#ckUse");
    let stream = null, worker = null, vivo = true, cand = "";
    const cerrar = () => { vivo = false; try { stream && stream.getTracks().forEach(t => t.stop()); } catch (_) {} try { worker && worker.terminate(); } catch (_) {} ocrP = null; ov.remove(); };
    ov.querySelector("[data-x]").onclick = cerrar;
    use.onclick = () => { if (!cand) return; alUsar(cand); if (input) input.value = cand; if (navigator.vibrate) navigator.vibrate(40); cerrar(); };
    const msg = (t, cls) => { chip.textContent = t; chip.className = "ck-chip " + (cls || "no"); };

    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
      catch (_) { msg("No se pudo abrir la cámara. Revisa el permiso o escribe el número a mano."); return; }
      if (!vivo) { stream.getTracks().forEach(t => t.stop()); return; }
      vid.srcObject = stream; try { await vid.play(); } catch (_) {}
      msg("Cargando lector (la primera vez tarda unos segundos)…");
      try { worker = await cargaOcr(); } catch (_) { msg("No se pudo cargar el lector. Escribe el número a mano."); return; }
      if (!vivo) { try { worker.terminate(); } catch (_) {} return; }
      await worker.setParameters({ tessedit_char_whitelist: imei ? "0123456789" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ", tessedit_pageseg_mode: "7", preserve_interword_spaces: "1" });
      msg("Apunta al " + nombre + "…");
      let ult = "", rep = 0;
      while (vivo) {
        try {
          const cw = box.clientWidth, ch = box.clientHeight, vw = vid.videoWidth, vh = vid.videoHeight;
          if (vw && cw) {
            const s = Math.max(cw / vw, ch / vh), ox = (cw - vw * s) / 2, oy = (ch - vh * s) / 2, rc = ret.getBoundingClientRect(), bc = box.getBoundingClientRect();
            const sx = Math.max(0, (rc.left - bc.left - ox) / s), sy = Math.max(0, (rc.top - bc.top - oy) / s), sw = Math.min(vw - sx, rc.width / s), sh = Math.min(vh - sy, rc.height / s);
            const r = await worker.recognize(preparar(vid, sx, sy, sw, sh)); if (!vivo) break;
            const e = extraer(r.data.text, imei);
            if (e.ok) {
              rep = e.val === ult ? rep + 1 : 1; ult = e.val; cand = e.val; use.disabled = false;
              msg(e.val + (imei && !luhn(e.val) ? "  ⚠ revisa los dígitos" : ""), "");
            } else if (!cand) msg(e.crudo ? "Leyendo: " + e.crudo : "Apunta al " + nombre + "…");
            else if (e.crudo) msg(cand, "");
          }
        } catch (_) {}
        await new Promise(r => setTimeout(r, 250));
      }
    })();
  }

  /* ---------- vista previa + compartir ---------- */
  /* ---------- INE: foto de ambos lados, recorte tipo escaneo y hoja carta aparte. No se guarda ni se envía a ningún lado. ---------- */
  const INE_W = 1011, INE_H = 638; // proporción de credencial 85.6 × 54 mm
  function homografia(q) { // lleva (x,y) de la credencial plana a la foto; q = arriba-izq, arriba-der, abajo-der, abajo-izq
    const d = [[0, 0], [INE_W, 0], [INE_W, INE_H], [0, INE_H]], A = [];
    d.forEach(([x, y], i) => { const [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
    for (let c = 0; c < 8; c++) {
      let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; }
    }
    return A.map((f, i) => f[8] / f[i]);
  }
  function enderezar(src, q) {
    const h = homografia(q), W = src.width, H = src.height, s = src.getContext("2d").getImageData(0, 0, W, H).data;
    const out = document.createElement("canvas"); out.width = INE_W; out.height = INE_H;
    const c = out.getContext("2d"), im = c.createImageData(INE_W, INE_H), d = im.data, hist = new Array(256).fill(0);
    for (let y = 0, o = 0; y < INE_H; y++) for (let x = 0; x < INE_W; x++, o += 4) {
      const w = h[6] * x + h[7] * y + 1;
      const u = Math.max(0, Math.min(W - 1.001, (h[0] * x + h[1] * y + h[2]) / w)), v = Math.max(0, Math.min(H - 1.001, (h[3] * x + h[4] * y + h[5]) / w));
      const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, i = (y0 * W + x0) * 4, j = i + W * 4;
      for (let k = 0; k < 3; k++) d[o + k] = (s[i + k] * (1 - fx) + s[i + 4 + k] * fx) * (1 - fy) + (s[j + k] * (1 - fx) + s[j + 4 + k] * fx) * fy;
      d[o + 3] = 255; hist[(d[o] * 3 + d[o + 1] * 6 + d[o + 2]) / 10 | 0]++;
    }
    // efecto escáner: fondo más blanco y texto más marcado
    const corte = pct => { let n = 0, i = 0; while (i < 255 && (n += hist[i]) < INE_W * INE_H * pct) i++; return i; };
    const lo = corte(.01), k = 255 / Math.max(80, corte(.96) - lo);
    for (let o = 0; o < d.length; o += 4) for (let n = 0; n < 3; n++) d[o + n] = (d[o + n] - lo) * k;
    c.putImageData(im, 0, 0); return out;
  }
  function recortar(file, titulo, listo) {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); alert("No se pudo abrir la foto."); };
    img.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, 1800 / Math.max(img.width, img.height));
      let src = document.createElement("canvas"); src.width = img.width * k; src.height = img.height * k;
      src.getContext("2d").drawImage(img, 0, 0, src.width, src.height);
      const ov = document.createElement("div"); ov.className = "ck-ov"; ov.style.zIndex = 2147483000;
      ov.innerHTML = `<div class="top"><b>${titulo}</b><button type="button" data-x>Cancelar</button></div><div class="bd"><p style="color:#fff;margin:0 0 10px;text-align:center">Arrastra los 4 puntos a las esquinas de la INE.</p><div data-box style="position:relative;width:fit-content;margin:0 auto;touch-action:none"></div><button type="button" class="ck-go" data-ok>Escanear</button><button type="button" class="ck-go s" data-g>Girar foto</button></div>`;
      document.body.appendChild(ov);
      const box = ov.querySelector("[data-box]"); let q;
      function pintar() {
        const w = src.width, h = src.height;
        let cw = w * .86, ch = cw / 1.586; if (ch > h * .86) { ch = h * .86; cw = ch * 1.586; }
        const x = (w - cw) / 2, y = (h - ch) / 2; q = [[x, y], [x + cw, y], [x + cw, y + ch], [x, y + ch]];
        src.style.cssText = "display:block;max-width:100%;max-height:58vh";
        box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><polygon fill="rgba(0,160,255,.15)" stroke="#2ea8ff" stroke-width="${w / 150}"/></svg>` + q.map((_, i) => `<i data-p="${i}" style="position:absolute;width:38px;height:38px;margin:-19px;border-radius:50%;border:3px solid #fff;background:rgba(0,113,227,.45);box-sizing:border-box;touch-action:none"></i>`).join("");
        box.prepend(src); mover();
      }
      function mover() {
        box.querySelector("polygon").setAttribute("points", q.join(" "));
        box.querySelectorAll("[data-p]").forEach((p, i) => { p.style.left = q[i][0] / src.width * 100 + "%"; p.style.top = q[i][1] / src.height * 100 + "%"; });
      }
      let act = null;
      box.onpointerdown = e => { const p = e.target.closest("[data-p]"); if (!p) return; act = +p.dataset.p; try { p.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); };
      box.onpointermove = e => { if (act === null) return; const r = src.getBoundingClientRect(); q[act] = [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * src.width, Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * src.height]; mover(); };
      box.onpointerup = box.onpointercancel = () => { act = null; };
      ov.addEventListener("click", e => {
        if (e.target.closest("[data-x]")) ov.remove();
        else if (e.target.closest("[data-g]")) { const g = document.createElement("canvas"); g.width = src.height; g.height = src.width; const c = g.getContext("2d"); c.translate(g.width, 0); c.rotate(Math.PI / 2); c.drawImage(src, 0, 0); src = g; pintar(); }
        else if (e.target.closest("[data-ok]")) { const r = enderezar(src, q); ov.remove(); listo(r); }
      });
      pintar();
    };
    img.src = url;
  }
  async function unirPdf(blobs) {
    const L = await docsLoadPdfLib(), doc = await L.PDFDocument.create();
    for (const b of blobs) { const src = await L.PDFDocument.load(await b.arrayBuffer()); (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p)); }
    return new Blob([await doc.save()], { type: "application/pdf" });
  }
  async function pdfIne(lados) {
    const L = await docsLoadPdfLib(), doc = await L.PDFDocument.create(), pg = doc.addPage([612, 792]);
    const w = 242.6, h = 153, sep = 24, x0 = (612 - w * 2 - sep) / 2; // tamaño real, una al lado de la otra
    for (let i = 0; i < 2; i++) {
      const bytes = await new Promise((ok, bad) => lados[i].toBlob(b => b ? b.arrayBuffer().then(ok, bad) : bad(new Error("sin imagen")), "image/jpeg", .93));
      pg.drawImage(await doc.embedJpg(bytes), { x: x0 + i * (w + sep), y: 792 - 72 - h, width: w, height: h });
    }
    return new Blob([await doc.save()], { type: "application/pdf" });
  }
  function pasoIne(pag, blob, nombre, reg) {
    const lados = [null, null], nom = ["frente", "reverso"], ov = document.createElement("div"); ov.className = "ck-ov";
    ov.innerHTML = `<div class="top"><b>INE del cliente</b><button type="button" data-x>Regresar</button></div><div class="bd"><p style="font-weight:800;text-align:center;font-size:18px">Toma foto de la INE para imprimir</p>` +
      nom.map((n, i) => `<label class="ck-go s" style="display:block;text-align:center;box-sizing:border-box"><span>📷 Foto ${n}</span><input type="file" accept="image/*" capture="environment" data-i="${i}" hidden></label>`).join("") +
      `<button type="button" class="ck-go s" data-om>Omitir</button></div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", e => {
      if (e.target.closest("[data-x]")) ov.remove();
      else if (e.target.closest("[data-om]")) { ov.remove(); vista(pag, blob, nombre, reg, null); }
    });
    ov.addEventListener("change", e => {
      const inp = e.target.closest("[data-i]"); if (!inp || !inp.files[0]) return;
      const i = +inp.dataset.i, f = inp.files[0]; inp.value = "";
      recortar(f, "INE " + nom[i], async cv => {
        lados[i] = cv; inp.parentNode.querySelector("span").textContent = "✅ Repetir " + nom[i];
        if (!lados[0] || !lados[1]) return;
        try { const todo = await unirPdf([blob, await pdfIne(lados)]); ov.remove(); vista(pag, todo, nombre, reg, hojaIne(lados)); }
        catch (er) { alert("No se pudo crear la hoja: " + er.message); }
      });
    });
  }
  function hojaIne(lados) { // imagen de la hoja carta, solo para la vista previa (mismas medidas que pdfIne)
    const cv = document.createElement("canvas"), c = cv.getContext("2d"); cv.width = 1224; cv.height = 1584; c.scale(2, 2);
    c.fillStyle = "#fff"; c.fillRect(0, 0, 612, 792);
    lados.forEach((l, i) => c.drawImage(l, (612 - 242.6 * 2 - 24) / 2 + i * (242.6 + 24), 72, 242.6, 153));
    return cv.toDataURL("image/jpeg", .9);
  }
  function vista(pag, blob, nombre, reg, ine) {
    const ov = document.createElement("div"); ov.className = "ck-ov";
    ov.innerHTML = `<div class="top"><b>Vista previa</b><button type="button" data-x>Cerrar</button></div><div class="bd"><img alt="Checklist">${ine ? `<img alt="INE" src="${ine}">` : ""}<button type="button" class="ck-go" data-sh>Imprimir / guardar</button><button type="button" class="ck-go s" data-dl>Descargar PDF</button></div>`;
    document.body.appendChild(ov);
    if (reg) ov.querySelector(".bd").insertAdjacentHTML("afterbegin", `<p class="ck-aviso">✅ El PDF incluye la hoja de Registros. También quedó en Registros guardados.</p>`);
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
    const img = await doc.embedJpg(bytes), pg = doc.addPage([612, 792]); const k = .92; pg.drawImage(img, { x: 612 * (1 - k) / 2, y: 792 * (1 - k) / 2, width: 612 * k, height: 792 * k }); // márgenes para que la impresora no corte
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
    puntos(tipo, D).forEach((t, i) => filas.push({ k: "item", h: t.includes("\n") ? RH + 34 : RH, t, i }));
    filas.push({ k: "gris", h: RH });
    const campos = [["EQUIPO:", D.equipo], ["NUMERO SERIE :", D.serie]];
    if (T.imei) campos.push(["NUMERO IMEI 1 :", D.imei1], ["NUMERO IMEI 2 :", D.imei2]);
    campos.push(["NOMBRE DEL CLIENTE :", D.nombre], ["NUMERO CEL :", D.cel], ["RFC :", D.rfc], ["CORREO :", D.correo]);
    campos.forEach(f => filas.push({ k: "campo", h: RH, f }));
    filas.push({ k: "gris", h: RH }, { k: "firma", h: 96, f: ["GERENTE :", D.gerente] }, { k: "firma", h: 96, f: ["ASESOR :", D.asesor], sig: true });
    const total = filas.reduce((a, f) => a + f.h, 0), top = Math.max(20, Math.round((H - total) / 2));
    let y = top;
    const cel = (x, yy, w, h, fill, stroke) => { if (fill) { c.fillStyle = fill; c.fillRect(x, yy, w, h); } c.strokeStyle = stroke || LN; c.lineWidth = 1.4; c.strokeRect(x + .7, yy + .7, w - 1.4, h - 1.4); };
    const tx = (s, x, yy, w, o) => { o = o || {}; c.fillStyle = o.color || "#000"; ajusta(c, s, w - 22, o.px || 27, o.peso == null ? "bold" : o.peso); c.textAlign = o.al || "left"; const px = o.al === "center" ? x + w / 2 : x + 12; c.fillText(s, px, yy); c.textAlign = "left"; };
    filas.forEach((f, idx) => {
      const mid = y + f.h / 2;
      if (f.k === "title") { cel(X, y, TW, f.h, "#fff", "#a8a8a8"); c.fillStyle = "#000"; c.font = "bold 44px " + FONT; c.textAlign = "center"; const fm = formatoDe(tipo, D), tit = fm && fm.titulo || "Check List - Recompra Trade In - " + T.t; ajusta(c, tit, TW - 40, 44, "bold"); c.fillText(tit, X + TW / 2, mid); c.textAlign = "left"; }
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
        if (f.f[1]) tx(f.f[0] === "CORREO :" ? String(f.f[1]) : String(f.f[1]).toUpperCase(), xs[1], f.k === "firma" ? y + 26 : mid, C2, { px: 27, peso: "600", color: "#0a2a66" });
        if (f.sig && firma) { const s = Math.min((C3 - 24) / firma.width, (f.h - 14) / firma.height); c.drawImage(firma, xs[2] + (C3 - firma.width * s) / 2, y + (f.h - firma.height * s) / 2, firma.width * s, firma.height * s); }
      }
      y += f.h;
    });
    c.strokeStyle = "#a8a8a8"; c.lineWidth = 2; c.strokeRect(X + 1, top + 1, TW - 2, total - 2);
    return cv;
  }
})();
