import { aviso, esc } from '../dom.js';
import { informeHTML } from '../informe.js';
import { diagnostico } from '../../engine/diagnostico.js';

export default {
  id: 'informe',
  intro: 'Este informe se arma solo con lo que completaste. Puedes descargarlo, copiarlo o pedirle una segunda opinión a Claude.',
  render(s, ctx) {
    const d = diagnostico(s);
    if (d.progreso.informe.estado === 'vacio') {
      return aviso('Para armar el informe necesitas al menos la MEFE y la MEFI. <button type="button" class="btn mini sec" data-go="mefe">Ir a la MEFE</button> <button type="button" class="btn mini sec" data-go="mefi">Ir a la MEFI</button>');
    }
    return `
    <div class="tarjeta"><h3>Llevar el informe</h3>
      <div class="acciones">
        <button type="button" class="btn" data-act="descargarInforme">Descargar informe (HTML)</button>
        <button type="button" class="btn sec" data-act="copiarInforme">Copiar texto</button>
        <button type="button" class="btn sec" data-act="descargarRespaldo">Descargar respaldo (JSON)</button>
      </div>
      <p class="sub" style="margin-top:10px">El informe en HTML se abre en cualquier navegador y puedes pegarlo en Word. El respaldo guarda tus datos para volver a cargarlos en Inicio.</p>
      <div id="msg-export" role="status" class="fuente"></div>
    </div>
    ${ctx.puedeIA ? `<div class="tarjeta"><h3>Segunda opinión de Claude <span class="fuente">(opcional)</span></h3>
      <p class="sub">Los cálculos no usan inteligencia artificial: el informe de abajo sale igual con o sin esto. Si quieres, Claude puede revisar tu diagnóstico y señalar incoherencias o vacíos. Se enviará un resumen de lo que escribiste.</p>
      <div class="acciones"><button type="button" class="btn sec" data-act="pedirIA" id="btn-ia">Pedir comentarios</button></div>
      <div id="ia-res" style="margin-top:12px"></div></div>` : ''}
    <div class="tarjeta" style="padding:20px"><div id="informe-doc">${informeHTML(s, d)}</div></div>`;
  },
};
