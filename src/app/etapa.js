// Pantallas de las cinco etapas: un tema por pantalla, tarjetas y respuestas en palabras.
import { esc } from './dom.js';
import negocio from './etapas/negocio.js';
import afuera from './etapas/afuera.js';
import adentro from './etapas/adentro.js';
import opciones from './etapas/opciones.js';
import plan, { objetivoVivo } from './etapas/plan.js';
import { leer } from '../engine/estado.js';
import { nuevoItemPlan } from '../engine/plan.js';
import { uid } from '../engine/util.js';
import { estrategiasMPEC } from '../engine/progreso.js';
import { marcar, ninguna } from '../engine/preguntas.js';
import { marcarNoSe, noSabe } from '../engine/pendientes.js';
import {
  ETAPAS, actual, agregarCompetidor, agregarPerfil, alternarClave, alternarEntorno, alternarFactor, alternarRecurso,
  avance, estadoEtapa, irA, mover, pantallas, respondida,
} from '../engine/etapas.js';

const PANTALLAS = { negocio, afuera, adentro, opciones, plan };

let dep = { proyecto: () => null, commit: () => {}, tocar: () => {}, ir: () => {}, enEtapa: () => false, volver: (fn) => fn() };
const activo = () => dep.proyecto();

const etapaDe = (s) => ETAPAS.find((e) => e.id === s.ui?.etapa) || ETAPAS[0];
const pantallaDe = (s) => actual(s, etapaDe(s).id);

export function montarEtapa(o) {
  dep = { ...dep, ...o };
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const el = e.target;
    if (el?.id === 'etapa-propio') {
      e.preventDefault();
      document.querySelector('[data-act^="etapaPropio"]')?.click();
    } else if (el?.tagName === 'INPUT' && el.type === 'text' && el.closest('.etapa-card[data-pantalla="nombre"]')) {
      e.preventDefault();
      document.querySelector('[data-act="etapaSiguiente"]')?.click();
    }
  });
  // Si se edita una idea ya marcada para comparar, la lista de comparación se actualiza con ella.
  document.addEventListener('input', (e) => {
    const m = /^dafo\.cruzado\.@([^.]+)\.texto$/.exec(e.target?.dataset?.b || '');
    if (!m || !dep.enEtapa()) return;
    const s = activo();
    const cruce = s.dafo.cruzado.find((x) => x.id === m[1]);
    const est = s.estrategias.find((x) => x.id === cruce?.est);
    if (est) est.nombre = cruce.texto.replace(/[.\s]+$/, '');
  });
}

export const tituloEtapa = (s) => etapaDe(s).nombre;

function botonesPie(s, etapa, p) {
  const volver = '<button type="button" class="btn" data-act="etapaSalir">Volver a las etapas</button>';
  if (p.tipo === 'repaso') {
    if (etapa === ETAPAS[ETAPAS.length - 1]) return '<button type="button" class="btn" data-go="informe">Ver mi informe →</button>';
    return volver;
  }
  if (p.tipo === 'intro') {
    if (pantallas(s, etapa.id).length === 1) return volver;
    const hecha = estadoEtapa(s, etapa).estado !== 'pendiente';
    return `${hecha ? '<button type="button" class="btn sec" data-act="etapaSaltar" data-a="repaso">Ver repaso</button>' : ''}<button type="button" class="btn" data-act="etapaSiguiente">Comenzar →</button>`;
  }
  return `<button type="button" class="btn" id="etapa-sig" data-act="etapaSiguiente">${etiquetaSiguiente(s, p)}</button>`;
}

const etiquetaSiguiente = (s, p) => (respondida(s, p) ? 'Continuar →' : 'Saltar por ahora →');

export function etapaHTML(s) {
  const etapa = etapaDe(s);
  const p = actual(s, etapa.id);
  const av = avance(s, etapa.id);
  const def = PANTALLAS[etapa.id];
  const cuerpo = p.tipo === 'intro' ? def.intro(s) : def.cuerpos[p.tipo](s, p);
  return `<header class="guia-top"><button type="button" class="volver" data-act="etapaAtras"><span aria-hidden="true">←</span> Volver</button><span class="guardado" id="guardado" role="status"></span><button type="button" class="btn sec mini" data-act="etapaSalir">Mis etapas</button></header>
    <div class="guia-prog"><div class="guia-prog-t"><span class="guia-seccion">${esc(p.bloque)}</span><span>${p.tipo === 'repaso' ? 'Listo' : av.minutos ? `quedan ≈ ${av.minutos} min` : 'Ya respondido'}</span></div>
      <div class="guia-barra" role="progressbar" aria-label="Avance de la etapa" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${av.pct}"><i style="width:${av.pct}%"></i></div></div>
    <main class="guia-main"><div class="guia-card etapa-card" data-etapa="${etapa.id}" data-pantalla="${esc(p.id)}">${cuerpo}</div></main>
    <div class="guia-acciones">${botonesPie(s, etapa, p)}</div>`;
}

/** Mientras se escribe: actualiza lo que depende del texto sin volver a dibujar. */
export function etapaRefrescar() {
  const s = activo();
  const p = pantallaDe(s);
  const sig = document.getElementById('etapa-sig');
  if (sig) sig.textContent = etiquetaSiguiente(s, p);
  const obj = document.getElementById('obj-vivo');
  if (obj) {
    const it = leer(s, `plan.items.@${obj.dataset.id}`);
    if (it) obj.innerHTML = objetivoVivo(it);
  }
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

const abrirPantalla = () => {
  dep.tocar();
  dep.ir('etapa');
};

const irPantalla = (id) => {
  const s = activo();
  irA(s, etapaDe(s).id, id);
  abrirPantalla();
};

/** Avanza solo, si la persona sigue en la misma pantalla. */
function avanzarSolo(p) {
  setTimeout(() => {
    if (!dep.enEtapa()) return;
    const s = activo();
    if (pantallaDe(s).id !== p.id) return;
    mover(s, etapaDe(s).id, 1);
    abrirPantalla();
  }, 380);
}

/** Cambia una respuesta y vuelve a dibujar sin mover la pantalla. */
const cambiar = (fn) => (el) => {
  if (el.dataset.nk) marcarNoSe(activo(), el.dataset.nk, false);
  fn(activo(), el.dataset, el);
  dep.commit(true);
};

/** Igual que `cambiar`, pero avanza cuando la pantalla queda respondida por primera vez. */
const responder = (fn) => (el) => {
  const s = activo();
  const p = pantallaDe(s);
  const antes = respondida(s, p);
  if (el.dataset.nk) marcarNoSe(s, el.dataset.nk, false);
  fn(s, el.dataset);
  dep.commit(true);
  if (!antes && respondida(s, pantallaDe(s))) avanzarSolo(p);
};

const escrito = () => document.getElementById('etapa-propio')?.value.trim() || '';

const agregarPropio = (fn) => (el) => {
  const t = escrito();
  if (!t) return document.getElementById('etapa-propio')?.focus();
  fn(activo(), t, el.dataset);
  dep.commit(true);
};

const porId = (lista, id) => lista.find((x) => x.id === id);

function borrarRespuesta(s, nk) {
  const [tipo, a, b] = nk.split(':');
  if (tipo === 'pes') porId(s.pestel.items, a).val = null;
  if (tipo === 'por') s.porter.fuerzas[a].riesgo = null;
  if (tipo === 'cla') delete porId(s.mpc.factores, a).ratings?.[b];
  if (tipo === 'area') porId(s.perfil.items, a).val = null;
  if (tipo === 'act') s.cadena.actividades[a] = { ...s.cadena.actividades[a], comp: '' };
  if (tipo === 'vrio') porId(s.vrio.items, a)[b] = null;
  if (tipo === 'fac') {
    const it = porId(s.mefe.items, a) || porId(s.mefi.items, a);
    it.imp = null;
    it.cal = null;
  }
  if (tipo === 'pref') {
    delete s.mpec.afecta[a];
    delete s.mpec.pa[a];
  }
}
const sinId = (lista, id) => lista.filter((x) => x.id !== id);

export const accionesEtapa = {
  // Desde el informe, directo a una pregunta sin responder.
  infIr(el) {
    const s = activo();
    if (irA(s, el.dataset.etapa, el.dataset.a)) abrirPantalla();
    else this.etapaAbrir(el);
  },
  etapaAbrir(el) {
    const s = activo();
    const id = el.dataset.etapa;
    if (!irA(s, id, s.ui.pos?.[id])) irA(s, id, 'intro');
    abrirPantalla();
  },
  etapaSiguiente() {
    const s = activo();
    mover(s, etapaDe(s).id, 1);
    abrirPantalla();
  },
  // Vuelve a la pantalla anterior; si no hay historial, a la anterior del recorrido o al panel.
  etapaAtras() {
    dep.volver(() => {
      const s = activo();
      const etapa = etapaDe(s).id;
      if (pantallas(s, etapa)[0].id === pantallaDe(s).id) return dep.ir('panel');
      mover(s, etapa, -1);
      abrirPantalla();
    });
  },
  etapaSaltar(el) {
    irPantalla(el.dataset.a);
  },
  etapaSalir() {
    dep.ir('panel');
  },

  // Tu negocio
  // Elegir una opción pasa solo a la siguiente pregunta, aunque ya viniera marcada.
  etapaElegirOp(el) {
    const s = activo();
    const p = pantallaDe(s);
    s.ficha[el.dataset.k] = el.dataset.v;
    dep.commit(true);
    avanzarSolo(p);
  },
  etapaPropioComp: agregarPropio((s, t) => agregarCompetidor(s, t)),
  etapaQuitarComp: cambiar((s, d) => (s.ficha.competidores = sinId(s.ficha.competidores, d.id))),

  // Lo de afuera
  etapaEnt: cambiar((s, d) => alternarEntorno(s, d.dim, d.texto)),
  etapaPropioEnt: agregarPropio((s, t, d) => alternarEntorno(s, d.dim, t)),
  etapaQuitarEnt: cambiar((s, d) => (s.pestel.items = sinId(s.pestel.items, d.id))),
  etapaEfecto: cambiar((s, d) => (porId(s.pestel.items, d.id).val = Number(d.v))),
  etapaRiesgo: cambiar((s, d) => (s.porter.fuerzas[d.k].riesgo = Number(d.v))),
  etapaImpFuerza: cambiar((s, d) => (s.porter.fuerzas[d.k].imp = Number(d.v))),
  etapaClave: cambiar((s, d) => alternarClave(s, d.texto)),
  etapaPropioClave: agregarPropio((s, t) => alternarClave(s, t)),
  etapaNota: cambiar((s, d) => {
    const f = porId(s.mpc.factores, d.id);
    f.ratings = { ...f.ratings, [d.e]: Number(d.v) };
  }),
  etapaImpClave: cambiar((s, d) => (porId(s.mpc.factores, d.id).imp = Number(d.v))),

  // MEFE y MEFI
  etapaFactor: cambiar((s, d) => alternarFactor(s, d.m, d.tipo, d.texto, d.origen || null)),
  etapaPropioFactor: agregarPropio((s, t, d) => alternarFactor(s, d.m, d.tipo, t, null)),
  etapaImp: responder((s, d) => (porId(s[d.m].items, d.id).imp = Number(d.v))),
  etapaCal: responder((s, d) => (porId(s[d.m].items, d.id).cal = Number(d.v))),

  // Lo de adentro
  etapaPerfil: cambiar((s, d) => agregarPerfil(s, d.area, d.texto)),
  etapaPropioPerfil: agregarPropio((s, t, d) => agregarPerfil(s, d.area, t)),
  etapaQuitarPerfil: cambiar((s, d) => (s.perfil.items = sinId(s.perfil.items, d.id))),
  etapaPerfilVal: cambiar((s, d) => (porId(s.perfil.items, d.id).val = Number(d.v))),
  etapaCadena: cambiar((s, d) => (s.cadena.actividades[d.k] = { ...s.cadena.actividades[d.k], comp: d.v })),
  etapaRecurso: cambiar((s, d) => alternarRecurso(s, d.texto)),
  etapaPropioRecurso: agregarPropio((s, t) => alternarRecurso(s, t)),
  etapaVrio: cambiar((s, d) => (porId(s.vrio.items, d.id)[d.k] = d.v === 'si')),

  // «No sé»: borra la respuesta que hubiera (no suma en los cálculos) y la anota para el informe.
  etapaNoSe: (el) => {
    const s = activo();
    const nk = el.dataset.nk;
    if (noSabe(s, nk)) {
      marcarNoSe(s, nk, false);
      return dep.commit(true);
    }
    const p = pantallaDe(s);
    const antes = respondida(s, p);
    borrarRespuesta(s, nk);
    marcarNoSe(s, nk);
    dep.commit(true);
    if ((p.tipo === 'fac' || p.tipo === 'pref') && !antes) avanzarSolo(p);
  },

  // Tus opciones
  etapaComparar: cambiar((s, d) => {
    const c = porId(s.dafo.cruzado, d.id);
    if (s.estrategias.some((x) => x.id === c.est)) {
      s.estrategias = sinId(s.estrategias, c.est);
      delete c.est;
    } else if (c.texto.trim()) {
      c.est = uid();
      s.estrategias.push({ id: c.est, nombre: c.texto.replace(/[.\s]+$/, ''), nivel: '', origen: c.cuad });
    }
  }),
  etapaPropioEstrategia: agregarPropio((s, t) => s.estrategias.push({ id: uid(), nombre: t, nivel: '', origen: 'manual' })),
  etapaPref: responder((s, d) => marcar(s, d.clave, d.e, estrategiasMPEC(s))),
  etapaNinguna: responder((s, d) => ninguna(s, d.clave)),
  etapaModo(el) {
    const s = activo();
    s.mpec.modo = el.dataset.v;
    const id = el.dataset.v === 'numeros' ? 'influye' : pantallas(s, 'opciones').find((p) => p.tipo === 'pref')?.id;
    dep.commit(false);
    irPantalla(id);
  },
  etapaCerca: cambiar((s, d) => (s.mpec.vision = { ...s.mpec.vision, [d.e]: Number(d.v) })),
  etapaElegirIdea: cambiar((s, d) => (s.mpec.elegidas = [d.id])),
  etapaAfecta: cambiar((s, d) => (s.mpec.afecta[d.clave] = s.mpec.afecta[d.clave] !== true)),
  etapaPA: responder((s, d) => (s.mpec.pa[d.clave] = { ...s.mpec.pa[d.clave], [d.e]: Number(d.v) })),

  // Tu plan
  etapaArmar(el) {
    const s = activo();
    const it = nuevoItemPlan(el.dataset.id);
    s.plan.items.push(it);
    irPantalla(`objetivo:${it.id}`);
  },
};
