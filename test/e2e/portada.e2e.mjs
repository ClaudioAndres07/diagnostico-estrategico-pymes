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
  await ctx.addInitScript(() => { try { localStorage.setItem('dep.aviso.v1', 'prueba'); } catch {} });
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
    await paso(`${nombre}: el puntero destapa la escena ordenada en cuadros`, async () => {
      assert.equal(await tiene('#heroe', 'en-orden'), false);
      const recorte = () => page.$eval('.heroe-capa', (e) => e.style.clipPath.length);
      const antes = await recorte();
      await page.mouse.move(20, vista.height * 0.8);
      await page.mouse.move(vista.width * 0.4, vista.height * 0.85, { steps: 4 });
      await page.waitForTimeout(400);
      assert.ok((await recorte()) > antes + 40, 'no se destapó nada');
      assert.equal(await tiene('#heroe', 'en-orden'), false);
      // con la copia encima, el botón real sigue recibiendo el clic
      const bajoElBoton = await page.$eval('.heroe [data-act="guiaIniciar"]', (b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; });
      assert.equal(bajoElBoton, true);
      // la copia calza con la portada real
      const caja = (sel) => page.$eval(sel, (b) => { const r = b.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); });
      for (const parte of ['h1', '.acciones', '.nota', '.escena']) assert.equal(await caja(`.heroe-capa ${parte}`), await caja(`.heroe > ${parte}`), parte);
    });

    await paso(`${nombre}: con más de la mitad destapada se completa sola`, async () => {
      for (let y = 60; y < vista.height; y += 120) {
        await page.mouse.move(10, y);
        await page.mouse.move(vista.width - 10, y, { steps: 3 });
      }
      await page.waitForSelector('#heroe.en-orden', { timeout: 4000 });
      assert.equal(await page.locator('.heroe-capa').count(), 0);
    });

    await paso(`${nombre}: al bajar cambian las preguntas`, async () => {
      const fin = await page.$eval('#por-que', (e) => e.getBoundingClientRect().bottom + scrollY - innerHeight);
      await bajar(fin - 5);
      assert.equal(await tiene('.porque-item[data-i="2"]', 'act'), true);
      assert.equal(await page.textContent('#dock-t'), 'Por qué');
    });
  }

  if (motion !== 'reduce') {
    await paso(`${nombre}: sin mover nada también se ordena`, async () => {
      await page.reload();
      await page.waitForSelector('#heroe.en-orden', { timeout: 12000 });
    });
    await paso(`${nombre}: al bajar sin haber movido el puntero, se ordena`, async () => {
      await page.reload();
      await bajar(200);
      await page.waitForSelector('#heroe.en-orden', { timeout: 3000 });
      await bajar(0);
    });
  }

  await paso(`${nombre}: sin scroll horizontal`, async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  });

  await paso(`${nombre}: la demo abre el ejemplo y no lo duplica`, async () => {
    await page.click('.heroe [data-act="ejemplo"]');
    await page.waitForSelector('.panel-negocio');
    assert.match(await page.textContent('.panel-negocio'), /Dulce Azapa/);
    assert.equal(await page.locator('.p-guiado').count(), 0);
    await page.click('.panel .marca');
    await page.click('.heroe [data-act="ejemplo"]');
    await page.click('.panel .marca');
    assert.equal(await page.locator('.proy').count(), 1);
  });
  await ctx.close();
}
await paso('sin errores de consola', async () => assert.deepEqual(errores, []));
await navegador.close();
srv.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
