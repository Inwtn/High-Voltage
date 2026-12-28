/* Montador de pedalboard. Posições guardadas em mm, para valer em qualquer tela. */
(() => {
  const $ = s => document.querySelector(s), PED = JSON.parse($('#pedais').textContent), por = Object.fromEntries(PED.map(p => [p.c, p]));
  const prancha = $('#prancha'), svg = $('#cabos'), prat = $('#prat'), soma = $('#soma'), dica = $('#dica');
  const rs = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR'), alt = p => p.mm * p.r, FOLGA = 8, ZAP = document.body.dataset.zap, PIX = 1 - document.body.dataset.pix, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let est = { tam: '61x32', pos: [] };
  try { const s = JSON.parse(localStorage.getItem('hv-board')); if (s && /^(46x32|61x32|81x41)$/.test(s.tam) && Array.isArray(s.pos)) est = { tam: s.tam, pos: s.pos.filter(q => por[q.c] && isFinite(q.x) && isFinite(q.y)).map(q => ({ c: q.c, x: +q.x, y: +q.y })) }; } catch { /* começa vazio */ }
  const dim = () => est.tam.split('x').map(v => v * 10);
  const guarda = () => { try { localStorage.setItem('hv-board', JSON.stringify(est)); } catch { /* segue sem salvar */ } };
  const limita = q => { const [W, H] = dim(), p = por[q.c]; q.x = Math.max(0, Math.min(W - p.mm, q.x)); q.y = Math.max(0, Math.min(H - alt(p), q.y)); return q; };
  const bate = (a, b) => { const p = por[a.c], o = por[b.c]; return a.x < b.x + o.mm && a.x + p.mm > b.x && a.y < b.y + alt(o) && a.y + alt(p) > b.y; };
  const livre = q => !est.pos.some(o => o !== q && o.c !== q.c && bate(q, o));
  // procura vaga da direita para a esquerda, que é a ordem do sinal
  const vaga = c => { const [W, H] = dim(), p = por[c]; for (let y = H - alt(p) - FOLGA; y >= 0; y -= 6) for (let x = W - p.mm - FOLGA; x >= 0; x -= 6) { const q = { c, x, y }; if (livre(q)) return q; } return null; };
  const ordem = () => [...est.pos].sort((a, b) => { const la = a.y + alt(por[a.c]) / 2 > dim()[1] / 2, lb = b.y + alt(por[b.c]) / 2 > dim()[1] / 2; return la === lb ? b.x - a.x : la ? -1 : 1; });

  function cabos(liga1) {
    const [W, H] = dim(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const l = ordem(); svg.replaceChildren(); if (!l.length) return;
    const pto = (q, lado) => { const p = por[q.c]; return [q.x + (lado > 0 ? p.mm - 3 : 3), q.y + alt(p) * .3]; };
    const liga = (a, b) => { const d = Math.max(16, Math.min(60, Math.abs(a[0] - b[0]) / 2 + Math.abs(a[1] - b[1]) / 4)), el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', `M${a} C${a[0] - d},${a[1]} ${b[0] + d},${b[1]} ${b}`); el.setAttribute('fill', 'none'); el.setAttribute('stroke', '#d3221a'); el.setAttribute('stroke-width', '5'); el.setAttribute('stroke-linecap', 'round'); svg.append(el); };
    liga([W + 14, H * .8], pto(l[0], 1)); for (let i = 1; i < l.length; i++) liga(pto(l[i - 1], -1), pto(l[i], 1)); liga(pto(l[l.length - 1], -1), [-14, H * .2]);
    if (liga1 && !calmo) for (const c of svg.children) { const n = c.getTotalLength(); c.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 420, delay: 140, easing: 'ease-out', fill: 'backwards' }); }
  }
  function conta() {
    const com = est.pos.map(q => por[q.c]).filter(p => p.p), total = com.reduce((s, p) => s + p.p, 0), sem = est.pos.length - com.length;
    soma.replaceChildren(); if (!est.pos.length) { soma.textContent = 'Nenhum pedal no board'; }
    else { const s = document.createElement('small'); soma.append(`${est.pos.length} ${est.pos.length === 1 ? 'pedal' : 'pedais'}${total ? ', ' + rs(total) : ''}`); s.textContent = [total && `${rs(total * PIX)} no Pix`, sem && `${sem} com preço no WhatsApp`].filter(Boolean).join(', mais '); soma.append(s); }
    $('#enviar').hidden = !est.pos.length;
    $('#enviar').href = `https://wa.me/${ZAP}?text=` + encodeURIComponent(['Olá, High Voltage! Montei este pedalboard no site, na ordem do sinal:', '', ...ordem().map((q, i) => { const p = por[q.c]; return `${i + 1}. ${p.n} (${p.c})${p.p ? ' ' + rs(p.p) : ', qual é o preço?'}`; }), '', total ? `Soma dos que têm preço: ${rs(total)}` : ''].join('\n').trim());
    prat.querySelectorAll('button').forEach(b => { const t = est.pos.some(q => q.c === b.dataset.c); b.classList.toggle('posto', t); b.setAttribute('aria-pressed', t); });
    dica.hidden = est.pos.length > 0;
  }
  const poe = (el, q) => { const [W, H] = dim(), p = por[q.c]; el.style.cssText = `left:${q.x / W * 100}%;top:${q.y / H * 100}%;width:${p.mm / W * 100}%`; };
  function desenha(novo) {
    const [W, H] = dim(); prancha.style.aspectRatio = `${W}/${H}`; prancha.style.maxWidth = `min(100%, calc((100svh - 300px) * ${W / H}), ${W * 1.7}px)`;
    prancha.querySelectorAll('.ped').forEach(e => e.remove());
    for (const q of est.pos) {
      const p = por[q.c], el = document.createElement('div'); el.className = 'ped'; el.tabIndex = 0; el.setAttribute('role', 'group'); el.setAttribute('aria-label', `${p.n}. Setas movem, Delete tira.`); el.dataset.c = q.c;
      const im = new Image(); im.src = p.i; im.alt = ''; im.draggable = false;
      const x = document.createElement('button'); x.type = 'button'; x.className = 'ped__x'; x.textContent = '×'; x.setAttribute('aria-label', `Tirar ${p.n}`); x.addEventListener('click', () => tira(q.c)); x.addEventListener('pointerdown', ev => ev.stopPropagation());
      el.append(im, x); poe(el, q); arrasta(el, q); prancha.append(el);
      if (novo === q.c && !calmo) im.animate([{ transform: 'translateY(-46px) scale(1.12)', opacity: 0 }, { transform: 'translateY(3px)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,0,.3,1)' });
    }
    cabos(novo); conta(); guarda();
  }
  function arrasta(el, q) {
    let ini = null;
    el.addEventListener('pointerdown', ev => { ini = { x: ev.clientX, y: ev.clientY, qx: q.x, qy: q.y }; el.setPointerCapture(ev.pointerId); el.classList.add('pega'); prancha.querySelectorAll('.ativo').forEach(a => a.classList.remove('ativo')); el.classList.add('ativo'); });
    el.addEventListener('pointermove', ev => { if (!ini) return; const k = dim()[0] / prancha.clientWidth; q.x = ini.qx + (ev.clientX - ini.x) * k; q.y = ini.qy + (ev.clientY - ini.y) * k; limita(q); poe(el, q); el.classList.toggle('choque', !livre(q)); cabos(); });
    const fim = () => { if (!ini) return; if (!livre(q)) { q.x = ini.qx; q.y = ini.qy; poe(el, q); } ini = null; el.classList.remove('pega', 'choque'); cabos(); conta(); guarda(); };
    el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
    el.addEventListener('keydown', ev => {
      if (ev.target !== el) return; const m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[ev.key];
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); tira(q.c); } else if (m) { ev.preventDefault(); const a = { x: q.x, y: q.y }; q.x += m[0]; q.y += m[1]; limita(q); if (!livre(q)) Object.assign(q, a); poe(el, q); cabos(); conta(); guarda(); }
    });
  }
  const tira = c => { est.pos = est.pos.filter(q => q.c !== c); desenha(); };
  const avisa = t => { soma.textContent = t; };
  function por_(c) { if (est.pos.some(q => q.c === c)) return tira(c); const q = vaga(c); if (!q) return avisa('Não cabe mais nesse tamanho. Escolha um board maior ou tire um pedal.'); est.pos.push(q); desenha(c); }

  document.querySelectorAll('input[name=tam]').forEach(i => { i.checked = i.value === est.tam; i.addEventListener('change', () => { est.tam = i.value; const l = est.pos; est.pos = []; let fora = 0; for (const q of l) { limita(q); const v = livre(q) ? q : vaga(q.c); v ? est.pos.push(v) : fora++; } desenha(); if (fora) avisa(`${fora} ${fora === 1 ? 'pedal não coube e voltou' : 'pedais não couberam e voltaram'} para a prateleira.`); }); });
  $('#limpar').addEventListener('click', () => { est.pos = []; desenha(); });

  const ef = ['', ...[...new Set(PED.map(p => p.f))].sort((a, b) => (a === 'Outros') - (b === 'Outros') || PED.filter(p => p.f === b).length - PED.filter(p => p.f === a).length)];
  $('#efeitos').append(...ef.map(f => { const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span'); Object.assign(r, { type: 'radio', name: 'ef', value: f, checked: !f }); s.textContent = f || 'Todos'; l.append(r, s); r.addEventListener('change', () => prat.querySelectorAll('li').forEach(li => li.hidden = f && li.dataset.f !== f)); return l; }));
  prat.append(...[...PED].sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0)).map(p => {
    const li = document.createElement('li'), b = document.createElement('button'), im = new Image(), n = document.createElement('b'), s = document.createElement('span'); li.dataset.f = p.f; b.type = 'button'; b.dataset.c = p.c;
    im.loading = 'lazy'; im.alt = ''; im.src = p.i; n.textContent = p.n.replace(/\//g, '/\u200b'); s.textContent = p.p ? rs(p.p) : 'Preço no WhatsApp'; b.append(im, n, s); b.addEventListener('click', () => por_(p.c)); li.append(b); return li;
  }));
  est.pos.forEach(limita); desenha();
})();
