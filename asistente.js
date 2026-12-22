/* Asistente iShop: responde sobre iPad y Apple Pencil con datos guardados en la app (funciona sin Internet).
   Fuente: apple.com/mx/ipad/compare (copia del 19 dic 2026). Para actualizar, edita ASI_ACT y ASI_OLD. */
const ASI_PEN = {
  P: ["Apple Pencil Pro", "Presión, inclinación, apretar, girar, respuesta háptica, doble toque y app Encontrar. Se carga pegado al iPad."],
  U: ["Apple Pencil (USB-C)", "Inclinación, sin sensibilidad a la presión. Se carga y enlaza por cable USB-C."],
  2: ["Apple Pencil (2.ª gen.)", "Presión, inclinación y doble toque. Carga inalámbrica pegado al iPad."],
  1: ["Apple Pencil (1.ª gen.)", "Presión e inclinación. Conector Lightning."]
};
/* Listas como en support.apple.com/es-us/108937 */
const ASI_PRO13 = "iPad Pro 13″ (M4 y M5)", ASI_PRO11 = "iPad Pro 11″ (M4 y M5)", ASI_A13 = "iPad Air 13″ (M2, M3 y M4)", ASI_A11 = "iPad Air 11″ (M2, M3 y M4)";
const ASI_COMP = {
  P: [ASI_PRO13, ASI_PRO11, ASI_A13, ASI_A11, "iPad mini (A17 Pro y A20 Pro)"],
  U: [ASI_PRO13, ASI_PRO11, "iPad Pro 11″ (1.ª a 4.ª gen.)", "iPad Pro 12.9″ (3.ª a 6.ª gen.)", ASI_A13, ASI_A11, "iPad Air (4.ª y 5.ª gen.)", "iPad (A16)", "iPad (10.ª gen.)", "iPad mini (A17 Pro y A20 Pro)", "iPad mini (6.ª gen.)", "iPhone Duo"],
  2: ["iPad Pro 12.9″ (3.ª a 6.ª gen.)", "iPad Pro 11″ (1.ª a 4.ª gen.)", "iPad Air (4.ª y 5.ª gen.)", "iPad mini (6.ª gen.)"],
  1: ["iPad (A16) *", "iPad (10.ª gen.) *", "iPad (6.ª a 9.ª gen.)", "iPad Air (3.ª gen.)", "iPad mini (5.ª gen.)", "iPad Pro 12.9″ (1.ª y 2.ª gen.)", "iPad Pro 10.5″", "iPad Pro 9.7″"]
};
/* n nombre, f familia, s tamaño, g chip o generación, p lápices */
const M = (n, f, s, g, p, x) => ({ n, f, s, g: g.split(" "), p: p.split(""), ...x });
const ASI_PRO = { auth: "Face ID", cap: "256 GB, 512 GB, 1 TB, 2 TB", puerto: "USB-C con Thunderbolt / USB 4", tec: "Magic Keyboard para iPad Pro", ia: "Sí", para: "Profesionales: diseño, ilustración y video. ProMotion y la mejor pantalla." };
const ASI_AIR = { auth: "Touch ID", cap: "128 GB, 256 GB, 512 GB, 1 TB", puerto: "USB-C", tec: "Magic Keyboard para iPad Air", ia: "Sí", para: "Universidad y trabajo: mucha potencia sin pagar un Pro." };
const ASI_ACT = [
  M("iPad Pro 13″ (M5)", "pro", "13", "m5", "PU", { ...ASI_PRO, chip: "M5", pant: "Ultra Retina XDR (OLED), 1,000 nits", peso: "579 g" }),
  M("iPad Pro 11″ (M5)", "pro", "11", "m5", "PU", { ...ASI_PRO, chip: "M5", pant: "Ultra Retina XDR (OLED), 1,000 nits", peso: "444 g" }),
  M("iPad Air 13″ (M4)", "air", "13", "m4", "PU", { ...ASI_AIR, chip: "M4", pant: "Liquid Retina, 600 nits", peso: "616 g" }),
  M("iPad Air 11″ (M4)", "air", "11", "m4", "PU", { ...ASI_AIR, chip: "M4", pant: "Liquid Retina, 500 nits", peso: "464 g" }),
  M("iPad (A16)", "ipad", "11", "a16 11g", "U1", { chip: "A16", pant: "Liquid Retina, 500 nits", peso: "477 g", auth: "Touch ID", cap: "128 GB, 256 GB, 512 GB", puerto: "USB-C", tec: "Magic Keyboard Folio", ia: "No", para: "Casa, niños, escuela básica, series y notas sencillas." }),
  M("iPad mini (A20 Pro)", "mini", "8.5", "a20 8g", "PU", { chip: "A20 Pro", pant: "Super Retina XDR (OLED), 600 nits", peso: "255 g", auth: "Touch ID", cap: "128 GB, 256 GB, 512 GB", puerto: "USB-C", tec: "Teclados Bluetooth", ia: "Sí", para: "Quien lo quiere llevar a todos lados: lectura, viajes, notas y juegos." })
];
const ASI_OLD = [
  M("iPad Pro 13″ (M4)", "pro", "13", "m4", "PU"), M("iPad Pro 11″ (M4)", "pro", "11", "m4", "PU"),
  ...[["6", "m2"], ["5", "m1"], ["4", "a12z"], ["3", "a12x"]].map(([g, c]) => M(`iPad Pro 12.9″ (${g}.ª gen.)`, "pro", "12.9", `${g}g ${c}`, "2U")),
  ...[["4", "m2"], ["3", "m1"], ["2", "a12z"], ["1", "a12x"]].map(([g, c]) => M(`iPad Pro 11″ (${g}.ª gen.)`, "pro", "11", `${g}g ${c}`, "2U")),
  M("iPad Pro 12.9″ (2.ª gen.)", "pro", "12.9", "2g a10x", "1"), M("iPad Pro 12.9″ (1.ª gen.)", "pro", "12.9", "1g a9x", "1"),
  M("iPad Pro 10.5″", "pro", "10.5", "a10x", "1"), M("iPad Pro 9.7″", "pro", "9.7", "a9x", "1"),
  ...["m3", "m2"].flatMap(c => ["13", "11"].map(s => M(`iPad Air ${s}″ (${c.toUpperCase()})`, "air", s, c, "PU"))),
  M("iPad Air (5.ª gen.)", "air", "", "5g m1", "2U"), M("iPad Air (4.ª gen.)", "air", "", "4g a14", "2U"), M("iPad Air (3.ª gen.)", "air", "", "3g a12", "1"),
  M("iPad (10.ª gen.)", "ipad", "", "10g a14", "U1"), M("iPad (9.ª gen.)", "ipad", "", "9g a13", "1"), M("iPad (8.ª gen.)", "ipad", "", "8g a12", "1"), M("iPad (7.ª gen.)", "ipad", "", "7g a10", "1"), M("iPad (6.ª gen.)", "ipad", "", "6g a10", "1"),
  M("iPad mini (A17 Pro)", "mini", "", "a17 7g", "PU"), M("iPad mini (6.ª gen.)", "mini", "", "6g a15", "2U"), M("iPad mini (5.ª gen.)", "mini", "", "5g a12", "1")
];
const asiNorm = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/,/g, ".");

function asiResponder(texto) {
  let q = asiNorm(texto), pen = null;
  q = q.replace(/\b(pensil|pencill|penci|pencel|pen cil|lapices|lapiz)\b/g, "pencil").replace(/aipad|i pad|ipads/g, "ipad").replace(/tipo ?c\b|type ?c\b|usb ?-? ?c\b|\busb\b/g, "usbc");
  q = q.replace(/pencil pro/g, () => (pen = "P", " pencil "));
  q = q.replace(/pencil (1|2)\b/g, (m, n) => (pen = n, " pencil "));
  q = q.replace(/(pencil|lapiz)? ?(de )?(1|primera|2|segunda)(\.?[ªa])? ?gen(eracion)?(?= |$|\?)/g, (m, l, d, n) => l ? (pen = /1|pri/.test(n) ? "1" : "2", " pencil ") : m);
  if (!pen && /pencil.*usbc|usbc.*pencil|^\W*usbc\W*$/.test(q)) pen = "U";
  const gens = [];
  q = q.replace(/(\d+)\s*\.?\s*(?:ª|a|va|ma|na|ta|da|ra)?\s*gen\w*/g, (m, n) => (gens.push(n + "g"), " "));
  q = q.replace(/(mini|air)\s+([1-8])\b/g, (m, f, n) => (gens.push(n + "g"), f));
  q = q.replace(/ipad\s+(10|[6-9])\b/g, (m, n) => (gens.push(n + "g"), "ipad"));
  gens.push(...(q.match(/\b(m[1-5]|a\d{1,2}[xz]?)\b/g) || []));
  const size = (q.match(/\b(12\.9|10\.5|9\.7|13|11)\b/) || [])[1];
  const fams = ["pro", "air", "mini"].filter(f => new RegExp("\\b" + f + "\\b").test(q.replace(/a\d+ pro/g, "")));
  if (/ipad (normal|basico|base)/.test(q)) fams.push("ipad");
  const cubo = !/pencil/.test(q) && /cubo|cargador|adaptador de corriente|macbook|iphone|watch/.test(q);
  if (cubo) return { t: "Todavía no tengo ese tema", d: "Por ahora solo sé de iPad y Apple Pencil." };

  if (/program|\bapps?\b|instal|windows|office|\bapk\b|\bexe\b/.test(q)) return { t: "Qué se puede instalar en un iPad", li: [
    "Sí: apps del App Store (por ejemplo Word, Excel, PowerPoint, Procreate, Canva, Netflix).",
    "No: programas de Windows (.exe), apps de Mac (.dmg) ni apps de Android (.apk).",
    "Apps profesionales como Final Cut Pro o Logic Pro piden ciertos chips: confirma los requisitos en el App Store antes de prometerlo."] };

  const todos = ASI_ACT.concat(ASI_OLD);
  let r = todos.filter(m => (!fams.length || fams.includes(m.f)) && (!gens.length || gens.some(g => m.g.includes(g))) && (!size || m.s === size));
  const pidio = fams.length || gens.length || size;

  if (!pidio) {
    if (pen) return { t: "Compatibilidad", pencils: [pen] };
    const usos = [[/dibuj|disen|ilustr|arquitect|video|editar|fotograf/, [0, 1, 2]], [/univers|estudi|trabaj|oficina/, [3, 2]], [/nino|hijo|casa|pelicula|serie|economic|barato/, [4]], [/viaj|leer|lectura|portatil|chico|pequeno/, [5]]];
    const u = usos.find(x => x[0].test(q));
    if (u) return { t: "Te recomiendo", cards: u[1].map(i => ASI_ACT[i]), detalle: true };
    if (/pencil|compatib/.test(q)) return { t: "Compatibilidad del Apple Pencil", pencils: ["P", "U", "2", "1"] };
    if (/diferencia|compar|todos|modelos|ipad/.test(q)) return { t: "iPad actuales", cards: ASI_ACT, detalle: true };
    return { t: "No entendí la pregunta", d: "Escribe el modelo (por ejemplo «Air M4 11») o el uso («para dibujar»)." };
  }
  if (!r.length) return { t: "No encontré ese iPad", d: "Revisa el chip, la generación o el tamaño. Puedes verlo en Ajustes > General > Información." };
  const act = r.filter(m => ASI_ACT.includes(m));
  if (act.length && !gens.length) r = act;
  if (pen) {
    const si = r.filter(m => m.p.includes(pen));
    return { t: (si.length === r.length ? "Sí es compatible: " : si.length ? "Depende del modelo: " : "No es compatible: ") + ASI_PEN[pen][0], cards: r };
  }
  return { t: r.length > 1 ? "Comparativa" : r[0].n, cards: r, detalle: !/pencil|compatib/.test(q) };
}

function asiHtml(a) {
  const fila = (k, v) => v ? `<div class="as-f"><span>${k}</span><b>${v}</b></div>` : "";
  const card = m => `<div class="as-m"><h4>${m.n}</h4>
    ${m.p.map(c => `<div class="as-p"><b>${ASI_PEN[c][0]}</b><small>${ASI_PEN[c][1]}${c === "1" && m.p.includes("U") ? " Requiere adaptador de USB-C a Apple Pencil." : ""}</small></div>`).join("")}
    ${a.detalle && m.chip ? fila("Para quién", m.para) + fila("Chip", m.chip) + fila("Pantalla", m.pant) + fila("Peso (Wi-Fi)", m.peso) + fila("Capacidad", m.cap) + fila("Acceso", m.auth) + fila("Puerto", m.puerto) + fila("Teclado", m.tec) + fila("Apple Intelligence", m.ia) : ""}</div>`;
  return `<h3>${a.t}</h3>${a.d ? `<p>${a.d}</p>` : ""}${a.li ? `<ul>${a.li.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}${(a.cards || []).map(card).join("")}${(a.pencils || []).map(c => `<div class="as-m"><h4>${ASI_PEN[c][0]}</h4><small>${ASI_PEN[c][1]}</small><ul>${ASI_COMP[c].map(x => `<li>${x}</li>`).join("")}</ul>${c === "1" ? "<small>* Requiere el adaptador de USB-C a Apple Pencil.</small>" : ""}</div>`).join("")}`;
}

function buildAsistente() {
  if (!document.getElementById("asiCss")) document.head.insertAdjacentHTML("beforeend", `<style id="asiCss">
  .as-w{padding:16px 16px 40px;color:var(--text)}
  .as-hero{border-radius:28px;padding:26px 20px;color:#fff;background:radial-gradient(circle at 15% 20%,#2997ff,transparent 55%),radial-gradient(circle at 90% 10%,#bf5af2,transparent 50%),radial-gradient(circle at 70% 100%,#ff375f,transparent 55%),#1d1d1f}
  .as-hero h2{margin:0;font-size:28px;letter-spacing:-.02em}.as-hero p{margin:6px 0 18px;opacity:.9}
  .as-in{display:flex;gap:8px;background:#fff;border-radius:99px;padding:5px}
  .as-in input{flex:1;min-width:0;border:0;outline:0;background:none;font-size:16px;padding:0 14px;color:#1d1d1f}
  .as-in button{border:0;border-radius:99px;padding:11px 18px;background:var(--accent);color:#fff;font-weight:600}
  .as-ch{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
  .as-ch button{border:1px solid color-mix(in srgb,var(--text) 14%,transparent);background:none;color:var(--text);border-radius:99px;padding:9px 14px;font-size:14px}
  .as-q{margin:18px 0 8px auto;width:fit-content;max-width:85%;background:var(--accent);color:#fff;padding:10px 15px;border-radius:20px 20px 4px 20px}
  .as-a h3{margin:8px 0;font-size:20px}.as-a li{margin:6px 0}
  .as-m{background:color-mix(in srgb,var(--text) 5%,transparent);border-radius:20px;padding:16px;margin-top:10px}.as-m h4{margin:0 0 8px;font-size:17px}
  .as-p{border-left:3px solid var(--accent);padding-left:10px;margin:10px 0}.as-p small{display:block;color:var(--text-secondary)}
  .as-f{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid color-mix(in srgb,var(--text) 10%,transparent);font-size:14px}.as-f span{color:var(--text-secondary);flex:none}.as-f b{text-align:right;font-weight:500}
  .as-n{font-size:12px;color:var(--text-secondary);margin-top:24px}</style>`);
  const w = document.createElement("div"); w.className = "as-w";
  w.innerHTML = `<div class="as-hero"><h2>Asistente iShop</h2><p>Pregunta sobre iPad y Apple Pencil</p><div class="as-in"><input type="text" placeholder="Ej. Pencil tipo C" aria-label="Tu pregunta" enterkeyhint="search"><button type="button">Preguntar</button></div></div>
    <div class="as-ch">${["Apple Pencil Pro", "Apple Pencil USB-C", "Pencil 1.ª generación", "Pencil 2.ª generación", "Compatibilidad de Pencil", "Pencil para iPad A16", "Diferencia Air y Pro 11", "iPad para dibujar", "¿Qué apps se pueden instalar?"].map(t => `<button type="button">${t}</button>`).join("")}</div>
    <div aria-live="polite"></div><p class="as-n">Datos de iPad tomados de apple.com/mx el 19 de diciembre de 2026. No incluye precios.</p>`;
  const inp = w.querySelector("input"), log = w.querySelector("[aria-live]");
  const mostrar = t => { log.innerHTML = t.trim().length > 1 ? `<div class="as-a">${asiHtml(asiResponder(t))}</div>` : ""; };
  const preguntar = t => { inp.value = t; mostrar(t); inp.blur(); };
  inp.oninput = () => mostrar(inp.value);
  w.querySelector(".as-in button").onclick = () => preguntar(inp.value);
  inp.onkeydown = e => { if (e.key === "Enter") preguntar(inp.value); };
  w.querySelectorAll(".as-ch button").forEach(b => b.onclick = () => preguntar(b.textContent));
  return w;
}
