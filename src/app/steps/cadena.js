import { ayuda, area, chip, esc, live, seg } from '../dom.js';
import { ACTIVIDADES, COMPARACION, cadena } from '../../engine/matrices.js';

const OPC = COMPARACION.map((c) => ({ v: c.v, t: c.t, cls: c.v === 'inferior' ? 'neg' : c.v === 'superior' ? 'pos' : 'mid' }));

export function resultadoCadena(s) {
  const c = cadena(s.cadena.actividades);
  if (!c.evaluadas) return '<div class="vacio-msg">Evalúa las actividades para ver tus ventajas y desventajas.</div>';
  const lista = (arr) => (arr.length ? `<ul>${arr.map((f) => `<li>${esc(f.nombre)}${f.desc ? `: ${esc(f.desc)}` : ''}</li>`).join('')}</ul>` : '<p class="fuente">Ninguna por ahora.</p>');
  return `<div class="grid2"><div><b>${chip('good', 'Ventajas competitivas')}</b>${lista(c.ventajas)}</div><div><b>${chip('bad', 'Desventajas competitivas')}</b>${lista(c.desventajas)}</div></div>
  <p class="fuente">${c.evaluadas} de 9 actividades evaluadas. Las ventajas y desventajas pasan a la MEFI como fortalezas y debilidades.</p>`;
}

export default {
  id: 'cadena',
  intro: 'La cadena de valor descompone tu negocio en las actividades que hay que hacer para vender. Para cada una cuenta qué haces y cómo te comparas con la competencia.',
  render(s) {
    const act = s.cadena.actividades;
    const bloque = (a) => {
      const d = act[a.clave] || {};
      return `<div class="tarjeta"><h3>${esc(a.nombre)}</h3><p class="sub">${esc(a.pregunta)}</p>
        ${area(`cadena.actividades.${a.clave}.desc`, d.desc || '', { rows: 2, ph: 'Cuéntalo con tus palabras', aria: a.nombre })}
        <div class="etiqueta" style="margin-top:10px">Comparado con la competencia, estás…</div>${seg(`cadena.actividades.${a.clave}.comp`, d.comp, OPC, { cls: 'sem largo', aria: 'Comparación con la competencia' })}</div>`;
    };
    return `${ayuda('¿Qué es la cadena de valor?', '<p>Michael Porter propone ver el negocio como una cadena de actividades. Cada una agrega valor al producto. Si la gente paga más de lo que cuesta hacer todas las actividades, queda un margen.</p><p>Las <b>actividades primarias</b> van desde recibir los insumos hasta atender después de la venta. Las <b>actividades de apoyo</b> ayudan a todas las demás. Si en una actividad eres mejor que la competencia, tienes una <b>ventaja competitiva</b>; si eres peor, una <b>desventaja</b>.</p>')}
    <h2 style="font-size:18px;margin:22px 0 0">Actividades primarias</h2>
    ${ACTIVIDADES.primarias.map(bloque).join('')}
    <h2 style="font-size:18px;margin:22px 0 0">Actividades de apoyo</h2>
    ${ACTIVIDADES.apoyo.map(bloque).join('')}
    <div class="tarjeta"><h3>Relaciones entre actividades <span class="fuente">(opcional)</span></h3>
      <div style="display:grid;gap:12px">
        <label class="campo"><span>Eslabones horizontales</span><span class="ayuda-campo">¿Mejorar una actividad mejora otra dentro de tu negocio? Ej.: mejor control de calidad en producción reduce los reclamos posventa.</span>${area('cadena.horizontales', s.cadena.horizontales, { rows: 2 })}</label>
        <label class="campo"><span>Eslabones verticales</span><span class="ayuda-campo">¿Te coordinas con proveedores o clientes de modo que ambos ganan? Ej.: entregas justo a tiempo que reducen tu inventario.</span>${area('cadena.verticales', s.cadena.verticales, { rows: 2 })}</label>
      </div></div>
    <div class="tarjeta"><h3>Tus ventajas y desventajas</h3>${live('cadena-res', resultadoCadena(s))}</div>`;
  },
  lives: { 'cadena-res': resultadoCadena },
};
