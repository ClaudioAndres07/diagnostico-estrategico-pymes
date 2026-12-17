import test from 'node:test';
import assert from 'node:assert/strict';
import { PROVEEDORES } from '../src/ia/proveedores.js';
import { clasificarHTTP, ErrorIA } from '../src/ia/errores.js';
import { extraerJSON, validarRevision, validarSugerencias } from '../src/ia/validar.js';
import { generar, listarModelos } from '../src/ia/cliente.js';
import { promptSugerencias, promptRevision, datosParaIA } from '../src/ia/prompt.js';
import { proyectoEjemploCompleto } from '../src/data/ejemplo.js';

const resp = (status, cuerpo) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) });

test('las peticiones llevan la clave en cabeceras, nunca en la URL ni en el cuerpo', () => {
  for (const p of Object.values(PROVEEDORES)) {
    const q = p.peticion({ clave: 'CLAVE-SECRETA', modelo: 'm', sistema: 's', usuario: 'u', maxTokens: 10 });
    assert.ok(!q.url.includes('CLAVE-SECRETA'), p.id + ' url');
    assert.ok(!q.init.body.includes('CLAVE-SECRETA'), p.id + ' cuerpo');
    assert.ok(Object.values(q.init.headers).some((v) => String(v).includes('CLAVE-SECRETA')), p.id + ' cabecera');
    const l = p.peticionModelos('CLAVE-SECRETA');
    assert.ok(!l.url.includes('CLAVE-SECRETA'));
  }
  const a = PROVEEDORES.anthropic.peticion({ clave: 'k', modelo: 'm', sistema: 's', usuario: 'u', maxTokens: 5 });
  assert.equal(a.init.headers['anthropic-dangerous-direct-browser-access'], 'true');
});

test('lectura de respuestas de cada proveedor', () => {
  assert.equal(PROVEEDORES.anthropic.leerTexto({ content: [{ type: 'text', text: 'hola' }] }), 'hola');
  assert.equal(PROVEEDORES.openai.leerTexto({ choices: [{ message: { content: 'hola' }, finish_reason: 'stop' }] }), 'hola');
  assert.equal(PROVEEDORES.gemini.leerTexto({ candidates: [{ content: { parts: [{ text: 'ho' }, { text: 'la' }] } }] }), 'hola');
  assert.throws(() => PROVEEDORES.gemini.leerTexto({ promptFeedback: { blockReason: 'SAFETY' } }), (e) => e.codigo === 'bloqueada');
  assert.throws(() => PROVEEDORES.openai.leerTexto({ choices: [] }), (e) => e.codigo === 'respuesta');
});

test('lista de modelos: filtra y sugiere sin fijar nombres', () => {
  const g = PROVEEDORES.gemini.leerModelos({ models: [{ name: 'models/gemini-x-pro', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-x-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embedding-1', supportedGenerationMethods: ['embedContent'] }] });
  assert.deepEqual(g.map((m) => m.id), ['gemini-x-pro', 'gemini-x-flash']);
  assert.equal(PROVEEDORES.gemini.elegirPorDefecto(g).id, 'gemini-x-flash');
  const o = PROVEEDORES.openai.leerModelos({ data: [{ id: 'gpt-z' }, { id: 'gpt-z-mini' }, { id: 'text-embedding-3' }, { id: 'gpt-z-audio-preview' }, { id: 'whisper-1' }] });
  assert.deepEqual(o.map((m) => m.id), ['gpt-z', 'gpt-z-mini']);
  assert.equal(PROVEEDORES.openai.elegirPorDefecto(o).id, 'gpt-z-mini');
});

test('catálogo: estados HTTP a códigos con acción', () => {
  assert.equal(clasificarHTTP(401, {}), 'clave_invalida');
  assert.equal(clasificarHTTP(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }), 'clave_invalida');
  assert.equal(clasificarHTTP(400, { error: { message: 'Your credit balance is too low' } }), 'sin_saldo');
  assert.equal(clasificarHTTP(429, { error: { code: 'insufficient_quota', message: 'You exceeded your current quota' } }), 'sin_saldo');
  assert.equal(clasificarHTTP(429, { error: { message: 'Rate limit reached for requests per minute' } }), 'limite');
  assert.equal(clasificarHTTP(404, {}), 'modelo');
  assert.equal(clasificarHTTP(529, {}), 'servidor');
  assert.ok(new ErrorIA('red').accion.length > 10);
});

test('cliente: éxito, error HTTP, caída de red y tiempo máximo', async () => {
  const ok = await generar('anthropic', { clave: 'k', modelo: 'm', sistema: 's', usuario: 'u' }, { fetchFn: async () => resp(200, { content: [{ type: 'text', text: '{"a":1}' }] }) });
  assert.equal(ok, '{"a":1}');
  await assert.rejects(generar('openai', { clave: 'k', modelo: 'm', sistema: 's', usuario: 'u' }, { fetchFn: async () => resp(401, { error: { message: 'Incorrect API key' } }) }), (e) => e.codigo === 'clave_invalida');
  await assert.rejects(generar('gemini', { clave: 'k', modelo: 'm', sistema: 's', usuario: 'u' }, { fetchFn: async () => { throw new TypeError('Failed to fetch'); } }), (e) => e.codigo === 'red');
  await assert.rejects(generar('gemini', { clave: 'k', modelo: 'm', sistema: 's', usuario: 'u' }, { fetchFn: (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('x'), { name: 'AbortError' })))), tiempoMs: 20 }), (e) => e.codigo === 'tiempo');
  await assert.rejects(generar('gemini', { clave: '', modelo: 'm', sistema: 's', usuario: 'u' }), (e) => e.codigo === 'sin_clave');
  const lm = await listarModelos('gemini', 'k', { fetchFn: async () => resp(200, { models: [{ name: 'models/gemini-a-flash', supportedGenerationMethods: ['generateContent'] }] }) });
  assert.equal(lm.sugerido.id, 'gemini-a-flash');
});

test('validador: tolera ```json, acota, descarta lo malo y exige al menos una', () => {
  const t = '```json\n{"observaciones":[{"titulo":"A","detalle":"x","paso":"mefe","severidad":"ALTA"},{"titulo":"a","detalle":"duplicada"},{"titulo":"","detalle":"sin título"},{"titulo":"B","detalle":"y","paso":"inventado","severidad":"???"},"basura"]}\n```';
  const r = validarRevision(t, ['mefe', 'plan']);
  assert.equal(r.length, 2);
  assert.equal(r[0].severidad, 'alta');
  assert.equal(r[0].paso, 'mefe');
  assert.equal(r[1].paso, null);
  assert.equal(r[1].severidad, 'media');
  const largo = JSON.stringify({ observaciones: Array.from({ length: 10 }, (_, i) => ({ titulo: 'T' + i + 'x'.repeat(200), detalle: 'd'.repeat(900) })) });
  const l = validarRevision(largo);
  assert.equal(l.length, 6);
  assert.ok(l[0].titulo.length <= 90 && l[0].detalle.length <= 420);
  assert.throws(() => validarRevision('no es json'), (e) => e.codigo === 'respuesta');
  assert.throws(() => validarRevision('{"observaciones":[]}'), (e) => e.codigo === 'respuesta');
  assert.deepEqual(extraerJSON('Claro: {"x":2} listo'), { x: 2 });
});

test('lo que se envía no incluye el nombre de la persona ni del negocio', () => {
  const s = proyectoEjemploCompleto();
  const { usuario } = promptRevision(s);
  assert.ok(!usuario.includes(s.ficha.emprendedor));
  assert.ok(!usuario.includes(s.ficha.negocio));
  assert.ok(!JSON.stringify(datosParaIA(s)).includes('claudio'));
});

test('sugerencias: el prompt usa el cruce elegido, el rubro y no incluye nombres', () => {
  const s = proyectoEjemploCompleto();
  const e = s.dafo.cruzado[0];
  const p = promptSugerencias(s, e.id);
  assert.ok(p.usuario.includes(s.ficha.rubro));
  assert.ok(p.usuario.includes('"fortaleza"') || p.usuario.includes('"debilidad"'));
  assert.ok(!p.usuario.includes(s.ficha.negocio) && !p.usuario.includes(s.ficha.emprendedor));
  assert.equal(promptSugerencias(s, 'no-existe'), null);
  const rota = { ...s, dafo: { ...s.dafo, cruzado: [{ ...e, a: 'x' }] } };
  assert.equal(promptSugerencias(rota, e.id), null);
});

test('sugerencias: el validador acota, quita repetidas y cortas, y exige al menos una', () => {
  const t = JSON.stringify({ estrategias: [{ texto: 'Ofrecer cajas de regalo con café y pastelería para turistas', porque: 'Usa la calidad' }, { texto: 'ofrecer cajas de regalo con café y pastelería para turistas' }, { texto: 'corta' }, 'Abrir un punto de venta en el paso fronterizo los fines de semana', { texto: 'x'.repeat(500) }, { texto: 'Cuarta que sobra por el máximo de tres sugerencias' }] });
  const r = validarSugerencias(t);
  assert.equal(r.length, 3);
  assert.equal(r[0].porque, 'Usa la calidad');
  assert.ok(r[2].texto.length <= 240);
  assert.throws(() => validarSugerencias('{"estrategias":[]}'), (e) => e.codigo === 'respuesta');
  assert.throws(() => validarSugerencias('basura'), (e) => e.codigo === 'respuesta');
});
