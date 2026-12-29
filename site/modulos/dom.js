// Usado pelo site e pelo painel.

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

const ehFilho = filho => filho !== null && filho !== undefined && filho !== false;

function definir(elemento, nome, valor) {
  if (nome === 'class') elemento.className = valor;
  else if (nome.startsWith('on')) elemento.addEventListener(nome.slice(2), valor);
  else if (nome in elemento && nome !== 'list') elemento[nome] = valor;
  else elemento.setAttribute(nome, valor);
}

export function criar(tag, propriedades = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(propriedades)) definir(elemento, nome, valor);
  elemento.append(...filhos.flat().filter(ehFilho));
  return elemento;
}

export const milhar = numero => numero.toLocaleString('pt-BR');

export const semAcento = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const esperar = ms => new Promise(resolver => setTimeout(resolver, ms));
