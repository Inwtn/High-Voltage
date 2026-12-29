---
name: High Voltage Custom Shop
description: A parede de uma loja de guitarras, iluminada como palco, com controles de amplificador.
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
  claro-papel: "#ece6d8"
  claro-tinta: "#0d0d0b"
  claro-titulo: "#1a1713"
  claro-sombra-titulo: "#b98a7c"
  claro-cinza: "#5b554c"
  claro-linha: "#b9b1a1"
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
  chapa: "3px"
spacing:
  lado: "clamp(16px, 3vw, 44px)"
  topo: "64px"
components:
  btn:
    backgroundColor: "{colors.latao}"
    textColor: "{colors.tinta-latao}"
    rounded: "{rounded.chapa}"
    padding: "10px 36px"
    height: "52px"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
    height: "48px"
  contador-separadas:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    height: "28px"
---

# Design system da High Voltage

Este documento descreve o que existe hoje em `site/estilo.css`. O CSS é a fonte dos valores: se mudar um lá, atualize aqui. O reset comum ao painel fica em `site/global.css`. O painel (`painel/`) é ferramenta interna, tem visual próprio e fica fora deste documento.

## Overview

**Conceito: a parede da loja.** Quem entra na High Voltage vê guitarras penduradas na parede. O site repete isso: fundo quase preto, cada instrumento inteiro na sua vaga, com um foco de palco atrás. Os objetos em volta vêm do mesmo mundo:

- **Cartaz de show:** os títulos em Rye, com linhas da mesma largura, como tipo de madeira.
- **Etiqueta de case de turnê:** creme sobre preto, tirado do logo.
- **Painel de amplificador:** botão giratório, chavinha de metal com luz e placa de latão parafusada.

O instrumento é o assunto. A interface fica escura e quieta para a madeira, o verniz e o metal aparecerem.

Quatro perguntas para testar uma ideia nova:

1. A guitarra continua sendo a coisa mais clara e colorida da tela?
2. O elemento existiria numa loja, num palco ou num amplificador?
3. O controle físico faz o que aparenta, ou é só enfeite?
4. Funciona no celular, com o dedo?

## Colors

Use sempre a variável, não o hexadecimal.

| Variável | Valor | Papel |
|---|---|---|
| `--papel` | `#0d0d0b` | Fundo de tudo |
| `--chumbo` | `#1a1917` | Superfície um degrau acima: separadas, trilho de fotos |
| `--linha` | `#3b3833` | Divisória de tabela |
| `--cinza` | `#aaa397` | Texto de apoio |
| `--tinta` | `#ece6d8` | Texto, borda de campo, foco do teclado |
| `--titulo` | `#ddd3bf` | Letra dos títulos |
| `--somb` | `#6b2119` | Sombra vinho dos títulos |
| `--verm` | `#d3221a` | Avisos, aba ativa, contador com itens |
| `--luz` | degradê radial | Foco de palco atrás da peça |

- **Latão é ação.** O degradê `#dcc083`, `#c6a361`, `#ae8a48` aparece só no `.btn`.
- **Vermelho é sinal.** Use em pouca área. Sobre o fundo preto o contraste é 3,72:1, abaixo do mínimo para texto comum: serve para barra, borda e fundo com letra branca (5,23:1), não para texto pequeno.
- **`.cartaz-claro` inverte a seção:** papel creme, letra preta, placa preta no botão. Marca uma pausa entre seções escuras, como o pedalboard e a oferta de compra.

Contraste medido sobre o fundo: `--tinta` 15,63:1, `--titulo` 13,10:1, `--cinza` 7,78:1. No claro, `--cinza` dá 5,92:1. Texto do botão sobre o latão: de 5,69:1, no tom mais escuro, a 7,68:1, no tom médio.

## Typography

- **Rye** só em títulos e no nome da loja no rodapé. Sempre peso 400, em maiúsculas, com a sombra dupla de `--papel` e `--somb`.
- **Rokkitt** em todo o resto: nomes de peça, menu, botões, preços e texto. Corpo 17px, peso 450, entrelinha 1,5.
- Preço usa peso 800. Nome de peça usa 750.
- As fontes ficam em `site/fontes/`. A política de segurança da página só aceita arquivos do próprio site, então Google Fonts por link não carrega.

**Título de cartaz (`.cartaz`).** `cartaz()` em `src/visao/cartaz.mjs` quebra o texto e calcula o tamanho de cada linha com as larguras de `dados/letras.json`. Para mudar o tamanho, mude `--larg`. Não ajuste linha por linha.

## Layout

- Margem lateral: `--lado`, de 16px a 44px. Topo fixo: `--topo`, 64px.
- **Parede:** cerca de nove guitarras por fila no computador. A vaga tem a largura da guitarra (`--a`) e a altura é `--alt`. Abaixo de 1000px são quatro colunas; no celular, três.
- **Acervo:** grade automática, peças com no mínimo 310px, proporção 4:5, sem moldura de cartão.
- **Produto:** texto à esquerda, peça à direita, vizinhas da parede nas bordas. No celular a peça sobe e o preço fica numa barra fixa embaixo.
- Texto corrido vai até 62 caracteres por linha.
- Quebras principais: 1279px (menu recolhe), 999px (parede), 900px (uma coluna), 640px (celular).

## Elevation & Depth

A profundidade vem da luz, não de cartões com sombra. `--luz` acende atrás de cada peça e some antes da borda, para não terminar em corte reto. Ao apontar uma guitarra, ela sobe 8px, a luz dela aumenta e o resto da parede escurece.

Sombra de verdade fica nos objetos: placa de latão, botão giratório e pedal na prancha.

## Shapes

- Cantos retos em campos, etiquetas e superfícies.
- 3px só na placa de latão. Círculo só em objeto redondo: parafuso, luz, botão giratório.
- `.moldura` é a borda dupla do logo. Use em um bloco especial, não em cartões repetidos.

## Components

| Componente | Onde | Regra |
|---|---|---|
| Placa de latão | `.btn` | Ação principal. Clareia ao passar o mouse, desce 1px ao apertar |
| Chavinha | `.sep`, `CHAVINHA` | Separar uma peça. Para cima e com luz acesa: separada. Usa `aria-pressed` |
| Botão giratório | `.ordem`, `seletor()` | Escolha entre 3 ou 4 opções. Cada opção é um radio de verdade |
| Vaga | `.vaga` | Guitarra na parede: foto sem fundo e preço |
| Peça | `.peca` | Item do acervo. Guitarra em pé; o resto centralizado |
| Palco | `.palco` | Topo da página de produto |
| Giro | `modulos/giro/` | Guitarra em 3D. Sem WebGL ou sem arquivos, fica a foto |
| Aba | `.abas` | Categoria. Traço vermelho de 4px na ativa |
| Campo | `.campo` | Rótulo em cima, borda de 2px, 48px de altura |
| Link de ação | `.lk` | Ação secundária, sublinhada, 44px de altura |

**Movimento.** Curva padrão `--mola`, `cubic-bezier(.2,.8,.2,1)`. Resposta ao toque entre .1s e .35s; giro do botão em .42s. Entre páginas, a peça clicada vira a peça da página seguinte (`transicao.js`). Todo movimento novo precisa respeitar `prefers-reduced-motion`.

**Acessibilidade.** Foco visível de 3px, alvo de toque de 44px (exceção atual: o × do pedal, com 32px), link para pular ao conteúdo e controles que funcionam pelo teclado. O desenho do controle fica por cima de um `input` ou `button` real.

**Texto.** Português direto, de balcão: "Falar sobre ela", "Separar para tocar", "Preço no WhatsApp". Diga o estado real da peça, inclusive troca e desgaste.

## Do's and Don'ts

**Faça**

- Mostre o instrumento inteiro, sem cortar mão nem corpo.
- Reaproveite `.btn`, `.sep`, `seletor()` e `cartaz()` antes de criar outro controle.
- Confira a seção também dentro de `.cartaz-claro`, se ela puder aparecer lá.
- Teste em 375px de largura.

**Não faça**

- Rye em texto corrido, botão, menu ou preço.
- Cartão arredondado com sombra, vidro fosco, degradê roxo ou azul.
- Mais de uma placa de latão disputando atenção no mesmo bloco.
- Biblioteca de componentes React: o site é HTML gerado, sem framework.
- Botão de amplificador só de enfeite, sem função.
