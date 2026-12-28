// Junta este painel com o painel que a loja já usa no site (/admin/), que grava em data/produtos.json no GitHub.
// Compara três versões de cada peça: a última que os dois conheciam (base), a de lá e a daqui. Quem mudou, vale.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const longo = p => path.toNamespacedPath(p), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const limpo = s => String(s ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim(), ativo = p => !!p && (p.status || 'ativo') === 'ativo';
export const entregaTexto = d => d > 0 ? `Disponível em ${d} ${d > 1 ? 'dias úteis' : 'dia útil'} · pronta entrega` : 'Disponível · pronta entrega';
export const entregaDias = x => +((x.garantias || []).find(g => g.startsWith('Disponível'))?.match(/em (\d+)/)?.[1] || 0);
const COMPLETANDO = 'A loja está completando a ficha desta peça. Peça os detalhes no WhatsApp.';

/* ---------- tradução entre os dois formatos ---------- */
const NOMES = { marca: 'marca', modelo: 'modelo', sub: 'acabamento', nome: 'nome', preco: 'preço', ano: 'ano', origem: 'origem', historia: 'texto', entrega: 'entrega', ficha: 'ficha', notas: 'nota' };
const daqui = x => ({ marca: limpo(x.marca), modelo: limpo(x.modelo), sub: limpo(x.sub), nome: limpo(x.nome), preco: x.preco || null, ano: String(x.ano || ''), origem: limpo(x.origem), historia: (x.historia || []).map(limpo).filter(Boolean), entrega: entregaDias(x), ficha: ficha(x.ficha || []), notas: (x.notas || []).map(limpo) });
const ficha = l => l.map(g => ({ grupo: limpo(g.grupo), linhas: g.linhas.filter(i => limpo(i.k) && limpo(i.v)).map(i => ({ k: limpo(i.k), v: limpo(i.v), ...(i.fabrica ? { fabrica: true } : {}) })) })).filter(g => g.linhas.length);
export function deLa(p) {
  const l = (k, v, fab) => ({ k, v, ...(fab ? { fabrica: true } : {}) }), geral = [l('Marca', p.marca), l('Modelo', p.modeloFicha ?? p.modelo)];
  if (!p.geralCompleto) geral.push(l('Ano', p.ano), l('Origem', p.origem), l(p.acabamentoRotulo || 'Acabamento', p.acabamento));
  const f = ficha([{ grupo: 'Geral', linhas: [...geral, ...(p.geral || []).map(i => l(i.k, i.v, i.fab))] }, ...(p.specs || []).map(g => ({ grupo: g.grupo, linhas: (g.itens || []).map(i => l(i.k, i.v, i.fab)) }))]);
  return { marca: limpo(p.marca), modelo: limpo(p.modelo), sub: limpo(p.sub), nome: limpo(p.nomeCompleto), preco: Number(p.preco) > 0 ? Number(p.preco) : null, ano: String(p.ano || ''), origem: limpo(p.origem), historia: String(p.historia || '').split(/\n\s*\n/).map(limpo).filter(Boolean), entrega: Number(p.prazoDias) || 0, ficha: f, notas: typeof p.nota === 'string' ? (p.nota ? [limpo(p.nota)] : []) : f.length > 1 ? [] : [COMPLETANDO] };
}
const por = { // grava um campo daqui na peça
  entrega: (x, v) => { x.garantias = [entregaTexto(v), ...(x.garantias || []).filter(g => !g.startsWith('Disponível'))]; }, ano: (x, v) => { x.ano = v ? +v : ''; },
};
const usa = (x, k, v) => por[k] ? por[k](x, v) : (x[k] = v);
function paraLa(p, k, v) { // grava um campo daqui no registro de lá
  if (k === 'nome') p.nomeCompleto = v; else if (k === 'preco') p.preco = v || 0; else if (k === 'historia') p.historia = v.join('\n\n'); else if (k === 'entrega') p.prazoDias = v; else if (k === 'notas') { if (v.length && v[0] !== COMPLETANDO) p.nota = v.join(' '); else delete p.nota; }
  else if (k === 'ficha') {
    const it = i => ({ k: i.k, v: i.v, ...(i.fabrica ? { fab: true } : {}) }), g = v.find(y => y.grupo === 'Geral'), rot = p.acabamentoRotulo || 'Acabamento'; let l = (g?.linhas || []).filter(i => i.k !== 'Marca');
    const m = l.find(i => i.k === 'Modelo'); l = l.filter(i => i !== m); if (m && m.v !== p.modelo) p.modeloFicha = m.v; else delete p.modeloFicha;
    if (!p.geralCompleto) { p.acabamento = l.find(i => i.k === rot)?.v || ''; l = l.filter(i => !['Ano', 'Origem', rot].includes(i.k)); }
    p.geral = l.map(it); p.specs = v.filter(y => y !== g).map(y => ({ grupo: y.grupo, itens: y.linhas.map(it) }));
  } else p[k] = v;
}
const semExt = f => String(f).split('/').pop().replace(/\.\w+$/, '');
const idFoto = f => f.la || (f.original ? semExt(f.original) : 'nova:' + f.site), fotosDe = p => (p.fotos || []).map(f => semExt(f.p));

/* ---------- traz de lá para cá ---------- */
// E = { P, V, loja, cores, medidas, pedais }; mexe nelas e devolve a lista do que veio, em português.
export async function traz(E, base, la, { destBase = {}, destLa = {}, fotoDeLa, SITE, guarda }) {
  const veio = [], B = new Map((base || []).map(p => [p.slug, p])), L = new Map(la.map(p => [p.slug, p])), aqui = s => E.P.find(x => x.slug === s), vend = s => E.V.find(x => x.slug === s);
  const numeros = () => new Set([...la, ...E.P, ...E.V].map(p => p.codigo).filter(Boolean));
  // peça nova daqui que pegou o mesmo código ou endereço de uma nova de lá
  for (const x of [...E.P, ...E.V]) if (!B.has(x.slug)) {
    if (L.has(x.slug) && !x.dela) { const s = x.slug; let i = 2; while (L.has(`${s}-${i}`) || aqui(`${s}-${i}`)) i++; x.slug = `${s}-${i}`; }
    if (la.some(p => p.codigo === x.codigo && p.slug !== x.slug)) { const s = x.codigo.slice(0, 3), t = numeros(); let i = 1; while (t.has(`${s}-${String(i).padStart(4, '0')}`)) i++; troca(E, x, `${s}-${String(i).padStart(4, '0')}`, SITE); }
  }
  const copia = async (x, p) => { const tem = new Map(x.fotos.map(f => [idFoto(f), f])), l = []; for (const f of p.fotos || []) { const id = semExt(f.p); l.push(tem.get(id) || { site: await fotoDeLa(f.p, x.codigo), la: id }); } x.fotos.forEach((f, i) => { f.site ||= `${x.codigo.toLowerCase()}-${i + 1}`; }); x.fotos = l; };
  for (const p of la) {
    const b = B.get(p.slug); let x = aqui(p.slug), v = vend(p.slug);
    if (!ativo(p)) { if (x && ativo(b)) { E.P.splice(E.P.indexOf(x), 1); if (p.status === 'vendido') { E.V = [{ ...x, vendidaEm: String(p.atualizadoEm || new Date().toISOString()).slice(0, 10) }, ...E.V.filter(y => y.slug !== p.slug)]; veio.push(`${x.nome}: vendida`); } else veio.push(`${x.nome}: saiu do site`); } continue; }
    if (v && !x) { if (ativo(b)) continue; const { vendidaEm, ...y } = v; E.V.splice(E.V.indexOf(v), 1); E.P.push(x = y); veio.push(`${y.nome}: voltou para a loja`); }
    if (!x) {
      if (!p.codigo) continue; aposenta(E, p.codigo, SITE, guarda);
      x = { slug: p.slug, codigo: p.codigo, categoria: p.categoria, linhas: p.linhas || [], garantias: [], fotos: [], pos: Math.min(0, ...E.P.map(y => y.pos)) - 1, dela: true }; const d = deLa(p); for (const k in d) usa(x, k, d[k]);
      await copia(x, p); E.P.push(x); veio.push(`${x.nome}: peça nova`); continue;
    }
    if (!b) continue;
    const m = daqui(x), t = deLa(p), o = deLa(b), mudou = [], dois = [];
    for (const k in t) { if (igual(t[k], o[k]) || igual(m[k], t[k])) continue; if (igual(m[k], o[k])) { usa(x, k, t[k]); mudou.push(NOMES[k]); } else dois.push(NOMES[k]); }
    const fm = x.fotos.map(idFoto), ft = fotosDe(p), fo = fotosDe(b); if (!igual(ft, fo) && !igual(fm, ft)) { if (igual(fm, fo)) { await copia(x, p); mudou.push('fotos'); } else dois.push('fotos'); }
    if (mudou.length) veio.push(`${x.nome}: ${mudou.join(', ')}`); if (dois.length) veio.push(`${x.nome}: ${dois.join(', ')} mudou nos dois painéis. Fica o que está neste.`);
  }
  for (const [s, b] of B) if (!L.has(s) && ativo(b)) { const x = aqui(s); if (x) { E.P.splice(E.P.indexOf(x), 1); veio.push(`${x.nome}: saiu do site`); } }
  if (destLa.peca && destLa.peca !== destBase.peca && base) { const x = aqui(destLa.peca); if (x && E.loja.destaque?.codigo !== x.codigo) { E.loja.destaque = { codigo: x.codigo, titulo: x.nome, texto: x.historia?.[0] || '' }; veio.push(`Destaque da página inicial: ${x.nome}`); } }
  return veio;
}
const arquivos = (k, SITE) => ['fotos', 'recortes'].flatMap(d => { const p = path.join(SITE, d); return fs.existsSync(p) ? fs.readdirSync(p).filter(f => f === `${k}.webp` || f === `${k}-p.webp` || new RegExp(`^${k}-\\d+(-p)?\\.webp$`).test(f)).map(f => path.join(p, f)) : []; });
function troca(E, x, novo, SITE) { // muda o código de uma peça daqui, com os arquivos dela
  const de = x.codigo.toLowerCase(), k = novo.toLowerCase(); x.fotos.forEach((f, i) => { f.site = (f.site || `${de}-${i + 1}`).replace(de, k); });
  if (SITE) for (const f of arquivos(de, SITE)) fs.renameSync(longo(f), longo(path.join(path.dirname(f), path.basename(f).replace(de, k)))); for (const o of [E.cores, E.medidas, E.pedais]) if (o[x.codigo]) { o[novo] = o[x.codigo]; delete o[x.codigo]; } x.codigo = novo;
}
function aposenta(E, codigo, SITE, guarda) { // o painel de lá reaproveita código de peça que saiu: a foto sem fundo da antiga não pode servir na nova
  if (E.P.some(x => x.codigo === codigo) || E.V.some(x => x.codigo === codigo)) { const v = E.V.find(x => x.codigo === codigo); if (v) E.V.splice(E.V.indexOf(v), 1); }
  for (const o of [E.cores, E.medidas, E.pedais]) delete o[codigo]; if (!SITE) return;
  for (const f of arquivos(codigo.toLowerCase(), SITE)) { if (guarda) { fs.mkdirSync(guarda, { recursive: true }); fs.copyFileSync(longo(f), longo(path.join(guarda, `${path.basename(path.dirname(f))}-${path.basename(f)}`))); } fs.unlinkSync(longo(f)); }
}

/* ---------- leva daqui para lá ---------- */
// Só mexe nos campos que mudaram aqui; o resto do registro de lá fica como está. fotos = arquivos a copiar para img/.
export function leva(E, la, dest = {}, SITE) {
  const novo = structuredClone(la), vai = [], fotos = [], agora = new Date().toISOString();
  for (const x of E.P) {
    let p = novo.find(y => y.slug === x.slug); const m = daqui(x), mudou = [], nova = !p;
    if (nova) { p = { categoria: x.categoria, marca: '', modelo: '', sub: '', ano: '', origem: '', preco: 0, linhas: x.linhas || [], acabamento: '', acabamentoRotulo: '', prazoDias: 0, historia: '', geral: [], specs: [], nomeCompleto: '', codigo: x.codigo, slug: x.slug, status: 'ativo', fotos: [], criadoEm: agora }; novo.push(p); }
    else if (!ativo(p)) { p.status = 'ativo'; mudou.push('voltou para a loja'); }
    const t = deLa(p); for (const k in m) if (!igual(m[k], t[k])) { paraLa(p, k, m[k]); mudou.push(NOMES[k]); }
    if (!igual(x.fotos.map(idFoto), fotosDe(p))) {
      const tem = new Map((p.fotos || []).map(f => [semExt(f.p), f]));
      p.fotos = x.fotos.map((f, i) => { const j = tem.get(idFoto(f)); if (j) return j; const site = f.site || `${x.codigo.toLowerCase()}-${i + 1}`, a = longo(path.join(SITE, 'fotos', site + '.webp')), h = crypto.createHash('sha1').update(fs.existsSync(a) ? fs.readFileSync(a) : site).digest('hex').slice(0, 12), n = `${x.slug.replace(/-/g, '_')}_${i + 1}_${h}.jpg`; // o painel de lá só trabalha com nome .jpg; o conteúdo é WebP e o navegador reconhece
        fotos.push({ de: `fotos/${site}.webp`, para: `img/prod/${n}` }, { de: `fotos/${site}-p.webp`, para: `img/mini/${n}` }); f.la = semExt(n); return { p: n, m: n }; }); mudou.push('fotos');
    }
    if (nova || mudou.length) { p.atualizadoEm = agora; vai.push(`${x.nome}: ${nova ? 'peça nova' : [...new Set(mudou)].join(', ')}`); }
  }
  for (const x of E.V) { const p = novo.find(y => y.slug === x.slug); if (ativo(p)) { p.status = 'vendido'; p.atualizadoEm = agora; vai.push(`${x.nome}: vendida`); } }
  const dq = E.P.find(x => x.codigo === E.loja.destaque?.codigo), destaques = { ...dest, ...(dq ? { peca: dq.slug } : {}) };
  return { la: novo, destaques, vai, fotos };
}
// depois de levar, a peça daqui fica escrita igual à de lá: assim a próxima comparação só acha mudança de verdade
export const acerta = (E, la) => { for (const x of E.P) { const p = la.find(y => y.slug === x.slug); if (!p) continue; const m = daqui(x), t = deLa(p); for (const k in t) if (!igual(m[k], t[k])) usa(x, k, t[k]); delete x.dela; } };
