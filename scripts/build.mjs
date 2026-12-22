// Empaqueta la app en un único archivo HTML. Dos variantes:
//   dist/index.html      -> para el artefacto de Claude (sin política de contenido propia; allí la red está cerrada).
//   dist/web/index.html  -> para la página pública: con política de seguridad estricta, y conexión solo a las 3 APIs de IA.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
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

const css = ['tokens', 'report', 'app', 'tema'].map((n) => readFileSync(r(`src/styles/${n}.css`), 'utf8')).join('\n');
const meta = 'Herramienta guiada para hacer el diagnóstico estratégico de una pyme: describe el negocio, analiza el entorno y la competencia, evalúa fortalezas y debilidades, cruza el DAFO, compara estrategias y arma un plan de acción con informe. Se usa paso a paso con formularios, tablas y gráficos simples, en un estilo sobrio.';
const descripcion = 'Diagnóstico estratégico para pymes: guía paso a paso con el modelo de Fred David (MEFE, MEFI, DAFO, MPEC), informe y plan de acción. Funciona sin IA y sin cuentas.';

const fuentes = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Schibsted+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">`;

function pagina({ cabeza }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Diagnóstico estratégico para pymes</title>
${cabeza}
${fuentes}
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<noscript>Esta herramienta necesita JavaScript para funcionar.</noscript>
<script>${js}</script>
</body>
</html>
`;
}

// Variante artefacto
const artefacto = pagina({ cabeza: `<meta name="claude:search" content="${meta}">` });
mkdirSync(r('dist'), { recursive: true });
writeFileSync(r('dist/index.html'), artefacto);
console.log(`dist/index.html: ${(artefacto.length / 1024).toFixed(0)} KB`);

// Variante web pública. La política depende del hash del script, por eso se calcula aquí.
const hash = createHash('sha256').update(js).digest('base64');
const csp = [
  "default-src 'none'",
  `script-src 'sha256-${hash}'`,
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  'img-src data:',
  'connect-src https://api.anthropic.com https://api.openai.com https://generativelanguage.googleapis.com',
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const web = pagina({
  cabeza: `<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="description" content="${descripcion}">`,
});
mkdirSync(r('dist/web'), { recursive: true });
writeFileSync(r('dist/web/index.html'), web);
console.log(`dist/web/index.html: ${(web.length / 1024).toFixed(0)} KB (CSP con hash ${hash.slice(0, 8)}…)`);
