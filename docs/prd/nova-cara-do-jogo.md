# PRD: Nova cara do jogo

Os termos com inicial maiúscula (Personagem, Peão, Tela compartilhada...) estão definidos em `CONTEXT.md`.

## Problem Statement

As telas foram feitas para uma primeira noite de jogo: funcionam, mas cresceram uma parte de cada vez e não têm identidade própria. O Tabuleiro é uma trilha plana, os Peões são marcadores sem graça, e os Jogadores são só nomes. Durante a mímica, a Tela compartilhada mostra pouco além do tempo. Para um jogo aberto a qualquer pessoa, a primeira impressão importa.

## Solution

Todas as telas são redesenhadas sobre uma identidade visual única, com três Temas à escolha do Anfitrião. Cada Jogador escolhe um Personagem, que aparece no celular, na Tela compartilhada e no Tabuleiro 3D, onde os Personagens da Equipe andam juntos. Durante a mímica, o Personagem do Atuante fica cada vez mais nervoso e termina triste ou comemorando. Os dados rolam em 3D. Quem tem um computador fraco usa o modo simples.

## User Stories

### Identidade e telas

1. Como visitante, quero entender o jogo ao abrir a página inicial, para decidir criar uma Sala.
2. Como Jogador, quero que todas as telas pareçam do mesmo jogo, para não me perder entre elas.
3. Como Jogador, quero botões grandes no celular, para tocar sem errar.
4. Como Jogador, quero ler tempo, Categoria e vez a 3 metros da tela, para acompanhar de longe.
5. Como Jogador que não diferencia cores, quero nome ou ícone junto de cada cor, para entender a tela.
6. Como Anfitrião, quero que os controles não cubram o tempo nem a vez, para usá-los durante a mímica.
7. Como Pietro, quero ver três variações das telas principais antes da implementação, para escolher com o resultado à vista.

### Personagens

8. Como Jogador, quero ganhar um Personagem ao entrar e poder trocá-lo, para me reconhecer no jogo sem demorar a entrar.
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

### Temas

27. Como Anfitrião, quero escolher o Tema da Sala na preparação, para o jogo ter a cara do meu grupo.

## Implementation Decisions

### Protótipos antes das telas

- Há uma issue de protótipo por tela, com o único objetivo de gerar o protótipo. A de identidade visual vem primeiro e bloqueia as outras.
- Cada protótipo é uma página com dados falsos, sem servidor e fora do código do jogo, com todos os estados da tela, alternáveis na mesma página. Os que usam 3D podem precisar de um servidor de arquivos local, porque o navegador não carrega módulos direto do disco.
- Identidade visual, Preparação, Tabuleiro, Palco da mímica e Botão de resposta têm três variações bem diferentes. Os outros têm uma só, sobre a identidade aprovada.
- Pietro escolhe uma variação ou uma mistura. Se for mistura, o protótipo é atualizado com ela. A escolha fica registrada na issue, que então fecha.
- A implementação de cada tela é outra issue, bloqueada pelo protótipo aprovado. O protótipo é apagado quando a tela real estiver pronta.

### Temas

- São três: Teatro (palco escuro, com cortina e holofote), Brinquedo (vila de dia) e Cartaz (cores chapadas). A aparência aprovada está no protótipo da #34.
- O Tema muda a cena 3D e as cores de fundo, botões e avisos. A disposição das telas, as letras, o formato dos botões, as cores das Equipes e das Casas especiais, e as cores e os ícones das Categorias são os mesmos nos três.
- O Anfitrião escolhe o Tema na preparação, e ele vale para a Sala toda, inclusive os celulares. Não altera regras.
- Os outros protótipos podem ser feitos em um Tema só.

### Personagens

- São 16 figuras simples, de poucos polígonos, originais ou de uso livre, com o mesmo conjunto de animações: parado, andando, nervoso, triste e comemorando. Nenhum conjunto livre conferido traz nervoso e triste prontos, então essas animações podem ter de ser feitas por código.
- Os Personagens se distinguem pela forma ou por acessórios, nunca só pela cor, que é da Equipe. Cada um tem um nome.
- Ao confirmar o nome, o Jogador recebe um Personagem livre, sorteado, e pode trocá-lo por outro livre até o início da Partida. Ninguém fica sem Personagem. Com os 16 em uso, a tela avisa "Todos os Personagens estão em uso" no lugar das opções.
- Quem entra com a Partida em andamento também recebe um. Quem troca de celular mantém o seu, e na Revanche dá para trocar de novo.
- O Personagem é único na Sala e não altera regras. Se dois Jogadores tocarem no mesmo, vale o primeiro que chegar ao servidor.
- Nenhuma figura representa personagem protegido ou pessoa real. Esses nomes aparecem só como texto nas Cartas de Famosos.
- Os celulares mostram o Personagem como imagem, sem 3D. As imagens do celular e do modo simples são geradas a partir dos próprios modelos e guardadas no repositório.
- O crédito e a licença de cada figura ficam registrados no repositório.

### Mapas do Tabuleiro

- **No MVP há um mapa só, a Estrada**, aprovada no protótipo da #38, em `prototypes/tabuleiro/`: um caminho longo e sinuoso, com a câmera de perto, atrás dos Personagens, e uma régua embaixo que mostra o Tabuleiro inteiro, com todas as Equipes.
- O mapa só muda a aparência, nunca as regras. Serve para 20, 30 e 40 Casas, com as mesmas Casas especiais, e para os três Temas.
- No modo simples, a Estrada tem a sua versão em 2D, com o mesmo conteúdo.
- No Modo infinito não há Tabuleiro, então não há mapa.

**Depois do MVP**, podem entrar outros mapas. O primeiro candidato é a **Montanha**, também aprovada na #38: uma trilha em espiral que sobe até a Chegada, com a câmera girando com a Equipe da vez e os textos e o dado em um painel ao lado. Quando houver mais de um:

- O servidor sorteia o mapa ao iniciar cada Partida, e ninguém o escolhe.
- O mapa vale até o fim da Partida: recarregar a tela, reconectar ou trocar de modo não o muda. Ele faz parte da visão da Tela compartilhada.

### Cena 3D

- Só na Tela compartilhada. Usa Three.js, com a cópia guardada no repositório, com versão e licença. Sem etapa de build. Os caminhos entre os arquivos da cópia são ajustados para funcionar com a política de segurança das páginas.
- A cena só apresenta: recebe a visão do servidor e nunca decide resultado. O dado para no número já sorteado.
- Câmera automática: Tabuleiro inteiro, acompanhamento do avanço e palco do Atuante.
- Tempo, Categoria, vez e nomes são texto de página por cima da cena, não parte dela.
- O Peão é o conjunto dos Personagens da Equipe, com a cor e o nome dela em uma etiqueta acima deles, sem base embaixo. Os Personagens ficam dentro da Casa: até 3 cabem com folga, no mesmo tamanho, e acima disso eles diminuem. A Casa da Equipe da vez tem uma borda branca. Com várias Equipes na mesma Casa, todos continuam visíveis.
- O modo simples é o Tabuleiro 2D, com o mesmo conteúdo. Entra sozinho sem suporte a 3D, quando o 3D só roda sem aceleração gráfica ou quando a cena falha, e o Anfitrião pode escolhê-lo a qualquer momento.

### Sequência do resultado

- A Tela compartilhada conta o resultado nesta ordem: o dado rola e para, os Personagens andam, a Casa especial age e só então aparece o anúncio, inclusive o de vitória.
- O celular rola ao mesmo tempo um dado simples, em 2D e com a mesma duração, que para no mesmo número. Depois mostra "Olhe para a tela" até o fim da sequência, cerca de 5 segundos no total, e então o resultado. Vale para o Dado de categoria e para o Dado de movimento.
- O servidor nunca espera a animação. Uma nova ação no jogo leva as telas direto ao estado final.
- Ao abrir, recarregar, reconectar, voltar de uma aba oculta ou trocar de modo, a tela mostra direto o estado atual. Uma correção só move o Peão, sem rolar o dado de novo.
- No modo simples, a ordem é a mesma, com animações mais curtas. Com o Dado físico, não há rolagem em tela nenhuma, e a sequência começa com os Personagens andando.
- Sem Tela compartilhada conectada, o celular mostra o resultado assim que o próprio dado para.
- A sequência é calculada por uma função pura, que compara a visão anterior com a nova e serve ao 3D e ao modo simples.

### Nervosismo e reações

- Com tempo, cresce até o fim da contagem. Com o Botão de resposta, cresce com o tempo decorrido até um máximo, sem encerrar a mímica.
- No fim, cada Personagem reage assim:

| O que aconteceu | Atuante | Outros Personagens |
|---|---|---|
| A Equipe do Atuante acertou, também no "Todos jogam" | Comemora | A Equipe comemora junto |
| "Todos jogam": outra Equipe acertou | Fica triste | A Equipe que acertou comemora |
| Modo infinito: alguém acertou | Comemora | Quem acertou comemora, quando o jogo sabe quem foi |
| Erro ou "Ninguém acertou" | Fica triste | Nada |
| Palpite errado, com a mímica continuando | Susto rápido, e volta ao nervosismo | Nada |
| Turno pulado durante a mímica | Fica triste | Nada |
| Turno pulado antes da mímica | Nada | Nada |
| Resultado corrigido | Nada | Nada |

- Cada reação dura cerca de 3 segundos, e a próxima ação a interrompe.
- A visão passa a trazer quem atuou no resultado, porque depois da marcação o Turno já aponta o próximo Atuante. Traz também o tempo decorrido da mímica, para o nervosismo não recomeçar quando a tela recarrega, e avisa quando um Turno foi pulado.
- Vale para o Tabuleiro e para o Modo infinito. No modo simples, é mostrado com imagens.

### Ordem de entrega

1. Escolha do conjunto de 16 figuras e teste no notebook de Pietro, com 16 figuras, 40 Casas e um dado na mesma cena. É o maior risco: se não houver 16 combinando entre si, variar acessórios de menos modelos. Primeiro candidato: Blocky Characters, da Kenney, com 18 figuras de uso livre.
2. Identidade visual e, depois dela, os outros protótipos, em grupos de 2 ou 3. Podem andar junto com o PRD "Salas online" (#30). O do Assistente (#37) espera as pendências do PRD #33.
3. Telas do celular, com Personagens.
4. Telas compartilhadas, com o modo simples.
5. Tabuleiro 3D, palco da mímica e dados.

## Testing Decisions

- Um bom teste verifica o comportamento visível, não a estrutura da página.
- **Ponto de teste 1, o Jogo:** Personagem único dado na entrada, inclusive ao 16º Jogador, troca antes do início e liberação quando um Jogador é removido.
- **Ponto de teste 2, o servidor em execução:** dois Jogadores escolhendo o mesmo Personagem ao mesmo tempo.
- O cálculo do nervosismo, a sequência do resultado e a decisão de usar o modo simples são funções puras, testadas como já é feito com o relógio das páginas.
- Aparência, legibilidade a 3 metros e fluidez são verificadas à mão, no notebook e em celulares reais.

## Out of Scope

- Outros mapas do Tabuleiro além da Estrada, e o sorteio entre eles, que ficam para depois do MVP.
- 3D nos celulares, onde o dado é uma animação simples, e câmera controlada à mão.
- Personalização de Personagem, loja ou itens.
- Poderes de Personagens.
- Visual realista.
- Peças físicas.
- Mudanças de regra, que ficam no PRD "Novas formas de jogar" (#31).

## Further Notes

- **Depende de:** nada, para os protótipos; dos PRDs "Salas online" (#30) e "Novas formas de jogar" (#31), para as telas reais.
- **Nome do jogo:** passa a ser Bico Calado. Falta consultar a base de marcas do INPI antes de divulgar; já existe um jogo de tabuleiro com mímica chamado Bico Fechado.
- **Padrões propostos, não discutidos um a um:** respeitar a preferência por menos animação, com o modo simples à mão para quem pedir; meta de 30 quadros por segundo em 1080p no teste das figuras; sons de fim do tempo e de palavra obtida, sempre com um aviso visual equivalente.
- **Issue do teste das figuras:** #49, que bloqueia a #34.
- **Issues de protótipo:** #34 (identidade visual), #35 (Início), #36 (Preparação na Tela compartilhada), #37 (Assistente), #38 (Tabuleiro), #39 (Palco da mímica), #40 ("Todos jogam"), #41 (Vitória e revanche), #42 (Painel do Anfitrião), #43 (Entrada no celular), #44 (Espera no celular), #45 (Atuante no celular), #46 (Botão de resposta no celular), #47 (Dado de movimento e fim da Partida no celular).
