// Guardado local de los diagnósticos. Si el navegador no permite guardar, todo sigue funcionando en memoria.
import { migrar } from '../engine/estado.js';

const CLAVE = 'dep.v1';

let memoria = { proyectos: {}, activo: null };
let almacenAbierto = true;

function leerLS() {
  try {
    const raw = window.localStorage.getItem(CLAVE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    almacenAbierto = false;
    return null;
  }
}

export function cargar(respaldoHot) {
  const ls = leerLS();
  const base = ls || respaldoHot || { proyectos: {}, activo: null };
  const proyectos = {};
  for (const [id, p] of Object.entries(base.proyectos || {})) {
    try {
      proyectos[id] = migrar(p);
    } catch {
      /* se ignora un proyecto dañado */
    }
  }
  memoria = { proyectos, activo: base.activo && proyectos[base.activo] ? base.activo : null };
  return memoria;
}

export function datos() {
  return memoria;
}

export function guardar() {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(memoria));
    almacenAbierto = true;
    return true;
  } catch {
    almacenAbierto = false;
    return false;
  }
}

export function almacenOk() {
  return almacenAbierto;
}

export function toJSONProyecto(p) {
  return JSON.stringify({ app: 'diagnostico-estrategico-pymes', version: 1, proyecto: p }, null, 2);
}

export function desdeJSON(texto) {
  const o = JSON.parse(texto);
  const p = o?.proyecto || o;
  if (!p || typeof p !== 'object' || !p.ficha) throw new Error('El archivo no parece un respaldo de diagnóstico.');
  return migrar(p);
}
