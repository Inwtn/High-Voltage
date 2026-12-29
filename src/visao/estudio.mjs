import { precoDe } from './formato.mjs';
import { esc, lista } from './html.mjs';

const CELULAR = '(max-width: 699px)';
const VISTAS = {
  pc: { larguras: [1600, 2560, 3840], medida: 'max(100vw, calc(178svh - 130px))', midia: '(min-width: 700px)' },
  cel: { larguras: [900, 1440], medida: '100vw', midia: CELULAR },
};

/* Onde cada instrumento está na cena [esquerda, topo, direita, base], em fração da imagem, e a que distância da câmera.
   Os valores saem do render: cena nova, valores novos. */
const PONTOS = [
  { codigo: 'HVG-0047', distancia: 6.4, pc: [.4265, .251, .4963, .5163], cel: [.0931, .2831, .2458, .5244] },
  { codigo: 'HVG-0002', distancia: 6.4, pc: [.5331, .2433, .5966, .5164], cel: [.3238, .2761, .4606, .5245] },
  { codigo: 'HVG-0023', distancia: 6.4, pc: [.636, .2525, .687, .5163], cel: [.5465, .2845, .6551, .5245] },
  { codigo: 'HVG-0046', distancia: 6.4, pc: [.74, .246, .7994, .5164], cel: [.7708, .2785, .897, .5245] },
  { grupo: 'Amplificadores', url: 'catalogo.html?cat=amplificadores', distancia: 5.75, chao: true, pc: [.3941, .5646, .6908, .8994], cel: [.0021, .5683, .6414, .8726] },
  { grupo: 'Pedais', url: 'catalogo.html?cat=pedais', distancia: 5.75, chao: true, pc: [.7978, .5168, 1, .9192] },
  { codigo: 'HVG-0037', distancia: 4.7, chao: true, pc: [.7236, .5693, .8293, 1], cel: [.6472, .572, .8636, .9652] },
];

const srcset = nome => lista(VISTAS[nome].larguras, largura => `estudio/${nome}-${largura}.webp ${largura}w`, ', ');

const preload = nome =>
  `<link rel="preload" as="image" imagesrcset="${srcset(nome)}" imagesizes="${VISTAS[nome].medida}" media="${VISTAS[nome].midia}" fetchpriority="high">`;

export const adiantarEstudio = () => preload('cel') + preload('pc');

function caixa(prefixo, [esquerda, topo, direita, base]) {
  const lados = { x: esquerda, y: topo, l: direita - esquerda, a: base - topo };
  return lista(Object.entries(lados), ([lado, valor]) => `--${prefixo}${lado}:${(valor * 100).toFixed(2)}%`, ';');
}

function ponto({ codigo, grupo, url, distancia, chao, pc, cel }, achar) {
  const peca = codigo && achar(codigo);
  if (codigo && !peca) return '';
  const [nome, detalhe, destino] = peca ? [`${peca.marca} ${peca.modelo}`, precoDe(peca), peca.url] : [grupo, 'Ver todos', url];
  const classe = `ponto${cel ? '' : ' ponto--largo'}${chao ? ' ponto--chao' : ''}`;
  const lugar = [caixa('', pc), cel && caixa('c', cel)].filter(Boolean).join(';');
  return `<a class="${classe}" href="${destino}" data-distancia="${distancia}" style="${lugar}"><span><b>${esc(nome)}</b> ${detalhe}</span></a>`;
}

/** A cena do topo: a imagem, a tela que dá movimento a ela e um link em cima de cada instrumento. */
export const cenaDoEstudio = ({ achar }) => `<div class="estudio__quadro"><div class="estudio__cena"><picture><source media="${CELULAR}" srcset="${srcset('cel')}" sizes="${VISTAS.cel.medida}" width="1440" height="1920"><img src="estudio/pc-1600.webp" srcset="${srcset('pc')}" sizes="${VISTAS.pc.medida}" width="3840" height="2160" fetchpriority="high" alt="Estúdio com quatro guitarras na parede de madeira, letreiro vermelho da High Voltage, amplificadores Marshall e Orange e uma Les Paul no suporte"></picture><canvas aria-hidden="true"></canvas>
${lista(PONTOS, item => ponto(item, achar), '\n')}</div></div>`;
