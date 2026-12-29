import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { existe, longo } from './arquivos.mjs';
import { primeiroLivre } from './numeracao.mjs';
import { fixarNomesDasFotos, montarCodigo, nomeDaFoto } from './peca.mjs';
import {
  camposDaqui, camposDeLa, gravarAqui, gravarLa, idDaFotoDaqui, idDaFotoDeLa, NOME_DO_CAMPO,
} from './traducao.mjs';

// Junta este painel com o da loja (/admin/). Cada peça tem três versões: a base, que os dois conheciam,
// a de lá e a daqui. Quem mudou em relação à base, vale. Se os dois mudaram, fica a daqui.

const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const estaAtivo = registro => Boolean(registro) && (registro.status || 'ativo') === 'ativo';
const porSlug = (lista, slug) => lista.find(peca => peca.slug === slug);
const tirar = (lista, peca) => lista.splice(lista.indexOf(peca), 1);
const fotosDaqui = peca => peca.fotos.map(idDaFotoDaqui);
const fotosDeLa = registro => (registro.fotos || []).map(idDaFotoDeLa);

function arquivosDaPeca(codigo, site) {
  const daPeca = new RegExp(`^${codigo}(-\\d+)?(-p)?\\.webp$`);
  return ['fotos', 'recortes']
    .map(nome => path.join(site, nome))
    .filter(existe)
    .flatMap(pasta => fs.readdirSync(pasta).filter(arquivo => daPeca.test(arquivo)).map(arquivo => path.join(pasta, arquivo)));
}

function trocarCodigo(estoque, peca, novo, site) {
  const antigo = peca.codigo;
  const [de, para] = [antigo.toLowerCase(), novo.toLowerCase()];
  fixarNomesDasFotos(peca);
  peca.fotos.forEach(foto => { foto.site = foto.site.replace(de, para); });
  if (site) {
    for (const arquivo of arquivosDaPeca(de, site)) {
      const destino = path.join(path.dirname(arquivo), path.basename(arquivo).replace(de, para));
      fs.renameSync(longo(arquivo), longo(destino));
    }
  }
  for (const tabela of [estoque.cores, estoque.medidas, estoque.pedais]) {
    if (!tabela[antigo]) continue;
    tabela[novo] = tabela[antigo];
    delete tabela[antigo];
  }
  peca.codigo = novo;
}

// a loja reaproveita o código de peça que saiu: a foto sem fundo da antiga não pode servir na nova
function aposentarCodigo(estoque, codigo, site, guarda) {
  const vendida = estoque.vendidas.find(peca => peca.codigo === codigo);
  if (vendida) tirar(estoque.vendidas, vendida);
  for (const tabela of [estoque.cores, estoque.medidas, estoque.pedais]) delete tabela[codigo];
  if (!site) return;
  for (const arquivo of arquivosDaPeca(codigo.toLowerCase(), site)) {
    if (guarda) {
      const copia = `${path.basename(path.dirname(arquivo))}-${path.basename(arquivo)}`;
      fs.mkdirSync(guarda, { recursive: true });
      fs.copyFileSync(longo(arquivo), longo(path.join(guarda, copia)));
    }
    fs.unlinkSync(longo(arquivo));
  }
}

function resolverRepetidas(estoque, bases, registros, site) {
  const existeLa = slug => Boolean(porSlug(registros, slug));

  for (const peca of [...estoque.produtos, ...estoque.vendidas]) {
    if (bases.has(peca.slug)) continue;
    if (existeLa(peca.slug) && !peca.dela) {
      const original = peca.slug;
      peca.slug = primeiroLivre(2, n => `${original}-${n}`, slug => existeLa(slug) || porSlug(estoque.produtos, slug));
    }
    if (registros.some(registro => registro.codigo === peca.codigo && registro.slug !== peca.slug)) {
      const usados = new Set([...registros, ...estoque.produtos, ...estoque.vendidas].map(p => p.codigo));
      const novo = primeiroLivre(1, n => montarCodigo(peca.codigo.slice(0, 3), n), codigo => usados.has(codigo));
      trocarCodigo(estoque, peca, novo, site);
    }
  }
}

async function copiarFotos(peca, registro, trazerFoto) {
  const conhecidas = new Map(peca.fotos.map(foto => [idDaFotoDaqui(foto), foto]));
  const fotos = [];
  for (const foto of registro.fotos || []) {
    const la = idDaFotoDeLa(foto);
    fotos.push(conhecidas.get(la) || { site: await trazerFoto(foto.p, peca.codigo), la });
  }
  fixarNomesDasFotos(peca);
  peca.fotos = fotos;
}

function retirar(estoque, peca, registro) {
  tirar(estoque.produtos, peca);
  if (registro.status !== 'vendido') return `${peca.nome}: saiu do site`;
  const vendidaEm = String(registro.atualizadoEm || new Date().toISOString()).slice(0, 10);
  estoque.vendidas = [{ ...peca, vendidaEm }, ...estoque.vendidas.filter(outra => outra.slug !== registro.slug)];
  return `${peca.nome}: vendida`;
}

async function criar(estoque, registro, trazerFoto) {
  const peca = {
    slug: registro.slug,
    codigo: registro.codigo,
    categoria: registro.categoria,
    linhas: registro.linhas || [],
    garantias: [],
    fotos: [],
    pos: Math.min(0, ...estoque.produtos.map(p => p.pos)) - 1,
    dela: true,
  };
  for (const [campo, valor] of Object.entries(camposDeLa(registro))) gravarAqui(peca, campo, valor);
  await copiarFotos(peca, registro, trazerFoto);
  estoque.produtos.push(peca);
  return `${peca.nome}: peça nova`;
}

async function juntarMudancas(peca, base, registro, trazerFoto) {
  const [daqui, deLa, original] = [camposDaqui(peca), camposDeLa(registro), camposDeLa(base)];
  const mudou = [];
  const conflito = [];

  for (const campo of Object.keys(deLa)) {
    if (iguais(deLa[campo], original[campo]) || iguais(daqui[campo], deLa[campo])) continue;
    if (iguais(daqui[campo], original[campo])) {
      gravarAqui(peca, campo, deLa[campo]);
      mudou.push(NOME_DO_CAMPO[campo]);
    } else conflito.push(NOME_DO_CAMPO[campo]);
  }

  const minhasFotos = fotosDaqui(peca);
  if (!iguais(fotosDeLa(registro), fotosDeLa(base)) && !iguais(minhasFotos, fotosDeLa(registro))) {
    if (iguais(minhasFotos, fotosDeLa(base))) {
      await copiarFotos(peca, registro, trazerFoto);
      mudou.push('fotos');
    } else conflito.push('fotos');
  }

  return [
    ...(mudou.length ? [`${peca.nome}: ${mudou.join(', ')}`] : []),
    ...(conflito.length ? [`${peca.nome}: ${conflito.join(', ')} mudou nos dois painéis. Fica o que está neste.`] : []),
  ];
}

function trazerDestaque(estoque, slug) {
  const peca = porSlug(estoque.produtos, slug);
  if (!peca || estoque.loja.destaque?.codigo === peca.codigo) return [];
  estoque.loja.destaque = { codigo: peca.codigo, titulo: peca.nome, texto: peca.historia?.[0] || '' };
  return [`Destaque da página inicial: ${peca.nome}`];
}

/** Traz o que mudou no painel da loja. Altera `estoque` e devolve a lista do que veio, em português. */
export async function trazer(estoque, { base, registros, destaques = {}, trazerFoto, site, guarda }) {
  const bases = new Map((base?.produtos || []).map(registro => [registro.slug, registro]));
  const destaqueAnterior = base?.destaques?.peca;
  const veio = [];
  resolverRepetidas(estoque, bases, registros, site);

  for (const registro of registros) {
    const anterior = bases.get(registro.slug);
    let peca = porSlug(estoque.produtos, registro.slug);

    if (!estaAtivo(registro)) {
      if (peca && estaAtivo(anterior)) veio.push(retirar(estoque, peca, registro));
      continue;
    }

    const vendida = porSlug(estoque.vendidas, registro.slug);
    if (vendida && !peca) {
      if (estaAtivo(anterior)) continue;
      tirar(estoque.vendidas, vendida);
      const { vendidaEm, ...devolvida } = vendida;
      peca = devolvida;
      estoque.produtos.push(peca);
      veio.push(`${peca.nome}: voltou para a loja`);
    }

    if (!peca) {
      if (!registro.codigo) continue;
      aposentarCodigo(estoque, registro.codigo, site, guarda);
      veio.push(await criar(estoque, registro, trazerFoto));
      continue;
    }
    if (anterior) veio.push(...await juntarMudancas(peca, anterior, registro, trazerFoto));
  }

  for (const [slug, anterior] of bases) {
    const peca = porSlug(estoque.produtos, slug);
    if (porSlug(registros, slug) || !estaAtivo(anterior) || !peca) continue;
    tirar(estoque.produtos, peca);
    veio.push(`${peca.nome}: saiu do site`);
  }

  if (base && destaques.peca && destaques.peca !== destaqueAnterior) veio.push(...trazerDestaque(estoque, destaques.peca));
  return veio;
}

const registroNovo = (peca, agora) => ({
  categoria: peca.categoria,
  marca: '',
  modelo: '',
  sub: '',
  ano: '',
  origem: '',
  preco: 0,
  linhas: peca.linhas || [],
  acabamento: '',
  acabamentoRotulo: '',
  prazoDias: 0,
  historia: '',
  geral: [],
  specs: [],
  nomeCompleto: '',
  codigo: peca.codigo,
  slug: peca.slug,
  status: 'ativo',
  fotos: [],
  criadoEm: agora,
});

function levarFoto(peca, indice, site) {
  const nome = nomeDaFoto(peca, indice);
  const arquivo = path.join(site, 'fotos', `${nome}.webp`);
  const conteudo = existe(arquivo) ? fs.readFileSync(longo(arquivo)) : nome;
  const marca = crypto.createHash('sha1').update(conteudo).digest('hex').slice(0, 12);
  // o painel da loja só aceita nome .jpg; o conteúdo é WebP e o navegador reconhece
  const destino = `${peca.slug.replace(/-/g, '_')}_${indice + 1}_${marca}.jpg`;
  peca.fotos[indice].la = idDaFotoDeLa({ p: destino });
  return {
    registro: { p: destino, m: destino },
    arquivos: [
      { de: `fotos/${nome}.webp`, para: `img/prod/${destino}` },
      { de: `fotos/${nome}-p.webp`, para: `img/mini/${destino}` },
    ],
  };
}

/** Leva as mudanças daqui para os registros da loja, sem tocar no resto deles. */
export function levar(estoque, registrosAtuais, destaquesAtuais, site) {
  const registros = structuredClone(registrosAtuais);
  const agora = new Date().toISOString();
  const vai = [];
  const fotos = [];

  for (const peca of estoque.produtos) {
    let registro = porSlug(registros, peca.slug);
    const ehNova = !registro;
    const mudou = [];
    if (ehNova) {
      registro = registroNovo(peca, agora);
      registros.push(registro);
    } else if (!estaAtivo(registro)) {
      registro.status = 'ativo';
      mudou.push('voltou para a loja');
    }

    const deLa = camposDeLa(registro);
    for (const [campo, valor] of Object.entries(camposDaqui(peca))) {
      if (iguais(valor, deLa[campo])) continue;
      gravarLa(registro, campo, valor);
      mudou.push(NOME_DO_CAMPO[campo]);
    }

    if (!iguais(fotosDaqui(peca), fotosDeLa(registro))) {
      const conhecidas = new Map((registro.fotos || []).map(foto => [idDaFotoDeLa(foto), foto]));
      registro.fotos = peca.fotos.map((foto, i) => {
        const conhecida = conhecidas.get(idDaFotoDaqui(foto));
        if (conhecida) return conhecida;
        const levada = levarFoto(peca, i, site);
        fotos.push(...levada.arquivos);
        return levada.registro;
      });
      mudou.push('fotos');
    }

    if (ehNova || mudou.length) {
      registro.atualizadoEm = agora;
      vai.push(`${peca.nome}: ${ehNova ? 'peça nova' : [...new Set(mudou)].join(', ')}`);
    }
  }

  for (const peca of estoque.vendidas) {
    const registro = porSlug(registros, peca.slug);
    if (!estaAtivo(registro)) continue;
    registro.status = 'vendido';
    registro.atualizadoEm = agora;
    vai.push(`${peca.nome}: vendida`);
  }

  const destaque = estoque.produtos.find(peca => peca.codigo === estoque.loja.destaque?.codigo);
  return { registros, destaques: { ...destaquesAtuais, ...(destaque ? { peca: destaque.slug } : {}) }, vai, fotos };
}

/** Depois de levar, escreve a peça daqui igual à de lá, para a próxima comparação só achar mudança de verdade. */
export function igualar(estoque, registros) {
  for (const peca of estoque.produtos) {
    const registro = porSlug(registros, peca.slug);
    if (!registro) continue;
    const daqui = camposDaqui(peca);
    for (const [campo, valor] of Object.entries(camposDeLa(registro))) {
      if (!iguais(daqui[campo], valor)) gravarAqui(peca, campo, valor);
    }
    delete peca.dela;
  }
}
