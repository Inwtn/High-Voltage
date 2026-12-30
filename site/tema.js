/* Tema claro ou escuro. Segue o sistema do computador ou do celular até a pessoa virar a palheta do topo; a escolha fica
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
    const palheta = document.querySelector('.palheta');
    palheta?.setAttribute('aria-checked', tema === 'claro');
    if (palheta) palheta.title = `Mudar para o tema ${tema === 'claro' ? 'escuro' : 'claro'}`;
  };
  const atualizar = () => { ler(); vestir(); };

  /** O claro sai da palheta e toma a página; no caminho de volta, ele se recolhe nela. */
  function trocar(palheta) {
    const tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
    const mudar = () => { guardar(tema); vestir(); };
    if (calmo.matches || !document.startViewTransition || !CSS.supports('selector(:active-view-transition-type(a))')) return mudar();
    const { left, top, width, height } = palheta.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    raiz.style.setProperty('--tema-x', `${x}px`);
    raiz.style.setProperty('--tema-y', `${y}px`);
    raiz.style.setProperty('--tema-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    document.startViewTransition({ update: mudar, types: [tema === 'claro' ? 'acende' : 'apaga'] });
  }

  atualizar();
  sistemaClaro.addEventListener('change', vestir);
  document.addEventListener('DOMContentLoaded', vestir, { once: true });
  addEventListener('storage', ({ key }) => { if (key === CHAVE || key === null) atualizar(); });
  addEventListener('pageshow', ({ persisted }) => { if (persisted) atualizar(); });
  document.addEventListener('click', ({ target }) => {
    const palheta = target.closest?.('.palheta');
    if (palheta) trocar(palheta);
  });
})();
