// Recorrido guiado de la ruta rápida: una pregunta por pantalla. Todo es puro y sin IA.
// Este módulo solo decide qué pantalla toca y cómo se guardan las respuestas en el mismo
// estado que usa la vista experta, así que ambos modos comparten los datos y los cálculos.
import { matrizFactores } from './matrices.js';
import { candidatosMEFE, candidatosMEFI } from './derivar.js';
import { sugerenciasDeRubro } from './sugerencias.js';
import { uid, texto } from './util.js';

export const MAX_POR_TIPO = 5;

/** Importancia en tres niveles. El motor sigue recibiendo 1 a 10 y normaliza los pesos. */
export const NIVELES_IMP = [
  { v: 3, t: 'Poco importante', d: 'Influye, pero no cambia mucho mis resultados' },
  { v: 6, t: 'Importante', d: 'Influye bastante en mis resultados' },
  { v: 9, t: 'Muy importante', d: 'Puede definir si me va bien o mal' },
];

export const TIPOS = {
  O: { matriz: 'mefe', nombre: 'oportunidad', plural: 'oportunidades' },
  A: { matriz: 'mefe', nombre: 'amenaza', plural: 'amenazas' },
  F: { matriz: 'mefi', nombre: 'fortaleza', plural: 'fortalezas' },
  D: { matriz: 'mefi', nombre: 'debilidad', plural: 'debilidades' },
};

/** Opciones de calificación, con palabras simples. Los valores son los del material del ramo. */
export const OPCIONES_CAL = {
  O: { pregunta: '¿Qué tan bien aprovecha hoy tu negocio esta oportunidad?', op: [[4, 'Responde muy bien'], [3, 'Sobre el promedio'], [2, 'En el promedio'], [1, 'Responde mal']] },
  A: { pregunta: '¿Qué tan bien enfrenta hoy tu negocio esta amenaza?', op: [[4, 'Responde muy bien'], [3, 'Sobre el promedio'], [2, 'En el promedio'], [1, 'Responde mal']] },
  F: { pregunta: '¿Qué tan fuerte es esta fortaleza?', op: [[4, 'Fortaleza mayor'], [3, 'Fortaleza menor']] },
  D: { pregunta: '¿Qué tan seria es esta debilidad?', op: [[2, 'Debilidad menor'], [1, 'Debilidad mayor']] },
};

const MIN = { negocio: 0.3, rubro: 0.2, comuna: 0.2, descripcion: 0.7, objetivo: 0.5, sel: 1, fac: 0.4, resultado: 0 };

export function iniciarGuia(s) {
  s.ui = { modo: 'guiado', pantalla: 'negocio', fin: false };
}

const itemsDe = (s, tipo) => s[TIPOS[tipo].matriz].items.filter((i) => i.tipo === tipo);

/** Lista de pantallas en orden. Depende de los factores que la persona haya elegido. */
export function pantallas(s) {
  const lista = [
    { id: 'negocio', tipo: 'texto', bloque: 'Tu negocio' },
    { id: 'rubro', tipo: 'rubro', bloque: 'Tu negocio' },
    { id: 'comuna', tipo: 'comuna', bloque: 'Tu negocio' },
    { id: 'descripcion', tipo: 'texto', bloque: 'Tu negocio' },
    { id: 'objetivo', tipo: 'texto', bloque: 'Tu negocio' },
  ];
  for (const [bloque, tipos] of [['Lo de afuera', ['O', 'A']], ['Lo de adentro', ['F', 'D']]]) {
    for (const t of tipos) lista.push({ id: `sel:${t}`, tipo: 'sel', factor: t, bloque });
    for (const t of tipos) for (const it of itemsDe(s, t)) lista.push({ id: `fac:${it.id}`, tipo: 'factor', factor: t, itemId: it.id, bloque });
  }
  lista.push({ id: 'resultado', tipo: 'resultado', bloque: 'Resultado' });
  return lista;
}

export function pantallaActual(s) {
  const lista = pantallas(s);
  return lista.find((p) => p.id === s.ui?.pantalla) || lista[0];
}

export function ir(s, id) {
  const p = pantallas(s).find((x) => x.id === id);
  if (!p) return false;
  s.ui = { ...s.ui, pantalla: id, fin: s.ui?.fin || id === 'resultado' };
  return true;
}

export function siguiente(s) {
  const lista = pantallas(s);
  const i = lista.findIndex((p) => p.id === pantallaActual(s).id);
  return ir(s, lista[Math.min(i + 1, lista.length - 1)].id);
}

export function anterior(s) {
  const lista = pantallas(s);
  const i = lista.findIndex((p) => p.id === pantallaActual(s).id);
  return ir(s, lista[Math.max(i - 1, 0)].id);
}

/** Número de pregunta, total y minutos que faltan (aproximados). */
export function avance(s) {
  const lista = pantallas(s);
  const i = lista.findIndex((p) => p.id === pantallaActual(s).id);
  const preguntas = lista.filter((p) => p.tipo !== 'resultado');
  const restante = lista.slice(i).reduce((a, p) => a + (p.tipo === 'sel' ? MIN.sel : MIN[p.tipo === 'factor' ? 'fac' : p.id] ?? 0.5), 0);
  return { n: Math.min(i + 1, preguntas.length), total: preguntas.length, minutos: Math.max(1, Math.round(restante)), enResultado: lista[i].tipo === 'resultado' };
}

/** Texto de la pregunta de una pantalla de texto. */
export const PREGUNTAS_TEXTO = {
  negocio: { titulo: '¿Cómo se llama tu negocio?', ayuda: 'Si todavía no tiene nombre, escribe cómo lo llamas tú.', ruta: 'ficha.negocio', ph: 'Ej.: Panadería La Esquina', una: true, obligatoria: true },
  descripcion: { titulo: '¿Qué vendes y a quién?', ayuda: 'Con pocas palabras basta. Esto ayuda a entender tu negocio.', ruta: 'ficha.descripcion', ph: 'Ej.: Vendo pan y pasteles a familias del barrio y por encargo.', obligatoria: false },
  objetivo: { titulo: '¿Para qué quieres hacer este diagnóstico?', ayuda: 'Es opcional. Puedes dejarlo en blanco.', ruta: 'ficha.objetivoDiagnostico', ph: 'Ej.: Decidir si conviene abrir un segundo local.', obligatoria: false },
};

/** ¿Se puede avanzar de verdad (hay respuesta) o es un «saltar por ahora»? */
export function respondida(s, p) {
  switch (p.tipo) {
    case 'texto':
      return !!texto(leerRuta(s, PREGUNTAS_TEXTO[p.id].ruta));
    case 'rubro':
      return !!texto(s.ficha.rubro);
    case 'comuna':
      return !!texto(s.ficha.comuna);
    case 'sel':
      return itemsDe(s, p.factor).length > 0;
    case 'factor': {
      const it = buscar(s, p.itemId);
      return !!it && it.imp !== null && it.imp !== undefined && it.cal !== null && it.cal !== undefined;
    }
    default:
      return true;
  }
}

/** Una pregunta obligatoria sin respuesta no deja avanzar. */
export function puedeAvanzar(s, p) {
  if (p.tipo === 'texto' && PREGUNTAS_TEXTO[p.id].obligatoria) return respondida(s, p);
  if (p.tipo === 'rubro') return respondida(s, p);
  return true;
}

function leerRuta(s, ruta) {
  return ruta.split('.').reduce((o, k) => o?.[k], s);
}

export function buscar(s, itemId) {
  return [...s.mefe.items, ...s.mefi.items].find((i) => i.id === itemId) || null;
}

/* ---- factores ---- */

const igual = (a, b) => texto(a).toLowerCase() === texto(b).toLowerCase();

/** Ideas para una pantalla de selección: las que salen de lo ya analizado, las del rubro y las generales. */
export function ideasParaElegir(s, tipo) {
  const derivados = (TIPOS[tipo].matriz === 'mefe' ? candidatosMEFE(s) : candidatosMEFI(s)).filter((c) => c.tipo === tipo).map((c) => ({ texto: c.texto, origen: c.origen }));
  const base = sugerenciasDeRubro(s.ficha.rubro, tipo).map((t) => ({ texto: t, origen: null }));
  const vistos = [];
  const out = [];
  for (const x of [...derivados, ...base]) {
    if (vistos.some((v) => igual(v, x.texto))) continue;
    vistos.push(x.texto);
    out.push(x);
  }
  return out;
}

/** Factores elegidos de un tipo, y las ideas que quedan por elegir. */
export function seleccion(s, tipo) {
  const elegidos = itemsDe(s, tipo);
  const ideas = ideasParaElegir(s, tipo).filter((i) => !elegidos.some((e) => igual(e.texto, i.texto)));
  return { elegidos, ideas, lleno: elegidos.length >= MAX_POR_TIPO };
}

/** Elige o quita una idea. Devuelve 'agregado', 'quitado' o 'lleno'. */
export function alternarFactor(s, tipo, textoIdea, origen = null) {
  const k = TIPOS[tipo].matriz;
  const i = s[k].items.findIndex((x) => x.tipo === tipo && igual(x.texto, textoIdea));
  if (i >= 0) {
    s[k].items.splice(i, 1);
    return 'quitado';
  }
  if (itemsDe(s, tipo).length >= MAX_POR_TIPO) return 'lleno';
  const t = texto(textoIdea).slice(0, 160);
  if (!t) return 'vacio';
  s[k].items.push({ id: uid(), tipo, texto: t, imp: null, cal: null, origen });
  return 'agregado';
}

export function quitarFactor(s, itemId) {
  for (const k of ['mefe', 'mefi']) {
    const i = s[k].items.findIndex((x) => x.id === itemId);
    if (i >= 0) s[k].items.splice(i, 1);
  }
}

/** Nombre del nivel de importancia si coincide con uno de los tres, si no null. */
export function nivelImp(imp) {
  return NIVELES_IMP.find((n) => n.v === imp) || null;
}

/** Lo que muestra la pantalla final. Usa las mismas matrices que la vista experta. */
export function resultadoRapido(s) {
  const mefe = matrizFactores(s.mefe.items, ['O', 'A']);
  const mefi = matrizFactores(s.mefi.items, ['F', 'D']);
  const sinResponder = [...mefe.filas, ...mefi.filas].filter((f) => f.incompleta).length;
  const total = mefe.filas.length + mefi.filas.length;
  return { mefe, mefi, sinResponder, totalFactores: total, orientativo: total < 10 };
}
