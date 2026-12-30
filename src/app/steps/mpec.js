import { ayuda, aviso, cell, chip, esc, live, seg, sel } from '../dom.js';
import { ATRACCION, mpec } from '../../engine/matrices.js';
import { factoresMPEC } from '../../engine/derivar.js';
import { estrategiasMPEC } from '../../engine/progreso.js';
import { estrategiasElegidas } from '../../engine/diagnostico.js';
import { fmt } from '../../engine/util.js';
import { barras } from '../charts.js';

const SIN_SI = [{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }];

export function resultadoMPEC(s) {
  const sel = estrategiasMPEC(s);
  const m = mpec(factoresMPEC(s), sel, s.mpec.afecta, s.mpec.pa);
  if (sel.length < 2) return '';
  if (!m.factoresAplicados) return '<div class="vacio-msg">Marque qué factores afectan la decisión y puntúe las alternativas.</div>';
  const elegidas = estrategiasElegidas(s, m).map((e) => e.id);
  const pend = m.pendientes ? `<div class="aviso">Faltan ${m.pendientes} puntaje(s) de atracción en los factores marcados «Sí».</div>` : '';
  const empate = m.completa && m.hayEmpate ? '<div class="aviso">Hay un empate en el primer lugar. Decida con otros criterios: costo, tiempo, riesgo y recursos disponibles.</div>' : '';
  const graf = barras(m.ranking.map((r) => ({ nombre: r.nombre, valor: r.spta })), Math.max(4, ...m.ranking.map((r) => r.spta)));
  const lista = m.ranking
    .map((r, i) => `<div class="cand"><b>${i + 1}.</b><div class="tx">${esc(r.nombre)} <span class="fuente">${fmt(r.spta)} puntos</span></div><label class="fuente"><input type="checkbox" data-act="elegir" data-id="${r.id}" ${elegidas.includes(r.id) ? 'checked' : ''}> Elegirla</label></div>`)
    .join('');
  return `${pend}${empate}${graf}<p class="r-lectura">Mayor puntaje = estrategia más atractiva considerando los factores marcados. Marque la o las que va a seguir (la primera queda marcada por defecto si no hay empate). Es una propuesta: no asegura el resultado.</p>${lista}`;
}

export default {
  id: 'mpec',
  intro: 'Compare sus alternativas con números. Para cada factor de la MEFE y la MEFI decida si influye en la elección y qué tan atractiva es cada alternativa respecto de ese factor.',
  render(s) {
    const todas = s.estrategias.filter((e) => e.nombre.trim());
    if (todas.length < 2) {
      return aviso('Se necesitan al menos dos alternativas de estrategia para compararlas. <button type="button" class="btn mini sec" data-go="dafo">Ir al DAFO</button>');
    }
    const ests = estrategiasMPEC(s);
    const factores = factoresMPEC(s);
    if (!factores.length) return aviso('Primero completa la MEFE y la MEFI.');
    const m = mpec(factores, ests, s.mpec.afecta, s.mpec.pa);
    const selec = todas
      .map((e) => `<label class="cand" style="cursor:pointer"><input type="checkbox" data-act="selEst" data-id="${e.id}" ${ests.some((x) => x.id === e.id) ? 'checked' : ''}><span class="tx">${esc(e.nombre)}</span></label>`)
      .join('');
    const cab = ests.map((e, i) => `<th colspan="2" class="c" title="${esc(e.nombre)}">Alternativa ${i + 1}</th>`).join('');
    const cab2 = ests.map(() => '<th class="c">PA</th><th class="c">PTA</th>').join('');
    const filas = m.filas
      .map((f) => {
        const si = s.mpec.afecta[f.clave] === true ? 'si' : s.mpec.afecta[f.clave] === false ? 'no' : '';
        return `<tr><td class="nombre"><span class="etq ${f.tipo}">${f.tipo}</span> ${esc(f.texto)}</td><td class="n">${fmt(f.peso)}</td><td class="c">${seg(`mpec.afectaSel.${f.clave}`, si, SIN_SI, { cls: 'largo', aria: '¿Afecta la elección?', sinQuitar: true })}</td>${ests
          .map((e) =>
            f.aplica
              ? `<td class="peq">${sel(`mpec.pa.${f.clave}.${e.id}`, s.mpec.pa[f.clave]?.[e.id], ATRACCION.map((a) => [a.v, String(a.v)]), { vacio: '–', num: true, aria: 'Puntaje de atracción' })}</td><td class="n">${cell(`mpec.pta.${f.clave}.${e.id}`, '')}</td>`
              : '<td class="c">–</td><td class="c">–</td>',
          )
          .join('')}</tr>`;
      })
      .join('');
    const pie = ests.map((e) => `<td></td><td class="n">${cell(`mpec.spta.${e.id}`, '')}</td>`).join('');
    const leyenda = ests.map((e, i) => `<li><b>Alternativa ${i + 1}:</b> ${esc(e.nombre)}</li>`).join('');
    return `${ayuda('¿Cómo funciona la MPEC?', '<ol><li>Los factores y sus pesos vienen directo de la MEFE y la MEFI.</li><li>Para cada factor pregúntate: <b>¿este factor influye en la elección entre mis alternativas?</b> Si la respuesta es No, déjalo en No y no se puntúa.</li><li>Si es Sí, puntúa cada alternativa (<b>PA</b>, puntaje de atracción): 1 = sin atractivo, 2 = algo atractivo, 3 = atractivo, 4 = muy atractivo.</li><li><b>PTA = peso × PA.</b> La suma de PTA de cada columna es el puntaje total. La alternativa con más puntos es la más atractiva.</li></ol>')}
    <div class="tarjeta"><h3>Alternativas que va a comparar</h3><p class="sub">Se recomienda comparar entre 2 y 5.</p>${selec}</div>
    <div class="tarjeta"><h3>Matriz</h3><ul class="fuerza-q">${leyenda}</ul>
      <div class="tabla-wrap fija"><table class="tabla"><thead><tr><th rowspan="2">Factor</th><th rowspan="2" class="n">Peso</th><th rowspan="2" class="c">¿Afecta?</th>${cab}</tr><tr>${cab2}</tr></thead><tbody>${filas}<tr class="tot"><td colspan="3">Suma del puntaje total (SPTA)</td>${pie}</tr></tbody></table></div></div>
    <div class="tarjeta"><h3>Resultado</h3>${live('mpec-res', resultadoMPEC(s))}</div>`;
  },
  lives: { 'mpec-res': resultadoMPEC },
  cells(s) {
    const ests = estrategiasMPEC(s);
    const m = mpec(factoresMPEC(s), ests, s.mpec.afecta, s.mpec.pa);
    const out = {};
    for (const f of m.filas) for (const e of ests) out[`mpec.pta.${f.clave}.${e.id}`] = f.pta[e.id] === null ? '' : fmt(f.pta[e.id]);
    for (const e of ests) out[`mpec.spta.${e.id}`] = fmt(m.spta[e.id]);
    return out;
  },
};
