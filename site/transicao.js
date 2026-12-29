/* Passagem entre páginas: a peça clicada vira a página dela e, na volta, retorna ao lugar.
   Navegador sem suporte (ou com movimento reduzido) troca de página normalmente. */
(() => {
  if (!('onpagereveal' in window)) return;
  const PECAS = '.vaga,.peca a,.lado';
  let clicada = null;
  const limpa = u => {
    const x = new URL(u, location.href);
    return x.origin + x.pathname;
  };
  const naTela = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const nomear = pares => {
    const l = pares.filter(p => p[0]);
    l.forEach(([e, n]) => {
      e.style.viewTransitionName = n;
    });
    return () =>
      l.forEach(([e]) => {
        e.style.viewTransitionName = '';
      });
  };
  const naLista = url => {
    const l = [...document.querySelectorAll(PECAS)].filter(a => limpa(a.href) === url && naTela(a)),
      a = l.includes(clicada) ? clicada : l[0];
    return a
      ? nomear([
          [a.querySelector('img'), 'peca'],
          [a, 'fundo'],
        ])
      : null;
  };
  const noPalco = () => {
    const p = document.querySelector('.palco');
    return p && naTela(p)
      ? nomear([
          [p.querySelector('.palco__img img'), 'peca'],
          [p, 'fundo'],
          [p.querySelector('.palco__txt'), 'texto'],
        ])
      : null;
  };

  addEventListener(
    'click',
    ev => {
      clicada = ev.target.closest ? ev.target.closest(PECAS) : null;
    },
    true,
  );
  addEventListener('pageswap', ev => {
    if (!ev.viewTransition || !ev.activation || !ev.activation.entry) return;
    const para = limpa(ev.activation.entry.url),
      volta = ev.activation.navigationType === 'traverse';
    const solta = volta ? noPalco() || naLista(para) : naLista(para) || noPalco();
    if (solta) ev.viewTransition.finished.then(solta, solta);
  });
  addEventListener('pagereveal', ev => {
    const vt = ev.viewTransition;
    if (!vt) return;
    const at = window.navigation && navigation.activation,
      de = at ? at.from && at.from.url : document.referrer;
    if (!de) return;
    const palco = () => {
      const s = noPalco();
      if (s && vt.types) vt.types.add('ida');
      return s;
    };
    const lista = () => {
      const s = naLista(limpa(de));
      if (s && vt.types) vt.types.add('volta');
      return s;
    };
    const solta = at && at.navigationType === 'traverse' ? lista() || palco() : palco() || lista();
    if (solta) vt.ready.then(solta, solta);
  });
})();
