// Etapa «Tus opciones»: cruzar lo de adentro con lo de afuera, anotar acciones y decidir.
import { area, btnBorrar, esc, sel } from '../dom.js';
import { iaConexionBloque, iaDisponible, iaSugCaja } from '../ia-ui.js';
import { barras } from '../charts.js';
import { estrategiasElegidas } from '../../engine/diagnostico.js';
import { CERCANIA, aMano, compararIdeas, marcadas, razones } from '../../engine/preguntas.js';
import { fmt, texto } from '../../engine/util.js';
import { CUADRANTES, GRUPOS_CAME, NIVELES_ESTRATEGIA, etiquetaFactor, factoresDAFO, siguienteCombinacion } from '../../engine/derivar.js';
import { ATRACCION } from '../../engine/matrices.js';
import { CON_CAME, estrategiasMPEC } from '../../engine/progreso.js';
import { ejemploRubro } from '../../data/ejemplos-rubro.js';
import { porqueIdea } from '../../engine/porque.js';
import { noSabe } from '../../engine/pendientes.js';
import { alternativas, factoresDecision, hayCruce } from '../../engine/etapas.js';
import { ayudaQ, bloque, bloqueado, chip, ejemplo, eyebrow, faltan, fila, lista, noSe, partes, porQue, propio, titulo } from './comun.js';

const TIPO = { F: 'fortaleza', D: 'debilidad', O: 'oportunidad', A: 'amenaza' };

const intro = (s) => `${titulo('Sus estrategias')}${ayudaQ('Con sus respuestas se arman ideas y después usted elige cuál conviene.')}
  ${partes([['Ideas', 'Relacionar su empresa con su entorno.'], ['Cuál conviene', 'Preguntas cortas para comparar sus ideas.']])}
  ${hayCruce(s) ? '' : bloqueado('Para armar ideas primero se necesitan sus fortalezas y debilidades, y las oportunidades y amenazas.', ['adentro', 'afuera'])}`;

const recuerdaVision = (s) => (texto(s.ficha.vision) ? `<p class="vision-nota"><b>Su meta a futuro:</b> ${esc(s.ficha.vision)}</p>` : '');

const cambiarModo = (modo, rotulo) => `<button type="button" class="guia-link" data-act="etapaModo" data-v="${modo}">${rotulo}</button>`;

function cuerpoVision(s) {
  return `${titulo('¿Cómo quiere ver su negocio en unos años?')}${ayudaQ('Con una o dos frases basta. Las ideas que formule deberían acercarlo a esa meta. Esto se llama visión.')}${ejemplo(ejemploRubro(s).vision)}
    ${area('ficha.vision', s.ficha.vision, { rows: 3, aria: 'Cómo quiere ver su negocio' })}`;
}

function cuerpoCruce(s, p) {
  const q = CUADRANTES.find((x) => x.clave === p.clave);
  const f = factoresDAFO(s);
  const falta = !f[q.int].length ? q.int : !f[q.ext].length ? q.ext : null;
  const entradas = s.dafo.cruzado.filter((x) => x.cuad === q.clave);
  const tarjetas = entradas
    .map((e) => {
      const rota = !etiquetaFactor(s, e.a) || !etiquetaFactor(s, e.b);
      const yaEs = s.estrategias.some((x) => x.id === e.est);
      return `<div class="ficha-f">
        <div class="campos">
          <label class="campo"><span>Su ${TIPO[q.int]}</span>${sel(`dafo.cruzado.@${e.id}.a`, e.a, f[q.int].map((x) => [x.id, x.texto]), { vacio: 'Seleccione…', render: true })}</label>
          <label class="campo"><span>La ${TIPO[q.ext]}</span>${sel(`dafo.cruzado.@${e.id}.b`, e.b, f[q.ext].map((x) => [x.id, x.texto]), { vacio: 'Seleccione…', render: true })}</label>
          <label class="campo"><span>Su idea</span>${area(`dafo.cruzado.@${e.id}.texto`, e.texto, { rows: 3, ph: 'Escriba la idea con sus palabras' })}</label>
        </div>
        ${rota ? '<div class="aviso">Uno de estos puntos ya no está en su lista. Seleccione otro.</div>' : ''}
        <div class="acciones">
          <button type="button" class="btn ${yaEs ? '' : 'sec'} mini" aria-pressed="${yaEs}" data-act="etapaComparar" data-id="${e.id}">${yaEs ? '✓ La voy a comparar' : 'Comparar esta idea'}</button>
          ${iaDisponible() && !rota ? `<button type="button" class="btn sec mini" data-act="iaSugerir" data-id="${e.id}">✨ Sugerir con IA</button>` : ''}
          <span style="flex:1"></span>${btnBorrar('dafo.cruzado', e.id, 'Quitar idea')}
        </div>${iaSugCaja(e.id)}</div>`;
    })
    .join('');
  const sug = !falta && siguienteCombinacion(s, q.clave);
  return `${eyebrow(p, q.sub.replace('+', 'con'))}${titulo(q.pregunta)}${recuerdaVision(s)}
    ${falta ? `<div class="aviso">Todavía no tiene ninguna ${TIPO[falta]} en su lista, así que este cruce se puede saltar.</div>` : ayudaQ('Se propone combinar lo que más pesa. La idea la decide usted.') + ejemplo(ejemploRubro(s).idea)}
    ${falta ? '' : iaConexionBloque()}
    ${tarjetas}
    ${sug ? `<div class="acciones"><button type="button" class="btn ${entradas.length ? 'sec' : ''}" data-act="addCruzado" data-cuad="${q.clave}">${entradas.length ? '+ Otra combinación' : 'Proponme una combinación'}</button></div>` : ''}`;
}

function cuerpoLista(s) {
  const comparadas = estrategiasMPEC(s).map((e) => e.id);
  const tarjetas = s.estrategias
    .map(
      (e) => `<div class="ficha-f"><p class="fuente">${esc(porqueIdea(s, e.id, estrategiasMPEC(s)).origen)}</p><div class="campos">
        <label class="campo"><span>Idea</span>${area(`estrategias.@${e.id}.nombre`, e.nombre, { rows: 2 })}</label>
        <label class="campo"><span>Nivel (opcional)</span>${sel(`estrategias.@${e.id}.nivel`, e.nivel, NIVELES_ESTRATEGIA.map((n) => [n.v, n.t.split(' (')[0]]), { vacio: 'Seleccione…' })}</label></div>
        <div class="acciones"><label class="ia-recordar"><input type="checkbox" data-act="selEst" data-id="${e.id}" ${comparadas.includes(e.id) ? 'checked' : ''}> Comparar</label><span style="flex:1"></span>${btnBorrar('estrategias', e.id, 'Quitar idea')}</div></div>`,
    )
    .join('');
  return `${titulo('¿Qué ideas quiere comparar?')}${ayudaQ('Deje entre 2 y 5 que realmente podría realizar.')}
    ${tarjetas || '<div class="vacio-msg">Todavía no marca ninguna. Vuelva a los cruces y seleccione «Comparar esta idea», o escriba una aquí.</div>'}
    ${propio('etapaPropioEstrategia', '', 'Agregar', '¿Tiene otra idea? Escríbala')}`;
}

function cuerpoCame(s, p) {
  const g = GRUPOS_CAME.find((x) => x.clave === p.clave);
  const items = factoresDAFO(s)[g.clave];
  const campoDe = (x) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(x.texto)}</b></div>${area(`came.${x.id}`, s.came[x.id] || '', { rows: 2, ph: '¿Qué vas a hacer?', aria: `${g.verbo}: ${x.texto}` })}</div>`;
  return `${eyebrow(p, g.nombre)}${titulo(g.pregunta)}${ayudaQ('Escribe una acción concreta. No hace falta llenar todas.')}
    ${items.slice(0, 3).map(campoDe).join('')}
    ${items.length > 3 ? `<details class="por-que"><summary>Ver los demás (${items.length - 3})</summary>${items.slice(3).map(campoDe).join('')}</details>` : ''}
    ${porQue('<p>Es la matriz CAME: corregir debilidades, afrontar amenazas, mantener fortalezas y explotar oportunidades. Te ayudan a aterrizar tus ideas.</p>')}`;
}

function cuerpoInfluye(s) {
  const todos = factoresDecision(s);
  const n = todos.filter((f) => s.mpec.afecta[f.clave] === true).length;
  const grupo = (tipo, nombre) => {
    const del = todos.filter((f) => f.tipo === tipo);
    return del.length
      ? `<h2 class="grupo"><span class="etq ${tipo}">${nombre}</span></h2><div class="guia-chips">${del.map((f) => chip(f.texto, s.mpec.afecta[f.clave] === true, 'etapaAfecta', `data-clave="${f.clave}"`)).join('')}</div>`
      : '';
  };
  return `${titulo('¿Qué influye en cuál idea le conviene?')}${ayudaQ('Marque solo lo que cambia la decisión. Después comparará sus ideas en esos puntos.')}
    <p class="guia-cuenta" role="status">Marcó ${n}</p>
    ${grupo('O', 'Oportunidades')}${grupo('A', 'Amenazas')}${grupo('F', 'Fortalezas')}${grupo('D', 'Debilidades')}
    ${porQue('<p>Cada punto pesa lo mismo que en lo de afuera y lo de adentro, y la idea que suma más es la más atractiva.</p>', 'matriz MPEC')}`;
}

function cuerpoMpec(s, p) {
  const f = factoresDecision(s).find((x) => x.clave === p.clave);
  return `${eyebrow(p, `Cuál conviene · ${TIPO[f.tipo]}`)}${titulo(f.texto, true)}${ayudaQ('Mirando este punto, ¿qué tan atractiva es cada idea?')}
    ${estrategiasMPEC(s)
      .map((e) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(e.nombre)}</b></div>${fila(ATRACCION.map((a) => [a.v, a.t]), s.mpec.pa[f.clave]?.[e.id] ?? null, 'etapaPA', `data-clave="${f.clave}" data-e="${e.id}"`, e.nombre)}</div>`)
      .join('')}`;
}

const PREGUNTA = {
  O: '¿Con cuál idea aprovechas mejor esto?',
  A: '¿Con cuál idea se protege mejor de esto?',
  F: '¿Con cuál idea sacas más partido a esto?',
  D: '¿Cuál idea le ayuda más a mejorar esto?',
};

function cuerpoPref(s, p) {
  const f = factoresDecision(s).find((x) => x.clave === p.clave);
  const ideas = estrategiasMPEC(s);
  const sel = marcadas(s, p.clave, ideas);
  return `${eyebrow(p, `Cuál conviene · ${TIPO[f.tipo]}`)}${titulo(f.texto, true)}${ayudaQ(PREGUNTA[f.tipo])}
    ${recuerdaVision(s)}
    <div class="guia-opciones">${ideas.map((e) => `<button type="button" class="guia-op" aria-pressed="${sel.includes(e.id)}" data-act="etapaPref" data-clave="${p.clave}" data-nk="pref:${p.clave}" data-e="${e.id}">${esc(e.nombre)}</button>`).join('')}
      <button type="button" class="guia-op neutra" aria-pressed="${s.mpec.afecta[p.clave] === false}" data-act="etapaNinguna" data-clave="${p.clave}" data-nk="pref:${p.clave}">Con ninguna cambia</button></div>
    ${noSe(s, `pref:${p.clave}`)}
    <p class="fuente">Puede marcar más de una.</p>
    ${aMano(s, p.clave) ? '<p class="aviso">Aquí ingresó puntajes a mano. Si selecciona una idea, se reemplazan.</p>' : ''}
    ${porQue('<p>Con estas respuestas se ordenan sus ideas. La que marca suma 4 puntos y las demás 2, multiplicados por lo que pesa ese punto. Se pregunta por los que más pesan.</p>', 'matriz MPEC')}
    ${cambiarModo('numeros', 'Prefiero poner los puntajes yo')}`;
}

function cuerpoCerca(s) {
  return `${titulo('¿Cuánto le acerca cada idea a su meta?')}${recuerdaVision(s)}${ayudaQ('No cambia el puntaje. Sirve para revisar que la idea que elija vaya hacia donde quiere llegar.')}
    ${estrategiasMPEC(s)
      .map((e) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(e.nombre)}</b></div>${fila(CERCANIA.map((c) => [c.v, c.t]), s.mpec.vision?.[e.id] ?? null, 'etapaCerca', `data-e="${e.id}"`, e.nombre)}</div>`)
      .join('')}`;
}

/** La propuesta en palabras; los puntajes quedan plegados. */
function propuesta(s) {
  const ideas = estrategiasMPEC(s);
  if (ideas.length < 2) return '<div class="aviso">Marque al menos 2 ideas para compararlas.</div>';
  const m = compararIdeas(s, ideas);
  if (!m.factoresAplicados) return '<div class="aviso">Responda las preguntas de «Cuál conviene» y aquí aparece la propuesta.</div>';
  const elegida = estrategiasElegidas(s, m)[0];
  const primera = elegida || m.ranking[0];
  const porque = razones(s, primera.id, ideas).slice(0, 3);
  const origen = porqueIdea(s, primera.id, ideas).origen;
  const dudas = Object.keys(s.nose || {}).filter((k) => k.startsWith('pref:')).length;
  const cerca = CERCANIA.find((c) => c.v === s.mpec.vision?.[primera.id]);
  const faltan = m.sinResponder || m.pendientes;
  return `<section class="propuesta">
    <p class="guia-tipo">${elegida ? 'Estrategia que se propone priorizar' : m.hayEmpate ? 'Hay un empate' : 'Por ahora va primera'}</p>
    <h2>${m.hayEmpate && !elegida ? m.ranking.filter((r) => r.spta === m.ranking[0].spta).map((r) => esc(r.nombre)).join(' / ') : esc(primera.nombre)}</h2>
    ${m.hayEmpate && !elegida ? '<p>Decida usted: considere el costo, el tiempo, el riesgo y cuál le acerca más a su meta.</p>' : ''}
    ${m.hayEmpate && !elegida ? '' : `<p>${esc(origen)}</p>`}
    ${porque.length && !(m.hayEmpate && !elegida) ? `<p><b>Se prioriza porque responde mejor a:</b></p><ul>${porque.map((f) => `<li>${esc(f.texto)}</li>`).join('')}</ul>` : ''}
    ${cerca && (elegida || !m.hayEmpate) ? `<p>Usted indicó que le acerca <b>${cerca.t.toLowerCase()}</b> a su meta.</p>` : ''}
    ${faltan ? `<p class="aviso">${dudas ? `Respondió «No sé» en ${dudas} ${dudas === 1 ? 'pregunta' : 'preguntas'} de comparación.` : 'Todavía faltan respuestas.'} La propuesta puede cambiar cuando las conteste.</p>` : ''}
    <p class="fuente">Es una propuesta para ayudarte a decidir. No asegura el resultado.</p></section>
    <details class="por-que"><summary>Ver los puntajes y elegir otra</summary>
      ${barras(m.ranking.map((r) => ({ nombre: r.nombre, valor: r.spta })), Math.max(4, ...m.ranking.map((r) => r.spta)))}
      <div class="guia-opciones">${m.ranking.map((r) => {
        const pq = porqueIdea(s, r.id, ideas);
        return `<button type="button" class="guia-op" aria-pressed="${elegida?.id === r.id}" data-act="etapaElegirIdea" data-id="${r.id}">${esc(r.nombre)}<small>${fmt(r.spta)} puntos. ${esc(pq.origen)}${pq.mejorEn.length ? ` Va mejor en: ${esc(pq.mejorEn.join(', '))}.` : ''}</small></button>`;
      }).join('')}</div>
    </details>`;
}

function cuerpoRepaso(s) {
  const acciones = Object.values(s.came).filter((t) => t.trim()).length;
  const numeros = s.mpec.modo === 'numeros';
  return `${titulo('Propuesta de estrategia')}
    ${faltan(s, 'opciones', [['Ideas', 'dafo', ['cruce', 'lista'], 'cruce:FO'], ...(CON_CAME ? [['Acciones', 'came', ['came'], 'lista']] : []), ['Cuál conviene', 'mpec', ['pref', 'influye', 'mpec'], 'lista']])}
    ${propuesta(s)}
    ${alternativas(s).length >= 2 ? (numeros ? cambiarModo('preguntas', 'Volver a las preguntas simples') : cambiarModo('numeros', 'Prefiero poner los puntajes yo')) : ''}
    ${bloque('Sus ideas', lista(alternativas(s).map((e) => e.nombre)), 'lista')}
    ${CON_CAME ? bloque('Tus acciones', `<p>Anotaste <b>${acciones}</b> ${acciones === 1 ? 'acción' : 'acciones'}.</p>`, factoresDAFO(s).D.length ? 'came:D' : 'lista') : ''}`;
}

export default {
  intro,
  cuerpos: { vision: cuerpoVision, cerca: cuerpoCerca, pref: cuerpoPref, cruce: cuerpoCruce, lista: cuerpoLista, came: cuerpoCame, influye: cuerpoInfluye, mpec: cuerpoMpec, repaso: cuerpoRepaso },
};
