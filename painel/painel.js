/* Painel da High Voltage. Salvar muda os dados e refaz o site neste computador; Publicar põe no ar. */
(async () => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, p = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) { if (k === 'class') e.className = v; else if (k === 'f') { if (v) e.style.setProperty('--f', v); } else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const NOMES = { guitarras: 'Guitarras', pedais: 'Pedais', amplificadores: 'Amplificadores', acessorios: 'Cordas' }, FAMILIAS = ['Vermelho', 'Natural', 'Sunburst', 'Amarelo e dourado', 'Branco e creme', 'Azul', 'Preto e cinza'];
  const ENTREGA = [0, 1, 2, 3, 5, 7, 10, 15, 20, 30], prazo = x => +((x.garantias || []).find(g => g.startsWith('Disponível'))?.match(/em (\d+)/)?.[1] || 0);
  let D = { produtos: [], vendidas: [], loja: {}, cores: {}, recortes: [] }, sumir;

  /* ---------- conversa com o servidor ---------- */
  function recado(t, { erro, desfaz } = {}) { const r = $('#recado'); clearTimeout(sumir); r.className = erro ? 'erro' : ''; r.replaceChildren(t, ...(desfaz ? [el('button', { type: 'button', textContent: 'Desfazer', onclick: () => { r.hidden = true; desfaz(); } })] : [])); r.hidden = true; void r.offsetWidth; r.hidden = false; (document.querySelector('dialog[open]') || document.body).append(r); sumir = setTimeout(() => { r.hidden = true; }, erro || desfaz ? 9000 : 3500); }
  async function pede(rota, dados) {
    let r; try { r = await fetch('/api/' + rota, { method: dados ? 'POST' : 'GET', headers: { 'x-painel': '1', 'content-type': 'application/json' }, body: dados && JSON.stringify(dados) }); } catch { throw new Error('O painel foi fechado. Abra o "Abrir painel" de novo e tente outra vez.'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.'); return j;
  }
  const tenta = async (f, b) => { if (b) b.disabled = true; try { return await f(); } catch (e) { recado(e.message, { erro: true }); return null; } finally { if (b) b.disabled = false; } };
  const recarrega = async () => { D = await pede('tudo'); pinta(); };

  /* ---------- lista ---------- */
  const nomeFoto = (x, i) => x.fotos[i]?.site || `${x.codigo.toLowerCase()}-${i + 1}`;
  const temRecorte = x => D.recortes.includes(x.codigo.toLowerCase());
  const provisoria = x => (x.notas || []).some(n => n.startsWith('Foto de referência'));
  const FALTAS = { preco: ['Sem preço', x => !x.preco], ano: ['Guitarra sem ano', x => x.categoria === 'guitarras' && !x.ano], texto: ['Sem texto', x => !(x.historia || []).length], estado: ['Sem estado de conservação', x => x.categoria !== 'acessorios' && !x.estado], foto: ['Foto provisória', provisoria], recorte: ['Sem foto sem fundo', x => !temRecorte(x)] };
  const mini = x => temRecorte(x) ? el('img', { src: `/recortes/${x.codigo.toLowerCase()}-p.webp?${x.v || ''}`, alt: '', loading: 'lazy' }) : el('img', { class: 'foto', src: `/fotos/${nomeFoto(x, 0)}-p.webp`, alt: '', loading: 'lazy' });
  const reais = t => { const n = String(t).replace(/[^\d,]/g, '').replace(',', '.'); return n ? Math.round(+n) : null; }, mostra = n => n ? n.toLocaleString('pt-BR') : '';
  const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function campoPreco(x) {
    const i = el('input', { value: mostra(x.preco), inputMode: 'numeric', placeholder: 'consulte', 'aria-label': `Preço de ${x.nome}` }), c = el('label', { class: 'preco' }, i);
    i.addEventListener('keydown', ev => { if (ev.key === 'Enter') i.blur(); if (ev.key === 'Escape') { i.value = mostra(x.preco); i.blur(); } });
    i.addEventListener('blur', async () => { const n = reais(i.value); i.value = mostra(n); const antes = x.preco || null; if (n === antes) return; const ok = await tenta(() => pede('salvar', { codigo: x.codigo, campos: { preco: n } })); if (!ok) { i.value = mostra(antes); return; } x.preco = n; c.classList.add('salvo'); setTimeout(() => c.classList.remove('salvo'), 1600); recado(`${x.nome}: ${n ? 'R$ ' + mostra(n) : 'preço no WhatsApp'}.`, { desfaz: async () => { if (await tenta(() => pede('salvar', { codigo: x.codigo, campos: { preco: antes } }))) recarrega(); } }); });
    return c;
  }
  async function vendeu(x, b) { if (await tenta(() => pede('vendida', { codigo: x.codigo }), b)) { $('#ficha').close(); await recarrega(); recado(`${x.nome} saiu da loja.`, { desfaz: () => devolve(x) }); } }
  async function devolve(x, b) { if (await tenta(() => pede('volta', { codigo: x.codigo }), b)) { await recarrega(); recado(`${x.nome} voltou para a loja.`); } }
  function pinta() {
    const cat = $('#cat').value, falta = $('#falta').value, termos = limpo($('#q').value).split(/\s+/).filter(Boolean);
    const op = (s, l, v) => { s.replaceChildren(...l.map(([a, b]) => new Option(b, a))); s.value = v; };
    op($('#cat'), [['', `Tudo (${D.produtos.length})`], ...Object.entries(NOMES).map(([k, n]) => [k, `${n} (${D.produtos.filter(x => x.categoria === k).length})`])], cat);
    op($('#falta'), [['', 'Não filtrar'], ...Object.entries(FALTAS).map(([k, [n, f]]) => [k, `${n} (${D.produtos.filter(x => (!cat || x.categoria === cat) && f(x)).length})`])], falta);
    const l = D.produtos.filter(x => (!cat || x.categoria === cat) && (!falta || FALTAS[falta][1](x)) && termos.every(t => limpo(`${x.nome} ${x.codigo}`).includes(t))).sort((a, b) => Object.keys(NOMES).indexOf(a.categoria) - Object.keys(NOMES).indexOf(b.categoria) || a.pos - b.pos);
    $('#conta').textContent = l.length === 1 ? '1 peça' : `${l.length} peças`;
    $('#lista').replaceChildren(...l.map(x => { const f = Object.entries(FALTAS).filter(([k, [, t]]) => ['preco', 'ano', 'texto', 'foto'].includes(k) && t(x)).map(([, [n]]) => n.toLowerCase().replace('guitarra ', ''));
      return el('li', {}, el('button', { class: 'mini', 'aria-label': `Editar ${x.nome}`, tabIndex: -1, onclick: () => edita(x) }, mini(x)), el('div', { class: 'linha' }, el('button', { class: 'nome', textContent: x.nome, onclick: () => edita(x) }), el('small', { textContent: x.codigo }), f.length ? el('small', { class: 'faltam', textContent: f.join(', ') }) : null), campoPreco(x), el('div', { class: 'botoes' }, el('button', { class: 'leve', textContent: 'Editar', onclick: () => edita(x) }), el('button', { class: 'leve', textContent: x.categoria === 'guitarras' ? 'Vendida' : 'Vendido', onclick: ev => vendeu(x, ev.target) }))); }));
    $('#lista-v').replaceChildren(...(D.vendidas.length ? D.vendidas.map(x => el('li', {}, el('span', { class: 'mini' }, mini(x)), el('div', { class: 'linha' }, el('b', { textContent: x.nome }), el('small', { textContent: `${x.codigo}, em ${x.vendidaEm.split('-').reverse().join('/')}` })), el('span', { textContent: x.preco ? 'R$ ' + mostra(x.preco) : '' }), el('div', { class: 'botoes' }, el('button', { class: 'leve', textContent: 'Voltar para a loja', onclick: ev => devolve(x, ev.target) })))) : [el('p', { textContent: 'Nenhuma peça marcada como vendida ainda.' })]));
    $('#marcas').replaceChildren(...[...new Set(D.produtos.map(x => x.marca).filter(Boolean))].sort().map(m => new Option('', m)));
    $('#itens').replaceChildren(...[...new Set(D.produtos.flatMap(x => (x.ficha || []).flatMap(g => g.linhas.map(i => i.k))))].sort().map(m => new Option('', m)));
  }

  /* ---------- fotos: o próprio navegador diminui e converte ---------- */
  const b64 = async c => { const b = await new Promise(r => c.toBlob(r, 'image/webp', c.q || .84)); if (!b || b.type !== 'image/webp') throw new Error('Este navegador não converte fotos. Abra o painel no Chrome ou no Edge.'); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const tela = (img, w, h, q, c = [0, 0, img.width, img.height]) => { const t = el('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, ...c, 0, 0, t.width, t.height); t.q = q; return t; };
  const abreImagem = async a => { try { return await createImageBitmap(a, { imageOrientation: 'from-image' }); } catch { throw new Error(`Não consegui abrir "${a.name}". Se veio do iPhone em HEIC, salve como JPG e tente de novo.`); } };
  async function preparaFoto(a) { const i = await abreImagem(a), k = Math.min(1, 1600 / Math.max(i.width, i.height)), p = Math.min(1, 640 / i.height); return { grande: await b64(tela(i, i.width * k, i.height * k, .84)), pequena: await b64(tela(i, i.width * p, i.height * p, .76)) }; }
  async function preparaRecorte(a, cat) {
    const i = await abreImagem(a), k = Math.min(1, 1600 / Math.max(i.width, i.height)), t = tela(i, i.width * k, i.height * k), w = t.width, h = t.height, px = t.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, x1 = 0, y0 = h, y1 = 0, vazio = 0; const s = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (px[o + 3] < 20) { vazio++; continue; } if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; const m = Math.max(px[o], px[o + 1], px[o + 2]), n = Math.min(px[o], px[o + 1], px[o + 2]), p = ((m - n) / 255) ** 1.5 * m / 255 + .01; s[0] += px[o] * p; s[1] += px[o + 1] * p; s[2] += px[o + 2] * p; s[3] += p; }
    if (vazio < w * h * .04 || x1 <= x0) throw new Error('Essa imagem ainda tem fundo. Ela precisa ser um PNG só com a peça.');
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, g = cat === 'guitarras', G = Math.min(1, g ? 1100 / ch : 900 / cw), M = Math.min(1, g ? 460 / ch : (cat === 'pedais' ? 300 : 420) / cw), c = [x0, y0, cw, ch], pq = tela(t, cw * M, ch * M, .8, c);
    return { grande: await b64(tela(t, cw * G, ch * G, .84, c)), pequena: await b64(pq), w: pq.width, h: pq.height, rgb: s.slice(0, 3).map(v => Math.round(v / s[3])) };
  }

  /* ---------- ficha de uma peça ---------- */
  const campo = (t, i, d, larga) => el('label', { class: 'campo' + (larga ? ' larga' : '') }, el('span', { textContent: t }), i, d ? el('small', { textContent: d }) : null);
  const parte = (t, ...f) => el('section', { class: 'parte' }, t ? el('h2', { textContent: t }) : null, ...f);
  const escolhe = (l, v) => { const s = el('select', {}, l.map(([a, b]) => new Option(b, a))); s.value = v; return s; };
  function edita(x) {
    const d = $('#ficha'), form = $('#f-peca'); let ordem = x.fotos.map((_, i) => nomeFoto(x, i)), mudou = false, leva = null;
    const c = { marca: el('input', { value: x.marca || '', list: 'marcas' }), modelo: el('input', { value: x.modelo, required: true }), sub: el('input', { value: x.sub || '' }), nome: el('input', { value: x.nome }), preco: el('input', { value: mostra(x.preco), inputMode: 'numeric', placeholder: 'consulte' }), ano: el('input', { value: x.ano || '', inputMode: 'numeric', maxLength: 4 }), origem: el('input', { value: x.origem || '' }), estado: el('textarea', { value: x.estado || '', rows: 4 }), historia: el('textarea', { value: (x.historia || []).join('\n\n'), rows: 8 }) };
    const entrega = escolhe([...new Set([...ENTREGA, prazo(x)])].sort((a, b) => a - b).map(d => [d, d ? `${d} ${d > 1 ? 'dias úteis' : 'dia útil'}` : 'Pronta entrega']), prazo(x)), largura = x.categoria === 'pedais' ? el('input', { inputMode: 'numeric', placeholder: 'em milímetros' }) : null;
    let auto = x.nome === [x.marca, x.modelo, x.sub].filter(Boolean).join(' '); c.nome.addEventListener('input', () => { auto = false; }); for (const k of ['marca', 'modelo', 'sub']) c[k].addEventListener('input', () => { if (auto) c.nome.value = [c.marca.value, c.modelo.value, c.sub.value].map(t => t.trim()).filter(Boolean).join(' '); });
    const fotos = el('ul', { class: 'fotos' });
    const sobe = (t, multi, usa) => { const i = el('input', { type: 'file', accept: 'image/*', multiple: multi, 'aria-label': t }), l = el('label', { class: 'sobe' }, t, i); i.addEventListener('change', async () => { const a = [...i.files]; i.value = ''; l.firstChild.textContent = 'Enviando…'; await tenta(() => usa(a)); l.firstChild.textContent = t; }); for (const [e, v] of [['dragenter', 1], ['dragleave', 0], ['drop', 0]]) l.addEventListener(e, () => l.classList.toggle('cima', !!v)); return l; };
    const move = (n, p) => { const i = ordem.indexOf(n); ordem.splice(i, 1); ordem.splice(p, 0, n); mudou = true; pintaFotos(); };
    function pintaFotos() { fotos.replaceChildren(...ordem.map((n, i) => { const li = el('li', { draggable: true }, el('img', { src: `/fotos/${n}-p.webp`, alt: `Foto ${i + 1}`, draggable: false }), el('div', {}, i ? el('button', { type: 'button', textContent: '←', 'aria-label': `Pôr a foto ${i + 1} antes`, onclick: () => move(n, i - 1) }) : null, ordem.length > 1 ? el('button', { type: 'button', textContent: '×', 'aria-label': `Tirar a foto ${i + 1}`, onclick: () => { ordem = ordem.filter(y => y !== n); mudou = true; pintaFotos(); } }) : null));
      li.addEventListener('dragstart', () => { leva = n; li.classList.add('leva'); }); li.addEventListener('dragend', () => { leva = null; li.classList.remove('leva'); }); li.addEventListener('dragover', ev => { if (leva) ev.preventDefault(); }); li.addEventListener('drop', ev => { ev.preventDefault(); if (leva && leva !== n) move(leva, i); }); return li; }), sobe('Pôr fotos', true, async a => { for (const f of a) { const r = await pede('foto', { codigo: x.codigo, ...(await preparaFoto(f)) }); ordem.push(r.foto); x.fotos = r.peca.fotos; x.notas = r.peca.notas; pintaFotos(); } recado(a.length === 1 ? 'Foto guardada.' : `${a.length} fotos guardadas.`); })); }
    pintaFotos();
    const itens = el('div', { class: 'itens' }), novoItem = (g, l = { k: '', v: '' }) => { const r = el('div', { 'data-g': g, 'data-fab': l.fabrica ? '1' : '' }, el('input', { value: l.k, list: 'itens', placeholder: 'Ex.: Captadores', 'aria-label': 'Item' }), el('input', { value: l.v || '', placeholder: 'Ex.: 3 single coils', 'aria-label': 'Valor' }), el('button', { type: 'button', textContent: '×', 'aria-label': 'Tirar este item', onclick: () => { r.remove(); mudou = true; } })); return r; };
    const grupos = x.ficha?.length ? x.ficha : [{ grupo: 'Geral', linhas: [] }]; for (const g of grupos) { if (grupos.length > 1) itens.append(el('b', { textContent: g.grupo })); itens.append(...g.linhas.map(l => novoItem(g.grupo, l))); }
    const rec = el('i', {}, mini(x)), fam = x.categoria === 'guitarras' ? escolhe([['', 'Escolha'], ...FAMILIAS.map(t => [t, t])], D.cores[x.codigo]?.familia || '') : null;
    const salva = async ev => {
      const g = new Map(); for (const r of $$('div', itens)) { const [k, v] = $$('input', r), n = r.dataset.g; if (!k.value.trim()) continue; if (!g.has(n)) g.set(n, []); g.get(n).push({ k: k.value, v: v.value, fabrica: r.dataset.fab === '1' }); }
      const campos = Object.fromEntries(Object.entries(c).map(([k, i]) => [k, i.value])); campos.preco = reais(campos.preco); campos.fotos = ordem; campos.entrega = +entrega.value; campos.ficha = [...g].map(([grupo, linhas]) => ({ grupo, linhas }));
      const f = fam && fam.value && fam.value !== (D.cores[x.codigo]?.familia || '');
      const ok = await tenta(() => pede('salvar', { codigo: x.codigo, campos, familia: f ? fam.value : undefined, largura: largura?.value || undefined }), ev.target);
      if (ok) { mudou = false; d.close(); await recarrega(); recado('Salvo. Para ir ao ar, clique em Publicar.'); }
    };
    form.replaceChildren(el('div', { class: 'cab' }, el('h1', { textContent: x.nome }), el('button', { type: 'button', class: 'leve', textContent: 'Fechar', onclick: () => sai() })), el('div', { class: 'corpo' },
      parte('Fotos', fotos, el('p', { class: 'dica', textContent: 'Arraste para mudar a ordem. A primeira é a principal.' })),
      parte('O básico', el('div', { class: 'grade' }, campo('Marca', c.marca), campo('Modelo', c.modelo), campo('Acabamento ou versão', c.sub, 'Ex.: Sunburst, Fiesta Red Relic'), campo('Preço', c.preco, 'Vazio mostra “Preço no WhatsApp”. O valor do Pix é calculado sozinho.'), campo('Ano', c.ano), campo('País de origem', c.origem), campo('Entrega', entrega), largura && campo('Largura do pedal', largura, 'Em milímetros. É o tamanho dele no montador de pedalboard.'), campo('Nome completo', c.nome, 'É o que aparece no Google e no WhatsApp.', true))),
      parte('Estado', campo('Como ela está?', c.estado, 'Conte as marcas de uso, as peças trocadas, os consertos e o que acompanha (case, certificado). Se ficar vazio, não aparece no site.')),
      parte('Texto', campo('Sobre a peça', c.historia, 'Deixe uma linha em branco entre os parágrafos.')),
      parte('Ficha técnica', itens, el('button', { type: 'button', class: 'lk', textContent: 'Pôr mais um item', onclick: () => { const n = novoItem(grupos[grupos.length - 1].grupo); itens.append(n); $('input', n).focus(); } })),
      parte('Foto sem fundo', el('div', { class: 'cor' }, rec, el('div', {}, fam && campo('Cor no filtro do catálogo', fam), el('p', { class: 'dica', textContent: 'Com um PNG sem fundo, a peça entra na parede solta, como as outras. No iPhone, segure o dedo sobre a guitarra na foto e escolha Compartilhar para salvar só ela.' }), el('label', { class: 'leve', style: 'display:inline-flex;align-items:center;position:relative;cursor:pointer' }, 'Pôr foto sem fundo', el('input', { type: 'file', accept: 'image/png,image/webp', style: 'position:absolute;inset:0;opacity:0;width:100%;cursor:pointer', oninput: ev => ev.stopPropagation(), onchange: async ev => { const a = ev.target.files[0]; ev.target.value = ''; if (!a) return; if (await tenta(async () => pede('recorte', { codigo: x.codigo, ...(await preparaRecorte(a, x.categoria)) }))) { if (!temRecorte(x)) D.recortes.push(x.codigo.toLowerCase()); x.v = Date.now(); rec.replaceChildren(mini(x)); recado('Foto sem fundo guardada.'); } } })))))),
      el('div', { class: 'pe' }, el('button', { type: 'button', class: 'btn', textContent: 'Salvar', onclick: salva }), el('a', { class: 'lk', href: `/produto/${x.slug}.html`, target: 'site', textContent: 'Ver a página' }), el('button', { type: 'button', class: 'leve fim', textContent: x.categoria === 'guitarras' ? 'Marcar como vendida' : 'Marcar como vendido', onclick: ev => vendeu(x, ev.target) })));
    form.oninput = () => { mudou = true; }; const sai = () => { if (!mudou || confirm('Sair sem salvar o que você mudou?')) { mudou = false; d.close(); pinta(); } };
    d.oncancel = ev => { ev.preventDefault(); sai(); }; form.onsubmit = ev => { ev.preventDefault(); }; form.onkeydown = ev => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault(); }; if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function nova() {
    const d = $('#ficha'), form = $('#f-peca'), cat = escolhe(Object.entries({ guitarras: 'Guitarra', pedais: 'Pedal', amplificadores: 'Amplificador ou gabinete', acessorios: 'Cordas' }), 'guitarras'), marca = el('input', { list: 'marcas' }), modelo = el('input', {}), sub = el('input', {}), preco = el('input', { inputMode: 'numeric', placeholder: 'consulte' }), arq = el('input', { type: 'file', accept: 'image/*' }), ver = el('img', { alt: '', style: 'max-height:260px;max-width:100%', hidden: true });
    arq.addEventListener('change', () => { ver.hidden = !arq.files[0]; if (arq.files[0]) ver.src = URL.createObjectURL(arq.files[0]); });
    form.replaceChildren(el('div', { class: 'cab' }, el('h1', { textContent: 'Nova peça' }), el('button', { type: 'button', class: 'leve', textContent: 'Fechar', onclick: () => d.close() })), el('div', { class: 'corpo' }, parte('', el('div', { class: 'grade' }, campo('O que é?', cat), campo('Marca', marca), campo('Modelo', modelo), campo('Acabamento ou versão', sub), campo('Preço', preco, 'Vazio mostra “Preço no WhatsApp”.'), campo('Foto principal', arq), ver), el('p', { class: 'dica', style: 'margin-top:16px', textContent: 'Depois de criar, a ficha abre para você pôr o resto.' }))),
      el('div', { class: 'pe' }, el('button', { type: 'button', class: 'btn', textContent: 'Criar', onclick: ev => tenta(async () => { if (!modelo.value.trim()) throw new Error('Falta o modelo.'); if (!arq.files[0]) throw new Error('Escolha uma foto da peça.'); const r = await pede('nova', { categoria: cat.value, campos: { marca: marca.value, modelo: modelo.value, sub: sub.value, preco: reais(preco.value) }, foto: await preparaFoto(arq.files[0]) }); await recarrega(); edita(D.produtos.find(p => p.codigo === r.peca.codigo)); recado(`${r.peca.nome} foi criada. Para ir ao ar, clique em Publicar.`); }, ev.target) })));
    form.oninput = null; d.oncancel = null; form.onsubmit = ev => ev.preventDefault(); if (!d.open) d.showModal(); marca.focus();
  }

  /* ---------- loja ---------- */
  function pintaLoja() {
    const L = D.loja, h = (a, b) => [a, b].map(v => el('input', { type: 'number', min: 0, max: 24, value: v })), sem = h(...L.horario.semana), sab = h(...L.horario.sabado), par = (t, [a, b]) => el('div', { class: 'grade larga' }, campo(`${t}: abre às`, a), campo('fecha às', b));
    const zap = el('input', { value: L.telefone, inputMode: 'tel' }), pix = el('input', { type: 'number', min: 0, max: 50, value: Math.round(L.descontoPix * 100) }), parc = el('input', { type: 'number', min: 1, max: 24, value: L.parcelas }), aviso = el('input', { value: L.aviso || '', maxLength: 160 });
    const dq = L.destaque || {}, qual = escolhe([['', 'Nenhuma'], ...D.produtos.filter(x => x.categoria !== 'acessorios').map(x => [x.codigo, x.nome]).sort((a, b) => a[1].localeCompare(b[1]))], dq.codigo || ''), tit = el('input', { value: dq.titulo || '', maxLength: 120 }), txt = el('textarea', { value: dq.texto || '', rows: 4 });
    $('#f-loja').replaceChildren(parte('Aviso no topo do site', campo('Aviso', aviso, 'Ex.: Fechado de 24/12 a 02/01. Vazio, não aparece.')), parte('Peça em destaque na página inicial', el('div', { class: 'grade' }, campo('Peça', qual, 'Aparece grande, logo depois da parede. Sem peça, essa parte some.', true), campo('Título', tit, null, true), campo('Texto', txt))), parte('Atendimento', el('div', { class: 'grade' }, par('Segunda a sexta', sem), par('Sábado', sab), campo('WhatsApp', zap))), parte('Pagamento', el('div', { class: 'grade' }, campo('Desconto no Pix, em %', pix), campo('Parcelas sem juros', parc))),
      el('button', { type: 'button', class: 'btn', textContent: 'Salvar', onclick: ev => tenta(async () => { await pede('loja', { aviso: aviso.value, whatsapp: zap.value, semana: sem.map(i => i.value), sabado: sab.map(i => i.value), pix: pix.value, parcelas: parc.value, destaque: { codigo: qual.value, titulo: tit.value, texto: txt.value } }); await recarrega(); recado('Salvo. Para ir ao ar, clique em Publicar.'); }, ev.target) }));
    $('#f-loja').onsubmit = ev => ev.preventDefault();
  }

  /* ---------- publicar ---------- */
  async function publicar() {
    const d = $('#pub'), form = $('#f-pub'), p = (t, c) => el('p', c ? { class: c, textContent: t } : { textContent: t }), lista = l => el('ul', {}, l.map(t => el('li', { textContent: t })));
    const tela = (titulo, corpo, pe = []) => { form.replaceChildren(el('div', { class: 'cab' }, el('h1', { textContent: titulo }), el('button', { type: 'button', class: 'leve', textContent: 'Fechar', onclick: () => d.close() })), el('div', { class: 'corpo' }, el('section', { class: 'parte' }, ...corpo)), el('div', { class: 'pe' }, ...pe)); };
    const bot = (t, f, c = 'btn') => el('button', { type: 'button', class: c, textContent: t, onclick: f }), site = u => u ? el('a', { class: 'lk', href: u, target: '_blank', rel: 'noopener', textContent: 'Abrir o site' }) : null;
    const falha = m => tela('Não publicou', [p(m, 'falha'), p('Nada do que você salvou aqui se perdeu.')], [bot('Tentar de novo', confere), bot('Trocar o endereço', destino, 'leve')]);
    async function destino() {
      const e = await pede('publicacao'), i = el('input', { value: e.repo || '', placeholder: 'https://github.com/conta/nome-do-site' });
      tela('Para onde vai o site', [campo('Endereço do repositório no GitHub', i, 'É onde o site fica guardado. Para testar sem mexer no site da loja, use um repositório seu.')], [bot('Continuar', async ev => { if (await tenta(() => pede('destino', { repo: i.value.trim() }), ev.target)) confere(); })]);
    }
    async function confere() {
      const e = await pede('publicacao'); if (e.fazendo) return anda(); if (!e.repo) return destino();
      tela('Publicar', [p('Vendo o que mudou…'), el('div', { class: 'anda' })]); let r; try { r = await pede('conferir', {}); } catch (x) { return falha(x.message); } if (!d.open) return;
      const c = []; let ok = null;
      if (r.primeira && !r.vazio) { ok = el('input', { type: 'checkbox' }); c.push(p(`O site que está em ${r.endereco || 'no ar'} sai e entra este no lugar. Uma cópia do antigo fica guardada, e dá para voltar.`), r.temPainel && p('O painel que a loja já usa em /admin/, os orçamentos e as etiquetas com QR Code continuam funcionando.'), el('label', { class: 'sim' }, ok, 'Já combinei a troca com a loja.')); }
      else if (r.vazio) c.push(p('Esse repositório está vazio. O site inteiro vai ser enviado para ele.'));
      if (r.veio.length) c.push(el('h2', { textContent: 'Vem do painel do site' }), lista(r.veio)); if (r.vai.length) c.push(el('h2', { textContent: 'Vai deste computador' }), lista(r.vai));
      if (!r.veio.length && !r.vai.length && !r.primeira) c.push(p('Nenhuma peça mudou desde a última vez. Se você mexeu na aba Loja, nas cores ou no texto de estado, publique para isso ir ao ar.'));
      c.push(p(`Vai para ${e.repo.replace('https://', '')}.`, 'dica'));
      const vai = bot('Pôr no ar', async ev => { if (await tenta(() => pede('publicar', {}), ev.target)) anda(); }); if (ok) { vai.disabled = true; ok.onchange = () => { vai.disabled = !ok.checked; }; }
      tela('Publicar', c, [vai, bot('Trocar o endereço', destino, 'leve'), e.ultima ? bot('Voltar ao site antigo', volta, 'lk fim') : null].filter(Boolean));
    }
    const volta = () => tela('Voltar ao site antigo', [p('As páginas antigas voltam ao ar com o estoque de hoje. O que você fez aqui continua salvo neste computador.')], [bot('Voltar ao antigo', async ev => { if (await tenta(() => pede('voltar-antigo', {}), ev.target)) anda(); }), bot('Deixar como está', confere, 'leve')]);
    async function anda() {
      const t = p(''); tela('Publicando', [t, el('div', { class: 'anda' }), p('Pode fechar esta parte e continuar usando o painel. Só não feche a janela preta.', 'dica')]);
      for (;;) {
        let e; try { e = await pede('publicacao'); } catch (x) { return falha(x.message); }
        if (e.fazendo) { t.textContent = e.passo + '…'; await new Promise(r => setTimeout(r, 700)); continue; }
        await recarrega(); if (e.erro) { if (!d.open) recado(e.erro, { erro: true }); return falha(e.erro); } const f = e.fim || {};
        if (!d.open) recado(f.voltou ? 'O site antigo voltou.' : 'Site publicado.');
        if (f.voltou) return tela('O site antigo voltou', [p('O GitHub leva um ou dois minutos para trocar as páginas.')]);
        return tela(f.noAr ? 'No ar' : 'Enviado', [p(f.noAr ? 'O site já está mostrando o que você publicou.' : 'O GitHub recebeu e ainda está trocando as páginas. Abra o site daqui a alguns minutos.'), f.veio?.length ? el('h2', { textContent: 'Veio do painel do site' }) : null, f.veio?.length ? lista(f.veio) : null].filter(Boolean), [site(f.endereco)].filter(Boolean));
      }
    }
    form.onsubmit = ev => ev.preventDefault(); d.showModal(); confere();
  }
  $('#publicar').addEventListener('click', publicar);

  $$('[data-aba]').forEach(b => b.addEventListener('click', () => { $$('[data-aba]').forEach(o => { o === b ? o.setAttribute('aria-current', 'page') : o.removeAttribute('aria-current'); $('#' + o.dataset.aba).hidden = o !== b; }); if (b.dataset.aba === 'loja') pintaLoja(); scrollTo(0, 0); }));
  $('#nova').addEventListener('click', nova); for (const i of ['#q', '#cat', '#falta']) $(i).addEventListener('input', pinta);
  await tenta(recarrega);
})();
