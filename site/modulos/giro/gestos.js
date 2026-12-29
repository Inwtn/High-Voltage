import { calmo } from '../base.js';
import { limitar } from './camera.js';

const PIXELS_POR_UNIDADE_DA_RODA = [1, 32, 400];
const SETAS = { ArrowLeft: [-.26, 0], ArrowRight: [.26, 0], ArrowUp: [0, -.16], ArrowDown: [0, .16] };

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const naJanela = evento => ({ x: evento.clientX, y: evento.clientY, quando: evento.timeStamp });

/** `visor` é quem mostra: aproximar(zoom, x, y), acordar(), mexeu() e atualizarBotoes(). */
export function ligarGestos(tela, camera, visor) {
  const naTela = evento => {
    const area = tela.getBoundingClientRect();
    return { x: evento.clientX - area.left, y: evento.clientY - area.top };
  };
  ligarRoda(tela, camera, visor, naTela);
  ligarToque(tela, camera, visor, naTela);
  ligarTeclado(tela, camera, visor);
}

/** Aproxima quando a página já está no topo. Sem zoom, rolar para baixo segue rolando a página. */
function ligarRoda(tela, camera, visor, naTela) {
  let rolouEm = -1e4;
  let passouEm = -1e4;
  let aproximouEm = -1e4;
  addEventListener('scroll', () => { rolouEm = performance.now(); }, { passive: true });

  tela.addEventListener('wheel', evento => {
    const agora = performance.now();
    const rolagem = evento.deltaY * PIXELS_POR_UNIDADE_DA_RODA[evento.deltaMode];
    if (!evento.ctrlKey && camera.zoomAlvo <= 1) {
      if (rolagem > 0 && agora - aproximouEm < 350) {
        aproximouEm = agora;
        evento.preventDefault();
        return;
      }
      if (rolagem >= 0 || scrollY > 2 || agora - rolouEm < 260 || agora - passouEm < 260) {
        passouEm = agora;
        return;
      }
    }
    evento.preventDefault();
    if (!rolagem) return;
    aproximouEm = agora;
    const { x, y } = naTela(evento);
    const forca = evento.ctrlKey ? .01 : .0021;
    visor.aproximar(camera.zoomAlvo * Math.exp(-limitar(rolagem, -240, 240) * forca), x, y);
  }, { passive: false });
}

function ligarToque(tela, camera, visor, naTela) {
  const dedos = new Map();
  let pinca = null;
  let arrastando = null;
  let ultimo = null;
  let descida = null;
  let toqueAnterior = null;

  const pegar = (dedo, ponto) => {
    arrastando = dedo;
    ultimo = ponto;
    camera.segurada = dedo !== null;
  };

  const lerPinca = () => {
    const [a, b] = [...dedos.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, abertura: Math.max(20, distancia(a, b)) };
  };

  function moverPinca() {
    const nova = lerPinca();
    const ponto = camera.pontoEm(pinca.x, pinca.y);
    camera.definirZoom(camera.zoom * nova.abertura / pinca.abertura);
    camera.levarPontoPara(ponto, nova.x, nova.y);
    pinca = nova;
    visor.atualizarBotoes();
    visor.acordar();
  }

  function arrastar(evento) {
    const agora = naJanela(evento);
    const [dx, dy] = [agora.x - ultimo.x, agora.y - ultimo.y];
    if (!dx && !dy) return;
    const segundos = Math.max(.004, (agora.quando - ultimo.quando) / 1000);
    ultimo = agora;
    if (camera.zoomAlvo > 1) {
      camera.deslizar(evento.shiftKey ? dx : 0, dy);
      if (evento.shiftKey) {
        camera.velocidade.giro = 0;
        visor.acordar();
        return;
      }
    }
    const porPixel = 2.6 / limitar(tela.parentElement.clientWidth, 240, 440);
    const giro = dx * porPixel / Math.sqrt(camera.zoom);
    const inclinacaoAnterior = camera.inclinacao;
    camera.girarPara(camera.giro + giro);
    if (camera.zoomAlvo <= 1) camera.inclinarPara(camera.inclinacao + dy * porPixel * .7);
    const misturar = (velocidade, passo) => velocidade * .6 + passo / segundos * .4;
    camera.velocidade = {
      giro: misturar(camera.velocidade.giro, giro),
      inclinacao: misturar(camera.velocidade.inclinacao, camera.inclinacao - inclinacaoAnterior),
    };
    visor.mexeu();
    visor.acordar();
  }

  function soltarPinca(evento) {
    if (dedos.size > 1) return;
    pinca = null;
    if (camera.zoom < 1.06) visor.aproximar(1);
    const [restante] = dedos;
    if (!restante) return;
    const [dedo, ponto] = restante;
    const area = tela.getBoundingClientRect();
    pegar(dedo, { x: ponto.x + area.left, y: ponto.y + area.top, quando: evento.timeStamp });
  }

  function conferirToqueDuplo(evento) {
    const toque = naJanela(evento);
    if (!descida || toque.quando - descida.quando >= 300 || distancia(toque, descida) >= 9) return;
    const duplo = toqueAnterior && toque.quando - toqueAnterior.quando < 420 && distancia(toque, toqueAnterior) < 30;
    toqueAnterior = duplo ? null : toque;
    if (!duplo) return;
    const { x, y } = naTela(evento);
    visor.mexeu();
    visor.aproximar(camera.zoomAlvo > 1 ? 1 : 2.5, x, y);
  }

  function soltar(evento) {
    dedos.delete(evento.pointerId);
    if (pinca) return soltarPinca(evento);
    if (evento.pointerId !== arrastando) return;
    if (evento.type === 'pointerup') conferirToqueDuplo(evento);
    const parado = evento.timeStamp - ultimo.quando > 90;
    pegar(null, ultimo);
    tela.classList.remove('pega');
    if (parado || calmo) camera.parar();
    camera.velocidade = {
      giro: limitar(camera.velocidade.giro, -9, 9),
      inclinacao: limitar(camera.velocidade.inclinacao, -4, 4),
    };
    visor.acordar();
  }

  tela.addEventListener('pointerdown', evento => {
    if (evento.button) return;
    dedos.set(evento.pointerId, naTela(evento));
    tela.setPointerCapture(evento.pointerId);
    if (dedos.size > 2) return;
    camera.parar();
    camera.cancelarDestino();
    if (dedos.size === 2) {
      pinca = lerPinca();
      descida = null;
      pegar(null, ultimo);
      return;
    }
    descida = naJanela(evento);
    pegar(evento.pointerId, descida);
    tela.classList.add('pega');
  });
  tela.addEventListener('pointermove', evento => {
    if (dedos.has(evento.pointerId)) dedos.set(evento.pointerId, naTela(evento));
    if (pinca && dedos.size > 1) moverPinca();
    else if (evento.pointerId === arrastando) arrastar(evento);
  });
  tela.addEventListener('pointerup', soltar);
  tela.addEventListener('pointercancel', soltar);
  tela.addEventListener('dragstart', evento => evento.preventDefault());
  for (const tipo of ['touchstart', 'touchmove']) {
    tela.addEventListener(tipo, evento => {
      if (evento.touches.length > 1 && evento.cancelable) evento.preventDefault();
    }, { passive: false });
  }
}

function ligarTeclado(tela, camera, visor) {
  const zoomDaTecla = tecla => ({
    '+': camera.zoomAlvo * 1.5,
    '=': camera.zoomAlvo * 1.5,
    '-': camera.zoomAlvo / 1.5,
    0: 1,
    Escape: camera.zoomAlvo > 1 ? 1 : 0,
  })[tecla];

  tela.addEventListener('keydown', evento => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    const zoom = zoomDaTecla(evento.key);
    const seta = SETAS[evento.key];
    if (!zoom && !seta) return;
    evento.preventDefault();
    if (zoom) {
      visor.mexeu();
      visor.aproximar(zoom);
      return;
    }
    const [giro, inclinacao] = seta;
    if (camera.zoomAlvo > 1 && inclinacao) {
      camera.deslizar(0, inclinacao < 0 ? 70 : -70);
    } else {
      visor.mexeu();
      camera.girarPara(camera.giro + giro);
      camera.inclinarPara(camera.inclinacao + inclinacao);
    }
    visor.acordar();
  });
}
