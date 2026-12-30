// La MPEC contestada con preguntas: una por cada punto que más pesa, «¿con cuál idea...?».
// Lo que la persona marca vale 4 de atracción y lo demás 2. Como el resto es parejo,
// el orden de las ideas depende solo de lo que marca y de cuánto pesa cada punto.
import { factoresMPEC } from './derivar.js';
import { mpec } from './matrices.js';
import { esNum } from './util.js';

export const POR_GRUPO = 2;
export const PA_MARCADA = 4;
export const PA_OTRA = 2;
export const CERCANIA = [{ v: 3, t: 'Mucho' }, { v: 2, t: 'Algo' }, { v: 1, t: 'Poco' }];

/** Los dos puntos de más peso de cada tipo: oportunidades, amenazas, fortalezas y debilidades. */
export function factoresPregunta(s) {
  const todos = factoresMPEC(s);
  return ['O', 'A', 'F', 'D'].flatMap((t) => todos.filter((f) => f.tipo === t).sort((a, b) => b.peso - a.peso).slice(0, POR_GRUPO));
}

/** Ids de las ideas que van primeras en un punto. */
export function marcadas(s, clave, ideas) {
  if (s.mpec.afecta[clave] !== true) return [];
  const pa = s.mpec.pa[clave] || {};
  const max = Math.max(0, ...ideas.map((e) => pa[e.id] ?? 0));
  return max ? ideas.filter((e) => pa[e.id] === max).map((e) => e.id) : [];
}

/** ¿El punto tiene puntajes puestos a mano, distintos de los que salen de las preguntas? */
export const aMano = (s, clave) => Object.values(s.mpec.pa[clave] || {}).some((v) => v !== PA_MARCADA && v !== PA_OTRA);

export function marcar(s, clave, ideaId, ideas) {
  const sel = new Set(marcadas(s, clave, ideas));
  if (sel.has(ideaId)) sel.delete(ideaId);
  else sel.add(ideaId);
  s.mpec.modo = 'preguntas';
  if (!sel.size) {
    delete s.mpec.afecta[clave];
    delete s.mpec.pa[clave];
    return;
  }
  s.mpec.afecta[clave] = true;
  s.mpec.pa[clave] = Object.fromEntries(ideas.map((e) => [e.id, sel.has(e.id) ? PA_MARCADA : PA_OTRA]));
}

/** «No cambia nada»: el punto queda fuera de la comparación. */
export function ninguna(s, clave) {
  s.mpec.modo = 'preguntas';
  delete s.mpec.pa[clave];
  if (s.mpec.afecta[clave] === false) delete s.mpec.afecta[clave];
  else s.mpec.afecta[clave] = false;
}

export function contestada(s, clave, ideas) {
  if (s.mpec.afecta[clave] === false) return true;
  return s.mpec.afecta[clave] === true && ideas.every((e) => esNum(s.mpec.pa[clave]?.[e.id]));
}

/** MPEC del proyecto. Si se contesta con preguntas, no está completa hasta responderlas todas. */
export function compararIdeas(s, ideas) {
  const m = mpec(factoresMPEC(s), ideas, s.mpec.afecta, s.mpec.pa);
  if (s.mpec.modo !== 'preguntas') return { ...m, sinResponder: 0 };
  const sinResponder = factoresPregunta(s).filter((f) => !contestada(s, f.clave, ideas)).length;
  return { ...m, sinResponder, completa: m.completa && !sinResponder };
}

/** Puntos en que una idea va por delante de otra, del que más pesa al que menos. */
export function razones(s, ideaId, ideas) {
  return factoresMPEC(s)
    .filter((f) => {
      if (s.mpec.afecta[f.clave] !== true) return false;
      const pa = s.mpec.pa[f.clave] || {};
      const v = pa[ideaId];
      return esNum(v) && ideas.every((e) => (pa[e.id] ?? 0) <= v) && ideas.some((e) => (pa[e.id] ?? v) < v);
    })
    .sort((a, b) => b.peso - a.peso);
}
