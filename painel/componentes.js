import { $, criar } from '/modulos/dom.js';

export const botao = (texto, onclick, classe = 'btn') =>
  criar('button', { type: 'button', class: classe, textContent: texto, onclick });

export const campo = (titulo, entrada, dica, larga) => criar('label', { class: `campo${larga ? ' larga' : ''}` },
  criar('span', { textContent: titulo }),
  entrada,
  dica && criar('small', { textContent: dica }));

export const parte = (titulo, ...conteudo) =>
  criar('section', { class: 'parte' }, titulo && criar('h2', { textContent: titulo }), ...conteudo);

export function escolha(opcoes, valor) {
  const lista = criar('select', {}, opcoes.map(([codigo, texto]) => new Option(texto, codigo)));
  lista.value = valor;
  return lista;
}

export const cabecalho = (titulo, fechar) =>
  criar('div', { class: 'cab' }, criar('h1', { textContent: titulo }), botao('Fechar', fechar, 'leve'));

let sumir;

export function recado(texto, { erro, desfazer } = {}) {
  const caixa = $('#recado');
  clearTimeout(sumir);
  caixa.className = erro ? 'erro' : '';
  caixa.replaceChildren(texto);
  if (desfazer) {
    caixa.append(criar('button', {
      type: 'button',
      textContent: 'Desfazer',
      onclick: () => {
        caixa.hidden = true;
        desfazer();
      },
    }));
  }
  // esconder e medir antes de mostrar faz a animação de entrada começar de novo
  caixa.hidden = true;
  void caixa.offsetWidth;
  caixa.hidden = false;
  ($('dialog[open]') || document.body).append(caixa);
  sumir = setTimeout(() => { caixa.hidden = true; }, erro || desfazer ? 9000 : 3500);
}

/** Faz o trabalho com o botão travado e mostra o erro, se houver. */
export async function tentar(trabalho, acionado) {
  if (acionado) acionado.disabled = true;
  try {
    return await trabalho();
  } catch (erro) {
    recado(erro.message, { erro: true });
    return null;
  } finally {
    if (acionado) acionado.disabled = false;
  }
}
