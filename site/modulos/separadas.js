import { guardar, lerGuardado } from './base.js';

// As peças que a pessoa separou para tocar: c código, n nome, p preço, u endereço, i imagem.

const CHAVE = 'hv-separadas';
const ouvintes = [];

function ler() {
  const lista = lerGuardado(CHAVE);
  return Array.isArray(lista) ? lista.filter(peca => peca && typeof peca.c === 'string') : [];
}

let pecas = ler();
const avisar = () => ouvintes.forEach(ouvinte => ouvinte());

function trocar(novas) {
  pecas = novas;
  guardar(CHAVE, pecas);
  avisar();
}

addEventListener('storage', () => {
  pecas = ler();
  avisar();
});

export const separadas = {
  todas: () => pecas,
  tem: codigo => pecas.some(peca => peca.c === codigo),
  incluir: peca => trocar([...pecas, peca]),
  tirar: codigo => trocar(pecas.filter(peca => peca.c !== codigo)),
  aoMudar(ouvinte) {
    ouvintes.push(ouvinte);
    ouvinte();
  },
};
