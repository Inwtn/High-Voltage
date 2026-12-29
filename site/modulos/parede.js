import { $, $$, milhar } from './dom.js';
import { calmo, deslocamento, mudouDeLugar, primeiraVisita, SUAVE } from './base.js';

const vagas = $$('#filas .vaga');
const filas = $$('#filas .fila');
const porFila = filas[0].children.length;

const numero = (vaga, campo, vazio) => vaga.dataset[campo] ? Number(vaga.dataset[campo]) : vazio;
const preco = vaga => vaga.dataset.preco ? milhar(Number(vaga.dataset.preco)) : 'consulte';

const MODOS = {
  cor: { comparar: () => 0, etiqueta: preco },
  preco: { comparar: (a, b) => numero(b, 'preco', 0) - numero(a, 'preco', 0), etiqueta: preco },
  ano: {
    comparar: (a, b) => numero(a, 'ano', 9999) - numero(b, 'ano', 9999),
    etiqueta: vaga => vaga.dataset.ano || 'sem data',
  },
  marca: {
    comparar: (a, b) => a.dataset.marca.localeCompare(b.dataset.marca),
    etiqueta: vaga => vaga.dataset.marca,
  },
};

/** Na chegada, a luz acende numa guitarra de cada vez. */
function acenderLuzes() {
  filas.forEach((fila, f) => [...fila.children].forEach((vaga, i) => $('img', vaga).animate(
    [{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }],
    { duration: 620, delay: 60 + i * 34 + f * 150, easing: SUAVE, fill: 'backwards' },
  )));
}

function arrumar(modo) {
  const { comparar, etiqueta } = MODOS[modo];
  const antes = new Map(vagas.map(vaga => [vaga, vaga.getBoundingClientRect()]));
  const ordenadas = [...vagas].sort(comparar);
  ordenadas.forEach((vaga, i) => {
    filas[Math.floor(i / porFila)].append(vaga);
    $('.vaga__tag', vaga).textContent = etiqueta(vaga);
  });
  if (calmo) return;
  ordenadas.forEach((vaga, i) => {
    const [de, para] = [antes.get(vaga), vaga.getBoundingClientRect()];
    if (!mudouDeLugar(de, para)) return;
    vaga.animate(
      [{ transform: deslocamento(de, para) }, { transform: 'none' }],
      { duration: 520, delay: (i % porFila) * 14, easing: SUAVE, fill: 'backwards' },
    );
  });
}

if (!calmo && primeiraVisita && !location.hash) acenderLuzes();
$$('input[name=ordem]').forEach(opcao => {
  opcao.addEventListener('change', () => arrumar(opcao.value));
  if (opcao.checked && opcao.value !== 'cor') arrumar(opcao.value);
});
