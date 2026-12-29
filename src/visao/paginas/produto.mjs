import { cartaz } from '../cartaz.mjs';
import { botaoSeparar, cartaoDaPeca, classeDoBraco, imagemDaPeca, vizinhaDaParede } from '../componentes.mjs';
import { ICONE_WHATSAPP } from '../desenhos.mjs';
import { linkDoWhatsapp, NOME_DA_CATEGORIA, precoDe, reais, reaisComCentavos } from '../formato.mjs';
import { esc, linkExterno, lista } from '../html.mjs';
import { ehFotoDeReferencia, nomeDaFoto, textoDaEntrega } from '../../modelo/peca.mjs';

const RAIZ = '../';

const OUTRAS = {
  guitarras: 'Perto dela na parede',
  pedais: 'Outros pedais da loja',
  amplificadores: 'Outros amplificadores e gabinetes',
  acessorios: 'Outras cordas',
};
const SOBRE = { guitarras: 'Sobre ela', acessorios: 'Sobre as cordas' };
const FALAR = { guitarras: 'Falar sobre ela', acessorios: 'Pedir pelo WhatsApp' };

const caminhoDaFoto = (peca, indice, sufixo = '') => `fotos/${nomeDaFoto(peca, indice)}${sufixo}.webp`;

function mensagemDeCompra({ nome, codigo, preco, vendida }) {
  if (vendida) return `Olá, High Voltage! Vi no site que a peça ${nome} (cód. ${codigo}) foi vendida. Me avisem se chegar uma parecida?`;
  return `Olá, High Voltage! Quero falar sobre: ${nome} (cód. ${codigo})${preco ? `, ${reais(preco)}` : '. Qual é o preço?'}`;
}

function textoDoBotao({ vendida, preco, categoria }) {
  if (vendida) return 'Quero uma parecida';
  return preco ? FALAR[categoria] || 'Falar sobre ele' : 'Perguntar o preço';
}

function preco(peca, { parcelas }) {
  if (peca.vendida) {
    return `<b class="menor">${peca.categoria === 'guitarras' ? 'Vendida' : 'Vendido'}</b><p>Esta peça já saiu da loja.</p>`;
  }
  if (!peca.preco) return '<b class="menor">Preço no WhatsApp</b>';
  return `<b>${reais(peca.preco)}</b><p>${reais(peca.pix)} à vista no Pix<br>ou ${parcelas}x de ${reaisComCentavos(peca.preco / parcelas)} sem juros</p>`;
}

const temFotoDoModelo = fotos => fotos.some(foto => foto.referencia);

function chamadaDasFotos({ fotoDeReferencia, categoria, fotos }) {
  if (fotoDeReferencia) return 'Ver a descrição';
  if (fotos.length < 2) return 'Ver a descrição e a foto';
  if (categoria === 'acessorios' || temFotoDoModelo(fotos)) return 'Ver a descrição e as fotos';
  return `Ver a descrição e as ${fotos.length} fotos reais`;
}

function palco(peca, { loja, letras, vizinhasDe }, comprar) {
  const doCatalogo = `${RAIZ}catalogo.html?cat=${peca.categoria}`;
  const daMarca = `${RAIZ}catalogo.html?marca=${encodeURIComponent(peca.marca)}`;
  const vizinhas = vizinhasDe(peca);
  const entrega = !peca.vendida && textoDaEntrega(peca);
  const titulo = peca.modelo.replace(/\/(?=\S)/g, '/ ');
  const imagem = imagemDaPeca(peca, {
    raiz: RAIZ,
    atributos: 'fetchpriority="high" decoding="sync"',
    grande: true,
  });
  return `<section class="palco palco--${peca.categoria}${classeDoBraco(peca)}"><div class="palco__txt"><p class="palco__volta"><a href="${doCatalogo}">${NOME_DA_CATEGORIA[peca.categoria]}</a>${peca.marca ? ` / <a href="${daMarca}">${esc(peca.marca)}</a>` : ''}</p>
${cartaz(letras, 'h1', titulo, { altura: .56 })}<p class="palco__sub">${esc([peca.sub, peca.ano, peca.origem].filter(Boolean).join(', ') || peca.tipo || '')}</p>
<div class="palco__preco">${preco(peca, loja)}</div>
<div class="acoes">${linkExterno(comprar, `${ICONE_WHATSAPP}${textoDoBotao(peca)}`, 'btn')}${peca.vendida ? `<a class="lk" href="${doCatalogo}">Ver o que tem na loja</a>` : botaoSeparar(peca)}</div>
<p class="palco__obs">${entrega ? `${esc(entrega.replace(' · ', ', '))}.<br>` : ''}Código ${peca.codigo}${peca.fotoDeReferencia || temFotoDoModelo(peca.fotos) ? '. Foto de referência' : ''}</p>
<a class="palco__desce lk" href="#sobre">${chamadaDasFotos(peca)}</a></div>
<div class="palco__img"${peca.giro ? ` data-giro="${RAIZ}${peca.giro.pasta}"` : ''}>${imagem}</div>${vizinhas ? vizinhaDaParede(vizinhas.anterior, 'ant', RAIZ) + vizinhaDaParede(vizinhas.proxima, 'prox', RAIZ) : ''}</section><i id="palco-fim" hidden></i>`;
}

function creditoDaFoto({ credito }) {
  if (!credito) return '';
  const { autor, pagina, licenca, termos } = credito;
  return ` Foto de referência: ${linkExterno(pagina, esc(autor))}, recortada, licença ${linkExterno(termos, esc(licenca))}.`;
}

function origemDasFotos({ fotoDeReferencia, categoria, fotos }) {
  if (temFotoDoModelo(fotos)) {
    const daPeca = fotos.length > 1
      ? 'A foto grande é de referência do modelo. A menor é desta peça, feita na loja.'
      : 'Foto de referência do modelo. As fotos desta peça ainda serão feitas.';
    return daPeca + creditoDaFoto(fotos[0]);
  }
  if (fotoDeReferencia) return 'Foto de referência, recortada de uma foto geral. As fotos individuais deste pedal ainda serão feitas.';
  if (categoria === 'acessorios') return '';
  return fotos.length > 1 ? 'Fotos desta peça, feitas na loja. Toque para ampliar.' : 'Foto desta peça, feita na loja.';
}

function origemDoGiro({ giro }) {
  if (!giro) return '';
  return giro.semVerso
    ? ' O giro foi montado com essas fotos e vai só até os lados, porque falta a foto de trás.'
    : ' O giro foi montado com essas fotos; a lateral é aproximada.';
}

/** Quantas fotos fecham a grade sem sobrar buraco: uma grande com duas ao lado, e mais uma fileira de três. */
const naGrade = total => total >= 6 ? 6 : total === 4 ? 4 : Math.min(total, 3);

function fotos(peca) {
  const total = peca.fotos.length;
  const visiveis = naGrade(total);
  const resto = total - visiveis;
  const foto = (_, i) => {
    const mais = resto > 0 && i === visiveis - 1 ? `<span class="fotos__mais">Mais ${resto} ${resto > 1 ? 'fotos' : 'foto'}</span>` : '';
    return `<button type="button" data-zoom="${RAIZ}${caminhoDaFoto(peca, i)}" aria-label="Ampliar foto ${i + 1} de ${total}"${i < visiveis ? '' : ' hidden'}><img src="${RAIZ}${caminhoDaFoto(peca, i)}" alt="${esc(peca.titulo)}, foto ${i + 1}" loading="lazy">${mais}</button>`;
  };
  const inteiras = total === 1 || temFotoDoModelo(peca.fotos) ? ' fotos--inteiras' : '';
  return `<div class="fotos fotos--${visiveis}${inteiras}"><div class="fotos__grade">${lista(peca.fotos, foto)}</div>
<p class="fotos__nota">${origemDasFotos(peca)}${origemDoGiro(peca)}</p></div>`;
}

const paragrafos = textos => lista(textos, texto => `<p>${esc(texto)}</p>`);

function ficha({ ficha: grupos, fichaVazia }) {
  if (fichaVazia) return '<p>A ficha desta peça ainda não está no site. Pergunte pelo WhatsApp e a loja responde com os detalhes.</p>';
  const linha = ({ k, v, fabrica }) =>
    `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}${fabrica ? ' <small>(dado de fábrica do modelo)</small>' : ''}</td></tr>`;
  return lista(grupos, ({ grupo, linhas }) =>
    `<table>${grupos.length > 1 ? `<caption>${esc(grupo)}</caption>` : ''}<tbody>${lista(linhas, linha)}</tbody></table>`);
}

/** Sem texto da loja, a descrição só junta o que o cadastro já afirma. */
function apresentacao(peca) {
  if (peca.historia.length) return peca.historia;
  const { nome, tipo, categoria, vendida } = peca;
  const oQueE = categoria === 'pedais' && tipo ? `${nome}, pedal de ${tipo.toLowerCase()}` : nome;
  return vendida
    ? [`${oQueE}. Esta peça já saiu da loja.`]
    : [`${oQueE}, à venda na loja de Pinheiros.`, 'Separe pelo site e venha conhecer na loja antes de decidir.'];
}

const sobre = (peca, loja) => `<section class="sobre sobre--${peca.categoria}" id="sobre"><div class="sobre__txt"><h2>${SOBRE[peca.categoria] || 'Sobre ele'}</h2>${paragrafos(apresentacao(peca))}
${peca.estado ? `<h3>Estado</h3>${paragrafos(peca.estado.split(/\n+/))}` : ''}
${detalhes(peca, loja)}</div>
${fotos(peca)}</section>`;

function detalhes(peca, loja) {
  const notas = peca.notas.filter(nota =>
    !ehFotoDeReferencia(nota) && !(peca.fichaVazia && nota.includes('completando a ficha')));
  const aviso = linkDoWhatsapp(loja, `Olá, High Voltage! Me avisem quando chegar algo parecido com: ${peca.nome}. Posso pagar até R$ ____. Autorizo guardar meu contato para esse aviso.`);
  return `<div class="ficha"><h3>Ficha técnica</h3>${ficha(peca)}
${lista(notas, nota => `<p class="aviso">${esc(nota.replace('◆ ', ''))}</p>`)}
<p class="aviso">${linkExterno(aviso, 'Me avise quando chegar algo parecido')}</p></div>`;
}

const outras = (peca, { parecidasCom }) =>
  `<section class="outras"><h2>${OUTRAS[peca.categoria]}</h2><ul class="grade grade--4">${lista(parecidasCom(peca), outra => cartaoDaPeca(outra, RAIZ))}</ul></section>`;

const barraDoCelular = (peca, comprar) =>
  `<div class="barra"><span><b>${peca.vendida ? 'Peça vendida' : precoDe(peca)}</b>${peca.pix && !peca.vendida ? `<small>${reais(peca.pix)} no Pix</small>` : ''}</span>${linkExterno(comprar, `${ICONE_WHATSAPP}WhatsApp`, 'btn')}</div>`;

const FOTO_AMPLIADA = '<dialog class="zoom" aria-label="Foto ampliada"><img alt=""><div class="zoom__barra"><button type="button" data-ant>Anterior</button><span data-pos></span><button type="button" data-prox>Próxima</button><button type="button" data-fechar>Fechar</button></div></dialog>';

const oferta = (peca, loja) => ({
  '@type': 'Offer',
  url: `${loja.dominio}/${peca.url}`,
  priceCurrency: 'BRL',
  price: peca.preco,
  availability: `https://schema.org/${peca.vendida ? 'SoldOut' : 'InStock'}`,
  seller: { '@type': 'Organization', name: loja.nome },
});

const dadosDoProduto = (peca, loja) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: peca.nome,
  sku: peca.codigo,
  ...(peca.marca ? { brand: { '@type': 'Brand', name: peca.marca } } : {}),
  image: peca.fotos.map((_, i) => `${loja.dominio}/${caminhoDaFoto(peca, i)}`),
  ...(peca.historia[0] ? { description: peca.historia.join(' ') } : {}),
  ...(peca.preco ? { offers: oferta(peca, loja) } : {}),
});

function descricao(peca) {
  const valor = peca.preco ? `${reais(peca.preco)}, ou ${reais(peca.pix)} no Pix.` : 'Preço no WhatsApp.';
  const conteudo = peca.fotoDeReferencia || temFotoDoModelo(peca.fotos) || peca.categoria === 'acessorios'
    ? 'Ficha técnica no site.'
    : 'Fotos da peça e ficha técnica.';
  return `${peca.nome}. ${valor} ${conteudo} Loja em Pinheiros, São Paulo.`;
}

export function paginaDoProduto(acervo, peca) {
  const { loja } = acervo;
  const comprar = linkDoWhatsapp(loja, mensagemDeCompra(peca));
  return {
    arquivo: peca.url,
    raiz: RAIZ,
    atual: peca.categoria,
    classe: 'produto',
    esperar: 'palco-fim',
    modulos: ['galeria'],
    extras: peca.giro ? `<script type="module" src="${RAIZ}modulos/giro/giro.js"></script>` : '',
    imagem: caminhoDaFoto(peca, 0),
    titulo: `${peca.nome} | High Voltage Custom Shop`,
    descricao: descricao(peca),
    dados: dadosDoProduto(peca, loja),
    corpo: `<article>${palco(peca, acervo, comprar)}
${sobre(peca, loja)}
${outras(peca, acervo)}</article>
${barraDoCelular(peca, comprar)}
${FOTO_AMPLIADA}`,
  };
}
