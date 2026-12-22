// Gráficos en HTML y SVG. Los colores salen de las variables CSS (tema claro y oscuro).
import { esc } from './dom.js';
import { clasePerfil } from '../engine/matrices.js';
import { esNum, fmt } from '../engine/util.js';

/** Perfil estratégico: filas con un punto sobre la escala 1 a 5. grupos: [{nombre, items:[{texto, val}]}] */
export function perfilChart(grupos, izq, der) {
  const filas = grupos
    .filter((g) => g.items.length)
    .map(
      (g) =>
        `${g.nombre ? `<div class="p-grupo">${esc(g.nombre)}</div>` : ''}${g.items
          .map((it) => {
            const c = clasePerfil(it.val);
            const left = esNum(it.val) ? (it.val - 0.5) * 20 : 0;
            return `<div class="p-fila"><div class="p-nombre">${esc(it.texto)}</div><div class="p-pista" role="img" aria-label="${esc(it.texto)}: ${esNum(it.val) ? it.val + ' de 5' : 'sin valorar'}"><span class="p-punto ${c || 'vacio'}" style="left:${left}%"></span></div></div>`;
          })
          .join('')}`,
    )
    .join('');
  if (!filas) return '';
  return `<div class="perfil"><div class="p-head"><span></span><div class="p-escala"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div></div>
  <div class="p-head"><span></span><div class="p-escala"><span style="width:40%;text-align:left">${esc(izq)}</span><span style="width:40%;text-align:right">${esc(der)}</span></div></div>${filas}</div>`;
}

/** Barras horizontales. filas: [{nombre, valor, yo}]; max: valor máximo de la escala; ref: marca de referencia opcional. */
export function barras(filas, max, ref) {
  if (!filas.length) return '';
  const mejor = Math.max(...filas.map((f) => f.valor));
  return `<div class="barras">${filas
    .map(
      (f) =>
        `<div class="b-fila ${f.yo ? 'yo' : ''} ${f.valor === mejor ? 'mejor' : ''}"><div class="b-nombre">${esc(f.nombre)}</div><div class="b-pista"><div class="b-relleno" style="width:${Math.max(0, Math.min(100, (f.valor / max) * 100))}%"></div>${ref ? `<div class="b-ref" style="left:${(ref / max) * 100}%"></div>` : ''}</div><div class="b-valor">${fmt(f.valor)}</div></div>`,
    )
    .join('')}</div>${ref ? `<div class="barras-nota">La línea marca ${fmt(ref)}.</div>` : ''}`;
}

/** Medidor del 1 al 4 con marca de promedio 2,5. */
export function medidor14(valor, etiqueta) {
  if (!esNum(valor)) return '';
  const pos = ((valor - 1) / 3) * 100;
  return `<div class="medidor" role="img" aria-label="${esc(etiqueta)}: ${fmt(valor)} de 4"><div class="m-valor">${fmt(valor)}<small>de 4 · promedio 2,50</small></div>
  <div class="m-pista" style="--corte-1:50%;--corte-2:50%"><span class="m-ref" style="left:50%"></span><span class="m-marca" style="left:${pos}%"></span></div>
  <div class="m-ejes"><span>1 débil</span><span>2,5</span><span>4 fuerte</span></div></div>`;
}

/** Anillo del 1 al 4 con el puntaje al centro. La raya de abajo marca el promedio 2,5. */
export function anillo14(valor, etiqueta) {
  const hay = esNum(valor);
  const pct = hay ? Math.max(0, Math.min(100, ((valor - 1) / 3) * 100)) : 0;
  const arco = pct
    ? `<circle class="an-arco" cx="100" cy="100" r="84" pathLength="100" stroke-dasharray="${pct.toFixed(1)} 100" transform="rotate(-90 100 100)"/>`
    : '';
  return `<div class="anillo" role="img" aria-label="${esc(etiqueta)}: ${hay ? `${fmt(valor)} de 4` : 'sin puntaje'}">
  <svg viewBox="0 0 200 200" aria-hidden="true"><circle class="an-pista" cx="100" cy="100" r="84"/>${arco}<line class="an-prom" x1="100" y1="170" x2="100" y2="198"/></svg>
  <div class="an-centro"><strong>${hay ? fmt(valor) : '—'}</strong>${hay ? '<span>de 4</span>' : ''}</div></div>`;
}

/** Medidor 0 a 10 de atractividad con tramos baja, media y alta. */
export function medidor10(valor) {
  if (!esNum(valor)) return '';
  return `<div class="medidor" role="img" aria-label="Atractividad de la industria: ${fmt(valor)} de 10"><div class="m-valor">${fmt(valor)}<small>de 10</small></div>
  <div class="m-pista" style="--corte-1:33.3%;--corte-2:66.6%"><span class="m-marca" style="left:${valor * 10}%"></span></div>
  <div class="m-ejes"><span>0 baja</span><span>media</span><span>alta 10</span></div></div>`;
}
