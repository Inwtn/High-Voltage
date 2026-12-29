import { $ } from './dom.js';
import { abrirWhatsapp } from './base.js';

$('#venda').addEventListener('submit', evento => {
  evento.preventDefault();
  const respostas = [...new FormData(evento.target)]
    .map(([campo, valor]) => [campo, valor.trim()])
    .filter(([, valor]) => valor)
    .map(([campo, valor]) => `${campo}: ${valor}`);
  abrirWhatsapp([
    'Olá, High Voltage! Quero vender ou consignar um instrumento.',
    ...respostas,
    'Vou mandar as fotos aqui na conversa.',
  ]);
});
