/* High Voltage: comportamento comum a todas as páginas */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ZAP = document.body.dataset.zap, [S1, S2, B1, B2] = document.body.dataset.horas.split('-').map(Number), SUAVE = 'cubic-bezier(.2,.8,.2,1)';
  const zap = t => `https://wa.me/${ZAP}?text=${encodeURIComponent(t)}`;
  const rs = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu */
  const topo = $('.topo'), menu = $('.topo__menu');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', topo.classList.toggle('aberto')));
  $$('.topo nav a').forEach(a => a.addEventListener('click', () => { topo.classList.remove('aberto'); menu.setAttribute('aria-expanded', 'false'); }));

  /* ---------- separadas para tocar ---------- */
  const ler = () => { try { const l = JSON.parse(localStorage.getItem('hv-separadas')); return Array.isArray(l) ? l.filter(x => x && typeof x.c === 'string') : []; } catch { return []; } };
  const gravar = l => { try { localStorage.setItem('hv-separadas', JSON.stringify(l)); } catch { /* sem armazenamento: vale só nesta página */ } mem = l; pintar(); };
  let mem = ler();
  function pintar() {
    $$('[data-conta]').forEach(b => { b.textContent = mem.length; b.parentElement.classList.toggle('tem', mem.length > 0); });
    $$('[data-sep]').forEach(b => { const tem = mem.some(x => x.c === b.dataset.sep); b.setAttribute('aria-pressed', tem); $('span', b).textContent = tem ? b.dataset.depois : b.dataset.antes; });
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sep]'); if (!b) return;
    const d = b.dataset, tem = mem.some(x => x.c === d.sep);
    if (!tem) voa(b);
    gravar(tem ? mem.filter(x => x.c !== d.sep) : [...mem, { c: d.sep, n: d.nome, p: +d.preco || 0, u: d.url, i: d.img }]);
  });
  // a peça separada voa até o contador do topo
  function voa(b) {
    const conta = $('.topo [data-conta]'), de = $('.palco__img img, .perto__foto img', b.closest('.palco, .perto') || document); if (calmo || !conta || !de) return;
    const a = de.getBoundingClientRect(), z = conta.getBoundingClientRect(); if (a.bottom < 0 || a.top > innerHeight) return;
    const c = de.cloneNode(); c.removeAttribute('loading'); c.alt = ''; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:fixed;z-index:60;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;max-width:none;max-height:none;margin:0;transform:none;pointer-events:none;object-fit:contain`; document.body.append(c);
    const k = Math.min(.12, 60 / a.height), dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2;
    c.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .75 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.finally(() => { c.remove(); conta.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 260, easing: SUAVE }); });
  }
  addEventListener('storage', () => { mem = ler(); pintar(); if (typeof listar === 'function') listar(); });

  /* ---------- horário de hoje, no fuso de São Paulo ---------- */
  const agoraSP = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const hoje = $('[data-hoje]');
  if (hoje) {
    const d = agoraSP(), s = d.getDay(), h = d.getHours(), ini = s === 6 ? B1 : S1, fim = s === 6 ? B2 : S2, sempre = `Segunda a sexta, ${S1}h às ${S2}h. Sábado, ${B1}h às ${B2}h.`;
    hoje.textContent = (s === 0 ? 'Domingo não abre. ' + sempre
      : h < ini ? `Hoje abre às ${ini}h e vai até ${fim}h.` : h < fim ? `Hoje até ${fim}h.` : 'Já fechou por hoje. ' + sempre) + ' Em feriado, confirme no WhatsApp.';
  }

  /* ---------- botão giratório: clicar no ponteiro passa para a próxima opção ---------- */
  $$('.knob__pega').forEach(k => k.addEventListener('click', () => { const r = $$('input', k.closest('.ordem')); r[(r.findIndex(i => i.checked) + 1) % r.length].click(); }));

  /* ---------- a parede ---------- */
  const filas = $('#filas');
  if (filas) {
    const vagas = $$('.vaga', filas), linhas = $$('.fila', filas), original = [...vagas], porFila = linhas[0].children.length;
    const num = (v, k, vazio) => v.dataset[k] ? +v.dataset[k] : vazio;
    const modos = {
      cor: { ordem: l => original.slice(), tag: v => v.dataset.preco ? (+v.dataset.preco).toLocaleString('pt-BR') : 'consulte' },
      preco: { ordem: l => l.sort((a, b) => num(b, 'preco', 0) - num(a, 'preco', 0)), tag: v => v.dataset.preco ? (+v.dataset.preco).toLocaleString('pt-BR') : 'consulte' },
      ano: { ordem: l => l.sort((a, b) => num(a, 'ano', 9999) - num(b, 'ano', 9999)), tag: v => v.dataset.ano || 'sem data' },
      marca: { ordem: l => l.sort((a, b) => a.dataset.marca.localeCompare(b.dataset.marca)), tag: v => v.dataset.marca },
    };
    // na chegada, a luz acende numa guitarra de cada vez
    let entrou = true; try { entrou = sessionStorage.getItem('hv-entrou'); } catch { /* sem armazenamento, sem abertura */ }
    if (!calmo && !entrou && !location.hash) linhas.forEach((l, f) => [...l.children].forEach((v, i) => $('img', v).animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 620, delay: 60 + i * 34 + f * 150, easing: SUAVE, fill: 'backwards' })));
    const arrumar = m => {
      const antes = new Map(vagas.map(v => [v, v.getBoundingClientRect()]));
      const nova = modos[m].ordem([...vagas]);
      nova.forEach((v, i) => { linhas[Math.floor(i / porFila)].append(v); $('.vaga__tag', v).textContent = modos[m].tag(v); });
      if (calmo) return;
      nova.forEach((v, i) => {
        const a = antes.get(v), d = v.getBoundingClientRect(); if (a.left === d.left && a.top === d.top) return;
        v.animate([{ transform: `translate(${a.left - d.left}px,${a.top - d.top}px)` }, { transform: 'none' }], { duration: 520, delay: (i % porFila) * 14, easing: SUAVE, fill: 'backwards' });
      });
    };
    $$('input[name=ordem]').forEach(i => { i.addEventListener('change', () => arrumar(i.value)); if (i.checked && i.value !== 'cor') arrumar(i.value); });
  }

  try { sessionStorage.setItem('hv-entrou', '1'); } catch { /* tudo bem */ }

  /* a foto grande começa a baixar quando o dedo ou o mouse encosta na peça */
  const pedidas = new Set();
  for (const t of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(t, ev => {
    const i = ev.target.closest && ev.target.closest('.vaga,.peca a,.lado')?.querySelector('img'), s = i && i.src.replace(/-p\.webp$/, '.webp');
    if (s && !pedidas.has(s)) { pedidas.add(s); new Image().src = s; }
  }, { passive: true });
  $$('.palco__img img').forEach(i => { const tira = () => { i.style.backgroundImage = 'none'; }; i.complete && i.naturalWidth ? tira() : i.addEventListener('load', tira, { once: true }); });

  /* ---------- acervo ---------- */
  const form = $('#filtros');
  if (form) {
    const grade = $('#grade'), pecas = $$('.peca', grade), inicial = [...pecas];
    const nomes = { '': 'Acervo', guitarras: 'Guitarras', pedais: 'Pedais', amplificadores: 'Amplificadores e gabinetes', acessorios: 'Cordas' };
    const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const textos = new Map(pecas.map(p => [p, limpo(p.dataset.busca)]));
    const url = new URLSearchParams(location.search);
    for (const [k, v] of url) {
      const c = form.elements[k]; if (!c) continue;
      if (k === 'cor') v.split('|').forEach(f => { const i = $$('input[name=cor]', form).find(x => x.value === f); if (i) i.checked = true; });
      else if (c instanceof RadioNodeList) { if ($$(`input[name=${k}]`, form).some(x => x.value === v)) c.value = v; }
      else if (c.tagName !== 'SELECT' || [...c.options].some(o => o.value === v)) c.value = v;
    }
    const filtrar = (troca = true) => {
      const f = new FormData(form), cat = f.get('cat');
      $$('[data-so]', form).forEach(x => { const some = cat !== x.dataset.so; x.hidden = some; if (some) $$('input:checked', x).forEach(i => i.checked = false), $$('select', x).forEach(s => s.value = ''); });
      const g = new FormData(form), cores = g.getAll('cor'), termos = limpo(g.get('q')).split(/\s+/).filter(Boolean), faixa = g.get('faixa'), [min, max] = faixa.split('-');
      let q = 0; const antes = troca && !calmo ? new Map(pecas.filter(p => !p.hidden).map(p => [p, p.getBoundingClientRect()])) : null;
      for (const p of pecas) {
        const d = p.dataset, v = +d.preco;
        const ok = (!cat || d.cat === cat) && (!g.get('marca') || d.marca === g.get('marca')) && (!g.get('efeito') || d.efeito === g.get('efeito')) && (!cores.length || cores.includes(d.familia))
          && (!faixa || (faixa === 'sem' ? !v : v && v >= +min && (!max || v <= +max))) && termos.every(t => textos.get(p).includes(t));
        p.hidden = !ok; q += ok;
      }
      const o = g.get('ordem'), l = [...inicial];
      if (o === 'menor') l.sort((a, b) => (+a.dataset.preco || 1e9) - (+b.dataset.preco || 1e9)); if (o === 'maior') l.sort((a, b) => +b.dataset.preco - +a.dataset.preco); if (o === 'ano') l.sort((a, b) => (+a.dataset.ano || 9999) - (+b.dataset.ano || 9999));
      grade.append(...l);
      if (antes) for (const p of l) { // o que fica desliza, o que chega aparece
        if (p.hidden) continue; const d = p.getBoundingClientRect(), a = antes.get(p); if (d.top > innerHeight || d.bottom < 0) continue;
        if (!a) p.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
        else if (a.left !== d.left || a.top !== d.top) p.animate([{ transform: `translate(${a.left - d.left}px,${a.top - d.top}px)` }, { transform: 'none' }], { duration: 420, easing: SUAVE });
      }
      $('[data-titulo]').textContent = nomes[cat]; $('.vazio').hidden = q > 0;
      const u = new URLSearchParams(); for (const k of ['cat', 'q', 'marca', 'efeito', 'faixa', 'ordem']) if (g.get(k)) u.set(k, g.get(k)); if (cores.length) u.set('cor', cores.join('|'));
      // resumo do que está ligado, cada um com o seu x
      const ligados = [['q', g.get('q') && `“${g.get('q')}”`], ['marca', g.get('marca')], ['efeito', g.get('efeito')], ['faixa', faixa && form.elements.faixa.selectedOptions[0].textContent], ...cores.map(c => ['cor', c, c])].filter(x => x[1]);
      $('[data-total]').textContent = !ligados.length ? '' : q === 1 ? '1 peça' : `${q} peças`; // só conta quando há filtro ligado
      $('[data-ligados]').replaceChildren(...ligados.map(([k, t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', `Tirar filtro ${t}`); b.addEventListener('click', () => { if (v) $$('input[name=cor]', form).find(i => i.value === v).checked = false; else form.elements[k].value = ''; filtrar(); }); return b; }));
      $('[data-limpar]').hidden = ligados.length < 2;
      $('[data-avise]').href = zap(`Olá, High Voltage! Me avisem quando chegar: ${[nomes[cat] !== 'Acervo' && nomes[cat], g.get('marca'), g.get('efeito'), ...cores, g.get('q')].filter(Boolean).join(', ')}`);
      $$('.topo nav a').forEach(a => { const c = new URL(a.href).searchParams.get('cat'); if (c) c === cat ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
      if (troca) history.replaceState(null, '', location.pathname + (u.size ? '?' + u : ''));
    };
    const mostra = () => { const s = $('input[name=cat]:checked', form).parentElement, t = s.parentElement; t.scrollLeft = s.offsetLeft - t.offsetLeft - 16; };
    form.addEventListener('input', () => filtrar()); form.addEventListener('submit', ev => ev.preventDefault());
    $('[data-limpar]').addEventListener('click', () => { const c = form.elements.cat.value; form.reset(); form.elements.cat.value = c; filtrar(); });
    filtrar(false); mostra();
  }

  /* ---------- fotos ampliadas ---------- */
  const zoom = $('.zoom');
  if (zoom) {
    const bots = $$('[data-zoom]'), img = $('img', zoom); let at = 0;
    const ir = i => { at = (i + bots.length) % bots.length; img.classList.remove('perto2'); img.src = bots[at].dataset.zoom; img.alt = $('img', bots[at])?.alt || $('h1').textContent; $('[data-pos]', zoom).textContent = `${at + 1} de ${bots.length}`; };
    // a miniatura cresce até virar a foto grande, e encolhe de volta ao fechar
    const mini = () => $('img', bots[at]);
    const morfa = async (de, para, muda) => {
      if (calmo || !document.startViewTransition || !de || !para()) return muda();
      de.style.viewTransitionName = 'foto'; const t = document.startViewTransition(async () => { de.style.viewTransitionName = ''; await muda(); para().style.viewTransitionName = 'foto'; });
      try { await t.finished; } catch { /* pulou a animação */ } para().style.viewTransitionName = ''; de.style.viewTransitionName = '';
    };
    const abrir = i => { at = i; morfa(mini(), () => img, async () => { ir(i); zoom.showModal(); await Promise.race([img.decode().catch(() => 0), new Promise(r => setTimeout(r, 250))]); }); };
    const fechar = () => { if (!zoom.open) return; img.classList.remove('perto2'); const m = mini(); if (m) m.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); morfa(m && img, mini, () => zoom.close()); };
    zoom.addEventListener('cancel', ev => { ev.preventDefault(); fechar(); });
    bots.forEach((b, i) => b.addEventListener('click', () => abrir(i)));
    $('[data-ant]', zoom).addEventListener('click', () => ir(at - 1)); $('[data-prox]', zoom).addEventListener('click', () => ir(at + 1)); $('[data-fechar]', zoom).addEventListener('click', fechar);
    const mira = ev => { const r = zoom.getBoundingClientRect(); img.style.transformOrigin = `${(ev.clientX - r.left) / r.width * 100}% ${(ev.clientY - r.top) / (r.height - 60) * 100}%`; };
    img.addEventListener('click', ev => { mira(ev); img.classList.toggle('perto2'); }); img.addEventListener('pointermove', ev => { if (img.classList.contains('perto2')) mira(ev); });
    zoom.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') ir(at - 1); if (ev.key === 'ArrowRight') ir(at + 1); });
    if (bots.length < 2) $$('[data-ant],[data-prox]', zoom).forEach(b => b.hidden = true);
  }

  /* ---------- pedais pousam na prancha quando ela aparece ---------- */
  const vit = $('.vitrine');
  if (vit && !calmo && 'IntersectionObserver' in window && vit.getBoundingClientRect().top > innerHeight) {
    const l = $$('img', vit); l.forEach(i => { i.style.opacity = 0; });
    const o = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; o.disconnect(); l.forEach((i, n) => { i.style.opacity = ''; i.animate([{ opacity: 0, transform: 'translateY(-70px) rotate(-3deg)' }, { opacity: 1, offset: .5 }, { transform: 'translateY(4px)', offset: .8 }, { opacity: 1, transform: 'none' }], { duration: 460, delay: n * 75, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'backwards' }); }); }, { threshold: .25 });
    o.observe(vit);
  }

  /* ---------- visita ---------- */
  const visita = $('#visita');
  var listar;
  if (visita) {
    const ul = $('#separadas'), dias = $('#dias'), hora = $('#hora');
    listar = () => {
      ul.replaceChildren(...mem.map(x => {
        const li = document.createElement('li');
        const foto = document.createElement('div'); foto.className = 'foto'; const im = new Image(); im.alt = ''; if (/^(recortes|fotos)\/[a-z0-9-]+\.webp$/.test(x.i)) im.src = x.i; foto.append(im);
        const t = document.createElement('div'), a = document.createElement('a'), b = document.createElement('b'); b.textContent = x.n; a.href = String(x.u).startsWith('produto/') ? x.u : '#'; a.append(b); t.append(a, x.p ? rs(x.p) : 'Preço no WhatsApp');
        const r = document.createElement('button'); r.type = 'button'; r.textContent = 'Tirar'; r.setAttribute('aria-label', 'Tirar ' + x.n); r.addEventListener('click', () => { gravar(mem.filter(y => y.c !== x.c)); listar(); });
        li.append(foto, t, r); return li;
      }));
      $('#vazia').hidden = mem.length > 0;
    };
    const fechado = ['25/12', '01/01'], sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], base = agoraSP(); let q = 0;
    for (let i = 0; q < 8; i++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i), s = d.getDay(); if (s === 0 || (i === 0 && base.getHours() >= (s === 6 ? B2 : S2) - 1)) continue;
      const dm = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; if (fechado.includes(dm)) continue;
      const l = document.createElement('label'), r = document.createElement('input'), sp = document.createElement('span'), b = document.createElement('b');
      Object.assign(r, { type: 'radio', name: 'dia', value: `${sem[s]} ${dm}`, checked: q === 0 }); const abre = s === 6 ? B1 : S1; r.dataset.fim = s === 6 ? B2 : S2; r.dataset.ini = i === 0 ? Math.max(abre, base.getHours() + 1) : abre; b.textContent = dm; sp.append(i === 0 ? 'hoje' : sem[s], b); l.append(r, sp); dias.append(l); q++;
    }
    const horas = () => { const d = $('input[name=dia]:checked', visita).dataset, v = hora.value; hora.replaceChildren(...Array.from({ length: d.fim - d.ini }, (_, i) => new Option(`${+d.ini + i}h`))); if ([...hora.options].some(o => o.value === v)) hora.value = v; };
    dias.addEventListener('change', horas); horas(); listar();
    visita.addEventListener('submit', ev => {
      ev.preventDefault(); const f = new FormData(visita);
      const linhas = [`Olá, High Voltage! Aqui é ${f.get('nome').trim()}. Quero visitar a loja ${f.get('dia')}, às ${f.get('hora')}.`];
      if (mem.length) linhas.push('', 'Podem separar para eu tocar?', ...mem.map(x => `- ${x.n} (${x.c})`)); if (f.get('obs').trim()) linhas.push('', f.get('obs').trim());
      open(zap(linhas.join('\n')), '_blank', 'noopener');
    });
  }

  /* ---------- vender ---------- */
  const venda = $('#venda');
  if (venda) venda.addEventListener('submit', ev => {
    ev.preventDefault(); const l = ['Olá, High Voltage! Quero vender ou consignar um instrumento.'];
    for (const [k, v] of new FormData(venda)) if (v.trim()) l.push(`${k}: ${v.trim()}`); l.push('Vou mandar as fotos aqui na conversa.');
    open(zap(l.join('\n')), '_blank', 'noopener');
  });
  pintar();
})();
