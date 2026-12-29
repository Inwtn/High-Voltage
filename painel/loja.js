import { $, criar } from '/modulos/dom.js';
import { pedir } from './api.js';
import { botao, campo, escolha, parte, recado, tentar } from './componentes.js';
import { estoque, recarregar } from './estoque.js';

const numero = (min, max, value) => criar('input', { type: 'number', min, max, value });
const horario = horas => horas.map(hora => numero(0, 24, hora));

const camposDeHorario = (dia, [abre, fecha]) =>
  criar('div', { class: 'grade larga' }, campo(`${dia}: abre às`, abre), campo('fecha às', fecha));

function escolhaDeDestaque(codigo = '') {
  const pecas = estoque.produtos
    .filter(peca => peca.categoria !== 'acessorios')
    .map(peca => [peca.codigo, peca.nome])
    .sort(([, a], [, b]) => a.localeCompare(b));
  return escolha([['', 'Nenhuma'], ...pecas], codigo);
}

export function mostrarLoja() {
  const { loja } = estoque;
  const destaque = loja.destaque || {};
  const aviso = criar('input', { value: loja.aviso || '', maxLength: 160 });
  const peca = escolhaDeDestaque(destaque.codigo);
  const titulo = criar('input', { value: destaque.titulo || '', maxLength: 120 });
  const texto = criar('textarea', { value: destaque.texto || '', rows: 4 });
  const semana = horario(loja.horario.semana);
  const sabado = horario(loja.horario.sabado);
  const whatsapp = criar('input', { value: loja.telefone, inputMode: 'tel' });
  const pix = numero(0, 50, Math.round(loja.descontoPix * 100));
  const parcelas = numero(1, 24, loja.parcelas);
  const valores = entradas => entradas.map(entrada => entrada.value);

  const salvar = ({ target }) => tentar(async () => {
    await pedir('loja', {
      aviso: aviso.value,
      whatsapp: whatsapp.value,
      semana: valores(semana),
      sabado: valores(sabado),
      pix: pix.value,
      parcelas: parcelas.value,
      destaque: { codigo: peca.value, titulo: titulo.value, texto: texto.value },
    });
    await recarregar();
    recado('Salvo. Para ir ao ar, clique em Publicar.');
  }, target);

  $('#f-loja').replaceChildren(
    parte('Aviso no topo do site', campo('Aviso', aviso, 'Ex.: Fechado de 24/12 a 02/01. Vazio, não aparece.')),
    parte('Peça em destaque na página inicial', criar('div', { class: 'grade' },
      campo('Peça', peca, 'A foto dela aparece quando alguém compartilha a página inicial.', true),
      campo('Título', titulo, 'Guardado com a peça. A página inicial de hoje não mostra o título nem o texto.', true),
      campo('Texto', texto))),
    parte('Atendimento', criar('div', { class: 'grade' },
      camposDeHorario('Segunda a sexta', semana),
      camposDeHorario('Sábado', sabado),
      campo('WhatsApp', whatsapp))),
    parte('Pagamento', criar('div', { class: 'grade' },
      campo('Desconto no Pix, em %', pix),
      campo('Parcelas sem juros', parcelas))),
    botao('Salvar', salvar));
}
