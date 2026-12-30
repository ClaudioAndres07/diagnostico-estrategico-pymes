import { ayuda, btnBorrar, chip, esc, sel, seg, txt } from '../dom.js';
import { TIPOS_RECURSO, vrio } from '../../engine/matrices.js';

const SN = [{ v: 'true', t: 'Sí' }, { v: 'false', t: 'No' }];

function celda(it, k, r) {
  const c = r.celdas[k];
  if (c === null) return '<td class="c" title="No se evalúa porque una respuesta anterior fue No">–</td>';
  const val = it[k] === true ? 'true' : it[k] === false ? 'false' : '';
  return `<td class="c">${seg(`vrio.items.@${it.id}.${k}`, val, SN, { cls: 'largo', aria: k.toUpperCase() })}</td>`;
}

const badge = (r) => {
  if (!r.resultado) return '<span class="fuente">Responde para ver</span>';
  const cls = r.tipo === 'F' ? 'good' : r.tipo === 'D' ? 'bad' : 'mid';
  return chip(cls, r.resultado);
};

export default {
  id: 'recursos',
  intro: 'Haz una lista de los recursos y capacidades de tu negocio y revisa cuáles te dan una ventaja que dure. Cada recurso se evalúa con cuatro preguntas, en orden.',
  render(s) {
    const filas = s.vrio.items
      .map((it) => {
        const r = vrio(it);
        return `<tr><td class="nombre">${txt(`vrio.items.@${it.id}.texto`, it.texto, { ph: 'Ej.: Recetas propias', aria: 'Recurso o capacidad', max: 140 })}</td><td>${sel(`vrio.items.@${it.id}.tipo`, it.tipo, TIPOS_RECURSO.map((t) => [t.v, t.t]), { vacio: 'Tipo', aria: 'Tipo de recurso' })}</td>${['v', 'r', 'i', 'o'].map((k) => celda(it, k, r)).join('')}<td>${badge(r)}</td><td>${btnBorrar('vrio.items', it.id, 'Quitar recurso')}</td></tr>`;
      })
      .join('');
    return `${ayuda('¿Cómo se evalúa con VRIO?', '<p>Para cada recurso responde en este orden. Si en alguna respuesta es «No», ahí se detiene la evaluación y el resto queda con un guion.</p><ul><li><b>V · Valioso:</b> ¿te ayuda a atender mejor a los clientes o a ganar posición en el mercado?</li><li><b>R · Raro:</b> ¿lo tienen pocos o ninguno de tus competidores?</li><li><b>I · Inimitable:</b> ¿le costaría mucho a la competencia copiarlo?</li><li><b>O · Organización:</b> ¿tu negocio está organizado para aprovecharlo bien (personas, procesos, cultura)?</li></ul><p><b>Resultado:</b> No es valioso = desventaja competitiva. Valioso pero no raro = igualdad competitiva. Valioso y raro pero copiable = ventaja temporal. Valioso, raro e inimitable pero mal organizado = ventaja sin explotar. Los cuatro «Sí» = ventaja competitiva sostenible.</p>')}
    <div class="tarjeta"><h3>Recursos y capacidades</h3>
      <p class="sub">Recursos son lo que tienes (local, equipos, marca, dinero, personas). Capacidades son lo que sabes hacer bien con ellos. Anota entre 5 y 10.</p>
      <div class="tabla-wrap"><table class="tabla"><thead><tr><th>Recurso o capacidad</th><th>Tipo</th><th class="c">V<br><small>Valioso</small></th><th class="c">R<br><small>Raro</small></th><th class="c">I<br><small>Inimitable</small></th><th class="c">O<br><small>Organizado</small></th><th>Resultado</th><th></th></tr></thead><tbody>${filas || '<tr><td colspan="8" class="vacio-msg">Todavía no hay recursos.</td></tr>'}</tbody></table></div>
      <div class="acciones"><button type="button" class="btn sec mini" data-act="addVrio">+ Agregar recurso</button></div></div>
    <div class="aviso info">Las ventajas sostenibles y temporales pasan a la MEFI como fortalezas; las desventajas competitivas pasan como debilidades.</div>`;
  },
};
