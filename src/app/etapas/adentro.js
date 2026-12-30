// Etapa «Lo de adentro»: áreas, forma de trabajar, recursos y lo que más pesa.
import { area, campo, chip as etiqueta, esc, sel } from '../dom.js';
import { anillo14 } from '../charts.js';
import { AREAS_INTERNAS } from '../../engine/estado.js';
import { TIPOS_RECURSO, TODAS_ACTIVIDADES, cadena, lecturaMEFI, matrizFactores, vrio } from '../../engine/matrices.js';
import { ayudaQ, bloque, chip, cuerpoElegir, cuerpoFac, eyebrow, faltan, fila, lista, noSe, partes, porQue, propio, quitar, titulo } from './comun.js';

const NIVEL = [[1, 'Muy flojo'], [2, 'Flojo'], [3, 'Normal'], [4, 'Bueno'], [5, 'Muy bueno']];
const COMPARA = [['inferior', 'Peor'], ['equivalente', 'Parecido'], ['superior', 'Mejor']];
const VRIO = [
  ['v', '¿Te ayuda a atender mejor a tus clientes o a ganarles a otros?'],
  ['r', '¿Lo tienen pocos o ninguno de tus competidores?'],
  ['i', '¿Le costaría mucho a la competencia copiarlo?'],
  ['o', '¿Tu negocio está organizado para aprovecharlo bien?'],
];
export const SUG_RECURSOS = ['Local bien ubicado', 'Equipos y herramientas', 'Recetas o técnicas propias', 'Experiencia del equipo', 'Marca conocida', 'Buena atención', 'Proveedores de confianza', 'Clientes fieles'];

const intro = () => `${titulo('Lo de adentro')}${ayudaQ('Aquí miras lo que sí controlas. La idea es ser sincero: lo flojo también cuenta.')}
  ${partes([['Áreas del negocio', 'Producción, ventas, plata, personas y gestión.'], ['Cómo trabajas', 'Tus actividades comparadas con la competencia.'], ['Lo que tienes', 'Recursos que te dan ventaja.'], ['Lo más importante', 'Las fortalezas y debilidades que pesan.']])}`;

function cuerpoArea(s, p) {
  const a = AREAS_INTERNAS.find((x) => x.clave === p.clave);
  const items = s.perfil.items.filter((i) => i.area === p.clave);
  const libres = a.sugerencias.filter((t) => !items.some((i) => i.texto === t));
  const tarjetas = items
    .map(
      (it) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(it.texto)}</b>${quitar('etapaQuitarPerfil', it.id, it.texto)}</div>${fila(NIVEL, it.val, 'etapaPerfilVal', `data-id="${it.id}" data-nk="area:${it.id}"`, it.texto)}${noSe(s, `area:${it.id}`)}</div>`,
    )
    .join('');
  return `${eyebrow(p, 'Áreas del negocio')}${titulo(a.nombre)}${ayudaQ('¿Cómo estás en cada punto? Quita lo que no aplique a tu negocio.')}
    ${tarjetas}<div class="guia-chips">${libres.map((t) => chip(t, false, 'etapaPerfil', `data-area="${a.clave}"`)).join('')}</div>
    ${propio('etapaPropioPerfil', `data-area="${a.clave}"`)}`;
}

function cuerpoAct(s, p) {
  const a = TODAS_ACTIVIDADES.find((x) => x.clave === p.clave);
  const d = s.cadena.actividades[p.clave] || {};
  return `${eyebrow(p, `Cómo trabajas: ${a.nombre.toLowerCase()}`)}${titulo(a.pregunta)}
    ${campo('Cuéntalo en una frase (opcional)', area(`cadena.actividades.${a.clave}.desc`, d.desc || '', { rows: 2, max: 300 }))}
    <fieldset class="guia-pregunta"><legend>Comparado con tu competencia, ¿cómo lo haces?</legend>${fila(COMPARA, d.comp || null, 'etapaCadena', `data-k="${a.clave}" data-nk="act:${a.clave}"`, 'Comparación')}</fieldset>${noSe(s, `act:${a.clave}`)}
    ${porQue('<p>Si en una actividad eres mejor que tu competencia tienes una ventaja, y si eres peor, una desventaja.</p>', 'la cadena de valor de Porter')}`;
}

function cuerpoEslabones(s) {
  return `${titulo('¿Algo de lo que haces mejora otra cosa?')}${ayudaQ('Opcional. Si no se te ocurre nada, salta.')}
    <div class="campos">
      ${campo('Dentro de tu negocio', area('cadena.horizontales', s.cadena.horizontales, { rows: 3, ph: 'Ej.: Revisar mejor la producción reduce los reclamos.' }), 'Eslabones horizontales.')}
      ${campo('Con proveedores o clientes', area('cadena.verticales', s.cadena.verticales, { rows: 3, ph: 'Ej.: Pedidos justo a tiempo que bajan lo que guardo.' }), 'Eslabones verticales.')}
    </div>`;
}

function cuerpoRecursos(s) {
  const items = s.vrio.items.filter((i) => i.texto.trim());
  const libres = SUG_RECURSOS.filter((t) => !items.some((i) => i.texto === t));
  return `${titulo('¿Qué tienes o sabes hacer bien?')}${ayudaQ('Elige al menos 3. Después revisamos uno por uno si te dan ventaja.')}
    <div class="guia-chips">${items.map((i) => chip(i.texto, true, 'etapaRecurso')).join('')}${libres.map((t) => chip(t, false, 'etapaRecurso')).join('')}</div>
    ${propio('etapaPropioRecurso')}`;
}

function cuerpoRec(s, p) {
  const it = s.vrio.items.find((x) => x.id === p.clave);
  const r = vrio(it);
  const preguntas = [];
  for (const [k, q] of VRIO) {
    const v = it[k] === true ? 'si' : it[k] === false ? 'no' : null;
    preguntas.push(`<fieldset class="guia-pregunta"><legend>${esc(q)}</legend>${fila([['si', 'Sí'], ['no', 'No']], v, 'etapaVrio', `data-id="${it.id}" data-k="${k}" data-nk="vrio:${it.id}:${k}"`, q).replace('escala n2', 'escala n3')}${noSe(s, `vrio:${it.id}:${k}`)}</fieldset>`);
    if (v !== 'si') break;
  }
  const clase = r.tipo === 'F' ? 'good' : r.tipo === 'D' ? 'bad' : 'mid';
  return `${eyebrow(p, 'Lo que tienes')}${titulo(it.texto, true)}${preguntas.join('')}
    ${r.resultado ? `<p class="resultado-rec" role="status">${etiqueta(clase, r.resultado)}</p>` : ''}
    ${campo('Tipo de recurso (opcional)', sel(`vrio.items.@${it.id}.tipo`, it.tipo, TIPOS_RECURSO.map((t) => [t.v, t.t]), { vacio: 'Elige…' }))}
    ${porQue('<p>Sirve para saber si eso que tienes te da ventaja: si es valioso, poco común, difícil de copiar y bien aprovechado. En cuanto una respuesta es «No», no hace falta seguir preguntando.</p>', 'análisis VRIO')}`;
}

function cuerpoRepaso(s) {
  const m = matrizFactores(s.mefi.items, ['F', 'D']);
  const listos = m.filas.filter((f) => !f.incompleta);
  const top = (tipo) => listos.filter((f) => f.tipo === tipo).sort((a, b) => b.peso - a.peso).slice(0, 3).map((f) => f.texto);
  const c = cadena(s.cadena.actividades);
  const recursos = s.vrio.items.filter((i) => i.texto.trim()).map((i) => `${i.texto}: ${vrio(i).resultado?.toLowerCase() || 'sin evaluar'}`);
  const pendientes = m.filas.length - listos.length;
  return `${titulo('Así se ve lo de adentro')}
    ${pendientes ? `<div class="aviso">${pendientes} factor(es) sin responder no suman en el puntaje.</div>` : ''}
    ${listos.length && listos.length < 6 ? '<div class="aviso">Con menos de 6 factores, toma el puntaje solo como referencia.</div>' : ''}
    <section class="guia-med"><h2>Tu negocio por dentro</h2><p class="fuente">Fortalezas y debilidades, de 1 a 4</p>${listos.length ? `${anillo14(m.total, 'Tu negocio por dentro')}<p class="an-nota">La raya marca el promedio: 2,50</p><div class="r-lectura">${esc(lecturaMEFI(m.total).texto)}</div>` : '<p class="vacio-msg">Elige y califica factores para ver el puntaje.</p>'}</section>
    ${faltan(s, 'adentro', [['Áreas', 'perfil', ['area'], 'area:operaciones'], ['Cómo trabajas', 'cadena', ['act'], 'act:log_entrada'], ['Lo que tienes', 'recursos', ['recursos', 'rec'], 'recursos'], ['Lo más importante', 'mefi', ['elegir', 'fac'], 'elegir']])}
    ${bloque('Fortalezas que más pesan', lista(top('F')), 'elegir')}
    ${bloque('Debilidades que más pesan', lista(top('D')), 'elegir')}
    ${bloque('Frente a la competencia', c.evaluadas ? `<p>Haces mejor <b>${c.ventajas.length}</b> y peor <b>${c.desventajas.length}</b> de ${c.evaluadas} actividades.</p>` : '<p class="vacio-msg">Sin comparar.</p>', 'act:log_entrada')}
    ${bloque('Tus recursos', lista(recursos), 'recursos')}`;
}

export default {
  intro,
  cuerpos: { area: cuerpoArea, act: cuerpoAct, eslabones: cuerpoEslabones, recursos: cuerpoRecursos, rec: cuerpoRec, elegir: cuerpoElegir, fac: cuerpoFac, repaso: cuerpoRepaso },
};
