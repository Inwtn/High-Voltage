// Mostra o site e o painel neste computador.  node servir.mjs  ->  http://localhost:4173 e http://localhost:4173/painel/
// Só atende este computador (127.0.0.1). O site só vai para a internet pelo botão Publicar (publicar.mjs).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { criar } from './publicar.mjs'; import { entregaTexto } from './sincronizar.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SITE = path.join(AQUI, 'site'), PAINEL = path.join(AQUI, 'painel'), DADOS = path.join(AQUI, 'dados');
const PORTA = +process.env.PORTA || 4173, ENDERECO = `http://localhost:${PORTA}`;
const TIPO = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff: 'font/woff', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain' };
const longo = p => path.toNamespacedPath(p); // caminhos longos no Windows

/* ---------- arquivos de dados ---------- */
const ler = (f, vazio) => { const p = path.join(DADOS, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : vazio; };
const gravar = (f, v) => { // guarda uma cópia do que havia antes; ficam as 30 últimas
  const p = path.join(DADOS, f), copias = path.join(DADOS, 'copias'); fs.mkdirSync(copias, { recursive: true });
  if (fs.existsSync(p)) fs.copyFileSync(p, longo(path.join(copias, `${f.replace('.json', '')}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)));
  const nome = f.replace('.json', '-'), l = fs.readdirSync(copias).filter(x => x.startsWith(nome)).sort(); for (const x of l.slice(0, -30)) fs.unlinkSync(longo(path.join(copias, x)));
  fs.writeFileSync(p + '.novo', JSON.stringify(v, null, 1)); fs.renameSync(p + '.novo', p);
};
const construir = amb => new Promise((ok, ruim) => execFile(process.execPath, [path.join(AQUI, 'construir.mjs')], { env: { ...process.env, ...amb } }, (e, _, err) => e ? ruim(new Error('O site não foi refeito: ' + err.split('\n').find(l => /Error/.test(l)))) : ok()));

/* ---------- conferência do que chega do painel ---------- */
class Aviso extends Error {}
const texto = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, max);
const SIGLA = { guitarras: 'HVG', pedais: 'HVP', amplificadores: 'HVA', acessorios: 'HVX' };
const apelido = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
function aplicar(x, d) { // só estes campos podem mudar pelo painel
  for (const k of ['marca', 'modelo', 'sub', 'nome', 'origem']) if (k in d) x[k] = texto(d[k]);
  if (!x.modelo) throw new Aviso('Falta o modelo.');
  if (!x.nome) x.nome = [x.marca, x.modelo, x.sub].filter(Boolean).join(' ');
  if ('ano' in d) { const a = texto(d.ano, 4); if (a && !/^(19|20)\d\d$/.test(a)) throw new Aviso('O ano precisa ter 4 números, como 1968.'); x.ano = a ? +a : ''; }
  if ('preco' in d) { const p = d.preco === null || d.preco === '' ? null : Number(d.preco); if (p !== null && !(p > 0 && p < 1e7)) throw new Aviso('O preço não parece certo. Deixe vazio para mostrar "Preço no WhatsApp".'); x.preco = p; delete x.pix; delete x.parcela; }
  if ('estado' in d) x.estado = texto(d.estado, 3000);
  if ('historia' in d) x.historia = texto(d.historia, 12000).split(/\n\s*\n+/).map(t => t.trim()).filter(Boolean);
  if (Number.isInteger(d.entrega) && d.entrega >= 0 && d.entrega <= 30) x.garantias = [entregaTexto(d.entrega), ...(x.garantias || []).filter(g => !g.startsWith('Disponível'))];
  if (Array.isArray(d.ficha)) x.ficha = d.ficha.slice(0, 12).map(g => ({ grupo: texto(g.grupo, 60) || 'Geral', linhas: (g.linhas || []).slice(0, 60).map(l => ({ k: texto(l.k, 60), v: texto(l.v, 300), ...(l.fabrica ? { fabrica: true } : {}) })).filter(l => l.k) })).filter(g => g.linhas.length);
  if (Array.isArray(d.fotos)) { const tem = new Map(x.fotos.map((f, i) => [f.site || `${x.codigo.toLowerCase()}-${i + 1}`, f])); x.fotos = d.fotos.filter(n => tem.has(n)).map(n => ({ ...tem.get(n), site: n })); if (!x.fotos.length) throw new Aviso('Deixe pelo menos uma foto.'); }
  x.notas = (x.notas || []).filter(n => !(n.startsWith('Foto de referência') && x.fotos.some(f => f.nova)));
  return x;
}
const webp = (b64, max) => { const b = Buffer.from(String(b64 || ''), 'base64'); if (b.length > max || b.subarray(0, 4).toString() !== 'RIFF' || b.subarray(8, 12).toString() !== 'WEBP') throw new Aviso('Não consegui ler essa imagem. Use o Chrome ou o Edge e uma foto JPG ou PNG.'); return b; };
const guardarFoto = (sub, nome, b) => { const p = path.join(SITE, sub); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(longo(path.join(p, nome + '.webp')), b); };
const achar = (l, c) => { const x = l.find(y => y.codigo === c); if (!x) throw new Aviso('Não achei essa peça.'); return x; };

/* ---------- o que o painel pode pedir ---------- */
const PEDIDOS = {
  'GET tudo': () => ({ produtos: ler('produtos.json', []), vendidas: ler('vendidas.json', []), loja: ler('loja.json', {}), cores: ler('cores.json', {}), recortes: fs.readdirSync(path.join(SITE, 'recortes')).filter(f => /-p\.webp$/.test(f)).map(f => f.replace('-p.webp', '')) }),
  'POST salvar': async d => {
    const P = ler('produtos.json', []), x = aplicar(achar(P, d.codigo), d.campos || {}); gravar('produtos.json', P);
    if (d.familia) { // a ordem do arquivo é a ordem da parede: a peça entra depois da última da mesma cor
      const { [x.codigo]: antes, ...C } = ler('cores.json', {}), l = Object.entries(C), f = texto(d.familia, 40), i = l.findLastIndex(([, c]) => c.familia === f);
      l.splice(i < 0 ? l.length : i + 1, 0, [x.codigo, { ...antes, familia: f }]); gravar('cores.json', Object.fromEntries(l));
    }
    if (Number(d.largura) >= 30 && Number(d.largura) <= 500) { const M = ler('pedais.json', {}); M[x.codigo] = Math.round(d.largura); gravar('pedais.json', M); }
    await construir(); return { peca: x };
  },
  'POST nova': async d => {
    if (!SIGLA[d.categoria]) throw new Aviso('Escolha o tipo da peça.'); if (!d.foto) throw new Aviso('Escolha uma foto da peça.');
    const P = ler('produtos.json', []), V = ler('vendidas.json', []), todas = [...P, ...V], s = SIGLA[d.categoria];
    const num = Math.max(0, ...todas.filter(p => p.codigo.startsWith(s)).map(p => +p.codigo.slice(4))) + 1, codigo = `${s}-${String(num).padStart(4, '0')}`;
    const x = aplicar({ codigo, categoria: d.categoria, marca: '', modelo: '', sub: '', nome: '', preco: null, ano: '', origem: '', garantias: [entregaTexto(0)], notas: [], ficha: [], historia: [], fotos: [], pos: Math.min(0, ...P.map(p => p.pos)) - 1 }, d.campos || {});
    const base = apelido(x.nome) || codigo.toLowerCase(); let slug = base; for (let i = 2; todas.some(p => p.slug === slug); i++) slug = `${base}-${i}`; x.slug = slug;
    x.ficha = [{ grupo: 'Geral', linhas: [{ k: 'Marca', v: x.marca }, { k: 'Modelo', v: x.modelo }].filter(l => l.v) }];
    const dir = guardarNova(x, d.foto); P.push(x); gravar('produtos.json', P); await construir(); return { peca: x, foto: dir };
  },
  'POST foto': async d => {
    const P = ler('produtos.json', []), x = achar(P, d.codigo), nome = guardarNova(x, d); gravar('produtos.json', P); await construir(); return { peca: x, foto: nome };
  },
  'POST recorte': async d => {
    const x = achar(ler('produtos.json', []), d.codigo), k = x.codigo.toLowerCase(), g = webp(d.grande, 12e6), p = webp(d.pequena, 6e6), n = v => Math.max(1, Math.min(4000, Math.round(+v))) || 1;
    guardarFoto('recortes', k, g); guardarFoto('recortes', k + '-p', p);
    const M = ler('medidas.json', {}); M[x.codigo] = { rgb: (d.rgb || [200, 200, 200]).slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(+v) || 0))), w: n(d.w), h: n(d.h) }; gravar('medidas.json', M); await construir(); return { ok: true };
  },
  'POST vendida': async d => { const P = ler('produtos.json', []), V = ler('vendidas.json', []), x = achar(P, d.codigo); gravar('vendidas.json', [{ ...x, vendidaEm: new Date().toISOString().slice(0, 10) }, ...V.filter(y => y.codigo !== x.codigo)]); gravar('produtos.json', P.filter(y => y !== x)); await construir(); return { ok: true }; },
  'POST volta': async d => { const P = ler('produtos.json', []), V = ler('vendidas.json', []), x = achar(V, d.codigo); const { vendidaEm, ...y } = x; if (!P.some(p => p.codigo === y.codigo)) P.push(y); gravar('produtos.json', P); gravar('vendidas.json', V.filter(z => z !== x)); await construir(); return { ok: true }; },
  'POST loja': async d => {
    const L = ler('loja.json', {}), h = (a, b) => { a = +a; b = +b; if (!(a >= 0 && b <= 24 && a < b)) throw new Aviso('Confira o horário: a hora de abrir vem antes da de fechar.'); return [a, b]; };
    const zap = String(d.whatsapp || '').replace(/\D/g, ''), n = zap.length <= 11 ? '55' + zap : zap; if (!/^55\d{10,11}$/.test(n)) throw new Aviso('O WhatsApp precisa ter DDD e número, como 11 99473-5899.');
    const pix = +d.pix, par = +d.parcelas; if (!(pix >= 0 && pix <= 50)) throw new Aviso('O desconto do Pix fica entre 0 e 50.'); if (!(par >= 1 && par <= 24)) throw new Aviso('As parcelas ficam entre 1 e 24.');
    Object.assign(L, { whatsapp: n, telefone: `(${n.slice(2, 4)}) ${n.slice(4, -4)}-${n.slice(-4)}`, horario: { semana: h(...d.semana), sabado: h(...d.sabado) }, descontoPix: pix / 100, parcelas: Math.round(par), aviso: texto(d.aviso, 160), destaque: { codigo: texto(d.destaque?.codigo, 12), titulo: texto(d.destaque?.titulo, 120), texto: texto(d.destaque?.texto, 600) } });
    gravar('loja.json', L); await construir(); return { loja: L };
  },
};
/* ---------- publicar ---------- */
const PUB = criar({ AQUI, SITE, DADOS, ler, gravar, construir, Aviso });
Object.assign(PEDIDOS, {
  'POST destino': d => { const r = texto(d.repo, 300).replace(/\/+$/, ''); if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(r)) throw new Aviso('O endereço é assim: https://github.com/conta/nome-do-site'); if (r !== PUB.conf().repo) { gravar('publicar.json', { repo: r, ramo: 'main' }); const u = path.join(DADOS, 'publicacao.json'); if (fs.existsSync(u)) fs.unlinkSync(u); } return { repo: r }; },
  'POST conferir': () => PUB.conferir(),
});
// estes três respondem na hora, mesmo com outro pedido na fila
const espera = f => { const r = fila.then(f); fila = r.catch(() => 0); return r; };
const JA = { 'GET publicacao': () => ({ ...PUB.conf(), ultima: ler('publicacao.json', null), ...PUB.estado }), 'POST publicar': () => { PUB.publicar(espera); return { ok: true }; }, 'POST voltar-antigo': () => { PUB.voltar(espera); return { ok: true }; } };

function guardarNova(x, d) {
  if (!d || !d.grande) return null; const k = x.codigo.toLowerCase(), g = webp(d.grande, 12e6), p = webp(d.pequena, 6e6);
  x.fotos.forEach((f, i) => { f.site ||= `${k}-${i + 1}`; }); // fixa o nome das antigas antes de somar outra
  let n = 1; while (fs.existsSync(longo(path.join(SITE, 'fotos', `${k}-${n}.webp`)))) n++;
  guardarFoto('fotos', `${k}-${n}`, g); guardarFoto('fotos', `${k}-${n}-p`, p); x.fotos.push({ site: `${k}-${n}`, nova: true });
  x.notas = (x.notas || []).filter(t => !t.startsWith('Foto de referência')); return `${k}-${n}`;
}

/* ---------- servidor ---------- */
let fila = Promise.resolve(); // um pedido por vez, para nunca gravar por cima
const corpo = q => new Promise((ok, ruim) => { const p = []; let n = 0; q.on('data', c => { n += c.length; if (n > 26e6) { ruim(new Aviso('Arquivo grande demais.')); q.destroy(); } else p.push(c); }); q.on('end', () => { try { ok(p.length ? JSON.parse(Buffer.concat(p)) : {}); } catch { ruim(new Aviso('Pedido inválido.')); } }); q.on('error', ruim); });
const servidor = http.createServer(async (q, s) => {
  const casa = String(q.headers.host || ''); if (![`localhost:${PORTA}`, `127.0.0.1:${PORTA}`].includes(casa)) { s.writeHead(403); return s.end(); }
  let rota; try { rota = decodeURIComponent(new URL(q.url, ENDERECO).pathname); } catch { s.writeHead(400); return s.end(); }
  if (rota.startsWith('/api/')) {
    const ja = JA[`${q.method} ${rota.slice(5)}`], f = ja || PEDIDOS[`${q.method} ${rota.slice(5)}`], de = q.headers.origin;
    // só a página do painel pode pedir: outro site aberto no navegador não consegue mandar este cabeçalho
    if (!f || q.headers['x-painel'] !== '1' || (de && de !== `http://${casa}`)) { s.writeHead(f ? 403 : 404); return s.end(); }
    const manda = (c, v) => { s.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); s.end(JSON.stringify(v)); };
    try { const d = q.method === 'POST' ? await corpo(q) : {}; if (ja) return manda(200, ja(d)); const r = fila.then(() => f(d)); fila = r.catch(() => 0); manda(200, await r); } catch (e) { if (!(e instanceof Aviso)) console.error(e); manda(400, { erro: e.message }); } return;
  }
  if (rota === '/painel') { s.writeHead(302, { location: '/painel/' }); return s.end(); }
  const doPainel = rota.startsWith('/painel/'), raiz = doPainel ? PAINEL : SITE; let p = path.normalize(path.join(raiz, doPainel ? rota.slice(8) : rota)); if (p === raiz) p += path.sep;
  if (!p.startsWith(raiz + path.sep)) { s.writeHead(403); return s.end(); } if (p.endsWith(path.sep)) p += 'index.html';
  fs.readFile(longo(p), (e, b) => { if (e) { s.writeHead(404); return s.end('404'); } const x = path.extname(p).slice(1); s.writeHead(200, { 'content-type': TIPO[x] || 'application/octet-stream', 'cache-control': x === 'webp' && !p.includes('recortes') || x === 'woff2' ? 'max-age=600' : 'no-cache' }); s.end(b); });
});
const abrir = () => process.argv.includes('--abrir') && execFile('cmd', ['/c', 'start', '', `${ENDERECO}/painel/`]);
servidor.on('error', e => { if (e.code === 'EADDRINUSE') { console.log('O painel já estava aberto.'); abrir(); setTimeout(() => process.exit(0), 800); } else throw e; });
servidor.listen(PORTA, '127.0.0.1', () => { console.log(`Site:   ${ENDERECO}\nPainel: ${ENDERECO}/painel/\nDeixe esta janela aberta enquanto usa.`); abrir(); });
