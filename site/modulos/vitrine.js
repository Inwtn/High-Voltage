import { $, $$ } from './dom.js';
import { calmo } from './base.js';

const vitrine = $('.vitrine');

const pousar = (pedal, i) => {
  pedal.style.opacity = '';
  pedal.animate([
    { opacity: 0, transform: 'translateY(-70px) rotate(-3deg)' },
    { opacity: 1, offset: .5 },
    { transform: 'translateY(4px)', offset: .8 },
    { opacity: 1, transform: 'none' },
  ], { duration: 460, delay: i * 75, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'backwards' });
};

if (!calmo && vitrine.getBoundingClientRect().top > innerHeight) {
  const pedais = $$('img', vitrine);
  pedais.forEach(pedal => { pedal.style.opacity = 0; });
  new IntersectionObserver(([entrada], observador) => {
    if (!entrada.isIntersecting) return;
    observador.disconnect();
    pedais.forEach(pousar);
  }, { threshold: .25 }).observe(vitrine);
}
