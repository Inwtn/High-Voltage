import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Aviso } from '../modelo/aviso.mjs';
import { git, hashDoGit } from './git.mjs';

const RAMO_DE_ENVIO = 'refs/heads/envio';

const bloco = (cabecalho, conteudo) => [Buffer.from(`${cabecalho}\ndata ${conteudo.length}\n`), conteudo, Buffer.from('\n')];

async function listarArquivos(noRepositorio) {
  const linhas = (await noRepositorio(['ls-tree', '-r', 'HEAD'])).split('\n');
  return new Map(linhas.map(linha => {
    const [dados, arquivo] = linha.split('\t');
    return [arquivo, dados.split(' ')[2]];
  }));
}

/** Um clone temporário e raso do que está no ar: traz a lista de arquivos e só baixa o conteúdo que for pedido. */
export async function abrirRepositorio({ repo, ramo }) {
  if (!repo) throw new Aviso('Falta dizer para onde publicar: cole o endereço do repositório do GitHub.');
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-'));
  const ambiente = { GIT_DIR: path.join(pasta, 'g'), GIT_INDEX_FILE: path.join(pasta, 'indice') };
  const noRepositorio = (argumentos, opcoes) => git(argumentos, { ...opcoes, ambiente });
  const fechar = () => fs.rmSync(pasta, { recursive: true, force: true });

  async function clonar() {
    const ramos = (await git(['ls-remote', '--heads', repo]))
      .split('\n')
      .map(linha => linha.split('refs/heads/')[1])
      .filter(Boolean);
    if (ramos.includes(ramo)) {
      await git(['clone', '--bare', '-q', '--depth', '1', '--filter=blob:none', '--no-tags', '--branch', ramo, repo, ambiente.GIT_DIR]);
      return { ramos, ponta: await noRepositorio(['rev-parse', 'HEAD']), arquivos: await listarArquivos(noRepositorio) };
    }
    if (ramos.length) throw new Aviso(`Esse repositório não tem o ramo "${ramo}".`);
    await git(['init', '--bare', '-q', ambiente.GIT_DIR]);
    await noRepositorio(['remote', 'add', 'origin', repo]);
    return { ramos, ponta: null, arquivos: new Map() };
  }

  try {
    const { ramos, ponta, arquivos } = await clonar();
    const tem = arquivo => arquivos.has(arquivo);
    const ler = (arquivo, opcoes) => noRepositorio(['show', `HEAD:${arquivo}`], opcoes);

    return {
      pasta,
      ramos,
      ponta,
      arquivos,
      tem,
      ler,
      fechar,
      vazio: !ponta,
      lerJson: async (arquivo, vazio) => tem(arquivo) ? JSON.parse(await ler(arquivo)) : vazio,
      mudou: (arquivo, conteudo) => arquivos.get(arquivo) !== hashDoGit(conteudo),
      hashDaPasta: async nome => (await noRepositorio(['ls-tree', 'HEAD', nome])).split(/\s/)[2],

      async raizDoRamo(nome) {
        await noRepositorio(['fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', nome]);
        return noRepositorio(['rev-parse', 'FETCH_HEAD^{tree}']);
      },

      async commitar(mensagem, mudancas, conteudos = []) {
        const agora = Math.floor(Date.now() / 1000);
        const autor = `commit ${RAMO_DE_ENVIO}\ncommitter Painel High Voltage <painel@localhost> ${agora} +0000`;
        const entrada = Buffer.concat([
          ...conteudos.flatMap((conteudo, i) => bloco(`blob\nmark :${i + 1}`, conteudo)),
          ...bloco(autor, Buffer.from(mensagem)),
          Buffer.from(`${ponta ? `from ${ponta}\n` : ''}${mudancas.join('\n')}\n\n`),
        ]);
        await noRepositorio(['fast-import', '--quiet'], { entrada });
        return noRepositorio(['rev-parse', RAMO_DE_ENVIO]);
      },

      enviar(destinos) {
        const referencias = Object.entries(destinos).map(([nome, commit]) => `${commit}:refs/heads/${nome}`);
        return noRepositorio(['push', '-q', '--no-thin', '--atomic', 'origin', ...referencias]);
      },
    };
  } catch (erro) {
    fechar();
    throw erro;
  }
}

export const foiUltrapassado = erro =>
  /fetch first|non-fast-forward|stale info|cannot lock ref|\[rejected\]/i.test(erro.git || '');
