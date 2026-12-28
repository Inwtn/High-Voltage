// Gera o site inteiro a partir de dados/. Uso: node construir.mjs
// Sem dependências. Os endereços das páginas são os mesmos do site atual.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { gunzipSync } from 'node:zlib';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SITE = process.env.SITE || path.join(AQUI, 'site'), DADOS = process.env.DADOS || path.join(AQUI, 'dados');
const ler = f => JSON.parse(fs.readFileSync(path.join(DADOS, f), 'utf8'));
const loja = ler('loja.json'), cores = ler('cores.json'), medidas = ler('medidas.json'), pedais = ler('pedais.json'), letras = ler('letras.json');
const soFrente = f => { try { const b = gunzipSync(fs.readFileSync(f)); return b.toString('latin1', 0, 4) === 'HV3E' && (b.readUInt32LE(36) & 1) === 1; } catch { return false; } }; // o volume da guitarra guarda se existe foto de trás
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const et = s => e(s).replace(/\//g, '/<wbr>'); // título: pode quebrar depois da barra
const rs = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
const parcela = n => Number.isInteger(n) ? rs(n) : 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const zap = t => `https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(t)}`;
const [s1, s2] = loja.horario.semana, [b1, b2] = loja.horario.sabado, PIX = Math.round(loja.descontoPix * 100);
const foto = (x, i) => x.fotos[i]?.site || `${x.codigo.toLowerCase()}-${i + 1}`; // nome do arquivo em site/fotos, sem extensão
const CAT = { guitarras: 'Guitarras', pedais: 'Pedais', amplificadores: 'Amplificadores', acessorios: 'Cordas' };

/* ---------- controles de amplificador ---------- */
// Botão giratório: cada opção é um radio de verdade; o ponteiro só acompanha a escolha (estilo.css, .ordem).
const seletor = (nome, legenda, ops, marcada = 0) => `<fieldset class="ordem ordem--${ops.length}"><legend>${legenda}</legend>${ops.map(([v, t], i) => `<label><input type="radio" name="${nome}" value="${v}"${i === marcada ? ' checked' : ''}><span>${t}</span></label>`).join('')}<svg class="knob" viewBox="0 0 120 96" aria-hidden="true"><defs><radialGradient id="kb" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5b554c"/><stop offset=".55" stop-color="#26231f"/><stop offset="1" stop-color="#0c0b0a"/></radialGradient><linearGradient id="kp" x1="0" x2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#ece0c4"/><stop offset="1" stop-color="#a8987a"/></linearGradient></defs>${(ops.length === 3 ? [-86, 0, 86] : [-86, -32, 32, 86]).map(g => `<path d="M60 14V20" stroke="#ece6d8" stroke-width="2.4" transform="rotate(${g} 60 56)"/>`).join('')}<g class="knob__pega"><circle cx="60" cy="56" r="27" fill="url(#kb)" stroke="#000"/><g class="knob__gira"><path d="M60 24C62 24 63 26 64 30L69 47C74 50 75 60 71 69 68 77 65 80 60 80 55 80 52 77 49 69 45 60 46 50 51 47L56 30C57 26 58 24 60 24Z" fill="url(#kp)" stroke="#6d6048" stroke-width=".8"/><path d="M60 28V52" stroke="#16130f" stroke-width="2.6" stroke-linecap="round"/></g></g></svg></fieldset>`;
// Chavinha de duas posições do "Separar para tocar": para cima, está separada.
const chave = '<svg class="chave" viewBox="0 0 30 46" aria-hidden="true"><defs><linearGradient id="cr" x1="0" x2="1"><stop offset="0" stop-color="#77736c"/><stop offset=".35" stop-color="#f4f1ea"/><stop offset=".6" stop-color="#b9b4aa"/><stop offset="1" stop-color="#55514b"/></linearGradient></defs><path d="M15 10 26 16.5V29.5L15 36 4 29.5V16.5Z" fill="url(#cr)" stroke="#0a0a09"/><circle cx="15" cy="23" r="7" fill="#1b1917"/><path class="chave__haste" d="M12.6 23 11.4 41C11.4 46 18.6 46 18.6 41L17.4 23Z" fill="url(#cr)" stroke="#0a0a09" stroke-width=".7"/></svg>';

/* ---------- título de cartaz ---------- */
// Quebra o texto em linhas e dá a cada uma o tamanho que enche a coluna inteira.
// alvo = altura desejada do bloco em relação à largura; teto = maior letra permitida, em % da largura.
const mede = t => { const c = [...t.toUpperCase()]; return c.reduce((s, x) => s + (letras.r[x] ?? .7), 0) + (letras.ini[c[0]] ?? 0) + (letras.fim[c.at(-1)] ?? 0); };
const acento = t => /[áàâãéêíóôõúü]/i.test(t), desce = t => /[çq,]/i.test(t); // letra com acento ou com ponta para baixo pede mais entrelinha
const JUNTO = /^(les paul|chet atkins|custom shop|michael angelo|hollow body|tone box|high voltage)$/i, parte = l => l.slice(1).filter((x, i) => JUNTO.test(l[i].t.split(' ').at(-1) + ' ' + x.t.split(' ')[0])).length; // nomes que não se partem de uma linha para a outra
function linhasCartaz(texto, alvo, max, teto) {
  const p = texto.split(/\s+/).filter(Boolean), n = p.length; let melhor = null;
  const tenta = (i, l) => {
    if (i === n) { const t = l.map(x => x.s), alt = l.reduce((a, x) => a + x.s / 100 * (.9 + (acento(x.t) ? .17 : 0) + (desce(x.t) ? .13 : 0)), 0), falta = l.reduce((a, x) => a + Math.max(0, 1 - x.cheio), 0), nota = Math.abs(alt - alvo) * 2 + falta * 2.5 + Math.max(0, Math.max(...t) / Math.min(...t) - 2.2) * .5 + parte(l) * .4; if (!melhor || nota < melhor.nota) melhor = { nota, l: [...l] }; return; }
    if (l.length === max) return;
    for (let j = i + 1; j <= n; j++) { if (l.length === max - 1 && j < n) continue; const t = p.slice(i, j).join(' '); const cheia = 99.4 / (mede(t) + .056) /* .056 é a sombra */, s = Math.min(teto, cheia); l.push({ t, s, cheio: s / cheia }); tenta(j, l); l.pop(); }
  };
  tenta(0, []); return melhor.l.map(x => `<span class="ln${acento(x.t) ? ' ac' : ''}${desce(x.t) ? ' ced' : ''}" style="--t:${x.s.toFixed(2)}cqw">${e(x.t)} </span>`).join('');
}
const cartaz = (tag, texto, { alvo = .5, max = 4, teto = 19, cel, extra = '' } = {}) => `<${tag} class="cartaz"${extra}>${cel ? `<span class="lar">${linhasCartaz(texto, alvo, max, teto)}</span><span class="cel">${linhasCartaz(texto, cel, 4, teto)}</span>` : linhasCartaz(texto, alvo, max, teto)}</${tag}>`;

/* ---------- dados ---------- */
const PAIS = { EUA: 'Estados Unidos', Coreia: 'Coreia do Sul', 'Brasil (Londrina, PR)': 'Brasil', 'Reino Unido': 'Inglaterra' };
const EFEITO = { Overdrive: 'Drive', Drive: 'Drive', 'Overdrive e distorção': 'Drive', 'Overdrive + Distorção': 'Drive', 'Saturação e doubletracker': 'Drive', 'Distorção': 'Distorção', Fuzz: 'Fuzz', Booster: 'Boost', 'Boost duplo': 'Boost', Delay: 'Delay', Reverb: 'Reverb', Chorus: 'Modulação', 'Chorus e vibrato': 'Modulação', Tremolo: 'Modulação', Flanger: 'Modulação', 'Phaser / Tremolo': 'Modulação', Phaser: 'Modulação', Vibe: 'Modulação', Compressor: 'Compressor', Looper: 'Looper' };

const montar = x => {
  const ficha = x.ficha.map(g => ({ ...g, linhas: g.linhas.filter(l => String(l.v || '').trim()).map(l => l.k === 'Origem' ? { ...l, v: PAIS[l.v] || l.v } : l) })).filter(g => g.linhas.length);
  const linhas = x.ficha.flatMap(g => g.linhas), v = k => linhas.find(l => l.k === k)?.v;
  const tipo = v('Tipo'), c = cores[x.codigo] || {};
  const marca = x.marca || '';
  const k = x.codigo.toLowerCase();
  // sem recorte pronto, a página usa a primeira foto no lugar
  const tem = fs.existsSync(path.join(SITE, 'recortes', `${k}.webp`)) && fs.existsSync(path.join(SITE, 'recortes', `${k}-p.webp`));
  return { ...x, ficha, vaga: ficha.flatMap(g => g.linhas).every(l => l.k === 'Marca' || l.k === 'Modelo'), k, marca, tipo, origem: PAIS[x.origem] || x.origem, familia: c.familia, efeito: x.categoria === 'pedais' ? (EFEITO[tipo] || 'Outros') : '', titulo: marca ? `${marca} ${x.modelo}` : x.modelo, url: `produto/${x.slug}.html`, mm: pedais[x.codigo] || 75, med: medidas[x.codigo], alta: c.alta ? ' alta' : '', recorte: tem, img: tem ? `recortes/${k}` : `fotos/${foto(x, 0)}`, pix: x.preco ? Math.round(x.preco * (1 - loja.descontoPix)) : null, ano: x.ano || '', notas: x.notas || [], garantias: x.garantias || [], historia: x.historia || [] };
};
const P = ler('produtos.json').map(montar);
const VENDIDAS = fs.existsSync(path.join(DADOS, 'vendidas.json')) ? ler('vendidas.json').map(x => ({ ...montar(x), vendida: true })) : [];
const G = P.filter(x => x.categoria === 'guitarras'), ordemCor = Object.keys(cores);
const lugar = x => { const i = ordemCor.indexOf(x.codigo); return i < 0 ? 999 : i; };
const porCor = [...G].sort((a, b) => lugar(a) - lugar(b)), nFilas = Math.max(1, Math.round(G.length / 9)), porFila = Math.ceil(G.length / nFilas);
// largura e altura de um .webp, lidas do próprio arquivo
const medida = arq => { try { const b = fs.readFileSync(path.join(SITE, arq)), t = b.toString('latin1', 12, 16); if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 16383), 1 + (v >> 14 & 16383)]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; } catch { return [3, 4]; } };
const n = c => P.filter(x => x.categoria === c).length;
const achar = c => P.find(x => x.codigo === c);
const preco = x => x.preco ? rs(x.preco) : 'Preço no WhatsApp';

/* ---------- partes ---------- */
const icone = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.1Z"/></svg>';
const rec = (x, r, extra = '', grande) => `<img${x.recorte ? '' : ' class="foto"'} src="${r}${x.img}${grande ? '' : '-p'}.webp" alt="${e(x.titulo)}${x.sub ? ', ' + e(x.sub) : ''}"${x.med ? ` width="${x.med.w}" height="${x.med.h}"` : ''} ${extra}>`;
const botaoSep = x => `<button class="sep" type="button" data-sep="${x.codigo}" data-nome="${e(x.titulo)}" data-preco="${x.preco || ''}" data-url="${x.url}" data-img="${x.img}-p.webp" data-antes="${x.categoria === 'acessorios' ? 'Separar para buscar' : 'Separar para tocar'}" data-depois="${x.categoria === 'guitarras' ? 'Separada' : 'Separado'}" aria-pressed="false">${chave}<span>${x.categoria === 'acessorios' ? 'Separar para buscar' : 'Separar para tocar'}</span></button>`;
const peca = (x, r) => `<li class="peca peca--${x.categoria}${x.alta}" data-cat="${x.categoria}" data-marca="${e(x.marca)}" data-familia="${e(x.familia || '')}" data-efeito="${e(x.efeito)}" data-origem="${e(x.origem)}" data-preco="${x.preco || ''}" data-ano="${x.ano}" data-busca="${e([x.titulo, x.sub, x.nome, x.codigo, x.tipo, x.familia, x.ano].filter(Boolean).join(' ').toLowerCase())}">
<a href="${r}${x.url}"><span class="peca__txt"><b>${et(x.modelo)}</b><span>${e([x.marca, x.categoria === 'guitarras' ? x.sub : (x.tipo || x.sub)].filter(Boolean).join(', '))}</span>${x.ano ? `<span>${x.ano}</span>` : ''}</span>${rec(x, r, 'loading="lazy" decoding="async"')}<span class="peca__preco">${preco(x)}</span></a></li>`;

const pagina = ({ arq, titulo, desc, corpo, img, ld, r = '', atual = '', classe = '', scripts = '', espera = '' }) => {
  const url = loja.dominio + '/' + (arq === 'index.html' ? '' : arq);
  const nav = [['catalogo.html?cat=guitarras', 'Guitarras', 'guitarras'], ['catalogo.html?cat=pedais', 'Pedais', 'pedais'], ['catalogo.html?cat=amplificadores', 'Amplificadores', 'amplificadores'], ['catalogo.html?cat=acessorios', 'Cordas', 'acessorios'], ['pedalboard.html', 'Monte seu board', 'board'], ['vender.html', 'Venda a sua', 'vender'], ['./#loja', 'A loja', 'loja']];
  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'">
<title>${e(titulo)}</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${e(titulo)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="pt_BR">${img ? `<meta property="og:image" content="${loja.dominio}/${img}">` : ''}
<meta name="theme-color" content="#0d0d0b"><link rel="icon" href="${r}logo.png"><link rel="preload" href="${r}fontes/rye.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="${r}fontes/rokkitt.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${r}estilo.css"><script src="${r}transicao.js"></script>${espera ? `<link rel="expect" href="#${espera}" blocking="render">` : ''}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}<script src="${r}loja.js" defer blocking="render"></script>${scripts}</head>
<body class="${classe}" data-raiz="${r}" data-zap="${loja.whatsapp}" data-horas="${s1}-${s2}-${b1}-${b2}" data-pix="${loja.descontoPix}">
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${loja.aviso ? `<p class="aviso-topo">${e(loja.aviso)}</p>` : ''}<header class="topo"><a class="topo__logo" href="${r || './'}"><img src="${r}logo-linha.webp" alt="High Voltage Custom Shop, página inicial" width="149" height="44"></a>
<button class="topo__menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
<nav id="menu" aria-label="Principal">${nav.map(([h, t, id]) => `<a href="${h.startsWith('./') ? (r || './') + h.slice(2) : r + h}"${id === atual ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="topo__zap" href="${zap('Olá, High Voltage! Vim pelo site.')}" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp">${icone}<span>WhatsApp</span></a><a class="topo__sep" href="${r}visita.html">Separadas <b data-conta>0</b></a></header>
<main id="conteudo">${corpo}</main>
<footer class="rodape"><div class="rodape__grade">
<p class="rodape__nome">High Voltage<br>Custom Shop</p>
<address>${e(loja.endereco)}<br>${e(loja.bairro)}<br>CEP ${loja.cep}<br><a href="${e(loja.mapa)}" target="_blank" rel="noopener">Como chegar</a></address>
<p>Segunda a sexta, ${s1}h às ${s2}h<br>Sábado, ${b1}h às ${b2}h<br><a href="${zap('Olá, High Voltage! Vim pelo site.')}" target="_blank" rel="noopener">WhatsApp ${loja.telefone}</a><br><a href="mailto:${loja.email}">${loja.email}</a></p>
<p>Pix com ${PIX}% de desconto<br>Cartão em até ${loja.parcelas}x sem juros<br><a href="${loja.instagram}" target="_blank" rel="noopener">Instagram</a><br><a href="${loja.facebook}" target="_blank" rel="noopener">Facebook</a></p>
</div></footer></body></html>`;
  const destino = path.join(SITE, arq); fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, html);
};

/* ---------- início ---------- */
// --a é a largura da guitarra em relação à altura: cada uma ganha na fila o espaço de que precisa e nenhuma cobre a outra
const vaga = x => `<a class="vaga${x.alta}" href="${x.url}" style="--a:${Math.min(.5, (([w, h]) => w / h)(medida(x.img + '-p.webp'))).toFixed(3)}" data-ano="${x.ano || ''}" data-preco="${x.preco || ''}" data-marca="${e(x.marca)}">${rec(x, '', 'decoding="async"')}<span class="vaga__tag">${x.preco ? x.preco.toLocaleString('pt-BR') : 'consulte'}</span><span class="vaga__txt"><b>${e(x.titulo)}</b>${e([x.sub, x.ano].filter(Boolean).join(', '))}, <strong>${preco(x)}</strong></span></a>`;
const dq = loja.destaque || {}, es = achar(dq.codigo);
const vitrine = ['HVP-0002', 'HVP-0026', 'HVP-0023', 'HVP-0029', 'HVP-0027', 'HVP-0008', 'HVP-0011'].map(achar).filter(Boolean);
pagina({
  arq: 'index.html', classe: 'inicio', espera: 'filas-fim', img: `fotos/${foto(es || G[0], 0)}.webp`,
  titulo: 'High Voltage Custom Shop: guitarras Custom Shop e vintage em Pinheiros, São Paulo',
  desc: `Guitarras Custom Shop, vintage e boutique, pedais e amplificadores valvulados. Loja física em Pinheiros, São Paulo, desde 2011.`,
  ld: { '@context': 'https://schema.org', '@type': 'MusicStore', name: loja.nome, url: loja.dominio + '/', image: loja.dominio + '/logo.png', telephone: '+55 11 99473-5899', email: loja.email, address: { '@type': 'PostalAddress', streetAddress: loja.endereco, addressLocality: 'São Paulo', addressRegion: 'SP', postalCode: loja.cep, addressCountry: 'BR' }, openingHours: [`Mo-Fr ${s1}:00-${s2}:00`, `Sa ${b1}:00-${b2}:00`], sameAs: [loja.instagram, loja.facebook], foundingDate: '2011' },
  corpo: `
<section class="parede" aria-labelledby="t-parede"><div class="parede__topo">${cartaz('h1', 'A parede da High Voltage', { alvo: .06, max: 1, cel: .22, extra: ' id="t-parede"' })}
<p>Loja em Pinheiros desde ${loja.desde}. Escolha uma guitarra para ver de perto.</p>
${seletor('ordem', 'Arrumar por', [['cor', 'Cor'], ['ano', 'Ano'], ['preco', 'Preço'], ['marca', 'Marca']])}</div>
<div class="filas" id="filas">${Array.from({ length: nFilas }, (_, i) => `<div class="fila">${porCor.slice(i * porFila, (i + 1) * porFila).map(vaga).join('')}</div>`).join('')}</div><i id="filas-fim" hidden></i></section>

${es ? `<section class="perto${(([w, h]) => w > h ? '' : ' perto--pe')(medida(`fotos/${foto(es, 0)}.webp`))}"><a class="perto__foto" href="${es.url}"><img src="fotos/${foto(es, 0)}.webp" alt="${e(es.nome)}" loading="lazy" ${(([w, h]) => `width="${w}" height="${h}"`)(medida(`fotos/${foto(es, 0)}.webp`))}></a>
<div class="perto__txt">${cartaz('h2', dq.titulo || es.titulo, { alvo: .55 })}
${dq.texto ? `<p>${e(dq.texto)}</p>` : ''}
<p class="perto__preco">${preco(es)}${es.preco ? `<small>${rs(es.pix)} no Pix</small>` : ''}</p>
<div class="acoes"><a class="btn" href="${es.url}">Ver ${es.categoria === 'guitarras' ? 'a' : 'o'} ${e(es.modelo)}</a>${botaoSep(es)}</div></div></section>` : '' /* sem peça escolhida, ou se ela foi vendida, o destaque some */}

<section class="chamada-board cartaz-claro"><div class="chamada-board__txt">${cartaz('h2', 'Monte seu pedalboard', { alvo: .27, max: 2, cel: .3 })}<p>São ${n('pedais')} pedais na loja. Arraste, troque a ordem, veja a soma e mande a lista pelo WhatsApp.</p><div class="acoes"><a class="btn" href="pedalboard.html">Montar meu board</a><a class="lk" href="catalogo.html?cat=pedais">Ver todos os pedais</a></div></div>
<a class="vitrine" href="pedalboard.html" aria-label="Abrir o montador de pedalboard">${vitrine.map(x => rec(x, '', `loading="lazy" style="--mm:${x.mm}"`)).join('')}</a></section>

<section class="faixa-amps" aria-labelledby="t-amps"><h2 id="t-amps">Amplificadores e gabinetes</h2><ul class="grade grade--amps">${P.filter(x => x.categoria === 'amplificadores').sort((a, b) => b.preco - a.preco).map(x => peca(x, '')).join('')}</ul></section>

<section class="loja" id="loja"><img class="loja__foto" src="loja.webp" alt="Parede de guitarras e amplificadores da loja" loading="lazy" width="960" height="1280">
<div class="loja__txt">${cartaz('h2', loja.endereco, { alvo: .3 })}<p>Loja física em Pinheiros desde 2011, com luthieria na própria loja. Separe as guitarras que quer tocar, escolha o dia e a gente conversa pelo WhatsApp.</p>
<p class="hoje" data-hoje>Segunda a sexta, ${s1}h às ${s2}h. Sábado, ${b1}h às ${b2}h.</p>
<div class="acoes"><a class="btn" href="visita.html">Marcar uma visita</a><a class="lk" href="${e(loja.mapa)}" target="_blank" rel="noopener">Como chegar</a></div></div></section>

<section class="vende cartaz-claro moldura">${cartaz('h2', 'Tem uma guitarra parada em casa?', { alvo: .4, max: 3, cel: .8 })}<p>A loja compra e recebe em consignação. Conte a marca, o modelo e o estado.</p><a class="btn" href="vender.html">Oferecer a minha</a></section>` });

/* ---------- acervo ---------- */
const op = (l, r) => l.map(([v, t]) => `<option value="${e(v)}">${e(t)}</option>`).join('');
const conta = (l, k) => Object.entries(l.reduce((o, x) => (x[k] && (o[x[k]] = (o[x[k]] || 0) + 1), o), {}));
const ordemCat = ['guitarras', 'amplificadores', 'pedais', 'acessorios'];
const todos = ordemCat.flatMap(c => c === 'guitarras' ? [...G].sort((a, b) => a.pos - b.pos) : P.filter(x => x.categoria === c).sort((a, b) => (b.preco ? 1 : 0) - (a.preco ? 1 : 0) || a.pos - b.pos));
const fam = [...new Set(ordemCor.map(c => cores[c].familia).filter(Boolean))];
const amostra = { Vermelho: '#c8202c', Natural: '#a8713d', Sunburst: '#e08a1e', 'Amarelo e dourado': '#ecc04a', 'Branco e creme': '#f1ead9', Azul: '#1f6fa8', 'Preto e cinza': '#1a1a1a' };
pagina({
  arq: 'catalogo.html', classe: 'acervo', espera: 'grade-fim', titulo: 'Acervo: guitarras, pedais e amplificadores à venda | High Voltage Custom Shop',
  desc: `À venda em Pinheiros: guitarras Custom Shop e vintage, amplificadores valvulados, pedais e cordas. Filtre por cor, marca, efeito e preço.`,
  corpo: `<div class="acervo__topo"><h1 data-titulo>Acervo</h1><form id="filtros" role="search">
<div class="abas" role="group" aria-label="Categoria">${[['', 'Tudo'], ...ordemCat.map(c => [c, CAT[c]])].map(([v, t]) => `<label><input type="radio" name="cat" value="${v}"${v ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>
<div class="campos"><label class="campo campo--busca"><span>Buscar</span><input type="search" name="q" placeholder="Modelo, ano, código"></label>
<label class="campo"><span>Marca</span><select name="marca"><option value="">Todas</option>${op(conta(P, 'marca').sort((a, b) => a[0].localeCompare(b[0])).map(([m, q]) => [m, `${m} (${q})`]))}</select></label>
<label class="campo" data-so="pedais"><span>Efeito</span><select name="efeito"><option value="">Todos</option>${op(conta(P, 'efeito').sort((a, b) => b[1] - a[1]).map(([m, q]) => [m, `${m} (${q})`]))}</select></label>
<label class="campo"><span>Preço</span><select name="faixa"><option value="">Qualquer</option>${op([['0-2000', 'Até R$ 2 mil'], ['2000-10000', 'R$ 2 mil a 10 mil'], ['10000-20000', 'R$ 10 mil a 20 mil'], ['20000-50000', 'R$ 20 mil a 50 mil'], ['50000-', 'Acima de R$ 50 mil'], ['sem', 'Preço no WhatsApp']])}</select></label>
<label class="campo"><span>Ordem</span><select name="ordem">${op([['', 'Novidades'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['ano', 'Mais antigas']])}</select></label></div>
<fieldset class="amostras" data-so="guitarras"><legend>Cor do acabamento</legend>${fam.map(f => `<label><input type="checkbox" name="cor" value="${e(f)}"><span><i style="background:${amostra[f]}"></i>${e(f)}</span></label>`).join('')}</fieldset></form></div>
<p class="acervo__conta"><span data-total aria-live="polite"></span> <span class="ligados" data-ligados></span><button type="button" data-limpar hidden>Limpar tudo</button></p>
<ul class="grade" id="grade">${todos.map(x => peca(x, '')).join('\n')}</ul><i id="grade-fim" hidden></i>
<div class="vazio" hidden><p>Nada com esses filtros agora. A loja pode avisar quando chegar.</p><a class="btn" data-avise href="${zap('Olá, High Voltage! Me avisem quando chegar: ')}" target="_blank" rel="noopener">Pedir aviso no WhatsApp</a></div>` });

/* ---------- produto ---------- */
// tira as páginas de peças que saíram de dados/produtos.json
fs.mkdirSync(path.join(SITE, 'produto'), { recursive: true });
for (const f of fs.readdirSync(path.join(SITE, 'produto'))) if (f.endsWith('.html') && ![...P, ...VENDIDAS].some(x => x.url === `produto/${f}`)) fs.unlinkSync(path.join(SITE, 'produto', f));
const lado = (y, t, r) => y ? `<a class="lado lado--${t}${y.alta}" href="${r}${y.url}"><span class="so-leitor">${t === 'ant' ? 'Anterior' : 'Próxima'} na parede: ${e(y.titulo)}</span>${rec(y, r, 'aria-hidden="true"')}<span class="lado__tag" aria-hidden="true">${y.preco ? y.preco.toLocaleString('pt-BR') : 'consulte'}</span></a>` : '';
for (const x of [...P, ...VENDIDAS]) {
  const g = x.categoria === 'guitarras', msg = `Olá, High Voltage! Quero falar sobre: ${x.nome} (cód. ${x.codigo})${x.preco ? `, ${rs(x.preco)}` : '. Qual é o preço?'}`;
  const mesma = P.filter(y => y !== x && y.categoria === x.categoria), aqui = porCor.indexOf(x), roda = i => porCor[(i + porCor.length) % porCor.length];
  const comprar = x.vendida ? zap(`Olá, High Voltage! Vi no site que a peça ${x.nome} (cód. ${x.codigo}) foi vendida. Me avisem se chegar uma parecida?`) : zap(msg);
  const nota = y => (y.marca && y.marca === x.marca ? 3 : 0) + (g && y.familia === x.familia ? 2 : 0) + (!g && y.efeito === x.efeito ? 3 : 0) + (x.preco && y.preco ? 2 * (1 - Math.min(1, Math.abs(y.preco - x.preco) / x.preco)) : 0);
  const outras = mesma.map(y => [nota(y), y]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(y => y[1]);
  const ref = x.notas.some(t => t.startsWith('Foto de referência'));
  const garantia = x.garantias.find(t => t.startsWith('Disponível')) || '';
  const giro = ['malha.bin', 'frente.webp', 'verso.webp'].every(f => fs.existsSync(path.join(SITE, 'giro', x.codigo.toLowerCase(), f))) ? `../giro/${x.codigo.toLowerCase()}/` : '', semVerso = giro && soFrente(path.join(SITE, 'giro', x.codigo.toLowerCase(), 'malha.bin')); // guitarra que gira; o volume guarda se existe foto de trás
  pagina({
    arq: x.url, r: '../', atual: x.categoria, classe: 'produto', espera: 'palco-fim', scripts: giro ? '<script src="../giro.js" defer></script>' : '', img: `fotos/${foto(x, 0)}.webp`,
    titulo: `${x.nome} | High Voltage Custom Shop`, desc: `${x.nome}. ${x.preco ? `${rs(x.preco)}, ou ${rs(x.pix)} no Pix.` : 'Preço no WhatsApp.'} ${ref || x.categoria === 'acessorios' ? 'Ficha técnica no site.' : 'Fotos da peça e ficha técnica.'} Loja em Pinheiros, São Paulo.`,
    ld: { '@context': 'https://schema.org', '@type': 'Product', name: x.nome, sku: x.codigo, ...(x.marca ? { brand: { '@type': 'Brand', name: x.marca } } : {}), image: x.fotos.map((_, i) => `${loja.dominio}/fotos/${foto(x, i)}.webp`), ...(x.historia[0] ? { description: x.historia.join(' ') } : {}), ...(x.preco ? { offers: { '@type': 'Offer', url: `${loja.dominio}/${x.url}`, priceCurrency: 'BRL', price: x.preco, availability: `https://schema.org/${x.vendida ? 'SoldOut' : 'InStock'}`, seller: { '@type': 'Organization', name: loja.nome } } } : {}) },
    corpo: `<article><section class="palco palco--${x.categoria}${x.alta}"><div class="palco__txt"><p class="palco__volta"><a href="../catalogo.html?cat=${x.categoria}">${CAT[x.categoria]}</a>${x.marca ? ` / <a href="../catalogo.html?marca=${encodeURIComponent(x.marca)}">${e(x.marca)}</a>` : ''}</p>
${cartaz('h1', x.modelo.replace(/\/(?=\S)/g, '/ '), { alvo: .56 })}<p class="palco__sub">${e([x.sub, x.ano, x.origem].filter(Boolean).join(', ') || x.tipo || '')}</p>
<div class="palco__preco">${x.vendida ? `<b class="menor">${g ? 'Vendida' : 'Vendido'}</b><p>Esta peça já saiu da loja.</p>` : x.preco ? `<b>${rs(x.preco)}</b><p>${rs(x.pix)} à vista no Pix<br>ou ${loja.parcelas}x de ${parcela(x.preco / loja.parcelas)} sem juros</p>` : '<b class="menor">Preço no WhatsApp</b>'}</div>
<div class="acoes"><a class="btn" href="${comprar}" target="_blank" rel="noopener">${icone}${x.vendida ? 'Quero uma parecida' : x.preco ? { guitarras: 'Falar sobre ela', acessorios: 'Pedir pelo WhatsApp' }[x.categoria] || 'Falar sobre ele' : 'Perguntar o preço'}</a>${x.vendida ? `<a class="lk" href="../catalogo.html?cat=${x.categoria}">Ver o que tem na loja</a>` : botaoSep(x)}</div>
<p class="palco__obs">${garantia && !x.vendida ? e(garantia.replace(' · ', ', ')) + '.<br>' : ''}Código ${x.codigo}</p></div>
<div class="palco__img"${giro ? ` data-giro="${giro}"` : ''}>${rec(x, '../', `fetchpriority="high" style="background-image:url(../${x.img}-p.webp)"`, true)}</div>${aqui < 0 ? '' : lado(roda(aqui - 1), 'ant', '../') + lado(roda(aqui + 1), 'prox', '../')}</section><i id="palco-fim" hidden></i>
<section class="fotos" aria-label="Fotos">${x.fotos.length < 2 ? '' : `<div class="fotos__trilho">${x.fotos.map((_, i) => `<button type="button" data-zoom="../fotos/${foto(x, i)}.webp" aria-label="Ampliar foto ${i + 1} de ${x.fotos.length}"><img src="../fotos/${foto(x, i)}-p.webp" alt="${e(x.titulo)}, foto ${i + 1}" loading="lazy" decoding="async" height="640"></button>`).join('')}</div>`}
<p class="fotos__nota">${ref ? 'Foto de referência, recortada de uma foto geral. As fotos individuais deste pedal ainda serão feitas.' : x.categoria === 'acessorios' ? '' : x.fotos.length > 1 ? 'Fotos desta peça, feitas na loja. Toque para ampliar.' : 'Foto desta peça, feita na loja.'}${giro ? (semVerso ? ' O giro foi montado com essas fotos e vai só até os lados, porque falta a foto de trás.' : ' O giro foi montado com essas fotos; a lateral é aproximada.') : ''}${x.fotos.length < 2 ? ` <button type="button" class="lk" data-zoom="../fotos/${foto(x, 0)}.webp">Ver a foto inteira</button>` : ''}</p></section>
<div class="leitura">${x.historia.length ? `<section class="historia"><h2>${{ guitarras: 'Sobre ela', acessorios: 'Sobre as cordas' }[x.categoria] || 'Sobre ele'}</h2>${x.historia.map(p => `<p>${e(p)}</p>`).join('')}</section>` : ''}
${x.estado ? `<section class="estado"><h2>Estado</h2>${x.estado.split(/\n+/).map(p => `<p>${e(p)}</p>`).join('')}</section>` : ''}<section class="ficha"><h2>Ficha técnica</h2>${x.vaga ? '<p>A ficha desta peça ainda não está no site. Pergunte pelo WhatsApp e a loja responde com os detalhes.</p>' : x.ficha.map(t => `<table>${x.ficha.length > 1 ? `<caption>${e(t.grupo)}</caption>` : ''}<tbody>${t.linhas.map(l => `<tr><th scope="row">${e(l.k)}</th><td>${e(l.v)}${l.fabrica ? ' <small>(dado de fábrica do modelo)</small>' : ''}</td></tr>`).join('')}</tbody></table>`).join('')}
${x.notas.filter(t => !t.startsWith('Foto de ref') && !(x.vaga && t.includes('completando a ficha'))).map(t => `<p class="aviso">${e(t.replace('◆ ', ''))}</p>`).join('')}
<p class="aviso"><a href="${zap(`Olá, High Voltage! Me avisem quando chegar algo parecido com: ${x.nome}. Posso pagar até R$ ____. Autorizo guardar meu contato para esse aviso.`)}" target="_blank" rel="noopener">Me avise quando chegar algo parecido</a></p></section></div>
<section class="outras"><h2>${{ guitarras: 'Perto dela na parede', pedais: 'Outros pedais da loja', amplificadores: 'Outros amplificadores e gabinetes', acessorios: 'Outras cordas' }[x.categoria]}</h2><ul class="grade grade--4">${outras.map(y => peca(y, '../')).join('')}</ul></section></article>
<div class="barra"><span><b>${x.vendida ? 'Peça vendida' : preco(x)}</b>${x.pix && !x.vendida ? `<small>${rs(x.pix)} no Pix</small>` : ''}</span><a class="btn" href="${comprar}" target="_blank" rel="noopener">${icone}WhatsApp</a></div>
<dialog class="zoom" aria-label="Foto ampliada"><img alt=""><div class="zoom__barra"><button type="button" data-ant>Anterior</button><span data-pos></span><button type="button" data-prox>Próxima</button><button type="button" data-fechar>Fechar</button></div></dialog>` });
}

/* ---------- visita ---------- */
pagina({
  arq: 'visita.html', classe: 'visita', titulo: 'Separar para tocar | High Voltage Custom Shop', desc: 'Separe as guitarras, pedais e amplificadores que quer tocar e marque sua visita à loja em Pinheiros pelo WhatsApp.',
  corpo: `<div class="visita__grade"><section>${cartaz('h1', 'Separe, marque o dia e venha tocar', { alvo: .6 })}<ul class="separadas" id="separadas"></ul>
<div class="separadas__vazia" id="vazia"><p>Você ainda não separou nada. Em cada peça há o botão “Separar para tocar”.</p><a class="btn" href="./">Ir para a parede</a></div></section>
<form id="visita" class="cartaz-claro moldura"><h2>Quando você vem?</h2><fieldset class="dias"><legend>Dia</legend><div id="dias"></div></fieldset>
<label class="campo"><span>Horário</span><select name="hora" id="hora"></select></label>
<label class="campo"><span>Seu nome</span><input name="nome" id="nome" autocomplete="given-name" required></label>
<label class="campo"><span>Quer contar mais alguma coisa?</span><textarea name="obs" id="obs" rows="3" placeholder="Ex.: levo meu pedalboard, quero testar no Orange"></textarea></label>
<button class="btn" type="submit">${icone}Enviar pelo WhatsApp</button><p class="miudo">O WhatsApp abre com a mensagem pronta. A visita só vale depois que a loja responder. Nada fica salvo no site.</p></form></div>` });

/* ---------- vender ---------- */
pagina({
  arq: 'vender.html', atual: 'vender', classe: 'vender', titulo: 'Venda ou consigne sua guitarra | High Voltage Custom Shop', desc: 'Venda ou deixe em consignação sua guitarra, amplificador ou pedal na High Voltage, em Pinheiros, São Paulo.',
  corpo: `<div class="vender__grade"><div class="vender__img">${rec(achar('HVG-0051') || G[0], '', '', true)}</div><section>${cartaz('h1', 'Venda ou deixe em consignação', { alvo: .5 })}<p>Conte o que você tem. A mensagem abre pronta no WhatsApp, e as fotos você manda por lá.</p>
<form id="venda"><div class="dupla"><label class="campo"><span>Marca</span><input name="Marca" id="v-marca" required></label><label class="campo"><span>Modelo</span><input name="Modelo" id="v-modelo" required></label></div>
<label class="campo"><span>Ano, se souber</span><input name="Ano" id="v-ano" inputmode="numeric"></label>
<label class="campo"><span>Estado</span><textarea name="Estado" id="v-estado" rows="3" placeholder="Marcas de uso, peças trocadas, case"></textarea></label>
${seletor('Interesse', 'O que você prefere?', ['Consignar', 'Vender', 'Entender as duas'].map(t => [t, t]))}
<label class="campo"><span>Seu nome</span><input name="Nome" id="v-nome" autocomplete="given-name"></label>
<button class="btn" type="submit">${icone}Continuar no WhatsApp</button><p class="miudo">Nada é salvo no site.</p></form></section></div>` });

/* ---------- pedalboard ---------- */
const dadosPed = P.filter(x => x.categoria === 'pedais').map(x => ({ c: x.codigo, i: `${x.img}-p.webp`, n: x.titulo, t: x.tipo || '', f: x.efeito, p: x.preco || 0, u: x.url, mm: x.mm, r: x.med ? +(x.med.h / x.med.w).toFixed(3) : 1.5}));
pagina({
  arq: 'pedalboard.html', atual: 'board', classe: 'board', titulo: 'Monte seu pedalboard | High Voltage Custom Shop', desc: `Monte um pedalboard com os ${dadosPed.length} pedais da loja, veja a soma e mande a lista pelo WhatsApp.`,
  scripts: '<script src="pedalboard.js" defer></script>',
  corpo: `<h1 class="so-leitor">Monte seu pedalboard</h1><section class="mesa"><div class="mesa__topo">${seletor('tam', 'Tamanho do board', [['46x32', '46 × 32 cm'], ['61x32', '61 × 32 cm'], ['81x41', '81 × 41 cm']], 1)}<button type="button" class="lk" id="limpar">Esvaziar</button></div>
<div class="prancha-area"><div class="prancha" id="prancha" aria-label="Pedalboard"><svg id="cabos" aria-hidden="true"></svg><p class="prancha__dica" id="dica">Toque em um pedal da prateleira para colocar aqui</p></div></div>
<div class="mesa__pe"><p id="soma" aria-live="polite"></p><a class="btn" id="enviar" href="#" target="_blank" rel="noopener">${icone}Mandar a lista</a></div></section>
<section class="prateleira" aria-labelledby="t-prat"><div class="prateleira__topo"><h2 id="t-prat">Prateleira</h2><div class="abas" role="group" aria-label="Efeito" id="efeitos"></div></div><ul id="prat"></ul><p class="miudo">Os tamanhos são aproximados. Confirme as medidas com a loja antes de comprar o board. O cabo segue a ordem do sinal, da direita para a esquerda.</p></section>
<script type="application/json" id="pedais">${JSON.stringify(dadosPed).replace(/</g, '\\u003c')}</script>` });

/* ---------- endereço que não existe mais ---------- */
// no GitHub esta página responde por qualquer endereço, por isso os caminhos começam na raiz; o redirecionar.js é do site antigo
pagina({ arq: '404.html', r: '/', classe: 'nada', titulo: 'Página não encontrada | High Voltage Custom Shop', desc: 'O endereço mudou ou a peça já saiu da loja.', scripts: '<meta name="robots" content="noindex"><script src="/js/redirecionar.js"></script>',
  corpo: `<section class="nada__txt">${cartaz('h1', 'Essa saiu da parede', { alvo: .55 })}<p>O endereço mudou ou a peça já foi vendida.</p><div class="acoes"><a class="btn" href="/">Ver a parede</a><a class="lk" href="/catalogo.html">Procurar no acervo</a></div></section>` });

/* ---------- etiquetas ---------- */
// O QR Code impresso nas etiquetas aponta para p/<codigo>/. Peça que saiu leva ao acervo.
const noAr = fs.existsSync(path.join(DADOS, 'no-ar.json')) ? ler('no-ar.json').produtos : [], codigos = new Map(noAr.filter(p => /^HV[A-Z]-\d+$/.test(p.codigo || '')).map(p => [p.codigo, null]));
if (fs.existsSync(path.join(SITE, 'p'))) for (const c of fs.readdirSync(path.join(SITE, 'p'))) if (/^HV[A-Z]-\d+$/.test(c)) codigos.set(c, null);
for (const x of [...VENDIDAS, ...P]) codigos.set(x.codigo, x);
for (const [c, x] of codigos) { const u = '../../' + (x ? x.url : 'catalogo.html'), d = path.join(SITE, 'p', c); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), `<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${u}"><title>${e(x ? x.nome : 'Acervo')} | High Voltage Custom Shop</title></head>\n<body style="background:#0d0d0b;color:#ece6d8;font-family:sans-serif;padding:32px"><a href="${u}" style="color:inherit">Abrir ${e(x ? x.nome : 'o acervo')}</a></body></html>\n`); }

/* ---------- busca ---------- */
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'catalogo.html', 'pedalboard.html', 'visita.html', 'vender.html', ...P.map(x => x.url)].map(u => `<url><loc>${loja.dominio}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(SITE, 'robots.txt'), `User-agent: *\nDisallow: /admin/\n\nSitemap: ${loja.dominio}/sitemap.xml\n`);
console.log(`Pronto: ${P.length} produtos, ${P.length + 5} páginas.`);
