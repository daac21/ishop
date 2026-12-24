/* =====================================================================
   MENÚ LATERAL · ADMINISTRACIÓN · ACCESORIOS (AVISOS) · CONFIGURACIÓN · INICIO
   - Menú lateral (engrane): Colores · Bodega · Accesorios · Administración.
       Administración pide la contraseña maestra; Bodega y Accesorios piden una de las contraseñas que se guardan en Administración.
   - Administración: Usuarios · Bodega · Accesorios · Gerencia (contraseñas) · Temas · Audio.
   - Gerencia (menú lateral, con contraseña): promociones de horas (activar/desactivar, agregar equipos, marcar ventas). Inicio muestra el aviso "Promociones de horas".
   - Configuración compartida (1 documento "limpieza/config"): contraseñas, tema navideño, audio.
   - Accesorios: avisos con texto + fotos de baja calidad. El aviso sigue saliendo en rojo hasta marcar "Limpió".
       Registro por persona (día, hora, fotos enviadas, limpió / no limpió) liviano: sin fotos en Firebase para el historial.
   ===================================================================== */
(function () {
  "use strict";
  const MAESTRA = "210695";
  const MAX_FOTOS = 3, MAX_HIST = 60;
  const EXCLUIDOS = ["angel", "paulina", "pau", "r", "paulinasoto", "omar", "sajib", "sahib", "dimas"];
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
    ger: sv(`<path d="M3.5 12.5V5.5a2 2 0 0 1 2-2h7l8 8-9 9z"/><circle cx="8" cy="8" r="1.3"/>`),
    audio: sv(`<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>`)
  };

  /* Identifica a una persona igual en todos los teléfonos (Daniel = Dani, Carlos C = Kolaz, Montse = Montserrat…) */
  function claveDe(n) {
    const t = norm(n).split(" ").filter(Boolean);
    if (!t.length) return "";
    if (t[0] === "carlos" && t[1] && t[1][0] === "c") return "kolaz";
    if ((t[0] === "r" && t[1] === "pau") || (t[0] === "paulina" && t[1] === "soto")) return "paulinasoto";   // Paulina Soto (accesorios/cajera) = R. Pau: persona distinta de Paulina (Pau, vendedora)
    if (t.length === 1 && t[0] === "pau") return "paulina";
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
  .ml-c.a{ background:linear-gradient(135deg,#d6336c,#7048e8); } .ml-c.b{ background:linear-gradient(135deg,#3a4256,#1c2130); } .ml-c.c{ background:linear-gradient(135deg,#c47f35,#7d4a1c); } .ml-c.d{ background:linear-gradient(135deg,#c14577,#7e2a4f); } .ml-c.e{ background:linear-gradient(135deg,#ff9f0a,#c2410c); }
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
  .rg-del{ margin-top:8px; padding:7px 12px; border:0; border-radius:10px; background:rgba(229,57,46,.12); color:#e5392e; font:inherit; font-size:13px; font-weight:700; }
  .rp-r{ display:flex; align-items:center; gap:9px; padding:9px 0; border-top:1px solid var(--border,#e5e5ea); } .rp-r:first-child{ border-top:0; } .rp-r input{ width:22px; height:22px; flex:none; }
  .rp-r .t{ flex:1; min-width:0; } .rp-r b{ font-size:15px; } .rp-r small{ display:block; margin-top:1px; color:var(--text-secondary); font-size:12.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .rp-r .e{ flex:none; font-size:12px; font-weight:800; padding:3px 8px; border-radius:8px; }
  .rp-r .e.g{ background:#d9f5e0; color:#1f8a3b; } .rp-r .e.r{ background:#fde1de; color:#d4372c; } .rp-r .e.n{ background:rgba(120,120,128,.16); color:var(--text-secondary); }
  .rp-pv{ display:block; width:100%; border-radius:14px; border:1px solid var(--border,#e5e5ea); margin-bottom:10px; }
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
  .mu-go{ cursor:pointer; } .mu-pl{ margin-left:auto; flex:none; font-style:normal; font-size:12px; font-weight:700; color:#0071e3; }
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
  const cfg = () => Object.assign({ nav: true, aud: true, bodega: [], accesorios: [], gerencia: [] }, jget(CFG_KEY, {}));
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
  /* Face ID (solo el teléfono de Dani): llave del equipo (WebAuthn) que se activa tras entrar una vez con la contraseña maestra */
  const fidElegible = () => { try { return claveDe(nombreApp()) === "dani" && !!window.PublicKeyCredential && !!navigator.credentials && window.isSecureContext !== false; } catch (_) { return false; } };
  const fidId = () => { try { return localStorage.getItem("ishop_fid") || ""; } catch (_) { return ""; } };
  const fidB64 = b => btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(b))));
  const fidDe64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  async function fidUsar() {
    try { const id = fidId(); if (!id) return false; const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: "public-key", id: fidDe64(id), transports: ["internal"] }], userVerification: "required", timeout: 60000 } }); return !!r; } catch (_) { return false; }
  }
  async function fidCrear() {
    try { const c = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "iShop Tools" }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "dani", displayName: "Dani" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" }, attestation: "none", timeout: 60000 } }); if (c && c.rawId) { localStorage.setItem("ishop_fid", fidB64(c.rawId)); return true; } } catch (_) {}
    return false;
  }
  async function pedirClave(ok, destino) {
    if (!window.__ishopOK) window.__ishopOK = {};
    if (window.__ishopOK[destino]) { ok(); return; }
    const titulo = destino === "admin" ? "Administración" : destino === "bodega" ? "Bodega" : destino === "gerencia" ? "Gerencia" : "Accesorios";
    const ov = document.createElement("div"); ov.id = "pwOv";
    ov.innerHTML = `<div class="pw-box"><b>${titulo}</b><p>Escribe la contraseña para entrar.</p>
      <input class="pw-in" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" ${destino === "admin" ? 'inputmode="numeric" maxlength="12"' : ""} aria-label="Contraseña">
      <div class="pw-err" hidden>Contraseña incorrecta</div>
      ${fidElegible() && fidId() ? `<button type="button" class="fid" style="width:100%;margin-top:10px;padding:12px;border:0;border-radius:14px;background:var(--accent,#0071e3);color:#fff;font:inherit;font-size:16px;font-weight:700">Usar Face ID</button>` : ""}
      <div class="pw-btns"><button type="button" class="no">Cancelar</button><button type="button" class="go">Entrar</button></div></div>`;
    document.body.appendChild(ov);
    const inp = ov.querySelector("input"), err = ov.querySelector(".pw-err"), box = ov.querySelector(".pw-box"), go = ov.querySelector(".go");
    setTimeout(() => inp.focus(), 60);
    const valida = v => destino === "admin" ? v === MAESTRA : coincide(v, cfg()[destino]);
    const entrar = () => { window.__ishopOK[destino] = true; ov.remove(); ok(); };
    const fidBtn = ov.querySelector(".fid"), fidIr = async () => { if (await fidUsar()) entrar(); };
    if (fidBtn) { fidBtn.addEventListener("click", fidIr); setTimeout(fidIr, 250); }
    const ofrecerFid = () => {   // tras entrar a Administración con la contraseña maestra: ofrece activar Face ID en este teléfono
      let no = ""; try { no = localStorage.getItem("ishop_fid_no") || ""; } catch (_) {}
      if (destino !== "admin" || !fidElegible() || fidId() || no) return false;
      box.innerHTML = `<b>Face ID</b><p>¿Activar Face ID en este teléfono para entrar sin escribir la contraseña?</p><div class="pw-btns"><button type="button" class="no">Ahora no</button><button type="button" class="go">Activar</button></div>`;
      box.querySelector(".no").addEventListener("click", () => { try { localStorage.setItem("ishop_fid_no", "1"); } catch (_) {} entrar(); });
      box.querySelector(".go").addEventListener("click", async () => { await fidCrear(); entrar(); });
      return true;
    };
    const probar = async () => {
      const v = inp.value;
      if (valida(v)) { if (!ofrecerFid()) entrar(); return; }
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
      <button type="button" class="ml-i" data-a="ger"><span class="ml-c e">${IC.ger}</span>Gerencia</button>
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
    q("ger").addEventListener("click", () => cerrar(() => pedirClave(() => abrirGerencia(), "gerencia")));
    q("adm").addEventListener("click", () => cerrar(() => pedirClave(() => navigate({ screen: "admin", title: "Administración" }), "admin")));
  };

  /* ------------------------------ Administración ------------------------------ */
  window.buildAdmin = function () {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>Administración</h2><p>Accesos y ajustes para todo el equipo.</p></div>`;
    wrap.appendChild(dsRow({ icon: IC.users, jw: "blue", label: "Usuarios", sub: "Quién usa la app", onClick: abrirUsuarios2 }));
    wrap.appendChild(dsRow({ icon: IC.admin, jw: "green", label: "Contratos", sub: cfg().contratosOk === true ? "Desbloqueados: captura de datos y PDF" : "Bloqueados: solo fotos", onClick: abrirContratos }));
    wrap.appendChild(dsRow({ icon: IC.users, jw: "violet", label: "Cotización", sub: cotGerentes().length ? cotGerentes().length + (cotGerentes().length === 1 ? " persona autoriza" : " personas autorizan") : "Quién autoriza las cotizaciones", onClick: abrirCotizacion }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "rose", label: "Aviso del día", sub: "Letrero general arriba del inicio · prender y apagar", onClick: abrirAvisoG }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "amber", label: "Avisos", sub: "Mensajes para el equipo (solo lectura)", onClick: abrirAvisosAdmin }));
    wrap.appendChild(dsRow({ icon: IC.bodega, jw: "amber", label: "Bodega", sub: "Contraseñas para entrar", onClick: () => navigate({ screen: "adminAcceso", target: "bodega", title: "Bodega" }) }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "rose", label: "Accesorios", sub: "Contraseñas y usuarios", onClick: () => navigate({ screen: "adminAcceso", target: "accesorios", title: "Accesorios" }) }));
    wrap.appendChild(dsRow({ icon: IC.ger, jw: "amber", label: "Gerencia", sub: "Contraseñas para entrar", onClick: () => navigate({ screen: "adminAcceso", target: "gerencia", title: "Gerencia" }) }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "violet", label: "Bloqueo limpieza", sub: "Quién firma, quién entra directo", onClick: abrirBloqueo }));
    wrap.appendChild(dsRow({ icon: IC.admin, jw: "blue", label: "Control", sub: "Tickets y borrado programado", onClick: abrirControl }));
    wrap.appendChild(dsRow({ icon: IC.tema, jw: "green", label: "Temas", sub: "Activar o desactivar", onClick: () => navigate({ screen: "adminTemas", title: "Temas" }) }));
    wrap.appendChild(dsRow({ icon: IC.admin, jw: "green", label: "Puntos", sub: "Lo que lleva cada vendedor en la semana", onClick: abrirPuntos }));
    wrap.appendChild(dsRow({ icon: IC.aviso, jw: "amber", label: "Letrero luminoso", sub: "Texto corriendo en el menú principal", onClick: abrirLetrero }));
    wrap.appendChild(dsRow({ icon: IC.audio, jw: "violet", label: "Audio", sub: "Activar o desactivar", onClick: () => navigate({ screen: "adminAudio", title: "Audio" }) }));
    return wrap;
  };

  window.buildAdminAcceso = function (target) {
    if (target === "accesorios") {   // Administración → Accesorios: Contraseñas | Usuarios
      const hub = document.createElement("div"); hub.className = "ad-page";
      hub.innerHTML = `<div class="ad-hero"><h2>Accesorios</h2><p>Contraseñas de entrada y usuarios.</p></div>`;
      hub.appendChild(dsRow({ icon: IC.admin, jw: "amber", label: "Contraseñas", sub: "Quién puede entrar a Accesorios", onClick: () => navigate({ screen: "adminAcceso", target: "accesorios-pw", title: "Contraseñas" }) }));
      hub.appendChild(dsRow({ icon: IC.users, jw: "blue", label: "Usuarios", sub: "Vendedores, gerencia, bodega, cajeros", onClick: abrirUsuarios2 }));
      return hub;
    }
    const kT = target === "accesorios-pw" ? "accesorios" : target;
    const nom = target === "bodega" ? "Bodega" : target === "gerencia" ? "Gerencia" : "Accesorios";
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>${nom}</h2><p>Cualquiera de estas contraseñas deja entrar a ${nom} desde el menú. Pueden ser números o un nombre (ej. Maricarmen, Omar).</p></div><div class="pwl" id="pwl"></div>
      <div class="pwl-add"><input type="text" id="pwNew" placeholder="Nueva contraseña o nombre" autocomplete="off" autocapitalize="off"><button type="button" id="pwAdd">Agregar</button></div>
      <p class="ad-note">La contraseña maestra (la de Administración) siempre funciona. Los cambios llegan a todos los teléfonos.</p>`;
    const pinta = () => {
      const l = cfg()[kT] || [], h = wrap.querySelector("#pwl"); h.innerHTML = l.length ? "" : `<p class="av-empty">Todavía no hay contraseñas guardadas.</p>`;
      l.forEach((p, i) => { const r = document.createElement("div"); r.className = "pwl-r"; r.innerHTML = `<span></span><button type="button" aria-label="Quitar">✕</button>`; r.querySelector("span").textContent = p; r.querySelector("button").addEventListener("click", () => { const a = (cfg()[kT] || []).slice(); a.splice(i, 1); cfgSet({ [kT]: a }); pinta(); }); h.appendChild(r); });
    };
    const agregar = () => {
      const i = wrap.querySelector("#pwNew"), v = i.value.trim(); if (!v) return;
      const a = (cfg()[kT] || []).slice(); if (!a.some(p => norm(p) === norm(v))) a.push(v);
      i.value = ""; cfgSet({ [kT]: a }); pinta();
    };
    wrap.querySelector("#pwAdd").addEventListener("click", agregar);
    wrap.querySelector("#pwNew").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); agregar(); } });
    pinta();
    if (target === "gerencia") {   // asesores que aparecen en Promociones de horas → Marcar venta
      const bx = document.createElement("div");
      bx.innerHTML = `<label class="av-f">Asesores que salen al marcar una venta</label><div class="av-sel" id="gAs"><p class="av-empty" style="padding:8px">Cargando nombres…</p></div>
        <div class="av-bar"><button type="button" id="gTodos">Marcar todos</button><button type="button" id="gNinguno">Quitar todos</button></div>
        <p class="ad-note">Solo los marcados aparecen en “Marcar venta” de Promociones de horas. Los cambios llegan a todos los teléfonos.</p>`;
      wrap.appendChild(bx);
      const cont = bx.querySelector("#gAs"); let lista = [];
      const guarda = () => { const k = Array.from(cont.querySelectorAll("input:checked")).map(i => i.dataset.k); cfgSet({ promoAses: JSON.stringify(k) }); };
      asesoresTodos().then(l => {
        lista = l; const sel = asesoresSel(); cont.innerHTML = l.length ? "" : `<p class="av-empty" style="padding:8px">Aún no hay nombres registrados.</p>`;
        l.forEach(a => { const lb = document.createElement("label"), i = document.createElement("input"); i.type = "checkbox"; i.dataset.k = a.k; i.checked = sel ? sel.includes(a.k) : !EXCLUIDOS.includes(a.k); i.addEventListener("change", guarda); const sp = document.createElement("span"); sp.textContent = a.n; lb.append(i, sp); cont.appendChild(lb); });
      });
      const todos = v => { cont.querySelectorAll("input").forEach(i => { i.checked = v; }); guarda(); };
      bx.querySelector("#gTodos").addEventListener("click", () => todos(true));
      bx.querySelector("#gNinguno").addEventListener("click", () => todos(false));
    }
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
  window.buildAdminTemas = () => {
    const wrap = document.createElement("div"); wrap.className = "ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>Temas</h2><p>Se aplica a todos los teléfonos. Cada uno es independiente.</p></div>`;
    [["Nochebuena y Navidad 🎄", "Santa te revisa la lista (24 y 25)", "xmas"], ["Posada navideña 🪅", "Colores, íconos de comida y cinta con piñata", "nav"], ["Foquitos", "Guirnalda de luces arriba", "luces"], ["Nieve", "Puntitos dorados cayendo", "nieve"]].forEach(([t, s, k]) => {
      const r = document.createElement("div"); r.className = "tg"; r.style.marginBottom = "10px";
      r.innerHTML = `<span class="t"><b>${t}</b><small>${s}</small></span><label class="sw"><input type="checkbox"><i></i></label>`;
      const c = r.querySelector("input"); c.checked = cfg()[k] !== false; c.addEventListener("change", () => cfgSet({ [k]: c.checked })); wrap.appendChild(r);
    });
    const n = document.createElement("p"); n.className = "ad-note"; n.textContent = "Solo se ven en diciembre de 2026 y se quitan solos el 1 de enero. Si te sale piñata sin dulces, no es culpa de la app."; wrap.appendChild(n);
    return wrap;
  };

  /* --- Administración → Puntos: lo que anota cada vendedor en Récord (por día) y, aparte, la hoja de gerencia. --- */
  function abrirPuntos() {
    const { body } = capa("Puntos", () => {});
    const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], hoy = new Date().getDay(), abierto = new Set();
    const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const f = n => (Math.round(n * 10) / 10).toString();
    const wkKey = off => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - t.getDay() + off * 7); return { k: t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()), t }; };
    let tab = "anot", off = 0, datos = null, gdatos = null;
    const CSS = `<style>
        .pu-seg{display:flex;gap:6px;margin-bottom:10px}.pu-seg button{flex:1;border:0;border-radius:12px;padding:9px;font:inherit;font-weight:600;background:rgba(120,120,128,.16);color:inherit}.pu-seg .on{background:var(--accent,#0a84ff);color:#fff}
        .pu-wk{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.pu-wk button{border:0;background:rgba(120,120,128,.16);color:inherit;border-radius:12px;width:40px;height:34px;font-size:18px}.pu-wk span{font-weight:650}
        .pu-top{display:flex;gap:8px;margin-bottom:10px}.pu-top div{flex:1;border-radius:16px;padding:10px 12px;background:var(--surface,#fff);border:1px solid var(--border,#e5e5ea)}
        .pu-top b{display:block;font-size:22px}.pu-top small{color:var(--text-secondary);font-size:12px}
        .pu-c{border-radius:16px;padding:11px 12px;margin-bottom:8px;background:var(--surface,#fff);border:1px solid var(--border,#e5e5ea)}
        .pu-h{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:0;font:inherit;color:inherit;text-align:left}
        .pu-h .n{flex:1;min-width:0;font-weight:650}.pu-h .n small{display:block;font-weight:400;font-size:11px;color:var(--text-secondary)}.pu-h strong{font-size:20px}
        .pu-bar{height:6px;border-radius:3px;background:rgba(120,120,128,.18);margin:8px 0 6px;overflow:hidden}.pu-bar b{display:block;height:100%;border-radius:3px;background:#34c759}
        .pu-d{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:11px}.pu-d span{border-radius:8px;padding:4px 0;background:rgba(120,120,128,.12)}
        .pu-d span b{display:block;font-size:13px}.pu-d .hoy{outline:2px solid #c9a24a}.pu-d .z{opacity:.45}
        .pu-f{margin-top:8px;font-size:12px;border-top:1px solid var(--border,#e5e5ea);padding-top:6px}.pu-f div{display:flex;justify-content:space-between;gap:8px;padding:2px 0}.pu-f em{font-style:normal;color:var(--text-secondary)}
      </style>`;
    const barra = () => `${CSS}<div class="pu-seg"><button type="button" data-t="anot" class="${tab === "anot" ? "on" : ""}">Lo que anotan</button><button type="button" data-t="ger" class="${tab === "ger" ? "on" : ""}">Hoja de gerencia</button></div>`;
    const enlaza = () => {
      body.querySelectorAll(".pu-seg button").forEach(b => b.addEventListener("click", () => { tab = b.dataset.t; abierto.clear(); carga(false); }));
      body.querySelectorAll(".pu-h").forEach(b => b.addEventListener("click", () => { const n = b.dataset.n; abierto.has(n) ? abierto.delete(n) : abierto.add(n); pinta(); }));
      const re = body.querySelector("#puRe"); if (re) re.addEventListener("click", () => carga(true));
      body.querySelectorAll(".pu-wk button").forEach(b => b.addEventListener("click", () => { off = Math.min(0, off + (+b.dataset.w)); abierto.clear(); carga(false); }));
    };
    function tarjeta(n, sub, total, max, dia, filas, esHoyCol) {
      return `<div class="pu-c"><button type="button" class="pu-h" data-n="${E(n)}"><span class="n">${E(n)}${sub ? "<small>" + E(sub) + "</small>" : ""}</span><strong>${f(total)}</strong></button>
        <div class="pu-bar"><b style="width:${Math.max(2, total / max * 100)}%"></b></div>
        <div class="pu-d">${dia.map((v, d) => `<span class="${esHoyCol && d === hoy ? "hoy" : ""} ${v ? "" : "z"}">${DIAS[d]}<b>${f(v)}</b></span>`).join("")}</div>
        ${abierto.has(n) ? `<div class="pu-f">${filas.join("") || "<em>Sin ventas todavía</em>"}</div>` : ""}</div>`;
    }
    function pintaAnot() {
      const w = wkKey(off), it = window.ishopRecordItems || {};
      const ps = Object.values(datos || {}).filter(x => x && Array.isArray(x.dia)).map(x => ({ n: x.n || "?", dia: x.dia.map(Number), ts: x.ts || 0, it: (() => { try { return JSON.parse(x.it || "{}"); } catch (_) { return {}; } })() }));
      ps.forEach(p => { p.total = p.dia.reduce((s, v) => s + v, 0); });
      ps.sort((a, b) => b.total - a.total);
      const max = Math.max(1, ...ps.map(p => p.total)), tot = ps.reduce((s, p) => s + p.total, 0), dh = ps.reduce((s, p) => s + (p.dia[hoy] || 0), 0);
      const fin = new Date(w.t); fin.setDate(fin.getDate() + 6);
      body.innerHTML = barra() + `<div class="pu-wk"><button type="button" data-w="-1">‹</button><span>${w.t.getDate()}/${w.t.getMonth() + 1} – ${fin.getDate()}/${fin.getMonth() + 1}${off === 0 ? " · esta semana" : ""}</span><button type="button" data-w="1" style="visibility:${off < 0 ? "visible" : "hidden"}">›</button></div>
        <div class="pu-top"><div><small>Puntos del equipo</small><b>${f(tot)}</b><small>${ps.length} vendedor${ps.length === 1 ? "" : "es"}</small></div><div><small>${off === 0 ? "Hoy (" + DIAS[hoy] + ")" : "Semana"}</small><b>${off === 0 ? f(dh) : f(tot)}</b><small>puntos</small></div></div>
        ${ps.map(p => { const hace = p.ts ? Math.max(0, Math.round((Date.now() - p.ts) / 60000)) : null;
          const filas = Object.keys(p.it).map(id => { const c = (p.it[id] || []).reduce((s, v) => s + v, 0); const x = it[id] || { n: id, p: 0 }; return c ? `<div><span>${E(x.n)} <em>×${c}</em></span><b>${f(c * x.p)}</b></div>` : ""; });
          return tarjeta(p.n, hace == null ? "" : "actualizó hace " + (hace < 60 ? hace + " min" : Math.round(hace / 60) + " h"), p.total, max, p.dia, filas, off === 0); }).join("") || `<p class="av-empty">Nadie ha anotado puntos esta semana (o todavía no se han sincronizado).</p>`}
        <div class="pr-bt"><button type="button" class="go" id="puRe" style="background:rgba(120,120,128,.16);color:inherit">Actualizar</button></div>
        <p class="ad-note">Cada teléfono manda sus totales ~20 segundos después de anotar. Lo anotado en cada teléfono no se borra. Una lectura por pantalla.</p>`;
      enlaza();
    }
    function pintaGer() {
      if (!gdatos) { body.innerHTML = barra() + `<p class="av-empty">No se pudo leer la hoja de gerencia.</p><div class="pr-bt"><button type="button" class="go" id="puRe">Reintentar</button></div>`; enlaza(); return; }
      const ps = gdatos.personas.slice().sort((a, b) => b.total - a.total), max = Math.max(1, ...ps.map(p => p.total)), tot = ps.reduce((s, p) => s + p.total, 0), dia = [0, 0, 0, 0, 0, 0, 0];
      ps.forEach(p => p.dia.forEach((v, i) => { dia[i] += v; }));
      const hace = gdatos.ts ? Math.max(0, Math.round((Date.now() - gdatos.ts) / 60000)) : 0;
      body.innerHTML = barra() + `<div class="pu-top"><div><small>${E(gdatos.semana || "Semana")}</small><b>${f(tot)}</b><small>puntos del equipo</small></div><div><small>Hoy (${DIAS[hoy]})</small><b>${f(dia[hoy])}</b><small>puntos hoy</small></div></div>
        <p class="ad-note" style="margin:0 2px 10px">${gdatos.sinConexion ? "Sin conexión: datos de hace " + hace + " min." : "Hoja de gerencia · actualizada hace " + hace + " min."} Gerencia sube el día anterior.</p>
        ${ps.map(p => tarjeta(p.nombre, p.fuera ? "Fuera del ranking" : "", p.total, max, p.dia, p.filas.filter(x => x.suma > 0).map(x => `<div><span>${E(x.c)} <em>×${f(x.suma)}</em></span><b>${f(x.pts)}</b></div>`), true)).join("")}
        <div class="pr-bt"><button type="button" class="go" id="puRe" style="background:rgba(120,120,128,.16);color:inherit">Actualizar ahora</button></div>`;
      enlaza();
    }
    const pinta = () => tab === "anot" ? pintaAnot() : pintaGer();
    async function carga(forzar) {
      body.innerHTML = barra() + `<p class="av-empty">Cargando…</p>`; enlaza();
      try {
        if (tab === "anot") datos = typeof window.ishopLimGet === "function" ? await conTiempo(window.ishopLimGet("puntos_" + wkKey(off).k), 9000) : null;
        else gdatos = typeof window.ishopRecordTodos === "function" ? await window.ishopRecordTodos(forzar) : null;
      } catch (_) { datos = null; gdatos = null; }
      if (datos === "timeout") datos = null;
      pinta();
    }
    carga(false);
  }

  /* --- Administración → Letrero luminoso: prender/apagar, cambiar el texto y la velocidad --- */
  function abrirLetrero() {
    const { body } = capa("Letrero luminoso", () => {});
    const c = cfg(), vel = c.letreroVel || "normal";
    body.innerHTML = `<div class="tg"><span class="t"><b>Letrero luminoso</b><small>Texto corriendo arriba del menú principal</small></span><label class="sw"><input type="checkbox" id="ldOn"><i></i></label></div>
      <label class="av-f">Texto</label><input class="pr-in" id="ldTxt" maxlength="80" placeholder="¿PARA CUÁNDO EL AGUINALDO?" style="width:100%;box-sizing:border-box">
      <label class="av-f">Velocidad</label><div class="av-bar" id="ldVel"><button type="button" data-v="lento">Lento</button><button type="button" data-v="normal">Normal</button><button type="button" data-v="rapido">Rápido</button></div>
      <div class="pr-bt" style="margin-top:14px"><button type="button" class="go" id="ldSave">Guardar texto</button></div>
      <p class="ad-note">Se aplica a todos los teléfonos al momento. Se ve en mayúsculas; si dejas el texto vacío vuelve al de siempre.</p>`;
    const on = body.querySelector("#ldOn"), tx = body.querySelector("#ldTxt");
    on.checked = c.letrero !== false; tx.value = c.letreroTxt || "¿PARA CUÁNDO EL AGUINALDO?";
    on.addEventListener("change", () => cfgSet({ letrero: on.checked }));
    const marca = v => body.querySelectorAll("#ldVel button").forEach(b => { const s = b.dataset.v === v; b.style.fontWeight = s ? "800" : "500"; b.style.outline = s ? "2px solid var(--accent,#0a84ff)" : "none"; });
    marca(vel);
    body.querySelectorAll("#ldVel button").forEach(b => b.addEventListener("click", () => { marca(b.dataset.v); cfgSet({ letreroVel: b.dataset.v }); }));
    body.querySelector("#ldSave").addEventListener("click", () => { const v = tx.value.trim(); cfgSet({ letreroTxt: v }); if (!v) tx.value = "¿PARA CUÁNDO EL AGUINALDO?"; });
  }

  window.buildAdminAudio = () => paginaSwitch("Audio", ["Sonido navideño", "Suena una vez al abrir la app"], "aud", "Si lo apagas, no suena en ningún teléfono.");

  /* ------------------------------ Registro liviano ------------------------------
     Firebase: avh_<persona> = lista de avisos {ts, txt, n (núm. de fotos), ok (1 limpió / 0 no limpió), tok}. SIN fotos.
     Las miniaturas (≈15 KB c/u) se guardan solo en el equipo que envía y se borran a los 45 días. */
  const esDani = () => claveDe(nombreApp()) === "dani";
  const histLocal = k => jget("ishop_avh_" + k, []).filter(e => esDani() || !e.p);
  const tombLocal = k => jget("ishop_avx_" + k, []);
  function histGuardarLocal(k, h) { jset("ishop_avh_" + k, h.slice(0, MAX_HIST)); }
  /* Lo que mandan Maricarmen, Paulina y los demás vive en avh_<persona> (se ve en el apartado de Dani).
     Lo que manda Dani vive aparte en avd_<persona> y solo lo lee Dani: no llega a los demás.
     Lo que Dani borra queda anotado en x (lista de fechas borradas) para que no regrese desde otro teléfono. */
  async function histLeer(k) {
    let h = histLocal(k), x = tombLocal(k);
    const mezcla = (arr, priv) => { const m = {}; h.forEach(e => { m[e.ts] = e; }); arr.forEach(e => { m[e.ts] = Object.assign({}, m[e.ts] || {}, e, priv ? { p: 1 } : {}); }); h = Object.values(m); };
    try {
      if (typeof window.ishopLimGet === "function") {
        const d = await window.ishopLimGet("avh_" + k);
        if (d) { if (Array.isArray(d.x)) x = Array.from(new Set(x.concat(d.x))); if (Array.isArray(d.h)) mezcla(d.h.filter(e => !e.p), false); }
        if (esDani()) { const q = await window.ishopLimGet("avd_" + k); if (q && Array.isArray(q.h)) mezcla(q.h, true); }
      }
    } catch (_) {}
    jset("ishop_avx_" + k, x.slice(-300));
    h = h.filter(e => !x.includes(e.ts) && (esDani() || !e.p));
    h.sort((a, b) => b.ts - a.ts); h = h.slice(0, MAX_HIST); histGuardarLocal(k, h); return h;
  }
  function histSubir(k, h) {
    histGuardarLocal(k, h);
    if (typeof window.ishopLimSet !== "function") return;
    conTiempo(window.ishopLimSet("avh_" + k, { h: h.filter(e => !e.p).slice(0, MAX_HIST), x: tombLocal(k).slice(-300) }), 9000).catch(() => {});
    if (esDani()) conTiempo(window.ishopLimSet("avd_" + k, { h: h.filter(e => e.p).slice(0, MAX_HIST) }), 9000).catch(() => {});
  }
  async function histBorrar(k, tss) {   // solo Dani: borra de su apartado y del de ellas
    const x = Array.from(new Set(tombLocal(k).concat(tss))); jset("ishop_avx_" + k, x.slice(-300));
    const h = (await histLeer(k)).filter(e => !tss.includes(e.ts)); histSubir(k, h);
    try { if (typeof window.ishopLimGet === "function") { const d = await window.ishopLimGet(docId(k)); if (d && tss.includes(d.ts)) await conTiempo(window.ishopLimSet(docId(k), { txt: "", fotos: [], ts: 0, visto: 0, res: "x" }), 9000); } } catch (_) {}
    tss.forEach(ts => fotosBorrar(k, ts));
    return h;
  }

  const idbAbrir = () => new Promise((ok, no) => { try { const r = indexedDB.open("ishop_avisos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  async function fotosGuardar(k, ts, imgs) { try { const db = await idbAbrir(); db.transaction("f", "readwrite").objectStore("f").put({ id: k + "_" + ts, ts, imgs }); } catch (_) {} }
  async function fotosBorrar(k, ts) { try { const db = await idbAbrir(); db.transaction("f", "readwrite").objectStore("f").delete(k + "_" + ts); } catch (_) {} }
  async function fotosLeer(k, ts) { try { const db = await idbAbrir(); return await new Promise(ok => { const r = db.transaction("f").objectStore("f").get(k + "_" + ts); r.onsuccess = () => ok(r.result ? r.result.imgs : null); r.onerror = () => ok(null); }); } catch (_) { return null; } }
  async function fotosPurgar() { try { const db = await idbAbrir(), corte = Date.now() - 45 * 864e5, os = db.transaction("f", "readwrite").objectStore("f"); os.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.ts < corte) c.delete(); c.continue(); }; } catch (_) {} }
  window.addEventListener("load", () => setTimeout(fotosPurgar, 4000));

  /* ------------------------------ Accesorios: lista ------------------------------ */
  async function listarPersonas() {
    const mapa = {};
    const add = (n, pref) => { const k = claveDe(n); if (!k) return; if (!mapa[k] || pref) mapa[k] = { k, n: String(n).trim() }; };
    try { if (typeof limRol === "function") { const rol = await limRol(limMesActual()); if (rol) limPersonas(rol).forEach(p => add(p.nombre, true)); } } catch (_) {}
    try { if (typeof window.ishopLimGet === "function") { const r = await window.ishopLimGet("usuarios"), d = (r && r.d) || {}; Object.keys(d).forEach(i => { if (d[i] && d[i].n && !usrDel().includes(norm(d[i].n))) add(d[i].n, false); }); } } catch (_) {}
    return Object.values(mapa).sort((a, b) => a.n.localeCompare(b.n, "es"));
  }
  const activa = (k, sel) => { if (k in sel) return !!sel[k]; const v = rolesLeer().vendedores; return v && v.length ? v.includes(k) : !EXCLUIDOS.includes(k); };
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
    listarPersonas().then(g => { gente = g; pinta(); if (esDani()) Promise.all(g.map(p => histLeer(p.k))).then(pinta).catch(() => {}); });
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
          <div class="rg-st ${estadoCls(e)}">${estadoTxt(e)}${e.tok && e.ok != null ? " · " + esc(fmtFecha(e.tok)) : ""}${esc(extra)}${e.byN ? " · Envió " + esc(e.byN) : ""}${e.p ? " · Solo tú" : ""}</div>${esDani() ? `<button type="button" class="rg-del">🗑 Borrar registro</button>` : ""}${e.n ? `<button type="button" class="rg-ph">📷 ${e.n} foto${e.n === 1 ? "" : "s"} enviada${e.n === 1 ? "" : "s"}</button><div class="rg-th" hidden></div>` : ""}`;
        r.querySelector(".si").addEventListener("click", () => marcar(e, 1));
        r.querySelector(".no").addEventListener("click", () => marcar(e, 0));
        const dl = r.querySelector(".rg-del");
        if (dl) dl.addEventListener("click", async () => {
          if (!confirm("¿Borrar este registro? " + (e.p ? "" : "También se borra en el apartado de Maricarmen y Paulina. ") + "No se puede deshacer.")) return;
          dl.disabled = true; hist = await histBorrar(k, [e.ts]); if (activo && activo.ts === e.ts) activo = null; pintaReg();
        });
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
      const yo = nombreApp(); hist.unshift(Object.assign({ ts: data.ts, txt: data.txt.slice(0, 200), n: data.fotos.length }, yo ? { by: claveDe(yo), byN: yo.split(/\s+/)[0] } : {}, esDani() ? { p: 1 } : {})); hist = hist.slice(0, MAX_HIST); histSubir(k, hist);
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

  /* =====================================================================
     Roles de usuarios · usuarios eliminados · Bloqueo limpieza · Control · Avisos activos
     Todo se guarda en el documento de configuración compartido (limpieza/config): sin oyentes nuevos.
       roles   = {vendedores:[claves], gerencia:[], bodega:[], cajeros:[]}
       usrDel  = nombres (normalizados) que se ocultan de todas las listas (no borra registros ni firmas)
       limBloq = {m:{persona:"f"|"n"|"l"}, rs:{persona:ts}, rolv:ts}   (ver limpieza.js)
     ===================================================================== */
  window.ishopClaveDe = claveDe;
  const ROLES = [["vendedores", "Vendedores", "Vendedor"], ["gerencia", "Gerencia", "Gerencia"], ["bodega", "Bodega", "Bodega"], ["cajeros", "Cajeros", "Cajero"], ["accesorios", "Accesorios", "Accesorios"]];
  const rolesLeer = () => { try { const r = JSON.parse(cfg().roles); if (r && typeof r === "object") return r; } catch (_) {} return {}; };
  const usrDel = () => { try { const a = JSON.parse(cfg().usrDel); if (Array.isArray(a)) return a; } catch (_) {} return ["mari"]; };
  const bloqLeer = () => { try { return JSON.parse(cfg().limBloq || "{}") || {}; } catch (_) { return {}; } };
  const bloqGuardar = o => cfgSet({ limBloq: JSON.stringify(o) });

  function capa(titulo, alCerrar) {
    const ov = document.createElement("div"); ov.className = "pr-ov";
    ov.innerHTML = `<div class="top"><b></b><button type="button" class="x">Cerrar</button></div><div class="body"></div>`;
    ov.querySelector("b").textContent = titulo;
    ov.querySelector(".x").addEventListener("click", () => { ov.remove(); if (alCerrar) alCerrar(); });
    document.body.appendChild(ov); return { ov, body: ov.querySelector(".body") };
  }
  async function usuariosRaw() {   // 1 lectura del documento "usuarios" (igual que antes) + nombres del rol del mes
    const m = {};
    const add = (n, t, p, ros) => { const f = norm(n); if (!f) return; const g = m[f] || (m[f] = { n: String(n).trim(), f, k: claveDe(n), t: 0, p: "", ros: false }); if (t >= g.t) { g.t = t; if (p) g.p = p; } if (ros) { g.ros = true; g.n = String(n).trim(); } };
    try { if (typeof limRol === "function") { const rol = await limRol(limMesActual()); if (rol) limPersonas(rol).forEach(x => add(x.nombre, 0, "", true)); } } catch (_) {}
    try { if (typeof window.ishopLimGet === "function") { const r = await window.ishopLimGet("usuarios"), d = (r && r.d) || {}; Object.keys(d).forEach(i => { const u = d[i]; if (u && u.n) add(u.n, u.t || 0, u.p, false); }); } } catch (_) {}
    return Object.values(m).sort((a, b) => a.n.localeCompare(b.n, "es"));
  }
  const visibles = lista => { const del = usrDel(); return lista.filter(u => !del.includes(u.f) && !(u.ros && u.t === 0 && lista.some(z => z !== u && z.k === u.k && z.t > 0 && !del.includes(z.f)))); };

  /* --- Administración → Usuarios: roles y eliminar --- */
  async function abrirUsuarios2() {
    const { body } = capa("Usuarios"); let lista = [], filtro = "todos";
    body.innerHTML = `<p class="av-empty">Cargando…</p>`;
    const migrar = () => {   // una sola vez: lo que estaba marcado en "paulina" era de Paulina Soto (cajera); Paulina (Android) pasa a Vendedor
      const r = rolesLeer(); if (r.mig1) return;
      const a = ["bodega", "cajeros", "gerencia"].filter(id => (r[id] || []).includes("paulina"));
      if (a.length) { a.forEach(id => { r[id] = r[id].filter(k => k !== "paulina"); if (!r[id].includes("paulinasoto")) r[id].push("paulinasoto"); }); r.vendedores = (r.vendedores || []).slice(); if (!r.vendedores.includes("paulina")) r.vendedores.push("paulina"); }
      r.mig1 = 1; cfgSet({ roles: JSON.stringify(r) });
    };
    const pinta = () => {
      migrar();
      const r = rolesLeer(), vis = visibles(lista), del = usrDel();
      const en = (id, u) => (r[id] || []).includes(u.k), show = filtro === "todos" ? vis : vis.filter(u => en(filtro, u));
      const elim = lista.filter(u => del.includes(u.f));
      body.innerHTML = `<div class="pr-as" style="margin-bottom:12px">${[["todos", "Todos (" + vis.length + ")"]].concat(ROLES.map(x => [x[0], x[1] + " (" + vis.filter(u => en(x[0], u)).length + ")"])).map(x => `<button type="button" class="${filtro === x[0] ? "on" : ""}" data-f="${x[0]}">${esc(x[1])}</button>`).join("")}</div>
        ${show.map(u => `<div class="pr-u"><div class="pr-uh"><div class="t"><b>${esc(u.n)}</b><small>${esc([u.p, u.t ? fmtFecha(u.t) : ""].filter(Boolean).join(" · ") || "Rol de limpieza")}</small></div><button type="button" class="pr-x" data-del="${esc(u.f)}" aria-label="Eliminar usuario">✕</button></div>
          <div class="pr-rl">${ROLES.map(x => `<button type="button" class="${en(x[0], u) ? "on" : ""}" data-r="${x[0]}" data-k="${esc(u.k)}">${esc(x[2])}</button>`).join("")}</div></div>`).join("") || `<p class="av-empty">No hay personas en este grupo.</p>`}
        ${elim.length ? `<div class="pr-sec">Eliminados</div>${elim.map(u => `<div class="pr-v"><div class="t"><b>${esc(u.n)}</b></div><button type="button" style="width:auto;padding:0 12px;border-radius:12px;background:rgba(120,120,128,.16);color:inherit" data-rest="${esc(u.f)}">Restaurar</button></div>`).join("")}` : ""}
        <p class="ad-note">Eliminar solo oculta el nombre de las listas; no borra firmas ni registros. Los grupos sirven para elegir quién sale por defecto en Accesorios.</p>`;
    };
    body.addEventListener("click", e => {
      const t = e.target; let b;
      if ((b = t.closest("[data-f]"))) { filtro = b.dataset.f; pinta(); }
      else if ((b = t.closest("[data-r]"))) { const r = rolesLeer(), a = (r[b.dataset.r] || []).slice(), i = a.indexOf(b.dataset.k); if (i >= 0) a.splice(i, 1); else a.push(b.dataset.k); r[b.dataset.r] = a; cfgSet({ roles: JSON.stringify(r) }); pinta(); }
      else if ((b = t.closest("[data-del]"))) { const u = lista.find(z => z.f === b.dataset.del); if (u && confirm("¿Eliminar a “" + u.n + "” de las listas? (se puede restaurar)")) { const d = usrDel().slice(); d.push(u.f); cfgSet({ usrDel: JSON.stringify(d) }); pinta(); } }
      else if ((b = t.closest("[data-rest]"))) { cfgSet({ usrDel: JSON.stringify(usrDel().filter(f => f !== b.dataset.rest)) }); pinta(); }
    });
    lista = await usuariosRaw(); pinta();
  }

  /* --- Administración → Bloqueo limpieza + cambio del rol de diciembre --- */
  async function aplicarDic() {
    const mes = "2026-12";
    if (typeof limRol !== "function" || typeof window.ishopLimSet !== "function") { alert("Todavía no hay conexión con Firebase. Intenta en unos segundos."); return; }
    const rol = await limRol(mes); if (!rol) { alert("No encontré el rol de diciembre."); return; }
    const nm = x => norm(x), mesas = rol.mesas.map(m => ({ mesa: m.mesa, asesores: m.asesores.slice() }));
    const cambios = [];
    const i = mesas.findIndex(m => m.mesa === "13y14");
    if (i >= 0) { const as = mesas[i].asesores; mesas.splice(i, 1, { mesa: "13", asesores: as.slice(0, 1) }, { mesa: "14", asesores: as.slice(1) }); cambios.push("13 y 14 → mesas separadas"); }
    let pau = null; const fija = mesas.find(m => m.mesa === "15y16");
    if (fija) {
      const j = fija.asesores.findIndex(a => ["pau", "paulina"].includes(nm(a)));
      if (j >= 0) { pau = fija.asesores.splice(j, 1)[0]; cambios.push("Pau sale de la 15 y 16"); }
      if (!fija.asesores.some(a => nm(a) === "uri")) { fija.asesores.unshift("Uri"); cambios.push("Uri entra a la 15 y 16"); }
    }
    const m14 = mesas.find(m => m.mesa === "14");
    if (m14 && !m14.asesores.some(a => ["pau", "paulina"].includes(nm(a)))) { m14.asesores.push("Paulina"); cambios.push("Paulina pasa a la mesa 14"); }
    else if (m14) { const q = m14.asesores.findIndex(a => nm(a) === "pau"); if (q >= 0) { m14.asesores[q] = "Paulina"; cambios.push("Pau se llamará Paulina en la mesa 14"); } }
    if (fija && !fija.asesores.some(a => ["r pau", "paulina soto"].includes(nm(a)))) { fija.asesores.push("R. Pau"); cambios.push("R. Pau (Paulina Soto) se queda en la 15 y 16"); }
    if (!cambios.length) { alert("El rol de diciembre ya tiene estos cambios."); return; }
    mesas.sort((a, b) => LIM_ORDEN.indexOf(a.mesa) - LIM_ORDEN.indexOf(b.mesa));
    try { await conTiempo(window.ishopLimSet("rol_" + mes, { titulo: rol.titulo || limTitulo(mes), mesas: JSON.stringify(mesas) }), 9000); } catch (e) { alert("No se pudo guardar (" + ((e && (e.code || e.message)) || "error") + ")."); return; }
    try { localStorage.setItem("ishop_lim_rol_" + mes, JSON.stringify({ titulo: rol.titulo, mesas })); } catch (_) {}
    const b = bloqLeer(), ts = Date.now(); b.rolv = ts; b.m = Object.assign({}, b.m); b.rs = Object.assign({}, b.rs);
    ["paulina", "pau"].forEach(k => { b.m[k] = "f"; b.rs[k] = ts; });   // a Pau le vuelve a salir la firma (una sola vez)
    bloqGuardar(b);
    alert("Listo:\n• " + cambios.join("\n• ") + "\n\nLas firmas ya capturadas no se tocaron. A Paulina le saldrá la firma la próxima vez que abra la app.");
  }
  async function abrirBloqueo() {
    const { body } = capa("Bloqueo limpieza"); let lista = [];
    body.innerHTML = `<p class="av-empty">Cargando…</p>`;
    const pinta = () => {
      const b = bloqLeer(), m = b.m || {}, vis = []; visibles(lista).forEach(u => { if (!vis.some(z => z.k === u.k)) vis.push(u); });
      body.innerHTML = `<p class="ad-note" style="margin:0 2px 12px">La lista de firma que sale el día 1 de cada mes. Elige para cada persona cómo entra.</p>
        ${vis.map(u => { const v = m[u.k] || ""; return `<div class="pr-u"><div class="pr-uh"><div class="t"><b>${esc(u.n)}</b></div><select class="pr-sel" data-bk="${esc(u.k)}"><option value="" ${v === "" ? "selected" : ""}>Automático</option><option value="f" ${v === "f" ? "selected" : ""}>Pedir firma</option><option value="n" ${v === "n" ? "selected" : ""}>Solo su nombre</option><option value="l" ${v === "l" ? "selected" : ""}>Entra directo</option></select></div>
          ${v === "f" ? `<div class="pr-rl"><button type="button" data-rs="${esc(u.k)}">Pedir firma de nuevo</button></div>` : ""}</div>`; }).join("")}
        <div class="pr-sec">Rol de diciembre</div>
        <div class="pr-c"><div class="pr-h"><div class="t"><b>Mesas 13 y 14 separadas</b><small>13 queda sola · 14 para Pau · en la 15 y 16 entra Uri y sale Pau. No borra ninguna firma.</small></div></div><div class="pr-bt"><button type="button" class="go" data-dic="1">Aplicar cambio</button></div></div>`;
    };
    body.addEventListener("change", e => { const s = e.target.closest("[data-bk]"); if (!s) return; const b = bloqLeer(); b.m = Object.assign({}, b.m); if (s.value) b.m[s.dataset.bk] = s.value; else delete b.m[s.dataset.bk]; bloqGuardar(b); pinta(); });
    body.addEventListener("click", e => {
      const r = e.target.closest("[data-rs]"), d = e.target.closest("[data-dic]");
      if (r) { const b = bloqLeer(); b.rs = Object.assign({}, b.rs); b.rs[r.dataset.rs] = Date.now(); bloqGuardar(b); alert("Listo: le pedirá la firma la próxima vez que abra la app."); }
      else if (d && confirm("¿Aplicar el cambio al rol de diciembre?")) aplicarDic();
    });
    lista = await usuariosRaw(); pinta();
  }

  /* --- Administración → Control: tickets de AppleCare (promociones) --- */
  function tkPurgar(dias) {   // dias = 0 → todos
    const v = ventasLeer(), corte = Date.now() - dias * 864e5; let n = 0;
    Object.entries(v).forEach(([id, x]) => { if (x && x.tk && !x.tkx && (dias === 0 || x.ts < corte) && typeof window.ishopLimSet === "function") { n++; conTiempo(window.ishopLimSet("tk_" + id, { img: "" }), 9000).catch(() => {}); ventaSet(id, Object.assign({}, x, { tkx: 1 })); } });
    return n;
  }
  function tkAuto() {   // 1 vez al día por teléfono; solo escribe si hay tickets vencidos
    const d = +cfg().tkDias || 0, hoy = new Date().toDateString(); if (!d) return;
    try { if (localStorage.getItem("ishop_tk_auto") === hoy) return; localStorage.setItem("ishop_tk_auto", hoy); } catch (_) {}
    tkPurgar(d);
  }
  window.addEventListener("load", () => setTimeout(tkAuto, 6000));
  function abrirControl() {
    const { body } = capa("Control");
    const pinta = () => {
      const d = +cfg().tkDias || 0, n = Object.values(ventasLeer()).filter(x => x && x.tk && !x.tkx).length;
      body.innerHTML = `<div class="pr-sec" style="margin-top:0">Tickets de AppleCare (promociones de horas)</div>
        <div class="pr-c"><div class="pr-h"><div class="t"><b>Guardar tickets durante</b><small>${n} ${n === 1 ? "ticket guardado" : "tickets guardados"} ahora</small></div><select class="pr-sel" id="ctDias">${[[0, "Siempre"], [7, "7 días"], [15, "15 días"], [30, "30 días"], [60, "60 días"]].map(o => `<option value="${o[0]}" ${o[0] === d ? "selected" : ""}>${o[1]}</option>`).join("")}</select></div>
          <div class="pr-bt"><button type="button" data-ct="venc" ${d ? "" : "disabled"}>Borrar vencidos ahora</button><button type="button" data-ct="todos" style="color:#e5392e">Borrar todos</button></div></div>
        <p class="ad-note">Al vencer el plazo la foto se borra sola (se revisa una vez al día). La venta y las horas se conservan.</p>`;
    };
    body.addEventListener("change", e => { if (e.target.id === "ctDias") { cfgSet({ tkDias: +e.target.value }); pinta(); } });
    body.addEventListener("click", e => { const b = e.target.closest("[data-ct]"); if (!b) return; if (b.dataset.ct === "todos") { if (confirm("¿Borrar TODAS las fotos de tickets?")) alert(tkPurgar(0) + " tickets borrados."); } else alert(tkPurgar(+cfg().tkDias || 0) + " tickets borrados."); pinta(); });
    pinta();
  }

  /* --- Accesorios → Limpieza: avisos activos (revisar, marcar o quitar) --- */
  async function abrirActivos() {
    const { body } = capa("Avisos activos");
    body.innerHTML = `<p class="av-empty">Revisando…</p>`;
    if (typeof window.ishopLimGet !== "function") { body.innerHTML = `<p class="av-empty">Todavía no hay conexión con Firebase.</p>`; return; }
    const gente = []; visibles(await usuariosRaw()).forEach(u => { if (!gente.some(z => z.k === u.k)) gente.push(u); });
    const res = (await Promise.all(gente.map(async u => { try { const d = await window.ishopLimGet(docId(u.k)); return pendiente(d) ? { u, d } : null; } catch (_) { return null; } }))).filter(Boolean);
    const pinta = () => {
      body.innerHTML = res.length ? res.map((x, i) => `<div class="pr-c"><div class="pr-h"><div class="t"><b>${esc(x.u.n)}</b><small>${esc(fDia(x.d.ts))}${(+x.d.visto || 0) >= x.d.ts ? " · Enterado ✓" : " · Aún sin ver"}</small></div></div>
        <div style="margin-top:8px;font-size:15px;white-space:pre-wrap">${esc(x.d.txt || "(solo fotos)")}</div>
        <div class="pr-bt"><button type="button" data-a="1" data-i="${i}">✓ Limpió</button><button type="button" data-a="0" data-i="${i}">✗ No limpió</button><button type="button" data-a="q" data-i="${i}" style="color:#e5392e">Quitar</button></div></div>`).join("") : `<p class="av-empty">No hay avisos activos en ningún teléfono.</p>`;
    };
    body.addEventListener("click", async e => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const x = res[+b.dataset.i], k = x.u.k, a = b.dataset.a;
      if (a === "q" && !confirm("¿Quitar este aviso? Desaparece del teléfono de " + x.u.n + " y del registro.")) return;
      b.disabled = true;
      try {
        let h = await histLeer(k);
        if (a === "q") h = h.filter(z => z.ts !== x.d.ts);
        else { const z = h.find(w => w.ts === x.d.ts); if (z) { z.ok = +a; z.tok = Date.now(); } }
        histSubir(k, h);
        if (a !== "0") await conTiempo(window.ishopLimSet(docId(k), { txt: "", fotos: [], ts: 0, visto: 0, res: a === "q" ? "x" : "ok" }), 9000);
        if (a !== "0") res.splice(+b.dataset.i, 1);
      } catch (_) { alert("No se pudo guardar. Revisa tu conexión."); }
      pinta();
    });
    pinta();
  }


  /* --- Accesorios → Reporte de limpieza (solo Dani): gráfica, vista previa, PDF y borrado de registros --- */
  const cargarPdfLib = () => window.PDFLib ? Promise.resolve(window.PDFLib) : new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "libs/pdf-lib.min.js"; sc.onload = () => ok(window.PDFLib); sc.onerror = () => no(new Error("pdf-lib")); document.head.appendChild(sc); });
  const bytesDe = u => { const b = atob(u.split(",")[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const RANGOS = [[7, "7 días"], [30, "30 días"], [90, "3 meses"], [0, "Todo"]];
  function statsDe(gente, data, rango) {
    const corte = rango ? Date.now() - rango * 864e5 : 0, filas = [];
    gente.forEach(p => { const l = (data[p.k] || []).filter(e => e.ts >= corte); filas.push({ p, n: l.length, ok: l.filter(e => e.ok === 1).length, no: l.filter(e => e.ok === 0).length, pe: l.filter(e => e.ok == null).length }); });
    const con = filas.filter(f => f.n).sort((a, b) => b.ok - a.ok || a.no - b.no || b.n - a.n), sin = filas.filter(f => !f.n);
    const T = con.reduce((t, f) => ({ n: t.n + f.n, ok: t.ok + f.ok, no: t.no + f.no, pe: t.pe + f.pe }), { n: 0, ok: 0, no: 0, pe: 0 });
    const por = {}; gente.forEach(p => (data[p.k] || []).filter(e => e.ts >= corte).forEach(e => { const q = e.byN || "Sin dato"; por[q] = (por[q] || 0) + 1; }));
    return { con, sin, T, por, corte };
  }
  function dibujarReporte(st, rango) {
    const W = 1200, RH = 58, n = st.con.length, extra = st.sin.length ? 110 + Math.ceil(st.sin.map(f => f.p.n).join(", ").length / 70) * 32 : 0, H = 440 + Math.max(1, n) * RH + extra + 150;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), F = (w, px) => (w ? w + " " : "") + px + "px Helvetica, Arial, sans-serif";
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    c.fillStyle = "#eef1f8"; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, 220); g.addColorStop(0, "#0a1030"); g.addColorStop(.6, "#16257a"); g.addColorStop(1, "#2f9e6a"); c.fillStyle = g; c.fillRect(0, 0, W, 210);
    c.fillStyle = "rgba(255,255,255,.7)"; c.font = F("600", 22); c.fillText("ISHOP MORELIA 2665  ·  ACCESORIOS", 60, 64);
    c.fillStyle = "#fff"; c.font = F("800", 54); c.fillText("Reporte de limpieza", 60, 130);
    const rt = (RANGOS.find(r => r[0] === rango) || RANGOS[1])[1], hoy = new Date();
    c.fillStyle = "rgba(255,255,255,.88)"; c.font = F("", 26); c.fillText("Periodo: " + (rango ? "últimos " + rt : "todo el registro") + "  ·  generado el " + hoy.getDate() + " " + MES[hoy.getMonth()] + " " + hoy.getFullYear(), 60, 176);
    const T = st.T, pct = T.n ? Math.round(T.ok / T.n * 100) : 0;
    const K = [["Avisos", T.n, "#3b6cf6"], ["Limpiaron", T.ok, "#2fae4a"], ["No limpiaron", T.no, "#e5392e"], ["Sin respuesta", T.pe, "#8a92b0"], ["% limpieza", pct + "%", "#e8780f"]], kw = (W - 120 - 4 * 18) / 5;
    K.forEach((k, i) => { const x = 60 + i * (kw + 18), y = 250; c.save(); c.shadowColor = "rgba(20,30,70,.14)"; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = "#fff"; rr(x, y, kw, 132, 22); c.fill(); c.restore();
      c.fillStyle = k[2]; rr(x + 20, y + 24, 8, 84, 4); c.fill(); c.fillStyle = "#6b7390"; c.font = F("700", 19); c.fillText(k[0].toUpperCase(), x + 42, y + 52); c.fillStyle = "#111936"; c.font = F("800", 52); c.fillText(String(k[1]), x + 42, y + 108); });
    let y = 410; c.fillStyle = "#1b2347"; c.font = F("800", 30); c.fillText("Personas a las que se les avisó", 60, y + 18); y += 44;
    c.fillStyle = "#fff"; c.save(); c.shadowColor = "rgba(20,30,70,.12)"; c.shadowBlur = 22; c.shadowOffsetY = 8; rr(60, y, W - 120, Math.max(1, n) * RH + 28, 24); c.fill(); c.restore();
    const mx = Math.max(1, ...st.con.map(f => f.n)), bx = 330, bw = W - 60 - 20 - bx - 290;
    if (!n) { c.fillStyle = "#8a92b0"; c.font = F("", 24); c.fillText("No hay avisos en este periodo.", 90, y + 52); }
    st.con.forEach((f, i) => { const yy = y + 14 + i * RH;
      c.fillStyle = "#1b2347"; c.font = F("700", 24); let t = f.p.n; while (c.measureText(t).width > 230 && t.length > 3) t = t.slice(0, -1); c.fillText(t === f.p.n ? t : t + "…", 90, yy + 36);
      c.fillStyle = "#eef1f8"; rr(bx, yy + 12, bw, 30, 15); c.fill();
      let x = bx; [[f.ok, "#34c759"], [f.no, "#ff3b30"], [f.pe, "#b6bccf"]].forEach(z => { if (!z[0]) return; const w = Math.max(14, z[0] / mx * bw); c.save(); rr(bx, yy + 12, bw, 30, 15); c.clip(); c.fillStyle = z[1]; c.fillRect(x, yy + 12, w, 30); c.restore(); x += w; });
      c.fillStyle = "#1b2347"; c.font = F("800", 22); c.fillText(f.ok + " limpió · " + f.no + " no · " + f.pe + " s/r", bx + bw + 16, yy + 36); });
    y += Math.max(1, n) * RH + 28 + 36;
    c.font = F("700", 20); [["Limpió", "#34c759"], ["No limpió", "#ff3b30"], ["Sin respuesta", "#b6bccf"]].forEach((z, i) => { const x = 60 + i * 190; c.fillStyle = z[1]; rr(x, y - 16, 20, 20, 6); c.fill(); c.fillStyle = "#4a5272"; c.fillText(z[0], x + 30, y); });
    y += 36;
    if (st.sin.length) { c.fillStyle = "#1b2347"; c.font = F("800", 28); c.fillText("Sin avisos en el periodo", 60, y + 20); y += 52; c.fillStyle = "#4a5272"; c.font = F("", 23);
      let ln = ""; const out = []; st.sin.map(f => f.p.n).forEach(nm => { if (c.measureText(ln + (ln ? ", " : "") + nm).width > W - 140 && ln) { out.push(ln + ","); ln = nm; } else ln += (ln ? ", " : "") + nm; }); if (ln) out.push(ln);
      out.forEach((l, i) => c.fillText(l, 60, y + i * 32)); y += out.length * 32 + 20; }
    const por = Object.entries(st.por).sort((a, b) => b[1] - a[1]); if (por.length) { c.fillStyle = "#6b7390"; c.font = F("", 21); c.fillText("Avisos enviados por: " + por.map(z => z[0] + " " + z[1]).join("  ·  "), 60, y + 24); y += 40; }
    const out = document.createElement("canvas"); out.width = W; out.height = Math.min(H, y + 20); out.getContext("2d").drawImage(cv, 0, 0); return out;
  }
  async function pdfDe(cv) {
    const P = await cargarPdfLib(), doc = await P.PDFDocument.create(), im = await doc.embedJpg(bytesDe(cv.toDataURL("image/jpeg", 0.92)));
    const w = 595, h = Math.round(w * cv.height / cv.width), pg = doc.addPage([w, h]); pg.drawImage(im, { x: 0, y: 0, width: w, height: h }); return doc.save();
  }
  async function entregar(blob, nombre, tipo) {
    const f = new File([blob], nombre, { type: tipo });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  }
  async function abrirReporte() {
    const { body } = capa("Reporte de limpieza");
    body.innerHTML = `<p class="av-empty">Reuniendo los registros…</p>`;
    const todos = await listarPersonas(), data = {}, selP = jget(SEL_KEY, {});
    await Promise.all(todos.map(async p => { data[p.k] = await histLeer(p.k); }));
    const gente = todos.filter(p => activa(p.k, selP) || (data[p.k] || []).length);
    let rango = 30, cv = null; const marcados = new Set();
    const fdia = ts => fDia(ts);
    const pinta = () => {
      const st = statsDe(gente, data, rango); cv = dibujarReporte(st, rango);
      const regs = []; gente.forEach(p => (data[p.k] || []).forEach(e => { if (!rango || e.ts >= st.corte) regs.push({ p, e }); })); regs.sort((a, b) => b.e.ts - a.e.ts);
      body.innerHTML = `<div class="av-bar" style="margin-bottom:10px">${RANGOS.map(r => `<button type="button" data-rg="${r[0]}" style="${r[0] === rango ? "background:var(--accent,#0071e3);color:#fff" : ""}">${r[1]}</button>`).join("")}</div>
        <img class="rp-pv" alt="" src="${cv.toDataURL("image/jpeg", 0.85)}">
        <div class="pr-bt" style="margin:0 0 6px"><button type="button" class="go" data-ac="pdf">Exportar PDF</button><button type="button" data-ac="img">Compartir imagen</button></div>
        <div class="pr-sec">Registros (${regs.length})</div>
        <div class="pr-c">${regs.length ? regs.map(x => `<label class="rp-r"><input type="checkbox" data-k="${esc(x.p.k)}" data-ts="${x.e.ts}" ${marcados.has(x.p.k + "|" + x.e.ts) ? "checked" : ""}><span class="t"><b>${esc(x.p.n)}</b><small>${esc(fdia(x.e.ts))}${x.e.byN ? " · " + esc(x.e.byN) : ""}${x.e.p ? " · solo tú" : ""} · ${esc(x.e.txt || "(solo fotos)")}</small></span><span class="e ${estadoCls(x.e)}">${estadoTxt(x.e)}</span></label>`).join("") : `<p class="av-empty">Sin registros en este periodo.</p>`}</div>
        <div class="pr-bt"><button type="button" data-ac="borrar" style="color:#e5392e" ${marcados.size ? "" : "disabled"}>Borrar seleccionados (${marcados.size})</button></div>
        <p class="ad-note">Al borrar un registro también desaparece del apartado de Maricarmen y Paulina. Las firmas, puntos y demás datos no se tocan.</p>`;
    };
    body.addEventListener("change", e => { const c = e.target.closest("input[data-ts]"); if (!c) return; const id = c.dataset.k + "|" + c.dataset.ts; c.checked ? marcados.add(id) : marcados.delete(id); const b = body.querySelector("[data-ac=borrar]"); if (b) { b.disabled = !marcados.size; b.textContent = "Borrar seleccionados (" + marcados.size + ")"; } });
    body.addEventListener("click", async e => {
      const r = e.target.closest("[data-rg]"); if (r) { rango = +r.dataset.rg; pinta(); return; }
      const b = e.target.closest("[data-ac]"); if (!b) return;
      if (b.dataset.ac === "pdf") { b.disabled = true; try { const by = await pdfDe(cv), d = new Date(); await entregar(new Blob([by], { type: "application/pdf" }), "Reporte-limpieza-" + d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + ".pdf", "application/pdf"); } catch (_) { alert("No se pudo generar el PDF."); } b.disabled = false; }
      else if (b.dataset.ac === "img") { const bl = await new Promise(rs => cv.toBlob(rs, "image/png")); if (bl) entregar(bl, "Reporte-limpieza.png", "image/png"); }
      else if (b.dataset.ac === "borrar") {
        if (!marcados.size || !confirm("¿Borrar " + marcados.size + " registro(s)? También se borran en el apartado de Maricarmen y Paulina. No se puede deshacer.")) return;
        b.disabled = true; const porK = {}; marcados.forEach(id => { const [k, ts] = id.split("|"); (porK[k] = porK[k] || []).push(+ts); });
        for (const k of Object.keys(porK)) data[k] = await histBorrar(k, porK[k]);
        marcados.clear(); pinta();
      }
    });
    pinta();
  }

  /* --- Accesorios: tarjetas (primera: Limpieza) --- */
  const buildAvisosLista = window.buildAvisos;
  window.buildAvisos = function () {
    const host = document.createElement("div"); host.className = "ad-page";
    const hub = () => {
      host.innerHTML = `<div class="ad-hero"><h2>Accesorios</h2><p>Elige un apartado.</p></div>`;
      host.appendChild(dsRow({ icon: IC.aviso, jw: "rose", label: "Limpieza", sub: "Avisos y registro por persona", onClick: lista }));
      if (esDani()) host.appendChild(dsRow({ icon: sv(`<path d="M5 20V11M12 20V4M19 20v-6"/>`), jw: "green", label: "Reporte de limpieza", sub: "Gráfica, PDF y borrar registros", onClick: abrirReporte }));
      host.appendChild(dsRow({ icon: IC.users, jw: "blue", label: "Especialistas de accesorios", sub: "Check-list y accesorios por día", onClick: () => { try { if (typeof window.ishopEspecialistas !== "function") { alert("Falta subir el archivo especialistas.js (y el index.html nuevo)."); return; } window.ishopEspecialistas(); } catch (e) { alert("Error al abrir: " + (e && e.message)); } } }));
    };
    const lista = () => {
      host.innerHTML = ""; const w = buildAvisosLista();
      const back = document.createElement("button"); back.type = "button"; back.className = "rq-back"; back.textContent = "‹ Accesorios";
      back.style.cssText = "border:0;background:none;color:var(--accent);font:inherit;font-size:15px;font-weight:650;padding:0 0 8px"; back.addEventListener("click", hub);
      const act = document.createElement("div"); act.className = "av-bar"; act.innerHTML = `<button type="button">Avisos activos</button>`; act.firstChild.addEventListener("click", abrirActivos);
      const bar = w.querySelector(".av-bar"); if (bar) bar.appendChild(act.firstChild);
      host.append(back, w);
    };
    hub(); return host;
  };

  /* ------------------------------ Promociones de horas (Gerencia) ------------------------------
     Se guarda DENTRO del documento de configuración que ya escucha cada teléfono (limpieza/config):
     no agrega oyentes ni lecturas nuevas; solo se escribe cuando gerencia o un asesor cambia algo.
       promos  = texto JSON con la lista de equipos (activar/desactivar, precios, piezas…)
       promoV  = mapa de ventas { id: {m: equipo, a: asesor, ac: 1 si con AppleCare+, ts, x: 1 si se canceló} } */
  const PROMOS_SEED = [
    { id: "p1", cod: "195950080711", modelo: "iMac M4 Nanotexturizado", color: "Silver", ram: "16 GB", alm: "256 GB", pn: 42999, pp: 30999.30, pz: 1, est: "Open Box", nota: "", on: true },
    { id: "p2", cod: "195949080623", modelo: "Mac mini M4", color: "", ram: "16 GB", alm: "512 GB", pn: 23999, pp: 16799.30, pz: 2, est: "1 Open Box · 1 Nuevo", nota: "", on: true },
    { id: "p3", cod: "195949056185", modelo: "Mac Studio M4 Max", color: "", ram: "36 GB", alm: "512 GB", pn: 57999, pp: 40599.30, pz: 1, est: "Open Box", nota: "", on: true },
    { id: "p4", cod: "195951415543", modelo: "iPhone 18 Pro", color: "Negro", ram: "", alm: "512 GB", pn: 34999, pp: 24499.30, pz: 1, est: "Open Box", nota: "Equipo abierto", on: true },
  ];
  const promosLeer = () => { try { const a = JSON.parse(cfg().promos); if (Array.isArray(a)) return a; } catch (_) {} return PROMOS_SEED.map(p => Object.assign({}, p)); };
  const promosGuardar = a => cfgSet({ promos: JSON.stringify(a) });
  const ventasLeer = () => { const v = cfg().promoV; return v && typeof v === "object" ? v : {}; };
  function ventaSet(id, obj) {   // parche anidado: solo viaja esta venta, no se pisan las de otros asesores
    const c = jget(CFG_KEY, {}); c.promoV = Object.assign({}, c.promoV, { [id]: obj }); jset(CFG_KEY, c); avisarCfg();
    if (typeof window.ishopLimSet === "function") conTiempo(window.ishopLimSet("config", { promoV: { [id]: obj } }), 9000).catch(e => { alert("No se pudo guardar para todos (" + ((e && (e.code || e.message)) || "error") + ")."); });
    else alert("Sin conexión con Firebase: el cambio quedó solo en este equipo.");
  }
  const dinero = n => { n = Number(n) || 0; return "$" + n.toLocaleString("es-MX", { minimumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 }); };
  const vendidas = (p, v) => Object.values(v).filter(x => x && x.m === p.id && !x.x).length;
  const dispon = (p, v) => Math.max(0, (+p.pz || 0) - vendidas(p, v));
  const nomPromo = p => [p.modelo, p.color].filter(Boolean).join(" · ");
  const detPromo = p => [p.ram && p.ram + " RAM", p.alm].filter(Boolean).join(" · ");
  const horasDe = x => x.ac ? 2 : 1;
  const mesIni = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };

  const cssP = `
  .pr-host:empty{ display:none; }
  .pr-ban{ position:relative; display:flex; align-items:center; gap:12px; width:100%; margin:0 0 12px; padding:13px 14px; border:0; border-radius:20px; color:#fff; font:inherit; text-align:left; background:linear-gradient(135deg,#ff9f0a,#e0561b); box-shadow:0 10px 24px rgba(224,86,27,.34), inset 0 1px 0 rgba(255,255,255,.3); }
  .pr-ban:active{ transform:scale(.985); } .pr-ban .ic{ flex:none; width:38px; height:38px; border-radius:50%; background:#fff; color:#e0561b; display:grid; place-items:center; font-size:21px; }
  .pr-ban .tx{ flex:1; min-width:0; } .pr-ban b{ display:block; font-size:17px; font-weight:800; } .pr-ban em{ display:block; font-style:normal; font-size:12.5px; opacity:.93; margin-top:1px; }
  .pr-ban i{ width:9px; height:9px; border-right:2px solid #fff; border-bottom:2px solid #fff; transform:rotate(-45deg); opacity:.8; flex:none; }
  #prOv,#prOv2,.pr-ov{ position:fixed; inset:0; z-index:100001; display:flex; flex-direction:column; background:var(--bg,#f2f2f7); color:var(--text,#111); }
  #prOv2{ z-index:100005; } .pr-ov{ z-index:100003; }
  #prOv .top,#prOv2 .top,.pr-ov .top{ display:flex; align-items:center; justify-content:space-between; padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px; border-bottom:1px solid var(--border,#e5e5ea); } #prOv .top b,#prOv2 .top b,.pr-ov .top b{ font-size:17px; }
  #prOv .top button,#prOv2 .top button,.pr-ov .top button{ border:0; background:none; color:var(--accent); font:inherit; font-size:16px; font-weight:600; padding:8px 4px; }
  #prOv .body,#prOv2 .body,.pr-ov .body{ flex:1; overflow-y:auto; -webkit-overflow-scrolling:touch; padding:14px 14px calc(env(safe-area-inset-bottom,0px) + 30px); }
  .pr-c{ margin-bottom:12px; padding:14px; border-radius:18px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); }
  .pr-c.off{ opacity:.55; } .pr-c.ago{ opacity:.6; }
  .pr-h{ display:flex; align-items:flex-start; gap:10px; } .pr-h .t{ flex:1; min-width:0; } .pr-h b{ display:block; font-size:18px; font-weight:750; } .pr-h small{ display:block; margin-top:2px; font-size:13px; color:var(--text-secondary); }
  .pr-pr{ display:flex; align-items:baseline; flex-wrap:wrap; gap:8px; margin:10px 0 8px; } .pr-pr s{ font-size:15px; color:var(--text-secondary); } .pr-pr strong{ font-size:26px; font-weight:800; letter-spacing:-.02em; color:#e0561b; }
  .pr-pr em{ font-style:normal; font-size:12px; font-weight:800; color:#fff; background:#e0561b; padding:2px 8px; border-radius:8px; }
  .pr-m{ display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-size:14px; } .pr-chip{ padding:3px 10px; border-radius:10px; font-size:13px; font-weight:700; background:rgba(255,159,10,.18); color:#b86a00; }
  .pr-nota{ margin-top:8px; font-size:13.5px; color:#c93400; font-weight:600; }
  .pr-g{ margin-top:10px; padding:10px 12px; border-radius:12px; background:rgba(52,199,89,.14); color:#1f7a3a; font-size:14px; font-weight:700; line-height:1.35; }
  .pr-bt{ display:flex; gap:8px; margin-top:12px; } .pr-bt button{ flex:1; padding:12px; border:0; border-radius:13px; font:inherit; font-size:15px; font-weight:700; background:rgba(120,120,128,.16); color:inherit; } .pr-bt .go{ background:var(--accent,#0071e3); color:#fff; } .pr-bt button:disabled{ opacity:.4; }
  .pr-sec{ margin:20px 4px 8px; font-size:13px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--text-secondary); }
  .pr-v{ display:flex; align-items:center; gap:10px; padding:10px 12px; margin-bottom:6px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); font-size:14.5px; } .pr-v .t{ flex:1; min-width:0; } .pr-v small{ display:block; color:var(--text-secondary); font-size:12.5px; }
  .pr-v button{ width:32px; height:32px; border:0; border-radius:50%; background:rgba(255,69,58,.14); color:#e5392e; font-size:15px; }
  .pr-hr{ display:flex; justify-content:space-between; padding:10px 14px; margin-bottom:6px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); font-size:16px; } .pr-hr b{ color:#e0561b; }
  .pr-f{ display:block; margin:12px 2px 5px; font-size:12.5px; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:var(--text-secondary); }
  .pr-in{ width:100%; box-sizing:border-box; font:inherit; font-size:17px; padding:12px 14px; border:1px solid var(--border,#c7c7cc); border-radius:14px; background:var(--surface,#fff); color:var(--text); }
  .pr-2{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .pr-as{ display:flex; flex-wrap:wrap; gap:8px; } .pr-as button{ padding:10px 14px; border:1px solid var(--border,#d1d1d6); border-radius:14px; background:var(--surface,#fff); color:var(--text); font:inherit; font-size:15.5px; font-weight:600; } .pr-as button.on{ background:var(--accent,#0071e3); border-color:var(--accent,#0071e3); color:#fff; }
  .pr-ck{ display:flex; align-items:center; gap:10px; margin-top:14px; padding:12px 14px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); font-size:16px; font-weight:600; } .pr-ck input{ width:22px; height:22px; accent-color:#34c759; }
  .pr-pk{ padding:10px; border-radius:14px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); } .pr-pl{ display:flex; flex-direction:column; gap:6px; margin-top:10px; } .pr-pl button{ display:flex; justify-content:space-between; align-items:center; gap:8px; text-align:left; padding:11px 12px; border:1px solid var(--border,#d1d1d6); border-radius:12px; background:transparent; color:var(--text); font:inherit; font-size:15px; font-weight:600; } .pr-pl button.on{ border-color:var(--accent,#0071e3); color:var(--accent,#0071e3); } .pr-pl .pr-var{ margin-left:14px; background:color-mix(in srgb,var(--c,#7d8596) 14%,transparent); border-color:color-mix(in srgb,var(--c,#7d8596) 45%,transparent); font-weight:600; } .pr-pl small{ color:var(--text-secondary); font-weight:500; flex:none; }
  .pr-u{ margin-bottom:10px; padding:12px 14px; border-radius:16px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); } .pr-uh{ display:flex; align-items:center; gap:10px; } .pr-uh .t{ flex:1; min-width:0; } .pr-uh b{ display:block; font-size:17px; } .pr-uh small{ display:block; margin-top:1px; font-size:12.5px; color:var(--text-secondary); }
  .pr-x{ width:32px; height:32px; border:0; border-radius:50%; background:rgba(255,69,58,.14); color:#e5392e; font-size:15px; flex:none; }
  .pr-rl{ display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; } .pr-rl button{ padding:7px 12px; border:1px solid var(--border,#d1d1d6); border-radius:12px; background:transparent; color:var(--text-secondary); font:inherit; font-size:13.5px; font-weight:650; } .pr-rl button.on{ background:var(--accent,#0071e3); border-color:var(--accent,#0071e3); color:#fff; }
  .pr-sel{ font:inherit; font-size:15px; padding:8px 10px; border-radius:12px; border:1px solid var(--border,#c7c7cc); background:var(--surface,#fff); color:var(--text); }
  .pr-tk{ margin-top:12px; } .pr-tk img{ display:block; width:100%; max-height:300px; object-fit:contain; margin-top:8px; border-radius:12px; background:#000; }
  .pr-add{ width:100%; padding:14px; margin-bottom:12px; border:1px dashed var(--border,#c7c7cc); border-radius:16px; background:transparent; color:var(--accent); font:inherit; font-size:16px; font-weight:700; }
  `;
  const stP = document.createElement("style"); stP.textContent = cssP; document.head.appendChild(stP);

  async function asesoresTodos() {   // todos los nombres registrados (roster de limpieza + usuarios); se renueva 1 vez al día para no leer de más
    const c = jget("ishop_pr_ases2", null);
    if (c && c.l && c.l.length && Date.now() - c.ts < 864e5) return c.l;
    try { const l = await listarPersonas(); if (l.length) { jset("ishop_pr_ases2", { ts: Date.now(), l }); return l; } } catch (_) {}
    return (c && c.l) || [];
  }
  function asesoresSel() { let k = null; try { const a = JSON.parse(cfg().promoAses); if (Array.isArray(a)) k = a; } catch (_) {} return k; }   // null = aún no se configuró
  const filtraAses = l => { const k = asesoresSel(); return k ? l.filter(p => k.includes(p.k)) : (() => { const v = rolesLeer().vendedores; return v && v.length ? l.filter(p => v.includes(p.k)) : l.filter(p => !EXCLUIDOS.includes(p.k)); })(); };
  const asesoresLista = async () => filtraAses(await asesoresTodos());

  function hoja(titulo, cuerpo) {   // segunda capa (formularios)
    const o = document.createElement("div"); o.id = "prOv2";
    o.innerHTML = `<div class="top"><b></b><button type="button" class="x">Cancelar</button></div><div class="body"></div>`;
    o.querySelector("b").textContent = titulo; o.querySelector(".body").appendChild(cuerpo);
    o.querySelector(".x").addEventListener("click", () => o.remove());
    document.body.appendChild(o); return o;
  }

  /* --- Marcar venta: asesor + con/sin AppleCare+ --- */
  function abrirVenta(p) {
    const b = document.createElement("div");
    b.innerHTML = `<div class="pr-c"><div class="pr-h"><div class="t"><b></b><small></small></div></div></div>
      <label class="pr-f">¿Quién lo vendió?</label><div class="pr-as"></div>
      <label class="pr-ck"><input type="checkbox" id="prAc"><span>Se vendió con AppleCare+ <small style="font-weight:500;color:var(--text-secondary)">(2 horas en vez de 1)</small></span></label>
      <div class="pr-tk" id="prTk" hidden><label class="pr-f" style="margin-top:0">Evidencia del ticket</label><button type="button" class="pr-add" id="prTkB" style="margin:0">📷 Subir foto del ticket</button><input type="file" accept="image/*" hidden id="prTkF"><img id="prTkI" alt="" hidden></div>
      <div class="pr-bt"><button type="button" class="go" disabled>Guardar venta</button></div>`;
    b.querySelector(".pr-h b").textContent = nomPromo(p); b.querySelector(".pr-h small").textContent = dinero(p.pp);
    let sel = null; const ases = b.querySelector(".pr-as"), go = b.querySelector(".go"), yo = claveDe(nombreApp());
    const pinta = l => {
      ases.innerHTML = "";
      l.forEach(a => { const x = document.createElement("button"); x.type = "button"; x.textContent = a.n; if (sel === a.n || (sel === null && yo && a.k === yo)) { x.classList.add("on"); sel = a.n; go.disabled = false; } x.addEventListener("click", () => { sel = a.n; ases.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === x)); go.disabled = false; }); ases.appendChild(x); });
      if (!l.length) ases.innerHTML = `<input class="pr-in" id="prNom" placeholder="Escribe el nombre del asesor" autocomplete="off">`;
    };
    pinta(filtraAses((jget("ishop_pr_ases2", { l: [] }).l) || []));
    asesoresLista().then(l => { if (b.isConnected) pinta(l); });
    let tk = null; const ac = b.querySelector("#prAc"), ver = () => { go.disabled = !sel || (ac.checked && !tk); };
    b.addEventListener("input", e => { if (e.target.id === "prNom") { sel = e.target.value.trim(); ver(); } });
    ac.addEventListener("change", () => { b.querySelector("#prTk").hidden = !ac.checked; ver(); });
    b.querySelector("#prTkB").addEventListener("click", () => b.querySelector("#prTkF").click());
    b.querySelector("#prTkF").addEventListener("change", async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; const u = await comprimir(f, 800, 0.45); if (u) { tk = u; const im = b.querySelector("#prTkI"); im.src = u; im.hidden = false; b.querySelector("#prTkB").textContent = "📷 Cambiar foto"; ver(); } });
    const o = hoja("Marcar venta", b);
    go.addEventListener("click", async () => {
      if (!sel || (ac.checked && !tk)) return;
      if (dispon(p, ventasLeer()) <= 0 && !confirm("Ya no quedan piezas disponibles de este equipo. ¿Marcar la venta de todos modos?")) return;
      const id = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), v = { m: p.id, a: sel, ac: ac.checked ? 1 : 0, ts: Date.now() };
      go.disabled = true;
      if (ac.checked) {   // ticket en baja calidad (un documento aparte; solo se lee cuando alguien lo abre)
        try { if (typeof window.ishopLimSet !== "function") throw 0; await conTiempo(window.ishopLimSet("tk_" + id, { img: tk, ts: v.ts }), 12000); v.tk = 1; }
        catch (_) { alert("No se pudo subir el ticket. Revisa tu conexión e intenta de nuevo."); ver(); return; }
      }
      ventaSet(id, v);
      o.remove(); pintarPromoOv();
    });
  }


  /* --- Selector en cascada: categoría → modelo → color/capacidad (solo se despliega lo que tocas) --- */
  const catDe = m => /^iPhone/i.test(m) ? "iPhone" : /^iPad/i.test(m) ? "iPad" : /watch/i.test(m) ? "Watch" : /airpods/i.test(m) ? "AirPods" : /mac/i.test(m) ? "Mac" : "Otros";
  const fmtAlm = c => { c = String(c || "").trim(); return /^\d+$/.test(c) ? c + " GB" : c.replace(/gb/i, "GB").replace(/tb/i, "TB"); };
  function itemsExistencia(todo) {
    let cat = {}, st = {};
    try { cat = typeof bodegaCatalogoEscaneo === "function" ? bodegaCatalogoEscaneo() : ((typeof ESCANER_DATA !== "undefined" && ESCANER_DATA) || {}); } catch (_) {}
    try { st = (typeof bodegaLoad === "function" ? bodegaLoad().stock : {}) || {}; } catch (_) {}
    const out = [];
    Object.keys(cat).forEach(c => {
      const v = cat[c]; if (!v || /^caja\b/i.test(v.modelo || "")) return;
      const n = +st[c] || 0; if (!todo && n <= 0) return;
      const m = String(v.modelo || ""), ram = catDe(m) === "Mac" ? ((m.match(/(\d+)\s*GB/i) || [])[1] || "") : "";
      out.push({ cod: c, modelo: m, color: v.color || "", alm: fmtAlm(v.capacidad), ram: ram ? ram + " GB" : "", stock: n, cat: catDe(m) });
    });
    return out;
  }
  function montarPicker(host, alElegir) {
    let todo = false, abierto = false, cat = null, mod = null;
    const pinta = () => {
      if (!abierto) { host.innerHTML = `<button type="button" class="pr-add" style="margin:0" data-o="1">Elegir de existencias ▾</button>`; return; }
      const it = itemsExistencia(todo), cats = ["iPhone", "iPad", "Mac", "Watch", "AirPods", "Otros"].filter(c => it.some(x => x.cat === c));
      const mods = cat ? [...new Set(it.filter(x => x.cat === cat).map(x => x.modelo))] : [];
      const col = c => ({ iPhone: "#4f7cff", iPad: "#f08a3c", Mac: "#8b6cf0", Watch: "#2fb36f", AirPods: "#d94f8a", Otros: "#7d8596" }[c] || "#7d8596");
      host.innerHTML = `<div class="pr-pk" style="--c:${col(cat)}"><div class="pr-as">${cats.map(c => `<button type="button" style="${c === cat ? "background:" + col(c) + ";border-color:" + col(c) + ";color:#fff" : "border-left:4px solid " + col(c)}" data-c="${esc(c)}">${esc(c)}</button>`).join("") || "<span class='ad-note'>No hay equipos en existencia.</span>"}</div>
        ${cat ? `<div class="pr-pl">${mods.map(m => `<button type="button" class="${m === mod ? "on" : ""}" data-m="${esc(m)}" style="border-left:4px solid ${col(cat)}">${esc(m)}<small>${m === mod ? "▴" : "▾"}</small></button>${m === mod ? it.filter(x => x.cat === cat && x.modelo === m).map(x => `<button type="button" class="pr-var" data-v="${esc(x.cod)}">${esc([x.color, x.alm].filter(Boolean).join(" · ") || x.cod)}<small>${x.stock ? "hay " + x.stock : "sin existencia"}</small></button>`).join("") : ""}`).join("")}</div>` : ""}
        <button type="button" class="rg-ph" data-t="1">${todo ? "Ver solo lo que hay en existencia" : "Mostrar todo el catálogo"}</button> · <button type="button" class="rg-ph" data-x="1">Cerrar</button></div>`;
    };
    host.addEventListener("click", e => {
      const t = e.target; let b;
      if (t.closest("[data-o]")) { abierto = true; cat = mod = null; }
      else if (t.closest("[data-x]")) abierto = false;
      else if (t.closest("[data-t]")) { todo = !todo; cat = mod = null; }
      else if ((b = t.closest("[data-c]"))) { cat = cat === b.dataset.c ? null : b.dataset.c; mod = null; }
      else if ((b = t.closest("[data-m]"))) { mod = mod === b.dataset.m ? null : b.dataset.m; }
      else if ((b = t.closest("[data-v]"))) { const x = itemsExistencia(true).find(z => z.cod === b.dataset.v); if (x) { alElegir(x); abierto = false; } }
      else return;
      pinta();
    });
    pinta();
  }

  /* --- Gerencia: alta / edición de un equipo --- */
  function abrirForm(p) {
    const nuevo = !p; p = p || { id: "p" + Date.now().toString(36), cod: "", modelo: "", color: "", ram: "", alm: "", pn: "", pp: "", pz: 1, est: "Open Box", nota: "", on: true };
    const b = document.createElement("div"), campo = (id, lbl, val, extra) => `<label class="pr-f" for="${id}">${lbl}</label><input class="pr-in" id="${id}" value="${esc(val == null ? "" : val)}" autocomplete="off" ${extra || ""}>`;
    b.innerHTML = `<label class="pr-f">Elegir de existencias</label><div id="fPick"></div>
      ${campo("fCod", "Código (12 dígitos)", p.cod, 'inputmode="numeric"')}<div id="fHint" class="ad-note" style="margin:4px 2px 0"></div>
      ${campo("fMod", "Modelo", p.modelo)}${campo("fCol", "Color (opcional)", p.color)}
      <div class="pr-2"><div>${campo("fRam", "Memoria RAM", p.ram, 'placeholder="16 GB"')}</div><div>${campo("fAlm", "Almacenamiento", p.alm, 'placeholder="512 GB"')}</div></div>
      <div class="pr-2"><div>${campo("fPn", "Costo normal", p.pn, 'inputmode="decimal"')}</div><div>${campo("fPp", "Costo con promoción", p.pp, 'inputmode="decimal"')}</div></div>
      <div class="pr-2"><div>${campo("fPz", "Piezas disponibles", p.pz, 'inputmode="numeric"')}</div><div>${campo("fEst", "Estado", p.est, 'placeholder="Open Box / Nuevo"')}</div></div>
      ${campo("fNota", "Defecto o detalle (opcional)", p.nota)}
      <div class="pr-bt"><button type="button" class="go">Guardar</button></div>
      ${nuevo ? "" : `<div class="pr-bt"><button type="button" class="del" style="color:#e5392e">Quitar este equipo</button></div>`}`;
    const q = s => b.querySelector(s), num = s => { const n = parseFloat(String(q(s).value).replace(/[^0-9.]/g, "")); return isNaN(n) ? 0 : n; };
    q("#fCod").addEventListener("input", () => {   // autollenado desde los datos de la app (escáner)
      const c = q("#fCod").value.replace(/\D/g, ""); if (c.length !== 12) { q("#fHint").textContent = ""; return; }
      let d = null; try { d = typeof ESCANER_DATA !== "undefined" && ESCANER_DATA ? ESCANER_DATA[c] : null; } catch (_) {}
      if (d) { q("#fMod").value = d.modelo || q("#fMod").value; q("#fCol").value = d.color || ""; const cap = String(d.capacidad || ""); q("#fAlm").value = /^\d+$/.test(cap) ? cap + " GB" : cap.replace(/gb/i, "GB"); q("#fHint").textContent = "✓ Encontrado en los datos de la app."; }
      else q("#fHint").textContent = "No está en los datos de la app: llena los campos a mano.";
    });
    montarPicker(b.querySelector("#fPick"), it => {
      q("#fCod").value = it.cod; q("#fMod").value = it.modelo; q("#fCol").value = it.color;
      q("#fAlm").value = it.alm; if (it.ram) q("#fRam").value = it.ram;
      q("#fHint").textContent = "✓ Tomado de existencias" + (it.stock ? " (hay " + it.stock + ")" : "") + ".";
    });
    const o = hoja(nuevo ? "Agregar equipo" : "Editar equipo", b);
    q(".go").addEventListener("click", () => {
      const m = q("#fMod").value.trim(); if (!m) { alert("Escribe el modelo."); return; }
      const e = Object.assign({}, p, { cod: q("#fCod").value.replace(/\D/g, ""), modelo: m, color: q("#fCol").value.trim(), ram: q("#fRam").value.trim(), alm: q("#fAlm").value.trim(), pn: num("#fPn"), pp: num("#fPp"), pz: Math.max(0, Math.round(num("#fPz"))), est: q("#fEst").value.trim(), nota: q("#fNota").value.trim() });
      const l = promosLeer(), i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = e; else l.push(e);
      promosGuardar(l); o.remove(); pintarPromoOv();
    });
    const del = q(".del"); if (del) del.addEventListener("click", () => { if (!confirm("¿Quitar este equipo de la lista?")) return; promosGuardar(promosLeer().filter(x => x.id !== p.id)); o.remove(); pintarPromoOv(); });
  }


  /* ------------------------------ Gerencia → Reporte de ventas ------------------------------
     Arma la hoja de gerencia como imagen. Suma lo que anota cada vendedor en Récord (documentos puntos_<semana>).
     Récord no guarda apartados, monto ni el detalle de audio: esas casillas se llenan a mano (tocándolas) y quedan en este teléfono. */
  const REP_TIENDA = "2665 - iShop Morelia";
  // [etiqueta, fondo negro, clave de la casilla, concepto de Récord que la llena sola, [etiqueta lateral, clave, concepto]]
  const repSec = (mod = window.ishopModelos || {}) => [
    { lado: 4, r: [["Apartados iPhone Duo",1,"ap-duo"],["Apartados 18 Pro",1,"ap-18p"],["Apartados 18 Pro Max",1,"ap-18pm"],["Switch up",1,"switch","switch"],
      ["iPhone for life",1,"fl-iphone","flg-iphone",["Buyback","bb-iphone","bb-iphone"]],["iPhone total",1,"t-iphone","iphone",["AC+","ac-iphone","ac-ios"]],
      ...(mod.iphone || []).map(n => [n,0,n,n])] },
    { r: [["Apartados Watch S12",1,"ap-s12"],["Apartados Watch Ultra 4",1,"ap-u4"],["Watch for life",1,"fl-watch","flg-watch",["Buy back","bb-watch","bb-watch"]],["Apple Watch",1,"t-watch","watch",["AC+","ac-watch","ac-watch"]],
      ...(mod.watch || []).map(n => [n,0,n,n])] },
    { r: [["Apartado Macbook Neo",1,"ap-neo"],["Apartado MacBook Pro M6",1,"ap-mbp"],["Apartado MacBook Air M5",1,"ap-mba"],["Mac for life",1,"fl-mac","flg-mac",["Buy back","bb-mac","bb-mac"]],["Mac",1,"t-mac","mac",["AC+","ac-mac","ac-mac"]],
      ...(mod.mac || []).map(n => [n,0,n,n])] },
    { lado: 1, r: [["Apartado iPad mini (oled)",1,"ap-mini"],["iPad for life",1,"fl-ipad","flg-ipad",["Buy back","bb-ipad","bb-ipad"]],["iPad",1,"t-ipad","ipad",["AC+","ac-ipad","ac-ipad"]],
      ...(mod.ipad || []).map(n => [n,0,n,n])] },
    { r: [["Apartados AirPods 5",1,"ap-air5"],["Home Pod",1,"homepod"],["HomePod MINI",1,"homepodmini",null,["AC+","ac-homepod","acm-homepod"]],["AirPods Pro y Max",1,"airpodspro",null,["AC+ AirPods","ac-airpods","acm-airpods"]],
      ["Apple TV",1,"appletv",null,["AC+","ac-tv","acm-tv"]],["Asesorias",1,"asesorias","asesorias"],["TOTAL AC+",1,"ac-total"]] },
  ];
  const repDia = d => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  function repValores(sum, man) {
    const v = {};
    repSec().forEach(s => s.r.forEach(([, , k, c, l]) => {
      v[k] = c ? sum[c] || 0 : "";
      if (l) v[l[1]] = l[2] ? sum[l[2]] || 0 : "";
    }));
    v.ventas = 0; Object.assign(v, man);
    if (man["ac-total"] === undefined) {   // AC+ AirPods/HomePod/TV se anota junto: no se cuenta dos veces si además se reparte a mano
      const n = k => +v[k] || 0;
      v["ac-total"] = n("ac-iphone") + n("ac-watch") + n("ac-mac") + n("ac-ipad") + Math.max(sum["ac-airpods"] || 0, n("ac-homepod") + n("ac-airpods") + n("ac-tv"));
    }
    return v;
  }
  function repDibuja(v, marcar, manual) {
    const S = 5, W = 233, X = [0, 113, 154, 209, 233], FILA = 19.6, TOP = 52, M = 8;
    const H = TOP + repSec().reduce((a, s) => a + s.r.length * FILA, 0);
    const cv = document.createElement("canvas"); cv.width = (W + M * 2) * S; cv.height = Math.ceil((H + M * 2) * S);
    const g = cv.getContext("2d"), zonas = [];
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.scale(S, S); g.translate(M, M);
    const caja = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const linea = (x1, y1, x2, y2, ancho, color) => { g.strokeStyle = color || "#000"; g.lineWidth = ancho || .6; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const texto = (t, x, y, color, centro, tam, max) => {
      g.fillStyle = color; g.textAlign = centro ? "center" : "left"; g.textBaseline = "middle";
      g.font = `700 ${tam || 7.6}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`; g.fillText(t, x, y, max);
    };
    const celda = (k, x, y, w, h, t) => {
      zonas.push({ k, x: (x + M) * S, y: (y + M) * S, w: w * S, h: h * S });
      caja(x, y, w, h, marcar && manual(k) ? "#fff3c4" : "#fff");
      texto(t, x + w / 2, y + h / 2 + .4, "#000", true, 7.6, w - 3);
      g.strokeStyle = "#000"; g.lineWidth = .6; g.strokeRect(x, y, w, h);
    };
    caja(0, 0, W, TOP, "#000");
    texto(REP_TIENDA, W / 2, 10, "#fff", true);
    texto("VENTAS", X[1] / 2, 30, "#fff", true);
    celda("ventas", X[1], 19, X[3] - X[1], TOP - 19, "$" + (+v.ventas || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    let y = TOP;
    repSec().forEach(s => {
      const y0 = y;
      if (s.lado) caja(X[2], y0, X[3] - X[2], s.lado * FILA, "#000");
      s.r.forEach(([n, negro, k, , l]) => {
        caja(0, y, X[1], FILA, negro ? "#000" : "#fff");
        texto(n, 4, y + FILA / 2 + .4, negro ? "#fff" : "#000", false, 7.6, X[1] - 6);
        if (!negro) linea(0, y + FILA, X[1], y + FILA);
        celda(k, X[1], y, X[2] - X[1], FILA, String(v[k]));
        if (l) {
          caja(X[2], y, X[3] - X[2], FILA, "#000");
          texto(l[0], (X[2] + X[3]) / 2, y + FILA / 2 + .4, "#fff", true, 7.6, X[3] - X[2] - 4);
          celda(l[1], X[3], y, X[4] - X[3], FILA, String(v[l[1]]));
        }
        y += FILA;
      });
      linea(0, y, W, y, 1.6);
    });
    linea(0, 0, 0, H, 1.6); linea(W, 0, W, H, 1.6);
    return { cv, zonas };
  }
  function repLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "libs/pdf-lib.min.js"; s.onload = () => ok(window.PDFLib); s.onerror = mal; document.head.appendChild(s); });
  }
  async function repPdf(png, nombre) {   // una sola página larga con la misma imagen
    const L = await repLib(), doc = await L.PDFDocument.create(), img = await doc.embedPng(await png.arrayBuffer());
    const w = 486, h = w * img.height / img.width;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
    return new File([await doc.save()], nombre, { type: "application/pdf" });
  }
  function abrirReporte() {
    const { body } = capa("Reporte ventas", () => {});
    let modo = "dia", fecha = new Date(), sum = {}, quien = [], sinNombre = [], aviso = "", archivo = null, pdf = null, zonas = [], turno = 0, version = 0;
    fecha.setHours(0, 0, 0, 0);
    const domingo = d => { const x = new Date(d); x.setDate(x.getDate() - x.getDay()); return x; };
    const periodo = () => modo === "dia" ? repDia(fecha) : "sem_" + repDia(domingo(fecha));
    const manKey = () => "ishop_reporte_" + periodo();
    const corta = d => d.getDate() + "/" + (d.getMonth() + 1);
    body.innerHTML = `<style>
        .rp-seg{display:flex;gap:6px;margin-bottom:10px}.rp-seg button,.rp-nav button{border:0;border-radius:12px;padding:9px;font:inherit;font-weight:600;background:rgba(120,120,128,.16);color:inherit}
        .rp-seg button{flex:1}.rp-seg .on{background:var(--accent,#0a84ff);color:#fff}
        .rp-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.rp-nav button{width:42px}.rp-nav span{font-weight:650}
        .rp-img{display:block;width:100%;max-width:430px;margin:0 auto;border-radius:8px;border:1px solid var(--border,#e5e5ea)}
      </style>
      <div class="rp-seg"><button type="button" data-m="dia">Día</button><button type="button" data-m="sem">Semana</button></div>
      <div class="rp-nav"><button type="button" data-w="-1">‹</button><span></span><button type="button" data-w="1">›</button></div>
      <div class="pr-bt" style="margin-bottom:8px"><button type="button" class="go" id="rpAct" style="background:rgba(120,120,128,.16);color:inherit">Actualizar</button></div>
      <div class="pr-bt" style="margin-bottom:8px"><button type="button" class="go" id="rpGo">Generar imagen</button><button type="button" class="go" id="rpPdf">Generar PDF</button></div>
      <p class="ad-note" id="rpNota" style="margin:0 2px 10px"></p>
      <img class="rp-img" alt="Reporte de ventas">`;
    const img = body.querySelector("img"), go = body.querySelector("#rpGo"), goPdf = body.querySelector("#rpPdf"), nota = body.querySelector("#rpNota");
    function pinta() {
      let man = {}; try { man = JSON.parse(localStorage.getItem(manKey())) || {}; } catch (_) {}
      const v = repValores(sum, man), manual = k => v[k] === "" || (k === "ventas" && !v.ventas);
      const vista = repDibuja(v, true, manual); zonas = vista.zonas; img.src = vista.cv.toDataURL("image/png");
      archivo = pdf = null; go.disabled = goPdf.disabled = true; const t = ++version, nombre = "Ventas_" + periodo();
      repDibuja(v, false, manual).cv.toBlob(async b => {
        if (!b || t !== version) return;
        archivo = new File([b], nombre + ".png", { type: "image/png" }); go.disabled = !!aviso;
        try {
          const f = await repPdf(b, nombre + ".pdf");
          if (t === version) { pdf = f; goPdf.disabled = !!aviso; }
        } catch (e) { console.warn("Sin PDF", e); }
      }, "image/png");
      const sinEq = aviso ? 0 : Math.max(0, (sum["ac-airpods"] || 0) - (sum["acm-airpods"] || 0) - (sum["acm-homepod"] || 0) - (sum["acm-tv"] || 0));
      nota.textContent = aviso || (sinEq ? "⚠ " + sinEq + " AC+ de audio sin equipo (están en el total, no en sus casillas). Anotó: " + sinNombre.join(", ") + ". " : "") + (quien.length ? "Suma de: " + quien.join(", ") + "." : "Nadie tiene ventas sincronizadas en este periodo.") + " Toca una casilla para escribirla o corregirla.";
    }
    async function carga() {
      const t = ++turno, dom = domingo(fecha), fin = new Date(dom); fin.setDate(fin.getDate() + 6);
      body.querySelectorAll(".rp-seg button").forEach(b => b.classList.toggle("on", b.dataset.m === modo));
      body.querySelector(".rp-nav span").textContent = modo === "dia" ? fecha.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }) : corta(dom) + " – " + corta(fin);
      sum = {}; quien = []; sinNombre = []; aviso = "Cargando ventas…"; pinta();
      let d = "timeout";
      try { if (typeof window.ishopLimGet === "function") d = await conTiempo(window.ishopLimGet("puntos_" + repDia(dom)), 9000); } catch (_) {}
      if (t !== turno) return;
      aviso = d === "timeout" ? "No se pudieron leer las ventas. Revisa la conexión y vuelve a abrir el reporte." : "";
      Object.values((d !== "timeout" && d) || {}).forEach(p => {
        if (!p || !p.it) return;
        let it = {}; try { it = JSON.parse(p.it); } catch (_) {}
        let md = {}; try { md = JSON.parse(p.md || "{}"); } catch (_) {}
        let suyas = 0;
        Object.entries(Object.assign({}, it, md)).forEach(([id, dias]) => {
          const n = modo === "dia" ? +dias[fecha.getDay()] || 0 : dias.reduce((a, b) => a + (+b || 0), 0);
          sum[id] = (sum[id] || 0) + n; suyas += n;
        });
        if (suyas) quien.push(p.n || "?");
        const hoyDe = id => { const x = it[id] || md[id] || []; return modo === "dia" ? +x[fecha.getDay()] || 0 : x.reduce((a, b) => a + (+b || 0), 0); };
        if (hoyDe("ac-airpods") > hoyDe("acm-airpods") + hoyDe("acm-homepod") + hoyDe("acm-tv")) sinNombre.push(p.n || "?");
      });
      // Buyback anotado sin equipo (antes de este cambio) cuenta como iPhone
      sum["bb-iphone"] = Math.max(0, (sum.buyback || 0) - (sum["bb-ipad"] || 0) - (sum["bb-mac"] || 0) - (sum["bb-watch"] || 0));
      pinta();
    }
    body.querySelectorAll(".rp-seg button").forEach(b => b.addEventListener("click", () => { modo = b.dataset.m; carga(); }));
    body.querySelectorAll(".rp-nav button").forEach(b => b.addEventListener("click", () => {
      const x = new Date(fecha); x.setDate(x.getDate() + +b.dataset.w * (modo === "dia" ? 1 : 7));
      if (x <= new Date()) { fecha = x; carga(); }
    }));
    img.addEventListener("click", e => {
      if (aviso) return;
      const r = img.getBoundingClientRect(), esc = img.naturalWidth / r.width, px = (e.clientX - r.left) * esc, py = (e.clientY - r.top) * esc;
      const z = zonas.find(q => px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h);
      if (!z) return;
      let man = {}; try { man = JSON.parse(localStorage.getItem(manKey())) || {}; } catch (_) {}
      const resp = prompt(z.k === "ventas" ? "Monto de ventas:" : "Cantidad (déjalo vacío para volver al automático):", man[z.k] !== undefined ? man[z.k] : "");
      if (resp === null) return;
      const limpio = resp.replace(/[$,\s]/g, "");
      if (limpio === "") delete man[z.k]; else if (isFinite(+limpio)) man[z.k] = +limpio; else return;
      try { localStorage.setItem(manKey(), JSON.stringify(man)); } catch (_) {}
      turno++; pinta();
    });
    async function entrega(f) {
      if (!f) return;
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    go.addEventListener("click", () => entrega(archivo));
    goPdf.addEventListener("click", () => entrega(pdf));
    body.querySelector("#rpAct").addEventListener("click", async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = "Actualizando…";
      try { if (window.ishopRecordSubir) await conTiempo(window.ishopRecordSubir(), 4000); } catch (_) {}
      await carga(); b.disabled = false; b.textContent = "Actualizar";
    });
    carga();
  }

  /* --- Menú → Gerencia: tarjetas de lo que se administra --- */
  function abrirGerencia() {
    let ov = document.getElementById("prOv"); if (ov) ov.remove();
    ov = document.createElement("div"); ov.id = "prOv";
    ov.innerHTML = `<div class="top"><b>Gerencia</b><button type="button" class="x">Cerrar</button></div><div class="body"></div>`;
    const body = ov.querySelector(".body"), on = cfg().promoBan !== false, n = promosLeer().filter(p => p.on).length;
    body.appendChild(dsRow({ icon: IC.ger, jw: "amber", label: "Promociones de horas", sub: n + (n === 1 ? " equipo activo" : " equipos activos") + " · aviso " + (on ? "encendido" : "apagado"), onClick: () => abrirPromos("ger") }));
    body.appendChild(dsRow({ icon: IC.ger, jw: "blue", label: "Reporte ventas", sub: "Imagen con las ventas del equipo", onClick: abrirReporte }));
    document.body.appendChild(ov);
    ov.querySelector(".x").addEventListener("click", () => ov.remove());
  }

  /* --- Pantalla de promociones (ver = todos · ger = Gerencia con activar/editar/agregar) --- */
  let prModo = "ver";
  function pintarPromoOv() {
    const ov = document.getElementById("prOv"); if (!ov) return;
    const body = ov.querySelector(".body"), y = body.scrollTop, ger = prModo === "ger", v = ventasLeer();
    const lista = promosLeer().filter(p => ger || p.on);
    const ini = mesIni(), vs = Object.entries(v).filter(([, x]) => x && !x.x && x.ts >= ini).sort((a, b) => b[1].ts - a[1].ts), tally = {};
    vs.forEach(([, x]) => { tally[x.a] = (tally[x.a] || 0) + horasDe(x); });
    const nombre = id => { const p = promosLeer().find(z => z.id === id); return p ? nomPromo(p) : "Equipo"; };
    body.innerHTML = `${ger ? `<div class="tg" style="margin-bottom:12px"><span class="t"><b>Mostrar en pantalla principal</b><small>El recuadro “Promociones de horas” que ven todos al abrir la app</small></span><label class="sw"><input type="checkbox" data-ban="1" ${cfg().promoBan !== false ? "checked" : ""}><i></i></label></div><button type="button" class="pr-add" data-add="1">＋ Agregar equipo</button>` : ""}
      ${lista.length ? "" : `<div class="av-empty">No hay promociones activas por ahora.</div>`}
      ${lista.map(p => { const d = dispon(p, v), pc = p.pn > 0 && p.pp > 0 ? Math.round((1 - p.pp / p.pn) * 100) : 0;
        return `<div class="pr-c ${p.on ? "" : "off"} ${d <= 0 ? "ago" : ""}"><div class="pr-h"><div class="t"><b>${esc(nomPromo(p))}</b><small>${esc(detPromo(p))}${p.cod ? " · " + esc(p.cod) : ""}</small></div>
          ${ger ? `<label class="sw"><input type="checkbox" data-on="${esc(p.id)}" ${p.on ? "checked" : ""}><i></i></label>` : ""}</div>
          <div class="pr-pr"><s>${dinero(p.pn)}</s><strong>${dinero(p.pp)}</strong>${pc ? `<em>−${pc}%</em>` : ""}</div>
          <div class="pr-m">${p.est ? `<span class="pr-chip">${esc(p.est)}</span>` : ""}<span>${d > 0 ? `Quedan <b>${d}</b> de ${+p.pz || 0}` : "<b>Agotado</b>"}</span></div>
          ${p.nota ? `<div class="pr-nota">${esc(p.nota)}</div>` : ""}
          <div class="pr-g">🎁 Premio: <b>1 hora</b> si lo vendes solo · <b>2 horas</b> si lo vendes con AppleCare+</div>
          <div class="pr-bt"><button type="button" class="go" data-vend="${esc(p.id)}" ${d <= 0 ? "disabled" : ""}>Marcar venta</button>${ger ? `<button type="button" data-edit="${esc(p.id)}">Editar</button>` : ""}</div></div>`; }).join("")}
      <div class="pr-sec">Horas ganadas este mes</div>
      ${Object.keys(tally).length ? Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([a, h]) => `<div class="pr-hr"><span>${esc(a)}</span><b>${h} h</b></div>`).join("") : `<div class="av-empty" style="padding:8px">Aún no hay ventas marcadas.</div>`}
      <div class="pr-sec">Ventas marcadas</div>
      ${vs.length ? vs.slice(0, 40).map(([id, x]) => `<div class="pr-v"><div class="t"><b>${esc(x.a)}</b> · ${horasDe(x)} h${x.ac ? " (con AppleCare+)" : ""}<small>${esc(nombre(x.m))} · ${esc(fmtFecha(x.ts))}</small></div>${x.tk && !x.tkx ? `<button type="button" data-tk="${esc(id)}" aria-label="Ver ticket" style="background:rgba(0,113,227,.14);color:var(--accent)">🧾</button>` : ""}<button type="button" data-undo="${esc(id)}" aria-label="Cancelar venta">✕</button></div>`).join("") : `<div class="av-empty" style="padding:8px">Sin ventas este mes.</div>`}`;
    body.scrollTop = y;
  }
  function abrirPromos(modo) {
    prModo = modo; let ov = document.getElementById("prOv"); if (ov) ov.remove();
    ov = document.createElement("div"); ov.id = "prOv";
    ov.innerHTML = `<div class="top"><b>${modo === "ger" ? "Gerencia" : "Promociones de horas"}</b><button type="button" class="x">Cerrar</button></div><div class="body"></div>`;
    document.body.appendChild(ov);
    ov.querySelector(".x").addEventListener("click", () => { ov.remove(); pintarPromoBanner(); if (modo === "ger") abrirGerencia(); });
    ov.addEventListener("click", e => {
      const t = e.target; let b;
      if (t.closest("[data-add]")) abrirForm(null);
      else if ((b = t.closest("[data-vend]"))) { const p = promosLeer().find(x => x.id === b.dataset.vend); if (p) abrirVenta(p); }
      else if ((b = t.closest("[data-edit]"))) { const p = promosLeer().find(x => x.id === b.dataset.edit); if (p) abrirForm(p); }
      else if ((b = t.closest("[data-tk]"))) { const id = b.dataset.tk; (async () => { try { const d = await window.ishopLimGet("tk_" + id); if (d && d.img) verGrande(d.img); else alert("Este ticket ya no está disponible."); } catch (_) { alert("No se pudo abrir el ticket."); } })(); }
      else if ((b = t.closest("[data-undo]"))) { const x = ventasLeer()[b.dataset.undo]; if (x && confirm("¿Cancelar la venta de " + x.a + "?")) { ventaSet(b.dataset.undo, Object.assign({}, x, { x: 1 })); pintarPromoOv(); } }
    });
    ov.addEventListener("change", e => { if (e.target.closest("[data-ban]")) { cfgSet({ promoBan: e.target.checked }); pintarPromoBanner(); return; } const c = e.target.closest("[data-on]"); if (!c) return; promosGuardar(promosLeer().map(p => p.id === c.dataset.on ? Object.assign({}, p, { on: c.checked }) : p)); pintarPromoOv(); });
    pintarPromoOv();
  }
  window.addEventListener("ishop-config", () => { pintarPromoBanner(); if (document.getElementById("prOv") && !document.getElementById("prOv2")) pintarPromoOv(); });

  function pintarPromoBanner(solo) {
    (solo ? [solo] : Array.from(document.querySelectorAll(".pr-host"))).forEach(h => {
      h.innerHTML = ""; if (cfg().promoBan === false) return; const v = ventasLeer(), act = promosLeer().filter(p => p.on && dispon(p, v) > 0); if (!act.length) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "pr-ban";
      b.innerHTML = `<span class="ic">⏱</span><span class="tx"><b>Promociones de horas</b><em>${act.length} ${act.length === 1 ? "equipo" : "equipos"} · gana 1 h (2 h con AppleCare+)</em></span><i></i>`;
      b.addEventListener("click", () => abrirPromos("ver")); h.appendChild(b);
    });
  }

  /* ------------------------------ Inicio: aviso rojo + mueble de limpieza ------------------------------ */
  async function pintarMueble(host) {
    try {
      const nom = nombreApp(); if (!nom || typeof limRol !== "function") return;
      const mes = limMesActual(), rol = await limRol(mes); if (!rol || !host.isConnected) return;
      const k = claveDe(nom), p = limPersonas(rol).find(x => claveDe(x.nombre) === k); if (!p) return;
      const mesNombre = limTitulo(mes).split(" ")[0];
      const mu = (typeof LIM_MESA_MUEBLE !== "undefined" && LIM_MESA_MUEBLE[p.mesa]) || 0;
      host.innerHTML = `<div class="mu-card${mu ? " mu-go" : ""}"><i style="background:${LIM_COL[p.mesa] || "#888"}">${esc(LIM_NOM[p.mesa] || p.mesa)}</i><span><small>Tu mueble de limpieza · ${esc(mesNombre)}</small><b>Mesa ${esc(LIM_NOM[p.mesa] || p.mesa)}${p.fija ? " · fija" : ""}</b></span>${mu ? `<em class="mu-pl">Ver planograma</em>` : ""}</div>`;
      if (mu && typeof limVerPlano === "function") { const c = host.querySelector(".mu-go"); c.addEventListener("click", () => limVerPlano(mu)); }
    } catch (_) {}
  }
  window.ishopHomeTop = function () {
    const w = document.createElement("div"); w.className = "hm-top";
    const av = document.createElement("div"); av.className = "av-host";
    const mu = document.createElement("div"); mu.className = "mu-host";
    const pr = document.createElement("div"); pr.className = "pr-host";
    const ms = document.createElement("div"); ms.className = "ms-host";
    const ag = document.createElement("div"); ag.className = "ag-host";
    w.append(ag, ms, av, mu, pr);
    pintarAvisoG(ag); iniciar(); pintarMsgBanner(ms); pintarBanner(av); pintarMueble(mu); pintarPromoBanner(pr);
    return w;
  };

  /* =====================================================================
     Avisos para el equipo (solo lectura) — Administración → Avisos
     Se guardan en el documento de configuración compartido (limpieza/config), sin oyentes nuevos:
       msgs  = JSON [{id, ts, rv, txt, de, para:[claves], nm:{clave:nombre}, dias}]
               dias: 0 = una sola vez (se quita al leerlo) · n = n días (lo pueden releer) · -1 = hasta que se quite
               rv  = "volver a mostrar": todos lo vuelven a ver como nuevo
       msgV  = {id:{clave:ts}}  quién ya lo leyó (para que Administración lo vea)
     ===================================================================== */
  const msCss = `
  .ms-host:empty{ display:none; }
  .ms-ban{ display:flex; align-items:center; gap:12px; width:100%; margin:0 0 12px; padding:13px 14px; border:0; border-radius:20px; color:#fff; font:inherit; text-align:left; background:linear-gradient(135deg,#f5a524,#d9480f); box-shadow:0 10px 24px rgba(217,72,15,.3), inset 0 1px 0 rgba(255,255,255,.28); }
  .ms-ban:active{ transform:scale(.985); }
  .ms-ban .ic{ flex:none; width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,.24); display:grid; place-items:center; } .ms-ban .ic svg{ width:21px; height:21px; }
  .ms-ban .tx{ flex:1; min-width:0; } .ms-ban b{ display:block; font-size:17px; font-weight:800; } .ms-ban em{ display:block; font-style:normal; font-size:12px; opacity:.9; margin-top:1px; }
  .ms-ban .pv{ display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; margin-top:4px; font-size:15px; line-height:1.3; }
  .ms-ban i{ width:9px; height:9px; border-right:2px solid currentColor; border-bottom:2px solid currentColor; transform:rotate(-45deg); opacity:.7; flex:none; }
  .ms-ban.leido{ background:var(--surface,#fff); color:var(--text,#111); box-shadow:none; border:1px solid var(--border,#e5e5ea); } .ms-ban.leido .ic{ background:rgba(245,165,36,.18); color:#e0861a; } .ms-ban.leido em{ color:var(--text-secondary); opacity:1; }
  #msgOv{ position:fixed; inset:0; z-index:100010; display:flex; align-items:center; justify-content:center; padding:22px; background:rgba(0,0,0,.55); -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); animation:msIn .22s ease; }
  @keyframes msIn{ from{ opacity:0; } to{ opacity:1; } } @keyframes msUp{ from{ opacity:0; transform:translateY(18px) scale(.96); } to{ opacity:1; transform:none; } }
  .ms-card{ width:100%; max-width:380px; max-height:84vh; display:flex; flex-direction:column; border-radius:26px; overflow:hidden; background:var(--surface,#fff); color:var(--text,#111); box-shadow:0 30px 70px rgba(0,0,0,.5); animation:msUp .3s cubic-bezier(.2,.9,.3,1.1); }
  .ms-hd{ display:flex; align-items:center; gap:12px; padding:18px 18px 16px; color:#fff; background:linear-gradient(135deg,#f5a524,#d9480f); }
  .ms-hd .ic{ flex:none; width:44px; height:44px; border-radius:50%; background:rgba(255,255,255,.24); display:grid; place-items:center; } .ms-hd .ic svg{ width:23px; height:23px; }
  .ms-hd small{ display:block; font-size:11.5px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; opacity:.85; } .ms-hd b{ display:block; font-size:19px; font-weight:800; margin-top:1px; }
  .ms-bd{ padding:20px 20px 8px; overflow-y:auto; -webkit-overflow-scrolling:touch; } .ms-bd p{ margin:0; font-size:19px; line-height:1.42; white-space:pre-wrap; word-break:break-word; }
  .ms-ft{ padding:12px 18px 18px; } .ms-ft small{ display:block; margin:0 2px 12px; font-size:12.5px; color:var(--text-secondary); }
  .ms-ft button{ width:100%; padding:14px; border:0; border-radius:16px; color:#fff; font:inherit; font-size:17px; font-weight:800; background:linear-gradient(135deg,#f5a524,#d9480f); box-shadow:0 8px 18px rgba(217,72,15,.3); } .ms-ft button:active{ transform:scale(.98); }
  .ms-ta{ min-height:120px; resize:vertical; line-height:1.4; }
  .ms-p{ display:flex; align-items:center; gap:10px; width:100%; margin-bottom:6px; padding:10px 12px; border:1px solid var(--border,#d1d1d6); border-radius:14px; background:var(--surface,#fff); color:var(--text); font:inherit; text-align:left; }
  .ms-p .ck{ flex:none; width:22px; height:22px; border-radius:50%; border:2px solid var(--border,#c7c7cc); display:grid; place-items:center; font-size:13px; color:transparent; font-weight:900; }
  .ms-p.on{ border-color:#e0861a; background:color-mix(in srgb,#f5a524 12%,var(--surface,#fff)); } .ms-p.on .ck{ background:#f5a524; border-color:#f5a524; color:#fff; }
  .ms-p .t{ flex:1; min-width:0; } .ms-p b{ display:block; font-size:16px; } .ms-p small{ display:block; font-size:12px; color:var(--text-secondary); }
  .ms-q{ font-size:15px; line-height:1.35; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; white-space:pre-wrap; word-break:break-word; }
  .ms-m{ margin-top:6px; font-size:12.5px; color:var(--text-secondary); line-height:1.4; } .ms-m b{ color:var(--text); }
  `;
  const msSt = document.createElement("style"); msSt.id = "msCss"; msSt.textContent = msCss; document.head.appendChild(msSt);

  const msgsLeer = () => { try { const a = JSON.parse(cfg().msgs); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
  const msgBase = m => Math.max(+m.ts || 0, +m.rv || 0);
  const msgLeidoLoc = () => jget("ishop_msg_leido", {});
  const msgLeido = m => (+msgLeidoLoc()[m.id] || 0) >= msgBase(m);
  const msgVigente = m => m.dias === 0 ? !msgLeido(m) : m.dias > 0 ? Date.now() < msgBase(m) + m.dias * 864e5 : true;
  const msgMios = () => { const k = miClave(); return k ? msgsLeer().filter(m => (m.para || []).includes(k) && msgVigente(m)).sort((a, b) => msgBase(b) - msgBase(a)) : []; };
  const msgDurTxt = m => m.dias === 0 ? "Una sola vez" : m.dias < 0 ? "Hasta que lo quites" : m.dias + (m.dias === 1 ? " día" : " días") + " · vence " + fDia(msgBase(m) + m.dias * 864e5).replace(/ · .*/, "");

  function msgMarcar(m) {
    const k = miClave(), ahora = Date.now(); if (!k || !m || m.prev) return;
    const l = msgLeidoLoc(); l[m.id] = ahora; jset("ishop_msg_leido", l);
    const c = jget(CFG_KEY, {}), v = Object.assign({}, c.msgV); v[m.id] = Object.assign({}, v[m.id], { [k]: ahora }); jset(CFG_KEY, Object.assign(c, { msgV: v }));
    try { if (typeof window.ishopLimSet === "function") conTiempo(window.ishopLimSet("config", { msgV: { [m.id]: { [k]: ahora } } }), 9000).catch(() => {}); } catch (_) {}
  }

  function msgAbrir(m) {
    if (document.getElementById("msgOv")) return;
    const nuevo = m.prev || !msgLeido(m), ov = document.createElement("div"); ov.id = "msgOv";
    ov.innerHTML = `<div class="ms-card"><div class="ms-hd"><span class="ic">${IC.aviso}</span><div><small>Aviso</small><b></b></div></div><div class="ms-bd"><p></p></div><div class="ms-ft"><small></small><button type="button">Entendido</button></div></div>`;
    ov.querySelector(".ms-hd b").textContent = m.de || "Administración";
    ov.querySelector(".ms-bd p").textContent = m.txt || "";
    ov.querySelector(".ms-ft small").textContent = fDia(msgBase(m)) + (m.prev ? " · Vista previa" : "");
    const cerrar = () => { ov.remove(); if (!m.prev) { msgMarcar(m); pintarMsgBanner(); setTimeout(msgRevisar, 300); } };
    ov.querySelector("button").addEventListener("click", cerrar);
    if (!nuevo) ov.addEventListener("click", e => { if (e.target === ov) cerrar(); });
    document.body.appendChild(ov);
  }

  function pintarMsgBanner(solo) {
    (solo ? [solo] : Array.from(document.querySelectorAll(".ms-host"))).forEach(h => {
      h.innerHTML = ""; msgMios().slice(0, 3).forEach(m => {
        const nuevo = !msgLeido(m), b = document.createElement("button"); b.type = "button"; b.className = "ms-ban" + (nuevo ? "" : " leido");
        b.innerHTML = `<span class="ic">${IC.aviso}</span><span class="tx"><b>${nuevo ? "Aviso nuevo" : "Aviso"}</b><em>${esc(m.de || "Administración")} · ${esc(fmtFecha(msgBase(m)))}${nuevo ? "" : " · Leído ✓"}</em><span class="pv"></span></span><i></i>`;
        b.querySelector(".pv").textContent = m.txt || ""; b.addEventListener("click", () => msgAbrir(m)); h.appendChild(b);
      });
    });
  }

  let msgIntentos = 0;
  function msgRevisar() {
    if (document.hidden || document.getElementById("msgOv")) return;
    const m = msgMios().filter(x => !msgLeido(x)).reverse()[0]; if (!m) return;
    if (document.querySelector(".lim-ov, #pwOv")) { if (msgIntentos++ < 30) setTimeout(msgRevisar, 2000); return; }
    msgIntentos = 0; msgAbrir(m);
  }
  window.addEventListener("ishop-config", () => { pintarMsgBanner(); msgRevisar(); });
  window.addEventListener("ishop-lim-listo", () => setTimeout(msgRevisar, 800));
  window.addEventListener("load", () => setTimeout(() => { pintarMsgBanner(); msgRevisar(); }, 1800));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { pintarMsgBanner(); msgRevisar(); } });


  /* ------------------------------ Aviso del día (general, para todos): arriba del inicio, sobre el mueble y el aviso de limpieza ------------------------------ */
  const AG_TXT0 = "Recuerden que no se puede vender iPhone Duo, Switch Up de 1 TB y de 2 TB.";
  const agLeer = () => {
    const raw = cfg().avisoG;
    if (raw === undefined) return { txt: AG_TXT0, ts: Date.parse("2026-12-17T19:00:00-06:00"), dias: 1, on: true };   // el aviso de hoy, hasta que lo cambies en Administración
    try { const g = JSON.parse(raw); return g && typeof g === "object" ? g : null; } catch (_) { return null; }
  };
  const agVigente = g => !!(g && g.on !== false && String(g.txt || "").trim() && (g.dias < 0 || Date.now() < (+g.ts || 0) + g.dias * 864e5));
  const agVence = g => g.dias < 0 ? "Hasta que lo quites" : "Vence " + fDia((+g.ts || 0) + g.dias * 864e5);
  const agCss = `
  .ag-host:empty{ display:none; }
  .ag-ban{ display:flex; align-items:flex-start; gap:12px; width:100%; margin:0 0 12px; padding:14px 15px; border:0; border-radius:20px; text-align:left; font:inherit; color:#fff; background:linear-gradient(135deg,#e5392e,#b3261e); box-shadow:0 10px 22px rgba(179,38,30,.28); }
  .ag-ban .ic{ flex:none; width:36px; height:36px; border-radius:50%; background:rgba(255,255,255,.22); display:grid; place-items:center; } .ag-ban .ic svg{ width:20px; height:20px; }
  .ag-ban small{ display:block; font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; opacity:.85; }
  .ag-ban b{ display:block; margin-top:2px; font-size:16px; line-height:1.35; font-weight:700; white-space:pre-wrap; word-break:break-word; }
  `;
  const agSt = document.createElement("style"); agSt.id = "agCss"; agSt.textContent = agCss; document.head.appendChild(agSt);
  function pintarAvisoG(solo) {
    (solo ? [solo] : Array.from(document.querySelectorAll(".ag-host"))).forEach(h => {
      h.innerHTML = ""; const g = agLeer(); if (!agVigente(g)) return;
      const b = document.createElement("div"); b.className = "ag-ban"; b.setAttribute("role", "alert");
      b.innerHTML = `<span class="ic">${IC.aviso}</span><span><small>Aviso del día</small><b></b></span>`; b.querySelector("b").textContent = g.txt; h.appendChild(b);
    });
  }
  window.addEventListener("ishop-config", () => pintarAvisoG());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pintarAvisoG(); });

  /* --- Administración → Aviso del día: texto, cuánto dura, prender / apagar --- */
  function abrirAvisoG() {
    const { body } = capa("Aviso del día", () => {});
    const g0 = agLeer() || { txt: "", dias: 1, on: false };
    const durs = [["-1", "Hasta que yo lo quite"], ["1", "1 día"], ["2", "2 días"], ["3", "3 días"], ["7", "7 días"]];
    body.innerHTML = `<div class="tg"><span class="t"><b>Mostrar el aviso</b><small>Sale arriba del inicio para todos</small></span><label class="sw"><input type="checkbox" id="agOn"><i></i></label></div>
      <label class="av-f">Mensaje</label><textarea class="pr-in ms-ta" id="agTxt" maxlength="300" placeholder="Escribe el aviso…"></textarea>
      <label class="av-f">Cuánto tiempo se queda</label><select class="pr-sel" id="agDur" style="width:100%">${durs.map(o => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select>
      <div class="pr-bt" style="margin-top:14px"><button type="button" id="agPrev">Vista previa</button><button type="button" class="go" id="agSave">Guardar y publicar</button></div>
      <p class="ad-note" id="agEst"></p>
      <p class="ad-note">Al guardar, los días empiezan a contar desde ese momento. Apagar el interruptor lo quita de todas las pantallas al instante.</p>`;
    const q = s => body.querySelector(s), on = q("#agOn"), tx = q("#agTxt"), du = q("#agDur"), est = q("#agEst");
    on.checked = g0.on !== false; tx.value = g0.txt || ""; du.value = String(g0.dias != null ? g0.dias : 1);
    if (!Array.from(du.options).some(o => o.value === du.value)) du.value = "1";
    const estado = () => { const g = agLeer(); est.textContent = agVigente(g) ? "Ahora se está mostrando. " + agVence(g) + "." : (g && g.txt ? "Ahora no se muestra (apagado o ya venció)." : "No hay aviso publicado."); };
    estado();
    on.addEventListener("change", () => { const g = agLeer() || { txt: tx.value.trim(), ts: Date.now(), dias: +du.value }; cfgSet({ avisoG: JSON.stringify(Object.assign({}, g, { on: on.checked })) }); pintarAvisoG(); estado(); });
    q("#agPrev").addEventListener("click", () => { const h = document.createElement("div"); h.className = "ag-host"; const t = tx.value.trim(); if (!t) { alert("Escribe el mensaje."); return; } const old = body.querySelector(".ag-prev"); if (old) old.remove(); h.classList.add("ag-prev"); body.insertBefore(h, q("#agPrev").parentNode); h.innerHTML = `<div class="ag-ban"><span class="ic">${IC.aviso}</span><span><small>Aviso del día</small><b></b></span></div>`; h.querySelector("b").textContent = t; });
    q("#agSave").addEventListener("click", () => {
      const t = tx.value.trim(); if (!t) { alert("Escribe el mensaje."); return; }
      cfgSet({ avisoG: JSON.stringify({ txt: t, ts: Date.now(), dias: +du.value, on: on.checked }) }); pintarAvisoG(); estado();
      if (typeof window.ishopSyncToast === "function") window.ishopSyncToast(true, "✓ Aviso publicado");
    });
  }

  /* --- Administración → Cotización: lista de gerentes que aparecen en "Autorización" (Asesores → Cotizaciones) --- */
  function cotGerentes() { try { const a = JSON.parse(cfg().cotAut || "[]"); return Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : []; } catch (_) { return []; } }
  function abrirCotizacion() {
    const { body } = capa("Cotización", () => {});
    const pinta = () => {
      const l = cotGerentes();
      body.innerHTML = `<div class="pr-c"><div class="pr-h"><div class="t"><b>Quién autoriza</b><small>Estos nombres salen como lista en Asesores → Cotizaciones → Autorización.</small></div></div>
        <div id="ctLista">${l.length ? l.map((n, i) => `<div class="tg"><span class="t"><b></b></span><button type="button" data-q="${i}" style="border:0;background:rgba(255,59,48,.14);color:#ff3b30;border-radius:10px;font:inherit;font-weight:700;padding:8px 12px">Quitar</button></div>`).join("") : `<p class="av-empty" style="padding:8px">Aún no hay nombres.</p>`}</div>
        <label class="av-f">Agregar</label><input class="pr-in" id="ctNom" maxlength="60" placeholder="Nombre completo del gerente">
        <div class="pr-bt"><button type="button" class="go" id="ctAdd">Agregar a la lista</button></div></div>
        <p class="ad-note">Se guarda para todos los teléfonos. Si la lista queda vacía, en Cotizaciones se escribe el nombre a mano.</p>`;
      body.querySelectorAll("#ctLista .t b").forEach((b, i) => { b.textContent = l[i]; });
      body.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { const n = cotGerentes(); n.splice(+b.dataset.q, 1); cfgSet({ cotAut: JSON.stringify(n) }); pinta(); }));
      body.querySelector("#ctAdd").addEventListener("click", () => { const v = body.querySelector("#ctNom").value.trim().replace(/\s+/g, " "); if (!v) return; const n = cotGerentes(); if (n.some(x => x.toLowerCase() === v.toLowerCase())) { alert("Ese nombre ya está en la lista."); return; } n.push(v); cfgSet({ cotAut: JSON.stringify(n) }); pinta(); });
    };
    pinta();
  }

  /* --- Administración → Contratos: desbloquear la captura de datos y los PDF en todos los teléfonos --- */
  function abrirContratos() {
    const { body } = capa("Contratos", () => window.removeEventListener("ishop-config", pinta));
    function pinta() {
      const on = cfg().contratosOk === true;
      body.innerHTML = `<div class="pr-c"><div class="pr-h"><div class="t"><b>${on ? "Contratos desbloqueados" : "Contratos bloqueados"}</b><small>${on ? "Todos pueden capturar datos, firmar y generar los PDF." : "Registros solo permite tomar las fotos."}</small></div></div>
        <div class="pr-bt"><button type="button" class="go" id="ctTog" ${on ? 'style="background:rgba(120,120,128,.16);color:inherit"' : ""}>${on ? "Volver a bloquear" : "Desbloquear contratos"}</button></div></div>
        <p class="ad-note">Aplica a todos los teléfonos al momento. No borra firmas, registros ni fotos. El formato de Trade In por cancelación siempre está abierto.</p>`;
      body.querySelector("#ctTog").addEventListener("click", () => { cfgSet({ contratosOk: !on }); pinta(); });
    }
    window.addEventListener("ishop-config", pinta); pinta();
  }

  /* --- Administración → Avisos: escribir, elegir personas, ver quién lo leyó --- */
  async function abrirAvisosAdmin() {
    let lista = [], sel = new Set(), onCfg = null;
    const { body } = capa("Avisos", () => window.removeEventListener("ishop-config", onCfg));
    const yoK = miClave(), yoN = nombreApp();
    body.innerHTML = `<p class="ad-note" style="margin:0 2px 12px">Escribe un aviso y elige a quién le sale. Solo lo pueden leer: no pueden responder.</p>
      <label class="pr-f" style="margin-top:0">Mensaje</label><textarea class="pr-in ms-ta" id="msTxt" placeholder="Escribe el aviso…"></textarea>
      <label class="pr-f">Cuánto tiempo se queda</label>
      <select class="pr-sel" id="msDur" style="width:100%">${[["0", "Una sola vez (se quita al leerlo)"], ["1", "1 día (lo pueden volver a abrir)"], ["3", "3 días (lo pueden volver a abrir)"], ["7", "7 días (lo pueden volver a abrir)"], ["-1", "Hasta que yo lo quite"]].map(o => `<option value="${o[0]}" ${o[0] === "3" ? "selected" : ""}>${o[1]}</option>`).join("")}</select>
      <label class="pr-f">Para quién</label><div id="msGr" class="pr-as" style="margin-bottom:10px"></div><div id="msPe"><p class="av-empty">Cargando…</p></div>
      <div class="pr-bt"><button type="button" id="msPrev">Vista previa</button><button type="button" class="go" id="msSend">Enviar aviso</button></div>
      <div class="pr-sec">Enviados</div><div id="msSent"></div>
      <p class="ad-note">“Volver a mostrar” hace que le salga otra vez a todos los que ya lo leyeron. “Quitar” lo borra de sus pantallas.</p>`;
    const q = s => body.querySelector(s);
    const personas = () => { const r = rolesLeer(), out = []; if (yoK) out.push({ k: yoK, n: "Yo · " + (yoN || "prueba"), yo: true }); visibles(lista).forEach(u => { if (u.k && u.k !== yoK && !out.some(z => z.k === u.k)) out.push({ k: u.k, n: u.n }); }); out.forEach(p => { p.r = ROLES.filter(x => (r[x[0]] || []).includes(p.k)).map(x => x[2]); }); return out; };
    const pintaPe = () => {
      const ps = personas(), r = rolesLeer(), otros = ps.filter(p => !p.yo);
      q("#msGr").innerHTML = [["todos", "Todos"]].concat(ROLES.map(x => [x[0], x[1]])).map(g => { const m = otros.filter(p => g[0] === "todos" || (r[g[0]] || []).includes(p.k)); const on = m.length && m.every(p => sel.has(p.k)); return `<button type="button" class="${on ? "on" : ""}" data-g="${g[0]}">${esc(g[1])} (${m.length})</button>`; }).join("");
      q("#msPe").innerHTML = (yoK ? "" : `<p class="ad-note" style="margin:0 2px 10px">Para probar el aviso en tu teléfono, pon tu nombre en Ajustes.</p>`) + ps.map(p => `<button type="button" class="ms-p ${sel.has(p.k) ? "on" : ""}" data-k="${esc(p.k)}"><span class="ck">✓</span><span class="t"><b>${esc(p.n)}</b>${p.yo ? `<small>Prueba: el aviso te sale a ti</small>` : p.r.length ? `<small>${esc(p.r.join(" · "))}</small>` : ""}</span></button>`).join("");
    };
    const pintaEnv = () => {
      const ms = msgsLeer(), V = cfg().msgV || {};
      q("#msSent").innerHTML = ms.length ? ms.map(m => { const base = msgBase(m), leyeron = (m.para || []).filter(k => (+(V[m.id] || {})[k] || 0) >= base), faltan = (m.para || []).filter(k => !leyeron.includes(k)), nm = k => (m.nm || {})[k] || k;
        return `<div class="pr-c"><div class="ms-q">${esc(m.txt)}</div>
          <div class="ms-m"><b>Para:</b> ${esc((m.para || []).map(nm).join(", "))}<br>${esc(fmtFecha(base))} · ${esc(msgDurTxt(m))}<br><b>Leído por ${leyeron.length} de ${(m.para || []).length}</b>${faltan.length && leyeron.length ? " · falta: " + esc(faltan.map(nm).join(", ")) : ""}</div>
          <div class="pr-bt"><button type="button" data-rv="${esc(m.id)}">Volver a mostrar</button><button type="button" data-qt="${esc(m.id)}" style="color:#e5392e">Quitar</button></div></div>`; }).join("") : `<p class="av-empty">Todavía no has enviado avisos.</p>`;
    };
    const guardar = arr => cfgSet({ msgs: JSON.stringify(arr.slice(0, 40)) });
    body.addEventListener("click", e => {
      const t = e.target; let b;
      if ((b = t.closest("[data-g]"))) { const r = rolesLeer(), m = personas().filter(p => !p.yo && (b.dataset.g === "todos" || (r[b.dataset.g] || []).includes(p.k))); const on = m.length && m.every(p => sel.has(p.k)); m.forEach(p => on ? sel.delete(p.k) : sel.add(p.k)); pintaPe(); }
      else if ((b = t.closest("[data-k]"))) { sel.has(b.dataset.k) ? sel.delete(b.dataset.k) : sel.add(b.dataset.k); pintaPe(); }
      else if (t.closest("#msPrev")) { const tx = q("#msTxt").value.trim(); if (!tx) { alert("Escribe el mensaje."); return; } msgAbrir({ id: "prev", txt: tx, de: "Administración", ts: Date.now(), dias: +q("#msDur").value, prev: true }); }
      else if (t.closest("#msSend")) {
        const tx = q("#msTxt").value.trim(); if (!tx) { alert("Escribe el mensaje."); return; } if (!sel.size) { alert("Elige al menos a una persona."); return; }
        const ps = personas(), nm = {}; sel.forEach(k => { const p = ps.find(z => z.k === k); nm[k] = p ? p.n.replace(/^Yo · /, "") : k; });
        const m = { id: "m" + Date.now().toString(36), ts: Date.now(), rv: 0, txt: tx, de: "Administración", para: Array.from(sel), nm, dias: +q("#msDur").value };
        const btn = q("#msSend"); btn.disabled = true; btn.textContent = "Enviando…";
        Promise.resolve(guardar([m].concat(msgsLeer()))).then(() => { btn.disabled = false; btn.textContent = "Enviar aviso"; q("#msTxt").value = ""; sel.clear(); pintaPe(); pintaEnv(); pintarMsgBanner(); msgRevisar(); if (typeof window.ishopSyncToast === "function") window.ishopSyncToast(true, "✓ Aviso enviado a " + m.para.length + (m.para.length === 1 ? " persona" : " personas")); });
      }
      else if ((b = t.closest("[data-rv]"))) { if (confirm("¿Volver a mostrar este aviso a todos los destinatarios?")) { guardar(msgsLeer().map(m => m.id === b.dataset.rv ? Object.assign({}, m, { rv: Date.now() }) : m)); pintaEnv(); pintarMsgBanner(); msgRevisar(); } }
      else if ((b = t.closest("[data-qt]"))) { if (confirm("¿Quitar este aviso de todas las pantallas?")) { guardar(msgsLeer().filter(m => m.id !== b.dataset.qt)); pintaEnv(); pintarMsgBanner(); } }
    });
    onCfg = () => pintaEnv(); window.addEventListener("ishop-config", onCfg);
    pintaPe(); pintaEnv();
    lista = await usuariosRaw(); pintaPe();
  }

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
