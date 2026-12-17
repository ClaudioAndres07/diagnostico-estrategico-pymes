// Validación estricta de lo que responde la IA. Se descarta lo mal formado y se acotan los largos.
import { ErrorIA } from './errores.js';

export function extraerJSON(texto) {
  if (typeof texto !== 'string') return null;
  let t = texto.trim();
  const cerca = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (cerca) t = cerca[1].trim();
  try {
    return JSON.parse(t);
  } catch {
    /* se intenta recortar al primer objeto */
  }
  const i = t.indexOf('{');
  const f = t.lastIndexOf('}');
  if (i >= 0 && f > i) {
    try {
      return JSON.parse(t.slice(i, f + 1));
    } catch {
      return null;
    }
  }
  return null;
}

const SEVERIDADES = ['alta', 'media', 'baja'];
const recortar = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/**
 * Espera {observaciones:[{titulo, detalle, paso, severidad}]}.
 * @param pasosValidos ids de pasos de la app; si `paso` no está, se deja en null.
 */
export function validarRevision(texto, pasosValidos = [], maximo = 6) {
  const obj = extraerJSON(texto);
  const lista = Array.isArray(obj) ? obj : obj && Array.isArray(obj.observaciones) ? obj.observaciones : null;
  if (!lista) throw new ErrorIA('respuesta', 'no hay lista de observaciones');
  const vistos = new Set();
  const out = [];
  for (const o of lista) {
    if (!o || typeof o !== 'object') continue;
    const titulo = recortar(o.titulo, 90);
    const detalle = recortar(o.detalle, 420);
    if (!titulo || !detalle) continue;
    const clave = titulo.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    out.push({
      titulo,
      detalle,
      paso: pasosValidos.includes(o.paso) ? o.paso : null,
      severidad: SEVERIDADES.includes(String(o.severidad).toLowerCase()) ? String(o.severidad).toLowerCase() : 'media',
    });
    if (out.length >= maximo) break;
  }
  if (!out.length) throw new ErrorIA('respuesta', 'ninguna observación válida');
  return out;
}

/** Espera {estrategias:[{texto, porque}]}. Devuelve hasta `maximo` sugerencias válidas y sin repetir. */
export function validarSugerencias(textoRespuesta, maximo = 3) {
  const obj = extraerJSON(textoRespuesta);
  const lista = Array.isArray(obj) ? obj : obj && Array.isArray(obj.estrategias) ? obj.estrategias : null;
  if (!lista) throw new ErrorIA('respuesta', 'no hay lista de estrategias');
  const vistos = new Set();
  const out = [];
  for (const o of lista) {
    const item = typeof o === 'string' ? { texto: o } : o;
    if (!item || typeof item !== 'object') continue;
    const txt = recortar(item.texto, 240);
    if (txt.length < 12) continue;
    const clave = txt.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    out.push({ texto: txt, porque: recortar(item.porque, 200) });
    if (out.length >= maximo) break;
  }
  if (!out.length) throw new ErrorIA('respuesta', 'ninguna estrategia válida');
  return out;
}
