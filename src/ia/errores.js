// Catálogo de errores de IA: cada uno trae un mensaje claro y qué hacer.
export class ErrorIA extends Error {
  constructor(codigo, detalle) {
    const c = CATALOGO[codigo] || CATALOGO.desconocido;
    super(c.mensaje);
    this.codigo = codigo;
    this.mensaje = c.mensaje;
    this.accion = c.accion;
    this.corto = c.corto;
    this.detalle = detalle || '';
  }
}

export const CATALOGO = {
  sin_clave: { corto: 'falta la clave', mensaje: 'Falta la clave de la IA.', accion: 'Pegue su clave y pulse «Comprobar conexión».' },
  clave_invalida: { corto: 'clave no válida', mensaje: 'El proveedor no aceptó la clave.', accion: 'Revise que la copió completa y que corresponde a este proveedor. Si la borró, cree otra.' },
  sin_saldo: { corto: 'sin saldo o cuota', mensaje: 'La cuenta no tiene saldo o cuota disponible.', accion: 'Revise la facturación del proveedor, o pruebe con Gemini, que tiene un nivel gratuito.' },
  limite: { corto: 'límite de uso', mensaje: 'Se alcanzó el límite de uso por minuto.', accion: 'Espera un minuto y vuelve a intentar.' },
  modelo: { corto: 'modelo no disponible', mensaje: 'El modelo elegido no existe o su cuenta no puede usarlo.', accion: 'Pulse «Comprobar conexión» para cargar la lista de modelos y elija otro.' },
  peticion: { corto: 'petición rechazada', mensaje: 'El proveedor rechazó la petición.', accion: 'Pruebe con otro modelo. Si sigue igual, use otro proveedor.' },
  servidor: { corto: 'proveedor con problemas', mensaje: 'El proveedor tiene problemas en este momento.', accion: 'Intenta de nuevo en unos minutos.' },
  red: { corto: 'sin conexión', mensaje: 'No se pudo conectar con el proveedor.', accion: 'Revise su conexión a internet. Si todo está bien, un bloqueador de anuncios o la red de su institución puede estar bloqueando la conexión.' },
  tiempo: { corto: 'demoró demasiado', mensaje: 'La IA demoró demasiado en responder.', accion: 'Intenta de nuevo. Si se repite, prueba con un modelo más rápido.' },
  bloqueada: { corto: 'respuesta bloqueada', mensaje: 'El proveedor bloqueó la respuesta.', accion: 'Intenta de nuevo o usa otro proveedor.' },
  respuesta: { corto: 'respuesta no válida', mensaje: 'La IA respondió, pero en un formato que no se pudo usar.', accion: 'Intente de nuevo. Su diagnóstico no se modificó.' },
  cancelada: { corto: 'cancelada', mensaje: 'Cancelaste la consulta.', accion: '' },
  desconocido: { corto: 'error inesperado', mensaje: 'Ocurrió un error inesperado con la IA.', accion: 'Intente de nuevo. Su diagnóstico no se modificó.' },
};

/** Traduce el estado HTTP y el cuerpo de error de cada proveedor a un código del catálogo. */
export function clasificarHTTP(status, cuerpo) {
  const texto = (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo || '')).toLowerCase();
  if (status === 401 || status === 403) return 'clave_invalida';
  if (status === 402) return 'sin_saldo';
  if (status === 404) return 'modelo';
  if (status === 429) return /quota|billing|credit|insufficient|exceeded your current|resource_exhausted/.test(texto) && !/per minute|rate/.test(texto) ? 'sin_saldo' : 'limite';
  if (status === 400) {
    if (/api key not valid|api_key_invalid|invalid api key|incorrect api key/.test(texto)) return 'clave_invalida';
    if (/credit balance|billing|quota|insufficient/.test(texto)) return 'sin_saldo';
    if (/model/.test(texto) && /(not found|does not exist|not supported|invalid)/.test(texto)) return 'modelo';
    return 'peticion';
  }
  if (status === 413 || status === 422) return 'peticion';
  if (status >= 500) return 'servidor';
  return 'desconocido';
}

export function errorDeRed(e) {
  if (e && (e.name === 'AbortError' || e.name === 'TimeoutError')) return e.codigoAbort === 'cancelada' ? 'cancelada' : 'tiempo';
  return 'red';
}
