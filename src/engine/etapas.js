// Recorrido por etapas: cinco etapas que agrupan los 14 pasos, y las pantallas de «Lo de afuera»
// (un tema por pantalla). Todo escribe en el mismo estado que usa la vista de pasos.
import { PASOS, progreso } from './progreso.js';
import { DIMENSIONES, empresasMPC } from './estado.js';
import { FUERZAS } from './matrices.js';
import { candidatosMEFE } from './derivar.js';
import { uid, texto } from './util.js';

export const ETAPAS = [
  { id: 'negocio', nombre: 'Tu negocio', sub: 'Quién eres y a quién vendes', tecnico: 'Ficha del negocio', pasos: ['ficha'] },
  { id: 'afuera', nombre: 'Lo de afuera', sub: 'Entorno y competencia', tecnico: 'PESTEL, Porter, competidores y MEFE', pasos: ['pestel', 'porter', 'mpc', 'mefe'] },
  { id: 'adentro', nombre: 'Lo de adentro', sub: 'En qué eres fuerte y en qué no', tecnico: 'Áreas, cadena de valor, VRIO y MEFI', pasos: ['perfil', 'cadena', 'recursos', 'mefi'] },
  { id: 'opciones', nombre: 'Tus opciones', sub: 'Estrategias posibles y cuál conviene', tecnico: 'DAFO, CAME y MPEC', pasos: ['dafo', 'came', 'mpec'] },
  { id: 'plan', nombre: 'Tu plan', sub: 'Qué hacer primero y tu informe', tecnico: 'Plan de acción e informe', pasos: ['plan', 'informe'] },
];

/** 'listo', 'en-curso' o 'pendiente', más el primer paso que falta y los minutos que quedan. */
export function estadoEtapa(s, etapa, pr = progreso(s)) {
  // El informe se arma solo: no cuenta para dar la etapa por lista.
  const pasos = etapa.pasos.filter((id) => id !== 'informe');
  const faltan = pasos.filter((id) => pr[id].estado !== 'completo');
  const estado = !faltan.length ? 'listo' : pasos.some((id) => pr[id].estado !== 'vacio') ? 'en-curso' : 'pendiente';
  return { estado, sigue: faltan[0] || etapa.pasos[etapa.pasos.length - 1], minutos: PASOS.filter((p) => faltan.includes(p.id)).reduce((a, p) => a + p.min, 0) };
}

export const MAX_MEFE_POR_TIPO = 10;
export const MAX_CLAVES = 6;

const MIN = { intro: 0.2, pes: 0.8, por: 0.5, comp: 0.7, claves: 0.7, cla: 0.6, elegir: 1.5, fac: 0.35, repaso: 0 };

const competidores = (s) => empresasMPC(s).length > 1;

/** Pantallas de «Lo de afuera», en orden. Dependen de lo que la persona vaya eligiendo. */
export function pantallasAfuera(s) {
  const out = [{ id: 'intro', tipo: 'intro', bloque: 'Lo de afuera' }];
  DIMENSIONES.forEach((d, i) => out.push({ id: `pes:${d.clave}`, tipo: 'pes', clave: d.clave, bloque: 'Entorno', n: i + 1, de: DIMENSIONES.length }));
  FUERZAS.forEach((k, i) => out.push({ id: `por:${k}`, tipo: 'por', clave: k, bloque: 'Tu industria', n: i + 1, de: FUERZAS.length }));
  out.push({ id: 'comp', tipo: 'comp', bloque: 'Competencia' });
  if (competidores(s)) {
    out.push({ id: 'claves', tipo: 'claves', bloque: 'Competencia' });
    s.mpc.factores.forEach((f, i) => out.push({ id: `cla:${f.id}`, tipo: 'cla', clave: f.id, bloque: 'Competencia', n: i + 1, de: s.mpc.factores.length }));
  }
  out.push({ id: 'elegir', tipo: 'elegir', bloque: 'Lo más importante' });
  s.mefe.items.forEach((it, i) => out.push({ id: `fac:${it.id}`, tipo: 'fac', clave: it.id, factor: it.tipo, bloque: 'Lo más importante', n: i + 1, de: s.mefe.items.length }));
  out.push({ id: 'repaso', tipo: 'repaso', bloque: 'Repaso' });
  return out;
}

export function actualAfuera(s) {
  const lista = pantallasAfuera(s);
  return lista.find((p) => p.id === s.ui?.etapa) || lista[0];
}

export function irAfuera(s, id) {
  if (!pantallasAfuera(s).some((p) => p.id === id)) return false;
  s.ui = { ...s.ui, etapa: id };
  return true;
}

export function moverAfuera(s, delta) {
  const lista = pantallasAfuera(s);
  const i = lista.findIndex((p) => p.id === actualAfuera(s).id);
  return irAfuera(s, lista[Math.max(0, Math.min(lista.length - 1, i + delta))].id);
}

/** Minutos que faltan desde la pantalla `desde`, contando las que aparecerán al elegir competidores y factores. */
export function minutosAfuera(s, desde = 0) {
  const resto = pantallasAfuera(s).slice(desde);
  const tiene = (tipo) => resto.some((p) => p.tipo === tipo);
  let m = resto.filter((p) => p.tipo === 'intro' || !respondidaAfuera(s, p)).reduce((a, p) => a + MIN[p.tipo], 0);
  if (tiene('comp') && !s.mpc.factores.length) m += (competidores(s) ? 0 : MIN.claves) + 4 * MIN.cla;
  if (tiene('elegir') && !s.mefe.items.length) m += 8 * MIN.fac;
  return m ? Math.max(1, Math.round(m)) : 0;
}

export function avanceAfuera(s) {
  const lista = pantallasAfuera(s);
  const i = lista.findIndex((p) => p.id === actualAfuera(s).id);
  return { pct: Math.round((i / (lista.length - 1)) * 100), minutos: Math.max(1, minutosAfuera(s, i)) };
}

const hay = (v) => v !== null && v !== undefined;

export function respondidaAfuera(s, p) {
  switch (p.tipo) {
    case 'pes': {
      const items = s.pestel.items.filter((i) => i.dim === p.clave);
      return items.length > 0 && items.every((i) => hay(i.val));
    }
    case 'por':
      return hay(s.porter.fuerzas[p.clave].riesgo);
    case 'comp':
      return competidores(s);
    case 'claves':
      return s.mpc.factores.length > 0;
    case 'cla': {
      const f = s.mpc.factores.find((x) => x.id === p.clave);
      return !!f && empresasMPC(s).every((e) => hay(f.ratings?.[e.id]));
    }
    case 'elegir':
      return s.mefe.items.length > 0;
    case 'fac': {
      const it = s.mefe.items.find((x) => x.id === p.clave);
      return !!it && hay(it.imp) && hay(it.cal);
    }
    default:
      return true;
  }
}

const igual = (a, b) => texto(a).toLowerCase() === texto(b).toLowerCase();

/** Elige o quita un factor del entorno de una dimensión. */
export function alternarEntorno(s, dim, t) {
  const limpio = texto(t).slice(0, 140);
  if (!limpio) return;
  const i = s.pestel.items.findIndex((x) => x.dim === dim && igual(x.texto, limpio));
  if (i >= 0) s.pestel.items.splice(i, 1);
  else s.pestel.items.push({ id: uid(), dim, texto: limpio, val: null });
}

export function agregarCompetidor(s, nombre) {
  const limpio = texto(nombre).slice(0, 60);
  s.ficha.competidores = s.ficha.competidores.filter((c) => texto(c.nombre));
  if (limpio && s.ficha.competidores.length < 3 && !s.ficha.competidores.some((c) => igual(c.nombre, limpio))) s.ficha.competidores.push({ id: uid(), nombre: limpio });
}

/** Elige o quita un factor clave para comparar con la competencia. */
export function alternarClave(s, t) {
  const limpio = texto(t).slice(0, 100);
  if (!limpio) return;
  const i = s.mpc.factores.findIndex((x) => igual(x.texto, limpio));
  if (i >= 0) s.mpc.factores.splice(i, 1);
  else if (s.mpc.factores.length < MAX_CLAVES) s.mpc.factores.push({ id: uid(), texto: limpio, imp: 6, ratings: {} });
}

/** Lo que se puede llevar a la MEFE: lo ya elegido y lo que salió de los análisis. */
export function opcionesMEFE(s) {
  const elegidos = s.mefe.items.map((i) => ({ texto: i.texto, tipo: i.tipo, origen: i.origen, elegido: true }));
  const resto = candidatosMEFE(s)
    .filter((c) => !elegidos.some((e) => igual(e.texto, c.texto)))
    .map((c) => ({ texto: c.texto, tipo: c.tipo, origen: c.origen, elegido: false }));
  return [...elegidos, ...resto];
}

export function alternarMEFE(s, tipo, t, origen = null) {
  const limpio = texto(t).slice(0, 160);
  if (!limpio) return;
  const i = s.mefe.items.findIndex((x) => x.tipo === tipo && igual(x.texto, limpio));
  if (i >= 0) s.mefe.items.splice(i, 1);
  else if (s.mefe.items.filter((x) => x.tipo === tipo).length < MAX_MEFE_POR_TIPO) s.mefe.items.push({ id: uid(), tipo, texto: limpio, imp: null, cal: null, origen });
}
