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
  }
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
  .rc-undobar{ position:sticky; bottom:calc(var(--safe-bottom) + 8px); margin-top:18px; z-index:5; }
  .rc-undo{ width:100%; padding:16px; border-radius:18px; border:none; font:inherit; font-size:16px; font-weight:750; color:#fff;
    background:linear-gradient(135deg,#ff9f0a,#ff3b30); box-shadow:0 10px 24px rgba(255,59,48,.38), inset 0 1px 0 rgba(255,255,255,.3); }
  .rc-undo:active{ transform:scale(.985); }
  .rc-undo.off{ color:var(--text-secondary); font-weight:500; background:var(--surface); border:1px solid var(--border); box-shadow:0 8px 22px rgba(0,0,0,.1); }
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  window.buildRecord = function buildRecord() {
    const wrap = document.createElement("div");
    wrap.className = "rc-wrap";
    let off = 0;
    let day = new Date().getDay();

    wrap.innerHTML = `
      <button class="rc-team" type="button" style="display:flex;align-items:center;justify-content:space-between;width:100%;margin:0 0 12px;padding:14px 16px;border:1px solid rgba(217,184,108,.45);background:rgba(217,184,108,.10);color:inherit;border-radius:16px;font:inherit;font-size:16px;font-weight:650;text-align:left">
        <span>Récord del equipo<small style="display:block;font-size:12.5px;font-weight:500;opacity:.65;margin-top:2px">Tabla de todos · se actualiza sola</small></span><span style="font-size:22px;opacity:.6">›</span>
      </button>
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
      ${CATS.map(c => `<div class="rc-cat" style="--c1:${c.c[0]};--c2:${c.c[1]}">${c.n}</div><div class="rc-grid" style="--c1:${c.c[0]};--c2:${c.c[1]}">${c.it.map(x =>
        `<button class="rc-tile" data-i="${x[0]}"><span class="rc-n">${x[1]}</span><span class="rc-p">+${x[2]} pts</span><span class="rc-c"></span><span class="rc-m" data-m="${x[0]}" role="button" aria-label="Quitar uno">−</span></button>`
      ).join("")}</div>`).join("")}
      <div class="rc-undobar"><button class="rc-undo off">Nada que deshacer</button></div>`;

    const $ = s => wrap.querySelector(s);
    $(".rc-team").addEventListener("click", () => navigate({ screen: "recordEquipo", title: "Récord del equipo" }));
    const lbl = $(".rc-lbl"), sub = $(".rc-sub"), tot = $(".rc-tot"), dayTot = $(".rc-day-tot"),
          dayLbl = $(".rc-daylbl"), daysEl = $(".rc-days"), nextBtn = $(".rc-next"), undo = $(".rc-undo");
    const tiles = Array.from(wrap.querySelectorAll(".rc-tile"));

    function update() {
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
        const nm = ITEMS[last.i] ? ITEMS[last.i].n : last.i;
        undo.textContent = "↶  Deshacer: " + nm + " (−" + last.p + ")";
        undo.classList.remove("off");
      } else {
        undo.textContent = "Nada que deshacer";
        undo.classList.add("off");
      }
    }

    wrap.addEventListener("click", e => {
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
        const d = load(), k = key(weekStart(off));
        (d[k] = d[k] || []).push({ i: t.dataset.i, d: day, p: it.p, t: Date.now() });
        save(d);
        update();
        t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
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
     Récord del equipo — datos de GERENCIA (hoja de Google) dentro de la app.
     · Ranking como la primera pantalla; cada persona = una pestaña con su tabla.
     · "Comparar": lo que gerencia tiene de ti vs. lo que tú anotas aquí (solo lectura:
       NUNCA modifica ni borra lo que anotaste).
     ===================================================================== */
  const SHEET_HTML = "https://docs.google.com/spreadsheets/d/1IZ-agdDv36efr-7rDDvY7bbEHT_srJfb7Tx_NlffbPo/htmlview";
  const SHEET_ID_REAL = "1IZ-agdDv36efr-7rDDvY7bbEHT_srJfb7Tx_NlffbPo";
  const CSV_CACHE = "ishop_record_gerencia_csv_v1";
  const YO_KEY = "ishop_record_yo_v1";

  const CONCEPTOS = ["mac", "accesorio para mac", "applecare mac", "ipad", "accesorio para ipad", "applecare ipad", "iphone", "accesorio para iphone",
    "applecare ios", "switch up ios", "iphone for life", "buyback", "watch (todas las series)", "accesorio para watch", "applecare watch",
    "for life (watch, ipad, mac)", "asesorias", "bocinas o audifonos (n/a airpods)", "airpods alambricos, inalambricos y pro", "applecare airpods, homepod y apple tv"];
  // id del récord local -> posición del concepto en la hoja de gerencia
  const MAPA = { "mac": 0, "acc-mac": 1, "ac-mac": 2, "ipad": 3, "acc-ipad": 4, "ac-ipad": 5, "iphone": 6, "acc-iphone": 7, "ac-ios": 8, "switch": 9,
    "flg-iphone": 10, "buyback": 11, "watch": 12, "acc-watch": 13, "ac-watch": 14, "flg-mac": 15, "flg-ipad": 15, "flg-watch": 15,
    "asesorias": 16, "bocinas": 17, "airpods": 18, "ac-airpods": 19 };
  const PRINCIPALES = [["Mac", 0], ["iPad", 3], ["iPhone", 6], ["Buyback", 11], ["Watch", 12]];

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

  // Convierte la hoja (CSV) en { semana, personas:[{nombre, filas:[{c,idx,pp,d[7],suma,pts}], total, dia[7]}] }
  function parseGerencia(csv) {
    const rows = parseCSV(csv);
    let semana = "";
    for (let i = 0; i < Math.min(rows.length, 8); i++) { const r = rows[i]; for (let j = 0; j < r.length - 1; j++) if (/^Q\d$/i.test(r[j]) && /^W\d+$/i.test(r[j + 1])) { semana = r[j + 1].toUpperCase(); break; } if (semana) break; }
    const personas = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (norm(r[3]) !== "mac" || !/^\d/.test(String(r[4] || "")) || !String(r[2] || "").trim()) continue;
      const nombre = String(r[2]).trim();
      if (/nombre asesor/i.test(nombre) || /^n\/a$/i.test(nombre)) continue;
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
      personas.push({ nombre, filas, total: filas.reduce((a, f) => a + f.pts, 0), dia });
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

  function miNombre() { try { return String((typeof ishopAjustes === "function" ? ishopAjustes().nombre : JSON.parse(localStorage.getItem("ishop_ajustes") || "{}").nombre) || "").trim(); } catch (e) { return ""; } }
  function esYo(nombre) {
    let yo = ""; try { yo = localStorage.getItem(YO_KEY) || ""; } catch (e) {}
    if (yo) return norm(yo) === norm(nombre);
    const a = norm(miNombre()), b = norm(nombre);
    if (!a) return false;
    if (a === b) return true;
    const pa = a.split(" "), pb = b.split(" ");
    return pa.length > 1 && pb.length > 1 ? (pa[0] === pb[0] && pa[1] === pb[1]) : false;
  }
  function yoPorPrimerNombre(personas) {
    let yo = ""; try { yo = localStorage.getItem(YO_KEY) || ""; } catch (e) {}
    if (yo) return;
    const a = norm(miNombre()).split(" ")[0]; if (!a) return;
    const c = personas.filter(p => norm(p.nombre).split(" ")[0] === a);
    if (c.length === 1) { try { localStorage.setItem(YO_KEY, c[0].nombre); } catch (e) {} }
  }

  // Lo que anotamos nosotros (solo lectura): concepto -> [7 días] de la semana actual
  function localSemana() {
    const log = load()[key(weekStart(0))] || [], m = {}; let pts = 0;
    log.forEach(e => { const ci = MAPA[e.i]; pts += e.p || 0; if (ci == null) return; (m[ci] = m[ci] || [0, 0, 0, 0, 0, 0, 0])[e.d] += 1; });
    return { m, pts };
  }

  const css2 = `
  .rq{ min-height:100%; background:#0b0b0d; color:#f4f4f6; padding:14px 14px calc(var(--safe-bottom,0px) + 96px); font-family:-apple-system,system-ui,sans-serif; position:relative; }
  .rq h2{ margin:2px 0 4px; font-size:30px; font-weight:750; letter-spacing:-.02em; }
  .rq-live{ display:flex; align-items:center; gap:7px; font-size:14px; font-weight:600; color:#32d74b; margin-bottom:14px; }
  .rq-live.off{ color:#ff9f0a; } .rq-live.err{ color:#ff6961; }
  .rq-live i{ width:10px; height:10px; border-radius:50%; background:currentColor; box-shadow:0 0 0 4px color-mix(in srgb,currentColor 25%, transparent); }
  .rq-seg{ display:flex; gap:8px; margin-bottom:16px; }
  .rq-seg button{ flex:1; padding:12px 0; border:none; border-radius:14px; font:inherit; font-size:16px; font-weight:650; background:#1b1b1f; color:#9a9aa2; }
  .rq-seg button.on{ background:#e8b43c; color:#1a1405; }
  .rq-lbl{ font-size:12px; font-weight:700; letter-spacing:.14em; color:#8a8a92; margin:0 2px 8px; }
  .rq-card{ display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:14px; margin-bottom:10px; border-radius:20px; background:#151518; border:1px solid #232328; color:inherit; font:inherit; }
  .rq-card.me{ border-color:rgba(232,180,60,.6); }
  .rq-card:active{ transform:scale(.985); }
  .rq-av{ flex:none; width:48px; height:48px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:750; color:#fff; }
  .rq-mid{ flex:1; min-width:0; }
  .rq-nm{ font-size:18px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .rq-nm em{ font-style:normal; font-size:11px; font-weight:750; color:#1a1405; background:#e8b43c; padding:2px 7px; border-radius:8px; margin-left:6px; vertical-align:2px; }
  .rq-sub{ font-size:14px; color:#8a8a92; margin:2px 0 8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .rq-bar{ height:7px; border-radius:4px; background:#26262b; overflow:hidden; } .rq-bar b{ display:block; height:100%; border-radius:4px; }
  .rq-pts{ flex:none; text-align:right; } .rq-pts strong{ display:block; font-size:30px; font-weight:750; letter-spacing:-.03em; line-height:1; }
  .rq-pts span{ font-size:13px; color:#8a8a92; }
  .rq-add{ position:sticky; bottom:calc(var(--safe-bottom,0px) + 10px); margin-top:14px; width:100%; padding:17px; border:none; border-radius:18px; font:inherit; font-size:17px; font-weight:750; color:#1a1405; background:linear-gradient(135deg,#f0be48,#c98f1e); box-shadow:0 10px 26px rgba(201,143,30,.35); }
  .rq-tabs{ display:flex; gap:8px; overflow-x:auto; margin:0 -14px 14px; padding:0 14px 4px; scrollbar-width:none; }
  .rq-tabs::-webkit-scrollbar{ display:none; }
  .rq-tab{ flex:none; padding:9px 15px; border:none; border-radius:18px; font:inherit; font-size:14px; font-weight:650; background:#1b1b1f; color:#9a9aa2; white-space:nowrap; }
  .rq-tab.on{ background:#e8b43c; color:#1a1405; }
  .rq-back{ border:none; background:none; color:#e8b43c; font:inherit; font-size:15px; font-weight:650; padding:0 0 10px; }
  .rq-hero{ display:grid; grid-template-columns:1.2fr 1fr; gap:10px; margin-bottom:14px; }
  .rq-hero div{ border-radius:18px; padding:12px 14px; background:linear-gradient(135deg,#5183e5,#4247d5); }
  .rq-hero div+div{ background:linear-gradient(135deg,#4cd98a,#1fa8a0); }
  .rq-hero small{ display:block; font-size:13px; opacity:.88; } .rq-hero b{ font-size:34px; font-weight:750; letter-spacing:-.03em; }
  .rq-scroll{ overflow-x:auto; border-radius:16px; border:1px solid #232328; background:#121215; }
  .rq-t{ border-collapse:collapse; width:100%; min-width:560px; font-size:13.5px; }
  .rq-t th{ padding:9px 6px; font-size:11.5px; font-weight:700; color:#8a8a92; text-align:center; background:#18181c; position:sticky; top:0; }
  .rq-t td{ padding:8px 6px; text-align:center; border-top:1px solid #1e1e23; color:#d8d8de; }
  .rq-t td:first-child,.rq-t th:first-child{ text-align:left; padding-left:12px; position:sticky; left:0; background:#121215; min-width:150px; font-weight:600; }
  .rq-t th:first-child{ background:#18181c; }
  .rq-t td.z{ color:#3d3d44; } .rq-t td.s{ font-weight:700; color:#fff; } .rq-t td.hoy,.rq-t th.hoy{ background:rgba(232,180,60,.13); }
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
  `;
  const st2 = document.createElement("style"); st2.textContent = css2; document.head.appendChild(st2);

  const COLORES = ["#6c5ce7", "#d63384", "#2a9d8f", "#c9822b", "#4a6cf7", "#e0245e", "#1fa86a", "#8b5cf6", "#d97706", "#0ea5e9"];
  const colorDe = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORES[h % COLORES.length]; };
  const hace = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? "hace un momento" : m < 60 ? "hace " + m + " min" : "hace " + Math.round(m / 60) + " h"; };

  window.buildRecordEquipo = function buildRecordEquipo() {
    const wrap = document.createElement("div");
    wrap.className = "rq";
    let datos = null, ts = 0, estado = "carga", modo = "sem", sel = null, original = false;

    function cargarCache() {
      try { const c = JSON.parse(localStorage.getItem(CSV_CACHE) || "null"); if (c && c.csv) { datos = parseGerencia(c.csv); ts = c.ts || 0; estado = "cache"; yoPorPrimerNombre(datos.personas); } } catch (e) {}
    }
    async function refrescar() {
      try {
        const csv = await bajarCSV();
        datos = parseGerencia(csv); ts = Date.now(); estado = "ok";
        try { localStorage.setItem(CSV_CACHE, JSON.stringify({ csv, ts })); } catch (e) {}
        yoPorPrimerNombre(datos.personas);
      } catch (e) { estado = datos ? "cache" : "error"; }
      pintar();
    }

    function resumen(p) {
      const r = PRINCIPALES.map(([n, i]) => [n, (p.filas.find(f => f.idx === i) || { suma: 0 }).suma]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return r.length ? r.map(x => x[0] + " " + x[1]).join(" · ") : "Sin ventas todavía";
    }
    function estadoHTML() {
      if (estado === "ok") return `<div class="rq-live"><i></i>En vivo · actualizado ${hace(ts)}</div>`;
      if (estado === "cache") return `<div class="rq-live off"><i></i>Sin conexión con gerencia · datos de ${ts ? hace(ts) : "antes"}</div>`;
      if (estado === "error") return `<div class="rq-live err"><i></i>No se pudo leer la hoja de gerencia</div>`;
      return `<div class="rq-live off"><i></i>Cargando…</div>`;
    }

    function pintarRanking() {
      const hoy = new Date().getDay();
      const lista = datos.personas.map(p => ({ p, v: modo === "sem" ? p.total : p.dia[hoy], h: p.dia[hoy] })).sort((a, b) => b.v - a.v);
      const max = Math.max(1, ...lista.map(x => x.v));
      wrap.innerHTML = `<h2>${esc(datos.semana || "Semana")} · Semana actual</h2>${estadoHTML()}
        <div class="rq-seg"><button data-m="sem" class="${modo === "sem" ? "on" : ""}">Semana</button><button data-m="hoy" class="${modo === "hoy" ? "on" : ""}">Hoy</button></div>
        <div class="rq-lbl">RANKING</div>
        ${lista.map(x => { const r = x.v / max, col = r >= .7 ? "#32d74b" : r >= .5 ? "#e8b43c" : "#ff6b5b";
          return `<button class="rq-card ${esc(esYo(x.p.nombre) ? "me" : "")}" data-p="${esc(x.p.nombre)}"><span class="rq-av" style="background:${colorDe(x.p.nombre)}">${esc(x.p.nombre[0].toUpperCase())}</span>
          <span class="rq-mid"><div class="rq-nm">${esc(x.p.nombre)}${esYo(x.p.nombre) ? "<em>Tú</em>" : ""}</div><div class="rq-sub">${esc(resumen(x.p))}</div><div class="rq-bar"><b style="width:${Math.max(3, r * 100)}%;background:${col}"></b></div></span>
          <span class="rq-pts"><strong>${x.v}</strong><span>pts · +${x.h} hoy</span></span></button>`; }).join("")}
        <button class="rq-add" data-go="1">＋ Agregar mis ventas de hoy</button>`;
    }

    function tabla(p) {
      const hoy = new Date().getDay(), D = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
      return `<div class="rq-scroll"><table class="rq-t"><thead><tr><th>Concepto</th><th>Pts</th>${D.map((d, i) => `<th class="${i === hoy ? "hoy" : ""}">${d}</th>`).join("")}<th>Suma</th><th>Puntos</th></tr></thead><tbody>
        ${p.filas.map(f => `<tr><td>${esc(f.c)}</td><td class="${f.pp ? "" : "z"}">${f.pp}</td>${f.d.map((v, i) => `<td class="${v ? "" : "z"} ${i === hoy ? "hoy" : ""}">${v || "·"}</td>`).join("")}<td class="s">${f.suma}</td><td class="s">${f.pts}</td></tr>`).join("")}
        <tr class="tot"><td>Total</td><td></td>${p.dia.map((v, i) => `<td class="${i === hoy ? "hoy" : ""}">${v || "·"}</td>`).join("")}<td></td><td>${p.total}</td></tr></tbody></table></div>`;
    }

    function comparacion(p) {
      const { m, pts } = localSemana(), D = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], hoy = new Date().getDay();
      const idxs = new Set(); p.filas.forEach(f => idxs.add(f.idx)); Object.keys(m).forEach(k => idxs.add(+k));
      const filas = [...idxs].sort((a, b) => a - b).map(i => {
        const g = (p.filas.find(f => f.idx === i) || { d: [0, 0, 0, 0, 0, 0, 0], c: CONCEPTOS[i] }), l = m[i] || [0, 0, 0, 0, 0, 0, 0];
        const sg = g.d.reduce((a, b) => a + b, 0), sl = l.reduce((a, b) => a + b, 0);
        if (!sg && !sl) return null;
        const difs = []; for (let n = 0; n < 7; n++) if (g.d[n] !== l[n]) difs.push(D[n] + ": tú " + l[n] + " · gerencia " + g.d[n]);
        return { nombre: g.c, sg, sl, difs };
      }).filter(Boolean);
      const bien = filas.filter(f => !f.difs.length).length, mal = filas.length - bien, dif = pts - p.total;
      return `<div class="rq-cmp"><h3>Gerencia vs. lo que anotas</h3><p>Solo compara; no cambia nada de lo que registraste.</p>
        <div class="rq-sum"><div><small>Gerencia</small><b>${p.total}</b></div><div><small>Tú anotas</small><b>${pts}</b></div><div><small>Diferencia</small><b class="${dif ? "rq-bad" : "rq-ok"}">${dif > 0 ? "+" : ""}${dif}</b></div></div>
        <div style="font-size:14px;margin-bottom:6px"><span class="rq-ok">✓ ${bien} coinciden</span> · <span class="${mal ? "rq-bad" : "rq-ok"}">${mal ? "⚠ " + mal + " con diferencia" : "sin diferencias"}</span></div>
        ${filas.map(f => `<div class="rq-row"><div><span>${f.difs.length ? "⚠" : "✓"} ${esc(f.nombre)}</span><b>${f.sl} / ${f.sg}</b></div>${f.difs.length ? `<small>${esc(f.difs.join("  ·  "))}</small>` : ""}</div>`).join("") || `<div class="rq-row">Aún no hay ventas anotadas ni en gerencia.</div>`}
        <p style="margin:10px 0 0">Formato: tú / gerencia. Semana ${esc(datos.semana || "actual")}.</p></div>`;
    }

    function pintarPersona(p) {
      const hoy = new Date().getDay(), yo = esYo(p.nombre);
      wrap.innerHTML = `<button class="rq-back" data-back="1">‹ Ranking</button>
        <div class="rq-tabs">${datos.personas.map(x => `<button class="rq-tab ${x.nombre === p.nombre ? "on" : ""}" data-p="${esc(x.nombre)}">${esc(x.nombre.split(" ")[0])}</button>`).join("")}</div>
        <h2>${esc(p.nombre)}</h2>${estadoHTML()}
        <div class="rq-hero"><div><small>Puntos de la semana</small><b>${p.total}</b></div><div><small>Hoy</small><b>${p.dia[hoy]}</b></div></div>
        ${tabla(p)}
        ${yo ? comparacion(p) : `<div class="rq-cmp"><h3>¿Eres ${esc(p.nombre.split(" ")[0])}?</h3><p>Márcalo para comparar sus datos de gerencia con lo que anotas en este teléfono.</p><button class="rq-btn" data-yo="${esc(p.nombre)}">Sí, soy yo</button></div>`}`;
    }

    function pintarOriginal() {
      wrap.innerHTML = `<button class="rq-back" data-back="1">‹ Volver</button><a href="${SHEET_HTML}" target="_blank" rel="noopener" style="float:right;color:#e8b43c;font-weight:600;text-decoration:none;font-size:14px">Abrir en Sheets ↗</a>
        <div style="position:relative;height:75vh;border-radius:14px;overflow:hidden"><iframe class="rq-frame" src="${SHEET_HTML}" title="Hoja de gerencia"></iframe></div>`;
    }

    function pintar() {
      const y = wrap.scrollTop;
      if (original) { if (!wrap.querySelector(".rq-frame")) pintarOriginal(); return; }
      if (!datos) {
        wrap.innerHTML = `<h2>Récord del equipo</h2>${estadoHTML()}${estado === "error" ? `<div class="rq-msg">No pude leer los datos de gerencia (la hoja debe estar compartida como "cualquiera con el enlace puede ver"). Puedes verla completa aquí mientras tanto.<br><button class="rq-btn" data-orig="1">Ver hoja original</button> <button class="rq-btn" data-retry="1">Reintentar</button></div>` : ""}`;
        return;
      }
      const p = sel && datos.personas.find(x => x.nombre === sel);
      if (p) pintarPersona(p); else pintarRanking();
      wrap.scrollTop = y;
    }

    wrap.addEventListener("click", e => {
      const t = e.target;
      let b;
      if ((b = t.closest("[data-m]"))) { modo = b.dataset.m; pintar(); }
      else if ((b = t.closest("[data-yo]"))) { try { localStorage.setItem(YO_KEY, b.dataset.yo); } catch (x) {} pintar(); }
      else if (t.closest("[data-back]")) { if (original) original = false; else sel = null; wrap.innerHTML = ""; pintar(); }
      else if (t.closest("[data-go]")) navigate({ screen: "record", title: "Récord" });
      else if (t.closest("[data-orig]")) { original = true; wrap.innerHTML = ""; pintar(); }
      else if (t.closest("[data-retry]")) { estado = "carga"; pintar(); refrescar(); }
      else if ((b = t.closest("[data-p]"))) { sel = b.dataset.p; pintar(); wrap.scrollTop = 0; const s = document.getElementById("screens"); if (s) s.scrollTop = 0; }
    });

    cargarCache(); pintar(); refrescar();
    const iv = setInterval(() => { if (!wrap.isConnected) { clearInterval(iv); return; } if (!original) refrescar(); }, 60000);
    const iv2 = setInterval(() => { if (!wrap.isConnected) { clearInterval(iv2); return; } const l = wrap.querySelector(".rq-live"); if (l && estado === "ok") l.innerHTML = `<i></i>En vivo · actualizado ${hace(ts)}`; }, 20000);
    return wrap;
  };
})();
