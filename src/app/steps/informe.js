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
import { objetivoTexto } from '../../engine/plan.js';
import { fmt, porcentaje, texto } from '../../engine/util.js';

const T = (v) => !!texto(v);
const sinPunto = (t) => texto(t).replace(/[.\s]+$/, '');
const fecha = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f) ? f.split('-').reverse().join('-') : f);
const nada = (t = 'Sin respuestas.') => `<p class="vacio-msg">${t}</p>`;
const lista = (items) => (items.length ? `<ul>${items.join('')}</ul>` : nada());
const irEtapa = (id, rotulo) => `<button type="button" class="btn sec" data-act="etapaAbrir" data-etapa="${id}">${rotulo}</button>`;

const listos = (m) => m.filas.filter((f) => !f.incompleta).length;

/** Frase de entrada: dice en palabras lo mismo que muestran los dos anillos. */
function veredicto(d) {
  const i = listos(d.mefi) ? d.mefi.total >= 2.5 : null;
  const e = listos(d.mefe) ? d.mefe.total >= 2.5 : null;
  if (i === null && e === null) return 'Todavía faltan respuestas para calcular tu resultado.';
  if (i === null) return e ? 'Respondes bien a tu entorno. Falta mirar tu negocio por dentro.' : 'Estás dejando pasar cosas de afuera. Falta mirar tu negocio por dentro.';
  if (e === null) return i ? 'Tienes buenas bases por dentro. Falta mirar lo de afuera.' : 'Hay cosas por dentro que arreglar. Falta mirar lo de afuera.';
  if (i && e) return 'Vas bien: tu negocio es sólido por dentro y responde bien a su entorno.';
  if (i) return 'Tienes buenas bases, pero estás dejando pasar cosas de afuera.';
  if (e) return 'Respondes bien a tu entorno, pero hay cosas por dentro que arreglar.';
  return 'Hay trabajo por hacer, tanto por dentro como frente a tu entorno.';
}

function marcador(titulo, m) {
  const n = listos(m);
  const nota = !n ? 'sin datos' : m.total > 2.5 ? 'sobre el promedio' : m.total < 2.5 ? 'bajo el promedio' : 'en el promedio';
  return `<div class="inf-marcador"><b>${titulo}</b>${anillo14(n ? m.total : null, titulo)}<small>${nota}</small></div>`;
}

function quehacer(s, d) {
  const elegida = d.elegidas[0];
  const plan = s.plan.items.find((p) => p.estId === elegida?.id) || s.plan.items.find((p) => T(objetivoTexto(p)) || p.acciones.some((a) => T(a.texto)));
  const est = plan ? s.estrategias.find((e) => e.id === plan.estId) : elegida;
  let cuerpo;
  if (plan) {
    const acciones = plan.acciones.filter((a) => T(a.texto)).slice(0, 3);
    cuerpo = `${est ? `<p class="inf-estrategia">${esc(est.nombre)}</p>` : ''}
      ${T(plan.meta) ? `<p class="inf-meta"><b>Meta:</b> ${esc(plan.meta)}</p>` : ''}
      ${acciones.length
        ? `<ol class="inf-acciones">${acciones.map((a) => `<li><span>${esc(a.texto)}</span>${a.responsable || a.fecha ? `<small>${[a.responsable, a.fecha && fecha(a.fecha)].filter(Boolean).map(esc).join(' · ')}</small>` : ''}</li>`).join('')}</ol>`
        : `${nada('Todavía no anotas acciones.')}<div class="acciones">${irEtapa('plan', 'Anotar acciones')}</div>`}`;
  } else if (est) {
    cuerpo = `<p class="inf-estrategia">${esc(est.nombre)}</p><p>Falta convertirla en un plan con acciones y fechas.</p><div class="acciones">${irEtapa('plan', 'Armar mi plan')}</div>`;
  } else {
    cuerpo = `<p>Todavía no eliges una estrategia.</p><div class="acciones">${irEtapa('opciones', 'Elegir mi estrategia')}</div>`;
  }
  return `<section class="inf-hacer"><h2>Qué hacer primero</h2>${cuerpo}</section>`;
}

function claves(d) {
  const bloques = [['F', 'Tu fuerte'], ['D', 'Por mejorar'], ['O', 'Aprovecha'], ['A', 'Cuidado con']];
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
    `<h3>Tu entorno</h3>${d.pestel.items.length ? perfilChart(DIMENSIONES.map((x) => ({ nombre: x.nombre, items: d.pestel.items.filter((i) => i.dim === x.clave) })), 'Amenaza', 'Oportunidad') : nada()}
    <h3>Tu industria</h3>${d.porter.completa
      ? `<p>Atractividad <b>${esc(d.porter.nivel.toLowerCase())}</b> (${fmt(d.porter.atractividad)} de 10).</p><ul>${d.porter.filas.map((x) => `<li>${esc(NOMBRES_FUERZAS[x.clave])}: riesgo ${fmt(x.riesgo)} de 10</li>`).join('')}</ul>`
      : nada('Faltan respuestas sobre la industria.')}
    <h3>Tu competencia</h3>${d.mpc.completa ? barras(d.mpc.ranking.map((r) => ({ nombre: r.nombre, valor: r.total, yo: r.id === 'yo' })), 4) : nada('Falta comparar con la competencia.')}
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
  return seccion('opciones', d.elegidas.length ? 'Ya elegiste estrategia' : `${n} ${n === 1 ? 'idea' : 'ideas'} para comparar`,
    `<h3>Cuál conviene</h3>${d.mpec.factoresAplicados ? barras(d.mpec.ranking.map((r) => ({ nombre: r.nombre, valor: r.spta, yo: d.elegidas.some((e) => e.id === r.id) })), Math.max(4, ...d.mpec.ranking.map((r) => r.spta))) : nada('Falta comparar las ideas.')}
    <h3>Ideas al cruzar</h3>${cz.length
      ? CUADRANTES.map((q) => { const e = cz.filter((x) => x.cuad === q.clave); return e.length ? `<p><b>${esc(q.sub)}</b></p><ul>${e.map((x) => `<li>${esc(x.texto)}</li>`).join('')}</ul>` : ''; }).join('')
      : nada()}
    <h3>Acciones anotadas</h3>${came.length ? came.map(({ g, items }) => `<p><b>${esc(g.nombre)}</b></p><ul>${items.map((x) => `<li>${esc(s.came[x.id])}<small class="fuente"> · ${esc(x.texto)}</small></li>`).join('')}</ul>`).join('') : nada()}`);
}

function detallePlan(s) {
  const planes = s.plan.items.filter((p) => T(objetivoTexto(p)) || p.acciones.some((a) => T(a.texto)));
  const impl = s.plan.implementacion;
  const condiciones = [['Organización', impl.organizativo], ['Personas', impl.humano], ['Cultura', impl.cultura], ['Control', impl.control]].filter(([, v]) => T(v));
  const n = planes.reduce((a, p) => a + p.acciones.filter((x) => T(x.texto)).length, 0);
  return seccion('plan', planes.length ? `${n} ${n === 1 ? 'acción' : 'acciones'}` : 'Sin plan todavía',
    `${planes.map((p) => {
      const est = s.estrategias.find((e) => e.id === p.estId);
      const datos = [['Qué', p.que], ['Para qué', p.paraQue], ['Cómo', p.como], ['Meta', p.meta], ['Indicador', p.indicador], ['Responsable', p.responsable], ['Plazo', p.plazo]].filter(([, v]) => T(v));
      return `<h3>${esc(est?.nombre || 'Plan')}</h3><dl class="resumen">${datos.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${lista(p.acciones.filter((a) => T(a.texto)).map((a) => `<li>${esc(a.texto)}<small class="fuente">${[a.responsable, a.fecha && fecha(a.fecha), a.recursos].filter(Boolean).map((x) => ` · ${esc(x)}`).join('')}</small></li>`))}`;
    }).join('') || nada('Todavía no armas un plan.')}
    ${condiciones.length ? `<h3>Para que funcione</h3><dl class="resumen">${condiciones.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}`);
}

/* ------------------------------------------------------------------ */
/* La pantalla completa                                                */
/* ------------------------------------------------------------------ */

function cabecera() {
  return `<header class="guia-top"><button type="button" class="marca" data-go="inicio">Diagnóstico estratégico</button><span class="guardado" id="guardado" role="status"></span><button type="button" class="btn sec mini" data-go="panel">Mis etapas</button></header>`;
}

export function informeVistaHTML(s) {
  const d = diagnostico(s);
  if (d.progreso.informe.estado === 'vacio') {
    return `${cabecera()}<main class="informe"><h1>Tu informe</h1><p>Se arma solo cuando respondes lo de afuera y lo de adentro.</p>
      <div class="acciones">${irEtapa('adentro', 'Ir a lo de adentro')}${irEtapa('afuera', 'Ir a lo de afuera')}</div></main>`;
  }
  const f = s.ficha;
  const pocos = [d.mefe, d.mefi].some((m) => listos(m) && listos(m) < 6);
  return `${cabecera()}<main class="informe">
    <header class="inf-titulo">
      <h1>${esc(f.negocio || 'Tu informe')}</h1>
      <p class="fuente">${[f.rubro, f.comuna, new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).map(esc).join(' · ')}</p>
      ${s.ejemplo ? '<p class="aviso">Caso ficticio de demostración.</p>' : ''}
    </header>
    <p class="inf-veredicto">${veredicto(d)}</p>
    ${incompleto(s)}
    <div class="inf-resumen">
      <section class="inf-puntajes" aria-label="Puntajes">${marcador('Por dentro', d.mefi)}${marcador('Entorno', d.mefe)}
        <p>La raya marca el promedio: 2,50.${pocos ? ' Con menos de 6 factores, tómalo solo como referencia.' : ''}</p></section>
      ${quehacer(s, d)}
    </div>
    ${claves(d)}
    <h2 class="inf-h">El detalle</h2>
    ${detalleNegocio(s)}${detalleAfuera(s, d)}${detalleAdentro(s, d)}${detalleOpciones(s, d)}${detallePlan(s)}
    <section class="inf-descarga" id="inf-descarga">
      <h2>Informe técnico completo</h2>
      <p>Con todas las matrices y cálculos, para el ramo, un asesor o tus socios.</p>
      <div class="acciones">
        <button type="button" class="btn" data-act="descargarInforme">Descargar (HTML)</button>
        ${enArtefacto() ? '' : '<button type="button" class="btn sec" data-act="imprimirInforme">Imprimir o guardar PDF</button>'}
        <button type="button" class="btn sec" data-act="copiarInforme">Copiar texto</button>
      </div>
      <div id="msg-export" role="status" class="fuente"></div>
      <details class="inf-tecnico"><summary>Verlo en pantalla</summary><div id="informe-doc">${informeHTML(s, d)}</div></details>
      <p class="inf-respaldo">¿Quieres seguir en otro equipo? <button type="button" class="guia-link" data-act="descargarRespaldo">Descarga un respaldo</button> y cárgalo desde el inicio.</p>
    </section>
    ${iaTarjeta()}
    <button type="button" class="guia-link" data-go="pasos">Ver los 14 pasos y sus tablas</button>
  </main>`;
}

export default { id: 'informe', intro: '', render: informeVistaHTML };
