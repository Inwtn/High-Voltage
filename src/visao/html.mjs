const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = texto => String(texto ?? '').replace(/[&<>"']/g, letra => ENTIDADES[letra]);

export const escComQuebra = texto => esc(texto).replace(/\//g, '/<wbr>');

export const jsonNoHtml = valor => JSON.stringify(valor).replace(/</g, '\\u003c');

export const lista = (itens, visao, separador = '') => itens.map(visao).join(separador);

export const medidas = ([largura, altura]) => `width="${largura}" height="${altura}"`;

export const linkExterno = (url, texto, classe) =>
  `<a${classe ? ` class="${classe}"` : ''} href="${url}" target="_blank" rel="noopener">${texto}</a>`;
