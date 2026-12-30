// Matrices del modelo de Fred David según el material del ramo.
// Todas las funciones son puras: reciben datos y devuelven resultados.
import { esNum, normalizarPesos, redondear, suma, texto } from './util.js';

export const PROMEDIO_MATRIZ = 2.5;

/* ------------------------------------------------------------------ */
/* MEFE y MEFI (misma mecánica, distinto tipo de factor)               */
/* ------------------------------------------------------------------ */

/**
 * @param items [{id, tipo, texto, imp, cal}]  imp = importancia 1..10, cal = 1..4
 * @param tipos pares de tipos: ['O','A'] para MEFE, ['F','D'] para MEFI
 */
export function matrizFactores(items, tipos) {
  const vivos = items.filter((it) => texto(it.texto));
  const pesos = normalizarPesos(vivos.map((it) => it.imp));
  const filas = vivos.map((it, i) => {
    const peso = pesos[i];
    const cal = esNum(it.cal) ? it.cal : null;
    return {
      ...it,
      peso,
      cal,
      ponderado: cal === null ? null : redondear(peso * cal, 4),
      incompleta: !(esNum(it.imp) && it.imp > 0) || cal === null,
    };
  });
  const subtotal = (t) =>
    redondear(suma(filas.filter((f) => f.tipo === t && f.ponderado !== null).map((f) => f.ponderado)), 2);
  const total = redondear(suma(filas.filter((f) => f.ponderado !== null).map((f) => f.ponderado)), 2);
  const completa = filas.length > 0 && filas.every((f) => !f.incompleta);
  const n = (t) => filas.filter((f) => f.tipo === t).length;
  return {
    filas,
    total: filas.length ? total : null,
    subtotales: { [tipos[0]]: subtotal(tipos[0]), [tipos[1]]: subtotal(tipos[1]) },
    cantidades: { [tipos[0]]: n(tipos[0]), [tipos[1]]: n(tipos[1]) },
    sumaPesos: redondear(suma(filas.map((f) => f.peso)), 2),
    completa,
    faltantes: filas.filter((f) => f.incompleta).length,
    fueraDeRango: filas.length > 0 && (filas.length < 10 || filas.length > 20),
  };
}

export function lecturaMEFE(total) {
  if (!esNum(total)) return null;
  if (total > PROMEDIO_MATRIZ)
    return { nivel: 'bueno', texto: 'Por sobre el promedio (2,50): el negocio responde bien a las oportunidades y amenazas de su entorno.' };
  if (total < PROMEDIO_MATRIZ)
    return { nivel: 'malo', texto: 'Bajo el promedio (2,50): el negocio no está aprovechando bien las oportunidades ni enfrentando bien las amenazas.' };
  return { nivel: 'medio', texto: 'Justo en el promedio (2,50): el negocio responde de forma intermedia a su entorno.' };
}

export function lecturaMEFI(total) {
  if (!esNum(total)) return null;
  if (total > PROMEDIO_MATRIZ)
    return { nivel: 'bueno', texto: 'Por sobre el promedio (2,50): el negocio tiene una posición interna sólida.' };
  if (total < PROMEDIO_MATRIZ)
    return { nivel: 'malo', texto: 'Bajo el promedio (2,50): las debilidades internas pesan más que las fortalezas.' };
  return { nivel: 'medio', texto: 'Justo en el promedio (2,50): fortalezas y debilidades se compensan.' };
}

/** Valores de calificación permitidos para cada tipo de factor. */
export const CALIFICACIONES = {
  O: [{ v: 4, t: 'Responde muy bien' }, { v: 3, t: 'Sobre el promedio' }, { v: 2, t: 'En el promedio' }, { v: 1, t: 'Responde mal' }],
  A: [{ v: 4, t: 'Responde muy bien' }, { v: 3, t: 'Sobre el promedio' }, { v: 2, t: 'En el promedio' }, { v: 1, t: 'Responde mal' }],
  F: [{ v: 4, t: 'Fortaleza mayor' }, { v: 3, t: 'Fortaleza menor' }],
  D: [{ v: 2, t: 'Debilidad menor' }, { v: 1, t: 'Debilidad mayor' }],
};

/* ------------------------------------------------------------------ */
/* Perfil estratégico (entorno e interno): escala 1 a 5                */
/* ------------------------------------------------------------------ */

export const ESCALA_PERFIL = ['Muy negativo', 'Negativo', 'Equilibrado', 'Positivo', 'Muy positivo'];

/** Clasifica un valor 1..5: 1-2 negativo, 3 equilibrado, 4-5 positivo. */
export function clasePerfil(val) {
  if (!esNum(val)) return null;
  if (val <= 2) return 'negativo';
  if (val >= 4) return 'positivo';
  return 'equilibrado';
}

export function resumenPerfil(items) {
  const vivos = items.filter((it) => texto(it.texto));
  const valorados = vivos.filter((it) => esNum(it.val));
  const cuenta = { negativo: 0, equilibrado: 0, positivo: 0 };
  valorados.forEach((it) => (cuenta[clasePerfil(it.val)] += 1));
  return {
    total: vivos.length,
    valorados: valorados.length,
    promedio: valorados.length ? redondear(suma(valorados.map((i) => i.val)) / valorados.length, 2) : null,
    ...cuenta,
    completa: vivos.length > 0 && valorados.length === vivos.length,
  };
}

/* ------------------------------------------------------------------ */
/* Cinco fuerzas de Porter: atractividad de la industria               */
/* ------------------------------------------------------------------ */

export const FUERZAS = ['rivalidad', 'entrantes', 'sustitutos', 'proveedores', 'clientes'];

export function nivelAtractividad(a) {
  if (!esNum(a)) return null;
  if (a <= 3.33) return 'Baja';
  if (a <= 6.66) return 'Media';
  return 'Alta';
}

/** riesgo 0..10; 0-3,33 bajo riesgo (oportunidad), 6,67-10 alto riesgo (amenaza). */
export function claseRiesgo(r) {
  if (!esNum(r)) return null;
  if (r < 3.34) return 'oportunidad';
  if (r > 6.66) return 'amenaza';
  return 'moderado';
}

export function porter(fuerzas) {
  const claves = FUERZAS.filter((k) => fuerzas && fuerzas[k]);
  const pesos = normalizarPesos(claves.map((k) => fuerzas[k].imp));
  const filas = claves.map((k, i) => {
    const riesgo = esNum(fuerzas[k].riesgo) ? fuerzas[k].riesgo : null;
    return {
      clave: k,
      peso: pesos[i],
      riesgo,
      total: riesgo === null ? null : redondear(pesos[i] * riesgo, 3),
      clase: claseRiesgo(riesgo),
      nota: texto(fuerzas[k].nota),
    };
  });
  const completa = filas.length === FUERZAS.length && filas.every((f) => f.riesgo !== null);
  const riesgoEsperado = completa ? redondear(suma(filas.map((f) => f.total)), 2) : null;
  const atractividad = completa ? redondear(10 - riesgoEsperado, 2) : null;
  return { filas, completa, riesgoEsperado, atractividad, nivel: nivelAtractividad(atractividad) };
}

/* ------------------------------------------------------------------ */
/* Matriz de Perfil Competitivo (MPC)                                  */
/* ------------------------------------------------------------------ */

export const RATING_MPC = [
  { v: 1, t: 'Gran debilidad' },
  { v: 2, t: 'Debilidad menor' },
  { v: 3, t: 'Fortaleza menor' },
  { v: 4, t: 'Gran fortaleza' },
];

/**
 * @param factores [{id, texto, imp, ratings:{[empresaId]: 1..4}}]
 * @param empresas [{id, nombre}]  la primera es el propio negocio
 */
export function mpc(factores, empresas) {
  const vivos = factores.filter((f) => texto(f.texto));
  const pesos = normalizarPesos(vivos.map((f) => f.imp));
  const filas = vivos.map((f, i) => ({
    id: f.id,
    texto: f.texto,
    peso: pesos[i],
    ratings: f.ratings || {},
    puntos: Object.fromEntries(
      empresas.map((e) => {
        const r = f.ratings?.[e.id];
        return [e.id, esNum(r) ? redondear(pesos[i] * r, 3) : null];
      }),
    ),
  }));
  const totales = Object.fromEntries(
    empresas.map((e) => [
      e.id,
      filas.length && filas.every((f) => f.puntos[e.id] !== null)
        ? redondear(suma(filas.map((f) => f.puntos[e.id])), 2)
        : null,
    ]),
  );
  const completa = filas.length > 0 && empresas.every((e) => totales[e.id] !== null);
  const ranking = completa
    ? empresas.map((e) => ({ ...e, total: totales[e.id] })).sort((a, b) => b.total - a.total)
    : [];
  const yo = empresas[0];
  const posicion = completa ? ranking.findIndex((r) => r.id === yo.id) + 1 : null;
  const lider = completa ? ranking[0].total === totales[yo.id] : null;

  // Fortalezas de la competencia = amenazas; debilidades de la competencia = oportunidades.
  const derivados = [];
  if (completa) {
    for (const f of filas) {
      for (const e of empresas.slice(1)) {
        const mia = f.ratings[yo.id];
        const suya = f.ratings[e.id];
        if (suya > mia) derivados.push({ tipo: 'A', factorId: f.id, factor: f.texto, empresa: e.nombre, mia, suya, peso: f.peso });
        else if (suya < mia) derivados.push({ tipo: 'O', factorId: f.id, factor: f.texto, empresa: e.nombre, mia, suya, peso: f.peso });
      }
    }
  }
  return { filas, totales, completa, ranking, posicion, lider, derivados };
}

/* ------------------------------------------------------------------ */
/* Cadena de valor                                                     */
/* ------------------------------------------------------------------ */

export const ACTIVIDADES = {
  primarias: [
    { clave: 'log_entrada', nombre: 'Logística interna', pregunta: '¿Cómo recibes, guardas y controlas tus insumos y materias primas?' },
    { clave: 'operaciones', nombre: 'Operaciones o producción', pregunta: '¿Cómo transformas los insumos en tu producto o servicio?' },
    { clave: 'log_salida', nombre: 'Logística externa', pregunta: '¿Cómo almacenas y entregas lo que vendes a tus clientes?' },
    { clave: 'marketing', nombre: 'Marketing y ventas', pregunta: '¿Cómo das a conocer tu negocio y consigues ventas?' },
    { clave: 'posventa', nombre: 'Servicio posventa', pregunta: '¿Qué haces después de vender (reclamos, garantías, seguimiento)?' },
  ],
  apoyo: [
    { clave: 'compras', nombre: 'Aprovisionamiento y compras', pregunta: '¿Cómo eliges proveedores y compras lo que necesitas?' },
    { clave: 'tecnologia', nombre: 'Desarrollo de tecnología', pregunta: '¿Qué mejoras o tecnología usas en el producto, el proceso o la gestión?' },
    { clave: 'rrhh', nombre: 'Recursos humanos', pregunta: '¿Cómo buscas, formas y motivas a las personas del negocio?' },
    { clave: 'infraestructura', nombre: 'Infraestructura y administración', pregunta: '¿Cómo llevas la administración, las finanzas y el control de calidad?' },
  ],
};

export const TODAS_ACTIVIDADES = [...ACTIVIDADES.primarias, ...ACTIVIDADES.apoyo];

export const COMPARACION = [
  { v: 'inferior', t: 'Peor que la competencia', efecto: 'desventaja', tipo: 'D' },
  { v: 'equivalente', t: 'Parecido a la competencia', efecto: 'paridad', tipo: null },
  { v: 'superior', t: 'Mejor que la competencia', efecto: 'ventaja', tipo: 'F' },
];

export function cadena(actividades) {
  const filas = TODAS_ACTIVIDADES.map((a) => {
    const d = actividades?.[a.clave] || {};
    const comp = COMPARACION.find((c) => c.v === d.comp) || null;
    return {
      ...a,
      desc: texto(d.desc),
      comp: comp?.v || null,
      efecto: comp?.efecto || null,
      tipo: comp?.tipo || null,
      grupo: ACTIVIDADES.primarias.some((p) => p.clave === a.clave) ? 'primaria' : 'apoyo',
    };
  });
  const evaluadas = filas.filter((f) => f.comp);
  return {
    filas,
    evaluadas: evaluadas.length,
    completa: evaluadas.length === filas.length,
    ventajas: filas.filter((f) => f.efecto === 'ventaja'),
    desventajas: filas.filter((f) => f.efecto === 'desventaja'),
  };
}

/* ------------------------------------------------------------------ */
/* VRIO                                                                */
/* ------------------------------------------------------------------ */

/**
 * Devuelve las cuatro celdas ya normalizadas: después del primer "No" no se
 * evalúa nada más y las celdas quedan en null (se muestran como "-").
 * Resultado: desventaja, igualdad, ventaja temporal, ventaja sin explotar o sostenible.
 */
export function vrio(it) {
  const orden = ['v', 'r', 'i', 'o'];
  const celdas = {};
  let cortado = false;
  let pendiente = false;
  for (const k of orden) {
    if (cortado) {
      celdas[k] = null;
    } else if (it[k] === true) {
      celdas[k] = true;
    } else if (it[k] === false) {
      celdas[k] = false;
      cortado = true;
    } else {
      celdas[k] = undefined; // sin responder
      pendiente = true;
      cortado = true; // no seguimos hasta responder
    }
  }
  const sinResponder = Object.values(celdas).includes(undefined);
  let resultado = null;
  let tipo = null; // F fortaleza, D debilidad, null neutro
  let fuerza = null;
  if (celdas.v === false) {
    resultado = 'Desventaja competitiva';
    tipo = 'D';
  } else if (celdas.v === true && celdas.r === false) {
    resultado = 'Igualdad competitiva';
  } else if (celdas.v && celdas.r && celdas.i === false) {
    resultado = 'Ventaja competitiva temporal';
    tipo = 'F';
    fuerza = 'menor';
  } else if (celdas.v && celdas.r && celdas.i && celdas.o === false) {
    resultado = 'Ventaja competitiva sin explotar';
    tipo = 'F';
    fuerza = 'menor';
  } else if (celdas.v && celdas.r && celdas.i && celdas.o) {
    resultado = 'Ventaja competitiva sostenible';
    tipo = 'F';
    fuerza = 'mayor';
  }
  return { celdas, resultado, tipo, fuerza, completa: resultado !== null, pendiente: sinResponder && pendiente };
}

export const TIPOS_RECURSO = [
  { v: 'fisico', t: 'Físico (local, equipos, vehículos)' },
  { v: 'financiero', t: 'Financiero (dinero, créditos)' },
  { v: 'tecnologico', t: 'Tecnológico (sistemas, patentes)' },
  { v: 'organizativo', t: 'Organizativo (marca, reputación)' },
  { v: 'humano', t: 'Humano (conocimiento, experiencia)' },
  { v: 'capacidad', t: 'Capacidad (algo que sabes hacer bien)' },
];

/* ------------------------------------------------------------------ */
/* MPEC: matriz de planeación estratégica cuantitativa                 */
/* ------------------------------------------------------------------ */

export const ATRACCION = [
  { v: 1, t: 'Sin atractivo' },
  { v: 2, t: 'Algo atractivo' },
  { v: 3, t: 'Atractivo' },
  { v: 4, t: 'Muy atractivo' },
];

/**
 * @param factores [{clave, grupo:'externo'|'interno', tipo, texto, peso}]  pesos idénticos a MEFE y MEFI
 * @param estrategias [{id, nombre}]
 * @param afecta { [clave]: boolean }
 * @param pa { [clave]: { [estrategiaId]: 1..4 } }
 */
export function mpec(factores, estrategias, afecta = {}, pa = {}) {
  const filas = factores.map((f) => {
    const aplica = afecta[f.clave] === true;
    const puntajes = {};
    const pta = {};
    for (const e of estrategias) {
      const v = pa?.[f.clave]?.[e.id];
      puntajes[e.id] = aplica && esNum(v) ? v : null;
      pta[e.id] = puntajes[e.id] === null ? null : redondear(f.peso * puntajes[e.id], 3);
    }
    const pendientes = aplica ? estrategias.filter((e) => puntajes[e.id] === null).length : 0;
    return { ...f, aplica, puntajes, pta, pendientes };
  });
  const spta = Object.fromEntries(
    estrategias.map((e) => [e.id, redondear(suma(filas.map((f) => f.pta[e.id] ?? 0)), 2)]),
  );
  const aplicadas = filas.filter((f) => f.aplica);
  const pendientes = suma(filas.map((f) => f.pendientes));
  const completa = estrategias.length >= 2 && aplicadas.length > 0 && pendientes === 0;
  const ranking = estrategias
    .map((e) => ({ ...e, spta: spta[e.id] }))
    .sort((a, b) => b.spta - a.spta);
  const hayEmpate = ranking.length > 1 && ranking[0].spta === ranking[1].spta;
  return { filas, spta, ranking, completa, pendientes, hayEmpate, factoresAplicados: aplicadas.length };
}
