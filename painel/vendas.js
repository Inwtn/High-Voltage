import { $ } from '/modulos/dom.js';
import { pedir } from './api.js';
import { recado, tentar } from './componentes.js';
import { recarregar } from './estoque.js';

export async function marcarVendida(peca, botao) {
  if (!await tentar(() => pedir('vendida', { codigo: peca.codigo }), botao)) return;
  $('#ficha').close();
  await recarregar();
  recado(`${peca.nome} saiu da loja.`, { desfazer: () => devolver(peca) });
}

export async function devolver(peca, botao) {
  if (!await tentar(() => pedir('volta', { codigo: peca.codigo }), botao)) return;
  await recarregar();
  recado(`${peca.nome} voltou para a loja.`);
}
