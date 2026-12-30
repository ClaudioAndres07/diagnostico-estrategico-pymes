import { esc } from './dom.js';
import { cargar, datos, guardar, almacenOk, toJSONProyecto, desdeJSON } from './store.js';
import { nuevoProyecto, leer, escribir, quitarDeLista, empresasMPC } from '../engine/estado.js';
import { uid, texto } from '../engine/util.js';
import { PASOS, progreso, estrategiasMPEC, enRecorrido } from '../engine/progreso.js';
import { requisitos, resumenRequisitos } from '../engine/requisitos.js';
import { candidatosMEFE, candidatosMEFI, siguienteCombinacion, factoresDAFO, etiquetaFactor, borradorEstrategia } from '../engine/derivar.js';
import { nuevoItemPlan, nuevaAccion } from '../engine/plan.js';
import { diagnostico } from '../engine/diagnostico.js';
import { proyectoEjemploCompleto } from '../data/ejemplo.js';
import { documentoExportable, informeHTML } from './informe.js';
import { iniciarIA, accionesIA, iaPostRender, iaAntesDeRender } from './ia-ui.js';
import { montarGuia, accionesGuia, guiaHTML, guiaPostRender, guiaRefrescar, guiaTarjetaPanel } from './guia.js';
import { iniciarGuia } from '../engine/guiado.js';
import { montarEtapa, accionesEtapa, etapaHTML, etapaRefrescar, tituloEtapa } from './etapa.js';
import { panelHTMLEtapas } from './panel.js';
import { iniciarTema, accionesTema } from './tema.js';
import { avisoAceptado, aceptarAviso, avisoHTML, borrarAlmacen, confirmarBorrado, datosHTML } from './datos.js';
import { encuestaHTML, textoEnvio } from './encuesta.js';
import { irA } from '../engine/etapas.js';
import { portadaHTML, portadaPostRender, accionesPortada } from './portada.js';
import tokensCss from '../styles/tokens.css';
import reporteCss from '../styles/report.css';

import ficha from './steps/ficha.js';
import pestel from './steps/pestel.js';
import porter from './steps/porter.js';
import mpc from './steps/mpc.js';
import { mefe, mefi } from './steps/matriz.js';
import perfil from './steps/perfil.js';
import cadena from './steps/cadena.js';
import recursos from './steps/recursos.js';
import dafo from './steps/dafo.js';
import came from './steps/came.js';
import mpec from './steps/mpec.js';
import plan from './steps/plan.js';
import informe from './steps/informe.js';

const MODULOS = Object.fromEntries([ficha, pestel, porter, mpc, mefe, perfil, cadena, recursos, mefi, dafo, came, mpec, plan, informe].map((m) => [m.id, m]));

const $app = document.getElementById('app');
let vista = 'inicio';
const ctx = { puedeIA: false };
let sampleFn = null;
iniciarIA({ proyecto: () => activo(), sample: () => sampleFn, commit: (r) => commit(r) });
montarGuia({
  proyecto: () => activo(),
  commit: (r) => commit(r),
  tocar: () => tocar(),
  ir: (id) => ir(id),
  enGuia: () => vista === 'guia',
  nuevoGuiado: () => {
    const p = nuevoProyecto();
    iniciarGuia(p);
    store().proyectos[p.id] = p;
    store().activo = p.id;
    tocar();
    ir('guia');
  },
});
iniciarTema();
montarEtapa({
  proyecto: () => activo(),
  commit: (r) => commit(r),
  tocar: () => tocar(),
  ir: (id) => ir(id),
  enEtapa: () => vista === 'etapa',
  volver: (fn) => volver(fn),
});
// Sin servidor no hay a quién avisar: se anota en el propio diagnóstico cuánto toma cada etapa.
let reloj = null;
const enc = { paso: 'preguntas', acepta: false, de: null };
const equipo = () => (window.matchMedia?.('(pointer: coarse)').matches ? 'celular o tableta' : 'computador');
let downloadsFn = null;
let timerGuardar = null;
let timerSide = null;

/* ------------------------------------------------------------------ */
/* Estado activo                                                       */
/* ------------------------------------------------------------------ */

const store = () => datos();
const activo = () => store().proyectos[store().activo] || null;

function tocar() {
  const p = activo();
  if (p) p.actualizado = new Date().toISOString();
  const g = document.getElementById('guardado');
  if (g) g.textContent = 'Guardando…';
  clearTimeout(timerGuardar);
  timerGuardar = setTimeout(() => {
    const ok = guardar();
    const g2 = document.getElementById('guardado');
    if (g2) g2.textContent = ok ? 'Guardado en este navegador' : 'No se pudo guardar. Descargue un respaldo.';
  }, 350);
}

/* ------------------------------------------------------------------ */
/* Dibujo                                                              */
/* ------------------------------------------------------------------ */

function estadoPunto(e) {
  return `<span class="punto ${e}" aria-hidden="true"></span>`;
}

const FASES = [...new Set(PASOS.map((p) => p.fase))];

function pctGlobal(pr) {
  return Math.round((PASOS.filter((p) => pr[p.id].estado === 'completo').length / PASOS.length) * 100);
}

function lateral(s) {
  const pr = progreso(s);
  let fase = '';
  const items = PASOS.map((p) => {
    const cab = p.fase !== fase ? `<h2>${esc(p.fase)}</h2>` : '';
    fase = p.fase;
    const e = pr[p.id].estado;
    return `${cab}<button type="button" class="paso" data-go="${p.id}" ${vista === p.id ? 'aria-current="step"' : ''}>${estadoPunto(e)}<span>${esc(p.corto)}<small>${esc(pr[p.id].detalle)}</small></span></button>`;
  }).join('');
  return `<nav aria-label="Pasos del diagnóstico"><button type="button" class="paso panel-link" data-go="panel" ${vista === 'panel' ? 'aria-current="step"' : ''}><span>Su diagnóstico</span><span class="pct">${pctGlobal(pr)}%</span></button>${items}</nav>`;
}

function cabecera(s) {
  return `<header class="top">
    ${s ? '<button type="button" class="btn sec mini menu-btn" data-act="menu" aria-label="Abrir lista de pasos">☰ Pasos</button>' : ''}
    <button type="button" class="marca" data-go="inicio">Diagnóstico estratégico</button>
    <span class="proyecto">${s ? esc(s.ficha.negocio || 'Negocio sin nombre') : ''}</span>
    <span class="guardado" id="guardado" role="status">${almacenOk() ? '' : 'Sin guardado automático'}</span>
  </header>${s ? `<div class="avance-global" id="avance-global" role="progressbar" aria-label="Avance del diagnóstico" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctGlobal(progreso(s))}"><i style="width:${pctGlobal(progreso(s))}%"></i></div>` : ''}`;
}

function fasesBarra(pr) {
  const actual = PASOS.find((p) => p.id === vista)?.fase;
  return `<div class="fases-barra" aria-label="Fases del diagnóstico">${FASES.map((f) => {
    const ps = PASOS.filter((p) => p.fase === f);
    const hechos = ps.filter((p) => pr[p.id].estado === 'completo').length;
    return `<div class="${f === actual ? 'act' : ''}"><i><b style="width:${(hechos / ps.length) * 100}%"></b></i><span>${esc(f)}</span></div>`;
  }).join('')}</div>`;
}

function reqsHTML(s) {
  const lista = requisitos(s)[vista] || [];
  const r = resumenRequisitos(lista);
  return `<div class="reqs ${r.completo ? 'completo' : ''}" id="reqs"><div class="rq-t">${r.completo ? 'Paso completo' : 'Para completar este paso'} <small>${r.ok} de ${r.total}</small></div><ul>${lista.map((x) => `<li class="${x.ok ? 'ok' : ''}">${esc(x.texto)}</li>`).join('')}</ul></div>`;
}

function barraEstado(s) {
  const r = resumenRequisitos(requisitos(s)[vista] || []);
  return r.completo ? '<b>Paso completo.</b> Puede continuar.' : `Faltan <b>${r.total - r.ok}</b> requisito(s) en este paso. Puede avanzar y volver cuando quiera.`;
}

function barraAccion(s, id) {
  const i = PASOS.findIndex((p) => p.id === id);
  const ant = PASOS[i - 1] || { id: 'panel', corto: 'Etapas' };
  const sig = PASOS[i + 1];
  const completo = resumenRequisitos(requisitos(s)[id] || []).completo;
  return `<div class="barra-accion"><button type="button" class="btn sec" data-go="${ant.id}">← ${esc(ant.corto)}</button><div class="estado" id="barra-estado">${barraEstado(s)}</div>${sig ? `<button type="button" class="btn ${completo ? '' : 'sec'}" id="btn-sig" data-go="${sig.id}">${esc(sig.corto)} →</button>` : '<button type="button" class="btn" data-go="panel">Volver a las etapas</button>'}</div>`;
}

function pasoHTML(s) {
  const p = PASOS.find((x) => x.id === vista);
  const m = MODULOS[vista];
  const pr = progreso(s);
  return `<p class="fase">${esc(p.fase)} · paso ${PASOS.indexOf(p) + 1} de ${PASOS.length}</p><h1 class="pagina-titulo">${esc(p.titulo)}</h1>${fasesBarra(pr)}<div class="meta-paso"><span>Tiempo estimado: unos ${p.min} min</span><span>Se guarda solo mientras escribe</span></div><p class="intro">${esc(m.intro)}</p>${reqsHTML(s)}${m.render(s, ctx)}${barraAccion(s, vista)}`;
}

function panelHTML(s) {
  const pr = progreso(s);
  const sig = PASOS.find((p) => pr[p.id].estado !== 'completo' && p.id !== 'informe');
  const faltan = PASOS.filter((p) => pr[p.id].estado !== 'completo' && p.id !== 'informe');
  const mins = faltan.reduce((a, p) => a + p.min, 0);
  const cta = sig
    ? `<div class="cta-continuar"><div class="tx"><small>${faltan.length === PASOS.length - 1 ? 'Comience aquí' : 'Continúe donde quedó'}</small><b>${esc(sig.titulo)}</b><small>Quedan ${faltan.length} paso(s), unos ${mins} min en total</small></div><button type="button" class="btn" data-go="${sig.id}">Continuar →</button></div>`
    : '<div class="cta-continuar"><div class="tx"><small>Completó todos los pasos</small><b>Su informe está listo</b></div><button type="button" class="btn" data-go="informe">Ver el informe →</button></div>';
  const fases = FASES.map((f) => {
    const ps = PASOS.filter((p) => p.fase === f);
    const hechos = ps.filter((p) => pr[p.id].estado === 'completo').length;
    return `<section class="fase-card"><header><h3>${esc(f)}</h3><span>${hechos} de ${ps.length}</span></header>${ps
      .map((p) => `<button type="button" class="tarea" data-go="${p.id}">${estadoPunto(pr[p.id].estado)}<span class="nom">${esc(p.titulo)}<small>${esc(pr[p.id].detalle)}</small></span><span class="min">≈ ${p.min} min</span><span class="flecha" aria-hidden="true">→</span></button>`)
      .join('')}</section>`;
  }).join('');
  return `<p class="fase">Panel</p><h1 class="pagina-titulo">${esc(s.ficha.negocio || 'Su diagnóstico')}</h1><p class="intro">Aquí ve todo el recorrido. Puede hacer los pasos en el orden que quiera, aunque el orden sugerido es el que va de arriba hacia abajo.</p>${guiaTarjetaPanel(s)}${cta}${fases}`;
}

function guardarFoco() {
  const a = document.activeElement;
  if (!a || !a.dataset || !a.dataset.fid) return null;
  return { fid: a.dataset.fid, ini: a.selectionStart, fin: a.selectionEnd };
}

function restaurarFoco(f) {
  if (!f) return;
  const el = $app.querySelector(`[data-fid="${CSS.escape(f.fid)}"]`);
  if (!el) return;
  el.focus({ preventScroll: true });
  try {
    if (f.ini !== null && f.ini !== undefined && el.setSelectionRange) el.setSelectionRange(f.ini, f.fin);
  } catch {
    /* algunos tipos de input no admiten selección */
  }
}

function medir(s) {
  if (reloj) {
    const p = store().proyectos[reloj.id];
    // Se descarta el tiempo sobre 3 minutos en una pantalla: la persona probablemente se fue.
    if (p) p.uso = { ...p.uso, ms: { ...p.uso?.ms, [reloj.etapa]: (p.uso?.ms?.[reloj.etapa] || 0) + Math.min(Date.now() - reloj.t, 180000) } };
  }
  reloj = vista === 'etapa' && s ? { id: s.id, etapa: s.ui.etapa, t: Date.now() } : null;
}

/** Si un diagnóstico dañado impide dibujar una pantalla, se vuelve al inicio en vez de dejarla en blanco. */
function render(opciones) {
  try {
    dibujar(opciones);
  } catch (err) {
    console.error(err);
    vista = 'inicio';
    store().activo = null;
    reloj = null;
    dibujar(opciones);
    const msg = document.getElementById('msg-inicio');
    if (msg) msg.textContent = 'No se pudo abrir ese diagnóstico porque sus datos están dañados. Puede eliminarlo de la lista o cargar otra copia.';
  }
}

function dibujar({ resetScroll = false } = {}) {
  iaAntesDeRender();
  const foco = guardarFoco();
  const y = window.scrollY;
  const s = activo();
  if (vista !== 'inicio' && vista !== 'datos' && !s) vista = 'inicio';
  if (vista === 'guia' && s.ui.modo !== 'guiado') vista = 'panel';
  // Un paso apagado (plan, CAME) no se abre ni escribiendo su dirección.
  if (Object.hasOwn(MODULOS, vista) && !enRecorrido(vista)) vista = 'panel';
  medir(s);
  // Antes de trabajar con un diagnóstico propio hay que aceptar el aviso.
  if (s && !s.ejemplo && vista !== 'inicio' && vista !== 'datos' && !avisoAceptado()) {
    $app.innerHTML = avisoHTML();
    document.title = 'Antes de empezar';
    window.scrollTo(0, 0);
    return;
  }
  if (vista === 'datos') {
    $app.innerHTML = datosHTML(Object.values(store().proyectos));
    document.title = 'Sus datos';
  } else if (vista === 'encuesta') {
    if (enc.de !== s.id) Object.assign(enc, { paso: 'preguntas', acepta: false, de: s.id });
    $app.innerHTML = encuestaHTML(s, { ...enc, equipo: equipo() });
    document.title = 'Encuesta';
  } else if (vista === 'guia') {
    $app.innerHTML = guiaHTML(s);
    document.title = `Modo guiado · ${s.ficha.negocio || 'Diagnóstico'}`;
    guiaPostRender();
  } else if (vista === 'etapa') {
    $app.innerHTML = etapaHTML(s);
    document.title = `${tituloEtapa(s)} · ${s.ficha.negocio || 'Diagnóstico'}`;
    iaPostRender();
  } else if (vista === 'panel') {
    $app.innerHTML = panelHTMLEtapas(s);
    document.title = `Su diagnóstico · ${s.ficha.negocio || 'Diagnóstico'}`;
  } else if (vista === 'informe') {
    // Los apartados que la persona abrió siguen abiertos si la pantalla se vuelve a dibujar.
    const abiertos = [...$app.querySelectorAll('.informe details[open]')].map((x) => x.className + (x.dataset.etapa || ''));
    $app.innerHTML = MODULOS.informe.render(s);
    $app.querySelectorAll('.informe details').forEach((x) => {
      if (abiertos.includes(x.className + (x.dataset.etapa || ''))) x.open = true;
    });
    document.title = `Informe · ${s.ficha.negocio || 'Diagnóstico'}`;
    iaPostRender();
  } else if (vista === 'inicio') {
    $app.innerHTML = `<main>${inicioHTML()}</main>`;
    document.title = 'Diagnóstico estratégico para pymes';
  } else {
    $app.innerHTML = `${cabecera(s)}<div class="cuerpo"><aside class="lateral" id="lateral">${lateral(s)}</aside><main class="principal" id="principal"><div class="contenido" id="contenido">${vista === 'pasos' ? panelHTML(s) : pasoHTML(s)}</div></main></div>`;
    document.title = `${vista === 'pasos' ? 'Todos los pasos' : PASOS.find((p) => p.id === vista).corto} · ${s.ficha.negocio || 'Diagnóstico'}`;
    refrescarCeldas();
    iaPostRender();
  }
  document.body.classList.remove('menu-abierto');
  if (resetScroll) window.scrollTo(0, 0);
  else {
    window.scrollTo(0, y);
    restaurarFoco(foco);
  }
  if (vista === 'inicio') portadaPostRender();
}

function refrescarCeldas() {
  const s = activo();
  const m = MODULOS[vista];
  if (!s || !m || !m.cells) return;
  const mapa = m.cells(s);
  $app.querySelectorAll('[data-cell]').forEach((el) => {
    const v = mapa[el.dataset.cell];
    if (v !== undefined && el.textContent !== v) el.textContent = v;
  });
}

function refrescarLive() {
  const s = activo();
  if (vista === 'guia') return guiaRefrescar();
  if (vista === 'etapa') return etapaRefrescar();
  if (vista === 'panel' || vista === 'encuesta' || vista === 'datos') return;
  const m = MODULOS[vista];
  if (!s || !m) return;
  if (m.lives) {
    $app.querySelectorAll('[data-live]').forEach((el) => {
      const fn = m.lives[el.dataset.live];
      if (!fn) return;
      const html = fn(s);
      if (el.innerHTML !== html) el.innerHTML = html;
    });
  }
  refrescarCeldas();
  clearTimeout(timerSide);
  const rq = document.getElementById('reqs');
  if (rq) {
    const nuevo = document.createElement('div');
    nuevo.innerHTML = reqsHTML(s);
    rq.className = nuevo.firstChild.className;
    rq.innerHTML = nuevo.firstChild.innerHTML;
    const be = document.getElementById('barra-estado');
    if (be) be.innerHTML = barraEstado(s);
    const bs = document.getElementById('btn-sig');
    if (bs) bs.className = 'btn ' + (resumenRequisitos(requisitos(s)[vista] || []).completo ? '' : 'sec');
  }
  timerSide = setTimeout(() => {
    const l = document.getElementById('lateral');
    if (l && activo()) l.innerHTML = lateral(activo());
    const ag = document.getElementById('avance-global');
    if (ag && activo()) {
      const pc = pctGlobal(progreso(activo()));
      ag.firstChild.style.width = pc + '%';
      ag.setAttribute('aria-valuenow', pc);
    }
    const fb = document.querySelector('.fases-barra');
    if (fb && activo()) fb.outerHTML = fasesBarra(progreso(activo()));
    const pn = document.querySelector('.top .proyecto');
    if (pn && activo()) pn.textContent = activo().ficha.negocio || 'Negocio sin nombre';
  }, 250);
}

function commit(full) {
  tocar();
  if (full) render();
  else refrescarLive();
}

/** Cada pantalla queda en el historial, para que «Volver» y el botón atrás del celular funcionen igual. */
function anotarHistoria() {
  try {
    const s = activo();
    const e = vista === 'etapa' ? s?.ui.etapa : undefined;
    const p = e ? s.ui.pos?.[e] : undefined;
    const k = e ? `etapa:${e}:${p}` : vista;
    const h = history.state;
    const estado = { k, v: vista, e, p, ant: h?.k === k ? h.ant : h?.k || null };
    if (!h || h.k === k) history.replaceState(estado, '', '#' + vista);
    else history.pushState(estado, '', '#' + vista);
  } catch {
    /* algunos marcos no permiten cambiar la dirección */
  }
}

function ir(id) {
  vista = id;
  anotarHistoria();
  render({ resetScroll: true });
}

/** Vuelve a la pantalla anterior; si no hay historial, hace lo que indique `fn`. */
function volver(fn) {
  const s = activo();
  if (s && vista === 'etapa') s.uso = { ...s.uso, atras: (s.uso?.atras || 0) + 1 };
  let hay = false;
  try {
    hay = !!history.state?.ant;
  } catch {
    /* sin historial */
  }
  if (hay) history.back();
  else fn();
}

window.addEventListener('popstate', (ev) => {
  const h = ev.state;
  if (!h?.v) return;
  const s = activo();
  vista = h.v;
  if (h.v === 'etapa' && !(s && h.p && irA(s, h.e, h.p))) vista = 'panel';
  tocar();
  render({ resetScroll: true });
});

/* ------------------------------------------------------------------ */
/* Inicio                                                              */
/* ------------------------------------------------------------------ */

function inicioHTML() {
  const ps = Object.values(store().proyectos).sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || ''));
  const lista = ps
    .map((p) => {
      try {
        return tarjetaProyecto(p);
      } catch (err) {
        console.error(err);
        return `<div class="proy" id="proy-${p.id}"><div class="info"><b>Diagnóstico dañado</b><div class="meta">No se puede abrir.</div></div><button type="button" class="btn peligro mini" data-act="pedirBorrar" data-id="${p.id}">Eliminar</button></div>`;
      }
    })
    .join('');
  return portadaHTML({ lista, cantidad: ps.length, almacen: almacenOk() });
}

function tarjetaProyecto(p) {
      const pr = progreso(p);
      const hechos = Object.values(pr).filter((x) => x.estado === 'completo').length;
      const pct = Math.round((hechos / PASOS.length) * 100);
      const f = new Date(p.actualizado).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
      return `<div class="proy" id="proy-${p.id}"><div class="info"><b>${esc(p.ficha.negocio || 'Negocio sin nombre')}</b>${p.ejemplo ? '<span class="etiqueta-ejemplo">EJEMPLO</span>' : ''}<div class="meta">${esc([p.ficha.rubro, p.ficha.comuna].filter(Boolean).join(' · '))}${p.ficha.rubro || p.ficha.comuna ? ' · ' : ''}Editado ${esc(f)}</div><div class="barra-avance" aria-label="${pct}% completo"><i style="width:${pct}%"></i></div><div class="meta">${hechos} de ${PASOS.length} pasos completos</div></div>
      <button type="button" class="btn" data-act="abrir" data-id="${p.id}">Abrir</button><button type="button" class="btn peligro mini" data-act="pedirBorrar" data-id="${p.id}">Eliminar</button></div>`;
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

function valorDe(v) {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v !== '' && /^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

function agregarCandidatos(s, k, lista) {
  for (const c of lista) {
    // Igual que en la vista por etapas: la importancia y la calificación las pone la persona.
    s[k].items.push({ id: uid(), tipo: c.tipo, texto: c.texto, imp: null, cal: null, origen: c.origen });
  }
}

const ACCIONES = {
  menu() {
    document.body.classList.toggle('menu-abierto');
  },
  set(el) {
    const s = activo();
    const ruta = el.dataset.ruta;
    const nuevo = valorDe(el.dataset.val);
    if (ruta.startsWith('mpec.afectaSel.')) {
      s.mpec.afecta[ruta.slice('mpec.afectaSel.'.length)] = nuevo === 'si';
      return commit(true);
    }
    const actual = leer(s, ruta);
    const quitar = !el.dataset.sinquitar && actual === nuevo;
    escribir(s, ruta, quitar ? null : nuevo);
    commit(true);
  },
  del(el) {
    const s = activo();
    const lista = leer(s, el.dataset.lista);
    if (Array.isArray(lista)) quitarDeLista(lista, el.dataset.id);
    commit(true);
  },
  addCompetidor() {
    const s = activo();
    if (s.ficha.competidores.length < 3) s.ficha.competidores.push({ id: uid(), nombre: '' });
    commit(true);
  },
  addPestel(el) {
    activo().pestel.items.push({ id: uid(), dim: el.dataset.dim, texto: el.dataset.texto || '', val: null });
    commit(true);
  },
  addPerfil(el) {
    activo().perfil.items.push({ id: uid(), area: el.dataset.area, texto: el.dataset.texto || '', val: null });
    commit(true);
  },
  addMpc(el) {
    activo().mpc.factores.push({ id: uid(), texto: el.dataset.texto || '', imp: 6, ratings: {} });
    commit(true);
  },
  addVrio() {
    activo().vrio.items.push({ id: uid(), tipo: '', texto: '', v: null, r: null, i: null, o: null });
    commit(true);
  },
  addFactor(el) {
    activo()[el.dataset.k].items.push({ id: uid(), tipo: el.dataset.tipo, texto: '', imp: null, cal: null, origen: null });
    commit(true);
  },
  addCand(el) {
    const s = activo();
    const k = el.dataset.k;
    const lista = (k === 'mefe' ? candidatosMEFE(s) : candidatosMEFI(s)).filter((c) => c.origen === el.dataset.origen);
    agregarCandidatos(s, k, lista);
    commit(true);
  },
  addCandTodos(el) {
    const s = activo();
    const k = el.dataset.k;
    agregarCandidatos(s, k, k === 'mefe' ? candidatosMEFE(s) : candidatosMEFI(s));
    commit(true);
  },
  addCruzado(el) {
    const s = activo();
    const p = siguienteCombinacion(s, el.dataset.cuad);
    if (!p) return;
    const a = etiquetaFactor(s, p.a);
    const b = etiquetaFactor(s, p.b);
    s.dafo.cruzado.push({ id: uid(), cuad: el.dataset.cuad, a: p.a, b: p.b, texto: borradorEstrategia(el.dataset.cuad, a, b) });
    commit(true);
  },
  addEstrategia() {
    activo().estrategias.push({ id: uid(), nombre: '', nivel: '', origen: 'manual' });
    commit(true);
  },
  promover(el) {
    const s = activo();
    const e = s.dafo.cruzado.find((x) => x.id === el.dataset.id);
    if (!e || !texto(e.texto)) return;
    const id = uid();
    s.estrategias.push({ id, nombre: e.texto.replace(/[.\s]+$/, ''), nivel: '', origen: e.cuad });
    e.est = id;
    commit(true);
  },
  addPlan(el) {
    activo().plan.items.push(nuevoItemPlan(el.dataset.id));
    commit(true);
  },
  addAccion(el) {
    const p = activo().plan.items.find((x) => x.id === el.dataset.plan);
    if (p) p.acciones.push(nuevaAccion());
    commit(true);
  },
  addAccionCame(el) {
    const p = activo().plan.items.find((x) => x.id === el.dataset.plan);
    if (!p) return;
    const vacia = p.acciones.find((a) => !texto(a.texto));
    if (vacia) vacia.texto = el.dataset.texto;
    else p.acciones.push({ ...nuevaAccion(), texto: el.dataset.texto });
    commit(true);
  },
  elegir(el) {
    const s = activo();
    const d = diagnostico(s);
    const actuales = new Set(d.elegidas.map((e) => e.id));
    if (el.checked) actuales.add(el.dataset.id);
    else actuales.delete(el.dataset.id);
    s.mpec.elegidas = [...actuales];
    commit(true);
  },
  selEst(el) {
    const s = activo();
    const actuales = new Set(estrategiasMPEC(s).map((e) => e.id));
    if (el.checked) actuales.add(el.dataset.id);
    else actuales.delete(el.dataset.id);
    s.mpec.seleccion = s.estrategias.filter((e) => actuales.has(e.id)).map((e) => e.id);
    commit(true);
  },
  /* inicio */
  nuevo() {
    const p = nuevoProyecto();
    store().proyectos[p.id] = p;
    store().activo = p.id;
    tocar();
    ir('ficha');
  },
  ejemplo() {
    const p = Object.values(store().proyectos).find((x) => x.ejemplo) || proyectoEjemploCompleto();
    store().proyectos[p.id] = p;
    store().activo = p.id;
    tocar();
    ir('panel');
  },
  abrir(el) {
    store().activo = el.dataset.id;
    tocar();
    const s = activo();
    ir(s.ui?.modo === 'guiado' && !s.ui.fin ? 'guia' : 'panel');
  },
  pedirBorrar(el) {
    const caja = document.getElementById('proy-' + el.dataset.id);
    if (!caja || caja.querySelector('.confirmar')) return;
    caja.insertAdjacentHTML('beforeend', `<div class="confirmar" role="alertdialog" aria-label="Confirmar eliminación">Se eliminará este diagnóstico de este navegador y no se puede deshacer. Si quiere conservarlo, primero descargue un respaldo.<div class="acciones"><button type="button" class="btn peligro mini" data-act="borrar" data-id="${el.dataset.id}">Sí, eliminar</button><button type="button" class="btn sec mini" data-act="cancelarBorrar">Cancelar</button></div></div>`);
  },
  cancelarBorrar(el) {
    el.closest('.confirmar')?.remove();
  },
  borrar(el) {
    delete store().proyectos[el.dataset.id];
    if (store().activo === el.dataset.id) store().activo = null;
    tocar();
    render();
  },
  /* informe */
  async descargarInforme() {
    const s = activo();
    const html = documentoExportable(s, tokensCss, reporteCss);
    await guardarArchivo(`diagnostico-${slug(s.ficha.negocio)}.html`, html, 'Informe en HTML');
  },
  async descargarRespaldo(el) {
    const s = store().proyectos[el?.dataset.id] || activo();
    await guardarArchivo(`respaldo-${slug(s.ficha.negocio)}.json`, toJSONProyecto(s), 'Copia');
  },
  /* aviso y datos */
  avisoAceptar() {
    aceptarAviso();
    render({ resetScroll: true });
  },
  volverAtras() {
    volver(() => ir(activo() ? 'panel' : 'inicio'));
  },
  borrarTodoPedir() {
    document.getElementById('borrar-todo').innerHTML = confirmarBorrado();
  },
  borrarTodo() {
    clearTimeout(timerGuardar);
    borrarAlmacen();
    accionesIA.iaOlvidarTodo?.();
    const d = store();
    d.proyectos = {};
    d.activo = null;
    reloj = null;
    ir('inicio');
  },
  /* encuesta */
  encSus(el) {
    const s = activo();
    const sus = [...(s.encuesta?.sus || [])];
    sus[Number(el.dataset.i)] = Number(el.dataset.v);
    s.encuesta = { ...s.encuesta, sus };
    commit(true);
  },
  encParte(el) {
    const s = activo();
    const partes = { ...s.encuesta?.partes };
    partes[el.dataset.i] = !partes[el.dataset.i];
    s.encuesta = { ...s.encuesta, partes };
    commit(true);
  },
  encAyuda(el) {
    const s = activo();
    s.encuesta = { ...s.encuesta, ayuda: el.dataset.v };
    commit(true);
  },
  encRevisar() {
    Object.assign(enc, { paso: 'revisar', acepta: false });
    render({ resetScroll: true });
  },
  encVolver() {
    Object.assign(enc, { paso: 'preguntas', acepta: false });
    render({ resetScroll: true });
  },
  encAceptar(el) {
    enc.acepta = el.checked;
    render();
  },
  async encCopiar() {
    const msg = document.getElementById('msg-export');
    try {
      await navigator.clipboard.writeText(textoEnvio(activo(), equipo()));
      msg.textContent = 'Copiado. Péguelo en un correo y envíelo.';
    } catch {
      msg.textContent = 'Su navegador no permitió copiar. Seleccione el texto de arriba y cópielo.';
    }
  },
  async copiarInforme() {
    const msg = document.getElementById('msg-export');
    // Se arma aparte para copiarlo completo aunque el informe técnico esté plegado.
    const caja = document.createElement('div');
    caja.className = 'fuera-de-vista';
    caja.innerHTML = informeHTML(activo());
    document.body.append(caja);
    const texto = caja.innerText;
    caja.remove();
    try {
      await navigator.clipboard.writeText(texto);
      msg.textContent = 'Texto del informe copiado.';
    } catch {
      msg.textContent = 'Su navegador no permitió copiar. Abra «Verlo en pantalla», seleccione el texto y cópielo.';
    }
  },
  imprimirInforme() {
    document.getElementById('impresion')?.remove();
    const caja = document.createElement('div');
    caja.id = 'impresion';
    caja.innerHTML = informeHTML(activo());
    document.body.append(caja);
    // En papel siempre con colores claros, aunque la pantalla esté en oscuro.
    const tema = document.documentElement.dataset.tema;
    delete document.documentElement.dataset.tema;
    window.addEventListener('afterprint', () => {
      caja.remove();
      if (tema) document.documentElement.dataset.tema = tema;
    }, { once: true });
    window.print();
  },
};

Object.assign(ACCIONES, accionesIA, accionesGuia, accionesPortada, accionesEtapa, accionesTema);

const slug = (t) => (texto(t) || 'negocio').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'negocio';

async function guardarArchivo(nombre, contenido, etiqueta) {
  const msg = document.getElementById('msg-export');
  if (downloadsFn) {
    try {
      const r = await downloadsFn.save({ filename: nombre, data: contenido });
      msg.textContent = `${etiqueta} ${r.status === 'saved' ? 'guardada' : 'enviada'}. Tiene los datos de su negocio; compártala solo con quien usted decida.`;
      return;
    } catch (e) {
      if (e && e.code === 'declined') {
        msg.textContent = 'Cancelaste la descarga.';
        return;
      }
    }
  }
  // En la página web se descarga como cualquier archivo. Dentro de Claude sin permiso de descarga, se muestra el texto.
  if (!window.claude?.use) {
    const url = URL.createObjectURL(new Blob([contenido], { type: nombre.endsWith('.json') ? 'application/json' : 'text/html' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    msg.textContent = `${etiqueta} en sus descargas como ${nombre}. Tiene los datos de su negocio; compártalo solo con quien usted decida.`;
    return;
  }
  msg.innerHTML = '';
  const aviso = document.createElement('div');
  aviso.className = 'aviso';
  aviso.textContent = 'Su navegador no permite descargar desde esta página. Copie el contenido de abajo y péguelo en un archivo de texto con la extensión indicada: ' + nombre;
  const ta = document.createElement('textarea');
  ta.rows = 8;
  ta.readOnly = true;
  ta.value = contenido;
  msg.append(aviso, ta);
}

/* ------------------------------------------------------------------ */
/* Eventos                                                             */
/* ------------------------------------------------------------------ */

function fijarDesdeCampo(el) {
  const s = activo();
  if (!s) return;
  let v = el.value;
  if (el.dataset.num) v = v === '' ? null : Number(v);
  if (el.dataset.b.startsWith('came.')) {
    s.came[el.dataset.b.slice(5)] = v;
    return;
  }
  escribir(s, el.dataset.b, v);
}

$app.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.b || el.tagName === 'SELECT') return;
  fijarDesdeCampo(el);
  commit(false);
});

$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.type === 'checkbox' && el.dataset.act && ACCIONES[el.dataset.act]) {
    ACCIONES[el.dataset.act](el);
    return;
  }
  if (el.id === 'archivo-respaldo') {
    importar(el.files && el.files[0]);
    return;
  }
  if (el.tagName === 'SELECT' && el.dataset.b) {
    fijarDesdeCampo(el);
    commit(!!el.dataset.r);
  }
});

$app.addEventListener('click', (e) => {
  if (document.body.classList.contains('menu-abierto') && !e.target.closest('.lateral') && !e.target.closest('[data-act="menu"]')) document.body.classList.remove('menu-abierto');
  const go = e.target.closest('[data-go]');
  if (go) {
    ir(go.dataset.go);
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b || b.type === 'checkbox') return;
  const fn = ACCIONES[b.dataset.act];
  if (fn) fn(b);
});

async function importar(archivo) {
  const msg = document.getElementById('msg-inicio');
  if (!archivo) return;
  try {
    const p = desdeJSON(await archivo.text());
    if (store().proyectos[p.id]) p.id = uid();
    store().proyectos[p.id] = p;
    store().activo = p.id;
    tocar();
    ir('ficha');
  } catch (err) {
    if (msg) msg.textContent = 'No se pudo cargar el archivo: ' + (err.message || 'formato no válido') + '.';
  }
}

window.addEventListener('pagehide', () => {
  clearTimeout(timerGuardar);
  guardar();
});

window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (h && h !== vista && (['inicio', 'panel', 'guia', 'etapa', 'pasos', 'datos', 'encuesta'].includes(h) || Object.hasOwn(MODULOS, h))) {
    vista = h;
    anotarHistoria();
    render({ resetScroll: true });
  }
});

/* ------------------------------------------------------------------ */
/* Arranque                                                            */
/* ------------------------------------------------------------------ */

function arrancar(hot) {
  cargar(hot && hot.store);
  const h = location.hash.slice(1);
  if (h && (((Object.hasOwn(MODULOS, h) || ['panel', 'guia', 'etapa', 'pasos', 'encuesta'].includes(h)) && activo()) || h === 'datos')) vista = h;
  anotarHistoria();
  render();
  try {
    window.claude?.hot?.snapshot?.(() => ({ store: datos() }));
  } catch {
    /* sin vista previa en caliente */
  }
  // Funciones opcionales: se activan solo si la plataforma las ofrece.
  Promise.resolve(window.claude?.use?.('downloads'))
    .then((d) => {
      downloadsFn = d || null;
    })
    .catch(() => {});
  Promise.resolve(window.claude?.use?.('sample'))
    .then((f) => {
      if (f) {
        sampleFn = f;
        ctx.puedeIA = true;
        if (vista === 'informe') render();
      }
    })
    .catch(() => {});
}

if (window.claude?.hot?.ready) window.claude.hot.ready(arrancar);
else arrancar(window.claude?.hot?.data ?? {});
