import { Aviso } from './aviso.mjs';
import { ehWebp } from './imagens.mjs';
import { definirEntrega, ehFotoDeReferencia, fixarNomesDasFotos, nomeCompleto, nomeDaFoto } from './peca.mjs';

// Confere e grava o que chega do painel. Só os campos listados aqui podem mudar.

export function limparTexto(valor, maximo = 200) {
  return String(valor ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, maximo);
}

export const paraEndereco = texto => texto
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 80);

export function lerImagem(base64, maximo) {
  const bytes = Buffer.from(String(base64 || ''), 'base64');
  if (bytes.length > maximo || !ehWebp(bytes)) {
    throw new Aviso('Não consegui ler essa imagem. Use o Chrome ou o Edge e uma foto JPG ou PNG.');
  }
  return bytes;
}

function lerAno(valor) {
  const ano = limparTexto(valor, 4);
  if (ano && !/^(19|20)\d\d$/.test(ano)) throw new Aviso('O ano precisa ter 4 números, como 1968.');
  return ano ? Number(ano) : '';
}

function lerPreco(valor) {
  if (valor === null || valor === '') return null;
  const preco = Number(valor);
  if (!(preco > 0 && preco < 1e7)) {
    throw new Aviso('O preço não parece certo. Deixe vazio para mostrar "Preço no WhatsApp".');
  }
  return preco;
}

const lerFicha = ficha => ficha
  .slice(0, 12)
  .map(({ grupo, linhas }) => ({
    grupo: limparTexto(grupo, 60) || 'Geral',
    linhas: (linhas || [])
      .slice(0, 60)
      .map(({ k, v, fabrica }) => ({ k: limparTexto(k, 60), v: limparTexto(v, 300), ...(fabrica ? { fabrica: true } : {}) }))
      .filter(linha => linha.k),
  }))
  .filter(grupo => grupo.linhas.length);

function ordenarFotos(peca, nomes) {
  const conhecidas = new Map(peca.fotos.map((foto, i) => [nomeDaFoto(peca, i), foto]));
  const fotos = nomes.filter(nome => conhecidas.has(nome)).map(nome => ({ ...conhecidas.get(nome), site: nome }));
  if (!fotos.length) throw new Aviso('Deixe pelo menos uma foto.');
  return fotos;
}

const semNotaDeReferencia = notas => (notas || []).filter(nota => !ehFotoDeReferencia(nota));

export function editarPeca(peca, campos) {
  for (const campo of ['marca', 'modelo', 'sub', 'nome', 'origem']) {
    if (campo in campos) peca[campo] = limparTexto(campos[campo]);
  }
  if (!peca.modelo) throw new Aviso('Falta o modelo.');
  if (!peca.nome) peca.nome = nomeCompleto(peca);

  if ('ano' in campos) peca.ano = lerAno(campos.ano);
  if ('preco' in campos) {
    peca.preco = lerPreco(campos.preco);
    delete peca.pix;
    delete peca.parcela;
  }
  if ('estado' in campos) peca.estado = limparTexto(campos.estado, 3000);
  if ('historia' in campos) {
    peca.historia = limparTexto(campos.historia, 12000).split(/\n\s*\n+/).map(t => t.trim()).filter(Boolean);
  }
  if (Number.isInteger(campos.entrega) && campos.entrega >= 0 && campos.entrega <= 30) definirEntrega(peca, campos.entrega);
  if (Array.isArray(campos.ficha)) peca.ficha = lerFicha(campos.ficha);
  if (Array.isArray(campos.fotos)) peca.fotos = ordenarFotos(peca, campos.fotos);

  peca.notas = peca.fotos.some(foto => foto.nova) ? semNotaDeReferencia(peca.notas) : peca.notas || [];
  return peca;
}

export function acrescentarFoto(peca, nome) {
  fixarNomesDasFotos(peca);
  peca.fotos.push({ site: nome, nova: true });
  peca.notas = semNotaDeReferencia(peca.notas);
}

function lerHorario([abre, fecha]) {
  const horario = [Number(abre), Number(fecha)];
  if (!(horario[0] >= 0 && horario[1] <= 24 && horario[0] < horario[1])) {
    throw new Aviso('Confira o horário: a hora de abrir vem antes da de fechar.');
  }
  return horario;
}

function lerWhatsapp(valor) {
  const digitos = String(valor || '').replace(/\D/g, '');
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos;
  if (!/^55\d{10,11}$/.test(numero)) throw new Aviso('O WhatsApp precisa ter DDD e número, como 11 99473-5899.');
  return numero;
}

function lerEntre(valor, minimo, maximo, aviso) {
  const numero = Number(valor);
  if (!(numero >= minimo && numero <= maximo)) throw new Aviso(aviso);
  return numero;
}

export function editarLoja(loja, dados) {
  const whatsapp = lerWhatsapp(dados.whatsapp);
  const pix = lerEntre(dados.pix, 0, 50, 'O desconto do Pix fica entre 0 e 50.');
  const parcelas = lerEntre(dados.parcelas, 1, 24, 'As parcelas ficam entre 1 e 24.');
  return Object.assign(loja, {
    whatsapp,
    telefone: `(${whatsapp.slice(2, 4)}) ${whatsapp.slice(4, -4)}-${whatsapp.slice(-4)}`,
    horario: { semana: lerHorario(dados.semana), sabado: lerHorario(dados.sabado) },
    descontoPix: pix / 100,
    parcelas: Math.round(parcelas),
    aviso: limparTexto(dados.aviso, 160),
    destaque: {
      codigo: limparTexto(dados.destaque?.codigo, 12),
      titulo: limparTexto(dados.destaque?.titulo, 120),
      texto: limparTexto(dados.destaque?.texto, 600),
    },
  });
}

/** A ordem do arquivo de cores é a ordem da parede: a peça entra depois da última da mesma cor. */
export function definirCor(cores, codigo, familia) {
  const { [codigo]: anterior, ...outras } = cores;
  const lista = Object.entries(outras);
  const ultima = lista.findLastIndex(([, cor]) => cor.familia === familia);
  lista.splice(ultima < 0 ? lista.length : ultima + 1, 0, [codigo, { ...anterior, familia }]);
  return Object.fromEntries(lista);
}
