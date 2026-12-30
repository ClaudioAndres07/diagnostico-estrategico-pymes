// Etapa «Tu negocio»: la ficha, una pregunta por pantalla.
import { area, campo, esc, num, sel, txt } from '../dom.js';
import { COMUNAS, RUBROS, TRAMOS_VENTAS, empresasMPC } from '../../engine/estado.js';
import { ejemploRubro } from '../../data/ejemplos-rubro.js';
import { ayudaQ, bloque, cuerpoComp, ejemplo, eyebrow, faltan, lista, partes, porQue, titulo } from './comun.js';

const TEXTOS = {
  negocio: { q: '¿Cómo se llama su negocio?', a: 'Si todavía no tiene nombre, escriba cómo lo identifica.' },
  que: { q: '¿Qué necesidad de sus clientes cubre?', a: 'Considere para qué le compran, no solo qué vende.' },
  quien: { q: '¿A quién le vende?', a: 'Describa a sus clientes más habituales.' },
  como: { q: '¿Cómo lo hace?', a: 'Cómo produce, atiende o entrega.' },
};

const OPCIONES = {
  rubro: { q: '¿A qué se dedica su negocio?', a: 'Seleccione la opción más cercana.', lista: RUBROS },
  comuna: { q: '¿Dónde está?', a: 'Seleccione la comuna o localidad.', lista: COMUNAS },
};

const intro = () => `${titulo('Datos del negocio')}${ayudaQ('Con estos datos el diagnóstico se ajusta a su negocio. Son preguntas cortas, una por pantalla.')}
  ${partes([['Lo básico', 'Nombre, rubro y comuna.'], ['A quién y qué', 'Qué necesidad cubre, para quién y cómo.'], ['Competencia', 'Con quién se compara.']])}`;

function cuerpoTxt(s, p) {
  const q = TEXTOS[p.clave];
  const control = p.clave === 'negocio'
    ? txt('ficha.negocio', s.ficha.negocio, { ph: 'Ej.: Panadería La Esquina', max: 80, aria: q.q })
    : area(`ficha.abell.${p.clave}`, s.ficha.abell[p.clave], { rows: 4, ph: 'Escriba con sus palabras', max: 600, aria: q.q });
  return `${p.de ? eyebrow(p, 'A quién y qué') : ''}${titulo(q.q)}${ayudaQ(q.a)}${p.clave === 'negocio' ? '' : ejemplo(ejemploRubro(s)[p.clave])}${control}
    ${p.clave === 'que' ? porQue('<p>Estas tres respuestas (qué, a quién y cómo) definen en qué negocio está y con quién conviene compararse.</p>', 'modelo de Abell') : ''}`;
}

function cuerpoOps(s, p) {
  const q = OPCIONES[p.clave];
  return `${titulo(q.q)}${ayudaQ(q.a)}<div class="guia-opciones" role="group" aria-label="${esc(q.q)}">${q.lista
    .map((o) => `<button type="button" class="guia-op" aria-pressed="${s.ficha[p.clave] === o}" data-act="etapaElegirOp" data-k="${p.clave}" data-v="${esc(o)}">${esc(o)}</button>`)
    .join('')}</div>`;
}

function cuerpoDatos(s) {
  const f = s.ficha;
  return `${titulo('Información adicional')}${ayudaQ('Todo esto es opcional. Ayuda a que el informe quede más completo.')}
    <div class="campos">
      ${campo('Su nombre', txt('ficha.emprendedor', f.emprendedor, { max: 80 }))}
      ${campo('Año en que partió', num('ficha.inicio', f.inicio === '' ? '' : Number(f.inicio), { min: 1950, max: 2100 }))}
      ${campo('Personas que trabajan (contándote)', num('ficha.trabajadores', f.trabajadores === '' ? '' : Number(f.trabajadores), { min: 0, max: 5000 }))}
      ${campo('Ventas aproximadas', sel('ficha.ventas', f.ventas, TRAMOS_VENTAS.map((r) => [r, r])), 'Solo como referencia. No se usa en los cálculos.')}
      ${campo('Su negocio en pocas palabras', area('ficha.descripcion', f.descripcion, { rows: 3, ph: '¿Qué vende? ¿Cómo es un día normal?' }))}
    </div>`;
}

function cuerpoProposito(s) {
  const f = s.ficha;
  return `${titulo('¿Hacia dónde quiere llegar?')}${ayudaQ('Opcional. Si no tiene misión o visión, déjelo en blanco.')}
    <div class="campos">
      ${campo('¿Para qué quiere este diagnóstico?', area('ficha.objetivoDiagnostico', f.objetivoDiagnostico, { rows: 2 }))}
      ${campo('Misión: ¿para qué existe su negocio?', area('ficha.mision', f.mision, { rows: 2 }))}
      ${campo('Visión: ¿cómo quiere verlo en unos años?', area('ficha.vision', f.vision, { rows: 2 }))}
      ${campo('Valores: ¿qué no se transa?', area('ficha.valores', f.valores, { rows: 2 }))}
    </div>`;
}

function cuerpoRepaso(s) {
  const f = s.ficha;
  const dato = (t) => (t ? esc(t) : '<span class="fuente">Sin respuesta</span>');
  return `${titulo('Así es su negocio')}
    ${faltan(s, 'negocio', [['Datos del negocio', 'ficha', ['txt', 'ops', 'comp'], 'nombre']])}
    ${bloque('Lo básico', `<p><b>${dato(f.negocio)}</b><br>${dato(f.rubro)} · ${dato(f.comuna)}</p>`, 'nombre')}
    ${bloque('A quién y qué', `<dl class="resumen"><dt>Necesidad</dt><dd>${dato(f.abell.que)}</dd><dt>Clientes</dt><dd>${dato(f.abell.quien)}</dd><dt>Cómo</dt><dd>${dato(f.abell.como)}</dd></dl>`, 'que')}
    ${bloque('Sus competidores', lista(empresasMPC(s).slice(1).map((c) => c.nombre)), 'comp')}`;
}

export default {
  intro,
  cuerpos: { txt: cuerpoTxt, ops: cuerpoOps, comp: cuerpoComp, datos: cuerpoDatos, proposito: cuerpoProposito, repaso: cuerpoRepaso },
};
