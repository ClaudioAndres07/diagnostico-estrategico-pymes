// Prueba de navegador del inicio por etapas y de «Lo de afuera». Uso: npm run build && node test/e2e/etapas.e2e.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'));
}

const WEB = readFileSync(new URL('../../dist/web/index.html', import.meta.url));
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(WEB); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const navegador = await chromium.launch();
let fallos = 0;
const errores = [];
async function paso(nombre, fn) {
  try { await fn(); console.log('ok  ', nombre); } catch (e) { fallos++; console.log('FALLA', nombre, '\n     ', String(e.message).split('\n').slice(0, 3).join(' | ')); }
}

for (const [nombre, vista] of [['celular', { width: 375, height: 740 }], ['escritorio', { width: 1280, height: 860 }]]) {
  const ctx = await navegador.newContext({ viewport: vista, hasTouch: nombre === 'celular', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(base);
  const pantalla = () => page.getAttribute('.etapa-card', 'data-pantalla');
  const esperar = (id) => page.waitForSelector(`.etapa-card[data-pantalla="${id}"]`, { timeout: 4000 });
  const sig = () => page.click('[data-act="etapaSiguiente"]');
  const sinDesborde = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no debe haber scroll horizontal');
  const propio = async (t) => { await page.fill('#etapa-propio', t); await page.press('#etapa-propio', 'Enter'); };

  await paso(`${nombre}: un diagnóstico nuevo muestra las cinco etapas`, async () => {
    await page.click('[data-act="nuevo"]');
    await page.fill('input[data-b="ficha.negocio"]', 'Almacén Prueba');
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.waitForSelector('.etapa');
    assert.equal(await page.locator('.etapa').count(), 5);
    await sinDesborde();
  });

  await paso(`${nombre}: claro por defecto aunque el equipo esté en oscuro, y se puede elegir`, async () => {
    const fondo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    assert.equal(await fondo(), 'rgb(250, 251, 250)');
    await page.click('[data-act="tema"][data-v="oscuro"]');
    assert.equal(await fondo(), 'rgb(16, 27, 41)');
    await page.reload();
    await page.waitForSelector('.etapa');
    assert.equal(await page.getAttribute('[data-act="tema"][data-v="oscuro"]', 'aria-pressed'), 'true');
    await page.click('[data-act="tema"][data-v="claro"]');
    assert.equal(await fondo(), 'rgb(250, 251, 250)');
    await sinDesborde();
  });

  await paso(`${nombre}: entorno con tarjetas y respuestas en palabras`, async () => {
    await page.click('.etapa[data-etapa="afuera"]');
    await esperar('intro');
    await sig();
    await esperar('pes:P');
    await page.click('.guia-chip >> nth=0');
    await page.click('.escala button:has-text("Muy bien")');
    assert.equal(await page.getAttribute('.escala button:has-text("Muy bien")', 'aria-pressed'), 'true');
    await propio('Cambio propio');
    assert.equal(await page.locator('.ficha-f').count(), 2);
    await sinDesborde();
    for (let i = 0; i < 6; i++) await sig();
    await esperar('por:rivalidad');
    await page.click('.escala button:has-text("Mucho")');
    await page.click('.escala button:has-text("Muy importante")');
  });

  await paso(`${nombre}: competidores y comparación sin tablas`, async () => {
    for (let i = 0; i < 5; i++) await sig();
    await esperar('comp');
    await propio('Local Uno');
    await sig();
    await esperar('claves');
    await page.click('.guia-chip:has-text("Precio")');
    await sig();
    await page.waitForSelector('.etapa-card[data-pantalla^="cla:"]');
    for (const fila of await page.locator('.ficha-f').all()) await fila.locator('button:has-text("Bueno")').first().click();
    assert.equal(await page.locator('table').count(), 0);
    await sinDesborde();
    await sig();
  });

  await paso(`${nombre}: elegir lo que pesa, calificar y ver el repaso`, async () => {
    await esperar('elegir');
    await propio('No se usa con Enter');
    await page.fill('#etapa-propio', 'Más turistas');
    await page.click('[data-act="etapaPropioMefe"][data-tipo="O"]');
    await sig();
    await page.waitForSelector('.etapa-card[data-pantalla^="fac:"]');
    await page.click('.escala button:has-text("Muy importante")');
    const antes = await pantalla();
    await page.click('.guia-op:has-text("Sobre el promedio")');
    await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    while ((await pantalla()) !== 'repaso') await sig();
    assert.equal(await page.locator('.medidor').count(), 1);
    await sinDesborde();
  });

  await paso(`${nombre}: sigue donde quedó y los datos se ven en la vista de tablas`, async () => {
    await page.click('[data-act="etapaSalir"] >> nth=-1');
    await page.waitForSelector('.etapa');
    await page.reload();
    await page.waitForSelector('.etapa');
    await page.click('.etapa[data-etapa="afuera"]');
    await esperar('repaso');
    await page.evaluate(() => { location.hash = '#mefe'; });
    await page.waitForSelector('.tabla');
  });
  await ctx.close();
}
await paso('sin errores de consola', async () => assert.deepEqual(errores, []));
await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
