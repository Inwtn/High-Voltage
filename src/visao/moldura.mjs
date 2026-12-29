import { ICONE_WHATSAPP } from './desenhos.mjs';
import { horarios, linkDoWhatsapp } from './formato.mjs';
import { esc, jsonNoHtml, linkExterno, lista } from './html.mjs';

const CUMPRIMENTO = 'Olá, High Voltage! Vim pelo site.';

const MENU = [
  ['catalogo.html?cat=guitarras', 'Guitarras', 'guitarras'],
  ['catalogo.html?cat=pedais', 'Pedais', 'pedais'],
  ['catalogo.html?cat=amplificadores', 'Amplificadores', 'amplificadores'],
  ['catalogo.html?cat=acessorios', 'Cordas', 'acessorios'],
  ['pedalboard.html', 'Monte seu board', 'board'],
  ['vender.html', 'Venda a sua', 'vender'],
  ['#loja', 'A loja', 'loja'],
];

const roteiro = (raiz, nome) => `<script type="module" src="${raiz}modulos/${nome}.js" blocking="render"></script>`;
const adiantar = (raiz, nome) => `<link rel="modulepreload" href="${raiz}modulos/${nome}.js">`;
const fonte = (raiz, nome) =>
  `<link rel="preload" href="${raiz}fontes/${nome}.woff2" as="font" type="font/woff2" crossorigin>`;

function cabeca(loja, { arquivo, titulo, descricao, imagem, dados, raiz, modulos, esperar, extras }) {
  const url = `${loja.dominio}/${arquivo === 'index.html' ? '' : arquivo}`;
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'">
<title>${esc(titulo)}</title><meta name="description" content="${esc(descricao)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descricao)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="pt_BR">${imagem ? `<meta property="og:image" content="${loja.dominio}/${imagem}">` : ''}
<meta name="theme-color" content="#0d0d0b"><link rel="icon" href="${raiz}logo.png">${fonte(raiz, 'rye')}${fonte(raiz, 'rokkitt')}<link rel="stylesheet" href="${raiz}global.css"><link rel="stylesheet" href="${raiz}estilo.css"><script src="${raiz}transicao.js"></script>${esperar ? `<link rel="expect" href="#${esperar}" blocking="render">` : ''}
${dados ? `<script type="application/ld+json">${jsonNoHtml(dados)}</script>` : ''}${adiantar(raiz, 'dom')}${adiantar(raiz, 'base')}${adiantar(raiz, 'separadas')}${lista(['comum', ...modulos], nome => roteiro(raiz, nome))}${extras}`;
}

function topo(loja, { raiz, atual }) {
  const item = ([destino, texto, id]) => {
    const url = destino.startsWith('#') ? `${raiz || './'}${destino}` : `${raiz}${destino}`;
    return `<a href="${url}"${id === atual ? ' aria-current="page"' : ''}>${texto}</a>`;
  };
  return `<header class="topo"><a class="topo__logo" href="${raiz || './'}"><img src="${raiz}logo-linha.webp" alt="High Voltage Custom Shop, página inicial" width="149" height="44"></a>
<button class="topo__menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
<nav id="menu" aria-label="Principal">${lista(MENU, item)}</nav>
<a class="topo__zap" href="${linkDoWhatsapp(loja, CUMPRIMENTO)}" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">${ICONE_WHATSAPP}<span>WhatsApp</span></a><a class="topo__sep" href="${raiz}visita.html">Separadas <b data-conta>0</b></a></header>`;
}

function rodape(loja) {
  const { semana, sabado } = horarios(loja);
  return `<footer class="rodape"><div class="rodape__grade">
<p class="rodape__nome">High Voltage<br>Custom Shop</p>
<address>${esc(loja.endereco)}<br>${esc(loja.bairro)}<br>CEP ${loja.cep}<br>${linkExterno(esc(loja.mapa), 'Como chegar')}</address>
<p>${semana}<br>${sabado}<br>${linkExterno(linkDoWhatsapp(loja, CUMPRIMENTO), `WhatsApp ${loja.telefone}`)}<br><a href="mailto:${loja.email}">${loja.email}</a></p>
<p>Pix com ${Math.round(loja.descontoPix * 100)}% de desconto<br>Cartão em até ${loja.parcelas}x sem juros<br>${linkExterno(loja.instagram, 'Instagram')}<br>${linkExterno(loja.facebook, 'Facebook')}</p>
</div></footer>`;
}

const PADRAO = { raiz: '', atual: '', classe: '', modulos: [], esperar: '', extras: '' };

/** Põe o conteúdo de uma página dentro da moldura comum do site. */
export function emoldurar(loja, definicao) {
  const pagina = { ...PADRAO, ...definicao };
  const horas = [...loja.horario.semana, ...loja.horario.sabado].join('-');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>${cabeca(loja, pagina)}</head>
<body class="${pagina.classe}" data-raiz="${pagina.raiz}" data-zap="${loja.whatsapp}" data-horas="${horas}" data-pix="${loja.descontoPix}">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${loja.aviso ? `<p class="aviso-topo">${esc(loja.aviso)}</p>` : ''}${topo(loja, pagina)}
<main id="conteudo">${pagina.corpo}</main>
${rodape(loja)}</body></html>`;
}
