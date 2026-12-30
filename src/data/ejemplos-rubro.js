// Ejemplos inventados para entender qué se pregunta, uno por rubro. No son datos de ninguna empresa.
const E = (que, quien, como, vision, idea) => ({ que, quien, como, vision, idea });

const POR_RUBRO = {
  'Alimentos y bebidas (producción)': E('Tener mermeladas y conservas caseras para la casa o para regalar.', 'Familias de Arica, turistas y tiendas pequeñas.', 'Producimos en un taller y vendemos en ferias y por WhatsApp.', 'Vender nuestras conservas en las principales tiendas de la región.', 'Ofrecer cajas de regalo a turistas a través de los hoteles.'),
  'Restaurante, café o servicio de comida': E('Almorzar rico y rápido en horario de trabajo.', 'Oficinistas del centro y familias los fines de semana.', 'Cocinamos en el local y también repartimos.', 'Ser el local de almuerzos más recomendado del centro.', 'Lanzar un almuerzo por encargo para oficinas cercanas.'),
  'Comercio minorista (tienda, almacén)': E('Comprar lo de todos los días cerca de la casa.', 'Vecinos del barrio.', 'Atendemos en el local y fiamos a clientes conocidos.', 'Abrir un segundo local en otro barrio.', 'Recibir pedidos por WhatsApp y repartir en el barrio.'),
  'Turismo y hospedaje': E('Dormir cómodo y conocer los atractivos de la zona.', 'Turistas chilenos y peruanos.', 'Hospedamos en casa propia y recomendamos recorridos.', 'Tener el hostal ocupado todo el año, no solo en verano.', 'Armar paquetes de fin de semana con un guía local.'),
  'Agricultura y agroindustria': E('Tener verduras frescas de la zona.', 'Feriantes, restaurantes y supermercados.', 'Cultivamos en el valle y entregamos en camioneta.', 'Vender directo a restaurantes sin intermediarios.', 'Ofrecer entregas semanales a restaurantes de la ciudad.'),
  'Servicios profesionales': E('Llevar la contabilidad sin enredos ni multas.', 'Pequeñas empresas de Arica.', 'Atendemos en oficina y en línea.', 'Tener clientes fijos que aseguren los ingresos del mes.', 'Ofrecer un plan mensual con asesoría incluida.'),
  'Servicios personales (belleza, salud, bienestar)': E('Verse y sentirse bien sin perder tiempo.', 'Mujeres y hombres que trabajan cerca.', 'Atendemos con hora reservada por WhatsApp.', 'Tener la agenda llena toda la semana.', 'Dar descuento en las horas que suelen quedar vacías.'),
  'Construcción y oficios': E('Arreglar o ampliar la casa sin problemas.', 'Dueños de casa y pequeños negocios.', 'Visitamos, cotizamos y ejecutamos el trabajo.', 'Ganar contratos con empresas y no solo trabajos chicos.', 'Formalizar la empresa para postular a proyectos más grandes.'),
  'Transporte y logística': E('Que la carga llegue a tiempo y en buen estado.', 'Comerciantes y empresas de la zona franca.', 'Con vehículos propios y rutas coordinadas por teléfono.', 'Tener una flota más nueva y clientes permanentes.', 'Ofrecer repartos fijos semanales a tiendas.'),
  'Educación y capacitación': E('Aprender algo útil para trabajar mejor.', 'Trabajadores y estudiantes.', 'Clases presenciales y en línea.', 'Ser reconocidos en la región por nuestros cursos.', 'Ofrecer cursos a empresas en su propio local.'),
  'Tecnología y servicios digitales': E('Vender y ordenarse usando internet.', 'Negocios locales que no tienen quién les ayude.', 'Trabajamos a distancia y con visitas.', 'Tener soluciones que varios clientes paguen cada mes.', 'Empaquetar un servicio mensual para almacenes y cafés.'),
  'Artesanía y manufactura': E('Llevarse algo hecho a mano con identidad local.', 'Turistas y personas que buscan regalos.', 'Fabricamos en taller y vendemos en ferias y redes.', 'Vender nuestros productos en tiendas de otras ciudades.', 'Crear una línea de recuerdos para hoteles y cruceros.'),
};

const GENERAL = E('Resolver algo que tus clientes necesitan seguido.', 'Personas o negocios que te compran más.', 'Cómo produces, atiendes y entregas.', 'Que el negocio funcione bien sin depender solo de ti.', 'Ofrecer algo nuevo a los clientes que ya tienes.');

export const ejemploRubro = (s) => POR_RUBRO[s.ficha.rubro] || GENERAL;
