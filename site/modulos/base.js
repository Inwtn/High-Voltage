import { milhar } from './dom.js';

const { zap, horas, pix } = document.body.dataset;
const [abreSemana, fechaSemana, abreSabado, fechaSabado] = horas.split('-').map(Number);

export const loja = {
  descontoPix: Number(pix),
  semana: { abre: abreSemana, fecha: fechaSemana },
  sabado: { abre: abreSabado, fecha: fechaSabado },
  horarioDoDia: dia => dia === 6 ? loja.sabado : loja.semana,
};

export const reais = numero => `R$ ${milhar(Math.round(numero))}`;
export const linkDoWhatsapp = mensagem => `https://wa.me/${zap}?text=${encodeURIComponent(mensagem)}`;
export const abrirWhatsapp = linhas => open(linkDoWhatsapp(linhas.join('\n')), '_blank', 'noopener');

export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SUAVE = 'cubic-bezier(.2,.8,.2,1)';

export const deslocamento = (antes, depois) => `translate(${antes.left - depois.left}px,${antes.top - depois.top}px)`;
export const mudouDeLugar = (antes, depois) => antes.left !== depois.left || antes.top !== depois.top;

export const agoraEmSaoPaulo = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));

// o navegador pode proibir o armazenamento: nesse caso tudo funciona, mas só nesta página
export function lerGuardado(chave) {
  try {
    return JSON.parse(localStorage.getItem(chave));
  } catch {
    return null;
  }
}

export function guardar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch { /* segue sem guardar */ }
}

function marcarVisita() {
  try {
    const jaEntrou = sessionStorage.getItem('hv-entrou');
    sessionStorage.setItem('hv-entrou', '1');
    return !jaEntrou;
  } catch {
    return false;
  }
}

export const primeiraVisita = marcarVisita();
