import { criar } from '/modulos/dom.js';
import { temRecorte } from './estoque.js';
import { nomeDaFoto } from './modelo/peca.mjs';

const trocadas = new Map();

/** O endereço muda quando a foto sem fundo é trocada, para o navegador não mostrar a antiga. */
export const marcarTroca = peca => trocadas.set(peca.codigo, Date.now());

export const miniatura = peca => temRecorte(peca)
  ? criar('img', { src: `/recortes/${peca.codigo.toLowerCase()}-p.webp?${trocadas.get(peca.codigo) || ''}`, alt: '', loading: 'lazy' })
  : criar('img', { class: 'foto', src: `/fotos/${nomeDaFoto(peca, 0)}-p.webp`, alt: '', loading: 'lazy' });
