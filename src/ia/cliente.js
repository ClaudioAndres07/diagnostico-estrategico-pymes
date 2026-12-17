// Cliente HTTP con tiempo máximo, cancelación y errores del catálogo.
import { ErrorIA, clasificarHTTP, errorDeRed } from './errores.js';
import { PROVEEDORES } from './proveedores.js';

async function pedir({ url, init }, { fetchFn = globalThis.fetch.bind(globalThis), tiempoMs = 60000, signal } = {}) {
  const ctl = new AbortController();
  let porUsuario = false;
  const temporizador = setTimeout(() => ctl.abort(), tiempoMs);
  if (signal) {
    if (signal.aborted) {
      clearTimeout(temporizador);
      throw new ErrorIA('cancelada');
    }
    signal.addEventListener('abort', () => {
      porUsuario = true;
      ctl.abort();
    });
  }
  let resp;
  try {
    resp = await fetchFn(url, { ...init, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch (e) {
    clearTimeout(temporizador);
    if (porUsuario) throw new ErrorIA('cancelada');
    throw new ErrorIA(errorDeRed(e), String((e && e.message) || e));
  }
  let texto = '';
  try {
    texto = await resp.text();
  } catch (e) {
    clearTimeout(temporizador);
    throw new ErrorIA(porUsuario ? 'cancelada' : 'red', String((e && e.message) || e));
  }
  clearTimeout(temporizador);
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    /* el cuerpo puede no ser JSON */
  }
  if (!resp.ok) throw new ErrorIA(clasificarHTTP(resp.status, json || texto), `HTTP ${resp.status}`);
  if (json === null) throw new ErrorIA('respuesta', 'cuerpo no es JSON');
  return json;
}

/** Comprueba la clave pidiendo la lista de modelos (no gasta tokens). */
export async function listarModelos(proveedorId, clave, opciones) {
  const p = PROVEEDORES[proveedorId];
  if (!p) throw new ErrorIA('desconocido');
  if (!clave || !clave.trim()) throw new ErrorIA('sin_clave');
  const j = await pedir(p.peticionModelos(clave.trim()), { ...opciones, tiempoMs: 20000 });
  const modelos = p.leerModelos(j);
  if (!modelos.length) throw new ErrorIA('modelo', 'la lista de modelos vino vacía');
  return { modelos, sugerido: p.elegirPorDefecto(modelos) };
}

/** Pide un texto a la IA. Devuelve el texto o lanza ErrorIA. */
export async function generar(proveedorId, { clave, modelo, sistema, usuario, maxTokens = 2000 }, opciones) {
  const p = PROVEEDORES[proveedorId];
  if (!p) throw new ErrorIA('desconocido');
  if (!clave || !clave.trim()) throw new ErrorIA('sin_clave');
  if (!modelo) throw new ErrorIA('modelo');
  const j = await pedir(p.peticion({ clave: clave.trim(), modelo, sistema, usuario, maxTokens }), opciones);
  return p.leerTexto(j);
}
