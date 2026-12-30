// Prueba de navegador del modo guiado (celular y escritorio). Uso: npm run build && node test/e2e/guia.e2e.mjs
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
  const ctx = await navegador.newContext({ viewport: vista, hasTouch: nombre === 'celular' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dep.aviso.v1', 'prueba'); } catch {} });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(base);
  const pantalla = () => page.getAttribute('.guia-card', 'data-pantalla');
  const esperar = (id) => page.waitForSelector(`.guia-card[data-pantalla="${id}"]`, { timeout: 4000 });
  const sinDesborde = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false, 'no debe haber scroll horizontal');

  await paso(`${nombre}: parte en el nombre, con el botón bloqueado hasta escribir`, async () => {
    await page.click('[data-act="guiaIniciar"]');
    await esperar('negocio');
    assert.equal(await page.isDisabled('#guia-sig'), true);
    await page.fill('.guia-card input', 'Panadería Prueba');
    // el botón se activa al volver a dibujar: Enter avanza
    await page.press('.guia-card input', 'Enter');
    await esperar('rubro');
  });

  await paso(`${nombre}: elegir rubro y comuna avanza solo`, async () => {
    await page.click('.guia-op:has-text("Restaurante")');
    await esperar('comuna');
    await page.click('.guia-op:has-text("Arica")');
    await esperar('descripcion');
  });

  await paso(`${nombre}: los textos opcionales se pueden saltar`, async () => {
    assert.match(await page.textContent('#guia-sig'), /Saltar/);
    await page.fill('.guia-card textarea', 'Vendo almuerzos a oficinistas');
    await page.click('#guia-sig');
    await esperar('objetivo');
    await page.click('#guia-sig');
    await esperar('sel:O');
    await sinDesborde();
  });

  await paso(`${nombre}: elegir ideas del rubro, escribir una propia y respetar el máximo`, async () => {
    const primera = page.locator('.guia-chip').first();
    assert.match(await primera.textContent(), /delivery|salen a comer/i);
    await primera.click();
    await page.fill('#guia-propio', 'Oficinas nuevas en el barrio');
    await page.press('#guia-propio', 'Enter');
    assert.match(await page.textContent('.guia-cuenta'), /Seleccionó 2 de 5/);
    for (let i = 0; i < 3; i++) await page.locator('.guia-chip[aria-pressed="false"]:not([disabled])').first().click();
    assert.match(await page.textContent('.guia-cuenta'), /Seleccionó 5 de 5/);
    assert.equal(await page.locator('.guia-chip[aria-pressed="false"]:not([disabled])').count(), 0);
    for (let i = 0; i < 3; i++) await page.locator('.guia-chip[aria-pressed="true"]').last().click();
    assert.match(await page.textContent('.guia-cuenta'), /Seleccionó 2 de 5/);
    await page.click('#guia-sig');
    await esperar('sel:A');
    await page.locator('.guia-chip').first().click();
    await page.click('#guia-sig');
  });

  await paso(`${nombre}: por factor, dos respuestas y avanza solo`, async () => {
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('.guia-factor');
      const antes = await pantalla();
      await page.click('[data-act="guiaImp"][data-v="9"]');
      assert.equal(await pantalla(), antes, 'con una sola respuesta no avanza');
      await page.click('[data-act="guiaCal"][data-v="3"]');
      await page.waitForFunction((a) => document.querySelector('.guia-card').dataset.pantalla !== a, antes, { timeout: 4000 });
    }
    await esperar('sel:F');
  });

  await paso(`${nombre}: recargar la página vuelve a la misma pregunta`, async () => {
    await page.waitForTimeout(600);
    await page.reload();
    await esperar('sel:F');
  });

  await paso(`${nombre}: fortalezas, debilidades y resultado`, async () => {
    await page.locator('.guia-chip').first().click();
    await page.click('#guia-sig');
    await esperar('sel:D');
    await page.locator('.guia-chip').first().click();
    await page.click('#guia-sig');
    await page.waitForSelector('.guia-factor');
    await page.click('[data-act="guiaImp"][data-v="6"]');
    await page.click('[data-act="guiaCal"][data-v="4"]');
    await page.waitForFunction(() => document.querySelector('.guia-card .etq.D'), null, { timeout: 4000 });
    // la debilidad solo ofrece 2 y 1
    assert.deepEqual(await page.locator('[data-act="guiaCal"]').allTextContents(), ['Debilidad menor', 'Debilidad mayor']);
    await page.click('#guia-sig');
    await esperar('resultado');
    await sinDesborde();
    const t = await page.textContent('.guia-card');
    assert.match(t, /1 factor\(es\) quedaron sin responder/);
    assert.match(t, /orientativo/);
    assert.equal(await page.locator('.anillo').count(), 2);
  });

  await paso(`${nombre}: volver atrás y la vista experta muestran las mismas respuestas`, async () => {
    await page.click('[data-act="guiaAtras"]');
    await page.waitForSelector('.guia-factor');
    await page.click('[data-act="guiaExperto"]');
    await page.waitForSelector('.p-guiado');
    await page.evaluate(() => { location.hash = '#mefe'; });
    await page.waitForSelector('.tabla');
    assert.equal(await page.locator('.tabla tbody tr:not(.tot)').count(), 3);
    assert.equal(await page.inputValue('.tabla tbody tr:first-child input[type="number"]'), '9');
  });

  await paso(`${nombre}: desde el panel se retoma el modo guiado`, async () => {
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.click('[data-act="guiaReanudar"]');
    await page.waitForSelector('.guia-card');
  });

  await paso(`${nombre}: los botones de respuesta miden al menos 44 px`, async () => {
    const bajos = await page.evaluate(() => [...document.querySelectorAll('.guia-op, .guia-chip, .guia-acciones .btn')].filter((b) => b.getBoundingClientRect().height < 44).length);
    assert.equal(bajos, 0);
  });
  await ctx.close();
}

await paso('sin errores de consola', async () => assert.deepEqual(errores, [], JSON.stringify(errores)));
await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
