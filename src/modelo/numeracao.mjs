import path from 'node:path';
import { existe } from './arquivos.mjs';

/** O primeiro nome desocupado, contando a partir de um número. */
export function primeiroLivre(inicio, montar, ocupado) {
  let numero = inicio;
  while (ocupado(montar(numero))) numero++;
  return montar(numero);
}

export const nomeParaFoto = (site, codigo, ocupado = () => false) => primeiroLivre(
  1,
  numero => `${codigo.toLowerCase()}-${numero}`,
  nome => ocupado(nome) || existe(path.join(site, 'fotos', `${nome}.webp`)));
