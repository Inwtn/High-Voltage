import { cartaz } from '../cartaz.mjs';

// O GitHub mostra esta página em qualquer endereço, por isso a raiz é absoluta. O redirecionar.js é do site antigo.
export const paginaNaoEncontrada = ({ letras }) => ({
  arquivo: '404.html',
  raiz: '/',
  classe: 'nada',
  titulo: 'Página não encontrada | High Voltage Custom Shop',
  descricao: 'O endereço mudou ou a peça já saiu da loja.',
  extras: '<meta name="robots" content="noindex"><script src="/js/redirecionar.js"></script>',
  corpo: `<section class="nada__txt">${cartaz(letras, 'h1', 'Essa saiu da parede', { altura: .55 })}<p>O endereço mudou ou a peça já foi vendida.</p><div class="acoes"><a class="btn" href="/">Ver a parede</a><a class="lk" href="/catalogo.html">Procurar no acervo</a></div></section>`,
});
