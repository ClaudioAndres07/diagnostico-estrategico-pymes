import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevoProyecto } from '../src/engine/estado.js';
import { alternarFactor } from '../src/engine/etapas.js';
import { aMano, compararIdeas, contestada, factoresPregunta, marcadas, marcar, ninguna, razones } from '../src/engine/preguntas.js';

const ideas = [{ id: 'a', nombre: 'Una' }, { id: 'b', nombre: 'Otra' }];

function proyecto() {
  const s = nuevoProyecto();
  for (const [m, tipo, t, imp] of [['mefe', 'O', 'O1', 9], ['mefe', 'O', 'O2', 6], ['mefe', 'O', 'O3', 3], ['mefe', 'A', 'A1', 6], ['mefi', 'F', 'F1', 6], ['mefi', 'D', 'D1', 3]]) {
    alternarFactor(s, m, tipo, t);
    Object.assign(s[m].items.at(-1), { imp, cal: tipo === 'D' ? 2 : 3 });
  }
  return s;
}

test('se pregunta por los dos puntos de más peso de cada tipo', () => {
  assert.deepEqual(factoresPregunta(proyecto()).map((f) => f.texto), ['O1', 'O2', 'A1', 'F1', 'D1']);
});

test('lo marcado vale 4, lo demás 2, y «con ninguna» deja fuera el punto', () => {
  const s = proyecto();
  const [o1, o2] = factoresPregunta(s);
  marcar(s, o1.clave, 'b', ideas);
  assert.deepEqual(s.mpec.pa[o1.clave], { a: 2, b: 4 });
  assert.deepEqual(marcadas(s, o1.clave, ideas), ['b']);
  ninguna(s, o2.clave);
  assert.equal(s.mpec.afecta[o2.clave], false);
  assert.ok(contestada(s, o2.clave, ideas));
  marcar(s, o1.clave, 'b', ideas);
  assert.equal(contestada(s, o1.clave, ideas), false);
});

test('no está completa hasta responder todo, y las razones salen de lo marcado', () => {
  const s = proyecto();
  const fs = factoresPregunta(s);
  marcar(s, fs[0].clave, 'a', ideas);
  assert.equal(compararIdeas(s, ideas).completa, false);
  assert.equal(compararIdeas(s, ideas).sinResponder, fs.length - 1);
  fs.slice(1).forEach((f) => ninguna(s, f.clave));
  const m = compararIdeas(s, ideas);
  assert.ok(m.completa);
  assert.equal(m.ranking[0].id, 'a');
  assert.deepEqual(razones(s, 'a', ideas).map((f) => f.texto), ['O1']);
  assert.deepEqual(razones(s, 'b', ideas), []);
});

test('los puntajes puestos a mano se respetan y se avisan', () => {
  const s = proyecto();
  const [o1] = factoresPregunta(s);
  s.mpec.afecta[o1.clave] = true;
  s.mpec.pa[o1.clave] = { a: 3, b: 1 };
  assert.ok(aMano(s, o1.clave));
  assert.deepEqual(marcadas(s, o1.clave, ideas), ['a']);
});
