// Forma del estado de un diagnóstico y utilidades para leerlo y modificarlo por ruta.
import { uid } from './util.js';

export const VERSION_ESTADO = 1;

export const AREAS_INTERNAS = [
  { clave: 'operaciones', nombre: 'Producción y operaciones', sugerencias: ['Calidad de los productos o servicios', 'Capacidad para producir lo que piden los clientes', 'Costos de producción', 'Proveedores confiables', 'Estado de los equipos y herramientas'] },
  { clave: 'comercial', nombre: 'Comercialización', sugerencias: ['Conocimiento de los clientes', 'Precios frente a la competencia', 'Marca y reputación', 'Publicidad y redes sociales', 'Canales de venta'] },
  { clave: 'finanzas', nombre: 'Finanzas', sugerencias: ['Capital de trabajo disponible', 'Margen de ganancia', 'Acceso a crédito', 'Control de ingresos y gastos'] },
  { clave: 'personas', nombre: 'Personas', sugerencias: ['Experiencia del equipo', 'Motivación y clima laboral', 'Capacitación', 'Rotación del personal'] },
  { clave: 'gestion', nombre: 'Organización y gestión', sugerencias: ['Metas y planificación', 'Toma de decisiones', 'Orden administrativo y formalización', 'Uso de tecnología en la gestión'] },
];

export const DIMENSIONES = [
  { clave: 'P', nombre: 'Política', pregunta: '¿Qué decisiones del gobierno o de las autoridades afectan a tu negocio?', sugerencias: ['Apoyo del Estado a las pymes (subsidios, fondos concursables)', 'Estabilidad política y decisiones del gobierno', 'Relaciones con Perú y Bolivia (frontera y comercio)', 'Políticas de fomento al turismo y al comercio de la región'] },
  { clave: 'E', nombre: 'Económica', pregunta: '¿Cómo influye la situación económica en tus ventas y costos?', sugerencias: ['Ingresos y gasto de las familias', 'Inflación y costo de los insumos', 'Tipo de cambio (dólar, sol peruano)', 'Desempleo y disponibilidad de mano de obra', 'Compradores y turistas que cruzan desde Perú'] },
  { clave: 'S', nombre: 'Sociocultural', pregunta: '¿Qué cambios en las personas, sus gustos y costumbres te afectan?', sugerencias: ['Cambios en los gustos y hábitos de consumo', 'Crecimiento o envejecimiento de la población', 'Llegada de migrantes y cambios en la demanda', 'Costumbres locales de compra'] },
  { clave: 'T', nombre: 'Tecnológica', pregunta: '¿Qué tecnologías cambian cómo produces, vendes o te comunicas?', sugerencias: ['Ventas por redes sociales y marketplaces', 'Medios de pago digitales', 'Tecnología de producción al alcance de una pyme', 'Acceso a internet y conectividad'] },
  { clave: 'Eco', nombre: 'Ecológica', pregunta: '¿Qué del clima y el medioambiente influye en tu negocio?', sugerencias: ['Escasez de agua y sequía', 'Calor, radiación solar y clima del desierto', 'Riesgo de sismos y tsunamis', 'Exigencias de reciclaje y manejo de residuos'] },
  { clave: 'L', nombre: 'Legal', pregunta: '¿Qué leyes, permisos o normas debes cumplir?', sugerencias: ['Patente comercial y permisos municipales', 'Normas sanitarias y de seguridad laboral', 'Leyes laborales y tributarias para pymes', 'Normas de comercio exterior y aduanas'] },
];

export const RUBROS = [
  'Alimentos y bebidas (producción)', 'Restaurante, café o servicio de comida', 'Comercio minorista (tienda, almacén)', 'Turismo y hospedaje',
  'Agricultura y agroindustria', 'Servicios profesionales', 'Servicios personales (belleza, salud, bienestar)', 'Construcción y oficios',
  'Transporte y logística', 'Educación y capacitación', 'Tecnología y servicios digitales', 'Artesanía y manufactura', 'Otro',
];

export const COMUNAS = ['Arica', 'Camarones', 'Putre', 'General Lagos', 'Otra comuna o localidad'];

export const TRAMOS_VENTAS = [
  'Menos de $1 millón al mes', 'Entre $1 y $5 millones al mes', 'Entre $5 y $15 millones al mes', 'Más de $15 millones al mes', 'Prefiero no indicarlo',
];

export function fichaVacia() {
  return {
    negocio: '', emprendedor: '', rubro: '', comuna: 'Arica', inicio: '', trabajadores: '', ventas: '',
    descripcion: '', mision: '', vision: '', valores: '', objetivoDiagnostico: '',
    abell: { que: '', quien: '', como: '' },
    competidores: [],
  };
}

export function nuevoProyecto() {
  const ahora = new Date().toISOString();
  return {
    v: VERSION_ESTADO,
    id: uid(),
    creado: ahora,
    actualizado: ahora,
    ejemplo: false,
    ui: { modo: 'experto', pantalla: 'negocio', fin: false, etapa: '', pos: {} },
    ficha: fichaVacia(),
    pestel: { items: [] },
    porter: {
      fuerzas: Object.fromEntries(
        ['rivalidad', 'entrantes', 'sustitutos', 'proveedores', 'clientes'].map((k) => [k, { imp: 5, riesgo: null, nota: '' }]),
      ),
    },
    mpc: { factores: [] },
    mefe: { items: [] },
    perfil: {
      items: AREAS_INTERNAS.flatMap((a) =>
        a.sugerencias.slice(0, 3).map((t) => ({ id: uid(), area: a.clave, texto: t, val: null })),
      ),
    },
    cadena: { actividades: {}, horizontales: '', verticales: '' },
    vrio: { items: [] },
    mefi: { items: [] },
    dafo: { cruzado: [] },
    came: {},
    nose: {},
    estrategias: [],
    mpec: { seleccion: [], afecta: {}, pa: {}, elegidas: [], modo: '', vision: {} },
    plan: { items: [], implementacion: { organizativo: '', humano: '', cultura: '', control: '' } },
  };
}

const PROHIBIDAS = ['__proto__', 'constructor', 'prototype'];
const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Lo que termina dentro de atributos o cálculos solo puede tener estas formas.
const IDS = new Set(['id', 'est', 'estId', 'a', 'b', 'cuad', 'tipo', 'area', 'dim']);
const NUMEROS = new Set(['imp', 'cal', 'val', 'riesgo']);
const MAPAS_NUMERICOS = new Set(['ratings', 'pa', 'vision', 'ms']);
const TEXTOS = new Set(['texto', 'nombre', 'desc', 'nota']);
const LISTAS_DE_VALORES = new Set(['seleccion', 'elegidas', 'sus']);

const numero = (v) => (v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const seguro = (v) => String(v ?? '').replace(/[^A-Za-z0-9_:-]/g, '').slice(0, 80);

/** Limpia lo que venga de un archivo: un respaldo puede estar dañado o alterado. */
function limpiar(v, clave = '', numerico = false) {
  if (Array.isArray(v)) {
    const out = v.map((x) => limpiar(x, clave, numerico));
    return LISTAS_DE_VALORES.has(clave) ? out.map((x) => (x && typeof x === 'object' ? null : x)) : out.filter(esObjeto);
  }
  if (esObjeto(v)) {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      // «vision» es texto en la ficha y un mapa de números en la comparación.
      if (!PROHIBIDAS.includes(k)) out[k] = limpiar(x, k, numerico || (MAPAS_NUMERICOS.has(k) && esObjeto(x)));
    }
    return out;
  }
  if (numerico || NUMEROS.has(clave)) return numero(v);
  if (IDS.has(clave)) return v === null ? null : seguro(v);
  if (TEXTOS.has(clave)) return String(v ?? '');
  return v;
}

/** Deja cada parte con la forma esperada (lista, grupo o texto); lo que no calza se descarta. */
function forma(base, v) {
  if (Array.isArray(base)) return Array.isArray(v) ? v : base;
  if (esObjeto(base)) {
    if (!esObjeto(v)) return base;
    const out = { ...v };
    for (const k of Object.keys(base)) out[k] = forma(base[k], v[k]);
    return out;
  }
  if (typeof base === 'string') return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : base;
  if (typeof base === 'boolean') return typeof v === 'boolean' ? v : base;
  return v === undefined ? base : v;
}

// Cada elemento de una lista: qué campos tiene y de qué tipo son. Si un campo viene con otro tipo se vacía.
// Solo se agregan si faltan los que la app necesita para dibujar (ver IMPRESCINDIBLES).
const T = '';
const N = null; // número, sí/no o sin responder
const ACCION = { id: T, texto: T, responsable: T, fecha: T, recursos: T };
const ELEMENTOS = {
  'ficha.competidores': { id: T, nombre: T },
  'pestel.items': { id: T, dim: T, texto: T, val: N },
  'mpc.factores': { id: T, texto: T, imp: N, ratings: {} },
  'mefe.items': { id: T, tipo: T, texto: T, imp: N, cal: N },
  'mefi.items': { id: T, tipo: T, texto: T, imp: N, cal: N },
  'perfil.items': { id: T, area: T, texto: T, val: N },
  'vrio.items': { id: T, tipo: T, texto: T, v: N, r: N, i: N, o: N },
  'dafo.cruzado': { id: T, cuad: T, a: T, b: T, texto: T },
  estrategias: { id: T, nombre: T, nivel: T, origen: T },
  'plan.items': { id: T, estId: T, que: T, paraQue: T, como: T, meta: T, responsable: T, plazo: T, indicador: T, acciones: [ACCION] },
};
const IMPRESCINDIBLES = ['id', 'nombre', 'texto', 'ratings', 'acciones'];

const simple = (v) => (v === null || typeof v !== 'object' ? v : null);
const cadenaDe = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

function elemento(molde, x) {
  const out = { ...x };
  for (const [k, m] of Object.entries(molde)) {
    if (!(k in out) && !IMPRESCINDIBLES.includes(k)) continue;
    if (Array.isArray(m)) out[k] = (Array.isArray(out[k]) ? out[k] : []).filter(esObjeto).map((y) => elemento(m[0], y));
    else if (esObjeto(m)) out[k] = esObjeto(out[k]) ? out[k] : {};
    else if (m === T) out[k] = out[k] === null && k !== 'id' ? null : cadenaDe(out[k]);
    else out[k] = out[k] === undefined ? null : simple(out[k]);
  }
  if (!out.id) out.id = uid();
  return out;
}

const mapa = (v, valor) => Object.fromEntries(Object.entries(esObjeto(v) ? v : {}).map(([k, x]) => [k, valor(x)]));

/** Repasa lo que hay dentro de listas y mapas, para que un archivo alterado no rompa ninguna pantalla. */
function ordenarContenido(p) {
  for (const [ruta, molde] of Object.entries(ELEMENTOS)) {
    const segs = ruta.split('.');
    const ultimo = segs.pop();
    const padre = segs.reduce((o, k) => o[k], p);
    padre[ultimo] = (Array.isArray(padre[ultimo]) ? padre[ultimo] : []).filter(esObjeto).map((x) => elemento(molde, x));
  }
  // Un factor sin un tipo válido no cuenta en ninguna matriz y rompería el informe.
  p.mefe.items = p.mefe.items.filter((x) => x.tipo === 'O' || x.tipo === 'A');
  p.mefi.items = p.mefi.items.filter((x) => x.tipo === 'F' || x.tipo === 'D');
  p.came = mapa(p.came, cadenaDe);
  p.cadena.actividades = mapa(p.cadena.actividades, (a) => mapa(a, cadenaDe));
  p.cadena.horizontales = cadenaDe(p.cadena.horizontales);
  p.cadena.verticales = cadenaDe(p.cadena.verticales);
  p.plan.implementacion = mapa(p.plan.implementacion, cadenaDe);
  p.mpec.afecta = mapa(p.mpec.afecta, simple);
  p.mpec.pa = mapa(p.mpec.pa, (f) => mapa(f, numero));
  p.mpec.vision = mapa(p.mpec.vision, numero);
  p.mpec.modo = cadenaDe(p.mpec.modo);
  for (const k of ['seleccion', 'elegidas']) p.mpec[k] = (Array.isArray(p.mpec[k]) ? p.mpec[k] : []).filter((x) => typeof x === 'string');
  if ('encuesta' in p) {
    const e = esObjeto(p.encuesta) ? p.encuesta : {};
    p.encuesta = {
      ...e,
      ...Object.fromEntries(['codigo', 'problemas', 'cambios', 'ayuda'].filter((k) => k in e).map((k) => [k, cadenaDe(e[k])])),
    };
    if ('sus' in e) p.encuesta.sus = Array.isArray(e.sus) ? e.sus.map(numero) : [];
    if ('partes' in e) p.encuesta.partes = mapa(e.partes, (x) => x === true);
  }
  if ('uso' in p) {
    const u = esObjeto(p.uso) ? p.uso : {};
    p.uso = { ...u, ...('ms' in u ? { ms: mapa(u.ms, (x) => numero(x) || 0) } : {}), ...('atras' in u ? { atras: numero(u.atras) || 0 } : {}) };
  }
  for (const k of Object.keys(p.ficha)) {
    if (k !== 'abell' && k !== 'competidores') p.ficha[k] = cadenaDe(p.ficha[k]);
  }
  p.ficha.abell = mapa(p.ficha.abell, cadenaDe);
  return p;
}

/** Completa campos que falten (por si se importa un respaldo de una versión anterior). */
export function migrar(entrada) {
  const limpio = limpiar(entrada);
  const base = nuevoProyecto();
  const raw = forma({ ...base, perfil: { items: [] } }, limpio);
  if (limpio.perfil === undefined) raw.perfil = base.perfil;
  raw.id = seguro(limpio.id) || base.id;
  raw.porter = { fuerzas: Object.fromEntries(Object.entries(base.porter.fuerzas).map(([k, f]) => [k, forma(f, raw.porter.fuerzas[k])])) };
  const p = { ...base, ...raw };
  p.ficha = { ...base.ficha, ...(raw.ficha || {}), abell: { ...base.ficha.abell, ...(raw.ficha?.abell || {}) } };
  p.porter = { fuerzas: { ...base.porter.fuerzas, ...(raw.porter?.fuerzas || {}) } };
  p.mpec = { ...base.mpec, ...(raw.mpec || {}) };
  p.plan = { ...base.plan, ...(raw.plan || {}), implementacion: { ...base.plan.implementacion, ...(raw.plan?.implementacion || {}) } };
  p.dafo = { cruzado: raw.dafo?.cruzado || [] };
  p.cadena = { ...base.cadena, ...(raw.cadena || {}) };
  p.ui = { ...base.ui, ...(raw.ui || {}) };
  p.v = VERSION_ESTADO;
  return ordenarContenido(p);
}

/* ---- acceso por ruta: "pestel.items.@abc.val" ( @id busca por id en un arreglo ) ---- */

function paso(obj, seg) {
  if (PROHIBIDAS.includes(seg)) return undefined;
  if (Array.isArray(obj) && seg.startsWith('@')) return obj.find((x) => x.id === seg.slice(1));
  return obj?.[seg];
}

export function leer(obj, ruta) {
  return ruta.split('.').reduce((o, s) => paso(o, s), obj);
}

export function escribir(obj, ruta, valor) {
  const segs = ruta.split('.');
  const ultimo = segs.pop();
  if ([...segs, ultimo].some((x) => PROHIBIDAS.includes(x))) return false;
  let padre = obj;
  for (const seg of segs) {
    let sig = paso(padre, seg);
    if ((sig === undefined || sig === null) && !Array.isArray(padre) && padre && typeof padre === 'object') {
      sig = {};
      padre[seg] = sig; // crea objetos intermedios (por ejemplo ratings o pa)
    }
    padre = sig;
    if (padre === undefined || padre === null) return false;
  }
  if (Array.isArray(padre) && ultimo.startsWith('@')) {
    const i = padre.findIndex((x) => x.id === ultimo.slice(1));
    if (i < 0) return false;
    padre[i] = valor;
    return true;
  }
  padre[ultimo] = valor;
  return true;
}

export function quitarDeLista(lista, id) {
  const i = lista.findIndex((x) => x.id === id);
  if (i >= 0) lista.splice(i, 1);
}

export function empresasMPC(s) {
  const yo = { id: 'yo', nombre: s.ficha.negocio?.trim() || 'Mi negocio' };
  const otros = (s.ficha.competidores || []).filter((c) => c.nombre?.trim()).map((c) => ({ id: c.id, nombre: c.nombre.trim() }));
  return [yo, ...otros];
}
