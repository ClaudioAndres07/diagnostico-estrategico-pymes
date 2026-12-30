// Dibujos originales de la portada (SVG plano, hechos para este proyecto).
// Colores fijos: se ven igual en tema claro y oscuro porque siempre van sobre un bloque de color propio.
const N = '#101b29';
const N2 = '#2b405a';
const P = '#5a718c';
const C = '#c3d6ea';
const M = '#faf39f';
const S = '#e9ede0';
const W = '#fafbfa';
const CORAL = '#ff6a45';
const VERDE = '#4f9a76';

// Personajes: la misma dueña aparece en la portada y en las tres escenas (castaña, moño, delantal amarillo).
const DUENA = { piel: '#c98d68', sombra: '#a96f4c', pelo: '#6b3f2a', brillo: '#8d5638', estilo: 'mono', aros: true };
const CLIENTA = { piel: '#e2ab84', sombra: '#bd855f', pelo: '#2a1c17', brillo: '#4a342b', estilo: 'largo' };
const CLIENTE = { piel: '#9a6444', sombra: '#7a4b31', pelo: '#1b1411', brillo: '#3a2c25', estilo: 'rizos' };

const t = (x, y, texto, tam = 18, color = N, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Schibsted Grotesk, Inter, sans-serif" font-size="${tam}" font-weight="700" fill="${color}" ${extra}>${texto}</text>`;

const trazo = (d, color, ancho) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Cabeza centrada en (0,0), de unos 74 × 84. `gesto`: feliz, tranquila, preocupada o sorpresa. */
function cabeza(p, gesto) {
  const detras = {
    mono: `<circle cx="14" cy="-48" r="21" fill="${p.pelo}"/>${trazo('M4 -60q16 -8 26 6', p.brillo, 4)}<path d="M-44 6c-8-40 14-62 44-62s52 22 44 62c-3 14-9 22-14 24h-60c-5-2-11-10-14-24z" fill="${p.pelo}"/>`,
    largo: `<path d="M-46 58c-10-20 0-38-1-62-1-34 19-54 47-54s48 20 47 54c-1 24 9 42-1 62-16 8-30 2-30 2h-32s-14 6-30-2z" fill="${p.pelo}"/>`,
    rizos: [[-32, -18, 17], [-22, -38, 18], [0, -46, 20], [22, -38, 18], [32, -18, 17]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.pelo}"/>`).join(''),
  }[p.estilo];
  const delante = {
    mono: `<path d="M-38 -4c0-32 18-46 40-45 22 1 37 16 36 43-20-2-36-10-45-24-6 12-17 22-31 26z" fill="${p.pelo}"/>${trazo('M-24 -30q12-12 28-13', p.brillo, 4)}${trazo('M-38 2q-6 16 1 30', p.pelo, 5)}`,
    largo: `<path d="M-38 -2c0-30 16-46 38-46s38 16 38 46c-14-4-24-14-28-28-10 16-28 26-48 28z" fill="${p.pelo}"/>${trazo('M-20 -34q12-10 28-9', p.brillo, 4)}`,
    rizos: `<path d="M-37 -12c4-24 18-34 37-34s33 10 37 34c-12-6-25-8-37-8s-25 2-37 8z" fill="${p.pelo}"/>`,
  }[p.estilo];
  const cejas = {
    feliz: 'M-25 -13q9-7 18-2M7 -15q9-5 18 2',
    tranquila: 'M-24 -12q8-4 16-1M8 -13q8-3 16 1',
    preocupada: 'M-25 -9q8-2 18-10M7 -19q10 8 18 10',
    sorpresa: 'M-25 -18q9-8 18-3M7 -21q9-5 18 3',
  }[gesto];
  const boca = {
    feliz: `<path d="M-15 21q15 4 30 0q-2 18-15 18t-15-18z" fill="#7a2e2a"/><path d="M-13 22q13 4 26 0l-2 5q-11 3-22 0z" fill="${W}"/>`,
    tranquila: trazo('M-12 25q12 11 24 0', '#7a2e2a', 4.5),
    preocupada: trazo('M-12 31q6-8 12-5t12 4', '#7a2e2a', 4.5),
    sorpresa: `<ellipse cy="28" rx="8" ry="10" fill="#7a2e2a"/>`,
  }[gesto];
  const ojo = (x) => `<ellipse cx="${x}" cy="0" rx="7.5" ry="8.5" fill="${W}"/><circle cx="${x + 1}" cy="1" r="5" fill="${N}"/><circle cx="${x + 3}" cy="-1.5" r="1.8" fill="${W}"/>`;
  return `${detras}
    <circle cx="-37" cy="6" r="9" fill="${p.piel}"/><circle cx="37" cy="6" r="9" fill="${p.piel}"/>
    ${p.aros ? `<circle cx="-39" cy="19" r="5" fill="none" stroke="${M}" stroke-width="3"/><circle cx="39" cy="19" r="5" fill="none" stroke="${M}" stroke-width="3"/>` : ''}
    <ellipse rx="37" ry="42" fill="${p.piel}"/>
    ${delante}
    ${trazo(cejas, p.pelo, 4.5)}
    <g class="parpadea">${ojo(-15)}${ojo(15)}</g>
    ${trazo('M1 3q7 13-4 14', p.sombra, 3.5)}
    <circle cx="-25" cy="17" r="7" fill="${CORAL}" opacity=".35"/><circle cx="25" cy="17" r="7" fill="${CORAL}" opacity=".35"/>
    ${boca}`;
}

/** Persona de cuerpo entero, con los pies en (x, y). Los brazos son [codo, mano] respecto de los pies. */
function figura({ x, y = 296, s = 1, quien, gesto = 'tranquila', ropa, pantalon = N2, delantal, giro = 0, camina = false, izq = [[-33, -72], [-30, -50]], der = [[33, -72], [30, -50]], extra = '' }) {
  const brazo = (sx, [codo, mano]) =>
    `${trazo(`M${sx} -96L${codo[0]} ${codo[1]}`, ropa, 13)}${trazo(`M${codo[0]} ${codo[1]}L${mano[0]} ${mano[1]}`, quien.piel, 9)}<circle cx="${mano[0]}" cy="${mano[1]}" r="6.5" fill="${quien.piel}"/>`;
  const [a, b] = camina ? [-24, 22] : [-12, 13];
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${trazo(`M-10 -54L${a} -8`, pantalon, 15)}${trazo(`M10 -54L${b} -8`, pantalon, 15)}
    <path d="M${a - 9} 0q0-11 10-11t12 11zM${b - 9} 0q0-11 10-11t12 11z" fill="${N}"/>
    <g class="respira">
      <path d="M-23 -48c0-22-3-30-3-42 0-14 11-20 26-20s26 6 26 20c0 12-3 20-3 42z" fill="${ropa}"/>
      ${delantal ? `<path d="M-13 -92h26l6 48h-38z" fill="${delantal}"/>${trazo('M-12 -91l-5-17M12 -91l5-17', delantal, 3)}<rect x="-9" y="-68" width="18" height="12" rx="3" fill="none" stroke="${N}" stroke-width="2"/>` : ''}
      <rect x="-7" y="-116" width="14" height="14" rx="5" fill="${quien.sombra}"/>
      <path d="M-11 -108q11 9 22 0" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <g transform="translate(0 -132) rotate(${giro}) scale(.52)">${cabeza(quien, gesto)}</g>
      ${brazo(-20, izq)}${brazo(20, der)}${extra}
    </g></g>`;
}

/** La dueña detrás del mostrador (portada). Cada estado tiene su propia pose. */
function dueña(estado) {
  const caos = estado === 'caos';
  const brazo = (hombro, codo, mano) =>
    `${trazo(`M${hombro}L${codo}`, CORAL, 30)}${trazo(`M${codo}L${mano}`, DUENA.piel, 19)}<circle cx="${mano.split(' ')[0]}" cy="${mano.split(' ')[1]}" r="13.5" fill="${DUENA.piel}"/>`;
  return `<g class="respira">
    <path d="M370 400V266c0-40 34-60 80-60s80 20 80 60v134z" fill="${CORAL}"/>
    <rect x="435" y="190" width="32" height="30" rx="12" fill="${DUENA.sombra}"/>
    <path d="M424 208l27 26 27-26-10-6h-34z" fill="${W}"/><path d="M434 206l17 17 17-17z" fill="${DUENA.piel}"/>
    <path d="M410 248h82l14 152H396z" fill="${M}"/>
    ${trazo('M411 250l12-40M491 250l-12-40', M, 7)}
    <rect x="428" y="262" width="46" height="24" rx="5" fill="none" stroke="${N}" stroke-width="3"/>
    ${trazo('M462 266l8-24', N2, 6)}<path d="M470 242l3-9 3 11z" fill="${N}"/>
    <g transform="translate(451 162) rotate(${caos ? 9 : -5}) scale(1.08)">${cabeza(DUENA, caos ? 'preocupada' : 'feliz')}</g>
    ${
      caos
        ? `${brazo('390 244', '364 296', '419 201')}${trazo('M419 199l10-12', DUENA.piel, 8)}${brazo('512 244', '558 214', '497 122')}
           <path d="M397 128q-12 18 0 22t0-22z" fill="${C}"/>${trazo('M524 104l10-14M540 120l16-7', C, 5)}`
        : `${brazo('390 244', '356 268', '384 214')}${trazo('M384 214l-17-17', DUENA.piel, 10)}${brazo('512 244', '546 290', '516 262')}
           <rect x="495" y="232" width="38" height="38" rx="8" fill="${C}"/>${trazo('M533 241q17 5 0 19', C, 7)}${trazo('M506 222q-7-9 0-17M520 222q-7-9 0-17', W, 4)}
           <circle cx="516" cy="262" r="12" fill="${DUENA.piel}"/>${trazo('M505 257h14', DUENA.piel, 9)}`
    }
  </g>`;
}

const hoja = (x, y, g, w = 46, h = 58) =>
  `<g transform="translate(${x} ${y}) rotate(${g})"><rect width="${w}" height="${h}" rx="5" fill="${W}"/><path d="M9 14h28M9 25h28M9 36h18" stroke="${P}" stroke-width="4" stroke-linecap="round"/></g>`;

const nota = (x, y, g, letra, color = M) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-27" y="-27" width="54" height="54" rx="9" fill="${color}"/>${t(0, 12, letra, 34)}</g>`;

const caja = (x, y, w, h, g = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${g} ${w / 2} ${h})"><rect width="${w}" height="${h}" rx="6" fill="${C}"/><rect x="${w / 2 - 9}" width="18" height="${h}" fill="${P}"/></g>`;

/** Escena principal: el mismo almacén con las ideas en desorden y después ordenadas. */
export function escenaPortada() {
  return `<svg class="escena" viewBox="0 0 900 400" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Dibujo de una dueña de almacén: primero preocupada y rodeada de papeles y dudas, después sonriendo con sus ideas ordenadas en fortalezas, oportunidades, debilidades y amenazas">
  <!-- estantería -->
  <g><rect x="48" y="130" width="168" height="270" rx="10" fill="${N2}"/>
    <path d="M48 215h168M48 305h168" stroke="${P}" stroke-width="8"/>
    <rect x="66" y="165" width="26" height="46" rx="4" fill="${W}"/><rect x="98" y="155" width="26" height="56" rx="4" fill="${M}"/><rect x="130" y="172" width="26" height="39" rx="4" fill="${C}"/>
    <circle cx="180" cy="196" r="15" fill="${CORAL}"/><rect x="172" y="174" width="16" height="9" rx="3" fill="${W}"/>
    <rect x="68" y="252" width="34" height="49" rx="8" fill="${C}"/><rect x="72" y="244" width="26" height="10" rx="3" fill="${W}"/><rect x="112" y="260" width="34" height="41" rx="8" fill="${VERDE}"/><rect x="156" y="270" width="40" height="31" rx="6" fill="${M}"/>
    <rect x="68" y="330" width="60" height="70" rx="6" fill="${P}"/><rect x="140" y="345" width="56" height="55" rx="6" fill="${P}"/></g>
  <!-- ventana con el morro -->
  <g><rect x="664" y="64" width="176" height="132" rx="14" fill="${C}"/>
    <circle cx="796" cy="104" r="19" fill="${M}"/>
    <path d="M664 196V158l38-34 22 6 30 38 28 8 58 2v4a14 14 0 0 1-14 14H678a14 14 0 0 1-14-14z" fill="${P}"/>
    <path d="M752 64v132" stroke="${W}" stroke-width="6"/><rect x="664" y="64" width="176" height="132" rx="14" fill="none" stroke="${W}" stroke-width="8"/></g>

  <g class="caos">
    ${dueña('caos')}
    <g class="vuela v1">${hoja(232, 92, -18)}</g><g class="vuela v2">${hoja(602, 214, 16)}</g><g class="vuela v3">${hoja(300, 196, 24, 38, 48)}</g>
    <g class="vuela v2">${nota(330, 84, -12, '?')}</g><g class="vuela v1">${nota(596, 76, 14, '?', C)}</g><g class="vuela v3">${nota(630, 156, -9, '!', CORAL)}</g>
    ${caja(692, 326, 96, 74, -4)}${caja(704, 262, 80, 62, 11)}${caja(722, 214, 62, 48, -16)}
  </g>

  <g class="orden">
    ${dueña('orden')}
    ${nota(280, 112, -6, 'F')}${nota(340, 112, 5, 'O', C)}${nota(280, 172, 4, 'D', W)}${nota(340, 172, -5, 'A', CORAL)}
    ${trazo('M572 138l16 16 32-36', M, 11)}
    ${caja(692, 326, 96, 74)}${caja(700, 264, 80, 62)}${caja(709, 216, 62, 48)}
  </g>

  <!-- mostrador -->
  <rect x="262" y="300" width="376" height="100" fill="${N2}"/>
  <rect x="248" y="288" width="404" height="20" rx="8" fill="${C}"/>
  <rect x="290" y="326" width="96" height="30" rx="6" fill="${P}"/><rect x="514" y="326" width="96" height="30" rx="6" fill="${P}"/>
  <g transform="rotate(-3 450 344)"><rect x="404" y="322" width="92" height="42" rx="10" fill="${W}"/>${t(450, 350, 'ABIERTO', 17)}</g>
  <g class="caos">${hoja(300, 262, -74, 30, 52)}${hoja(538, 250, 68, 30, 52)}</g>
  <g class="orden"><rect x="300" y="268" width="62" height="8" rx="3" fill="${W}"/><rect x="304" y="278" width="62" height="8" rx="3" fill="${M}"/>
    <rect x="568" y="262" width="34" height="26" rx="5" fill="${P}"/><path d="M585 262c-4-26-26-28-30-24 2 20 18 26 30 24zM585 262c2-30 24-36 32-32-2 24-18 32-32 32z" fill="${VERDE}"/></g>
</svg>`;
}

const toldo = (x, y, w, color) => {
  const n = 5;
  const a = w / n;
  return Array.from({ length: n }, (_, i) => `<path d="M${x + i * a} ${y}h${a}v18a${a / 2} ${a / 2.8} 0 0 1-${a} 0z" fill="${i % 2 ? W : color}"/>`).join('');
};

const tienda = (x, y, w, h, color) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${N2}"/>${toldo(x - 8, y + 30, w + 16, color)}<rect x="${x + 12}" y="${y + 68}" width="${w * 0.44}" height="${h - 84}" rx="5" fill="${C}"/><rect x="${x + w - w * 0.32 - 10}" y="${y + 68}" width="${w * 0.32}" height="${h - 68}" rx="5" fill="${P}"/></g>`;

const bolsa = (x, y, color) => `<path d="M${x - 11} ${y}h22l4 26h-30z" fill="${color}"/>${trazo(`M${x - 6} ${y}q0-10 6-10t6 10`, N, 2.5)}`;

const globo = (x, y, color) => `<g class="vuela v${x % 3 + 1}">${trazo(`M${x} ${y + 17}q-8 16 2 34`, P, 2)}<ellipse cx="${x}" cy="${y}" rx="14" ry="17" fill="${color}"/><ellipse cx="${x - 5}" cy="${y - 6}" rx="3.5" ry="5" fill="${W}" opacity=".7"/></g>`;

const etiqueta = (x, y, texto, bien) =>
  `<g transform="translate(${x} ${y})"><rect x="-59" y="-19" width="118" height="38" rx="19" fill="${W}" stroke="${bien ? VERDE : CORAL}" stroke-width="3"/><circle cx="-40" r="11" fill="${bien ? VERDE : CORAL}"/>${trazo(bien ? 'M-45 0l4 4 7-8' : 'M-44 -4l8 8M-36 -4l-8 8', W, 3)}${t(12, 6, texto, 17)}</g>`;

const marco = (contenido, etiquetaAria) => `<svg viewBox="0 0 400 320" role="img" aria-label="${etiquetaAria}">${contenido}<rect x="12" y="296" width="376" height="8" rx="4" fill="${N}"/></svg>`;

/** Tres escenas de la sección «Por qué». */
export function escenasPorQue() {
  const duena = { quien: DUENA, ropa: CORAL, delantal: M };
  return [
    // Lo de afuera: abre un competidor y los clientes se van.
    marco(
      `${tienda(16, 140, 112, 156, P)}<rect x="22" y="124" width="100" height="24" rx="6" fill="${M}"/>${t(72, 142, 'SU LOCAL', 15)}
       ${tienda(256, 82, 130, 214, CORAL)}
       <g transform="translate(322 84) rotate(-6)"><rect x="-55" y="-22" width="110" height="40" rx="20" fill="${M}" stroke="${N}" stroke-width="3"/>${t(0, 6, 'NUEVO', 21)}</g>
       ${globo(262, 48, CORAL)}${globo(380, 52, C)}
       <g transform="translate(297 190) rotate(-8)"><rect x="-34" y="-12" width="68" height="24" rx="5" fill="${CORAL}"/>${t(0, 5, 'OFERTAS', 13)}</g>
       ${figura({ ...duena, x: 82, s: 0.86, gesto: 'preocupada', giro: 8, izq: [[-36, -76], [-12, -110]], der: [[40, -82], [52, -100]] })}
       ${figura({ x: 180, s: 0.86, quien: CLIENTA, ropa: C, camina: true, gesto: 'feliz', giro: 6, der: [[34, -76], [36, -56]], extra: bolsa(37, -54, M) })}
       ${figura({ x: 244, s: 0.86, quien: CLIENTE, ropa: VERDE, camina: true, gesto: 'tranquila', giro: 8, izq: [[-30, -74], [-36, -56]], extra: bolsa(-37, -54, CORAL) })}
       <g><path d="M14 40q0-18 18-18h128q18 0 18 18v18q0 18-18 18h-60l-14 24-6-24H32q-18 0-18-18z" fill="${W}" stroke="${N}" stroke-width="3"/>${t(96, 55, '¿Y mis clientes?', 17)}</g>
       ${trazo('M158 116q50-30 90-6', N, 4)}${trazo('M234 96l15 15-20 6', N, 4)}`,
      'Abre un local nuevo con ofertas y los clientes caminan hacia él mientras la dueña se pregunta por ellos'
    ),
    // Lo de adentro: qué haces bien y qué te falta.
    marco(
      `<rect x="130" y="66" width="140" height="230" rx="70" fill="${C}" opacity=".55"/>
       ${t(70, 46, 'Fortalezas', 19, '#146239')}${t(330, 46, 'Por mejorar', 19, '#a3301a')}
       ${trazo('M128 84q34 6 46 56M128 138q20 2 34 34M272 84q-34 6-46 56M272 138q-20 2-34 34', P, 3)}
       ${etiqueta(70, 84, 'Atención', true)}${etiqueta(70, 138, 'Calidad', true)}${etiqueta(330, 84, 'Reparto', false)}${etiqueta(330, 138, 'Redes', false)}
       ${figura({ ...duena, x: 200, s: 1.22, gesto: 'tranquila', giro: -6, izq: [[-40, -72], [-18, -66]], der: [[40, -80], [30, -104]], extra: `<rect x="-36" y="-82" width="30" height="40" rx="4" fill="${W}" stroke="${N}" stroke-width="2.5" transform="rotate(-8 -21 -62)"/>${trazo('M-30 -72h16M-29 -63h16M-28 -54h10', P, 2.5)}<circle cx="-18" cy="-66" r="6.5" fill="${DUENA.piel}"/><circle cx="44" cy="-124" r="19" fill="${W}" opacity=".85" stroke="${N}" stroke-width="5"/>${trazo('M34 -110l-5 7', N, 7)}` })}
       <rect x="30" y="232" width="86" height="64" rx="8" fill="${N2}"/><rect x="40" y="208" width="18" height="24" rx="4" fill="${M}"/><rect x="64" y="200" width="18" height="32" rx="4" fill="${W}"/><rect x="88" y="212" width="18" height="20" rx="4" fill="${CORAL}"/><path d="M30 264h86" stroke="${P}" stroke-width="6"/>
       <rect x="292" y="244" width="78" height="52" rx="8" fill="${N2}"/><path d="M331 244c-6-34-32-36-38-31 3 25 22 33 38 31zM331 244c2-40 30-48 40-42-2 31-22 42-40 42z" fill="${VERDE}"/>`,
      'La dueña revisa su negocio: hace bien la atención y la calidad, le faltan el reparto y las redes'
    ),
    // La estrategia: varios caminos y uno elegido.
    marco(
      `<circle cx="352" cy="42" r="24" fill="${M}"/>
       <rect x="160" y="44" width="16" height="252" rx="6" fill="${N}"/>
       <path d="M168 58H62l-28 22 28 22h106z" fill="${C}"/>${t(105, 86, 'Otro local', 18)}
       <path d="M168 168H52l-28 22 28 22h116z" fill="${W}" stroke="${P}" stroke-width="3"/>${t(100, 196, 'Bajar precios', 18)}
       <path d="M168 100h160l34 30-34 30H168z" fill="${M}" stroke="${N}" stroke-width="4" stroke-linejoin="round"/>${t(236, 137, 'Reparto', 23)}
       <circle cx="307" cy="130" r="15" fill="${VERDE}"/>${trazo('M300 130l5 6 10-12', W, 4)}
       ${figura({ ...duena, x: 292, s: 0.85, gesto: 'feliz', giro: -8, izq: [[-42, -100], [-42, -136]], der: [[42, -76], [24, -60]] })}
       ${trazo('M256 178l-4-13', DUENA.piel, 6)}
       ${trazo('M38 290h34M96 290h34', P, 5)}
       <path d="M360 296v-62" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M360 236h26l-8 10 8 10h-26z" fill="${CORAL}"/>`,
      'La dueña señala el camino elegido, reparto, entre varias alternativas como otro local o bajar precios'
    ),
  ];
}
