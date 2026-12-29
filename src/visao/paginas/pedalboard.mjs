import { seletor } from '../componentes.mjs';
import { ICONE_WHATSAPP } from '../desenhos.mjs';
import { jsonNoHtml } from '../html.mjs';

const TAMANHOS = [['46x32', '46 × 32 cm'], ['61x32', '61 × 32 cm'], ['81x41', '81 × 41 cm']];
const ALTURA_DESCONHECIDA = 1.5;

const paraOMontador = peca => ({
  c: peca.codigo,
  i: `${peca.imagem}-p.webp`,
  n: peca.titulo,
  t: peca.tipo || '',
  f: peca.efeito,
  p: peca.preco || 0,
  u: peca.url,
  mm: peca.larguraMm,
  r: peca.medida ? Number((peca.medida.h / peca.medida.w).toFixed(3)) : ALTURA_DESCONHECIDA,
});

export function paginaDoPedalboard({ daCategoria }) {
  const pedais = daCategoria('pedais').map(paraOMontador);
  return {
    arquivo: 'pedalboard.html',
    atual: 'board',
    classe: 'board',
    modulos: ['pedalboard/pedalboard'],
    titulo: 'Monte seu pedalboard | High Voltage Custom Shop',
    descricao: `Monte um pedalboard com os ${pedais.length} pedais da loja, veja a soma e mande a lista pelo WhatsApp.`,
    corpo: `<h1 class="so-leitor">Monte seu pedalboard</h1><section class="mesa"><div class="mesa__topo">${seletor('tam', 'Tamanho do board', TAMANHOS, 1)}<button type="button" class="lk" id="limpar">Esvaziar</button></div>
<div class="prancha-area"><div class="prancha" id="prancha" aria-label="Pedalboard"><svg id="cabos" aria-hidden="true"></svg><p class="prancha__dica" id="dica">Toque em um pedal da prateleira para colocar aqui</p></div></div>
<div class="mesa__pe"><p id="soma" aria-live="polite"></p><a class="btn" id="enviar" href="#" target="_blank" rel="noopener">${ICONE_WHATSAPP}Mandar a lista</a></div></section>
<section class="prateleira" aria-labelledby="t-prat"><div class="prateleira__topo"><h2 id="t-prat">Prateleira</h2><div class="abas" role="group" aria-label="Efeito" id="efeitos"></div></div><ul id="prat"></ul><p class="miudo">Os tamanhos são aproximados. Confirme as medidas com a loja antes de comprar o board. O cabo segue a ordem do sinal, da direita para a esquerda.</p></section>
<script type="application/json" id="pedais">${jsonNoHtml(pedais)}</script>`,
  };
}
