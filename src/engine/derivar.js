// Derivación de factores candidatos y combinaciones a partir de los análisis previos.
import { clasePerfil, cadena, claseRiesgo, matrizFactores, mpc, porter, vrio } from './matrices.js';
import { empresasMPC } from './estado.js';
import { esNum, texto } from './util.js';

const FRASES_PORTER = {
  rivalidad: { A: 'Mucha rivalidad entre los competidores de la industria', O: 'Poca rivalidad entre los competidores de la industria' },
  entrantes: { A: 'Es fácil que entren nuevos competidores', O: 'Es difícil que entren nuevos competidores (barreras de entrada altas)' },
  sustitutos: { A: 'Existen muchos productos sustitutos', O: 'Hay pocos productos sustitutos' },
  proveedores: { A: 'Los proveedores tienen mucho poder de negociación', O: 'Los proveedores tienen poco poder de negociación' },
  clientes: { A: 'Los clientes tienen mucho poder de negociación', O: 'Los clientes tienen poco poder de negociación' },
};

export const NOMBRES_FUERZAS = {
  rivalidad: 'Rivalidad entre competidores',
  entrantes: 'Amenaza de nuevos competidores',
  sustitutos: 'Amenaza de productos sustitutos',
  proveedores: 'Poder de los proveedores',
  clientes: 'Poder de los clientes',
};

function usados(items) {
  return new Set(items.map((i) => i.origen).filter(Boolean));
}

/** Oportunidades y amenazas que aún no están en la MEFE. */
export function candidatosMEFE(s) {
  const ya = usados(s.mefe.items);
  const out = [];
  for (const it of s.pestel.items) {
    if (!texto(it.texto) || !esNum(it.val)) continue;
    const c = clasePerfil(it.val);
    if (c === 'equilibrado') continue;
    out.push({
      origen: `pestel:${it.id}`,
      tipo: c === 'positivo' ? 'O' : 'A',
      texto: it.texto.trim(),
      imp: it.val === 1 || it.val === 5 ? 8 : 5,
      fuente: 'Entorno general (PESTEL)',
    });
  }
  const p = porter(s.porter.fuerzas);
  for (const f of p.filas) {
    if (f.clase === 'moderado' || !f.clase) continue;
    const tipo = f.clase === 'amenaza' ? 'A' : 'O';
    out.push({
      origen: `porter:${f.clave}:${tipo}`,
      tipo,
      texto: FRASES_PORTER[f.clave][tipo],
      imp: Math.max(3, Math.round(f.peso * 30)),
      fuente: 'Cinco fuerzas de Porter',
    });
  }
  const m = mpc(s.mpc.factores, empresasMPC(s));
  for (const d of m.derivados) {
    out.push({
      origen: `mpc:${d.factorId}:${d.empresa}:${d.tipo}`,
      tipo: d.tipo,
      texto: d.tipo === 'A' ? `${d.empresa} es más fuerte que nosotros en ${d.factor.toLowerCase()}` : `${d.empresa} es más débil que nosotros en ${d.factor.toLowerCase()}`,
      imp: 4,
      fuente: 'Perfil competitivo (MPC)',
    });
  }
  return out.filter((c) => !ya.has(c.origen)).map((c) => ({ ...c, cal: null }));
}

/** Fortalezas y debilidades que aún no están en la MEFI. */
export function candidatosMEFI(s) {
  const ya = usados(s.mefi.items);
  const out = [];
  for (const it of s.perfil.items) {
    if (!texto(it.texto) || !esNum(it.val)) continue;
    const c = clasePerfil(it.val);
    if (c === 'equilibrado') continue;
    out.push({
      origen: `perfil:${it.id}`,
      tipo: c === 'positivo' ? 'F' : 'D',
      texto: it.texto.trim(),
      imp: it.val === 1 || it.val === 5 ? 8 : 5,
      cal: it.val === 5 ? 4 : it.val === 4 ? 3 : it.val === 2 ? 2 : 1,
      fuente: 'Áreas del negocio',
    });
  }
  const cv = cadena(s.cadena.actividades);
  for (const f of cv.filas) {
    if (!f.tipo) continue;
    const base = f.desc ? `${f.nombre}: ${f.desc}` : f.nombre;
    out.push({
      origen: `cadena:${f.clave}`,
      tipo: f.tipo,
      texto: f.tipo === 'F' ? `${base} (mejor que la competencia)` : `${base} (peor que la competencia)`,
      imp: 5,
      cal: f.tipo === 'F' ? 3 : 2,
      fuente: 'Cadena de valor',
    });
  }
  for (const it of s.vrio.items) {
    if (!texto(it.texto)) continue;
    const r = vrio(it);
    if (!r.tipo) continue;
    out.push({
      origen: `vrio:${it.id}`,
      tipo: r.tipo,
      texto: it.texto.trim(),
      imp: r.fuerza === 'mayor' ? 8 : 5,
      cal: r.tipo === 'D' ? 2 : r.fuerza === 'mayor' ? 4 : 3,
      fuente: 'Recursos (VRIO)',
    });
  }
  return out.filter((c) => !ya.has(c.origen));
}

/** Factores de la MEFE y la MEFI agrupados por tipo, ordenados por peso. */
export function factoresDAFO(s) {
  const e = matrizFactores(s.mefe.items, ['O', 'A']).filas;
  const i = matrizFactores(s.mefi.items, ['F', 'D']).filas;
  const orden = (a, b) => b.peso - a.peso || (b.ponderado ?? 0) - (a.ponderado ?? 0);
  const por = (arr, t) => arr.filter((f) => f.tipo === t).sort(orden);
  return { F: por(i, 'F'), D: por(i, 'D'), O: por(e, 'O'), A: por(e, 'A') };
}

export const CUADRANTES = [
  { clave: 'FO', nombre: 'Estrategias ofensivas', sub: 'Fortaleza + Oportunidad', pregunta: '¿Cómo uso una fortaleza para aprovechar una oportunidad?', int: 'F', ext: 'O' },
  { clave: 'FA', nombre: 'Estrategias defensivas', sub: 'Fortaleza + Amenaza', pregunta: '¿Cómo uso una fortaleza para reducir o evitar una amenaza?', int: 'F', ext: 'A' },
  { clave: 'DO', nombre: 'Estrategias de reordenación', sub: 'Debilidad + Oportunidad', pregunta: '¿Cómo corrijo una debilidad para poder aprovechar una oportunidad?', int: 'D', ext: 'O' },
  { clave: 'DA', nombre: 'Estrategias de supervivencia', sub: 'Debilidad + Amenaza', pregunta: '¿Cómo trabajo una debilidad para que una amenaza me afecte menos?', int: 'D', ext: 'A' },
];

/**
 * Siguiente combinación sugerida para un cuadrante: la de mayor peso conjunto
 * que todavía no esté usada. Evita repetir un mismo factor más de dos veces.
 */
export function siguienteCombinacion(s, clave) {
  const cuad = CUADRANTES.find((c) => c.clave === clave);
  const f = factoresDAFO(s);
  const ints = f[cuad.int];
  const exts = f[cuad.ext];
  const existentes = s.dafo.cruzado.filter((x) => x.cuad === clave);
  const usos = {};
  existentes.forEach((x) => {
    usos[x.a] = (usos[x.a] || 0) + 1;
    usos[x.b] = (usos[x.b] || 0) + 1;
  });
  const pares = [];
  for (const a of ints) for (const b of exts) pares.push({ a: a.id, b: b.id, score: a.peso + b.peso });
  pares.sort((x, y) => y.score - x.score);
  const libre = (p) => !existentes.some((x) => x.a === p.a && x.b === p.b);
  return pares.find((p) => libre(p) && (usos[p.a] || 0) < 2 && (usos[p.b] || 0) < 2) || pares.find(libre) || null;
}

export function etiquetaFactor(s, id) {
  const f = factoresDAFO(s);
  const todos = [...f.F, ...f.D, ...f.O, ...f.A];
  return todos.find((x) => x.id === id) || null;
}

/** Borrador deterministico de una estrategia a partir de una combinación. */
export function borradorEstrategia(clave, a, b) {
  const A = a.texto.replace(/[.\s]+$/, '');
  const B = b.texto.replace(/[.\s]+$/, '');
  switch (clave) {
    case 'FO': return `Usar la fortaleza «${A}» para aprovechar la oportunidad «${B}».`;
    case 'FA': return `Usar la fortaleza «${A}» para reducir el efecto de la amenaza «${B}».`;
    case 'DO': return `Corregir la debilidad «${A}» para poder aprovechar la oportunidad «${B}».`;
    default: return `Trabajar la debilidad «${A}» para que la amenaza «${B}» nos afecte menos.`;
  }
}

export const GRUPOS_CAME = [
  { clave: 'D', letra: 'C', verbo: 'Corregir', nombre: 'Corregir las debilidades', pregunta: '¿Cómo hacemos desaparecer esta debilidad?' },
  { clave: 'A', letra: 'A', verbo: 'Afrontar', nombre: 'Afrontar las amenazas', pregunta: '¿Cómo reducimos el efecto de esta amenaza?' },
  { clave: 'F', letra: 'M', verbo: 'Mantener', nombre: 'Mantener las fortalezas', pregunta: '¿Cómo seguimos contando con esta fortaleza?' },
  { clave: 'O', letra: 'E', verbo: 'Explotar', nombre: 'Explotar las oportunidades', pregunta: '¿Cómo aprovechamos esta oportunidad para generar nuevas fortalezas?' },
];

export const NIVELES_ESTRATEGIA = [
  { v: 'corporativa', t: 'Corporativa (en qué negocios o mercados estar)' },
  { v: 'competitiva', t: 'Competitiva (cómo competir: costos, diferenciación, enfoque)' },
  { v: 'funcional', t: 'Funcional (qué hacer en cada área del negocio)' },
];

/** Factores de la MPEC: MEFE + MEFI con los mismos pesos. */
export function factoresMPEC(s) {
  const e = matrizFactores(s.mefe.items, ['O', 'A']).filas.map((f) => ({ clave: `mefe:${f.id}`, grupo: 'externo', tipo: f.tipo, texto: f.texto, peso: f.peso }));
  const i = matrizFactores(s.mefi.items, ['F', 'D']).filas.map((f) => ({ clave: `mefi:${f.id}`, grupo: 'interno', tipo: f.tipo, texto: f.texto, peso: f.peso }));
  return [...e, ...i];
}

export { claseRiesgo };
