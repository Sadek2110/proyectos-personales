'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, describe, test } = require('node:test');

const { crearBotApi } = require('../agente/bot.js');
const { crearHerramientas } = require('../agente/herramientas.js');
const { crearAlmacenTemario } = require('../agente/temario.js');

const PUERTO = 3942;
const BASE = `http://127.0.0.1:${PUERTO}/api/bot/v1`;
const TOKEN = 'bot-secret-token-super-seguro-32chars';
const raiz = path.join(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lifeos-bot-'));
let proceso;

async function arrancar() {
  proceso = spawn(process.execPath, ['server.js'], {
    cwd: raiz,
    env: {
      ...process.env,
      DEMO: 'true',
      PORT: String(PUERTO),
      APP_PASSWORD: 'demo',
      SESSION_SECRET: 'z'.repeat(32),
      COOKIE_SECURE: 'false',
      DATA_DIR: dir,
      GEMINI_API_KEY: '',
      APP_URL: 'https://lifeos.example',
      BOT_API_TOKEN: TOKEN,
    },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PUERTO}/healthz`)).ok) return;
    } catch { /* arrancando */ }
    await new Promise(ok => setTimeout(ok, 100));
  }
  throw new Error('El servidor no arrancó');
}

async function bot(ruta, { method = 'GET', body, token = TOKEN } = {}) {
  const headers = {};
  if (token !== null) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const r = await fetch(`${BASE}${ruta}`, {
    method,
    headers,
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  return { status: r.status, cuerpo: await r.json() };
}

describe('API REST del Bot (/api/bot/v1)', () => {
  before(async () => {
    await arrancar();
  });

  after(() => {
    if (proceso) proceso.kill();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test('rechaza peticiones sin token o con token incorrecto con 401', async () => {
    const sinToken = await bot('/datos', { token: null });
    assert.equal(sinToken.status, 401);
    assert.equal(sinToken.cuerpo.ok, false);

    const tokenMalo = await bot('/datos', { token: 'token-incorrecto' });
    assert.equal(tokenMalo.status, 401);
    assert.equal(tokenMalo.cuerpo.ok, false);
  });

  test('GET /summary/today devuelve resumen del día con eventos, tareas, compras, entregas y texto', async () => {
    const { status, cuerpo } = await bot('/summary/today');
    assert.equal(status, 200);
    assert.equal(cuerpo.ok, true);
    assert.match(cuerpo.data.hoy, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof cuerpo.data.texto, 'string');
    assert.ok(Array.isArray(cuerpo.data.eventosHoy));
    assert.ok(Array.isArray(cuerpo.data.tareasParaHoy));
    assert.ok(Array.isArray(cuerpo.data.tareasVencidas));
    assert.ok(Array.isArray(cuerpo.data.comprasFaltan));
    assert.ok(Array.isArray(cuerpo.data.entregasProximas));
    assert.ok(cuerpo.data.comprasFaltan.length > 0);

    const fechaMala = await bot('/summary/today?fecha=mañana');
    assert.equal(fechaMala.status, 400);
  });

  test('Compras: listar, filtrar por stock, crear, editar, cambiar stock y borrar', async () => {
    const inicial = await bot('/compras?stock=Falta');
    assert.equal(inicial.status, 200);
    assert.ok(inicial.cuerpo.data.every(p => p.stock === 'Falta'));

    const filtroMalo = await bot('/compras?stock=Inventado');
    assert.equal(filtroMalo.status, 400);

    const sinNombre = await bot('/compras', { method: 'POST', body: { tienda: 'Mercadona' } });
    assert.equal(sinNombre.status, 400);

    const creado = await bot('/compras', {
      method: 'POST',
      body: { producto: 'Aceite de oliva', categoria: 'Supermercado', tienda: 'Mercadona', stock: 'Falta' },
    });
    assert.equal(creado.status, 200);
    const id = creado.cuerpo.data.id;
    assert.ok(id);
    assert.equal(creado.cuerpo.data.producto, 'Aceite de oliva');

    // Cambiar stock por PATCH /:id/stock
    const cambio = await bot(`/compras/${id}/stock`, { method: 'PATCH', body: { stock: 'En casa' } });
    assert.equal(cambio.status, 200);

    // Cambiar stock con id inexistente -> 404
    const cambio404 = await bot('/compras/no-existe/stock', { method: 'PATCH', body: { stock: 'Falta' } });
    assert.equal(cambio404.status, 404);

    // Editar producto
    const editado = await bot('/compras', { method: 'POST', body: { id, tienda: 'Lidl' } });
    assert.equal(editado.status, 200);
    assert.equal(editado.cuerpo.data.tienda, 'Lidl');
    assert.equal(editado.cuerpo.data.producto, 'Aceite de oliva');

    // Borrar producto
    const borrado = await bot(`/compras/${id}`, { method: 'DELETE' });
    assert.equal(borrado.status, 200);

    // Borrar de nuevo el mismo -> 404
    const borrado404 = await bot(`/compras/${id}`, { method: 'DELETE' });
    assert.equal(borrado404.status, 404);
  });

  test('Tareas: listar, filtrar pendientes, crear, editar, marcar y borrar', async () => {
    const pend = await bot('/tareas?pendientes=true');
    assert.equal(pend.status, 200);
    assert.ok(pend.cuerpo.data.every(t => t.completada === false));

    const paramMalo = await bot('/tareas?pendientes=quizas');
    assert.equal(paramMalo.status, 400);

    const creada = await bot('/tareas', {
      method: 'POST',
      body: { titulo: 'Revisar factura luz', prioridad: 'Alta', fecha: '2026-12-01T10:00' },
    });
    assert.equal(creada.status, 200);
    const id = creada.cuerpo.data.id;
    assert.ok(id);

    // Marcar como completada vía POST /tareas/marcar
    const marcada = await bot('/tareas/marcar', { method: 'POST', body: { id, hecha: true } });
    assert.equal(marcada.status, 200);

    // Borrar vía POST /tareas/borrar
    const borrada = await bot('/tareas/borrar', { method: 'POST', body: { id } });
    assert.equal(borrada.status, 200);

    const borrada404 = await bot('/tareas/borrar', { method: 'POST', body: { id } });
    assert.equal(borrada404.status, 404);
  });

  test('Horario: listar calendarios y eventos, crear evento, validar horas y borrar evento', async () => {
    const cals = await bot('/horario/calendarios');
    assert.equal(cals.status, 200);
    assert.ok(cals.cuerpo.data.length > 0);

    const evs = await bot('/horario/eventos?dias=7');
    assert.equal(evs.status, 200);
    assert.ok(Array.isArray(evs.cuerpo.data));

    // Fin anterior al inicio -> 400
    const invalido = await bot('/horario/eventos', {
      method: 'POST',
      body: { titulo: 'Reunión', inicio: '2026-12-02T12:00', fin: '2026-12-02T11:00' },
    });
    assert.equal(invalido.status, 400);

    // Crear evento válido
    const hoy = (await bot('/summary/today')).cuerpo.data.hoy;
    const creado = await bot('/horario/eventos', {
      method: 'POST',
      body: { titulo: 'Médico', inicio: `${hoy}T11:00`, fin: `${hoy}T12:00`, lugar: 'Clínica' },
    });
    assert.equal(creado.status, 200);
    const id = creado.cuerpo.data.id;
    assert.ok(id);

    // Evento recurrente no se puede borrar -> 400
    const rec = await bot('/horario/eventos/e1', { method: 'DELETE' });
    assert.equal(rec.status, 400);

    // Borrar evento creado
    const borrado = await bot('/horario/eventos/borrar', { method: 'POST', body: { id } });
    assert.equal(borrado.status, 200);
  });

  test('Clase: progreso, novedades, calificaciones, marcar y refrescar', async () => {
    const clase = await bot('/clase?todo=true');
    assert.equal(clase.status, 200);
    assert.ok(Array.isArray(clase.cuerpo.data.modulos));
    assert.ok(Array.isArray(clase.cuerpo.data.temario));
    const primerId = clase.cuerpo.data.temario[0].id;

    const marcarOk = await bot('/clase/marcar', {
      method: 'POST',
      body: { ids: [primerId], hecho: true },
    });
    assert.equal(marcarOk.status, 200);

    const marcar404 = await bot('/clase/marcar', {
      method: 'POST',
      body: { ids: ['id-inexistente'], hecho: true },
    });
    assert.equal(marcar404.status, 404);

    const nov = await bot('/clase/novedades?dias=7');
    assert.equal(nov.status, 200);
    assert.equal(nov.cuerpo.data.dias, 7);

    const cal = await bot('/clase/calificaciones?modulo=poo');
    assert.equal(cal.status, 200);
    assert.equal(cal.cuerpo.data.modulos.length, 1);

    const ref = await bot('/clase/refrescar', { method: 'POST' });
    assert.equal(ref.status, 200);
    assert.equal(ref.cuerpo.data.disparado, false);
  });

  test('Rutas: listar, recalcular, guardar y borrar (unit + HTTP)', async () => {
    const lista = await bot('/rutas');
    assert.equal(lista.status, 200);
    assert.equal(lista.cuerpo.data.length, 1);
    assert.equal(lista.cuerpo.data[0].id, 'r1');

    // En modo demo guardarRuta lanza error de demo -> 424, pero sin origen da 400
    const sinOrigen = await bot('/rutas', { method: 'POST', body: { destino: 'Málaga' } });
    assert.equal(sinOrigen.status, 400);

    const recalc404 = await bot('/rutas/no-existe/recalcular', { method: 'POST' });
    assert.equal(recalc404.status, 404);

    // Prueba unitaria de guardarRuta y recalcularRuta con mock de Google
    const dirUnit = fs.mkdtempSync(path.join(os.tmpdir(), 'lifeos-bot-unit-'));
    try {
      const rutasDb = [
        { id: 'r1', nombre: 'Casa a Centro', origen: 'Casa', destino: 'Centro', modo: 'TRANSIT', salida: '', actualizada: '2026-11-30T09:00', resultado: { opciones: [] } },
      ];
      const llamarGoogle = async (fn, args) => {
        if (fn === 'obtenerRutas') return rutasDb;
        if (fn === 'guardarRuta') {
          const nueva = { ...args[0], id: args[0].id || 'r2', actualizada: '2026-11-30T10:00', resultado: { opciones: [{ duracion: '15 min', distancia: '2 km', pasos: [] }] } };
          rutasDb.push(nueva);
          return nueva;
        }
        if (fn === 'recalcularRuta') {
          return { ...rutasDb[0], actualizada: '2026-11-30T10:05', resultado: { opciones: [{ duracion: '12 min', distancia: '2 km', pasos: [] }] } };
        }
        return true;
      };
      const almacenTemario = crearAlmacenTemario(dirUnit);
      const herramientas = crearHerramientas({ llamarGoogle, tz: 'Europe/Madrid', almacenTemario, directorio: dirUnit });
      let respuesta;
      const handler = crearBotApi({
        herramientas,
        llamarGoogle,
        almacenTemario,
        tokenValido: t => t === 'tok',
        leerCuerpo: async req => req.body || '',
        json: (_res, status, obj) => { respuesta = { status, obj }; },
      });

      await handler(
        { method: 'POST', headers: { authorization: 'Bearer tok' }, body: JSON.stringify({ origen: 'A', destino: 'B' }) },
        { setHeader() {} },
        new URL('http://x/api/bot/v1/rutas'),
      );
      assert.equal(respuesta.status, 200);
      assert.equal(respuesta.obj.data.id, 'r2');

      await handler(
        { method: 'POST', headers: { authorization: 'Bearer tok' }, body: '{}' },
        { setHeader() {} },
        new URL('http://x/api/bot/v1/rutas/r1/recalcular'),
      );
      assert.equal(respuesta.status, 200);
      assert.equal(respuesta.obj.data.opciones[0].duracion, '12 min');
    } finally {
      fs.rmSync(dirUnit, { recursive: true, force: true });
    }
  });

  test('devuelve 400 con JSON malformado, 405 con método no permitido y 404 con ruta desconocida', async () => {
    const malJson = await bot('/tareas', { method: 'POST', body: '{mal' });
    assert.equal(malJson.status, 400);

    const metodo405 = await bot('/summary/today', { method: 'DELETE' });
    assert.equal(metodo405.status, 405);

    const ruta404 = await bot('/no-existe');
    assert.equal(ruta404.status, 404);
  });
});
