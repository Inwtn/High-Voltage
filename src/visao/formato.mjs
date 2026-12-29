export const NOME_DA_CATEGORIA = {
  guitarras: 'Guitarras',
  pedais: 'Pedais',
  amplificadores: 'Amplificadores',
  acessorios: 'Cordas',
};

export const milhar = numero => numero.toLocaleString('pt-BR');

export const reais = numero => `R$ ${milhar(Math.round(numero))}`;

export const reaisComCentavos = numero => Number.isInteger(numero)
  ? reais(numero)
  : `R$ ${numero.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const precoDe = peca => peca.preco ? reais(peca.preco) : 'Preço no WhatsApp';

export const etiquetaDePreco = peca => peca.preco ? milhar(peca.preco) : 'consulte';

export const linkDoWhatsapp = (loja, mensagem) => `https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(mensagem)}`;

export function horarios({ horario: { semana, sabado } }) {
  const faixa = ([abre, fecha]) => `${abre}h às ${fecha}h`;
  return { semana: `Segunda a sexta, ${faixa(semana)}`, sabado: `Sábado, ${faixa(sabado)}` };
}
