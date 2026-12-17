// Segunda opinión opcional con Claude. Nada del cálculo depende de esto.
import { diagnostico, resumenEjecutivo } from '../engine/diagnostico.js';
import { objetivoTexto } from '../engine/plan.js';
import { texto } from '../engine/util.js';

export function promptRevision(s) {
  const d = diagnostico(s);
  const f = s.ficha;
  const lista = (arr) => arr.map((x) => `- ${x.texto} (peso ${x.peso.toFixed(2)})`).join('\n') || '- (vacío)';
  const planes = s.plan.items.map((p) => `Estrategia: ${s.estrategias.find((e) => e.id === p.estId)?.nombre || '?'}\nObjetivo: ${objetivoTexto(p)}\nMeta: ${p.meta}\nAcciones: ${p.acciones.map((a) => a.texto).filter(texto).join('; ')}`).join('\n\n');
  return `Eres un consultor en estrategia empresarial que revisa el diagnóstico de una pyme de la Región de Arica y Parinacota, hecho con el modelo de Fred David (MEFE, MEFI, MPC, DAFO, CAME, MPEC). Responde en español de Chile, claro y directo, para un emprendedor sin formación en estrategia.

Datos del negocio: ${f.negocio}. Rubro: ${f.rubro}. Comuna: ${f.comuna}. Descripción: ${f.descripcion}
Campo de actividad: qué=${f.abell.que} | quién=${f.abell.quien} | cómo=${f.abell.como}
Objetivo del diagnóstico: ${f.objetivoDiagnostico}

Resultados calculados:
${resumenEjecutivo(s, d).map((x) => '- ' + x).join('\n')}

Fortalezas:\n${lista(d.factores.F)}
Debilidades:\n${lista(d.factores.D)}
Oportunidades:\n${lista(d.factores.O)}
Amenazas:\n${lista(d.factores.A)}

Alternativas de estrategia: ${s.estrategias.map((e) => e.nombre).join(' | ') || '(ninguna)'}
Plan de acción:\n${planes || '(sin plan)'}

Tarea: entrega como máximo 6 observaciones breves, en una lista numerada. Busca (1) incoherencias entre el análisis y la estrategia elegida, (2) factores importantes que parecen faltar, (3) acciones del plan vagas o sin forma de medirse, (4) supuestos que el emprendedor debería verificar. No repitas el informe ni inventes datos del negocio. Si algo no se puede juzgar con la información entregada, dilo.`;
}
