import { $, criar, esperar } from '/modulos/dom.js';
import { pedir } from './api.js';
import { botao, cabecalho, campo, recado, tentar } from './componentes.js';
import { recarregar } from './estoque.js';

const INTERVALO = 700;

const janela = $('#pub');
const form = $('#f-pub');
const paragrafo = (texto, classe) => criar('p', { ...(classe && { class: classe }), textContent: texto });
const barra = () => criar('div', { class: 'anda' });

const listaDeMudancas = (titulo, mudancas = []) => mudancas.length > 0 && [
  criar('h2', { textContent: titulo }),
  criar('ul', {}, mudancas.map(texto => criar('li', { textContent: texto }))),
];

function mostrar(titulo, corpo, acoes = []) {
  form.replaceChildren(
    cabecalho(titulo, () => janela.close()),
    criar('div', { class: 'corpo' }, criar('section', { class: 'parte' }, ...corpo)),
    criar('div', { class: 'pe' }, ...acoes));
}

const mostrarFalha = motivo => mostrar(
  'Não publicou',
  [paragrafo(motivo, 'falha'), paragrafo('Nada do que você salvou aqui se perdeu.')],
  [botao('Tentar de novo', conferir), botao('Trocar o endereço', escolherDestino, 'leve')]);

/** Um botão que pede algo ao servidor e, se der certo, segue para a próxima tela. */
const botaoDeEnvio = (texto, rota, dados, seguir) => botao(texto, async ({ target }) => {
  if (await tentar(() => pedir(rota, dados()), target)) seguir();
});

async function escolherDestino() {
  const { repo } = await pedir('publicacao');
  const endereco = criar('input', { value: repo || '', placeholder: 'https://github.com/conta/nome-do-site' });
  mostrar(
    'Para onde vai o site',
    [campo('Endereço do repositório no GitHub', endereco, 'É onde o site fica guardado. Para testar sem mexer no site da loja, use um repositório seu.')],
    [botaoDeEnvio('Continuar', 'destino', () => ({ repo: endereco.value.trim() }), conferir)]);
}

const mostrarVolta = () => mostrar(
  'Voltar ao site antigo',
  [paragrafo('As páginas antigas voltam ao ar com o estoque de hoje. O que você fez aqui continua salvo neste computador.')],
  [botaoDeEnvio('Voltar ao antigo', 'voltar-antigo', () => ({}), acompanhar), botao('Deixar como está', conferir, 'leve')]);

function mostrarConferencia({ repo, ultima }, { primeira, vazio, temPainel, endereco, veio, vai }) {
  const publicar = botaoDeEnvio('Pôr no ar', 'publicar', () => ({}), acompanhar);
  const corpo = [];

  if (vazio) {
    corpo.push(paragrafo('Esse repositório está vazio. O site inteiro vai ser enviado para ele.'));
  } else if (primeira) {
    const combinado = criar('input', { type: 'checkbox' });
    publicar.disabled = true;
    combinado.onchange = () => { publicar.disabled = !combinado.checked; };
    corpo.push(
      paragrafo(`O site que está em ${endereco || 'no ar'} sai e entra este no lugar. Uma cópia do antigo fica guardada, e dá para voltar.`),
      temPainel && paragrafo('O painel que a loja já usa em /admin/, os orçamentos e as etiquetas com QR Code continuam funcionando.'),
      criar('label', { class: 'sim' }, combinado, 'Já combinei a troca com a loja.'));
  }
  corpo.push(listaDeMudancas('Vem do painel do site', veio), listaDeMudancas('Vai deste computador', vai));
  if (!veio.length && !vai.length && !primeira) {
    corpo.push(paragrafo('Nenhuma peça mudou desde a última vez. Se você mexeu na aba Loja, nas cores ou no texto de estado, publique para isso ir ao ar.'));
  }
  corpo.push(paragrafo(`Vai para ${repo.replace('https://', '')}.`, 'dica'));

  mostrar('Publicar', corpo, [
    publicar,
    botao('Trocar o endereço', escolherDestino, 'leve'),
    ultima && botao('Voltar ao site antigo', mostrarVolta, 'lk fim'),
  ]);
}

async function conferir() {
  const situacao = await pedir('publicacao');
  if (situacao.fazendo) return acompanhar();
  if (!situacao.repo) return escolherDestino();
  mostrar('Publicar', [paragrafo('Vendo o que mudou…'), barra()]);
  try {
    const mudancas = await pedir('conferir', {});
    if (janela.open) mostrarConferencia(situacao, mudancas);
  } catch (erro) {
    mostrarFalha(erro.message);
  }
}

async function esperarFim(aoAndar) {
  for (;;) {
    const situacao = await pedir('publicacao');
    if (!situacao.fazendo) return situacao;
    aoAndar(`${situacao.passo}…`);
    await esperar(INTERVALO);
  }
}

async function acompanhar() {
  const passo = paragrafo('');
  mostrar('Publicando', [
    passo,
    barra(),
    paragrafo('Pode fechar esta parte e continuar usando o painel. Só não feche a janela preta.', 'dica'),
  ]);
  let situacao;
  try {
    situacao = await esperarFim(texto => { passo.textContent = texto; });
  } catch (erro) {
    return mostrarFalha(erro.message);
  }
  await recarregar();
  mostrarFim(situacao);
}

function mostrarFim({ erro, fim }) {
  const { voltou, noAr, veio, endereco } = fim || {};
  const avisarSeFechada = (texto, opcoes) => {
    if (!janela.open) recado(texto, opcoes);
  };
  if (erro) {
    avisarSeFechada(erro, { erro: true });
    return mostrarFalha(erro);
  }
  avisarSeFechada(voltou ? 'O site antigo voltou.' : 'Site publicado.');
  if (voltou) {
    return mostrar('O site antigo voltou', [paragrafo('O GitHub leva um ou dois minutos para trocar as páginas.')]);
  }
  mostrar(noAr ? 'No ar' : 'Enviado', [
    paragrafo(noAr
      ? 'O site já está mostrando o que você publicou.'
      : 'O GitHub recebeu e ainda está trocando as páginas. Abra o site daqui a alguns minutos.'),
    listaDeMudancas('Veio do painel do site', veio),
  ], [
    endereco && criar('a', { class: 'lk', href: endereco, target: '_blank', rel: 'noopener', textContent: 'Abrir o site' }),
  ]);
}

export function abrirPublicacao() {
  janela.showModal();
  conferir();
}
