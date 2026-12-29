import { cartaoDaPeca } from '../componentes.mjs';
import { linkDoWhatsapp, NOME_DA_CATEGORIA } from '../formato.mjs';
import { esc, lista } from '../html.mjs';

const CATEGORIAS = ['guitarras', 'amplificadores', 'pedais', 'acessorios'];

const FAIXAS_DE_PRECO = [
  ['', 'Qualquer'],
  ['0-2000', 'Até R$ 2 mil'],
  ['2000-10000', 'R$ 2 mil a 10 mil'],
  ['10000-20000', 'R$ 10 mil a 20 mil'],
  ['20000-50000', 'R$ 20 mil a 50 mil'],
  ['50000-', 'Acima de R$ 50 mil'],
  ['sem', 'Preço no WhatsApp'],
];

const ORDENS = [['', 'Novidades'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['ano', 'Mais antigas']];

const AMOSTRAS = {
  Vermelho: '#c8202c',
  Natural: '#a8713d',
  Sunburst: '#e08a1e',
  'Amarelo e dourado': '#ecc04a',
  'Branco e creme': '#f1ead9',
  Azul: '#1f6fa8',
  'Preto e cinza': '#1a1a1a',
};

function contarPor(pecas, campo) {
  const contagem = {};
  for (const { [campo]: valor } of pecas) if (valor) contagem[valor] = (contagem[valor] || 0) + 1;
  return Object.entries(contagem);
}

const comContagem = ([valor, quantas]) => [valor, `${valor} (${quantas})`];

const aba = ([valor, texto]) =>
  `<label><input type="radio" name="cat" value="${valor}"${valor ? '' : ' checked'}><span>${texto}</span></label>`;

const amostra = familia =>
  `<label><input type="checkbox" name="cor" value="${esc(familia)}"><span><i style="background:${AMOSTRAS[familia]}"></i>${esc(familia)}</span></label>`;

function escolha(rotulo, nome, opcoes, soDaCategoria) {
  const opcao = ([valor, texto]) => `<option value="${esc(valor)}">${esc(texto)}</option>`;
  return `<label class="campo"${soDaCategoria ? ` data-so="${soDaCategoria}"` : ''}><span>${rotulo}</span><select name="${nome}">${lista(opcoes, opcao)}</select></label>`;
}

export function paginaDoCatalogo({ loja, pecas, familias, emOrdemDeVitrine }) {
  const marcas = contarPor(pecas, 'marca').sort(([a], [b]) => a.localeCompare(b)).map(comContagem);
  const efeitos = contarPor(pecas, 'efeito').sort(([, a], [, b]) => b - a).map(comContagem);
  const abas = [['', 'Tudo'], ...CATEGORIAS.map(categoria => [categoria, NOME_DA_CATEGORIA[categoria]])];
  const aviso = linkDoWhatsapp(loja, 'Olá, High Voltage! Me avisem quando chegar: ');
  return {
    arquivo: 'catalogo.html',
    classe: 'acervo',
    esperar: 'grade-fim',
    modulos: ['acervo'],
    titulo: 'Acervo: guitarras, pedais e amplificadores à venda | High Voltage Custom Shop',
    descricao: 'À venda em Pinheiros: guitarras Custom Shop e vintage, amplificadores valvulados, pedais e cordas. Filtre por cor, marca, efeito e preço.',
    corpo: `<div class="acervo__topo"><h1 data-titulo>Acervo</h1><form id="filtros" role="search">
<div class="abas" role="group" aria-label="Categoria">${lista(abas, aba)}</div>
<div class="campos"><label class="campo campo--busca"><span>Buscar</span><input type="search" name="q" placeholder="Modelo, ano, código"></label>
${escolha('Marca', 'marca', [['', 'Todas'], ...marcas])}
${escolha('Efeito', 'efeito', [['', 'Todos'], ...efeitos], 'pedais')}
${escolha('Preço', 'faixa', FAIXAS_DE_PRECO)}
${escolha('Ordem', 'ordem', ORDENS)}</div>
<fieldset class="amostras" data-so="guitarras"><legend>Cor do acabamento</legend>${lista(familias, amostra)}</fieldset></form></div>
<p class="acervo__conta"><span data-total aria-live="polite"></span> <span class="ligados" data-ligados></span><button type="button" data-limpar hidden>Limpar tudo</button></p>
<ul class="grade" id="grade">${lista(emOrdemDeVitrine(), peca => cartaoDaPeca(peca), '\n')}</ul><i id="grade-fim" hidden></i>
<div class="vazio" hidden><p>Nada com esses filtros agora. A loja pode avisar quando chegar.</p><a class="btn" data-avise href="${aviso}" target="_blank" rel="noopener">Pedir aviso no WhatsApp</a></div>`,
  };
}
