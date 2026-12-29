import { cartaz } from '../cartaz.mjs';
import { ICONE_WHATSAPP } from '../desenhos.mjs';

export const paginaDaVisita = ({ letras }) => ({
  arquivo: 'visita.html',
  classe: 'visita',
  modulos: ['visita'],
  titulo: 'Separar para tocar | High Voltage Custom Shop',
  descricao: 'Separe as guitarras, pedais e amplificadores que quer tocar e marque sua visita à loja em Pinheiros pelo WhatsApp.',
  corpo: `<div class="visita__grade"><section>${cartaz(letras, 'h1', 'Separe, marque o dia e venha tocar', { altura: .6 })}<ul class="separadas" id="separadas"></ul>
<div class="separadas__vazia" id="vazia"><p>Você ainda não separou nada. Em cada peça há o botão “Separar para tocar”.</p><a class="btn" href="catalogo.html?cat=guitarras">Ver as guitarras</a></div></section>
<form id="visita" class="cartaz-claro moldura"><h2>Quando você vem?</h2><fieldset class="dias"><legend>Dia</legend><div id="dias"></div></fieldset>
<label class="campo"><span>Horário</span><select name="hora" id="hora"></select></label>
<label class="campo"><span>Seu nome</span><input name="nome" id="nome" autocomplete="given-name" required></label>
<label class="campo"><span>Quer contar mais alguma coisa?</span><textarea name="obs" id="obs" rows="3" placeholder="Ex.: levo meu pedalboard, quero testar no Orange"></textarea></label>
<button class="btn" type="submit">${ICONE_WHATSAPP}Enviar pelo WhatsApp</button><p class="miudo">O WhatsApp abre com a mensagem pronta. A visita só vale depois que a loja responder. Nada fica salvo no site.</p></form></div>`,
});
