import fs from 'node:fs';
import path from 'node:path';
import { existe, lerJson } from './arquivos.mjs';
import { medidaWebp, volumeSemVerso } from './imagens.mjs';
import { ehFotoDeReferencia, nomeDaFoto } from './peca.mjs';

const GUITARRAS_POR_FILA = 9;
const LARGURA_PADRAO_DO_PEDAL = 75;
const CODIGO_DE_ETIQUETA = /^HV[A-Z]-\d+$/;
const ORDEM_DAS_CATEGORIAS = ['guitarras', 'amplificadores', 'pedais', 'acessorios'];

const PAISES = {
  EUA: 'Estados Unidos',
  Coreia: 'Coreia do Sul',
  'Brasil (Londrina, PR)': 'Brasil',
  'Reino Unido': 'Inglaterra',
};

const EFEITOS = {
  Overdrive: 'Drive',
  Drive: 'Drive',
  'Overdrive e distorção': 'Drive',
  'Overdrive + Distorção': 'Drive',
  'Saturação e doubletracker': 'Drive',
  'Distorção': 'Distorção',
  Fuzz: 'Fuzz',
  Booster: 'Boost',
  'Boost duplo': 'Boost',
  Delay: 'Delay',
  Reverb: 'Reverb',
  Chorus: 'Modulação',
  'Chorus e vibrato': 'Modulação',
  Tremolo: 'Modulação',
  Flanger: 'Modulação',
  'Phaser / Tremolo': 'Modulação',
  Phaser: 'Modulação',
  Vibe: 'Modulação',
  Compressor: 'Compressor',
  Looper: 'Looper',
};

const pais = nome => PAISES[nome] || nome;

const montarFicha = ficha => ficha
  .map(grupo => ({
    ...grupo,
    linhas: grupo.linhas
      .filter(linha => String(linha.v || '').trim())
      .map(linha => linha.k === 'Origem' ? { ...linha, v: pais(linha.v) } : linha),
  }))
  .filter(grupo => grupo.linhas.length);

function acharGiro(site, codigo) {
  const pasta = path.join(site, 'giro', codigo);
  const completo = ['malha.bin', 'frente.webp', 'verso.webp'].every(arquivo => existe(path.join(pasta, arquivo)));
  return completo ? { pasta: `giro/${codigo}/`, semVerso: volumeSemVerso(path.join(pasta, 'malha.bin')) } : null;
}

function montarPeca(dados, { site, loja, cores, medidas, pedais }) {
  const codigo = dados.codigo.toLowerCase();
  const ficha = montarFicha(dados.ficha);
  const cor = cores[dados.codigo] || {};
  const marca = dados.marca || '';
  const notas = dados.notas || [];
  const tipo = dados.ficha.flatMap(grupo => grupo.linhas).find(linha => linha.k === 'Tipo')?.v;
  const temRecorte = ['', '-p'].every(sufixo => existe(path.join(site, 'recortes', `${codigo}${sufixo}.webp`)));
  const imagem = temRecorte ? `recortes/${codigo}` : `fotos/${nomeDaFoto(dados, 0)}`;

  return {
    ...dados,
    marca,
    tipo,
    ficha,
    notas,
    temRecorte,
    imagem,
    garantias: dados.garantias || [],
    historia: dados.historia || [],
    ano: dados.ano || '',
    origem: pais(dados.origem),
    titulo: marca ? `${marca} ${dados.modelo}` : dados.modelo,
    url: `produto/${dados.slug}.html`,
    pix: dados.preco ? Math.round(dados.preco * (1 - loja.descontoPix)) : null,
    familia: cor.familia,
    bracoCortado: Boolean(cor.alta),
    efeito: dados.categoria === 'pedais' ? EFEITOS[tipo] || 'Outros' : '',
    larguraMm: pedais[dados.codigo] || LARGURA_PADRAO_DO_PEDAL,
    medida: medidas[dados.codigo],
    fichaVazia: ficha.flatMap(grupo => grupo.linhas).every(linha => ['Marca', 'Modelo'].includes(linha.k)),
    fotoDeReferencia: notas.some(ehFotoDeReferencia),
    giro: acharGiro(site, codigo),
  };
}

function montarParede(guitarras, cores) {
  const ordem = Object.keys(cores);
  const lugar = peca => ordem.includes(peca.codigo) ? ordem.indexOf(peca.codigo) : 999;
  return [...guitarras].sort((a, b) => lugar(a) - lugar(b));
}

function dividirEmFilas(parede) {
  const quantas = Math.max(1, Math.round(parede.length / GUITARRAS_POR_FILA));
  const porFila = Math.ceil(parede.length / quantas);
  return Array.from({ length: quantas }, (_, i) => parede.slice(i * porFila, (i + 1) * porFila));
}

function parentesco(peca, outra) {
  const ehGuitarra = peca.categoria === 'guitarras';
  const mesmaMarca = outra.marca && outra.marca === peca.marca ? 3 : 0;
  const mesmaCor = ehGuitarra && outra.familia === peca.familia ? 2 : 0;
  const mesmoEfeito = !ehGuitarra && outra.efeito === peca.efeito ? 3 : 0;
  const precoPerto = peca.preco && outra.preco
    ? 2 * (1 - Math.min(1, Math.abs(outra.preco - peca.preco) / peca.preco))
    : 0;
  return mesmaMarca + mesmaCor + mesmoEfeito + precoPerto;
}

export function carregarAcervo({ SITE, DADOS }) {
  const ler = (nome, vazio) => lerJson(path.join(DADOS, nome), vazio);
  const loja = ler('loja.json');
  const cores = ler('cores.json');
  const contexto = { site: SITE, loja, cores, medidas: ler('medidas.json'), pedais: ler('pedais.json') };

  const pecas = ler('produtos.json').map(dados => montarPeca(dados, contexto));
  const vendidas = ler('vendidas.json', []).map(dados => ({ ...montarPeca(dados, contexto), vendida: true }));
  const daCategoria = categoria => pecas.filter(peca => peca.categoria === categoria);
  const parede = montarParede(daCategoria('guitarras'), cores);

  return {
    loja,
    letras: ler('letras.json'),
    pecas,
    vendidas,
    filas: dividirEmFilas(parede),
    familias: [...new Set(Object.values(cores).map(cor => cor.familia).filter(Boolean))],
    daCategoria,
    achar: codigo => pecas.find(peca => peca.codigo === codigo),
    medidaDaImagem: caminho => medidaWebp(path.join(SITE, caminho)),

    emOrdemDeVitrine: () => ORDEM_DAS_CATEGORIAS.flatMap(categoria => daCategoria(categoria).sort((a, b) =>
      (categoria === 'guitarras' ? 0 : Boolean(b.preco) - Boolean(a.preco)) || a.pos - b.pos)),

    parecidasCom: peca => daCategoria(peca.categoria)
      .filter(outra => outra !== peca)
      .map(outra => ({ outra, nota: parentesco(peca, outra) }))
      .sort((a, b) => b.nota - a.nota)
      .slice(0, 4)
      .map(({ outra }) => outra),

    vizinhasDe(peca) {
      const lugar = parede.indexOf(peca);
      if (lugar < 0) return null;
      return { anterior: parede.at(lugar - 1), proxima: parede[(lugar + 1) % parede.length] };
    },

    /** Todo código já impresso em etiqueta, com a peça atual ou null se ela saiu. */
    etiquetas() {
      const pasta = path.join(SITE, 'p');
      const publicados = ler('no-ar.json', { produtos: [] }).produtos.map(peca => peca.codigo || '');
      const impressos = existe(pasta) ? fs.readdirSync(pasta) : [];
      const codigos = [...publicados, ...impressos].filter(codigo => CODIGO_DE_ETIQUETA.test(codigo));
      return new Map([
        ...codigos.map(codigo => [codigo, null]),
        ...[...vendidas, ...pecas].map(peca => [peca.codigo, peca]),
      ]);
    },
  };
}
