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
    estrategias: [],
    mpec: { seleccion: [], afecta: {}, pa: {}, elegidas: [], modo: '', vision: {} },
    plan: { items: [], implementacion: { organizativo: '', humano: '', cultura: '', control: '' } },
  };
}

/** Completa campos que falten (por si se importa un respaldo de una versión anterior). */
export function migrar(raw) {
  const base = nuevoProyecto();
  const p = { ...base, ...raw };
  p.ficha = { ...base.ficha, ...(raw.ficha || {}), abell: { ...base.ficha.abell, ...(raw.ficha?.abell || {}) } };
  p.porter = { fuerzas: { ...base.porter.fuerzas, ...(raw.porter?.fuerzas || {}) } };
  p.mpec = { ...base.mpec, ...(raw.mpec || {}) };
  p.plan = { ...base.plan, ...(raw.plan || {}), implementacion: { ...base.plan.implementacion, ...(raw.plan?.implementacion || {}) } };
  p.dafo = { cruzado: raw.dafo?.cruzado || [] };
  p.cadena = { ...base.cadena, ...(raw.cadena || {}) };
  p.ui = { ...base.ui, ...(raw.ui || {}) };
  p.v = VERSION_ESTADO;
  return p;
}

/* ---- acceso por ruta: "pestel.items.@abc.val" ( @id busca por id en un arreglo ) ---- */

function paso(obj, seg) {
  if (Array.isArray(obj) && seg.startsWith('@')) return obj.find((x) => x.id === seg.slice(1));
  return obj?.[seg];
}

export function leer(obj, ruta) {
  return ruta.split('.').reduce((o, s) => paso(o, s), obj);
}

export function escribir(obj, ruta, valor) {
  const segs = ruta.split('.');
  const ultimo = segs.pop();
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
