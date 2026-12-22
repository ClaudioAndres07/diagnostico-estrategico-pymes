// «Pintar» la portada: el mouse (o el dedo) va destapando en cuadros la versión ordenada encima de la
// desordenada. Con la mitad destapada, o si nadie mueve nada un rato, se completa sola.
// Es una copia visual de la portada recortada con clip-path; los botones reales siguen debajo y funcionan igual.

const CUADRO = 70; // px aproximados
const ENTRADA = 320; // ms que tarda cada cuadro en crecer
const META = 0.5; // fracción destapada a partir de la cual se completa sola
const ESPERA_MOUSE = 7000;
const ESPERA_DEDO = 2200;

let actual = null;

export function detenerPintura() {
  actual?.parar();
  actual = null;
}

export function completarPintura() {
  actual?.completar();
}

export function iniciarPintura(heroe) {
  detenerPintura();
  if (!window.CSS?.supports?.('clip-path', 'path("M0 0Z")')) {
    actual = { parar() {}, completar: () => heroe.classList.add('en-orden') };
    return;
  }

  const capa = document.createElement('div');
  capa.className = 'portada heroe-capa en-orden';
  capa.setAttribute('aria-hidden', 'true');
  capa.inert = true;
  capa.innerHTML = heroe.innerHTML;
  capa.querySelectorAll('[id],[data-act]').forEach((el) => {
    el.removeAttribute('id');
    el.removeAttribute('data-act');
  });
  capa.style.clipPath = 'path("M0 0Z")';
  heroe.appendChild(capa);

  const inicio = new Map(); // índice de cuadro -> momento en que empieza a aparecer
  let cols = 0;
  let filas = 0;
  let lado = CUADRO;
  let cuadro = 0;
  let previo = null;
  let espera = 0;
  let completando = false;

  function medir() {
    const w = heroe.clientWidth;
    const h = heroe.clientHeight;
    const n = Math.min(40, Math.max(6, Math.round(w / CUADRO)));
    if (n !== cols || Math.ceil(h / (w / n)) !== filas) {
      cols = n;
      lado = w / n;
      filas = Math.ceil(h / lado);
      inicio.clear();
      capa.style.clipPath = 'path("M0 0Z")';
    }
  }

  function dibujar(ahora) {
    cuadro = 0;
    if (!heroe.isConnected) return parar();
    let d = '';
    let creciendo = false;
    for (const [i, t] of inicio) {
      const p = Math.min(1, Math.max(0, (ahora - t) / ENTRADA));
      if (p < 1) creciendo = true;
      if (!p) continue;
      const s = (lado + 1) * (1 - (1 - p) ** 3);
      const x = (i % cols) * lado + (lado - s) / 2;
      const y = Math.floor(i / cols) * lado + (lado - s) / 2;
      d += `M${x.toFixed(1)} ${y.toFixed(1)}h${s.toFixed(1)}v${s.toFixed(1)}h${(-s).toFixed(1)}Z`;
    }
    capa.style.clipPath = `path("${d || 'M0 0Z'}")`;
    if (creciendo) pedir();
    else if (completando) terminar();
  }

  const pedir = () => {
    cuadro ||= requestAnimationFrame(dibujar);
  };

  function pincel(x, y) {
    const radio = Math.min(100, heroe.clientWidth * 0.17);
    const ahora = performance.now();
    for (let f = Math.floor((y - radio) / lado); f <= Math.floor((y + radio) / lado); f++) {
      for (let c = Math.floor((x - radio) / lado); c <= Math.floor((x + radio) / lado); c++) {
        if (c < 0 || c >= cols || f < 0 || f >= filas) continue;
        const i = f * cols + c;
        if (!inicio.has(i) && Math.hypot((c + 0.5) * lado - x, (f + 0.5) * lado - y) <= radio) inicio.set(i, ahora);
      }
    }
  }

  function pintar(e) {
    if (completando) return;
    medir();
    const caja = heroe.getBoundingClientRect();
    const x = e.clientX - caja.left;
    const y = e.clientY - caja.top;
    // Se rellena el trazo completo para que un movimiento rápido no deje huecos.
    const desde = previo || { x, y };
    const pasos = Math.max(1, Math.ceil(Math.hypot(x - desde.x, y - desde.y) / (lado / 2)));
    for (let k = 1; k <= pasos; k++) pincel(desde.x + ((x - desde.x) * k) / pasos, desde.y + ((y - desde.y) * k) / pasos);
    previo = { x, y };
    pedir();
    if (inicio.size >= cols * filas * META) completar();
    else programar(e.pointerType === 'mouse' ? ESPERA_MOUSE : ESPERA_DEDO);
  }

  function completar() {
    if (completando) return;
    completando = true;
    clearTimeout(espera);
    medir();
    const ahora = performance.now();
    for (let i = 0; i < cols * filas; i++) {
      // Barrido de izquierda a derecha, con un poco de desorden.
      if (!inicio.has(i)) inicio.set(i, ahora + ((i % cols) / cols) * 700 + Math.random() * 220);
    }
    pedir();
  }

  function programar(ms) {
    clearTimeout(espera);
    espera = setTimeout(completar, ms);
  }

  const soltar = () => {
    previo = null;
  };
  const eventos = [['pointermove', pintar], ['pointerdown', pintar], ['pointerleave', soltar], ['pointerup', soltar], ['pointercancel', soltar]];

  function parar() {
    clearTimeout(espera);
    cancelAnimationFrame(cuadro);
    eventos.forEach(([n, f]) => heroe.removeEventListener(n, f));
    capa.remove();
  }

  function terminar() {
    heroe.classList.add('en-orden');
    parar();
  }

  eventos.forEach(([n, f]) => heroe.addEventListener(n, f, { passive: true }));
  medir();
  programar(window.matchMedia('(hover: hover) and (pointer: fine)').matches ? ESPERA_MOUSE : ESPERA_DEDO);
  actual = { parar, completar };
}
