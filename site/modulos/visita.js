import { $, criar } from './dom.js';
import { abrirWhatsapp, agoraEmSaoPaulo, loja, reais } from './base.js';
import { separadas } from './separadas.js';

const DIAS_OFERECIDOS = 8;
const FERIADOS = ['25/12', '01/01'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const form = $('#visita');
const dias = $('#dias');
const hora = $('#hora');
const doisDigitos = numero => String(numero).padStart(2, '0');

// o que está guardado no navegador pode ter sido alterado: só entra endereço do próprio site
const imagemSegura = caminho => /^(recortes|fotos)\/[a-z0-9-]+\.webp$/.test(caminho) ? { src: caminho } : {};
const enderecoSeguro = url => String(url).startsWith('produto/') ? url : '#';

function itemSeparado({ c: codigo, n: nome, p: preco, u: url, i: imagem }) {
  const onclick = () => separadas.tirar(codigo);
  return criar('li', {},
    criar('div', { class: 'foto' }, criar('img', { alt: '', ...imagemSegura(imagem) })),
    criar('div', {},
      criar('a', { href: enderecoSeguro(url) }, criar('b', { textContent: nome })),
      preco ? reais(preco) : 'Preço no WhatsApp'),
    criar('button', { type: 'button', textContent: 'Tirar', 'aria-label': `Tirar ${nome}`, onclick }));
}

function listarSeparadas() {
  $('#separadas').replaceChildren(...separadas.todas().map(itemSeparado));
  $('#vazia').hidden = separadas.todas().length > 0;
}

function proximosDias() {
  const agora = agoraEmSaoPaulo();
  const abertos = [];
  for (let i = 0; abertos.length < DIAS_OFERECIDOS; i++) {
    const data = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
    const { abre, fecha } = loja.horarioDoDia(data.getDay());
    const numero = `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}`;
    const hoje = i === 0;
    if (data.getDay() === 0 || FERIADOS.includes(numero) || (hoje && agora.getHours() >= fecha - 1)) continue;
    abertos.push({
      numero,
      hoje,
      semana: SEMANA[data.getDay()],
      inicio: hoje ? Math.max(abre, agora.getHours() + 1) : abre,
      fim: fecha,
    });
  }
  return abertos;
}

const opcaoDeDia = ({ numero, hoje, semana, inicio, fim }, i) => criar('label', {},
  criar('input', { type: 'radio', name: 'dia', value: `${semana} ${numero}`, checked: i === 0, 'data-fim': fim, 'data-ini': inicio }),
  criar('span', {}, hoje ? 'hoje' : semana, criar('b', { textContent: numero })));

function listarHoras() {
  const { ini, fim } = $('input[name=dia]:checked', form).dataset;
  const escolhida = hora.value;
  hora.replaceChildren(...Array.from({ length: fim - ini }, (_, i) => new Option(`${Number(ini) + i}h`)));
  if ([...hora.options].some(opcao => opcao.value === escolhida)) hora.value = escolhida;
}

function mensagem() {
  const dados = new FormData(form);
  const observacao = dados.get('obs').trim();
  const pecas = separadas.todas();
  return [
    `Olá, High Voltage! Aqui é ${dados.get('nome').trim()}. Quero visitar a loja ${dados.get('dia')}, às ${dados.get('hora')}.`,
    ...(pecas.length ? ['', 'Podem separar para eu tocar?', ...pecas.map(({ n, c }) => `- ${n} (${c})`)] : []),
    ...(observacao ? ['', observacao] : []),
  ];
}

dias.append(...proximosDias().map(opcaoDeDia));
dias.addEventListener('change', listarHoras);
listarHoras();
separadas.aoMudar(listarSeparadas);
form.addEventListener('submit', evento => {
  evento.preventDefault();
  abrirWhatsapp(mensagem());
});
