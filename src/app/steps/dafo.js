import { ayuda, aviso, btnBorrar, esc, area, sel, chip } from '../dom.js';
import { CUADRANTES, NIVELES_ESTRATEGIA, etiquetaFactor, factoresDAFO, siguienteCombinacion } from '../../engine/derivar.js';
import { fmt } from '../../engine/util.js';
import { iaConexionBloque, iaDisponible, iaSugCaja } from '../ia-ui.js';

function dafoCuadros(f) {
  const li = (arr) => (arr.length ? arr.map((x) => `<li>${esc(x.texto)} <span class="fuente">(${fmt(x.peso)})</span></li>`).join('') : '<li class="fuente">Sin factores</li>');
  return `<div class="cuadros">
    <div class="q F"><h4>Fortalezas</h4><ul>${li(f.F)}</ul></div>
    <div class="q D"><h4>Debilidades</h4><ul>${li(f.D)}</ul></div>
    <div class="q O"><h4>Oportunidades</h4><ul>${li(f.O)}</ul></div>
    <div class="q A"><h4>Amenazas</h4><ul>${li(f.A)}</ul></div></div>`;
}

export default {
  id: 'dafo',
  intro: 'Junta tus fortalezas, debilidades, oportunidades y amenazas y cruza una con otra para inventar estrategias. Después elige cuáles quieres comparar.',
  render(s) {
    const f = factoresDAFO(s);
    const hay = f.F.length + f.D.length + f.O.length + f.A.length;
    if (!hay) {
      return aviso('Primero completa la MEFE y la MEFI: de ahí salen los factores que se cruzan acá. <button type="button" class="btn mini sec" data-go="mefe">Ir a la MEFE</button> <button type="button" class="btn mini sec" data-go="mefi">Ir a la MEFI</button>');
    }
    const cuads = CUADRANTES.map((q) => {
      const entradas = s.dafo.cruzado.filter((x) => x.cuad === q.clave);
      const opI = f[q.int].map((x) => [x.id, x.texto]);
      const opE = f[q.ext].map((x) => [x.id, x.texto]);
      const sug = siguienteCombinacion(s, q.clave);
      const lista = entradas
        .map((e) => {
          const a = etiquetaFactor(s, e.a);
          const b = etiquetaFactor(s, e.b);
          const rota = !a || !b;
          const yaEs = s.estrategias.some((x) => x.id === e.est);
          return `<div class="estr-entrada">
            <div class="par"><label>${q.int === 'F' ? 'Fortaleza' : 'Debilidad'}${sel(`dafo.cruzado.@${e.id}.a`, e.a, opI, { vacio: 'Elige…' })}</label><label>${q.ext === 'O' ? 'Oportunidad' : 'Amenaza'}${sel(`dafo.cruzado.@${e.id}.b`, e.b, opE, { vacio: 'Elige…' })}</label></div>
            ${rota ? '<div class="aviso">Uno de los factores ya no está en la MEFE o la MEFI. Elige otro.</div>' : ''}
            <label class="campo"><span>Tu estrategia</span>${area(`dafo.cruzado.@${e.id}.texto`, e.texto, { rows: 2, ph: q.pregunta })}</label>
            <div class="acciones"><button type="button" class="btn sec mini" data-act="promover" data-id="${e.id}" ${yaEs || !e.texto.trim() ? 'disabled' : ''}>${yaEs ? 'Ya es una alternativa' : 'Usar como alternativa a comparar'}</button>${iaDisponible() && !rota ? `<button type="button" class="btn sec mini" data-act="iaSugerir" data-id="${e.id}">✨ Sugerir con IA</button>` : ''}<span style="flex:1"></span>${btnBorrar('dafo.cruzado', e.id, 'Quitar estrategia')}</div>${iaSugCaja(e.id)}</div>`;
        })
        .join('');
      const falta = !opI.length || !opE.length ? `<div class="aviso">Necesitas al menos un factor de cada lado. Revisa la ${!opI.length ? (q.int === 'F' ? 'MEFI (fortalezas)' : 'MEFI (debilidades)') : (q.ext === 'O' ? 'MEFE (oportunidades)' : 'MEFE (amenazas)')}.</div>` : '';
      return `<div class="tarjeta"><h3>${esc(q.nombre)} <span class="fuente">· ${esc(q.sub)}</span></h3><p class="sub">${esc(q.pregunta)}</p>
        ${lista || '<div class="vacio-msg">Sin estrategias en este cuadrante.</div>'}${falta}
        <div class="acciones"><button type="button" class="btn sec mini" data-act="addCruzado" data-cuad="${q.clave}" ${sug ? '' : 'disabled'}>+ Agregar combinación sugerida</button>${sug ? '<span class="fuente">Cruza los factores de mayor peso que aún no usas.</span>' : ''}</div></div>`;
    }).join('');
    const alt = s.estrategias
      .map(
        (e) => `<div class="estr-entrada"><label class="campo"><span>Nombre de la alternativa</span>${area(`estrategias.@${e.id}.nombre`, e.nombre, { rows: 2 })}</label>
          <div class="acciones"><label class="campo" style="flex:1;min-width:220px"><span>Nivel de estrategia</span>${sel(`estrategias.@${e.id}.nivel`, e.nivel, NIVELES_ESTRATEGIA.map((n) => [n.v, n.t]), { vacio: 'Elige…' })}</label>${btnBorrar('estrategias', e.id, 'Quitar alternativa')}</div></div>`,
      )
      .join('');
    return `${ayuda('¿Qué es el DAFO cruzado?', '<p>El DAFO muestra tu situación: <b>D</b>ebilidades y <b>F</b>ortalezas (internas), <b>A</b>menazas y <b>O</b>portunidades (externas). Al cruzarlas aparecen cuatro tipos de estrategia:</p><ul><li><b>Ofensivas (F+O):</b> uso una fortaleza para aprovechar una oportunidad.</li><li><b>Defensivas (F+A):</b> uso una fortaleza para reducir una amenaza.</li><li><b>De reordenación (D+O):</b> corrijo una debilidad para aprovechar una oportunidad.</li><li><b>De supervivencia (D+A):</b> trabajo una debilidad para que una amenaza me afecte menos.</li></ul><p>Entre paréntesis ves el peso de cada factor (de la MEFE o la MEFI). La herramienta sugiere cruzar los más pesados, pero la estrategia la redactas tú.</p>')}
    <div class="tarjeta"><h3>Tu DAFO</h3>${dafoCuadros(f)}</div>
    ${iaConexionBloque()}
    ${cuads}
    <div class="tarjeta"><h3>Alternativas de estrategia a comparar</h3>
      <p class="sub">De todas las ideas, elige entre 2 y 5 alternativas serias. En el paso MPEC las comparamos con números. También puedes escribir una propia.</p>
      ${alt || '<div class="vacio-msg">Todavía no hay alternativas. Usa el botón «Usar como alternativa» en alguna estrategia de arriba.</div>'}
      <div class="acciones"><button type="button" class="btn sec mini" data-act="addEstrategia">+ Agregar alternativa propia</button></div></div>`;
  },
};
