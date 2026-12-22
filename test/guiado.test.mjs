import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevoProyecto, migrar, RUBROS } from '../src/engine/estado.js';
import {
  MAX_POR_TIPO, NIVELES_IMP, alternarFactor, anterior, avance, buscar, iniciarGuia, ir, nivelImp,
  pantallaActual, pantallas, puedeAvanzar, quitarFactor, respondida, resultadoRapido, seleccion, siguiente,
} from '../src/engine/guiado.js';
import { sugerenciasDeRubro, RUBROS_CON_IDEAS } from '../src/engine/sugerencias.js';
import { matrizFactores } from '../src/engine/matrices.js';

const nuevo = () => {
  const s = nuevoProyecto();
  iniciarGuia(s);
  return s;
};

test('el recorrido parte en el nombre y sin factores termina en resultado', () => {
  const s = nuevo();
  assert.equal(pantallaActual(s).id, 'negocio');
  assert.deepEqual(pantallas(s).map((p) => p.id), ['negocio', 'rubro', 'comuna', 'descripcion', 'objetivo', 'sel:O', 'sel:A', 'sel:F', 'sel:D', 'resultado']);
});

test('nombre y rubro son obligatorios; lo demás se puede saltar', () => {
  const s = nuevo();
  assert.equal(puedeAvanzar(s, pantallaActual(s)), false);
  s.ficha.negocio = 'Panadería';
  assert.equal(puedeAvanzar(s, pantallaActual(s)), true);
  ir(s, 'rubro');
  assert.equal(puedeAvanzar(s, pantallaActual(s)), false);
  s.ficha.rubro = RUBROS[0];
  assert.equal(puedeAvanzar(s, pantallaActual(s)), true);
  ir(s, 'objetivo');
  assert.equal(puedeAvanzar(s, pantallaActual(s)), true);
  assert.equal(respondida(s, pantallaActual(s)), false);
});

test('cada factor elegido agrega su pantalla, con los externos antes que los internos', () => {
  const s = nuevo();
  assert.equal(alternarFactor(s, 'O', 'Más turistas'), 'agregado');
  alternarFactor(s, 'A', 'Alza de insumos');
  alternarFactor(s, 'F', 'Buena calidad');
  const ids = pantallas(s).map((p) => p.id);
  assert.equal(ids.length, 13);
  assert.equal(ids.indexOf(`fac:${s.mefe.items[0].id}`), ids.indexOf('sel:A') + 1);
  assert.ok(ids.indexOf(`fac:${s.mefi.items[0].id}`) > ids.indexOf('sel:D'));
  assert.equal(alternarFactor(s, 'O', 'más TURISTAS'), 'quitado', 'volver a tocar la idea la quita');
  assert.equal(s.mefe.items.length, 1);
});

test('no deja pasar del máximo por tipo ni agrega texto vacío', () => {
  const s = nuevo();
  for (let i = 0; i < MAX_POR_TIPO; i++) assert.equal(alternarFactor(s, 'D', `Debilidad ${i}`), 'agregado');
  assert.equal(alternarFactor(s, 'D', 'Una más'), 'lleno');
  assert.equal(seleccion(s, 'D').lleno, true);
  assert.equal(alternarFactor(s, 'F', '   '), 'vacio');
});

test('avanzar y volver recorre las pantallas y no se sale de los extremos', () => {
  const s = nuevo();
  anterior(s);
  assert.equal(pantallaActual(s).id, 'negocio');
  for (let i = 0; i < 30; i++) siguiente(s);
  assert.equal(pantallaActual(s).id, 'resultado');
  assert.equal(s.ui.fin, true);
  anterior(s);
  assert.equal(pantallaActual(s).id, 'sel:D');
});

test('si la pantalla guardada ya no existe, se vuelve al comienzo sin romper', () => {
  const s = nuevo();
  alternarFactor(s, 'O', 'X factor');
  ir(s, `fac:${s.mefe.items[0].id}`);
  quitarFactor(s, s.mefe.items[0].id);
  assert.equal(pantallaActual(s).id, 'negocio');
  assert.equal(ir(s, 'fac:no-existe'), false);
});

test('el avance cuenta preguntas y los minutos bajan al avanzar', () => {
  const s = nuevo();
  const a = avance(s);
  assert.equal(a.n, 1);
  assert.equal(a.total, 9);
  ir(s, 'sel:F');
  assert.ok(avance(s).minutos < a.minutos);
});

test('los niveles de importancia son 3 y el motor los normaliza igual que la vista experta', () => {
  assert.deepEqual(NIVELES_IMP.map((n) => n.v), [3, 6, 9]);
  assert.equal(nivelImp(6).t, 'Importante');
  assert.equal(nivelImp(8), null);
  const s = nuevo();
  alternarFactor(s, 'O', 'Uno');
  alternarFactor(s, 'A', 'Dos');
  const [o, a] = s.mefe.items;
  Object.assign(o, { imp: 9, cal: 4 });
  Object.assign(a, { imp: 3, cal: 2 });
  const r = resultadoRapido(s);
  assert.equal(r.mefe.total, matrizFactores(s.mefe.items, ['O', 'A']).total);
  assert.equal(r.mefe.total, 3.5);
  assert.equal(r.orientativo, true);
  assert.equal(r.sinResponder, 0);
  assert.ok(buscar(s, o.id));
});

test('los factores sin responder se avisan', () => {
  const s = nuevo();
  alternarFactor(s, 'F', 'Uno');
  assert.equal(resultadoRapido(s).sinResponder, 1);
});

test('las ideas salen del rubro, sin repetir lo ya elegido; cada rubro menos «Otro» tiene ideas propias', () => {
  assert.equal(RUBROS_CON_IDEAS.length, RUBROS.length - 1);
  const s = nuevo();
  s.ficha.rubro = 'Transporte y logística';
  const antes = seleccion(s, 'A').ideas.map((i) => i.texto);
  assert.equal(antes[0], 'Alza de los combustibles');
  assert.equal(new Set(antes).size, antes.length);
  alternarFactor(s, 'A', antes[0]);
  assert.ok(!seleccion(s, 'A').ideas.some((i) => i.texto === antes[0]));
  assert.ok(sugerenciasDeRubro('Otro', 'O').length >= 5);
});

test('un respaldo antiguo sin datos del modo guiado abre en vista experta', () => {
  const s = migrar({ ficha: { negocio: 'Viejo' } });
  assert.equal(s.ui.modo, 'experto');
});
