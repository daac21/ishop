/* iShop Tools — Tema "Posada" (navideño). Solo presentación: no lee ni escribe datos propios.
   Se enciende/apaga desde Administración → Temas (cfg "nav", se sincroniza con ishop-config).
   Solo se ve en diciembre de 2026. */
(function () {
  "use strict";
  const POSADA = { y: 2026, m: 11, d: 13 };   // domingo 13 de diciembre de 2026

  const leeCfg = () => { try { return JSON.parse(localStorage.getItem("ishop_cfg") || "{}"); } catch (_) { return {}; } };
  const enDic = () => { const n = new Date(); return n.getFullYear() === POSADA.y && n.getMonth() === POSADA.m; };
  const posadaOn = () => enDic() && leeCfg().nav !== false;      // colores, íconos de comida y cinta con piñata
  const lucesOn = () => enDic() && leeCfg().luces !== false;     // guirnalda de foquitos
  const nieveOn = () => enDic() && leeCfg().nieve !== false;     // nieve
  const ledOn = () => leeCfg().letrero !== false;                // letrero luminoso (sin fecha: lo apagas tú)

  /* ---------- Íconos de comida (línea) ---------- */
  const s = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COMIDA = {
    taco:    s(`<g transform="rotate(-18 12 12)"><path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M4.5 11c.8-2.8 2-2.8 3-.8 1-2.8 2.4-2.8 3.5-.4 1-2.8 2.4-2.8 3.5-.2 1-2.2 2.2-1.8 3 .6"/></g>`),
    dona:    s(`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M6.5 8.5l1.2.8M16 6.5l-.4 1.4M17.5 13.5l-1.3-.5M8 16.5l1-1.1"/>`),
    ponche:  s(`<path d="M5 9h11v5.5A5.5 5.5 0 0 1 10.5 20 5.5 5.5 0 0 1 5 14.5z"/><path d="M16 10.5h1.6a2.4 2.4 0 0 1 0 4.8H15.8"/><path d="M8 3.5c-.8 1 .8 1.6 0 2.8M12 3.5c-.8 1 .8 1.6 0 2.8"/>`),
    tamal:   s(`<path d="M3.5 16.5 16 4c1.4-1.4 3.6-.7 4 1.2.3 1.4-.3 2.4-1.2 3.3L8 19.5c-1.6 1.6-3.7.5-4.5-3z"/><path d="M9 8.5l6.5 6.5M6.5 11l6 6"/>`),
    dulce:   s(`<rect x="8" y="7.5" width="8" height="9" rx="4"/><path d="M8 12l-4.5-3.2v6.4L8 12zM16 12l4.5-3.2v6.4L16 12z"/><path d="M10.5 9.5v5"/>`),
    pozole:  s(`<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 7.5c1-1.4 2.4-1 3.2 0M12.5 6.6c1-1.4 2.4-1 3.2 0"/><path d="M9 20.5h6"/>`),
    pinata:  s(`<path d="M12 3l2 3.2 3.8-.6-.9 3.7 3.3 1.8-3 2.5 1.2 3.7-3.8-.6L12 20l-2-3.8-3.8.6 1.2-3.7-3-2.5 3.3-1.8-.9-3.7 3.8.6z"/><path d="M12 3V1.5"/><circle cx="12" cy="11.5" r="2.2"/>`),
    pastel:  s(`<path d="M3.5 19.5l17-6V9L3.5 9z"/><path d="M3.5 9 20.5 9M3.5 14.2c2 1.2 3 1.2 5 0s3-1.2 5 0 3 1.2 5 0"/><path d="M12 5v4M12 3.2v.6"/>`),
    elote:   s(`<path d="M9 21 6 18c-1.5-1.5-.8-3.4 0-5.5L12.5 6c3-3 7.5-1.6 7.5 1.8 0 1.6-.8 2.7-1.8 3.7L12 17.5c-1.5 1.5-1.7 2.6-3 3.5z"/><path d="M10 9.5l4.5 4.5M13 6.5l4.5 4.5"/>`),
    regalo:  s(`<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18v-2.5H3zM12 6.5V20"/><path d="M12 6.5c-1.2-3-5-3-4.5-.5M12 6.5c1.2-3 5-3 4.5-.5"/>`),
  };
  const POR_ETIQUETA = [
    [/trade/i, "taco"], [/switch/i, "dona"], [/applecare\+?$/i, "ponche"], [/for life/i, "tamal"],
    [/^get/i, "dulce"], [/cubre/i, "pozole"], [/esc[aá]ner/i, "pinata"], [/c[oó]digo/i, "pastel"],
  ];
  function pintaIconos(raiz) {
    raiz.querySelectorAll(".home-tile").forEach(t => {
      const ic = t.querySelector(".home-tile-icon"), lb = t.querySelector(".home-tile-label");
      if (!ic || !lb || ic.dataset.pos) return;
      const hit = POR_ETIQUETA.find(r => r[0].test(lb.textContent.trim()));
      if (hit) { ic.innerHTML = COMIDA[hit[1]]; ic.dataset.pos = "1"; }
    });
    const ex = raiz.querySelector(".home-exist-icon"); if (ex && !ex.dataset.pos) { ex.innerHTML = COMIDA.elote; ex.dataset.pos = "1"; }
    const rg = raiz.querySelector(".home-reg.reg-registros .home-reg-icon"); if (rg && !rg.dataset.pos) { rg.innerHTML = COMIDA.regalo; rg.dataset.pos = "1"; }
  }

  /* ---------- Estilos (solo con html.posada) ---------- */
  const CSS = `
html.posada{ --accent:#8f1d2c; --accent-press:#6f1522; --bg:#f7f2e8; --surface:#fffdf8; --text:#1f2a24; --text-secondary:#7a6e57; --border:rgba(120,90,30,.16); }
html.posada[data-mode="dark"]{ --accent:#c9a24a; --accent-press:#a8852f; --bg:#0e1f18; --surface:#15301f; --text:#f3ead6; --text-secondary:#b9ad8f; --border:rgba(201,162,74,.28); }
html.posada body{ background:var(--bg); }
html.posada .jw-blue,html.posada .jw-sky,html.posada .jw-navy{ --a:#5a0f1b; --b:#9b2a3b; }
html.posada .jw-violet,html.posada .jw-purple,html.posada .jw-rose{ --a:#7a1626; --b:#b53a4c; }
html.posada .jw-green,html.posada .jw-teal{ --a:#15472f; --b:#2f7a53; }
html.posada .jw-amber,html.posada .jw-orange{ --a:#8a6414; --b:#d1a43f; }
html.posada .jw-slate{ --a:#2c3a30; --b:#566b5a; }
html.posada .home-tile:not(.light){ --t1:#a8303f !important; --t2:#6e1120 !important; color:#fbeed0; box-shadow:0 10px 22px rgba(110,17,32,.28), inset 0 1px 0 rgba(255,232,170,.32); }
html.posada .home-grid .home-tile:nth-child(4n+2):not(.light), html.posada .home-grid .home-tile:nth-child(4n+3):not(.light){ --t1:#2f7a53 !important; --t2:#15472f !important; box-shadow:0 10px 22px rgba(21,71,47,.3), inset 0 1px 0 rgba(255,232,170,.28); }
html.posada .home-grid .home-tile:nth-child(8n+4):not(.light), html.posada .home-grid .home-tile:nth-child(8n+5):not(.light){ --t1:#d1a43f !important; --t2:#8a6414 !important; color:#fff8e6; }
html.posada .home-exist{ background:linear-gradient(120deg,#2f7a53,#1c5a3b 55%,#15472f); box-shadow:0 14px 28px rgba(21,71,47,.34), inset 0 1px 0 rgba(255,232,170,.3); color:#fbeed0; }
html.posada #recordBtn{ background:linear-gradient(135deg,#d1a43f,#8a6414) !important; color:#fff8e6 !important; box-shadow:0 4px 12px rgba(138,100,20,.35) !important; }
html.posada #settingsBtn{ color:#b8902e; } html.posada[data-mode="dark"] #settingsBtn{ color:#e3c46f; }
html.posada .pr-ban{ background:linear-gradient(135deg,#8a6414,#d1a43f) !important; }
html.posada .home-tile-icon, html.posada .home-exist-icon, html.posada .home-reg-icon{ color:#ffe9ae; }
html.posada .home-tile-icon svg{ filter:drop-shadow(0 1px 1px rgba(0,0,0,.25)); }
#posLuces{ position:fixed; left:0; right:0; top:env(safe-area-inset-top,0px); height:26px; z-index:30; pointer-events:none; }
#posLuces svg{ width:100%; height:26px; display:block; }
#posLuces circle{ animation:posTw 2.4s ease-in-out infinite; }
#posLuces circle:nth-of-type(2n){ animation-delay:.8s; } #posLuces circle:nth-of-type(3n){ animation-delay:1.5s; }
@keyframes posTw{ 0%,100%{opacity:1} 50%{opacity:.35} }
#posNieve{ position:fixed; inset:0; z-index:29; pointer-events:none; overflow:hidden; }
#posNieve i{ position:absolute; top:-20px; border-radius:50%; background:#e3c46f; opacity:.55; animation:posFall linear infinite; }
html:not([data-mode="dark"]) #posNieve i{ background:#c9a24a; opacity:.45; }
@keyframes posFall{ to{ transform:translateY(105vh) rotate(180deg); } }
@media (prefers-reduced-motion:reduce){ #posNieve{ display:none; } #posLuces circle{ animation:none; } }
.led{ position:relative; margin:0 0 12px; padding:9px 0; border-radius:16px; background:#0b0b0d; border:2px solid #2a2a2e; box-shadow:inset 0 0 14px rgba(0,0,0,.9), 0 6px 16px rgba(0,0,0,.28); overflow:hidden; }
.led::before,.led::after{ content:""; position:absolute; left:10px; right:10px; height:3px; background:radial-gradient(circle,#ff5a3c 0 1.2px,transparent 1.8px) 0 0/10px 3px; opacity:.7; }
.led::before{ top:2px; } .led::after{ bottom:2px; }
.led-t{ display:flex; width:max-content; animation:ledGo var(--dur,14s) linear infinite; filter:drop-shadow(0 0 4px rgba(255,160,0,.75)); }
.led-t span{ flex:none; padding-right:56px; font:800 25px/30px ui-monospace,Menlo,Consolas,monospace; letter-spacing:.08em; white-space:nowrap; text-transform:uppercase; color:transparent; background:radial-gradient(circle,#ffb21a 0 1.25px,#7a4a00 1.5px,transparent 2px) 0 0/3.4px 3.4px; -webkit-background-clip:text; background-clip:text; }
@keyframes ledGo{ to{ transform:translateX(-50%); } }
@media (prefers-reduced-motion:reduce){ .led-t{ animation-duration:calc(var(--dur,14s) * 3); } }
.pos-banner{ display:flex; align-items:center; gap:12px; width:100%; margin:0 0 12px; padding:13px 16px; border:1px solid rgba(255,225,150,.45); border-radius:20px; color:#fbeed0; font:inherit; text-align:left; background:linear-gradient(135deg,#7d1626,#a32a3a); box-shadow:0 8px 18px rgba(110,17,32,.25); }
.pos-banner b{ display:block; font-size:16px; letter-spacing:-.01em; } .pos-banner small{ opacity:.85; font-size:13px; }
.pos-banner .pp{ font-size:30px; line-height:1; animation:posSw 2.6s ease-in-out infinite; transform-origin:50% 0; }
@keyframes posSw{ 0%,100%{transform:rotate(-8deg)} 50%{transform:rotate(8deg)} }
#posPin{ position:fixed; inset:0; z-index:9999; background:rgba(14,31,24,.94); color:#f3ead6; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:24px; overflow:hidden; }
#posPin .x{ position:absolute; top:calc(env(safe-area-inset-top,0px) + 14px); right:16px; border:0; background:rgba(255,255,255,.12); color:#fff; width:36px; height:36px; border-radius:50%; font-size:16px; }
#posPin .pi{ font-size:120px; line-height:1; transform-origin:50% 0; user-select:none; -webkit-user-select:none; cursor:pointer; filter:drop-shadow(0 10px 18px rgba(0,0,0,.4)); }
#posPin .pi.hit{ animation:posHit .35s; } @keyframes posHit{ 0%{transform:rotate(0)} 30%{transform:rotate(-22deg)} 65%{transform:rotate(18deg)} 100%{transform:rotate(0)} }
#posPin p{ margin:18px 0 0; font-size:18px; font-weight:650; max-width:300px; } #posPin small{ opacity:.7; margin-top:6px; }
#posPin .cf{ position:absolute; top:40%; left:50%; width:9px; height:14px; border-radius:2px; animation:posCf 1.4s ease-out forwards; }
@keyframes posCf{ to{ transform:translate(var(--dx),var(--dy)) rotate(var(--r)); opacity:0; } }
`;

  /* ---------- Piñata ---------- */
  const FRASES = ["¡Dale, dale, dale!", "¡No pierdas el tino!", "¡Otra vez, que casi!", "¡Uno más!", "¡Ya merito!"];
  const CIERRE = ["¡Cayeron los dulces! 🍬 Felices fiestas, equipo iShop", "Ni los cacahuates se salvaron 🥜 ¡Feliz posada!", "Aguinaldo no, pero dulces sí 🍬 ¡Felices fiestas!"];
  function piñata() {
    if (document.getElementById("posPin")) return;
    const ov = document.createElement("div"); ov.id = "posPin";
    ov.innerHTML = `<button class="x" type="button" aria-label="Cerrar">✕</button><div class="pi">🪅</div><p>${FRASES[0]}</p><small>Toca la piñata</small>`;
    document.body.appendChild(ov);
    const pi = ov.querySelector(".pi"), p = ov.querySelector("p"), sm = ov.querySelector("small"); let n = 0;
    ov.querySelector(".x").addEventListener("click", () => ov.remove());
    pi.addEventListener("click", () => {
      if (n >= 5) return;
      n++; pi.classList.remove("hit"); void pi.offsetWidth; pi.classList.add("hit");
      if (n < 5) { p.textContent = FRASES[n]; return; }
      pi.textContent = "🍬"; pi.style.cursor = "default"; sm.textContent = ""; p.textContent = CIERRE[Math.floor(Math.random() * CIERRE.length)];
      const col = ["#c9a24a", "#b83a4b", "#2f7a53", "#f3ead6", "#e8590c"];
      for (let i = 0; i < 46; i++) {
        const c = document.createElement("i"); c.className = "cf"; const a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 220;
        c.style.cssText = `background:${col[i % col.length]};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r + 160}px;--r:${Math.random() * 720 - 360}deg`;
        ov.appendChild(c); setTimeout(() => c.remove(), 1500);
      }
    });
  }

  /* ---------- Decoración y banner ---------- */
  const quita = id => { const e = document.getElementById(id); if (e) e.remove(); };
  function estilo(on) {
    let st = document.getElementById("posStyle");
    if (!on) { if (st) st.remove(); return; }
    if (!st) { st = document.createElement("style"); st.id = "posStyle"; st.textContent = CSS; document.head.appendChild(st); }
  }
  function luces(on) {
    if (!on) return quita("posLuces");
    if (document.getElementById("posLuces")) return;
    const cols = ["#b83a4b", "#2f7a53", "#c9a24a", "#b83a4b"]; let c = "";
    for (let i = 0; i < 12; i++) c += `<circle cx="${15 + i * 30}" cy="17" r="3.6" fill="${cols[i % 4]}"/>`;
    const l = document.createElement("div"); l.id = "posLuces";
    l.innerHTML = `<svg viewBox="0 0 360 26" preserveAspectRatio="none"><path d="M0 6 Q45 24 90 6 T180 6 T270 6 T360 6" stroke="#c9a24a" fill="none" stroke-width="1.2"/>${c}</svg>`;
    document.body.appendChild(l);
  }
  function nieve(on) {
    if (!on) return quita("posNieve");
    if (document.getElementById("posNieve")) return;
    const sn = document.createElement("div"); sn.id = "posNieve";
    for (let i = 0; i < 14; i++) { const f = document.createElement("i"); const z = 3 + Math.random() * 4; f.style.cssText = `left:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-duration:${9 + Math.random() * 9}s;animation-delay:${-Math.random() * 14}s`; sn.appendChild(f); }
    document.body.appendChild(sn);
  }
  function textoBanner() {
    const n = new Date(), hoy = new Date(n.getFullYear(), n.getMonth(), n.getDate()), pos = new Date(POSADA.y, POSADA.m, POSADA.d), dif = Math.round((pos - hoy) / 864e5);
    if (dif > 1) return ["Posada iShop · Domingo 13", `Faltan ${dif} días`];
    if (dif === 1) return ["¡Mañana es la posada! 🎉", "Domingo 13 · toca la piñata"];
    if (dif === 0) return ["¡Hoy es la posada! 🎉", "Toca la piñata y a festejar"];
    return null;
  }
  function banner(w, on) {
    const ya = w.querySelector(".pos-banner:not(.xmas)");
    if (!on) { if (ya) ya.remove(); return; }
    if (ya) return;
    const t = textoBanner(); if (!t) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "pos-banner";
    b.innerHTML = `<span class="pp">🪅</span><span><b></b><small></small></span>`;
    b.querySelector("b").textContent = t[0]; b.querySelector("small").textContent = t[1];
    b.addEventListener("click", piñata);
    w.insertBefore(b, w.firstChild);
  }
  function letrero(w, on) {
    const ya = w.querySelector(".led");
    if (!on) { if (ya) ya.remove(); return; }
    const c = leeCfg(), txt = String(c.letreroTxt || "¿PARA CUÁNDO EL AGUINALDO?").slice(0, 80), vel = c.letreroVel === "lento" ? 1.6 : c.letreroVel === "rapido" ? 0.6 : 1;
    const clave = txt + "|" + vel;
    if (ya && ya.dataset.k === clave) return;
    if (ya) ya.remove();
    const d = document.createElement("div"); d.className = "led"; d.dataset.k = clave; d.setAttribute("role", "marquee"); d.setAttribute("aria-label", txt);
    const t = document.createElement("div"); t.className = "led-t";
    const reps = Math.max(2, Math.ceil(700 / (txt.length * 20 + 56)) * 2);   // par, para que el corte en -50% sea continuo
    for (let i = 0; i < reps; i++) { const s = document.createElement("span"); s.textContent = txt; t.appendChild(s); }
    t.style.setProperty("--dur", Math.max(6, (txt.length * 20 + 56) * (reps / 2) / 55 * vel) + "s");
    d.appendChild(t); w.insertBefore(d, w.firstChild);
  }

  /* ---------- Nochebuena y Navidad (24 y 25 de diciembre de 2026) ---------- */
  const diaX = () => { const n = new Date(); return enDic() && (n.getDate() === 24 || n.getDate() === 25) ? n.getDate() : 0; };
  const xmasOn = () => !!diaX() && leeCfg().xmas !== false;
  const SANTA = ["Santa revisó tu récord… y pidió hablar con gerencia 👀", "Estás en la lista buena. Por poquito 😇", "Te toca regalo: un cliente que sí trae su INE 🪪", "Santa dice que el aguinaldo no se estira 💸", "Deseo concedido: cero filas… en tus sueños ✨", "Gracias por aguantar diciembre. Te mereces doble ponche ❤️"];
  function santa() {
    if (document.getElementById("posPin")) return;
    const ov = document.createElement("div"); ov.id = "posPin";
    ov.innerHTML = `<button class="x" type="button" aria-label="Cerrar">✕</button><div class="pi">🎅</div><p>Jo, jo… ¿te portaste bien?</p><small>Toca a Santa</small>`;
    document.body.appendChild(ov);
    const pi = ov.querySelector(".pi"), p = ov.querySelector("p"); let n = Math.floor(Math.random() * SANTA.length);
    ov.querySelector(".x").addEventListener("click", () => ov.remove());
    pi.addEventListener("click", () => { pi.classList.remove("hit"); void pi.offsetWidth; pi.classList.add("hit"); p.textContent = SANTA[n++ % SANTA.length]; });
  }
  function cintaX(w, on) {
    const ya = w.querySelector(".xmas");
    if (!on) { if (ya) ya.remove(); return; }
    if (ya) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "pos-banner xmas";
    b.innerHTML = `<span class="pp">🎄</span><span><b>${diaX() === 24 ? "¡Hoy es Nochebuena!" : "¡Feliz Navidad!"}</b><small>${diaX() === 24 ? "Mañana hay recalentado. Toca y pregúntale a Santa" : "Modo recalentado activado. Toca y pregúntale a Santa"}</small></span>`;
    b.addEventListener("click", santa);
    w.insertBefore(b, w.firstChild);
  }

  /* ---------- Arranque ---------- */
  let ocupado = false;
  function revisa() {
    if (ocupado) return; ocupado = true;
    try {
      const pos = posadaOn(), lu = lucesOn(), ni = nieveOn(), led = ledOn(), xm = xmasOn();
      estilo(pos || lu || ni || led || xm);
      document.documentElement.classList.toggle("posada", pos);
      luces(lu); nieve(ni);
      const sc = document.getElementById("screens");
      if (sc) {
        if (pos) pintaIconos(sc);
        const w = sc.querySelector(".home-wrap");
        if (w) { banner(w, pos); cintaX(w, xm); letrero(w, led); }   // el letrero queda arriba de la cinta
      }
    } finally { ocupado = false; }
  }
  function init() {
    revisa();
    const sc = document.getElementById("screens");
    if (sc) new MutationObserver(revisa).observe(sc, { childList: true, subtree: true });
    window.addEventListener("ishop-config", revisa);
    window.addEventListener("storage", revisa);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
