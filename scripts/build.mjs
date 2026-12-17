// Empaqueta la app en un único archivo HTML (dist/index.html), listo para publicar como artefacto.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = (p) => path.join(raiz, p);

const resultado = await build({
  entryPoints: [r('src/app/main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  minify: true,
  loader: { '.css': 'text' },
  legalComments: 'none',
});
const js = resultado.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const css = ['tokens', 'report', 'app'].map((n) => readFileSync(r(`src/styles/${n}.css`), 'utf8')).join('\n');
const meta = 'Herramienta guiada para hacer el diagnóstico estratégico de una pyme: describe el negocio, analiza el entorno y la competencia, evalúa fortalezas y debilidades, cruza el DAFO, compara estrategias y arma un plan de acción con informe. Se usa paso a paso con formularios, tablas y gráficos simples, en un estilo sobrio.';

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Diagnóstico estratégico para pymes</title>
<meta name="claude:search" content="${meta}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Serif:wght@500;600&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
mkdirSync(r('dist'), { recursive: true });
writeFileSync(r('dist/index.html'), html);
console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB`);
