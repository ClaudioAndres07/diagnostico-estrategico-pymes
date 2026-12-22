// Etapa «Tu negocio»: la ficha, una pregunta por pantalla.
import { area, campo, esc, num, sel, txt } from '../dom.js';
import { COMUNAS, RUBROS, TRAMOS_VENTAS, empresasMPC } from '../../engine/estado.js';
import { ayudaQ, bloque, cuerpoComp, eyebrow, faltan, lista, partes, porQue, titulo } from './comun.js';

const TEXTOS = {
  negocio: { q: '¿Cómo se llama tu negocio?', a: 'Si todavía no tiene nombre, escribe cómo lo llamas tú.', ph: 'Ej.: Panadería La Esquina' },
  que: { q: '¿Qué necesidad de tus clientes cubres?', a: 'Piensa en para qué te compran, no solo en qué vendes.', ph: 'Ej.: Pan fresco y pastelería para el desayuno y las celebraciones.' },
  quien: { q: '¿A quién le vendes?', a: 'Describe a tus clientes más habituales.', ph: 'Ej.: Familias del barrio, oficinas cercanas, turistas.' },
  como: { q: '¿Cómo lo haces?', a: 'Cómo produces, atiendes o entregas.', ph: 'Ej.: Elaboración propia, venta en local y por WhatsApp.' },
};

const OPCIONES = {
  rubro: { q: '¿A qué se dedica tu negocio?', a: 'Elige lo que más se parezca.', lista: RUBROS },
  comuna: { q: '¿Dónde está?', a: 'Elige la comuna o localidad.', lista: COMUNAS },
};

const intro = () => `${titulo('Tu negocio')}${ayudaQ('Con estos datos el diagnóstico queda a tu medida. Son preguntas cortas, una por pantalla.')}
  ${partes([['Lo básico', 'Nombre, rubro y comuna.'], ['A quién y qué', 'Qué necesidad cubres, para quién y cómo.'], ['Competencia', 'Con quién te comparas.']])}`;

function cuerpoTxt(s, p) {
  const q = TEXTOS[p.clave];
  const control = p.clave === 'negocio'
    ? txt('ficha.negocio', s.ficha.negocio, { ph: q.ph, max: 80, aria: q.q })
    : area(`ficha.abell.${p.clave}`, s.ficha.abell[p.clave], { rows: 4, ph: q.ph, max: 600, aria: q.q });
  return `${p.de ? eyebrow(p, 'A quién y qué') : ''}${titulo(q.q)}${ayudaQ(q.a)}${control}
    ${p.clave === 'que' ? porQue('<p>Estas tres respuestas (qué, a quién y cómo) son el modelo de Abell. Definen en qué negocio estás y con quién te conviene compararte.</p>') : ''}`;
}

function cuerpoOps(s, p) {
  const q = OPCIONES[p.clave];
  return `${titulo(q.q)}${ayudaQ(q.a)}<div class="guia-opciones" role="group" aria-label="${esc(q.q)}">${q.lista
    .map((o) => `<button type="button" class="guia-op" aria-pressed="${s.ficha[p.clave] === o}" data-act="etapaElegirOp" data-k="${p.clave}" data-v="${esc(o)}">${esc(o)}</button>`)
    .join('')}</div>`;
}

function cuerpoDatos(s) {
  const f = s.ficha;
  return `${titulo('Cuéntanos un poco más')}${ayudaQ('Todo esto es opcional. Ayuda a que el informe quede más completo.')}
    <div class="campos">
      ${campo('Tu nombre', txt('ficha.emprendedor', f.emprendedor, { max: 80 }))}
      ${campo('Año en que partió', num('ficha.inicio', f.inicio === '' ? '' : Number(f.inicio), { min: 1950, max: 2100 }))}
      ${campo('Personas que trabajan (contándote)', num('ficha.trabajadores', f.trabajadores === '' ? '' : Number(f.trabajadores), { min: 0, max: 5000 }))}
      ${campo('Ventas aproximadas', sel('ficha.ventas', f.ventas, TRAMOS_VENTAS.map((r) => [r, r])), 'Solo como referencia. No se usa en los cálculos.')}
      ${campo('Tu negocio en pocas palabras', area('ficha.descripcion', f.descripcion, { rows: 3, ph: '¿Qué vendes? ¿Cómo es un día normal?' }))}
    </div>`;
}

function cuerpoProposito(s) {
  const f = s.ficha;
  return `${titulo('¿Hacia dónde quieres ir?')}${ayudaQ('Opcional. Si no tienes misión o visión, déjalo en blanco.')}
    <div class="campos">
      ${campo('¿Para qué quieres este diagnóstico?', area('ficha.objetivoDiagnostico', f.objetivoDiagnostico, { rows: 2, ph: 'Ej.: Decidir si abrir un segundo local.' }))}
      ${campo('Misión: ¿para qué existe tu negocio?', area('ficha.mision', f.mision, { rows: 2 }))}
      ${campo('Visión: ¿cómo lo quieres ver en unos años?', area('ficha.vision', f.vision, { rows: 2 }))}
      ${campo('Valores: ¿qué no se transa?', area('ficha.valores', f.valores, { rows: 2 }))}
    </div>`;
}

function cuerpoRepaso(s) {
  const f = s.ficha;
  const dato = (t) => (t ? esc(t) : '<span class="fuente">Sin respuesta</span>');
  return `${titulo('Así es tu negocio')}
    ${faltan(s, 'negocio', [['Tu negocio', 'ficha', ['txt', 'ops', 'comp'], 'nombre']])}
    ${bloque('Lo básico', `<p><b>${dato(f.negocio)}</b><br>${dato(f.rubro)} · ${dato(f.comuna)}</p>`, 'nombre')}
    ${bloque('A quién y qué', `<dl class="resumen"><dt>Necesidad</dt><dd>${dato(f.abell.que)}</dd><dt>Clientes</dt><dd>${dato(f.abell.quien)}</dd><dt>Cómo</dt><dd>${dato(f.abell.como)}</dd></dl>`, 'que')}
    ${bloque('Tus competidores', lista(empresasMPC(s).slice(1).map((c) => c.nombre)), 'comp')}`;
}

export default {
  intro,
  cuerpos: { txt: cuerpoTxt, ops: cuerpoOps, comp: cuerpoComp, datos: cuerpoDatos, proposito: cuerpoProposito, repaso: cuerpoRepaso },
};
