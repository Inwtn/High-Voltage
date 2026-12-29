import fs from 'node:fs';
import path from 'node:path';
import { carregarAcervo } from '../modelo/acervo.mjs';
import { escrever } from '../modelo/arquivos.mjs';
import { mapaDoSite, paginaDaEtiqueta, robots } from '../visao/indices.mjs';
import { emoldurar } from '../visao/moldura.mjs';
import { paginaDoCatalogo } from '../visao/paginas/catalogo.mjs';
import { paginaInicial } from '../visao/paginas/inicio.mjs';
import { paginaNaoEncontrada } from '../visao/paginas/nao-encontrada.mjs';
import { paginaDoPedalboard } from '../visao/paginas/pedalboard.mjs';
import { paginaDoProduto } from '../visao/paginas/produto.mjs';
import { paginaDeVenda } from '../visao/paginas/vender.mjs';
import { paginaDaVisita } from '../visao/paginas/visita.mjs';

const PAGINAS = [paginaInicial, paginaDoCatalogo, paginaDaVisita, paginaDeVenda, paginaDoPedalboard, paginaNaoEncontrada];
const PAGINAS_NO_MENU = PAGINAS.length - 1;

function apagarProdutosQueSairam(site, produtos) {
  const pasta = path.join(site, 'produto');
  if (!fs.existsSync(pasta)) return;
  const atuais = new Set(produtos.map(peca => path.basename(peca.url)));
  for (const arquivo of fs.readdirSync(pasta)) {
    if (arquivo.endsWith('.html') && !atuais.has(arquivo)) fs.unlinkSync(path.join(pasta, arquivo));
  }
}

/** Gera o site inteiro a partir de dados/. */
export function gerarSite({ SITE, DADOS }) {
  const acervo = carregarAcervo({ SITE, DADOS });
  const produtos = [...acervo.pecas, ...acervo.vendidas];
  const gravar = (arquivo, conteudo) => escrever(path.join(SITE, arquivo), conteudo);

  apagarProdutosQueSairam(SITE, produtos);
  const paginas = [
    ...PAGINAS.map(pagina => pagina(acervo)),
    ...produtos.map(peca => paginaDoProduto(acervo, peca)),
  ];
  for (const pagina of paginas) gravar(pagina.arquivo, emoldurar(acervo.loja, pagina));
  for (const [codigo, peca] of acervo.etiquetas()) gravar(`p/${codigo}/index.html`, paginaDaEtiqueta(peca));
  gravar('sitemap.xml', mapaDoSite(acervo));
  gravar('robots.txt', robots(acervo));

  const quantos = acervo.pecas.length;
  console.log(`Pronto: ${quantos} produtos, ${quantos + PAGINAS_NO_MENU} páginas.`);
}
