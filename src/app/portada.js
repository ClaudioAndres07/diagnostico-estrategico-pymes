// Portada: explica para qué sirve la herramienta y lleva a empezar o a ver la demo.
// Los efectos son propios: el mouse va ordenando la escena (ver pintar.js), las preguntas de «Por qué»
// quedan fijas mientras se avanza y una píldora indica la sección. Con «reducir movimiento» todo queda quieto.
import { escenaPortada, escenasPorQue } from './ilustraciones.js';
import { iniciarPintura, completarPintura, detenerPintura } from './pintar.js';

const PREGUNTAS = [
  { q: '¿Qué podría quitarle clientes este año?', r: 'Muchos lo descubren cuando ya han perdido clientes.', d: 'Abre un local cercano, suben los costos o cambian las costumbres, y no hubo tiempo de prepararse.' },
  { q: '¿En qué es mejor que otros, y en qué no?', r: 'Se trabaja mucho, pero no está claro qué falla.', d: 'Mientras se atiende lo urgente, lo que hace perder ventas sigue igual.' },
  { q: 'Si solo pudiera hacer una cosa, ¿cuál sería?', r: 'Muchas ideas, pocos recursos y poco tiempo.', d: 'Si elige sin un criterio, puede gastar meses en lo que no correspondía.' },
];

const SECCIONES = [
  ['por-que', 'Por qué'],
  ['como', 'Cómo funciona'],
  ['recibes', 'Resultados'],
  ['empezar', 'Empezar'],
];

const botones = () => `<div class="acciones"><button type="button" class="btn manteca grande" data-act="guiaIniciar">Comenzar diagnóstico</button><button type="button" class="btn sec grande" data-act="ejemplo">Ver un ejemplo</button></div>`;

/** `lista` es el HTML de los diagnósticos guardados (vacío si no hay). */
export function portadaHTML({ lista, cantidad, almacen }) {
  const escenas = escenasPorQue();
  return `<div class="pagina-portada">
  <div class="heroe-pista" id="heroe-pista">
    <section class="portada heroe" id="heroe">
      <div class="portada-barra">
        <span class="marca">Diagnóstico estratégico</span>
        <nav aria-label="Secciones">${cantidad ? `<button type="button" data-act="bajar" data-a="mis">Mis diagnósticos (${cantidad})</button>` : ''}<button type="button" class="solo-ancho" data-act="bajar" data-a="como">Cómo funciona</button><button type="button" class="solo-ancho" data-act="bajar" data-a="recibes">Resultados</button></nav>
      </div>
      <h1>Defina el rumbo de su negocio con un método claro.</h1>
      <p><span class="caos">Muchas dudas y poco tiempo para pensarlas.</span><span class="orden">Responda preguntas sencillas y reciba una propuesta de estrategia para avanzar hacia la visión de su negocio.</span></p>
      ${botones()}
      <p class="nota">Proyecto académico para pymes. Sin cuentas ni conocimientos de estrategia.</p>
      ${escenaPortada()}
    </section>
  </div>
  <div class="franjas" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div id="msg-inicio" role="status" class="fuente seccion-msg"></div>
  ${cantidad ? `<section class="seccion" id="mis"><h2>Sus diagnósticos</h2><div class="proy-lista">${lista}</div></section>` : ''}

  <section class="porque" id="por-que" data-seccion="por-que">
    <div class="porque-fijo">
      <div class="porque-texto">
        ${PREGUNTAS.map((p, i) => `<article class="porque-item${i ? '' : ' act'}" data-i="${i}"><p class="porque-q">${p.q}</p><h2>${p.r}</h2><p>${p.d}</p></article>`).join('')}
      </div>
      <div class="porque-arco">${escenas.map((e, i) => `<div class="porque-dib${i ? '' : ' act'}" data-i="${i}">${e}</div>`).join('')}</div>
    </div>
  </section>

  <section class="seccion revelar" id="como" data-seccion="como">
    <h2>Responda paso a paso y obtenga su análisis.</h2>
    <p>No hay que saber qué es una matriz. La herramienta pregunta en palabras simples y hace los cálculos.</p>
    <div class="bloques">
      <article class="bloque salvia"><b class="num">01</b><h3>Responda</h3><p>Una pregunta por pantalla, con ideas de su rubro para elegir. Puede saltar y volver.</p></article>
      <article class="bloque celeste"><b class="num">02</b><h3>Revise su resultado</h3><p>Dos puntajes, uno de su entorno y otro de su empresa, con su lectura en palabras simples.</p></article>
      <article class="bloque manteca"><b class="num">03</b><h3>Elija su estrategia</h3><p>En el diagnóstico completo se cruza lo encontrado y, con preguntas cortas, se ve qué estrategia conviene primero.</p></article>
    </div>
  </section>

  <section class="seccion revelar" id="recibes" data-seccion="recibes">
    <h2>Resultados que obtendrá</h2>
    <p>Sigue el modelo de dirección estratégica de Fred David.</p>
    <ul class="recibes">
      <li><b>Primer resultado</b><span>Dos puntajes: cuánto aprovecha su entorno y qué tan fuerte está su empresa.</span></li>
      <li><b>Estrategias posibles</b><span>Ideas que unen sus fortalezas y debilidades con lo que ocurre en su entorno.</span></li>
      <li><b>Prioridad</b><span>Compara sus ideas con preguntas cortas y ve cuál conviene primero.</span></li>
      <li><b>Informe</b><span>La estrategia propuesta y el porqué, en un informe que puede descargar.</span></li>
    </ul>
  </section>

  <section class="seccion revelar" id="empezar" data-seccion="empezar">
    <div class="cierre">
      <h2>Comience por lo que ya sabe de su negocio.</h2>
      <p>La ruta rápida toma unos 10 minutos. Si prefiere mirar antes, el ejemplo muestra un negocio de ejemplo ya completo.</p>
      ${botones()}
    </div>
  </section>

  <footer class="pie-portada">
    <section class="sobre" aria-labelledby="sobre-t">
      <h2 id="sobre-t">Sobre este proyecto</h2>
      <p>Proyecto de tesis de Ingeniería en Administración de Empresas, Universidad de Tarapacá. Desarrollado por Claudio Andrés Mena Chamorro.</p>
      <div class="sobre-dos">
        <div><h3>Alcances</h3><ul>
          <li>Sigue el modelo de dirección estratégica de Fred David, desde el análisis externo e interno hasta la propuesta de estrategias y un informe.</li>
          <li>Está pensado para pymes, con ideas de respuesta para Arica y Parinacota.</li>
          <li>Funciona completo sin inteligencia artificial. Conectar una es opcional y requiere una clave propia.</li>
        </ul></div>
        <div><h3>Limitaciones</h3><ul>
          <li>Los resultados dependen de lo que usted responda. La herramienta no verifica esos datos.</li>
          <li>Es una orientación. No reemplaza una asesoría profesional ni un estudio de mercado.</li>
          <li>Es un prototipo y todavía no se ha validado con empresarios ni con expertos.</li>
          <li>Llega hasta proponer estrategias. No define las actividades para cumplirlas ni asegura sus resultados.</li>
        </ul></div>
      </div>
    </section>
    <div class="acciones"><button type="button" class="btn sec" data-go="datos">Sus datos</button><button type="button" class="btn sec" data-act="nuevo">Usar la vista experta</button><label class="btn sec" style="cursor:pointer">Cargar una copia<input type="file" id="archivo-respaldo" accept=".json,application/json" hidden></label></div>
    ${almacen ? '<p class="fuente">Sus respuestas se guardan en este navegador y solo salen de él si usted conecta una IA. Puede guardar una copia, cargarla en otro equipo o borrar todo.</p>' : '<div class="aviso">Este navegador no permite guardar automáticamente. Guarde una copia para no perder su trabajo.</div>'}
  </footer>

  <div class="dock" id="dock" hidden><span id="dock-n">01</span><span id="dock-t">Por qué</span><button type="button" class="btn manteca mini" data-act="guiaIniciar">Comenzar</button></div>
</div>`;
}

const quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function actualizar() {
  const heroe = document.getElementById('heroe');
  if (!heroe) return;
  const pista = document.getElementById('heroe-pista');
  const alto = window.innerHeight;
  // Si ya se bajó, la escena se termina de ordenar.
  if (window.scrollY > 80) completarPintura();

  const porque = document.getElementById('por-que');
  const caja = porque.getBoundingClientRect();
  const avance = Math.min(0.999, Math.max(0, -caja.top / Math.max(1, caja.height - alto)));
  const i = Math.floor(avance * PREGUNTAS.length);
  porque.querySelectorAll('[data-i]').forEach((el) => el.classList.toggle('act', Number(el.dataset.i) === i));

  let actual = -1;
  SECCIONES.forEach(([id], n) => {
    if (document.getElementById(id).getBoundingClientRect().top < alto * 0.6) actual = n;
  });
  const dock = document.getElementById('dock');
  // En la última sección ya están los botones grandes a la vista.
  dock.hidden = actual < 0 || actual === SECCIONES.length - 1;
  if (actual >= 0) {
    document.getElementById('dock-n').textContent = '0' + (actual + 1);
    document.getElementById('dock-t').textContent = SECCIONES[actual][1];
  }

  document.querySelectorAll('.revelar:not(.visto)').forEach((el) => {
    if (el.getBoundingClientRect().top < alto * 0.88) el.classList.add('visto');
  });
}

let pendiente = false;
function alMover() {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => {
    pendiente = false;
    actualizar();
  });
}

let escuchando = false;
// En pantallas angostas el dibujo se acerca a la dueña para que se entienda.
const encuadrar = () => document.querySelectorAll('.heroe-pista .escena').forEach((e) => e.setAttribute('viewBox', window.innerWidth < 600 ? '206 52 492 348' : '0 0 900 400'));

export function portadaPostRender() {
  if (!escuchando) {
    window.addEventListener('scroll', alMover, { passive: true });
    window.addEventListener('resize', alMover, { passive: true });
    window.addEventListener('resize', encuadrar, { passive: true });
    escuchando = true;
  }
  document.querySelector('.pagina-portada')?.classList.toggle('animada', !quieto());
  encuadrar();
  if (quieto()) detenerPintura();
  else iniciarPintura(document.getElementById('heroe'));
  actualizar();
}

export const accionesPortada = {
  bajar(el) {
    document.getElementById(el.dataset.a)?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  },
};
