import { esc, lista } from './html.mjs';

// Título de cartaz: quebra o texto em linhas e dá a cada uma o tamanho que enche a coluna inteira.

const LARGURA_CHEIA = 99.4;
const LARGURA_DA_SOMBRA = .056;
const LARGURA_DESCONHECIDA = .7;
const INSEPARAVEIS = /^(les paul|chet atkins|custom shop|michael angelo|hollow body|tone box|high voltage)$/i;

const temAcento = texto => /[áàâãéêíóôõúü]/i.test(texto);
const temPontaParaBaixo = texto => /[çq,]/i.test(texto);
const alturaDaLinha = texto => .9 + (temAcento(texto) ? .17 : 0) + (temPontaParaBaixo(texto) ? .13 : 0);
const somar = (itens, valor) => itens.reduce((total, item) => total + valor(item), 0);

function larguraDoTexto(texto, letras) {
  const maiusculas = [...texto.toUpperCase()];
  return somar(maiusculas, letra => letras.r[letra] ?? LARGURA_DESCONHECIDA)
    + (letras.ini[maiusculas[0]] ?? 0)
    + (letras.fim[maiusculas.at(-1)] ?? 0);
}

const nomesPartidos = linhas => linhas.slice(1).filter((linha, i) => {
  const ultima = linhas[i].texto.split(' ').at(-1);
  const primeira = linha.texto.split(' ')[0];
  return INSEPARAVEIS.test(`${ultima} ${primeira}`);
}).length;

function defeito(linhas, alturaDesejada) {
  const tamanhos = linhas.map(linha => linha.tamanho);
  const altura = somar(linhas, linha => linha.tamanho / 100 * alturaDaLinha(linha.texto));
  const vazio = somar(linhas, linha => Math.max(0, 1 - linha.preenchida));
  const desigualdade = Math.max(0, Math.max(...tamanhos) / Math.min(...tamanhos) - 2.2);
  return Math.abs(altura - alturaDesejada) * 2 + vazio * 2.5 + desigualdade * .5 + nomesPartidos(linhas) * .4;
}

function* quebras(palavras, maximo) {
  if (!palavras.length) yield [];
  if (!maximo) return;
  for (let corte = maximo === 1 ? palavras.length : 1; corte && corte <= palavras.length; corte++) {
    const linha = palavras.slice(0, corte).join(' ');
    for (const resto of quebras(palavras.slice(corte), maximo - 1)) yield [linha, ...resto];
  }
}

function melhorQuebra(texto, letras, { altura, linhas: maximo, teto }) {
  let melhor = { nota: Infinity };
  for (const quebra of quebras(texto.split(/\s+/).filter(Boolean), maximo)) {
    const linhas = quebra.map(linha => {
      const cheia = LARGURA_CHEIA / (larguraDoTexto(linha, letras) + LARGURA_DA_SOMBRA);
      const tamanho = Math.min(teto, cheia);
      return { texto: linha, tamanho, preenchida: tamanho / cheia };
    });
    const nota = defeito(linhas, altura);
    if (nota < melhor.nota) melhor = { nota, linhas };
  }
  return melhor.linhas;
}

const verLinha = ({ texto, tamanho }) => {
  const classes = `ln${temAcento(texto) ? ' ac' : ''}${temPontaParaBaixo(texto) ? ' ced' : ''}`;
  return `<span class="${classes}" style="--t:${tamanho.toFixed(2)}cqw">${esc(texto)} </span>`;
};

/** `altura` é a do bloco em relação à largura; `teto`, a maior letra em % da largura; `alturaNoCelular` cria uma segunda quebra. */
export function cartaz(letras, tag, texto, { altura = .5, linhas = 4, teto = 19, alturaNoCelular, id } = {}) {
  const quebrar = opcoes => lista(melhorQuebra(texto, letras, { teto, ...opcoes }), verLinha);
  const largo = quebrar({ altura, linhas });
  const conteudo = alturaNoCelular
    ? `<span class="lar">${largo}</span><span class="cel">${quebrar({ altura: alturaNoCelular, linhas: 4 })}</span>`
    : largo;
  return `<${tag} class="cartaz"${id ? ` id="${id}"` : ''}>${conteudo}</${tag}>`;
}
