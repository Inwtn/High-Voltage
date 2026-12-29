import { cartaz } from '../cartaz.mjs';
import { imagemDaPeca, seletor } from '../componentes.mjs';
import { ICONE_WHATSAPP } from '../desenhos.mjs';

const GUITARRA_DA_CAPA = 'HVG-0051';
const INTERESSES = ['Consignar', 'Vender', 'Entender as duas'];

export const paginaDeVenda = ({ letras, achar, daCategoria }) => ({
  arquivo: 'vender.html',
  atual: 'vender',
  classe: 'vender',
  modulos: ['vender'],
  titulo: 'Venda ou consigne sua guitarra | High Voltage Custom Shop',
  descricao: 'Venda ou deixe em consignação sua guitarra, amplificador ou pedal na High Voltage, em Pinheiros, São Paulo.',
  corpo: `<div class="vender__grade"><div class="vender__img">${imagemDaPeca(achar(GUITARRA_DA_CAPA) || daCategoria('guitarras')[0], { grande: true })}</div><section>${cartaz(letras, 'h1', 'Venda ou deixe em consignação')}<p>Conte o que você tem. A mensagem abre pronta no WhatsApp, e as fotos você manda por lá.</p>
<form id="venda"><div class="dupla"><label class="campo"><span>Marca</span><input name="Marca" id="v-marca" required></label><label class="campo"><span>Modelo</span><input name="Modelo" id="v-modelo" required></label></div>
<label class="campo"><span>Ano, se souber</span><input name="Ano" id="v-ano" inputmode="numeric"></label>
<label class="campo"><span>Estado</span><textarea name="Estado" id="v-estado" rows="3" placeholder="Marcas de uso, peças trocadas, case"></textarea></label>
${seletor('Interesse', 'O que você prefere?', INTERESSES.map(texto => [texto, texto]))}
<label class="campo"><span>Seu nome</span><input name="Nome" id="v-nome" autocomplete="given-name"></label>
<button class="btn" type="submit">${ICONE_WHATSAPP}Continuar no WhatsApp</button><p class="miudo">Nada é salvo no site.</p></form></section></div>`,
});
