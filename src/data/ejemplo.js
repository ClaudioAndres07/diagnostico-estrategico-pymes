// Caso de demostración FICTICIO para recorrer el flujo completo sin datos reales.
import { factoresPregunta, marcar, ninguna } from '../engine/preguntas.js';
import { nuevoProyecto } from '../engine/estado.js';
import { candidatosMEFE, candidatosMEFI, borradorEstrategia, factoresDAFO, siguienteCombinacion } from '../engine/derivar.js';

const pe = (id, dim, texto, val) => ({ id, dim, texto, val });

export function proyectoEjemplo() {
  const s = nuevoProyecto();
  s.id = 'ejemplo-dulce-azapa';
  s.ejemplo = true;
  s.ficha = {
    negocio: 'Dulce Azapa (ejemplo)',
    emprendedor: 'Caso ficticio de demostración',
    rubro: 'Restaurante, café o servicio de comida',
    comuna: 'Arica',
    inicio: '2022',
    trabajadores: '5',
    ventas: 'Entre $5 y $15 millones al mes',
    descripcion: 'Pastelería y cafetería artesanal con venta en local y por encargo. Este caso es inventado para mostrar cómo funciona la herramienta.',
    mision: 'Endulzar el día de las familias de Arica con pastelería artesanal de calidad.',
    vision: 'Ser la pastelería artesanal preferida de la región.',
    valores: 'Calidad, cercanía, honestidad',
    objetivoDiagnostico: 'Decidir cómo crecer en los próximos dos años sin perder la calidad.',
    abell: {
      que: 'Ofrecer tortas, pasteles y café de calidad para celebraciones y momentos cotidianos.',
      quien: 'Familias y trabajadores de Arica, y visitantes que llegan por turismo o desde el sur del Perú.',
      como: 'Elaboración diaria en taller propio, venta en local, encargos por WhatsApp e Instagram y reparto en moto.',
    },
    competidores: [
      { id: 'c1', nombre: 'Pastelería Central' },
      { id: 'c2', nombre: 'Café del Puerto' },
      { id: 'c3', nombre: 'Panadería Los Olivos' },
    ],
  };

  s.pestel.items = [
    pe('p1', 'P', 'Apoyo del Estado a las pymes (subsidios, fondos concursables)', 4),
    pe('p2', 'P', 'Estabilidad política y cambios en las reglas del juego', 3),
    pe('e1', 'E', 'Inflación y alza en el costo de harina, mantequilla y azúcar', 2),
    pe('e2', 'E', 'Compradores y turistas que cruzan desde Perú', 4),
    pe('e3', 'E', 'Ingresos y gasto de las familias', 3),
    pe('s1', 'S', 'Mayor gusto por lo artesanal y lo hecho localmente', 5),
    pe('s2', 'S', 'Más personas toman café y comen fuera de casa', 4),
    pe('t1', 'T', 'Ventas por Instagram y WhatsApp', 5),
    pe('t2', 'T', 'Medios de pago digitales', 4),
    pe('g1', 'Eco', 'Calor extremo en verano complica conservar los productos', 2),
    pe('g2', 'Eco', 'Escasez de agua', 3),
    pe('l1', 'L', 'Normas sanitarias exigentes para elaborar alimentos', 2),
    pe('l2', 'L', 'Trámites de patente y permisos municipales', 3),
  ];

  const f = s.porter.fuerzas;
  Object.assign(f.rivalidad, { imp: 8, riesgo: 7, nota: 'Varias pastelerías y panaderías compiten en el centro.' });
  Object.assign(f.entrantes, { imp: 5, riesgo: 6, nota: 'Abrir una pastelería chica requiere poca inversión.' });
  Object.assign(f.sustitutos, { imp: 4, riesgo: 5, nota: 'Panes, helados y dulces industriales cumplen una función parecida.' });
  Object.assign(f.proveedores, { imp: 6, riesgo: 6, nota: 'Pocos proveedores locales de insumos de calidad.' });
  Object.assign(f.clientes, { imp: 6, riesgo: 4, nota: 'Los clientes comparan, pero valoran la calidad y la atención.' });

  const mf = (id, texto, imp, yo, a, b, c) => ({ id, texto, imp, ratings: { yo, c1: a, c2: b, c3: c } });
  s.mpc.factores = [
    mf('m1', 'Calidad del producto', 9, 4, 3, 3, 2),
    mf('m2', 'Precio', 7, 2, 3, 2, 4),
    mf('m3', 'Ubicación', 6, 2, 4, 4, 3),
    mf('m4', 'Atención al cliente', 6, 4, 3, 2, 3),
    mf('m5', 'Presencia en redes', 5, 3, 2, 3, 1),
    mf('m6', 'Variedad', 5, 3, 4, 2, 3),
  ];

  s.perfil.items.forEach((it, i) => {
    it.id = 'pf' + i;
    it.val = [5, 2, 3, 4, 2, 4, 2, 3, 2, 4, 4, 2, 2, 3, 2][i];
  });

  const act = s.cadena.actividades;
  act.log_entrada = { desc: 'Compramos harina y lácteos a dos proveedores locales', comp: 'equivalente' };
  act.operaciones = { desc: 'Elaboración diaria con recetas propias', comp: 'superior' };
  act.log_salida = { desc: 'Reparto solo en moto y sin horario fijo', comp: 'inferior' };
  act.marketing = { desc: 'Instagram y WhatsApp muy activos', comp: 'superior' };
  act.posventa = { desc: 'Reclamos y encargos atendidos por WhatsApp', comp: 'equivalente' };
  act.compras = { desc: 'Compras semanales sin contratos ni descuentos', comp: 'inferior' };
  act.tecnologia = { desc: 'Sin sistema de inventario ni de costos', comp: 'inferior' };
  act.rrhh = { desc: 'Equipo estable y motivado', comp: 'superior' };
  act.infraestructura = { desc: 'Contabilidad externa y control de calidad casero', comp: 'equivalente' };
  s.cadena.horizontales = 'Cuando producción ajusta las recetas según lo que ventas ve en redes, se reducen las mermas y mejora la satisfacción.';
  s.cadena.verticales = 'Con los dos proveedores locales hay confianza, pero no hay entregas coordinadas que permitan reducir inventario.';

  s.vrio.items = [
    { id: 'v1', tipo: 'humano', texto: 'Recetas propias de pastelería', v: true, r: true, i: false },
    { id: 'v2', tipo: 'organizativo', texto: 'Marca y reputación en Instagram', v: true, r: true, i: true, o: true },
    { id: 'v3', tipo: 'fisico', texto: 'Local en calle secundaria con poco tránsito', v: false },
    { id: 'v4', tipo: 'fisico', texto: 'Horno industrial', v: true, r: false },
    { id: 'v5', tipo: 'humano', texto: 'Equipo con experiencia y baja rotación', v: true, r: true, i: true, o: false },
  ];

  // MEFE: se arma desde los candidatos para mantener el vínculo con cada análisis.
  const fe = {
    'pestel:p1': [6, 3], 'pestel:e2': [8, 4], 'pestel:s1': [8, 3], 'pestel:s2': [6, 3], 'pestel:t1': [8, 4], 'pestel:t2': [4, 3],
    'porter:rivalidad:A': [8, 2], 'pestel:e1': [7, 2], 'pestel:g1': [4, 3], 'pestel:l1': [5, 3],
    'mpc:m3:Pastelería Central:A': [5, 1], 'mpc:m2:Panadería Los Olivos:A': [6, 2],
  };
  const idsMefe = {};
  const cE = candidatosMEFE(s);
  for (const [origen, [imp, cal]] of Object.entries(fe)) {
    const c = cE.find((x) => x.origen === origen);
    if (!c) throw new Error('Candidato MEFE faltante en el ejemplo: ' + origen);
    const id = 'fe' + s.mefe.items.length;
    idsMefe[origen] = id;
    s.mefe.items.push({ id, tipo: c.tipo, texto: c.texto, imp, cal, origen });
  }

  const fi = {
    'perfil:pf0': [9, 4], 'vrio:v2': [8, 4], 'vrio:v1': [6, 3], 'cadena:marketing': [6, 3], 'perfil:pf3': [5, 3], 'perfil:pf9': [5, 3],
    'perfil:pf1': [8, 2], 'perfil:pf4': [8, 2], 'perfil:pf6': [7, 1], 'perfil:pf12': [5, 2], 'cadena:tecnologia': [5, 2], 'vrio:v3': [6, 1],
  };
  const idsMefi = {};
  const cI = candidatosMEFI(s);
  for (const [origen, [imp, cal]] of Object.entries(fi)) {
    const c = cI.find((x) => x.origen === origen);
    if (!c) throw new Error('Candidato MEFI faltante en el ejemplo: ' + origen);
    const id = 'fi' + s.mefi.items.length;
    idsMefi[origen] = id;
    s.mefi.items.push({ id, tipo: c.tipo, texto: c.texto, imp, cal, origen });
  }

  // DAFO cruzado: dos combinaciones sugeridas por cuadrante.
  for (const cuad of ['FO', 'FA', 'DO', 'DA']) {
    for (let k = 0; k < 2; k++) {
      const p = siguienteCombinacion(s, cuad);
      if (!p) break;
      const fac = factoresDAFO(s);
      const todos = [...fac.F, ...fac.D, ...fac.O, ...fac.A];
      const a = todos.find((x) => x.id === p.a);
      const b = todos.find((x) => x.id === p.b);
      s.dafo.cruzado.push({ id: `x${cuad}${k}`, cuad, a: p.a, b: p.b, texto: borradorEstrategia(cuad, a, b) });
    }
  }

  s.estrategias = [
    { id: 'st1', nombre: 'Potenciar la venta por WhatsApp e Instagram con catálogo y reparto programado', nivel: 'competitiva', origen: 'FO' },
    { id: 'st2', nombre: 'Lanzar una línea de productos artesanales para turistas y compradores desde Perú', nivel: 'corporativa', origen: 'FO' },
    { id: 'st3', nombre: 'Ordenar costos y compras para mejorar el precio sin bajar la calidad', nivel: 'funcional', origen: 'DA' },
    { id: 'st4', nombre: 'Abrir un segundo punto de venta en una zona de mayor tránsito', nivel: 'corporativa', origen: 'DO' },
  ];

  const came = {
    'perfil:pf1': 'Agregar un segundo horno y un turno de producción para los fines de semana.',
    'perfil:pf4': 'Calcular el costo de cada producto y crear una línea de precio accesible.',
    'perfil:pf6': 'Postular a un fondo de apoyo a pymes para capital de trabajo.',
    'porter:rivalidad:A': 'Diferenciarse con productos de autor y atención personalizada.',
    'pestel:e1': 'Negociar compras en volumen con los proveedores locales.',
    'perfil:pf0': 'Mantener el control de calidad por lote y registrar las recetas.',
    'vrio:v2': 'Publicar contenido todas las semanas y responder los mensajes en menos de una hora.',
    'pestel:t1': 'Abrir un catálogo en WhatsApp Business y aceptar pagos digitales.',
    'pestel:e2': 'Crear cajas de regalo pensadas para turistas y visitantes desde Perú.',
  };
  for (const [origen, texto] of Object.entries(came)) {
    const id = idsMefe[origen] || idsMefi[origen];
    if (!id) throw new Error('Factor CAME faltante en el ejemplo: ' + origen);
    s.came[id] = texto;
  }
  return s;
}

// MPEC del ejemplo: puntajes de atracción por factor para las cuatro alternativas (st1..st4).
const AFECTA_PA = {
  'mefe:fe1': [3, 4, 2, 3], 'mefe:fe2': [3, 4, 2, 2], 'mefe:fe4': [4, 3, 1, 2], 'mefe:fe6': [3, 4, 2, 2],
  'mefe:fe7': [2, 2, 4, 1], 'mefe:fe11': [2, 2, 4, 2], 'mefi:fi0': [3, 4, 2, 2], 'mefi:fi1': [4, 3, 1, 3],
  'mefi:fi3': [4, 3, 1, 2], 'mefi:fi6': [2, 3, 3, 1], 'mefi:fi7': [2, 2, 4, 2], 'mefi:fi8': [3, 2, 3, 1], 'mefi:fi11': [2, 2, 1, 4],
};

export function proyectoEjemploCompleto() {
  const s = proyectoEjemplo();
  s.plan.items.push({
    id: 'pl1', estId: 'st2',
    que: 'Lanzar una línea de productos artesanales para turistas y compradores desde Perú',
    paraQue: 'aumentar las ventas en temporada alta',
    como: 'mediante cajas de regalo, un catálogo en WhatsApp Business y presencia en puntos de alto tránsito',
    meta: 'Aumentar en 20% las ventas mensuales en 12 meses', responsable: 'Dueña del negocio', plazo: '12 meses',
    indicador: 'Ventas mensuales de la línea artesanal',
    acciones: [
      { id: 'ac1', texto: 'Diseñar tres cajas de regalo y calcular su costo', responsable: 'Jefa de producción', fecha: '2027-02-15', recursos: 'Cajas, etiquetas, tiempo de cocina' },
      { id: 'ac2', texto: 'Abrir el catálogo en WhatsApp Business con fotos y precios', responsable: 'Encargada de redes', fecha: '2027-03-01', recursos: 'Celular, buenas fotos' },
      { id: 'ac3', texto: 'Probar la venta en un punto turístico durante un mes', responsable: 'Dueña del negocio', fecha: '2027-04-30', recursos: 'Mesa, toldo, permiso municipal' },
    ],
  });
  s.plan.implementacion = { organizativo: 'Una persona responsable de la línea artesanal.', humano: 'Capacitar a dos personas del equipo en atención a turistas.', cultura: 'Mantener la calidad como regla: nada sale sin pasar el control.', control: 'Revisión mensual de ventas y reclamos.' };
  // Se contesta como lo haría una persona: en cada pregunta marca la idea que más ayuda.
  const ideas = [1, 2, 3, 4].map((n) => ({ id: `st${n}` }));
  for (const f of factoresPregunta(s)) {
    const vals = AFECTA_PA[f.clave];
    if (!vals) {
      ninguna(s, f.clave);
      continue;
    }
    const max = Math.max(...vals);
    vals.forEach((v, i) => v === max && marcar(s, f.clave, ideas[i].id, ideas));
  }
  s.mpec.vision = { st1: 2, st2: 3, st3: 2, st4: 1 };
  return s;
}
