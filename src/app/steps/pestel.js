import { ayuda, aviso, btnBorrar, chip, live, seg, sugerencias, txt, esc } from '../dom.js';
import { DIMENSIONES } from '../../engine/estado.js';
import { ESCALA_PERFIL, resumenPerfil } from '../../engine/matrices.js';
import { perfilChart } from '../charts.js';

const OPC = ESCALA_PERFIL.map((t, i) => ({ v: i + 1, t: String(i + 1), title: t, cls: i < 2 ? 'neg' : i > 2 ? 'pos' : 'mid' }));

export function resultadoPestel(s) {
  const items = s.pestel.items.filter((i) => i.texto.trim());
  const res = resumenPerfil(items);
  const grupos = DIMENSIONES.map((d) => ({ nombre: d.nombre, items: items.filter((i) => i.dim === d.clave) }));
  const graf = perfilChart(grupos, 'Amenaza', 'Oportunidad');
  if (!items.length) return '<div class="vacio-msg">Agregue factores para ver su perfil del entorno.</div>';
  return `${graf}<p>${chip('good', `${res.positivo} oportunidades`)} ${chip('bad', `${res.negativo} amenazas`)} ${chip('mid', `${res.equilibrado} equilibrados`)} ${res.valorados < res.total ? `<span class="fuente">Faltan ${res.total - res.valorados} por valorar.</span>` : ''}</p>
  <p class="fuente">Valores 4 y 5 se tratan como oportunidades; 1 y 2 como amenazas. Estos factores pasan a la MEFE.</p>`;
}

export default {
  id: 'pestel',
  intro: 'Revise lo que ocurre fuera de su negocio y que usted no controla. Para cada una de las seis áreas anote los factores que le afectan y valórelos de 1 (muy negativo para su negocio) a 5 (muy positivo).',
  render(s) {
    const tarjetas = DIMENSIONES.map((d) => {
      const items = s.pestel.items.filter((i) => i.dim === d.clave);
      const usados = new Set(items.map((i) => i.texto));
      const filas = items
        .map(
          (it) => `<div class="fila"><div>${txt(`pestel.items.@${it.id}.texto`, it.texto, { ph: 'Describa el factor', aria: 'Factor del entorno', max: 140 })}</div><div class="seg-wrap">${seg(`pestel.items.@${it.id}.val`, it.val, OPC, { cls: 'sem', aria: 'Valoración de 1 a 5' })}<span class="val-etq">${it.val ? ESCALA_PERFIL[it.val - 1] : 'Sin valorar'}</span></div>${btnBorrar('pestel.items', it.id, 'Quitar factor')}</div>`,
        )
        .join('');
      return `<div class="tarjeta"><h3>${esc(d.nombre)}</h3><p class="sub">${esc(d.pregunta)}</p>
        ${filas || '<div class="vacio-msg">Sin factores todavía. Use una sugerencia o agregue uno propio.</div>'}
        ${sugerencias(d.sugerencias.filter((t) => !usados.has(t)), 'addPestel', { dim: d.clave })}
        <div class="acciones"><button type="button" class="btn sec mini" data-act="addPestel" data-dim="${d.clave}">+ Agregar factor propio</button></div></div>`;
    }).join('');
    return `
    ${ayuda('¿Qué es el análisis PESTEL?', '<p>Es una lista de seis áreas del entorno general: <b>P</b>olítica, <b>E</b>conómica, <b>S</b>ociocultural, <b>T</b>ecnológica, <b>E</b>cológica y <b>L</b>egal. Sirve para detectar oportunidades (lo que le favorece) y amenazas (lo que le perjudica).</p><p><b>Cómo valorar:</b> 1 = muy negativo para su negocio, 3 = equilibrado, 5 = muy positivo. Valore cómo le afecta a usted, no si algo es bueno o malo en general. Las sugerencias son temas para pensar: ajústelas a su realidad.</p>')}
    <div class="leyenda">Escala: 1 muy negativo · 2 negativo · 3 equilibrado · 4 positivo · 5 muy positivo</div>
    ${tarjetas}
    <div class="tarjeta"><h3>Su perfil del entorno</h3>${live('pestel-res', resultadoPestel(s))}</div>`;
  },
  lives: { 'pestel-res': resultadoPestel },
};
