import { ayuda, aviso, btnBorrar, chip, esc, live, num, sel, sugerencias, txt, cell } from '../dom.js';
import { RATING_MPC, mpc } from '../../engine/matrices.js';
import { empresasMPC } from '../../engine/estado.js';
import { fmt } from '../../engine/util.js';
import { barras } from '../charts.js';

export const SUG = ['Calidad del producto o servicio', 'Precio', 'Ubicación', 'Atención al cliente', 'Presencia en redes sociales', 'Variedad de productos', 'Marca y reputación', 'Innovación', 'Rapidez de entrega'];

export function resultadoMPC(s) {
  const emp = empresasMPC(s);
  const m = mpc(s.mpc.factores, emp);
  if (!m.filas.length) return '<div class="vacio-msg">Agregue factores para ver la comparación.</div>';
  if (!m.completa) return '<div class="aviso">Califique a todas las empresas en todos los factores para ver los puntajes totales.</div>';
  const graf = barras(m.ranking.map((r) => ({ nombre: r.nombre, valor: r.total, yo: r.id === 'yo' })), 4);
  const lect = m.lider
    ? `Su negocio obtiene el mayor puntaje del grupo. Aun así, revise los factores donde algún competidor le supera.`
    : `Su negocio queda en el lugar ${m.posicion} de ${m.ranking.length}. Los factores donde los competidores le superan son los que más conviene mejorar.`;
  const A = m.derivados.filter((d) => d.tipo === 'A');
  const O = m.derivados.filter((d) => d.tipo === 'O');
  return `${graf}<p class="r-lectura">${esc(lect)}</p>
    <div class="grid2"><div><b>Donde un competidor le supera (amenazas)</b><ul>${A.map((d) => `<li>${esc(d.empresa)} en ${esc(d.factor.toLowerCase())}</li>`).join('') || '<li>Ninguno</li>'}</ul></div>
    <div><b>Donde usted supera a un competidor (oportunidades)</b><ul>${O.map((d) => `<li>${esc(d.empresa)} en ${esc(d.factor.toLowerCase())}</li>`).join('') || '<li>Ninguno</li>'}</ul></div></div>`;
}

export default {
  id: 'mpc',
  intro: 'Compare su negocio con sus competidores en los factores que hacen que un negocio gane clientes. Puntúe a cada uno de 1 (gran debilidad) a 4 (gran fortaleza), incluyendo el suyo.',
  render(s) {
    const emp = empresasMPC(s);
    if (emp.length < 2) {
      return `${aviso('Para hacer esta comparación necesita anotar al menos un competidor en la ficha del negocio. <button type="button" class="btn mini sec" data-go="ficha">Ir a la ficha</button>')}`;
    }
    const usados = new Set(s.mpc.factores.map((f) => f.texto));
    const cab = emp.map((e) => `<th class="c">${esc(e.nombre)}${e.id === 'yo' ? ' <small>(usted)</small>' : ''}</th>`).join('');
    const filas = s.mpc.factores
      .map(
        (f) => `<tr><td class="nombre">${txt(`mpc.factores.@${f.id}.texto`, f.texto, { ph: 'Factor clave', aria: 'Factor clave', max: 100 })}</td><td>${num(`mpc.factores.@${f.id}.imp`, f.imp, { min: 1, max: 10, aria: 'Importancia' })}</td><td class="n">${cell(`mpc.peso.${f.id}`, '')}</td>${emp
          .map((e) => `<td class="peq">${sel(`mpc.factores.@${f.id}.ratings.${e.id}`, f.ratings?.[e.id], RATING_MPC.map((r) => [r.v, `${r.v} · ${r.t}`]), { vacio: '–', num: true, aria: `Calificación de ${e.nombre}` })}<div class="fuente n">${cell(`mpc.pts.${f.id}.${e.id}`, '')}</div></td>`)
          .join('')}<td>${btnBorrar('mpc.factores', f.id, 'Quitar factor')}</td></tr>`,
      )
      .join('');
    const tot = emp.map((e) => `<td class="c">${cell(`mpc.total.${e.id}`, '', '')}</td>`).join('');
    return `
    ${ayuda('¿Cómo funciona esto?', '<p>La Matriz de Perfil Competitivo (MPC) compara su negocio con sus competidores en los factores clave del éxito.</p><ol><li>Elija los factores que hacen que un negocio como el suyo triunfe o fracase.</li><li>Asigne <b>importancia</b> de 1 a 10 a cada uno (la herramienta calcula los pesos, que suman 1,00).</li><li>Califique a cada empresa: 1 = gran debilidad, 2 = debilidad menor, 3 = fortaleza menor, 4 = gran fortaleza.</li><li>El puntaje es <b>peso × calificación</b>. Gana quien tenga el total más alto.</li></ol><p>Las fortalezas de sus competidores son amenazas para usted, y sus debilidades son oportunidades.</p>')}
    <div class="tarjeta"><h3>Factores clave y calificaciones</h3>
      <div class="tabla-wrap"><table class="tabla"><thead><tr><th>Factor</th><th>Importancia (1-10)</th><th class="n">Peso</th>${cab}<th></th></tr></thead><tbody>${filas || `<tr><td colspan="${emp.length + 4}" class="vacio-msg">Agregue al menos tres factores.</td></tr>`}
      ${s.mpc.factores.length ? `<tr class="tot"><td>Total (peso × calificación)</td><td></td><td class="n">${cell('mpc.sumapesos', '')}</td>${tot}<td></td></tr>` : ''}</tbody></table></div>
      ${sugerencias(SUG.filter((t) => !usados.has(t)), 'addMpc')}
      <div class="acciones"><button type="button" class="btn sec mini" data-act="addMpc">+ Agregar factor propio</button></div></div>
    <div class="tarjeta"><h3>Resultado</h3>${live('mpc-res', resultadoMPC(s))}</div>`;
  },
  lives: { 'mpc-res': resultadoMPC },
  cells(s) {
    const emp = empresasMPC(s);
    const m = mpc(s.mpc.factores, emp);
    const out = { 'mpc.sumapesos': m.filas.length ? fmt(m.filas.reduce((a, f) => a + f.peso, 0)) : '' };
    for (const f of m.filas) {
      out[`mpc.peso.${f.id}`] = fmt(f.peso);
      for (const e of emp) out[`mpc.pts.${f.id}.${e.id}`] = f.puntos[e.id] === null ? '' : `= ${fmt(f.puntos[e.id])}`;
    }
    for (const e of emp) out[`mpc.total.${e.id}`] = m.totales[e.id] === null ? '–' : fmt(m.totales[e.id]);
    return out;
  },
};
