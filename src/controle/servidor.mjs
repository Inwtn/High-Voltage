import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { criarPublicador } from '../publicacao/publicador.mjs';
import { longo } from '../modelo/arquivos.mjs';
import { Aviso } from '../modelo/aviso.mjs';
import { abrirDados } from '../modelo/estoque.mjs';
import { acoesDoPainel } from './painel.mjs';

const TAMANHO_MAXIMO = 26e6;

const TIPOS = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  webp: 'image/webp',
  png: 'image/png',
  svg: 'image/svg+xml',
  woff: 'font/woff',
  woff2: 'font/woff2',
  xml: 'application/xml',
  txt: 'text/plain',
};

function lerCorpo(pedido) {
  return new Promise((resolver, rejeitar) => {
    const partes = [];
    let tamanho = 0;
    pedido.on('data', parte => {
      tamanho += parte.length;
      if (tamanho > TAMANHO_MAXIMO) {
        rejeitar(new Aviso('Arquivo grande demais.'));
        pedido.destroy();
      } else partes.push(parte);
    });
    pedido.on('end', () => {
      try {
        resolver(partes.length ? JSON.parse(Buffer.concat(partes)) : {});
      } catch {
        rejeitar(new Aviso('Pedido inválido.'));
      }
    });
    pedido.on('error', rejeitar);
  });
}

/** Um trabalho por vez, para nunca gravar por cima. */
function criarFila() {
  let ultimo = Promise.resolve();
  return trabalho => {
    const resultado = ultimo.then(trabalho);
    ultimo = resultado.catch(() => {});
    return resultado;
  };
}

function encerrar(resposta, codigo, cabecalhos = {}, conteudo) {
  resposta.writeHead(codigo, cabecalhos);
  resposta.end(conteudo);
}

function enviarJson(resposta, codigo, valor) {
  const cabecalhos = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  encerrar(resposta, codigo, cabecalhos, JSON.stringify(valor));
}

const podeGuardar = (arquivo, extensao) =>
  extensao === 'woff2' || (extensao === 'webp' && !arquivo.includes('recortes'));

function enviarArquivo(resposta, pasta, rota) {
  let arquivo = path.normalize(path.join(pasta, rota));
  if (arquivo === pasta) arquivo += path.sep;
  if (!arquivo.startsWith(pasta + path.sep)) return encerrar(resposta, 403);
  if (arquivo.endsWith(path.sep)) arquivo += 'index.html';
  fs.readFile(longo(arquivo), (erro, conteudo) => {
    if (erro) return encerrar(resposta, 404, {}, '404');
    const extensao = path.extname(arquivo).slice(1);
    const etag = `"${createHash('sha1').update(conteudo).digest('base64url')}"`;
    const cabecalhos = { etag, 'cache-control': podeGuardar(arquivo, extensao) ? 'max-age=600' : 'no-cache' };
    if (resposta.req.headers['if-none-match'] === etag) return encerrar(resposta, 304, cabecalhos);
    encerrar(resposta, 200, { 'content-type': TIPOS[extensao] || 'application/octet-stream', ...cabecalhos }, conteudo);
  });
}

/** Mostra o site e o painel, só para este computador. */
export function criarServidor({ raiz, porta, abrirNavegador }) {
  const endereco = `http://localhost:${porta}`;
  const hospedes = [`localhost:${porta}`, `127.0.0.1:${porta}`];
  const pastaDoSite = path.join(raiz, 'site');
  const pastaDoPainel = path.join(raiz, 'painel');
  const pastaDoModelo = path.join(raiz, 'src', 'modelo');
  const dados = abrirDados(path.join(raiz, 'dados'));
  const naFila = criarFila();

  const construir = ambiente => new Promise((resolver, rejeitar) => {
    const opcoes = { env: { ...process.env, ...ambiente } };
    execFile(process.execPath, [path.join(raiz, 'construir.mjs')], opcoes, (erro, _, mensagens) => {
      if (!erro) return resolver();
      rejeitar(new Error(`O site não foi refeito: ${mensagens.split('\n').find(linha => /Error/.test(linha))}`));
    });
  });

  const publicador = criarPublicador({ raiz, site: pastaDoSite, dados, construir });
  const acoes = acoesDoPainel({ site: pastaDoSite, dados, construir, publicador, naFila });

  async function responderAcao(pedido, resposta, nome) {
    const { origin: origem, host, 'x-painel': doPainel } = pedido.headers;
    const { executar, naHora } = acoes[`${pedido.method} ${nome}`] || {};
    if (!executar) return encerrar(resposta, 404);
    // outro site aberto no navegador não consegue mandar este cabeçalho
    if (doPainel !== '1' || (origem && origem !== `http://${host}`)) return encerrar(resposta, 403);
    try {
      const corpo = pedido.method === 'POST' ? await lerCorpo(pedido) : {};
      enviarJson(resposta, 200, naHora ? executar(corpo) : await naFila(() => executar(corpo)));
    } catch (erro) {
      if (!(erro instanceof Aviso)) console.error(erro);
      enviarJson(resposta, 400, { erro: erro.message });
    }
  }

  function responder(pedido, resposta) {
    if (!hospedes.includes(pedido.headers.host)) return encerrar(resposta, 403);
    let rota;
    try {
      rota = decodeURIComponent(new URL(pedido.url, endereco).pathname);
    } catch {
      return encerrar(resposta, 400);
    }
    if (rota.startsWith('/api/')) return responderAcao(pedido, resposta, rota.slice('/api/'.length));
    if (rota === '/painel') return encerrar(resposta, 302, { location: '/painel/' });
    // o painel usa as mesmas regras da peça que o servidor
    if (rota === '/painel/modelo/peca.mjs') return enviarArquivo(resposta, pastaDoModelo, 'peca.mjs');
    if (rota.startsWith('/painel/')) return enviarArquivo(resposta, pastaDoPainel, rota.slice('/painel/'.length));
    return enviarArquivo(resposta, pastaDoSite, rota);
  }

  const abrir = () => {
    if (abrirNavegador) execFile('cmd', ['/c', 'start', '', `${endereco}/painel/`]);
  };

  return {
    iniciar() {
      const servidor = http.createServer(responder);
      servidor.on('error', erro => {
        if (erro.code !== 'EADDRINUSE') throw erro;
        console.log('O painel já estava aberto.');
        abrir();
        setTimeout(() => process.exit(0), 800);
      });
      servidor.listen(porta, '127.0.0.1', () => {
        console.log(`Site:   ${endereco}\nPainel: ${endereco}/painel/\nDeixe esta janela aberta enquanto usa.`);
        abrir();
      });
    },
  };
}
