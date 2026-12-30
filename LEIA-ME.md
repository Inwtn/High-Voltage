# Site da High Voltage

Precisa do Node (nodejs.org). Para publicar, precisa também do Git para Windows (git-scm.com/download/win), instalado com as opções padrão.

## No dia a dia: o painel

Dê dois cliques em **Abrir painel.bat**. O navegador abre o painel e a janela preta precisa ficar aberta enquanto você usa.

- **Mudar preço:** escreva na própria lista e aperte Enter. O valor do Pix é calculado sozinho.
- **Vendeu:** clique em Vendida. A peça sai da página inicial e do catálogo, e a página dela continua no ar como "Vendida".
- **Peça nova:** clique em Nova peça, ponha uma foto e o modelo. O resto pode vir depois. Foto de guitarra aparece inteira, sem corte: tire em pé, com a mão e o corpo dentro do quadro.
- **O que falta:** o filtro mostra as peças sem preço, sem ano, sem texto ou com foto provisória.
- **Loja:** aviso no topo, peça que aparece ao compartilhar a página inicial, horário, WhatsApp, desconto do Pix e parcelas.

Errou? Há um "Desfazer" depois de mudar preço ou marcar como vendida. As 30 últimas versões de cada arquivo ficam em `dados/copias/`.

O que você salva muda o site **neste computador**. Para ir ao ar, clique em Publicar.

## Publicar

O botão mostra antes tudo o que vem do painel do site e tudo o que vai deste computador. Nada é enviado até você clicar em "Pôr no ar".

- **Conta:** na primeira vez, o GitHub abre uma janela para entrar. Precisa ser a conta dona do repositório do site ou uma convidada por ela como colaboradora. A senha fica com o Windows, não com o painel.
- **O painel antigo (`/admin/`) continua valendo.** Peça cadastrada ou vendida por lá aparece no site novo sozinha, e vem para este computador na próxima vez que você publicar. Se a mesma informação mudou nos dois, fica a deste computador, e a tela avisa.
- **Orçamentos e etiquetas com QR Code** continuam funcionando. Etiqueta de peça que saiu leva ao catálogo.
- **Voltar ao site antigo:** na primeira publicação, uma cópia do site antigo fica guardada no ramo `site-antigo`. O botão "Voltar ao site antigo" põe as páginas dele no ar com o estoque de hoje.
- **Use um computador só.** Se outro publicou depois deste, o painel avisa e não envia.
- **Para testar** sem mexer no site da loja, crie um repositório vazio no GitHub e use "Trocar o endereço".

Não apague `dados/no-ar.json`: é por ele que o painel sabe o que mudou de cada lado.

## Para quem mexe no código

Abra `dados/produtos.json`, ache a peça pelo `codigo`, mude `preco` e rode `node construir.mjs`. Sem preço, use `null`: a página mostra "Preço no WhatsApp".

`node construir.mjs` refaz as páginas em `site/`. `node servir.mjs` mostra o site em http://localhost:4173.

### Como o código se divide

- `src/modelo/`: os dados e as regras. Não conhece HTML nem HTTP.
- `src/visao/`: transforma os dados em HTML. Cada página é uma função em `paginas/`.
- `src/controle/`: liga os dois. `gerador.mjs` escreve o site, `servidor.mjs` atende os pedidos e `painel.mjs` tem as ações do painel.
- `src/publicacao/`: o envio para o GitHub.
- `site/modulos/`: o que roda no navegador, um arquivo por assunto. `dom.js` serve ao site e ao painel.
- `painel/`: a tela do painel, um arquivo por parte.

Os arquivos da raiz (`construir.mjs`, `servir.mjs`, `no-github.mjs`) só dão a partida. As páginas precisam do servidor: abertas direto da pasta, com dois cliques, os scripts não rodam.

### Pôr uma peça nova sem o painel

1. Copie o bloco de uma peça parecida em `dados/produtos.json` e troque os dados. `codigo` e `slug` não podem repetir. Quanto menor o `pos`, mais no começo a peça aparece em Novidades.
2. Ponha as fotos em `site/fotos/` como `<codigo>-1.webp`, `<codigo>-2.webp`…, com o código em minúsculas. De cada uma faça também a versão de 640 px de altura: `<codigo>-1-p.webp`.
3. Rode `node construir.mjs`.

Isso basta para uma guitarra. Para as outras peças e para os filtros:

- **Foto sem fundo de cada peça:** `site/recortes/<codigo>.webp` e `<codigo>-p.webp` (nas guitarras, até 2100 px de altura e 920 px; nas outras peças, até 1200 px de largura e o dobro do tamanho na vitrine). Sem ele, entra a primeira foto.
- **Cor no filtro:** uma entrada em `dados/cores.json`, com a família da cor.
- **Pedal no montador:** a largura em milímetros em `dados/pedais.json`.

### Prévia para demonstrar

`Abrir previa.bat` abre o site numa janela e faz um passeio sozinho, de pouco mais de um minuto; no fim a janela fica aberta para usar. O roteiro está em `previa/passeio.mjs` (cada cena é um bloco em `cenas`) e usa o Playwright com o Chrome já instalado. Para gravar o mesmo passeio em `previa/previa.mp4`: `node previa/passeio.mjs --gravar`. O passeio não manda mensagem nenhuma.

### Guitarra que gira e aproxima

Na página da peça, a guitarra gira quando existe a pasta `site/giro/<codigo>/` com três arquivos: `frente.webp`, `verso.webp` e `malha.bin` (o volume, compactado). Parada de frente, o que se vê é a própria foto do recorte; ao girar, a frente do volume é pintada com essa mesma foto. `frente.webp` só cobre as laterais e o que a foto não mostra. Quem desenha é `site/modulos/giro/`. Sem a pasta, ou num navegador sem WebGL, fica a foto parada. Todas as 36 guitarras de hoje têm.

- Girar: arrastar com o mouse ou com o dedo, ou as setas do teclado.
- Zoom: roda do mouse (com a página no topo), dois dedos no celular, clique duplo, os botões + e − ou as teclas + − 0. Com zoom, arrastar para cima ou para baixo desliza pela guitarra, e Shift + arrastar leva para qualquer lado.
- A Ibanez HVG-0036 e a Gibson ES-225T HVG-0002 giram só até os lados: falta a foto de trás.
- Na ES-225T, a foto de corpo inteiro da loja corta o braço. O recorte dela foi montado com quatro fotos da própria guitarra: corpo, encontro do braço, começo do braço e mão. As casas 6 a 10 não aparecem em nenhuma foto e foram completadas com a madeira das casas vizinhas. Com uma foto dela inteira, de frente, vale trocar.
- Uma guitarra nova entra no site com a foto parada. O volume dela é montado à parte, a partir das fotos, e não sai do painel.
- Trocar no painel a foto de uma guitarra que já gira: se a proporção mudar, o volume deixa de usar a foto nova e gira com a textura dele, até ser refeito.

As duas faces vêm das fotos da loja. A espessura, a lateral e o relevo das peças de metal são aproximados, e o pedaço da mão que o suporte cobria foi completado.

### Como o Publicar funciona

`src/publicacao/publicador.mjs` faz um commit só no repositório de `dados/publicar.json`. `src/modelo/sincronizacao.mjs` junta os dois painéis. `no-github.mjs` roda dentro do GitHub, no lugar do gerador antigo, quando alguém salva uma peça em `/admin/`.

### Visual

O visual do site fica em `site/estilo.css`, e o que ele divide com o painel, em `site/global.css`; as cores estão nas primeiras linhas. Os títulos usam a Rye (da Sorkin Type), com sombra vinho; todo o resto usa a Rokkitt (de Vernon Adams). As duas vieram do Google Fonts, são livres para uso comercial (SIL Open Font License) e ficam em `site/fontes/`. O painel continua com a Special Gothic (`sg.woff2`). `dados/letras.json` guarda a largura de cada letra da Rye: é com isso que o gerador deixa as linhas de um título com a mesma largura. Para um título maior ou menor, mude `--larg`; a cor da letra é `--titulo` e a da sombra é `--somb`. Os controles imitam um amplificador e são feitos em `src/visao/`: `seletor()`, em `componentes.mjs`, é o botão giratório (aceita 3 ou 4 opções) e `CHAVINHA`, em `desenhos.mjs`, é a chavinha do "Separar para tocar"; a placa de latão dos botões é só estilo (`.btn`).

A página inicial abre com um estúdio em 3D, já pronto em imagem, com cinco guitarras, amplificadores e pedais do catálogo. Os arquivos ficam em `site/estudio/`: `pc` e `cel` são a cena no computador e no celular; `atras`, `camadas` e `ganho` guardam o que existe atrás dos objetos, a distância de cada um e a luz, e é com eles que `site/modulos/estudio.js` move o fundo com o mouse e acende o instrumento apontado. Sem WebGL, fica a imagem parada.

O nome e o preço vêm de `dados/produtos.json`. Quando uma guitarra da cena é vendida, o link dela some, mas ela continua na imagem: para tirar é preciso gerar a cena de novo, e as posições em `src/visao/estudio.mjs` mudam junto. As outras fotos da página são da loja, escolhidas em `src/visao/paginas/inicio.mjs`.

O site tem dois temas. Ele abre no tema do computador ou do celular da pessoa, e a palheta do topo, metade preta e metade creme, troca de um para o outro. A escolha fica guardada naquele navegador; se a pessoa voltar para o mesmo tema do sistema, o site volta a seguir o sistema. Quem cuida disso é `site/tema.js`. As cores dos dois temas são os dois primeiros blocos de `site/estilo.css`; para mudar uma cor, mude nos dois. No claro, o estúdio da página inicial é a mesma imagem com a luz levantada por estilo, em `site/inicio.css`. A prévia abre sempre no escuro (`colorScheme`, em `previa/passeio.mjs`).

O logo do topo (`site/logo-linha.webp`) é o HV vermelho da loja, tirado de `site/logo.png`, que é pequeno (320 px). No tema claro entra `site/logo-linha-claro.webp`, o mesmo desenho com as letras escuras. Se houver o arquivo original, vale trocar.

### O que é aproximado

- As larguras em `dados/pedais.json` são estimadas, não medidas.
- As famílias de cor em `dados/cores.json` foram escolhidas olhando as fotos.
