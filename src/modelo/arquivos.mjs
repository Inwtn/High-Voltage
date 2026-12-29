import fs from 'node:fs';
import path from 'node:path';

// o Windows recusa caminhos com mais de 260 letras sem este prefixo
export const longo = caminho => path.toNamespacedPath(caminho);

export const existe = caminho => fs.existsSync(longo(caminho));

export const lerJson = (caminho, vazio) =>
  vazio !== undefined && !existe(caminho) ? vazio : JSON.parse(fs.readFileSync(longo(caminho), 'utf8'));

export const paraJson = valor => JSON.stringify(valor, null, 1);

export function escrever(caminho, conteudo) {
  fs.mkdirSync(path.dirname(caminho), { recursive: true });
  fs.writeFileSync(longo(caminho), conteudo);
}

export const listarTudo = (pasta, dentro = '') =>
  fs.readdirSync(longo(path.join(pasta, dentro)), { withFileTypes: true }).flatMap(item => {
    const caminho = path.join(dentro, item.name);
    return item.isDirectory() ? listarTudo(pasta, caminho) : [caminho];
  });
