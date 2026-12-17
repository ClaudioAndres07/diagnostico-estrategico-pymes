import { ayuda, btnBorrar, chip, esc, live, seg, sugerencias, txt } from '../dom.js';
import { AREAS_INTERNAS } from '../../engine/estado.js';
import { ESCALA_PERFIL, resumenPerfil } from '../../engine/matrices.js';
import { perfilChart } from '../charts.js';

const OPC = ESCALA_PERFIL.map((t, i) => ({ v: i + 1, t: String(i + 1), title: t, cls: i < 2 ? 'neg' : i > 2 ? 'pos' : 'mid' }));

export function resultadoPerfil(s) {
  const items = s.perfil.items.filter((i) => i.texto.trim());
  if (!items.length) return '<div class="vacio-msg">Agrega variables para ver tu perfil interno.</div>';
  const res = resumenPerfil(items);
  const grupos = AREAS_INTERNAS.map((a) => ({ nombre: a.nombre, items: items.filter((i) => i.area === a.clave) }));
  return `${perfilChart(grupos, 'Debilidad', 'Fortaleza')}<p>${chip('good', `${res.positivo} fortalezas`)} ${chip('bad', `${res.negativo} debilidades`)} ${chip('mid', `${res.equilibrado} equilibradas`)} ${res.valorados < res.total ? `<span class="fuente">Faltan ${res.total - res.valorados} por valorar.</span>` : ''}</p><p class="fuente">Valores 4 y 5 se tratan como fortalezas; 1 y 2 como debilidades. Pasan a la MEFI.</p>`;
}

export default {
  id: 'perfil',
  intro: 'Ahora mira hacia adentro. Valora cómo está tu negocio en cada área, de 1 (muy mal) a 5 (muy bien). Sé honesto: este análisis es para ti.',
  render(s) {
    const tarjetas = AREAS_INTERNAS.map((a) => {
      const items = s.perfil.items.filter((i) => i.area === a.clave);
      const usados = new Set(items.map((i) => i.texto));
      const filas = items
        .map((it) => `<div class="fila"><div>${txt(`perfil.items.@${it.id}.texto`, it.texto, { ph: 'Describe la variable', aria: 'Variable interna', max: 140 })}</div><div class="seg-wrap">${seg(`perfil.items.@${it.id}.val`, it.val, OPC, { cls: 'sem', aria: 'Valoración de 1 a 5' })}<span class="val-etq">${it.val ? ESCALA_PERFIL[it.val - 1] : 'Sin valorar'}</span></div>${btnBorrar('perfil.items', it.id, 'Quitar variable')}</div>`)
        .join('');
      return `<div class="tarjeta"><h3>${esc(a.nombre)}</h3>${filas || '<div class="vacio-msg">Sin variables todavía.</div>'}
        ${sugerencias(a.sugerencias.filter((t) => !usados.has(t)), 'addPerfil', { area: a.clave })}
        <div class="acciones"><button type="button" class="btn sec mini" data-act="addPerfil" data-area="${a.clave}">+ Agregar variable propia</button></div></div>`;
    }).join('');
    return `${ayuda('¿Cómo valorar?', '<p>El perfil estratégico interno revisa las áreas de tu negocio (producción, comercialización, finanzas, personas y gestión). Para cada variable marca de 1 a 5: 1 = muy negativo (debilidad clara), 3 = equilibrado, 5 = muy positivo (gran fortaleza).</p><p>Compárate con lo que necesitas para cumplir tus objetivos y con otros negocios parecidos, no con un ideal imposible.</p>')}
    <div class="leyenda">Escala: 1 muy negativo · 2 negativo · 3 equilibrado · 4 positivo · 5 muy positivo</div>
    ${tarjetas}
    <div class="tarjeta"><h3>Tu perfil interno</h3>${live('perfil-res', resultadoPerfil(s))}</div>`;
  },
  lives: { 'perfil-res': resultadoPerfil },
};
