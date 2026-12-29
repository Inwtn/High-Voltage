const DISPONIVEL = 'Disponível';
const FOTO_DE_REFERENCIA = 'Foto de referência';

export const FICHA_INCOMPLETA = 'A loja está completando a ficha desta peça. Peça os detalhes no WhatsApp.';

export const nomeDaFoto = (peca, indice) =>
  peca.fotos[indice]?.site || `${peca.codigo.toLowerCase()}-${indice + 1}`;

export const fixarNomesDasFotos = peca =>
  peca.fotos.forEach((foto, i) => { foto.site = nomeDaFoto(peca, i); });

export const nomeCompleto = ({ marca, modelo, sub }) => [marca, modelo, sub].filter(Boolean).join(' ');

export const ehFotoDeReferencia = nota => nota.startsWith(FOTO_DE_REFERENCIA);

const ehEntrega = garantia => garantia.startsWith(DISPONIVEL);

export const textoDaEntrega = peca => (peca.garantias || []).find(ehEntrega) || '';

export const diasDeEntrega = peca => Number(textoDaEntrega(peca).match(/em (\d+)/)?.[1] || 0);

export function garantiaDeEntrega(dias) {
  if (dias <= 0) return `${DISPONIVEL} · pronta entrega`;
  return `${DISPONIVEL} em ${dias} ${dias > 1 ? 'dias úteis' : 'dia útil'} · pronta entrega`;
}

export function definirEntrega(peca, dias) {
  peca.garantias = [garantiaDeEntrega(dias), ...(peca.garantias || []).filter(g => !ehEntrega(g))];
}

export const numeroDoCodigo = codigo => Number(codigo.slice(4));

export const montarCodigo = (sigla, numero) => `${sigla}-${String(numero).padStart(4, '0')}`;
