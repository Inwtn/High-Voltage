import { $, $$, criar, semAcento } from './dom.js';
import { calmo, deslocamento, linkDoWhatsapp, mudouDeLugar, SUAVE } from './base.js';

const NOMES = {
  '': 'Acervo',
  guitarras: 'Guitarras',
  pedais: 'Pedais',
  amplificadores: 'Amplificadores e gabinetes',
  acessorios: 'Cordas',
};
const CAMPOS_DA_URL = ['cat', 'q', 'marca', 'efeito', 'faixa', 'ordem'];

const ORDENS = {
  menor: (a, b) => (Number(a.dataset.preco) || 1e9) - (Number(b.dataset.preco) || 1e9),
  maior: (a, b) => Number(b.dataset.preco) - Number(a.dataset.preco),
  ano: (a, b) => (Number(a.dataset.ano) || 9999) - (Number(b.dataset.ano) || 9999),
};

const form = $('#filtros');
const grade = $('#grade');
const pecas = $$('.peca', grade);
const textos = new Map(pecas.map(peca => [peca, semAcento(peca.dataset.busca)]));
const cores = $$('input[name=cor]', form);

function marcarCor(valor, marcada) {
  const cor = cores.find(opcao => opcao.value === valor);
  if (cor) cor.checked = marcada;
}

function aplicarUrl() {
  for (const [nome, valor] of new URLSearchParams(location.search)) {
    const campo = form.elements[nome];
    if (!campo) continue;
    if (nome === 'cor') valor.split('|').forEach(cor => marcarCor(cor, true));
    else if (campo instanceof RadioNodeList) {
      if ([...campo].some(opcao => opcao.value === valor)) campo.value = valor;
    } else if (campo.tagName !== 'SELECT' || [...campo.options].some(opcao => opcao.value === valor)) campo.value = valor;
  }
}

/** Esconde e limpa os campos que só servem para outra categoria. */
function ajustarCampos(categoria) {
  $$('[data-so]', form).forEach(grupo => {
    grupo.hidden = categoria !== grupo.dataset.so;
    if (!grupo.hidden) return;
    $$('input:checked', grupo).forEach(opcao => { opcao.checked = false; });
    $$('select', grupo).forEach(campo => { campo.value = ''; });
  });
}

function lerFiltro() {
  const dados = new FormData(form);
  return { ...Object.fromEntries(CAMPOS_DA_URL.map(nome => [nome, dados.get(nome)])), cores: dados.getAll('cor') };
}

function cabeNaFaixa(preco, faixa) {
  if (!faixa) return true;
  if (faixa === 'sem') return !preco;
  const [minimo, maximo] = faixa.split('-').map(Number);
  return preco > 0 && preco >= minimo && (!maximo || preco <= maximo);
}

function passaPor({ cat, marca, efeito, faixa, cores: familias, q }) {
  const termos = semAcento(q).split(/\s+/).filter(Boolean);
  return peca => {
    const { dataset } = peca;
    return (!cat || dataset.cat === cat)
      && (!marca || dataset.marca === marca)
      && (!efeito || dataset.efeito === efeito)
      && (!familias.length || familias.includes(dataset.familia))
      && cabeNaFaixa(Number(dataset.preco), faixa)
      && termos.every(termo => textos.get(peca).includes(termo));
  };
}

/** O que fica desliza, o que chega aparece. */
function animarTroca(ordenadas, antes) {
  for (const peca of ordenadas) {
    if (peca.hidden) continue;
    const [de, para] = [antes.get(peca), peca.getBoundingClientRect()];
    if (para.top > innerHeight || para.bottom < 0) continue;
    if (!de) {
      peca.animate(
        [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, easing: 'ease-out' },
      );
    } else if (mudouDeLugar(de, para)) {
      peca.animate([{ transform: deslocamento(de, para) }, { transform: 'none' }], { duration: 420, easing: SUAVE });
    }
  }
}

function botaoDoFiltro({ texto, tirar }) {
  const onclick = () => {
    tirar();
    filtrar();
  };
  return criar('button', { type: 'button', textContent: texto, 'aria-label': `Tirar filtro ${texto}`, onclick });
}

function mostrarResumo(filtro, quantas) {
  const limpar = nome => () => { form.elements[nome].value = ''; };
  const ligados = [
    { texto: filtro.q && `“${filtro.q}”`, tirar: limpar('q') },
    { texto: filtro.marca, tirar: limpar('marca') },
    { texto: filtro.efeito, tirar: limpar('efeito') },
    { texto: filtro.faixa && form.elements.faixa.selectedOptions[0].textContent, tirar: limpar('faixa') },
    ...filtro.cores.map(cor => ({ texto: cor, tirar: () => marcarCor(cor, false) })),
  ].filter(({ texto }) => texto);
  const contagem = quantas === 1 ? '1 peça' : `${quantas} peças`;

  $('[data-titulo]').textContent = NOMES[filtro.cat];
  $('.vazio').hidden = quantas > 0;
  $('[data-total]').textContent = ligados.length ? contagem : '';
  $('[data-ligados]').replaceChildren(...ligados.map(botaoDoFiltro));
  $('[data-limpar]').hidden = ligados.length < 2;
  const procura = [filtro.cat && NOMES[filtro.cat], filtro.marca, filtro.efeito, ...filtro.cores, filtro.q].filter(Boolean);
  $('[data-avise]').href = linkDoWhatsapp(`Olá, High Voltage! Me avisem quando chegar: ${procura.join(', ')}`);
}

function marcarMenu(atual) {
  $$('.topo nav a').forEach(link => {
    const categoria = new URL(link.href).searchParams.get('cat');
    if (!categoria) return;
    if (categoria === atual) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function atualizarUrl(filtro) {
  const url = new URLSearchParams();
  for (const nome of CAMPOS_DA_URL) if (filtro[nome]) url.set(nome, filtro[nome]);
  if (filtro.cores.length) url.set('cor', filtro.cores.join('|'));
  history.replaceState(null, '', location.pathname + (url.size ? `?${url}` : ''));
}

function filtrar({ chegada = false } = {}) {
  ajustarCampos(new FormData(form).get('cat'));
  const filtro = lerFiltro();
  const visiveis = pecas.filter(peca => !peca.hidden);
  const antes = chegada || calmo ? null : new Map(visiveis.map(peca => [peca, peca.getBoundingClientRect()]));
  const passa = passaPor(filtro);
  pecas.forEach(peca => { peca.hidden = !passa(peca); });

  const ordenadas = [...pecas].sort(ORDENS[filtro.ordem] || (() => 0));
  grade.append(...ordenadas);
  if (antes) animarTroca(ordenadas, antes);
  mostrarResumo(filtro, pecas.filter(peca => !peca.hidden).length);
  marcarMenu(filtro.cat);
  if (!chegada) atualizarUrl(filtro);
}

function mostrarAbaMarcada() {
  const aba = $('input[name=cat]:checked', form).parentElement;
  const trilho = aba.parentElement;
  trilho.scrollLeft = aba.offsetLeft - trilho.offsetLeft - 16;
}

form.addEventListener('input', () => filtrar());
form.addEventListener('submit', evento => evento.preventDefault());
$('[data-limpar]').addEventListener('click', () => {
  const categoria = form.elements.cat.value;
  form.reset();
  form.elements.cat.value = categoria;
  filtrar();
});
aplicarUrl();
filtrar({ chegada: true });
mostrarAbaMarcada();
