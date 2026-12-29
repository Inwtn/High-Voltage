/* Passagem entre páginas: a peça clicada vira a página dela e, na volta, retorna ao lugar.
   Entre vizinhas, a parede anda: a peça atual vai para o lado e a escolhida assume o palco.
   Navegador sem suporte (ou com movimento reduzido) troca de página normalmente. */
(() => {
  if (!('onpagereveal' in window)) return;
  const PECAS = '.peca a,.lado';
  const LADOS = { ant: 'anterior', prox: 'proxima' };
  let clicada = null;

  const achar = (seletor, dentro = document) => dentro.querySelector(seletor);
  const limpa = endereco => {
    const { origin, pathname } = new URL(endereco, location.href);
    return origin + pathname;
  };
  const naTela = elemento => {
    const { width, top, bottom, left, right } = elemento.getBoundingClientRect();
    return width > 0 && bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;
  };
  const nomear = nomes => {
    const pares = Object.entries(nomes).filter(([, elemento]) => elemento);
    for (const [nome, elemento] of pares) elemento.style.viewTransitionName = nome;
    return () => pares.forEach(([, elemento]) => { elemento.style.viewTransitionName = ''; });
  };
  const palcoNaTela = () => {
    const palco = achar('.palco');
    return palco && naTela(palco) ? palco : null;
  };
  const doPalco = palco => ({ fundo: palco, texto: achar('.palco__txt', palco) });
  const fotoDoPalco = palco => achar('.palco__img img', palco);

  const naLista = url => {
    const links = [...document.querySelectorAll(PECAS)].filter(link => limpa(link.href) === url && naTela(link));
    const link = links.includes(clicada) ? clicada : links[0];
    return link ? { tipo: 'volta', nomes: { peca: achar('img', link), fundo: link } } : null;
  };
  const noPalco = () => {
    const palco = palcoNaTela();
    return palco && {
      tipo: 'ida',
      nomes: {
        ...doPalco(palco),
        peca: fotoDoPalco(palco),
        antes: achar('.lado--ant', palco),
        depois: achar('.lado--prox', palco),
      },
    };
  };
  const entreVizinhas = (url, chegando) => {
    const palco = palcoNaTela();
    if (!palco || clicada?.matches('.peca a')) return null;
    const lado = Object.keys(LADOS).find(nome => limpa(achar(`.lado--${nome}`, palco)?.href || '') === url);
    if (!lado) return null;
    const oposto = lado === 'ant' ? 'prox' : 'ant';
    const [doUrl, doOutro] = [lado, oposto].map(nome => achar(`.lado--${nome} img`, palco));
    return {
      tipo: LADOS[chegando ? oposto : lado],
      nomes: {
        ...doPalco(palco),
        ...(chegando
          ? { peca: fotoDoPalco(palco), sai: doUrl, nova: doOutro }
          : { peca: doUrl, sai: fotoDoPalco(palco), velha: doOutro }),
      },
    };
  };

  addEventListener('click', ({ target }) => { clicada = target.closest?.(PECAS) ?? null; }, true);

  addEventListener('pageswap', ({ viewTransition, activation }) => {
    if (!viewTransition || !activation?.entry) return;
    const para = limpa(activation.entry.url);
    const volta = activation.navigationType === 'traverse';
    const cena = entreVizinhas(para) || (volta ? noPalco() || naLista(para) : naLista(para) || noPalco());
    if (!cena) return;
    const soltar = nomear(cena.nomes);
    viewTransition.finished.then(soltar, soltar);
  });

  addEventListener('pagereveal', ({ viewTransition }) => {
    if (!viewTransition) return;
    const ativacao = window.navigation?.activation;
    const de = ativacao ? ativacao.from?.url : document.referrer;
    if (!de) return;
    const origem = limpa(de);
    const cena = entreVizinhas(origem, true) || (ativacao?.navigationType === 'traverse'
      ? naLista(origem) || noPalco()
      : noPalco() || naLista(origem));
    if (!cena) return;
    if (cena.tipo !== 'volta' && !cena.nomes.peca.complete) delete cena.nomes.peca;
    viewTransition.types?.add(cena.tipo);
    const soltar = nomear(cena.nomes);
    viewTransition.ready.then(soltar, soltar);
  });
})();
