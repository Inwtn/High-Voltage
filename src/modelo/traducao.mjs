import { definirEntrega, diasDeEntrega, FICHA_INCOMPLETA } from './peca.mjs';

// O painel da loja (/admin/) guarda as peças em outro formato. Aqui os dois viram campos comparáveis.

export const NOME_DO_CAMPO = {
  marca: 'marca',
  modelo: 'modelo',
  sub: 'acabamento',
  nome: 'nome',
  preco: 'preço',
  ano: 'ano',
  origem: 'origem',
  historia: 'texto',
  entrega: 'entrega',
  ficha: 'ficha',
  notas: 'nota',
};

const limpar = texto => String(texto ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();

const linhaDaFicha = (k, v, fabrica) => ({ k, v, ...(fabrica ? { fabrica: true } : {}) });

const limparFicha = ficha => ficha
  .map(({ grupo, linhas }) => ({
    grupo: limpar(grupo),
    linhas: linhas
      .map(linha => linhaDaFicha(limpar(linha.k), limpar(linha.v), linha.fabrica))
      .filter(linha => linha.k && linha.v),
  }))
  .filter(grupo => grupo.linhas.length);

export const camposDaqui = peca => ({
  marca: limpar(peca.marca),
  modelo: limpar(peca.modelo),
  sub: limpar(peca.sub),
  nome: limpar(peca.nome),
  preco: peca.preco || null,
  ano: String(peca.ano || ''),
  origem: limpar(peca.origem),
  historia: (peca.historia || []).map(limpar).filter(Boolean),
  entrega: diasDeEntrega(peca),
  ficha: limparFicha(peca.ficha || []),
  notas: (peca.notas || []).map(limpar),
});

const rotuloDoAcabamento = registro => registro.acabamentoRotulo || 'Acabamento';

function fichaDeLa(registro) {
  const dosItens = itens => (itens || []).map(item => linhaDaFicha(item.k, item.v, item.fab));
  const geral = [
    linhaDaFicha('Marca', registro.marca),
    linhaDaFicha('Modelo', registro.modeloFicha ?? registro.modelo),
  ];
  if (!registro.geralCompleto) {
    geral.push(
      linhaDaFicha('Ano', registro.ano),
      linhaDaFicha('Origem', registro.origem),
      linhaDaFicha(rotuloDoAcabamento(registro), registro.acabamento),
    );
  }
  return limparFicha([
    { grupo: 'Geral', linhas: [...geral, ...dosItens(registro.geral)] },
    ...(registro.specs || []).map(({ grupo, itens }) => ({ grupo, linhas: dosItens(itens) })),
  ]);
}

function notasDeLa(registro, ficha) {
  if (typeof registro.nota === 'string') return registro.nota ? [limpar(registro.nota)] : [];
  return ficha.length > 1 ? [] : [FICHA_INCOMPLETA];
}

export function camposDeLa(registro) {
  const ficha = fichaDeLa(registro);
  return {
    marca: limpar(registro.marca),
    modelo: limpar(registro.modelo),
    sub: limpar(registro.sub),
    nome: limpar(registro.nomeCompleto),
    preco: Number(registro.preco) > 0 ? Number(registro.preco) : null,
    ano: String(registro.ano || ''),
    origem: limpar(registro.origem),
    historia: String(registro.historia || '').split(/\n\s*\n/).map(limpar).filter(Boolean),
    entrega: Number(registro.prazoDias) || 0,
    ficha,
    notas: notasDeLa(registro, ficha),
  };
}

export function gravarAqui(peca, campo, valor) {
  if (campo === 'entrega') definirEntrega(peca, valor);
  else if (campo === 'ano') peca.ano = valor ? Number(valor) : '';
  else peca[campo] = valor;
}

function gravarFichaLa(registro, ficha) {
  const paraItem = ({ k, v, fabrica }) => ({ k, v, ...(fabrica ? { fab: true } : {}) });
  const rotulo = rotuloDoAcabamento(registro);
  const geral = ficha.find(grupo => grupo.grupo === 'Geral');
  const linhas = (geral?.linhas || []).filter(linha => linha.k !== 'Marca');
  const modelo = linhas.find(linha => linha.k === 'Modelo');
  let restantes = linhas.filter(linha => linha !== modelo);

  if (modelo && modelo.v !== registro.modelo) registro.modeloFicha = modelo.v;
  else delete registro.modeloFicha;

  if (!registro.geralCompleto) {
    registro.acabamento = restantes.find(linha => linha.k === rotulo)?.v || '';
    restantes = restantes.filter(linha => !['Ano', 'Origem', rotulo].includes(linha.k));
  }
  registro.geral = restantes.map(paraItem);
  registro.specs = ficha
    .filter(grupo => grupo !== geral)
    .map(({ grupo, linhas: itens }) => ({ grupo, itens: itens.map(paraItem) }));
}

function gravarNotasLa(registro, notas) {
  if (notas.length && notas[0] !== FICHA_INCOMPLETA) registro.nota = notas.join(' ');
  else delete registro.nota;
}

const GRAVAR_LA = {
  nome: (registro, valor) => { registro.nomeCompleto = valor; },
  preco: (registro, valor) => { registro.preco = valor || 0; },
  historia: (registro, valor) => { registro.historia = valor.join('\n\n'); },
  entrega: (registro, valor) => { registro.prazoDias = valor; },
  notas: gravarNotasLa,
  ficha: gravarFichaLa,
};

export function gravarLa(registro, campo, valor) {
  if (GRAVAR_LA[campo]) GRAVAR_LA[campo](registro, valor);
  else registro[campo] = valor;
}

const semExtensao = arquivo => String(arquivo).split('/').pop().replace(/\.\w+$/, '');

export const idDaFotoDeLa = foto => semExtensao(foto.p);

export function idDaFotoDaqui(foto) {
  if (foto.la) return foto.la;
  return foto.original ? semExtensao(foto.original) : `nova:${foto.site}`;
}
