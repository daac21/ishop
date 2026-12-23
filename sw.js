/* iShop Tools — modo sin Internet.
   - Guarda la app en el teléfono: abre y funciona sin conexión (Existencias, Trade In, AppleCare, etc.).
   - Con Internet siempre trae lo más nuevo; sin Internet usa lo último guardado.
   - Lo que se hace sin conexión queda en el teléfono y se envía solo al volver el Internet (lo maneja Firebase en sync.js).
   Para forzar que todos bajen una versión nueva de este archivo, cambia VERSION. */
const VERSION = "ishop-sw-30";
const CORE = [
 "./",
 "index.html",
 "manifest.json",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "libs/pdf-lib.min.js",
 "libs/pinyon-script.woff2",
 "style.css?v=4",
 "games/games.css",
 "extras.js?v=8",
 "games/minesweeper.js",
 "games/snake.js",
 "games/tetris.js",
 "games/dino.js",
 "datos/lector_pantalla.js?v=1",
 "lectorpantalla.js?v=1",
 "bodega.js?v=26",
 "existencias.js?v=25",
 "limpieza.js?v=20",
 "avisos.js?v=18",
 "posada.js?v=2",
 "especialistas.js?v=5",
 "cotizacion.js?v=2",
 "checklist.js?v=7",
 "imágenes/docs/banner.jpg",
 "imágenes/docs/premium-reseller.png",
 "record.js?v=15",
 "buybackremoto.js?v=3",
 "asistente.js?v=3",
 "app.js?v=15",
 "sync.js?v=12",
 "datos/applecare info.json",
 "datos/applecare.json",
 "datos/applecare_info.json",
 "datos/cobertura.json",
 "datos/codigos_cajas.json",
 "datos/escaner.json",
 "datos/financiamiento.json",
 "datos/financiamiento_otros.json",
 "datos/iphone.json",
 "datos/lector_pantalla.js",
 "datos/limpieza.json",
 "datos/precios existencias.json",
 "datos/precios_existencias.json",
 "datos/precios_iphone.json",
 "datos/productos.json",
 "datos/switchup_modelos.json",
 "datos/tradein.json",
 "datos/tradein_categorias.json",
 "planogramas/mueble-1.webp",
 "planogramas/mueble-2.webp",
 "planogramas/mueble-3y4.webp",
 "planogramas/mueble-5y6.webp",
 "planogramas/mueble-8.webp",
 "planogramas/mueble-9.webp",
 "planogramas/mueble-12.webp",
 "planogramas/mueble-13.webp",
 "planogramas/mueble-16.webp"
];
const IMGS = ["im%C3%A1genes/existencias/mac/macbook-pro-proled-plata.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-rosa.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-plata.webp", "im%C3%A1genes/existencias/mac/macbook-neo-amarillo-citrico.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-azul-grande.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-medianoche.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m5-plata.webp", "im%C3%A1genes/existencias/mac/macbook-neo-indigo-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m5-plata-grande.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-verde-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m6-negro-espacial-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m6-negro-espacial.webp", "im%C3%A1genes/existencias/mac/macbook-pro-proled-plata-grande.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-blanco-estelar.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-azul.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-plata.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-azul-cielo-grande.webp", "im%C3%A1genes/existencias/mac/macbook-neo-plata-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m5-negro-espacial-grande.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-medianoche-grande.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-rosa-grande.webp", "im%C3%A1genes/existencias/mac/macbook-neo-indigo.webp", "im%C3%A1genes/existencias/mac/macbook-pro-proled-negro-espacial-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m6-plata.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m6-plata-grande.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-blanco-estelar-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-14-m5-negro-espacial.webp", "im%C3%A1genes/existencias/mac/macbook-neo-rosa-rubor.webp", "im%C3%A1genes/existencias/mac/mac-mini.webp", "im%C3%A1genes/existencias/mac/macbook-neo-amarillo-citrico-grande.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-verde.webp", "im%C3%A1genes/existencias/mac/macbook-neo-rosa-rubor-grande.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-plata-grande.webp", "im%C3%A1genes/existencias/mac/mac-mini-grande.webp", "im%C3%A1genes/existencias/mac/macbook-pro-proled-negro-espacial.webp", "im%C3%A1genes/existencias/mac/macbook-air-m5-azul-cielo.webp", "im%C3%A1genes/existencias/mac/macbook-neo-plata.webp", "im%C3%A1genes/existencias/mac/imac-24-m6-plata-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-milanes.webp", "im%C3%A1genes/existencias/watch/series-12-bronce-oscuro-deportiva.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-trail-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-trail-grande.webp", "im%C3%A1genes/existencias/watch/series-12-oro-claro-deportiva-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-alpine.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-ocean.webp", "im%C3%A1genes/existencias/watch/series-12-bronce-oscuro-milanes.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-alpine-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-alpine.webp", "im%C3%A1genes/existencias/watch/series-12-gris-espacial-deportiva-grande.webp", "im%C3%A1genes/existencias/watch/series-12-bronce-oscuro-deportiva-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-ocean-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-milanes-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-trail.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-ocean-grande.webp", "im%C3%A1genes/existencias/watch/series-12-negro-deportiva-grande.webp", "im%C3%A1genes/existencias/watch/se3-blanco-estelar-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-milanes-grande.webp", "im%C3%A1genes/existencias/watch/se3-medianoche.webp", "im%C3%A1genes/existencias/watch/ultra-4-natural-trail.webp", "im%C3%A1genes/existencias/watch/se3-blanco-estelar.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-milanes.webp", "im%C3%A1genes/existencias/watch/series-12-bronce-oscuro-milanes-grande.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-alpine-grande.webp", "im%C3%A1genes/existencias/watch/series-12-oro-claro-deportiva.webp", "im%C3%A1genes/existencias/watch/ultra-4-negro-ocean.webp", "im%C3%A1genes/existencias/watch/series-12-gris-espacial-deportiva.webp", "im%C3%A1genes/existencias/watch/se3-medianoche-grande.webp", "im%C3%A1genes/existencias/watch/series-12-negro-deportiva.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-negro.webp", "im%C3%A1genes/existencias/iphone/iphone-air-azul-cielo.webp", "im%C3%A1genes/existencias/iphone/iphone-17-lavanda-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-rosa-palido-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-naranja-cosmico.webp", "im%C3%A1genes/existencias/iphone/iphone-17-azul-neblina-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-15-negro-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-15-azul.webp", "im%C3%A1genes/existencias/iphone/iphone-16-negro-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-air-negro-espacial.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-plata.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-naranja-cosmico-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-blanco.webp", "im%C3%A1genes/existencias/iphone/iphone-17-blanco-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-15-azul-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-duo-blanco-estelar-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-air-blanco-nube-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-negro-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-negro-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-plata-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-glaciar-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-borgona.webp", "im%C3%A1genes/existencias/iphone/iphone-17-azul-neblina.webp", "im%C3%A1genes/existencias/iphone/iphone-air-oro-claro-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-borgona-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-16-blanco.webp", "im%C3%A1genes/existencias/iphone/iphone-17-salvia-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-air-negro-espacial-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-azul-profundo-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-duo-blanco-estelar.webp", "im%C3%A1genes/existencias/iphone/iphone-air-azul-cielo-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-duo-cielo-nocturno.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-rosa-palido.webp", "im%C3%A1genes/existencias/iphone/iphone-17-lavanda.webp", "im%C3%A1genes/existencias/iphone/iphone-16-rosa.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-negro.webp", "im%C3%A1genes/existencias/iphone/iphone-18-pro-max-glaciar.webp", "im%C3%A1genes/existencias/iphone/iphone-17-salvia.webp", "im%C3%A1genes/existencias/iphone/iphone-duo-cielo-nocturno-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-negro.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-blanco-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-plata-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-plata.webp", "im%C3%A1genes/existencias/iphone/iphone-15-negro.webp", "im%C3%A1genes/existencias/iphone/iphone-16-negro.webp", "im%C3%A1genes/existencias/iphone/iphone-air-oro-claro.webp", "im%C3%A1genes/existencias/iphone/iphone-16-rosa-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-air-blanco-nube.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-blanco.webp", "im%C3%A1genes/existencias/iphone/iphone-17-pro-max-azul-profundo.webp", "im%C3%A1genes/existencias/iphone/iphone-16-blanco-grande.webp", "im%C3%A1genes/existencias/iphone/iphone-17e-negro-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-mini-a20-pro-blanco-estelar.webp", "im%C3%A1genes/existencias/ipad/ipad-pro-13-m5-negro-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-azul-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-mini-a20-pro-medianoche.webp", "im%C3%A1genes/existencias/ipad/ipad-mini-a20-pro-blanco-estelar-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-rosa-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-plata.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-azul.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-plata-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-azul-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-blanco-estelar-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-morado-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-pro-13-m5-negro.webp", "im%C3%A1genes/existencias/ipad/ipad-mini-a20-pro-medianoche-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-azul.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-amarillo.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-gris-espacial.webp", "im%C3%A1genes/existencias/ipad/ipad-pro-13-m5-plata-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-rosa.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-blanco-estelar.webp", "im%C3%A1genes/existencias/ipad/ipad-pro-13-m5-plata.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-morado.webp", "im%C3%A1genes/existencias/ipad/ipad-11-a16-amarillo-grande.webp", "im%C3%A1genes/existencias/ipad/ipad-air-11-m4-gris-espacial-grande.webp"];
const esSDK = u => u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/");

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.all(CORE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
    await Promise.all(IMGS.map(u => c.add(u).catch(() => {})));
    try { await Promise.all(["app", "auth", "firestore"].map(n => c.add("https://www.gstatic.com/firebasejs/10.14.1/firebase-" + n + ".js").catch(() => {}))); } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => { const ks = await caches.keys(); await Promise.all(ks.filter(k => k !== VERSION && !k.startsWith("ishop-ocr")).map(k => caches.delete(k))); await self.clients.claim(); })());
});

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || r.headers.has("range")) return;
  const u = new URL(r.url), mismo = u.origin === location.origin;
  if (!mismo && !esSDK(u)) return;
  e.respondWith(manejar(r, u, mismo));
});

async function manejar(r, u, mismo) {
  const c = await caches.open(VERSION);
  const datos = mismo && /\/datos\//.test(u.pathname);
  const clave = datos ? new Request(u.origin + u.pathname) : r;            // los .json con ?v=hora se guardan sin el ?v
  const red = () => fetch(r).then(resp => { if (resp && (resp.ok || resp.type === "opaque")) c.put(clave, resp.clone()).catch(() => {}); return resp; });
  const guardado = async () => (await c.match(clave)) || (await c.match(clave, { ignoreSearch: true })) || (r.mode === "navigate" ? (await c.match("index.html")) || (await c.match("./")) : null);
  if (r.mode === "navigate" || datos) {                                    // lo importante: primero Internet (máx. 4 s), si no, lo guardado
    const g = await guardado();
    try {
      return await Promise.race([red(), new Promise((_, no) => setTimeout(() => no(0), g ? 4000 : 20000))]);
    } catch (_) { return g || Response.error(); }
  }
  if (mismo && /\/libs\/tesseract\//.test(u.pathname)) {                    // lector de texto: se guarda aparte y no se vuelve a bajar
    const oc = await caches.open("ishop-ocr-1"), og = await oc.match(u.origin + u.pathname);
    if (og) return og;
    const rs = await fetch(r); if (rs && rs.ok) oc.put(u.origin + u.pathname, rs.clone()).catch(() => {}); return rs;
  }
  const g = await c.match(clave);                                          // el resto: lo guardado al instante y se actualiza por detrás
  if (g) { red().catch(() => {}); return g; }
  try { return await red(); } catch (_) { return (await c.match(clave, { ignoreSearch: true })) || Response.error(); }
}
