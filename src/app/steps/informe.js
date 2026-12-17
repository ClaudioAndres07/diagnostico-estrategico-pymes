import { aviso, esc } from '../dom.js';
import { informeHTML } from '../informe.js';
import { diagnostico } from '../../engine/diagnostico.js';
import { iaTarjeta } from '../ia-ui.js';

export default {
  id: 'informe',
  intro: 'Este informe se arma solo con lo que completaste. Puedes descargarlo, copiarlo o pedirle una segunda opinión a una IA (opcional).',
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
    ${iaTarjeta()}
    <div class="tarjeta" style="padding:20px"><div id="informe-doc">${informeHTML(s, d)}</div></div>`;
  },
};
