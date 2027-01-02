# PRD: Novas formas de jogar

Os termos com inicial maiúscula (Dificuldade, Botão de resposta, Modo infinito...) estão definidos em `CONTEXT.md`.

## Problem Statement

O jogo tem um formato só. As Cartas não se adaptam a quem joga, e um grupo com crianças recebe as mesmas que um grupo experiente. No "Todos jogam", várias pessoas gritam ao mesmo tempo e é difícil saber quem acertou primeiro. Quem só quer fazer mímica, sem disputa, precisa montar Equipes e jogar até a chegada. Faltam também Cartas de gente famosa, da ficção ou da vida real.

## Solution

Na preparação, o Anfitrião escolhe a Dificuldade das Cartas, quais Categorias entram, de uma a seis, e se a Partida é no Tabuleiro ou no Modo infinito. O "Todos jogam" ganha o Botão de resposta: sem tempo correndo, quem apertar primeiro no celular tem a palavra.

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
11. Como Anfitrião, quero escolher de uma a seis Categorias, para montar o jogo do nosso jeito.
12. Como Anfitrião, quero que Famosos já venha no padrão, no lugar de Mix, quando suas Cartas estiverem aprovadas, para aproveitá-la sem configurar.
13. Como Anfitrião, quero ser impedido de iniciar sem nenhuma Categoria, para todo Turno ter uma Carta.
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
24. Como Anfitrião, quero marcar o palpite e encerrar com "Ninguém acertou", para o jogo não depender do celular do Atuante.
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

### Tempo e Casas especiais

36. Como Anfitrião, quero escolher a duração do tempo, para adaptar o ritmo ao grupo.
37. Como Anfitrião, quero escolher um estilo pronto de Casas especiais, para mudar a disputa com um toque.

## Implementation Decisions

### Dificuldade e Categorias

- Toda Carta tem uma Dificuldade: Fácil, Média ou Difícil. No arquivo, cada Categoria se divide em `### Fácil`, `### Média` e `### Difícil`. A leitura recusa Carta fora de um nível, título desconhecido e Carta repetida na Categoria. O comando de publicar faz essa leitura antes e para se ela falhar.
- A Dificuldade é uma configuração da Partida, mudada só na preparação.
- As Cartas usadas ficam em uma lista por Categoria. Esgotadas as que a Dificuldade permite (um nível, ou os três no Misturado), só elas voltam, menos a que acabou de sair. O Misturado sorteia entre todas, sem equilibrar os níveis.
- "Difícil" vira Abstrato em todo o código, nas páginas e no arquivo de Cartas, e mantém os 90 segundos com o tempo padrão.
- As Categorias deixam de ser uma lista fixa de seis ligada ao dado. Passa a existir um conjunto disponível e, na Partida, de uma a seis escolhidas, sem repetir. A preparação mostra todas, e tocar em uma a inclui ou tira. Com seis escolhidas, é preciso tirar uma para incluir outra. Sem nenhuma, a Partida não inicia.
- Com o dado do jogo, todas as escolhidas têm a mesma chance. Com uma só, o Turno pula o Dado de categoria e já começa na Carta, também no "Todos jogam" e no Modo infinito.
- Com o Dado físico, os números seguem a ordem da lista e dão a volta: com quatro Categorias, o 5 vale a primeira e o 6, a segunda. Com quatro ou cinco, as primeiras saem mais, e isso é aceito. O celular e a Tela compartilhada mostram os números de cada uma.
- Até 8 Categorias disponíveis, a preparação mostra todas junto das outras regras. Acima disso, mostra ali só as escolhidas e o botão "Ver todas", que abre uma tela só delas. As escolhidas ficam no topo, fora da rolagem, e as outras embaixo, separadas em "Criadas pelo Assistente" e "Do jogo".
- Padrão: Pessoa ou animal, Objeto, Ação, Abstrato, Lazer e Mix. Quando as Cartas de Famosos forem aprovadas, Famosos entra no lugar de Mix, que continua disponível. Até lá, Famosos não aparece na preparação.
- Em Famosos entra quem dá para reconhecer por um gesto, uma pose ou uma ação famosa. Políticos podem entrar, com um gesto conhecido e que não seja ofensa. Nome próprio vai para Famosos; tipo genérico, como "Vampiro", fica em Pessoa ou animal.
- Toda Categoria tem pelo menos 10 Cartas em cada nível. A leitura do arquivo recusa a que tiver menos e diz qual Categoria e qual nível. Assim, toda combinação de Categoria e Dificuldade pode ser jogada.

### Tempo e Casas especiais

- São configurações da Partida, mudadas só na preparação.
- **Tempo:** 30, 45, 60 ou 90 segundos, com 60 como padrão. Abstrato tem sempre 30 segundos a mais. Só vale nos Turnos com contagem; onde o Botão de resposta a substitui, a tela explica que não há tempo.
- **Casas especiais:** quatro estilos prontos, com posições definidas para cada tamanho de Tabuleiro: Padrão (as posições de hoje), Sem "volte 2", Mais desafios (mais Casas "todos jogam") e Sem Casas especiais. Nenhum estilo usa a largada nem a chegada, e não há edição Casa por Casa.

### Botão de resposta

- Configuração da Partida, ligada por padrão. Vale para o "Todos jogam" e para todos os Turnos do Modo infinito. O Anfitrião pode mudá-la na preparação e entre Turnos, para quando um celular descarrega.
- Se só uma pessoa puder adivinhar quando a mímica começa, o Turno segue como se o botão estivesse desligado, com tempo.
- Um Jogador Ausente pode apertar: a ausência só o tira do revezamento.
- Ligado, a fase de tempo correndo dá lugar a uma mímica sem contagem, que alterna entre "botão livre" e "alguém com a palavra".
- Vale a ordem de chegada ao servidor. Não há compensação de atraso da conexão, porque isso abriria espaço para trapaça.
- O Atuante não tem o botão. Os Jogadores da Equipe dele têm.
- Com alguém com a palavra, os outros botões travam. O Jogador fala um palpite em voz alta; nada é digitado.
- "Acertou" encerra o desafio a favor da Equipe de quem tem a palavra, sem precisar escolher a Equipe. "Errou" libera os botões, menos os da Equipe que errou, por 5 segundos. No Modo infinito, a espera é só do Jogador.
- Só vale o palpite de quem tem a palavra. Quem grita sem apertar não ganha nada.
- Quem demora a falar errou: o Atuante ou o Anfitrião marca "Errou".
- **Limite para falar:** configuração opcional da Partida, desligada por padrão. Ligada, quem ganha a palavra tem 5 segundos; ao fim deles, conta como "Errou". Um "Acertou" que chegue logo depois ainda vale, enquanto ninguém mais tiver ganhado a palavra.
- "Ninguém acertou": o Atuante só encerra com o botão livre; o Anfitrião, a qualquer momento.
- Cada vez que alguém ganha a palavra recebe um número, que a marcação devolve. Assim, um "Errou" ou "Acertou" atrasado não cai no palpite de outra pessoa.
- A espera é um horário definido pelo servidor. As páginas recebem o tempo restante.
- Desligado, o "Todos jogam" funciona como antes, com tempo e escolha da Equipe que acertou.
- **Trocar o Atuante** vale até a marcação do resultado. Descarta a Carta, limpa a palavra e as esperas e volta a "Carta entregue". No Modo infinito, o substituto pode ser qualquer Jogador presente.
- **Correção:** um "Acertou" pode ser corrigido para outra Equipe ou Jogador, ou para "Ninguém acertou". Um "Errou" marcado por engano se resolve encerrando o desafio e corrigindo para quem acertou. A correção não desfaz entradas feitas depois da marcação.
- Pular o desafio continua valendo.

### Modo infinito

- É escolhido na preparação, no lugar do Tabuleiro. Não usa Equipes, tamanho do Tabuleiro, Casas especiais nem Dado de movimento.
- Exige pelo menos 2 Jogadores presentes para iniciar. Se depois sobrar um, a Partida não encerra: a tela avisa "Falta gente para adivinhar" e o jogo segue quando alguém voltar ou entrar.
- O Anfitrião pode remover qualquer Jogador durante a Partida, menos o Atuante da vez. Antes, ele pula o Turno ou troca o Atuante.
- O Turno tem Dado de categoria, Carta, mímica e marcação; depois, a vez passa ao próximo da ordem.
- Com o Botão de resposta desligado, vale o tempo escolhido na preparação, e o Atuante marca só "Acertou" ou "Errou". Nesse caso a tela não diz quem acertou.
- Nenhuma contagem de acertos é guardada.
- A Revanche mantém o modo, que pode ser trocado na preparação. Ao passar para o Tabuleiro, as Equipes são formadas normalmente.

### Telas

- As telas deste PRD são simples, no visual atual. O PRD "Nova cara do jogo" (#32) as substitui.

### Ordem de entrega

1. Abstrato no lugar de "Difícil" e o novo formato do arquivo de Cartas, com os níveis definidos por Pietro.
2. Dificuldade.
3. De uma a seis Categorias à escolha, com Mix no padrão. Tempo e estilos de Casas especiais.
4. Botão de resposta no "Todos jogam".
5. Modo infinito com o Botão de resposta desligado; depois, com ele ligado.
6. Famosos no padrão, quando as Cartas forem aprovadas.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta.
- **Ponto de teste 1, o Jogo:** concentra quase tudo, com sorte e horário controlados, como já é feito. Cobre sorteio por nível, de uma a seis Categorias, Turno sem Dado de categoria, sequência do botão, marcação atrasada de um palpite anterior, limite para falar, espera após erro, botão desligado, revezamento, atrasados, ausência até sobrar um, remoção durante a Partida e encerramento do Modo infinito.
- **Ponto de teste 2, o servidor em execução:** dois toques quase simultâneos dão a palavra a um só Jogador; a Carta continua secreta nos dois modos; a espera termina no horário.
- A leitura do arquivo de Cartas ganha casos de nível ausente, inválido ou com menos de 10 Cartas, junto dos que já existem.

## Out of Scope

- Revisão do texto das Cartas.
- Apostar na Dificuldade a cada Turno em troca de Casas a mais.
- Poderes de Personagens.
- Personalidade sorteada para a mímica, como "pescar com vergonha".
- Palpites digitados e correção automática.
- Placar no Modo infinito.

## Further Notes

- **Depende do PRD "Salas online" (#30)** na camada de conexão. As regras podem ser feitas antes, porque não conhecem rede, mas só depois da tag da versão atual, que usa o mesmo código.
- **Substitui, do PRD #1:** a lista fixa de Categorias, a repetição só depois de esgotar a Categoria, o tempo fixo de 60 e 90 segundos e as posições fixas das Casas especiais.
- **Conteúdo necessário:** Pietro define à mão o nível das 210 Cartas atuais e completa os níveis que ficarem com menos de 10. As de Famosos saem da lista proposta em `cartas-famosos-para-revisar.md`, que ele corta, troca e classifica. As 300 Cartas de `cartas-para-revisar.md` ficam de fora por enquanto.
- **Repetição esperada:** com cerca de 12 Cartas por nível em cada Categoria, jogar em um nível só repete Cartas em cerca de uma Partida. No Misturado, que é o padrão, isso leva várias Partidas.
- **Padrões propostos, não discutidos um a um:** espera só do Jogador no Modo infinito, e não mostrar quem acertou quando o botão está desligado.
