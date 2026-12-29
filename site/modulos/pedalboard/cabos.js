import { calmo } from '../base.js';
import { alturaDo } from './prancha.js';

const TRACO = { fill: 'none', stroke: '#d3221a', 'stroke-width': '5', 'stroke-linecap': 'round' };

function cabo([x1, y1], [x2, y2]) {
  const curva = Math.max(16, Math.min(60, Math.abs(x1 - x2) / 2 + Math.abs(y1 - y2) / 4));
  const linha = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  linha.setAttribute('d', `M${x1},${y1} C${x1 - curva},${y1} ${x2 + curva},${y2} ${x2},${y2}`);
  for (const [nome, valor] of Object.entries(TRACO)) linha.setAttribute(nome, valor);
  return linha;
}

function correrSinal(linha) {
  const comprimento = linha.getTotalLength();
  const strokeDasharray = `${comprimento} ${comprimento}`;
  linha.animate(
    [{ strokeDasharray, strokeDashoffset: comprimento }, { strokeDasharray, strokeDashoffset: 0 }],
    { duration: 420, delay: 140, easing: 'ease-out', fill: 'backwards' },
  );
}

export function desenharCabos(svg, prancha, { animar = false } = {}) {
  const [largura, altura] = prancha.medidas;
  const postos = prancha.naOrdemDoSinal();
  const tomada = (posto, desvio) => [posto.x + desvio, posto.y + alturaDo(prancha.pedalDe(posto)) * .3];
  const entrada = posto => tomada(posto, prancha.pedalDe(posto).mm - 3);
  const saida = posto => tomada(posto, 3);

  const saidas = [[largura + 14, altura * .8], ...postos.map(saida)];
  const entradas = [...postos.map(entrada), [-14, altura * .2]];
  svg.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
  svg.replaceChildren(...(postos.length ? saidas.map((ponto, i) => cabo(ponto, entradas[i])) : []));
  if (animar && !calmo) [...svg.children].forEach(correrSinal);
}
