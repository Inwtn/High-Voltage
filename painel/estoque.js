import { milhar } from '/modulos/dom.js';
import { pedir } from './api.js';

export const estoque = { produtos: [], vendidas: [], loja: {}, cores: {}, recortes: [] };

const ouvintes = [];
export const aoMudar = ouvinte => ouvintes.push(ouvinte);
export const avisarMudanca = () => ouvintes.forEach(ouvinte => ouvinte());

export async function recarregar() {
  Object.assign(estoque, await pedir('tudo'));
  avisarMudanca();
}

export const CATEGORIAS = {
  guitarras: 'Guitarras',
  pedais: 'Pedais',
  amplificadores: 'Amplificadores',
  acessorios: 'Cordas',
};

export const ehGuitarra = peca => peca.categoria === 'guitarras';
export const temRecorte = peca => estoque.recortes.includes(peca.codigo.toLowerCase());
export const familiaDa = peca => estoque.cores[peca.codigo]?.familia || '';

export function lerPreco(texto) {
  const numero = String(texto).replace(/[^\d,]/g, '').replace(',', '.');
  return numero ? Math.round(Number(numero)) : null;
}

export const mostrarPreco = preco => preco ? milhar(preco) : '';
