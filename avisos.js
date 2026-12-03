/* =====================================================================
   MENÚ LATERAL · ADMINISTRACIÓN · ACCESORIOS (AVISOS) · CONFIGURACIÓN · INICIO
   - Menú lateral (engrane): Colores · Bodega · Accesorios · Administración.
       Administración pide la contraseña maestra; Bodega y Accesorios piden una de las contraseñas que se guardan en Administración.
   - Administración: Usuarios · Bodega (contraseñas) · Accesorios (contraseñas) · Temas · Audio.
   - Configuración compartida (1 documento "limpieza/config"): contraseñas, tema navideño, audio.
   - Accesorios: avisos con texto + fotos de baja calidad. El aviso sigue saliendo en rojo hasta marcar "Limpió".
       Registro por persona (día, hora, fotos enviadas, limpió / no limpió) liviano: sin fotos en Firebase para el historial.
   ===================================================================== */
(function () {
  "use strict";
  const MAESTRA = "210695";
  const MAX_FOTOS = 3, MAX_HIST = 60;
  const EXCLUIDOS = ["angel", "paulina", "pau", "r", "omar", "sajib", "sahib", "dimas"];
  const SEL_KEY = "ishop_avisos_personas", CFG_KEY = "ishop_cfg";
  const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const nombreApp = () => { try { return String((typeof ishopAjustes === "function" ? ishopAjustes().nombre : "") || "").trim(); } catch (_) { return ""; } };
  const alias = () => { try { return (typeof limDatos !== "undefined" && limDatos.alias) || {}; } catch (_) { return {}; } };
  const jget = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (_) { return def; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const p2 = x => String(x).padStart(2, "0");
  const hora = ts => { const d = new Date(ts); return p2(d.getHours()) + ":" + p2(d.getMinutes()); };
  const fDia = ts => { const d = new Date(ts); return DIAS[d.getDay()] + " " + d.getDate() + " " + MES[d.getMonth()] + " · " + hora(ts); };
  const fmtFecha = ts => { const d = new Date(ts), h = new Date(); if (d.toDateString() === h.toDateString()) return "hoy " + hora(ts); const ay = new Date(h); ay.setDate(h.getDate() - 1); if (d.toDateString() === ay.toDateString()) return "ayer " + hora(ts); return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + " " + hora(ts); };
  const conTiempo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r("timeout"), ms))]);
  const sv = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    colores: sv(`<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.5-1-2.7 0-1 .8-1.7 1.9-1.7H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.3" r="1"/><circle cx="14.5" cy="7.3" r="1"/>`),
    admin: sv(`<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`),
    users: sv(`<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.4-3.3 2.7-5 5.5-5s5.1 1.7 5.5 5"/><path d="M16 5.5a3 3 0 0 1 0 6M17.5 14.8c1.7.5 2.8 2 3 4.2"/>`),
    bodega: sv(`<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>`),
    aviso: sv(`<path d="M5 17.5V11a7 7 0 0 1 14 0v6.5l1.5 1.5h-17z"/><path d="M10 21.5h4"/>`),
    foto: sv(`<rect x="3.5" y="5.5" width="17" height="14" rx="3"/><circle cx="12" cy="12.5" r="3.4"/><path d="M8.5 5.5l1.2-2h4.6l1.2 2"/>`),
    tema: sv(`<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.3"/>`),
    audio: sv(`<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>`)
  };

  /* Identifica a una persona igual en todos los teléfonos (Daniel = Dani, Carlos C = Kolaz, Montse = Montserrat…) */
  function claveDe(n) {
    const t = norm(n).split(" ").filter(Boolean);
    if (!t.length) return "";
    if (t[0] === "carlos" && t[1] && t[1][0] === "c") return "kolaz";
    const a = alias()[t[0]];
    return norm(a || t[0]).split(" ")[0];
  }
  const docId = k => "aviso_" + k;

  /* ------------------------------ CSS ------------------------------ */
  const css = `
  #mlOv{ position:fixed; inset:0; z-index:100002; }
  #mlOv .ml-sc{ position:absolute; inset:0; background:rgba(0,0,0,.35); opacity:0; transition:opacity .22s; }
  #mlOv .ml-p{ position:absolute; top:0; right:0; bottom:0; width:min(74vw,280px); background:var(--surface,#fff); color:var(--text,#111); padding:calc(env(safe-area-inset-top,0px) + 16px) 12px 20px; box-shadow:-10px 0 30px rgba(0,0,0,.25); transform:translateX(100%); transition:transform .22s ease; border-radius:22px 0 0 22px; }
  #mlOv.on .ml-sc{ opacity:1; } #mlOv.on .ml-p{ transform:none; }
  .ml-h{ font-size:13px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:var(--text-secondary); margin:6px 10px 10px; }
  .ml-i{ display:flex; align-items:center; gap:12px; width:100%; padding:11px 10px; margin-bottom:4px; border:0; border-radius:14px; background:transparent; color:inherit; font:inherit; font-size:17px; font-weight:600; text-align:left; }
  .ml-i:active{ background:color-mix(in srgb,var(--text,#000) 8%,transparent); }
  .ml-i .ml-c{ width:34px; height:34px; border-radius:11px; display:grid; place-items:center; color:#fff; flex:none; } .ml-i .ml-c svg{ width:20px; height:20px; }
  .ml-c.a{ background:linear-gradient(135deg,#d6336c,#7048e8); } .ml-c.b{ background:linear-gradient(135deg,#3a4256,#1c2130); } .ml-c.c{ background:linear-gradient(135deg,#c47f35,#7d4a1c); } .ml-c.d{ background:linear-gradient(135deg,#c14577,#7e2a4f); }
  .ml-sep{ height:1px; margin:8px 10px; background:var(--border,#e5e5ea); }
  #pwOv{ position:fixed; inset:0; z-index:100003; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(0,0,0,.45); }
  .pw-box{ width:100%; max-width:320px; padding:20px 18px 16px; border-radius:22px; background:var(--surface,#fff); color:var(--text,#111); box-shadow:0 20px 50px rgba(0,0,0,.35); }
  .pw-box b{ font-size:20px; } .pw-box p{ margin:4px 0 12px; font-size:14px; color:var(--text-secondary); }
  .pw-in{ width:100%; box-sizing:border-box; font:inherit; font-size:22px; text-align:center; padding:12px; border:1px solid var(--border,#c7c7cc); border-radius:14px; background:transparent; color:inherit; }
  .pw-err{ margin-top:8px; font-size:14px; font-weight:700; color:#e5392e; text-align:center; }
  .pw-btns{ display:flex; gap:8px; margin-top:14px; } .pw-btns button{ flex:1; padding:13px; border:0; border-radius:13px; font:inherit; font-size:16px; font-weight:700; background:rgba(120,120,128,.18); color:inherit; } .pw-btns .go{ background:var(--accent,#0071e3); color:#fff; }
  .pw-box.shake{ animation:pwSh .3s; } @keyframes pwSh{ 20%{ transform:translateX(-8px); } 40%{ transform:translateX(8px); } 60%{ transform:translateX(-5px); } 80%{ transform:translateX(5px); } }

  .ad-page .ds-row{ margin-bottom:10px; }
  .ad-hero h2{ margin:6px 2px 2px; font-size:30px; font-weight:800; letter-spacing:-.03em; } .ad-hero p{ margin:0 2px 16px; color:var(--text-secondary); font-size:15px; }
  .pwl{ margin-bottom:12px; } .pwl-r{ display:flex; align-items:center; gap:10px; padding:12px 14px; margin-bottom:8px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); font-size:17px; font-weight:600; word-break:break-all; }
  .pwl-r span{ flex:1; } .pwl-r button{ width:32px; height:32px; border:0; border-radius:50%; background:rgba(255,69,58,.14); color:#e5392e; font-size:16px; }
  .pwl-add{ display:flex; gap:8px; } .pwl-add input{ flex:1; min-width:0; font:inherit; font-size:17px; padding:12px 14px; border:1px solid var(--border,#c7c7cc); border-radius:14px; background:var(--surface,#fff); color:var(--text); } .pwl-add button{ padding:0 18px; border:0; border-radius:14px; background:var(--accent,#0071e3); color:#fff; font:inherit; font-weight:800; font-size:16px; }
  .tg{ display:flex; align-items:center; gap:12px; padding:14px 16px; border-radius:18px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); }
  .tg .t{ flex:1; } .tg b{ display:block; font-size:17px; } .tg small{ display:block; margin-top:2px; font-size:13px; color:var(--text-secondary); }
  .sw{ position:relative; width:52px; height:31px; flex:none; } .sw input{ position:absolute; inset:0; opacity:0; width:100%; height:100%; margin:0; z-index:2; }
  .sw i{ position:absolute; inset:0; border-radius:16px; background:rgba(120,120,128,.35); transition:background .2s; } .sw i::after{ content:""; position:absolute; top:2px; left:2px; width:27px; height:27px; border-radius:50%; background:#fff; box-shadow:0 2px 5px rgba(0,0,0,.3); transition:transform .2s; }
  .sw input:checked + i{ background:#34c759; } .sw input:checked + i::after{ transform:translateX(21px); }
  .ad-note{ margin:10px 4px 0; font-size:13px; color:var(--text-secondary); }

  .av-bar{ display:flex; gap:8px; margin:0 0 12px; }
  .av-bar button{ flex:1; padding:12px; border:1px solid var(--border,#d1d1d6); border-radius:14px; background:var(--surface,#fff); color:var(--accent); font:inherit; font-size:15px; font-weight:700; }
  .av-sel{ margin:0 0 12px; padding:6px 12px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--border,#d1d1d6); }
  .av-sel label{ display:flex; align-items:center; gap:12px; padding:10px 2px; font-size:16px; border-bottom:1px solid var(--border,#e5e5ea); } .av-sel label:last-child{ border:0; }
  .av-sel input{ width:20px; height:20px; accent-color:var(--accent,#0071e3); }
  .av-row{ display:flex; align-items:center; gap:12px; width:100%; text-align:left; margin-bottom:8px; padding:12px 14px; border:1px solid var(--border,#e5e5ea); border-radius:16px; background:var(--surface,#fff); color:var(--text); font:inherit; }
  .av-row:active{ transform:scale(.985); }
  .av-av{ position:relative; width:40px; height:40px; border-radius:50%; display:grid; place-items:center; flex:none; font-weight:800; font-size:17px; color:#fff; background:linear-gradient(135deg,#7a8cff,#5b3fd0); }
  .av-av u{ position:absolute; right:-2px; bottom:-2px; width:14px; height:14px; border-radius:50%; border:2px solid var(--surface,#fff); background:transparent; } .av-av u.g{ background:#34c759; } .av-av u.r{ background:#ff3b30; } .av-av u.n{ background:#a0a0a8; }
  .av-row .t{ flex:1; min-width:0; } .av-row b{ display:block; font-size:17px; } .av-row small{ display:block; margin-top:1px; font-size:12.5px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .av-row i{ width:8px; height:8px; border-right:2px solid currentColor; border-bottom:2px solid currentColor; transform:rotate(-45deg); opacity:.4; flex:none; }
  .av-empty{ padding:22px 10px; text-align:center; color:var(--text-secondary); font-size:15px; }
  .av-f{ display:block; font-size:13px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:var(--text-secondary); margin:18px 4px 6px; }
  .av-ta{ width:100%; box-sizing:border-box; min-height:110px; resize:vertical; font:inherit; font-size:17px; padding:12px 14px; border:1px solid var(--border,#c7c7cc); border-radius:16px; background:var(--surface,#fff); color:var(--text); }
  .av-fotos{ display:flex; flex-wrap:wrap; gap:10px; }
  .av-th{ position:relative; width:88px; height:88px; border-radius:14px; overflow:hidden; background:#000; } .av-th img{ width:100%; height:100%; object-fit:cover; display:block; }
  .av-th button{ position:absolute; top:4px; right:4px; width:24px; height:24px; border:0; border-radius:50%; background:rgba(0,0,0,.6); color:#fff; font-size:14px; line-height:1; }
  .av-add{ width:88px; height:88px; border:2px dashed var(--border,#c7c7cc); border-radius:14px; background:transparent; color:var(--accent); display:grid; place-items:center; font:inherit; } .av-add svg{ width:30px; height:30px; }
  .av-send{ width:100%; margin-top:18px; padding:16px; border:0; border-radius:16px; background:var(--accent,#0071e3); color:#fff; font:inherit; font-size:18px; font-weight:800; } .av-send:disabled{ opacity:.45; }
  .rg-row{ margin-bottom:8px; padding:10px 12px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); border-left:6px solid #a0a0a8; }
  .rg-row.g{ border-left-color:#34c759; background:color-mix(in srgb,#34c759 10%,var(--surface,#fff)); } .rg-row.r{ border-left-color:#ff3b30; background:color-mix(in srgb,#ff3b30 10%,var(--surface,#fff)); }
  .rg-top{ display:flex; align-items:center; gap:8px; } .rg-t{ flex:1; min-width:0; } .rg-t b{ display:block; font-size:15.5px; } .rg-t small{ display:block; margin-top:1px; font-size:13px; color:var(--text-secondary); word-break:break-word; }
  .rg-b{ display:flex; gap:6px; flex:none; } .rg-b button{ width:42px; height:38px; border:1px solid var(--border,#d1d1d6); border-radius:12px; background:var(--surface,#fff); color:var(--text-secondary); font:inherit; font-size:18px; font-weight:800; }
  .rg-b .si.on{ background:#34c759; border-color:#34c759; color:#fff; } .rg-b .no.on{ background:#ff3b30; border-color:#ff3b30; color:#fff; }
  .rg-st{ margin-top:5px; font-size:12.5px; font-weight:700; } .rg-st.g{ color:#248a3d; } .rg-st.r{ color:#e5392e; } .rg-st.n{ color:var(--text-secondary); }
  .rg-ph{ margin-top:6px; padding:0; border:0; background:none; color:var(--accent); font:inherit; font-size:13.5px; font-weight:700; }
  .rg-th{ display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; } .rg-th img{ width:84px; height:84px; object-fit:cover; border-radius:10px; background:#000; }

  .hm-top{ padding-top:4px; }
  .av-host:empty,.mu-host:empty{ display:none; }
  .av-ban{ position:relative; display:flex; align-items:center; gap:12px; width:100%; margin:0 0 12px; padding:13px 14px; border:0; border-radius:20px; color:#fff; font:inherit; text-align:left; background:linear-gradient(135deg,#ff453a,#c4161c); box-shadow:0 10px 24px rgba(220,38,38,.38), inset 0 1px 0 rgba(255,255,255,.28); }
  .av-ban:active{ transform:scale(.985); }
  .av-ic{ position:relative; flex:none; width:38px; height:38px; border-radius:50%; background:#fff; color:#d70015; display:grid; place-items:center; font-size:24px; font-weight:900; }
  .av-ic::after{ content:""; position:absolute; inset:-4px; border-radius:50%; border:2px solid rgba(255,255,255,.7); animation:avPulse 1.6s ease-out infinite; }
  @keyframes avPulse{ 0%{ transform:scale(.85); opacity:.9; } 100%{ transform:scale(1.35); opacity:0; } }
  .av-tx{ flex:1; min-width:0; } .av-tx b{ display:block; font-size:17px; font-weight:800; } .av-tx em{ display:block; font-style:normal; font-size:12px; opacity:.9; margin-top:1px; }
  .av-pv{ display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; margin-top:4px; font-size:15px; line-height:1.3; }
  .av-ban i{ width:9px; height:9px; border-right:2px solid #fff; border-bottom:2px solid #fff; transform:rotate(-45deg); opacity:.8; flex:none; }
  .mu-card{ display:flex; align-items:center; gap:11px; width:100%; box-sizing:border-box; margin:0 0 14px; padding:8px 12px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); }
  .mu-card i{ flex:none; min-width:52px; text-align:center; font-style:normal; font-weight:800; font-size:13px; padding:6px 8px; border-radius:9px; color:#fff; text-shadow:0 1px 1px rgba(0,0,0,.35); }
  .mu-card span{ display:flex; flex-direction:column; min-width:0; } .mu-card small{ font-size:12px; color:var(--text-secondary); } .mu-card b{ font-size:15px; font-weight:650; }
  #avOv{ position:fixed; inset:0; z-index:100001; display:flex; flex-direction:column; background:var(--bg,#f2f2f7); color:var(--text,#111); }
  #avOv .top{ display:flex; align-items:center; justify-content:space-between; padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px; border-bottom:1px solid var(--border,#e5e5ea); } #avOv .top b{ font-size:17px; }
  #avOv .top button{ border:0; background:none; color:var(--accent); font:inherit; font-size:16px; font-weight:600; padding:8px 4px; }
  #avOv .body{ flex:1; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:16px 16px 12px; }
  #avOv .msg{ font-size:20px; line-height:1.4; white-space:pre-wrap; word-break:break-word; }
  #avOv .de{ margin-top:10px; font-size:13px; color:var(--text-secondary); }
  #avOv .nota{ margin-top:14px; padding:10px 12px; border-radius:12px; background:rgba(255,59,48,.12); color:#e5392e; font-size:14px; font-weight:700; }
  #avOv .gr{ display:grid; grid-template-columns:1fr; gap:12px; margin-top:16px; } #avOv .gr img{ width:100%; border-radius:16px; display:block; background:#000; }
  #avOv .foot{ padding:10px 16px calc(env(safe-area-inset-bottom,0px) + 14px); }
  #avOv .foot button{ width:100%; padding:16px; border:0; border-radius:16px; background:linear-gradient(135deg,#ff453a,#c4161c); color:#fff; font:inherit; font-size:18px; font-weight:800; }
  #avBig{ position:fixed; inset:0; z-index:100004; background:#000; } #avBig .vp{ position:absolute; inset:0; overflow:hidden; touch-action:none; }
  #avBig img{ display:block; max-width:100%; max-height:100%; width:auto; height:auto; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }
  .av-x{ position:absolute; top:calc(env(safe-area-inset-top,0px) + 10px); right:12px; z-index:3; width:40px; height:40px; border:0; border-radius:50%; background:rgba(255,255,255,.22); color:#fff; font-size:20px; }
  `;
  const st = document.createElement("style"); st.id = "avisosCss"; st.textContent = css; document.head.appendChild(st);

  /* Visor de foto con zoom (dos dedos / doble toque) */
  function verGrande(src) {
    const g = document.createElement("div"); g.id = "avBig";
    g.innerHTML = `<button type="button" class="av-x">✕</button><div class="vp"><img alt=""></div>`;
    document.body.appendChild(g);
    const im = g.querySelector("img"), vp = g.querySelector(".vp");
    im.src = src;
    if (typeof limZoom === "function") { const z = limZoom(vp, im); im.addEventListener("load", z.reset); }
    g.querySelector(".av-x").addEventListener("click", () => g.remove());
  }

  /* ------------------------------ Configuración compartida ------------------------------ */
  const cfg = () => Object.assign({ nav: true, aud: true, bodega: [], accesorios: [] }, jget(CFG_KEY, {}));
  const avisarCfg = () => { try { window.dispatchEvent(new Event("ishop-config")); } catch (_) {} };
  function cfgSet(patch) {
    jset(CFG_KEY, Object.assign(jget(CFG_KEY, {}), patch)); avisarCfg();
    if (typeof window.ishopLimSet === "function") return conTiempo(window.ishopLimSet("config", patch), 9000).catch(e => { alert("No se pudo guardar para todos (" + ((e && (e.code || e.message)) || "error") + ")."); });
    alert("Sin conexión con Firebase: el cambio quedó solo en este equipo.");
  }
  let unCfg = null;
  function iniciarCfg() {
    if (unCfg || typeof window.ishopLimEscuchar !== "function") return;
    try { unCfg = window.ishopLimEscuchar("config", d => { if (!d) return; jset(CFG_KEY, Object.assign(jget(CFG_KEY, {}), d)); avisarCfg(); }); } catch (_) {}
  }
  window.addEventListener("ishop-lim-listo", iniciarCfg);
  window.addEventListener("load", () => setTimeout(iniciarCfg, 900));

  /* ------------------------------ Contraseñas ------------------------------ */
  const coincide = (txt, lista) => { const n = norm(txt); return !!n && (txt === MAESTRA || (lista || []).some(p => norm(p) === n)); };
  async function pedirClave(ok, destino) {
    if (!window.__ishopOK) window.__ishopOK = {};
    if (window.__ishopOK[destino]) { ok(); return; }
    const titulo = destino === "admin" ? "Administración" : destino === "bodega" ? "Bodega" : "Accesorios";
    const ov = document.createElement("div"); ov.id = "pwOv";
    ov.innerHTML = `<div class="pw-box"><b>${titulo}</b><p>Escribe la contraseña para entrar.</p>
      <input class="pw-in" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" ${destino === "admin" ? 'inputmode="numeric" maxlength="12"' : ""} aria-label="Contraseña">
      <div class="pw-err" hidden>Contraseña incorrecta</div>
      <div class="pw-btns"><button type="button" class="no">Cancelar</button><button type="button" class="go">Entrar</button></div></div>`;
    document.body.appendChild(ov);
    const inp = ov.querySelector("input"), err = ov.querySelector(".pw-err"), box = ov.querySelector(".pw-box"), go = ov.querySelector(".go");
    setTimeout(() => inp.focus(), 60);
    const valida = v => destino === "admin" ? v === MAESTRA : coincide(v, cfg()[destino]);
    const entrar = () => { window.__ishopOK[destino] = true; ov.remove(); ok(); };
    const probar = async () => {
      const v = inp.value;
      if (valida(v)) { entrar(); return; }
      go.disabled = true;   // por si la contraseña es nueva y este teléfono aún no la bajó: se consulta una vez
      try { if (destino !== "admin" && typeof window.ishopLimGet === "function") { const d = await window.ishopLimGet("config"); if (d) { jset(CFG_KEY, Object.assign(jget(CFG_KEY, {}), d)); avisarCfg(); } } } catch (_) {}
      go.disabled = false;
      if (valida(v)) { entrar(); return; }
      err.hidden = false; inp.value = ""; box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    };
    go.addEventListener("click", probar);
    ov.querySelector(".no").addEventListener("click", () => ov.remove());
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); probar(); } });
    inp.addEventListener("input", () => { err.hidden = true; });
  }

  /* ------------------------------ Menú lateral ------------------------------ */
  window.ishopMenuLateral = function () {
    if (document.getElementById("mlOv")) return;
    const ov = document.createElement("div"); ov.id = "mlOv";
    ov.innerHTML = `<div class="ml-sc"></div><aside class="ml-p"><div class="ml-h">Menú</div>
      <button type="button" class="ml-i" data-a="col"><span class="ml-c a">${IC.colores}</span>Colores</button>
      <button type="button" class="ml-i" data-a="bod"><span class="ml-c c">${IC.bodega}</span>Bodega</button>
      <button type="button" class="ml-i" data-a="acc"><span class="ml-c d">${IC.aviso}</span>Accesorios</button>
      <div class="ml-sep"></div>
      <button type="button" class="ml-i" data-a="adm"><span class="ml-c b">${IC.admin}</span>Administración</button></aside>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
    const cerrar = cb => { ov.classList.remove("on"); setTimeout(() => { ov.remove(); if (cb) cb(); }, 220); };
    const q = a => ov.querySelector('[data-a="' + a + '"]');
    ov.querySelector(".ml-sc").addEventListener("click", () => cerrar());
    q("col").addEventListener("click", () => cerrar(() => navigate({ screen: "settings", title: "Colores" })));
    q("bod").addEventListener("click", () => cerrar(() => pedirClave(() => navigate({ screen: "bodega", title: "Bodega" }), "bodega")));
    q("acc").addEventListener("click", () => cerrar(() => pedirClave(() => navigate({ screen: "avisos", title: "Accesorios" }), "accesorios")));
    q("adm").addEventListener("click", () => cerrar(() => pedirClave(() => navigate({ screen: "admin", title: "Administración" }), "admin")));
  };

  /* ------------------------------ Administración ------------------------------ */
  window.buildAdmin = function () {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>Administración</h2><p>Accesos y ajustes para todo el equipo.</p></div>`;
    wrap.appendChild(dsRow({ icon: IC.users, jw: "blue", label: "Usuarios", sub: "Quién usa la app", onClick: () => { if (window.ishopAbrirUsuarios) window.ishopAbrirUsuarios(); } }));
    wrap.appendChild(dsRow({ icon: IC.bodega, jw: "amber", label: "Bodega", sub: "Contraseñas para entrar", onClick: () => navigate({ screen: "adminAcceso", target: "bodega", title: "Bodega" }) }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "rose", label: "Accesorios", sub: "Contraseñas para entrar", onClick: () => navigate({ screen: "adminAcceso", target: "accesorios", title: "Accesorios" }) }));
    wrap.appendChild(dsRow({ icon: IC.tema, jw: "green", label: "Temas", sub: "Activar o desactivar", onClick: () => navigate({ screen: "adminTemas", title: "Temas" }) }));
    wrap.appendChild(dsRow({ icon: IC.audio, jw: "violet", label: "Audio", sub: "Activar o desactivar", onClick: () => navigate({ screen: "adminAudio", title: "Audio" }) }));
    return wrap;
  };

  window.buildAdminAcceso = function (target) {
    const nom = target === "bodega" ? "Bodega" : "Accesorios";
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>${nom}</h2><p>Cualquiera de estas contraseñas deja entrar a ${nom} desde el menú. Pueden ser números o un nombre (ej. Maricarmen, Omar).</p></div><div class="pwl" id="pwl"></div>
      <div class="pwl-add"><input type="text" id="pwNew" placeholder="Nueva contraseña o nombre" autocomplete="off" autocapitalize="off"><button type="button" id="pwAdd">Agregar</button></div>
      <p class="ad-note">La contraseña maestra (la de Administración) siempre funciona. Los cambios llegan a todos los teléfonos.</p>`;
    const pinta = () => {
      const l = cfg()[target] || [], h = wrap.querySelector("#pwl"); h.innerHTML = l.length ? "" : `<p class="av-empty">Todavía no hay contraseñas guardadas.</p>`;
      l.forEach((p, i) => { const r = document.createElement("div"); r.className = "pwl-r"; r.innerHTML = `<span></span><button type="button" aria-label="Quitar">✕</button>`; r.querySelector("span").textContent = p; r.querySelector("button").addEventListener("click", () => { const a = (cfg()[target] || []).slice(); a.splice(i, 1); cfgSet({ [target]: a }); pinta(); }); h.appendChild(r); });
    };
    const agregar = () => {
      const i = wrap.querySelector("#pwNew"), v = i.value.trim(); if (!v) return;
      const a = (cfg()[target] || []).slice(); if (!a.some(p => norm(p) === norm(v))) a.push(v);
      i.value = ""; cfgSet({ [target]: a }); pinta();
    };
    wrap.querySelector("#pwAdd").addEventListener("click", agregar);
    wrap.querySelector("#pwNew").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); agregar(); } });
    pinta();
    return wrap;
  };

  function paginaSwitch(titulo, sub, clave, nota) {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>${titulo}</h2><p>Se aplica a todos los teléfonos.</p></div>
      <div class="tg"><span class="t"><b>${sub[0]}</b><small>${sub[1]}</small></span><label class="sw"><input type="checkbox"><i></i></label></div><p class="ad-note">${nota}</p>`;
    const c = wrap.querySelector("input"); c.checked = cfg()[clave] !== false;
    c.addEventListener("change", () => cfgSet({ [clave]: c.checked }));
    return wrap;
  }
  window.buildAdminTemas = () => paginaSwitch("Temas", ["Navideño", "Nieve y foquitos en pantalla"], "nav", "Solo se ve en diciembre de 2026; el 1 de enero se quita solo aunque esté activado.");
  window.buildAdminAudio = () => paginaSwitch("Audio", ["Sonido navideño", "Suena una vez al abrir la app"], "aud", "Si lo apagas, no suena en ningún teléfono.");

  /* ------------------------------ Registro liviano ------------------------------
     Firebase: avh_<persona> = lista de avisos {ts, txt, n (núm. de fotos), ok (1 limpió / 0 no limpió), tok}. SIN fotos.
     Las miniaturas (≈15 KB c/u) se guardan solo en el equipo que envía y se borran a los 45 días. */
  const histLocal = k => jget("ishop_avh_" + k, []);
  function histGuardarLocal(k, h) { jset("ishop_avh_" + k, h.slice(0, MAX_HIST)); }
  async function histLeer(k) {
    let h = histLocal(k);
    try {
      if (typeof window.ishopLimGet === "function") {
        const d = await window.ishopLimGet("avh_" + k);
        if (d && Array.isArray(d.h)) { const m = {}; h.forEach(e => { m[e.ts] = e; }); d.h.forEach(e => { m[e.ts] = Object.assign({}, m[e.ts] || {}, e); }); h = Object.values(m); }
      }
    } catch (_) {}
    h.sort((a, b) => b.ts - a.ts); h = h.slice(0, MAX_HIST); histGuardarLocal(k, h); return h;
  }
  function histSubir(k, h) { histGuardarLocal(k, h); if (typeof window.ishopLimSet === "function") conTiempo(window.ishopLimSet("avh_" + k, { h: h.slice(0, MAX_HIST) }), 9000).catch(() => {}); }

  const idbAbrir = () => new Promise((ok, no) => { try { const r = indexedDB.open("ishop_avisos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  async function fotosGuardar(k, ts, imgs) { try { const db = await idbAbrir(); db.transaction("f", "readwrite").objectStore("f").put({ id: k + "_" + ts, ts, imgs }); } catch (_) {} }
  async function fotosLeer(k, ts) { try { const db = await idbAbrir(); return await new Promise(ok => { const r = db.transaction("f").objectStore("f").get(k + "_" + ts); r.onsuccess = () => ok(r.result ? r.result.imgs : null); r.onerror = () => ok(null); }); } catch (_) { return null; } }
  async function fotosPurgar() { try { const db = await idbAbrir(), corte = Date.now() - 45 * 864e5, os = db.transaction("f", "readwrite").objectStore("f"); os.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.ts < corte) c.delete(); c.continue(); }; } catch (_) {} }
  window.addEventListener("load", () => setTimeout(fotosPurgar, 4000));

  /* ------------------------------ Accesorios: lista ------------------------------ */
  async function listarPersonas() {
    const mapa = {};
    const add = (n, pref) => { const k = claveDe(n); if (!k) return; if (!mapa[k] || pref) mapa[k] = { k, n: String(n).trim() }; };
    try { if (typeof limRol === "function") { const rol = await limRol(limMesActual()); if (rol) limPersonas(rol).forEach(p => add(p.nombre, true)); } } catch (_) {}
    try { if (typeof window.ishopLimGet === "function") { const r = await window.ishopLimGet("usuarios"), d = (r && r.d) || {}; Object.keys(d).forEach(i => { if (d[i] && d[i].n) add(d[i].n, false); }); } } catch (_) {}
    return Object.values(mapa).sort((a, b) => a.n.localeCompare(b.n, "es"));
  }
  const activa = (k, sel) => (k in sel) ? !!sel[k] : !EXCLUIDOS.includes(k);
  const estadoTxt = e => e.ok === 1 ? "Limpió" : e.ok === 0 ? "No limpió" : "Pendiente";
  const estadoCls = e => e.ok === 1 ? "g" : e.ok === 0 ? "r" : "n";

  window.buildAvisos = function () {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>Accesorios</h2><p>Elige a la persona para ver su registro o dejarle un aviso.</p></div>
      <div class="av-bar"><button type="button" id="avElegir">Elegir personas</button></div>
      <div id="avSel" class="av-sel" hidden></div><div id="avLista"><p class="av-empty">Cargando…</p></div>`;
    let gente = [];
    const pinta = () => {
      const sel = jget(SEL_KEY, {});
      wrap.querySelector("#avSel").innerHTML = gente.map(p => `<label><input type="checkbox" data-k="${esc(p.k)}" ${activa(p.k, sel) ? "checked" : ""}>${esc(p.n)}</label>`).join("") || `<p class="av-empty">Sin personas todavía.</p>`;
      const lista = gente.filter(p => activa(p.k, sel)), host = wrap.querySelector("#avLista");
      host.innerHTML = lista.length ? "" : `<p class="av-empty">No hay personas seleccionadas. Toca “Elegir personas”.</p>`;
      lista.forEach(p => {
        const e = histLocal(p.k)[0], b = document.createElement("button"); b.type = "button"; b.className = "av-row";
        b.innerHTML = `<span class="av-av">${esc(p.n.trim()[0].toUpperCase())}<u class="${e ? estadoCls(e) : ""}"></u></span><span class="t"><b>${esc(p.n)}</b><small>${e ? esc(fDia(e.ts)) + " · " + estadoTxt(e) : "Sin avisos enviados"}</small></span><i></i>`;
        b.addEventListener("click", () => navigate({ screen: "avisoNuevo", k: p.k, nombre: p.n, title: p.n }));
        host.appendChild(b);
      });
    };
    wrap.querySelector("#avElegir").addEventListener("click", () => { const b = wrap.querySelector("#avSel"); b.hidden = !b.hidden; });
    wrap.querySelector("#avSel").addEventListener("change", e => { const c = e.target.closest("input[data-k]"); if (!c) return; const sel = jget(SEL_KEY, {}); sel[c.dataset.k] = c.checked; jset(SEL_KEY, sel); pinta(); });
    listarPersonas().then(g => { gente = g; pinta(); });
    return wrap;
  };

  /* ------------------------------ Persona: registro + nuevo aviso ------------------------------ */
  function comprimir(file, max, q) {
    return new Promise(res => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", q)); };
      im.onerror = () => { URL.revokeObjectURL(url); res(null); };
      im.src = url;
    });
  }
  function miniatura(dataUrl, max, q) {
    return new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", q)); }; im.onerror = () => res(null); im.src = dataUrl; });
  }

  window.buildAvisoNuevo = function (k, nombre) {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>${esc(nombre)}</h2><p>Registro de avisos y limpieza.</p></div>
      <span class="av-f" style="margin-top:0">Registro</span><div id="avReg"><p class="av-empty">Cargando…</p></div>
      <span class="av-f">Nuevo aviso</span><textarea class="av-ta" maxlength="600" placeholder="Ej: Limpia bien tu mueble de esta área."></textarea>
      <span class="av-f">Fotos (máx. ${MAX_FOTOS})</span><div class="av-fotos" id="avFotos"></div>
      <input type="file" accept="image/*" multiple hidden id="avFile">
      <button type="button" class="av-send" id="avEnviar" disabled>Enviar aviso</button>`;
    const $ = q => wrap.querySelector(q), ta = $(".av-ta"), fotos = [];
    let hist = histLocal(k), activo = null;

    const pintaReg = () => {
      const reg = $("#avReg"); reg.innerHTML = hist.length ? "" : `<p class="av-empty">Todavía no hay avisos enviados.</p>`;
      hist.slice(0, 30).forEach(e => {
        const r = document.createElement("div"); r.className = "rg-row " + (e.ok === 1 ? "g" : e.ok === 0 ? "r" : "");
        const act = activo && activo.ts === e.ts;
        const extra = act ? ((+activo.visto || 0) >= activo.ts ? " · Enterado ✓ " + hora(activo.visto) : " · Aún sin ver") : "";
        r.innerHTML = `<div class="rg-top"><div class="rg-t"><b>${esc(fDia(e.ts))}</b><small>${esc(e.txt || "(solo fotos)")}</small></div><div class="rg-b"><button type="button" class="si ${e.ok === 1 ? "on" : ""}" aria-label="Limpió">✓</button><button type="button" class="no ${e.ok === 0 ? "on" : ""}" aria-label="No limpió">✗</button></div></div>
          <div class="rg-st ${estadoCls(e)}">${estadoTxt(e)}${e.tok && e.ok != null ? " · " + esc(fmtFecha(e.tok)) : ""}${esc(extra)}</div>${e.n ? `<button type="button" class="rg-ph">📷 ${e.n} foto${e.n === 1 ? "" : "s"} enviada${e.n === 1 ? "" : "s"}</button><div class="rg-th" hidden></div>` : ""}`;
        r.querySelector(".si").addEventListener("click", () => marcar(e, 1));
        r.querySelector(".no").addEventListener("click", () => marcar(e, 0));
        const ph = r.querySelector(".rg-ph");
        if (ph) ph.addEventListener("click", async () => {
          const th = r.querySelector(".rg-th"); if (!th.hidden) { th.hidden = true; return; }
          th.hidden = false; th.innerHTML = "";
          const imgs = await fotosLeer(k, e.ts);
          if (!imgs || !imgs.length) { th.innerHTML = `<small style="color:var(--text-secondary)">Las fotos de este aviso no están guardadas en este equipo.</small>`; return; }
          imgs.forEach(u => { const im = document.createElement("img"); im.alt = ""; im.src = u; im.addEventListener("click", () => verGrande(u)); th.appendChild(im); });
        });
        reg.appendChild(r);
      });
    };
    async function marcar(e, val) {
      e.ok = e.ok === val ? null : val; if (e.ok == null) delete e.ok;
      e.tok = Date.now();
      histSubir(k, hist); pintaReg();
      if (e.ok === 1 && activo && activo.ts === e.ts && typeof window.ishopLimSet === "function") {   // limpió → desaparece el aviso rojo de su pantalla
        try { await conTiempo(window.ishopLimSet(docId(k), { txt: "", fotos: [], ts: 0, visto: 0, res: "ok" }), 9000); activo = null; pintaReg(); } catch (_) { alert("Se marcó, pero no se pudo quitar el aviso de su pantalla (revisa tu conexión)."); }
      }
    }
    (async () => {
      hist = await histLeer(k); pintaReg();
      try { if (typeof window.ishopLimGet === "function") { const d = await window.ishopLimGet(docId(k)); activo = d && d.ts ? d : null; pintaReg(); } } catch (_) {}
    })();

    const pintaFotos = () => {
      const h = $("#avFotos"); h.innerHTML = "";
      fotos.forEach((f, i) => { const d = document.createElement("div"); d.className = "av-th"; d.innerHTML = `<img alt=""><button type="button" aria-label="Quitar">✕</button>`; d.querySelector("img").src = f; d.querySelector("button").addEventListener("click", () => { fotos.splice(i, 1); pintaFotos(); }); h.appendChild(d); });
      if (fotos.length < MAX_FOTOS) { const a = document.createElement("button"); a.type = "button"; a.className = "av-add"; a.innerHTML = IC.foto; a.addEventListener("click", () => $("#avFile").click()); h.appendChild(a); }
      $("#avEnviar").disabled = !(ta.value.trim() || fotos.length);
    };
    ta.addEventListener("input", () => { $("#avEnviar").disabled = !(ta.value.trim() || fotos.length); });
    $("#avFile").addEventListener("change", async e => {
      const fs = Array.from(e.target.files || []).slice(0, MAX_FOTOS - fotos.length); e.target.value = "";
      for (const f of fs) { const u = await comprimir(f, 800, 0.5); if (u) fotos.push(u); }
      pintaFotos();
    });
    pintaFotos();

    $("#avEnviar").addEventListener("click", async () => {
      if (typeof window.ishopLimSet !== "function") { alert("Todavía no hay conexión con Firebase. Intenta en unos segundos."); return; }
      const b = $("#avEnviar"); b.disabled = true; b.textContent = "Enviando…";
      const data = { txt: ta.value.trim(), fotos: fotos.slice(), ts: Date.now(), de: nombreApp() || "Administración", visto: 0 };
      let r; try { r = await conTiempo(window.ishopLimSet(docId(k), data), 9000); } catch (e) { alert("No se pudo enviar (" + ((e && (e.code || e.message)) || "error") + ")."); b.disabled = false; b.textContent = "Enviar aviso"; return; }
      hist.unshift({ ts: data.ts, txt: data.txt.slice(0, 200), n: data.fotos.length }); hist = hist.slice(0, MAX_HIST); histSubir(k, hist);
      if (data.fotos.length) Promise.all(data.fotos.map(u => miniatura(u, 360, 0.5))).then(m => fotosGuardar(k, data.ts, m.filter(Boolean)));
      activo = data; fotos.length = 0; ta.value = ""; pintaFotos(); pintaReg();
      b.textContent = "Enviar aviso";
      if (typeof window.ishopSyncToast === "function") window.ishopSyncToast(r !== "timeout", r === "timeout" ? "Sin conexión estable: el aviso se enviará solo al reconectar." : "✓ Aviso enviado a " + nombre);
    });
    return wrap;
  };

  /* ------------------------------ Lado de quien recibe ------------------------------ */
  let un = null, claveEsc = "", datos = null;
  const miClave = () => { const n = nombreApp(); return n ? claveDe(n) : ""; };
  const vistoLocal = k => { try { return +localStorage.getItem("ishop_aviso_v_" + k) || 0; } catch (_) { return 0; } };
  const pendiente = d => !!(d && d.ts && (d.txt || (d.fotos && d.fotos.length)));          // sigue hasta que se marque "Limpió"
  const enterado = d => !!d && ((+d.visto || 0) >= d.ts || vistoLocal(claveEsc) >= d.ts);

  function pintarBanner(solo) {
    (solo ? [solo] : Array.from(document.querySelectorAll(".av-host"))).forEach(h => {
      h.innerHTML = "";
      if (!pendiente(datos)) return;
      const n = (datos.fotos || []).length, ent = enterado(datos), b = document.createElement("button"); b.type = "button"; b.className = "av-ban";
      b.innerHTML = `<span class="av-ic">!</span><span class="av-tx"><b>${ent ? "Aviso pendiente" : "Tienes un aviso"}</b><em>${esc(datos.de || "")}${datos.de ? " · " : ""}${esc(fmtFecha(datos.ts))}${n ? " · 📷 " + n : ""}${ent ? " · Enterado ✓" : ""}</em><span class="av-pv"></span></span><i></i>`;
      b.querySelector(".av-pv").textContent = datos.txt || (n ? "Te enviaron " + (n === 1 ? "una foto" : n + " fotos") : "");
      b.addEventListener("click", abrirAviso);
      h.appendChild(b);
    });
  }

  function abrirAviso() {
    if (!pendiente(datos) || document.getElementById("avOv")) return;
    const d = datos, k = claveEsc, ent = enterado(d), ov = document.createElement("div"); ov.id = "avOv";
    ov.innerHTML = `<div class="top"><b>Aviso</b><button type="button" class="x">Cerrar</button></div><div class="body"><div class="msg"></div><div class="de"></div>${ent ? `<div class="nota">Este aviso se quita cuando se confirme que ya quedó limpio.</div>` : ""}<div class="gr"></div></div>${ent ? "" : `<div class="foot"><button type="button" class="ok">Enterado</button></div>`}`;
    ov.querySelector(".msg").textContent = d.txt || "";
    ov.querySelector(".de").textContent = (d.de ? "De " + d.de + " · " : "") + fmtFecha(d.ts);
    (d.fotos || []).forEach(f => { const im = document.createElement("img"); im.alt = ""; im.src = f; im.addEventListener("click", () => verGrande(f)); ov.querySelector(".gr").appendChild(im); });
    document.body.appendChild(ov);
    ov.querySelector(".x").addEventListener("click", () => ov.remove());
    const ok = ov.querySelector(".ok");
    if (ok) ok.addEventListener("click", () => {
      try { localStorage.setItem("ishop_aviso_v_" + k, String(d.ts)); } catch (_) {}
      try { if (typeof window.ishopLimSet === "function") window.ishopLimSet(docId(k), { visto: Date.now() }); } catch (_) {}
      ov.remove(); pintarBanner();   // el aviso NO se quita: sigue en rojo hasta que lo marquen como "Limpió"
    });
  }

  function iniciar() {
    const k = miClave();
    if (!k) { if (un) { un(); un = null; } claveEsc = ""; datos = null; pintarBanner(); return; }
    if (k === claveEsc && un) return;
    if (un) { un(); un = null; }
    claveEsc = k;
    const c = jget("ishop_aviso_cache", null); datos = c && c.k === k ? c.d : null;
    pintarBanner();
    if (typeof window.ishopLimEscuchar === "function") {
      try { un = window.ishopLimEscuchar(docId(k), d => { datos = d; jset("ishop_aviso_cache", { k, d }); pintarBanner(); }); } catch (_) {}
    }
  }
  window.addEventListener("ishop-lim-listo", iniciar);
  window.addEventListener("load", () => setTimeout(iniciar, 800));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) iniciar(); });

  /* ------------------------------ Inicio: aviso rojo + mueble de limpieza ------------------------------ */
  async function pintarMueble(host) {
    try {
      const nom = nombreApp(); if (!nom || typeof limRol !== "function") return;
      const mes = limMesActual(), rol = await limRol(mes); if (!rol || !host.isConnected) return;
      const k = claveDe(nom), p = limPersonas(rol).find(x => claveDe(x.nombre) === k); if (!p) return;
      const mesNombre = limTitulo(mes).split(" ")[0];
      host.innerHTML = `<div class="mu-card"><i style="background:${LIM_COL[p.mesa] || "#888"}">${esc(LIM_NOM[p.mesa] || p.mesa)}</i><span><small>Tu mueble de limpieza · ${esc(mesNombre)}</small><b>Mesa ${esc(LIM_NOM[p.mesa] || p.mesa)}${p.fija ? " · fija" : ""}</b></span></div>`;
    } catch (_) {}
  }
  window.ishopHomeTop = function () {
    const w = document.createElement("div"); w.className = "hm-top";
    const av = document.createElement("div"); av.className = "av-host";
    const mu = document.createElement("div"); mu.className = "mu-host";
    w.append(av, mu);
    iniciar(); pintarBanner(av); pintarMueble(mu);
    return w;
  };

  /* ------------------------------ Título del inicio = nombre de la persona (se acomoda solo si es largo) ------------------------------ */
  window.ishopFitTitle = function (fallback) {
    const t = document.getElementById("screenTitle"); if (!t) return;
    if (!document.documentElement.classList.contains("home-mode")) { t.style.fontSize = ""; t.style.maxWidth = ""; return; }
    const nom = nombreApp(), rb = document.getElementById("recordBtn");
    const lim = rb && !rb.hidden ? Math.max(120, rb.getBoundingClientRect().left - 8) : Math.max(120, window.innerWidth - 120);
    t.style.maxWidth = lim + "px";
    if (!nom) { t.textContent = fallback || "iShop Tools"; t.style.fontSize = ""; return; }
    const pal = nom.split(/\s+/);
    for (let n = pal.length; n >= 1; n--) {
      t.textContent = pal.slice(0, n).join(" ");
      let fs = 30; t.style.fontSize = fs + "px";
      while (t.scrollWidth > t.clientWidth + 1 && fs > 18) { fs--; t.style.fontSize = fs + "px"; }
      if (t.scrollWidth <= t.clientWidth + 1) return;
    }
  };
  window.addEventListener("resize", () => { if (typeof window.ishopFitTitle === "function") window.ishopFitTitle(); });
})();
