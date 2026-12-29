const GIRO_MAXIMO_SEM_VERSO = 1.2;
const INCLINACAO_MAXIMA = 1.2;
const DURACAO_DA_ABERTURA = 2600;
export const ZOOM_MAXIMO = 4;

export const limitar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));

/** De onde se vê a guitarra: ângulos, zoom, deslocamento e o movimento em andamento. */
export class Camera {
  giro = 0;
  inclinacao = 0;
  velocidade = { giro: 0, inclinacao: 0 };
  giroAlvo = null;
  inicioDaAbertura = 0;
  segurada = false;
  zoom = 1;
  zoomAlvo = 1;
  x = 0;
  y = 0;
  ancora = null;
  quadro = { cx: 0, cy: 0, escala: 1, largura: 1, altura: 1 };

  constructor({ alturaDaFoto, semVerso }) {
    this.alturaDaFoto = alturaDaFoto;
    this.semVerso = semVerso;
  }

  get deCostas() {
    return Math.cos(this.giroAlvo ?? this.giro) < 0;
  }

  enquadrar(quadro) {
    this.quadro = quadro;
    this.manterNaGuitarra();
  }

  /** Com zoom, a vista anda só até as pontas da guitarra. */
  manterNaGuitarra() {
    const sobra = this.alturaDaFoto * this.quadro.escala * (this.zoom - 1);
    this.x = limitar(this.x, -.24 * sobra, .24 * sobra);
    this.y = limitar(this.y, -.53 * sobra, .53 * sobra);
  }

  girarPara(angulo) {
    this.giro = this.semVerso ? limitar(angulo, -GIRO_MAXIMO_SEM_VERSO, GIRO_MAXIMO_SEM_VERSO) : angulo;
  }

  inclinarPara(angulo) {
    this.inclinacao = limitar(angulo, -INCLINACAO_MAXIMA, INCLINACAO_MAXIMA);
  }

  parar() {
    this.velocidade = { giro: 0, inclinacao: 0 };
  }

  cancelarDestino() {
    this.inicioDaAbertura = 0;
    this.giroAlvo = null;
  }

  /** O ângulo mais próximo em que o outro lado aparece. */
  anguloDoOutroLado() {
    const lado = this.deCostas ? 0 : Math.PI;
    const volta = 2 * Math.PI;
    return Math.round((this.giro - lado) / volta) * volta + lado;
  }

  /** O ponto da guitarra que está debaixo de um ponto da tela. */
  pontoEm(x, y) {
    return { x: (x - this.quadro.cx - this.x) / this.zoom, y: (y - this.quadro.cy - this.y) / this.zoom };
  }

  levarPontoPara(ponto, x, y) {
    this.x = x - this.quadro.cx - ponto.x * this.zoom;
    this.y = y - this.quadro.cy - ponto.y * this.zoom;
    this.manterNaGuitarra();
  }

  /** O zoom fecha em volta do ponto dado, que não sai do lugar. */
  aproximar(zoom, x = this.quadro.cx, y = this.quadro.altura * .62) {
    this.zoomAlvo = limitar(zoom, 1, ZOOM_MAXIMO);
    if (this.zoomAlvo < 1.03) this.zoomAlvo = 1;
    this.ancora = { x, y, ponto: this.pontoEm(x, y) };
  }

  chegarAoZoom() {
    this.zoom = this.zoomAlvo;
    this.#seguirAncora();
  }

  definirZoom(zoom) {
    this.zoom = this.zoomAlvo = limitar(zoom, 1, ZOOM_MAXIMO);
    this.ancora = null;
  }

  deslizar(x, y) {
    this.ancora = null;
    this.x += x;
    this.y += y;
    this.manterNaGuitarra();
  }

  #seguirAncora() {
    if (this.ancora) this.levarPontoPara(this.ancora.ponto, this.ancora.x, this.ancora.y);
    else this.manterNaGuitarra();
  }

  /** Anda o movimento até o instante dado. Devolve se ainda falta. */
  avancar(agora, segundos) {
    const aproximando = this.#avancarZoom(segundos);
    return this.#avancarGiro(agora, segundos) || aproximando;
  }

  #avancarZoom(segundos) {
    if (this.zoom === this.zoomAlvo) return false;
    const falta = Math.log(this.zoomAlvo / this.zoom);
    const chegou = Math.abs(falta) < .002;
    this.zoom = chegou ? this.zoomAlvo : this.zoom * Math.exp(falta * (1 - Math.exp(-segundos * 13)));
    this.#seguirAncora();
    if (this.zoom === this.zoomAlvo) this.ancora = null;
    return !chegou;
  }

  #avancarGiro(agora, segundos) {
    if (this.inicioDaAbertura) return this.#avancarAbertura(agora);
    if (this.giroAlvo !== null) return this.#avancarAteOAlvo(segundos);
    const { giro, inclinacao } = this.velocidade;
    if (this.segurada || (Math.abs(giro) <= .02 && Math.abs(inclinacao) <= .02)) return false;
    this.girarPara(this.giro + giro * segundos);
    this.inclinarPara(this.inclinacao + inclinacao * segundos);
    const atrito = Math.exp(-segundos * 2.6);
    this.velocidade = { giro: giro * atrito, inclinacao: inclinacao * atrito * atrito };
    return true;
  }

  /** Na chegada, a guitarra balança para mostrar que gira. */
  #avancarAbertura(agora) {
    const parte = (agora - this.inicioDaAbertura) / DURACAO_DA_ABERTURA;
    if (parte >= 1) {
      this.inicioDaAbertura = 0;
      this.giro = 0;
      return false;
    }
    if (parte > 0) this.giro = Math.sin(parte * Math.PI * 2) * .62 * Math.sin(parte * Math.PI) ** .6;
    return true;
  }

  #avancarAteOAlvo(segundos) {
    const falta = this.giroAlvo - this.giro;
    const resto = Math.exp(-segundos * 7);
    this.giro += falta * (1 - resto);
    this.inclinacao *= resto;
    if (Math.abs(falta) >= .002 || Math.abs(this.inclinacao) >= .002) return true;
    this.giro = this.giroAlvo;
    this.inclinacao = 0;
    this.giroAlvo = null;
    return false;
  }
}
