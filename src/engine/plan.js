// Plan de acción liviano: objetivo con verbo en infinitivo, meta, responsables y plazos.
import { uid, texto } from './util.js';

export function nuevoItemPlan(estId) {
  return {
    id: uid(), estId, que: '', paraQue: '', como: '', meta: '', responsable: '', plazo: '', indicador: '',
    acciones: [nuevaAccion(), nuevaAccion(), nuevaAccion()],
  };
}

export function nuevaAccion() {
  return { id: uid(), texto: '', responsable: '', fecha: '', recursos: '' };
}

export function objetivoTexto(it) {
  const partes = [texto(it.que), texto(it.paraQue), texto(it.como)].filter(Boolean);
  return partes.join(' ');
}

/** Pista suave: un objetivo bien escrito parte con un verbo en infinitivo (-ar, -er, -ir). */
export function empiezaConInfinitivo(que) {
  const p = texto(que).split(/\s+/)[0] || '';
  return /^[\p{L}]+(ar|er|ir|ír|ér)$/iu.test(p);
}

export function estrategiasConPlan(s) {
  return s.plan.items.map((it) => ({ it, est: s.estrategias.find((e) => e.id === it.estId) || null }));
}
