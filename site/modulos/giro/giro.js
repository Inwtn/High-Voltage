import { $, $$, criar } from '../dom.js';
import { calmo } from '../base.js';
import { Camera, ZOOM_MAXIMO } from './camera.js';
import { criarCena } from './cena.js';
import { ligarGestos } from './gestos.js';
import { lerMalha } from './malha.js';

// Guitarra em 3D por cima da foto. Sem WebGL, ou se faltar um arquivo, a foto parada continua no lugar.

const casa = $('.palco__img[data-giro]');
const foto = $('img', casa);

async function buscar(arquivo) {
  const resposta = await fetch(casa.dataset.giro + arquivo);
  if (!resposta.ok) throw new Error(arquivo);
  return resposta;
}

async function buscarMalha() {
  const { body } = await buscar('malha.bin');
  return lerMalha(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

async function abrirFoto() {
  await foto.decode();
  return createImageBitmap(foto, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
}

// se a foto da peça for trocada por outra de proporção diferente, o volume segue com a textura dele
const encaixa = ({ larguraDaFoto, alturaDaFoto }, { width, height }) =>
  Math.abs(width * alturaDaFoto / (height * larguraDaFoto) - 1) < .01;

async function buscarImagem(arquivo) {
  const imagem = await (await buscar(arquivo)).blob();
  return createImageBitmap(imagem, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

class Visor {
  pronto = false;
  #quadroPedido = 0;
  #quadroAnterior = 0;
  #visivel = true;

  async montar() {
    this.tela = criar('canvas', { class: 'giro' });
    const gl = this.tela.getContext('webgl2', {
      antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power',
    });
    if (!gl) return;
    const [malha, ...imagens] = await Promise.all([buscarMalha(), buscarImagem('frente.webp'), buscarImagem('verso.webp'), abrirFoto()]);
    malha.fotoEncaixa = encaixa(malha, imagens.at(-1));
    this.malha = malha;
    this.camera = new Camera(malha);
    this.cena = criarCena(gl, malha, imagens, { bracoCortado: casa.closest('.alta') });
    this.#criarControles();
    this.#ligar();
    this.pronto = true;
    this.medir();
    this.desenhar();
    casa.classList.add('girando');
  }

  #criarControles() {
    const aproximar = matchMedia('(pointer: coarse)').matches ? 'abra dois dedos' : 'role';
    this.tela.tabIndex = 0;
    this.tela.setAttribute('role', 'img');
    this.tela.setAttribute('aria-label', `${foto.alt}, em 3D. Use as setas do teclado para girar e as teclas mais e menos para aproximar.`);
    this.dica = criar('p', { textContent: `Arraste para girar, ${aproximar} para aproximar` });
    this.outroLado = this.malha.semVerso ? null : criar('button', { type: 'button', textContent: 'Ver o verso' });
    this.mais = criar('button', { type: 'button', 'aria-label': 'Aproximar', textContent: '+' });
    this.menos = criar('button', { type: 'button', 'aria-label': 'Afastar', disabled: true, textContent: '−' });
    casa.append(
      this.tela,
      criar('div', { class: 'giro__txt' }, this.dica, this.outroLado),
      criar('div', { class: 'giro__zum' }, this.mais, this.menos),
    );
  }

  #ligar() {
    const { camera, tela } = this;
    ligarGestos(tela, camera, this);
    this.mais.addEventListener('click', () => this.aproximar(camera.zoomAlvo * 1.6));
    this.menos.addEventListener('click', () =>
      this.aproximar(camera.zoomAlvo / 1.6, camera.quadro.largura / 2, camera.quadro.altura / 2));
    this.outroLado?.addEventListener('click', () => this.#virar());
    tela.addEventListener('webglcontextlost', evento => {
      evento.preventDefault();
      this.desmontar();
    });
    new ResizeObserver(() => {
      if (!this.pronto) return;
      this.medir();
      this.acordar();
    }).observe(casa);
    new IntersectionObserver(entradas => {
      this.#visivel = entradas.at(-1).isIntersecting;
      if (this.#visivel) this.acordar();
    }).observe(casa);
  }

  #virar() {
    const { camera } = this;
    const destino = camera.anguloDoOutroLado();
    this.mexeu();
    camera.parar();
    if (calmo) {
      camera.giro = destino;
      camera.inclinacao = 0;
    } else camera.giroAlvo = destino;
    this.acordar();
  }

  /** A tela 3D cai exatamente em cima da foto parada. */
  medir() {
    const { clientWidth: largura, clientHeight: altura } = casa;
    if (!largura || !altura) return;
    const { alturaDaFoto, desvioX, desvioY } = this.malha;
    const [daCasa, daFoto] = [casa.getBoundingClientRect(), foto.getBoundingClientRect()];
    const larguraNatural = foto.naturalWidth || Number(foto.getAttribute('width'));
    const alturaNatural = foto.naturalHeight || Number(foto.getAttribute('height'));
    const ajuste = Math.min(daFoto.width / larguraNatural, daFoto.height / alturaNatural);
    const escala = ajuste * alturaNatural / alturaDaFoto;
    const densidade = Math.min(2, devicePixelRatio || 1);
    this.cena.redimensionar(Math.round(largura * densidade), Math.round(altura * densidade));
    this.camera.enquadrar({
      cx: daFoto.left - daCasa.left + daFoto.width / 2 + desvioX * escala,
      cy: daFoto.top - daCasa.top + daFoto.height / 2 - desvioY * escala,
      escala,
      largura,
      altura,
    });
  }

  desenhar() {
    this.cena.desenhar(this.camera);
    casa.style.setProperty('--repouso', this.camera.repouso);
    if (!this.outroLado) return;
    const texto = this.camera.deCostas ? 'Ver a frente' : 'Ver o verso';
    if (this.outroLado.textContent !== texto) this.outroLado.textContent = texto;
  }

  acordar() {
    if (this.#quadroPedido || !this.#visivel) return;
    this.#quadroPedido = requestAnimationFrame(agora => {
      this.#quadroPedido = 0;
      const segundos = Math.min(.05, (agora - this.#quadroAnterior) / 1000 || .016);
      this.#quadroAnterior = agora;
      const continua = this.camera.avancar(segundos);
      this.desenhar();
      if (continua) this.acordar();
    });
  }

  aproximar(zoom, x, y) {
    this.camera.aproximar(zoom, x, y);
    if (calmo) this.camera.chegarAoZoom();
    this.atualizarBotoes();
    this.acordar();
  }

  atualizarBotoes() {
    const { zoomAlvo } = this.camera;
    casa.classList.toggle('zum', zoomAlvo > 1);
    this.mais.disabled = zoomAlvo >= ZOOM_MAXIMO - .01;
    this.menos.disabled = zoomAlvo <= 1;
    if (zoomAlvo > 1) {
      this.#dispensarDica();
    }
  }

  mexeu() {
    this.camera.cancelarDestino();
    this.#dispensarDica();
  }

  #dispensarDica() {
    this.dica.classList.add('ja');
  }

  desmontar() {
    this.pronto = false;
    casa.classList.remove('girando', 'zum');
    this.tela?.remove();
    $$('.giro__txt,.giro__zum', casa).forEach(controle => controle.remove());
  }
}

const visor = new Visor();
const comecar = () => visor.montar().catch(() => visor.desmontar());
const esperarFolga = () => {
  if ('requestIdleCallback' in window) requestIdleCallback(comecar, { timeout: 1500 });
  else setTimeout(comecar, 300);
};

// na troca de página quem viaja é a foto, então ela volta a aparecer
addEventListener('pageswap', () => casa.classList.remove('girando', 'zum'));
addEventListener('pageshow', ({ persisted }) => {
  if (!persisted || !visor.pronto) return;
  casa.classList.add('girando');
  visor.aproximar(1);
});
if (document.readyState === 'complete') esperarFolga();
else addEventListener('load', esperarFolga, { once: true });

// para posicionar a guitarra pelo console
window.__giro = {
  pronto: () => visor.pronto,
  poe(giro, inclinacao = 0) {
    const { camera } = visor;
    camera.cancelarDestino();
    camera.parar();
    camera.giro = giro;
    camera.inclinacao = inclinacao;
    visor.desenhar();
  },
  zoom(zoom, x = 0, y = 0) {
    const { camera } = visor;
    camera.zoom = camera.zoomAlvo = zoom;
    Object.assign(camera, { ancora: null, x, y });
    camera.manterNaGuitarra();
    visor.atualizarBotoes();
    visor.desenhar();
  },
  estado() {
    const { giro, inclinacao, zoom, zoomAlvo, x, y, quadro } = visor.camera;
    return { yaw: giro, pit: inclinacao, Z: zoom, ZA: zoomAlvo, PX: x, PY: y, cx: quadro.cx, cy: quadro.cy };
  },
};
