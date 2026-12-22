// Ideas de factores para elegir en vez de escribir. Es una lista fija y sin IA.
// Son frases generales por rubro, pensadas para ayudar a recordar; no afirman hechos medidos
// de ninguna comuna. La lista es un borrador: conviene revisarla con datos locales.
import { RUBROS } from './estado.js';

const BASE = {
  O: [
    'Más clientes que compran por redes sociales y WhatsApp',
    'Compradores y turistas que cruzan desde Perú',
    'Fondos y apoyos del Estado para pymes (por ejemplo Sercotec o Corfo)',
    'Crecimiento de los pagos digitales y las ventas en línea',
    'Interés de la gente por productos y servicios locales',
    'Alianzas posibles con otros negocios de la zona',
  ],
  A: [
    'Alza del costo de los insumos y de la inflación',
    'Cambios del dólar y del sol peruano',
    'Entrada de competidores nuevos o informales',
    'Cadenas grandes que ofrecen precios más bajos',
    'Más exigencias de permisos, impuestos o normas',
    'Sismos, calor extremo u otros riesgos del clima',
  ],
  F: [
    'Buena calidad de lo que ofrezco',
    'Clientes que vuelven y me recomiendan',
    'Conozco bien a mis clientes',
    'Trato cercano y buena atención',
    'Costos bajos o bien controlados',
    'Equipo con experiencia',
  ],
  D: [
    'Poco capital para crecer',
    'Dependo de pocos clientes o de un solo proveedor',
    'Poca presencia en redes sociales o en internet',
    'Falta de orden en la administración y las cuentas',
    'Capacidad de producción o de atención limitada',
    'Poco tiempo para planificar',
  ],
};

const POR_RUBRO = {
  'Alimentos y bebidas (producción)': {
    O: ['Más demanda por productos artesanales y de origen local', 'Venta a restaurantes, hoteles y tiendas de la zona'],
    A: ['Alza del precio de las materias primas', 'Exigencias sanitarias y de rotulado más estrictas'],
    F: ['Recetas o procesos propios que no se encuentran en otro lugar', 'Producto fresco y de calidad constante'],
    D: ['Producción que depende de pocas personas o de una sola máquina', 'Poco control de costos por producto'],
  },
  'Restaurante, café o servicio de comida': {
    O: ['Más personas que salen a comer o piden por delivery', 'Turismo y eventos que traen más clientes'],
    A: ['Alza del costo de los alimentos y de los arriendos', 'Muchos locales parecidos en el mismo sector'],
    F: ['Platos o productos con sello propio', 'Buen ambiente y atención en el local'],
    D: ['Ventas muy distintas entre días de semana y fines de semana', 'Alta rotación del personal'],
  },
  'Comercio minorista (tienda, almacén)': {
    O: ['Clientes que prefieren comprar cerca de su casa', 'Venta por catálogo, redes sociales o delivery'],
    A: ['Grandes tiendas y supermercados con precios más bajos', 'Compras por internet que quitan clientes a la tienda'],
    F: ['Ubicación conveniente', 'Conozco los gustos de mis clientes de siempre'],
    D: ['Poco espacio o poco stock para ofrecer más variedad', 'Precios más altos que las cadenas grandes'],
  },
  'Turismo y hospedaje': {
    O: ['Más visitantes de otras regiones y del extranjero', 'Interés por experiencias locales y de naturaleza'],
    A: ['Temporadas bajas con pocas reservas', 'Cambios en las fronteras o en la situación del turismo'],
    F: ['Atención cercana y conocimiento del lugar', 'Buenas opiniones de los huéspedes'],
    D: ['Poca difusión fuera de la ciudad', 'Dependo de plataformas de reserva que cobran comisión'],
  },
  'Agricultura y agroindustria': {
    O: ['Demanda por productos frescos y de la zona', 'Posibilidad de vender a más mercados o a procesadoras'],
    A: ['Escasez de agua y sequía', 'Cambios en el precio de venta de los productos'],
    F: ['Experiencia en el cultivo y conocimiento de la tierra', 'Producción que se adapta al clima del desierto'],
    D: ['Dependo de pocos compradores o intermediarios', 'Poco acceso a riego, maquinaria o frío'],
  },
  'Servicios profesionales': {
    O: ['Más negocios que necesitan asesoría y apoyo externo', 'Clientes que contratan por recomendación'],
    A: ['Competencia de profesionales de otras ciudades que trabajan a distancia', 'Clientes que piden bajar los honorarios'],
    F: ['Experiencia y buenas referencias', 'Especialidad que pocos ofrecen en la zona'],
    D: ['Ingresos que cambian mucho de un mes a otro', 'Dependo de mi tiempo personal para atender'],
  },
  'Servicios personales (belleza, salud, bienestar)': {
    O: ['Más interés en el cuidado personal y el bienestar', 'Reservas por redes sociales y WhatsApp'],
    A: ['Muchos servicios parecidos en el sector', 'Clientes que se van por precio o por cercanía'],
    F: ['Clientes fieles que reservan con anticipación', 'Buen trato y resultados que se notan'],
    D: ['Agenda con horas vacías', 'Pocos servicios o productos para ofrecer a un mismo cliente'],
  },
  'Construcción y oficios': {
    O: ['Demanda por reparaciones, ampliaciones y mantención', 'Proyectos públicos o privados que subcontratan'],
    A: ['Alza del precio de los materiales', 'Competencia de maestros informales con precios más bajos'],
    F: ['Trabajo bien hecho y que cumple los plazos', 'Contactos con proveedores de materiales'],
    D: ['Trabajo que depende de pocos clientes o de la temporada', 'Poca formalización para postular a proyectos grandes'],
  },
  'Transporte y logística': {
    O: ['Más pedidos y envíos por compras en línea', 'Comercio entre Chile, Perú y Bolivia que necesita transporte'],
    A: ['Alza de los combustibles', 'Trámites y esperas en la frontera'],
    F: ['Conozco bien las rutas y los tiempos', 'Servicio puntual y de confianza'],
    D: ['Vehículos antiguos o con muchos gastos de mantención', 'Dependo de pocos clientes grandes'],
  },
  'Educación y capacitación': {
    O: ['Interés por capacitarse y certificarse', 'Cursos y clases por internet que llegan a más personas'],
    A: ['Cursos gratuitos en internet', 'Instituciones grandes con más recursos para difundir'],
    F: ['Contenidos útiles y bien explicados', 'Alumnos que recomiendan los cursos'],
    D: ['Pocos alumnos por curso', 'Poca difusión de lo que ofrezco'],
  },
  'Tecnología y servicios digitales': {
    O: ['Más negocios que necesitan digitalizarse', 'Apoyos del Estado para innovar y digitalizar'],
    A: ['Competencia de empresas grandes y de profesionales de otros lugares', 'Cambios rápidos de tecnología que obligan a actualizarse'],
    F: ['Conocimiento técnico actualizado', 'Soluciones hechas a la medida de la zona'],
    D: ['Pocos clientes fijos y proyectos muy distintos entre sí', 'Dependo de una o dos personas clave'],
  },
  'Artesanía y manufactura': {
    O: ['Turistas y compradores que buscan productos hechos a mano', 'Venta en ferias, tiendas y por internet'],
    A: ['Productos importados más baratos', 'Alza del precio de las materias primas'],
    F: ['Diseños propios y trabajo manual de calidad', 'Historia o identidad local en los productos'],
    D: ['Producción lenta que limita las ventas', 'Poco conocimiento de costos para fijar precios'],
  },
};

/**
 * Ideas para un tipo de factor: primero las del rubro y después las generales.
 * @param rubro texto del rubro (de RUBROS)
 * @param tipo 'O' | 'A' | 'F' | 'D'
 */
export function sugerenciasDeRubro(rubro, tipo) {
  const propias = (POR_RUBRO[rubro] && POR_RUBRO[rubro][tipo]) || [];
  return [...propias, ...(BASE[tipo] || [])];
}

export const RUBROS_CON_IDEAS = Object.keys(POR_RUBRO).filter((r) => RUBROS.includes(r));
