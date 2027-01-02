# Protótipo da identidade visual

Página descartável da issue #34, com a aparência do jogo em três Temas e as três variações que deram origem a eles. Será apagada quando as telas reais estiverem prontas.

O nome e o símbolo do jogo ficaram de fora a pedido de Pietro, porque o nome ainda vai mudar. No lugar deles há um espaço reservado.

## Como abrir

Abra o `index.html` no navegador, sem servidor. A barra de baixo troca a variação e a seção, e as setas ← e → do teclado também trocam a variação. O endereço guarda a escolha: `index.html#teatro/equipes`.

Para ver como em um celular, use a visão de dispositivos do navegador: F12 e depois Ctrl+Shift+M.

## O que há na barra

**Três Temas sobre uma base só.** A disposição, as letras e os botões são os da variação B. Cada Tema muda as cores e a cena 3D; as cores das Equipes e os ícones e cores das Categorias não mudam.

- **Teatro:** palco escuro, com cortina e holofote.
- **Brinquedo:** vila de dia.
- **Cartaz:** cores chapadas e sombra preta.

**As três variações originais**, para comparar, cada uma com disposição, letras e botões próprios:

- **A: Caixa de brinquedo.** Peças de plástico claras e coloridas, em uma vila de brinquedo.
- **B: Teatro de mímica.** Palco escuro, com cortina e o Atuante no holofote.
- **C: Cartaz de rua.** Blocos de cor chapada e letras pesadas, com as figuras coladas como adesivos.

## Figuras e cenas 3D

A Tela compartilhada usa imagens paradas da cena 3D, com os textos da página por cima. Servem para julgar o estilo: o Tabuleiro e o palco têm protótipos próprios (#38 e #39).

As imagens em `figures/` vêm dos modelos de `prototypes/figuras/`. Para gerá-las de novo, com o Edge instalado, rode `node prototypes/identidade-visual/render.js`.

## Licenças

| O que | Licença | Onde está |
|---|---|---|
| Mini Characters 2.0, da Kenney (figuras) | CC0 | `../figuras/models/mini-characters/License.txt` |
| Baloo 2, Nunito, Anton, Barlow Condensed, Archivo Black e Space Grotesk (letras) | OFL 1.1 | `fonts/*-LICENSE.txt` |

Os ícones das Categorias foram desenhados para este protótipo.
