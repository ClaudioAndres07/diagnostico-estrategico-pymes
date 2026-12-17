import { ayuda, aviso, area, btnBorrar, esc, sel, txt } from '../dom.js';
import { diagnostico } from '../../engine/diagnostico.js';
import { empiezaConInfinitivo, objetivoTexto } from '../../engine/plan.js';
import { factoresDAFO } from '../../engine/derivar.js';

export default {
  id: 'plan',
  intro: 'Convierte la estrategia elegida en un plan que puedas empezar a ejecutar: un objetivo claro, una meta que se pueda medir y las primeras acciones con responsable y fecha.',
  render(s) {
    const d = diagnostico(s);
    const sinPlan = s.estrategias.filter((e) => e.nombre.trim() && !s.plan.items.some((p) => p.estId === e.id));
    const sugeridas = d.elegidas.filter((e) => sinPlan.some((x) => x.id === e.id));
    if (!s.estrategias.length) {
      return aviso('Primero define y compara tus alternativas de estrategia. <button type="button" class="btn mini sec" data-go="dafo">Ir al DAFO</button>');
    }
    const came = Object.entries(s.came).filter(([, t]) => t.trim());
    const f = factoresDAFO(s);
    const todos = [...f.F, ...f.D, ...f.O, ...f.A];
    const planes = s.plan.items
      .map((p) => {
        const est = s.estrategias.find((e) => e.id === p.estId);
        const obj = objetivoTexto(p);
        const acciones = p.acciones
          .map(
            (a, i) => `<div class="estr-entrada"><label class="campo"><span>Acción ${i + 1}</span>${txt(`plan.items.@${p.id}.acciones.@${a.id}.texto`, a.texto, { ph: '¿Qué hay que hacer?', max: 200 })}</label>
            <div class="grid3" style="margin-top:8px"><label class="campo"><span>Responsable</span>${txt(`plan.items.@${p.id}.acciones.@${a.id}.responsable`, a.responsable, { max: 80 })}</label><label class="campo"><span>Fecha límite</span><input type="date" data-b="plan.items.@${p.id}.acciones.@${a.id}.fecha" data-fid="f-${a.id}" value="${esc(a.fecha)}"></label><label class="campo"><span>Recursos necesarios</span>${txt(`plan.items.@${p.id}.acciones.@${a.id}.recursos`, a.recursos, { max: 120 })}</label></div>
            <div class="acciones">${btnBorrar(`plan.items.@${p.id}.acciones`, a.id, 'Quitar acción')}</div></div>`,
          )
          .join('');
        const sug = came
          .filter(([id]) => todos.some((x) => x.id === id))
          .slice(0, 8)
          .map(([id, t]) => `<button type="button" class="sug" data-act="addAccionCame" data-plan="${p.id}" data-texto="${esc(t)}">${esc(t.length > 80 ? t.slice(0, 77) + '…' : t)}</button>`)
          .join('');
        return `<div class="tarjeta"><h3>Plan para: ${esc(est ? est.nombre : 'estrategia eliminada')}</h3>
          <div style="display:grid;gap:12px">
            <label class="campo"><span>1. ¿Qué vas a lograr?</span><span class="ayuda-campo">Empieza con un verbo en infinitivo (aumentar, abrir, reducir…).</span>${area(`plan.items.@${p.id}.que`, p.que, { rows: 2, ph: 'Ej.: Lanzar una línea de productos para turistas' })}</label>
            ${p.que.trim() && !empiezaConInfinitivo(p.que) ? '<div class="aviso">El objetivo debería partir con un verbo en infinitivo (termina en -ar, -er o -ir).</div>' : ''}
            <label class="campo"><span>2. ¿Para qué?</span>${area(`plan.items.@${p.id}.paraQue`, p.paraQue, { rows: 2, ph: 'Ej.: aumentar las ventas en temporada alta' })}</label>
            <label class="campo"><span>3. ¿Cómo?</span>${area(`plan.items.@${p.id}.como`, p.como, { rows: 2, ph: 'Ej.: mediante cajas de regalo y un catálogo en WhatsApp' })}</label>
            ${obj ? `<div class="aviso info"><b>Tu objetivo:</b> ${esc(obj)}.</div>` : ''}
            <div class="grid2"><label class="campo"><span>Meta (cuánto)</span><span class="ayuda-campo">Una cifra que puedas medir.</span>${txt(`plan.items.@${p.id}.meta`, p.meta, { ph: 'Ej.: +20% de ventas', max: 120 })}</label>
            <label class="campo"><span>Indicador</span><span class="ayuda-campo">Qué vas a mirar para saber si vas bien.</span>${txt(`plan.items.@${p.id}.indicador`, p.indicador, { max: 120 })}</label>
            <label class="campo"><span>Responsable general</span>${txt(`plan.items.@${p.id}.responsable`, p.responsable, { max: 80 })}</label>
            <label class="campo"><span>Plazo</span>${txt(`plan.items.@${p.id}.plazo`, p.plazo, { ph: 'Ej.: 12 meses', max: 60 })}</label></div>
          </div>
          <h3 style="margin-top:18px">Acciones</h3>${acciones}
          ${sug ? `<div class="etiqueta" style="margin-top:6px">Ideas de tu matriz CAME</div><div class="sugerencias">${sug}</div>` : ''}
          <div class="acciones"><button type="button" class="btn sec mini" data-act="addAccion" data-plan="${p.id}">+ Agregar acción</button><span style="flex:1"></span>${btnBorrar('plan.items', p.id, 'Quitar este plan')}</div></div>`;
      })
      .join('');
    const nuevo = sinPlan.length
      ? `<div class="tarjeta"><h3>${s.plan.items.length ? 'Armar otro plan' : 'Empezar el plan'}</h3>
        ${sugeridas.length && !s.plan.items.length ? `<p class="sub">Según la MPEC, la estrategia elegida es:</p>` : '<p class="sub">Elige la estrategia para la que quieres armar el plan.</p>'}
        <div class="acciones">${(sugeridas.length ? sugeridas : sinPlan).map((e) => `<button type="button" class="btn mini" data-act="addPlan" data-id="${e.id}">Armar plan: ${esc(e.nombre.length > 70 ? e.nombre.slice(0, 67) + '…' : e.nombre)}</button>`).join('')}</div>
        ${sugeridas.length && sinPlan.length > sugeridas.length ? `<div class="acciones">${sinPlan.filter((e) => !sugeridas.some((x) => x.id === e.id)).map((e) => `<button type="button" class="btn sec mini" data-act="addPlan" data-id="${e.id}">${esc(e.nombre.length > 60 ? e.nombre.slice(0, 57) + '…' : e.nombre)}</button>`).join('')}</div>` : ''}
      </div>`
      : '';
    const impl = s.plan.implementacion;
    return `${ayuda('Cómo armar un buen plan', '<p>Un plan sencillo responde: <b>qué</b> vas a lograr, <b>para qué</b>, <b>cómo</b>, <b>cuánto</b> (la meta), <b>quién</b> y <b>cuándo</b>. Los estudios citados en el material del ramo indican que entre 70% y 90% de las estrategias fracasan al implementarse, así que vale la pena definir bien los responsables y las fechas.</p>')}
    ${planes}${nuevo}
    <div class="tarjeta"><h3>Para que funcione en la práctica <span class="fuente">(opcional)</span></h3><p class="sub">La estructura debe seguir a la estrategia. Anota qué tendrías que ajustar.</p>
      <div class="grid2">
        <label class="campo"><span>Organización: ¿quién hace qué?</span>${area('plan.implementacion.organizativo', impl.organizativo, { rows: 2 })}</label>
        <label class="campo"><span>Personas: ¿qué habilidades faltan?</span>${area('plan.implementacion.humano', impl.humano, { rows: 2 })}</label>
        <label class="campo"><span>Cultura: ¿qué hábitos hay que cuidar o cambiar?</span>${area('plan.implementacion.cultura', impl.cultura, { rows: 2 })}</label>
        <label class="campo"><span>Control: ¿cómo vas a revisar el avance?</span>${area('plan.implementacion.control', impl.control, { rows: 2 })}</label>
      </div></div>`;
  },
};
