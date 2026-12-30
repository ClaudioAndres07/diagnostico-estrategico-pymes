// Etapa «Lo de afuera»: entorno, industria, competencia y lo que más pesa.
import { esc } from '../dom.js';
import { anillo14 } from '../charts.js';
import { PREGUNTAS as PREGUNTAS_FUERZA } from '../steps/porter.js';
import { SUG as SUG_CLAVES } from '../steps/mpc.js';
import { DIMENSIONES, empresasMPC } from '../../engine/estado.js';
import { matrizFactores, lecturaMEFE, mpc, porter } from '../../engine/matrices.js';
import { NIVELES_IMP } from '../../engine/guiado.js';
import { MAX_CLAVES } from '../../engine/etapas.js';
import { ayudaQ, bloque, chip, cuerpoComp, cuerpoElegir, cuerpoFac, eyebrow, faltan, fila, lista, noSe, partes, porQue, propio, quitar, titulo } from './comun.js';

const EFECTO = ['Muy mal', 'Mal', 'Igual', 'Bien', 'Muy bien'];
const RIESGO = [[1, 'Muy poco'], [3, 'Poco'], [5, 'Regular'], [7, 'Mucho'], [9, 'Muchísimo']];
const NIVEL_MPC = [[1, 'Muy débil'], [2, 'Débil'], [3, 'Bueno'], [4, 'Muy bueno']];
const PREGUNTA_FUERZA = {
  rivalidad: '¿Cuánta competencia hay por los mismos clientes?',
  entrantes: '¿Qué tan fácil es que aparezca otro negocio como el suyo?',
  sustitutos: '¿Cuánto pueden sus clientes reemplazar lo que usted ofrece por otra cosa?',
  proveedores: '¿Cuánto poder tienen sus proveedores?',
  clientes: '¿Cuánto pueden presionarlo sus clientes?',
};

const intro = () => `${titulo('Su entorno')}${ayudaQ('Revisará factores que usted no controla, pero que afectan a su negocio. Son cuatro partes breves, con una pregunta por pantalla.')}
  ${partes([['Entorno', 'Qué está cambiando a su alrededor.'], ['Su rubro', 'Qué tan difícil es obtener ganancias en él.'], ['Competencia', 'Cómo está frente a otros negocios.'], ['Lo más importante', 'Las oportunidades y amenazas que pesan.']])}`;

function cuerpoPes(s, p) {
  const d = DIMENSIONES.find((x) => x.clave === p.clave);
  const items = s.pestel.items.filter((i) => i.dim === p.clave);
  const libres = d.sugerencias.filter((t) => !items.some((i) => i.texto === t));
  const tarjetas = items
    .map(
      (it) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(it.texto)}</b>${quitar('etapaQuitarEnt', it.id, it.texto)}</div>
        <span class="ficha-p">¿Cómo afecta a su negocio?</span>${fila(EFECTO.map((t, i) => [i + 1, t]), it.val, 'etapaEfecto', `data-id="${it.id}" data-nk="pes:${it.id}"`, `Efecto de ${it.texto}`)}${noSe(s, `pes:${it.id}`)}</div>`,
    )
    .join('');
  return `${eyebrow(p, `Entorno: ${d.nombre.toLowerCase()}`)}${titulo(d.pregunta)}${ayudaQ('Seleccione lo que afecte a su negocio. Si nada corresponde, continúe.')}
    ${tarjetas}<div class="guia-chips">${libres.map((t) => chip(t, false, 'etapaEnt', `data-dim="${d.clave}"`)).join('')}</div>
    ${propio('etapaPropioEnt', `data-dim="${d.clave}"`)}`;
}

function cuerpoPor(s, p) {
  const f = s.porter.fuerzas[p.clave];
  return `${eyebrow(p, 'Su industria')}${titulo(PREGUNTA_FUERZA[p.clave])}
    ${fila(RIESGO, f.riesgo, 'etapaRiesgo', `data-k="${p.clave}" data-nk="por:${p.clave}"`, 'Nivel')}${noSe(s, `por:${p.clave}`)}
    <fieldset class="guia-pregunta"><legend>¿Cuánto le importa esto?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), f.imp, 'etapaImpFuerza', `data-k="${p.clave}"`, 'Importancia')}</fieldset>
    ${porQue(`<p>Sirve para saber qué tan difícil es obtener ganancias en su rubro. Para decidir, considere lo siguiente:</p><ul>${PREGUNTAS_FUERZA[p.clave].map((q) => `<li>${esc(q)}</li>`).join('')}</ul>`, 'las cinco fuerzas de Porter')}`;
}

function cuerpoClaves(s) {
  const elegidos = s.mpc.factores.map((f) => f.texto);
  const lleno = elegidos.length >= MAX_CLAVES;
  return `${titulo('¿Qué hace que un cliente elija un negocio como el suyo?')}${ayudaQ(`Seleccione entre 3 y ${MAX_CLAVES}. Con esto se compara con su competencia.`)}
    <p class="guia-cuenta" role="status">Seleccionó ${elegidos.length} de ${MAX_CLAVES}</p>
    <div class="guia-chips">${elegidos.map((t) => chip(t, true, 'etapaClave')).join('')}${lleno ? '' : SUG_CLAVES.filter((t) => !elegidos.includes(t)).map((t) => chip(t, false, 'etapaClave')).join('')}</div>
    ${lleno ? '' : propio('etapaPropioClave')}`;
}

function cuerpoCla(s, p) {
  const f = s.mpc.factores.find((x) => x.id === p.clave);
  return `${eyebrow(p, 'Competencia')}${titulo(f.texto, true)}${ayudaQ('¿Cómo está cada uno en esto?')}
    ${empresasMPC(s).map((e) => `<div class="ficha-f"><div class="ficha-t"><b>${esc(e.nombre)}${e.id === 'yo' ? ' <small>(usted)</small>' : ''}</b></div>${fila(NIVEL_MPC, f.ratings?.[e.id] ?? null, 'etapaNota', `data-id="${f.id}" data-e="${e.id}" data-nk="cla:${f.id}:${e.id}"`, e.nombre)}${noSe(s, `cla:${f.id}:${e.id}`)}</div>`).join('')}
    <fieldset class="guia-pregunta"><legend>¿Cuánto pesa para ganar clientes?</legend>${fila(NIVELES_IMP.map((n) => [n.v, n.t]), f.imp, 'etapaImpClave', `data-id="${f.id}"`, 'Importancia')}</fieldset>`;
}

function cuerpoRepaso(s) {
  const m = matrizFactores(s.mefe.items, ['O', 'A']);
  const listos = m.filas.filter((f) => !f.incompleta);
  const top = (tipo) => listos.filter((f) => f.tipo === tipo).sort((a, b) => b.peso - a.peso).slice(0, 3).map((f) => f.texto);
  const ind = porter(s.porter.fuerzas);
  const comp = mpc(s.mpc.factores, empresasMPC(s));
  const pendientes = m.filas.length - listos.length;
  return `${titulo('Así se ve lo de afuera')}
    ${pendientes ? `<div class="aviso">${pendientes} factor(es) sin responder no suman en el puntaje.</div>` : ''}
    ${listos.length && listos.length < 6 ? '<div class="aviso">Con menos de 6 factores, toma el puntaje solo como referencia.</div>' : ''}
    <section class="guia-med"><h2>Su entorno</h2><p class="fuente">Oportunidades y amenazas, de 1 a 4</p>${listos.length ? `${anillo14(m.total, 'Su entorno')}<p class="an-nota">La raya marca el promedio: 2,50</p><div class="r-lectura">${esc(lecturaMEFE(m.total).texto)}</div>` : '<p class="vacio-msg">Seleccione y califique factores para ver el puntaje.</p>'}</section>
    ${faltan(s, 'afuera', [['Entorno', 'pestel', ['pes'], 'pes:P'], ['Su industria', 'porter', ['por'], 'por:rivalidad'], ['Competencia', 'mpc', ['comp', 'claves', 'cla'], 'comp'], ['Lo más importante', 'mefe', ['elegir', 'fac'], 'elegir']])}
    ${bloque('Oportunidades que más pesan', lista(top('O')), 'elegir')}
    ${bloque('Amenazas que más pesan', lista(top('A')), 'elegir')}
    ${bloque('Su industria', ind.completa ? `<p>Atractividad <b>${esc(ind.nivel.toLowerCase())}</b> (${ind.atractividad.toFixed(1).replace('.', ',')} de 10).</p>` : '<p class="vacio-msg">Faltan respuestas sobre la industria.</p>', 'por:rivalidad')}
    ${bloque('Su competencia', comp.completa && comp.filas.length ? `<p>Su negocio queda en el lugar <b>${comp.posicion}</b> de ${comp.ranking.length}.</p>` : '<p class="vacio-msg">Falta comparar con su competencia.</p>', 'comp')}`;
}

export default {
  intro,
  cuerpos: { pes: cuerpoPes, por: cuerpoPor, comp: cuerpoComp, claves: cuerpoClaves, cla: cuerpoCla, elegir: cuerpoElegir, fac: cuerpoFac, repaso: cuerpoRepaso },
};
