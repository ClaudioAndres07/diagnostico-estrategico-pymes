# Diagnóstico estratégico para pymes

Herramienta web guiada que lleva a un emprendedor, paso a paso, desde la ficha de su negocio hasta las estrategias propuestas, usando el modelo de Fred David enseñado en Estrategia Empresarial (UTA). Pensada para pymes de la Región de Arica y Parinacota. Es parte del producto de tesis.

## Qué hace (versión 0.1)

Flujo de 13 pasos en 5 fases, con la terminología del ramo:

1. **Tu negocio:** ficha y campo de actividad (Abell).
2. **Auditoría externa:** entorno general (PESTEL y perfil estratégico del entorno), cinco fuerzas de Porter con atractividad de la industria, perfil competitivo (MPC) y MEFE.
3. **Auditoría interna:** perfil de áreas, cadena de valor, VRIO y MEFI.
4. **Estrategias:** DAFO cruzado, CAME y MPEC.
5. **Resultado:** informe con la estrategia propuesta (descargable en HTML). El plan de acción está apagado (`CON_PLAN`).

Fuera de alcance por ahora: BCG, IE, PEYEA y Gran Estrategia (no están en el material de clases N°1 a N°3).

## Portada

La página parte con una portada que explica para qué sirve, con «Comenzar mi diagnóstico» y «Ver una demo» (negocio de ejemplo). Los dibujos (`src/app/ilustraciones.js`) son originales. Al pasar el mouse (o el dedo) la escena desordenada se va ordenando en cuadros (`src/app/pintar.js`). Los efectos se apagan si el equipo pide reducir movimiento.

## Dos formas de usarlo

- **Paso a paso (modo guiado):** una pregunta por pantalla. Ruta rápida: ficha corta, hasta 5 factores de cada tipo (oportunidades, amenazas, fortalezas y debilidades), importancia en 3 niveles y calificación. Termina en un primer resultado con la MEFE y la MEFI. El tiempo (unos 10 minutos) es una estimación, aún no medida con personas.
- **Vista experta:** los 13 pasos con tablas. Ambos modos comparten los mismos datos.

Las ideas por rubro (`src/engine/sugerencias.js`) son frases generales y un borrador: falta validarlas con datos locales.

## Principios

- **Motor determinista.** Todos los cálculos (pesos, ponderados, totales, rankings, derivación de factores) viven en `src/engine/` como funciones puras, sin IA y sin dependencias del navegador. Tienen pruebas con los ejemplos del material del ramo.
- **IA opcional.** Hay una «segunda opinión» en el informe. Dentro de Claude usa la IA de la plataforma. En la página web pública la persona pega su propia clave de API (Anthropic, OpenAI o Google Gemini). Nada del cálculo depende de eso: la IA solo comenta, no cambia ningún número. Ver `docs/ia-y-seguridad.md`.
- **El usuario ingresa importancias (1 a 10), no pesos.** El motor las convierte en pesos que suman exactamente 1,00 (método del mayor resto), de modo que las tablas cuadran como a mano.

## Estructura

```
src/engine/   motor de cálculo y derivaciones (puro, con pruebas)
src/app/      interfaz (HTML por plantillas, sin framework) y pasos
src/ia/       IA opcional con clave propia: proveedores, cliente, errores, validador, prompt (puro, con pruebas)
src/data/     caso de demostración ficticio (Dulce Azapa)
src/styles/   tokens de diseño (tema claro y oscuro), app y reporte
scripts/      build.mjs: empaqueta todo (dist/index.html y dist/web/index.html)
test/         pruebas del motor y de la IA (node:test); test/e2e/ pruebas de navegador
```

## Uso

```bash
npm install
npm test          # pruebas del motor y de la capa de IA
npm run build     # genera dist/index.html (artefacto) y dist/web/index.html (página pública)
node test/e2e/ia.e2e.mjs   # prueba de navegador con las 3 APIs simuladas (requiere Playwright)
node test/e2e/guia.e2e.mjs # recorrido guiado en celular y escritorio
node test/e2e/portada.e2e.mjs # portada, efectos y demo
```

`dist/index.html` se publica como artefacto de Claude. `dist/web/index.html` es la versión para una página pública: lleva una política de contenido estricta que solo permite conectarse a las tres APIs de IA. Los datos se guardan en `localStorage` del navegador; el paso «Informe» permite descargar un respaldo JSON y «Inicio» permite cargarlo.

## Decisiones de método

Ver `docs/decisiones.md`.

## Recorrido por etapas

El recorrido agrupa los pasos en cuatro etapas, cada una con un tema por pantalla (orden y reglas en `src/engine/etapas.js`, pantallas en `src/app/etapas/`, armado y acciones en `src/app/etapa.js`). La vista de pasos y sus tablas sigue disponible y escribe los mismos datos.

El inicio de un diagnóstico es el panel «Tu diagnóstico» (`src/app/panel.js`). El tema es claro por defecto; la persona puede elegir oscuro y se recuerda en el navegador (`src/app/tema.js`, clave `dep.tema`).

El informe (`src/app/steps/informe.js`) tiene tres niveles: un resumen de una pantalla (resultado, qué hacer primero y lo más importante), el detalle de cada etapa plegado y el informe técnico completo para descargar, imprimir o copiar.
