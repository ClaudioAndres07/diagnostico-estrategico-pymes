import test from 'node:test';
import assert from 'node:assert/strict';
import { escribir, migrar, nuevoProyecto } from '../src/engine/estado.js';
import { marcarNoSe, sinResponder } from '../src/engine/pendientes.js';
import { PASOS } from '../src/engine/progreso.js';
import { porqueIdea } from '../src/engine/porque.js';
import { proyectoEjemploCompleto } from '../src/data/ejemplo.js';
import { diagnostico } from '../src/engine/diagnostico.js';

test('un respaldo dañado o alterado queda con una forma segura', () => {
  const p = migrar({ id: '"><img src=x>', ficha: { negocio: 5, abell: 'x' }, pestel: { items: 5 }, mefe: { items: [7, { id: 'a"b', tipo: 'O', imp: '"><i>', cal: 3 }, { tipo: '__proto__' }] }, estrategias: 'no' });
  assert.match(p.id, /^[\w:-]+$/);
  assert.equal(p.ficha.negocio, '5');
  assert.deepEqual(p.pestel.items, []);
  assert.deepEqual(p.estrategias, []);
  assert.deepEqual(p.mefe.items, [{ id: 'ab', tipo: 'O', imp: null, cal: 3, texto: '' }]);
  assert.doesNotThrow(() => diagnostico(p));
});

test('el ejemplo completo no cambia al guardarlo y cargarlo', () => {
  const s = proyectoEjemploCompleto();
  assert.deepEqual(migrar(JSON.parse(JSON.stringify(s))), JSON.parse(JSON.stringify(s)));
});

test('escribir no toca el prototipo', () => {
  assert.equal(escribir(nuevoProyecto(), '__proto__.x', 1), false);
  assert.equal({}.x, undefined);
});

test('«No sé» queda en la lista de pendientes y la CAME no es un paso', () => {
  const s = nuevoProyecto();
  s.pestel.items.push({ id: 'p1', dim: 'P', texto: 'Cambio', val: null });
  marcarNoSe(s, 'pes:p1');
  assert.equal(sinResponder(s).find((x) => x.texto === 'Cambio').noSe, true);
  assert.equal(PASOS.some((p) => p.id === 'came'), false);
});

test('cada idea del ejemplo dice de dónde sale', () => {
  const s = proyectoEjemploCompleto();
  for (const e of s.estrategias) assert.ok(porqueIdea(s, e.id, s.estrategias).origen);
});

test('elementos de listas dañados quedan con campos seguros', () => {
  const a = migrar({ ficha: {}, plan: { items: [{}] } });
  assert.deepEqual(a.plan.items[0].acciones, []);
  assert.ok(a.plan.items[0].id);
  const b = migrar({ ficha: { competidores: [{ nombre: [] }] }, came: { x: {} }, encuesta: { codigo: 5 }, mefe: { items: [{ tipo: [] }] }, mefi: { items: [{ tipo: null }] } });
  assert.equal(b.ficha.competidores[0].nombre, '');
  assert.equal(b.came.x, '');
  assert.equal(b.encuesta.codigo, '5');
  assert.deepEqual([b.mefe.items, b.mefi.items], [[], []]);
  for (const p of [a, b]) assert.doesNotThrow(() => diagnostico(p));
});
