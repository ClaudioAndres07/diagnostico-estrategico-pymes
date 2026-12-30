import { ayuda, aviso, chip, esc, live, num, seg, txt, area } from '../dom.js';
import { porter, FUERZAS } from '../../engine/matrices.js';
import { NOMBRES_FUERZAS } from '../../engine/derivar.js';
import { fmt, porcentaje } from '../../engine/util.js';
import { medidor10 } from '../charts.js';

export const PREGUNTAS = {
  rivalidad: ['¿Cuántos competidores hay y qué tan parejos están?', '¿Crece el mercado o todos pelean por los mismos clientes?', '¿Es fácil para un cliente cambiarse a otro negocio?', '¿Qué tan parecidos son los productos entre sí?'],
  entrantes: ['¿Cuánto cuesta y cuánto se demora abrir un negocio como el suyo?', '¿Hay permisos, marcas o contactos difíciles de conseguir?', '¿Cómo reaccionarían los competidores actuales ante alguien nuevo?'],
  sustitutos: ['¿Qué otros productos cumplen la misma función que el suyo?', '¿Son más baratos o mejores?', '¿Cuesta mucho al cliente cambiarse a ellos?'],
  proveedores: ['¿Cuántos proveedores tiene para sus insumos principales?', '¿Podría cambiarse fácilmente si suben los precios?', '¿Hay insumos que solo vende uno o dos proveedores?'],
  clientes: ['¿Sus ventas dependen de pocos clientes grandes?', '¿Los clientes comparan precios y presionan por descuentos?', '¿Es fácil para ellos encontrar lo mismo en otra parte?'],
};

const RIESGO = Array.from({ length: 11 }, (_, i) => ({ v: i, t: String(i), cls: i <= 3 ? 'pos' : i >= 7 ? 'neg' : 'mid' }));

export function resultadoPorter(s) {
  const p = porter(s.porter.fuerzas);
  const filas = p.filas
    .map(
      (f) => `<tr><td>${esc(NOMBRES_FUERZAS[f.clave])}</td><td class="n">${porcentaje(f.peso)}</td><td class="n">${f.riesgo === null ? '–' : f.riesgo}</td><td class="n">${f.total === null ? '–' : fmt(f.total)}</td><td>${f.clase === 'amenaza' ? chip('bad', 'Amenaza') : f.clase === 'oportunidad' ? chip('good', 'Oportunidad') : f.clase ? chip('mid', 'Moderado') : ''}</td></tr>`,
    )
    .join('');
  const lect = p.completa
    ? `<div class="r-lectura">Riesgo esperado: <b>${fmt(p.riesgoEsperado)}</b>. Atractividad = 10 − ${fmt(p.riesgoEsperado)} = <b>${fmt(p.atractividad)}</b>, es decir <b>atractividad ${p.nivel.toLowerCase()}</b>. ${p.nivel === 'Alta' ? 'Es una industria donde es relativamente fácil ganar dinero.' : p.nivel === 'Baja' ? 'Es una industria difícil: la competencia o el poder de terceros se llevan buena parte de las ganancias.' : 'Es una industria con ventajas y dificultades parejas.'}</div>`
    : '<div class="aviso">Evalúa las cinco fuerzas para ver la atractividad de la industria.</div>';
  return `${medidor10(p.atractividad)}<div class="tabla-wrap"><table class="tabla"><thead><tr><th>Fuerza</th><th class="n">Peso</th><th class="n">Riesgo (0-10)</th><th class="n">Peso × riesgo</th><th>Lectura</th></tr></thead><tbody>${filas}<tr class="tot"><td>Total</td><td class="n">100%</td><td></td><td class="n">${p.riesgoEsperado === null ? '–' : fmt(p.riesgoEsperado)}</td><td></td></tr></tbody></table></div>${lect}`;
}

export default {
  id: 'porter',
  intro: 'Analice la industria en la que compite con las cinco fuerzas de Porter. Para cada fuerza indique qué tan importante es para su negocio y cuánto riesgo representa hoy.',
  render(s) {
    const tarjetas = FUERZAS.map((k) => {
      const f = s.porter.fuerzas[k];
      return `<div class="tarjeta"><h3>${esc(NOMBRES_FUERZAS[k])}</h3>
        <ul class="fuerza-q">${PREGUNTAS[k].map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
        <div class="rango-fila">
          <div class="etiqueta">Riesgo que representa hoy <span class="fuente">(0 = muy bajo, 10 = muy alto)</span></div>
          ${seg(`porter.fuerzas.${k}.riesgo`, f.riesgo, RIESGO, { cls: 'sem', aria: 'Riesgo de 0 a 10' })}
          <label class="campo" style="flex-direction:row;align-items:center;gap:10px"><span>Importancia para su negocio (1 a 10)</span>${num(`porter.fuerzas.${k}.imp`, f.imp, { min: 1, max: 10, aria: 'Importancia de 1 a 10' })}</label>
          <label class="campo"><span>Por qué (opcional)</span>${txt(`porter.fuerzas.${k}.nota`, f.nota, { ph: 'Una frase que justifique su evaluación', max: 200 })}</label>
        </div></div>`;
    }).join('');
    return `
    ${ayuda('¿Cómo funciona esto?', '<p>Michael Porter propone que la rentabilidad de una industria depende de cinco fuerzas: rivalidad entre competidores, entrada de nuevos competidores, productos sustitutos, poder de los proveedores y poder de los clientes.</p><p>Para cada una se marca el <b>riesgo</b> (0 a 10) y la <b>importancia</b> (1 a 10). La herramienta convierte las importancias en pesos que suman 100%, calcula el riesgo esperado y obtiene <b>atractividad = 10 − riesgo</b>. Entre 0 y 3,33 es baja, entre 3,34 y 6,66 es media y desde 6,67 es alta.</p>')}
    ${tarjetas}
    <div class="tarjeta"><h3>Atractividad de su industria</h3>${live('porter-res', resultadoPorter(s))}</div>`;
  },
  lives: { 'porter-res': resultadoPorter },
};
