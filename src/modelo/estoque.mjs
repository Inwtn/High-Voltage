import fs from 'node:fs';
import path from 'node:path';
import { existe, lerJson, longo, paraJson } from './arquivos.mjs';

const COPIAS_GUARDADAS = 30;
const VAZIOS = { produtos: [], vendidas: [], loja: {}, cores: {}, medidas: {}, pedais: {} };

export const PARTES_DO_ESTOQUE = Object.keys(VAZIOS);

export const lerEstoque = pasta => Object.fromEntries(
  Object.entries(VAZIOS).map(([nome, vazio]) => [nome, lerJson(path.join(pasta, `${nome}.json`), structuredClone(vazio))]));

/** Os arquivos de dados/, com uma cópia de segurança a cada gravação. */
export function abrirDados(pasta) {
  const copias = path.join(pasta, 'copias');
  const caminho = nome => path.join(pasta, `${nome}.json`);

  function guardarCopia(nome) {
    fs.mkdirSync(copias, { recursive: true });
    if (existe(caminho(nome))) {
      const quando = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(caminho(nome), longo(path.join(copias, `${nome}-${quando}.json`)));
    }
    const antigas = fs.readdirSync(copias).filter(arquivo => arquivo.startsWith(`${nome}-`)).sort();
    for (const arquivo of antigas.slice(0, -COPIAS_GUARDADAS)) fs.unlinkSync(longo(path.join(copias, arquivo)));
  }

  return {
    pasta,
    tem: nome => existe(caminho(nome)),
    ler: (nome, vazio = structuredClone(VAZIOS[nome])) => lerJson(caminho(nome), vazio),
    gravar(nome, valor) {
      guardarCopia(nome);
      const novo = `${caminho(nome)}.novo`;
      fs.writeFileSync(novo, paraJson(valor));
      fs.renameSync(novo, caminho(nome));
    },
    apagar: nome => fs.rmSync(caminho(nome), { force: true }),
  };
}
