// Prueba de extremo a extremo de la IA opcional, con las 3 APIs simuladas (no usa claves reales).
// Uso: npm run build && node test/e2e/ia.e2e.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Playwright puede estar instalado en el proyecto o de forma global.
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'));
}

const WEB = readFileSync(new URL('../../dist/web/index.html', import.meta.url));
const ART = readFileSync(new URL('../../dist/index.html', import.meta.url));
const srv = http.createServer((q, r) => {
  r.setHeader('content-type', 'text/html; charset=utf-8');
  r.end(q.url.startsWith('/artefacto') ? ART : WEB);
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}`;

const CLAVE = 'AIzaFAKEKEY-0123456789abcdef';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const json = (status, body) => ({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const RESP_OK = { candidates: [{ content: { parts: [{ text: JSON.stringify({ observaciones: [
  { titulo: 'La estrategia no se puede medir', detalle: 'Falta un número y una fecha.', paso: 'mpec', severidad: 'alta' },
  { titulo: 'Revisa el peso de la amenaza principal', detalle: 'Podría estar sobrevalorada.', paso: 'mefe', severidad: 'media' },
  { titulo: '<img src=x onerror=window.__xss=1>', detalle: '<script>window.__xss=1</script>', paso: 'nada', severidad: 'baja' },
] }) }] }, finishReason: 'STOP' }] };

const RESP_SUG = { candidates: [{ content: { parts: [{ text: JSON.stringify({ estrategias: [
  { texto: 'Armar cajas de regalo con café y pastelería para turistas que cruzan la frontera', porque: 'Usa la calidad para llegar a los turistas.' },
  { texto: 'Vender por encargo a agencias de turismo con entrega en el hotel', porque: 'Aprovecha el flujo de visitantes.' },
  { texto: '<b>Abrir un puesto en el paso fronterizo</b>', porque: 'Más ambicioso.' },
] }) }] }, finishReason: 'STOP' }] };

const navegador = await chromium.launch();
const errores = [];
let fallos = 0;
async function paso(nombre, fn) {
  try { await fn(); console.log('ok  ', nombre); } catch (e) { fallos++; console.log('FALLA', nombre, '\n     ', String(e.message).split('\n')[0]); }
}

async function nuevaPagina(url, ctx) {
  await ctx.addInitScript(() => { try { localStorage.setItem('dep.aviso.v1', 'prueba'); } catch {} });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource|example\.com/.test(m.text())) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(url);
  return page;
}
async function irAInforme(page) {
  await page.evaluate(() => document.querySelector('[data-act="ejemplo"]')?.click());
  await page.waitForSelector('.pagina-titulo');
  await page.evaluate(() => { location.hash = '#informe'; });
  await page.waitForSelector('#ia-card');
}

const ctx = await navegador.newContext({ acceptDownloads: true });
const peticiones = [];
await ctx.route(/generativelanguage\.googleapis\.com/, async (route) => {
  const req = route.request();
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
  peticiones.push({ url: req.url(), headers: req.headers(), body: req.postData() || '' });
  if (req.method() === 'GET') return route.fulfill(json(200, { models: [{ name: 'models/gemini-test-flash', displayName: 'Gemini Test Flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embedding-x', supportedGenerationMethods: ['embedContent'] }] }));
  const modo = globalThis.__modo || 'ok';
  if (modo === 'ok' && (req.postData() || '').includes('Entrega 3 estrategias distintas')) return route.fulfill(json(200, RESP_SUG));
  if (modo === 'ok') return route.fulfill(json(200, RESP_OK));
  if (modo === '401') return route.fulfill(json(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }));
  if (modo === '429') return route.fulfill(json(429, { error: { message: 'Rate limit per minute reached' } }));
  if (modo === 'red') return route.abort('failed');
  if (modo === 'basura') return route.fulfill(json(200, { candidates: [{ content: { parts: [{ text: 'no soy json' }] } }] }));
  if (modo === 'lento') { await new Promise((r) => setTimeout(r, 4000)); return route.fulfill(json(200, RESP_OK)); }
});

const page = await nuevaPagina(base + '/', ctx);
await irAInforme(page);

await paso('la tarjeta ofrece los 3 proveedores y el botón parte desactivado', async () => {
  assert.equal(await page.locator('.ia-prov').count(), 3);
  assert.equal(await page.locator('#btn-ia').isDisabled(), true);
});

await paso('comprobar sin clave da un mensaje con acción', async () => {
  await page.click('[data-act="iaComprobar"]');
  await page.waitForSelector('#ia-estado .aviso');
  assert.match(await page.textContent('#ia-estado'), /Falta la clave/);
});

await paso('Gemini: comprobar conexión lista modelos y activa el botón', async () => {
  await page.fill('#ia-clave', CLAVE);
  await page.click('[data-act="iaComprobar"]');
  await page.waitForSelector('#ia-estado .aviso.ok');
  assert.deepEqual(await page.locator('#ia-modelo option').allTextContents(), ['Gemini Test Flash']);
  assert.equal(await page.locator('#btn-ia').isDisabled(), false);
});

await paso('la clave viaja en cabecera, nunca en la URL ni en el cuerpo', async () => {
  const lista = peticiones.at(-1);
  assert.equal(lista.headers['x-goog-api-key'], CLAVE);
  assert.ok(!lista.url.includes(CLAVE));
});

await paso('pedir revisión: muestra observaciones validadas y sin ejecutar HTML', async () => {
  await page.click('#btn-ia');
  await page.waitForSelector('.ia-obs');
  const post = peticiones.at(-1);
  assert.equal(post.headers['x-goog-api-key'], CLAVE);
  assert.ok(!post.url.includes(CLAVE) && !post.body.includes(CLAVE));
  assert.ok(!post.body.includes('Dulce Azapa') && !post.body.includes('Caso ficticio'), 'no debe enviar nombres');
  assert.equal(await page.locator('.ia-obs').count(), 3);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.ok((await page.textContent('.ia-lista')).includes('<img src=x'), 'el HTML llega como texto');
  assert.equal(await page.locator('.ia-obs [data-go]').count(), 2, 'paso inventado no genera enlace');
});

await paso('«Ir a» lleva al paso señalado', async () => {
  await page.click('.ia-obs [data-go="mpec"]');
  await page.waitForSelector('.pagina-titulo');
  assert.match(await page.textContent('.pagina-titulo'), /MPEC/i);
  await page.evaluate(() => { location.hash = '#informe'; });
  await page.waitForSelector('#ia-card');
});

for (const [modo, esperado] of [['401', /no aceptó la clave/], ['429', /límite de uso/], ['red', /no respondió \(sin conexión\)/], ['basura', /formato que no se pudo usar/]]) {
  await paso(`error ${modo}: mensaje claro y el informe sigue igual`, async () => {
    globalThis.__modo = modo;
    await page.click('#btn-ia');
    await page.waitForSelector('#ia-res .aviso');
    const t = await page.textContent('#ia-res');
    assert.match(t, esperado);
    assert.match(t, /Su informe sigue igual/);
    assert.ok(await page.locator('#informe-doc').count());
  });
}

await paso('cancelar una consulta en curso', async () => {
  globalThis.__modo = 'lento';
  await page.click('#btn-ia');
  await page.waitForSelector('[data-act="iaCancelar"]');
  await page.click('[data-act="iaCancelar"]');
  assert.equal(await page.locator('[data-act="iaCancelar"]').count(), 0);
  assert.equal(await page.locator('#ia-res .aviso').count(), 0);
  assert.equal(await page.locator('#btn-ia').isDisabled(), false);
  globalThis.__modo = 'ok';
});

await paso('la clave no está en el almacenamiento ni en respaldo ni en informe exportado', async () => {
  const ls = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  assert.ok(!ls.includes(CLAVE), 'localStorage');
  const archivo = async (act) => {
    const [d] = await Promise.all([page.waitForEvent('download'), page.click(`[data-act="${act}"] >> nth=0`)]);
    return readFileSync(await d.path(), 'utf8');
  };
  assert.ok(!(await archivo('descargarRespaldo')).includes(CLAVE), 'respaldo');
  const informe = await archivo('descargarInforme');
  assert.ok(informe.includes('<html'));
  assert.ok(!informe.includes(CLAVE), 'informe');
});

await paso('sin «recordar», al recargar la clave se perdió', async () => {
  await page.reload();
  await page.evaluate(() => { location.hash = '#informe'; });
  await page.waitForSelector('#ia-card');
  assert.equal(await page.inputValue('#ia-clave'), '');
});

await paso('con «recordar»: se guarda aparte, vuelve al recargar y «olvidar» la borra', async () => {
  await page.fill('#ia-clave', CLAVE);
  await page.check('[data-act="iaRecordar"]');
  const guardado = await page.evaluate(() => ({ ia: localStorage.getItem('dep.ia.v1'), dep: localStorage.getItem('dep.v1') }));
  assert.ok(guardado.ia.includes(CLAVE));
  assert.ok(!guardado.dep.includes(CLAVE));
  await page.reload();
  await page.evaluate(() => { location.hash = '#informe'; });
  await page.waitForSelector('#ia-card');
  assert.equal(await page.inputValue('#ia-clave'), CLAVE);
  await page.click('[data-act="iaOlvidar"]');
  assert.equal(await page.evaluate(() => localStorage.getItem('dep.ia.v1')), null);
});

await paso('«ver qué se envía» muestra el texto exacto, sin nombres', async () => {
  await page.click('#ia-envio summary');
  await page.waitForFunction(() => document.getElementById('ia-envio-txt').textContent.length > 100);
  const t = await page.textContent('#ia-envio-txt');
  assert.ok(!t.includes('Dulce Azapa'));
});

await paso('la política de contenido bloquea scripts externos y conexiones a otros sitios', async () => {
  const r = await page.evaluate(async () => {
    const out = {};
    try { await fetch('https://example.com/'); out.fetch = 'pasó'; } catch { out.fetch = 'bloqueado'; }
    const s = document.createElement('script'); s.src = 'https://example.com/x.js';
    out.script = await new Promise((res) => { s.onload = () => res('pasó'); s.onerror = () => res('bloqueado'); document.head.append(s); });
    return out;
  });
  assert.deepEqual(r, { fetch: 'bloqueado', script: 'bloqueado' });
});

// Sugerencias de estrategia en el DAFO cruzado
await paso('DAFO: «Sugerir con IA» sin conexión avisa y abre la sección para conectar', async () => {
  await page.evaluate(() => { location.hash = '#dafo'; });
  await page.waitForSelector('[data-act="iaSugerir"]');
  await page.click('[data-act="iaSugerir"]');
  await page.waitForSelector('.ia-sug-caja .aviso');
  assert.match(await page.textContent('.ia-sug-caja .aviso'), /conecta una IA/i);
  assert.equal(await page.evaluate(() => document.getElementById('ia-conectar').open), true);
});

await paso('DAFO: conectar, pedir ideas y ver 3 opciones sin HTML ejecutado', async () => {
  await page.fill('#ia-clave', CLAVE);
  await page.click('[data-act="iaComprobar"]');
  await page.waitForSelector('#ia-conectar .aviso.ok');
  await page.click('[data-act="iaSugerir"]');
  await page.waitForSelector('.ia-sug');
  assert.equal(await page.locator('.ia-sug').count(), 3);
  assert.ok((await page.textContent('.ia-sug-lista')).includes('<b>Abrir un puesto'));
  const post = peticiones.at(-1);
  assert.ok(post.body.includes('Restaurante') && !post.body.includes('Dulce Azapa') && !post.body.includes(CLAVE));
  assert.ok(!post.url.includes(CLAVE));
});

await paso('DAFO: «Usar esta» escribe el texto en la estrategia y la sección sigue abierta', async () => {
  await page.click('.ia-sug [data-act="iaUsarSug"] >> nth=1');
  await page.waitForFunction(() => [...document.querySelectorAll('textarea')].some((t) => t.value.startsWith('Vender por encargo a agencias')));
  assert.equal(await page.locator('.ia-sug').count(), 0, 'las sugerencias deben desaparecer');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.getElementById('ia-conectar').open), true, 'la sección debe seguir abierta');
});

await paso('DAFO: un error de la IA muestra el motivo y no toca el diagnóstico', async () => {
  globalThis.__modo = '429';
  const antes = await page.evaluate(() => [...document.querySelectorAll('textarea')].map((t) => t.value).join('|'));
  await page.click('[data-act="iaSugerir"]');
  await page.waitForSelector('.ia-sug-caja .aviso');
  assert.match(await page.textContent('.ia-sug-caja .aviso'), /límite de uso/);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('textarea')].map((t) => t.value).join('|')), antes);
  globalThis.__modo = 'ok';
});

await paso('DAFO: se puede cancelar una consulta en curso', async () => {
  globalThis.__modo = 'lento';
  await page.click('[data-act="iaSugerir"]');
  await page.waitForSelector('[data-act="iaSugCancelar"]');
  await page.click('[data-act="iaSugCancelar"]');
  assert.equal(await page.locator('.ia-sug-caja:not(:empty)').count(), 0);
  globalThis.__modo = 'ok';
});

// Variante artefacto: dentro de Claude no hay clave; se usa la IA de la plataforma.
const ctxArt = await navegador.newContext();
await ctxArt.addInitScript(() => {
  window.claude = { use: async (n) => (n === 'sample' ? async () => ({ text: '{"observaciones":[{"titulo":"Desde Claude","detalle":"ok","paso":"mefi","severidad":"media"}]}' }) : null) };
});
const art = await nuevaPagina(base + '/artefacto', ctxArt);
await paso('artefacto: sin campo de clave, usa la IA de Claude', async () => {
  await irAInforme(art);
  await art.waitForSelector('#btn-ia:not([disabled])');
  assert.equal(await art.locator('#ia-clave').count(), 0);
  await art.click('#btn-ia');
  await art.waitForSelector('.ia-obs');
  assert.match(await art.textContent('.ia-obs'), /Desde Claude/);
});

await paso('artefacto: en el DAFO se sugiere sin conectar nada', async () => {
  await art.evaluate(() => { location.hash = '#dafo'; });
  await art.waitForSelector('[data-act="iaSugerir"]');
  assert.equal(await art.locator('#ia-conectar').count(), 0);
});

await paso('sin errores de consola ni de política de contenido', async () => {
  assert.deepEqual(errores, [], JSON.stringify(errores));
});

await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
