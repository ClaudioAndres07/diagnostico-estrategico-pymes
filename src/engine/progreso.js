// Estado de avance de cada paso del diagnóstico.
import { cadena, matrizFactores, mpc, porter, resumenPerfil, vrio } from './matrices.js';
import { AREAS_INTERNAS, DIMENSIONES, empresasMPC } from './estado.js';
import { compararIdeas } from './preguntas.js';
import { texto } from './util.js';
import { objetivoTexto } from './plan.js';

// El recorrido llega hasta proponer estrategias. El plan de acción queda guardado para una etapa posterior.
export const CON_PLAN = false;
// En prueba: sin la CAME como paso aparte, las estrategias se deciden solo con la MPEC.
export const CON_CAME = false;
export const enRecorrido = (id) => (CON_PLAN || id !== 'plan') && (CON_CAME || id !== 'came');

const TODOS_LOS_PASOS = [
  { id: 'ficha', min: 8, fase: 'Su negocio', titulo: 'Ficha del negocio', corto: 'Ficha' },
  { id: 'pestel', min: 15, fase: 'Auditoría externa', titulo: 'Entorno general', corto: 'Entorno general' },
  { id: 'porter', min: 8, fase: 'Auditoría externa', titulo: 'Industria y competidores', corto: 'Industria' },
  { id: 'mpc', min: 10, fase: 'Auditoría externa', titulo: 'Perfil competitivo', corto: 'Competidores' },
  { id: 'mefe', min: 10, fase: 'Auditoría externa', titulo: 'Matriz de factores externos (MEFE)', corto: 'MEFE' },
  { id: 'perfil', min: 10, fase: 'Auditoría interna', titulo: 'Áreas del negocio', corto: 'Áreas' },
  { id: 'cadena', min: 12, fase: 'Auditoría interna', titulo: 'Cadena de valor', corto: 'Cadena de valor' },
  { id: 'recursos', min: 8, fase: 'Auditoría interna', titulo: 'Recursos y capacidades (VRIO)', corto: 'VRIO' },
  { id: 'mefi', min: 10, fase: 'Auditoría interna', titulo: 'Matriz de factores internos (MEFI)', corto: 'MEFI' },
  { id: 'dafo', min: 15, fase: 'Estrategias', titulo: 'DAFO cruzado', corto: 'DAFO' },
  { id: 'came', min: 10, fase: 'Estrategias', titulo: 'Matriz CAME', corto: 'CAME' },
  { id: 'mpec', min: 12, fase: 'Estrategias', titulo: 'Elegir la estrategia (MPEC)', corto: 'MPEC' },
  { id: 'plan', min: 12, fase: 'Resultado', titulo: 'Plan de acción', corto: 'Plan de acción' },
  { id: 'informe', min: 3, fase: 'Resultado', titulo: 'Informe del diagnóstico', corto: 'Informe' },
];

export const PASOS = TODOS_LOS_PASOS.filter((p) => enRecorrido(p.id));

const T = (x) => !!texto(x);

export function progreso(s) {
  const f = s.ficha;
  const r = {};

  const fichaCampos = [f.negocio, f.rubro, f.comuna, f.abell.que, f.abell.quien, f.abell.como];
  r.ficha = estado(fichaCampos.filter(T).length, fichaCampos.length, `${fichaCampos.filter(T).length} de ${fichaCampos.length} datos básicos`);

  const pItems = s.pestel.items.filter((i) => T(i.texto));
  const pVal = pItems.filter((i) => i.val);
  const dimsCubiertas = DIMENSIONES.filter((d) => pItems.some((i) => i.dim === d.clave)).length;
  r.pestel = pItems.length === 0
    ? { estado: 'vacio', detalle: 'Sin factores' }
    : pVal.length === pItems.length && pItems.length >= 6 && dimsCubiertas >= 4
      ? { estado: 'completo', detalle: `${pItems.length} factores` }
      : { estado: 'parcial', detalle: `${pVal.length} de ${pItems.length} valorados · ${dimsCubiertas}/6 dimensiones` };

  const p = porter(s.porter.fuerzas);
  const pRiesgos = p.filas.filter((x) => x.riesgo !== null).length;
  r.porter = p.completa ? { estado: 'completo', detalle: `Atractividad ${p.nivel.toLowerCase()}` } : pRiesgos ? { estado: 'parcial', detalle: `${pRiesgos} de 5 fuerzas` } : { estado: 'vacio', detalle: 'Sin evaluar' };

  const emp = empresasMPC(s);
  const m = mpc(s.mpc.factores, emp);
  const nF = s.mpc.factores.filter((x) => T(x.texto)).length;
  r.mpc = emp.length < 2 ? { estado: 'vacio', detalle: 'Falta indicar competidores en la ficha' } : m.completa && nF >= 3 ? { estado: 'completo', detalle: `${nF} factores` } : nF ? { estado: 'parcial', detalle: `${nF} factores` } : { estado: 'vacio', detalle: 'Sin factores' };

  r.mefe = estadoMatriz(matrizFactores(s.mefe.items, ['O', 'A']));
  const pi = resumenPerfil(s.perfil.items);
  const areasCubiertas = AREAS_INTERNAS.filter((a) => s.perfil.items.some((i) => i.area === a.clave && T(i.texto))).length;
  r.perfil = pi.valorados === 0 ? { estado: 'vacio', detalle: 'Sin valorar' } : pi.completa && areasCubiertas === AREAS_INTERNAS.length ? { estado: 'completo', detalle: `${pi.total} variables` } : { estado: 'parcial', detalle: `${pi.valorados} de ${pi.total} valoradas` };

  const c = cadena(s.cadena.actividades);
  r.cadena = c.completa ? { estado: 'completo', detalle: 'Las 9 actividades' } : c.evaluadas ? { estado: 'parcial', detalle: `${c.evaluadas} de 9 actividades` } : { estado: 'vacio', detalle: 'Sin evaluar' };

  const vItems = s.vrio.items.filter((i) => T(i.texto));
  const vOk = vItems.filter((i) => vrio(i).completa);
  r.recursos = !vItems.length ? { estado: 'vacio', detalle: 'Sin recursos' } : vOk.length === vItems.length && vItems.length >= 3 ? { estado: 'completo', detalle: `${vItems.length} recursos` } : { estado: 'parcial', detalle: `${vOk.length} de ${vItems.length} evaluados` };

  r.mefi = estadoMatriz(matrizFactores(s.mefi.items, ['F', 'D']));

  const cz = s.dafo.cruzado.filter((x) => T(x.texto));
  const cuads = new Set(cz.map((x) => x.cuad));
  r.dafo = !cz.length ? { estado: 'vacio', detalle: 'Sin estrategias' } : cuads.size === 4 && s.estrategias.length >= 2 ? { estado: 'completo', detalle: `${cz.length} estrategias cruzadas` } : { estado: 'parcial', detalle: `${cuads.size} de 4 cuadrantes · ${s.estrategias.length} alternativas` };

  const cm = Object.values(s.came).filter(T).length;
  r.came = cm === 0 ? { estado: 'vacio', detalle: 'Sin acciones' } : cm >= 4 ? { estado: 'completo', detalle: `${cm} acciones` } : { estado: 'parcial', detalle: `${cm} acciones` };

  const sel = estrategiasMPEC(s);
  const mp = compararIdeas(s, sel);
  r.mpec = sel.length < 2 ? { estado: 'vacio', detalle: 'Se necesitan al menos 2 alternativas' } : mp.completa ? { estado: 'completo', detalle: `Mejor: ${mp.ranking[0].nombre}` } : mp.factoresAplicados ? { estado: 'parcial', detalle: mp.sinResponder ? `${mp.sinResponder} preguntas por responder` : `${mp.pendientes} puntajes por completar` } : { estado: 'vacio', detalle: 'Sin puntajes' };

  const pl = s.plan.items.filter((i) => T(objetivoTexto(i)) || i.acciones.some((a) => T(a.texto)));
  const plOk = pl.filter((i) => T(objetivoTexto(i)) && T(i.meta) && i.acciones.some((a) => T(a.texto)));
  r.plan = !pl.length ? { estado: 'vacio', detalle: 'Sin plan' } : plOk.length && plOk.length === s.plan.items.length ? { estado: 'completo', detalle: `${plOk.length} plan(es)` } : { estado: 'parcial', detalle: 'Faltan objetivo o acciones' };

  const baseLista = r.mefe.estado !== 'vacio' && r.mefi.estado !== 'vacio';
  r.informe = baseLista ? { estado: Object.entries(r).filter(([k]) => k !== 'informe' && enRecorrido(k)).every(([, v]) => v.estado === 'completo') ? 'completo' : 'parcial', detalle: 'Se arma con lo que hayas completado' } : { estado: 'vacio', detalle: 'Necesita al menos la MEFE y la MEFI' };
  return r;
}

function estado(n, total, detalle) {
  return { estado: n === 0 ? 'vacio' : n === total ? 'completo' : 'parcial', detalle };
}

function estadoMatriz(m) {
  if (!m.filas.length) return { estado: 'vacio', detalle: 'Sin factores' };
  if (m.completa && m.filas.length >= 6) return { estado: 'completo', detalle: `${m.filas.length} factores` };
  return { estado: 'parcial', detalle: m.faltantes ? `${m.faltantes} factores por completar` : `${m.filas.length} factores (pocos)` };
}

/** Estrategias que entran a la MPEC: las seleccionadas, o las primeras 5 si no se ha elegido. */
export function estrategiasMPEC(s) {
  const todas = s.estrategias.filter((e) => T(e.nombre));
  const sel = s.mpec.seleccion.length ? todas.filter((e) => s.mpec.seleccion.includes(e.id)) : todas.slice(0, 5);
  return sel;
}
