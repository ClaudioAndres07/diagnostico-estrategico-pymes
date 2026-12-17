# IA opcional con clave propia

La app funciona completa sin IA. La IA es un extra del paso «Informe»: lee un resumen del diagnóstico y devuelve hasta 6 observaciones (incoherencias, factores que faltan, acciones vagas, supuestos a verificar). No calcula ni modifica nada.

## Sugerir estrategias en el DAFO cruzado

En cada par del DAFO cruzado hay un botón «Sugerir con IA». Envía el cruce (los dos factores con su peso), el rubro, la comuna, el campo de actividad y las estrategias ya escritas, y devuelve 3 opciones concretas. La persona elige «Usar esta» y puede editarla; nada se aplica solo y ningún puntaje cambia. La conexión de la IA se hace en una sección plegable al inicio del paso. Mismas reglas de seguridad que la revisión: sin nombres, respuesta validada y mostrada como texto, mensaje claro si falla.

## Qué se puede conectar

Solo **claves de API** de tres proveedores: Anthropic (Claude), OpenAI (ChatGPT) y Google Gemini. **No** sirven las suscripciones de chat (ChatGPT Plus, Claude Pro, Gemini Advanced) ni el inicio de sesión con esas cuentas: los proveedores no permiten usarlas desde una página de terceros. La API se paga por uso, salvo Gemini, que tiene un nivel gratuito en Google AI Studio con límites.

Dentro del artefacto de Claude no hay campo de clave: usa la IA de la propia plataforma (la red del artefacto está cerrada a otros sitios).

## Seguridad

- La clave vive solo en memoria. «Recordar en este dispositivo» es opcional, se guarda en una llave aparte de `localStorage` (`dep.ia.v1`) y nunca entra en el estado del diagnóstico, el respaldo JSON, el informe exportado ni la URL.
- La clave viaja solo en cabeceras (`x-api-key`, `Authorization`, `x-goog-api-key`), nunca en la URL ni en el cuerpo, y solo al proveedor elegido. Las peticiones salen sin cookies ni referrer.
- La versión web lleva una política de contenido (CSP) con el hash del script y `connect-src` limitado a `api.anthropic.com`, `api.openai.com` y `generativelanguage.googleapis.com`. Aunque hubiera un error en la app, no podría enviar la clave a otro sitio.
- Lo que se envía a la IA se puede ver antes («Ver qué se envía»). No incluye el nombre de la persona ni del negocio (se reemplaza por «el negocio»); los nombres de competidores sí viajan si el emprendedor los escribió.
- La respuesta se valida como JSON con un formato fijo, se acota su largo y se muestra como texto (nunca como HTML).
- Si la IA falla, aparece un mensaje con qué hacer y el informe sigue igual (`src/ia/errores.js`).
- Se recomienda poner un límite de gasto mensual a la clave en el panel del proveedor.

## Los nombres de modelo no están fijos

Al pulsar «Comprobar conexión» se pide la lista de modelos al proveedor. Eso valida la clave sin gastar y evita que la app se rompa cuando un proveedor retire un modelo. Se sugiere uno económico por defecto y la persona puede cambiarlo.

## Verificación de CORS (¿el navegador puede llamar directo a la API?)

Hecha el 17-dic-2026 con claves inválidas (no se usó ninguna clave real):

| Proveedor | Resultado |
|---|---|
| Anthropic | Verificado. Preflight 200 y respuesta 401 legible desde el navegador. Requiere la cabecera `anthropic-dangerous-direct-browser-access: true`, que la app envía. |
| Google Gemini | Verificado. Preflight 200 y respuesta 400 legible. |
| OpenAI | Parcial. `GET /v1/models` con clave y `POST` con JSON respondieron legible. Una vez falló la combinación `POST` con `Authorization` y JSON hacia `chat/completions` sin causa conocida y no se pudo repetir. Se marca «por confirmar» en la interfaz hasta probar con una clave real. |

## Pruebas

- `test/ia.test.mjs`: adaptadores, cabeceras, catálogo de errores, tiempo máximo, validador y privacidad del prompt.
- `test/e2e/ia.e2e.mjs`: flujo completo en navegador con las tres APIs simuladas: conexión, revisión, errores 401/429/red/respuesta mala, cancelar, que la clave no aparezca en almacenamiento, respaldo ni informe, recordar/olvidar, CSP y modo artefacto.

## Más adelante

Si se consigue financiamiento o un convenio, se puede agregar un pequeño servidor que guarde una clave institucional para que todos tengan IA sin crear cuenta. Eso requiere cuota de uso, protección contra abuso y revisar el tratamiento de datos.
