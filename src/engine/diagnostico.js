// Reúne todos los resultados calculados y redacta el resumen ejecutivo de forma determinista.
import { cadena, lecturaMEFE, lecturaMEFI, matrizFactores, mpc, mpec, porter, resumenPerfil, vrio, clasePerfil } from './matrices.js';
import { empresasMPC } from './estado.js';
import { factoresDAFO, factoresMPEC } from './derivar.js';
import { estrategiasMPEC, progreso } from './progreso.js';
import { fmt, porcentaje, texto } from './util.js';

export function estrategiasElegidas(s, mp) {
  const validas = s.mpec.elegidas.map((id) => s.estrategias.find((e) => e.id === id)).filter(Boolean);
  if (validas.length) return validas;
  if (mp.completa && !mp.hayEmpate) return [s.estrategias.find((e) => e.id === mp.ranking[0].id)].filter(Boolean);
  return [];
}

export function diagnostico(s) {
  const empresas = empresasMPC(s);
  const mefe = matrizFactores(s.mefe.items, ['O', 'A']);
  const mefi = matrizFactores(s.mefi.items, ['F', 'D']);
  const sel = estrategiasMPEC(s);
  const mp = mpec(factoresMPEC(s), sel, s.mpec.afecta, s.mpec.pa);
  return {
    progreso: progreso(s),
    pestel: { resumen: resumenPerfil(s.pestel.items), items: s.pestel.items.filter((i) => texto(i.texto)) },
    porter: porter(s.porter.fuerzas),
    empresas,
    mpc: mpc(s.mpc.factores, empresas),
    mefe,
    perfil: { resumen: resumenPerfil(s.perfil.items), items: s.perfil.items.filter((i) => texto(i.texto)) },
    cadena: cadena(s.cadena.actividades),
    vrio: s.vrio.items.filter((i) => texto(i.texto)).map((i) => ({ item: i, r: vrio(i) })),
    mefi,
    factores: factoresDAFO(s),
    mpec: mp,
    elegidas: estrategiasElegidas(s, mp),
  };
}

const top = (arr, n = 3) => arr.slice(0, n).map((f) => f.texto.replace(/[.\s]+$/, ''));
const lista = (arr) => (arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} y ${arr[arr.length - 1]}`);

/** Frases del resumen ejecutivo. Cada una es independiente y solo aparece si hay datos suficientes. */
export function resumenEjecutivo(s, d = diagnostico(s)) {
  const out = [];
  const nombre = texto(s.ficha.negocio) || 'El negocio';
  if (d.porter.completa) {
    out.push(`La industria tiene una atractividad ${d.porter.nivel.toLowerCase()} (${fmt(d.porter.atractividad)} de 10). Mientras más cerca de 10, más fácil es ganar dinero en este rubro.`);
  }
  if (d.mpc.completa) {
    const rank = d.mpc.ranking;
    out.push(
      d.mpc.lider
        ? `En el perfil competitivo, ${nombre} obtiene el mayor puntaje (${fmt(d.mpc.totales.yo)}) frente a ${lista(rank.slice(1).map((r) => r.nombre))}.`
        : `En el perfil competitivo, ${nombre} queda en el lugar ${d.mpc.posicion} de ${rank.length} (${fmt(d.mpc.totales.yo)} puntos). El mejor puntaje es de ${rank[0].nombre} (${fmt(rank[0].total)}).`,
    );
  }
  if (d.mefe.total !== null) {
    const l = lecturaMEFE(d.mefe.total);
    out.push(`MEFE: ${fmt(d.mefe.total)} puntos. ${l.texto}`);
  }
  if (d.mefi.total !== null) {
    const l = lecturaMEFI(d.mefi.total);
    out.push(`MEFI: ${fmt(d.mefi.total)} puntos. ${l.texto}`);
  }
  if (d.factores.F.length) out.push(`Principales fortalezas: ${lista(top(d.factores.F))}.`);
  if (d.factores.D.length) out.push(`Principales debilidades: ${lista(top(d.factores.D))}.`);
  if (d.factores.O.length) out.push(`Principales oportunidades: ${lista(top(d.factores.O))}.`);
  if (d.factores.A.length) out.push(`Principales amenazas: ${lista(top(d.factores.A))}.`);
  if (d.mpec.completa) {
    const g = d.mpec.ranking[0];
    out.push(
      d.mpec.hayEmpate
        ? `En la MPEC hay un empate en el primer lugar (${fmt(g.spta)} puntos). Conviene decidir con otros criterios: costos, tiempo y recursos disponibles.`
        : `La estrategia más atractiva según la MPEC es «${g.nombre}» (${fmt(g.spta)} puntos).`,
    );
  }
  return out;
}

/** Qué falta para que el informe quede completo, en lenguaje simple. */
export function pendientes(d) {
  return Object.entries(d.progreso)
    .filter(([id, v]) => v.estado !== 'completo' && id !== 'informe')
    .map(([id, v]) => ({ id, ...v }));
}

export { clasePerfil, porcentaje };
