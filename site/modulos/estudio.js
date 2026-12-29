import { $, $$ } from './dom.js';
import { calmo } from './base.js';

const estudio = $('.estudio');
const cena = $('.estudio__cena');
const tela = $('canvas', cena);
const foto = $('img', cena);
const leve = navigator.connection?.saveData || (navigator.deviceMemory ?? 8) < 4;

const VERTICE = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = vec2(p.x + 1., 1. - p.y) * .5; gl_Position = vec4(p, 0., 1.); }`;
/* Três planos: parede com piso (0), amplificadores e bancada (r), guitarra do chão e lâmpadas (g).
   Cada um anda conforme a distância da câmera; uAtras guarda o que existe atrás dos objetos. */
const FRAGMENTO = `#version 300 es
precision highp float;
in vec2 v; out vec4 cor;
uniform sampler2D uFoto, uAtras, uCamadas, uGanho;
uniform vec2 uOlho;
uniform vec4 uLente, uFoco, uLetreiro;
uniform float uPerto, uDestaque, uNeon;
const float PAREDE = 1. / 6.4;
vec2 anda(float inverso) { return uOlho * (inverso - PAREDE) * uLente.x * vec2(1. / uLente.y, 1.); }
float corte(float a) { return smoothstep(.3, .85, a); }
void main() {
  vec2 q = vec2(.5, .04) + (v - vec2(.5, .04)) / uPerto + uOlho * vec2(.012, .006);
  vec2 fundo = q + anda(max(PAREDE, (q.y - .5 + uLente.z) / (uLente.x * 1.42)));
  vec2 meio = q + anda(1. / 5.75), frente = q + anda(1. / 4.7);
  float m = corte(texture(uCamadas, meio).r), f = corte(texture(uCamadas, frente).g);
  vec3 c = mix(texture(uFoto, fundo, -.4).rgb, texture(uAtras, fundo).rgb, texture(uCamadas, fundo).b);
  c = mix(c, mix(texture(uFoto, meio, -.4).rgb, texture(uAtras, meio).rgb, texture(uCamadas, meio).g), m);
  c = mix(c, texture(uFoto, frente, -.4).rgb, f);
  float luz = 1. - smoothstep(.75, 1.7, length((q - uFoco.xy) / uFoco.zw));
  c = mix(c, c * mix(vec3(.5), texture(uGanho, q).rgb * 4., luz), uDestaque);
  float vermelho = max(0., c.r - max(c.g, c.b)) * (1. - smoothstep(.8, 2.2, length((q - uLetreiro.xy) / uLetreiro.zw)));
  cor = vec4(c - vec3(1., .5, .5) * vermelho * uNeon, 1.);
}`;

const VISTAS = {
  pc: { proporcao: 16 / 9, campo: 33, letreiro: [.628, .14, .12, .16] },
  cel: { proporcao: 3 / 4, campo: 35, letreiro: [.5, .15, .26, .14] },
};

function programar(gl) {
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
    const parte = gl.createShader(tipo);
    gl.shaderSource(parte, fonte);
    gl.compileShader(parte);
    gl.attachShader(programa, parte);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa));
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(programa, 'p'), 2, gl.FLOAT, false, 0, 0);
  return programa;
}

async function vestir(gl, programa, nome, unidade, origem) {
  const imagem = typeof origem === 'string' ? Object.assign(new Image(), { src: origem }) : origem;
  await imagem.decode();
  gl.activeTexture(gl.TEXTURE0 + unidade);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagem);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const lado of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, lado, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(programa, nome), unidade);
}

async function ligar() {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const programa = programar(gl), nome = foto.currentSrc.includes('/cel') ? 'cel' : 'pc', vista = VISTAS[nome];
  const u = Object.fromEntries(['uOlho', 'uLente', 'uFoco', 'uLetreiro', 'uPerto', 'uDestaque', 'uNeon'].map(n => [n, gl.getUniformLocation(programa, n)]));
  await Promise.all([['uFoto', foto], ['uAtras', `estudio/${nome}-atras.webp`], ['uCamadas', `estudio/${nome}-camadas.webp`], ['uGanho', `estudio/${nome}-ganho.webp`]]
    .map(([uniforme, origem], i) => vestir(gl, programa, uniforme, i, origem)));
  const lente = 1 / (2 * Math.tan(vista.campo * Math.PI / 360));
  gl.uniform4f(u.uLente, lente, vista.proporcao, lente * -.0094, 0);
  gl.uniform4f(u.uLetreiro, ...vista.letreiro);

  const agora = { x: 0, y: 0, perto: 1.03, destaque: 0 }, alvo = { ...agora };
  const pontos = $$('.ponto', cena);
  /* quanto um objeto a esta distância sai do lugar, em fração da cena */
  const desvio = distancia => {
    const anda = (1 / distancia - 1 / 6.4) * lente;
    return [agora.x * (.012 + anda / vista.proporcao), agora.y * (.006 + anda)];
  };
  let foco = [.5, .5, .2, .3, 6.4], quadro = 0, antes = 0, tempo = 0, mouse = false;
  const desenhar = t => {
    const dt = Math.min((t - antes) / 1000, .05);
    antes = t;
    tempo += dt;
    if (!mouse && !calmo) { alvo.x = Math.sin(tempo * .32) * .3; alvo.y = Math.sin(tempo * .21) * .1; }
    for (const k in agora) agora[k] += (alvo[k] - agora[k]) * (1 - Math.exp(-dt * (k === 'destaque' ? 9 : 3.6)));
    const piscada = tempo % 9;
    gl.uniform2f(u.uOlho, agora.x, agora.y);
    const [fx, fy] = desvio(foco[4]), [px, py] = desvio(6.4);
    gl.uniform4f(u.uFoco, foco[0] - fx + px, foco[1] - fy + py, foco[2], foco[3]);
    for (const ponto of pontos) {
      const [x, y] = desvio(+ponto.dataset.distancia);
      ponto.style.translate = `${-x * largura}px ${-y * largura / vista.proporcao}px`;
    }
    gl.uniform1f(u.uPerto, agora.perto);
    gl.uniform1f(u.uDestaque, agora.destaque);
    gl.uniform1f(u.uNeon, calmo || piscada < 8.6 ? 0 : .45 * Math.abs(Math.sin(piscada * 21)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    tela.classList.add('pronta');
    quadro = requestAnimationFrame(desenhar);
  };
  let largura = cena.offsetWidth;
  const medir = () => {
    largura = cena.offsetWidth;
    const nitidez = Math.min(devicePixelRatio, 2, 3840 / tela.clientWidth);
    tela.width = tela.clientWidth * nitidez;
    tela.height = tela.clientHeight * nitidez;
    gl.viewport(0, 0, tela.width, tela.height);
  };
  medir();
  new ResizeObserver(medir).observe(tela);
  new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(quadro);
    if (isIntersecting) { antes = performance.now(); quadro = requestAnimationFrame(desenhar); }
  }).observe(tela);
  tela.addEventListener('webglcontextlost', () => { cancelAnimationFrame(quadro); tela.remove(); });

  if (!calmo) {
    estudio.addEventListener('pointermove', evento => {
      if (evento.pointerType === 'touch') return;
      mouse = true;
      alvo.x = (evento.clientX / innerWidth - .5) * .95;
      alvo.y = (evento.clientY / innerHeight - .5) * .4;
    });
    estudio.addEventListener('pointerleave', () => { mouse = false; });
    addEventListener('scroll', () => { alvo.perto = 1.03 + Math.min(1, scrollY / estudio.offsetHeight) * .1; }, { passive: true });
  }
  for (const ponto of pontos) {
    const acender = () => {
      const { offsetLeft: x, offsetTop: y, offsetWidth: l, offsetHeight: a } = ponto, { offsetWidth: L, offsetHeight: A } = cena;
      foco = [(x + l / 2) / L, (y + a / 2) / A, l / L * .62, a / A * .56, +ponto.dataset.distancia];
      alvo.destaque = 1;
    };
    const apagar = () => { alvo.destaque = 0; };
    for (const [evento, acao] of [['pointerenter', acender], ['focus', acender], ['pointerleave', apagar], ['blur', apagar]]) ponto.addEventListener(evento, acao);
  }
}
if (!leve) ligar().catch(() => tela.remove());

function observar(alvos, acao, opcoes) {
  const olheiro = new IntersectionObserver(mudancas => mudancas.forEach(acao), opcoes);
  alvos.forEach(alvo => olheiro.observe(alvo));
}
if (!calmo) {
  document.documentElement.classList.add('revela');
  observar($$('.ambiente, .fecho'), ({ target, isIntersecting }) => isIntersecting && target.classList.add('chegou'), { threshold: .2 });
}

const atalho = $('.atalho');
const aVista = new Set();
observar($$('main a[href="catalogo.html"]'), ({ target, isIntersecting }) => {
  aVista[isIntersecting ? 'add' : 'delete'](target);
  atalho.classList.toggle('visivel', !aVista.size);
});
