// Prueba de navegador de la portada (celular y escritorio). Uso: npm run build && node test/e2e/portada.e2e.mjs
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

for (const [nombre, vista, motion] of [['celular', { width: 375, height: 740 }, 'no-preference'], ['escritorio', { width: 1280, height: 860 }, 'no-preference'], ['sin movimiento', { width: 375, height: 740 }, 'reduce']]) {
  const ctx = await navegador.newContext({ viewport: vista, reducedMotion: motion });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(base);
  const tiene = (sel, clase) => page.$eval(sel, (e, c) => e.classList.contains(c), clase);
  const bajar = (y) => page.evaluate((v) => window.scrollTo(0, v), y).then(() => page.waitForTimeout(150));

  await paso(`${nombre}: el botón para comenzar se ve sin bajar`, async () => {
    const caja = await page.locator('.heroe [data-act="guiaIniciar"]').boundingBox();
    assert.ok(caja && caja.y + caja.height <= vista.height, 'botón fuera de la primera pantalla');
    assert.equal(await page.isHidden('#dock'), true);
  });

  if (motion === 'reduce') {
    await paso(`${nombre}: todo se muestra quieto`, async () => {
      assert.equal(await tiene('.pagina-portada', 'animada'), false);
      for (const sel of ['#como', '.porque-item[data-i="2"]']) assert.equal(await page.$eval(sel, (e) => getComputedStyle(e).opacity), '1');
    });
  } else {
    await paso(`${nombre}: al bajar, la escena se ordena y cambian las preguntas`, async () => {
      assert.equal(await tiene('#heroe', 'en-orden'), false);
      await bajar(vista.height * 0.6);
      assert.equal(await tiene('#heroe', 'en-orden'), true);
      const fin = await page.$eval('#por-que', (e) => e.getBoundingClientRect().bottom + scrollY - innerHeight);
      await bajar(fin - 5);
      assert.equal(await tiene('.porque-item[data-i="2"]', 'act'), true);
      assert.equal(await page.textContent('#dock-t'), 'Por qué');
    });
  }

  await paso(`${nombre}: sin scroll horizontal`, async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  });

  await paso(`${nombre}: la demo abre el ejemplo y no lo duplica`, async () => {
    await page.click('.heroe [data-act="ejemplo"]');
    await page.waitForSelector('.pagina-titulo');
    assert.match(await page.textContent('.pagina-titulo'), /Dulce Azapa/);
    assert.equal(await page.locator('.guia-cta').count(), 0);
    await page.click('.top .marca');
    await page.click('.heroe [data-act="ejemplo"]');
    await page.click('.top .marca');
    assert.equal(await page.locator('.proy').count(), 1);
  });
  await ctx.close();
}
await paso('sin errores de consola', async () => assert.deepEqual(errores, []));
await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
