// Tema de color. Claro siempre, salvo que la persona elija oscuro (se recuerda en este navegador).
const CLAVE = 'dep.tema';
let actual = 'claro';

const poner = () => {
  if (actual === 'oscuro') document.documentElement.setAttribute('data-tema', 'oscuro');
  else document.documentElement.removeAttribute('data-tema');
};

export function iniciarTema() {
  try {
    actual = localStorage.getItem(CLAVE) === 'oscuro' ? 'oscuro' : 'claro';
  } catch {
    actual = 'claro';
  }
  poner();
}

export const selectorTema = () =>
  `<div class="tema-sel" role="group" aria-label="Tema de color">${[['claro', 'Claro'], ['oscuro', 'Oscuro']]
    .map(([v, t]) => `<button type="button" data-act="tema" data-v="${v}" aria-pressed="${actual === v}">${t}</button>`)
    .join('')}</div>`;

export const accionesTema = {
  tema(el) {
    actual = el.dataset.v === 'oscuro' ? 'oscuro' : 'claro';
    try {
      localStorage.setItem(CLAVE, actual);
    } catch {
      /* sin almacenamiento: el tema dura lo que la visita */
    }
    poner();
    document.querySelectorAll('[data-act="tema"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === actual)));
  },
};
