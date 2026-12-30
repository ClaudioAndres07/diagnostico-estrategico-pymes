// Piezas que comparten las pantallas de las etapas.
import { esc } from '../dom.js';
import { NIVELES_IMP, OPCIONES_CAL } from '../../engine/guiado.js';
import { requisitos } from '../../engine/requisitos.js';
import { ETAPAS, MAX_COMPETIDORES, estadoEtapa, opcionesMatriz, pantallas, respondida } from '../../engine/etapas.js';
import { empresasMPC } from '../../engine/estado.js';
import { noSabe } from '../../engine/pendientes.js';

export const fila = (opciones, valor, act, datos, etiqueta) =>
  `<div class="escala n${opciones.length}" role="group" aria-label="${esc(etiqueta)}">${opciones
    .map(([v, t]) => `<button type="button" aria-pressed="${v === valor}" data-act="${act}" ${datos} data-v="${v}">${t}</button>`)
    .join('')}</div>`;

export const chip = (textoChip, elegido, act, datos = '') =>
  `<button type="button" class="guia-chip" aria-pressed="${elegido}" data-act="${act}" data-texto="${esc(textoChip)}" ${datos}>${esc(textoChip)}</button>`;

export const propio = (act, datos = '', boton = 'Agregar', etiqueta = '¿Falta algo? Escríbalo') =>
  `<div class="guia-propio"><label for="etapa-propio">${esc(etiqueta)}</label><div class="guia-propio-fila"><input id="etapa-propio" type="text" maxlength="140" autocomplete="off" placeholder="Escriba aquí"><button type="button" class="btn sec" data-act="${act}" ${datos}>${boton}</button></div></div>`;

/** Botón «No sé»: deja la pregunta anotada como pendiente en el informe. */
export const noSe = (s, clave, rotulo = 'No sé') =>
  `<div class="nose"><button type="button" aria-pressed="${noSabe(s, clave)}" data-act="etapaNoSe" data-nk="${esc(clave)}">${rotulo}</button></div>`;

/** Ejemplo visible con el rubro de la persona (no desaparece al escribir). */
export const ejemplo = (t) => `<p class="ejemplo"><b>Por ejemplo:</b> ${esc(t)}</p>`;

export const porQue = (html, tecnico) => `<details class="por-que"><summary>¿Por qué se lo preguntamos?</summary>${html}${tecnico ? `<p class="fuente">En administración esto se llama ${tecnico}.</p>` : ''}</details>`;

export const eyebrow = (p, nombre) => `<p class="guia-tipo">${esc(nombre)}${p.de ? ` · ${p.n} de ${p.de}` : ''}</p>`;

export const titulo = (t, factor = false) => `<h1 class="guia-q${factor ? ' guia-factor' : ''}">${esc(t)}</h1>`;

export const ayudaQ = (t) => `<p class="guia-ayuda">${esc(t)}</p>`;

export const quitar = (act, id, nombre) =>
  `<button type="button" class="icono-borrar" data-act="${act}" data-id="${id}" aria-label="Quitar ${esc(nombre)}">✕</button>`;

export const partes = (lista) => `<ol class="partes">${lista.map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('')}</ol>`;

/** Aviso en la portada de una etapa que todavía no tiene con qué trabajar. */
export const bloqueado = (texto, etapas) =>
  `<div class="faltan"><p>${esc(texto)}</p><div class="acciones">${etapas
    .map((id) => `<button type="button" class="btn sec" data-act="etapaAbrir" data-etapa="${id}">Ir a ${esc(ETAPAS.find((e) => e.id === id).nombre.toLowerCase())}</button>`)
    .join('')}</div></div>`;

export const lista = (items) =>
  items.length ? `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="vacio-msg">Sin respuestas.</p>';

export const bloque = (tituloB, cuerpo, ir) =>
  `<section class="repaso-b"><div class="repaso-t"><h2>${esc(tituloB)}</h2><button type="button" class="btn sec mini" data-act="etapaSaltar" data-a="${ir}">Cambiar</button></div>${cuerpo}</section>`;

/** Lo que falta para completar la etapa, con un enlace a la primera pantalla pendiente de cada parte. */
export function faltan(s, etapaId, partesEtapa) {
  const req = requisitos(s);
  const todas = pantallas(s, etapaId);
  const destino = (tipos, porDefecto) => todas.find((p) => tipos.includes(p.tipo) && !respondida(s, p))?.id || porDefecto;
  const items = partesEtapa.flatMap(([nombre, paso, tipos, porDefecto]) =>
    req[paso].filter((x) => !x.ok).map((x) => ({ nombre, ir: destino(tipos, porDefecto), texto: x.texto })),
  );
  if (!items.length) return '';
  const lista = estadoEtapa(s, ETAPAS.find((e) => e.id === etapaId)).estado === 'listo';
  return `<section class="faltan"><h2>${lista ? 'Conviene completar' : 'Para dejar esta etapa lista falta'}</h2><ul>${items
    .map((x) => `<li><button type="button" class="guia-link" data-act="etapaSaltar" data-a="${x.ir}">${esc(x.nombre)}: ${esc(x.texto.charAt(0).toLowerCase() + x.texto.slice(1))}</button></li>`)
    .join('')}</ul></section>`;
}

export function cuerpoComp(s) {
  const otros = empresasMPC(s).slice(1);
  return `${titulo('¿Con quién compite?')}${ayudaQ(`Anote hasta ${MAX_COMPETIDORES} negocios que sus clientes podrían elegir en lugar del suyo.`)}
    ${otros.map((c) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(c.nombre)}</b>${quitar('etapaQuitarComp', c.id, c.nombre)}</div></div>`).join('')}
    ${otros.length < MAX_COMPETIDORES ? propio('etapaPropioComp', '', 'Agregar', 'Nombre del negocio') : ''}`;
}

const GRUPOS = {
  mefe: [['O', 'Oportunidades', 'Me ayuda'], ['A', 'Amenazas', 'Me perjudica']],
  mefi: [['F', 'Fortalezas', 'Es fortaleza'], ['D', 'Debilidades', 'Es debilidad']],
};

/** Elegir lo que de verdad pesa (MEFE o MEFI). */
export function cuerpoElegir(s, p) {
  const op = opcionesMatriz(s, p.m);
  const grupo = ([tipo, nombre]) => {
    const del = op.filter((o) => o.tipo === tipo);
    const n = del.filter((o) => o.elegido).length;
    return `<h2 class="grupo"><span class="etq ${tipo}">${nombre}</span> <small>${n} elegidas</small></h2>
      <div class="guia-chips">${del.map((o) => chip(o.texto, o.elegido, 'etapaFactor', `data-m="${p.m}" data-tipo="${tipo}" data-origen="${esc(o.origen || '')}"`)).join('') || '<p class="vacio-msg">Nada todavía. Puede escribirlo abajo.</p>'}</div>`;
  };
  return `${titulo(p.m === 'mefe' ? '¿Qué es lo que de verdad pesa?' : 'Dentro de su empresa, ¿qué es lo que más pesa?')}${ayudaQ('Surge de lo que respondió. Deje entre 3 y 8 de cada lado.')}
    ${GRUPOS[p.m].map(grupo).join('')}
    <div class="guia-propio"><label for="etapa-propio">¿Falta algo? Escríbalo</label><input id="etapa-propio" type="text" maxlength="140" autocomplete="off" placeholder="Escriba aquí">
    <div class="acciones">${GRUPOS[p.m].map(([tipo, , boton]) => `<button type="button" class="btn sec" data-act="etapaPropioFactor" data-m="${p.m}" data-tipo="${tipo}">${boton}</button>`).join('')}</div></div>`;
}

const TIPO = { O: 'Oportunidad', A: 'Amenaza', F: 'Fortaleza', D: 'Debilidad' };

/** Importancia y calificación de un factor de la MEFE o la MEFI. */
export function cuerpoFac(s, p) {
  const it = s[p.m].items.find((x) => x.id === p.clave);
  const cal = OPCIONES_CAL[it.tipo];
  return `${eyebrow(p, TIPO[it.tipo])}${titulo(it.texto, true)}
    <fieldset class="guia-pregunta"><legend>¿Qué tan importante es para su negocio?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), it.imp, 'etapaImp', `data-m="${p.m}" data-id="${it.id}" data-nk="fac:${it.id}"`, 'Importancia')}
      ${it.imp !== null && !NIVELES_IMP.some((n) => n.v === it.imp) ? `<p class="fuente">Antes le asignó ${it.imp} de 10. Si elige un nivel, se reemplaza.</p>` : ''}</fieldset>
    <fieldset class="guia-pregunta"><legend>${esc(cal.pregunta)}</legend><div class="guia-opciones">${cal.op.map(([v, t]) => `<button type="button" class="guia-op" aria-pressed="${it.cal === v}" data-act="etapaCal" data-m="${p.m}" data-id="${it.id}" data-nk="fac:${it.id}" data-v="${v}">${esc(t)}</button>`).join('')}</div></fieldset>
    ${noSe(s, `fac:${it.id}`, 'No sé responder esto')}`;
}
