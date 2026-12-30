import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarPesos } from '../src/engine/util.js';
import { matrizFactores, porter, mpc, vrio, cadena, mpec, nivelAtractividad, clasePerfil, lecturaMEFE } from '../src/engine/matrices.js';

test('normalizarPesos suma exactamente 1 y respeta proporciones', () => {
  const p = normalizarPesos([1, 1, 1]);
  assert.equal(Math.round(p.reduce((a, b) => a + b, 0) * 100) / 100, 1);
  assert.deepEqual(normalizarPesos([5, 5, 5, 5, 5]), [0.2, 0.2, 0.2, 0.2, 0.2]);
  assert.deepEqual(normalizarPesos([3, 1]), [0.75, 0.25]);
  assert.deepEqual(normalizarPesos([null, 0]), [0, 0]);
  const q = normalizarPesos([7, 3, 3, 9, 1, 2, 8]);
  assert.equal(Math.round(q.reduce((a, b) => a + b, 0) * 100) / 100, 1);
});

test('MEFE: ponderado = peso x calificación, total entre 1 y 4', () => {
  const items = [
    { id: 'a', tipo: 'O', texto: 'o1', imp: 5, cal: 4 },
    { id: 'b', tipo: 'O', texto: 'o2', imp: 5, cal: 3 },
    { id: 'c', tipo: 'A', texto: 'a1', imp: 5, cal: 2 },
    { id: 'd', tipo: 'A', texto: 'a2', imp: 5, cal: 1 },
  ];
  const m = matrizFactores(items, ['O', 'A']);
  assert.equal(m.sumaPesos, 1);
  assert.equal(m.total, 2.5);
  assert.equal(m.subtotales.O, 1.75);
  assert.equal(m.subtotales.A, 0.75);
  assert.equal(m.completa, true);
  assert.equal(lecturaMEFE(2.5).nivel, 'medio');
  assert.equal(lecturaMEFE(2.86).nivel, 'bueno');
});

test('MEFE reproduce el ejemplo del material (pesos y calificaciones conocidos)', () => {
  // Pesos 0,40 / 0,35 / 0,25 con calificaciones 4, 3, 2 => 1,6 + 1,05 + 0,5 = 3,15
  const m = matrizFactores([
    { id: '1', tipo: 'O', texto: 'a', imp: 40, cal: 4 },
    { id: '2', tipo: 'O', texto: 'b', imp: 35, cal: 3 },
    { id: '3', tipo: 'A', texto: 'c', imp: 25, cal: 2 },
  ], ['O', 'A']);
  assert.equal(m.total, 3.15);
});

test('MEFE marca factores incompletos y no los suma', () => {
  const m = matrizFactores([
    { id: '1', tipo: 'O', texto: 'a', imp: 5, cal: 4 },
    { id: '2', tipo: 'A', texto: 'b', imp: 5, cal: null },
  ], ['O', 'A']);
  assert.equal(m.completa, false);
  assert.equal(m.faltantes, 1);
  assert.equal(m.total, 2);
});

test('Porter reproduce el ejemplo del material (snacks): riesgo 7,00 => atractividad 3 (baja)', () => {
  const p = porter({
    rivalidad: { imp: 35, riesgo: 9 },
    entrantes: { imp: 15, riesgo: 3 },
    sustitutos: { imp: 25, riesgo: 10 },
    proveedores: { imp: 15, riesgo: 2 },
    clientes: { imp: 10, riesgo: 6 },
  });
  assert.equal(p.riesgoEsperado, 7);
  assert.equal(p.atractividad, 3);
  assert.equal(p.nivel, 'Baja');
  assert.equal(nivelAtractividad(3.34), 'Media');
  assert.equal(nivelAtractividad(6.67), 'Alta');
});

test('MPC reproduce el ejemplo del material: 3,45 / 3,40 / 2,85', () => {
  const empresas = [{ id: 'yo', nombre: 'Yo' }, { id: 'c1', nombre: 'C1' }, { id: 'c2', nombre: 'C2' }];
  const f = (id, imp, a, b, c) => ({ id, texto: id, imp, ratings: { yo: a, c1: b, c2: c } });
  const r = mpc([
    f('Publicidad', 10, 4, 3, 3),
    f('Finanzas', 15, 4, 3, 2),
    f('Administración', 15, 3, 3, 3),
    f('Tecnología', 15, 3, 4, 3),
    f('Innovación', 25, 3, 4, 3),
    f('Marca', 20, 4, 3, 3),
  ], empresas);
  assert.equal(r.totales.yo, 3.45);
  assert.equal(r.totales.c1, 3.4);
  assert.equal(r.totales.c2, 2.85);
  assert.equal(r.lider, true);
  const amenazas = r.derivados.filter((d) => d.tipo === 'A' && d.empresa === 'C1').map((d) => d.factor).sort();
  assert.deepEqual(amenazas, ['Innovación', 'Tecnología']);
});

test('VRIO: después del primer "No" no se evalúa nada más', () => {
  const r = vrio({ v: true, r: false, i: true, o: true });
  assert.deepEqual(r.celdas, { v: true, r: false, i: null, o: null });
  assert.equal(r.resultado, 'Igualdad competitiva');
  assert.equal(vrio({ v: false }).resultado, 'Desventaja competitiva');
  assert.equal(vrio({ v: true, r: true, i: false }).resultado, 'Ventaja competitiva temporal');
  assert.equal(vrio({ v: true, r: true, i: true, o: false }).resultado, 'Ventaja competitiva sin explotar');
  const s = vrio({ v: true, r: true, i: true, o: true });
  assert.equal(s.resultado, 'Ventaja competitiva sostenible');
  assert.equal(s.tipo, 'F');
  assert.equal(vrio({ v: true }).completa, false);
});

test('Cadena de valor clasifica ventajas y desventajas', () => {
  const c = cadena({ operaciones: { comp: 'superior' }, marketing: { comp: 'inferior' }, rrhh: { comp: 'equivalente' } });
  assert.equal(c.ventajas.length, 1);
  assert.equal(c.desventajas.length, 1);
  assert.equal(c.completa, false);
});

test('MPEC: PTA = peso x puntaje de atracción; SPTA suma por estrategia; ignora factores que no afectan', () => {
  const factores = [
    { clave: 'a', grupo: 'interno', tipo: 'F', texto: 'a', peso: 0.5 },
    { clave: 'b', grupo: 'externo', tipo: 'O', texto: 'b', peso: 0.3 },
    { clave: 'c', grupo: 'externo', tipo: 'A', texto: 'c', peso: 0.2 },
  ];
  const ests = [{ id: 'e1', nombre: 'E1' }, { id: 'e2', nombre: 'E2' }];
  const r = mpec(factores, ests, { a: true, b: true, c: false }, { a: { e1: 4, e2: 2 }, b: { e1: 3, e2: 4 }, c: { e1: 1, e2: 1 } });
  assert.equal(r.spta.e1, 2.9); // 0,5*4 + 0,3*3
  assert.equal(r.spta.e2, 2.2); // 0,5*2 + 0,3*4
  assert.equal(r.ranking[0].id, 'e1');
  assert.equal(r.completa, true);
  assert.equal(mpec(factores, ests, { a: true }, { a: { e1: 4 } }).completa, false);
});

test('clasePerfil', () => {
  assert.equal(clasePerfil(1), 'negativo');
  assert.equal(clasePerfil(3), 'equilibrado');
  assert.equal(clasePerfil(5), 'positivo');
  assert.equal(clasePerfil(null), null);
});

import { requisitos, resumenRequisitos } from '../src/engine/requisitos.js';
import { nuevoProyecto } from '../src/engine/estado.js';
import { proyectoEjemploCompleto } from '../src/data/ejemplo.js';
import { PASOS } from '../src/engine/progreso.js';

test('requisitos: el ejemplo completo cumple todo y un proyecto nuevo no cumple casi nada', () => {
  const ej = requisitos(proyectoEjemploCompleto());
  for (const p of PASOS) assert.equal(resumenRequisitos(ej[p.id]).completo, true, `paso ${p.id} del ejemplo`);
  const vacio = requisitos(nuevoProyecto());
  for (const p of PASOS) assert.equal(resumenRequisitos(vacio[p.id]).completo, false, `paso ${p.id} vacío`);
});
