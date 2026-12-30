// Encuesta voluntaria de facilidad de uso. No hay servidor: la persona revisa el texto completo
// y lo envía desde su propio correo. No incluye respuestas sobre su negocio.
import { esc } from './dom.js';
import { ETAPAS, estadoEtapa } from '../engine/etapas.js';

export const CORREO = 'claudio.mena.chamorro@alumnos.uta.cl';
const ASUNTO = 'Encuesta de facilidad de uso';

// Escala de Usabilidad del Sistema (SUS), versión en español de Castilla et al. (2023), con «aplicación».
// No cambiar redacción ni orden: el puntaje depende de eso.
export const SUS = [
  'Creo que me gustaría usar esta aplicación frecuentemente.',
  'Encontré la aplicación innecesariamente compleja.',
  'Pensé que la aplicación era fácil de usar.',
  'Creo que necesitaría la ayuda de personal técnico para poder usar esta aplicación.',
  'Encontré que las diversas funciones de esta aplicación estaban bien integradas.',
  'Pensé que había demasiada inconsistencia en esta aplicación.',
  'Imagino que la mayoría de las personas podrían aprender a usar esta aplicación muy rápidamente.',
  'Encontré la aplicación muy difícil de usar.',
  'Me sentí muy seguro usando la aplicación.',
  'Necesité aprender muchas cosas antes de poder empezar a usar esta aplicación.',
];
const PARTES = ['Tu negocio', 'Lo de afuera', 'Lo de adentro', 'Tus opciones', 'El informe', 'Ninguna'];
const AYUDA = ['No', 'Un poco', 'Mucho'];

const respuestas = (s) => s.encuesta || {};
export const faltanSUS = (s) => SUS.filter((_, i) => !respuestas(s).sus?.[i]).length;

export function textoEnvio(s, equipo, fecha = new Date()) {
  const r = respuestas(s);
  const ms = s.uso?.ms || {};
  const minutos = ETAPAS.map((e) => `${e.nombre} ${Math.round((ms[e.id] || 0) / 60000)}`).join(', ');
  const listas = ETAPAS.filter((e) => estadoEtapa(s, e).estado === 'listo').length;
  return [
    'Encuesta de facilidad de uso (voluntaria)',
    `Código de empresa: ${r.codigo?.trim() || 'sin código'}`,
    `Fecha: ${fecha.toLocaleDateString('es-CL')} · Equipo: ${equipo}${s.ejemplo ? ' · Probó la demo' : ''}`,
    '',
    'Facilidad de uso, frases 1 a 10 (1 = muy en desacuerdo, 5 = muy de acuerdo):',
    SUS.map((_, i) => `${i + 1}:${r.sus?.[i] || '-'}`).join('  '),
    `Parte que más costó: ${PARTES.filter((_, i) => r.partes?.[i]).join(', ') || 'sin respuesta'}`,
    `¿Necesitó ayuda?: ${r.ayuda || 'sin respuesta'}`,
    `Qué no entendió o le causó problemas: ${r.problemas?.trim() || 'sin respuesta'}`,
    `Qué cambiaría o agregaría: ${r.cambios?.trim() || 'sin respuesta'}`,
    '',
    'Cómo usó la app:',
    `Minutos por etapa: ${minutos}`,
    `Etapas listas: ${listas} de ${ETAPAS.length}`,
    `Respuestas «No sé»: ${Object.keys(s.nose || {}).length}`,
    `Veces que volvió atrás: ${s.uso?.atras || 0}`,
  ].join('\n');
}

const boton = (act, datos, activo, t) => `<button type="button" aria-pressed="${activo}" data-act="${act}" ${datos}>${t}</button>`;

function preguntas(s) {
  const r = respuestas(s);
  const faltan = faltanSUS(s);
  return `<h1>¿Qué tan fácil fue usarla?</h1>
    <p>Es voluntaria y toma unos 3 minutos. Sirve para mejorar la herramienta y para un estudio de tesis. Antes de enviar verás todo lo que se comparte.</p>
    <label class="campo"><span>Código de tu empresa, si te dieron uno (opcional)</span><input type="text" data-b="encuesta.codigo" data-fid="enc-codigo" maxlength="20" autocomplete="off" value="${esc(r.codigo || '')}"></label>
    <p class="fuente">Del 1 (muy en desacuerdo) al 5 (muy de acuerdo).</p>
    ${SUS.map((t, i) => `<fieldset class="guia-pregunta"><legend>${i + 1}. ${esc(t)}</legend><div class="escala n5" role="group" aria-label="${esc(t)}">${[1, 2, 3, 4, 5].map((v) => boton('encSus', `data-i="${i}" data-v="${v}"`, r.sus?.[i] === v, v)).join('')}</div></fieldset>`).join('')}
    <fieldset class="guia-pregunta"><legend>¿Qué parte te costó más? (opcional, puedes marcar varias)</legend><div class="guia-chips">${PARTES.map((t, i) => `<button type="button" class="guia-chip" aria-pressed="${!!r.partes?.[i]}" data-act="encParte" data-i="${i}">${t}</button>`).join('')}</div></fieldset>
    <fieldset class="guia-pregunta"><legend>¿Necesitaste ayuda para usarla?</legend><div class="escala n3" role="group" aria-label="Ayuda">${AYUDA.map((t) => boton('encAyuda', `data-v="${t}"`, r.ayuda === t, t)).join('')}</div></fieldset>
    <label class="campo"><span>¿Qué no entendiste o te causó problemas? (opcional)</span><textarea rows="3" maxlength="250" data-b="encuesta.problemas" data-fid="enc-problemas">${esc(r.problemas || '')}</textarea></label>
    <label class="campo"><span>¿Qué cambiarías o agregarías? (opcional)</span><textarea rows="3" maxlength="250" data-b="encuesta.cambios" data-fid="enc-cambios">${esc(r.cambios || '')}</textarea></label>
    ${faltan ? `<p class="aviso">Para continuar faltan ${faltan} de las 10 frases.</p>` : ''}
    <div class="acciones"><button type="button" class="btn grande" data-act="encRevisar" ${faltan ? 'disabled' : ''}>Ver lo que voy a compartir →</button></div>`;
}

function revisar(s, { equipo, acepta }) {
  const texto = textoEnvio(s, equipo);
  const q = `subject=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(texto)}`;
  return `<h1>Esto es lo que vas a compartir</h1>
    <p>No incluye lo que respondiste sobre tu negocio.</p>
    <dl class="resumen">
      <dt>Quién la recibe</dt><dd>Claudio Andrés Mena Chamorro, estudiante de Ingeniería en Administración de Empresas de la Universidad de Tarapacá, en <b>${CORREO}</b>. Verá tu dirección de correo.</dd>
      <dt>Para qué</dt><dd>Mejorar la herramienta y estudiarla en su tesis.</dd>
      <dt>Hasta cuándo</dt><dd>Hasta el 30 de septiembre de 2027. Después se borra.</dd>
      <dt>Si quieres que se borre</dt><dd>Pídelo escribiendo a ese mismo correo.</dd>
    </dl>
    <pre class="envio">${esc(texto)}</pre>
    <label class="ia-recordar"><input type="checkbox" data-act="encAceptar" ${acepta ? 'checked' : ''}> Lo revisé y acepto compartirlo</label>
    ${acepta ? `<p>Se abre tu correo con el mensaje escrito. <b>Falta que presiones «Enviar» ahí.</b></p>
      <div class="acciones"><a class="btn" href="mailto:${CORREO}?${q}">Abrir mi correo</a>
      <a class="btn sec" href="https://mail.google.com/mail/?view=cm&fs=1&to=${CORREO}&su=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Usar Gmail</a>
      <button type="button" class="btn sec" data-act="encCopiar">Copiar texto</button></div>
      <p class="fuente">Si en tu correo el mensaje aparece cortado, usa «Copiar texto» y pégalo completo.</p>
      <div id="msg-export" role="status" class="fuente"></div>` : ''}
    <button type="button" class="guia-link" data-act="encVolver">Cambiar respuestas</button>`;
}

export function encuestaHTML(s, estado) {
  return `<header class="guia-top"><button type="button" class="volver" data-act="volverAtras"><span aria-hidden="true">←</span> Volver</button><span class="guardado" id="guardado" role="status"></span></header>
    <main class="hoja">${estado.paso === 'revisar' && !faltanSUS(s) ? revisar(s, estado) : preguntas(s)}</main>`;
}
