// Informe en tres niveles: resumen de una pantalla, detalle por etapa plegado
// y el informe técnico completo para descargar o imprimir.
import { chip, esc } from '../dom.js';
import { informeHTML } from '../informe.js';
import { anillo14, barras, perfilChart } from '../charts.js';
import { iaTarjeta, enArtefacto } from '../ia-ui.js';
import { diagnostico } from '../../engine/diagnostico.js';
import { AREAS_INTERNAS, DIMENSIONES } from '../../engine/estado.js';
import { CALIFICACIONES } from '../../engine/matrices.js';
import { CUADRANTES, GRUPOS_CAME, NOMBRES_FUERZAS } from '../../engine/derivar.js';
import { ETAPAS, estadoEtapa } from '../../engine/etapas.js';
import { CON_CAME, PASOS, estrategiasMPEC } from '../../engine/progreso.js';
import { sinResponder } from '../../engine/pendientes.js';
import { porqueIdea } from '../../engine/porque.js';
import { AVISO_PROPUESTA } from '../datos.js';
import { CERCANIA, razones } from '../../engine/preguntas.js';
import { fmt, porcentaje, texto } from '../../engine/util.js';

const T = (v) => !!texto(v);
const sinPunto = (t) => texto(t).replace(/[.\s]+$/, '');
const nada = (t = 'Sin respuestas.') => `<p class="vacio-msg">${t}</p>`;
const lista = (items) => (items.length ? `<ul>${items.join('')}</ul>` : nada());
const irEtapa = (id, rotulo) => `<button type="button" class="btn sec" data-act="etapaAbrir" data-etapa="${id}">${rotulo}</button>`;

const listos = (m) => m.filas.filter((f) => !f.incompleta).length;

/** Frase de entrada: dice en palabras lo mismo que muestran los dos anillos. */
function veredicto(d) {
  const i = listos(d.mefi) ? d.mefi.total >= 2.5 : null;
  const e = listos(d.mefe) ? d.mefe.total >= 2.5 : null;
  if (i === null && e === null) return 'Todavía faltan respuestas para calcular su resultado.';
  if (i === null) return e ? 'Su negocio responde bien a su entorno. Falta revisarlo por dentro.' : 'Hay factores del entorno que no se están abordando. Falta revisar su negocio por dentro.';
  if (e === null) return i ? 'Su negocio tiene buenas bases internas. Falta revisar su entorno.' : 'Hay aspectos internos que mejorar. Falta revisar su entorno.';
  if (i && e) return 'Su negocio es sólido por dentro y responde bien a su entorno.';
  if (i) return 'Su negocio tiene buenas bases, pero hay factores del entorno que no se están abordando.';
  if (e) return 'Su negocio responde bien a su entorno, pero hay aspectos internos que mejorar.';
  return 'Hay aspectos por mejorar, tanto por dentro como frente a su entorno.';
}

function marcador(titulo, m) {
  const n = listos(m);
  const nota = !n ? 'sin datos' : m.total > 2.5 ? 'sobre el promedio' : m.total < 2.5 ? 'bajo el promedio' : 'en el promedio';
  return `<div class="inf-marcador"><b>${titulo}</b>${anillo14(n ? m.total : null, titulo)}<small>${nota}</small></div>`;
}

function quehacer(s, d) {
  const ideas = estrategiasMPEC(s);
  const elegida = d.elegidas[0];
  let cuerpo;
  if (elegida) {
    const porque = razones(s, elegida.id, ideas).slice(0, 3);
    const cerca = CERCANIA.find((c) => c.v === s.mpec.vision?.[elegida.id]);
    cuerpo = `<p class="inf-estrategia">${esc(elegida.nombre)}</p>
      <p>${esc(porqueIdea(s, elegida.id, ideas).origen)}</p>
      ${porque.length ? `<p><b>Se prioriza porque responde mejor a:</b></p><ol class="inf-acciones">${porque.map((f) => `<li><span>${esc(sinPunto(f.texto))}</span></li>`).join('')}</ol>` : ''}
      ${T(s.ficha.vision) ? `<p class="inf-meta"><b>Su meta a futuro:</b> ${esc(s.ficha.vision)}${cerca ? ` Usted indicó que esta idea le acerca ${cerca.t.toLowerCase()}.` : ''}</p>` : ''}
      <p class="inf-aviso">Es una propuesta para ayudarte a decidir. No asegura el resultado.</p>`;
  } else {
    cuerpo = `<p>${d.mpec.hayEmpate && d.mpec.factoresAplicados ? 'Hay un empate entre sus ideas. Elija una.' : 'Todavía no hay una estrategia propuesta.'}</p><div class="acciones">${irEtapa('opciones', 'Ver mis estrategias')}</div>`;
  }
  return `<section class="inf-hacer"><h2>Estrategia que se propone priorizar</h2>${cuerpo}</section>`;
}

function claves(d) {
  const bloques = [['F', 'Fortaleza principal'], ['D', 'Por mejorar'], ['O', 'Oportunidad a aprovechar'], ['A', 'Amenaza a atender']];
  return `<section class="inf-claves" aria-label="Lo más importante">${bloques
    .map(([t, nombre]) => `<div class="inf-clave ${t}"><h3>${nombre}</h3>${d.factores[t].length ? `<ul>${d.factores[t].slice(0, 2).map((f) => `<li>${esc(sinPunto(f.texto))}</li>`).join('')}</ul>` : nada('Sin datos')}</div>`)
    .join('')}</section>`;
}

function incompleto(s) {
  const faltan = ETAPAS.filter((e) => estadoEtapa(s, e).estado !== 'listo');
  if (!faltan.length) return '';
  return `<details class="inf-falta"><summary>Informe incompleto: ${faltan.length === 1 ? 'falta 1 etapa' : `faltan ${faltan.length} etapas`}</summary>
    <div class="acciones">${faltan.map((e) => irEtapa(e.id, esc(e.nombre))).join('')}</div></details>`;
}

/** Lo que la persona no sabe o dejó en blanco, con un enlace para volver a cada pregunta. */
function pendientesHTML(s) {
  const lista_ = sinResponder(s);
  if (!lista_.length) return '';
  const grupo = (titulo, items) => (items.length
    ? `<h3>${titulo}</h3><ul>${items.map((x) => `<li><button type="button" class="guia-link" data-act="infIr" data-etapa="${x.etapa}" data-a="${esc(x.ir)}">${esc(x.tema)}: ${esc(x.texto)}</button></li>`).join('')}</ul>`
    : '');
  return `<details class="inf-falta inf-pendientes"><summary>Lo que quedó sin responder (${lista_.length})</summary>
    <p class="fuente">No suma en los cálculos. Si obtiene el dato, vuelva y complételo.</p>
    ${grupo('Respondió «No sé»', lista_.filter((x) => x.noSe))}${grupo('Sin respuesta', lista_.filter((x) => !x.noSe))}</details>`;
}

/* ------------------------------------------------------------------ */
/* Nivel 2: detalle por etapa                                          */
/* ------------------------------------------------------------------ */

function seccion(id, clave, cuerpo) {
  const e = ETAPAS.find((x) => x.id === id);
  return `<details class="inf-etapa" data-etapa="${id}"><summary><span><b>${esc(e.nombre)}</b><small>${clave}</small></span></summary>
    <div class="inf-cuerpo">${cuerpo}<div class="acciones">${irEtapa(id, 'Cambiar respuestas')}</div></div></details>`;
}

const factores = (m) =>
  m.filas.length
    ? `<ul class="inf-factores">${m.filas
        .slice()
        .sort((a, b) => b.peso - a.peso)
        .map((f) => `<li><span class="etq ${f.tipo}">${f.tipo}</span><span>${esc(f.texto)}<small>Peso ${porcentaje(f.peso)} · ${esc(CALIFICACIONES[f.tipo].find((c) => c.v === f.cal)?.t || 'sin calificar')}</small></span></li>`)
        .join('')}</ul>`
    : nada();

function detalleNegocio(s) {
  const f = s.ficha;
  const filas = [['Qué necesidad cubre', f.abell.que], ['A quién le vende', f.abell.quien], ['Cómo lo hace', f.abell.como], ['Misión', f.mision], ['Visión', f.vision], ['Valores', f.valores], ['Objetivo del diagnóstico', f.objetivoDiagnostico]].filter(([, v]) => T(v));
  const comp = f.competidores.map((c) => c.nombre).filter(T);
  return seccion('negocio', esc([f.rubro, f.comuna].filter(Boolean).join(' · ') || 'Sin datos'),
    `${T(f.descripcion) ? `<p>${esc(f.descripcion)}</p>` : ''}
    ${filas.length ? `<dl class="resumen">${filas.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    <h3>Competidores</h3>${lista(comp.map((c) => `<li>${esc(c)}</li>`))}`);
}

function detalleAfuera(s, d) {
  const clave = [listos(d.mefe) ? `Entorno ${fmt(d.mefe.total)} de 4` : 'Sin puntaje', d.mpc.completa ? `lugar ${d.mpc.posicion} de ${d.mpc.ranking.length}` : ''].filter(Boolean).join(' · ');
  return seccion('afuera', clave,
    `<h3>Su entorno</h3>${d.pestel.items.length ? perfilChart(DIMENSIONES.map((x) => ({ nombre: x.nombre, items: d.pestel.items.filter((i) => i.dim === x.clave) })), 'Amenaza', 'Oportunidad') : nada()}
    <h3>Su industria</h3>${d.porter.completa
      ? `<p>Atractividad <b>${esc(d.porter.nivel.toLowerCase())}</b> (${fmt(d.porter.atractividad)} de 10).</p><ul>${d.porter.filas.map((x) => `<li>${esc(NOMBRES_FUERZAS[x.clave])}: riesgo ${fmt(x.riesgo)} de 10</li>`).join('')}</ul>`
      : nada('Faltan respuestas sobre la industria.')}
    <h3>Su competencia</h3>${d.mpc.completa ? barras(d.mpc.ranking.map((r) => ({ nombre: r.nombre, valor: r.total, yo: r.id === 'yo' })), 4) : nada('Falta comparar con la competencia.')}
    <h3>Oportunidades y amenazas</h3>${factores(d.mefe)}`);
}

function detalleAdentro(s, d) {
  const c = d.cadena;
  return seccion('adentro', listos(d.mefi) ? `Por dentro ${fmt(d.mefi.total)} de 4` : 'Sin puntaje',
    `<h3>Áreas del negocio</h3>${d.perfil.items.some((i) => i.val) ? perfilChart(AREAS_INTERNAS.map((a) => ({ nombre: a.nombre, items: d.perfil.items.filter((i) => i.area === a.clave) })), 'Debilidad', 'Fortaleza') : nada()}
    <h3>Frente a la competencia</h3>${c.evaluadas
      ? lista(c.filas.filter((x) => x.efecto).map((x) => `<li>${esc(x.nombre)}: ${x.efecto === 'ventaja' ? chip('good', 'Mejor') : x.efecto === 'desventaja' ? chip('bad', 'Peor') : chip('mid', 'Parecido')}</li>`))
      : nada('Sin comparar.')}
    <h3>Recursos</h3>${lista(d.vrio.map(({ item, r }) => `<li>${esc(item.texto)}<br>${r.resultado ? chip(r.tipo === 'F' ? 'good' : r.tipo === 'D' ? 'bad' : 'mid', r.resultado) : chip('mid', 'Sin evaluar')}</li>`))}
    <h3>Fortalezas y debilidades</h3>${factores(d.mefi)}`);
}

function detalleOpciones(s, d) {
  const cz = s.dafo.cruzado.filter((x) => T(x.texto));
  const came = GRUPOS_CAME.map((g) => ({ g, items: d.factores[g.clave].filter((x) => T(s.came[x.id])) })).filter((x) => x.items.length);
  const n = s.estrategias.filter((e) => T(e.nombre)).length;
  return seccion('opciones', d.elegidas.length ? 'Estrategia elegida' : `${n} ${n === 1 ? 'idea' : 'ideas'} para comparar`,
    `<h3>Cuál conviene</h3>${d.mpec.factoresAplicados ? barras(d.mpec.ranking.map((r) => ({ nombre: r.nombre, valor: r.spta, yo: d.elegidas.some((e) => e.id === r.id) })), Math.max(4, ...d.mpec.ranking.map((r) => r.spta))) : nada('Falta comparar las ideas.')}
    <h3>Ideas al cruzar</h3>${cz.length
      ? CUADRANTES.map((q) => { const e = cz.filter((x) => x.cuad === q.clave); return e.length ? `<p><b>${esc(q.sub)}</b></p><ul>${e.map((x) => `<li>${esc(x.texto)}</li>`).join('')}</ul>` : ''; }).join('')
      : nada()}
    ${CON_CAME ? `<h3>Acciones anotadas</h3>${came.length ? came.map(({ g, items }) => `<p><b>${esc(g.nombre)}</b></p><ul>${items.map((x) => `<li>${esc(s.came[x.id])}<small class="fuente"> · ${esc(x.texto)}</small></li>`).join('')}</ul>`).join('') : nada()}` : ''}`);
}

/* ------------------------------------------------------------------ */
/* La pantalla completa                                                */
/* ------------------------------------------------------------------ */

function cabecera() {
  return `<header class="guia-top"><button type="button" class="volver" data-act="volverAtras"><span aria-hidden="true">←</span> Volver</button><span class="guardado" id="guardado" role="status"></span><button type="button" class="btn sec mini" data-go="panel">Mis etapas</button></header>`;
}

export function informeVistaHTML(s) {
  const d = diagnostico(s);
  if (d.progreso.informe.estado === 'vacio') {
    return `${cabecera()}<main class="informe"><h1>Su informe</h1><p>Se genera cuando responde las etapas de entorno y de empresa.</p>
      <div class="acciones">${irEtapa('adentro', 'Ir a lo de adentro')}${irEtapa('afuera', 'Ir a lo de afuera')}</div></main>`;
  }
  const f = s.ficha;
  const pocos = [d.mefe, d.mefi].some((m) => listos(m) && listos(m) < 6);
  return `${cabecera()}<main class="informe">
    <header class="inf-titulo">
      <h1>${esc(f.negocio || 'Su informe')}</h1>
      <p class="fuente">${[f.rubro, f.comuna, new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).map(esc).join(' · ')}</p>
      ${s.ejemplo ? '<p class="aviso">Caso ficticio de demostración.</p>' : ''}
      <p class="fuente">${AVISO_PROPUESTA}</p>
    </header>
    <p class="inf-veredicto">${veredicto(d)}</p>
    ${incompleto(s)}
    <div class="inf-resumen">
      <section class="inf-puntajes" aria-label="Puntajes">${marcador('Por dentro', d.mefi)}${marcador('Entorno', d.mefe)}
        <p>La raya marca el promedio: 2,50.${pocos ? ' Con menos de 6 factores, considérelo solo como referencia.' : ''}</p></section>
      ${quehacer(s, d)}
    </div>
    ${claves(d)}
    ${pendientesHTML(s)}
    <h2 class="inf-h">El detalle</h2>
    ${detalleNegocio(s)}${detalleAfuera(s, d)}${detalleAdentro(s, d)}${detalleOpciones(s, d)}
    <section class="inf-descarga" id="inf-descarga">
      <h2>Informe técnico completo</h2>
      <p>Con todas las matrices y cálculos, para la asignatura, un asesor o sus socios.</p>
      <div class="acciones">
        <button type="button" class="btn" data-act="descargarInforme">Descargar (HTML)</button>
        ${enArtefacto() ? '' : '<button type="button" class="btn sec" data-act="imprimirInforme">Imprimir o guardar PDF</button>'}
        <button type="button" class="btn sec" data-act="copiarInforme">Copiar texto</button>
      </div>
      <div id="msg-export" role="status" class="fuente"></div>
      <details class="inf-tecnico"><summary>Verlo en pantalla</summary><div id="informe-doc">${informeHTML(s, d)}</div></details>
      <p class="inf-respaldo">¿Desea continuar en otro equipo? <button type="button" class="guia-link" data-act="descargarRespaldo">Guarde su copia</button> y cárguela desde el inicio. <button type="button" class="guia-link" data-go="datos">Dónde quedan mis datos</button></p>
    </section>
    <section class="inf-encuesta"><h2>Ayuda a mejorar la herramienta</h2>
      <p>Indíquenos qué tan fácil fue usarla. Es voluntario y verá todo antes de enviarlo.</p>
      <div class="acciones"><button type="button" class="btn" data-go="encuesta">Responder la encuesta →</button></div></section>
    ${iaTarjeta()}
    <button type="button" class="guia-link" data-go="pasos">Ver los ${PASOS.length} pasos y sus tablas</button>
  </main>`;
}

export default { id: 'informe', intro: '', render: informeVistaHTML };
