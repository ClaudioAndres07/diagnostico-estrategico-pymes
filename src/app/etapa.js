// Inicio por etapas y pantallas de «Lo de afuera»: un tema por pantalla, tarjetas y respuestas en palabras.
import { esc } from './dom.js';
import { medidor14 } from './charts.js';
import { PREGUNTAS as PREGUNTAS_FUERZA } from './steps/porter.js';
import { SUG as SUG_CLAVES } from './steps/mpc.js';
import { DIMENSIONES, empresasMPC } from '../engine/estado.js';
import { matrizFactores, lecturaMEFE, mpc, porter } from '../engine/matrices.js';
import { NIVELES_IMP, OPCIONES_CAL } from '../engine/guiado.js';
import { PASOS, progreso } from '../engine/progreso.js';
import { requisitos } from '../engine/requisitos.js';
import {
  ETAPAS, MAX_CLAVES, actualAfuera, agregarCompetidor, alternarClave, alternarEntorno, alternarMEFE, avanceAfuera,
  estadoEtapa, irAfuera, minutosAfuera, moverAfuera, opcionesMEFE, respondidaAfuera,
} from '../engine/etapas.js';

let dep = { proyecto: () => null, commit: () => {}, tocar: () => {}, ir: () => {}, enEtapa: () => false };
const activo = () => dep.proyecto();

export function montarEtapa(o) {
  dep = { ...dep, ...o };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.target?.id === 'etapa-propio') {
      e.preventDefault();
      document.querySelector('[data-act^="etapaPropio"]')?.click();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Inicio por etapas                                                   */
/* ------------------------------------------------------------------ */

const ESTADOS = { listo: 'Listo', 'en-curso': 'En curso', pendiente: 'Sin empezar' };

export function etapasHTML(s, extra = '') {
  const pr = progreso(s);
  const lista = ETAPAS.map((e) => ({ e, ...estadoEtapa(s, e, pr) }));
  // Si ya entró a «Lo de afuera» y no la termina, se sigue ahí; si no, la primera etapa sin completar.
  const enCurso = s.ui?.etapa && s.ui.etapa !== 'intro' ? lista.find((x) => x.e.id === 'afuera' && x.estado !== 'listo') : null;
  const actual = enCurso || lista.find((x) => x.estado !== 'listo');
  const tarjetas = lista
    .map(
      ({ e, estado, minutos: m }, i) => {
        const minutos = e.id === 'afuera' && estado !== 'listo' ? minutosAfuera(s) : m;
        return `<button type="button" class="etapa ${estado}${actual?.e.id === e.id ? ' actual' : ''}" data-act="etapaAbrir" data-etapa="${e.id}">
        <span class="etapa-n">0${i + 1}</span>
        <span class="etapa-tx"><b>${esc(e.nombre)}</b><span>${esc(e.sub)}</span><small>${esc(e.tecnico)}${minutos ? ` · ≈ ${minutos} min` : ''}</small></span>
        <span class="etapa-es">${ESTADOS[estado]}</span></button>`;
      },
    )
    .join('');
  return `<div class="etapas">
    <h1 class="pagina-titulo">${esc(s.ficha.negocio || 'Tu diagnóstico')}</h1>
    <p class="intro">${actual ? 'Avanza una etapa a la vez. Puedes parar cuando quieras: todo queda guardado.' : 'Completaste las cinco etapas. Puedes volver a cualquiera para cambiar respuestas.'}</p>
    <div class="etapas-lista">${tarjetas}</div>
    <button type="button" class="btn grande etapas-sigue" data-act="etapaAbrir" data-etapa="${actual ? actual.e.id : 'plan'}">${actual ? `Seguir con «${esc(actual.e.nombre)}»` : 'Ver mi informe'} →</button>
    ${extra}
    <p class="fuente etapas-pie">Por ahora solo «Lo de afuera» tiene el diseño nuevo. Las otras etapas abren la vista de pasos.</p>
    <button type="button" class="guia-link" data-go="pasos">Ver los 14 pasos y sus tablas</button>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Pantallas de «Lo de afuera»                                         */
/* ------------------------------------------------------------------ */

const EFECTO = ['Muy mal', 'Mal', 'Igual', 'Bien', 'Muy bien'];
const RIESGO = [[1, 'Muy poco'], [3, 'Poco'], [5, 'Regular'], [7, 'Mucho'], [9, 'Muchísimo']];
const NIVEL_MPC = [[1, 'Muy flojo'], [2, 'Flojo'], [3, 'Bueno'], [4, 'Muy bueno']];
const PREGUNTA_FUERZA = {
  rivalidad: '¿Cuánta pelea hay por los mismos clientes?',
  entrantes: '¿Qué tan fácil es que aparezca otro negocio como el tuyo?',
  sustitutos: '¿Cuánto pueden tus clientes reemplazarte con otra cosa?',
  proveedores: '¿Cuánto mandan tus proveedores?',
  clientes: '¿Cuánto pueden presionarte tus clientes?',
};

const fila = (opciones, valor, act, datos, etiqueta) =>
  `<div class="escala n${opciones.length}" role="group" aria-label="${esc(etiqueta)}">${opciones
    .map(([v, t]) => `<button type="button" aria-pressed="${v === valor}" data-act="${act}" ${datos} data-v="${v}">${t}</button>`)
    .join('')}</div>`;

const chip = (textoChip, elegido, act, datos = '', marca = '') =>
  `<button type="button" class="guia-chip" aria-pressed="${elegido}" data-act="${act}" data-texto="${esc(textoChip)}" ${datos}>${esc(textoChip)}${marca}</button>`;

const propio = (act, datos = '', boton = 'Agregar') =>
  `<div class="guia-propio"><label for="etapa-propio">¿Falta algo? Escríbelo</label><div class="guia-propio-fila"><input id="etapa-propio" type="text" maxlength="140" autocomplete="off" placeholder="Escribe aquí"><button type="button" class="btn sec" data-act="${act}" ${datos}>${boton}</button></div></div>`;

const porQue = (html) => `<details class="por-que"><summary>¿Por qué te preguntamos esto?</summary>${html}</details>`;

const eyebrow = (p, nombre) => `<p class="guia-tipo">${esc(nombre)}${p.de ? ` · ${p.n} de ${p.de}` : ''}</p>`;

function cuerpoIntro() {
  return `<h1 class="guia-q">Lo de afuera</h1>
    <p class="guia-ayuda">Aquí miras lo que no controlas pero te afecta. Son cuatro partes cortas, de una pregunta por pantalla.</p>
    <ol class="partes"><li><b>Entorno</b><span>Qué está cambiando a tu alrededor.</span></li><li><b>Tu industria</b><span>Qué tan difícil es ganar plata en tu rubro.</span></li><li><b>Competencia</b><span>Cómo estás frente a otros negocios.</span></li><li><b>Lo más importante</b><span>Las oportunidades y amenazas que pesan.</span></li></ol>`;
}

function cuerpoPes(s, p) {
  const d = DIMENSIONES.find((x) => x.clave === p.clave);
  const items = s.pestel.items.filter((i) => i.dim === p.clave);
  const libres = d.sugerencias.filter((t) => !items.some((i) => i.texto === t));
  const tarjetas = items
    .map(
      (it) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(it.texto)}</b><button type="button" class="icono-borrar" data-act="etapaQuitarEnt" data-id="${it.id}" aria-label="Quitar ${esc(it.texto)}">✕</button></div>
        <span class="ficha-p">¿Cómo le afecta a tu negocio?</span>${fila(EFECTO.map((t, i) => [i + 1, t]), it.val, 'etapaEfecto', `data-id="${it.id}"`, `Efecto de ${it.texto}`)}</div>`,
    )
    .join('');
  return `${eyebrow(p, `Entorno: ${d.nombre.toLowerCase()}`)}<h1 class="guia-q">${esc(d.pregunta)}</h1>
    <p class="guia-ayuda">Toca lo que te afecte. Si nada aplica, salta.</p>
    ${tarjetas}<div class="guia-chips">${libres.map((t) => chip(t, false, 'etapaEnt', `data-dim="${d.clave}"`)).join('')}</div>
    ${propio('etapaPropioEnt', `data-dim="${d.clave}"`)}`;
}

function cuerpoPor(s, p) {
  const f = s.porter.fuerzas[p.clave];
  return `${eyebrow(p, 'Tu industria')}<h1 class="guia-q">${esc(PREGUNTA_FUERZA[p.clave])}</h1>
    ${fila(RIESGO, f.riesgo, 'etapaRiesgo', `data-k="${p.clave}"`, 'Nivel')}
    <fieldset class="guia-pregunta"><legend>¿Qué tanto te importa esto?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), f.imp, 'etapaImpFuerza', `data-k="${p.clave}"`, 'Importancia')}</fieldset>
    ${porQue(`<p>Es una de las cinco fuerzas de Porter. Para decidir, piensa en esto:</p><ul>${PREGUNTAS_FUERZA[p.clave].map((q) => `<li>${esc(q)}</li>`).join('')}</ul>`)}`;
}

function cuerpoComp(s) {
  const lista = empresasMPC(s).slice(1);
  return `<h1 class="guia-q">¿Con quién compites?</h1>
    <p class="guia-ayuda">Anota hasta 3 negocios que tus clientes podrían elegir en vez del tuyo.</p>
    ${lista.map((c) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(c.nombre)}</b><button type="button" class="icono-borrar" data-act="etapaQuitarComp" data-id="${c.id}" aria-label="Quitar ${esc(c.nombre)}">✕</button></div></div>`).join('')}
    ${lista.length < 3 ? propio('etapaPropioComp') : ''}`;
}

function cuerpoClaves(s) {
  const elegidos = s.mpc.factores.map((f) => f.texto);
  const lleno = elegidos.length >= MAX_CLAVES;
  return `<h1 class="guia-q">¿Qué hace que un cliente elija un negocio como el tuyo?</h1>
    <p class="guia-ayuda">Elige entre 3 y ${MAX_CLAVES}. Con esto te comparas con tu competencia.</p>
    <p class="guia-cuenta" role="status">Elegiste ${elegidos.length} de ${MAX_CLAVES}</p>
    <div class="guia-chips">${elegidos.map((t) => chip(t, true, 'etapaClave')).join('')}${lleno ? '' : SUG_CLAVES.filter((t) => !elegidos.includes(t)).map((t) => chip(t, false, 'etapaClave')).join('')}</div>
    ${lleno ? '' : propio('etapaPropioClave')}`;
}

function cuerpoCla(s, p) {
  const f = s.mpc.factores.find((x) => x.id === p.clave);
  const emp = empresasMPC(s);
  return `${eyebrow(p, 'Competencia')}<h1 class="guia-q guia-factor">${esc(f.texto)}</h1>
    <p class="guia-ayuda">¿Cómo está cada uno en esto?</p>
    ${emp.map((e) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(e.nombre)}${e.id === 'yo' ? ' <small>(tú)</small>' : ''}</b></div>${fila(NIVEL_MPC, f.ratings?.[e.id] ?? null, 'etapaNota', `data-id="${f.id}" data-e="${e.id}"`, e.nombre)}</div>`).join('')}
    <fieldset class="guia-pregunta"><legend>¿Cuánto pesa para ganar clientes?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), f.imp, 'etapaImpClave', `data-id="${f.id}"`, 'Importancia')}</fieldset>`;
}

function cuerpoElegir(s) {
  const op = opcionesMEFE(s);
  const grupo = (tipo, titulo) => {
    const lista = op.filter((o) => o.tipo === tipo);
    const n = lista.filter((o) => o.elegido).length;
    return `<h2 class="grupo"><span class="etq ${tipo}">${titulo}</span> <small>${n} elegidas</small></h2>
      <div class="guia-chips">${lista.map((o) => chip(o.texto, o.elegido, 'etapaMefe', `data-tipo="${tipo}" data-origen="${esc(o.origen || '')}"`)).join('') || '<p class="vacio-msg">Nada todavía. Puedes escribirlo abajo.</p>'}</div>`;
  };
  return `<h1 class="guia-q">¿Qué es lo que de verdad pesa?</h1>
    <p class="guia-ayuda">Salió de lo que respondiste. Deja entre 3 y 8 de cada lado.</p>
    ${grupo('O', 'Oportunidades')}${grupo('A', 'Amenazas')}
    <div class="guia-propio"><label for="etapa-propio">¿Falta algo? Escríbelo</label><input id="etapa-propio" type="text" maxlength="140" autocomplete="off" placeholder="Escribe aquí">
    <div class="acciones"><button type="button" class="btn sec" data-act="etapaPropioMefe" data-tipo="O">Me ayuda</button><button type="button" class="btn sec" data-act="etapaPropioMefe" data-tipo="A">Me perjudica</button></div></div>`;
}

function cuerpoFac(s, p) {
  const it = s.mefe.items.find((x) => x.id === p.clave);
  const cal = OPCIONES_CAL[it.tipo];
  return `${eyebrow(p, it.tipo === 'O' ? 'Oportunidad' : 'Amenaza')}<h1 class="guia-q guia-factor">${esc(it.texto)}</h1>
    <fieldset class="guia-pregunta"><legend>¿Qué tan importante es para tu negocio?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), it.imp, 'etapaImp', `data-id="${it.id}"`, 'Importancia')}
      ${it.imp !== null && !NIVELES_IMP.some((n) => n.v === it.imp) ? `<p class="fuente">Antes le pusiste ${it.imp} de 10. Si eliges un nivel, se reemplaza.</p>` : ''}</fieldset>
    <fieldset class="guia-pregunta"><legend>${esc(cal.pregunta)}</legend><div class="guia-opciones">${cal.op.map(([v, t]) => `<button type="button" class="guia-op" aria-pressed="${it.cal === v}" data-act="etapaCal" data-id="${it.id}" data-v="${v}">${esc(t)}</button>`).join('')}</div></fieldset>`;
}

function cuerpoRepaso(s) {
  const m = matrizFactores(s.mefe.items, ['O', 'A']);
  const listos = m.filas.filter((f) => !f.incompleta);
  const top = (tipo) => listos.filter((f) => f.tipo === tipo).sort((a, b) => b.peso - a.peso).slice(0, 3);
  const ind = porter(s.porter.fuerzas);
  const comp = mpc(s.mpc.factores, empresasMPC(s));
  const lectura = listos.length ? lecturaMEFE(m.total) : null;
  const bloque = (titulo, cuerpo, ir) => `<section class="repaso-b"><div class="repaso-t"><h2>${titulo}</h2><button type="button" class="btn sec mini" data-act="etapaSaltar" data-a="${ir}">Cambiar</button></div>${cuerpo}</section>`;
  const lista = (l) => (l.length ? `<ul>${l.map((f) => `<li>${esc(f.texto)}</li>`).join('')}</ul>` : '<p class="vacio-msg">Sin respuestas.</p>');
  const faltan = m.filas.length - listos.length;
  const req = requisitos(s);
  const pendientes = [['Entorno', 'pestel', 'pes:P'], ['Tu industria', 'porter', 'por:rivalidad'], ['Competencia', 'mpc', 'comp'], ['Lo más importante', 'mefe', 'elegir']]
    .flatMap(([nombre, id, ir]) => req[id].filter((x) => !x.ok).map((x) => ({ nombre, ir, texto: x.texto })));
  return `<h1 class="guia-q">Así se ve lo de afuera</h1>
    ${faltan ? `<div class="aviso">${faltan} factor(es) sin responder no suman en el puntaje.</div>` : ''}
    ${listos.length && listos.length < 6 ? `<div class="aviso">Con menos de 6 factores, toma el puntaje solo como referencia.</div>` : ''}
    <section class="guia-med"><h2>Tu entorno</h2><p class="fuente">MEFE: oportunidades y amenazas</p>${listos.length ? `${medidor14(m.total, 'Tu entorno')}<div class="r-lectura">${esc(lectura.texto)}</div>` : '<p class="vacio-msg">Elige y califica factores para ver el puntaje.</p>'}</section>
    ${pendientes.length ? `<section class="faltan"><h2>Para dejar esta etapa lista falta</h2><ul>${pendientes.map((x) => `<li><button type="button" class="guia-link" data-act="etapaSaltar" data-a="${x.ir}">${esc(x.nombre)}: ${esc(x.texto.charAt(0).toLowerCase() + x.texto.slice(1))}</button></li>`).join('')}</ul></section>` : ''}
    ${bloque('Oportunidades que más pesan', lista(top('O')), 'elegir')}
    ${bloque('Amenazas que más pesan', lista(top('A')), 'elegir')}
    ${bloque('Tu industria', ind.completa ? `<p>Atractividad <b>${esc(ind.nivel.toLowerCase())}</b> (${ind.atractividad.toFixed(1).replace('.', ',')} de 10).</p>` : '<p class="vacio-msg">Faltan respuestas sobre la industria.</p>', 'por:rivalidad')}
    ${bloque('Tu competencia', comp.completa && comp.filas.length ? `<p>Quedas en el lugar <b>${comp.posicion}</b> de ${comp.ranking.length}.</p>` : '<p class="vacio-msg">Falta comparar con tu competencia.</p>', 'comp')}`;
}

const CUERPOS = { intro: cuerpoIntro, pes: cuerpoPes, por: cuerpoPor, comp: cuerpoComp, claves: cuerpoClaves, cla: cuerpoCla, elegir: cuerpoElegir, fac: cuerpoFac, repaso: cuerpoRepaso };

function botonesPie(s, p) {
  if (p.tipo === 'repaso') return `<button type="button" class="btn sec" data-act="etapaAtras">← Atrás</button><button type="button" class="btn" data-act="etapaSalir">Volver a las etapas</button>`;
  if (p.tipo === 'intro') {
    const hecha = estadoEtapa(s, ETAPAS[1]).estado !== 'pendiente';
    return `${hecha ? '<button type="button" class="btn sec" data-act="etapaSaltar" data-a="repaso">Ver repaso</button>' : ''}<button type="button" class="btn" data-act="etapaSiguiente">Comenzar →</button>`;
  }
  return `<button type="button" class="btn sec" data-act="etapaAtras">← Atrás</button><button type="button" class="btn" data-act="etapaSiguiente">${respondidaAfuera(s, p) ? 'Siguiente →' : 'Saltar por ahora →'}</button>`;
}

export function etapaHTML(s) {
  const p = actualAfuera(s);
  const av = avanceAfuera(s);
  return `<header class="guia-top"><button type="button" class="marca" data-go="inicio">Diagnóstico estratégico</button><span class="guardado" id="guardado" role="status"></span><button type="button" class="btn sec mini" data-act="etapaSalir">Sigo después</button></header>
    <div class="guia-prog"><div class="guia-prog-t"><span class="guia-seccion">${esc(p.bloque)}</span><span>${p.tipo === 'repaso' ? 'Listo' : `quedan ≈ ${av.minutos} min`}</span></div>
      <div class="guia-barra" role="progressbar" aria-label="Avance de la etapa" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${av.pct}"><i style="width:${av.pct}%"></i></div></div>
    <main class="guia-main"><div class="guia-card etapa-card" data-pantalla="${esc(p.id)}">${CUERPOS[p.tipo](s, p)}</div></main>
    <div class="guia-acciones">${botonesPie(s, p)}</div>`;
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

const abrirPantalla = () => {
  dep.tocar();
  dep.ir('etapa');
};

/** Cambia una respuesta y vuelve a dibujar sin mover la pantalla. */
const cambiar = (fn) => (el) => {
  const s = activo();
  fn(s, el.dataset, el);
  dep.commit(true);
};

const escrito = () => document.getElementById('etapa-propio')?.value.trim() || '';

const agregarPropio = (fn) => (el) => {
  const t = escrito();
  if (!t) return document.getElementById('etapa-propio')?.focus();
  fn(activo(), t, el.dataset);
  dep.commit(true);
};

const porId = (lista, id) => lista.find((x) => x.id === id);

export const accionesEtapa = {
  etapaAbrir(el) {
    const s = activo();
    const etapa = ETAPAS.find((e) => e.id === el.dataset.etapa);
    if (etapa.id === 'afuera') {
      if (!irAfuera(s, s.ui.etapa)) irAfuera(s, 'intro');
      return abrirPantalla();
    }
    const { sigue } = estadoEtapa(s, etapa);
    dep.ir(etapa.id === 'plan' && estadoEtapa(s, etapa).estado === 'listo' ? 'informe' : PASOS.find((p) => p.id === sigue).id);
  },
  etapaSiguiente() {
    moverAfuera(activo(), 1);
    abrirPantalla();
  },
  etapaAtras() {
    moverAfuera(activo(), -1);
    abrirPantalla();
  },
  etapaSaltar(el) {
    irAfuera(activo(), el.dataset.a);
    abrirPantalla();
  },
  etapaSalir() {
    dep.ir('panel');
  },
  etapaEnt: cambiar((s, d) => alternarEntorno(s, d.dim, d.texto)),
  etapaPropioEnt: agregarPropio((s, t, d) => alternarEntorno(s, d.dim, t)),
  etapaQuitarEnt: cambiar((s, d) => (s.pestel.items = s.pestel.items.filter((i) => i.id !== d.id))),
  etapaEfecto: cambiar((s, d) => (porId(s.pestel.items, d.id).val = Number(d.v))),
  etapaRiesgo: cambiar((s, d) => (s.porter.fuerzas[d.k].riesgo = Number(d.v))),
  etapaImpFuerza: cambiar((s, d) => (s.porter.fuerzas[d.k].imp = Number(d.v))),
  etapaPropioComp: agregarPropio((s, t) => agregarCompetidor(s, t)),
  etapaQuitarComp: cambiar((s, d) => (s.ficha.competidores = s.ficha.competidores.filter((c) => c.id !== d.id))),
  etapaClave: cambiar((s, d) => alternarClave(s, d.texto)),
  etapaPropioClave: agregarPropio((s, t) => alternarClave(s, t)),
  etapaNota: cambiar((s, d) => {
    const f = porId(s.mpc.factores, d.id);
    f.ratings = { ...f.ratings, [d.e]: Number(d.v) };
  }),
  etapaImpClave: cambiar((s, d) => (porId(s.mpc.factores, d.id).imp = Number(d.v))),
  etapaMefe: cambiar((s, d) => alternarMEFE(s, d.tipo, d.texto, d.origen || null)),
  etapaPropioMefe: agregarPropio((s, t, d) => alternarMEFE(s, d.tipo, t, null)),
  etapaImp(el) {
    responderFactor(el, 'imp');
  },
  etapaCal(el) {
    responderFactor(el, 'cal');
  },
};

/** En un factor de la MEFE, al completar las dos respuestas por primera vez se avanza solo. */
function responderFactor(el, campo) {
  const s = activo();
  const p = actualAfuera(s);
  const antes = respondidaAfuera(s, p);
  porId(s.mefe.items, el.dataset.id)[campo] = Number(el.dataset.v);
  dep.commit(true);
  if (!antes && respondidaAfuera(s, p)) {
    setTimeout(() => {
      if (!dep.enEtapa() || actualAfuera(activo()).id !== p.id) return;
      moverAfuera(activo(), 1);
      abrirPantalla();
    }, 380);
  }
}
