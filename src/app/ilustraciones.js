// Dibujos originales de la portada (SVG plano, hechos para este proyecto).
// Colores fijos: se ven igual en tema claro y oscuro porque siempre van sobre un bloque de color propio.
const N = '#101b29';
const N2 = '#2b405a';
const P = '#5a718c';
const C = '#c3d6ea';
const M = '#faf39f';
const S = '#e9ede0';
const W = '#fafbfa';
const PIEL = '#c98d68';
const CORAL = '#ff6a45';

const hoja = (x, y, g, w = 46, h = 58) =>
  `<g transform="translate(${x} ${y}) rotate(${g})"><rect width="${w}" height="${h}" rx="5" fill="${W}"/><path d="M9 14h28M9 25h28M9 36h18" stroke="${P}" stroke-width="4" stroke-linecap="round"/></g>`;

const nota = (x, y, g, t, color = M) =>
  `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-27" y="-27" width="54" height="54" rx="9" fill="${color}"/><text y="12" text-anchor="middle" font-family="Schibsted Grotesk, Inter, sans-serif" font-size="34" font-weight="700" fill="${N}">${t}</text></g>`;

const caja = (x, y, w, h, g = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${g} ${w / 2} ${h})"><rect width="${w}" height="${h}" rx="6" fill="${C}"/><rect x="${w / 2 - 9}" width="18" height="${h}" fill="${P}"/></g>`;

const brazo = (d, color = P) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>`;
const mano = (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="${PIEL}"/>`;

const ojos = `<circle cx="437" cy="166" r="4.5" fill="${N}"/><circle cx="467" cy="166" r="4.5" fill="${N}"/>`;

/** Escena principal: el mismo almacén con las ideas en desorden y después ordenadas. */
export function escenaPortada() {
  return `<svg class="escena" viewBox="0 0 900 400" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Dibujo de una dueña de almacén: primero rodeada de papeles y dudas, después con sus ideas ordenadas en fortalezas, oportunidades, debilidades y amenazas">
  <!-- estantería -->
  <g><rect x="48" y="130" width="168" height="270" rx="10" fill="${N2}"/>
    <path d="M48 215h168M48 305h168" stroke="${P}" stroke-width="8"/>
    <rect x="66" y="165" width="26" height="46" rx="4" fill="${W}"/><rect x="98" y="155" width="26" height="56" rx="4" fill="${M}"/><rect x="130" y="172" width="26" height="39" rx="4" fill="${C}"/>
    <rect x="68" y="330" width="60" height="70" rx="6" fill="${P}"/><rect x="140" y="345" width="56" height="55" rx="6" fill="${P}"/></g>
  <!-- ventana con el morro -->
  <g><rect x="664" y="64" width="176" height="132" rx="14" fill="${C}"/>
    <circle cx="796" cy="104" r="19" fill="${M}"/>
    <path d="M664 196V158l38-34 22 6 30 38 28 8 58 2v4a14 14 0 0 1-14 14H678a14 14 0 0 1-14-14z" fill="${P}"/>
    <path d="M752 64v132" stroke="${W}" stroke-width="6"/><rect x="664" y="64" width="176" height="132" rx="14" fill="none" stroke="${W}" stroke-width="8"/></g>

  <!-- dueña -->
  <path d="M372 400V262c0-38 34-56 78-56s78 18 78 56v138z" fill="${P}"/>
  <path d="M410 242h80l12 158h-104z" fill="${M}"/>
  <path d="M410 244l14-34M490 244l-14-34" stroke="${M}" stroke-width="7" fill="none"/>
  <rect x="436" y="188" width="30" height="30" rx="12" fill="${PIEL}"/>
  <path d="M404 178c-10-60 26-82 54-80 36 2 56 32 46 92-6 22-18 30-22 30l-66-4c-6-8-10-22-12-38z" fill="${N}"/>
  <ellipse cx="452" cy="166" rx="37" ry="42" fill="${PIEL}"/>
  <path d="M412 160c4-36 26-48 46-46 22 2 34 18 34 40-24-2-42-12-50-24-6 14-16 25-30 30z" fill="${N}"/>

  <g class="caos">
    ${ojos}
    <path d="M428 150l18 5M476 150l-18 5" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
    <path d="M438 192q14-9 28 0" stroke="${N}" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${brazo('M388 262L352 228 406 152')}${brazo('M512 262L548 228 498 152')}${mano(408, 148)}${mano(496, 148)}
    <g class="vuela v1">${hoja(232, 92, -18)}</g><g class="vuela v2">${hoja(602, 214, 16)}</g><g class="vuela v3">${hoja(300, 196, 24, 38, 48)}</g>
    <g class="vuela v2">${nota(330, 84, -12, '?')}</g><g class="vuela v1">${nota(584, 76, 14, '?', C)}</g><g class="vuela v3">${nota(622, 156, -9, '!', CORAL)}</g>
    ${caja(692, 326, 96, 74, -4)}${caja(704, 262, 80, 62, 11)}${caja(722, 214, 62, 48, -16)}
  </g>

  <g class="orden">
    ${ojos}
    <path d="M428 150h18M460 150h18" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
    <path d="M438 184q14 13 28 0" stroke="${N}" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${brazo('M390 262L374 318 420 300')}${brazo('M512 262L556 282 540 240')}${mano(424, 300)}
    <rect x="522" y="206" width="36" height="34" rx="7" fill="${CORAL}"/><path d="M558 214q18 6 0 18" stroke="${CORAL}" stroke-width="7" fill="none"/>${mano(540, 242)}
    ${nota(280, 112, 0, 'F')}${nota(340, 112, 0, 'O', C)}${nota(280, 172, 0, 'D', W)}${nota(340, 172, 0, 'A', CORAL)}
    <path d="M582 130l14 14 28-32" stroke="${M}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${caja(692, 326, 96, 74)}${caja(700, 264, 80, 62)}${caja(709, 216, 62, 48)}
  </g>

  <!-- mostrador -->
  <rect x="262" y="300" width="376" height="100" fill="${N2}"/>
  <rect x="248" y="288" width="404" height="20" rx="8" fill="${C}"/>
  <rect x="290" y="326" width="96" height="30" rx="6" fill="${P}"/><rect x="514" y="326" width="96" height="30" rx="6" fill="${P}"/>
  <g class="caos">${hoja(300, 262, -74, 30, 52)}${hoja(538, 250, 68, 30, 52)}</g>
  <g class="orden"><rect x="300" y="268" width="62" height="8" rx="3" fill="${W}"/><rect x="304" y="278" width="62" height="8" rx="3" fill="${M}"/>
    <rect x="568" y="262" width="34" height="26" rx="5" fill="${P}"/><path d="M585 262c-4-26-26-28-30-24 2 20 18 26 30 24zM585 262c2-30 24-36 32-32-2 24-18 32-32 32z" fill="#4f9a76"/></g>
</svg>`;
}

const persona = (x, y, color) =>
  `<g transform="translate(${x} ${y})"><circle cy="-58" r="14" fill="${PIEL}"/><path d="M-18 0v-24c0-14 8-20 18-20s18 6 18 20V0z" fill="${color}"/><path d="M-8 0v22M8 0v22" stroke="${N}" stroke-width="8" stroke-linecap="round"/></g>`;

const toldo = (x, y, w, color) => {
  const n = 5;
  const a = w / n;
  return Array.from({ length: n }, (_, i) => `<path d="M${x + i * a} ${y}h${a}v22a${a / 2} ${a / 2.6} 0 0 1-${a} 0z" fill="${i % 2 ? W : color}"/>`).join('');
};

const tienda = (x, y, w, h, color) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${N2}"/>${toldo(x - 8, y + 6, w + 16, color)}<rect x="${x + 16}" y="${y + 58}" width="${w * 0.42}" height="${h - 74}" rx="5" fill="${C}"/><rect x="${x + w - w * 0.3 - 14}" y="${y + 58}" width="${w * 0.3}" height="${h - 58}" rx="5" fill="${P}"/></g>`;

const marco = (contenido, etiqueta) => `<svg viewBox="0 0 400 320" role="img" aria-label="${etiqueta}">${contenido}<rect x="20" y="296" width="360" height="8" rx="4" fill="${N}"/></svg>`;

/** Tres escenas de la sección «Por qué». */
export function escenasPorQue() {
  return [
    marco(
      `${tienda(36, 170, 130, 126, P)}${tienda(210, 112, 160, 184, CORAL)}
       <g transform="translate(290 80) rotate(-7)"><rect x="-54" y="-24" width="108" height="42" rx="21" fill="${M}"/><text y="5" text-anchor="middle" font-family="Schibsted Grotesk, Inter, sans-serif" font-size="20" font-weight="700" fill="${N}">NUEVO</text></g>
       ${persona(178, 272, C)}${persona(196, 280, M)}
       <path d="M74 138q70-62 140-20" stroke="${N}" stroke-width="5" stroke-dasharray="3 12" fill="none" stroke-linecap="round"/><path d="M198 108l18 10-16 13" stroke="${N}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      'Un competidor nuevo abre al lado y los clientes se van hacia él'
    ),
    marco(
      `${tienda(60, 92, 236, 204, P)}
       <circle cx="262" cy="160" r="70" fill="${W}" opacity=".96"/><circle cx="262" cy="160" r="70" fill="none" stroke="${N}" stroke-width="14"/><path d="M312 212l48 52" stroke="${N}" stroke-width="22" stroke-linecap="round"/>
       <path d="M226 138l12 12 22-26" stroke="#1b7a4b" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M276 138h26" stroke="${P}" stroke-width="9" stroke-linecap="round"/>
       <path d="M232 176l24 24M256 176l-24 24" stroke="${CORAL}" stroke-width="9" stroke-linecap="round"/><path d="M276 188h26" stroke="${P}" stroke-width="9" stroke-linecap="round"/>`,
      'Una lupa sobre el negocio muestra lo que hace bien y lo que no'
    ),
    marco(
      `<rect x="192" y="60" width="16" height="236" rx="6" fill="${N}"/>
       <path d="M208 78h112l30 26-30 26H208z" fill="${M}"/><path d="M192 144H92l-30 24 30 24h100z" fill="${C}"/><path d="M208 204h82l26 21-26 21h-82z" fill="${W}"/>
       <path d="M234 104l12 12 24-26" stroke="${N}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
       ${persona(104, 270, CORAL)}<circle cx="338" cy="50" r="24" fill="${M}"/>`,
      'Un letrero con tres caminos y uno de ellos marcado'
    ),
  ];
}
