/* =====================================================================
   BUY BACK REMOTO — contacto y orden de servicio (pantalla informativa, sin Firebase).
   1) WhatsApp (QR + número)  2) Formulario de Google  3) Conmutador para orden de servicio
   ===================================================================== */
(function () {
  "use strict";
  const WA_NUM = "525536724603", WA_TXT = "55 3672 4603";
  const FORM = "https://forms.gle/PHGJb8hofPCNKeLq8";
  const TEL = "5575839999", TEL_TXT = "55 7583 9999";
  const sv = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    wa: sv(`<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z"/><path d="M9.2 8.8c.3 2.4 2.8 4.9 5.6 5.6l1.2-1.2-1.9-1-.9.7c-.9-.4-1.9-1.4-2.3-2.3l.7-.9-1-1.9z"/>`),
    form: sv(`<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>`),
    tel: sv(`<path d="M6.6 3.5h2.6l1.4 4-1.8 1.3a11 11 0 0 0 5.9 5.9l1.3-1.8 4 1.4v2.6a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>`),
  };
  const css = `
  .bb-reg{ background:linear-gradient(120deg,#0f6b4a,#1a9b6a 55%,#0b5a3d) !important; box-shadow:0 12px 26px rgba(15,107,74,.34), inset 0 1px 0 rgba(255,255,255,.18) !important; }
  .bb-page .ad-hero h2{ margin:6px 2px 2px; font-size:30px; font-weight:800; letter-spacing:-.03em; } .bb-page .ad-hero p{ margin:0 2px 16px; color:var(--text-secondary); font-size:15px; }
  .bb-card{ margin-bottom:14px; padding:14px; border-radius:20px; background:var(--surface,#fff); border:1px solid var(--border,#e5e5ea); }
  .bb-card h3{ margin:0 0 10px; font-size:13px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--text-secondary); }
  .bb-qr{ display:block; width:100%; height:auto; border-radius:14px; margin-bottom:10px; background:#fff; }
  .bb-card .ds-row{ margin-bottom:0; }
  .bb-info{ margin:2px 2px 12px; font-size:16px; line-height:1.4; } .bb-info b{ font-size:22px; letter-spacing:-.01em; display:block; margin-top:4px; }
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const esIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "") || (/Macintosh/i.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
  function abrir(href, externo) {
    if (!externo) { window.location.href = href; return; }
    // Formulario: se abre en Safari/navegador (fuera de la app). En iPhone se usa x-safari-; si no funciona, abre normal.
    if (esIOS && /^https:\/\//i.test(href)) {
      window.location.href = "x-safari-" + href;
      setTimeout(() => { if (document.visibilityState === "visible") { let w = null; try { w = window.open(href, "_blank", "noopener"); } catch (_) {} if (!w) window.location.href = href; } }, 900);
      return;
    }
    let w = null; try { w = window.open(href, "_blank", "noopener"); } catch (_) {}
    if (!w) window.location.href = href;
  }
  function fila(icon, jw, label, sub, href, externo) {
    const a = document.createElement("button");
    a.type = "button"; a.className = "ds-row";
    a.innerHTML = `<span class="ds-chip jw-${jw}">${icon}</span><span class="ds-row-text"><b></b><small></small></span><span class="chev"></span>`;
    a.querySelector("b").textContent = label; a.querySelector("small").textContent = sub;
    a.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); abrir(href, externo); });
    return a;
  }

  window.buildBuyBackRemoto = function () {
    const wrap = document.createElement("div"); wrap.className = "bb-page ad-page";
    wrap.innerHTML = `<div class="ad-hero"><h2>Buy Back Remoto</h2><p>Contacto y orden de servicio.</p></div>
      <div class="bb-card"><h3>WhatsApp</h3></div>
      <div class="bb-card"><h3>Formulario</h3></div>
      <div class="bb-card"><h3>Orden de servicio</h3><div class="bb-info">Para contactarnos y pedir una orden de servicio, marca al conmutador:<b>${TEL_TXT}</b>Opción 9</div></div>`;
    const c = wrap.querySelectorAll(".bb-card");
    c[0].appendChild(fila(IC.wa, "green", "Abrir WhatsApp", WA_TXT + " · solo WhatsApp", "https://wa.me/" + WA_NUM, true));
    c[1].appendChild(fila(IC.form, "blue", "Abrir formulario", "Se abre en el navegador (Safari)", FORM, true));
    c[2].appendChild(fila(IC.tel, "amber", "Llamar al conmutador", TEL_TXT + " · opción 9", "tel:" + TEL, false));
    return wrap;
  };
})();
