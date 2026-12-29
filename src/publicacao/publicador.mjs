import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { escrever, listarTudo, longo, paraJson } from '../modelo/arquivos.mjs';
import { Aviso } from '../modelo/aviso.mjs';
import { lerEstoque, PARTES_DO_ESTOQUE } from '../modelo/estoque.mjs';
import { nomeParaFoto } from '../modelo/numeracao.mjs';
import { igualar, levar, trazer } from '../modelo/sincronizacao.mjs';
import { abrirRepositorio, foiUltrapassado } from './repositorio.mjs';

const RAMO_ANTIGO = 'site-antigo';
const TENTATIVAS = 4;
const VEZES_NO_AR = Number(process.env.VEZES_NO_AR ?? 60);
const VERSAO = 'gerador/versao.json';

// o que o GitHub precisa para refazer o site sozinho quando a loja salva em /admin/
const GERADOR = ['construir.mjs', 'no-github.mjs', 'src/controle/gerador.mjs'];
const PASTAS_DO_GERADOR = ['src/modelo', 'src/visao'];
const PASTAS_QUE_FICAM = ['data', 'img', 'p'];

const PONTES = {
  'scripts/build-site.mjs': "// O site novo é gerado por gerador/. O gerador antigo está no ramo site-antigo.\nimport '../gerador/no-github.mjs';\n",
  'scripts/webp.mjs': '// As fotos novas são convertidas por gerador/no-github.mjs.\n',
};

const esperar = ms => new Promise(resolver => setTimeout(resolver, ms));
const paraUrl = caminho => caminho.replaceAll('\\', '/');

function enderecoDoSite(repo, dominio) {
  if (dominio) return `https://${dominio}`;
  const [, conta, nome] = repo.match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/i) || [];
  if (!conta) return '';
  const casa = `${conta.toLowerCase()}.github.io`;
  return nome.toLowerCase() === casa ? `https://${casa}` : `https://${casa}/${nome}`;
}

/** Põe o site no ar: junta o que mudou nos dois painéis, refaz as páginas e envia um commit só. */
export function criarPublicador({ raiz, site, dados, construir }) {
  const andamento = { fazendo: false, passo: '', erro: '', fim: null };
  const destino = () => ({ repo: '', ramo: 'main', ...dados.ler('publicar', {}) });
  const passo = texto => { andamento.passo = texto; };

  function receberFotos(repositorio, guardar) {
    const recebidas = new Set();
    return async (arquivo, codigo) => {
      const local = nome => path.join(site, 'fotos', `${nome}.webp`);
      const nome = nomeParaFoto(site, codigo, outro => recebidas.has(outro));
      recebidas.add(nome);
      if (!guardar) return nome;

      const original = arquivo.replace(/\.\w+$/, '');
      const publicadas = (await repositorio.lerJson('gerador/dados/produtos.json', [])).flatMap(peca => peca.fotos);
      const convertida = publicadas.find(foto => foto.la === original)?.site;
      const [grande, pequena] = convertida
        ? [`fotos/${convertida}.webp`, `fotos/${convertida}-p.webp`]
        : [`img/prod/${original}.webp`, `img/prod/${original}-800.webp`];
      if (!repositorio.tem(grande) || !repositorio.tem(pequena)) {
        throw new Aviso('O GitHub ainda está preparando as fotos de uma peça nova. Espere uns dois minutos e publique de novo.');
      }
      escrever(local(nome), await repositorio.ler(grande, { binario: true }));
      escrever(local(`${nome}-p`), await repositorio.ler(pequena, { binario: true }));
      return nome;
    };
  }

  async function juntar(repositorio, { guardar }) {
    const versao = await repositorio.lerJson(VERSAO, null);
    if (versao && versao.id !== dados.ler('publicacao', null)?.id) {
      throw new Aviso('Outro computador publicou o site depois deste. Para não apagar o que foi feito lá, publique por aquele computador ou copie a pasta dele para cá.');
    }
    const registros = await repositorio.lerJson('data/produtos.json', null);
    const destaques = await repositorio.lerJson('data/destaques.json', {});
    const base = dados.ler('no-ar', null);
    if (registros && !base) {
      throw new Aviso('Falta o arquivo dados/no-ar.json, que diz o que já estava no ar. Sem ele, publicar poderia apagar mudanças da loja.');
    }

    const estoque = lerEstoque(dados.pasta);
    const veio = registros
      ? await trazer(estoque, {
        base,
        registros,
        destaques,
        trazerFoto: receberFotos(repositorio, guardar),
        site: guardar ? site : null,
        guarda: path.join(dados.pasta, 'copias', 'recortes'),
      })
      : [];
    const recebido = structuredClone(estoque);
    const ida = registros
      ? levar(estoque, registros, destaques, site)
      : { registros: null, destaques: {}, vai: [], fotos: [] };

    return {
      estoque,
      recebido,
      noAr: registros && { produtos: registros, destaques },
      veio,
      ida,
      primeira: !versao,
      endereco: enderecoDoSite(destino().repo, repositorio.tem('CNAME') ? await repositorio.ler('CNAME') : ''),
    };
  }

  async function comRepositorio(trabalho) {
    const repositorio = await abrirRepositorio(destino());
    try {
      return await trabalho(repositorio);
    } finally {
      repositorio.fechar();
    }
  }

  const conferir = () => comRepositorio(async repositorio => {
    const { veio, ida, primeira, endereco } = await juntar(repositorio, { guardar: false });
    return {
      veio,
      vai: ida.vai,
      primeira,
      temPainel: repositorio.tem('admin/index.html'),
      vazio: repositorio.vazio,
      endereco,
    };
  });

  function salvar(estoque, noAr) {
    for (const nome of PARTES_DO_ESTOQUE) {
      if (nome === 'vendidas' && !estoque.vendidas.length && !dados.tem('vendidas')) continue;
      dados.gravar(nome, estoque[nome]);
    }
    if (noAr) dados.gravar('no-ar', noAr);
  }

  async function prepararPacote(pasta, { estoque, ida, noAr }, id) {
    const por = (arquivo, conteudo) => escrever(path.join(pasta, arquivo), conteudo);
    const copiar = (origem, arquivo) => por(arquivo, fs.readFileSync(longo(origem)));

    const codigo = [
      ...GERADOR,
      ...PASTAS_DO_GERADOR.flatMap(nome => listarTudo(path.join(raiz, nome)).map(arquivo => path.join(nome, arquivo))),
    ];
    for (const arquivo of codigo) copiar(path.join(raiz, arquivo), path.join('gerador', arquivo));
    copiar(path.join(dados.pasta, 'letras.json'), 'gerador/dados/letras.json');
    for (const nome of PARTES_DO_ESTOQUE) por(`gerador/dados/${nome}.json`, paraJson(estoque[nome]));
    if (noAr) por('gerador/dados/no-ar.json', paraJson({ produtos: ida.registros, destaques: ida.destaques }));
    await construir({ DADOS: path.join(pasta, 'gerador', 'dados') });

    passo('Preparando o envio');
    por(VERSAO, JSON.stringify({ id, quando: new Date().toISOString() }));
    por('.nojekyll', '');
    if (!noAr) return;
    por('data/produtos.json', `${paraJson(ida.registros)}\n`);
    por('data/destaques.json', `${paraJson(ida.destaques)}\n`);
    for (const { de, para } of ida.fotos) copiar(path.join(site, de), para);
    for (const [arquivo, conteudo] of Object.entries(PONTES)) por(arquivo, conteudo);
  }

  function listarMudancas(repositorio, pastas) {
    const mudancas = [];
    const conteudos = [];
    const enviados = new Set();
    for (const pasta of pastas) {
      for (const arquivo of listarTudo(pasta)) {
        const nome = paraUrl(arquivo);
        const conteudo = fs.readFileSync(longo(path.join(pasta, arquivo)));
        enviados.add(nome);
        if (repositorio.mudou(nome, conteudo)) mudancas.push(`M 100644 :${conteudos.push(conteudo)} ${nome}`);
      }
    }
    for (const nome of repositorio.arquivos.keys()) {
      if (/^produto\/[^/]+\.html$/.test(nome) && !enviados.has(nome)) mudancas.push(`D ${nome}`);
    }
    return { mudancas, conteudos };
  }

  function mensagemDoCommit({ primeira, ida: { vai } }) {
    if (primeira) return 'Painel: entra o site novo';
    return `Painel: ${vai.length ? vai.slice(0, 3).join('; ').slice(0, 120) : 'atualiza o site'}`;
  }

  const enviarUmaVez = () => comRepositorio(async repositorio => {
    const juncao = await juntar(repositorio, { guardar: true });
    const { estoque, ida, noAr, veio, endereco } = juncao;
    const id = crypto.randomUUID();

    // o que veio de lá já fica salvo; o que é daqui só conta como publicado depois que o GitHub aceitar
    salvar(juncao.recebido, noAr);
    if (noAr) igualar(estoque, ida.registros);

    passo('Refazendo as páginas');
    const pacote = path.join(repositorio.pasta, 'pacote');
    await prepararPacote(pacote, juncao, id);
    const { mudancas, conteudos } = listarMudancas(repositorio, [site, pacote]);
    const commit = await repositorio.commitar(mensagemDoCommit(juncao), mudancas, conteudos);

    passo('Enviando para o GitHub. Na primeira vez abre uma janela para entrar na conta');
    const { ramo } = destino();
    const guardarAntigo = !repositorio.vazio && juncao.primeira && !repositorio.ramos.includes(RAMO_ANTIGO);
    await repositorio.enviar({ ...(guardarAntigo ? { [RAMO_ANTIGO]: repositorio.ponta } : {}), [ramo]: commit });

    salvar(estoque, noAr && { produtos: ida.registros, destaques: ida.destaques });
    dados.gravar('publicacao', { id, quando: new Date().toISOString(), commit, endereco });
    return { id, veio, vai: ida.vai, endereco };
  });

  async function enviar() {
    for (let vez = 1; ; vez++) {
      passo('Buscando o que está no ar');
      try {
        return await enviarUmaVez();
      } catch (erro) {
        if (vez === TENTATIVAS || !foiUltrapassado(erro)) throw erro;
      }
    }
  }

  /** Voltam as páginas do site antigo, com o estoque, as fotos e as etiquetas de hoje. */
  function restaurarAntigo() {
    passo('Buscando o site antigo');
    return comRepositorio(async repositorio => {
      if (repositorio.vazio || !repositorio.ramos.includes(RAMO_ANTIGO)) {
        throw new Aviso('Não há cópia do site antigo nesse repositório.');
      }
      const mudancas = ['deleteall', `M 040000 ${await repositorio.raizDoRamo(RAMO_ANTIGO)} ""`];
      for (const pasta of PASTAS_QUE_FICAM) {
        const hash = await repositorio.hashDaPasta(pasta);
        if (hash) mudancas.push(`M 040000 ${hash} ${pasta}`);
      }
      const commit = await repositorio.commitar('Painel: volta o site antigo', mudancas);
      passo('Enviando para o GitHub');
      await repositorio.enviar({ [destino().ramo]: commit });
      dados.apagar('publicacao');
      return { voltou: true };
    });
  }

  async function chegouAoAr({ id, endereco }) {
    if (!endereco.startsWith('https:')) return false;
    passo('Enviado. Esperando o GitHub trocar as páginas');
    for (let vez = 0; vez < VEZES_NO_AR; vez++) {
      try {
        const resposta = await fetch(`${endereco}/${VERSAO}?${Date.now()}`, { signal: AbortSignal.timeout(8000) });
        if ((await resposta.json()).id === id) return true;
      } catch { /* ainda não trocou */ }
      await esperar(5000);
    }
    return false;
  }

  async function acompanhar(trabalho) {
    if (andamento.fazendo) throw new Aviso('Já existe uma publicação em andamento.');
    Object.assign(andamento, { fazendo: true, erro: '', fim: null, passo: 'Começando' });
    try {
      andamento.fim = await trabalho();
    } catch (erro) {
      if (!(erro instanceof Aviso)) console.error(erro);
      andamento.erro = erro.message;
    } finally {
      andamento.fazendo = false;
    }
  }

  return {
    conferir,
    situacao: () => ({ ...destino(), ultima: dados.ler('publicacao', null), ...andamento }),
    publicar: naFila => acompanhar(async () => {
      const resultado = await naFila(enviar);
      return { ...resultado, noAr: await chegouAoAr(resultado) };
    }),
    voltarAoAntigo: naFila => acompanhar(() => naFila(restaurarAntigo)),
    mudarDestino(repo) {
      if (repo === destino().repo) return;
      dados.gravar('publicar', { repo, ramo: 'main' });
      dados.apagar('publicacao');
    },
  };
}
