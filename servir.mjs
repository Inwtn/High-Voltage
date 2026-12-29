import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarServidor } from './src/controle/servidor.mjs';

criarServidor({
  raiz: path.dirname(fileURLToPath(import.meta.url)),
  porta: Number(process.env.PORTA) || 4173,
  abrirNavegador: process.argv.includes('--abrir'),
}).iniciar();
