// Prueba de navegador de la versión de prueba: aviso, volver, «No sé», encuesta, datos y respaldos dañados.
// Uso: npm run build && node test/e2e/prueba.e2e.mjs [carpeta-para-capturas]
import http from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'));
}

const CAPTURAS = process.argv[2];
const WEB = readFileSync(new URL('../../dist/web/index.html', import.meta.url));
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(WEB); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const navegador = await chromium.launch();
let fallos = 0;
const errores = [];
async function paso(nombre, fn) {
  try { await fn(); console.log('ok  ', nombre); } catch (e) { fallos++; console.log('FALLA', nombre, '\n     ', String(e.message).split('\n').slice(0, 4).join(' | ')); }
}

for (const [nombre, vista] of [['celular', { width: 375, height: 740 }], ['escritorio', { width: 1280, height: 860 }]]) {
  const ctx = await navegador.newContext({ viewport: vista, hasTouch: nombre === 'celular', reducedMotion: 'reduce', acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await page.goto(base);
  const foto = async (n) => { if (CAPTURAS) await page.screenshot({ path: `${CAPTURAS}/${nombre}-${n}.png`, fullPage: true }); };
  const pantalla = () => page.getAttribute('.etapa-card', 'data-pantalla');
  const esperar = (id) => page.waitForSelector(`.etapa-card[data-pantalla="${id}"]`, { timeout: 4000 });
  const sig = () => page.click('[data-act="etapaSiguiente"]');
  const sinDesborde = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no debe haber scroll horizontal');
  const volver = () => page.click('.guia-top .volver');

  await paso(`${nombre}: el aviso aparece antes del primer diagnóstico propio`, async () => {
    await page.click('[data-act="nuevo"]');
    await page.waitForSelector('[data-act="avisoAceptar"]');
    await foto('aviso');
    await sinDesborde();
    await page.click('[data-act="avisoAceptar"]');
    await page.waitForSelector('input[data-b="ficha.negocio"]');
    await page.fill('input[data-b="ficha.negocio"]', 'Taller Prueba');
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.waitForSelector('.etapa');
    await foto('panel');
  });

  await paso(`${nombre}: volver con la flecha y con el botón atrás del navegador`, async () => {
    await page.click('.etapa[data-etapa="negocio"]');
    await esperar('intro');
    await sig(); await esperar('nombre');
    await sig(); await esperar('rubro');
    await page.click('.guia-op:has-text("Artesanía")');
    await esperar('comuna');
    await volver(); await esperar('rubro');
    await page.goBack(); await esperar('nombre');
    await volver(); await esperar('intro');
    await volver(); await page.waitForSelector('.etapa');
    await page.click('.etapa[data-etapa="negocio"]');
    await sig(); await sig(); await sig(); await sig();
    await esperar('que');
    assert.match(await page.textContent('.ejemplo'), /hecho a mano/);
    await foto('ejemplo');
    await sinDesborde();
  });

  await paso(`${nombre}: «No sé» se marca, se puede deshacer y sale en el informe`, async () => {
    await page.evaluate(() => { location.hash = '#panel'; });
    await page.click('.etapa[data-etapa="afuera"]');
    await esperar('intro');
    await sig(); await esperar('pes:P');
    await page.click('.guia-chip >> nth=0');
    await page.click('.escala button:has-text("Muy bien")');
    await page.click('[data-act="etapaNoSe"]');
    assert.equal(await page.getAttribute('[data-act="etapaNoSe"]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('.escala button[aria-pressed="true"]').count(), 0);
    assert.match(await page.textContent('#etapa-sig'), /Continuar/);
    await foto('nose');
    await sinDesborde();
    await page.click('.escala button:has-text("Bien") >> nth=0');
    assert.equal(await page.getAttribute('[data-act="etapaNoSe"]', 'aria-pressed'), 'false');
    await page.click('[data-act="etapaNoSe"]');
  });

  await paso(`${nombre}: sin CAME y con informe que lista lo pendiente`, async () => {
    await page.evaluate(() => { location.hash = '#inicio'; });
    await page.click('[data-act="ejemplo"]');
    await page.waitForSelector('.etapa');
    await page.click('.etapa[data-etapa="opciones"]');
    await page.waitForSelector('.etapa-card');
    if (await pantalla() !== 'intro') while (await pantalla() !== 'intro') await volver();
    assert.doesNotMatch(await page.textContent('.etapa-card'), /CAME|Acciones/);
    const vistas = [];
    while (await pantalla() !== 'repaso') { await sig(); vistas.push(await pantalla()); }
    assert.ok(!vistas.some((v) => v.startsWith('came:')), 'no debe pasar por la CAME');
    assert.match(await page.textContent('.propuesta'), /Nace de unir|La escribió usted/);
    await foto('propuesta');
    await sinDesborde();
    await page.click('[data-go="informe"]');
    await page.waitForSelector('.informe');
    await foto('informe');
    await sinDesborde();
  });

  await paso(`${nombre}: la encuesta muestra todo y solo ofrece enviar tras aceptar`, async () => {
    await page.click('[data-go="encuesta"]');
    await page.waitForSelector('[data-act="encRevisar"]');
    assert.equal(await page.isDisabled('[data-act="encRevisar"]'), true);
    for (let i = 0; i < 10; i++) await page.click(`[data-act="encSus"][data-i="${i}"][data-v="${i % 2 ? 2 : 4}"]`);
    await page.click('.guia-chip:has-text("Sus estrategias")');
    await page.click('[data-act="encAyuda"][data-v="No"]');
    await page.fill('textarea[data-b="encuesta.cambios"]', '=HIPERVINCULO & más');
    await foto('encuesta');
    await sinDesborde();
    await page.click('[data-act="encRevisar"]');
    assert.equal(await page.locator('a[href^="mailto:"]').count(), 0);
    const texto = await page.textContent('.envio');
    assert.match(texto, /1:4 {2}2:2/);
    assert.match(texto, /Parte que más costó: Sus estrategias/);
    assert.match(texto, /Minutos por etapa/);
    const consentimiento = await page.textContent('.hoja');
    for (const t of ['Universidad de Tarapacá', '30 de septiembre de 2027', 'Si quiere que se borre']) assert.ok(consentimiento.includes(t), t);
    await page.check('[data-act="encAceptar"]');
    const href = await page.getAttribute('a[href^="mailto:"]', 'href');
    assert.ok(href.startsWith('mailto:claudio.mena.chamorro@alumnos.uta.cl?'));
    assert.equal(new URLSearchParams(href.split('?')[1]).get('body'), await page.textContent('.envio'));
    assert.ok(href.length < 2000, `enlace de ${href.length} caracteres`);
    await foto('revisar');
    await sinDesborde();
  });

  await paso(`${nombre}: tus datos permite guardar, cargar y borrar todo`, async () => {
    await page.evaluate(() => { location.hash = '#datos'; });
    await page.waitForSelector('.copias');
    await foto('datos');
    await sinDesborde();
    const [descarga] = await Promise.all([page.waitForEvent('download'), page.click('.copias [data-act="descargarRespaldo"] >> nth=0')]);
    assert.match(descarga.suggestedFilename(), /^respaldo-.*\.json$/);
    const malo = `${process.env.TMPDIR || '/tmp'}/malo-${nombre}.json`;
    writeFileSync(malo, '{"proyecto":{"ficha":{},"pestel":{"items":5},"porter":{"fuerzas":{"rivalidad":{"imp":"\\"><img src=x onerror=1>"}}}}}');
    await page.setInputFiles('#archivo-respaldo', malo);
    await page.waitForSelector('input[data-b="ficha.negocio"]');
    await page.reload();
    await page.waitForSelector('input[data-b="ficha.negocio"]');
    for (const dañado of ['{"proyecto":{"ficha":{},"plan":{"items":[{}]}}}', '{"proyecto":{"ficha":{"competidores":[{"nombre":[]}]}}}']) {
      await page.evaluate(() => { location.hash = '#datos'; });
      writeFileSync(malo, dañado);
      await page.setInputFiles('#archivo-respaldo', malo);
      await page.waitForSelector('input[data-b="ficha.negocio"]');
      await page.reload();
      assert.ok((await page.textContent('#app')).length > 50, 'no queda en blanco');
    }
    await page.evaluate(() => { location.hash = '#plan'; });
    await page.waitForSelector('.etapa');
    await page.evaluate(() => localStorage.setItem('dep.ia.v1', JSON.stringify({ prov: 'anthropic', clave: { anthropic: 'sk-falsa-1', gemini: 'falsa-2' }, modelo: {} })));
    await page.reload();
    await page.goto(base + '#toString');
    assert.ok((await page.textContent('#app')).length > 50, 'no queda en blanco');
    await page.evaluate(() => { location.hash = '#datos'; });
    await page.click('[data-act="borrarTodoPedir"]');
    await page.click('[data-act="borrarTodo"]');
    await page.waitForSelector('.pagina-portada');
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((k) => k === 'dep.aviso.v1' || k === 'dep.ia.v1')), []);
    assert.equal(await page.locator('#mis').count(), 0);
  });
  await ctx.close();
}

if (errores.length) console.log('Errores de consola:', errores);
console.log(fallos || errores.length ? `\n${fallos} fallo(s)` : '\nTodo bien');
await navegador.close();
srv.close();
process.exit(fallos || errores.length ? 1 : 0);
