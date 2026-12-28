// Põe o site no ar: junta o que mudou no painel do site, refaz as páginas e envia tudo em um commit só para o GitHub.
// Usa o Git instalado no computador. Quem pede a conta e a senha é a janela do próprio GitHub; nada disso passa por aqui.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFile } from 'node:child_process';
import { traz, leva, acerta } from './sincronizar.mjs';
const longo = p => path.toNamespacedPath(p), CASA = ['construir.mjs', 'sincronizar.mjs', 'no-github.mjs'], DADOS_VAO = ['produtos.json', 'vendidas.json', 'loja.json', 'cores.json', 'medidas.json', 'pedais.json', 'letras.json'], ANTIGO = 'site-antigo';

export function criar({ AQUI, SITE, DADOS, ler, gravar, construir, Aviso }) {
  const estado = { fazendo: false, passo: '', erro: '', fim: null };
  const conf = () => ({ repo: '', ramo: 'main', ...ler('publicar.json', {}) });
  const erroGit = t => {
    if (/ENOENT/.test(t)) return 'Falta instalar o Git neste computador. Baixe em https://git-scm.com/download/win, instale com as opções padrão e abra o painel de novo.';
    if (/Authentication failed|could not read Username|terminal prompts disabled|Invalid username|403|Permission .* denied|denied to/i.test(t)) return 'O GitHub não aceitou essa conta. Entre com a conta dona do site, ou peça para ela convidar a sua como colaboradora.';
    if (/not found|does not exist|does not appear to be a git/i.test(t)) return 'Não achei esse repositório no GitHub, ou essa conta não tem acesso a ele.';
    if (/Could not resolve host|unable to access|timed out|Failed to connect/i.test(t)) return 'Sem conexão com o GitHub. Confira a internet e tente de novo.';
    return 'O GitHub respondeu com um erro: ' + (t.split('\n').find(l => /fatal|error|rejected/i.test(l)) || t).slice(0, 200);
  };
  const git = (amb, args, { entrada, cru } = {}) => new Promise((ok, ruim) => {
    const p = execFile('git', ['-c', 'core.bare=false', '-c', 'core.autocrlf=false', '-c', 'core.longpaths=true', '-c', 'core.quotepath=false', '-c', 'gc.auto=0', '-c', 'user.name=Painel High Voltage', '-c', 'user.email=painel@localhost', ...args], { cwd: os.tmpdir(), env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...amb }, maxBuffer: 1 << 28, encoding: cru ? 'buffer' : 'utf8', windowsHide: true }, (e, s, err) => e ? ruim(Object.assign(new Aviso(erroGit(e.code === 'ENOENT' ? 'ENOENT' : String(err || e.message))), { git: String(err) })) : ok(cru ? s : s.trim()));
    if (entrada !== undefined) p.stdin.end(entrada);
  });

  // baixa só a lista de arquivos do que está no ar (sem as fotos) para uma pasta temporária
  async function abre() {
    const { repo, ramo } = conf(); if (!repo) throw new Aviso('Falta dizer para onde publicar: cole o endereço do repositório do GitHub.');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-')), amb = { GIT_DIR: path.join(tmp, 'g'), GIT_INDEX_FILE: path.join(tmp, 'indice') }, fecha = () => fs.rmSync(tmp, { recursive: true, force: true });
    try {
      const tem = await git({}, ['ls-remote', '--heads', repo]), ramos = tem.split('\n').map(l => l.split('refs/heads/')[1]).filter(Boolean);
      if (!ramos.includes(ramo)) { if (ramos.length) throw new Aviso(`Esse repositório não tem o ramo "${ramo}".`); await git({}, ['init', '--bare', '-q', amb.GIT_DIR]); await git(amb, ['remote', 'add', 'origin', repo]); return { tmp, amb, fecha, ramo, ramos, ponta: null }; }
      await git({}, ['clone', '--bare', '-q', '--depth', '1', '--filter=blob:none', '--no-tags', '--branch', ramo, repo, amb.GIT_DIR]);
      return { tmp, amb, fecha, ramo, ramos, ponta: await git(amb, ['rev-parse', 'HEAD']) };
    } catch (e) { fecha(); throw e; }
  }
  const json = async (g, f, v) => { if (!g.ponta || !g.lista.has(f)) return v; return JSON.parse(await git(g.amb, ['show', `HEAD:${f}`])); };
  const dadosDaqui = () => ({ P: ler('produtos.json', []), V: ler('vendidas.json', []), loja: ler('loja.json', {}), cores: ler('cores.json', {}), medidas: ler('medidas.json', {}), pedais: ler('pedais.json', {}) });

  async function junta(g, deVerdade) {
    g.lista = new Map(g.ponta ? (await git(g.amb, ['ls-tree', '-r', 'HEAD'])).split('\n').map(l => { const [a, f] = l.split('\t'); return [f, a.split(' ')[2]]; }) : []);
    const minha = ler('publicacao.json', null), delá = await json(g, 'gerador/versao.json', null);
    if (delá && delá.id !== minha?.id) throw new Aviso('Outro computador publicou o site depois deste. Para não apagar o que foi feito lá, publique por aquele computador ou copie a pasta dele para cá.');
    const la = await json(g, 'data/produtos.json', null), destLa = await json(g, 'data/destaques.json', {}), E = dadosDaqui(), base = ler('no-ar.json', null);
    if (la && !base) throw new Aviso('Falta o arquivo dados/no-ar.json, que diz o que já estava no ar. Sem ele, publicar poderia apagar mudanças da loja.');
    const novas = {}, fotoDeLa = async (p, codigo) => {
      const k = codigo.toLowerCase(); let i = novas[k] || 1; while (fs.existsSync(longo(path.join(SITE, 'fotos', `${k}-${i}.webp`)))) i++; novas[k] = i + 1; if (!deVerdade) return `${k}-${i}`;
      const b = p.replace(/\.\w+$/, ''), nosso = (await json(g, 'gerador/dados/produtos.json', [])).flatMap(x => x.fotos).find(f => f.la === b)?.site, par = nosso ? [`fotos/${nosso}.webp`, `fotos/${nosso}-p.webp`] : [`img/prod/${b}.webp`, `img/prod/${b}-800.webp`];
      if (!par.every(f => g.lista.has(f))) throw new Aviso('O GitHub ainda está preparando as fotos de uma peça nova. Espere uns dois minutos e publique de novo.');
      for (const [f, s] of [[par[0], ''], [par[1], '-p']]) fs.writeFileSync(longo(path.join(SITE, 'fotos', `${k}-${i}${s}.webp`)), await git(g.amb, ['show', `HEAD:${f}`], { cru: true })); return `${k}-${i}`;
    };
    const veio = la ? await traz(E, base.produtos, la, { destBase: base.destaques || {}, destLa, fotoDeLa, SITE: deVerdade ? SITE : null, guarda: path.join(DADOS, 'copias', 'recortes') }) : [];
    const meu = structuredClone(E), ida = la ? leva(E, la, destLa, SITE) : { la: null, vai: [], fotos: [], destaques: {} };
    return { E, meu, la, destLa, veio, ida, primeira: !delá, temPainel: g.lista.has('admin/index.html'), dominio: g.lista.has('CNAME') ? (await git(g.amb, ['show', 'HEAD:CNAME'])).trim() : '' };
  }
  const endereco = dominio => { const m = conf().repo.match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/i); return dominio ? `https://${dominio}` : m ? `https://${m[1].toLowerCase()}.github.io/${m[2].toLowerCase() === m[1].toLowerCase() + '.github.io' ? '' : m[2]}`.replace(/\/$/, '') : ''; };

  // o que mudaria, sem mexer em nada
  async function conferir() { const g = await abre(); try { const r = await junta(g, false); return { veio: r.veio, vai: r.ida.vai, primeira: r.primeira, temPainel: r.temPainel, vazio: !g.ponta, endereco: endereco(r.dominio) }; } finally { g.fecha(); } }

  // grava um commit direto no repositório temporário. Só entra o que é diferente do que já está lá, e nada do que está lá precisa ser baixado.
  const hash = b => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
  async function commita(g, texto, linhas, blobs = []) {
    const t = Buffer.from(texto), p = []; blobs.forEach((b, i) => p.push(Buffer.from(`blob\nmark :${i + 1}\ndata ${b.length}\n`), b, Buffer.from('\n')));
    p.push(Buffer.from(`commit refs/heads/envio\ncommitter Painel High Voltage <painel@localhost> ${Math.floor(Date.now() / 1000)} +0000\ndata ${t.length}\n`), t, Buffer.from('\n' + (g.ponta ? `from ${g.ponta}\n` : '') + linhas.join('\n') + '\n\n'));
    await git(g.amb, ['fast-import', '--quiet'], { entrada: Buffer.concat(p) }); return git(g.amb, ['rev-parse', 'refs/heads/envio']);
  }
  const tudo = (dir, de = '') => fs.readdirSync(longo(path.join(dir, de)), { withFileTypes: true }).flatMap(f => f.isDirectory() ? tudo(dir, path.join(de, f.name)) : [path.join(de, f.name)]);

  async function envia() {
    for (let vez = 1; ; vez++) {
      estado.passo = 'Buscando o que está no ar'; const g = await abre();
      try {
        const r = await junta(g, true), { E, ida } = r, id = crypto.randomUUID();
        // o que veio de lá já fica salvo aqui, e a base passa a ser o que está lá agora. O que é daqui só conta como publicado depois que o GitHub aceitar.
        const salva = (e, noAr) => { gravar('produtos.json', e.P); if (e.V.length || fs.existsSync(path.join(DADOS, 'vendidas.json'))) gravar('vendidas.json', e.V); gravar('loja.json', e.loja); gravar('cores.json', e.cores); gravar('medidas.json', e.medidas); gravar('pedais.json', e.pedais); if (r.la) gravar('no-ar.json', noAr); };
        salva(r.meu, { produtos: r.la, destaques: r.destLa }); if (ida.la) acerta(E, ida.la);
        estado.passo = 'Refazendo as páginas'; const x = path.join(g.tmp, 'x'), poe = (f, c) => { const p = path.join(x, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); }, J = v => JSON.stringify(v, null, 1), noAr = { produtos: ida.la, destaques: ida.destaques };
        for (const f of CASA) poe('gerador/' + f, fs.readFileSync(path.join(AQUI, f))); for (const f of DADOS_VAO) if (fs.existsSync(path.join(DADOS, f))) poe('gerador/dados/' + f, fs.readFileSync(path.join(DADOS, f)));
        for (const [f, v] of [['produtos', E.P], ['vendidas', E.V], ['loja', E.loja], ['cores', E.cores], ['medidas', E.medidas], ['pedais', E.pedais], ...(r.la ? [['no-ar', noAr]] : [])]) poe(`gerador/dados/${f}.json`, J(v));
        await construir({ DADOS: path.join(x, 'gerador', 'dados') });
        estado.passo = 'Preparando o envio'; poe('gerador/versao.json', JSON.stringify({ id, quando: new Date().toISOString() })); poe('.nojekyll', '');
        if (r.la) {
          poe('data/produtos.json', J(ida.la) + '\n'); poe('data/destaques.json', J(ida.destaques) + '\n'); for (const f of ida.fotos) poe(f.para, fs.readFileSync(longo(path.join(SITE, f.de))));
          poe('scripts/build-site.mjs', "// O site novo é gerado por gerador/. O gerador antigo está no ramo site-antigo.\nimport '../gerador/no-github.mjs';\n"); poe('scripts/webp.mjs', '// As fotos novas são convertidas por gerador/no-github.mjs.\n');
        }
        const linhas = [], blobs = [], vao = new Set();
        for (const w of [SITE, x]) for (const f of tudo(w)) { const n = f.replaceAll('\\', '/'), b = fs.readFileSync(longo(path.join(w, f))); vao.add(n); if (g.lista.get(n) !== hash(b)) linhas.push(`M 100644 :${blobs.push(b)} ${n}`); }
        for (const f of g.lista.keys()) if (/^produto\/[^/]+\.html$/.test(f) && !vao.has(f)) linhas.push('D ' + f);
        const c = await commita(g, r.primeira ? 'Painel: entra o site novo' : `Painel: ${ida.vai.length ? ida.vai.slice(0, 3).join('; ').slice(0, 120) : 'atualiza o site'}`, linhas, blobs);
        estado.passo = 'Enviando para o GitHub. Na primeira vez abre uma janela para entrar na conta';
        const destinos = [`${c}:refs/heads/${g.ramo}`]; if (g.ponta && r.primeira && !g.ramos.includes(ANTIGO)) destinos.unshift(`${g.ponta}:refs/heads/${ANTIGO}`); // cópia do site antigo
        try { await git(g.amb, ['push', '-q', '--no-thin', '--atomic', 'origin', ...destinos]); } catch (e) { if (/fetch first|non-fast-forward|stale info|cannot lock ref|\[rejected\]/i.test(e.git || '') && vez < 4) continue; throw e; }
        salva(E, noAr); gravar('publicacao.json', { id, quando: new Date().toISOString(), commit: c, endereco: endereco(r.dominio) }); return { id, veio: r.veio, vai: ida.vai, endereco: endereco(r.dominio) };
      } finally { g.fecha(); }
    }
  }
  // volta as páginas do site antigo, mas fica com o estoque, as fotos e as etiquetas de hoje
  async function voltaAntigo() {
    estado.passo = 'Buscando o site antigo'; const g = await abre();
    try {
      if (!g.ponta || !g.ramos.includes(ANTIGO)) throw new Aviso('Não há cópia do site antigo nesse repositório.'); await git(g.amb, ['fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', ANTIGO]);
      const velho = await git(g.amb, ['rev-parse', 'FETCH_HEAD^{tree}']), linhas = ['deleteall', `M 040000 ${velho} ""`];
      for (const d of ['data', 'img', 'p']) { const h = (await git(g.amb, ['ls-tree', 'HEAD', d])).split(/\s/)[2]; if (h) linhas.push(`M 040000 ${h} ${d}`); }
      const c = await commita(g, 'Painel: volta o site antigo', linhas); estado.passo = 'Enviando para o GitHub'; await git(g.amb, ['push', '-q', '--no-thin', 'origin', `${c}:refs/heads/${g.ramo}`]);
      if (fs.existsSync(path.join(DADOS, 'publicacao.json'))) fs.unlinkSync(path.join(DADOS, 'publicacao.json')); return { voltou: true };
    } finally { g.fecha(); }
  }
  async function esperaNoAr({ id, endereco: u }) { // o GitHub leva um ou dois minutos para trocar as páginas
    if (!/^https:/.test(u || '')) return false; estado.passo = 'Enviado. Esperando o GitHub trocar as páginas';
    for (let i = 0; i < +(process.env.VEZES_NO_AR ?? 60); i++) { try { const j = await (await fetch(`${u}/gerador/versao.json?${Date.now()}`, { signal: AbortSignal.timeout(8000) })).json(); if (j.id === id) return true; } catch { /* ainda não */ } await new Promise(r => setTimeout(r, 5000)); } return false;
  }
  const roda = f => { if (estado.fazendo) throw new Aviso('Já existe uma publicação em andamento.'); Object.assign(estado, { fazendo: true, erro: '', fim: null, passo: 'Começando' }); return f().then(r => { estado.fim = r; }).catch(e => { if (!(e instanceof Aviso)) console.error(e); estado.erro = e.message; }).finally(() => { estado.fazendo = false; }); };
  return { conf, estado, conferir, publicar: espera => roda(async () => { const r = await espera(envia); return { ...r, noAr: await esperaNoAr(r) }; }), voltar: espera => roda(() => espera(voltaAntigo)), ANTIGO };
}
