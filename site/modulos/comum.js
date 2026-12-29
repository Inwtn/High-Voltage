import { $, $$ } from './dom.js';
import { agoraEmSaoPaulo, calmo, carregarFoto, fotoPronta, loja, SUAVE } from './base.js';
import { separadas } from './separadas.js';

/** No computador o catálogo abre num painel; no menu recolhido ele já vem aberto. */
function ligarMenu() {
  const topo = $('.topo');
  const botao = $('.topo__menu');
  const catalogo = $('.topo__cat');
  const recolhido = matchMedia('(max-width: 1119px)');

  const abrirMenu = aberto => {
    topo.classList.toggle('aberto', aberto);
    botao.setAttribute('aria-expanded', aberto);
    botao.textContent = aberto ? 'Fechar' : 'Menu';
  };
  const ajustar = () => { catalogo.open = recolhido.matches; };
  const fecharCatalogo = () => { if (!recolhido.matches) catalogo.open = false; };

  ajustar();
  recolhido.addEventListener('change', ajustar);
  botao.addEventListener('click', () => abrirMenu(!topo.classList.contains('aberto')));
  $$('.topo nav a').forEach(link => link.addEventListener('click', () => abrirMenu(false)));
  document.addEventListener('click', ({ target }) => { if (!catalogo.contains(target)) fecharCatalogo(); });
  for (const tipo of ['pointerenter', 'focusin']) {
    catalogo.addEventListener(tipo, () => $$('img', catalogo).forEach(foto => { foto.loading = 'eager'; }), { once: true });
  }
  catalogo.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && !catalogo.contains(relatedTarget)) fecharCatalogo();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape') return;
    if (topo.classList.contains('aberto')) {
      abrirMenu(false);
      botao.focus();
    } else if (catalogo.open && !recolhido.matches) {
      fecharCatalogo();
      $('summary', catalogo).focus();
    }
  });
}

function mostrarSeparadas() {
  const quantas = separadas.todas().length;
  $$('[data-conta]').forEach(conta => {
    conta.textContent = quantas;
    conta.parentElement.classList.toggle('tem', quantas > 0);
  });
  $$('[data-sep]').forEach(botao => {
    const { sep: codigo, antes, depois } = botao.dataset;
    const separada = separadas.tem(codigo);
    botao.setAttribute('aria-pressed', separada);
    $('span', botao).textContent = separada ? depois : antes;
  });
}

const centro = area => ({ x: area.left + area.width / 2, y: area.top + area.height / 2 });

function voarAteOTopo(botao) {
  const conta = $('.topo [data-conta]');
  const foto = $('.palco__img img', botao.closest('.palco') || document);
  if (calmo || !conta || !foto) return;
  const de = foto.getBoundingClientRect();
  if (de.bottom < 0 || de.top > innerHeight) return;
  const [saida, chegada] = [centro(de), centro(conta.getBoundingClientRect())];
  const trajeto = `translate(${chegada.x - saida.x}px,${chegada.y - saida.y}px)`;

  const copia = foto.cloneNode();
  copia.removeAttribute('loading');
  copia.alt = '';
  copia.setAttribute('aria-hidden', 'true');
  copia.style.cssText = `position:fixed;z-index:60;left:${de.left}px;top:${de.top}px;width:${de.width}px;height:${de.height}px;max-width:none;max-height:none;margin:0;transform:none;pointer-events:none;object-fit:contain`;
  document.body.append(copia);
  copia.animate([
    { transform: 'none', opacity: 1 },
    { opacity: 1, offset: .75 },
    { transform: `${trajeto} scale(${Math.min(.12, 60 / de.height)})`, opacity: 0 },
  ], { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.finally(() => {
    copia.remove();
    conta.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }],
      { duration: 260, easing: SUAVE },
    );
  });
}

function ligarBotoesDeSeparar() {
  document.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-sep]');
    if (!botao) return;
    const { sep: c, nome: n, preco, url: u, img: i } = botao.dataset;
    if (separadas.tem(c)) return separadas.tirar(c);
    voarAteOTopo(botao);
    separadas.incluir({ c, n, p: Number(preco) || 0, u, i });
  });
}

function textoDeHoje() {
  const { semana, sabado } = loja;
  const sempre = `Segunda a sexta, ${semana.abre}h às ${semana.fecha}h. Sábado, ${sabado.abre}h às ${sabado.fecha}h.`;
  const agora = agoraEmSaoPaulo();
  const { abre, fecha } = loja.horarioDoDia(agora.getDay());
  if (agora.getDay() === 0) return `Domingo não abre. ${sempre}`;
  if (agora.getHours() < abre) return `Hoje abre às ${abre}h e vai até ${fecha}h.`;
  return agora.getHours() < fecha ? `Hoje até ${fecha}h.` : `Já fechou por hoje. ${sempre}`;
}

function mostrarHorarioDeHoje() {
  const hoje = $('[data-hoje]');
  if (hoje) hoje.textContent = `${textoDeHoje()} Em feriado, confirme no WhatsApp.`;
}

/** Clicar no ponteiro do botão giratório passa para a próxima opção. */
function ligarBotoesGiratorios() {
  $$('.knob__pega').forEach(ponteiro => ponteiro.addEventListener('click', () => {
    const opcoes = $$('input', ponteiro.closest('.ordem'));
    opcoes[(opcoes.findIndex(opcao => opcao.checked) + 1) % opcoes.length].click();
  }));
}

const PECAS = '.peca a,.lado';
const fotoDoDestino = link => $('img', link).src.replace(/-p\.webp$/, '.webp');
const abreAqui = ({ button, metaKey, ctrlKey, shiftKey, altKey, defaultPrevented }) =>
  !(button || metaKey || ctrlKey || shiftKey || altKey || defaultPrevented);

/** A foto grande baixa quando o mouse ou o dedo encosta na peça, e a página só troca com ela pronta. */
function trocarComAFotoPronta() {
  const peca = ({ target }) => target.closest?.(PECAS);
  const adiantar = link => { if (link) carregarFoto(fotoDoDestino(link)); };
  for (const tipo of ['pointerover', 'pointerdown', 'focusin']) {
    document.addEventListener(tipo, evento => adiantar(peca(evento)), { passive: true });
  }
  addEventListener('load', () => $$('.lado').forEach(adiantar), { once: true });
  document.addEventListener('click', async evento => {
    const link = peca(evento);
    if (!link || !abreAqui(evento)) return;
    evento.preventDefault();
    await fotoPronta(fotoDoDestino(link));
    location.href = link.href;
  });
}

ligarMenu();
ligarBotoesDeSeparar();
mostrarHorarioDeHoje();
ligarBotoesGiratorios();
trocarComAFotoPronta();
separadas.aoMudar(mostrarSeparadas);
