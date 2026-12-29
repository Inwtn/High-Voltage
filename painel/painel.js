import { $, $$ } from '/modulos/dom.js';
import { tentar } from './componentes.js';
import { aoMudar, recarregar } from './estoque.js';
import { mostrarLista } from './lista.js';
import { mostrarLoja } from './loja.js';
import { abrirNovaPeca } from './nova.js';
import { abrirPublicacao } from './publicacao.js';

const abas = $$('[data-aba]');

function abrirAba(escolhida) {
  for (const aba of abas) {
    if (aba === escolhida) aba.setAttribute('aria-current', 'page');
    else aba.removeAttribute('aria-current');
    $(`#${aba.dataset.aba}`).hidden = aba !== escolhida;
  }
  if (escolhida.dataset.aba === 'loja') mostrarLoja();
  scrollTo(0, 0);
}

abas.forEach(aba => aba.addEventListener('click', () => abrirAba(aba)));
$('#nova').addEventListener('click', abrirNovaPeca);
$('#publicar').addEventListener('click', abrirPublicacao);
for (const filtro of ['#q', '#cat', '#falta']) $(filtro).addEventListener('input', mostrarLista);
document.addEventListener('submit', evento => evento.preventDefault());

aoMudar(mostrarLista);
tentar(recarregar);
