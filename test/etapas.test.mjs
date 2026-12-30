import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevoProyecto } from '../src/engine/estado.js';
import { proyectoEjemploCompleto } from '../src/data/ejemplo.js';
import { matrizFactores, porter } from '../src/engine/matrices.js';
import { PASOS } from '../src/engine/progreso.js';
import {
  ETAPAS, MAX_CLAVES, pantallas, actual, irA, mover, minutos, respondida, alternarEntorno, agregarCompetidor,
  alternarClave, alternarFactor, alternarRecurso, agregarPerfil, opcionesMatriz,
} from '../src/engine/etapas.js';
import { estadoEtapa } from '../src/engine/etapas.js';

const ids = (s, e) => pantallas(s, e).map((p) => p.id);

test('las etapas cubren todos los pasos, cada uno una vez', () => {
  assert.deepEqual(ETAPAS.flatMap((e) => e.pasos).sort(), PASOS.map((p) => p.id).sort());
});

test('un diagnóstico nuevo tiene sin empezar lo de afuera', () => {
  const s = nuevoProyecto();
  assert.equal(estadoEtapa(s, ETAPAS[1]).estado, 'pendiente');
  assert.equal(estadoEtapa(s, ETAPAS[1]).sigue, 'pestel');
});

test('en el ejemplo completo las etapas están listas y cada pantalla tiene identificador propio', () => {
  const s = proyectoEjemploCompleto();
  for (const e of ETAPAS) {
    assert.equal(estadoEtapa(s, e).estado, 'listo', e.id);
    const l = ids(s, e.id);
    assert.equal(new Set(l).size, l.length, e.id);
    assert.equal(l[0], 'intro');
    assert.equal(l.at(-1), 'repaso');
    assert.ok(minutos(s, e.id) >= 0);
  }
});

test('tu negocio: preguntas de a una y competidores', () => {
  const s = nuevoProyecto();
  assert.deepEqual(ids(s, 'negocio'), ['intro', 'nombre', 'rubro', 'comuna', 'que', 'quien', 'como', 'comp', 'datos', 'proposito', 'repaso']);
  const nombre = pantallas(s, 'negocio')[1];
  assert.equal(respondida(s, nombre), false);
  s.ficha.negocio = 'Almacén';
  assert.equal(respondida(s, nombre), true);
});

test('lo de afuera: 6 dimensiones, 5 fuerzas y la competencia solo si hay competidores', () => {
  const s = nuevoProyecto();
  assert.equal(ids(s, 'afuera').filter((i) => i.startsWith('pes:')).length, 6);
  assert.equal(ids(s, 'afuera').filter((i) => i.startsWith('por:')).length, 5);
  assert.ok(!ids(s, 'afuera').includes('claves'));
  agregarCompetidor(s, 'Local Uno');
  assert.ok(ids(s, 'afuera').includes('claves'));
  alternarClave(s, 'Precio');
  assert.ok(ids(s, 'afuera').includes(`cla:${s.mpc.factores[0].id}`));
});

test('lo de adentro: áreas, actividades y una pantalla por recurso', () => {
  const s = nuevoProyecto();
  assert.equal(ids(s, 'adentro').filter((i) => i.startsWith('area:')).length, 5);
  assert.equal(ids(s, 'adentro').filter((i) => i.startsWith('act:')).length, 9);
  alternarRecurso(s, 'Clientes fieles');
  assert.ok(ids(s, 'adentro').includes(`rec:${s.vrio.items[0].id}`));
  alternarRecurso(s, 'clientes fieles');
  assert.equal(s.vrio.items.length, 0);
  const n = s.perfil.items.length;
  agregarPerfil(s, 'finanzas', 'Deudas al día');
  agregarPerfil(s, 'finanzas', 'deudas al día');
  assert.equal(s.perfil.items.length, n + 1);
});

test('opciones queda bloqueada hasta tener con qué trabajar y compara con preguntas', () => {
  const s = nuevoProyecto();
  assert.deepEqual(ids(s, 'opciones'), ['intro']);
  alternarFactor(s, 'mefe', 'O', 'Más turistas');
  alternarFactor(s, 'mefi', 'F', 'Buena atención');
  Object.assign(s.mefe.items[0], { imp: 6, cal: 3 });
  Object.assign(s.mefi.items[0], { imp: 6, cal: 4 });
  assert.ok(ids(s, 'opciones').includes('cruce:FO'));
  assert.ok(!ids(s, 'opciones').some((i) => i.startsWith('mpec:')));
  s.estrategias.push({ id: 'a', nombre: 'Una' }, { id: 'b', nombre: 'Otra' });
  assert.equal(ids(s, 'opciones').filter((i) => i.startsWith('pref:')).length, 2);
  assert.ok(!ids(s, 'opciones').includes('influye'));
  s.mpec.modo = 'numeros';
  assert.ok(ids(s, 'opciones').includes('influye'));
  assert.equal(ids(s, 'opciones').filter((i) => i.startsWith('mpec:')).length, 0);
  s.mpec.afecta[`mefe:${s.mefe.items[0].id}`] = true;
  assert.equal(ids(s, 'opciones').filter((i) => i.startsWith('mpec:')).length, 1);
});

test('cada etapa recuerda dónde quedó y no se sale de los extremos', () => {
  const s = nuevoProyecto();
  assert.equal(actual(s, 'afuera').id, 'intro');
  mover(s, 'afuera', -1);
  assert.equal(actual(s, 'afuera').id, 'intro');
  mover(s, 'afuera', 1);
  irA(s, 'negocio', 'rubro');
  assert.equal(actual(s, 'afuera').id, 'pes:P');
  assert.equal(actual(s, 'negocio').id, 'rubro');
  assert.equal(irA(s, 'afuera', 'no-existe'), false);
});

test('lo que se elige en las tarjetas alimenta las mismas matrices', () => {
  const s = nuevoProyecto();
  alternarEntorno(s, 'E', 'Turistas');
  s.pestel.items[0].val = 5;
  const op = opcionesMatriz(s, 'mefe');
  assert.equal(op.length, 1);
  assert.equal(op[0].tipo, 'O');
  alternarFactor(s, 'mefe', 'O', op[0].texto, op[0].origen);
  Object.assign(s.mefe.items[0], { imp: 9, cal: 3 });
  assert.equal(matrizFactores(s.mefe.items, ['O', 'A']).total, 3);
  assert.equal(opcionesMatriz(s, 'mefe').length, 1);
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
