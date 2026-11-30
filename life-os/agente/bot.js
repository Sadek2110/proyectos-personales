// API REST en /api/bot/v1 para el asistente de WhatsApp en n8n.
// Reutiliza las mismas herramientas y validaciones que el agente y el servidor MCP.
'use strict';

const { ahoraLocal, sumarDias } = require('./hora.js');
const { actividadesPendientes, cargarTemario } = require('./herramientas.js');
const { resumenSimple } = require('./planificador.js');

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

function esValidacion(msg) {
  return (
    msg.startsWith('Falta ') ||
    msg.startsWith('El campo ') ||
    msg.startsWith('La hora de fin ') ||
    msg.startsWith('Los eventos repetidos ') ||
    msg.startsWith('Indica ') ||
    msg.startsWith('Parámetro ') ||
    msg.startsWith('JSON ')
  );
}

function esNoEncontrado(msg) {
  return msg.startsWith('No existe ') || msg.includes('no encontrado') || msg.includes('No se encontró');
}

function codigoError(e) {
  const msg = String(e?.message || e || '');
  if (esNoEncontrado(msg)) return 404;
  if (esValidacion(msg)) return 400;
  return 424;
}

function boolParam(val, nombre) {
  if (val === undefined || val === null || val === '') return undefined;
  if (val === 'true' || val === '1' || val === true) return true;
  if (val === 'false' || val === '0' || val === false) return false;
  throw new Error(`Parámetro "${nombre}" no válido: usa true o false`);
}

function numParam(val, nombre) {
  if (val === undefined || val === null || val === '') return undefined;
  const n = Number(val);
  if (!Number.isFinite(n)) throw new Error(`Parámetro "${nombre}" debe ser numérico`);
  return n;
}

function crearBotApi({
  herramientas,
  llamarGoogle,
  almacenTemario,
  refrescarWatcher,
  tz = 'Europe/Madrid',
  ahora = () => new Date(),
  tokenValido,
  leerCuerpo,
  json,
}) {
  const llamar = (nombre, args = {}) => {
    const h = herramientas.buscar(nombre);
    if (!h) throw new Error(`Herramienta no disponible: ${nombre}`);
    return herramientas.ejecutar(h, args);
  };

  async function leerJson(req) {
    const raw = (await leerCuerpo(req, 256 * 1024)) || '';
    if (!raw.trim()) return {};
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('JSON no válido: se esperaba un objeto');
      }
      return parsed;
    } catch (e) {
      if (e.message.startsWith('JSON no válido')) throw e;
      throw new Error('JSON no válido en el cuerpo de la petición');
    }
  }

  async function resumenHoy(fechaQuery) {
    const hoy = fechaQuery || ahoraLocal(ahora(), tz).slice(0, 10);
    if (!RE_FECHA.test(hoy)) throw new Error('Parámetro "fecha" debe tener formato yyyy-MM-dd');

    const [temario, datos, eventos, hecho, novRes] = await Promise.all([
      cargarTemario(),
      llamar('obtenerDatos'),
      llamar('obtenerEventos', { desde: hoy, dias: 3 }),
      llamarGoogle('obtenerClase', []),
      llamar('obtenerNovedadesClase', { dias: 7 }),
    ]);

    const actual = almacenTemario ? almacenTemario.obtener() : null;
    const modulos = actual?.modulos || temario.CLASE;
    const mapaIds = actual?.mapaIds || {};
    const actividades = actividadesPendientes(temario, hecho, datos.tareas, modulos, mapaIds);

    const eventosHoy = eventos
      .filter(e => (e.diaCompleto ? e.inicio.slice(0, 10) <= hoy && e.fin.slice(0, 10) > hoy : e.inicio.slice(0, 10) === hoy))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
    const eventosProximos = eventos
      .filter(e => e.inicio.slice(0, 10) > hoy)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));

    const pendientes = datos.tareas.filter(t => !t.completada);
    const tareasParaHoy = pendientes.filter(t => t.fecha && t.fecha.slice(0, 10) === hoy);
    const tareasVencidas = pendientes.filter(t => t.fecha && t.fecha.slice(0, 10) < hoy);
    const comprasFaltan = datos.compras.filter(p => p.stock === 'Falta');
    const manana = sumarDias(hoy, 1);
    const entregasProximas = actividades
      .filter(a => a.fecha && a.fecha.slice(0, 10) >= hoy)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    const entregasUrgentes = entregasProximas.filter(a => a.fecha.slice(0, 10) <= manana);

    const texto = resumenSimple(
      { eventos, tareas: datos.tareas, compras: datos.compras, actividades },
      hoy,
    );

    return {
      hoy,
      texto,
      eventosHoy,
      eventosProximos,
      tareasParaHoy,
      tareasVencidas,
      tareasPendientesTotal: pendientes.length,
      comprasFaltan,
      entregasProximas,
      entregasUrgentes,
      novedadesClase: novRes.novedades || [],
    };
  }

  return async function atenderBot(req, res, url) {
    const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
    if (!m || !tokenValido(m[1].trim())) {
      res.setHeader('WWW-Authenticate', 'Bearer');
      return json(res, 401, { ok: false, error: 'No autorizado' });
    }

    const metodo = req.method;
    const subruta = url.pathname.slice('/api/bot/v1'.length).replace(/\/+$/, '') || '/';
    const partes = subruta.split('/').filter(Boolean).map(s => decodeURIComponent(s));
    const q = url.searchParams;

    try {
      // --- Resumen del día y datos globales ---
      if ((subruta === '/summary/today' || subruta === '/resumen/hoy') && metodo === 'GET') {
        return json(res, 200, { ok: true, data: await resumenHoy(q.get('fecha') || undefined) });
      }
      if (subruta === '/datos' && metodo === 'GET') {
        return json(res, 200, { ok: true, data: await llamar('obtenerDatos') });
      }

      // --- 1. Compras ---
      if (partes[0] === 'compras') {
        if (partes.length === 1 && metodo === 'GET') {
          const { compras } = await llamar('obtenerDatos');
          const stock = q.get('stock');
          if (stock && stock !== 'Falta' && stock !== 'En casa') {
            throw new Error('El campo "stock" debe ser uno de: Falta, En casa');
          }
          const lista = stock ? compras.filter(p => p.stock === stock) : compras;
          return json(res, 200, { ok: true, data: lista });
        }
        if (partes.length === 1 && (metodo === 'POST' || metodo === 'PUT')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('guardarProducto', cuerpo) });
        }
        if (partes.length === 2 && partes[1] === 'stock' && (metodo === 'POST' || metodo === 'PATCH')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('cambiarStock', cuerpo) });
        }
        if (partes.length === 3 && partes[2] === 'stock' && (metodo === 'PATCH' || metodo === 'POST')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('cambiarStock', { id: partes[1], stock: cuerpo.stock }) });
        }
        if (partes.length === 2 && partes[1] === 'borrar' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('borrarProducto', { id: cuerpo.id }) });
        }
        if (partes.length === 2 && metodo === 'DELETE') {
          return json(res, 200, { ok: true, data: await llamar('borrarProducto', { id: partes[1] }) });
        }
        if (partes.length === 2 && (metodo === 'PATCH' || metodo === 'PUT')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('guardarProducto', { ...cuerpo, id: partes[1] }) });
        }
      }

      // --- 2. Tareas ---
      if (partes[0] === 'tareas') {
        if (partes.length === 1 && metodo === 'GET') {
          const { tareas } = await llamar('obtenerDatos');
          const pendientes = boolParam(q.get('pendientes'), 'pendientes');
          const lista = pendientes === undefined ? tareas : tareas.filter(t => t.completada === !pendientes);
          return json(res, 200, { ok: true, data: lista });
        }
        if (partes.length === 1 && (metodo === 'POST' || metodo === 'PUT')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('guardarTarea', cuerpo) });
        }
        if (partes.length === 2 && partes[1] === 'marcar' && (metodo === 'POST' || metodo === 'PATCH')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('marcarTarea', cuerpo) });
        }
        if (partes.length === 3 && partes[2] === 'marcar' && (metodo === 'PATCH' || metodo === 'POST')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('marcarTarea', { id: partes[1], hecha: cuerpo.hecha }) });
        }
        if (partes.length === 2 && partes[1] === 'borrar' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('borrarTarea', { id: cuerpo.id }) });
        }
        if (partes.length === 2 && metodo === 'DELETE') {
          return json(res, 200, { ok: true, data: await llamar('borrarTarea', { id: partes[1] }) });
        }
        if (partes.length === 2 && (metodo === 'PATCH' || metodo === 'PUT')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('guardarTarea', { ...cuerpo, id: partes[1] }) });
        }
      }

      // --- 3. Horario / Calendario ---
      if (partes[0] === 'horario') {
        if (partes.length === 2 && partes[1] === 'eventos' && metodo === 'GET') {
          const args = {};
          if (q.get('desde')) args.desde = q.get('desde');
          const dias = numParam(q.get('dias'), 'dias');
          if (dias !== undefined) args.dias = dias;
          return json(res, 200, { ok: true, data: await llamar('obtenerEventos', args) });
        }
        if (partes.length === 2 && partes[1] === 'calendarios' && metodo === 'GET') {
          return json(res, 200, { ok: true, data: await llamar('obtenerCalendarios') });
        }
        if (partes.length === 2 && partes[1] === 'eventos' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('crearEvento', cuerpo) });
        }
        if (partes.length === 3 && partes[1] === 'eventos' && partes[2] === 'borrar' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('borrarEvento', { id: cuerpo.id }) });
        }
        if (partes.length === 3 && partes[1] === 'eventos' && metodo === 'DELETE') {
          return json(res, 200, { ok: true, data: await llamar('borrarEvento', { id: partes[2] }) });
        }
      }

      // --- 4. Rutas ---
      if (partes[0] === 'rutas') {
        if (partes.length === 1 && metodo === 'GET') {
          return json(res, 200, { ok: true, data: await llamar('obtenerRutas') });
        }
        if (partes.length === 1 && (metodo === 'POST' || metodo === 'PUT')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('guardarRuta', cuerpo) });
        }
        if (partes.length === 2 && partes[1] === 'recalcular' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('recalcularRuta', { id: cuerpo.id }) });
        }
        if (partes.length === 3 && partes[2] === 'recalcular' && metodo === 'POST') {
          return json(res, 200, { ok: true, data: await llamar('recalcularRuta', { id: partes[1] }) });
        }
        if (partes.length === 2 && partes[1] === 'borrar' && metodo === 'POST') {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('borrarRuta', { id: cuerpo.id }) });
        }
        if (partes.length === 2 && metodo === 'DELETE') {
          return json(res, 200, { ok: true, data: await llamar('borrarRuta', { id: partes[1] }) });
        }
      }

      // --- 5. Clase ---
      if (partes[0] === 'clase') {
        if (partes.length === 1 && metodo === 'GET') {
          const todo = boolParam(q.get('todo'), 'todo');
          return json(res, 200, { ok: true, data: await llamar('obtenerClase', todo !== undefined ? { todo } : {}) });
        }
        if (partes.length === 2 && partes[1] === 'temario' && metodo === 'GET') {
          return json(res, 200, { ok: true, data: almacenTemario ? almacenTemario.obtener() : null });
        }
        if (partes.length === 2 && partes[1] === 'novedades' && metodo === 'GET') {
          const args = {};
          const dias = numParam(q.get('dias'), 'dias');
          if (dias !== undefined) args.dias = dias;
          if (q.get('modulo')) args.modulo = q.get('modulo');
          return json(res, 200, { ok: true, data: await llamar('obtenerNovedadesClase', args) });
        }
        if (partes.length === 2 && partes[1] === 'calificaciones' && metodo === 'GET') {
          const args = {};
          if (q.get('modulo')) args.modulo = q.get('modulo');
          return json(res, 200, { ok: true, data: await llamar('obtenerCalificacionesClase', args) });
        }
        if (partes.length === 2 && partes[1] === 'marcar' && (metodo === 'POST' || metodo === 'PATCH')) {
          const cuerpo = await leerJson(req);
          return json(res, 200, { ok: true, data: await llamar('marcarClase', cuerpo) });
        }
        if (partes.length === 2 && partes[1] === 'refrescar' && metodo === 'POST') {
          if (typeof refrescarWatcher !== 'function') {
            return json(res, 200, { ok: true, data: { disparado: false, watcher: null, temario: almacenTemario ? almacenTemario.obtener() : null } });
          }
          return json(res, 200, { ok: true, data: await refrescarWatcher() });
        }
      }

      // Si la ruta base existe pero el método no coincide
      const rutasConocidas = new Set([
        '/summary/today', '/resumen/hoy', '/datos',
        '/compras', '/compras/stock', '/compras/borrar',
        '/tareas', '/tareas/marcar', '/tareas/borrar',
        '/horario/eventos', '/horario/calendarios', '/horario/eventos/borrar',
        '/rutas', '/rutas/recalcular', '/rutas/borrar',
        '/clase', '/clase/temario', '/clase/novedades', '/clase/calificaciones', '/clase/marcar', '/clase/refrescar',
      ]);
      if (rutasConocidas.has(subruta)) {
        return json(res, 405, { ok: false, error: 'Método no permitido' });
      }
      return json(res, 404, { ok: false, error: 'Ruta no encontrada' });
    } catch (e) {
      const status = codigoError(e);
      return json(res, status, { ok: false, error: e.message });
    }
  };
}

module.exports = { crearBotApi };
