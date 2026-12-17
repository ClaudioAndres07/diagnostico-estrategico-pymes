// Utilidades puras del motor. Sin dependencias del navegador.

export function uid() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

export function redondear(n, dec = 2) {
  const f = 10 ** dec;
  return Math.round((n + Number.EPSILON) * f) / f;
}

/** ¿Es un número finito (no null, no NaN, no cadena vacía)? */
export function esNum(x) {
  return typeof x === 'number' && Number.isFinite(x);
}

/**
 * Convierte importancias (por ejemplo 1 a 10) en pesos que suman exactamente 1,
 * redondeados a `dec` decimales con el método del mayor resto.
 * Las importancias nulas, negativas o cero reciben peso 0.
 * Si ninguna importancia es válida, todos los pesos son 0.
 */
export function normalizarPesos(imps, dec = 2) {
  const f = 10 ** dec;
  const validas = imps.map((x) => (esNum(x) && x > 0 ? x : 0));
  const suma = validas.reduce((a, b) => a + b, 0);
  if (suma === 0) return imps.map(() => 0);
  const exactos = validas.map((x) => (x / suma) * f);
  const base = exactos.map(Math.floor);
  let falta = f - base.reduce((a, b) => a + b, 0);
  const orden = exactos
    .map((x, i) => ({ i, resto: x - Math.floor(x) }))
    .filter((o) => validas[o.i] > 0)
    .sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (let k = 0; falta > 0 && orden.length; k++, falta--) base[orden[k % orden.length].i] += 1;
  return base.map((x) => x / f);
}

export function suma(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

export function fmt(n, dec = 2) {
  if (!esNum(n)) return '–';
  return n.toLocaleString('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

export function porcentaje(n, dec = 0) {
  if (!esNum(n)) return '–';
  return fmt(n * 100, dec) + '%';
}

export function texto(x) {
  return typeof x === 'string' ? x.trim() : '';
}
