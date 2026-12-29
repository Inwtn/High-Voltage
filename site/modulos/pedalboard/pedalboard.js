import { $, $$, criar } from '../dom.js';
import { calmo, linkDoWhatsapp, loja, reais } from '../base.js';
import { desenharCabos } from './cabos.js';
import { Prancha } from './prancha.js';

const PASSO_DAS_SETAS = 10;
const SETAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const pedais = JSON.parse($('#pedais').textContent);
const prancha = new Prancha(pedais);
const mesa = $('#prancha');
const cabos = $('#cabos');
const soma = $('#soma');
const prateleira = $('#prat');

const mostrarCabos = opcoes => desenharCabos(cabos, prancha, opcoes);
const avisar = texto => { soma.textContent = texto; };

function mostrarSoma(quantos, total) {
  if (!quantos) return avisar('Nenhum pedal no board');
  const semPreco = prancha.postos.filter(posto => !prancha.pedalDe(posto).p).length;
  const detalhe = [
    total && `${reais(total * (1 - loja.descontoPix))} no Pix`,
    semPreco && `${semPreco} com preço no WhatsApp`,
  ].filter(Boolean).join(', mais ');
  soma.replaceChildren(
    `${quantos} ${quantos === 1 ? 'pedal' : 'pedais'}${total ? `, ${reais(total)}` : ''}`,
    criar('small', { textContent: detalhe }));
}

function mensagem(total) {
  const linhas = prancha.naOrdemDoSinal().map((posto, i) => {
    const { n: nome, c: codigo, p: preco } = prancha.pedalDe(posto);
    return `${i + 1}. ${nome} (${codigo})${preco ? ` ${reais(preco)}` : ', qual é o preço?'}`;
  });
  return [
    'Olá, High Voltage! Montei este pedalboard no site, na ordem do sinal:',
    '',
    ...linhas,
    '',
    total ? `Soma dos que têm preço: ${reais(total)}` : '',
  ].join('\n').trim();
}

function atualizarResumo() {
  const quantos = prancha.postos.length;
  const total = prancha.postos.reduce((parcial, posto) => parcial + prancha.pedalDe(posto).p, 0);
  mostrarSoma(quantos, total);
  $('#enviar').hidden = !quantos;
  $('#enviar').href = linkDoWhatsapp(mensagem(total));
  $('#dica').hidden = quantos > 0;
  $$('button', prateleira).forEach(botao => {
    const posto = prancha.tem(botao.dataset.c);
    botao.classList.toggle('posto', posto);
    botao.setAttribute('aria-pressed', posto);
  });
}

function posicionar(elemento, posto) {
  const [largura, altura] = prancha.medidas;
  const porcento = (parte, todo) => `${parte / todo * 100}%`;
  elemento.style.cssText = `left:${porcento(posto.x, largura)};top:${porcento(posto.y, altura)};width:${porcento(prancha.pedalDe(posto).mm, largura)}`;
}

function concluirMovimento() {
  mostrarCabos();
  atualizarResumo();
  prancha.guardar();
}

function ligarArraste(elemento, posto) {
  let inicio = null;

  elemento.addEventListener('pointerdown', evento => {
    inicio = { x: evento.clientX, y: evento.clientY, posto: { ...posto } };
    elemento.setPointerCapture(evento.pointerId);
    $$('.ativo', mesa).forEach(ativo => ativo.classList.remove('ativo'));
    elemento.classList.add('pega', 'ativo');
  });

  elemento.addEventListener('pointermove', evento => {
    if (!inicio) return;
    const milimetrosPorPixel = prancha.medidas[0] / mesa.clientWidth;
    posto.x = inicio.posto.x + (evento.clientX - inicio.x) * milimetrosPorPixel;
    posto.y = inicio.posto.y + (evento.clientY - inicio.y) * milimetrosPorPixel;
    prancha.manterDentro(posto);
    posicionar(elemento, posto);
    elemento.classList.toggle('choque', !prancha.estaLivre(posto));
    mostrarCabos();
  });

  const soltar = () => {
    if (!inicio) return;
    if (!prancha.estaLivre(posto)) Object.assign(posto, inicio.posto);
    posicionar(elemento, posto);
    inicio = null;
    elemento.classList.remove('pega', 'choque');
    concluirMovimento();
  };
  elemento.addEventListener('pointerup', soltar);
  elemento.addEventListener('pointercancel', soltar);
}

function ligarTeclado(elemento, posto) {
  elemento.addEventListener('keydown', evento => {
    if (evento.target !== elemento) return;
    const apagar = evento.key === 'Delete' || evento.key === 'Backspace';
    const seta = SETAS[evento.key];
    if (!apagar && !seta) return;
    evento.preventDefault();
    if (apagar) return tirar(posto.c);
    const anterior = { ...posto };
    posto.x += seta[0] * PASSO_DAS_SETAS;
    posto.y += seta[1] * PASSO_DAS_SETAS;
    prancha.manterDentro(posto);
    if (!prancha.estaLivre(posto)) Object.assign(posto, anterior);
    posicionar(elemento, posto);
    concluirMovimento();
  });
}

function pedalNaMesa(posto) {
  const { n: nome, i: imagem } = prancha.pedalDe(posto);
  const fechar = criar('button', {
    type: 'button',
    class: 'ped__x',
    textContent: '×',
    'aria-label': `Tirar ${nome}`,
    onclick: () => tirar(posto.c),
    onpointerdown: evento => evento.stopPropagation(),
  });
  const elemento = criar('div', {
    class: 'ped',
    tabIndex: 0,
    role: 'group',
    'aria-label': `${nome}. Setas movem, Delete tira.`,
    'data-c': posto.c,
  }, criar('img', { src: imagem, alt: '', draggable: false }), fechar);
  posicionar(elemento, posto);
  ligarArraste(elemento, posto);
  ligarTeclado(elemento, posto);
  return elemento;
}

const pousar = imagem => imagem.animate([
  { transform: 'translateY(-46px) scale(1.12)', opacity: 0 },
  { transform: 'translateY(3px)', opacity: 1, offset: .75 },
  { transform: 'none' },
], { duration: 300, easing: 'cubic-bezier(.3,0,.3,1)' });

function desenhar(novo) {
  const [largura, altura] = prancha.medidas;
  mesa.style.aspectRatio = `${largura}/${altura}`;
  mesa.style.maxWidth = `min(100%, calc((100svh - 300px) * ${largura / altura}), ${largura * 1.7}px)`;
  $$('.ped', mesa).forEach(elemento => elemento.remove());
  mesa.append(...prancha.postos.map(pedalNaMesa));
  if (novo && !calmo) pousar($('img', mesa.lastElementChild));
  mostrarCabos({ animar: Boolean(novo) });
  atualizarResumo();
  prancha.guardar();
}

function tirar(codigo) {
  prancha.tirar(codigo);
  desenhar();
}

function alternar(codigo) {
  if (prancha.tem(codigo)) return tirar(codigo);
  if (prancha.por(codigo)) desenhar(codigo);
  else avisar('Não cabe mais nesse tamanho. Escolha um board maior ou tire um pedal.');
}

function mudarTamanho(tamanho) {
  const fora = prancha.mudarTamanho(tamanho);
  desenhar();
  if (fora) avisar(`${fora} ${fora === 1 ? 'pedal não coube e voltou' : 'pedais não couberam e voltaram'} para a prateleira.`);
}

function efeitos() {
  const quantos = efeito => pedais.filter(pedal => pedal.f === efeito).length;
  return [...new Set(pedais.map(pedal => pedal.f))]
    .sort((a, b) => (a === 'Outros') - (b === 'Outros') || quantos(b) - quantos(a));
}

function abaDeEfeito(efeito) {
  const onchange = () => $$('li', prateleira).forEach(item => {
    item.hidden = efeito && item.dataset.f !== efeito;
  });
  const opcao = criar('input', { type: 'radio', name: 'ef', value: efeito, checked: !efeito, onchange });
  return criar('label', {}, opcao, criar('span', { textContent: efeito || 'Todos' }));
}

function pedalNaPrateleira({ c: codigo, f: efeito, i: imagem, n: nome, p: preco }) {
  const onclick = () => alternar(codigo);
  return criar('li', { 'data-f': efeito }, criar('button', { type: 'button', 'data-c': codigo, onclick },
    criar('img', { loading: 'lazy', alt: '', src: imagem }),
    criar('b', { textContent: nome.replace(/\//g, '/\u200b') }),
    criar('span', { textContent: preco ? reais(preco) : 'Preço no WhatsApp' })));
}

$$('input[name=tam]').forEach(opcao => {
  opcao.checked = opcao.value === prancha.tamanho;
  opcao.addEventListener('change', () => mudarTamanho(opcao.value));
});
$('#limpar').addEventListener('click', () => {
  prancha.esvaziar();
  desenhar();
});
$('#efeitos').append(...['', ...efeitos()].map(abaDeEfeito));
prateleira.append(...[...pedais].sort((a, b) => Boolean(b.p) - Boolean(a.p)).map(pedalNaPrateleira));
desenhar();
