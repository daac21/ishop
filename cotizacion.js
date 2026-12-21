/* =====================================================================
   COTIZACIONES — Asesores → Cotizaciones
   Se llena en el teléfono, se ve la hoja y se genera el PDF (Letter) para compartir o imprimir.
   · Productos: salen del catálogo de Existencias (datos/escaner.json), con su foto y su precio de lista
     (datos/precios_existencias.json o datos/precios_iphone.json). El precio siempre se puede corregir.
   · Descripción por modelo (opcional): datos/cotizacion.json →  { "iPhone 17e": "Texto que sale bajo el nombre" }
   · Atendió = nombre de Ajustes · Fecha = hoy · Autorización = lista de gerentes de Administración → Cotización.
   · El borrador queda guardado en el teléfono. No usa Firebase (la lista de gerentes viaja en la configuración compartida).
   ===================================================================== */
(function () {
  "use strict";
  const KEY = "ishop_cot_v1", CFG_KEY = "ishop_cfg", SC = 2, W = 1320, H = 1708;
  const IVA = 0.16;
  /* Datos fijos de la hoja (cámbialos aquí si algún día cambian) */
  const TIENDA = "Morelia", TIENDA_MAIL = "morelia@ishopmixup.com";
  const BANCO = [["Razón social:", "Promotora Musical S.A. de C.V."], ["RFC:", "PMU940317114"], ["Banco:", "Banamex"], ["Sucursal:", "879"], ["Cuenta:", "4313-5"], ["Clave:", "124 180 087 000 431 359"]];
  const REFERENCIA = "2665+DIA DE DEPOSITO";
  const OBS = "Vigencia de la cotización: 5 días naturales. El cliente deberá de informar a la tienda mediante escaneo o fotografía o captura legible del deposito bancario o transferencia y deberá ser dentro de la fecha indicada de la cotización. Precio en pesos mexicanos a la fecha indicada en la parte superior de esta cotización. *En equipos Configurados (Personalizados) el tiempo de entrega varía entre 4-6 semanas. Precios sujetos a cambios sin previo aviso. Las especificaciones pueden variar en caso de que Apple™ realice actualizaciones a los equipos, si esto ocurre se emitirá una nueva cotización y estará sujeta a los precios oficiales. Una vez realizado su depósito o transferencia es imperante ponerse en contacto a la brevedad con su asesor de ventas para garantizar esta cotización, así como las existencias o disponibilidad de los equipos. A falta de confirmación de este documento, no se considera realizada ninguna transacción. Requerimos comprobante original de la transacción para realizar la entrega de sus equipos.";
  const PIE = ["Centro Comercial Plaza Las Américas Morelia, Av. Lic. Enrique Ramírez Miguel No. 1000, Local 102.", "Col. Las Americas", "Morelia", "C.P. 58270", "Teléfono: (443) 324-9569", "Horarios: Domingo a Jueves de 11:00 a 21:00 hrs., Viernes y Sábado de 11:00 a 21:30 hrs."];
  const CATS = ["iPhone", "iPad", "Mac", "Watch", "AirPods", "Bocinas / Home", "Otros"];

  /* ---------- utilidades ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const p2 = n => String(n).padStart(2, "0");
  const fechaHoy = () => { const d = new Date(); return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(2); };
  const money = n => "$" + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.]/g, "")); return isFinite(n) ? n : 0; };
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const miNombre = () => { try { return String((typeof ishopAjustes === "function" ? ishopAjustes().nombre : JSON.parse(localStorage.getItem("ishop_ajustes") || "{}").nombre) || "").trim(); } catch (_) { return ""; } };
  const gerentes = () => { try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || "{}"); const a = JSON.parse(c.cotAut || "[]"); return Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : []; } catch (_) { return []; } };

  /* ---------- estado ---------- */
  const linea = () => ({ cat: "iPhone", modelo: "", color: "", cap: "", nom: "", precio: "", pzs: 1, dsc: "", txt: "", txtEd: 0, prEd: 0 });
  const nuevo = () => ({ atn: "", mail: "", aten: "", atenEd: 0, aut: "", nota: "", lin: [linea()] });
  let S = null, DESC = {}, descCargado = false;
  function cargar() { S = Object.assign(nuevo(), jget(KEY, {})); if (!Array.isArray(S.lin) || !S.lin.length) S.lin = [linea()]; S.lin = S.lin.map(l => Object.assign(linea(), l)); if (!S.atenEd) S.aten = miNombre(); }
  const guardar = () => jset(KEY, S);
  function cargaDesc() { if (descCargado) return; descCargado = true; try { fetch("datos/cotizacion.json", { cache: "no-store" }).then(r => r.ok ? r.text() : "{}").then(t => { try { const j = JSON.parse(t); if (j && typeof j === "object") DESC = j; } catch (_) {} }).catch(() => {}); } catch (_) {} }

  /* ---------- catálogo (sale de Existencias) ---------- */
  function catalogo() {
    const out = {};
    let c = {}; try { c = typeof exCatalogo === "function" ? exCatalogo() : {}; } catch (_) {}
    Object.keys(c).forEach(upc => {
      const e = c[upc]; if (!e || !e.modelo) return;
      const cat = e.seccion || "Otros"; (out[cat] = out[cat] || {}); const m = (out[cat][e.modelo] = out[cat][e.modelo] || { caps: [], colores: [], items: [] });
      const cap = String(e.capacidad || "").trim(), col = String(e.color || "").trim();
      if (cap && !m.caps.includes(cap)) m.caps.push(cap); if (col && !m.colores.includes(col)) m.colores.push(col);
      m.items.push({ upc, color: col, cap });
    });
    Object.keys(out).forEach(cat => Object.keys(out[cat]).forEach(mo => { const m = out[cat][mo]; m.caps.sort((a, b) => (typeof exCapNum === "function" ? exCapNum(a) - exCapNum(b) : 0)); }));
    return out;
  }
  const esOtro = l => l.cat === "__otro";
  function encontrar(l, cat) {
    if (esOtro(l)) return null;
    const m = cat[l.cat] && cat[l.cat][l.modelo]; if (!m) return null;
    return m.items.find(i => i.color === l.color && i.cap === l.cap) || m.items.find(i => i.cap === l.cap) || m.items.find(i => i.color === l.color) || m.items[0] || null;
  }
  function precioAuto(l, cat) {
    if (esOtro(l)) return null;
    const e = encontrar(l, cat) || {}; let v = null;
    try { if (typeof exCargaPrecios === "function") exCargaPrecios(); if (typeof exPrecio === "function") v = exPrecio({ upc: e.upc, modelo: l.modelo, capacidad: l.cap }); } catch (_) {}
    if (v == null && typeof PRECIOS_IPHONE !== "undefined" && PRECIOS_IPHONE) {
      const k = Object.keys(PRECIOS_IPHONE).find(x => norm(x) === norm(l.modelo));
      if (k) { const t = PRECIOS_IPHONE[k] || {}, cp = typeof exCap === "function" ? exCap(l.cap) : l.cap, kk = Object.keys(t).find(x => norm(x) === norm(cp)); if (kk && typeof t[kk] === "number") v = t[kk]; }
    }
    return v;
  }
  function textoAuto(l) {
    if (esOtro(l)) return "";
    const p = []; if (DESC[l.modelo]) p.push(String(DESC[l.modelo]));
    if (l.cap) p.push("Almacenamiento de " + (typeof exCap === "function" ? exCap(l.cap) : l.cap) + ".");
    return p.join("\n");
  }
  function recomp(l, cat) { if (!l.prEd) { const p = precioAuto(l, cat); l.precio = p == null ? "" : String(p); } if (!l.txtEd) l.txt = textoAuto(l); }
  function fotoBase(l, cat) {
    if (esOtro(l) || typeof exFotoBase !== "function") return "";
    const e = encontrar(l, cat); if (!e) return "";
    const it = { seccion: l.cat, modelo: l.modelo, color: l.color, upc: e.upc };
    try { if (l.cat === "Watch" && typeof exWatchParse === "function") { const w = exWatchParse(l.modelo); if (w) { it.orden = w.orden; it.corr = exCorrea(l.color).corr; } } return exFotoBase(it) || ""; } catch (_) { return ""; }
  }
  const nombreDe = l => esOtro(l) ? String(l.nom || "").trim() : l.modelo;
  const totalDe = l => Math.round(num(l.precio) * Math.max(0, +l.pzs || 0) * (1 - Math.min(100, num(l.dsc)) / 100) * 100) / 100;
  const granTotal = () => Math.round(S.lin.reduce((a, l) => a + (nombreDe(l) ? totalDe(l) : 0), 0) * 100) / 100;
  const ivaDe = t => Math.round(t / (1 + IVA) * IVA * 100) / 100;   // el precio ya trae IVA: se muestra cuánto de ese total es IVA

  /* ---------- pantalla ---------- */
  function css() {
    if (document.getElementById("ctCss")) return;
    const st = document.createElement("style"); st.id = "ctCss";
    st.textContent = `
    .ct-w{ padding:6px 2px 80px; --ctb:rgba(120,120,128,.34); }
    .ct-w h2{ margin:6px 2px 2px; font-size:30px; letter-spacing:-.02em; } .ct-w .ct-s{ margin:0 2px 14px; color:var(--text-secondary); font-size:14px; }
    .ct-c{ background:var(--surface,#fff); border:1px solid var(--ctb); border-radius:20px; padding:14px; margin:0 0 14px; }
    .ct-c>b.ct-t{ display:block; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--text-secondary); margin:0 0 10px; }
    .ct-f{ display:block; font-size:12px; font-weight:700; color:var(--text-secondary); margin:10px 2px 4px; }
    .ct-f:first-of-type{ margin-top:0; }
    .ct-w input,.ct-w select,.ct-w textarea{ width:100%; box-sizing:border-box; font:inherit; font-size:16px; padding:11px 12px; border:1px solid var(--ctb); border-radius:13px; background:var(--bg,#f5f5f7); color:var(--text); }
    .ct-w textarea{ min-height:74px; resize:vertical; } .ct-w select,.ct-w input,.ct-w textarea{ text-transform:none; }
    .ct-r{ display:flex; gap:8px; } .ct-r>*{ flex:1; min-width:0; }
    .ct-ro{ padding:11px 12px; border-radius:13px; background:var(--bg,#f5f5f7); border:1px solid var(--ctb); font-size:16px; font-weight:700; }
    .ct-lh{ display:flex; align-items:center; gap:10px; margin-bottom:10px; }
    .ct-ph{ position:relative; width:54px; height:54px; border-radius:12px; background:var(--bg,#f5f5f7); flex:none; overflow:hidden; display:grid; place-items:center; font-size:22px; }
    .ct-ph img{ position:absolute; inset:0; width:100%; height:100%; object-fit:contain; }
    .ct-lh b{ flex:1; font-size:15px; line-height:1.2; } .ct-lh button{ border:0; background:rgba(255,59,48,.14); color:#ff3b30; border-radius:10px; font:inherit; font-weight:700; padding:7px 11px; }
    .ct-st{ display:flex; align-items:center; border:1px solid var(--ctb); border-radius:13px; background:var(--bg,#f5f5f7); overflow:hidden; }
    .ct-st button{ border:0; background:none; color:var(--accent); font:inherit; font-size:22px; font-weight:700; width:44px; padding:6px 0; } .ct-st span{ flex:1; text-align:center; font-size:17px; font-weight:700; }
    .ct-tl{ margin-top:10px; text-align:right; font-weight:800; font-size:16px; }
    .ct-add{ width:100%; border:1.5px dashed var(--ctb); background:none; color:var(--accent); font:inherit; font-size:16px; font-weight:700; padding:14px; border-radius:16px; margin-bottom:14px; }
    .ct-sum{ display:flex; justify-content:space-between; align-items:baseline; padding:2px 2px; font-size:15px; } .ct-sum b{ font-size:26px; letter-spacing:-.02em; }
    .ct-sum.g{ color:var(--text-secondary); font-size:13px; }
    .ct-go{ width:100%; border:0; border-radius:16px; padding:16px; font:inherit; font-size:17px; font-weight:800; background:var(--accent,#0071e3); color:#fff; margin-top:6px; }
    .ct-go.s{ background:rgba(120,120,128,.16); color:var(--text); } .ct-go:disabled{ opacity:.55; }
    .ct-nt{ font-size:12.5px; color:var(--text-secondary); margin:6px 4px 0; line-height:1.4; }
    .ct-ov{ position:fixed; inset:0; z-index:100010; display:flex; flex-direction:column; background:var(--bg,#f2f2f7); color:var(--text); }
    .ct-ov .top{ display:flex; align-items:center; justify-content:space-between; padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px; border-bottom:1px solid var(--ctb,rgba(120,120,128,.3)); background:var(--surface,#fff); }
    .ct-ov .top button{ border:0; background:none; color:var(--accent); font:inherit; font-size:16px; font-weight:600; padding:8px 4px; }
    .ct-ov .bd{ flex:1; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 24px); }
    .ct-ov .bd img{ display:block; width:100%; height:auto; border-radius:6px; box-shadow:0 4px 18px rgba(0,0,0,.2); margin:0 0 12px; background:#fff; }`;
    document.head.appendChild(st);
  }

  window.buildCotizacion = function () {
    css(); cargar(); cargaDesc();
    const wrap = document.createElement("div"); wrap.className = "ct-w";
    let CAT = catalogo();
    const q = s => wrap.querySelector(s);

    const opts = (arr, sel, vacio) => (vacio ? `<option value="">${esc(vacio)}</option>` : "") + arr.map(v => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
    const catsDisp = () => CATS.filter(c => CAT[c]);

    function htmlLinea(l, i) {
      const cats = catsDisp(), otro = esOtro(l), m = !otro && CAT[l.cat] && CAT[l.cat][l.modelo];
      const base = fotoBase(l, CAT), fv = typeof EX_FOTO_V !== "undefined" ? EX_FOTO_V : "";
      const selCat = `<select data-f="cat"><option value="__otro"${otro ? " selected" : ""}>✎ Escribir otro producto</option>${cats.map(c => `<option value="${esc(c)}"${c === l.cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>`;
      let prod;
      if (otro) prod = `<label class="ct-f">Producto</label><input data-f="nom" value="${esc(l.nom)}" placeholder="Nombre del producto"><div class="ct-r"><div><label class="ct-f">Color</label><input data-f="color" value="${esc(l.color)}" placeholder="Color"></div><div><label class="ct-f">Almacenamiento</label><input data-f="cap" value="${esc(l.cap)}" placeholder="Opcional"></div></div>`;
      else {
        const modelos = Object.keys(CAT[l.cat] || {});
        prod = `<label class="ct-f">Modelo</label><select data-f="modelo">${opts(modelos, l.modelo, "Elige el modelo")}</select>`
          + (m ? `<div class="ct-r"><div><label class="ct-f">Color</label><select data-f="color">${opts(m.colores, l.color, m.colores.length ? "" : "—")}</select></div><div><label class="ct-f">Almacenamiento</label><select data-f="cap">${opts(m.caps, l.cap, m.caps.length ? "" : "—")}</select></div></div>` : "");
      }
      const sinPrecio = !otro && l.modelo && !num(l.precio) ? `<p class="ct-nt" style="color:#ff9f0a">Este equipo no tiene precio de lista: escríbelo.</p>` : "";
      return `<div class="ct-c" data-i="${i}"><div class="ct-lh"><div class="ct-ph">${base ? `<img src="${base}.webp${fv}" alt="" onerror="this.remove()">` : "📦"}</div><b>Producto ${i + 1}${nombreDe(l) ? " · " + esc(nombreDe(l)) : ""}</b>${S.lin.length > 1 ? `<button type="button" data-a="del">Quitar</button>` : ""}</div>
        <label class="ct-f">Tipo</label>${selCat}${prod}
        <div class="ct-r"><div><label class="ct-f">Precio</label><input data-f="precio" inputmode="decimal" value="${esc(l.precio)}" placeholder="$0.00"></div><div><label class="ct-f">Descuento %</label><input data-f="dsc" inputmode="decimal" value="${esc(l.dsc)}" placeholder="0"></div></div>
        ${sinPrecio}<label class="ct-f">Piezas</label><div class="ct-st"><button type="button" data-a="menos">−</button><span>${+l.pzs || 0}</span><button type="button" data-a="mas">+</button></div>
        <label class="ct-f">Descripción (sale bajo el nombre)</label><textarea data-f="txt" placeholder="Opcional">${esc(l.txt)}</textarea>
        <div class="ct-tl" data-tl>${money(totalDe(l))}</div></div>`;
    }
    function pintaLineas() { q("#ctLin").innerHTML = S.lin.map(htmlLinea).join(""); pintaTotal(); }
    function pintaTotal() {
      const t = granTotal(); q("#ctTot").textContent = money(t); q("#ctIva").textContent = money(ivaDe(t));
      wrap.querySelectorAll("[data-tl]").forEach((el, i) => { if (S.lin[i]) el.textContent = money(totalDe(S.lin[i])); });
    }
    function pintaAut() {
      const g = gerentes(), a = S.aut;
      q("#ctAutB").innerHTML = g.length ? `<select data-f="aut"><option value="">Elige quién autoriza</option>${g.map(n => `<option value="${esc(n)}"${n === a ? " selected" : ""}>${esc(n)}</option>`).join("")}${a && !g.includes(a) ? `<option value="${esc(a)}" selected>${esc(a)}</option>` : ""}</select>` : `<input data-f="aut" value="${esc(a)}" placeholder="Nombre de quien autoriza"><p class="ct-nt">Para que salga una lista, agrega los nombres en Administración → Cotización.</p>`;
    }
    function armar() {
      wrap.innerHTML = `<h2>Cotizaciones</h2><p class="ct-s">Llena los datos, agrega los productos y genera el PDF.</p>
        <div class="ct-c"><b class="ct-t">Cliente</b>
          <label class="ct-f">Atención</label><input data-f="atn" value="${esc(S.atn)}" placeholder="Empresa o nombre del cliente">
          <label class="ct-f">Mail</label><input data-f="mail" type="email" inputmode="email" value="${esc(S.mail)}" placeholder="correo@cliente.com"></div>
        <div class="ct-c"><b class="ct-t">Datos de la cotización</b>
          <div class="ct-r"><div><label class="ct-f">Fecha</label><div class="ct-ro">${fechaHoy()}</div></div><div><label class="ct-f">Atendió</label><input data-f="aten" value="${esc(S.aten)}" placeholder="Tu nombre"></div></div>
          <label class="ct-f">Autorización</label><div id="ctAutB"></div></div>
        <div id="ctLin"></div>
        <button type="button" class="ct-add" data-a="add">＋ Agregar producto</button>
        <div class="ct-c"><b class="ct-t">Nota (opcional, sale en la hoja)</b><textarea data-f="nota" placeholder="Ej. Entrega en 3 días hábiles">${esc(S.nota)}</textarea></div>
        <div class="ct-c"><div class="ct-sum"><span>Total</span><b id="ctTot">$0.00</b></div><div class="ct-sum g"><span>Incluye IVA de</span><span id="ctIva">$0.00</span></div></div>
        <button type="button" class="ct-go" data-a="pdf">Generar PDF</button>
        <button type="button" class="ct-go s" data-a="nueva">Nueva cotización</button>
        <p class="ct-nt">Se guarda solo en este teléfono mientras la llenas.</p>`;
      pintaAut(); pintaLineas();
    }
    armar();

    /* eventos */
    wrap.addEventListener("input", e => {
      const el = e.target.closest("[data-f]"); if (!el) return; const f = el.dataset.f, card = el.closest("[data-i]");
      if (card) {
        const l = S.lin[+card.dataset.i]; if (!l) return;
        if (f === "precio") { l.precio = el.value; l.prEd = 1; } else if (f === "txt") { l.txt = el.value; l.txtEd = 1; } else if (["dsc", "nom", "color", "cap"].includes(f) && el.tagName !== "SELECT") l[f] = el.value;
        else return;
        guardar(); pintaTotal(); return;
      }
      if (f === "aten") { S.aten = el.value; S.atenEd = 1; } else if (["atn", "mail", "nota", "aut"].includes(f) && el.tagName !== "SELECT") S[f] = el.value; else return;
      guardar();
    });
    wrap.addEventListener("change", e => {
      const el = e.target.closest("select[data-f]"); if (!el) return; const f = el.dataset.f, card = el.closest("[data-i]");
      if (!card) { if (f === "aut") { S.aut = el.value; guardar(); } return; }
      const l = S.lin[+card.dataset.i]; if (!l) return;
      if (f === "cat") { l.cat = el.value; l.modelo = ""; l.color = ""; l.cap = ""; l.prEd = 0; l.txtEd = 0; recomp(l, CAT); }
      else if (f === "modelo") { l.modelo = el.value; const m = CAT[l.cat] && CAT[l.cat][l.modelo]; l.color = m && m.colores[0] || ""; l.cap = m && m.caps[0] || ""; l.prEd = 0; l.txtEd = 0; recomp(l, CAT); }
      else if (f === "color" || f === "cap") { l[f] = el.value; if (f === "cap") { l.prEd = 0; l.txtEd = 0; } recomp(l, CAT); }
      guardar(); pintaLineas();
    });
    wrap.addEventListener("click", async e => {
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, card = b.closest("[data-i]"), i = card ? +card.dataset.i : -1;
      if (a === "add") { S.lin.push(linea()); guardar(); pintaLineas(); const c = wrap.querySelectorAll("[data-i]"); if (c.length) c[c.length - 1].scrollIntoView({ behavior: "smooth", block: "start" }); }
      else if (a === "del" && S.lin[i]) { S.lin.splice(i, 1); if (!S.lin.length) S.lin.push(linea()); guardar(); pintaLineas(); }
      else if (a === "mas" && S.lin[i]) { S.lin[i].pzs = (+S.lin[i].pzs || 0) + 1; guardar(); pintaLineas(); }
      else if (a === "menos" && S.lin[i]) { S.lin[i].pzs = Math.max(1, (+S.lin[i].pzs || 1) - 1); guardar(); pintaLineas(); }
      else if (a === "nueva") { if (confirm("¿Borrar esta cotización y empezar otra?")) { S = nuevo(); S.aten = miNombre(); guardar(); armar(); window.scrollTo(0, 0); } }
      else if (a === "pdf") generar(b);
    });
    const onCfg = () => { if (wrap.isConnected) pintaAut(); else window.removeEventListener("ishop-config", onCfg); };
    window.addEventListener("ishop-config", onCfg);
    const onPrecios = () => { if (!wrap.isConnected) { window.removeEventListener("ex-precios", onPrecios); return; } CAT = catalogo(); S.lin.forEach(l => { if (!l.prEd) recomp(l, CAT); }); guardar(); const ae = document.activeElement; if (!(ae && wrap.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName))) pintaLineas(); };
    window.addEventListener("ex-precios", onPrecios);
    if (typeof dataReady !== "undefined" && dataReady && dataReady.then) dataReady.then(() => { if (!wrap.isConnected) return; CAT = catalogo(); S.lin.forEach(l => { if (!l.modelo && !esOtro(l)) return; if (!l.prEd) recomp(l, CAT); }); const ae = document.activeElement; if (!(ae && wrap.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName))) pintaLineas(); });
    try { if (typeof exCargaPrecios === "function") exCargaPrecios(); } catch (_) {}

    async function generar(btn) {
      const ok = S.lin.filter(l => nombreDe(l));
      if (!ok.length) { alert("Agrega al menos un producto."); return; }
      if (ok.some(l => !num(l.precio))) { if (!confirm("Hay productos sin precio. ¿Generar de todos modos?")) return; }
      btn.disabled = true; const t0 = btn.textContent; btn.textContent = "Generando…";
      try {
        const pags = await dibujar(S, CAT);
        const blob = await hacerPdf(pags);
        const nombre = "Cotizacion-" + (String(S.atn || "cliente").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "cliente") + "-" + new Date().toISOString().slice(0, 10) + ".pdf";
        vista(pags, blob, nombre);
      } catch (err) { alert("No se pudo generar el PDF: " + (err && err.message || err)); }
      btn.disabled = false; btn.textContent = t0;
    }
    return wrap;
  };

  /* ---------- vista previa + compartir ---------- */
  function vista(pags, blob, nombre) {
    const ov = document.createElement("div"); ov.className = "ct-ov";
    ov.innerHTML = `<div class="top"><b>Vista previa</b><button type="button" data-x>Cerrar</button></div><div class="bd">${pags.map((p, i) => `<img alt="Página ${i + 1}" data-p="${i}">`).join("")}<button type="button" class="ct-go" data-sh>Compartir / guardar PDF</button><button type="button" class="ct-go s" data-dl>Descargar PDF</button></div>`;
    document.body.appendChild(ov);
    pags.forEach((p, i) => { p.toBlob(b => { const im = ov.querySelector(`[data-p="${i}"]`); if (im && b) { const u = URL.createObjectURL(b); im.src = u; im.onload = () => URL.revokeObjectURL(u); } }, "image/jpeg", .85); });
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
  async function hacerPdf(pags) {
    const L = await docsLoadPdfLib(); const doc = await L.PDFDocument.create();
    for (const cv of pags) {
      const bytes = await new Promise((ok, bad) => cv.toBlob(b => b ? b.arrayBuffer().then(ok, bad) : bad(new Error("sin imagen")), "image/jpeg", .92));
      const img = await doc.embedJpg(bytes), pg = doc.addPage([612, 792]); pg.drawImage(img, { x: 0, y: 0, width: 612, height: 792 });
    }
    return new Blob([await doc.save()], { type: "application/pdf" });
  }

  /* ---------- dibujo de la hoja (misma distribución que la cotización original) ---------- */
  const imagen = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function imagenFoto(base) { if (!base) return null; return (await imagen(base + "-grande.webp")) || (await imagen(base + ".webp")); }
  const FONT = "Helvetica, Arial, sans-serif";
  const LINE = "#cfcfcf", INK = "#1d1d1f";
  function ajusta(c, s, w, px, peso, estilo) { let p = px; const set = () => { c.font = (estilo ? estilo + " " : "") + (peso ? peso + " " : "") + p + "px " + FONT; }; set(); while (c.measureText(s).width > w && p > 9) { p -= 0.5; set(); } }
  function celda(c, x, y, w, h, fill) { if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); } c.strokeStyle = LINE; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w, h); }
  function txt(c, s, x, y, w, o) { o = o || {}; c.fillStyle = o.color || INK; c.textBaseline = "middle"; ajusta(c, s, w - 10, o.px || 15, o.peso, o.estilo); c.textAlign = o.al || "center"; const tx = o.al === "left" ? x + 6 : o.al === "right" ? x + w - 6 : x + w / 2; c.fillText(s, tx, y); c.textAlign = "left"; if (o.sub) { const m = c.measureText(s).width; c.fillRect(o.al === "left" ? tx : tx - m / 2, y + 8, m, 1.2); } }
  function envolver(c, s, w, px, peso) {
    c.font = (peso ? peso + " " : "") + px + "px " + FONT; const out = [];
    String(s || "").split("\n").forEach(par => { let ln = ""; par.split(/\s+/).filter(Boolean).forEach(pl => { const t = ln ? ln + " " + pl : pl; if (c.measureText(t).width > w && ln) { out.push(ln); ln = pl; } else ln = t; }); out.push(ln); });
    return out;
  }
  const COLX = [86, 240, 576, 695, 813, 932, 1050, 1169];

  async function dibujar(S, CAT) {
    const logo = await imagen("imágenes/docs/banner.jpg"), badge = await imagen("imágenes/docs/premium-reseller.png");
    const lins = S.lin.filter(l => nombreDe(l));
    const fotos = await Promise.all(lins.map(l => imagenFoto(fotoBase(l, CAT))));
    const pags = [];
    const nueva = cont => {
      const cv = document.createElement("canvas"); cv.width = W * SC; cv.height = H * SC; const c = cv.getContext("2d"); c.scale(SC, SC);
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.textBaseline = "middle"; c.imageSmoothingQuality = "high";
      if (logo) c.drawImage(logo, 82, 113, 286, 88); if (badge) c.drawImage(badge, 1080, 113, 86, 84);
      c.fillStyle = INK; c.font = "24px " + FONT; c.textAlign = "center"; const t = cont ? "Cotización (continuación)" : "Cotización"; c.fillText(t, 700, 157); const tw = c.measureText(t).width; c.fillRect(700 - tw / 2, 170, tw, 1.5); c.textAlign = "left";
      pags.push(cv); return c;
    };
    let c = nueva(false);
    /* datos de arriba */
    const bloque = (x, y, w0, filas, wl) => filas.forEach((f, i) => { const yy = y + i * 33; celda(c, x, yy, wl, 33); celda(c, x + wl, yy, w0 - wl, 33); txt(c, f[0], x, yy + 17, wl, { px: 15 }); if (f[1] != null) txt(c, f[1], x + wl, yy + 17, w0 - wl, Object.assign({ px: 15 }, f[2] || {})); });
    bloque(82, 213, 465, [["Tienda:", TIENDA, { peso: "bold" }], ["Mail:", TIENDA_MAIL, { peso: "bold", sub: 1 }]], 155);
    bloque(82, 295, 465, [["Atención:", S.atn || ""], ["Mail", S.mail || ""]], 155);
    bloque(823, 217, 343, [["Fecha", fechaHoy(), { peso: "bold" }], ["Atendió:", S.aten || "", { estilo: "italic" }], ["Autorización:", S.aut || "", { estilo: "italic" }], ["", ""]], 138);
    c.fillStyle = INK; c.font = "17px " + FONT; c.textAlign = "left"; c.fillText("Agradeciendo su preferencia en iShop, le enviamos la cotización de los productos de su interés.", 86, 393);

    const encabezadoTabla = y => {
      const hd = ["", "Seleccion producto", "Color", "Precio", "Piezas", "Descuento", "Total"];
      for (let i = 0; i < 7; i++) { celda(c, COLX[i], y, COLX[i + 1] - COLX[i], 21); if (hd[i]) txt(c, hd[i], COLX[i], y + 11, COLX[i + 1] - COLX[i], { px: 11, peso: "bold" }); }
    };
    let y = 470; encabezadoTabla(y); y += 21;
    const LIM = H - 70;
    for (let k = 0; k < lins.length; k++) {
      const l = lins[k], nom = nombreDe(l);
      const wrapW = COLX[2] - COLX[1] - 16; c.font = "bold 16px " + FONT;
      const tl = envolver(c, nom, wrapW, 16, "bold"), dl = envolver(c, l.txt || "", wrapW, 15);
      const hRow = Math.max(150, 24 + tl.length * 20 + dl.length * 18 + 14);
      if (y + hRow > LIM) { c = nueva(true); y = 230; encabezadoTabla(y); y += 21; }
      for (let i = 0; i < 7; i++) celda(c, COLX[i], y, COLX[i + 1] - COLX[i], hRow);   // fila cerrada por los 4 lados, incluida la celda de la foto
      const fw = COLX[1] - COLX[0], bh = Math.min(hRow - 30, 100), by = y + (hRow - bh) / 2;
      c.fillStyle = "#f5f5f7"; c.fillRect(COLX[0] + 1, by, fw - 1, bh);
      const im = fotos[k]; if (im) { const s = Math.min((fw - 20) / im.width, (bh - 10) / im.height), iw = im.width * s, ih = im.height * s; c.drawImage(im, COLX[0] + (fw - iw) / 2, by + (bh - ih) / 2, iw, ih); }
      let ty = y + 22; c.fillStyle = INK; c.textAlign = "center"; c.font = "bold 16px " + FONT; tl.forEach(s => { c.fillText(s, (COLX[1] + COLX[2]) / 2, ty + 5); ty += 20; });
      c.textAlign = "left"; c.font = "15px " + FONT; dl.forEach(s => { c.fillText(s, COLX[1] + 8, ty + 5); ty += 18; });
      const my = y + hRow / 2;
      txt(c, String(l.color || "").toUpperCase(), COLX[2], my, COLX[3] - COLX[2], { px: 15 });
      txt(c, money(num(l.precio)), COLX[3], my, COLX[4] - COLX[3], { px: 15 });
      txt(c, String(+l.pzs || 0), COLX[4], my, COLX[5] - COLX[4], { px: 15 });
      txt(c, (num(l.dsc) || 0) + "%", COLX[5], my, COLX[6] - COLX[5], { px: 15 });
      txt(c, money(totalDe(l)), COLX[6], my, COLX[7] - COLX[6], { px: 15 });
      y += hRow;
    }
    /* bloque final: transferencia, total, observaciones y pie */
    const notaL = S.nota && S.nota.trim() ? envolver(c, S.nota.trim(), 1072 - 16, 15) : [], notaH = Math.max(26, notaL.length * 18 + 12);
    c.font = "14.5px " + FONT; const obsL = envolver(c, OBS, 1086 - 14, 14.5), obsH = 24 + 17 + obsL.length * 17 + 8;
    const finH = 50 + 8 + 24 + BANCO.length * 20.3 + 38 + 15 + notaH + 13 + obsH + 22 + PIE.length * 17.6 + 10;
    if (y + finH > H - 20) { c = nueva(true); y = 230 - 50 + 0; }
    y += 50; c.fillStyle = "#e0e0e0"; c.fillRect(86, y - 1, 1083, 3);
    const by = y + 58, bx = 86, bw = 491;
    celda(c, bx, by, bw, 24); txt(c, "Datos de transferencia bancaria", bx, by + 13, bw, { px: 17, peso: "bold" });
    let ry = by + 24;
    BANCO.forEach(f => { celda(c, bx, ry, 134, 20.3); celda(c, bx + 134, ry, bw - 134, 20.3); c.fillStyle = "#333"; c.font = "14.5px " + FONT; c.textAlign = "right"; c.fillText(f[0], bx + 131, ry + 11); c.textAlign = "left"; c.fillStyle = INK; c.fillText(f[1], bx + 138, ry + 11); ry += 20.3; });
    celda(c, bx, ry, 134, 38); celda(c, bx + 134, ry, bw - 134, 38); c.fillStyle = "#333"; c.font = "14.5px " + FONT; c.textAlign = "right"; c.fillText("Referencia", bx + 131, ry + 12); c.fillText("numérica:", bx + 131, ry + 28); c.textAlign = "left";
    txt(c, REFERENCIA, bx + 134, ry + 20, bw - 134, { px: 15, peso: "bold" }); ry += 38;
    const total = granTotal();
    c.fillStyle = "#cfcfcf"; c.fillRect(862, by, 279, 1.5);
    c.fillStyle = INK; c.font = "bold 21px " + FONT; c.fillText("Total", 902, by + 27); c.fillText(money(total), 996, by + 27);
    c.fillStyle = "#777"; c.font = "14.5px " + FONT; c.fillText("Incluye IVA de", 880, by + 58); c.fillText(money(ivaDe(total)), 996, by + 58);
    ry += 15; celda(c, 86, ry, 1086, notaH); c.fillStyle = INK; c.font = "15px " + FONT; notaL.forEach((s, i) => c.fillText(s, 94, ry + 15 + i * 18)); ry += notaH + 13;
    celda(c, 86, ry, 1086, obsH); c.fillStyle = INK; c.font = "14.5px " + FONT; c.fillText("Observaciones.", 92, ry + 15); obsL.forEach((s, i) => c.fillText(s, 92, ry + 15 + 17 + 17 + i * 17)); ry += obsH + 22;
    c.fillStyle = "#777"; c.font = "15px " + FONT; c.textAlign = "center"; PIE.forEach((s, i) => c.fillText(s, W / 2, ry + 6 + i * 17.6)); c.textAlign = "left";
    return pags;
  }
})();
