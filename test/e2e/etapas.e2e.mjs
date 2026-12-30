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
  await ctx.addInitScript(() => { try { localStorage.setItem('dep.aviso.v1', 'prueba'); } catch {} });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(base);
  const pantalla = () => page.getAttribute('.etapa-card', 'data-pantalla');
  const esperar = (id) => page.waitForSelector(`.etapa-card[data-pantalla="${id}"]`, { timeout: 4000 });
  const sig = () => page.click('[data-act="etapaSiguiente"]');
  const sinDesborde = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no debe haber scroll horizontal');
  const propio = async (t) => { await page.fill('#etapa-propio', t); await page.press('#etapa-propio', 'Enter'); };

  await paso(`${nombre}: un diagnóstico nuevo muestra las cuatro etapas`, async () => {
    await page.click('[data-act="nuevo"]');
    await page.fill('input[data-b="ficha.negocio"]', 'Almacén Prueba');
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.waitForSelector('.etapa');
    assert.equal(await page.locator('.etapa').count(), 4);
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
    await page.click('[data-act="etapaPropioFactor"][data-tipo="O"]');
    await sig();
    await page.waitForSelector('.etapa-card[data-pantalla^="fac:"]');
    await page.click('.escala button:has-text("Muy importante")');
    const antes = await pantalla();
    await page.click('.guia-op:has-text("Sobre el promedio")');
    await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    while ((await pantalla()) !== 'repaso') await sig();
    assert.equal(await page.locator('.anillo').count(), 1);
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
  await paso(`${nombre}: las demás etapas, desde cero hasta el informe`, async () => {
    await page.evaluate(() => { location.hash = '#inicio'; });
    await page.click('[data-act="nuevo"]');
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.waitForSelector('.etapa');
    const abrir = async (id) => {
      await page.evaluate(() => { location.hash = '#panel'; });
      await page.click(`.etapa[data-etapa="${id}"]`);
      await esperar('intro');
    };
    const clic = async (sel) => page.click(sel);
    const siExiste = async (sel) => { if (await page.locator(sel).count()) await page.click(sel); };

    // Sin factores, las etapas que dependen de otras lo explican.
    await abrir('opciones');
    assert.equal(await page.locator('.faltan [data-etapa="adentro"]').count(), 1);

    await abrir('negocio');
    await sig(); await esperar('nombre');
    await page.fill('input[data-b="ficha.negocio"]', 'Café Prueba');
    assert.match(await page.textContent('#etapa-sig'), /Continuar/);
    await page.press('input[data-b="ficha.negocio"]', 'Enter');
    await esperar('rubro');
    await clic('.guia-op >> nth=1');
    await esperar('comuna');
    await clic('.guia-op:has-text("Arica")');
    await esperar('que');
    for (const k of ['que', 'quien', 'como']) {
      await page.fill(`textarea[data-b="ficha.abell.${k}"]`, `Respuesta ${k}`);
      await sig();
    }
    await esperar('comp');
    await propio('Local Uno');
    await sig(); await sig(); await sig();
    await esperar('repaso');
    await sinDesborde();

    await abrir('adentro');
    await sig(); await esperar('area:operaciones');
    for (let a = 0; a < 5; a++) {
      const n = await page.locator('.ficha-f').count();
      for (let i = 0; i < n; i++) await page.locator('.ficha-f').nth(i).locator('.escala button').nth(a % 2 ? 0 : 4).click();
      await sinDesborde();
      await sig();
    }
    await esperar('act:log_entrada');
    for (let i = 0; i < 9; i++) { await clic(`.escala button:has-text("${i % 2 ? 'Peor' : 'Mejor'}")`); await sig(); }
    await esperar('eslabones'); await sig();
    await esperar('recursos');
    for (const r of ['Clientes fieles', 'Buena atención', 'Equipos y herramientas']) await clic(`.guia-chip:has-text("${r}")`);
    await sig();
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('.etapa-card[data-pantalla^="rec:"]');
      const antes = await pantalla();
      await page.locator('.guia-pregunta').nth(0).locator('.escala button:has-text("Sí")').click();
      await page.locator('.guia-pregunta').nth(1).locator('.escala button:has-text("No")').click();
      assert.equal(await page.locator('.guia-pregunta').count(), 2, 'con un No no se sigue preguntando');
      await sig();
      await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    }
    await esperar('elegir');
    const F = '.guia-chip[data-tipo="F"][aria-pressed="false"]';
    const D = '.guia-chip[data-tipo="D"][aria-pressed="false"]';
    for (let i = 0; i < 3; i++) { await siExiste(`${F} >> nth=0`); await siExiste(`${D} >> nth=0`); }
    await sig();
    while ((await pantalla()).startsWith('fac:')) {
      const antes = await pantalla();
      await clic('.escala button:has-text("Importante") >> nth=0');
      await clic('.guia-op >> nth=0');
      await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    }
    await esperar('repaso');
    assert.equal(await page.locator('.anillo').count(), 1);
    await sinDesborde();

    // Algo de afuera para poder cruzar.
    await abrir('afuera');
    await sig();
    while ((await pantalla()) !== 'elegir') await sig();
    for (const [t, tipo] of [['Más turistas', 'O'], ['Sube el arriendo', 'A']]) {
      await page.fill('#etapa-propio', t);
      await clic(`[data-act="etapaPropioFactor"][data-tipo="${tipo}"]`);
    }
    await sig();
    while ((await pantalla()).startsWith('fac:')) {
      const antes = await pantalla();
      await clic('.escala button:has-text("Muy importante")');
      await clic('.guia-op >> nth=1');
      await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    }

    await abrir('opciones');
    await sig();
    await esperar('vision');
    await page.fill('textarea[data-b="ficha.vision"]', 'Ser el almacén preferido del barrio');
    await sinDesborde();
    await sig();
    for (let i = 0; i < 4; i++) {
      await page.waitForSelector('.etapa-card[data-pantalla^="cruce:"]');
      await clic('[data-act="addCruzado"]');
      if (i === 0) {
        await clic('[data-act="iaSugerir"]');
        assert.match(await page.textContent('.ia-sug-caja'), /Primero conecta/);
      }
      if (i < 2) {
        await clic('[data-act="etapaComparar"]');
        assert.equal(await page.getAttribute('[data-act="etapaComparar"]', 'aria-pressed'), 'true');
      }
      await sinDesborde();
      await sig();
    }
    await esperar('lista');
    assert.equal(await page.locator('.ficha-f').count(), 2);
    await sinDesborde();
    await sig();
    while ((await pantalla()).startsWith('came:')) {
      const cajas = page.locator('.etapa-card > .ficha-f textarea');
      for (let i = 0; i < await cajas.count(); i++) await cajas.nth(i).fill('Hacer algo concreto ' + i);
      await sig();
    }
    await esperar('cerca');
    await clic('.escala button:has-text("Mucho") >> nth=0');
    await sinDesborde();
    await sig();
    await page.waitForSelector('.etapa-card[data-pantalla^="pref:"]');
    await sinDesborde();
    let primera = true;
    while ((await pantalla()).startsWith('pref:')) {
      const antes = await pantalla();
      await clic(primera ? '[data-act="etapaPref"] >> nth=0' : '[data-act="etapaNinguna"]');
      primera = false;
      await page.waitForFunction((a) => document.querySelector('.etapa-card').dataset.pantalla !== a, antes);
    }
    await esperar('repaso');
    assert.equal(await page.locator('.propuesta h2').count(), 1);
    assert.match(await page.textContent('.propuesta'), /Estrategia que se propone priorizar/);
    assert.match(await page.textContent('.propuesta'), /No asegura el resultado/);
    await sinDesborde();

    // La versión con más control sigue disponible y conserva lo respondido.
    await clic('[data-act="etapaModo"][data-v="numeros"]');
    await esperar('influye');
    await sinDesborde();
    await sig();
    await page.waitForSelector('.etapa-card[data-pantalla^="mpec:"]');
    assert.equal(await page.locator('.escala button[aria-pressed="true"]').count(), 2);
    await sinDesborde();
    while ((await pantalla()).startsWith('mpec:')) await sig();
    await esperar('repaso');
    await clic('[data-act="etapaModo"][data-v="preguntas"]');
    await page.waitForSelector('.etapa-card[data-pantalla^="pref:"]');
    while ((await pantalla()).startsWith('pref:')) await sig();
    await esperar('repaso');

    await clic('.guia-acciones [data-go="informe"]');
    await page.waitForSelector('.inf-resumen');
    assert.match(await page.textContent('.inf-hacer'), /Estrategia que se propone/);
    assert.equal(await page.locator('.inf-marcador .anillo').count(), 2);
    assert.equal(await page.locator('.inf-etapa').count(), 4);
    assert.equal(await page.locator('.r-doc').isVisible(), false, 'el informe técnico parte plegado');
    await sinDesborde();
    for (const s of await page.locator('.inf-etapa > summary').all()) await s.click();
    await sinDesborde();
    await clic('.inf-tecnico > summary');
    await page.waitForSelector('.r-doc');
    await sinDesborde();
    await page.evaluate(() => { window.__impreso = 0; window.print = () => { window.__impreso = document.querySelectorAll('#impresion .r-doc').length; window.dispatchEvent(new Event('afterprint')); }; });
    await clic('[data-act="imprimirInforme"]');
    assert.equal(await page.evaluate(() => window.__impreso), 1);
    assert.equal(await page.locator('#impresion').count(), 0);
    await page.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.__copiado = t; }; });
    await clic('[data-act="copiarInforme"]');
    assert.match(await page.evaluate(() => window.__copiado), /Formulación de estrategias/);
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.waitForSelector('.etapa');
    assert.equal(await page.locator('.etapa.listo[data-etapa="adentro"]').count(), 1);
  });
  await ctx.close();
}
await paso('sin errores de consola', async () => assert.deepEqual(errores, []));
await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
