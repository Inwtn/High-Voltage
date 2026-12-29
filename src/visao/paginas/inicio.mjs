import { cartaz } from '../cartaz.mjs';
import { botaoSeparar, cartaoDaPeca, classeDoBraco, imagemDaPeca, seletor } from '../componentes.mjs';
import { etiquetaDePreco, horarios, precoDe, reais } from '../formato.mjs';
import { esc, linkExterno, lista, medidas } from '../html.mjs';
import { nomeDaFoto } from '../../modelo/peca.mjs';

const PEDAIS_DA_VITRINE = ['HVP-0002', 'HVP-0026', 'HVP-0023', 'HVP-0029', 'HVP-0027', 'HVP-0008', 'HVP-0011'];
const LARGURA_MAXIMA_DA_VAGA = .5;

function vaga(peca, medidaDaImagem) {
  const [largura, altura] = medidaDaImagem(`${peca.imagem}-p.webp`);
  const proporcao = Math.min(LARGURA_MAXIMA_DA_VAGA, largura / altura).toFixed(3);
  return `<a class="vaga${classeDoBraco(peca)}" href="${peca.url}" style="--a:${proporcao}" data-ano="${peca.ano}" data-preco="${peca.preco || ''}" data-marca="${esc(peca.marca)}">${imagemDaPeca(peca, { atributos: 'decoding="async"' })}<span class="vaga__tag">${etiquetaDePreco(peca)}</span><span class="vaga__txt"><b>${esc(peca.titulo)}</b>${esc([peca.sub, peca.ano].filter(Boolean).join(', '))}, <strong>${precoDe(peca)}</strong></span></a>`;
}

const parede = ({ loja, letras, filas, medidaDaImagem }) => `
<section class="parede" aria-labelledby="t-parede"><div class="parede__topo">${cartaz(letras, 'h1', 'A parede da High Voltage', { altura: .06, linhas: 1, alturaNoCelular: .22, id: 't-parede' })}
<p>Loja em Pinheiros desde ${loja.desde}. Escolha uma guitarra para ver de perto.</p>
${seletor('ordem', 'Arrumar por', [['cor', 'Cor'], ['ano', 'Ano'], ['preco', 'Preço'], ['marca', 'Marca']])}</div>
<div class="filas" id="filas">${lista(filas, fila => `<div class="fila">${lista(fila, peca => vaga(peca, medidaDaImagem))}</div>`)}</div><i id="filas-fim" hidden></i></section>`;

function destaque({ loja, letras, medidaDaImagem }, peca) {
  if (!peca) return '';
  const { titulo, texto } = loja.destaque;
  const foto = `fotos/${nomeDaFoto(peca, 0)}.webp`;
  const [largura, altura] = medidaDaImagem(foto);
  const artigo = peca.categoria === 'guitarras' ? 'a' : 'o';
  return `<section class="perto${largura > altura ? '' : ' perto--pe'}"><a class="perto__foto" href="${peca.url}"><img src="${foto}" alt="${esc(peca.nome)}" loading="lazy" ${medidas([largura, altura])}></a>
<div class="perto__txt">${cartaz(letras, 'h2', titulo || peca.titulo, { altura: .55 })}
${texto ? `<p>${esc(texto)}</p>` : ''}
<p class="perto__preco">${precoDe(peca)}${peca.preco ? `<small>${reais(peca.pix)} no Pix</small>` : ''}</p>
<div class="acoes"><a class="btn" href="${peca.url}">Ver ${artigo} ${esc(peca.modelo)}</a>${botaoSeparar(peca)}</div></div></section>`;
}

function chamadaDoPedalboard({ letras, achar, daCategoria }) {
  const vitrine = PEDAIS_DA_VITRINE.map(achar).filter(Boolean);
  const pedal = peca => imagemDaPeca(peca, { atributos: `loading="lazy" style="--mm:${peca.larguraMm}"` });
  return `<section class="chamada-board cartaz-claro"><div class="chamada-board__txt">${cartaz(letras, 'h2', 'Monte seu pedalboard', { altura: .27, linhas: 2, alturaNoCelular: .3 })}<p>São ${daCategoria('pedais').length} pedais na loja. Arraste, troque a ordem, veja a soma e mande a lista pelo WhatsApp.</p><div class="acoes"><a class="btn" href="pedalboard.html">Montar meu board</a><a class="lk" href="catalogo.html?cat=pedais">Ver todos os pedais</a></div></div>
<a class="vitrine" href="pedalboard.html" aria-label="Abrir o montador de pedalboard">${lista(vitrine, pedal)}</a></section>`;
}

const amplificadores = ({ daCategoria }) =>
  `<section class="faixa-amps" aria-labelledby="t-amps"><h2 id="t-amps">Amplificadores e gabinetes</h2><ul class="grade grade--amps">${lista(daCategoria('amplificadores').sort((a, b) => b.preco - a.preco), peca => cartaoDaPeca(peca))}</ul></section>`;

function aLoja({ loja, letras }) {
  const { semana, sabado } = horarios(loja);
  return `<section class="loja" id="loja"><img class="loja__foto" src="loja.webp" alt="Parede de guitarras e amplificadores da loja" loading="lazy" width="960" height="1280">
<div class="loja__txt">${cartaz(letras, 'h2', loja.endereco, { altura: .3 })}<p>Loja física em Pinheiros desde 2011, com luthieria na própria loja. Separe as guitarras que quer tocar, escolha o dia e a gente conversa pelo WhatsApp.</p>
<p class="hoje" data-hoje>${semana}. ${sabado}.</p>
<div class="acoes"><a class="btn" href="visita.html">Marcar uma visita</a>${linkExterno(esc(loja.mapa), 'Como chegar', 'lk')}</div></div></section>`;
}

const compra = ({ letras }) =>
  `<section class="vende cartaz-claro moldura">${cartaz(letras, 'h2', 'Tem uma guitarra parada em casa?', { altura: .4, linhas: 3, alturaNoCelular: .8 })}<p>A loja compra e recebe em consignação. Conte a marca, o modelo e o estado.</p><a class="btn" href="vender.html">Oferecer a minha</a></section>`;

const dadosDaLoja = ({ horario: { semana, sabado }, ...loja }) => ({
  '@context': 'https://schema.org',
  '@type': 'MusicStore',
  name: loja.nome,
  url: `${loja.dominio}/`,
  image: `${loja.dominio}/logo.png`,
  telephone: '+55 11 99473-5899',
  email: loja.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: loja.endereco,
    addressLocality: 'São Paulo',
    addressRegion: 'SP',
    postalCode: loja.cep,
    addressCountry: 'BR',
  },
  openingHours: [`Mo-Fr ${semana[0]}:00-${semana[1]}:00`, `Sa ${sabado[0]}:00-${sabado[1]}:00`],
  sameAs: [loja.instagram, loja.facebook],
  foundingDate: '2011',
});

export function paginaInicial(acervo) {
  const { loja, achar, daCategoria } = acervo;
  const emDestaque = achar(loja.destaque?.codigo);
  return {
    arquivo: 'index.html',
    classe: 'inicio',
    esperar: 'filas-fim',
    modulos: ['parede', 'vitrine'],
    imagem: `fotos/${nomeDaFoto(emDestaque || daCategoria('guitarras')[0], 0)}.webp`,
    titulo: 'High Voltage Custom Shop: guitarras Custom Shop e vintage em Pinheiros, São Paulo',
    descricao: 'Guitarras Custom Shop, vintage e boutique, pedais e amplificadores valvulados. Loja física em Pinheiros, São Paulo, desde 2011.',
    dados: dadosDaLoja(loja),
    corpo: [
      parede(acervo),
      destaque(acervo, emDestaque),
      chamadaDoPedalboard(acervo),
      amplificadores(acervo),
      aLoja(acervo),
      compra(acervo),
    ].join('\n\n'),
  };
}
