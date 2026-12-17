import { area, ayuda, campo, esc, num, sel, txt, btnBorrar } from '../dom.js';
import { COMUNAS, RUBROS, TRAMOS_VENTAS } from '../../engine/estado.js';

export default {
  id: 'ficha',
  intro: 'Cuéntanos cómo es tu negocio. Con estos datos el diagnóstico queda a tu medida. Con el nombre ya puedes avanzar; las demás respuestas hacen más útil el diagnóstico.',
  render(s) {
    const f = s.ficha;
    const comp = f.competidores
      .map(
        (c, i) => `<div class="fila"><div>${txt(`ficha.competidores.@${c.id}.nombre`, c.nombre, { ph: `Competidor ${i + 1}`, aria: `Nombre del competidor ${i + 1}`, max: 80 })}</div><span></span>${btnBorrar('ficha.competidores', c.id, 'Quitar competidor')}</div>`,
      )
      .join('');
    return `
    <div class="tarjeta"><h3>Sobre el negocio</h3>
      <div class="grid2">
        ${campo('Nombre del negocio', txt('ficha.negocio', f.negocio, { ph: 'Ej.: Panadería La Esquina', max: 80 }))}
        ${campo('Tu nombre', txt('ficha.emprendedor', f.emprendedor, { max: 80 }))}
        ${campo('Rubro', sel('ficha.rubro', f.rubro, RUBROS.map((r) => [r, r])))}
        ${campo('Comuna', sel('ficha.comuna', f.comuna, COMUNAS.map((r) => [r, r]), { vacio: false }))}
        ${campo('Año en que partió', num('ficha.inicio', f.inicio === '' ? '' : Number(f.inicio), { min: 1950, max: 2100, aria: 'Año de inicio' }))}
        ${campo('Personas que trabajan (contándote a ti)', num('ficha.trabajadores', f.trabajadores === '' ? '' : Number(f.trabajadores), { min: 0, max: 5000, aria: 'Cantidad de trabajadores' }))}
        ${campo('Ventas aproximadas', sel('ficha.ventas', f.ventas, TRAMOS_VENTAS.map((r) => [r, r])), 'Solo como referencia. No se usa en los cálculos.')}
      </div>
      <div style="margin-top:12px">${campo('Describe tu negocio en pocas palabras', area('ficha.descripcion', f.descripcion, { rows: 3, ph: '¿Qué vendes? ¿Cómo trabajas un día normal?' }))}</div>
    </div>

    <div class="tarjeta"><h3>¿Qué negocio estás haciendo realmente? (modelo de Abell)</h3>
      <p class="sub">Responde con tus palabras. Estas tres respuestas definen tu campo de actividad: qué necesidad cubres, para quién y con qué medios.</p>
      <div style="display:grid;gap:12px">
        ${campo('¿Qué necesidad de tus clientes cubres?', area('ficha.abell.que', f.abell.que, { rows: 2, ph: 'Ej.: Pan fresco y pastelería para el desayuno y las celebraciones.' }), 'Funciones: el «qué».')}
        ${campo('¿A quién le vendes?', area('ficha.abell.quien', f.abell.quien, { rows: 2, ph: 'Ej.: Familias del barrio, oficinas cercanas, turistas.' }), 'Grupos de clientes: el «quién».')}
        ${campo('¿Cómo lo haces?', area('ficha.abell.como', f.abell.como, { rows: 2, ph: 'Ej.: Elaboración propia en horno, venta en local y por WhatsApp.' }), 'Tecnología: el «cómo».')}
      </div>
    </div>

    <div class="tarjeta"><h3>Tus competidores principales</h3>
      <p class="sub">Anota hasta tres negocios con los que compites directamente. Se usan más adelante para compararte con ellos.</p>
      ${comp || '<div class="vacio-msg">Todavía no agregas competidores.</div>'}
      <div class="acciones"><button type="button" class="btn sec mini" data-act="addCompetidor" ${f.competidores.length >= 3 ? 'disabled' : ''}>+ Agregar competidor</button></div>
    </div>

    <div class="tarjeta"><h3>Propósito del negocio <span class="fuente">(opcional)</span></h3>
      <p class="sub">Si todavía no tienes misión, visión o valores, déjalo en blanco. El diagnóstico funciona igual.</p>
      <div style="display:grid;gap:12px">
        ${campo('Misión: ¿para qué existe tu negocio hoy?', area('ficha.mision', f.mision, { rows: 2 }))}
        ${campo('Visión: ¿cómo te gustaría verlo en unos años?', area('ficha.vision', f.vision, { rows: 2 }))}
        ${campo('Valores: ¿qué principios no se transan?', area('ficha.valores', f.valores, { rows: 2 }))}
        ${campo('¿Para qué quieres hacer este diagnóstico?', area('ficha.objetivoDiagnostico', f.objetivoDiagnostico, { rows: 2, ph: 'Ej.: Decidir si conviene abrir un segundo local.' }))}
      </div>
    </div>
    ${ayuda('¿Por qué parto por acá?', '<p>Antes de analizar el entorno hay que tener claro qué negocio estás haciendo. Esa definición ordena todo lo que viene: qué entorno te importa, con quién te comparas y qué estrategias tienen sentido.</p>')}`;
  },
};
