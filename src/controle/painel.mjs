import fs from 'node:fs';
import path from 'node:path';
import { escrever } from '../modelo/arquivos.mjs';
import { Aviso } from '../modelo/aviso.mjs';
import {
  acrescentarFoto, definirCor, editarLoja, editarPeca, lerImagem, limparTexto, paraEndereco,
} from '../modelo/edicao.mjs';
import { nomeParaFoto, primeiroLivre } from '../modelo/numeracao.mjs';
import { garantiaDeEntrega, montarCodigo, numeroDoCodigo } from '../modelo/peca.mjs';

const SIGLAS = { guitarras: 'HVG', pedais: 'HVP', amplificadores: 'HVA', acessorios: 'HVX' };
const LIMITE_DA_FOTO = { grande: 12e6, pequena: 6e6 };
const COR_PADRAO = [200, 200, 200];

const limitar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, Math.round(Number(valor))));

function achar(pecas, codigo) {
  const peca = pecas.find(p => p.codigo === codigo);
  if (!peca) throw new Aviso('Não achei essa peça.');
  return peca;
}

function proximoCodigo(categoria, pecas) {
  const sigla = SIGLAS[categoria];
  const numeros = pecas.filter(peca => peca.codigo.startsWith(sigla)).map(peca => numeroDoCodigo(peca.codigo));
  return montarCodigo(sigla, Math.max(0, ...numeros) + 1);
}

function enderecoLivre(peca, pecas) {
  const base = paraEndereco(peca.nome) || peca.codigo.toLowerCase();
  const ocupado = slug => pecas.some(outra => outra.slug === slug);
  return ocupado(base) ? primeiroLivre(2, numero => `${base}-${numero}`, ocupado) : base;
}

/** O que a tela do painel pode pedir. As ações `naHora` respondem mesmo com outra em andamento. */
export function acoesDoPainel({ site, dados, construir, publicador, naFila }) {
  const lerFoto = ({ grande, pequena }) => ({
    grande: lerImagem(grande, LIMITE_DA_FOTO.grande),
    pequena: lerImagem(pequena, LIMITE_DA_FOTO.pequena),
  });

  function guardarImagem(pasta, nome, { grande, pequena }) {
    escrever(path.join(site, pasta, `${nome}.webp`), grande);
    escrever(path.join(site, pasta, `${nome}-p.webp`), pequena);
  }

  function guardarFoto(peca, enviada) {
    if (!enviada?.grande) return null;
    const imagens = lerFoto(enviada);
    const nome = nomeParaFoto(site, peca.codigo);
    guardarImagem('fotos', nome, imagens);
    acrescentarFoto(peca, nome);
    return nome;
  }

  const mudarTabela = (nome, codigo, valor) => dados.gravar(nome, { ...dados.ler(nome), [codigo]: valor });

  function tudo() {
    const recortes = fs.readdirSync(path.join(site, 'recortes'))
      .filter(arquivo => arquivo.endsWith('-p.webp'))
      .map(arquivo => arquivo.replace('-p.webp', ''));
    return {
      produtos: dados.ler('produtos'),
      vendidas: dados.ler('vendidas'),
      loja: dados.ler('loja'),
      cores: dados.ler('cores'),
      recortes,
    };
  }

  async function salvar({ codigo, campos = {}, familia, largura }) {
    const produtos = dados.ler('produtos');
    const peca = editarPeca(achar(produtos, codigo), campos || {});
    dados.gravar('produtos', produtos);
    if (familia) dados.gravar('cores', definirCor(dados.ler('cores'), codigo, limparTexto(familia, 40)));
    if (Number(largura) >= 30 && Number(largura) <= 500) mudarTabela('pedais', codigo, Math.round(largura));
    await construir();
    return { peca };
  }

  async function nova({ categoria, campos, foto }) {
    if (!SIGLAS[categoria]) throw new Aviso('Escolha o tipo da peça.');
    if (!foto) throw new Aviso('Escolha uma foto da peça.');
    const produtos = dados.ler('produtos');
    const todas = [...produtos, ...dados.ler('vendidas')];
    const peca = editarPeca({
      codigo: proximoCodigo(categoria, todas),
      categoria,
      marca: '',
      modelo: '',
      sub: '',
      nome: '',
      preco: null,
      ano: '',
      origem: '',
      garantias: [garantiaDeEntrega(0)],
      notas: [],
      ficha: [],
      historia: [],
      fotos: [],
      pos: Math.min(0, ...produtos.map(p => p.pos)) - 1,
    }, campos || {});
    peca.slug = enderecoLivre(peca, todas);
    const linhas = [{ k: 'Marca', v: peca.marca }, { k: 'Modelo', v: peca.modelo }].filter(linha => linha.v);
    peca.ficha = [{ grupo: 'Geral', linhas }];
    const nome = guardarFoto(peca, foto);
    dados.gravar('produtos', [...produtos, peca]);
    await construir();
    return { peca, foto: nome };
  }

  async function foto({ codigo, ...enviada }) {
    const produtos = dados.ler('produtos');
    const peca = achar(produtos, codigo);
    const nome = guardarFoto(peca, enviada);
    dados.gravar('produtos', produtos);
    await construir();
    return { peca, foto: nome };
  }

  async function recorte({ codigo, rgb, w, h, ...enviada }) {
    const peca = achar(dados.ler('produtos'), codigo);
    guardarImagem('recortes', peca.codigo.toLowerCase(), lerFoto(enviada));
    mudarTabela('medidas', codigo, {
      rgb: (rgb || COR_PADRAO).slice(0, 3).map(cor => limitar(cor, 0, 255) || 0),
      w: limitar(w, 1, 4000) || 1,
      h: limitar(h, 1, 4000) || 1,
    });
    await construir();
    return { ok: true };
  }

  async function vendida({ codigo }) {
    const produtos = dados.ler('produtos');
    const peca = achar(produtos, codigo);
    const outras = dados.ler('vendidas').filter(outra => outra.codigo !== codigo);
    dados.gravar('vendidas', [{ ...peca, vendidaEm: new Date().toISOString().slice(0, 10) }, ...outras]);
    dados.gravar('produtos', produtos.filter(outra => outra !== peca));
    await construir();
    return { ok: true };
  }

  async function volta({ codigo }) {
    const produtos = dados.ler('produtos');
    const vendidas = dados.ler('vendidas');
    const encontrada = achar(vendidas, codigo);
    const { vendidaEm, ...peca } = encontrada;
    if (!produtos.some(outra => outra.codigo === codigo)) produtos.push(peca);
    dados.gravar('produtos', produtos);
    dados.gravar('vendidas', vendidas.filter(outra => outra !== encontrada));
    await construir();
    return { ok: true };
  }

  async function loja(enviada) {
    const nova = editarLoja(dados.ler('loja'), enviada);
    dados.gravar('loja', nova);
    await construir();
    return { loja: nova };
  }

  function destino({ repo }) {
    const endereco = limparTexto(repo, 300).replace(/\/+$/, '');
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(endereco)) {
      throw new Aviso('O endereço é assim: https://github.com/conta/nome-do-site');
    }
    publicador.mudarDestino(endereco);
    return { repo: endereco };
  }

  const comecar = trabalho => () => {
    trabalho(naFila);
    return { ok: true };
  };

  return {
    'GET tudo': { executar: tudo },
    'POST salvar': { executar: salvar },
    'POST nova': { executar: nova },
    'POST foto': { executar: foto },
    'POST recorte': { executar: recorte },
    'POST vendida': { executar: vendida },
    'POST volta': { executar: volta },
    'POST loja': { executar: loja },
    'POST destino': { executar: destino },
    'POST conferir': { executar: publicador.conferir },
    'GET publicacao': { executar: publicador.situacao, naHora: true },
    'POST publicar': { executar: comecar(publicador.publicar), naHora: true },
    'POST voltar-antigo': { executar: comecar(publicador.voltarAoAntigo), naHora: true },
  };
}
