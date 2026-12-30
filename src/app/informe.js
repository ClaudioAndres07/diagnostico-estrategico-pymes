// Informe completo del diagnóstico: HTML que sirve tanto para la pantalla como para exportar.
import { CON_CAME, CON_PLAN } from '../engine/progreso.js';
import { sinResponder } from '../engine/pendientes.js';
import { AVISO_PROPUESTA } from './datos.js';
import { esc, chip } from './dom.js';
import { perfilChart, barras, medidor14, medidor10 } from './charts.js';
import { diagnostico, resumenEjecutivo, pendientes } from '../engine/diagnostico.js';
import { ACTIVIDADES, CALIFICACIONES, ESCALA_PERFIL, RATING_MPC, TIPOS_RECURSO, ATRACCION, lecturaMEFE, lecturaMEFI } from '../engine/matrices.js';
import { AREAS_INTERNAS, DIMENSIONES } from '../engine/estado.js';
import { CUADRANTES, GRUPOS_CAME, NIVELES_ESTRATEGIA, etiquetaFactor, NOMBRES_FUERZAS } from '../engine/derivar.js';
import { PASOS } from '../engine/progreso.js';
import { objetivoTexto } from '../engine/plan.js';
import { fmt, porcentaje, texto } from '../engine/util.js';

const ul = (arr) => (arr.length ? `<ul>${arr.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
const par = (t) => (texto(t) ? `<p>${esc(t)}</p>` : '');
const tabla = (cab, filas, cls = '') => `<div class="r-wrap"><table class="${cls}"><thead><tr>${cab.map((c) => `<th class="${c.cls || ''}">${esc(c.t ?? c)}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;
const td = (v, cls = '') => `<td class="${cls}">${v}</td>`;

function hoy() {
  return new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function informeHTML(s, d = diagnostico(s)) {
  const f = s.ficha;
  const out = [];
  out.push(`<h1>Diagnóstico estratégico: ${esc(f.negocio || 'Negocio sin nombre')}</h1>
  <p class="r-meta">${[f.rubro, f.comuna && `Comuna de ${f.comuna}`, f.emprendedor && f.emprendedor, hoy()].filter(Boolean).map(esc).join(' · ')}</p>`);
  if (s.ejemplo) out.push('<div class="r-aviso">Este informe usa un caso ficticio de demostración.</div>');
  out.push(`<div class="r-aviso">${AVISO_PROPUESTA}</div>`);

  // Resumen
  const res = resumenEjecutivo(s, d);
  out.push('<h2>Resumen ejecutivo</h2>');
  out.push(res.length ? `<ul class="r-resumen">${res.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p>Completa más pasos del diagnóstico para ver el resumen.</p>');
  const pend = pendientes(d);
  if (pend.length) {
    const nombre = (id) => PASOS.find((p) => p.id === id)?.corto || id;
    out.push(`<div class="r-aviso"><b>Este informe está incompleto.</b> Faltan por completar: ${pend.map((p) => `${esc(nombre(p.id))} (${esc(p.detalle.toLowerCase())})`).join('; ')}.</div>`);
  }

  // 1 Negocio
  out.push('<h2>1. El negocio</h2>');
  out.push(par(f.descripcion));
  const datos = [['Rubro', f.rubro], ['Comuna', f.comuna], ['Año de inicio', f.inicio], ['Personas que trabajan', f.trabajadores], ['Ventas aproximadas', f.ventas], ['Objetivo del diagnóstico', f.objetivoDiagnostico]].filter(([, v]) => texto(String(v ?? '')));
  if (datos.length) out.push(tabla(['Dato', 'Detalle'], datos.map(([k, v]) => `<tr>${td(esc(k))}${td(esc(v))}</tr>`)));
  if ([f.abell.que, f.abell.quien, f.abell.como].some(texto)) {
    out.push('<h3>Campo de actividad (modelo de Abell)</h3>');
    out.push(tabla(['Dimensión', 'Respuesta'], [['Funciones: qué necesidad cubre', f.abell.que], ['Clientes: a quién sirve', f.abell.quien], ['Tecnología: cómo lo hace', f.abell.como]].map(([k, v]) => `<tr>${td(esc(k))}${td(esc(v) || '–')}</tr>`)));
  }
  if ([f.mision, f.vision, f.valores].some(texto)) {
    out.push('<h3>Misión, visión y valores</h3>');
    out.push(ul([f.mision && `<b>Misión:</b> ${esc(f.mision)}`, f.vision && `<b>Visión:</b> ${esc(f.vision)}`, f.valores && `<b>Valores:</b> ${esc(f.valores)}`].filter(Boolean)));
  }

  // 2 Externa
  out.push('<h2>2. Auditoría externa</h2>');
  out.push('<h3>2.1 Entorno general (PESTEL)</h3>');
  if (d.pestel.items.length) {
    out.push(perfilChart(DIMENSIONES.map((x) => ({ nombre: x.nombre, items: d.pestel.items.filter((i) => i.dim === x.clave) })), 'Amenaza', 'Oportunidad'));
    out.push(`<p>De ${d.pestel.resumen.total} factores, ${d.pestel.resumen.positivo} son oportunidades, ${d.pestel.resumen.negativo} son amenazas y ${d.pestel.resumen.equilibrado} están equilibrados.</p>`);
  } else out.push('<p>Sin datos.</p>');
  out.push('<h3>2.2 Industria: cinco fuerzas de Porter</h3>');
  if (d.porter.completa) {
    out.push(medidor10(d.porter.atractividad));
    out.push(tabla(['Fuerza', { t: 'Peso', cls: 'n' }, { t: 'Riesgo', cls: 'n' }, { t: 'Peso × riesgo', cls: 'n' }, 'Comentario'], d.porter.filas.map((x) => `<tr>${td(esc(NOMBRES_FUERZAS[x.clave]))}${td(porcentaje(x.peso), 'n')}${td(x.riesgo, 'n')}${td(fmt(x.total), 'n')}${td(esc(x.nota))}</tr>`).concat(`<tr class="tot">${td('Riesgo esperado')}${td('100%', 'n')}${td('')}${td(fmt(d.porter.riesgoEsperado), 'n')}${td('')}</tr>`)));
    out.push(`<p class="r-lectura">Atractividad = 10 − ${fmt(d.porter.riesgoEsperado)} = <b>${fmt(d.porter.atractividad)}</b>: atractividad <b>${d.porter.nivel.toLowerCase()}</b>.</p>`);
  } else out.push('<p>Sin evaluar por completo.</p>');
  out.push('<h3>2.3 Perfil competitivo (MPC)</h3>');
  if (d.mpc.completa) {
    out.push(tabla(['Factor', { t: 'Peso', cls: 'n' }, ...d.empresas.flatMap((e) => [{ t: e.nombre, cls: 'c' }, { t: 'Puntos', cls: 'n' }])], d.mpc.filas.map((x) => `<tr>${td(esc(x.texto))}${td(fmt(x.peso), 'n')}${d.empresas.map((e) => td(x.ratings[e.id], 'c') + td(fmt(x.puntos[e.id]), 'n')).join('')}</tr>`).concat(`<tr class="tot">${td('Total')}${td('1,00', 'n')}${d.empresas.map((e) => td('') + td(fmt(d.mpc.totales[e.id]), 'n')).join('')}</tr>`)));
    out.push(barras(d.mpc.ranking.map((r) => ({ nombre: r.nombre, valor: r.total, yo: r.id === 'yo' })), 4));
    out.push(`<p class="fuente" style="font-size:12px">Calificaciones: ${RATING_MPC.map((r) => `${r.v} = ${r.t.toLowerCase()}`).join('; ')}.</p>`);
  } else out.push('<p>Sin datos suficientes.</p>');
  out.push('<h3>2.4 Matriz de factores externos (MEFE)</h3>');
  out.push(htmlMatriz(d.mefe, ['O', 'A'], { O: 'Oportunidad', A: 'Amenaza' }, lecturaMEFE));

  // 3 Interna
  out.push('<h2>3. Auditoría interna</h2><h3>3.1 Perfil de las áreas del negocio</h3>');
  if (d.perfil.items.length) {
    out.push(perfilChart(AREAS_INTERNAS.map((a) => ({ nombre: a.nombre, items: d.perfil.items.filter((i) => i.area === a.clave) })), 'Debilidad', 'Fortaleza'));
    out.push(`<p>De ${d.perfil.resumen.total} variables, ${d.perfil.resumen.positivo} son fortalezas, ${d.perfil.resumen.negativo} son debilidades y ${d.perfil.resumen.equilibrado} están equilibradas.</p>`);
  } else out.push('<p>Sin datos.</p>');
  out.push('<h3>3.2 Cadena de valor</h3>');
  if (d.cadena.evaluadas) {
    out.push(tabla(['Actividad', 'Qué hace el negocio', 'Frente a la competencia'], d.cadena.filas.map((x) => `<tr>${td(`${esc(x.nombre)} <span class="fuente">(${x.grupo === 'primaria' ? 'primaria' : 'apoyo'})</span>`)}${td(esc(x.desc) || '–')}${td(x.efecto === 'ventaja' ? chip('good', 'Ventaja competitiva') : x.efecto === 'desventaja' ? chip('bad', 'Desventaja competitiva') : x.efecto ? chip('mid', 'Igualdad competitiva') : '–')}</tr>`)));
    out.push(ul([s.cadena.horizontales && `<b>Eslabones horizontales:</b> ${esc(s.cadena.horizontales)}`, s.cadena.verticales && `<b>Eslabones verticales:</b> ${esc(s.cadena.verticales)}`].filter(Boolean)));
  } else out.push('<p>Sin evaluar.</p>');
  out.push('<h3>3.3 Recursos y capacidades (VRIO)</h3>');
  if (d.vrio.length) {
    const sn = (v) => (v === null ? '–' : v === true ? 'Sí' : v === false ? 'No' : '?');
    out.push(tabla(['Recurso o capacidad', 'Tipo', { t: 'V', cls: 'c' }, { t: 'R', cls: 'c' }, { t: 'I', cls: 'c' }, { t: 'O', cls: 'c' }, 'Resultado'], d.vrio.map(({ item, r }) => `<tr>${td(esc(item.texto))}${td(esc(TIPOS_RECURSO.find((t) => t.v === item.tipo)?.t.split(' (')[0] || '–'))}${['v', 'r', 'i', 'o'].map((k) => td(sn(r.celdas[k]), 'c')).join('')}${td(r.resultado ? chip(r.tipo === 'F' ? 'good' : r.tipo === 'D' ? 'bad' : 'mid', r.resultado) : '–')}</tr>`)));
  } else out.push('<p>Sin datos.</p>');
  out.push('<h3>3.4 Matriz de factores internos (MEFI)</h3>');
  out.push(htmlMatriz(d.mefi, ['F', 'D'], { F: 'Fortaleza', D: 'Debilidad' }, lecturaMEFI));

  // 4 Estrategias
  out.push('<h2>4. Formulación de estrategias</h2><h3>4.1 DAFO</h3>');
  const li = (arr) => (arr.length ? `<ul>${arr.map((x) => `<li>${esc(x.texto)}</li>`).join('')}</ul>` : '<p class="fuente">Sin factores</p>');
  out.push(`<div class="cuadros"><div class="q F"><h4>Fortalezas</h4>${li(d.factores.F)}</div><div class="q D"><h4>Debilidades</h4>${li(d.factores.D)}</div><div class="q O"><h4>Oportunidades</h4>${li(d.factores.O)}</div><div class="q A"><h4>Amenazas</h4>${li(d.factores.A)}</div></div>`);
  out.push('<h3>4.2 DAFO cruzado</h3>');
  const cz = s.dafo.cruzado.filter((x) => texto(x.texto));
  out.push(cz.length ? CUADRANTES.map((q) => { const e = cz.filter((x) => x.cuad === q.clave); return e.length ? `<p><b>${esc(q.nombre)}</b> (${esc(q.sub)})</p>${ul(e.map((x) => esc(x.texto)))}` : ''; }).join('') : '<p>Sin estrategias cruzadas.</p>');
  if (CON_CAME) out.push('<h3>4.3 Matriz CAME</h3>');
  const camePorGrupo = GRUPOS_CAME.map((g) => ({ g, items: d.factores[g.clave].filter((x) => texto(s.came[x.id])) })).filter((x) => x.items.length);
  if (CON_CAME) out.push(camePorGrupo.length ? camePorGrupo.map(({ g, items }) => `<p><b>${g.letra} · ${esc(g.nombre)}</b></p>${ul(items.map((x) => `${esc(x.texto)}: ${esc(s.came[x.id])}`))}`).join('') : '<p>Sin acciones.</p>');
  out.push(`<h3>${CON_CAME ? '4.4' : '4.3'} Alternativas y MPEC</h3>`);
  if (s.estrategias.length) out.push(tabla(['Alternativa', 'Nivel'], s.estrategias.map((e) => `<tr>${td(esc(e.nombre))}${td(esc(NIVELES_ESTRATEGIA.find((n) => n.v === e.nivel)?.t.split(' (')[0] || '–'))}</tr>`)));
  if (d.mpec.factoresAplicados) {
    const es = d.mpec.ranking.map((r) => ({ id: r.id, nombre: r.nombre }));
    out.push(tabla(['Factor', { t: 'Peso', cls: 'n' }, ...es.flatMap((e, i) => [{ t: `Alt. ${i + 1} PA`, cls: 'c' }, { t: 'PTA', cls: 'n' }])], d.mpec.filas.filter((x) => x.aplica).map((x) => `<tr>${td(esc(x.texto))}${td(fmt(x.peso), 'n')}${es.map((e) => td(x.puntajes[e.id] ?? '–', 'c') + td(x.pta[e.id] === null ? '–' : fmt(x.pta[e.id]), 'n')).join('')}</tr>`).concat(`<tr class="tot">${td('Suma del puntaje total')}${td('')}${es.map((e) => td('') + td(fmt(d.mpec.spta[e.id]), 'n')).join('')}</tr>`)));
    out.push(`<p class="fuente" style="font-size:12px">Columnas en orden de ranking: ${es.map((e, i) => `Alt. ${i + 1} = ${esc(e.nombre)}`).join('; ')}. PA: ${ATRACCION.map((a) => `${a.v} = ${a.t.toLowerCase()}`).join('; ')}.</p>`);
    out.push(barras(d.mpec.ranking.map((r) => ({ nombre: r.nombre, valor: r.spta })), Math.max(4, ...d.mpec.ranking.map((r) => r.spta))));
  } else out.push('<p>La MPEC aún no tiene puntajes.</p>');
  if (d.elegidas.length) out.push(`<p class="r-lectura"><b>Estrategia elegida:</b> ${d.elegidas.map((e) => esc(e.nombre)).join('; ')}.</p>`);

  // 5 Plan (fuera del recorrido por ahora)
  if (CON_PLAN) {
    out.push('<h2>5. Plan de acción</h2>');
    const planes = s.plan.items.filter((p) => texto(objetivoTexto(p)) || p.acciones.some((a) => texto(a.texto)));
    out.push(planes.length ? planes.map((p) => {
      const est = s.estrategias.find((e) => e.id === p.estId);
      return `<h3>${esc(est?.nombre || 'Plan')}</h3>${texto(objetivoTexto(p)) ? `<p><b>Objetivo:</b> ${esc(objetivoTexto(p))}.</p>` : ''}${ul([p.meta && `<b>Meta:</b> ${esc(p.meta)}`, p.indicador && `<b>Indicador:</b> ${esc(p.indicador)}`, p.responsable && `<b>Responsable:</b> ${esc(p.responsable)}`, p.plazo && `<b>Plazo:</b> ${esc(p.plazo)}`].filter(Boolean))}${tabla(['Acción', 'Responsable', 'Fecha límite', 'Recursos'], p.acciones.filter((a) => texto(a.texto)).map((a) => `<tr>${td(esc(a.texto))}${td(esc(a.responsable) || '–')}${td(esc(a.fecha) || '–')}${td(esc(a.recursos) || '–')}</tr>`))}`;
    }).join('') : '<p>Sin plan de acción todavía.</p>');
    const impl = s.plan.implementacion;
    if (Object.values(impl).some(texto)) out.push(`<h3>Condiciones para implementar</h3>${ul([impl.organizativo && `<b>Organización:</b> ${esc(impl.organizativo)}`, impl.humano && `<b>Personas:</b> ${esc(impl.humano)}`, impl.cultura && `<b>Cultura:</b> ${esc(impl.cultura)}`, impl.control && `<b>Control:</b> ${esc(impl.control)}`].filter(Boolean))}`);
  }

  const sin = sinResponder(s);
  if (sin.length) out.push(`<h2>Lo que quedó sin responder</h2>${ul(sin.map((x) => `${esc(x.tema)}: ${esc(x.texto)}${x.noSe ? ' <b>(No sé)</b>' : ''}`))}<p class="fuente">No suma en los cálculos.</p>`);

  out.push(`<h2>Notas del método</h2><p class="fuente">Todos los cálculos se hacen con las fórmulas del modelo de Fred David vistas en el ramo de Estrategia Empresarial: ponderado = peso × calificación; MEFE y MEFI van de 1 a 4 con promedio 2,50; la atractividad de la industria es 10 − riesgo esperado; en la MPEC, PTA = peso × puntaje de atracción. Cuando la comparación se responde con preguntas, la idea marcada en un factor recibe 4 puntos de atracción y las demás 2 (adaptación propia de esta herramienta), y se pregunta por los dos factores de mayor peso de cada tipo. La herramienta propone estrategias; no asegura sus resultados. Las valoraciones son juicios de quien hizo el diagnóstico: el resultado es tan bueno como la información que se ingresó.</p>`);
  return `<div class="r-doc">${out.join('\n')}</div>`;
}

function htmlMatriz(m, tipos, nombres, lectura) {
  if (!m.filas.length) return '<p>Sin factores.</p>';
  const filas = m.filas.map((x) => `<tr>${td(esc(nombres[x.tipo]))}${td(esc(x.texto))}${td(fmt(x.peso), 'n')}${td(x.cal ?? '–', 'c')}${td(x.ponderado === null ? '–' : fmt(x.ponderado), 'n')}</tr>`);
  filas.push(`<tr class="tot">${td('')}${td('Total')}${td(fmt(m.sumaPesos), 'n')}${td('')}${td(fmt(m.total), 'n')}</tr>`);
  const l = lectura(m.total);
  return `${tabla(['Tipo', 'Factor', { t: 'Peso', cls: 'n' }, { t: 'Calificación', cls: 'c' }, { t: 'Ponderado', cls: 'n' }], filas)}${medidor14(m.total, 'Total')}<p>Subtotal ${nombres[tipos[0]].toLowerCase()}s: ${fmt(m.subtotales[tipos[0]])} · Subtotal ${nombres[tipos[1]].toLowerCase()}s: ${fmt(m.subtotales[tipos[1]])}</p>${l ? `<p class="r-lectura">${esc(l.texto)}</p>` : ''}`;
}

/** Documento HTML autónomo para descargar. */
export function documentoExportable(s, cssTokens, cssReporte) {
  const html = informeHTML(s);
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diagnóstico estratégico: ${esc(s.ficha.negocio || 'negocio')}</title>
<style>${cssTokens}
body{margin:0;background:var(--surface);color:var(--ink);font-family:var(--font-body)}
.doc-wrap{max-width:900px;margin:0 auto;padding:28px 20px 60px}</style>
<style>${cssReporte}</style></head><body><div class="doc-wrap">${html}</div></body></html>`;
}
