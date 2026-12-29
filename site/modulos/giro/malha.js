// malha.bin: um cabeçalho, 20 bytes por vértice e 2 por índice, tudo em gzip.

const BYTES_POR_VERTICE = 20;
const CABECALHO_ANTIGO = 16;
const CABECALHO_COMPLETO = 44;
const VERSAO_COMPLETA = 'E'.charCodeAt(0);
const SEM_VERSO = 1;
const COMPACTADA = 2;

// a primeira guitarra foi feita antes de o arquivo trazer estes valores
const PRIMEIRA_GUITARRA = { pivo: [-.5, -400, 0], alturaDaFoto: 1073.6, distancia: 3600, desvioX: 0, desvioY: 0, semVerso: false };

const pares = (bytes, inicio, quantos) => i => bytes[inicio + i] | bytes[inicio + quantos + i] << 8;

/** Colunas separadas, com cada valor guardado como diferença do anterior. */
function descompactar(dados, vertices, indices) {
  const saida = new Uint8Array(vertices * BYTES_POR_VERTICE + indices * 2);
  const escrita = new DataView(saida.buffer);
  let lido = 0;

  for (let campo = 0; campo < 5; campo++, lido += vertices * 2) {
    const ler = pares(dados, lido, vertices);
    for (let i = 0, valor = 0; i < vertices; i++) {
      const diferenca = ler(i);
      valor = (valor + ((diferenca >> 1) ^ -(diferenca & 1))) & 65535;
      escrita.setUint16(i * BYTES_POR_VERTICE + campo * 2, valor, true);
    }
  }
  for (let campo = 10; campo < BYTES_POR_VERTICE; campo++, lido += vertices) {
    for (let i = 0, valor = 0; i < vertices; i++) {
      valor = (valor + dados[lido + i]) & 255;
      saida[i * BYTES_POR_VERTICE + campo] = valor;
    }
  }
  const ler = pares(dados, lido, indices);
  for (let i = 0, maior = 0; i < indices; i++) {
    const indice = maior - ler(i);
    escrita.setUint16(vertices * BYTES_POR_VERTICE + i * 2, indice, true);
    if (indice === maior) maior++;
  }
  return saida;
}

export function lerMalha(arquivo) {
  const cabecalho = new DataView(arquivo);
  const vertices = cabecalho.getUint32(4, true);
  const totalDeIndices = cabecalho.getUint32(8, true);
  const completa = cabecalho.getUint8(3) === VERSAO_COMPLETA;
  const marcas = completa ? cabecalho.getUint32(36, true) : 0;
  let dados = new Uint8Array(arquivo, completa ? CABECALHO_COMPLETO : CABECALHO_ANTIGO);
  if (marcas & COMPACTADA) dados = descompactar(dados, vertices, totalDeIndices);
  const fimDosVertices = vertices * BYTES_POR_VERTICE;

  return {
    vertices: dados.subarray(0, fimDosVertices),
    indices: dados.subarray(fimDosVertices, fimDosVertices + totalDeIndices * 2),
    totalDeIndices,
    escala: cabecalho.getUint32(12, true),
    ...(completa ? {
      pivo: [0, 0, 0],
      desvioX: cabecalho.getFloat32(16, true),
      desvioY: cabecalho.getFloat32(20, true),
      alturaDaFoto: cabecalho.getFloat32(24, true),
      distancia: cabecalho.getFloat32(28, true),
      semVerso: Boolean(marcas & SEM_VERSO),
    } : PRIMEIRA_GUITARRA),
  };
}
