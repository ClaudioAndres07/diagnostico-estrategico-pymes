// Qué se le envía a la IA. Solo datos del análisis: sin nombre de la persona ni datos de contacto.
import { diagnostico, resumenEjecutivo } from '../engine/diagnostico.js';
import { objetivoTexto } from '../engine/plan.js';
import { texto } from '../engine/util.js';

export const SISTEMA = `Eres un consultor en estrategia empresarial que revisa el diagnóstico de una pyme de la Región de Arica y Parinacota, hecho con el modelo de Fred David (MEFE, MEFI, MPC, DAFO, CAME, MPEC). Hablas en español de Chile, claro y directo, para un emprendedor sin formación en estrategia.
Reglas: no inventes datos del negocio; si algo no se puede juzgar con lo recibido, dilo; no repitas el informe; no modifiques ni recalcules los puntajes, que ya están calculados. Responde SOLO con un objeto JSON, sin texto antes ni después.`;

const PASOS = 'ficha, pestel, porter, mpc, mefe, perfil, cadena, recursos, mefi, dafo, came, mpec, plan';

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
    negocio: { rubro: f.rubro, comuna: f.comuna, descripcion: f.descripcion, campoDeActividad: f.abell, objetivoDelDiagnostico: f.objetivoDiagnostico },
    resultados: resumenEjecutivo(s, d),
    fortalezas: lista(d.factores.F),
    debilidades: lista(d.factores.D),
    oportunidades: lista(d.factores.O),
    amenazas: lista(d.factores.A),
    alternativasDeEstrategia: s.estrategias.map((e) => e.nombre).filter(texto),
    estrategiaElegida: d.elegidas.map((e) => e.nombre),
    planDeAccion: s.plan.items.map((p) => ({ objetivo: objetivoTexto(p), meta: p.meta, acciones: p.acciones.map((a) => a.texto).filter(texto) })),
  };
}

export function promptRevision(s) {
  const datos = datosParaIA(s);
  return {
    sistema: SISTEMA,
    usuario: `Revisa este diagnóstico y entrega como máximo 6 observaciones. Busca: (1) incoherencias entre el análisis y la estrategia elegida, (2) factores importantes que parecen faltar, (3) acciones del plan vagas o que no se pueden medir, (4) supuestos que el emprendedor debería verificar.

Formato exacto de la respuesta:
{"observaciones":[{"titulo":"frase corta","detalle":"explicación en 1 a 3 frases","paso":"uno de: ${PASOS}","severidad":"alta|media|baja"}]}

Datos del diagnóstico (JSON):
${JSON.stringify(datos, null, 1)}`,
    datos,
  };
}
