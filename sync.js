/* =====================================================================
   SYNC (Firebase) — conecta Bodega / Existencias entre todos los dispositivos.
   - La app sigue leyendo SIEMPRE de la copia local (localStorage): ver, buscar, cambiar de
     categoría y abrir tarjetas NO cuenta como lectura de Firebase.
   - Solo se escribe cuando bodegaSave() guarda un cambio real (vendido, deshacer, actualización de Bodega).
   - Un solo oyente por dispositivo; Firebase le avisa únicamente cuando alguien más cambió algo.
   - Si Firebase no carga (sin internet la primera vez), la app funciona como antes.
   ===================================================================== */
const SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
const CFG = {
  apiKey: "AIzaSyCtv8d8gAv8YNdtAtxo8E2aQZhCduNmJcg",
  authDomain: "ishop-tools.firebaseapp.com",
  projectId: "ishop-tools",
  storageBucket: "ishop-tools.firebasestorage.app",
  messagingSenderId: "938510294787",
  appId: "1:938510294787:web:516ae817ca9a59be691336"
};
const KEY = "ishop_bodega_v1";          // misma llave que usa bodega.js
const MAX_HIST = 40;
const DEMO_KEY = "ishop_bodega_demo_v1";   // misma llave que usa bodega.js (Demostración)
const PROX_KEY = "ishop_bodega_prox_v1";   // misma llave que usa bodega.js (Próximamente)
const NV_KEY = "ishop_bodega_nv_v1";       // misma llave que usa bodega.js (Apartados / DOA / no vendibles)

/* ---- Aviso en pantalla de si el cambio de existencias SÍ se subió o no ---- */
function ishopToast(ok, txt) {
  try {
    let t = document.getElementById("ishopSyncToast");
    if (!t) {
      t = document.createElement("div"); t.id = "ishopSyncToast";
      t.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:99999;padding:13px 16px;border-radius:14px;font:600 15px/1.35 -apple-system,system-ui,sans-serif;color:#fff;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.45);transition:opacity .25s;pointer-events:none";
      document.body.appendChild(t);
    }
    t.style.background = ok ? "#248a3d" : "#c93400"; t.textContent = txt; t.style.opacity = "1";
    clearTimeout(ishopToast.t); ishopToast.t = setTimeout(() => { t.style.opacity = "0"; }, ok ? 3500 : 7000);
  } catch (_) {}
}
window.ishopSyncToast = ishopToast;

/* ---- Cola de cambios pendientes (se guarda en el teléfono hasta que Firebase los confirme) ---- */
const PEND_KEY = "ishop_sync_pend_v1";   // { stock: {upc: delta}, fecha, hist: [entradas de historial] }
const pendLeer = () => { try { const p = JSON.parse(localStorage.getItem(PEND_KEY)); if (p && typeof p === "object") return { stock: p.stock || {}, fecha: p.fecha || "", hist: Array.isArray(p.hist) ? p.hist : [] }; } catch (_) {} return { stock: {}, fecha: "", hist: [] }; };
const pendGuardar = (p) => { try { if (!Object.keys(p.stock).length && !p.hist.length) localStorage.removeItem(PEND_KEY); else localStorage.setItem(PEND_KEY, JSON.stringify(p)); } catch (_) {} };
const pendAgregar = (delta, fecha, hist) => {
  const p = pendLeer();
  Object.keys(delta || {}).forEach(k => { const v = (p.stock[k] || 0) + delta[k]; if (v) p.stock[k] = v; else delete p.stock[k]; });
  if (fecha) p.fecha = fecha;
  (hist || []).forEach(h => { if (!p.hist.some(x => x.ts === h.ts)) p.hist.push(h); else p.hist = p.hist.map(x => x.ts === h.ts ? h : x); });
  pendGuardar(p);
};
window.ishopSyncPendientes = () => { const p = pendLeer(); return Object.keys(p.stock).length + p.hist.length; };

/* Disponible desde el primer momento: si Firebase aún no cargó (o no hay internet), el cambio queda en cola y se sube solo después. */
window.ishopSyncPush = function (prev, d) {
  if (pausaLeer() > 0) { ishopToast(false, "Modo pruebas: el cambio se guardó solo en este equipo."); return; }
  const base = (prev && prev.stock) || {}, nuevo = d.stock || {}, delta = {};
  new Set([...Object.keys(base), ...Object.keys(nuevo)]).forEach(k => { const x = (nuevo[k] || 0) - (base[k] || 0); if (x) delta[k] = x; });
  const ph = (prev && prev.historial) || [], idsP = new Set(ph.map(h => h.ts));
  const hNuevas = (d.historial || []).filter(h => !idsP.has(h.ts));
  pendAgregar(delta, d.fecha || "", hNuevas);
  ishopToast(false, "Sin conexión con Firebase: el cambio quedó guardado y se subirá solo cuando se conecte.");
};
const pausaLeer = () => { try { return +localStorage.getItem("ishop_sync_pausa") || 0; } catch (_) { return 0; } };

(async function () {
  let F;   // funciones de firestore
  let db, invRef, histCol, remoto = null, listo = false;
  const leer = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.stock) { if (!Array.isArray(d.historial)) d.historial = []; return d; } } catch (_) {} return { stock: {}, fecha: "", ultimoReporte: null, historial: [] }; };
  const guardarLocal = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) {} };
  const leerDemo = () => { try { const o = JSON.parse(localStorage.getItem(DEMO_KEY)); return o && typeof o === "object" ? o : {}; } catch (_) { return {}; } };
  const demoTxt = () => JSON.stringify(leerDemo());
  const leerNV = () => { try { const a = JSON.parse(localStorage.getItem(NV_KEY)); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
  const nvTxt = () => JSON.stringify(leerNV());
  const leerProx = () => { try { const a = JSON.parse(localStorage.getItem(PROX_KEY)); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
  const proxTxt = () => JSON.stringify(leerProx());
  const aviso = () => { try { window.dispatchEvent(new Event("ishop-remote")); } catch (_) {} };
  const estado = (t) => { window.ishopSyncEstado = t; try { window.dispatchEvent(new Event("ishop-sync-estado")); } catch (_) {} };

  const PAUSA = "ishop_sync_pausa";   // "ts" desde que se apagó; vacío = encendida
  const pausaDesde = () => { try { return +localStorage.getItem(PAUSA) || 0; } catch (_) { return 0; } };
  window.ishopSyncPausada = () => pausaDesde() > 0;

  try {
    const [A, Au, Fs] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
    F = Fs;
    const app = A.initializeApp(CFG);
    const auth = Au.getAuth(app);
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    invRef = F.doc(db, "existencias", "bodega");
    histCol = F.collection(db, "historial");
    await new Promise((ok, fail) => { Au.onAuthStateChanged(auth, u => { if (u) ok(); }); Au.signInAnonymously(auth).catch(fail); });
  } catch (e) { console.warn("Sync desactivado:", e); estado("sin sync"); return; }

  /* ---- Inventario: un solo oyente ---- */
  F.onSnapshot(invRef, snap => {
    if (pausaDesde()) { estado("pausado (solo local)"); return; }   // modo pruebas: no se pisa lo local
    if (snap.metadata.hasPendingWrites) return;               // eco de mi propio cambio
    if (!snap.exists()) {                                      // primera vez: sube lo que hay en este dispositivo
      const l = leer();
      if (Object.keys(l.stock).length) F.setDoc(invRef, { stock: l.stock, fecha: l.fecha || "", demo: demoTxt(), nv: nvTxt(), prox: proxTxt(), ts: Date.now() }).catch(() => {});
      listo = true; estado("en línea"); return;
    }
    const d = snap.data();
    // Demostración: si otro dispositivo la cambió, se copia aquí (si el documento aún no la trae, se deja la local)
    if (typeof d.demo === "string" && d.demo !== demoTxt()) { try { localStorage.setItem(DEMO_KEY, d.demo); } catch (_) {} aviso(); }
    if (typeof d.prox === "string" && d.prox !== proxTxt()) { try { localStorage.setItem(PROX_KEY, d.prox); } catch (_) {} aviso(); }   // Próximamente
    if (typeof d.nv === "string" && d.nv !== nvTxt()) { try { localStorage.setItem(NV_KEY, d.nv); } catch (_) {} aviso(); }
    remoto = { ...(d.stock || {}) };
    const l = leer();
    const igual = JSON.stringify(Object.keys(remoto).sort().map(k => [k, remoto[k]])) === JSON.stringify(Object.keys(l.stock).sort().map(k => [k, l.stock[k]]));
    if (!igual || (d.fecha || "") !== (l.fecha || "")) { guardarLocal({ ...l, stock: { ...remoto }, fecha: d.fecha || l.fecha || "" }); aviso(); }
    listo = true; estado(snap.metadata.fromCache ? "sin conexión" : "en línea");
    if (!snap.metadata.fromCache) vaciarPend();
  }, err => { console.warn(err); estado("sin sync"); });

  /* ---- Historial (ventas): NO se escucha todo el día. Se baja una sola vez cuando alguien abre "Ventas". ---- */
  window.ishopCargarHistorial = async function () {
    const snap = await F.getDocs(F.query(histCol, F.orderBy("ts", "desc"), F.limit(MAX_HIST)));
    const rem = snap.docs.map(x => x.data());
    const l = leer();
    const minTs = rem.length >= MAX_HIST ? rem[rem.length - 1].ts : 0;
    const viejos = (l.historial || []).filter(h => h.ts < minTs);
    const pend = (l.historial || []).filter(h => h.ts >= minTs && !rem.some(r => r.ts === h.ts) && Date.now() - h.ts < 60000);   // recién hechas, aún subiendo
    const nuevo = [...rem, ...pend, ...viejos].sort((a, b) => b.ts - a.ts).slice(0, 100);
    if (JSON.stringify(nuevo) !== JSON.stringify(l.historial)) guardarLocal({ ...l, historial: nuevo });
  };

  /* ---- Modo pruebas: apagar / encender ---- */
  window.ishopSyncPausa = async function (apagar) {
    if (apagar) { try { localStorage.setItem(PAUSA, String(Date.now())); } catch (_) {} estado("pausado (solo local)"); return; }
    const desde = pausaDesde(), l = leer();
    // Publica TODO lo local: reemplaza el inventario completo (lo agregado y lo borrado) y las entradas nuevas del historial.
    await F.setDoc(invRef, { stock: l.stock, fecha: l.fecha || "", demo: demoTxt(), nv: nvTxt(), prox: proxTxt(), ts: Date.now() });
    remoto = { ...l.stock };
    for (const h of (l.historial || [])) if (h.ts >= desde) await F.setDoc(F.doc(histCol, String(h.ts)), h);
    try { localStorage.removeItem(PAUSA); } catch (_) {}
    estado("en línea");
  };

  /* ---- Demostración: bodegaDemoSave() sube el mapa completo (texto JSON) ---- */
  window.ishopSyncDemo = function (m) {
    if (!F || !listo || pausaDesde()) return;
    F.setDoc(invRef, { demo: JSON.stringify(m || {}), ts: Date.now() }, { merge: true }).catch(e => console.warn(e));
  };

  /* ---- Próximamente: bodegaProxSave() sube la lista completa de modelos bloqueados (texto JSON) ---- */
  window.ishopSyncProx = function (a) {
    if (!F || !listo || pausaDesde()) return;
    F.setDoc(invRef, { prox: JSON.stringify(a || []), ts: Date.now() }, { merge: true }).catch(e => console.warn(e));
  };

  /* ---- Apartados / no vendibles: bodegaNVSave() sube la lista completa (texto JSON) ---- */
  window.ishopSyncNV = function (a) {
    if (!F || !listo || pausaDesde()) return;
    F.setDoc(invRef, { nv: JSON.stringify(a || []), ts: Date.now() }, { merge: true }).catch(e => console.warn(e));
  };

  /* ---- Historial de escaneos (menú oculto de Bodega) ----
     escaneos/{ts}        = datos del escaneo y sus renglones (ligero; "rev" controla que nadie pise cambios ajenos)
     escaneos_fotos/{ts}  = la foto, aparte para no bajarla hasta que se abre el escaneo ---- */
  const syncOn = () => F && listo && !pausaDesde();
  window.ishopEscaneoCrear = async function (meta, foto) {
    if (!syncOn()) throw new Error("sin sync");
    if (foto) await F.setDoc(F.doc(db, "escaneos_fotos", String(meta.ts)), { foto });
    await F.setDoc(F.doc(db, "escaneos", String(meta.ts)), meta);
  };
  window.ishopEscaneoFoto = async function (ts) {
    if (!syncOn()) return "";
    const s = await F.getDoc(F.doc(db, "escaneos_fotos", String(ts)));
    return s.exists() ? (s.data().foto || "") : "";
  };
  window.ishopEscaneoEditar = async function (ts, baseRev, patch) {
    if (!syncOn()) throw new Error("sin sync");
    const ref = F.doc(db, "escaneos", String(ts));
    return await F.runTransaction(db, async tx => {
      const s = await tx.get(ref);
      if (!s.exists()) throw new Error("noexiste");
      const cur = s.data();
      if ((cur.rev || 1) !== baseRev) { const e = new Error("conflicto"); e.actual = cur; throw e; }   // otra persona ya lo cambió
      const nuevo = { ...cur, ...patch, rev: baseRev + 1 };
      tx.set(ref, nuevo);
      return nuevo;
    });
  };
  window.ishopEscaneoBorrar = async function (ts) {   // quita la foto y deja una marca "borrado" para que los demás equipos también lo quiten
    if (!syncOn()) throw new Error("sin sync");
    try { await F.deleteDoc(F.doc(db, "escaneos_fotos", String(ts))); } catch (e) {}
    const ref = F.doc(db, "escaneos", String(ts));
    await F.runTransaction(db, async tx => { const s = await tx.get(ref); if (!s.exists()) return; const cur = s.data(); tx.set(ref, { ts: cur.ts, seccion: cur.seccion || "", borrado: true, rows: [], rev: (cur.rev || 1) + 1 }); });
  };
  window.ishopEscaneosEscuchar = function (cb) {
    const q = F.query(F.collection(db, "escaneos"), F.orderBy("ts", "desc"), F.limit(80));
    return F.onSnapshot(q, snap => {
      if (pausaDesde()) return;
      const docs = snap.docChanges().filter(c => c.type !== "removed").map(c => c.doc.data());
      if (docs.length) cb(docs);
    }, e => console.warn("Escaneos sin sync", e));
  };

  /* ---- Limpieza: rol del mes y firmas (colección "limpieza": rol_YYYY-MM y firmas_YYYY-MM) ---- */
  window.ishopLimGet = async function (id) { const s = await F.getDoc(F.doc(db, "limpieza", id)); return s.exists() ? s.data() : null; };
  window.ishopLimSet = function (id, patch) { return F.setDoc(F.doc(db, "limpieza", id), patch, { merge: true }); };
  window.ishopLimEscuchar = function (id, cb) { return F.onSnapshot(F.doc(db, "limpieza", id), s => cb(s.exists() ? s.data() : null), e => console.warn("Limpieza sin sync", e)); };
  window.ishopLimCrear = async function (id, data) {   // crea solo si no existe (si dos teléfonos lo intentan, gana el primero)
    const ref = F.doc(db, "limpieza", id);
    return await F.runTransaction(db, async tx => { const s = await tx.get(ref); if (s.exists()) return s.data(); tx.set(ref, data); return data; });
  };
  window.ishopLimAcceso = async function (id, dev, max) {   // mesa fija: solo "max" teléfonos distintos por mes
    const ref = F.doc(db, "limpieza", id);
    return await F.runTransaction(db, async tx => { const s = await tx.get(ref), acc = (s.exists() && s.data().accesos) || {}; if (acc[dev]) return true; if (Object.keys(acc).length >= max) return false; tx.set(ref, { accesos: { ...acc, [dev]: Date.now() } }, { merge: true }); return true; });
  };
  window.ishopLimpiarFotos = async function (dias) {   // borra fotos de escaneos más viejas que "dias" (el id del doc es la fecha en milisegundos)
    const corte = String(Date.now() - dias * 864e5);
    const snap = await F.getDocs(F.query(F.collection(db, "escaneos_fotos"), F.where(F.documentId(), "<", corte), F.limit(25)));
    await Promise.all(snap.docs.map(d => F.deleteDoc(d.ref)));
    return snap.size;
  };
  window.ishopLimBorrar = function (id) { return F.deleteDoc(F.doc(db, "limpieza", id)); };
  try { window.dispatchEvent(new Event("ishop-lim-listo")); } catch (_) {}

  /* ---- Subir cambios: bodegaSave(prev → d) ----
     Usa incrementos (+/-), así que no necesita esperar a que baje el inventario para ser correcto.
     Si Firebase rechaza o no hay conexión, el cambio queda en cola (localStorage) y se reintenta solo. */
  const MSG_OK = "✓ Subido: las existencias ya se ven en todos los dispositivos.";
  const enviarInv = (payload, delta, fecha, hist) => {
    let fin = false;
    const t = setTimeout(() => { if (!fin) ishopToast(false, "Sin conexión estable: el cambio está guardado y se subirá solo al reconectar."); }, 6000);
    return F.setDoc(invRef, payload, { merge: true })
      .then(() => { fin = true; clearTimeout(t); ishopToast(true, MSG_OK); })
      .catch(e => { fin = true; clearTimeout(t); console.warn(e); remoto = null; pendAgregar(delta, fecha, hist); ishopToast(false, "No se pudo subir (" + (e && (e.code || e.message) || "error") + "). Quedó guardado en este equipo y se reintentará."); });
  };
  async function vaciarPend() {
    if (!F || pausaDesde()) return;
    const p = pendLeer();
    if (!Object.keys(p.stock).length && !p.hist.length) return;
    pendGuardar({ stock: {}, fecha: "", hist: [] });   // se limpia primero; si falla, enviarInv lo vuelve a poner
    const delta = {}; Object.keys(p.stock).forEach(k => { delta[k] = F.increment(p.stock[k]); });
    try {
      if (Object.keys(delta).length || p.fecha) {
        await F.setDoc(invRef, { stock: delta, fecha: p.fecha || (leer().fecha || ""), ts: Date.now() }, { merge: true });
      }
      for (const h of p.hist) await F.setDoc(F.doc(histCol, String(h.ts)), h);
      ishopToast(true, "✓ Se subieron los cambios que estaban pendientes.");
    } catch (e) {
      console.warn(e); pendAgregar(p.stock, p.fecha, p.hist);
      ishopToast(false, "Todavía no se pudieron subir los cambios pendientes (" + (e && (e.code || e.message) || "error") + ").");
    }
  }
  window.addEventListener("online", () => { if (listo) vaciarPend(); });
  window.ishopSyncReintentar = vaciarPend;

  window.ishopSyncPush = function (prev, d) {
    if (pausaDesde()) { ishopToast(false, "Modo pruebas: el cambio se guardó solo en este equipo."); return; }
    const base = remoto || (prev && prev.stock) || {};
    const nuevo = d.stock || {};
    const dnum = {}, delta = {};
    new Set([...Object.keys(base), ...Object.keys(nuevo)]).forEach(k => {
      const x = (nuevo[k] || 0) - (base[k] || 0);
      if (x) { dnum[k] = x; delta[k] = F.increment(x); }   // suma/resta (no pisa lo que hizo otro al mismo tiempo)
    });
    const ph = (prev && prev.historial) || [], nh = d.historial || [];
    const idsP = new Set(ph.map(h => h.ts)), idsN = new Set(nh.map(h => h.ts));
    const hNuevas = nh.filter(h => !idsP.has(h.ts));
    if (Object.keys(dnum).length || (d.fecha || "") !== ((prev && prev.fecha) || "")) {
      remoto = { ...nuevo };
      enviarInv({ stock: delta, fecha: d.fecha || "", ts: Date.now() }, dnum, d.fecha || "", []);
    }
    nh.forEach(h => {
      if (!idsP.has(h.ts)) F.setDoc(F.doc(histCol, String(h.ts)), h).catch(() => { pendAgregar({}, "", [h]); });                 // entrada nueva
      else { const o = ph.find(x => x.ts === h.ts); if (o && !o.deshecha && h.deshecha) F.setDoc(F.doc(histCol, String(h.ts)), h).catch(() => { pendAgregar({}, "", [h]); }); }   // venta marcada como deshecha
    });
    ph.forEach(h => { if (!idsN.has(h.ts)) F.deleteDoc(F.doc(histCol, String(h.ts))).catch(() => {}); });   // quitada (deshacer inmediato)
  };
  vaciarPend();   // si quedó algo pendiente de una sesión anterior
})();
