import { ayuda, aviso, area, esc } from '../dom.js';
import { GRUPOS_CAME, factoresDAFO } from '../../engine/derivar.js';
import { fmt } from '../../engine/util.js';

export default {
  id: 'came',
  intro: 'La matriz CAME convierte el diagnóstico en acciones concretas: corregir debilidades, afrontar amenazas, mantener fortalezas y explotar oportunidades.',
  render(s) {
    const f = factoresDAFO(s);
    if (!f.F.length && !f.D.length && !f.O.length && !f.A.length) {
      return aviso('Primero completa la MEFE y la MEFI. <button type="button" class="btn mini sec" data-go="mefe">Ir a la MEFE</button>');
    }
    const grupos = GRUPOS_CAME.map((g) => {
      const lista = f[g.clave];
      const filas = lista
        .map((x, i) => `<div class="cand" style="align-items:flex-start"><div class="tx"><b>${esc(x.texto)}</b> <span class="fuente">peso ${fmt(x.peso)}${i < 3 ? ' · prioritario' : ''}</span>
          ${area(`came.${x.id}`, s.came[x.id] || '', { rows: 2, ph: g.pregunta, aria: g.pregunta })}</div></div>`)
        .join('');
      return `<div class="tarjeta"><h3>${g.letra} · ${esc(g.nombre)}</h3><p class="sub">${esc(g.pregunta)} Empieza por los de mayor peso.</p>${filas || '<div class="vacio-msg">Sin factores de este tipo.</div>'}</div>`;
    }).join('');
    return `${ayuda('¿Cómo se usa la CAME?', '<p>CAME son las iniciales de cuatro verbos: <b>C</b>orregir las debilidades, <b>A</b>frontar las amenazas, <b>M</b>antener las fortalezas y <b>E</b>xplotar las oportunidades.</p><p>Para cada factor escribe una acción concreta que podrías hacer. No hace falta llenar todos: parte por los de mayor peso. Estas acciones te servirán después para armar el plan de acción.</p>')}${grupos}`;
  },
};
