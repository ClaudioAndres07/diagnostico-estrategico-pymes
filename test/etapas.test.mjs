import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevoProyecto } from '../src/engine/estado.js';
import { proyectoEjemploCompleto } from '../src/data/ejemplo.js';
import { matrizFactores, porter } from '../src/engine/matrices.js';
import { PASOS } from '../src/engine/progreso.js';
import { ETAPAS, estadoEtapa, pantallasAfuera, actualAfuera, irAfuera, moverAfuera, alternarEntorno, agregarCompetidor, alternarClave, alternarMEFE, opcionesMEFE, MAX_CLAVES } from '../src/engine/etapas.js';

test('las cinco etapas cubren los 14 pasos, cada uno una vez', () => {
  assert.deepEqual(ETAPAS.flatMap((e) => e.pasos).sort(), PASOS.map((p) => p.id).sort());
});

test('un diagnóstico nuevo tiene todo sin empezar salvo lo que viene precargado', () => {
  const s = nuevoProyecto();
  assert.equal(estadoEtapa(s, ETAPAS[1]).estado, 'pendiente');
  assert.equal(estadoEtapa(s, ETAPAS[1]).sigue, 'pestel');
});

test('en el ejemplo completo las etapas están listas', () => {
  const s = proyectoEjemploCompleto();
  for (const e of ETAPAS) assert.equal(estadoEtapa(s, e).estado, 'listo', e.id);
});

test('lo de afuera: 6 dimensiones, 5 fuerzas y la competencia solo si hay competidores', () => {
  const s = nuevoProyecto();
  const ids = () => pantallasAfuera(s).map((p) => p.id);
  assert.equal(ids().filter((i) => i.startsWith('pes:')).length, 6);
  assert.equal(ids().filter((i) => i.startsWith('por:')).length, 5);
  assert.ok(!ids().includes('claves'));
  agregarCompetidor(s, 'Local Uno');
  assert.ok(ids().includes('claves'));
  alternarClave(s, 'Precio');
  assert.ok(ids().includes(`cla:${s.mpc.factores[0].id}`));
});

test('avanza, retrocede y no se sale de los extremos', () => {
  const s = nuevoProyecto();
  assert.equal(actualAfuera(s).id, 'intro');
  moverAfuera(s, -1);
  assert.equal(actualAfuera(s).id, 'intro');
  moverAfuera(s, 1);
  assert.equal(actualAfuera(s).id, 'pes:P');
  assert.equal(irAfuera(s, 'no-existe'), false);
});

test('lo que se elige en las tarjetas alimenta las mismas matrices', () => {
  const s = nuevoProyecto();
  alternarEntorno(s, 'E', 'Turistas');
  s.pestel.items[0].val = 5;
  const op = opcionesMEFE(s);
  assert.equal(op.length, 1);
  assert.equal(op[0].tipo, 'O');
  alternarMEFE(s, 'O', op[0].texto, op[0].origen);
  s.mefe.items[0].imp = 9;
  s.mefe.items[0].cal = 3;
  assert.equal(matrizFactores(s.mefe.items, ['O', 'A']).total, 3);
  assert.equal(opcionesMEFE(s).length, 1);
  for (const k of Object.keys(s.porter.fuerzas)) s.porter.fuerzas[k].riesgo = 5;
  assert.equal(porter(s.porter.fuerzas).completa, true);
});

test('competidores y factores clave tienen tope', () => {
  const s = nuevoProyecto();
  for (const n of ['a', 'b', 'c', 'd', 'a']) agregarCompetidor(s, n);
  assert.equal(s.ficha.competidores.length, 3);
  for (let i = 0; i < 10; i++) alternarClave(s, 'f' + i);
  assert.equal(s.mpc.factores.length, MAX_CLAVES);
});
