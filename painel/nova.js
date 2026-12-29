import { $, criar } from '/modulos/dom.js';
import { pedir } from './api.js';
import { botao, cabecalho, campo, escolha, parte, recado, tentar } from './componentes.js';
import { estoque, lerPreco, recarregar } from './estoque.js';
import { editar } from './ficha.js';
import { prepararFoto } from './imagens.js';

const TIPOS = {
  guitarras: 'Guitarra',
  pedais: 'Pedal',
  amplificadores: 'Amplificador ou gabinete',
  acessorios: 'Cordas',
};

export function abrirNovaPeca() {
  const janela = $('#ficha');
  const form = $('#f-peca');
  const tipo = escolha(Object.entries(TIPOS), 'guitarras');
  const marca = criar('input', { list: 'marcas' });
  const modelo = criar('input');
  const sub = criar('input');
  const preco = criar('input', { inputMode: 'numeric', placeholder: 'consulte' });
  const foto = criar('input', { type: 'file', accept: 'image/*' });
  const amostra = criar('img', { alt: '', style: 'max-height:260px;max-width:100%', hidden: true });

  foto.addEventListener('change', () => {
    const [arquivo] = foto.files;
    amostra.hidden = !arquivo;
    if (arquivo) amostra.src = URL.createObjectURL(arquivo);
  });

  const salvar = ({ target }) => tentar(async () => {
    if (!modelo.value.trim()) throw new Error('Falta o modelo.');
    if (!foto.files[0]) throw new Error('Escolha uma foto da peça.');
    const { peca } = await pedir('nova', {
      categoria: tipo.value,
      campos: { marca: marca.value, modelo: modelo.value, sub: sub.value, preco: lerPreco(preco.value) },
      foto: await prepararFoto(foto.files[0]),
    });
    await recarregar();
    editar(estoque.produtos.find(({ codigo }) => codigo === peca.codigo));
    recado(`${peca.nome} foi criada. Para ir ao ar, clique em Publicar.`);
  }, target);

  form.replaceChildren(
    cabecalho('Nova peça', () => janela.close()),
    criar('div', { class: 'corpo' }, parte('',
      criar('div', { class: 'grade' },
        campo('O que é?', tipo),
        campo('Marca', marca),
        campo('Modelo', modelo),
        campo('Acabamento ou versão', sub),
        campo('Preço', preco, 'Vazio mostra “Preço no WhatsApp”.'),
        campo('Foto principal', foto),
        amostra),
      criar('p', { class: 'dica', style: 'margin-top:16px', textContent: 'Depois de criar, a ficha abre para você pôr o resto.' }))),
    criar('div', { class: 'pe' }, botao('Criar', salvar)));

  form.oninput = null;
  janela.oncancel = null;
  if (!janela.open) janela.showModal();
  marca.focus();
}
