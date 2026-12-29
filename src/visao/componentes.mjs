import { botaoGiratorio, CHAVINHA } from './desenhos.mjs';
import { etiquetaDePreco, precoDe } from './formato.mjs';
import { esc, escComQuebra, lista } from './html.mjs';

const ANGULOS = { 3: [-86, 0, 86], 4: [-86, -32, 32, 86] };

export function seletor(nome, legenda, opcoes, marcada = 0) {
  const opcao = ([valor, texto], i) =>
    `<label><input type="radio" name="${nome}" value="${valor}"${i === marcada ? ' checked' : ''}><span>${texto}</span></label>`;
  return `<fieldset class="ordem ordem--${opcoes.length}"><legend>${legenda}</legend>${lista(opcoes, opcao)}${botaoGiratorio(ANGULOS[opcoes.length])}</fieldset>`;
}

export function imagemDaPeca(peca, { raiz = '', atributos = '', grande = false } = {}) {
  const classe = peca.temRecorte ? '' : ' class="foto"';
  const descricao = `${esc(peca.titulo)}${peca.sub ? `, ${esc(peca.sub)}` : ''}`;
  const medida = peca.medida ? ` width="${peca.medida.w}" height="${peca.medida.h}"` : '';
  return `<img${classe} src="${raiz}${peca.imagem}${grande ? '' : '-p'}.webp" alt="${descricao}"${medida} ${atributos}>`;
}

export function botaoSeparar(peca) {
  const antes = peca.categoria === 'acessorios' ? 'Separar para buscar' : 'Separar para tocar';
  const depois = peca.categoria === 'guitarras' ? 'Separada' : 'Separado';
  return `<button class="sep" type="button" data-sep="${peca.codigo}" data-nome="${esc(peca.titulo)}" data-preco="${peca.preco || ''}" data-url="${peca.url}" data-img="${peca.imagem}-p.webp" data-antes="${antes}" data-depois="${depois}" aria-pressed="false">${CHAVINHA}<span>${antes}</span></button>`;
}

export const classeDoBraco = peca => peca.bracoCortado ? ' alta' : '';

export function cartaoDaPeca(peca, raiz = '') {
  const { titulo, sub, nome, codigo, tipo, familia, ano, marca, categoria } = peca;
  const busca = [titulo, sub, nome, codigo, tipo, familia, ano].filter(Boolean).join(' ').toLowerCase();
  const detalhe = [marca, categoria === 'guitarras' ? sub : tipo || sub].filter(Boolean).join(', ');
  return `<li class="peca peca--${categoria}${classeDoBraco(peca)}" data-cat="${categoria}" data-marca="${esc(marca)}" data-familia="${esc(familia || '')}" data-efeito="${esc(peca.efeito)}" data-origem="${esc(peca.origem)}" data-preco="${peca.preco || ''}" data-ano="${ano}" data-busca="${esc(busca)}">
<a href="${raiz}${peca.url}"><span class="peca__txt"><b>${escComQuebra(peca.modelo)}</b><span>${esc(detalhe)}</span>${ano ? `<span>${ano}</span>` : ''}<strong class="peca__preco">${precoDe(peca)}</strong></span>${imagemDaPeca(peca, { raiz, atributos: 'loading="lazy" decoding="async"' })}</a></li>`;
}

export function vizinhaDaParede(peca, lado, raiz) {
  const posicao = lado === 'ant' ? 'Peça anterior' : 'Próxima peça';
  return `<a class="lado lado--${lado}${classeDoBraco(peca)}" href="${raiz}${peca.url}"><span class="so-leitor">${posicao}: ${esc(peca.titulo)}</span>${imagemDaPeca(peca, { raiz, atributos: 'aria-hidden="true"' })}<span class="lado__tag" aria-hidden="true">${etiquetaDePreco(peca)}</span></a>`;
}
