# PRD: Nova cara do jogo

Os termos com inicial maiúscula (Personagem, Peão, Tela compartilhada...) estão definidos em `CONTEXT.md`.

## Problem Statement

As telas foram feitas para uma primeira noite de jogo: funcionam, mas cresceram uma parte de cada vez e não têm identidade própria. O Tabuleiro é uma trilha plana, os Peões são marcadores sem graça, e os Jogadores são só nomes. Durante a mímica, a Tela compartilhada mostra pouco além do tempo. Para um jogo aberto a qualquer pessoa, a primeira impressão importa.

## Solution

Todas as telas são redesenhadas sobre uma identidade visual única. Cada Jogador escolhe um Personagem, que aparece no celular, na Tela compartilhada e no Tabuleiro 3D, onde os Personagens da Equipe andam juntos. Durante a mímica, o Personagem do Atuante fica cada vez mais nervoso e termina triste ou comemorando. Os dados rolam em 3D. Quem tem um computador fraco usa o modo simples.

## User Stories

### Identidade e telas

1. Como visitante, quero entender o jogo ao abrir a página inicial, para decidir criar uma Sala.
2. Como Jogador, quero que todas as telas pareçam do mesmo jogo, para não me perder entre elas.
3. Como Jogador, quero botões grandes no celular, para tocar sem errar.
4. Como Jogador, quero ler tempo, Categoria e vez a 3 metros da tela, para acompanhar de longe.
5. Como Jogador que não diferencia cores, quero nome ou ícone junto de cada cor, para entender a tela.
6. Como Anfitrião, quero que os controles não cubram o tempo nem a vez, para usá-los durante a mímica.
7. Como Pietro, quero ver três variações de cada tela antes da implementação, para escolher com o resultado à vista.

### Personagens

8. Como Jogador, quero escolher um Personagem ao entrar, para me reconhecer no jogo.
9. Como Jogador, quero ver quais já foram escolhidos, para não tentar um ocupado.
10. Como Jogador, quero que ninguém repita meu Personagem na Sala, para não haver confusão.
11. Como Jogador, quero trocar de Personagem antes do início, para mudar de ideia.
12. Como Equipe, queremos nossos Personagens andando juntos no Tabuleiro, para nos sentirmos representados.

### Tabuleiro 3D

13. Como Jogador, quero ver um tabuleiro de mesa em 3D com figuras de brinquedo, para a disputa ter mais graça.
14. Como Jogador, quero ver os Personagens andarem Casa por Casa, para acompanhar o avanço.
15. Como Jogador, quero que a câmera siga a ação sozinha, para ninguém precisar controlá-la.
16. Como Jogador, quero reconhecer as Casas especiais, para torcer antes de o Peão parar.
17. Como Jogador, quero ver o dado rolar e parar no resultado, para sentir o suspense.
18. Como grupo que usa o Dado físico, não queremos a animação do dado, porque o nosso já rolou.

### Palco da mímica

19. Como Jogador, quero ver o Personagem do Atuante se mexendo durante a mímica, para a tela ter vida.
20. Como Jogador, quero que ele fique mais nervoso conforme o tempo passa, para sentir a pressão.
21. Como Atuante, quero que meu Personagem comemore no acerto, para festejar.
22. Como Atuante, quero que ele fique triste no erro, para rir da derrota.
23. Como grupo, queremos isso também no Modo infinito, para ele não ser uma tela parada.

### Computadores e pessoas diferentes

24. Como Anfitrião com computador fraco, quero o modo simples em 2D, para jogar sem travar.
25. Como Anfitrião sem suporte a 3D, quero que o modo simples entre sozinho, para não ver uma tela vazia.
26. Como Jogador sensível a movimento, quero que o jogo respeite a preferência por menos animação do aparelho, para jogar com conforto.

## Implementation Decisions

### Protótipos antes das telas

- Há uma issue de protótipo por tela, com o único objetivo de gerar o protótipo. A de identidade visual vem primeiro e bloqueia as outras.
- Cada protótipo é uma página com dados falsos, sem servidor e fora do código do jogo, com três variações bem diferentes, alternáveis na mesma página, e todos os estados da tela.
- Pietro escolhe uma variação ou uma mistura. A escolha fica registrada na issue, que então fecha.
- A implementação de cada tela é outra issue, bloqueada pelo protótipo aprovado. O protótipo é apagado quando a tela real estiver pronta.

### Personagens

- São 16 figuras simples, de poucos polígonos, originais ou de uso livre, com o mesmo conjunto de animações: parado, andando, nervoso, triste e comemorando.
- A escolha é parte do cadastro, é única na Sala e não altera regras. Se dois Jogadores tocarem no mesmo, vale o primeiro que chegar ao servidor.
- Nenhuma figura representa personagem protegido ou pessoa real. Esses nomes aparecem só como texto nas Cartas de Famosos.
- Os celulares mostram o Personagem como imagem, sem 3D.
- O crédito e a licença de cada figura ficam registrados no repositório.

### Cena 3D

- Só na Tela compartilhada. Usa Three.js, com a cópia guardada no repositório, como foi feito com o gerador de QR code. Sem etapa de build.
- A cena só apresenta: recebe a visão do servidor e nunca decide resultado. O dado para no número já sorteado.
- Câmera automática: Tabuleiro inteiro, acompanhamento do avanço e palco do Atuante.
- Tempo, Categoria, vez e nomes são texto de página por cima da cena, não parte dela.
- O Peão é o conjunto dos Personagens da Equipe, com a cor e o nome dela. Com várias Equipes na mesma Casa, todos continuam visíveis.
- O modo simples é o Tabuleiro 2D, com o mesmo conteúdo. Entra sozinho sem suporte a 3D, e o Anfitrião pode escolhê-lo a qualquer momento.

### Nervosismo

- Com tempo, cresce até o fim da contagem. Com o Botão de resposta, cresce com o tempo decorrido até um máximo, sem encerrar a mímica.
- Acerto leva à comemoração; erro, "Ninguém acertou" ou Turno pulado, à tristeza.
- Vale para o Tabuleiro e para o Modo infinito. No modo simples, é mostrado com imagens.

### Ordem de entrega

1. Identidade visual e os 13 protótipos de tela. Podem começar junto com o PRD "Salas online" (#30).
2. Escolha do conjunto de 16 figuras e teste no notebook de Pietro. É o maior risco: se não houver 16 combinando entre si, variar cores e acessórios de menos modelos.
3. Telas do celular, com Personagens.
4. Telas compartilhadas, com o modo simples.
5. Tabuleiro 3D, palco da mímica e dados.

## Testing Decisions

- Um bom teste verifica o comportamento visível, não a estrutura da página.
- **Ponto de teste 1, o Jogo:** escolha de Personagem única, troca antes do início e liberação quando um Jogador é removido.
- **Ponto de teste 2, o servidor em execução:** dois Jogadores escolhendo o mesmo Personagem ao mesmo tempo.
- O cálculo do nervosismo e a decisão de usar o modo simples são funções puras, testadas como já é feito com o relógio das páginas.
- Aparência, legibilidade a 3 metros e fluidez são verificadas à mão, no notebook e em celulares reais.

## Out of Scope

- 3D nos celulares e câmera controlada à mão.
- Personalização de Personagem, loja ou itens.
- Poderes de Personagens.
- Visual realista.
- Peças físicas.
- Mudanças de regra, que ficam no PRD "Novas formas de jogar" (#31).

## Further Notes

- **Depende de:** nada, para os protótipos; dos PRDs "Salas online" (#30) e "Novas formas de jogar" (#31), para as telas reais.
- **Nome do jogo:** passa a ser Bico Calado. Falta consultar a base de marcas do INPI antes de divulgar; já existe um jogo de tabuleiro com mímica chamado Bico Fechado.
- **Padrão proposto, não discutido:** respeitar a preferência por menos animação.
- **Issues de protótipo:** #34 (identidade visual), #35 (Início), #36 (Preparação na Tela compartilhada), #37 (Assistente), #38 (Tabuleiro), #39 (Palco da mímica), #40 ("Todos jogam"), #41 (Vitória e revanche), #42 (Painel do Anfitrião), #43 (Entrada no celular), #44 (Espera no celular), #45 (Atuante no celular), #46 (Botão de resposta no celular), #47 (Dado de movimento e fim da Partida no celular).
