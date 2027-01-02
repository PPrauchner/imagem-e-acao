# Protótipo do Tabuleiro

Página descartável da issue #38, com o Tabuleiro na Tela compartilhada, em 3D e no modo simples. Será apagada quando a tela real estiver pronta.

## Como abrir

```
node prototypes/tabuleiro/server.js
```

Abra http://localhost:4750, de preferência em tela cheia (F11). A barra de baixo troca a variação, o modo e o estado, e o endereço guarda a escolha: `#montanha/3d/avance`. "Repetir" toca o dado e a sequência de novo. Um tempo no fim do endereço para a sequência naquele segundo: `#montanha/3d/avance/2.5`.

**Pietro escolheu a C e a B**, como mapas do jogo. A Estrada é a do MVP; a Montanha fica para depois, quando cada Partida sortear o seu mapa. A regra completa está em `docs/prd/nova-cara-do-jogo.md`, em "Mapas do Tabuleiro". A Mesa ficou de fora e está aqui só para comparar.

- **A: Mesa.** O Tabuleiro inteiro sobre uma mesa, com uma faixa em cima e outra embaixo.
- **B: Montanha.** A trilha sobe em espiral, a câmera gira com a Equipe, e os textos e o dado ficam em um painel ao lado.
- **C: Estrada.** A câmera segue de perto, atrás dos Personagens, e uma régua mostra o Tabuleiro inteiro.

## O que é falso

- As Equipes, os Jogadores e os resultados. O dado para em um número já escolhido, como será no jogo.
- Só há o Tema Brinquedo.
- O tempo não aparece: ele é do palco da mímica (#39).

Testes das trilhas, das posições e da sequência: `node --test "prototypes/tabuleiro/*.test.js"`.

Os modelos e o Three.js vêm de `../figuras/`, e as cores, as letras e as imagens, de `../identidade-visual/`, onde estão as licenças. Essas pastas só podem ser apagadas depois desta.
