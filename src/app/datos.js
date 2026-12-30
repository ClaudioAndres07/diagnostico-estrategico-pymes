// Aviso antes de empezar y la pantalla «Tus datos»: qué se guarda, dónde, y cómo guardar, cargar o borrar.
import { esc } from './dom.js';
import { CORREO } from './encuesta.js';

const CLAVE = 'dep.aviso.v1';
let enMemoria = false;

export function avisoAceptado() {
  try {
    return enMemoria || !!window.localStorage.getItem(CLAVE);
  } catch {
    return enMemoria;
  }
}

export function aceptarAviso() {
  enMemoria = true;
  try {
    window.localStorage.setItem(CLAVE, new Date().toISOString());
  } catch {
    /* sin almacenamiento: vale por esta visita */
  }
}

/** Borra todo lo que la app dejó en este navegador. */
export function borrarAlmacen() {
  enMemoria = false;
  try {
    for (const k of Object.keys(window.localStorage)) if (k.startsWith('dep.')) window.localStorage.removeItem(k);
  } catch {
    /* sin almacenamiento no hay nada que borrar */
  }
}

export const AVISO_PROPUESTA = 'Esta herramienta propone estrategias a partir de lo que usted responde. Puede contener errores y no asegura resultados. La decisión es de la empresa.';

export const avisoHTML = () => `<header class="guia-top"><button type="button" class="volver" data-go="inicio"><span aria-hidden="true">←</span> Volver</button></header>
  <main class="hoja"><h1>Antes de empezar</h1>
    <ul class="puntos">
      <li><b>Propone, no decide por usted.</b> Las estrategias salen de lo que responda. Puede haber errores y no asegura resultados.</li>
      <li><b>Sus respuestas quedan en este equipo.</b> No hay cuentas y no las recibimos.</li>
      <li><b>Si el computador o el celular no es solo suyo,</b> otra persona podría verlas. Al terminar, guarde su copia y borre todo.</li>
      <li><b>El navegador puede borrarlas,</b> por ejemplo si limpia el historial o deja de entrar por un tiempo. Guarde su copia.</li>
      <li><b>La inteligencia artificial es opcional.</b> Si la conecta, lo que le pida se envía a esa empresa.</li>
    </ul>
    <div class="acciones"><button type="button" class="btn grande" data-act="avisoAceptar">Entendido, empezar</button></div>
    <button type="button" class="guia-link" data-go="datos">Ver dónde quedan mis datos</button>
  </main>`;

export function datosHTML(proyectos) {
  return `<header class="guia-top"><button type="button" class="volver" data-act="volverAtras"><span aria-hidden="true">←</span> Volver</button></header>
  <main class="hoja"><h1>Sus datos</h1>
    <h2>Guardar y cargar</h2>
    <p>Su copia es un archivo con todo su diagnóstico. Sirve para no perderlo y para continuar en otro equipo. Compártala solo con quien usted decida.</p>
    ${proyectos.length ? `<ul class="copias">${proyectos.map((p) => `<li><span>${esc(p.ficha.negocio || 'Negocio sin nombre')}${p.ejemplo ? ' <small>(ejemplo)</small>' : ''}</span><button type="button" class="btn sec mini" data-act="descargarRespaldo" data-id="${p.id}">Guardar copia</button></li>`).join('')}</ul>` : '<p class="vacio-msg">Todavía no tiene diagnósticos.</p>'}
    <div class="acciones"><label class="btn sec" style="cursor:pointer">Cargar una copia<input type="file" id="archivo-respaldo" accept=".json,application/json" hidden></label></div>
    <div id="msg-export" role="status" class="fuente"></div><div id="msg-inicio" role="status" class="fuente"></div>

    <h2>Qué se guarda y dónde</h2>
    <dl class="resumen">
      <dt>Qué</dt><dd>Lo que escribe y marca sobre su negocio, cuánto demora en cada etapa y la clave de IA solo si pide recordarla.</dd>
      <dt>Dónde</dt><dd>En este navegador. No llega a ningún servidor nuestro.</dd>
      <dt>Por cuánto tiempo</dt><dd>Hasta que lo borres o el navegador lo elimine.</dd>
      <dt>Quién más interviene</dt><dd>GitHub, que aloja la página, y Google, de donde se descargan las letras, ven la dirección de internet de su equipo, no sus respuestas.</dd>
      <dt>Si conectas una IA</dt><dd>Lo que le pida se envía a la empresa que elija. Algunos planes gratuitos permiten que esa empresa revise y use lo enviado.</dd>
      <dt>Si envías la encuesta</dt><dd>Sale desde su propio correo, después de que vea todo lo que dice. Se usa para mejorar la herramienta y para la tesis, se guarda hasta el 30 de septiembre de 2027 y después se borra.</dd>
      <dt>Contacto</dt><dd>Para preguntas o para pedir que se borre su encuesta: ${CORREO}</dd>
    </dl>
    <p class="fuente">Proyecto de tesis de Ingeniería en Administración de Empresas, Universidad de Tarapacá, a cargo de Claudio Andrés Mena Chamorro.</p>

    <h2>Borrar</h2>
    <p>Elimina de este equipo todos los diagnósticos, la clave de IA y sus preferencias.</p>
    <div id="borrar-todo"><button type="button" class="btn peligro" data-act="borrarTodoPedir">Borrar todo de este equipo</button></div>
  </main>`;
}

export const confirmarBorrado = () => `<div class="confirmar" role="alertdialog" aria-label="Confirmar borrado">No se puede deshacer. Si quiere conservar algo, primero guarde su copia.
  <div class="acciones"><button type="button" class="btn peligro mini" data-act="borrarTodo">Sí, borrar todo</button><button type="button" class="btn sec mini" data-go="datos">Cancelar</button></div></div>`;
