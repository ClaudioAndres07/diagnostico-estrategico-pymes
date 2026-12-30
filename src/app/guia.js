// Modo guiado: una pregunta por pantalla, con avance visible. Usa el mismo estado que la vista experta.
import { esc, txt, area } from './dom.js';
import { anillo14 } from './charts.js';
import { lecturaMEFE, lecturaMEFI } from '../engine/matrices.js';
import { COMUNAS, RUBROS } from '../engine/estado.js';
import {
  NIVELES_IMP, OPCIONES_CAL, PREGUNTAS_TEXTO, TIPOS, MAX_POR_TIPO,
  alternarFactor, anterior, avance, buscar, ir as irPantalla, pantallaActual, pantallas,
  puedeAvanzar, quitarFactor, resultadoRapido, respondida, seleccion, siguiente,
} from '../engine/guiado.js';

let dep = { proyecto: () => null, commit: () => {}, tocar: () => {}, ir: () => {}, enGuia: () => false, nuevoGuiado: () => {} };
const mas = {}; // tipo -> ¿mostrar todas las ideas?

const PREGUNTA_SEL = {
  O: { q: '¿Qué ocurre en el entorno de su negocio que podría beneficiarlo?', a: 'Son las oportunidades. Ejemplo: más turistas que llegan a la ciudad.' },
  A: { q: '¿Qué ocurre en el entorno de su negocio que podría perjudicarlo?', a: 'Son las amenazas. Ejemplo: sube el precio de sus insumos.' },
  F: { q: '¿En qué destaca su negocio?', a: 'Son las fortalezas: lo que hace mejor que otros.' },
  D: { q: '¿Qué le cuesta o le falta a su negocio?', a: 'Son las debilidades: lo que limita su avance.' },
};
const VISIBLES = 8;

export function montarGuia(o) {
  dep = { ...dep, ...o };
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const el = e.target;
    if (!el || !el.closest || !el.closest('.guia-card')) return;
    if (el.id === 'guia-propio') {
      e.preventDefault();
      document.querySelector('[data-act="guiaPropio"]')?.click();
    } else if (el.tagName === 'INPUT' && el.dataset.b) {
      e.preventDefault();
      const b = document.getElementById('guia-sig');
      if (b && !b.disabled) b.click();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Dibujo                                                              */
/* ------------------------------------------------------------------ */

function botonesElegir(campo, valor, opciones) {
  return `<div class="guia-opciones" role="group">${opciones
    .map((o) => `<button type="button" class="guia-op" aria-pressed="${o === valor}" data-act="guiaElegir" data-campo="${campo}" data-valor="${esc(o)}">${esc(o)}</button>`)
    .join('')}</div>`;
}

function cuerpoTexto(s, p) {
  const q = PREGUNTAS_TEXTO[p.id];
  const v = q.ruta.split('.').reduce((o, k) => o?.[k], s) ?? '';
  const campo = q.una ? txt(q.ruta, v, { ph: q.ph, max: 80, aria: q.titulo }) : area(q.ruta, v, { rows: 4, ph: q.ph, max: 400, aria: q.titulo });
  return `<h1 class="guia-q">${esc(q.titulo)}</h1><p class="guia-ayuda">${esc(q.ayuda)}</p>${campo}`;
}

function cuerpoSel(s, p) {
  const t = p.factor;
  const { elegidos, ideas, lleno } = seleccion(s, t);
  const verTodas = !!mas[t];
  const mostradas = verTodas ? ideas : ideas.slice(0, VISIBLES);
  const chip = (texto, pressed, origen) =>
    `<button type="button" class="guia-chip ${t}" aria-pressed="${pressed}" data-act="guiaToggle" data-tipo="${t}" data-texto="${esc(texto)}" data-origen="${esc(origen || '')}" ${!pressed && lleno ? 'disabled' : ''}>${esc(texto)}</button>`;
  return `<h1 class="guia-q">${esc(PREGUNTA_SEL[t].q)}</h1>
    <p class="guia-ayuda">${esc(PREGUNTA_SEL[t].a)} Seleccione las que correspondan a su negocio.</p>
    <p class="guia-cuenta" role="status">Seleccionó ${elegidos.length} de ${MAX_POR_TIPO}${elegidos.length ? '' : '. Puede saltar esta pregunta si no corresponde ninguna.'}</p>
    <div class="guia-chips">${elegidos.map((e) => chip(e.texto, true, e.origen)).join('')}${mostradas.map((i) => chip(i.texto, false, i.origen)).join('')}</div>
    ${ideas.length > VISIBLES && !verTodas ? `<button type="button" class="btn sec mini" data-act="guiaMas" data-tipo="${t}">Ver más ideas (${ideas.length - VISIBLES})</button>` : ''}
    <div class="guia-propio"><label for="guia-propio">¿No está en la lista? Escríbala</label><div class="guia-propio-fila"><input id="guia-propio" type="text" maxlength="160" autocomplete="off" placeholder="Escriba aquí" ${lleno ? 'disabled' : ''}><button type="button" class="btn sec" data-act="guiaPropio" data-tipo="${t}" ${lleno ? 'disabled' : ''}>Agregar</button></div></div>`;
}

function cuerpoFactor(s, p) {
  const it = buscar(s, p.itemId);
  if (!it) return '<p>Este factor ya no existe.</p>';
  const t = p.factor;
  const delTipo = pantallas(s).filter((x) => x.tipo === 'factor' && x.factor === t);
  const pos = delTipo.findIndex((x) => x.id === p.id) + 1;
  const cal = OPCIONES_CAL[t];
  const otraImp = it.imp !== null && it.imp !== undefined && !NIVELES_IMP.some((n) => n.v === it.imp);
  return `<p class="guia-tipo"><span class="etq ${t}">${esc(TIPOS[t].nombre[0].toUpperCase() + TIPOS[t].nombre.slice(1))}</span> ${pos} de ${delTipo.length}</p>
    <h1 class="guia-q guia-factor">${esc(it.texto)}</h1>
    <fieldset class="guia-pregunta"><legend>¿Qué tan importante es para su negocio?</legend>
      <div class="guia-opciones">${NIVELES_IMP.map((n) => `<button type="button" class="guia-op" aria-pressed="${it.imp === n.v}" data-act="guiaImp" data-id="${it.id}" data-v="${n.v}"><b>${esc(n.t)}</b><small>${esc(n.d)}</small></button>`).join('')}</div>
      ${otraImp ? `<p class="fuente">Antes le asignó ${it.imp} de 10. Si elige un nivel, se reemplaza.</p>` : ''}
    </fieldset>
    <fieldset class="guia-pregunta"><legend>${esc(cal.pregunta)}</legend>
      <div class="guia-opciones">${cal.op.map(([v, tx]) => `<button type="button" class="guia-op" aria-pressed="${it.cal === v}" data-act="guiaCal" data-id="${it.id}" data-v="${v}">${esc(tx)}</button>`).join('')}</div>
    </fieldset>
    <button type="button" class="guia-link" data-act="guiaQuitar" data-id="${it.id}">Quitar este factor</button>`;
}

function medidorRes(titulo, sub, m, lectura) {
  const hay = m.filas.some((f) => !f.incompleta);
  return `<section class="guia-med"><h2>${esc(titulo)}</h2><p class="fuente">${esc(sub)}</p>${hay ? `${anillo14(m.total, titulo)}<p class="an-nota">La raya marca el promedio: 2,50</p>${lectura ? `<div class="r-lectura">${esc(lectura.texto)}</div>` : ''}` : '<p class="vacio-msg">Sin respuestas completas para calcular.</p>'}</section>`;
}

function cuerpoResultado(s) {
  const r = resultadoRapido(s);
  const aviso = [];
  if (r.totalFactores === 0) aviso.push('No seleccionó ningún factor, por lo que todavía no hay nada que calcular. Vuelva atrás y seleccione algunos.');
  else {
    if (r.sinResponder) aviso.push(`${r.sinResponder} factor(es) quedaron sin responder y no suman en el resultado.`);
    if (r.orientativo) aviso.push(`Es un resultado orientativo: se usaron ${r.totalFactores} factores y el ramo recomienda entre 10 y 20. Con más factores el resultado es más confiable.`);
  }
  return `<h1 class="guia-q">Su primer resultado</h1>
    <p class="guia-ayuda">Así se encuentra su negocio frente a su entorno y en su interior. Más de 2,5 es por sobre el promedio.</p>
    ${aviso.map((a) => `<div class="aviso">${esc(a)}</div>`).join('')}
    <div class="guia-res">${medidorRes('Su entorno', 'Oportunidades y amenazas', r.mefe, lecturaMEFE(r.mefe.total))}${medidorRes('Su empresa', 'Fortalezas y debilidades', r.mefi, lecturaMEFI(r.mefi.total))}</div>
    <div class="guia-siguiente-pasos"><h2>¿Y ahora?</h2>
      <button type="button" class="btn" data-act="guiaProfundizar">Seguir con el diagnóstico completo →</button>
      <button type="button" class="btn sec" data-act="guiaInforme">Ver el informe</button></div>`;
}

function etiquetaSiguiente(s, p) {
  if (p.tipo === 'resultado') return '';
  if (p.tipo === 'texto' && !PREGUNTAS_TEXTO[p.id].obligatoria && !respondida(s, p)) return 'Saltar por ahora →';
  if ((p.tipo === 'sel' || p.tipo === 'factor') && !respondida(s, p)) return 'Saltar por ahora →';
  return 'Continuar →';
}

export function guiaHTML(s) {
  const p = pantallaActual(s);
  const av = avance(s);
  const lista = pantallas(s);
  const primera = lista[0].id === p.id;
  const pct = av.enResultado ? 100 : Math.round(((av.n - 1) / av.total) * 100);
  let cuerpo;
  if (p.tipo === 'texto') cuerpo = cuerpoTexto(s, p);
  else if (p.tipo === 'rubro') cuerpo = `<h1 class="guia-q">¿A qué se dedica su negocio?</h1><p class="guia-ayuda">Seleccione la opción más cercana.</p>${botonesElegir('rubro', s.ficha.rubro, RUBROS)}`;
  else if (p.tipo === 'comuna') cuerpo = `<h1 class="guia-q">¿Dónde está?</h1><p class="guia-ayuda">Seleccione la comuna o localidad.</p>${botonesElegir('comuna', s.ficha.comuna, COMUNAS)}`;
  else if (p.tipo === 'sel') cuerpo = cuerpoSel(s, p);
  else if (p.tipo === 'factor') cuerpo = cuerpoFactor(s, p);
  else cuerpo = cuerpoResultado(s);
  const puede = puedeAvanzar(s, p);
  return `<header class="guia-top">${primera ? '<button type="button" class="volver" data-go="inicio"><span aria-hidden="true">←</span> Volver</button>' : '<button type="button" class="volver" data-act="guiaAtras"><span aria-hidden="true">←</span> Volver</button>'}<span class="guardado" id="guardado" role="status"></span><button type="button" class="btn sec mini" data-act="guiaExperto">Ver etapas</button></header>
    <div class="guia-prog"><div class="guia-prog-t"><span class="guia-seccion">${esc(p.bloque)}</span><span>${av.enResultado ? 'Listo' : `Pregunta ${av.n} de ${av.total} · quedan ≈ ${av.minutos} min`}</span></div>
      <div class="guia-barra" role="progressbar" aria-label="Avance del recorrido guiado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div>
    <main class="guia-main"><div class="guia-card" data-pantalla="${esc(p.id)}">${cuerpo}</div></main>
    <div class="guia-acciones">${p.tipo === 'resultado' ? '' : `<button type="button" class="btn" id="guia-sig" data-act="guiaSiguiente" ${puede ? '' : 'disabled'}>${esc(etiquetaSiguiente(s, p))}</button>`}</div>`;
}

/** Mientras la persona escribe: actualiza solo el botón, sin volver a dibujar la pantalla. */
export function guiaRefrescar() {
  const s = activo();
  const b = document.getElementById('guia-sig');
  if (!s || !b) return;
  const p = pantallaActual(s);
  b.disabled = !puedeAvanzar(s, p);
  b.textContent = etiquetaSiguiente(s, p);
}

export function guiaPostRender() {
  const campo = document.querySelector('.guia-card input[data-b], .guia-card textarea[data-b]');
  if (campo && !campo.value) campo.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

const activo = () => dep.proyecto();

function avanzar() {
  const s = activo();
  siguiente(s);
  dep.tocar();
  dep.ir('guia');
}

/** Avanza solo si la persona sigue en la misma pantalla (no pulsó nada entretanto). */
function avanzarLuego(id, ms) {
  setTimeout(() => dep.enGuia() && activo() && pantallaActual(activo()).id === id && avanzar(), ms);
}

function marcarYAvanzarSiCompleta(antes) {
  const s = activo();
  const p = pantallaActual(s);
  dep.commit(true);
  if (!antes && respondida(s, p)) avanzarLuego(p.id, 380);
}

export const accionesGuia = {
  guiaIniciar() {
    dep.nuevoGuiado();
  },
  guiaSiguiente() {
    const s = activo();
    if (!puedeAvanzar(s, pantallaActual(s))) return;
    avanzar();
  },
  guiaAtras() {
    anterior(activo());
    dep.tocar();
    dep.ir('guia');
  },
  guiaElegir(el) {
    const s = activo();
    const id = pantallaActual(s).id;
    s.ficha[el.dataset.campo] = el.dataset.valor;
    dep.commit(true);
    avanzarLuego(id, 300);
  },
  guiaToggle(el) {
    alternarFactor(activo(), el.dataset.tipo, el.dataset.texto, el.dataset.origen || null);
    dep.commit(true);
  },
  guiaMas(el) {
    mas[el.dataset.tipo] = true;
    dep.commit(true);
  },
  guiaPropio(el) {
    const inp = document.getElementById('guia-propio');
    const t = inp ? inp.value.trim() : '';
    if (!t) return inp?.focus();
    alternarFactor(activo(), el.dataset.tipo, t, null);
    dep.commit(true);
    document.getElementById('guia-propio')?.focus({ preventScroll: true });
  },
  guiaImp(el) {
    const s = activo();
    const it = buscar(s, el.dataset.id);
    if (!it) return;
    const p = pantallaActual(s);
    const antes = respondida(s, p);
    it.imp = Number(el.dataset.v);
    marcarYAvanzarSiCompleta(antes);
  },
  guiaCal(el) {
    const s = activo();
    const it = buscar(s, el.dataset.id);
    if (!it) return;
    const p = pantallaActual(s);
    const antes = respondida(s, p);
    it.cal = Number(el.dataset.v);
    marcarYAvanzarSiCompleta(antes);
  },
  guiaQuitar(el) {
    const s = activo();
    quitarFactor(s, el.dataset.id);
    // La pantalla ya no existe: se vuelve a la pregunta de elegir factores de ese tipo.
    const p = pantallaActual(s);
    if (p.tipo === 'factor' && !buscar(s, p.itemId)) irPantalla(s, `sel:${p.factor}`);
    dep.tocar();
    dep.ir('guia');
  },
  guiaExperto() {
    const s = activo();
    s.ui = { ...s.ui, modo: 'experto' };
    dep.tocar();
    dep.ir('panel');
  },
  guiaProfundizar() {
    accionesGuia.guiaExperto();
  },
  guiaInforme() {
    const s = activo();
    s.ui = { ...s.ui, modo: 'experto' };
    dep.tocar();
    dep.ir('informe');
  },
  guiaReanudar() {
    const s = activo();
    s.ui = { ...s.ui, modo: 'guiado' };
    dep.tocar();
    dep.ir('guia');
  },
};

/** Tarjeta del panel para volver al recorrido guiado. */
export function guiaTarjetaPanel(s) {
  if (s.ejemplo) return ''; // la demo ya viene completa
  const av = avance(s);
  const terminado = s.ui?.fin;
  return `<div class="cta-continuar guia-cta"><div class="tx"><small>Modo guiado</small><b>${terminado ? 'Revise su primer resultado' : 'Responda de a una pregunta'}</b><small>${terminado ? 'Un resumen en una pantalla, con sus respuestas.' : `Va en la pregunta ${av.n} de ${av.total}, quedan unos ${av.minutos} min.`}</small></div><button type="button" class="btn" data-act="guiaReanudar">${terminado ? 'Ver resultado →' : 'Continuar →'}</button></div>`;
}
