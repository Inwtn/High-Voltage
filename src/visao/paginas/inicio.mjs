import { cartaz } from '../cartaz.mjs';
import { adiantarEstudio, cenaDoEstudio } from '../estudio.mjs';
import { horarios, linkDoWhatsapp } from '../formato.mjs';
import { esc, linkExterno, lista, medidas } from '../html.mjs';
import { nomeDaFoto } from '../../modelo/peca.mjs';

const CATALOGO = 'Explorar catálogo completo';
const EM_PE = [960, 1280];
const PASSOS = [
  ['Separe o que quer tocar', 'No catálogo, toque em “Separar para tocar” em cada peça.'],
  ['Escolha o dia e a hora', 'Diga quando fica bom para você.'],
  ['Mande pelo WhatsApp', 'A mensagem já vai escrita. A visita fica marcada quando a loja responder.'],
];

const botao = (url, texto, classe = '') => `<a class="btn${classe}" href="${url}">${texto}</a>`;
const retrato = (foto, alt, medida, classe = '') =>
  `<img class="retrato${classe}" src="${foto}.webp" alt="${alt}" ${medidas(medida)} loading="lazy">`;

const estudio = acervo => `
<section class="estudio" aria-labelledby="t-estudio">${cenaDoEstudio(acervo)}
<div class="estudio__txt">${cartaz(acervo.letras, 'h1', 'Guitarras vintage e Custom Shop', { altura: .55, linhas: 3, teto: 40, id: 't-estudio' })}
<p>Pedais, amplificadores valvulados e luthieria no mesmo lugar. Loja em Pinheiros, São Paulo, desde ${acervo.loja.desde}.</p>
<div class="acoes">${botao('catalogo.html', CATALOGO)}${botao('visita.html', 'Marcar uma visita', ' btn--linha')}</div></div></section>`;

const ambiente = (letras, { id, classe = '', titulo, altura = .5, fotos, texto, acoes }) =>
  `<section class="ambiente${classe}" id="${id}" aria-labelledby="t-${id}"><div class="par">${fotos}</div>
<div class="ambiente__txt">${cartaz(letras, 'h2', titulo, { altura, linhas: 3, teto: 24, id: `t-${id}` })}${texto}<div class="acoes">${acoes}</div></div></section>`;

const luthieria = ({ loja, letras }) => ambiente(letras, {
  id: 'luthieria',
  titulo: 'Luthieria na própria loja',
  fotos: retrato('fotos/hvg-0002-5', 'Captador e ponte de uma Gibson ES-225T de perto', [1600, 1280], ' retrato--larga')
    + retrato('fotos/hvg-0048-6', 'Entrada de cabo em latão na lateral de uma guitarra de madeira', EM_PE, ' retrato--menor'),
  texto: '<p>A oficina fica no mesmo endereço. Conte pelo WhatsApp o que a sua guitarra precisa.</p>',
  acoes: linkExterno(linkDoWhatsapp(loja, 'Olá, High Voltage! Quero falar com a luthieria.'), 'Falar com a luthieria', 'btn'),
});

const venda = ({ letras }) => ambiente(letras, {
  id: 'venda',
  classe: ' ambiente--vira',
  titulo: 'Quer vender sua guitarra?',
  fotos: retrato('fotos/hvg-0031-1', 'Telecaster dentro do estojo de pelúcia vermelha, com a parede de guitarras da loja ao fundo', EM_PE)
    + retrato('fotos/hvg-0037-1', 'Les Paul no estojo aberto, dentro da loja', EM_PE, ' retrato--menor'),
  texto: '<p>A gente compra ou vende para você em consignação. É só dizer a marca, o modelo e o estado dela.</p>',
  acoes: botao('vender.html', 'Vender minha guitarra'),
});

function aLoja({ loja, letras }) {
  const { semana, sabado } = horarios(loja);
  return ambiente(letras, {
    id: 'loja',
    classe: ' endereco',
    titulo: loja.endereco,
    altura: .4,
    fotos: retrato('loja', 'Parede de guitarras e amplificadores da loja em Pinheiros', EM_PE),
    texto: `<p>Pinheiros, São Paulo. CEP&nbsp;${loja.cep.replace('-', '&#8209;')}</p><p class="hoje" data-hoje>${semana}. ${sabado}.</p>
<h3>Como marcar a visita</h3><ol>${lista(PASSOS, ([passo, detalhe]) => `<li><b>${passo}</b>${detalhe}</li>`)}</ol>`,
    acoes: botao('visita.html', 'Marcar uma visita') + linkExterno(esc(loja.mapa), 'Como chegar', 'btn btn--linha'),
  });
}

const fecho = ({ loja }) =>
  `<section class="fecho" aria-label="Catálogo">${botao('catalogo.html', CATALOGO)}<p>${Math.round(loja.descontoPix * 100)}% de desconto no Pix ou até ${loja.parcelas}x sem juros no cartão.</p><small>A cena do topo é um cenário em 3D com instrumentos do catálogo. As outras fotos são da loja.</small></section>`;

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
  const emDestaque = achar(loja.destaque?.codigo) || daCategoria('guitarras')[0];
  return {
    arquivo: 'index.html',
    classe: 'inicio',
    modulos: ['estudio'],
    extras: `<link rel="stylesheet" href="inicio.css">${adiantarEstudio()}`,
    imagem: `fotos/${nomeDaFoto(emDestaque, 0)}.webp`,
    titulo: 'High Voltage Custom Shop: guitarras Custom Shop e vintage em Pinheiros, São Paulo',
    descricao: 'Guitarras Custom Shop, vintage e boutique, pedais e amplificadores valvulados. Loja física em Pinheiros, São Paulo, desde 2011.',
    dados: dadosDaLoja(loja),
    corpo: [estudio, luthieria, venda, aLoja, fecho].map(secao => secao(acervo)).join('\n\n'),
    depois: botao('catalogo.html', CATALOGO, ' atalho'),
  };
}
