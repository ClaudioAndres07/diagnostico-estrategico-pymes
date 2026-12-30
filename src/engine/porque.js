// Por qué se propone una estrategia: de qué cruce nació y en qué puntos va por delante.
import { etiquetaFactor } from './derivar.js';
import { razones } from './preguntas.js';

const NOMBRE = { F: 'su fortaleza', D: 'su debilidad', O: 'la oportunidad', A: 'la amenaza' };

const CRUCE = { F: 'una fortaleza', D: 'una debilidad', O: 'una oportunidad', A: 'una amenaza' };

const sinPunto = (t) => String(t).replace(/[.\s]+$/, '');

/** Las ideas armadas sin un cruce enlazado (como las del ejemplo) recuerdan de qué cuadrante salieron. */
const esCruce = (s, id) => {
  const o = s.estrategias.find((x) => x.id === id)?.origen;
  return /^[FD][OA]$/.test(o || '') ? o : null;
};

export function porqueIdea(s, id, ideas) {
  const c = s.dafo.cruzado.find((x) => x.est === id);
  const partes = c ? [[c.a, c.cuad[0]], [c.b, c.cuad[1]]].map(([f, t]) => [NOMBRE[t], etiquetaFactor(s, f)]) : [];
  const origen = partes.length && partes.every(([, t]) => t)
    ? `Nace de unir ${partes.map(([n, t]) => `${n} «${sinPunto(t)}»`).join(' con ')}.`
    : esCruce(s, id)
      ? `Nace de unir ${[...esCruce(s, id)].map((t) => CRUCE[t]).join(' con ')}.`
      : 'La escribió usted.';
  return { origen, mejorEn: razones(s, id, ideas).slice(0, 3).map((f) => sinPunto(f.texto)) };
}
