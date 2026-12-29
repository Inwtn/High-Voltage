import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarSite } from './src/controle/gerador.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

gerarSite({
  SITE: process.env.SITE || path.join(AQUI, 'site'),
  DADOS: process.env.DADOS || path.join(AQUI, 'dados'),
});
