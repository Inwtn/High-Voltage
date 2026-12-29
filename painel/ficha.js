import { $, $$, criar } from '/modulos/dom.js';
import { pedir } from './api.js';
import { botao, cabecalho, campo, escolha, parte, recado, tentar } from './componentes.js';
import {
  avisarMudanca, ehGuitarra, estoque, familiaDa, lerPreco, mostrarPreco, recarregar, temRecorte,
} from './estoque.js';
import { editorDeFotos } from './fotos.js';
import { prepararRecorte } from './imagens.js';
import { marcarTroca, miniatura } from './miniatura.js';
import { diasDeEntrega, nomeCompleto } from './modelo/peca.mjs';
import { marcarVendida } from './vendas.js';

const FAMILIAS = ['Vermelho', 'Natural', 'Sunburst', 'Amarelo e dourado', 'Branco e creme', 'Azul', 'Preto e cinza'];
const PRAZOS = [0, 1, 2, 3, 5, 7, 10, 15, 20, 30];

function textoDoPrazo(dias) {
  if (!dias) return 'Pronta entrega';
  return `${dias} ${dias > 1 ? 'dias úteis' : 'dia útil'}`;
}

function escolhaDePrazo(peca) {
  const atual = diasDeEntrega(peca);
  const prazos = [...new Set([...PRAZOS, atual])].sort((a, b) => a - b);
  return escolha(prazos.map(dias => [dias, textoDoPrazo(dias)]), atual);
}

function camposDeTexto(peca) {
  const campos = {
    marca: criar('input', { value: peca.marca || '', list: 'marcas' }),
    modelo: criar('input', { value: peca.modelo, required: true }),
    sub: criar('input', { value: peca.sub || '' }),
    nome: criar('input', { value: peca.nome }),
    preco: criar('input', { value: mostrarPreco(peca.preco), inputMode: 'numeric', placeholder: 'consulte' }),
    ano: criar('input', { value: peca.ano || '', inputMode: 'numeric', maxLength: 4 }),
    origem: criar('input', { value: peca.origem || '' }),
    estado: criar('textarea', { value: peca.estado || '', rows: 4 }),
    historia: criar('textarea', { value: (peca.historia || []).join('\n\n'), rows: 8 }),
  };
  acompanharNome(campos, peca);
  return campos;
}

/** O nome completo segue marca, modelo e acabamento até alguém escrever nele. */
function acompanharNome({ marca, modelo, sub, nome }, peca) {
  let automatico = peca.nome === nomeCompleto(peca);
  nome.addEventListener('input', () => { automatico = false; });
  for (const entrada of [marca, modelo, sub]) {
    entrada.addEventListener('input', () => {
      if (!automatico) return;
      nome.value = nomeCompleto({ marca: marca.value.trim(), modelo: modelo.value.trim(), sub: sub.value.trim() });
    });
  }
}

function editorDeItens(peca, aoMexer) {
  const grupos = peca.ficha?.length ? peca.ficha : [{ grupo: 'Geral', linhas: [] }];

  function item(grupo, { k, v, fabrica } = { k: '', v: '' }) {
    const linha = criar('div', { 'data-g': grupo, 'data-fab': fabrica ? '1' : '' },
      criar('input', { value: k, list: 'itens', placeholder: 'Ex.: Captadores', 'aria-label': 'Item' }),
      criar('input', { value: v || '', placeholder: 'Ex.: 3 single coils', 'aria-label': 'Valor' }),
      criar('button', {
        type: 'button',
        textContent: '×',
        'aria-label': 'Tirar este item',
        onclick: () => {
          linha.remove();
          aoMexer();
        },
      }));
    return linha;
  }

  const elemento = criar('div', { class: 'itens' }, grupos.map(({ grupo, linhas }) => [
    grupos.length > 1 && criar('b', { textContent: grupo }),
    ...linhas.map(linha => item(grupo, linha)),
  ]).flat());

  return {
    elemento,
    acrescentar() {
      const novo = item(grupos.at(-1).grupo);
      elemento.append(novo);
      $('input', novo).focus();
    },
    ler() {
      const lidos = new Map();
      for (const linha of $$('div', elemento)) {
        const [k, v] = $$('input', linha).map(entrada => entrada.value);
        const { g: grupo, fab } = linha.dataset;
        if (k.trim()) lidos.set(grupo, [...(lidos.get(grupo) || []), { k, v, fabrica: fab === '1' }]);
      }
      return [...lidos].map(([grupo, linhas]) => ({ grupo, linhas }));
    },
  };
}

function editorDeRecorte(peca, familia) {
  const amostra = criar('i', {}, miniatura(peca));

  async function enviar({ target }) {
    const [arquivo] = target.files;
    target.value = '';
    if (!arquivo) return;
    const enviado = await tentar(async () =>
      pedir('recorte', { codigo: peca.codigo, ...await prepararRecorte(arquivo, peca.categoria) }));
    if (!enviado) return;
    if (!temRecorte(peca)) estoque.recortes.push(peca.codigo.toLowerCase());
    marcarTroca(peca);
    amostra.replaceChildren(miniatura(peca));
    recado('Foto sem fundo guardada.');
  }

  return criar('div', { class: 'cor' }, amostra, criar('div', {},
    familia && campo('Cor no filtro do catálogo', familia),
    criar('p', { class: 'dica', textContent: 'Com um PNG sem fundo, a peça entra na parede solta, como as outras. No iPhone, segure o dedo sobre a guitarra na foto e escolha Compartilhar para salvar só ela.' }),
    criar('label', { class: 'leve', style: 'display:inline-flex;align-items:center;position:relative;cursor:pointer' },
      'Pôr foto sem fundo',
      criar('input', {
        type: 'file',
        accept: 'image/png,image/webp',
        style: 'position:absolute;inset:0;opacity:0;width:100%;cursor:pointer',
        oninput: evento => evento.stopPropagation(),
        onchange: enviar,
      }))));
}

export function editar(peca) {
  const janela = $('#ficha');
  const form = $('#f-peca');
  let mudou = false;
  const marcarMudanca = () => { mudou = true; };

  const campos = camposDeTexto(peca);
  const entrega = escolhaDePrazo(peca);
  const largura = peca.categoria === 'pedais' && criar('input', { inputMode: 'numeric', placeholder: 'em milímetros' });
  const familia = ehGuitarra(peca) && escolha([['', 'Escolha'], ...FAMILIAS.map(nome => [nome, nome])], familiaDa(peca));
  const fotos = editorDeFotos(peca, marcarMudanca);
  const itens = editorDeItens(peca, marcarMudanca);

  async function salvar({ target }) {
    const textos = Object.fromEntries(Object.entries(campos).map(([nome, entrada]) => [nome, entrada.value]));
    const salvo = await tentar(() => pedir('salvar', {
      codigo: peca.codigo,
      campos: {
        ...textos,
        preco: lerPreco(textos.preco),
        fotos: fotos.nomes(),
        entrega: Number(entrega.value),
        ficha: itens.ler(),
      },
      familia: familia && familia.value !== familiaDa(peca) ? familia.value : undefined,
      largura: largura ? largura.value : undefined,
    }), target);
    if (!salvo) return;
    mudou = false;
    janela.close();
    await recarregar();
    recado('Salvo. Para ir ao ar, clique em Publicar.');
  }

  function sair() {
    if (mudou && !confirm('Sair sem salvar o que você mudou?')) return;
    mudou = false;
    janela.close();
    avisarMudanca();
  }

  form.replaceChildren(
    cabecalho(peca.nome, sair),
    criar('div', { class: 'corpo' },
      parte('Fotos', fotos.elemento, criar('p', { class: 'dica', textContent: 'Arraste para mudar a ordem. A primeira é a principal.' })),
      parte('O básico', criar('div', { class: 'grade' },
        campo('Marca', campos.marca),
        campo('Modelo', campos.modelo),
        campo('Acabamento ou versão', campos.sub, 'Ex.: Sunburst, Fiesta Red Relic'),
        campo('Preço', campos.preco, 'Vazio mostra “Preço no WhatsApp”. O valor do Pix é calculado sozinho.'),
        campo('Ano', campos.ano),
        campo('País de origem', campos.origem),
        campo('Entrega', entrega),
        largura && campo('Largura do pedal', largura, 'Em milímetros. É o tamanho dele no montador de pedalboard.'),
        campo('Nome completo', campos.nome, 'É o que aparece no Google e no WhatsApp.', true))),
      parte('Estado', campo('Como ela está?', campos.estado, 'Conte as marcas de uso, as peças trocadas, os consertos e o que acompanha (case, certificado). Se ficar vazio, não aparece no site.')),
      parte('Texto', campo('Sobre a peça', campos.historia, 'Deixe uma linha em branco entre os parágrafos.')),
      parte('Ficha técnica', itens.elemento, botao('Pôr mais um item', itens.acrescentar, 'lk')),
      parte('Foto sem fundo', editorDeRecorte(peca, familia))),
    criar('div', { class: 'pe' },
      botao('Salvar', salvar),
      criar('a', { class: 'lk', href: `/produto/${peca.slug}.html`, target: 'site', textContent: 'Ver a página' }),
      botao(ehGuitarra(peca) ? 'Marcar como vendida' : 'Marcar como vendido', ({ target }) => marcarVendida(peca, target), 'leve fim')));

  form.oninput = marcarMudanca;
  form.onkeydown = evento => {
    if (evento.key === 'Enter' && evento.target.tagName === 'INPUT') evento.preventDefault();
  };
  janela.oncancel = evento => {
    evento.preventDefault();
    sair();
  };
  if (!janela.open) janela.showModal();
  janela.scrollTop = 0;
}
