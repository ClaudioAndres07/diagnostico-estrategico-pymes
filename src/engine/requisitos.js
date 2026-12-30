// Qué le falta a cada paso para quedar completo, en lenguaje simple.
// Cada requisito es {texto, ok}. Un paso está completo cuando todos están ok.
import { cadena, matrizFactores, mpc, porter, resumenPerfil, vrio } from './matrices.js';
import { AREAS_INTERNAS, DIMENSIONES, empresasMPC } from './estado.js';
import { estrategiasMPEC } from './progreso.js';
import { objetivoTexto } from './plan.js';
import { compararIdeas } from './preguntas.js';
import { texto } from './util.js';

const T = (x) => !!texto(x);
const r = (t, ok) => ({ texto: t, ok: !!ok });

export function requisitos(s) {
  const f = s.ficha;
  const out = {};

  out.ficha = [
    r('Nombre del negocio', T(f.negocio)),
    r('Rubro', T(f.rubro)),
    r('Las tres respuestas del campo de actividad', [f.abell.que, f.abell.quien, f.abell.como].every(T)),
    r('Al menos un competidor (para comparar después)', f.competidores.some((c) => T(c.nombre))),
  ];

  const pit = s.pestel.items.filter((i) => T(i.texto));
  out.pestel = [
    r(`Al menos 6 factores (llevas ${pit.length})`, pit.length >= 6),
    r(`Factores en al menos 4 de las 6 áreas (llevas ${DIMENSIONES.filter((d) => pit.some((i) => i.dim === d.clave)).length})`, DIMENSIONES.filter((d) => pit.some((i) => i.dim === d.clave)).length >= 4),
    r('Todos los factores valorados de 1 a 5', pit.length > 0 && pit.every((i) => i.val)),
  ];

  const p = porter(s.porter.fuerzas);
  out.porter = [r(`Riesgo de las 5 fuerzas (llevas ${p.filas.filter((x) => x.riesgo !== null).length})`, p.completa)];

  const emp = empresasMPC(s);
  const m = mpc(s.mpc.factores, emp);
  const nF = s.mpc.factores.filter((x) => T(x.texto)).length;
  out.mpc = [
    r('Al menos un competidor en la ficha', emp.length >= 2),
    r(`Al menos 3 factores (llevas ${nF})`, nF >= 3),
    r('Todas las empresas calificadas en todos los factores', m.completa),
  ];

  const me = matrizFactores(s.mefe.items, ['O', 'A']);
  out.mefe = [
    r(`Al menos 6 factores (llevas ${me.filas.length})`, me.filas.length >= 6),
    r('Al menos una oportunidad y una amenaza', me.cantidades.O > 0 && me.cantidades.A > 0),
    r('Todos con importancia y calificación', me.completa),
  ];

  const pf = resumenPerfil(s.perfil.items);
  const areas = AREAS_INTERNAS.filter((a) => s.perfil.items.some((i) => i.area === a.clave && T(i.texto))).length;
  out.perfil = [
    r(`Variables en las 5 áreas (llevas ${areas})`, areas === AREAS_INTERNAS.length),
    r('Todas las variables valoradas de 1 a 5', pf.completa),
  ];

  const c = cadena(s.cadena.actividades);
  out.cadena = [r(`Las 9 actividades comparadas con la competencia (llevas ${c.evaluadas})`, c.completa)];

  const vit = s.vrio.items.filter((i) => T(i.texto));
  out.recursos = [
    r(`Al menos 3 recursos (llevas ${vit.length})`, vit.length >= 3),
    r('Todos evaluados con las preguntas V, R, I, O', vit.length > 0 && vit.every((i) => vrio(i).completa)),
  ];

  const mi = matrizFactores(s.mefi.items, ['F', 'D']);
  out.mefi = [
    r(`Al menos 6 factores (llevas ${mi.filas.length})`, mi.filas.length >= 6),
    r('Al menos una fortaleza y una debilidad', mi.cantidades.F > 0 && mi.cantidades.D > 0),
    r('Todos con importancia y calificación', mi.completa),
  ];

  const cz = s.dafo.cruzado.filter((x) => T(x.texto));
  const cuads = new Set(cz.map((x) => x.cuad));
  out.dafo = [
    r(`Una estrategia en cada uno de los 4 cuadrantes (llevas ${cuads.size})`, cuads.size === 4),
    r(`Al menos 2 alternativas para comparar (llevas ${s.estrategias.filter((e) => T(e.nombre)).length})`, s.estrategias.filter((e) => T(e.nombre)).length >= 2),
  ];

  const nc = Object.values(s.came).filter(T).length;
  out.came = [r(`Al menos 4 acciones (llevas ${nc})`, nc >= 4)];

  const sel = estrategiasMPEC(s);
  const mp = compararIdeas(s, sel);
  out.mpec = [
    r('Al menos 2 alternativas para comparar', sel.length >= 2),
    ...(s.mpec.modo === 'preguntas'
      ? [r('Las preguntas de comparación respondidas', mp.factoresAplicados > 0 && !mp.sinResponder)]
      : [r('Al menos un factor marcado «Sí» en ¿Afecta?', mp.factoresAplicados > 0), r('Todos los puntajes de atracción puestos', mp.completa)]),
  ];

  const pl = s.plan.items;
  out.plan = [
    r('Un plan armado para la estrategia elegida', pl.length > 0),
    r('Objetivo y meta escritos', pl.length > 0 && pl.every((i) => T(objetivoTexto(i)) && T(i.meta))),
    r('Al menos una acción con responsable', pl.length > 0 && pl.every((i) => i.acciones.some((a) => T(a.texto) && T(a.responsable)))),
  ];

  out.informe = [
    r('MEFE armada', me.filas.length > 0),
    r('MEFI armada', mi.filas.length > 0),
  ];
  return out;
}

export function resumenRequisitos(lista) {
  const ok = lista.filter((x) => x.ok).length;
  return { ok, total: lista.length, completo: ok === lista.length };
}
