# PRD: Novas formas de jogar

Os termos com inicial maiúscula (Dificuldade, Botão de resposta, Modo infinito...) estão definidos em `CONTEXT.md`.

## Problem Statement

O jogo tem um formato só. As Cartas não se adaptam a quem joga, e um grupo com crianças recebe as mesmas que um grupo experiente. No "Todos jogam", várias pessoas gritam ao mesmo tempo e é difícil saber quem acertou primeiro. Quem só quer fazer mímica, sem disputa, precisa montar Equipes e jogar até a chegada. Faltam também Cartas de gente famosa, da ficção ou da vida real.

## Solution

Na preparação, o Anfitrião escolhe a Dificuldade das Cartas, quais seis Categorias ocupam o dado e se a Partida é no Tabuleiro ou no Modo infinito. O "Todos jogam" ganha o Botão de resposta: sem tempo correndo, quem apertar primeiro no celular tem a palavra.

## User Stories

### Dificuldade

1. Como Anfitrião, quero escolher entre Fácil, Média, Difícil e Misturado, para adaptar o jogo ao grupo.
2. Como Anfitrião, quero que o padrão seja Misturado, para começar sem decidir nada.
3. Como Atuante, quero receber só Cartas do nível escolhido, para o combinado valer.
4. Como Atuante, quero que a Carta trocada também respeite o nível, para não ter surpresa.
5. Como Anfitrião, quero mudar a Dificuldade na Revanche, para ajustar ao que o grupo achou.
6. Como mantenedor, quero definir o nível de cada Carta no arquivo de texto, para ampliar a lista sem programar.
7. Como mantenedor, quero um erro claro quando uma Carta estiver sem nível, para corrigir antes de publicar.

### Categorias

8. Como Jogador, quero que a antiga Categoria "Difícil" se chame Abstrato, para não confundir com a Dificuldade.
9. Como Atuante, quero continuar com 90 segundos em Abstrato, para ter tempo nas Cartas de conceitos.
10. Como Jogador, quero a Categoria Famosos, com personagens da ficção e pessoas reais, para imitar quem todos conhecem.
11. Como Anfitrião, quero escolher quais seis Categorias ocupam o dado, para montar o jogo do nosso jeito.
12. Como Anfitrião, quero que Famosos já venha no padrão, no lugar de Mix, para aproveitá-la sem configurar.
13. Como Anfitrião, quero ser impedido de iniciar sem exatamente seis Categorias, para todo lado do dado valer.
14. Como Jogador que usa o Dado físico, quero ver qual número corresponde a cada Categoria, para informar o resultado certo.

### Botão de resposta

15. Como Jogador, quero um botão no celular durante o "Todos jogam", para pedir a palavra sem gritar.
16. Como Jogador, quero que o primeiro a apertar tenha a palavra, para a disputa ser clara.
17. Como Jogador, quero ver e ouvir na Tela compartilhada quem ganhou a palavra, para todos pararem.
18. Como Atuante, quero não ter tempo correndo nesse desafio, para a mímica seguir até alguém acertar.
19. Como Atuante, quero marcar "Acertou" ou "Errou" no palpite, para o jogo continuar.
20. Como Equipe, quero lançar o Dado de movimento quando nosso Jogador acertar, para sermos premiados.
21. Como Jogador, quero que a Equipe que errou espere 5 segundos, para ninguém monopolizar o botão.
22. Como Jogador em espera, quero ver quanto falta para apertar de novo, para não achar que travou.
23. Como Atuante, quero encerrar com "Ninguém acertou", para o desafio não durar para sempre.
24. Como Anfitrião, quero marcar o palpite pelo notebook, para o jogo não depender do celular do Atuante.
25. Como Anfitrião, quero desligar o Botão de resposta, para jogar com tempo e palpites livres, como antes.

### Modo infinito

26. Como Anfitrião, quero iniciar o Modo infinito, para o grupo só fazer mímicas.
27. Como Jogador, quero jogar sem Equipe, para começar mais rápido.
28. Como grupo de 2 pessoas, queremos poder jogar, para não precisar de mais gente.
29. Como Jogador, quero que a vez passe por todos em uma ordem sorteada, para ser justo.
30. Como Jogador, quero poder adivinhar em todos os Turnos dos outros, para participar o tempo todo.
31. Como atrasado, quero entrar no fim da fila sem depender do Anfitrião, para já participar.
32. Como Jogador, quero ver a última Carta e quem acertou, para comemorar.
33. Como grupo, queremos jogar sem placar, para não virar disputa.
34. Como Anfitrião, quero encerrar quando quiser, para o grupo decidir a hora de parar.
35. Como Anfitrião, quero marcar ausência, trocar o Atuante e pular o Turno também nesse modo, para lidar com imprevistos.

## Implementation Decisions

### Dificuldade e Categorias

- Toda Carta tem uma Dificuldade: Fácil, Média ou Difícil. O formato do arquivo de Cartas passa a indicar o nível, e a leitura recusa Carta sem nível.
- A Dificuldade é uma configuração da Partida, mudada só na preparação.
- O controle de Cartas usadas considera Categoria e nível. Esgotadas as Cartas disponíveis na combinação, elas voltam, menos a que acabou de sair.
- "Difícil" vira Abstrato em todo o código, nas páginas e no arquivo de Cartas, e mantém os 90 segundos.
- As Categorias deixam de ser uma lista fixa de seis ligada ao dado. Passa a existir um conjunto disponível e, na Partida, seis escolhidas em ordem, uma por lado.
- Padrão: Pessoa ou animal, Objeto, Ação, Abstrato, Lazer e Famosos. Mix fica disponível.
- Uma Categoria sem Cartas no nível escolhido não pode ser usada, e a preparação diz qual é.

### Botão de resposta

- Configuração da Partida, ligada por padrão. Vale para o "Todos jogam" e para todos os Turnos do Modo infinito.
- Ligado, a fase de tempo correndo dá lugar a uma mímica sem contagem, que alterna entre "botão livre" e "alguém com a palavra".
- Vale a ordem de chegada ao servidor. Não há compensação de atraso da conexão, porque isso abriria espaço para trapaça.
- O Atuante não tem o botão. Os Jogadores da Equipe dele têm.
- Com alguém com a palavra, os outros botões travam. O Jogador fala um palpite em voz alta; nada é digitado.
- "Acertou" encerra o desafio a favor da Equipe de quem tem a palavra, sem precisar escolher a Equipe. "Errou" libera os botões, menos os da Equipe que errou, por 5 segundos. No Modo infinito, a espera é só do Jogador.
- A espera é um horário definido pelo servidor. As páginas recebem o tempo restante.
- Desligado, o "Todos jogam" funciona como antes, com tempo e escolha da Equipe que acertou.
- Correção do resultado e pular o desafio continuam valendo.

### Modo infinito

- É escolhido na preparação, no lugar do Tabuleiro. Não usa Equipes, tamanho do Tabuleiro, Casas especiais nem Dado de movimento.
- Exige pelo menos 2 Jogadores presentes.
- O Turno tem Dado de categoria, Carta, mímica e marcação; depois, a vez passa ao próximo da ordem.
- Com o Botão de resposta desligado, o tempo é de 60 segundos, ou 90 em Abstrato, e o Atuante marca só "Acertou" ou "Errou". Nesse caso a tela não diz quem acertou.
- Nenhuma contagem de acertos é guardada.
- A Revanche mantém o modo, que pode ser trocado na preparação. Ao passar para o Tabuleiro, as Equipes são formadas normalmente.

### Telas

- As telas deste PRD são simples, no visual atual. O PRD "Nova cara do jogo" (#32) as substitui.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta.
- **Ponto de teste 1, o Jogo:** concentra quase tudo, com sorte e horário controlados, como já é feito. Cobre sorteio por nível, seis Categorias, sequência do botão, espera após erro, botão desligado, revezamento, atrasados e encerramento do Modo infinito.
- **Ponto de teste 2, o servidor em execução:** dois toques quase simultâneos dão a palavra a um só Jogador; a Carta continua secreta nos dois modos; a espera termina no horário.
- A leitura do arquivo de Cartas ganha casos de nível ausente ou inválido, junto dos que já existem.

## Out of Scope

- Revisão do texto das Cartas.
- Apostar na Dificuldade a cada Turno em troca de Casas a mais.
- Poderes de Personagens.
- Personalidade sorteada para a mímica, como "pescar com vergonha".
- Palpites digitados e correção automática.
- Placar no Modo infinito.

## Further Notes

- **Depende do PRD "Salas online" (#30)** na camada de conexão. As regras podem ser feitas antes, porque não conhecem rede.
- **Conteúdo necessário:** definir o nível das Cartas atuais e criar as de Famosos. São trabalhos próprios, com revisão humana.
- **Padrões propostos, não discutidos um a um:** espera só do Jogador no Modo infinito, e não mostrar quem acertou quando o botão está desligado.
