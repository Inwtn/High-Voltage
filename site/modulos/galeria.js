import { $, $$, esperar } from './dom.js';
import { calmo } from './base.js';

const ESPERA_MAXIMA_DA_FOTO = 250;
const ALTURA_DA_BARRA = 60;

const janela = $('.zoom');
const foto = $('img', janela);
const botoes = $$('[data-zoom]');
let atual = 0;

const miniatura = () => $('img', botoes[atual]);

function mostrar(indice) {
  atual = (indice + botoes.length) % botoes.length;
  foto.classList.remove('perto2');
  foto.src = botoes[atual].dataset.zoom;
  foto.alt = miniatura()?.alt || $('h1').textContent;
  $('[data-pos]', janela).textContent = `${atual + 1} de ${botoes.length}`;
}

/** A miniatura cresce até virar a foto grande, e encolhe de volta ao fechar. */
async function transformar(de, para, mudar) {
  if (calmo || !document.startViewTransition || !de || !para) return mudar();
  de.style.viewTransitionName = 'foto';
  const transicao = document.startViewTransition(async () => {
    de.style.viewTransitionName = '';
    await mudar();
    para.style.viewTransitionName = 'foto';
  });
  try {
    await transicao.finished;
  } catch { /* a animação foi pulada */ }
  para.style.viewTransitionName = '';
  de.style.viewTransitionName = '';
}

function abrir(indice) {
  atual = indice;
  transformar(miniatura(), foto, async () => {
    mostrar(indice);
    janela.showModal();
    await Promise.race([foto.decode().catch(() => {}), esperar(ESPERA_MAXIMA_DA_FOTO)]);
  });
}

function fechar() {
  if (!janela.open) return;
  foto.classList.remove('perto2');
  miniatura()?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  transformar(foto, miniatura(), () => janela.close());
}

function mirar({ clientX, clientY }) {
  const area = janela.getBoundingClientRect();
  const x = (clientX - area.left) / area.width * 100;
  const y = (clientY - area.top) / (area.height - ALTURA_DA_BARRA) * 100;
  foto.style.transformOrigin = `${x}% ${y}%`;
}

const anterior = () => mostrar(atual - 1);
const proxima = () => mostrar(atual + 1);

botoes.forEach((botao, i) => botao.addEventListener('click', () => abrir(i)));
$('[data-ant]', janela).addEventListener('click', anterior);
$('[data-prox]', janela).addEventListener('click', proxima);
$('[data-fechar]', janela).addEventListener('click', fechar);
if (botoes.length < 2) $$('[data-ant],[data-prox]', janela).forEach(botao => { botao.hidden = true; });

janela.addEventListener('cancel', evento => {
  evento.preventDefault();
  fechar();
});
janela.addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowLeft') anterior();
  if (key === 'ArrowRight') proxima();
});
foto.addEventListener('click', evento => {
  mirar(evento);
  foto.classList.toggle('perto2');
});
foto.addEventListener('pointermove', evento => {
  if (foto.classList.contains('perto2')) mirar(evento);
});

// a miniatura fica de fundo até a foto grande chegar
const principal = $('.palco__img img');
const tirarFundo = () => { principal.style.backgroundImage = 'none'; };
if (principal.complete && principal.naturalWidth) tirarFundo();
else principal.addEventListener('load', tirarFundo, { once: true });
