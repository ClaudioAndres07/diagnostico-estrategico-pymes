// Recorrido por etapas: cinco etapas que agrupan los 14 pasos, y las pantallas de cada una
// (un tema por pantalla). Todo escribe en el mismo estado que usa la vista de pasos.
import { CON_CAME, CON_PLAN, enRecorrido, PASOS, progreso, estrategiasMPEC } from './progreso.js';
import { contestada, factoresPregunta } from './preguntas.js';
import { AREAS_INTERNAS, DIMENSIONES, empresasMPC } from './estado.js';
import { FUERZAS, TODAS_ACTIVIDADES, vrio } from './matrices.js';
import { CUADRANTES, GRUPOS_CAME, candidatosMEFE, candidatosMEFI, factoresDAFO, factoresMPEC } from './derivar.js';
import { objetivoTexto } from './plan.js';
import { noSabe } from './pendientes.js';
import { uid, texto } from './util.js';

const TODAS_LAS_ETAPAS = [
  { id: 'negocio', nombre: 'Tu negocio', sub: 'Quién eres y a quién vendes', tecnico: 'Ficha del negocio', pasos: ['ficha'] },
  { id: 'afuera', nombre: 'Lo de afuera', sub: 'Entorno y competencia', tecnico: 'PESTEL, Porter, competidores y MEFE', pasos: ['pestel', 'porter', 'mpc', 'mefe'] },
  { id: 'adentro', nombre: 'Lo de adentro', sub: 'En qué eres fuerte y en qué no', tecnico: 'Áreas, cadena de valor, VRIO y MEFI', pasos: ['perfil', 'cadena', 'recursos', 'mefi'] },
  { id: 'opciones', nombre: 'Tus opciones', sub: 'Estrategias posibles y cuál conviene', tecnico: 'DAFO, CAME y MPEC', pasos: ['dafo', 'came', 'mpec'] },
  { id: 'plan', nombre: 'Tu plan', sub: 'Qué hacer primero y tu informe', tecnico: 'Plan de acción e informe', pasos: ['plan', 'informe'] },
];

export const ETAPAS = (CON_PLAN
  ? TODAS_LAS_ETAPAS
  : TODAS_LAS_ETAPAS.filter((e) => e.id !== 'plan').map((e) => (e.id === 'opciones' ? { ...e, sub: 'Estrategias que te proponemos', tecnico: 'DAFO, MPEC e informe', pasos: [...e.pasos, 'informe'] } : e))
).map((e) => ({ ...e, pasos: e.pasos.filter(enRecorrido) }));

/** 'listo', 'en-curso' o 'pendiente', más el primer paso que falta y los minutos que quedan. */
export function estadoEtapa(s, etapa, pr = progreso(s)) {
  // El informe se arma solo: no cuenta para dar la etapa por lista.
  const pasos = etapa.pasos.filter((id) => id !== 'informe');
  const faltan = pasos.filter((id) => pr[id].estado !== 'completo');
  const estado = !faltan.length ? 'listo' : pasos.some((id) => pr[id].estado !== 'vacio') ? 'en-curso' : 'pendiente';
  return { estado, sigue: faltan[0] || etapa.pasos[etapa.pasos.length - 1], minutos: PASOS.filter((p) => faltan.includes(p.id)).reduce((a, p) => a + p.min, 0) };
}

export const MAX_FACTORES_POR_TIPO = 10;
export const MAX_CLAVES = 6;
export const MAX_COMPETIDORES = 3;

const MIN = {
  intro: 0.2, txt: 0.6, ops: 0.2, datos: 1, proposito: 1.5, comp: 0.7,
  pes: 0.8, por: 0.5, claves: 0.7, cla: 0.6, elegir: 1.5, fac: 0.35,
  area: 0.8, act: 0.6, eslabones: 1, recursos: 1.2, rec: 0.6,
  cruce: 2, lista: 2, came: 2, vision: 1, cerca: 0.5, pref: 0.3, influye: 1.5, mpec: 0.5,
  estrategia: 0.5, objetivo: 3, meta: 2, acciones: 4, impl: 2, repaso: 0,
};

const hay = (v) => v !== null && v !== undefined;
const T = (v) => !!texto(v);
const competidores = (s) => empresasMPC(s).length > 1;
const intro = (bloque) => ({ id: 'intro', tipo: 'intro', bloque });
const repaso = { id: 'repaso', tipo: 'repaso', bloque: 'Repaso' };

/** Numera las pantallas de un mismo grupo (1 de 6, 2 de 6…). */
const serie = (lista, fn) => lista.map((x, i) => ({ ...fn(x), n: i + 1, de: lista.length }));

const pantallasMatriz = (s, m, bloque) => [
  { id: 'elegir', tipo: 'elegir', m, bloque },
  ...serie(s[m].items, (it) => ({ id: `fac:${it.id}`, tipo: 'fac', m, clave: it.id, factor: it.tipo, bloque })),
];

/** ¿Hay material suficiente para empezar a cruzar (algo interno y algo externo)? */
export function hayCruce(s) {
  const f = factoresDAFO(s);
  return f.F.length + f.D.length > 0 && f.O.length + f.A.length > 0;
}

export const alternativas = (s) => s.estrategias.filter((e) => T(e.nombre));

/** Factores de la MPEC, los de más peso primero. */
export const factoresDecision = (s) => [...factoresMPEC(s)].sort((a, b) => b.peso - a.peso);

const PANTALLAS = {
  negocio: (s) => [
    intro('Tu negocio'),
    { id: 'nombre', tipo: 'txt', clave: 'negocio', bloque: 'Lo básico' },
    { id: 'rubro', tipo: 'ops', clave: 'rubro', bloque: 'Lo básico' },
    { id: 'comuna', tipo: 'ops', clave: 'comuna', bloque: 'Lo básico' },
    ...serie(['que', 'quien', 'como'], (k) => ({ id: k, tipo: 'txt', clave: k, bloque: 'A quién y qué' })),
    { id: 'comp', tipo: 'comp', bloque: 'Competencia' },
    { id: 'datos', tipo: 'datos', bloque: 'Si quieres agregar' },
    { id: 'proposito', tipo: 'proposito', bloque: 'Si quieres agregar' },
    repaso,
  ],
  afuera: (s) => [
    intro('Lo de afuera'),
    ...serie(DIMENSIONES, (d) => ({ id: `pes:${d.clave}`, tipo: 'pes', clave: d.clave, bloque: 'Entorno' })),
    ...serie(FUERZAS, (k) => ({ id: `por:${k}`, tipo: 'por', clave: k, bloque: 'Tu industria' })),
    { id: 'comp', tipo: 'comp', bloque: 'Competencia' },
    ...(competidores(s)
      ? [{ id: 'claves', tipo: 'claves', bloque: 'Competencia' }, ...serie(s.mpc.factores, (f) => ({ id: `cla:${f.id}`, tipo: 'cla', clave: f.id, bloque: 'Competencia' }))]
      : []),
    ...pantallasMatriz(s, 'mefe', 'Lo más importante'),
    repaso,
  ],
  adentro: (s) => [
    intro('Lo de adentro'),
    ...serie(AREAS_INTERNAS, (a) => ({ id: `area:${a.clave}`, tipo: 'area', clave: a.clave, bloque: 'Áreas del negocio' })),
    ...serie(TODAS_ACTIVIDADES, (a) => ({ id: `act:${a.clave}`, tipo: 'act', clave: a.clave, bloque: 'Cómo trabajas' })),
    { id: 'eslabones', tipo: 'eslabones', bloque: 'Cómo trabajas' },
    { id: 'recursos', tipo: 'recursos', bloque: 'Lo que tienes' },
    ...serie(s.vrio.items.filter((i) => T(i.texto)), (i) => ({ id: `rec:${i.id}`, tipo: 'rec', clave: i.id, bloque: 'Lo que tienes' })),
    ...pantallasMatriz(s, 'mefi', 'Lo más importante'),
    repaso,
  ],
  opciones: (s) => {
    if (!hayCruce(s)) return [intro('Tus opciones')];
    const f = factoresDAFO(s);
    const came = CON_CAME ? GRUPOS_CAME.filter((g) => f[g.clave].length) : [];
    const comparar = alternativas(s).length >= 2;
    const mpecs = comparar ? factoresDecision(s).filter((x) => s.mpec.afecta[x.clave] === true) : [];
    const numeros = s.mpec.modo === 'numeros';
    const preguntas = numeros
      ? [{ id: 'influye', tipo: 'influye', bloque: 'Cuál conviene' }, ...serie(mpecs, (x) => ({ id: `mpec:${x.clave}`, tipo: 'mpec', clave: x.clave, bloque: 'Cuál conviene' }))]
      : serie(factoresPregunta(s), (x) => ({ id: `pref:${x.clave}`, tipo: 'pref', clave: x.clave, bloque: 'Cuál conviene' }));
    return [
      intro('Tus opciones'),
      { id: 'vision', tipo: 'vision', bloque: 'Ideas' },
      ...serie(CUADRANTES, (q) => ({ id: `cruce:${q.clave}`, tipo: 'cruce', clave: q.clave, bloque: 'Ideas' })),
      { id: 'lista', tipo: 'lista', bloque: 'Ideas' },
      ...serie(came, (g) => ({ id: `came:${g.clave}`, tipo: 'came', clave: g.clave, bloque: 'Acciones' })),
      ...(comparar && T(s.ficha.vision) ? [{ id: 'cerca', tipo: 'cerca', bloque: 'Cuál conviene' }] : []),
      ...(comparar ? preguntas : []),
      repaso,
    ];
  },
  plan: (s) => {
    if (!alternativas(s).length && !s.plan.items.length) return [intro('Tu plan')];
    return [
      intro('Tu plan'),
      { id: 'estrategia', tipo: 'estrategia', bloque: 'Qué vas a hacer' },
      ...s.plan.items.flatMap((p, i) => [
        { id: `objetivo:${p.id}`, tipo: 'objetivo', clave: p.id, bloque: 'Objetivo' },
        { id: `meta:${p.id}`, tipo: 'meta', clave: p.id, bloque: 'Meta' },
        { id: `acciones:${p.id}`, tipo: 'acciones', clave: p.id, bloque: 'Primeras acciones' },
      ].map((x) => (s.plan.items.length > 1 ? { ...x, n: i + 1, de: s.plan.items.length } : x))),
      { id: 'impl', tipo: 'impl', bloque: 'Para que funcione' },
      repaso,
    ];
  },
};

export const pantallas = (s, etapa) => PANTALLAS[etapa](s);

export function actual(s, etapa) {
  const lista = pantallas(s, etapa);
  return lista.find((p) => p.id === s.ui?.pos?.[etapa]) || lista[0];
}

export function irA(s, etapa, id) {
  if (!pantallas(s, etapa).some((p) => p.id === id)) return false;
  s.ui = { ...s.ui, etapa, pos: { ...s.ui?.pos, [etapa]: id } };
  return true;
}

export function mover(s, etapa, delta) {
  const lista = pantallas(s, etapa);
  const i = lista.findIndex((p) => p.id === actual(s, etapa).id);
  return irA(s, etapa, lista[Math.max(0, Math.min(lista.length - 1, i + delta))].id);
}

export function respondida(s, p) {
  switch (p.tipo) {
    case 'txt':
      return T(p.clave === 'negocio' ? s.ficha.negocio : s.ficha.abell[p.clave]);
    case 'ops':
      return T(s.ficha[p.clave]);
    case 'datos':
      return ['emprendedor', 'inicio', 'trabajadores', 'ventas', 'descripcion'].some((k) => T(String(s.ficha[k] ?? '')));
    case 'proposito':
      return ['mision', 'vision', 'valores', 'objetivoDiagnostico'].some((k) => T(s.ficha[k]));
    case 'pes': {
      const items = s.pestel.items.filter((i) => i.dim === p.clave);
      return items.length > 0 && items.every((i) => hay(i.val) || noSabe(s, `pes:${i.id}`));
    }
    case 'por':
      return hay(s.porter.fuerzas[p.clave].riesgo) || noSabe(s, `por:${p.clave}`);
    case 'comp':
      return competidores(s);
    case 'claves':
      return s.mpc.factores.length > 0;
    case 'cla': {
      const f = s.mpc.factores.find((x) => x.id === p.clave);
      return !!f && empresasMPC(s).every((e) => hay(f.ratings?.[e.id]) || noSabe(s, `cla:${f.id}:${e.id}`));
    }
    case 'elegir':
      return s[p.m].items.length > 0;
    case 'fac': {
      const it = s[p.m].items.find((x) => x.id === p.clave);
      return !!it && ((hay(it.imp) && hay(it.cal)) || noSabe(s, `fac:${it.id}`));
    }
    case 'area': {
      const items = s.perfil.items.filter((i) => i.area === p.clave && T(i.texto));
      return items.length > 0 && items.every((i) => hay(i.val) || noSabe(s, `area:${i.id}`));
    }
    case 'act':
      return !!s.cadena.actividades[p.clave]?.comp || noSabe(s, `act:${p.clave}`);
    case 'eslabones':
      return T(s.cadena.horizontales) || T(s.cadena.verticales);
    case 'recursos':
      return s.vrio.items.some((i) => T(i.texto));
    case 'rec': {
      const it = s.vrio.items.find((x) => x.id === p.clave);
      return !!it && (vrio(it).completa || ['v', 'r', 'i', 'o'].some((k) => noSabe(s, `vrio:${it.id}:${k}`)));
    }
    case 'cruce':
      return s.dafo.cruzado.some((x) => x.cuad === p.clave && T(x.texto));
    case 'lista':
      return alternativas(s).length >= 2;
    case 'came':
      return factoresDAFO(s)[p.clave].some((x) => T(s.came[x.id]));
    case 'vision':
      return T(s.ficha.vision);
    case 'cerca':
      return estrategiasMPEC(s).every((e) => hay(s.mpec.vision?.[e.id]));
    case 'pref':
      return contestada(s, p.clave, estrategiasMPEC(s)) || noSabe(s, `pref:${p.clave}`);
    case 'influye':
      return factoresDecision(s).some((x) => s.mpec.afecta[x.clave] === true);
    case 'mpec':
      return estrategiasMPEC(s).every((e) => hay(s.mpec.pa[p.clave]?.[e.id]));
    case 'estrategia':
      return s.plan.items.length > 0;
    case 'objetivo':
    case 'meta':
    case 'acciones': {
      const it = s.plan.items.find((x) => x.id === p.clave);
      if (!it) return false;
      if (p.tipo === 'objetivo') return T(objetivoTexto(it));
      if (p.tipo === 'meta') return T(it.meta);
      return it.acciones.some((a) => T(a.texto) && T(a.responsable));
    }
    case 'impl':
      return Object.values(s.plan.implementacion).some(T);
    default:
      return true;
  }
}

/** Minutos que faltan desde la pantalla `desde`, contando las que aparecerán al ir eligiendo. */
export function minutos(s, etapa, desde = 0) {
  const resto = pantallas(s, etapa).slice(desde);
  const tiene = (tipo) => resto.some((p) => p.tipo === tipo);
  let m = resto.filter((p) => p.tipo === 'intro' || !respondida(s, p)).reduce((a, p) => a + MIN[p.tipo], 0);
  if (etapa === 'afuera') {
    if (tiene('comp') && !s.mpc.factores.length) m += (competidores(s) ? 0 : MIN.claves) + 4 * MIN.cla;
    if (tiene('elegir') && !s.mefe.items.length) m += 8 * MIN.fac;
  }
  if (etapa === 'adentro') {
    if (tiene('recursos') && !s.vrio.items.length) m += 4 * MIN.rec;
    if (tiene('elegir') && !s.mefi.items.length) m += 8 * MIN.fac;
  }
  if (etapa === 'opciones') {
    const comparacion = s.mpec.modo === 'numeros' ? MIN.influye + 8 * MIN.mpec : 8 * MIN.pref;
    if (!hayCruce(s)) m = MIN.vision + 4 * MIN.cruce + MIN.lista + (CON_CAME ? 4 * MIN.came : 0) + comparacion;
    else if (tiene('lista') && alternativas(s).length < 2) m += comparacion;
    else if (tiene('influye') && !tiene('mpec')) m += 8 * MIN.mpec;
  }
  if (etapa === 'plan' && !s.plan.items.length && !tiene('objetivo')) m += MIN.objetivo + MIN.meta + MIN.acciones;
  return m ? Math.max(1, Math.round(m)) : 0;
}

export function avance(s, etapa) {
  const lista = pantallas(s, etapa);
  const i = lista.findIndex((p) => p.id === actual(s, etapa).id);
  return { pct: lista.length > 1 ? Math.round((i / (lista.length - 1)) * 100) : 0, minutos: minutos(s, etapa, i) };
}

const igual = (a, b) => texto(a).toLowerCase() === texto(b).toLowerCase();

/** Agrega el elemento si no está y lo quita si ya estaba. */
function alternar(lista, coincide, nuevo, tope = Infinity, contar = () => lista.length) {
  const i = lista.findIndex(coincide);
  if (i >= 0) lista.splice(i, 1);
  else if (contar() < tope) lista.push(nuevo());
}

/** Elige o quita un factor del entorno de una dimensión. */
export function alternarEntorno(s, dim, t) {
  const limpio = texto(t).slice(0, 140);
  if (limpio) alternar(s.pestel.items, (x) => x.dim === dim && igual(x.texto, limpio), () => ({ id: uid(), dim, texto: limpio, val: null }));
}

export function agregarCompetidor(s, nombre) {
  const limpio = texto(nombre).slice(0, 60);
  s.ficha.competidores = s.ficha.competidores.filter((c) => texto(c.nombre));
  if (limpio && s.ficha.competidores.length < MAX_COMPETIDORES && !s.ficha.competidores.some((c) => igual(c.nombre, limpio))) s.ficha.competidores.push({ id: uid(), nombre: limpio });
}

/** Elige o quita un factor clave para comparar con la competencia. */
export function alternarClave(s, t) {
  const limpio = texto(t).slice(0, 100);
  if (limpio) alternar(s.mpc.factores, (x) => igual(x.texto, limpio), () => ({ id: uid(), texto: limpio, imp: 6, ratings: {} }), MAX_CLAVES);
}

/** Agrega una variable a un área del negocio (si no estaba). */
export function agregarPerfil(s, area, t) {
  const limpio = texto(t).slice(0, 140);
  if (limpio && !s.perfil.items.some((x) => x.area === area && igual(x.texto, limpio))) s.perfil.items.push({ id: uid(), area, texto: limpio, val: null });
}

/** Elige o quita un recurso o capacidad. */
export function alternarRecurso(s, t) {
  const limpio = texto(t).slice(0, 140);
  if (limpio) alternar(s.vrio.items, (x) => igual(x.texto, limpio), () => ({ id: uid(), tipo: '', texto: limpio, v: null, r: null, i: null, o: null }));
}

/** Lo que se puede llevar a la MEFE o la MEFI: lo ya elegido y lo que salió de los análisis. */
export function opcionesMatriz(s, m) {
  const elegidos = s[m].items.map((i) => ({ texto: i.texto, tipo: i.tipo, origen: i.origen, elegido: true }));
  const candidatos = m === 'mefe' ? candidatosMEFE(s) : candidatosMEFI(s);
  const resto = candidatos
    .filter((c) => !elegidos.some((e) => igual(e.texto, c.texto)))
    .map((c) => ({ texto: c.texto, tipo: c.tipo, origen: c.origen, elegido: false }));
  return [...elegidos, ...resto];
}

export function alternarFactor(s, m, tipo, t, origen = null) {
  const limpio = texto(t).slice(0, 160);
  if (!limpio) return;
  const lista = s[m].items;
  alternar(lista, (x) => x.tipo === tipo && igual(x.texto, limpio), () => ({ id: uid(), tipo, texto: limpio, imp: null, cal: null, origen }), MAX_FACTORES_POR_TIPO, () => lista.filter((x) => x.tipo === tipo).length);
}
