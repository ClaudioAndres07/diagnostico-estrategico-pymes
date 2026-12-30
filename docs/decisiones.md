# Decisiones de método

Las reglas siguen el material de clases N°1 a N°3 de Estrategia Empresarial. Donde el material no fija una regla, se anota aquí.

| Tema | Regla aplicada | Fuente |
|---|---|---|
| Pesos | Importancia 1-10 normalizada para sumar 1,00 (2 decimales, mayor resto) | Decisión de diseño (el material pide suma 1,0) |
| MEFE / MEFI | Ponderado = peso × calificación; total entre 1 y 4; promedio 2,50 | Material N°1 y N°2 |
| MEFE calificación | 4 responde muy bien, 3 sobre el promedio, 2 en el promedio, 1 mal | Escala estándar de Fred David (la imagen del material no es legible en texto) |
| MEFI calificación | 4 fortaleza mayor, 3 menor, 2 debilidad menor, 1 mayor; una fortaleza solo 3 o 4 y una debilidad solo 1 o 2 | Material N°2 |
| Cantidad de factores | Aviso suave si hay menos de 10 o más de 20 | Material N°1 y N°2 |
| Perfil estratégico | Escala 1-5; 4-5 positivo, 3 equilibrado, 1-2 negativo | Material N°1 y N°2 (los umbrales de 4-5 y 1-2 son de la app) |
| Porter | Peso %, riesgo 0-10, atractividad = 10 − riesgo; baja 0-3,33, media 3,34-6,66, alta 6,67-10 | Material N°1 |
| Porter a MEFE | Riesgo ≤ 3,33 se ofrece como oportunidad, ≥ 6,67 como amenaza | Material N°1 (variables de bajo riesgo = oportunidades) |
| MPC | Rating 1-4; peso × rating; fortalezas del competidor = amenazas, debilidades = oportunidades | Material N°1 |
| VRIO | Después del primer «No» no se evalúa lo siguiente (se muestra «-») | Explicación del profesor en clase |
| VRIO a MEFI | Sostenible = fortaleza mayor (4); temporal o sin explotar = fortaleza menor (3); desventaja = debilidad menor (2) | Decisión de diseño |
| Cadena de valor | Superior = ventaja, equivalente = igualdad competitiva, inferior = desventaja | Material N°2 |
| DAFO cruzado | FO ofensivas, FA defensivas, DO reordenación, DA supervivencia | Material N°3 |
| MPEC | PA 1-4 solo en factores que afectan la elección; PTA = peso × PA; SPTA suma por alternativa; pesos idénticos a MEFE y MEFI | Material N°3 |
| Plan de acción | Objetivo: verbo en infinitivo + para qué + cómo; meta cuantificada; responsable y plazo | Material N°2 y N°3 |

## IA opcional (17 dic)

- La app pública funciona completa sin IA; la IA es un extra con clave propia (Anthropic, OpenAI, Gemini). Detalle y seguridad en `docs/ia-y-seguridad.md`.
- Nombres de modelo no fijos: se cargan desde la API del proveedor.
- Decisión de Claudio: primero la clave propia; más adelante, quizá un servidor con clave institucional.

- Estrategias del DAFO: el motor propone los cruces de mayor peso y un borrador fijo; la IA (opcional) sugiere 3 estrategias por cruce adaptadas al rubro. La persona decide y los puntajes siguen siendo fórmulas.

## Modo guiado (22 dic)

- Claudio eligió partir por el modo guiado de la base (ficha, MEFE, MEFI). Plan completo en la propuesta del proyecto.
- Importancia en 3 niveles (3, 6 y 9 sobre 10) solo en el modo guiado; el motor normaliza los pesos igual. La vista experta mantiene 1 a 10.
- La calificación usa la escala del material (MEFE 1 a 4; MEFI fortaleza 3 o 4, debilidad 1 o 2).
- Máximo 5 factores por tipo en la ruta rápida, por lo que el resultado puede ser orientativo (el ramo recomienda 10 a 20 en total); la pantalla final lo avisa.
- Pendiente de las siguientes entregas: resultado en una mirada, chequeos de consistencia, firmeza de la MPEC, mapa de cobertura y guiado del resto.

## Estética y portada (22 dic)

- Claudio pidió tomar como referencia de estilo rebarbizops.com. Se toman ideas generales (azul noche, papel, salvia, celeste y amarillo; letras grandes; botones en píldora; efectos al bajar). No se copian su marca, textos, tipografía comercial ni dibujos.
- Dibujos originales con motivos de una pyme. Claudio aprobó ese enfoque.
- El cambio de fondo con el mouse (cuadros que destapan la versión ordenada) se rehízo con código propio. Reemplaza el cambio al bajar con la escena fija, que se quitó.
- Tipografías libres: Schibsted Grotesk (títulos) e Inter (texto).
- Los colores verde, rojo y ámbar siguen reservados para significar bien, mal y atención.

## Pendientes conocidos

- Persistencia entre dispositivos (hoy solo `localStorage` + respaldo JSON).
- Revisión de las frases de las sugerencias regionales con datos locales verificados.
- Validar con el profesor la escala de calificación de la MEFE y si pide matrices adicionales.
- Confirmar OpenAI con una clave real (la prueba de CORS quedó parcial).
- Decidir dónde se publica la página web y abrir el PR a la rama principal.

## MPEC respondida con preguntas (adaptación propia)

Pedido del profesor guía: comparar las estrategias sin que la persona tenga que puntuar. Es una adaptación de esta herramienta sobre la MPEC de Fred David, no parte del modelo original.

- Se pregunta por los dos factores de mayor peso de cada tipo (O, A, F, D), hasta 8 preguntas. Los pesos son los de la MEFE y la MEFI.
- La persona marca con qué idea (una o varias) aprovecha, se protege o mejora más. Regla fija: idea marcada = 4 puntos de atracción, idea no marcada = 2. «Con ninguna cambia» = el factor no afecta la decisión y no se puntúa.
- El cálculo sigue siendo PTA = peso × atracción y SPTA = suma. Como las no marcadas reciben todas lo mismo, el orden depende solo de lo que la persona marca y del peso de cada factor.
- La visión y cuánto la acerca cada idea se muestran junto al resultado, pero no cambian el puntaje.
- Quien quiera más control puede pasar a poner los puntajes de 1 a 4 en todos los factores.

## Alcance: hasta la propuesta de estrategias

El recorrido termina en las estrategias y el informe. El plan de acción queda en el código, apagado con `CON_PLAN` en `src/engine/progreso.js`, para un trabajo posterior.


## Versión de prueba (30 dic)

- La CAME deja de ser un paso (`CON_CAME = false`): el DAFO cruzado genera las estrategias y la MPEC las ordena. No se borra del código.
- «No sé» no suma en ningún cálculo; queda anotado y el informe lo lista junto a lo no respondido.
- El botón «Volver» y el atrás del navegador recorren las mismas pantallas, siguiendo el patrón de GOV.UK (enlace para volver arriba en cada pregunta).
- La encuesta final (SUS en español de Castilla y otros, 2023) no tiene servidor: la persona ve el texto completo y lo envía desde su propio correo. No incluye respuestas sobre su negocio.
- Los respaldos se validan al cargar (forma, números e identificadores).
- Respaldos dañados: `migrar()` repasa también cada elemento de listas y mapas; si aun así una pantalla falla, la app vuelve al inicio en vez de quedar en blanco.
- Encuesta: se informa quién la recibe, para qué y cómo pedir su borrado. Se guarda hasta el 30 de septiembre de 2027 (decidido por Claudio).
- Tono (30 dic): trato de «usted», frases cortas y sin coloquialismos; los botones hablan por la persona («Mis etapas»). Las frases SUS no se cambian.
