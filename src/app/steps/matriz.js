// Pasos MEFE y MEFI: misma mecánica (lista de factores, peso, calificación, ponderado).
import { ayuda, aviso, btnBorrar, chip, cell, esc, live, num, sel, txt } from '../dom.js';
import { CALIFICACIONES, lecturaMEFE, lecturaMEFI, matrizFactores } from '../../engine/matrices.js';
import { candidatosMEFE, candidatosMEFI } from '../../engine/derivar.js';
import { fmt } from '../../engine/util.js';
import { medidor14 } from '../charts.js';

const CFG = {
  mefe: {
    clave: 'mefe', tipos: ['O', 'A'], nombres: { O: 'Oportunidad', A: 'Amenaza' }, plural: { O: 'Oportunidades', A: 'Amenazas' },
    candidatos: candidatosMEFE, lectura: lecturaMEFE, nombreCal: 'Cómo responde su negocio',
    calOpc: (t) => (CALIFICACIONES[t] || []).map((c) => [c.v, `${c.v} · ${c.t}`]),
    intro: 'Reúne en una sola tabla las oportunidades y amenazas más importantes que encontró. Asigne un peso a cada una y califique qué tan bien responde hoy su negocio.',
    ayuda: '<p>La Matriz de Evaluación de Factores Externos (MEFE) resume su auditoría externa.</p><ol><li><b>Elija los factores clave</b> entre oportunidades y amenazas. El material del ramo recomienda entre 10 y 20 en total.</li><li><b>Importancia (1 a 10):</b> qué tanto influye el factor en su éxito. La herramienta la convierte en un <b>peso</b>; todos los pesos suman 1,00.</li><li><b>Calificación (1 a 4):</b> qué tan bien responde su negocio hoy. 4 = responde muy bien, 3 = por sobre el promedio, 2 = en el promedio, 1 = responde mal. Vale para oportunidades y amenazas.</li><li><b>Ponderado = peso × calificación.</b> El total va de 1 a 4; el promedio es 2,50.</li></ol>',
    nuevoManual: ['O', 'A'],
  },
  mefi: {
    clave: 'mefi', tipos: ['F', 'D'], nombres: { F: 'Fortaleza', D: 'Debilidad' }, plural: { F: 'Fortalezas', D: 'Debilidades' },
    candidatos: candidatosMEFI, lectura: lecturaMEFI, nombreCal: 'Impacto en el negocio',
    calOpc: (t) => (CALIFICACIONES[t] || []).map((c) => [c.v, `${c.v} · ${c.t}`]),
    intro: 'Reúne en una sola tabla las fortalezas y debilidades más importantes de su negocio. Asigne un peso a cada una y califique qué tan fuerte o débil es.',
    ayuda: '<p>La Matriz de Evaluación de Factores Internos (MEFI) resume su auditoría interna.</p><ol><li><b>Elija los factores clave</b> entre fortalezas y debilidades (entre 10 y 20 en total, según el material del ramo).</li><li><b>Importancia (1 a 10):</b> qué tanto influye en el éxito. Se convierte en un <b>peso</b>; todos suman 1,00.</li><li><b>Calificación:</b> fortaleza mayor = 4, fortaleza menor = 3, debilidad menor = 2, debilidad mayor = 1. Una fortaleza solo puede ser 3 o 4, y una debilidad solo 1 o 2.</li><li><b>Ponderado = peso × calificación.</b> El total va de 1 a 4; el promedio es 2,50.</li></ol>',
    nuevoManual: ['F', 'D'],
  },
};

function resultado(s, k) {
  const c = CFG[k];
  const m = matrizFactores(s[k].items, c.tipos);
  if (!m.filas.length) return '<div class="vacio-msg">Agregue factores para ver el resultado.</div>';
  const l = c.lectura(m.total);
  const [a, b] = c.tipos;
  const rango = m.fueraDeRango ? `<div class="aviso">Hay ${m.filas.length} factores. El material del ramo recomienda entre 10 y 20. Para un negocio pequeño puede bastar con menos, pero mientras más completo el análisis, más confiable el resultado.</div>` : '';
  const falt = m.faltantes ? `<div class="aviso">${m.faltantes} factor(es) sin importancia o calificación no suman todavía.</div>` : '';
  return `${rango}${falt}${medidor14(m.total, 'Total')}
    <p>${chip(a === 'O' ? 'good' : 'good', `${c.plural[a]}: ${fmt(m.subtotales[a])}`)} ${chip('bad', `${c.plural[b]}: ${fmt(m.subtotales[b])}`)}</p>
    ${l ? `<div class="r-lectura">${esc(l.texto)}</div>` : ''}`;
}

function paso(k) {
  const c = CFG[k];
  return {
    id: k,
    intro: c.intro,
    render(s) {
      const cands = c.candidatos(s);
      const m = matrizFactores(s[k].items, c.tipos);
      const filas = s[k].items
        .map(
          (it) => `<tr><td><span class="etq ${it.tipo}">${esc(c.nombres[it.tipo])}</span></td><td class="nombre">${txt(`${k}.items.@${it.id}.texto`, it.texto, { ph: 'Describa el factor', aria: 'Factor', max: 160 })}</td><td>${num(`${k}.items.@${it.id}.imp`, it.imp, { min: 1, max: 10, aria: 'Importancia' })}</td><td class="n">${cell(`${k}.peso.${it.id}`, '')}</td><td class="cal">${sel(`${k}.items.@${it.id}.cal`, it.cal, c.calOpc(it.tipo), { vacio: '–', num: true, aria: 'Calificación' })}</td><td class="n">${cell(`${k}.pond.${it.id}`, '')}</td><td>${btnBorrar(`${k}.items`, it.id, 'Quitar factor')}</td></tr>`,
        )
        .join('');
      const candHtml = cands.length
        ? `<div class="tarjeta"><h3>Factores que surgieron de sus análisis</h3><p class="sub">Agréguelos con un clic y después asígneles importancia y calificación. Sin eso no suman.</p>
          ${cands.map((x) => `<div class="cand"><span class="etq ${x.tipo}">${esc(c.nombres[x.tipo])}</span><div class="tx">${esc(x.texto)}<div class="fuente">${esc(x.fuente)}</div></div><button type="button" class="btn sec mini" data-act="addCand" data-k="${k}" data-origen="${esc(x.origen)}">Agregar</button></div>`).join('')}
          <div class="acciones"><button type="button" class="btn mini" data-act="addCandTodos" data-k="${k}">Agregar los ${cands.length}</button></div></div>`
        : '';
      return `${ayuda('¿Cómo funciona esto?', c.ayuda)}
      ${candHtml}
      <div class="tarjeta"><h3>${k === 'mefe' ? 'Matriz de factores externos' : 'Matriz de factores internos'}</h3>
        <div class="tabla-wrap"><table class="tabla"><thead><tr><th>Tipo</th><th>Factor</th><th>Importancia (1-10)</th><th class="n">Peso</th><th>Calificación</th><th class="n">Ponderado</th><th></th></tr></thead><tbody>${filas || '<tr><td colspan="7" class="vacio-msg">Todavía no hay factores.</td></tr>'}
        ${s[k].items.length ? `<tr class="tot"><td colspan="3">Total</td><td class="n">${cell(`${k}.sumapesos`, '')}</td><td></td><td class="n">${cell(`${k}.total`, '')}</td><td></td></tr>` : ''}</tbody></table></div>
        <div class="acciones">${c.nuevoManual.map((t) => `<button type="button" class="btn sec mini" data-act="addFactor" data-k="${k}" data-tipo="${t}">+ ${esc(c.nombres[t])}</button>`).join('')}</div></div>
      <div class="tarjeta"><h3>Resultado</h3>${live(`${k}-res`, resultado(s, k))}</div>`;
    },
    lives: { [`${k}-res`]: (s) => resultado(s, k) },
    cells(s) {
      const m = matrizFactores(s[k].items, c.tipos);
      const out = { [`${k}.sumapesos`]: m.filas.length ? fmt(m.sumaPesos) : '', [`${k}.total`]: m.total === null ? '–' : fmt(m.total) };
      for (const f of m.filas) {
        out[`${k}.peso.${f.id}`] = fmt(f.peso);
        out[`${k}.pond.${f.id}`] = f.ponderado === null ? '–' : fmt(f.ponderado);
      }
      return out;
    },
  };
}

export const mefe = paso('mefe');
export const mefi = paso('mefi');
