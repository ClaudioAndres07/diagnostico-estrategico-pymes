// «No sé» y lo que quedó sin responder. Una respuesta «No sé» no suma en ningún cálculo:
// solo queda anotada para mostrarla en el informe y no tratarla como olvido.
import { AREAS_INTERNAS, DIMENSIONES, empresasMPC } from './estado.js';
import { TODAS_ACTIVIDADES, vrio } from './matrices.js';
import { NOMBRES_FUERZAS } from './derivar.js';
import { contestada, factoresPregunta } from './preguntas.js';
import { estrategiasMPEC } from './progreso.js';
import { texto } from './util.js';

export const noSabe = (s, clave) => !!s.nose?.[clave];

export function marcarNoSe(s, clave, si = true) {
  s.nose = { ...s.nose };
  if (si) s.nose[clave] = true;
  else delete s.nose[clave];
}

const hay = (v) => v !== null && v !== undefined;

/** Preguntas sin respuesta, con la pantalla donde se contestan y si la persona dijo «No sé». */
export function sinResponder(s) {
  const out = [];
  const agregar = (etapa, ir, tema, txt, claves) => out.push({ etapa, ir, tema, texto: txt, noSe: claves.some((k) => noSabe(s, k)) });

  for (const i of s.pestel.items) {
    if (hay(i.val)) continue;
    const d = DIMENSIONES.find((x) => x.clave === i.dim);
    agregar('afuera', `pes:${i.dim}`, `Entorno ${d?.nombre.toLowerCase() || ''}`.trim(), i.texto, [`pes:${i.id}`]);
  }
  for (const [k, f] of Object.entries(s.porter.fuerzas)) {
    if (!hay(f.riesgo)) agregar('afuera', `por:${k}`, 'Tu industria', NOMBRES_FUERZAS[k], [`por:${k}`]);
  }
  const empresas = empresasMPC(s);
  if (empresas.length > 1) {
    for (const f of s.mpc.factores) {
      const faltan = empresas.filter((e) => !hay(f.ratings?.[e.id]));
      if (faltan.length) agregar('afuera', `cla:${f.id}`, 'Competencia', `${f.texto} (${faltan.map((e) => e.nombre).join(', ')})`, faltan.map((e) => `cla:${f.id}:${e.id}`));
    }
  }
  for (const i of s.perfil.items) {
    if (hay(i.val) || !texto(i.texto)) continue;
    const a = AREAS_INTERNAS.find((x) => x.clave === i.area);
    agregar('adentro', `area:${i.area}`, a?.nombre || 'Áreas del negocio', i.texto, [`area:${i.id}`]);
  }
  for (const a of TODAS_ACTIVIDADES) {
    if (!s.cadena.actividades[a.clave]?.comp) agregar('adentro', `act:${a.clave}`, 'Cómo trabajas', a.nombre, [`act:${a.clave}`]);
  }
  for (const i of s.vrio.items) {
    if (texto(i.texto) && !vrio(i).completa) agregar('adentro', `rec:${i.id}`, 'Lo que tienes', i.texto, ['v', 'r', 'i', 'o'].map((k) => `vrio:${i.id}:${k}`));
  }
  for (const [m, etapa] of [['mefe', 'afuera'], ['mefi', 'adentro']]) {
    for (const i of s[m].items) {
      if (!hay(i.imp) || !hay(i.cal)) agregar(etapa, `fac:${i.id}`, 'Lo más importante', i.texto, [`fac:${i.id}`]);
    }
  }
  const ideas = estrategiasMPEC(s);
  if (ideas.length > 1 && s.mpec.modo !== 'numeros') {
    for (const f of factoresPregunta(s)) {
      if (!contestada(s, f.clave, ideas)) agregar('opciones', `pref:${f.clave}`, 'Cuál conviene', f.texto, [`pref:${f.clave}`]);
    }
  }
  return out;
}
