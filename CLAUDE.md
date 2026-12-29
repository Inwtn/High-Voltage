# High Voltage Custom Shop

Site da loja de guitarras High Voltage, em Pinheiros, São Paulo. HTML, CSS e JavaScript puros, gerados por Node, sem framework e sem dependências. Um painel local edita o estoque.

## Comandos

- `node servir.mjs`: site em http://localhost:4173 e painel em http://localhost:4173/painel/
- `node construir.mjs`: refaz as páginas em `site/` a partir de `dados/`

Não há testes automáticos. Depois de mudar algo, rode o gerador e confira no navegador, no computador e em 375px de largura.

## Onde mexer

| Para mudar | Edite |
|---|---|
| Dados e regras | `src/modelo/` |
| Estrutura das páginas | `src/visao/` |
| Visual | `site/estilo.css`; página inicial em `site/inicio.css`; base comum ao painel em `site/global.css` |
| Cena da página inicial | `src/visao/estudio.mjs`, `site/modulos/estudio.js`, imagens em `site/estudio/` |
| Comportamento | `site/modulos/`, `site/transicao.js` |
| Peças, preços | `dados/produtos.json` |
| Horário, WhatsApp, foto de compartilhamento | `dados/loja.json` |
| Painel | `painel/` (tela), `src/controle/` (servidor) |
| Publicação | `src/publicacao/`, `src/modelo/sincronizacao.mjs`, `no-github.mjs` |

**Não edite os `.html` de `site/`.** O gerador escreve por cima deles. Mude `src/visao/` ou `dados/`, rode o gerador e inclua as páginas refeitas no mesmo commit.

## Arquitetura

- MVC: o modelo não importa visão nem controle, e a visão não lê arquivo nem grava.
- Os arquivos da raiz só dão a partida.
- Antes de escrever uma função, procure em `site/modulos/dom.js` e `base.js`, `painel/componentes.js`, `src/visao/componentes.mjs` e `src/modelo/`. O painel usa as regras de `src/modelo/peca.mjs`.
- Classe só onde há estado que muda (`Prancha`, `Camera`, `Visor`). No resto, funções.
- Poucos comentários: só o motivo que o código não mostra.
- Arquivo novo que o gerador usa fora de `src/modelo/` e `src/visao/` precisa entrar em `GERADOR`, em `src/publicacao/publicador.mjs`.

## Cuidados

- **Publicar mexe em outro repositório.** O botão do painel envia para o endereço em `dados/publicar.json`, não para o `origin`. Não acione sem pedido explícito.
- O painel local grava em `dados/` e refaz `site/`. Para só olhar o site, não salve nada nele.
- Não apague `dados/no-ar.json`: ele registra o que mudou de cada lado.
- `codigo` e `slug` não se repetem. Peça sem preço usa `null`.
- A política de segurança da página só aceita arquivos do próprio site. Nada de CDN, fonte externa ou script de fora.
- Não invente dado de peça: ano, origem, estado e preço vêm da loja.

## Design

Leia `DESIGN.md` antes de mudar qualquer coisa visual. Ele prevalece sobre as regras de estilo de qualquer skill. Referências externas estão em `docs/referencias-design.md`.

## Skills

Ficam em `.claude/skills/`, que o Git ignora: existem só na máquina onde foram instaladas. Carregue uma ou duas por tarefa.

| Tarefa | Skill |
|---|---|
| Antes de desenhar | `grounding-before-designing`, `flow-doc-first` |
| Botões e controles físicos | `skeuomorphic-ui` |
| Página da visita | `editorial-service-booking`, `form-design` |
| Busca e filtros do acervo | `search-ux`, `navigation-patterns` |
| Giro e pedalboard | `gesture-patterns`, `interaction-craft` |
| Vazio, erro e carregando | `designing-states-not-screens` |
| Textos | `precision-copy-and-formatting`, `ux-writing` |
| Revisão visual | `grilling-ui`, `audit-ai-design-slop`, `critique-*` |
| Acessibilidade | `accessibility-audit` |
| Variáveis e dívida de design | `design-token-audit`, `design-debt-audit` |
| Desempenho de animação | `optimize-web-animations` |

## Git

`origin` é o fork e `upstream` é `Inwtn/High-Voltage`. Trabalhe em branch e mantenha a `main` igual à do `upstream`.

Mensagens de commit, nomes no código e textos do site em português, como já está.
