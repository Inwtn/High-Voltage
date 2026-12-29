import { $, criar, semAcento } from '/modulos/dom.js';
import { pedir } from './api.js';
import { recado, tentar } from './componentes.js';
import { CATEGORIAS, ehGuitarra, estoque, lerPreco, mostrarPreco, recarregar, temRecorte } from './estoque.js';
import { editar } from './ficha.js';
import { miniatura } from './miniatura.js';
import { ehFotoDeReferencia } from './modelo/peca.mjs';
import { devolver, marcarVendida } from './vendas.js';

// `aviso` é o texto curto que aparece embaixo do nome; o que não tem fica só no filtro
const FALTAS = {
  preco: { nome: 'Sem preço', aviso: 'sem preço', falta: peca => !peca.preco },
  ano: { nome: 'Guitarra sem ano', aviso: 'sem ano', falta: peca => ehGuitarra(peca) && !peca.ano },
  texto: { nome: 'Sem texto', aviso: 'sem texto', falta: peca => !(peca.historia || []).length },
  estado: { nome: 'Sem estado de conservação', falta: peca => peca.categoria !== 'acessorios' && !peca.estado },
  foto: {
    nome: 'Foto provisória',
    aviso: 'foto provisória',
    falta: peca => (peca.notas || []).some(ehFotoDeReferencia),
  },
  recorte: { nome: 'Sem foto sem fundo', falta: peca => !temRecorte(peca) },
};

const ORDEM = Object.keys(CATEGORIAS);
const semRepetir = valores => [...new Set(valores)].sort();
const salvarPreco = (peca, preco) => tentar(() => pedir('salvar', { codigo: peca.codigo, campos: { preco } }));

function campoDePreco(peca) {
  const entrada = criar('input', {
    value: mostrarPreco(peca.preco),
    inputMode: 'numeric',
    placeholder: 'consulte',
    'aria-label': `Preço de ${peca.nome}`,
  });
  const caixa = criar('label', { class: 'preco' }, entrada);

  entrada.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') entrada.value = mostrarPreco(peca.preco);
    if (key === 'Enter' || key === 'Escape') entrada.blur();
  });
  entrada.addEventListener('blur', async () => {
    const novo = lerPreco(entrada.value);
    const anterior = peca.preco || null;
    entrada.value = mostrarPreco(novo);
    if (novo === anterior) return;
    if (!await salvarPreco(peca, novo)) {
      entrada.value = mostrarPreco(anterior);
      return;
    }
    peca.preco = novo;
    caixa.classList.add('salvo');
    setTimeout(() => caixa.classList.remove('salvo'), 1600);
    recado(`${peca.nome}: ${novo ? `R$ ${mostrarPreco(novo)}` : 'preço no WhatsApp'}.`, {
      desfazer: async () => {
        if (await salvarPreco(peca, anterior)) recarregar();
      },
    });
  });
  return caixa;
}

function itemDaLista(peca) {
  const faltam = Object.values(FALTAS).filter(({ aviso, falta }) => aviso && falta(peca)).map(({ aviso }) => aviso);
  const abrir = () => editar(peca);
  return criar('li', {},
    criar('button', { class: 'mini', 'aria-label': `Editar ${peca.nome}`, tabIndex: -1, onclick: abrir }, miniatura(peca)),
    criar('div', { class: 'linha' },
      criar('button', { class: 'nome', textContent: peca.nome, onclick: abrir }),
      criar('small', { textContent: peca.codigo }),
      faltam.length > 0 && criar('small', { class: 'faltam', textContent: faltam.join(', ') })),
    campoDePreco(peca),
    criar('div', { class: 'botoes' },
      criar('button', { class: 'leve', textContent: 'Editar', onclick: abrir }),
      criar('button', {
        class: 'leve',
        textContent: ehGuitarra(peca) ? 'Vendida' : 'Vendido',
        onclick: ({ target }) => marcarVendida(peca, target),
      })));
}

const itemVendido = peca => criar('li', {},
  criar('span', { class: 'mini' }, miniatura(peca)),
  criar('div', { class: 'linha' },
    criar('b', { textContent: peca.nome }),
    criar('small', { textContent: `${peca.codigo}, em ${peca.vendidaEm.split('-').reverse().join('/')}` })),
  criar('span', { textContent: peca.preco ? `R$ ${mostrarPreco(peca.preco)}` : '' }),
  criar('div', { class: 'botoes' },
    criar('button', { class: 'leve', textContent: 'Voltar para a loja', onclick: ({ target }) => devolver(peca, target) })));

function trocarOpcoes(lista, opcoes) {
  const escolhida = lista.value;
  lista.replaceChildren(...opcoes.map(([valor, texto]) => new Option(texto, valor)));
  lista.value = escolhida;
}

function mostrarPecas() {
  const { produtos } = estoque;
  const categoria = $('#cat').value;
  const filtro = $('#falta').value;
  const termos = semAcento($('#q').value).split(/\s+/).filter(Boolean);
  const daCategoria = produtos.filter(peca => !categoria || peca.categoria === categoria);
  const contar = (nome, pecas) => `${nome} (${pecas.length})`;

  trocarOpcoes($('#cat'), [
    ['', contar('Tudo', produtos)],
    ...Object.entries(CATEGORIAS).map(([codigo, nome]) => [codigo, contar(nome, produtos.filter(peca => peca.categoria === codigo))]),
  ]);
  trocarOpcoes($('#falta'), [
    ['', 'Não filtrar'],
    ...Object.entries(FALTAS).map(([codigo, { nome, falta }]) => [codigo, contar(nome, daCategoria.filter(falta))]),
  ]);

  const pecas = daCategoria
    .filter(peca => !filtro || FALTAS[filtro].falta(peca))
    .filter(peca => termos.every(termo => semAcento(`${peca.nome} ${peca.codigo}`).includes(termo)))
    .sort((a, b) => ORDEM.indexOf(a.categoria) - ORDEM.indexOf(b.categoria) || a.pos - b.pos);
  $('#conta').textContent = pecas.length === 1 ? '1 peça' : `${pecas.length} peças`;
  $('#lista').replaceChildren(...pecas.map(itemDaLista));
}

function mostrarVendidas() {
  const itens = estoque.vendidas.map(itemVendido);
  $('#lista-v').replaceChildren(...(itens.length ? itens : [criar('p', { textContent: 'Nenhuma peça marcada como vendida ainda.' })]));
}

function atualizarSugestoes() {
  const { produtos } = estoque;
  const itens = produtos.flatMap(peca => (peca.ficha || []).flatMap(grupo => grupo.linhas.map(linha => linha.k)));
  const opcoes = valores => semRepetir(valores).map(valor => new Option('', valor));
  $('#marcas').replaceChildren(...opcoes(produtos.map(peca => peca.marca).filter(Boolean)));
  $('#itens').replaceChildren(...opcoes(itens));
}

export function mostrarLista() {
  mostrarPecas();
  mostrarVendidas();
  atualizarSugestoes();
}
