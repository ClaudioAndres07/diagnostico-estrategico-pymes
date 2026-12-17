# Diagnóstico estratégico para pymes

Herramienta web guiada que lleva a un emprendedor, paso a paso, desde la ficha de su negocio hasta un plan de acción, usando el modelo de Fred David enseñado en Estrategia Empresarial (UTA). Pensada para pymes de la Región de Arica y Parinacota. Es parte del producto de tesis.

## Qué hace (versión 0.1)

Flujo de 14 pasos en 5 fases, con la terminología del ramo:

1. **Tu negocio:** ficha y campo de actividad (Abell).
2. **Auditoría externa:** entorno general (PESTEL y perfil estratégico del entorno), cinco fuerzas de Porter con atractividad de la industria, perfil competitivo (MPC) y MEFE.
3. **Auditoría interna:** perfil de áreas, cadena de valor, VRIO y MEFI.
4. **Estrategias:** DAFO cruzado, CAME y MPEC.
5. **Resultado:** plan de acción liviano e informe (descargable en HTML).

Fuera de alcance por ahora: BCG, IE, PEYEA y Gran Estrategia (no están en el material de clases N°1 a N°3).

## Principios

- **Motor determinista.** Todos los cálculos (pesos, ponderados, totales, rankings, derivación de factores) viven en `src/engine/` como funciones puras, sin IA y sin dependencias del navegador. Tienen pruebas con los ejemplos del material del ramo.
- **IA opcional.** Solo existe un botón de «segunda opinión» en el informe, que aparece únicamente si la plataforma ofrece la capacidad `sample`. Nada del cálculo depende de eso.
- **El usuario ingresa importancias (1 a 10), no pesos.** El motor las convierte en pesos que suman exactamente 1,00 (método del mayor resto), de modo que las tablas cuadran como a mano.

## Estructura

```
src/engine/   motor de cálculo y derivaciones (puro, con pruebas)
src/app/      interfaz (HTML por plantillas, sin framework) y pasos
src/data/     caso de demostración ficticio (Dulce Azapa)
src/styles/   tokens de diseño (tema claro y oscuro), app y reporte
scripts/      build.mjs: empaqueta todo en dist/index.html
test/         pruebas del motor (node:test)
```

## Uso

```bash
npm install
npm test          # pruebas del motor
npm run build     # genera dist/index.html (un solo archivo)
```

`dist/index.html` se publica tal cual como artefacto de Claude. Los datos se guardan en `localStorage` del navegador; el paso «Informe» permite descargar un respaldo JSON y «Inicio» permite cargarlo.

## Decisiones de método

Ver `docs/decisiones.md`.
