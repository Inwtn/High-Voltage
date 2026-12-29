// Roda dentro do GitHub quando alguém salva uma peça em /admin/, e uma vez por dia.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarSite } from './src/controle/gerador.mjs';
import { lerJson, paraJson } from './src/modelo/arquivos.mjs';
import { lerEstoque } from './src/modelo/estoque.mjs';
import { nomeParaFoto } from './src/modelo/numeracao.mjs';
import { igualar, trazer } from './src/modelo/sincronizacao.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.dirname(AQUI);
const DADOS = path.join(AQUI, 'dados');

const gravar = (nome, valor) => fs.writeFileSync(path.join(DADOS, `${nome}.json`), paraJson(valor));

async function converterFoto(arquivo, codigo) {
  const { default: sharp } = await import('sharp');
  const origem = path.join(SITE, 'img', 'prod', arquivo);
  const destino = nome => path.join(SITE, 'fotos', `${nome}.webp`);
  const nome = nomeParaFoto(SITE, codigo);
  await sharp(origem).rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(destino(nome));
  await sharp(origem).rotate()
    .resize({ height: 640, withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(destino(`${nome}-p`));
  return nome;
}

const registros = lerJson(path.join(SITE, 'data', 'produtos.json'), []);
const destaques = lerJson(path.join(SITE, 'data', 'destaques.json'), {});
const base = lerJson(path.join(DADOS, 'no-ar.json'), null);
const estoque = lerEstoque(DADOS);

const veio = await trazer(estoque, { base, registros, destaques, trazerFoto: converterFoto, site: SITE });
igualar(estoque, registros);
for (const [nome, valor] of Object.entries(estoque)) gravar(nome, valor);
gravar('no-ar', { produtos: registros, destaques });

console.log(veio.length ? veio.join('\n') : 'Nada mudou no painel.');
gerarSite({ SITE, DADOS });
