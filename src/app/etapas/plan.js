// Etapa «Tu plan»: qué vas a lograr, cómo lo mides y las primeras acciones.
import { area, btnBorrar, campo, esc, txt } from '../dom.js';
import { diagnostico } from '../../engine/diagnostico.js';
import { factoresDAFO } from '../../engine/derivar.js';
import { empiezaConInfinitivo, objetivoTexto } from '../../engine/plan.js';
import { alternativas } from '../../engine/etapas.js';
import { ayudaQ, bloque, bloqueado, eyebrow, faltan, partes, porQue, titulo } from './comun.js';

const intro = (s) => `${titulo('Tu plan')}${ayudaQ('Aquí la idea elegida se vuelve algo que puedes empezar a hacer.')}
  ${partes([['Objetivo', 'Qué quieres lograr, para qué y cómo.'], ['Meta', 'Cuánto y para cuándo.'], ['Primeras acciones', 'Quién hace qué y con qué fecha.']])}
  ${alternativas(s).length || s.plan.items.length ? '' : bloqueado('Primero necesitas al menos una idea de estrategia.', ['opciones'])}`;

const nombreEst = (s, p) => s.estrategias.find((e) => e.id === p.estId)?.nombre || 'Idea eliminada';
const del = (s, p) => s.plan.items.find((x) => x.id === p.clave);

function cuerpoEstrategia(s) {
  const elegidas = diagnostico(s).elegidas.map((e) => e.id);
  const sinPlan = alternativas(s)
    .filter((e) => !s.plan.items.some((p) => p.estId === e.id))
    .sort((a, b) => elegidas.includes(b.id) - elegidas.includes(a.id));
  const conPlan = s.plan.items
    .map((p) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(nombreEst(s, p))}</b></div><div class="acciones"><button type="button" class="btn sec mini" data-act="etapaSaltar" data-a="objetivo:${p.id}">Editar plan</button><span style="flex:1"></span>${btnBorrar('plan.items', p.id, 'Quitar este plan')}</div></div>`)
    .join('');
  return `${titulo('¿Qué idea vas a llevar a la práctica?')}${ayudaQ(s.plan.items.length ? 'Puedes armar más de un plan, pero conviene partir por uno.' : 'Conviene partir por una sola.')}
    ${conPlan}
    <div class="guia-opciones">${sinPlan.map((e) => `<button type="button" class="guia-op" data-act="etapaArmar" data-id="${e.id}">${esc(e.nombre)}${elegidas.includes(e.id) ? '<small>La que salió primero al comparar</small>' : ''}</button>`).join('')}</div>`;
}

export function objetivoVivo(it) {
  const obj = objetivoTexto(it);
  return `${it.que.trim() && !empiezaConInfinitivo(it.que) ? '<div class="aviso">El objetivo debería partir con un verbo terminado en -ar, -er o -ir.</div>' : ''}${obj ? `<div class="aviso info"><b>Tu objetivo:</b> ${esc(obj)}.</div>` : ''}`;
}

function cuerpoObjetivo(s, p) {
  const it = del(s, p);
  return `${eyebrow(p, nombreEst(s, it))}${titulo('¿Qué vas a lograr?')}
    <div class="campos">
      ${campo('Qué (empieza con un verbo)', area(`plan.items.@${it.id}.que`, it.que, { rows: 2, ph: 'Ej.: Lanzar una línea para turistas' }))}
      ${campo('Para qué', area(`plan.items.@${it.id}.paraQue`, it.paraQue, { rows: 2, ph: 'Ej.: para vender más en temporada alta' }))}
      ${campo('Cómo', area(`plan.items.@${it.id}.como`, it.como, { rows: 2, ph: 'Ej.: con cajas de regalo y un catálogo por WhatsApp' }))}
    </div>
    <div id="obj-vivo" data-id="${it.id}">${objetivoVivo(it)}</div>`;
}

function cuerpoMeta(s, p) {
  const it = del(s, p);
  return `${eyebrow(p, nombreEst(s, it))}${titulo('¿Cómo vas a saber si funcionó?')}
    <div class="campos">
      ${campo('Meta (cuánto)', txt(`plan.items.@${it.id}.meta`, it.meta, { ph: 'Ej.: 20% más de ventas', max: 120 }), 'Una cifra que puedas medir.')}
      ${campo('Qué vas a mirar', txt(`plan.items.@${it.id}.indicador`, it.indicador, { ph: 'Ej.: ventas de cada mes', max: 120 }))}
      ${campo('Quién responde', txt(`plan.items.@${it.id}.responsable`, it.responsable, { max: 80 }))}
      ${campo('Para cuándo', txt(`plan.items.@${it.id}.plazo`, it.plazo, { ph: 'Ej.: 12 meses', max: 60 }))}
    </div>`;
}

function cuerpoAcciones(s, p) {
  const it = del(s, p);
  const f = factoresDAFO(s);
  const vivos = [...f.F, ...f.D, ...f.O, ...f.A];
  const ideas = Object.entries(s.came)
    .filter(([id, t]) => t.trim() && vivos.some((x) => x.id === id) && !it.acciones.some((a) => a.texto === t))
    .slice(0, 8)
    .map(([, t]) => `<button type="button" class="guia-chip" data-act="addAccionCame" data-plan="${it.id}" data-texto="${esc(t)}">${esc(t)}</button>`)
    .join('');
  const tarjetas = it.acciones
    .map(
      (a, i) => `<div class="ficha-f"><div class="campos">
        ${campo(`Acción ${i + 1}`, txt(`plan.items.@${it.id}.acciones.@${a.id}.texto`, a.texto, { ph: '¿Qué hay que hacer?', max: 200 }))}
        ${campo('Responsable', txt(`plan.items.@${it.id}.acciones.@${a.id}.responsable`, a.responsable, { max: 80 }))}
        ${campo('Fecha límite', `<input type="date" data-b="plan.items.@${it.id}.acciones.@${a.id}.fecha" data-fid="f-${a.id}" value="${esc(a.fecha)}">`)}
        ${campo('Qué necesitas', txt(`plan.items.@${it.id}.acciones.@${a.id}.recursos`, a.recursos, { max: 120 }))}
        </div><div class="acciones"><span style="flex:1"></span>${btnBorrar(`plan.items.@${it.id}.acciones`, a.id, 'Quitar acción')}</div></div>`,
    )
    .join('');
  return `${eyebrow(p, nombreEst(s, it))}${titulo('¿Qué vas a hacer primero?')}${ayudaQ('Con dos o tres acciones basta para partir.')}
    ${ideas ? `<p class="etiqueta">Ideas que ya anotaste</p><div class="guia-chips">${ideas}</div>` : ''}
    ${tarjetas}<div class="acciones"><button type="button" class="btn sec" data-act="addAccion" data-plan="${it.id}">+ Agregar acción</button></div>`;
}

function cuerpoImpl(s) {
  const i = s.plan.implementacion;
  return `${titulo('¿Qué tendrías que ajustar?')}${ayudaQ('Opcional. Es lo que suele hacer que un plan no se cumpla.')}
    <div class="campos">
      ${campo('Organización: ¿quién hace qué?', area('plan.implementacion.organizativo', i.organizativo, { rows: 2 }))}
      ${campo('Personas: ¿qué habilidades faltan?', area('plan.implementacion.humano', i.humano, { rows: 2 }))}
      ${campo('Cultura: ¿qué hábitos hay que cuidar o cambiar?', area('plan.implementacion.cultura', i.cultura, { rows: 2 }))}
      ${campo('Control: ¿cómo vas a revisar el avance?', area('plan.implementacion.control', i.control, { rows: 2 }))}
    </div>
    ${porQue('<p>El material del ramo advierte que muchas estrategias fracasan al ponerlas en práctica, por eso conviene pensar antes en esto.</p>')}`;
}

function cuerpoRepaso(s) {
  const planes = s.plan.items
    .map((p) => {
      const acciones = p.acciones.filter((a) => a.texto.trim());
      return bloque(nombreEst(s, p), `<dl class="resumen"><dt>Objetivo</dt><dd>${esc(objetivoTexto(p)) || '<span class="fuente">Sin escribir</span>'}</dd><dt>Meta</dt><dd>${esc(p.meta) || '<span class="fuente">Sin meta</span>'}</dd>${p.plazo ? `<dt>Plazo</dt><dd>${esc(p.plazo)}</dd>` : ''}</dl>
        ${acciones.length ? `<ul>${acciones.map((a) => `<li>${esc(a.texto)}${a.responsable ? ` <span class="fuente">· ${esc(a.responsable)}</span>` : ''}${a.fecha ? ` <span class="fuente">· ${esc(a.fecha.split('-').reverse().join('-'))}</span>` : ''}</li>`).join('')}</ul>` : '<p class="vacio-msg">Sin acciones.</p>'}`, `objetivo:${p.id}`);
    })
    .join('');
  return `${titulo('Tu plan')}
    ${faltan(s, 'plan', [['Plan', 'plan', ['estrategia', 'objetivo', 'meta', 'acciones'], 'estrategia']])}
    ${planes || '<div class="aviso">Todavía no armas un plan.</div>'}
    <div class="acciones"><button type="button" class="btn sec mini" data-act="etapaSaltar" data-a="estrategia">Elegir otra idea</button></div>`;
}

export default {
  intro,
  cuerpos: { estrategia: cuerpoEstrategia, objetivo: cuerpoObjetivo, meta: cuerpoMeta, acciones: cuerpoAcciones, impl: cuerpoImpl, repaso: cuerpoRepaso },
};
