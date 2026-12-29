import { criar } from '/modulos/dom.js';
import { pedir } from './api.js';
import { recado, tentar } from './componentes.js';
import { prepararFoto } from './imagens.js';
import { nomeDaFoto } from './modelo/peca.mjs';

function areaDeEnvio(texto, enviar) {
  const entrada = criar('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': texto });
  const area = criar('label', { class: 'sobe' }, texto, entrada);
  entrada.addEventListener('change', async () => {
    const arquivos = [...entrada.files];
    entrada.value = '';
    area.firstChild.textContent = 'Enviando…';
    await tentar(() => enviar(arquivos));
    area.firstChild.textContent = texto;
  });
  area.addEventListener('dragenter', () => area.classList.add('cima'));
  for (const tipo of ['dragleave', 'drop']) area.addEventListener(tipo, () => area.classList.remove('cima'));
  return area;
}

/** As fotos de uma peça na ficha: enviar, tirar e mudar a ordem. */
export function editorDeFotos(peca, aoMexer) {
  const lista = criar('ul', { class: 'fotos' });
  let nomes = peca.fotos.map((_, i) => nomeDaFoto(peca, i));
  let arrastada = null;

  function trocar(novos) {
    nomes = novos;
    aoMexer();
    mostrar();
  }

  function mover(nome, lugar) {
    trocar(nomes.filter(outro => outro !== nome).toSpliced(lugar, 0, nome));
  }

  async function enviar(arquivos) {
    for (const arquivo of arquivos) {
      const resposta = await pedir('foto', { codigo: peca.codigo, ...await prepararFoto(arquivo) });
      nomes.push(resposta.foto);
      peca.fotos = resposta.peca.fotos;
      peca.notas = resposta.peca.notas;
      mostrar();
    }
    recado(arquivos.length === 1 ? 'Foto guardada.' : `${arquivos.length} fotos guardadas.`);
  }

  function item(nome, i) {
    const acao = (simbolo, descricao, onclick) =>
      criar('button', { type: 'button', textContent: simbolo, 'aria-label': descricao, onclick });
    const elemento = criar('li', { draggable: true },
      criar('img', { src: `/fotos/${nome}-p.webp`, alt: `Foto ${i + 1}`, draggable: false }),
      criar('div', {},
        i > 0 && acao('←', `Pôr a foto ${i + 1} antes`, () => mover(nome, i - 1)),
        nomes.length > 1 && acao('×', `Tirar a foto ${i + 1}`, () => trocar(nomes.filter(outro => outro !== nome)))));
    elemento.addEventListener('dragstart', () => {
      arrastada = nome;
      elemento.classList.add('leva');
    });
    elemento.addEventListener('dragend', () => {
      arrastada = null;
      elemento.classList.remove('leva');
    });
    elemento.addEventListener('dragover', evento => {
      if (arrastada) evento.preventDefault();
    });
    elemento.addEventListener('drop', evento => {
      evento.preventDefault();
      if (arrastada && arrastada !== nome) mover(arrastada, i);
    });
    return elemento;
  }

  function mostrar() {
    lista.replaceChildren(...nomes.map(item), areaDeEnvio('Pôr fotos', enviar));
  }

  mostrar();
  return { elemento: lista, nomes: () => nomes };
}
