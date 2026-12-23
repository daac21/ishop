/* =====================================================================
   Récord de ventas — registro rápido de puntos por semana (dom a sáb)
   Los datos se guardan SOLO en este teléfono (localStorage). No se sincronizan.
   ===================================================================== */
(function () {
  const KEY = "ishop_record_v1";
  const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  // [id, nombre, puntos]
  const CATS = [
    { n: "Mac", c: ["#5183e5", "#4247d5"], it: [["mac", "Mac", 6], ["acc-mac", "Accesorio Mac", 3], ["ac-mac", "AppleCare Mac", 10], ["flg-mac", "For Life-Get Mac", 4]] },
    { n: "iPad", c: ["#ffb340", "#ff7a1a"], it: [["ipad", "iPad", 2], ["acc-ipad", "Accesorio iPad", 2], ["ac-ipad", "AppleCare iPad", 4], ["flg-ipad", "For Life-Get iPad", 4]] },
    { n: "iPhone", c: ["#4cd98a", "#1fa86a"], it: [["iphone", "iPhone", 2], ["acc-iphone", "Accesorio iPhone", 2], ["ac-ios", "AppleCare iOS", 4], ["switch", "Switch Up iOS", 4], ["flg-iphone", "For Life-Get iPhone", 4], ["buyback", "Buyback", 10]] },
    { n: "Watch (todas las series)", c: ["#8b7cf6", "#5856d6"], it: [["watch", "Watch", 2], ["acc-watch", "Accesorio Watch", 2], ["ac-watch", "AppleCare Watch", 4], ["flg-watch", "For Life-Get Watch", 4]] },
    { n: "Audio y otros", c: ["#ff6b8b", "#e0245e"], it: [["asesorias", "Asesorías", 4], ["bocinas", "Bocinas o Audífonos (N/A AirPods)", 3], ["airpods", "AirPods", 0], ["ac-airpods", "AppleCare AirPods, HomePod y Apple TV", 5]] },
  ];
  const ITEMS = {};
  CATS.forEach(c => c.it.forEach(x => { ITEMS[x[0]] = { n: x[1], p: x[2] }; }));

  const BKEY = "ishop_record_backup_v1";   // copia espejo: si la principal se dañara, se recupera de aquí
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || "{}"); if (d && typeof d === "object") return d; } catch (e) {}
    try { const b = JSON.parse(localStorage.getItem(BKEY) || "{}"); if (b && typeof b === "object") return b; } catch (e) {}
    return {};
  }
  function save(d) {
    const ks = Object.keys(d).sort();
    while (ks.length > 40) delete d[ks.shift()];
    try { const j = JSON.stringify(d); localStorage.setItem(KEY, j); localStorage.setItem(BKEY, j); } catch (e) {}
    try { programaSubida(20000); } catch (e) {}
  }
  window.ishopRecordItems = ITEMS;

  // Al anotar estos productos sale un menú para elegir el modelo. Las mismas filas salen en Gerencia → Reporte ventas.
  const MODELOS = {
    iphone: ["iPhone 18 Pro Max", "iPhone 18 Pro", "iPhone Duo", "iPhone 17 Pro Max", "iPhone 17 Pro", "iPhone 17", "iPhone 17e", "iPhone Air", "iPhone 16", "iPhone 15", "iPhone EOL."],
    watch: ["Watch Ultra 4", "Watch Ultra 3", "Watch Serie 12", "Watch Serie 12 + CELL", "Watch SE 3", "Watch SE 3 + CELL", "WATCH EOL."],
    mac: ["MacBook Neo", "MacBook Air", "MacBook Pro", "Mac mini", "iMac", "Mac Studio", "Estudio Display", "Mac EOL"],
    ipad: ["iPad Pro", "iPad Air M4", "iPad Air", "iPad 11", "iPad mini", "iPad EOL"],
  };
  window.ishopModelos = MODELOS;
  // Buyback = Trade In: se pregunta de qué equipo fue. [clave para el reporte, texto del botón]
  const BUYBACK = [["bb-iphone", "iPhone"], ["bb-ipad", "iPad"], ["bb-mac", "Mac"], ["bb-watch", "Apple Watch"]];
  // AppleCare de audio: de qué equipo fue (mismo orden que las comisiones de AC_AUDIO)
  const AC_EQUIPO = [["acm-airpods", "AirPods / Beats"], ["acm-homepod", "HomePod"], ["acm-tv", "Apple TV"]];
  const opciones = id => id === "buyback" ? BUYBACK : id === "ac-airpods" ? AC_EQUIPO : (MODELOS[id] || []).map(m => [m, m]);
  const nombreModelo = m => { const b = BUYBACK.concat(AC_EQUIPO).find(x => x[0] === m); return b ? b[1] : m; };

  /* Resumen de la semana para Administración → Puntos.
     Sube SOLO los totales de esta persona (7 números + conteos) a un documento por semana, con 1 escritura
     ~20 s después del último toque y solo si algo cambió. Lo anotado en el teléfono no se modifica ni se borra. */
  const UPKEY = "ishop_record_up_v1";
  let subT = null;
  function programaSubida(ms) { clearTimeout(subT); subT = setTimeout(subir, ms); }
  async function subir() {
    if (typeof window.ishopLimSet !== "function") return;
    const nom = miNombre(); if (!nom) return;
    const wk = key(weekStart(0)), log = load()[wk] || [], dia = [0, 0, 0, 0, 0, 0, 0], it = {}, md = {};
    log.forEach(e => { if (e && e.d >= 0 && e.d < 7) { dia[e.d] += e.p; (it[e.i] = it[e.i] || [0, 0, 0, 0, 0, 0, 0])[e.d]++; if (e.m) (md[e.m] = md[e.m] || [0, 0, 0, 0, 0, 0, 0])[e.d]++; } });
    const sig = JSON.stringify([wk, nom, dia, it, md]);
    try { if (localStorage.getItem(UPKEY) === sig) return; } catch (e) {}
    const k = norm(nom).replace(/ /g, "_"); if (!k) return;
    try { await window.ishopLimSet("puntos_" + wk, { [k]: { n: nom, dia, it: JSON.stringify(it), md: JSON.stringify(md), ts: Date.now() } }); try { localStorage.setItem(UPKEY, sig); } catch (e) {} } catch (e) {}
  }
  window.ishopRecordSubir = subir;   // botón "Actualizar" de Reporte ventas
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") subir(); });   // al salir de la app se manda lo pendiente
  setTimeout(() => programaSubida(0), 8000); setTimeout(() => programaSubida(0), 45000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") programaSubida(3000); });
  function weekStart(off) {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    t.setDate(t.getDate() - t.getDay() + off * 7);
    return t;
  }
  function key(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fmt(d) { return d.getDate() + " " + MESES[d.getMonth()]; }

  const css = `
  #recordBtn{ position:absolute; right:56px; top:calc(var(--safe-top) + 11px); height:38px; padding:0 16px 0 12px; border:none; border-radius:19px;
    display:flex; align-items:center; gap:7px; color:#fff; font:inherit; font-size:16px; font-weight:650; letter-spacing:-0.01em;
    background:linear-gradient(135deg,#5183e5,#4247d5); box-shadow:0 4px 12px rgba(66,71,213,.32), inset 0 1px 0 rgba(255,255,255,.25); }
  #recordBtn[hidden]{ display:none; }
  #recordBtn:active{ transform:scale(.95); }
  #recordBtn svg{ width:20px; height:20px; }
  .rc-wrap{ padding-bottom:8px; }
  .rc-week{ display:flex; align-items:center; gap:6px; margin:0 0 12px; }
  .rc-weeklabel{ flex:1; text-align:center; display:flex; flex-direction:column; }
  .rc-weeklabel strong{ font-size:17px; font-weight:700; }
  .rc-weeklabel span{ font-size:13px; color:var(--text-secondary); }
  .rc-arrow{ width:40px; height:40px; border:none; border-radius:12px; background:var(--surface); color:var(--accent); font-size:24px; line-height:1; border:1px solid var(--border); }
  .rc-stats{ display:grid; grid-template-columns:1.2fr 1fr; gap:10px; }
  .rc-stat{ border-radius:18px; padding:12px 14px; background:var(--surface); border:1px solid var(--border); }
  .rc-stat small{ display:block; font-size:13px; color:var(--text-secondary); }
  .rc-stat b{ display:block; font-size:34px; font-weight:750; letter-spacing:-0.03em; line-height:1.1; }
  .rc-stat.main{ background:linear-gradient(135deg,#5183e5,#4247d5); border:none; color:#fff; box-shadow:0 8px 20px rgba(66,71,213,.28); }
  .rc-stat.main small{ color:rgba(255,255,255,.85); }
  .rc-stat.dayc{ background:linear-gradient(135deg,#4cd98a,#1fa8a0); border:none; color:#fff; box-shadow:0 8px 20px rgba(31,168,160,.28); }
  .rc-stat.dayc small{ color:rgba(255,255,255,.88); }
  .rc-stat.dayc b{ color:#fff; }
  .rc-days{ display:flex; gap:5px; margin:12px 0 2px; }
  .rc-day{ flex:1; min-width:0; padding:7px 0 6px; border-radius:12px; border:1px solid var(--border); background:var(--surface); color:var(--text-secondary); font:inherit; font-size:12px; text-align:center; }
  .rc-day b{ display:block; font-size:16px; font-weight:650; color:var(--text); }
  .rc-day i{ display:block; font-style:normal; font-size:11px; min-height:14px; }
  .rc-day.today b{ text-decoration:underline; text-underline-offset:3px; }
  .rc-day.on{ background:linear-gradient(135deg,#5183e5,#4247d5); border-color:transparent; color:rgba(255,255,255,.85); }
  .rc-day.on b{ color:#fff; }
  .rc-cat{ display:flex; align-items:center; gap:8px; font-size:15px; font-weight:750; color:var(--c1); margin:20px 2px 9px; }
  .rc-cat::before{ content:""; width:5px; height:18px; border-radius:3px; background:linear-gradient(180deg,var(--c1),var(--c2)); }
  .rc-grid{ display:grid; grid-template-columns:1fr 1fr; gap:9px; }
  .rc-tile{ position:relative; text-align:left; min-height:68px; padding:11px 12px; border-radius:16px; background:color-mix(in srgb,var(--c1) 9%, var(--surface)); border:1px solid color-mix(in srgb,var(--c1) 35%, transparent);
    color:var(--text); font:inherit; display:flex; flex-direction:column; justify-content:space-between; gap:6px; -webkit-user-select:none; user-select:none; }
  .rc-tile:active{ transform:scale(.96); }
  .rc-n{ font-size:14px; font-weight:600; line-height:1.25; padding-right:28px; }
  .rc-p{ font-size:13px; font-weight:600; color:var(--c2); }
  .rc-c{ display:none; position:absolute; top:8px; right:8px; min-width:24px; height:24px; padding:0 7px; border-radius:12px; align-items:center; justify-content:center;
    font-size:13px; font-weight:800; color:var(--c2); background:#fff; box-shadow:0 2px 6px rgba(0,0,0,.2); }
  .rc-tile.has{ border-color:transparent; background:linear-gradient(135deg,var(--c1),var(--c2)); color:#fff; box-shadow:0 6px 16px color-mix(in srgb,var(--c2) 38%, transparent); }
  .rc-tile.has .rc-c{ display:flex; }
  .rc-tile.has .rc-n{ color:#fff; }
  .rc-tile.has .rc-p{ color:rgba(255,255,255,.9); }
  .rc-m{ display:none; position:absolute; right:8px; bottom:8px; width:40px; height:30px; border-radius:10px; align-items:center; justify-content:center;
    font-size:22px; font-weight:700; line-height:1; color:#fff; background:rgba(0,0,0,.28); box-shadow:inset 0 0 0 1px rgba(255,255,255,.12); -webkit-tap-highlight-color:transparent; }
  .rc-m:active{ background:rgba(0,0,0,.5); transform:scale(.92); }
  .rc-tile.has .rc-m{ display:flex; }
  .rc-tile.has{ min-height:76px; }
  .rc-tile.pop{ animation:rcPop .22s ease; }
  @keyframes rcPop{ 0%{ transform:scale(.94); } 60%{ transform:scale(1.03); } 100%{ transform:scale(1); } }
  .rc-com{ margin:0 0 10px; border-radius:16px; border:1px solid var(--border); background:var(--surface); overflow:hidden; }
  .rc-comhead{ display:flex; justify-content:space-between; align-items:center; width:100%; padding:12px 14px; border:none; background:none; color:var(--text); font:inherit; font-size:16px; font-weight:700; text-align:left; }
  .rc-comhead small{ display:block; font-size:12px; font-weight:500; color:var(--text-secondary); }
  .rc-comhead b{ text-align:right; font-size:22px; color:#1fa86a; }
  .rc-combody{ padding:0 12px 10px; }
  .rc-combody p{ margin:8px 0 0; font-size:12px; color:var(--text-secondary); }
  .rc-seg{ display:flex; gap:6px; margin-bottom:8px; }
  .rc-seg button{ flex:1; padding:8px 0; border-radius:10px; border:1px solid var(--border); background:none; color:var(--text-secondary); font:inherit; font-size:13px; }
  .rc-seg button.on{ background:#1fa86a; border-color:transparent; color:#fff; font-weight:700; }
  .rc-comtot{ text-align:center; margin:4px 0 8px; } .rc-comtot small{ display:block; color:var(--text-secondary); font-size:12px; } .rc-comtot b{ font-size:32px; }
  .rc-lin{ display:flex; align-items:center; gap:8px; padding:7px 0; border-top:1px solid var(--border); font-size:14px; }
  .rc-lin span{ flex:1; min-width:0; } .rc-lin span small{ display:block; font-size:11px; color:var(--text-secondary); }
  .rc-lin select{ max-width:46%; font:inherit; font-size:16px; padding:4px; border-radius:8px; border:1px solid var(--border); background:var(--surface); color:var(--text); }
  .rc-marcas{ margin:0 0 9px; } .rc-marcas:empty{ display:none; }
  .rc-marcas small{ display:block; font-size:12px; color:var(--text-secondary); margin:0 2px 6px; }
  .rc-marcas>div{ display:flex; flex-wrap:wrap; gap:6px; }
  .rc-marca{ display:flex; border-radius:12px; overflow:hidden; border:1px solid rgba(31,168,106,.5); }
  .rc-marca button{ border:none; background:none; color:var(--text); font:inherit; font-size:13px; font-weight:600; padding:9px 11px; }
  .rc-marca.has{ background:#1fa86a; } .rc-marca.has button{ color:#fff; }
  .rc-marca button+button{ background:rgba(0,0,0,.25); font-size:18px; padding:4px 12px; }
  .rc-hoja{ position:fixed; inset:0; z-index:100006; display:flex; align-items:flex-end; justify-content:center; background:rgba(0,0,0,.45); }
  .rc-hoja>div{ width:100%; max-width:480px; max-height:85%; overflow-y:auto; border-radius:22px 22px 0 0; background:var(--bg,#fff); color:var(--text); padding:16px 14px calc(env(safe-area-inset-bottom,0px) + 14px); box-sizing:border-box; }
  .rc-hoja h3{ margin:0 0 12px; font-size:17px; text-align:center; }
  .rc-ops{ display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .rc-ops button,.rc-cancel{ min-height:50px; border-radius:14px; border:1px solid var(--border); background:var(--surface); color:var(--text); font:inherit; font-size:15px; font-weight:650; padding:8px; }
  .rc-cancel{ width:100%; margin-top:10px; color:var(--text-secondary); }
  .rc-undobar{ position:sticky; bottom:calc(var(--safe-bottom) + 8px); margin-top:18px; z-index:5; }
  .rc-undo{ width:100%; padding:16px; border-radius:18px; border:none; font:inherit; font-size:16px; font-weight:750; color:#fff;
    background:linear-gradient(135deg,#ff9f0a,#ff3b30); box-shadow:0 10px 24px rgba(255,59,48,.38), inset 0 1px 0 rgba(255,255,255,.3); }
  .rc-undo:active{ transform:scale(.985); }
  .rc-undo.off{ color:var(--text-secondary); font-weight:500; background:var(--surface); border:1px solid var(--border); box-shadow:0 8px 22px rgba(0,0,0,.1); }
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  /* =====================================================================
     Mis comisiones — estimado con las tablas iShop de asesores (mar-2026).
     SOLO LEE lo anotado en Récord. Las marcas de accesorio iPhone y los modelos se guardan aparte:
     no dan puntos, no se suben y no cambian nada del récord.
     ===================================================================== */
  const COMKEY = "ishop_comision_v1";
  const MARCAS = [["case", "Funda, cubo u otro", 30], ["mica", "Mica", 30], ["airacc", "Acc. AirPods", 30]];
  const uno = v => [["", v]];
  const AC_AUDIO = [["AirPods / Beats", 30], ["HomePod", 50], ["Apple TV", 20]];
  const AC_IPAD = [["iPad", 50], ["iPad Pro", 100]];
  // producto: lista de [modelo, comisión]; el primero es el que se toma por defecto
  const TAB_ESP = {
    "mac": [["Air / mini / iMac", 175], ["MacBook Pro", 300], ["Mac Studio / iMac Pro", 500], ["MacBook Neo", 130]],
    "acc-mac": [["Laptop / iMac 24", 50], ["mini / Studio", 0]], "ac-mac": [["Mac", 150], ["MacBook Neo", 100]], "flg-mac": uno(0),
    "ipad": [["iPad / Air / mini", 30], ["iPad Pro", 50]], "acc-ipad": uno(50), "ac-ipad": AC_IPAD, "flg-ipad": uno(20),
    "iphone": uno(20), "acc-iphone": uno(0), "ac-ios": uno(100), "switch": uno(50), "flg-iphone": uno(20), "buyback": uno(100),
    "watch": [["Aluminio / SE", 30], ["Ultra / acero", 100]], "acc-watch": uno(50), "ac-watch": uno(50), "flg-watch": uno(30),
    "asesorias": uno(100),
    "bocinas": [["$1,000 a $3,000", 100], ["Más de $3,000", 150], ["AirPods Max", 100], ["HomePod", 50], ["Menos de $1,000", 0]],
    "airpods": [["Con iPhone / iPad Pro", 100], ["AirPods solos", 0], ["AirPods Max", 100]],
    "ac-airpods": AC_AUDIO,
  };
  function comLoad() {
    let c = {}; try { c = JSON.parse(localStorage.getItem(COMKEY) || "{}") || {}; } catch (e) {}
    c.marcas = c.marcas || {}; c.mod = c.mod || {};
    return c;
  }
  function comSave(c) { try { localStorage.setItem(COMKEY, JSON.stringify(c)); } catch (e) {} }
  const pesos = n => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const fechaDe = (off, d) => { const f = weekStart(off); f.setDate(f.getDate() + d); return f; };

  function comCalcula(periodo, off, day) {
    const c = comLoad(), log = load();
    const sel = fechaDe(off, day), q1 = sel.getDate() <= 15;
    let desde = sel, hasta = sel;
    if (periodo === "sem") { desde = fechaDe(off, 0); hasta = fechaDe(off, 6); }
    if (periodo === "qui") {
      desde = new Date(sel.getFullYear(), sel.getMonth(), q1 ? 1 : 16);
      hasta = new Date(sel.getFullYear(), sel.getMonth() + (q1 ? 0 : 1), q1 ? 15 : 0);
    }
    const a = key(desde), b = key(hasta), grupos = {}, ventas = [];
    let total = 0;
    const suma = (nombre, v) => { const g = grupos[nombre] || (grupos[nombre] = { n: 0, v: 0 }); g.n++; g.v += v; total += v; };
    Object.keys(log).sort().forEach(wk => {
      const ini = new Date(wk + "T00:00:00");
      (log[wk] || []).forEach(e => {
        const f = new Date(ini); f.setDate(f.getDate() + e.d);
        const k = key(f), ops = TAB_ESP[e.i];
        if (k < a || k > b || !ops) return;
        const eq = ["acm-airpods", "acm-homepod", "acm-tv"].indexOf(e.m);
        const m = ops[c.mod[e.t]] ? c.mod[e.t] : Math.max(0, eq), v = ops[m][1], nombre = ITEMS[e.i] ? ITEMS[e.i].n : e.i;
        if (ops.length > 1) { ventas.push({ t: e.t, nombre, f, ops, m, v }); total += v; }
        else if (v) suma(nombre, v);
      });
    });
    Object.keys(c.marcas).forEach(k => {
      if (k < a || k > b) return;
      MARCAS.forEach(x => { for (let n = 0; n < (c.marcas[k][x[0]] || 0); n++) suma("Con " + x[1], x[2]); });
    });
    return { total, grupos, ventas, q1, desde, hasta };
  }

  window.buildRecord = function buildRecord() {
    const wrap = document.createElement("div");
    wrap.className = "rc-wrap";
    let off = 0;
    let day = new Date().getDay();
    let comAbierto = false, comPer = "qui";

    wrap.innerHTML = `
      <div class="rc-com"></div>
      <button class="rc-team" type="button" style="display:block;width:100%;margin:0 0 12px;padding:16px;border:none;background:linear-gradient(135deg,#f0be48,#c98f1e);color:#1a1405;border-radius:16px;font:inherit;font-size:17px;font-weight:800;letter-spacing:.06em;text-align:center;box-shadow:0 8px 20px rgba(201,143,30,.32), inset 0 1px 0 rgba(255,255,255,.35)">RÉCORD DEL EQUIPO</button>
      <div class="rc-week">
        <button class="rc-arrow" data-w="-1" aria-label="Semana anterior">‹</button>
        <div class="rc-weeklabel"><strong class="rc-lbl"></strong><span class="rc-sub"></span></div>
        <button class="rc-arrow rc-next" data-w="1" aria-label="Semana siguiente">›</button>
      </div>
      <div class="rc-stats">
        <div class="rc-stat main"><small>Puntos de la semana</small><b class="rc-tot">0</b></div>
        <div class="rc-stat dayc"><small class="rc-daylbl">Hoy</small><b class="rc-day-tot">0</b></div>
      </div>
      <div class="rc-days"></div>
      ${CATS.map(c => `<div class="rc-cat" style="--c1:${c.c[0]};--c2:${c.c[1]}">${c.n}</div>${c.n === "iPhone" ? `<div class="rc-marcas"></div>` : ""}<div class="rc-grid" style="--c1:${c.c[0]};--c2:${c.c[1]}">${c.it.map(x =>
        `<button class="rc-tile" data-i="${x[0]}"><span class="rc-n">${x[1]}</span><span class="rc-p">+${x[2]} pts</span><span class="rc-c"></span><span class="rc-m" data-m="${x[0]}" role="button" aria-label="Quitar uno">−</span></button>`
      ).join("")}</div>`).join("")}
      <div class="rc-undobar"><button class="rc-undo off">Nada que deshacer</button></div>`;

    const $ = s => wrap.querySelector(s);
    $(".rc-team").addEventListener("click", () => navigate({ screen: "recordEquipo", title: "Récord del equipo" }));
    const lbl = $(".rc-lbl"), sub = $(".rc-sub"), tot = $(".rc-tot"), dayTot = $(".rc-day-tot"),
          dayLbl = $(".rc-daylbl"), daysEl = $(".rc-days"), nextBtn = $(".rc-next"), undo = $(".rc-undo");
    const tiles = Array.from(wrap.querySelectorAll(".rc-tile"));

    function pintaComision() {
      const r = comCalcula(comPer, off, day), c = comLoad(), hoy = comCalcula("dia", off, day);
      const marcasEl = $(".rc-marcas"), del = c.marcas[key(fechaDe(off, day))] || {};
      marcasEl.innerHTML = `<small>Accesorio iPhone que sí comisiona (sin puntos, cubo Apple no cuenta)</small><div>${MARCAS.map(x => {
        const n = del[x[0]] || 0;
        return `<span class="rc-marca${n ? " has" : ""}"><button type="button" data-marca="${x[0]}" data-s="1">${x[1]}${n ? " · " + n : ""}</button>${n ? `<button type="button" data-marca="${x[0]}" data-s="-1" aria-label="Quitar uno">−</button>` : ""}</span>`;
      }).join("")}</div>`;
      const caja = $(".rc-com");
      let html = `<button type="button" class="rc-comhead" data-com="1"><span>💰 Mis comisiones<small>Hoy ${pesos(hoy.total)}</small></span><b>${pesos(comCalcula("qui", off, day).total)}<small>quincena ${comAbierto ? "▲" : "▼"}</small></b></button>`;
      if (comAbierto) {
        const seg = (attr, val, lista) => `<div class="rc-seg">${lista.map(x => `<button type="button" ${attr}="${x[0]}" class="${x[0] === val ? "on" : ""}">${x[1]}</button>`).join("")}</div>`;
        html += `<div class="rc-combody">${seg("data-per", comPer, [["dia", "Día"], ["sem", "Semana"], ["qui", "Quincena"]])}
          <div class="rc-comtot"><small>${fmt(r.desde)}${comPer === "dia" ? "" : " – " + fmt(r.hasta)}</small><b>${pesos(r.total)}</b></div>
          ${Object.keys(r.grupos).map(n => `<div class="rc-lin"><span>${r.grupos[n].n} × ${n}</span><b>${pesos(r.grupos[n].v)}</b></div>`).join("")}
          ${r.ventas.map(v => `<div class="rc-lin"><span>${v.nombre}<small>${fmt(v.f)}</small></span><select data-mod="${v.t}">${v.ops.map((o, i) => `<option value="${i}"${i === v.m ? " selected" : ""}>${o[0]}</option>`).join("")}</select><b>${pesos(v.v)}</b></div>`).join("")}
          ${!r.total && !r.ventas.length ? `<div class="rc-lin"><span>Sin comisiones en este periodo.</span></div>` : ""}
          <p>Estimado bruto. ${comPer === "qui" ? "Se paga en el recibo del " + (r.q1 ? "30/31." : "15 del mes siguiente.") : ""}</p></div>`;
      }
      caja.innerHTML = html;
    }

    function update() {
      pintaComision();
      const start = weekStart(off);
      const log = load()[key(start)] || [];
      const per = [0, 0, 0, 0, 0, 0, 0];
      const cnt = {};
      let total = 0;
      log.forEach(e => {
        total += e.p;
        if (per[e.d] !== undefined) per[e.d] += e.p;
        if (e.d === day) cnt[e.i] = (cnt[e.i] || 0) + 1;
      });
      const end = new Date(start); end.setDate(end.getDate() + 6);
      lbl.textContent = fmt(start) + " – " + fmt(end);
      sub.textContent = off === 0 ? "Semana actual" : off === -1 ? "Semana pasada" : "Hace " + (-off) + " semanas";
      nextBtn.style.visibility = off < 0 ? "visible" : "hidden";
      tot.textContent = total;
      dayTot.textContent = per[day];
      dayLbl.textContent = (off === 0 && day === new Date().getDay()) ? "Hoy" : "Puntos del " + DIAS[day];

      const todayIdx = new Date().getDay();
      daysEl.innerHTML = "";
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(d.getDate() + i);
        const b = document.createElement("button");
        b.className = "rc-day" + (i === day ? " on" : "") + (off === 0 && i === todayIdx ? " today" : "");
        b.dataset.d = i;
        b.innerHTML = `${DIAS[i]}<b>${d.getDate()}</b><i>${per[i] ? per[i] : ""}</i>`;
        daysEl.appendChild(b);
      }

      tiles.forEach(t => {
        const n = cnt[t.dataset.i] || 0;
        t.classList.toggle("has", n > 0);
        t.querySelector(".rc-c").textContent = n;
      });

      if (log.length) {
        const last = log[log.length - 1];
        const nm = (ITEMS[last.i] ? ITEMS[last.i].n : last.i) + (last.m ? " · " + nombreModelo(last.m) : "");
        undo.textContent = "↶  Deshacer: " + nm + " (−" + last.p + ")";
        undo.classList.remove("off");
      } else {
        undo.textContent = "Nada que deshacer";
        undo.classList.add("off");
      }
    }

    function anota(id, t, modelo) {
      const d = load(), k = key(weekStart(off)), venta = { i: id, d: day, p: ITEMS[id].p, t: Date.now() };
      if (modelo) venta.m = modelo;
      (d[k] = d[k] || []).push(venta);
      save(d);
      update();
      t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
    }
    function eligeModelo(id, t, ops) {
      const h = document.createElement("div");
      h.className = "rc-hoja";
      h.innerHTML = `<div><h3>${id === "buyback" ? "¿De qué equipo fue el Trade In?" : id === "ac-airpods" ? "¿De qué fue el AppleCare?" : "¿Qué " + ITEMS[id].n + " vendiste?"}</h3>
        <div class="rc-ops">${ops.map((o, n) => `<button type="button" data-o="${n}">${o[1]}</button>`).join("")}</div>
        <button type="button" class="rc-cancel">Cancelar</button></div>`;
      h.addEventListener("click", e => {
        const b = e.target.closest("[data-o]");
        if (b) { h.remove(); anota(id, t, ops[+b.dataset.o][0]); }
        else if (e.target === h || e.target.closest(".rc-cancel")) h.remove();
      });
      document.body.appendChild(h);
    }

    wrap.addEventListener("change", e => {
      const s = e.target.closest("[data-mod]");
      if (!s) return;
      const c = comLoad(); c.mod[s.dataset.mod] = +s.value; comSave(c); update();
    });

    wrap.addEventListener("click", e => {
      const mk = e.target.closest("[data-marca]");
      if (mk) {
        const c = comLoad(), k = key(fechaDe(off, day)), o = c.marcas[k] || (c.marcas[k] = {});
        o[mk.dataset.marca] = Math.max(0, (o[mk.dataset.marca] || 0) + (+mk.dataset.s));
        comSave(c); update(); return;
      }
      if (e.target.closest("[data-com]")) { comAbierto = !comAbierto; update(); return; }
      const per = e.target.closest("[data-per]");
      if (per) { comPer = per.dataset.per; update(); return; }
      const mb = e.target.closest(".rc-m");
      if (mb) {   // "−": quita UNA venta de ese producto (la más reciente del día que estás viendo)
        e.stopPropagation();
        const id = mb.dataset.m, d = load(), k = key(weekStart(off)), arr = d[k] || [];
        let idx = -1;
        for (let n = arr.length - 1; n >= 0; n--) if (arr[n].i === id && arr[n].d === day) { idx = n; break; }
        if (idx >= 0) {
          arr.splice(idx, 1);
          if (!arr.length) delete d[k];
          save(d);
          update();
          const tl = mb.closest(".rc-tile"); tl.classList.remove("pop"); void tl.offsetWidth; tl.classList.add("pop");
        }
        return;
      }
      const t = e.target.closest(".rc-tile");
      if (t) {
        const it = ITEMS[t.dataset.i];
        if (!it) return;
        const ops = opciones(t.dataset.i);
        if (ops.length) eligeModelo(t.dataset.i, t, ops);
        else anota(t.dataset.i, t);
        return;
      }
      const dd = e.target.closest("[data-d]");
      if (dd) { day = +dd.dataset.d; update(); return; }
      const w = e.target.closest("[data-w]");
      if (w) {
        off = Math.min(0, off + (+w.dataset.w));
        if (off === 0) day = new Date().getDay();
        update();
        return;
      }
      if (e.target.closest(".rc-undo")) {
        const d = load(), k = key(weekStart(off));
        if (d[k] && d[k].length) {
          d[k].pop();
          if (!d[k].length) delete d[k];
          save(d);
          update();
        }
      }
    });

    update();
    return wrap;
  };

  /* =====================================================================
     Récord del equipo — datos de GERENCIA (hoja de Google), solo lectura.
     · Todos ven los puntos del ranking; SOLO tu propio nombre abre tu detalle y comparación.
     · Comparación: solo días ya cerrados (gerencia sube el día anterior); hoy no entra.
     · % Servicios: metas semanales calculadas con lo que TÚ anotas en Récord (se reinicia cada semana).
     · Una sola lectura de la hoja por visita y solo si la copia guardada tiene más de 1 hora.
       Nunca escribe ni modifica lo que anotas.
     ===================================================================== */
  const SHEET_ID_REAL = "1IZ-agdDv36efr-7rDDvY7bbEHT_srJfb7Tx_NlffbPo";
  const SHEET_HTML = "https://docs.google.com/spreadsheets/d/" + SHEET_ID_REAL + "/htmlview";
  const CSV_CACHE = "ishop_record_gerencia_csv_v1";
  const SYNCKEY = "ishop_record_sync_v1";   // último aviso de "actualizar ahora" ya atendido en este teléfono
  const CACHE_MIN = 60;   // minutos que dura la copia antes de volver a leer la hoja
  const EXCLUIDOS = ["fernando acuna"];
  const FUERA_RANKING = ["mari gonzalez"];   // aparece con sus puntos, pero NO participa en el ranking de vendedores
  // Paulina García (accesorios) funciona igual que Maricarmen: fuera del ranking y solo ella ve su registro
  const esPaulina = n => { n = norm(n); return /^paulina garcia\b/.test(n) || (/soto/.test(n) && /paulina|pau/.test(n)) || /^r\.? ?pau\b/.test(n); };
  // ¿Quien usa el teléfono es la Paulina de accesorios? (Administración → Usuarios → Accesorios). Otra Paulina (limpieza) no entra.
  const paulinaAccesorios = t => {
    if (t[1] && t[1].slice(0, 4) !== "garc") return false;
    try { const c = JSON.parse(localStorage.getItem("ishop_cfg") || "{}"), roles = c.roles ? JSON.parse(c.roles) : null; return !roles || !Array.isArray(roles.accesorios) || roles.accesorios.indexOf("paulina") >= 0; } catch (e) { return true; }
  };
  const esFuera = n => FUERA_RANKING.indexOf(norm(n)) >= 0 || esPaulina(n);

  const CONCEPTOS = ["mac", "accesorio para mac", "applecare mac", "ipad", "accesorio para ipad", "applecare ipad", "iphone", "accesorio para iphone",
    "applecare ios", "switch up ios", "iphone for life", "buyback", "watch (todas las series)", "accesorio para watch", "applecare watch",
    "for life (watch, ipad, mac)", "asesorias", "bocinas o audifonos (n/a airpods)", "airpods alambricos, inalambricos y pro", "applecare airpods, homepod y apple tv"];
  const MAPA = { "mac": 0, "acc-mac": 1, "ac-mac": 2, "ipad": 3, "acc-ipad": 4, "ac-ipad": 5, "iphone": 6, "acc-iphone": 7, "ac-ios": 8, "switch": 9,
    "flg-iphone": 10, "buyback": 11, "watch": 12, "acc-watch": 13, "ac-watch": 14, "flg-mac": 15, "flg-ipad": 15, "flg-watch": 15,
    "asesorias": 16, "bocinas": 17, "airpods": 18, "ac-airpods": 19 };

  // Metas semanales (imagen de gerencia). Porcentajes: sobre las piezas vendidas de su equipo base.
  const METAS_PCT = [
    { n: "AC+ iPhone", num: ["ac-ios"], den: ["iphone"], p: .5, base: "iPhones", eq: "iPhone", eqs: "iPhones", u: "AC+", con: "AppleCare+" },
    { n: "Switch Up!", num: ["switch"], den: ["iphone"], p: .25, base: "iPhones", eq: "iPhone", eqs: "iPhones", u: "Switch Up", con: "Switch Up" },
    { n: "iPhone For Life", num: ["flg-iphone"], den: ["iphone"], p: .2, base: "iPhones", eq: "iPhone", eqs: "iPhones", u: "For Life", con: "For Life" },
    { n: "Trade In", num: ["buyback"], den: ["iphone"], p: .1, base: "iPhones", eq: "iPhone", eqs: "iPhones", u: "Trade In", con: "Trade In" },
    { n: "AC+ Mac", num: ["ac-mac"], den: ["mac"], p: .5, base: "Macs", eq: "Mac", eqs: "Macs", u: "AC+", con: "AppleCare+" },
    { n: "AC+ iPad", num: ["ac-ipad"], den: ["ipad"], p: .5, base: "iPads", eq: "iPad", eqs: "iPads", u: "AC+", con: "AppleCare+", exc: "ge" },
    { n: "AC+ Watch", num: ["ac-watch"], den: ["watch"], p: .5, base: "Watch", eq: "Apple Watch", eqs: "Apple Watch", u: "AC+", con: "AppleCare+" },
    { n: "For Life (Mac, iPad, Watch)", num: ["flg-mac", "flg-ipad", "flg-watch"], den: ["mac", "ipad", "watch"], p: .2, base: "equipos (Mac, iPad, Watch)", eq: "equipo (Mac, iPad o Watch)", eqs: "equipos (Mac, iPad o Watch)", u: "For Life", con: "For Life" },
    { n: "AC+ AirPods", num: ["ac-airpods"], den: ["airpods"], p: .5, base: "AirPods", eq: "AirPods", eqs: "AirPods", u: "AC+", con: "AppleCare+" },
  ];

  const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; };

  function parseCSV(t) {
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; rows.push(row); row = []; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  function parseGerencia(csv) {
    const rows = parseCSV(csv);
    let semana = "";
    for (let i = 0; i < Math.min(rows.length, 8); i++) { const r = rows[i]; for (let j = 0; j < r.length - 1; j++) if (/^Q\d$/i.test(r[j]) && /^W\d+$/i.test(r[j + 1])) { semana = r[j + 1].toUpperCase(); break; } if (semana) break; }
    const personas = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (norm(r[3]) !== "mac" || !/^\d/.test(String(r[4] || "")) || !String(r[2] || "").trim()) continue;
      const nombre = String(r[2]).trim();
      if (/nombre asesor/i.test(nombre) || /^n\/a$/i.test(nombre) || EXCLUIDOS.indexOf(norm(nombre)) >= 0) continue;
      const filas = [];
      for (let k = i; k < rows.length && String(rows[k][3] || "").trim(); k++) {
        const x = rows[k], nm = norm(x[3]);
        let idx = CONCEPTOS.indexOf(nm); if (idx < 0) idx = filas.length;
        const d = []; for (let j = 5; j <= 11; j++) d.push(num(x[j]));
        const pp = num(x[4]), suma = d.reduce((a, b) => a + b, 0);
        const pts = String(x[13] || "").trim() !== "" ? num(x[13]) : suma * pp;
        filas.push({ c: String(x[3]).trim(), idx, pp, d, suma, pts });
      }
      const dia = [0, 0, 0, 0, 0, 0, 0];
      filas.forEach(f => f.d.forEach((v, n) => { dia[n] += v * f.pp; }));
      personas.push({ nombre, filas, total: filas.reduce((a, f) => a + f.pts, 0), dia, fuera: esFuera(nombre) });
    }
    return { semana, personas };
  }

  const ENDPOINTS = () => [
    "https://docs.google.com/spreadsheets/d/" + SHEET_ID_REAL + "/gviz/tq?tqx=out:csv&_=" + Date.now(),
    "https://docs.google.com/spreadsheets/d/" + SHEET_ID_REAL + "/export?format=csv&_=" + Date.now(),
  ];
  async function bajarCSV() {
    let ultimo;
    for (const u of ENDPOINTS()) {
      try {
        const r = await fetch(u, { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const t = await r.text();
        if (/<html/i.test(t.slice(0, 300))) throw new Error("sin acceso");
        if (parseGerencia(t).personas.length) return t;
        throw new Error("sin datos");
      } catch (e) { ultimo = e; }
    }
    throw ultimo || new Error("error");
  }

  // ¿Quién soy? Se deduce del nombre de Ajustes (con apodos). Solo ese nombre abre detalle.
  // Solo el administrador (Daniel Alvarado) ve el botón "Actualizar ahora" del récord del equipo
  function esAdminRecord() { const t = norm(miNombre()).split(" ").filter(Boolean); return (t[0] === "daniel" || t[0] === "dani") && (!t[1] || t[1].slice(0, 5) === "alvar"); }
  function miNombre() { try { return String((typeof ishopAjustes === "function" ? ishopAjustes().nombre : JSON.parse(localStorage.getItem("ishop_ajustes") || "{}").nombre) || "").trim(); } catch (e) { return ""; } }
  const APODOS = { lalo: "eduardo", dani: "daniel", ceci: "cecilia", montse: "montserrat", chucho: "jesus", kolaz: "@cc", kolitaz: "@cc", koli: "@cc", maricarmen: "mari" };
  function miClaveSheet(personas) {
    const t = norm(miNombre()).split(" ").filter(Boolean);
    if (!t.length) return null;
    let k = t[0];
    if (k === "carlos" && t[1]) { if (t[1][0] === "c") k = "@cc"; else if (t[1][0] === "p") k = "@cp"; }
    if (APODOS[k]) k = APODOS[k];
    const cand = personas.filter(p => {
      const pn = norm(p.nombre).split(" ");
      if (k === "paulina") return paulinaAccesorios(t) && esPaulina(p.nombre);
      if (k === "@cc") return pn[0] === "carlos" && pn[1] && pn[1][0] === "c";
      if (k === "@cp") return pn[0] === "carlos" && pn[1] && pn[1][0] === "p";
      if (norm(p.nombre) === t.join(" ")) return true;
      return pn[0] === k;
    });
    return cand.length === 1 ? cand[0].nombre : null;
  }

  // Lo anotado por mí (solo lectura): por producto y día de la semana actual
  function localLog() { return load()[key(weekStart(0))] || []; }
  function conteoLocal(hastaDia) {   // hastaDia: solo días < hastaDia (para comparar); undefined = todos
    const c = {};
    localLog().forEach(e => { if (hastaDia !== undefined && e.d >= hastaDia) return; (c[e.i] = c[e.i] || [0, 0, 0, 0, 0, 0, 0])[e.d] += 1; });
    return c;
  }
  const suma = (c, ids) => ids.reduce((a, id) => a + (c[id] ? c[id].reduce((x, y) => x + y, 0) : 0), 0);

  const css2 = `
  .rq{ min-height:100%; background:#0b0b0d; color:#f4f4f6; padding:14px 14px calc(var(--safe-bottom,0px) + 96px); font-family:-apple-system,system-ui,sans-serif; position:relative; }
  .rq h2{ margin:2px 0 4px; font-size:30px; font-weight:750; letter-spacing:-.02em; }
  .rq-live{ display:flex; align-items:center; gap:7px; font-size:13.5px; font-weight:600; color:#8a8a92; margin-bottom:14px; }
  .rq-live.off{ color:#ff9f0a; } .rq-live.err{ color:#ff6961; }
  .rq-seg{ display:flex; gap:8px; margin-bottom:16px; }
  .rq-seg button{ flex:1; padding:12px 0; border:none; border-radius:14px; font:inherit; font-size:16px; font-weight:650; background:#1b1b1f; color:#9a9aa2; }
  .rq-seg button.on{ background:#e8b43c; color:#1a1405; }
  .rq-lbl{ font-size:12px; font-weight:700; letter-spacing:.14em; color:#8a8a92; margin:0 2px 8px; }
  .rq-card{ display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:14px; margin-bottom:10px; border-radius:20px; background:#151518; border:1px solid #232328; color:inherit; font:inherit; }
  .rq-card.me{ border-color:rgba(232,180,60,.6); cursor:pointer; } .rq-card.me:active{ transform:scale(.985); }
  .rq-av{ flex:none; width:48px; height:48px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:750; color:#fff; }
  .rq-mid{ flex:1; min-width:0; }
  .rq-nm{ font-size:18px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:8px; }
  .rq-nm em{ font-style:normal; font-size:11px; font-weight:750; color:#1a1405; background:#e8b43c; padding:2px 7px; border-radius:8px; margin-left:6px; vertical-align:2px; }
  .rq-bar{ height:8px; border-radius:4px; background:#26262b; overflow:hidden; } .rq-bar b{ display:block; height:100%; border-radius:4px; }
  .rq-pts{ flex:none; text-align:right; } .rq-pts strong{ display:block; font-size:30px; font-weight:750; letter-spacing:-.03em; line-height:1; }
  .rq-pts span{ font-size:13px; color:#8a8a92; }
  .rq-hint{ font-size:12.5px; color:#8a8a92; margin:2px 4px 12px; text-align:center; }
  .rq-add{ position:sticky; bottom:calc(var(--safe-bottom,0px) + 10px); margin-top:14px; width:100%; padding:17px; border:none; border-radius:18px; font:inherit; font-size:17px; font-weight:750; color:#1a1405; background:linear-gradient(135deg,#f0be48,#c98f1e); box-shadow:0 10px 26px rgba(201,143,30,.35); }
  .rq-back{ border:none; background:none; color:#e8b43c; font:inherit; font-size:15px; font-weight:650; padding:0 0 10px; }
  .rq-hero{ display:grid; grid-template-columns:1.2fr 1fr; gap:10px; margin-bottom:14px; }
  .rq-hero div{ border-radius:18px; padding:12px 14px; background:linear-gradient(135deg,#5183e5,#4247d5); }
  .rq-hero div+div{ background:linear-gradient(135deg,#4cd98a,#1fa8a0); }
  .rq-hero small{ display:block; font-size:13px; opacity:.88; } .rq-hero b{ font-size:34px; font-weight:750; letter-spacing:-.03em; }
  .rq-scroll{ overflow-x:auto; border-radius:16px; border:1px solid #232328; background:#121215; }
  .rq-t{ border-collapse:collapse; width:100%; min-width:560px; font-size:13.5px; }
  .rq-t th{ padding:9px 6px; font-size:11.5px; font-weight:700; color:#8a8a92; text-align:center; background:#18181c; }
  .rq-t td{ padding:8px 6px; text-align:center; border-top:1px solid #1e1e23; color:#d8d8de; }
  .rq-t td:first-child,.rq-t th:first-child{ text-align:left; padding-left:12px; position:sticky; left:0; background:#121215; min-width:150px; font-weight:600; }
  .rq-t th:first-child{ background:#18181c; }
  .rq-t td.z{ color:#3d3d44; } .rq-t td.s{ font-weight:700; color:#fff; }
  .rq-t tr.tot td{ font-weight:750; color:#e8b43c; background:#18181c; }
  .rq-cmp{ margin-top:18px; padding:14px; border-radius:18px; background:#151518; border:1px solid #232328; }
  .rq-cmp h3{ margin:0 0 4px; font-size:17px; } .rq-cmp p{ margin:0 0 10px; font-size:13.5px; color:#8a8a92; }
  .rq-sum{ display:flex; gap:8px; margin-bottom:10px; } .rq-sum div{ flex:1; padding:10px; border-radius:14px; background:#1b1b1f; text-align:center; }
  .rq-sum small{ display:block; font-size:12px; color:#8a8a92; } .rq-sum b{ font-size:22px; }
  .rq-ok{ color:#32d74b; } .rq-bad{ color:#ff9f0a; }
  .rq-row{ padding:9px 0; border-top:1px solid #222227; font-size:14px; }
  .rq-row div{ display:flex; justify-content:space-between; gap:8px; } .rq-row small{ display:block; margin-top:3px; font-size:12.5px; color:#ff9f0a; }
  .rq-btn{ border:none; border-radius:12px; padding:11px 14px; font:inherit; font-size:14px; font-weight:650; background:#26262b; color:#f4f4f6; margin-top:8px; }
  .rq-msg{ padding:18px; border-radius:16px; background:#151518; color:#c9c9d0; font-size:14.5px; line-height:1.45; }
  .rq-frame{ position:absolute; left:0; right:0; top:0; bottom:0; width:100%; height:100%; border:0; background:#000; }
  .rq-meta{ padding:14px; margin-bottom:10px; border-radius:18px; background:#151518; border:1px solid #232328; }
  .rq-mh{ display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin-bottom:9px; }
  .rq-mh strong{ font-size:16.5px; } .rq-mh span{ font-size:14px; color:#c9c9d0; font-weight:650; }
  .rq-mt{ margin-top:8px; font-size:13.5px; color:#a9a9b2; line-height:1.35; } .rq-mt b{ color:#f4f4f6; }
  .rq-sec{ font-size:13px; font-weight:750; letter-spacing:.12em; color:#e8b43c; margin:18px 2px 8px; }
  `;
  const st2 = document.createElement("style"); st2.textContent = css2; document.head.appendChild(st2);

  const COLORES = ["#6c5ce7", "#d63384", "#2a9d8f", "#c9822b", "#4a6cf7", "#e0245e", "#1fa86a", "#8b5cf6", "#d97706", "#0ea5e9"];
  const colorDe = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORES[h % COLORES.length]; };
  const hace = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? "hace un momento" : m < 60 ? "hace " + m + " min" : m < 1440 ? "hace " + Math.round(m / 60) + " h" : "hace " + Math.round(m / 1440) + " d"; };
  const VERDE = "#32d74b", AMAR = "#e8b43c", ROJO = "#ff5a4d";

  window.buildRecordEquipo = function buildRecordEquipo() {
    const wrap = document.createElement("div");
    wrap.className = "rq";
    let datos = null, ts = 0, estado = "carga", modo = "sem", sel = null, original = false, actualizando = false, enCurso = false;

    function cargarCache() {
      try { const c = JSON.parse(localStorage.getItem(CSV_CACHE) || "null"); if (c && c.csv) { datos = parseGerencia(c.csv); ts = c.ts || 0; estado = "cache"; } } catch (e) {}
    }
    async function refrescar() {
      enCurso = true;
      try {
        const csv = await bajarCSV();
        datos = parseGerencia(csv); ts = Date.now(); estado = "ok";
        try { localStorage.setItem(CSV_CACHE, JSON.stringify({ csv, ts })); } catch (e) {}
      } catch (e) { estado = datos ? "cache" : "error"; }
      enCurso = false;
      pintar();
    }
    // Aviso de "actualizar ahora" del administrador: 1 lectura al abrir esta pantalla. Si hay un aviso nuevo, esta persona vuelve a leer la hoja (una vez).
    async function revisaSync() {
      if (typeof window.ishopLimGet !== "function") return;
      try {
        const d = await window.ishopLimGet("record_sync");
        if (d && d.ts && String(d.ts) !== localStorage.getItem(SYNCKEY)) { try { localStorage.setItem(SYNCKEY, String(d.ts)); } catch (e) {} if (!enCurso) await refrescar(); }
      } catch (e) {}
    }
    // El administrador toca "Actualizar ahora": lee la hoja y deja 1 aviso para todos los teléfonos
    async function actualizarParaTodos() {
      await refrescar();
      if (estado !== "ok" || typeof window.ishopLimSet !== "function") return;
      try { localStorage.setItem(SYNCKEY, String(ts)); } catch (e) {}
      try { await window.ishopLimSet("record_sync", { ts, por: miNombre() }); } catch (e) {}
    }
    function estadoHTML() {
      if (estado === "ok" || (estado === "cache" && ts && Date.now() - ts < CACHE_MIN * 60000)) return `<div class="rq-live">Datos de gerencia · actualizados ${hace(ts)}</div>`;
      if (estado === "cache") return `<div class="rq-live off">Datos de gerencia de ${ts ? hace(ts) : "antes"} (sin conexión)</div>`;
      if (estado === "error") return `<div class="rq-live err">No se pudo leer la hoja de gerencia</div>`;
      return `<div class="rq-live off">Cargando…</div>`;
    }

    function pintarRanking() {
      const yo = miClaveSheet(datos.personas);
      const lista = datos.personas.filter(p => !p.fuera).sort((a, b) => b.total - a.total), esp = datos.personas.find(p => p.fuera && p.nombre === yo);
      const max = Math.max(1, ...lista.map(p => p.total)), n = lista.length;
      wrap.innerHTML = `<h2>${esc(datos.semana || "Semana")} · Semana actual</h2>${estadoHTML()}
        <div class="rq-seg"><button data-m="sem" class="${modo === "sem" ? "on" : ""}">Semana</button><button data-m="srv" class="${modo === "srv" ? "on" : ""}">% Servicios</button></div>
        ${modo === "srv" ? serviciosHTML() : `<div class="rq-lbl">RANKING</div>
        ${lista.map((p, i) => { const col = i < 2 ? VERDE : i >= n - 2 ? ROJO : AMAR, mine = p.nombre === yo;
          return `<${mine ? "button" : "div"} class="rq-card ${mine ? "me" : ""}" ${mine ? `data-p="${esc(p.nombre)}"` : ""}><span class="rq-av" style="background:${colorDe(p.nombre)}">${esc(p.nombre[0].toUpperCase())}</span>
          <span class="rq-mid"><div class="rq-nm">${esc(p.nombre)}${mine ? "<em>Tú</em>" : ""}</div><div class="rq-bar"><b style="width:${Math.max(3, p.total / max * 100)}%;background:${col}"></b></div></span>
          <span class="rq-pts"><strong>${p.total}</strong><span>pts</span></span></${mine ? "button" : "div"}>`; }).join("")}
        ${esp ? `<div class="rq-lbl" style="margin-top:14px">TU REGISTRO · NO ENTRA AL RANKING</div><button class="rq-card me" data-p="${esc(esp.nombre)}"><span class="rq-av" style="background:${colorDe(esp.nombre)}">${esc(esp.nombre[0].toUpperCase())}</span><span class="rq-mid"><div class="rq-nm">${esc(esp.nombre)}<em>Tú</em></div></span><span class="rq-pts"><strong>${esp.total}</strong><span>pts</span></span></button>` : ""}
        <div class="rq-hint">${yo ? "Toca tu nombre para ver tu detalle y comparar." : "No identifiqué tu nombre en la hoja. Revisa que tu nombre en Ajustes sea el de siempre."}</div>`}
        <button class="rq-add" data-go="1">＋ Agregar mis ventas de hoy</button>
        ${esAdminRecord() ? `<button class="rq-add" data-upd="1" ${actualizando ? "disabled" : ""} style="margin-top:10px;background:rgba(120,120,128,.18);color:inherit;box-shadow:none">${actualizando ? "Actualizando…" : "↻ Actualizar ahora"}</button>` : ""}`;
    }

    // ---------- % Servicios: metas semanales con lo que yo anoto ----------
    function pctCard(m, c) {
      const A = suma(c, m.num), B = suma(c, m.den), rate = B ? A / B : 0, p = m.p, pc = Math.round(p * 100);
      // Cada seguro/programa nuevo va pegado a un equipo nuevo: sube el numerador Y el total.
      // Faltantes = (Meta*Total - Actuales) / (1 - Meta), redondeado hacia arriba; nunca negativo.
      const x = (p * B - A) / (1 - p);
      const needMin = Math.max(0, Math.ceil(x - 1e-9));
      const needExc = m.exc === "ge" ? needMin : (x < 0 ? 0 : Math.floor(x + 1e-9) + 1);
      const okMin = B > 0 && A >= p * B - 1e-9, okExc = B > 0 && (m.exc === "ge" ? okMin : A > p * B + 1e-9);
      const frac = Math.min(1, B ? rate / p : 0), col = okExc ? "#ffd60a" : okMin ? VERDE : frac >= .5 ? AMAR : ROJO;
      const fr = n => `<b>${n}</b> ${n === 1 ? esc(m.eq) : esc(m.eqs)} con ${esc(m.con)}`;
      let txt;
      if (!B) txt = `Aún no hay ${esc(m.base)} vendidos esta semana.`;
      else if (okExc) txt = `🏆 <b>Excelente</b> · pasaste el ${pc}%.`;
      else if (okMin) txt = `✓ Mínimo logrado. Para Excelente (más de ${pc}%) te falta vender ${fr(needExc)}.`;
      else txt = `Te falta vender ${fr(needMin)} para llegar al ${pc}%.`;
      return `<div class="rq-meta"><div class="rq-mh"><strong>${esc(m.n)}</strong><span>${Math.round(rate * 100)}% de ${pc}%</span></div>
        <div class="rq-bar"><b style="width:${Math.max(B ? 3 : 0, frac * 100)}%;background:${col}"></b></div>
        <div class="rq-mt">${A} ${esc(m.u)} de ${B} ${esc(m.base)} · ${txt}</div></div>`;
    }
    function serviciosHTML() {
      const c = conteoLocal();
      return `<div class="rq-hint" style="margin-top:0">Calculado con lo que anotas en Récord esta semana. Se reinicia solo cada semana.</div>
        <div class="rq-sec" style="margin-top:6px">PORCENTAJES</div>${METAS_PCT.map(m => pctCard(m, c)).join("")}`;
    }

    // ---------- Detalle propio ----------
    function tabla(p) {
      const D = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
      return `<div class="rq-scroll"><table class="rq-t"><thead><tr><th>Concepto</th><th>Pts</th>${D.map(d => `<th>${d}</th>`).join("")}<th>Suma</th><th>Puntos</th></tr></thead><tbody>
        ${p.filas.map(f => `<tr><td>${esc(f.c)}</td><td class="${f.pp ? "" : "z"}">${f.pp}</td>${f.d.map(v => `<td class="${v ? "" : "z"}">${v || "·"}</td>`).join("")}<td class="s">${f.suma}</td><td class="s">${f.pts}</td></tr>`).join("")}
        <tr class="tot"><td>Total</td><td></td>${p.dia.map(v => `<td>${v || "·"}</td>`).join("")}<td></td><td>${p.total}</td></tr></tbody></table></div>`;
    }
    function comparacion(p) {
      const hoy = new Date().getDay(), D = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
      if (hoy === 0) return `<div class="rq-cmp"><h3>Gerencia vs. lo que anotas</h3><p>Hoy es el primer día de la semana: gerencia sube los datos al día siguiente, así que la comparación empieza mañana.</p></div>`;
      const cl = conteoLocal(hoy), idxs = new Set();
      p.filas.forEach(f => idxs.add(f.idx)); Object.keys(cl).forEach(id => { if (MAPA[id] != null) idxs.add(MAPA[id]); });
      let ptsL = 0; localLog().forEach(e => { if (e.d < hoy) ptsL += e.p || 0; });
      const ptsG = p.filas.reduce((a, f) => a + f.d.slice(0, hoy).reduce((x, y) => x + y, 0) * f.pp, 0);
      const filas = [...idxs].sort((a, b) => a - b).map(i => {
        const g = p.filas.find(f => f.idx === i) || { d: [0, 0, 0, 0, 0, 0, 0], c: CONCEPTOS[i] }, l = [0, 0, 0, 0, 0, 0, 0];
        Object.keys(cl).forEach(id => { if (MAPA[id] === i) cl[id].forEach((v, n) => { l[n] += v; }); });
        let sg = 0, sl = 0; const difs = [];
        for (let n = 0; n < hoy; n++) { sg += g.d[n]; sl += l[n]; if (g.d[n] !== l[n]) difs.push(D[n] + ": tú " + l[n] + " · gerencia " + g.d[n]); }
        return (sg || sl) ? { nombre: g.c, sg, sl, difs } : null;
      }).filter(Boolean);
      const bien = filas.filter(f => !f.difs.length).length, mal = filas.length - bien, dif = ptsL - ptsG;
      return `<div class="rq-cmp"><h3>Gerencia vs. lo que anotas</h3><p>Días cerrados (${D[0]} a ${D[hoy - 1]}). El día de hoy no entra porque gerencia lo sube después. No cambia nada de lo que registraste.</p>
        <div class="rq-sum"><div><small>Gerencia</small><b>${ptsG}</b></div><div><small>Tú anotas</small><b>${ptsL}</b></div><div><small>Diferencia</small><b class="${dif ? "rq-bad" : "rq-ok"}">${dif > 0 ? "+" : ""}${dif}</b></div></div>
        <div style="font-size:14px;margin-bottom:6px"><span class="rq-ok">✓ ${bien} coinciden</span> · <span class="${mal ? "rq-bad" : "rq-ok"}">${mal ? "⚠ " + mal + " con diferencia" : "sin diferencias"}</span></div>
        ${filas.map(f => `<div class="rq-row"><div><span>${f.difs.length ? "⚠" : "✓"} ${esc(f.nombre)}</span><b>${f.sl} / ${f.sg}</b></div>${f.difs.length ? `<small>${esc(f.difs.join("  ·  "))}</small>` : ""}</div>`).join("") || `<div class="rq-row">Aún no hay ventas en días cerrados.</div>`}
        <p style="margin:10px 0 0">Formato: tú / gerencia.</p></div>`;
    }
    function pintarPersona(p) {
      const hoy = new Date().getDay();
      let ptsHoy = 0; localLog().forEach(e => { if (e.d === hoy) ptsHoy += e.p || 0; });
      wrap.innerHTML = `<button class="rq-back" data-back="1">‹ Ranking</button>
        <h2>${esc(p.nombre)}</h2>${estadoHTML()}
        <div class="rq-hero"><div><small>Puntos de la semana (gerencia)</small><b>${p.total}</b></div><div><small>Hoy (lo que anotas)</small><b>${ptsHoy}</b></div></div>
        ${tabla(p)}${comparacion(p)}`;
    }
    function pintarOriginal() {
      wrap.innerHTML = `<button class="rq-back" data-back="1">‹ Volver</button><a href="${SHEET_HTML}" target="_blank" rel="noopener" style="float:right;color:#e8b43c;font-weight:600;text-decoration:none;font-size:14px">Abrir en Sheets ↗</a>
        <div style="position:relative;height:75vh;border-radius:14px;overflow:hidden"><iframe class="rq-frame" src="${SHEET_HTML}" title="Hoja de gerencia"></iframe></div>`;
    }

    function pintar() {
      const y = wrap.scrollTop;
      if (original) { if (!wrap.querySelector(".rq-frame")) pintarOriginal(); return; }
      if (!datos) {
        wrap.innerHTML = `<h2>Récord del equipo</h2>${estadoHTML()}${estado === "error" ? `<div class="rq-msg">No pude leer los datos de gerencia (la hoja debe estar compartida como "cualquiera con el enlace puede ver").<br><button class="rq-btn" data-retry="1">Reintentar</button></div>` : ""}
          <div class="rq-sec">% SERVICIOS</div>${serviciosHTML()}`;
        return;
      }
      const yo = miClaveSheet(datos.personas), p = sel && sel === yo && datos.personas.find(x => x.nombre === sel);
      if (p) pintarPersona(p); else { sel = null; pintarRanking(); }
      wrap.scrollTop = y;
    }

    wrap.addEventListener("click", e => {
      const t = e.target; let b;
      if ((b = t.closest("[data-m]"))) { modo = b.dataset.m; pintar(); }
      else if (t.closest("[data-back]")) { if (original) original = false; else sel = null; wrap.innerHTML = ""; pintar(); }
      else if (t.closest("[data-go]")) navigate({ screen: "record", title: "Récord" });
      else if (t.closest("[data-upd]")) { if (!actualizando && esAdminRecord()) { actualizando = true; pintar(); actualizarParaTodos().finally(() => { actualizando = false; pintar(); }); } }
      else if (t.closest("[data-retry]")) { estado = "carga"; pintar(); refrescar(); }
      else if ((b = t.closest("[data-p]"))) { sel = b.dataset.p; pintar(); wrap.scrollTop = 0; const s = document.getElementById("screens"); if (s) s.scrollTop = 0; }
    });

    cargarCache(); pintar();
    // Una sola lectura por visita, y solo si no hay copia o ya pasó más de 1 hora desde la última
    if (!datos || !ts || Date.now() - ts > CACHE_MIN * 60000) refrescar();
    revisaSync();
    return wrap;
  };

  /* Solo lectura para el check-list de especialistas: AppleCare por día (dom–sáb) de una persona, tomado de la hoja del récord del equipo. */
  window.ishopRecordAC = async function (quien) {
    let c = null; try { c = JSON.parse(localStorage.getItem(CSV_CACHE) || "null"); } catch (e) {}
    if (!c || !c.csv || (Date.now() - (c.ts || 0)) > CACHE_MIN * 60000) {
      try { const csv = await bajarCSV(); c = { csv, ts: Date.now() }; try { localStorage.setItem(CSV_CACHE, JSON.stringify(c)); } catch (e) {} } catch (e) {}
    }
    if (!c || !c.csv) return null;
    const d = parseGerencia(c.csv), ps = d.personas, nm = x => norm(x.nombre);
    const p = quien === "maricarmen"
      ? ps.find(x => /mari ?gonzalez|maricarmen/.test(nm(x)))
      : (ps.find(x => /soto/.test(nm(x)) && /paulina|pau/.test(nm(x))) || ps.find(x => /^r\.? ?pau\b/.test(nm(x))) || ps.find(x => nm(x).split(" ")[0] === "paulina"));
    if (!p) return { nombre: "", semana: d.semana, ac: null };
    const ac = [0, 0, 0, 0, 0, 0, 0];
    p.filas.forEach(f => { if ([2, 5, 8, 14, 19].indexOf(f.idx) >= 0) f.d.forEach((v, n) => { ac[n] += v; }); });
    return { nombre: p.nombre, semana: d.semana, ac };
  };

  /* Administración → Puntos: todos los vendedores de la semana (incluye a quienes no entran al ranking).
     Lee la misma hoja y usa la misma copia guardada (1 h). Con forzar=true pide la hoja de nuevo. Nunca escribe nada. */
  window.ishopRecordTodos = async function (forzar) {
    let c = null; try { c = JSON.parse(localStorage.getItem(CSV_CACHE) || "null"); } catch (e) {}
    let sinConexion = false;
    if (forzar || !c || !c.csv || (Date.now() - (c.ts || 0)) > CACHE_MIN * 60000) {
      try { const csv = await bajarCSV(); c = { csv, ts: Date.now() }; try { localStorage.setItem(CSV_CACHE, JSON.stringify(c)); } catch (e) {} } catch (e) { sinConexion = true; }
    }
    if (!c || !c.csv) return null;
    const d = parseGerencia(c.csv);
    return { semana: d.semana, personas: d.personas, ts: c.ts || 0, sinConexion };
  };
})();
