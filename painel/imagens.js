import { criar } from '/modulos/dom.js';

// O próprio navegador diminui e converte as fotos antes de enviar.

const LADO_MAXIMO = 1600;
const ALTURA_PEQUENA = 640;
const QUALIDADE = { foto: .84, fotoPequena: .76, recortePequeno: .8 };
const OPACIDADE_MINIMA = 20;
const VAZIO_MINIMO = .04;

async function abrir(arquivo) {
  try {
    return await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`Não consegui abrir "${arquivo.name}". Se veio do iPhone em HEIC, salve como JPG e tente de novo.`);
  }
}

function reduzir(imagem, escala, { x, y, largura, altura } = { x: 0, y: 0, largura: imagem.width, altura: imagem.height }) {
  const tela = criar('canvas', {
    width: Math.max(1, Math.round(largura * escala)),
    height: Math.max(1, Math.round(altura * escala)),
  });
  const pincel = tela.getContext('2d');
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(imagem, x, y, largura, altura, 0, 0, tela.width, tela.height);
  return tela;
}

async function paraBase64(tela, qualidade) {
  const imagem = await new Promise(resolver => tela.toBlob(resolver, 'image/webp', qualidade));
  if (imagem?.type !== 'image/webp') throw new Error('Este navegador não converte fotos. Abra o painel no Chrome ou no Edge.');
  const bytes = new Uint8Array(await imagem.arrayBuffer());
  let texto = '';
  for (let i = 0; i < bytes.length; i += 32768) texto += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(texto);
}

const escalaMaxima = ({ width, height }) => Math.min(1, LADO_MAXIMO / Math.max(width, height));

export async function prepararFoto(arquivo) {
  const imagem = await abrir(arquivo);
  return {
    grande: await paraBase64(reduzir(imagem, escalaMaxima(imagem)), QUALIDADE.foto),
    pequena: await paraBase64(reduzir(imagem, Math.min(1, ALTURA_PEQUENA / imagem.height)), QUALIDADE.fotoPequena),
  };
}

/** Acha onde está a peça e a cor dela, em que os tons vivos pesam mais. */
function analisar(tela) {
  const { width: largura, height: altura } = tela;
  const pixels = tela.getContext('2d').getImageData(0, 0, largura, altura).data;
  const borda = { esquerda: largura, direita: 0, topo: altura, base: 0 };
  const soma = [0, 0, 0];
  let pesos = 0;
  let vazios = 0;

  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const i = (y * largura + x) * 4;
      if (pixels[i + 3] < OPACIDADE_MINIMA) {
        vazios++;
        continue;
      }
      borda.esquerda = Math.min(borda.esquerda, x);
      borda.direita = Math.max(borda.direita, x);
      borda.topo = Math.min(borda.topo, y);
      borda.base = Math.max(borda.base, y);
      const maior = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
      const menor = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
      const peso = ((maior - menor) / 255) ** 1.5 * maior / 255 + .01;
      for (let cor = 0; cor < 3; cor++) soma[cor] += pixels[i + cor] * peso;
      pesos += peso;
    }
  }
  if (vazios < largura * altura * VAZIO_MINIMO || borda.direita <= borda.esquerda) {
    throw new Error('Essa imagem ainda tem fundo. Ela precisa ser um PNG só com a peça.');
  }
  return {
    area: {
      x: borda.esquerda,
      y: borda.topo,
      largura: borda.direita - borda.esquerda + 1,
      altura: borda.base - borda.topo + 1,
    },
    rgb: soma.map(valor => Math.round(valor / pesos)),
  };
}

function escalasDoRecorte(categoria, { largura, altura }) {
  if (categoria === 'guitarras') return [1100 / altura, 460 / altura];
  return [900 / largura, (categoria === 'pedais' ? 300 : 420) / largura];
}

export async function prepararRecorte(arquivo, categoria) {
  const imagem = await abrir(arquivo);
  const tela = reduzir(imagem, escalaMaxima(imagem));
  const { area, rgb } = analisar(tela);
  const [grande, pequena] = escalasDoRecorte(categoria, area).map(escala => reduzir(tela, Math.min(1, escala), area));
  return {
    grande: await paraBase64(grande, QUALIDADE.foto),
    pequena: await paraBase64(pequena, QUALIDADE.recortePequeno),
    w: pequena.width,
    h: pequena.height,
    rgb,
  };
}
