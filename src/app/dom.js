// Helpers para construir HTML. Todo valor del usuario pasa por esc().
export const esc = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const attrs = (o) =>
  Object.entries(o || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`))
    .join(' ');

/** Campo de texto de una línea. `ruta` es la ruta del dato dentro del estado. */
export function txt(ruta, valor, o = {}) {
  return `<input type="${o.type || 'text'}" data-b="${esc(ruta)}" data-fid="${esc(ruta)}" value="${esc(valor)}" ${attrs({ placeholder: o.ph, 'aria-label': o.aria, maxlength: o.max || 200, list: o.list, autocomplete: 'off' })}>`;
}

export function num(ruta, valor, o = {}) {
  return `<input type="number" data-b="${esc(ruta)}" data-num="1" data-fid="${esc(ruta)}" value="${valor ?? ''}" ${attrs({ min: o.min, max: o.max, step: o.step || 1, 'aria-label': o.aria, inputmode: 'numeric' })}>`;
}

export function area(ruta, valor, o = {}) {
  return `<textarea data-b="${esc(ruta)}" data-fid="${esc(ruta)}" rows="${o.rows || 3}" ${attrs({ placeholder: o.ph, 'aria-label': o.aria, maxlength: o.max || 1200 })}>${esc(valor)}</textarea>`;
}

/** Lista desplegable. opciones: [[valor, texto], ...]. Cambia el dato y vuelve a dibujar el paso. */
export function sel(ruta, valor, opciones, o = {}) {
  const vac = o.vacio === undefined ? 'Seleccione una opción' : o.vacio;
  const ops = (vac === false ? [] : [['', vac]]).concat(opciones);
  return `<select data-b="${esc(ruta)}" data-fid="${esc(ruta)}" ${o.render ? 'data-r="1"' : ''} ${o.num ? 'data-num="1"' : ''} ${attrs({ 'aria-label': o.aria })}>${ops
    .map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valor ?? '') ? 'selected' : ''}>${esc(t)}</option>`)
    .join('')}</select>`;
}

/**
 * Botones de una sola elección (radio). opciones: [{v, t, title, cls}].
 * Hacer clic en la opción ya elegida la quita (deja el dato sin responder).
 */
export function seg(ruta, valor, opciones, o = {}) {
  const botones = opciones
    .map(
      (op) =>
        `<button type="button" role="radio" aria-checked="${String(op.v) === String(valor)}" class="${esc(op.cls || '')}" data-act="set" data-ruta="${esc(ruta)}" data-val="${esc(op.v)}" ${o.sinQuitar ? 'data-sinquitar="1"' : ''} data-fid="${esc(ruta + '#' + op.v)}" ${op.title ? `title="${esc(op.title)}"` : ''}>${esc(op.t)}</button>`,
    )
    .join('');
  return `<div class="seg ${o.cls || ''}" role="radiogroup" ${attrs({ 'aria-label': o.aria })}>${botones}</div>`;
}

export function campo(etiqueta, control, ayuda) {
  return `<label class="campo"><span>${esc(etiqueta)}</span>${ayuda ? `<span class="ayuda-campo">${esc(ayuda)}</span>` : ''}${control}</label>`;
}

export function ayuda(titulo, html) {
  return `<details class="ayuda"><summary>${esc(titulo)}</summary>${html}</details>`;
}

export function btnBorrar(lista, id, aria = 'Quitar') {
  return `<button type="button" class="icono-borrar" data-act="del" data-lista="${esc(lista)}" data-id="${esc(id)}" aria-label="${esc(aria)}" title="${esc(aria)}">✕</button>`;
}

export function sugerencias(items, accion, extra = {}) {
  if (!items.length) return '';
  const datos = Object.entries(extra).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<div class="sugerencias" aria-label="Sugerencias">${items
    .map((t) => `<button type="button" class="sug" data-act="${accion}" data-texto="${esc(t)}" ${datos}>${esc(t)}</button>`)
    .join('')}</div>`;
}

export function chip(clase, t) {
  return `<span class="chip ${clase}">${esc(t)}</span>`;
}

export function aviso(html, clase = '') {
  return `<div class="aviso ${clase}">${html}</div>`;
}

/** Región que se vuelve a calcular mientras la persona escribe. */
export function live(nombre, html) {
  return `<div data-live="${esc(nombre)}">${html}</div>`;
}

/** Celda cuyo texto se recalcula sin volver a dibujar la tabla. */
export function cell(clave, texto, cls = '') {
  return `<span data-cell="${esc(clave)}" class="${cls}">${esc(texto)}</span>`;
}
