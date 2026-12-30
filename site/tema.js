/* Tema claro ou escuro. Segue o sistema do computador ou do celular até a pessoa mexer na lâmpada do topo; a escolha fica
   guardada neste navegador. Se ela volta para o mesmo tema do sistema, o site volta a seguir o sistema.
   Roda antes de a página aparecer, para nunca piscar no tema errado. */
(() => {
  const CHAVE = 'hv-tema';
  const COR_DO_TOPO = { claro: '#fbfaf7', escuro: '#0d0d0b' };
  const raiz = document.documentElement;
  const sistemaClaro = matchMedia('(prefers-color-scheme: light)');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  const doSistema = () => sistemaClaro.matches ? 'claro' : 'escuro';
  // o navegador pode proibir o armazenamento: aí a escolha vale só nesta página
  let escolhido = null;
  const ler = () => {
    try {
      const guardado = localStorage.getItem(CHAVE);
      escolhido = guardado in COR_DO_TOPO ? guardado : null;
    } catch { /* fica a escolha desta página */ }
  };
  const guardar = tema => {
    escolhido = tema === doSistema() ? null : tema;
    try {
      if (escolhido) localStorage.setItem(CHAVE, escolhido);
      else localStorage.removeItem(CHAVE);
    } catch { /* segue sem guardar */ }
  };

  const vestir = () => {
    const tema = escolhido ?? doSistema();
    raiz.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_DO_TOPO[tema]);
    const lampada = document.querySelector('.luz');
    lampada?.setAttribute('aria-checked', tema === 'claro');
    if (lampada) lampada.title = tema === 'claro' ? 'Apagar a luz: tema escuro' : 'Acender a luz: tema claro';
  };
  const atualizar = () => { ler(); vestir(); };

  /** A claridade sai da lâmpada e toma a página; ao apagar, ela volta para dentro da lâmpada. */
  function trocar(lampada) {
    const tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
    const mudar = () => { guardar(tema); vestir(); };
    if (calmo.matches || !document.startViewTransition || !CSS.supports('selector(:active-view-transition-type(a))')) return mudar();
    const { left, width, bottom } = lampada.getBoundingClientRect();
    const [x, y] = [left + width / 2, bottom - 20];
    raiz.style.setProperty('--luz-x', `${x}px`);
    raiz.style.setProperty('--luz-y', `${y}px`);
    raiz.style.setProperty('--luz-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    document.startViewTransition({ update: mudar, types: [tema === 'claro' ? 'acende' : 'apaga'] });
  }

  atualizar();
  sistemaClaro.addEventListener('change', vestir);
  document.addEventListener('DOMContentLoaded', vestir, { once: true });
  addEventListener('storage', ({ key }) => { if (key === CHAVE || key === null) atualizar(); });
  addEventListener('pageshow', ({ persisted }) => { if (persisted) atualizar(); });
  document.addEventListener('click', ({ target }) => {
    const lampada = target.closest?.('.luz');
    if (lampada) trocar(lampada);
  });
})();
