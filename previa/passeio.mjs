// Passeio pelo site, feito com Playwright no Chrome deste computador.
//   node passeio.mjs            abre uma janela e mostra o passeio ao vivo; no fim a janela fica aberta para usar
//   node passeio.mjs --gravar   grava o mesmo passeio em previa.mp4, sem abrir janela
// Nada sai deste computador: usa o site local e não aperta nenhum botão que manda mensagem.
import { chromium } from 'playwright-core';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { emVideo } from './video.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), GRAVAR = process.argv.includes('--gravar'), SITE = 'http://localhost:4173/', SAIDA = path.join(AQUI, 'previa.mp4');
const dorme = ms => new Promise(r => setTimeout(r, ms));
const noAr = () => fetch(SITE, { signal: AbortSignal.timeout(1500) }).then(r => r.ok, () => false);

/* ---------- o site precisa estar no ar neste computador ---------- */
let servidor;
if (!await noAr()) {
  servidor = spawn(process.execPath, ['servir.mjs'], { cwd: path.join(AQUI, '..'), stdio: 'ignore' });
  for (let i = 0; i < 40 && !await noAr(); i++) await dorme(250);
  if (!await noAr()) { servidor.kill(); console.error('O site não abriu neste computador.'); process.exit(1); }
}

/* ---------- navegador: Chrome, ou o Edge se não houver Chrome ---------- */
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'previa-')), extra = (process.env.PREVIA_CHROME || '').split(' ').filter(Boolean);
const abre = channel => chromium.launchPersistentContext(perfil, {
  channel, headless: GRAVAR, bypassCSP: true, locale: 'pt-BR', colorScheme: 'dark', ignoreDefaultArgs: ['--enable-automation'],
  viewport: null, args: [...(GRAVAR ? ['--window-size=1440,810', '--force-device-scale-factor=1.33333334'] : [`--app=${SITE}`, ...(extra.length ? extra : ['--start-maximized'])])], // gravando: tela de 1440 x 810 em Full HD
});
const nav = await abre('chrome').catch(() => abre('msedge')).catch(e => { console.error('Não achei o Chrome nem o Edge.', e.message.split('\n')[0]); servidor?.kill(); process.exit(1); });

/* ---------- a seta e a legenda, que só existem no passeio ---------- */
await nav.addInitScript(() => {
  if (window !== top) return;
  const poe = () => {
    if (document.getElementById('pv')) return;
    const c = document.createElement('div'); c.id = 'pv';
    c.innerHTML = `<style>#pv{position:fixed;inset:0;z-index:2147483647;pointer-events:none}
      #pv svg{position:absolute;left:0;top:0;width:26px;filter:drop-shadow(0 2px 3px #000a)}
      #pv i{position:absolute;width:44px;height:44px;margin:-22px;border:3px solid #e2c07a;border-radius:50%;opacity:0}
      #pv p{position:absolute;left:50%;bottom:30px;translate:-50% 0;margin:0;padding:11px 24px 12px;background:#0d0d0bf0;border:1px solid #6d5a33;color:#ece6d8;font:600 23px/1.25 Rokkitt,Georgia,serif;white-space:nowrap;opacity:0;transition:opacity .35s}
      #pv p.on{opacity:1}#pv p.pv-alto{bottom:auto;top:84px}#pv p.pv-lado{left:26%}#pv p.pv-meio{left:17%;bottom:50%}</style>
      <i></i><svg viewBox="0 0 24 30"><path d="M2 1v23l6-5.4 4 9.6 4.4-1.9-4-9.3H21z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg><p></p>`;
    document.body.append(c);
    const s = c.querySelector('svg'), anel = c.querySelector('i');
    window.__seta = (x, y) => { s.style.transform = `translate(${x}px,${y}px)`; sessionStorage.setItem('pv', x + ',' + y); };
    window.__seta(...(sessionStorage.getItem('pv') || '700,430').split(',').map(Number));
    addEventListener('mousedown', e => { anel.style.left = e.clientX + 'px'; anel.style.top = e.clientY + 'px'; anel.animate([{ opacity: 1, scale: .4 }, { opacity: 0, scale: 1.25 }], { duration: 480, easing: 'ease-out' }); }, true);
  };
  document.body ? poe() : addEventListener('DOMContentLoaded', poe);
});

const pg = nav.pages()[0] ?? await nav.newPage(), erros = []; let X = 700, Y = 430;
pg.on('pageerror', e => erros.push(e.message));
const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const move = async (x, y, ms = 700) => { // anda como uma mão, sem pular
  const x0 = X, y0 = Y, t0 = performance.now();
  for (let t = 0; t < 1;) {
    t = Math.min(1, (performance.now() - t0) / ms); const k = suave(t); X = x0 + (x - x0) * k; Y = y0 + (y - y0) * k;
    await Promise.all([pg.mouse.move(X, Y), pg.evaluate(([a, b]) => window.__seta?.(a, b), [X, Y]).catch(() => {})]); await dorme(9);
  }
};
const lugar = async (l, fx = .5, fy = .5) => { // em tela baixa, mira no pedaço que aparece; se nada aparece, rola até ele
  let b = await l.boundingBox(); if (!b) throw new Error('não está na tela: ' + l);
  const alto = await pg.evaluate(() => innerHeight);
  if (b.y > alto - 24) { await l.scrollIntoViewIfNeeded(); await dorme(500); b = await l.boundingBox(); }
  const y = b.y + b.height * fy; return [b.x + b.width * fx, y < alto - 12 ? y : (Math.max(b.y, 0) + alto) / 2];
};
const aponta = async (l, ms, fx, fy) => { await l.waitFor({ state: 'visible', timeout: 8000 }); await move(...await lugar(l, fx, fy), ms); };
const aperta = async () => { await pg.mouse.down(); await dorme(70); await pg.mouse.up(); };
const clica = async (l, ms, fx, fy) => { await aponta(l, ms, fx, fy); await dorme(160); await aperta(); };
const abrePagina = async (l, ms) => { await aponta(l, ms); await dorme(160); const ida = pg.waitForEvent('domcontentloaded', { timeout: 15000 }); await aperta(); await ida; await pg.waitForLoadState('load'); };
const legenda = (t, onde = '') => pg.evaluate(([t, onde]) => { const p = document.querySelector('#pv p'); if (!p) return; if (t) { p.textContent = t; p.className = onde && 'pv-' + onde; } p.classList.toggle('on', !!t); }, [t, onde]); // onde: '' embaixo, 'alto', 'lado' ou 'meio'
const rola = (y, ms = 1100, onde = pg) => onde.evaluate(([y, ms]) => new Promise(ok => {
  document.documentElement.style.scrollBehavior = 'auto'; const y0 = scrollY, t0 = performance.now();
  const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); scrollTo(0, y0 + (y - y0) * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2)); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f);
}), [y, ms]);
const arrasta = async (dx, dy, ms) => { await pg.mouse.down(); await move(X + dx, Y + dy, ms); await pg.mouse.up(); };
const semBarra = f => f.locator('body').evaluate(() => { const s = document.createElement('style'); s.textContent = 'html{scrollbar-width:none}'; document.head.append(s); });

/* ---------- gravação: guarda cada quadro que o Chrome desenha ---------- */
const quadros = []; let cdp;
const liga = async () => {
  cdp = await nav.newCDPSession(pg);
  const { windowId, bounds } = await cdp.send('Browser.getWindowForTarget'), [w, h] = await pg.evaluate(() => [innerWidth, innerHeight]); // desconta a moldura da janela
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + 1440 - w, height: bounds.height + 810 - h } }); await dorme(400); console.log('tela', await pg.evaluate(() => `${innerWidth} x ${innerHeight}`));
  cdp.on('Page.screencastFrame', f => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); const arq = path.join(perfil, `q${quadros.length}.jpg`); fs.writeFileSync(arq, Buffer.from(f.data, 'base64')); quadros.push({ t: f.metadata.timestamp, arq }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
};

const cenas = {
  async estudio() {
    await dorme(2600); await legenda('Mexa o mouse e o estúdio acompanha');
    for (const x of [1300, 260]) { await move(x, 330, 1300); await dorme(500); }
    await legenda('Passe o mouse e a guitarra acende');
    for (const n of [0, 1, 3]) { await aponta(pg.locator('.ponto').nth(n), 650, .5, .6); await dorme(900); }
    await legenda(''); await abrePagina(pg.locator('.ponto[href*="les-paul-59"]'), 700);
  },
  async guitarra() {
    await pg.locator('.palco__img.girando').waitFor({ timeout: 15000 }); await dorme(900); await legenda('Arraste e veja de todos os lados', 'lado');
    await aponta(pg.locator('canvas.giro'), 700, .42, .66); await arrasta(210, 0, 1500); await dorme(250); await arrasta(-330, 0, 1900); await dorme(300);
    const verso = pg.locator('.giro__txt button'); await clica(verso, 700); await dorme(2000); await clica(verso, 200); await dorme(1700);
    await legenda('Aproxime para ver os detalhes', 'lado'); const mais = pg.locator('.giro__zum button').first(), menos = pg.locator('.giro__zum button').last();
    await clica(mais, 700); await dorme(500); await clica(mais, 150); await dorme(700);
    await aponta(pg.locator('canvas.giro'), 500, .5, .45); await arrasta(0, 150, 1000); await dorme(500);
    await aponta(menos, 600); for (let i = 0; i < 5 && await menos.isEnabled(); i++) { await aperta(); await dorme(420); }
    await legenda('Gostou? Separe para tocar na loja', 'lado'); await clica(pg.locator('.palco__txt .sep'), 800); await dorme(1800); await legenda('');
  },
  async catalogo() {
    await clica(pg.locator('.topo__cat summary'), 800); await dorme(500); await abrePagina(pg.locator('#menu a', { hasText: 'Guitarras' }).first(), 600); await dorme(900); await legenda('Filtre por cor, marca ou preço');
    for (const c of ['Azul', 'Natural']) { await clica(pg.locator('.amostras label', { hasText: c }), 700); await dorme(1200); }
    await legenda('');
  },
  async pedais() {
    await abrePagina(pg.locator('#menu a', { hasText: 'board' }).first(), 800); await dorme(900); await legenda('Monte o pedalboard e veja a soma', 'alto');
    const p = pg.locator('#prat button'); await p.first().waitFor();
    await rola(await pg.evaluate(() => Math.max(0, document.querySelector('#prat').getBoundingClientRect().top + scrollY - innerHeight + 260)), 900);
    for (const n of [1, 3, 5, 2]) { await clica(p.nth(n), 520); await dorme(520); }
    await rola(0, 700); await dorme(1700); await legenda('');
  },
  async visita() {
    await abrePagina(pg.locator('.topo__sep'), 800); await dorme(700); await legenda('Escolha o dia; a mensagem vai pronta pelo WhatsApp', 'lado');
    await clica(pg.locator('#dias label').nth(2), 900); await dorme(700); await aponta(pg.locator('.visita form .btn').first(), 800); await dorme(1500); await legenda('');
  },
  async celular() { // o site dentro de um celular desenhado
    await pg.route('**/__celular', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!DOCTYPE html><title>No celular</title><style>@font-face{font-family:Rokkitt;src:url(/fontes/rokkitt.woff2);font-weight:100 900}
      body{margin:0;height:100vh;display:grid;place-items:center;background:#0d0d0b}iframe{width:390px;height:min(760px,100vh - 60px);border:9px solid #2b2824;border-radius:42px;background:#0d0d0b;box-shadow:0 0 0 2px #4a453d}</style><iframe src="/"></iframe>` }));
    await pg.goto(SITE + '__celular'); const quadro = () => pg.frames().find(f => f !== pg.mainFrame()), f = pg.frameLocator('iframe');
    await f.locator('.estudio').waitFor(); await semBarra(f); await dorme(1200); await legenda('No celular também', 'meio');
    await rola(900, 1900, quadro()); await dorme(900); await rola(0, 1300, quadro()); await dorme(500);
    await clica(f.locator('.ponto').nth(2), 700); await f.locator('.palco__img.girando').waitFor({ timeout: 15000 }); await semBarra(f); await dorme(500);
    await aponta(f.locator('canvas.giro'), 500, .42, .6); await arrasta(130, 0, 1200); await arrasta(-190, 0, 1500); await dorme(700);
    await rola(330, 1200, quadro()); await dorme(1200); await legenda('');
  },
  async fim() { await pg.goto(SITE); await move(700, 770, 300); await dorme(2600); },
};

let fechou = false; nav.on('close', () => { fechou = true; });
try {
  if (GRAVAR || pg.url() === 'about:blank') await pg.goto(SITE);
  await pg.waitForLoadState('load'); if (GRAVAR) await liga();
  for (const [nome, cena] of Object.entries(cenas)) { const t = performance.now(); await cena(); console.log(nome, ((performance.now() - t) / 1000).toFixed(1) + ' s'); }
  if (GRAVAR) {
    await cdp.send('Page.stopScreencast'); quadros.push({ ...quadros.at(-1), t: quadros.at(-1).t + 2.5 }); // tela parada não gera quadro: segura a última imagem
    const seg = quadros.at(-1).t - quadros[0].t; console.log(`${quadros.length} quadros em ${seg.toFixed(0)} s (${(quadros.length / seg).toFixed(0)} por segundo)`);
    const mb = await emVideo(await nav.newPage(), quadros, SAIDA); console.log(`Vídeo pronto: ${SAIDA} (${mb.toFixed(1)} MB)`); await nav.close();
  } else {
    await pg.evaluate(() => document.getElementById('pv')?.remove()); console.log('Fim do passeio. A janela continua aberta para você mostrar o que quiser; feche quando terminar.');
    if (!fechou) await new Promise(r => nav.on('close', r));
  }
  if (erros.length) console.log('Erros no site:', erros.slice(0, 3));
} catch (e) {
  if (!fechou) { console.error('O passeio parou:', e.message.split('\n')[0]); await nav.close().catch(() => {}); process.exitCode = 1; }
} finally {
  servidor?.kill(); try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch { /* pasta temporária ainda em uso */ }
}
