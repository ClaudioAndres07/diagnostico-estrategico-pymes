// Panel «Tu diagnóstico»: qué sigue, cuánto llevas, tu resultado y las etapas en tarjetas.
import { esc } from './dom.js';
import { selectorTema } from './tema.js';
import { anillo14 } from './charts.js';
import { matrizFactores } from '../engine/matrices.js';
import { PASOS, progreso } from '../engine/progreso.js';
import { ETAPAS, estadoEtapa, minutos as minutosEtapa } from '../engine/etapas.js';

const ESTADOS = { listo: 'Listo', 'en-curso': 'En curso', pendiente: 'Sin empezar' };

const TRAZOS = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  negocio: '<path d="M4 9l2-5h12l2 5zM5 9v11h14V9M9 20v-6h6v6"/>',
  afuera: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  adentro: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5M8 11l2 2 4-4"/>',
  opciones: '<path d="M12 21v-7M12 14L6 8M12 14l6-6M6 13V8h5M18 13V8h-5"/>',
  plan: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
};

const icono = (id) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[id]}</svg>`;

const enLista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`);

function datosEtapas(s) {
  const pr = progreso(s);
  return ETAPAS.map((e) => {
    const x = estadoEtapa(s, e, pr);
    const pasos = e.pasos.filter((id) => id !== 'informe');
    const hecho = pasos.reduce((a, id) => a + (pr[id].estado === 'completo' ? 1 : pr[id].estado === 'parcial' ? 0.5 : 0), 0);
    return {
      e,
      estado: x.estado,
      pct: Math.round((hecho / pasos.length) * 100),
      minutos: x.estado === 'listo' ? 0 : minutosEtapa(s, e.id),
      faltan: pasos.filter((id) => pr[id].estado !== 'completo').map((id) => PASOS.find((p) => p.id === id).corto),
    };
  });
}

function heroe(s, lista, actual) {
  const listas = lista.filter((x) => x.estado === 'listo').length;
  const minutos = lista.reduce((a, x) => a + x.minutos, 0);
  const nuevo = lista.every((x) => x.estado === 'pendiente');
  const guiado = s.ejemplo
    ? ''
    : `<button type="button" class="guia-link p-guiado" data-act="guiaReanudar">${s.ui?.fin ? 'Ver mi primer resultado' : 'Prefiero responder de a una pregunta'}</button>`;
  return `<section class="p-heroe" aria-label="Qué sigue">
    <p class="p-ceja">${!actual ? 'Diagnóstico completo' : nuevo ? 'Empieza por aquí' : 'Sigue donde quedaste'}</p>
    <h2>${actual ? esc(actual.e.nombre) : 'Ya tienes tu resultado'}</h2>
    <p>${!actual ? 'Puedes volver a cualquier etapa para cambiar respuestas.' : actual.e.id === 'negocio' ? 'Faltan algunos datos de tu negocio.' : `Te falta: ${esc(enLista(actual.faltan))}.`}</p>
    <div class="p-heroe-acciones">${
      actual
        ? `<button type="button" class="btn manteca grande" data-act="etapaAbrir" data-etapa="${actual.e.id}">${nuevo ? 'Comenzar' : 'Continuar'} →</button>`
        : '<button type="button" class="btn manteca grande" data-go="informe">Ver mi informe →</button>'
    }${guiado}</div>
    <div class="p-tramos" aria-hidden="true">${lista.map((x) => `<i class="${x.estado}"></i>`).join('')}</div>
    <p class="p-pie">${listas} de ${lista.length} etapas listas${minutos ? ` · quedan ≈ ${minutos} min` : ''}</p>
  </section>`;
}

function puntaje(items, tipos, titulo, etapa) {
  const m = matrizFactores(items, tipos);
  const listos = m.filas.filter((f) => !f.incompleta).length;
  const nota = !listos ? `falta la etapa ${etapa}` : m.total > 2.5 ? 'sobre el promedio' : m.total < 2.5 ? 'bajo el promedio' : 'en el promedio';
  return {
    listos,
    total: m.total,
    html: `<div class="p-arco"><b>${titulo}</b>${anillo14(listos ? m.total : null, titulo)}<small>${nota}</small></div>`,
  };
}

function resultado(s) {
  const fuera = puntaje(s.mefe.items, ['O', 'A'], 'Entorno', 2);
  const dentro = puntaje(s.mefi.items, ['F', 'D'], 'Por dentro', 3);
  const hay = [fuera, dentro].filter((x) => x.listos);
  const lectura = !hay.length
    ? 'Aquí aparecen tus dos puntajes a medida que avanzas.'
    : hay.some((x) => x.listos < 6)
      ? 'Con menos de 6 factores, toma el puntaje solo como referencia.'
      : 'La raya de cada círculo marca el promedio: 2,50.';
  return `<section class="p-resultado"><h2>Tu resultado hasta ahora</h2><div class="p-arcos">${fuera.html}${dentro.html}</div><p>${lectura.trim()}</p></section>`;
}

export function panelHTMLEtapas(s) {
  const lista = datosEtapas(s);
  // Si dejó una etapa a medias, se sigue ahí; si no, la primera etapa sin completar.
  const enCurso = lista.find((x) => x.e.id === s.ui?.etapa && x.estado !== 'listo');
  const actual = enCurso || lista.find((x) => x.estado !== 'listo');
  const nav = `<nav class="p-riel" aria-label="Etapas">
      <button type="button" data-go="panel" aria-current="page" aria-label="Panel">${icono('inicio')}</button>
      ${lista.map(({ e }) => `<button type="button" data-act="etapaAbrir" data-etapa="${e.id}" aria-label="${esc(e.nombre)}" title="${esc(e.nombre)}">${icono(e.id)}</button>`).join('')}
    </nav>`;
  const tarjetas = lista
    .map(
      ({ e, estado, pct, minutos }) => `<button type="button" class="etapa ${estado}${actual?.e.id === e.id ? ' actual' : ''}" data-act="etapaAbrir" data-etapa="${e.id}">
        <span class="etapa-ic">${icono(e.id)}</span>
        <span class="etapa-tx"><b>${esc(e.nombre)}</b><span>${esc(e.sub)}</span></span>
        <span class="etapa-es">${ESTADOS[estado]}</span>
        <span class="etapa-barra" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <small>${estado === 'listo' ? 'Ver o cambiar' : `≈ ${minutos} min`}</small></button>`,
    )
    .join('');
  return `<div class="panel">
    ${nav}
    <main class="p-main">
      <header class="p-cab">
        <p class="p-ruta"><button type="button" class="marca" data-go="inicio">Diagnóstico estratégico</button> · <span class="panel-negocio">${esc(s.ficha.negocio || 'Negocio sin nombre')}</span></p>
        <h1 class="pagina-titulo">Tu diagnóstico</h1>
        ${selectorTema()}
        <span class="guardado sr" id="guardado" role="status"></span>
      </header>
      <div class="p-arriba">${heroe(s, lista, actual)}${resultado(s)}</div>
      <h2 class="sr">Las etapas</h2>
      <div class="p-etapas">${tarjetas}</div>
      <section class="p-datos"><h2>Tu información</h2>
        <p>Queda guardada en este equipo. Guarda una copia para no perderla.</p>
        <div class="acciones"><button type="button" class="btn sec" data-act="descargarRespaldo">Guardar mi copia</button><button type="button" class="btn sec" data-go="datos">Dónde quedan mis datos</button></div>
        <div id="msg-export" role="status" class="fuente"></div></section>
      <button type="button" class="guia-link" data-go="pasos">Ver los ${PASOS.length} pasos y sus tablas</button>
    </main>
  </div>`;
}
