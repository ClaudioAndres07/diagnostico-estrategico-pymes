// Segunda opinión con IA, opcional. El motor de cálculo no sabe que esto existe.
// La clave vive solo en memoria. Solo se guarda en este navegador si la persona lo pide,
// en una llave aparte que nunca entra en los respaldos ni en los informes.
import { esc } from './dom.js';
import { LISTA, PROVEEDORES } from '../ia/proveedores.js';
import { listarModelos, generar } from '../ia/cliente.js';
import { ErrorIA } from '../ia/errores.js';
import { promptRevision } from '../ia/prompt.js';
import { validarRevision } from '../ia/validar.js';
import { PASOS } from '../engine/progreso.js';

const LLAVE_RECORDAR = 'dep.ia.v1';
const PASOS_VALIDOS = PASOS.map((p) => p.id);

const est = {
  prov: 'gemini',
  clave: {}, // proveedor -> clave (solo memoria)
  modelos: {}, // proveedor -> lista de modelos
  modelo: {}, // proveedor -> id elegido
  estado: {}, // proveedor -> 'sin' | 'comprobando' | 'ok' | 'error'
  aviso: {}, // proveedor -> {codigo, mensaje, accion}
  recordar: false,
  pidiendo: false,
  ctl: null,
  resultado: null, // {observaciones}
  fallo: null, // ErrorIA
};

let dep = { proyecto: () => null, sample: () => null };

/** En el artefacto de Claude la red está cerrada: allí solo funciona la IA propia de la plataforma. */
export const enArtefacto = () => !!(typeof window !== 'undefined' && window.claude && window.claude.use);

function leerRecordada() {
  try {
    const o = JSON.parse(window.localStorage.getItem(LLAVE_RECORDAR) || 'null');
    if (!o || typeof o !== 'object') return;
    if (PROVEEDORES[o.prov]) est.prov = o.prov;
    for (const id of Object.keys(PROVEEDORES)) {
      if (typeof o.clave?.[id] === 'string' && o.clave[id]) est.clave[id] = o.clave[id];
      if (typeof o.modelo?.[id] === 'string') est.modelo[id] = o.modelo[id];
    }
    est.recordar = Object.keys(est.clave).length > 0;
  } catch {
    /* sin almacenamiento: no se recuerda nada */
  }
}

function escribirRecordada() {
  try {
    if (!est.recordar) {
      window.localStorage.removeItem(LLAVE_RECORDAR);
      return;
    }
    window.localStorage.setItem(LLAVE_RECORDAR, JSON.stringify({ prov: est.prov, clave: est.clave, modelo: est.modelo }));
  } catch {
    /* si no se puede guardar, la clave queda solo en memoria */
  }
}

export function iniciarIA(opciones) {
  dep = { ...dep, ...opciones };
  if (!enArtefacto()) leerRecordada();
  // Campos propios: no pasan por el estado del proyecto.
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || !el.matches || !el.matches('[data-ia-clave]')) return;
    est.clave[est.prov] = el.value.trim();
    est.estado[est.prov] = 'sin';
    est.aviso[est.prov] = null;
    est.modelos[est.prov] = null;
    if (est.recordar) escribirRecordada();
    pintarEstado();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el && el.matches && el.matches('[data-ia-modelo]')) {
      est.modelo[est.prov] = el.value;
      if (est.recordar) escribirRecordada();
    }
  });
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el && el.id === 'ia-envio' && el.open) pintarEnvio();
  }, true);
}

/* ------------------------------------------------------------------ */
/* HTML de la tarjeta                                                  */
/* ------------------------------------------------------------------ */

const ETQ_ESTADO = { sin: 'Sin conectar', comprobando: 'Comprobando…', ok: 'Conectada', error: 'Con error' };
const estadoDe = (id) => est.estado[id] || 'sin';
const mascara = (k) => (k ? '••••' + k.slice(-4) : '');

function cuerpoBYOK() {
  const p = PROVEEDORES[est.prov];
  const e = estadoDe(p.id);
  const clave = est.clave[p.id] || '';
  const provs = LISTA.map((x) => `<button type="button" class="ia-prov" data-act="iaProv" data-p="${x.id}" aria-pressed="${x.id === est.prov}"><span>${esc(x.nombre)}</span><small class="ia-est ${estadoDe(x.id)}">${ETQ_ESTADO[estadoDe(x.id)]}${x.id === 'openai' ? ' · por confirmar' : ''}</small></button>`).join('');
  const modelos = est.modelos[p.id];
  return `
    <div class="ia-provs" role="group" aria-label="Proveedor de IA">${provs}</div>
    <p class="fuente">${esc(p.nota)} <a href="${esc(p.dondeClave)}" target="_blank" rel="noopener noreferrer">Dónde crear la clave</a></p>
    ${p.id === 'openai' ? '<div class="aviso info">La conexión con OpenAI aún no se ha confirmado con una clave real. Si falla, prueba con Gemini o Claude.</div>' : ''}
    <div class="ia-clave">
      <label for="ia-clave">Clave de API de ${esc(p.nombre)}</label>
      <div class="ia-clave-fila">
        <input id="ia-clave" data-ia-clave type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pega aquí tu clave" aria-describedby="ia-estado" ${clave ? `value="${esc(clave)}"` : ''}>
        <button type="button" class="btn sec" data-act="iaComprobar" ${e === 'comprobando' ? 'disabled' : ''}>Comprobar conexión</button>
      </div>
      <p class="fuente">La clave se usa solo desde este navegador y se envía únicamente al proveedor que elegiste. Se pierde al cerrar la página, salvo que marques recordarla.</p>
    </div>
    <div id="ia-estado" role="status" aria-live="polite">${estadoHTML()}</div>
    ${modelos ? `<label class="ia-modelo" for="ia-modelo">Modelo <select id="ia-modelo" data-ia-modelo>${modelos.map((m) => `<option value="${esc(m.id)}" ${m.id === est.modelo[p.id] ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>` : ''}
    <label class="ia-recordar"><input type="checkbox" data-act="iaRecordar" ${est.recordar ? 'checked' : ''}> Recordar la clave en este dispositivo</label>
    ${est.recordar ? '<p class="fuente">Quedará guardada en este navegador, aparte de tu diagnóstico, y no se incluye en respaldos ni informes. No lo uses en un computador compartido.</p>' : ''}
    ${clave ? `<button type="button" class="btn peligro mini" data-act="iaOlvidar">Olvidar clave (${esc(mascara(clave))})</button>` : ''}`;
}

function estadoHTML() {
  const id = est.prov;
  const e = estadoDe(id);
  const a = est.aviso[id];
  if (e === 'ok') return '<div class="aviso ok">Conexión lista. La clave fue aceptada y se cargó la lista de modelos.</div>';
  if (e === 'comprobando') return '<p class="fuente">Comprobando la clave con el proveedor…</p>';
  if (a) return `<div class="aviso"><b>${esc(a.mensaje)}</b> ${esc(a.accion)}</div>`;
  return '';
}

function cuerpoClaude() {
  return '<p class="fuente">Esta versión se abrió dentro de Claude, así que usa tu propia sesión: no necesitas clave.</p>';
}

/** HTML interno de la tarjeta (sin el contenedor, para poder repintarlo). */
export function iaInterior() {
  const dentro = enArtefacto();
  const listo = dentro ? !!dep.sample() : estadoDe(est.prov) === 'ok' && !!est.modelo[est.prov];
  return `<h3>Segunda opinión con IA <span class="fuente">(opcional)</span></h3>
    <p class="sub">Los cálculos no usan inteligencia artificial: el informe sale igual con o sin esto. La IA solo comenta tu diagnóstico, no cambia ningún número.</p>
    ${dentro ? cuerpoClaude() : cuerpoBYOK()}
    <details id="ia-envio" class="ia-envio"><summary>Ver qué se envía</summary>
      <p class="fuente">Se envía un resumen de lo que escribiste: rubro, comuna, factores con sus pesos, resultados, estrategias y plan. No se envía tu nombre, el nombre del negocio ni datos de contacto. Si escribiste nombres de competidores, esos sí viajan.</p>
      <pre id="ia-envio-txt" class="copiable" tabindex="0"></pre>
    </details>
    <div class="acciones" style="margin-top:12px">
      <button type="button" class="btn" data-act="iaPedir" id="btn-ia" ${listo && !est.pidiendo ? '' : 'disabled'}>${est.pidiendo ? 'Revisando…' : 'Pedir revisión'}</button>
      ${est.pidiendo ? '<button type="button" class="btn sec" data-act="iaCancelar">Cancelar</button>' : ''}
    </div>
    ${!listo && !dentro ? '<p class="fuente">Conecta una IA arriba para activar el botón.</p>' : ''}
    <div id="ia-res" aria-live="polite" style="margin-top:12px"></div>`;
}

export function iaTarjeta() {
  if (enArtefacto() && !dep.sample()) return '';
  return `<div class="tarjeta" id="ia-card">${iaInterior()}</div>`;
}

/* ------------------------------------------------------------------ */
/* Pintado                                                             */
/* ------------------------------------------------------------------ */

function repintar() {
  const c = document.getElementById('ia-card');
  if (!c) return;
  const abierto = document.getElementById('ia-envio')?.open;
  const foco = document.activeElement && document.activeElement.id;
  c.innerHTML = iaInterior();
  if (abierto) {
    const d = document.getElementById('ia-envio');
    d.open = true;
  }
  if (foco) document.getElementById(foco)?.focus?.();
  pintarResultado();
}

function pintarEstado() {
  const el = document.getElementById('ia-estado');
  if (el) el.innerHTML = estadoHTML();
  const b = document.getElementById('btn-ia');
  if (b) b.disabled = true;
}

function pintarEnvio() {
  const s = dep.proyecto();
  const pre = document.getElementById('ia-envio-txt');
  if (!s || !pre) return;
  pre.textContent = promptRevision(s).usuario;
}

function pintarResultado() {
  const caja = document.getElementById('ia-res');
  if (!caja) return;
  caja.textContent = '';
  if (est.pidiendo) {
    const p = document.createElement('p');
    p.className = 'fuente';
    p.textContent = 'La IA está revisando tu diagnóstico…';
    caja.append(p);
    return;
  }
  if (est.fallo) {
    const f = est.fallo;
    const d = document.createElement('div');
    d.className = 'aviso';
    const b = document.createElement('b');
    b.textContent = `La IA no respondió (${f.corto}). Tu informe sigue igual. `;
    d.append(b, document.createTextNode(`${f.mensaje} ${f.accion}`.trim()));
    caja.append(d);
    return;
  }
  if (!est.resultado) return;
  const lista = document.createElement('div');
  lista.className = 'ia-lista';
  for (const o of est.resultado) {
    const art = document.createElement('article');
    art.className = 'ia-obs';
    const cab = document.createElement('div');
    cab.className = 'ia-obs-cab';
    const chip = document.createElement('span');
    chip.className = `etq sev-${o.severidad}`;
    chip.textContent = { alta: 'Importante', media: 'A revisar', baja: 'Detalle' }[o.severidad];
    const h = document.createElement('h4');
    h.textContent = o.titulo;
    cab.append(chip, h);
    const p = document.createElement('p');
    p.textContent = o.detalle;
    art.append(cab, p);
    if (o.paso) {
      const paso = PASOS.find((x) => x.id === o.paso);
      if (paso) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn sec mini';
        b.dataset.go = paso.id;
        b.textContent = `Ir a: ${paso.corto}`;
        art.append(b);
      }
    }
    lista.append(art);
  }
  const nota = document.createElement('p');
  nota.className = 'fuente';
  nota.textContent = 'Son sugerencias para pensar, generadas por una IA que puede equivocarse. Tú conoces tu negocio mejor que nadie. No se cambió nada de tu diagnóstico.';
  caja.append(lista, nota);
}

export function iaPostRender() {
  pintarResultado();
  if (document.getElementById('ia-envio')?.open) pintarEnvio();
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

async function consultar(s, signal) {
  const { sistema, usuario } = promptRevision(s);
  if (enArtefacto()) {
    const f = dep.sample();
    if (!f) throw new ErrorIA('desconocido');
    let r;
    try {
      r = await f(`${sistema}\n\n${usuario}`, { cache: false });
    } catch (e) {
      throw new ErrorIA('desconocido', String((e && e.message) || e));
    }
    return r.text;
  }
  return generar(est.prov, { clave: est.clave[est.prov], modelo: est.modelo[est.prov], sistema, usuario, maxTokens: 4000 }, { signal, tiempoMs: 90000 });
}

export const accionesIA = {
  iaProv(el) {
    est.prov = el.dataset.p;
    if (est.recordar) escribirRecordada();
    repintar();
  },
  async iaComprobar() {
    const id = est.prov;
    est.estado[id] = 'comprobando';
    est.aviso[id] = null;
    est.modelos[id] = null;
    repintar();
    try {
      const { modelos, sugerido } = await listarModelos(id, est.clave[id] || '');
      est.modelos[id] = modelos;
      if (!modelos.some((m) => m.id === est.modelo[id])) est.modelo[id] = sugerido.id;
      est.estado[id] = 'ok';
      if (est.recordar) escribirRecordada();
    } catch (e) {
      const er = e instanceof ErrorIA ? e : new ErrorIA('desconocido');
      est.estado[id] = 'error';
      est.aviso[id] = { codigo: er.codigo, mensaje: er.mensaje, accion: er.accion };
    }
    repintar();
  },
  iaRecordar(el) {
    est.recordar = !!el.checked;
    escribirRecordada();
    repintar();
  },
  iaOlvidar() {
    const id = est.prov;
    delete est.clave[id];
    delete est.modelo[id];
    est.modelos[id] = null;
    est.estado[id] = 'sin';
    est.aviso[id] = null;
    est.recordar = Object.keys(est.clave).length > 0 && est.recordar;
    escribirRecordada();
    repintar();
  },
  async iaPedir() {
    const s = dep.proyecto();
    if (!s || est.pidiendo) return;
    est.pidiendo = true;
    est.resultado = null;
    est.fallo = null;
    est.ctl = new AbortController();
    const ctl = est.ctl;
    repintar();
    try {
      const texto = await consultar(s, ctl.signal);
      if (ctl.signal.aborted) throw new ErrorIA('cancelada');
      est.resultado = validarRevision(texto, PASOS_VALIDOS);
    } catch (e) {
      const er = e instanceof ErrorIA ? e : new ErrorIA('desconocido');
      if (est.ctl === ctl) est.fallo = er.codigo === 'cancelada' ? null : er;
    } finally {
      if (est.ctl === ctl) {
        est.pidiendo = false;
        est.ctl = null;
      }
    }
    repintar();
  },
  iaCancelar() {
    const ctl = est.ctl;
    est.ctl = null;
    if (ctl) ctl.abort();
    est.pidiendo = false;
    est.fallo = null;
    repintar();
  },
};

/** Solo para pruebas: el estado en memoria. */
export const _estadoIA = est;
