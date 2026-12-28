// Roda dentro do GitHub, no lugar do gerador antigo, sempre que alguém salva uma peça no painel /admin/ (e uma vez por dia).
// Lê data/produtos.json, junta com os dados deste site e refaz as páginas na raiz do repositório.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { traz, acerta } from './sincronizar.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.dirname(AQUI), DADOS = path.join(AQUI, 'dados');
const ler = (f, v) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : v, d = f => path.join(DADOS, f), grava = (f, v) => fs.writeFileSync(d(f), JSON.stringify(v, null, 1));
const la = ler(path.join(RAIZ, 'data', 'produtos.json'), []), destLa = ler(path.join(RAIZ, 'data', 'destaques.json'), {}), antes = ler(d('no-ar.json'), null);
const E = { P: ler(d('produtos.json'), []), V: ler(d('vendidas.json'), []), loja: ler(d('loja.json'), {}), cores: ler(d('cores.json'), {}), medidas: ler(d('medidas.json'), {}), pedais: ler(d('pedais.json'), {}) };
let sharp; const n = {};
const fotoDeLa = async (p, codigo) => { // cria as duas versões da foto que o site usa
  sharp ??= (await import('sharp')).default; const k = codigo.toLowerCase(), dir = path.join(RAIZ, 'fotos'); let i = n[k] || 1; while (fs.existsSync(path.join(dir, `${k}-${i}.webp`))) i++; n[k] = i + 1;
  const f = path.join(RAIZ, 'img', 'prod', p); await sharp(f).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toFile(path.join(dir, `${k}-${i}.webp`)); await sharp(f).rotate().resize({ height: 640, withoutEnlargement: true }).webp({ quality: 76 }).toFile(path.join(dir, `${k}-${i}-p.webp`)); return `${k}-${i}`;
};
const veio = await traz(E, antes?.produtos || [], la, { destBase: antes?.destaques || {}, destLa, fotoDeLa, SITE: RAIZ });
acerta(E, la);
grava('produtos.json', E.P); grava('vendidas.json', E.V); grava('loja.json', E.loja); grava('cores.json', E.cores); grava('medidas.json', E.medidas); grava('pedais.json', E.pedais); grava('no-ar.json', { produtos: la, destaques: destLa });
console.log(veio.length ? veio.join('\n') : 'Nada mudou no painel.');
execFileSync(process.execPath, [path.join(AQUI, 'construir.mjs')], { stdio: 'inherit', env: { ...process.env, SITE: RAIZ, DADOS } });
