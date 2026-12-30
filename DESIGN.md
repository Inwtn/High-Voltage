---
name: High Voltage Custom Shop
description: O estúdio de uma loja de guitarras, iluminado como palco, com controles de amplificador.
colors:
  papel: "#0d0d0b"
  chumbo: "#1a1917"
  linha: "#3b3833"
  cinza: "#aaa397"
  tinta: "#ece6d8"
  titulo: "#ddd3bf"
  sombra-titulo: "#6b2119"
  vermelho: "#d3221a"
  latao-claro: "#dcc083"
  latao: "#c6a361"
  latao-escuro: "#ae8a48"
  tinta-latao: "#1a1408"
  claro-papel: "#faf9f6"
  claro-chumbo: "#f0ede6"
  claro-linha: "#d3cdc0"
  claro-cinza: "#5f584d"
  claro-tinta: "#0d0d0b"
  claro-titulo: "#1a1713"
  claro-sombra-titulo: "#b98a7c"
  claro-vermelho: "#c41d16"
  creme-papel: "#ece6d8"
  creme-cinza: "#5b554c"
  creme-linha: "#b9b1a1"
typography:
  display:
    fontFamily: "Rye, Rokkitt, Rockwell, Georgia, serif"
    fontWeight: 400
    lineHeight: 0.92
  headline:
    fontFamily: "Rye, Rokkitt, Rockwell, Georgia, serif"
    fontSize: "clamp(23px, 2.4vw, 34px)"
    fontWeight: 400
    lineHeight: 1.15
  price:
    fontFamily: "Rokkitt, Rockwell, Georgia, serif"
    fontSize: "clamp(32px, 3.1vw, 46px)"
    fontWeight: 800
    lineHeight: 1
  body:
    fontFamily: "Rokkitt, Rockwell, Georgia, serif"
    fontSize: "17px"
    fontWeight: 450
    lineHeight: 1.5
  label:
    fontFamily: "Rokkitt, Rockwell, Georgia, serif"
    fontSize: "15px"
    fontWeight: 500
rounded:
  none: "0"
  chapa: "4px"
  liso: "6px"
spacing:
  lado: "clamp(16px, 3vw, 44px)"
  topo: "76px"
components:
  btn:
    backgroundColor: "{colors.latao}"
    textColor: "{colors.tinta-latao}"
    rounded: "{rounded.chapa}"
    padding: "12px 42px"
    height: "56px"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
    height: "48px"
  contador-separadas:
    backgroundColor: "#0a0908"
    textColor: "#ffb066"
    height: "28px"
---

# Design system da High Voltage

Este documento descreve o que existe hoje em `site/estilo.css` e, na página inicial, em `site/inicio.css`. O CSS é a fonte dos valores: se mudar um lá, atualize aqui. O reset comum ao painel fica em `site/global.css`. O painel (`painel/`) é ferramenta interna, tem visual próprio e fica fora deste documento.

## Overview

**Conceito: o estúdio da loja.** Quem entra na High Voltage vê guitarras penduradas na parede. A página inicial abre num estúdio com instrumentos do catálogo, madeira e luz quente. O resto do site segue com fundo quase preto e cada instrumento inteiro, com um foco de palco atrás. Os objetos em volta vêm do mesmo mundo:

- **Cartaz de show:** os títulos em Rye, com linhas da mesma largura, como tipo de madeira.
- **Etiqueta de case de turnê:** creme sobre preto, tirado do logo.
- **Painel de amplificador:** botão giratório, chavinha de metal com luz e placa de latão parafusada.

O instrumento é o assunto. A interface fica quieta para a madeira, o verniz e o metal aparecerem.

**Dois temas, como as duas caras de um amplificador.** O escuro é o de painel preto com chapa de latão. O claro é o de painel prateado com chapa preta, com a luz da loja acesa. O site abre no tema do sistema da pessoa, e a palheta do topo troca.

Quatro perguntas para testar uma ideia nova:

1. A guitarra continua sendo a coisa mais viva da tela, nos dois temas?
2. O elemento existiria numa loja, num palco ou num amplificador?
3. O controle físico faz o que aparenta, ou é só enfeite?
4. Funciona no celular, com o dedo?

## Colors

Use sempre a variável, não o hexadecimal: é ela que muda de um tema para o outro. Os dois temas são os dois primeiros blocos de `estilo.css`, com as mesmas variáveis. Cor nova entra nos dois.

| Variável | Escuro | Claro | Papel |
|---|---|---|---|
| `--papel` | `#0d0d0b` | `#faf9f6` | Fundo de tudo |
| `--chumbo` | `#1a1917` | `#f0ede6` | Superfície um degrau acima: separadas, trilho de fotos |
| `--linha` | `#3b3833` | `#d3cdc0` | Divisória de tabela |
| `--cinza` | `#aaa397` | `#5f584d` | Texto de apoio |
| `--tinta` | `#ece6d8` | `#0d0d0b` | Texto, borda de campo, foco do teclado |
| `--titulo` | `#ddd3bf` | `#1a1713` | Letra dos títulos |
| `--somb` | `#6b2119` | `#b98a7c` | Sombra vinho dos títulos |
| `--verm` | `#d3221a` | `#c41d16` | Avisos, aba ativa, contador com itens |
| `--foco` | `217 205 189` | `128 110 82` | Cor da `--luz`: foco de palco no escuro, sombra quente no claro, que separa a guitarra branca do fundo |
| `--painel`, `--gaveta`, `--tecla` | preto | prateado | Topo, painel do catálogo e botão Menu |
| `--chapa` e as que vêm com ela | latão | preta | Placa dos botões |

- **A chapa é ação.** No escuro é de latão (`#dcc083`, `#c6a361`, `#ae8a48`); no claro e no bloco creme, preta com fio de latão. Aparece só no `.btn`. Na página inicial os botões são lisos: `--tinta` cheia na ação principal, contorno na segunda. A chapa fica no menu.
- **O que é objeto não muda de cor com o tema:** prancha do pedalboard, botão giratório, chavinha, contador e foto ampliada.
- **O estúdio** é a mesma imagem nos dois temas. No claro, uma camada `soft-light` levanta as sombras, como a luz da loja acesa. Onde o texto fica por cima dele, a letra é clara nos dois temas.
- **Vermelho é sinal.** Use em pouca área. Sobre o fundo preto o contraste é 3,72:1, abaixo do mínimo para texto comum: serve para barra, borda e fundo com letra branca (5,23:1), não para texto pequeno.
- **`.cartaz-claro` é o bloco creme:** papel creme, letra preta, chapa preta. No escuro marca uma pausa clara; no claro é um papel mais quente que a página. Hoje está no formulário da visita.

Contraste medido sobre o fundo: `--tinta` 15,63:1, `--titulo` 13,10:1, `--cinza` 7,78:1. No claro, `--tinta` dá 18,5:1 e `--cinza`, 6,7:1. No bloco creme, `--cinza` dá 5,92:1. Texto do botão sobre o latão: de 5,69:1, no tom mais escuro, a 7,68:1, no tom médio.

## Typography

- **Rye** só em títulos e no nome da loja no rodapé. Sempre peso 400, em maiúsculas, com a sombra dupla de `--papel` e `--somb`.
- **Rokkitt** em todo o resto: nomes de peça, menu, botões, preços e texto. Corpo 17px, peso 450, entrelinha 1,5.
- Preço usa peso 800. Nome de peça usa 750.
- As fontes ficam em `site/fontes/`. A política de segurança da página só aceita arquivos do próprio site, então Google Fonts por link não carrega.

**Título de cartaz (`.cartaz`).** `cartaz()` em `src/visao/cartaz.mjs` quebra o texto e calcula o tamanho de cada linha com as larguras de `dados/letras.json`. Para mudar o tamanho, mude `--larg`. Não ajuste linha por linha.

## Layout

- Margem lateral: `--lado`, de 16px a 44px. Topo fixo: `--topo`, 76px; 66px no celular.
- **Estúdio:** a cena começa logo abaixo do topo, para o letreiro nunca ser cortado, e o piso escurece até a cor da página, sem linha de corte. No celular há uma imagem própria, em pé.
- **Página inicial, abaixo do estúdio:** só fotos reais da loja, no máximo no tamanho em que continuam nítidas.
- **Acervo:** até quatro peças por linha, sem moldura de cartão. Nome, detalhe e preço formam um bloco só, à esquerda da guitarra ou em cima dos outros produtos, para o preço nunca encostar na peça vizinha. Em coluna estreita, a guitarra desce para baixo do texto. O filtro é mais discreto que as peças.
- **Produto:** texto à esquerda, peça à direita, vizinhas da parede nas bordas. No celular a peça sobe e o preço fica numa barra fixa embaixo.
- Texto corrido vai até 62 caracteres por linha.
- Quebras principais: 1119px (menu recolhe), 900px (uma coluna), 699px (cena do estúdio em pé), 640px (celular).

## Elevation & Depth

A profundidade vem da luz, não de cartões com sombra. `--luz` acende atrás de cada peça e some antes da borda, para não terminar em corte reto. Ao apontar um instrumento no estúdio, a luz dele aumenta e o resto da cena escurece.

Sombra de verdade fica nos objetos: placa de latão, botão giratório e pedal na prancha.

## Shapes

- Cantos retos em campos, etiquetas e superfícies.
- 4px na placa de latão e nas fotos da página inicial, 6px no botão liso. Círculo só em objeto redondo: parafuso, luz, botão giratório.
- `.moldura` é a borda dupla do logo. Use em um bloco especial, não em cartões repetidos.

## Components

| Componente | Onde | Regra |
|---|---|---|
| Placa de latão | `.btn` | Ação principal. Um brilho passa por ela com o mouse; afunda 4px ao apertar |
| Botão liso | `.btn` em `inicio.css` | Só na página inicial. `.btn--linha` é a ação secundária |
| Palheta | `.palheta`, `PALHETA`, `tema.js` | Troca o tema e vira de lado. É um `button` com `role="switch"`. O claro sai dela e toma a página; na volta, se recolhe |
| Cabeçalho | `.topo`, `topo()` | Luz piloto acende no item apontado ou atual. Catálogo abre um painel com as categorias |
| Estúdio | `estudio.mjs`, `modulos/estudio.js` | Cena do topo. Cada instrumento é um link com nome e preço |
| Chavinha | `.sep`, `CHAVINHA` | Separar uma peça. Para cima e com luz acesa: separada. Usa `aria-pressed` |
| Botão giratório | `.ordem`, `seletor()` | Escolha entre 3 ou 4 opções. Cada opção é um radio de verdade |
| Peça | `.peca` | Item do acervo. Guitarra em pé; o resto centralizado |
| Palco | `.palco` | Topo da página de produto. Termina antes do fim da tela, para a descrição aparecer embaixo |
| Vizinhas | `.lado` | Peça anterior e próxima da mesma categoria, uma de cada lado do palco |
| Sobre a peça | `.sobre` | Descrição, ficha e fotos reais juntas. A grade mostra 1, 3, 4 ou 6 fotos; o resto abre na foto ampliada. Foto de referência do modelo entra inteira e a página diz que é de referência; a foto da própria peça fica ao lado |
| Giro | `modulos/giro/` | Guitarra em 3D. Sem WebGL ou sem arquivos, fica a foto |
| Aba | `.abas` | Categoria. Traço vermelho de 4px na ativa |
| Campo | `.campo` | Rótulo em cima, borda de 2px, 48px de altura |
| Link de ação | `.lk` | Ação secundária, sublinhada, 44px de altura |

**Movimento.** Curva padrão `--mola`, `cubic-bezier(.2,.8,.2,1)`. Resposta ao toque entre .1s e .35s; giro do botão em .42s. Entre páginas, a peça clicada vira a peça da página seguinte (`transicao.js`). Entre vizinhas a parede anda: a peça atual vai para o lado, a escolhida chega balançando no gancho e a luz acende nela. Miniatura nunca aparece ampliada: a página só troca com a foto grande carregada (`fotoPronta`). Todo movimento novo precisa respeitar `prefers-reduced-motion`.

**Acessibilidade.** Foco visível de 3px, alvo de toque de 44px (exceção atual: o × do pedal, com 32px), link para pular ao conteúdo e controles que funcionam pelo teclado. O desenho do controle fica por cima de um `input` ou `button` real.

**Texto.** Português direto, de balcão: "Falar sobre ela", "Separar para tocar", "Preço no WhatsApp". Diga o estado real da peça, inclusive troca e desgaste.

## Do's and Don'ts

**Faça**

- Mostre o instrumento inteiro, sem cortar mão nem corpo.
- Reaproveite `.btn`, `.sep`, `seletor()` e `cartaz()` antes de criar outro controle.
- Confira a seção também dentro de `.cartaz-claro`, se ela puder aparecer lá.
- Teste em 375px de largura.
- Confira nos dois temas.

**Não faça**

- Rye em texto corrido, botão, menu ou preço.
- Cartão arredondado com sombra, vidro fosco, degradê roxo ou azul.
- Mais de uma placa de latão disputando atenção no mesmo bloco.
- Biblioteca de componentes React: o site é HTML gerado, sem framework.
- Botão de amplificador só de enfeite, sem função.
