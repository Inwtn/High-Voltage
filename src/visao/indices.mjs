import { esc, lista } from './html.mjs';

const PAGINAS_FIXAS = ['', 'catalogo.html', 'pedalboard.html', 'visita.html', 'vender.html'];

/** Página que o QR Code da etiqueta abre. Peça que saiu leva ao acervo. */
export function paginaDaEtiqueta(peca) {
  const destino = `../../${peca ? peca.url : 'catalogo.html'}`;
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${destino}"><title>${esc(peca ? peca.nome : 'Acervo')} | High Voltage Custom Shop</title></head>
<body style="background:#0d0d0b;color:#ece6d8;font-family:sans-serif;padding:32px"><a href="${destino}" style="color:inherit">Abrir ${esc(peca ? peca.nome : 'o acervo')}</a></body></html>
`;
}

export const mapaDoSite = ({ loja, pecas }) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lista([...PAGINAS_FIXAS, ...pecas.map(peca => peca.url)], url => `<url><loc>${loja.dominio}/${url}</loc></url>`, '\n')}
</urlset>
`;

export const robots = ({ loja }) => `User-agent: *
Disallow: /admin/

Sitemap: ${loja.dominio}/sitemap.xml
`;
