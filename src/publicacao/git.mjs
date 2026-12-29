import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import os from 'node:os';
import { Aviso } from '../modelo/aviso.mjs';

const AJUSTES = [
  'core.bare=false',
  'core.autocrlf=false',
  'core.longpaths=true',
  'core.quotepath=false',
  'gc.auto=0',
  'user.name=Painel High Voltage',
  'user.email=painel@localhost',
].flatMap(ajuste => ['-c', ajuste]);

const EXPLICACOES = [
  [/ENOENT/, 'Falta instalar o Git neste computador. Baixe em https://git-scm.com/download/win, instale com as opções padrão e abra o painel de novo.'],
  [/Authentication failed|could not read Username|terminal prompts disabled|Invalid username|403|Permission .* denied|denied to/i, 'O GitHub não aceitou essa conta. Entre com a conta dona do site, ou peça para ela convidar a sua como colaboradora.'],
  [/not found|does not exist|does not appear to be a git/i, 'Não achei esse repositório no GitHub, ou essa conta não tem acesso a ele.'],
  [/Could not resolve host|unable to access|timed out|Failed to connect/i, 'Sem conexão com o GitHub. Confira a internet e tente de novo.'],
];

function explicar(mensagem) {
  const conhecida = EXPLICACOES.find(([padrao]) => padrao.test(mensagem));
  if (conhecida) return conhecida[1];
  const linha = mensagem.split('\n').find(texto => /fatal|error|rejected/i.test(texto)) || mensagem;
  return `O GitHub respondeu com um erro: ${linha.slice(0, 200)}`;
}

export function git(argumentos, { ambiente = {}, entrada, binario = false } = {}) {
  const opcoes = {
    cwd: os.tmpdir(),
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...ambiente },
    maxBuffer: 1 << 28,
    encoding: binario ? 'buffer' : 'utf8',
    windowsHide: true,
  };
  return new Promise((resolver, rejeitar) => {
    const processo = execFile('git', [...AJUSTES, ...argumentos], opcoes, (erro, saida, mensagens) => {
      if (!erro) return resolver(binario ? saida : saida.trim());
      const motivo = erro.code === 'ENOENT' ? 'ENOENT' : String(mensagens || erro.message);
      rejeitar(Object.assign(new Aviso(explicar(motivo)), { git: String(mensagens) }));
    });
    if (entrada !== undefined) processo.stdin.end(entrada);
  });
}

export const hashDoGit = conteudo =>
  crypto.createHash('sha1').update(`blob ${conteudo.length}\0`).update(conteudo).digest('hex');
