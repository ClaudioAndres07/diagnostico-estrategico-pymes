// Qué se le envía a la IA. Solo datos del análisis: sin nombre de la persona ni datos de contacto.
import { diagnostico, resumenEjecutivo } from '../engine/diagnostico.js';
import { objetivoTexto } from '../engine/plan.js';
import { CON_PLAN, PASOS as TODOS } from '../engine/progreso.js';
import { texto } from '../engine/util.js';
import { CUADRANTES, etiquetaFactor } from '../engine/derivar.js';

export const SISTEMA = `Eres un consultor en estrategia empresarial que revisa el diagnóstico de una pyme de la Región de Arica y Parinacota, hecho con el modelo de Fred David (MEFE, MEFI, MPC, DAFO, MPEC). Hablas en español de Chile, claro, formal y sencillo, tratando de «usted», para un emprendedor sin formación en estrategia.
Reglas: no inventes datos del negocio; si algo no se puede juzgar con lo recibido, dilo; no repitas el informe; no modifiques ni recalcules los puntajes, que ya están calculados. Responde SOLO con un objeto JSON, sin texto antes ni después.`;

const PASOS = TODOS.filter((p) => p.id !== 'informe').map((p) => p.id).join(', ');

// Cambia el nombre del negocio (y de la persona) por una palabra neutra en cualquier texto que salga.
function anonimizar(s, valor) {
  const nombres = [s.ficha.negocio, s.ficha.emprendedor].map((x) => texto(x)).filter((x) => x.length >= 3);
  const limpiar = (t) => nombres.reduce((acc, n) => acc.split(n).join('el negocio'), t);
  return JSON.parse(limpiar(JSON.stringify(valor)));
}

export function datosParaIA(s) {
  const d = diagnostico(s);
  const f = s.ficha;
  return anonimizar(s, armarDatos(s, d, f));
}

function armarDatos(s, d, f) {
  const lista = (arr) => arr.map((x) => `${x.texto} (peso ${x.peso.toFixed(2)})`);
  return {
    negocio: { rubro: f.rubro, comuna: f.comuna, descripcion: f.descripcion, campoDeActividad: f.abell, objetivoDelDiagnostico: f.objetivoDiagnostico, vision: f.vision },
    resultados: resumenEjecutivo(s, d),
    fortalezas: lista(d.factores.F),
    debilidades: lista(d.factores.D),
    oportunidades: lista(d.factores.O),
    amenazas: lista(d.factores.A),
    alternativasDeEstrategia: s.estrategias.map((e) => e.nombre).filter(texto),
    estrategiaElegida: d.elegidas.map((e) => e.nombre),
    ...(CON_PLAN ? { planDeAccion: s.plan.items.map((p) => ({ objetivo: objetivoTexto(p), meta: p.meta, acciones: p.acciones.map((a) => a.texto).filter(texto) })) } : {}),
  };
}

export function promptRevision(s) {
  const datos = datosParaIA(s);
  return {
    sistema: SISTEMA,
    usuario: `Revisa este diagnóstico y entrega como máximo 6 observaciones. Busca: (1) incoherencias entre el análisis y la estrategia elegida, (2) factores importantes que parecen faltar, (3) ${CON_PLAN ? 'acciones del plan vagas o que no se pueden medir' : 'estrategias vagas o que no acercan a la visión'}, (4) supuestos que el emprendedor debería verificar.

Formato exacto de la respuesta:
{"observaciones":[{"titulo":"frase corta","detalle":"explicación en 1 a 3 frases","paso":"uno de: ${PASOS}","severidad":"alta|media|baja"}]}

Datos del diagnóstico (JSON):
${JSON.stringify(datos, null, 1)}`,
    datos,
  };
}

const SISTEMA_SUGERIR = `Eres un consultor en estrategia empresarial que ayuda a una pyme de la Región de Arica y Parinacota a formular estrategias con el modelo de Fred David (DAFO cruzado). Hablas en español de Chile, claro, formal y concreto, tratando de «usted», para un emprendedor sin formación en estrategia.
Reglas: propón estrategias que se puedan hacer en la práctica en ese rubro y en esa zona; usa solo lo que dicen los datos recibidos y no inventes cifras, clientes, precios ni hechos del negocio; no repitas las estrategias que ya existen; cada estrategia empieza con un verbo en infinitivo y debe usar de verdad los dos factores cruzados. Responde SOLO con un objeto JSON, sin texto antes ni después.`;

/** Qué se envía para pedir estrategias de UN cruce del DAFO (fortaleza/debilidad con oportunidad/amenaza). */
export function promptSugerencias(s, entradaId) {
  const e = s.dafo.cruzado.find((x) => x.id === entradaId);
  if (!e) return null;
  const q = CUADRANTES.find((c) => c.clave === e.cuad);
  const a = etiquetaFactor(s, e.a);
  const b = etiquetaFactor(s, e.b);
  if (!q || !a || !b) return null;
  const f = s.ficha;
  const datos = anonimizar(s, {
    negocio: { rubro: f.rubro, comuna: f.comuna, descripcion: f.descripcion, campoDeActividad: f.abell },
    tipoDeEstrategia: `${q.nombre} (${q.sub})`,
    factorInterno: { tipo: q.int === 'F' ? 'fortaleza' : 'debilidad', texto: a.texto, peso: Number(a.peso.toFixed(2)) },
    factorExterno: { tipo: q.ext === 'O' ? 'oportunidad' : 'amenaza', texto: b.texto, peso: Number(b.peso.toFixed(2)) },
    estrategiasQueYaExisten: s.dafo.cruzado.map((x) => x.texto).filter(texto).slice(0, 12),
  });
  return {
    sistema: SISTEMA_SUGERIR,
    usuario: `${q.pregunta}
Entrega 3 estrategias distintas entre sí para este cruce, de lo más simple a lo más ambicioso. Cada una: máximo 220 caracteres, concreta y aplicable a ese rubro. Agrega en "porque" una frase corta que explique cómo usa los dos factores.

Formato exacto de la respuesta:
{"estrategias":[{"texto":"Verbo en infinitivo + qué hacer","porque":"frase corta"}]}

Datos (JSON):
${JSON.stringify(datos, null, 1)}`,
    datos,
  };
}
