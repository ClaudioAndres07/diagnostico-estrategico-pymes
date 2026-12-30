// Segunda opinión con IA, opcional. El motor de cálculo no sabe que esto existe.
// La clave vive solo en memoria. Solo se guarda en este navegador si la persona lo pide,
// en una llave aparte que nunca entra en los respaldos ni en los informes.
import { esc } from './dom.js';
import { LISTA, PROVEEDORES } from '../ia/proveedores.js';
import { listarModelos, generar } from '../ia/cliente.js';
import { ErrorIA } from '../ia/errores.js';
import { promptRevision, promptSugerencias } from '../ia/prompt.js';
import { validarRevision, validarSugerencias } from '../ia/validar.js';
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
  conAbierta: false, // el bloque plegable del DAFO
  sug: {}, // id del cruce del DAFO -> {cargando, items, fallo, aviso, ctl}
};

let dep = { proyecto: () => null, sample: () => null, commit: () => {} };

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
    if (el && el.id === 'ia-conectar') est.conAbierta = el.open;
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
        <input id="ia-clave" data-ia-clave type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pegue aquí su clave" aria-describedby="ia-estado" ${clave ? `value="${esc(clave)}"` : ''}>
        <button type="button" class="btn sec" data-act="iaComprobar" ${e === 'comprobando' ? 'disabled' : ''}>Comprobar conexión</button>
      </div>
      <p class="fuente">La clave se usa solo desde este navegador y se envía únicamente al proveedor que eligió. Se pierde al cerrar la página, salvo que marque recordarla.</p>
    </div>
    <div id="ia-estado" role="status" aria-live="polite">${estadoHTML()}</div>
    ${modelos ? `<label class="ia-modelo" for="ia-modelo">Modelo <select id="ia-modelo" data-ia-modelo>${modelos.map((m) => `<option value="${esc(m.id)}" ${m.id === est.modelo[p.id] ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>` : ''}
    <label class="ia-recordar"><input type="checkbox" data-act="iaRecordar" ${est.recordar ? 'checked' : ''}> Recordar la clave en este dispositivo</label>
    ${est.recordar ? '<p class="fuente">Quedará guardada en este navegador, aparte de su diagnóstico, y no se incluye en respaldos ni informes. No use esta opción en un computador compartido.</p>' : ''}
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
  return '<p class="fuente">Esta versión se abrió dentro de Claude, por lo que usa su propia sesión y no necesita clave.</p>';
}

/** HTML interno de la tarjeta (sin el contenedor, para poder repintarlo). */
export function iaInterior(modo = 'revision') {
  const dentro = enArtefacto();
  const listo = iaListo();
  if (modo === 'conexion') {
    return `<p class="sub">La IA es opcional. Si conecta una, puede pedir ideas de estrategia para cada cruce del DAFO. Usted decide si usa o edita cada una, y ningún puntaje cambia.</p>${cuerpoBYOK()}`;
  }
  return `<h3>Segunda opinión con IA <span class="fuente">(opcional)</span></h3>
    <p class="sub">Los cálculos no usan inteligencia artificial: el informe sale igual con o sin esto. La IA solo comenta su diagnóstico, no cambia ningún número.</p>
    ${dentro ? cuerpoClaude() : cuerpoBYOK()}
    <details id="ia-envio" class="ia-envio"><summary>Ver qué se envía</summary>
      <p class="fuente">Se envía un resumen de lo que escribió: rubro, comuna, factores con sus pesos, resultados, visión y estrategias. No se envía su nombre, el nombre del negocio ni datos de contacto. Si escribió nombres de competidores, esos sí viajan.</p>
      <pre id="ia-envio-txt" class="copiable" tabindex="0"></pre>
    </details>
    <div class="acciones" style="margin-top:12px">
      <button type="button" class="btn" data-act="iaPedir" id="btn-ia" ${listo && !est.pidiendo ? '' : 'disabled'}>${est.pidiendo ? 'Revisando…' : 'Pedir revisión'}</button>
      ${est.pidiendo ? '<button type="button" class="btn sec" data-act="iaCancelar">Cancelar</button>' : ''}
    </div>
    ${!listo && !dentro ? '<p class="fuente">Conecte una IA arriba para activar el botón.</p>' : ''}
    <div id="ia-res" aria-live="polite" style="margin-top:12px"></div>`;
}

export function iaTarjeta() {
  if (enArtefacto() && !dep.sample()) return '';
  return `<div class="tarjeta" id="ia-card" data-modo="revision">${iaInterior('revision')}</div>`;
}

/** Conexión de la IA dentro del paso DAFO (plegable). Dentro de Claude no hace falta conectar nada. */
export function iaConexionBloque() {
  if (enArtefacto()) return '';
  const e = estadoDe(est.prov);
  return `<details class="tarjeta ia-conectar" id="ia-conectar" ${est.conAbierta ? 'open' : ''}><summary><b>Conectar una IA</b> <span class="fuente">(opcional) · ${e === 'ok' ? 'conectada ✓' : 'sin conectar'}</span></summary><div id="ia-card" data-modo="conexion">${iaInterior('conexion')}</div></details>`;
}

/** ¿Hay una IA lista para responder? */
export function iaListo() {
  return enArtefacto() ? !!dep.sample() : estadoDe(est.prov) === 'ok' && !!est.modelo[est.prov];
}

/** ¿Se puede ofrecer el botón de sugerencias? Dentro de Claude solo cuando la plataforma ofrece la IA. */
export function iaDisponible() {
  return enArtefacto() ? !!dep.sample() : true;
}

/** Marcador donde se pintan las sugerencias de un cruce. */
export const iaSugCaja = (id) => `<div class="ia-sug-caja" data-sug="${esc(id)}" aria-live="polite"></div>`;

/* ------------------------------------------------------------------ */
/* Pintado                                                             */
/* ------------------------------------------------------------------ */

function repintar() {
  const c = document.getElementById('ia-card');
  if (!c) return;
  const abierto = document.getElementById('ia-envio')?.open;
  const foco = document.activeElement && document.activeElement.id;
  c.innerHTML = iaInterior(c.dataset.modo || 'revision');
  const res = document.querySelector('#ia-conectar > summary .fuente');
  if (res) res.textContent = `(opcional) · ${estadoDe(est.prov) === 'ok' ? 'conectada ✓' : 'sin conectar'}`;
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
    p.textContent = 'La IA está revisando su diagnóstico…';
    caja.append(p);
    return;
  }
  if (est.fallo) {
    const f = est.fallo;
    const d = document.createElement('div');
    d.className = 'aviso';
    const b = document.createElement('b');
    b.textContent = `La IA no respondió (${f.corto}). Su informe sigue igual. `;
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
  nota.textContent = 'Son sugerencias para pensar, generadas por una IA que puede equivocarse. Usted conoce su negocio mejor que nadie. No se cambió nada de su diagnóstico.';
  caja.append(lista, nota);
}

/** Antes de dibujar de nuevo el paso: recuerda si la sección plegable estaba abierta. */
export function iaAntesDeRender() {
  const d = document.getElementById('ia-conectar');
  if (d) est.conAbierta = d.open;
}

export function iaPostRender() {
  pintarResultado();
  document.querySelectorAll('[data-sug]').forEach((c) => pintarSug(c.dataset.sug));
  if (document.getElementById('ia-envio')?.open) pintarEnvio();
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

async function consultar(s, signal) {
  return consultarIA(promptRevision(s), signal, 4000);
}

async function consultarIA({ sistema, usuario }, signal, maxTokens = 4000) {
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
  return generar(est.prov, { clave: est.clave[est.prov], modelo: est.modelo[est.prov], sistema, usuario, maxTokens }, { signal, tiempoMs: 90000 });
}

function pintarSug(id) {
  const caja = document.querySelector(`[data-sug="${CSS.escape(id)}"]`);
  if (!caja) return;
  caja.textContent = '';
  const x = est.sug[id];
  if (!x) return;
  const nota = (clase, texto) => {
    const d = document.createElement('div');
    d.className = clase;
    d.textContent = texto;
    return d;
  };
  if (x.cargando) {
    const p = document.createElement('p');
    p.className = 'fuente';
    p.textContent = 'La IA está pensando estrategias para este cruce… ';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn sec mini';
    b.dataset.act = 'iaSugCancelar';
    b.dataset.id = id;
    b.textContent = 'Cancelar';
    p.append(b);
    caja.append(p);
    return;
  }
  if (x.aviso) {
    caja.append(nota('aviso', x.aviso));
    return;
  }
  if (x.fallo) {
    const d = nota('aviso', `La IA no respondió (${x.fallo.corto}). Su diagnóstico sigue igual. ${x.fallo.mensaje} ${x.fallo.accion}`.trim());
    caja.append(d);
    return;
  }
  const lista = document.createElement('div');
  lista.className = 'ia-sug-lista';
  (x.items || []).forEach((it, i) => {
    const art = document.createElement('article');
    art.className = 'ia-sug';
    const p = document.createElement('p');
    p.className = 'ia-sug-texto';
    p.textContent = it.texto;
    art.append(p);
    if (it.porque) {
      const q = document.createElement('p');
      q.className = 'fuente';
      q.textContent = it.porque;
      art.append(q);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn sec mini';
    b.dataset.act = 'iaUsarSug';
    b.dataset.id = id;
    b.dataset.i = String(i);
    b.textContent = 'Usar esta (podrás editarla)';
    art.append(b);
    lista.append(art);
  });
  caja.append(lista, nota('fuente', 'Ideas generadas por una IA, que puede equivocarse. Revíselas con lo que sabe de su negocio.'));
}

export const accionesIA = {
  async iaSugerir(el) {
    const id = el.dataset.id;
    const s = dep.proyecto();
    if (!s) return;
    if (!iaListo()) {
      est.sug[id] = { aviso: 'Primero conecta una IA en la sección «Conectar una IA», al comienzo de este paso.' };
      const d = document.getElementById('ia-conectar');
      if (d) {
        est.conAbierta = true;
        d.open = true;
        d.scrollIntoView({ block: 'center' });
      }
      pintarSug(id);
      return;
    }
    const prompt = promptSugerencias(s, id);
    if (!prompt) {
      est.sug[id] = { aviso: 'Elija primero los dos factores del cruce.' };
      pintarSug(id);
      return;
    }
    const ctl = new AbortController();
    est.sug[id] = { cargando: true, ctl };
    pintarSug(id);
    try {
      const txt = await consultarIA(prompt, ctl.signal, 3000);
      if (ctl.signal.aborted) throw new ErrorIA('cancelada');
      if (est.sug[id]?.ctl === ctl) est.sug[id] = { items: validarSugerencias(txt) };
    } catch (e) {
      const er = e instanceof ErrorIA ? e : new ErrorIA('desconocido');
      if (est.sug[id]?.ctl === ctl) est.sug[id] = er.codigo === 'cancelada' ? null : { fallo: er };
    }
    pintarSug(id);
  },
  iaSugCancelar(el) {
    const id = el.dataset.id;
    est.sug[id]?.ctl?.abort();
    est.sug[id] = null;
    pintarSug(id);
  },
  iaUsarSug(el) {
    const id = el.dataset.id;
    const it = est.sug[id]?.items?.[Number(el.dataset.i)];
    const e = dep.proyecto()?.dafo.cruzado.find((x) => x.id === id);
    if (!it || !e) return;
    e.texto = it.texto;
    est.sug[id] = null;
    dep.commit(true);
  },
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
  iaOlvidarTodo() {
    est.clave = {};
    est.modelo = {};
    est.modelos = {};
    est.estado = {};
    est.aviso = {};
    est.recordar = false;
    escribirRecordada();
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
