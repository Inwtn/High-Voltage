import { guardar, lerGuardado } from '../base.js';

// O pedalboard montado. Posições em milímetros, para valer em qualquer tela.

const CHAVE = 'hv-board';
const TAMANHOS = ['46x32', '61x32', '81x41'];
const TAMANHO_INICIAL = '61x32';
const FOLGA = 8;
const PASSO_DA_BUSCA = 6;

const entre = (valor, maximo) => Math.max(0, Math.min(maximo, valor));
export const alturaDo = pedal => pedal.mm * pedal.r;

export class Prancha {
  constructor(pedais) {
    this.pedais = new Map(pedais.map(pedal => [pedal.c, pedal]));
    this.tamanho = TAMANHO_INICIAL;
    this.postos = [];
    this.#recuperar();
  }

  #recuperar() {
    const { tam, pos } = lerGuardado(CHAVE) || {};
    if (!TAMANHOS.includes(tam) || !Array.isArray(pos)) return;
    this.tamanho = tam;
    this.postos = pos
      .filter(posto => posto && this.pedais.has(posto.c) && isFinite(posto.x) && isFinite(posto.y))
      .map(({ c, x, y }) => this.manterDentro({ c, x: Number(x), y: Number(y) }));
  }

  guardar() {
    guardar(CHAVE, { tam: this.tamanho, pos: this.postos });
  }

  get medidas() {
    return this.tamanho.split('x').map(centimetros => centimetros * 10);
  }

  pedalDe(posto) {
    return this.pedais.get(posto.c);
  }

  tem(codigo) {
    return this.postos.some(posto => posto.c === codigo);
  }

  manterDentro(posto) {
    const [largura, altura] = this.medidas;
    const pedal = this.pedalDe(posto);
    posto.x = entre(posto.x, largura - pedal.mm);
    posto.y = entre(posto.y, altura - alturaDo(pedal));
    return posto;
  }

  #encosta(a, b) {
    const [pedalA, pedalB] = [this.pedalDe(a), this.pedalDe(b)];
    return a.x < b.x + pedalB.mm && a.x + pedalA.mm > b.x
      && a.y < b.y + alturaDo(pedalB) && a.y + alturaDo(pedalA) > b.y;
  }

  estaLivre(posto) {
    return !this.postos.some(outro => outro.c !== posto.c && this.#encosta(posto, outro));
  }

  /** Procura lugar da direita para a esquerda, que é a ordem do sinal. */
  #acharLugar(codigo) {
    const [largura, altura] = this.medidas;
    const pedal = this.pedais.get(codigo);
    for (let y = altura - alturaDo(pedal) - FOLGA; y >= 0; y -= PASSO_DA_BUSCA) {
      for (let x = largura - pedal.mm - FOLGA; x >= 0; x -= PASSO_DA_BUSCA) {
        const posto = { c: codigo, x, y };
        if (this.estaLivre(posto)) return posto;
      }
    }
    return null;
  }

  /** Devolve se coube. */
  por(codigo) {
    const posto = this.#acharLugar(codigo);
    if (posto) this.postos.push(posto);
    return Boolean(posto);
  }

  tirar(codigo) {
    this.postos = this.postos.filter(posto => posto.c !== codigo);
  }

  esvaziar() {
    this.postos = [];
  }

  /** Rearruma tudo no novo tamanho e devolve quantos pedais não couberam. */
  mudarTamanho(tamanho) {
    const anteriores = this.postos;
    this.tamanho = tamanho;
    this.postos = [];
    for (const posto of anteriores) {
      this.manterDentro(posto);
      if (this.estaLivre(posto)) this.postos.push(posto);
      else this.por(posto.c);
    }
    return anteriores.length - this.postos.length;
  }

  /** O sinal passa primeiro pela fila de baixo, sempre da direita para a esquerda. */
  naOrdemDoSinal() {
    const meio = this.medidas[1] / 2;
    const embaixo = posto => posto.y + alturaDo(this.pedalDe(posto)) / 2 > meio;
    return [...this.postos].sort((a, b) => embaixo(b) - embaixo(a) || b.x - a.x);
  }
}
