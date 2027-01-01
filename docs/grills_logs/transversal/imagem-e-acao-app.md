# Grill: app local de Imagem & Ação

Início: 2026-12-28 18:50

**P:** Em que aparelho o jogo roda, e quem olha para a tela? (A: um celular que passa de mão em mão; B: notebook/TV à vista de todos; C: TV + celulares sincronizados)

**R:** C. O notebook do Pietro é o servidor na rede local; todo mundo acessa pelo link no próprio celular e se cadastra.

**P:** Como funciona a disputa entre as duplas (A: duplas fixas; B: equipes grandes; C: duplas rotativas) e quantas pessoas jogam? Recomendação: conceito de "Equipe" com 2+ pessoas, duplas como padrão.

**R:** 7 pessoas por agora. Planejar como Equipe, mas funcionar como a A: duas duplas e um trio.

**P:** Como se ganha a partida? (A: tabuleiro com peão, dado e casas que definem a categoria; B: pontos com número fixo de rodadas, mostrados como trilha; C: corrida até X pontos). Recomendação: B.

**R:** A. Tabuleiro de verdade, com dado e casas.

**P:** Quando o dado é rolado e o que acontece no acerto? (A: joga a carta e, se acertar, rola, anda e passa a vez; B: quem acerta continua; C: rola primeiro, depois joga). Extra: quer o bônus do 6?

**R:** A. Sobre o bônus, perguntou o que é (explicado; decisão pendente).

**P:** Com ou sem o bônus do 6?

**R:** Sem o bônus. Quer também uma opção para dado físico. E corrigiu o fluxo do turno: joga um dado para definir o tema da carta, atua e, se acertar, joga o dado para andar as casas.

**P:** Quais são as 6 categorias do dado? Recomendação: 1 Pessoa/lugar/animal; 2 Objeto; 3 Ação; 4 Lazer; 5 Difícil; 6 Do grupo (cartas escritas pelo próprio grupo).

**R:** Essas servem. O tempo não começa direto: precisa de um botão para iniciar o contador. Sobre as cartas: "Você não pode utilizar as cartas reais como referencia ou até nesmo copiar algumas" (lido como pergunta/sugestão de usar as cartas reais como referência).

**P:** O Atuante faz mímica, desenha ou escolhe? (A: só desenho; B: só mímica; C: escolhe; D: sorteio; E: desenho no celular ao vivo na TV). Recomendação: D.

**R:** B, só mímica. Enviou uma lista de palavras (salva em `cartas.md`) com regras: 1 minuto por palavra (1min30 na Difícil); proibido falar, fazer sons ou apontar para objetos do ambiente; dado 1=P, 2=O, 3=A, 4=D, 5=L, 6=M (Mix).

**P:** O que fazer com as cartas do grupo, já que a face 6 virou Mix? (A: só Mix; B: Mix com cartas do grupo misturadas; C: Do grupo no lugar do Mix). Recomendação: B.

**R:** A, só Mix. Sem cartas do grupo.

**P:** Quem marca se a equipe acertou? (A: o próprio Atuante; B: um adversário como juiz; C: palpite digitado). Recomendação: A, com a carta revelada na TV no fim do turno e correção pelo anfitrião.

**R:** Durante o tempo aparece a opção de que acertaram; quando o tempo acaba, aparece a opção de marcar se acertou ou errou. (Fim do tempo não conta erro automaticamente.)

**P:** Qual o tamanho do tabuleiro (20, 30 ou 40 casas) e ele tem casas especiais? (A: nenhuma; B: avance 2 / volte 2; C: desafios como "todos jogam"). Recomendação: B, tamanho escolhido ao criar a partida, curto como padrão.

**R:** B e C. Curto como padrão, com opção de tabuleiro maior antes de iniciar a partida.

**P:** Como funciona a casa "todos jogam"? (A: vale na próxima vez da equipe; B: vale na hora). Proposta: um Atuante de cada equipe, ao mesmo tempo. Recomendação: B.

**R:** Uma pessoa só atua, da dupla que caiu na casa; todos podem tentar acertar, e a dupla que acertar é que anda. (Não respondeu sobre o momento; assumido "na hora", conforme a recomendação.)

**P:** Qual vai ser o tema visual? (A: vida universitária; B: festa de rua; C: circo/teatro; D: universo de que gostem). Recomendação: A se forem amigos da faculdade, senão C.

**R:** Um tema genérico.

**P:** Como as equipes são formadas? (A: sorteio; B: o anfitrião monta; C: cada um escolhe). Recomendação: C, com botão de sortear para o anfitrião.

**R:** Pode ter a opção de escolher, mas o padrão é sorteio.

**P:** Algum destes padrões você mudaria? (troca de carta 1x por turno; ordem sorteada e Atuante em revezamento; sem repetição até acabar a categoria; sem efeito em cadeia nas casas especiais; vence quem chega primeiro; reconexão; partida salva em disco; anfitrião troca o Atuante ou pula o turno; atrasado entra entre turnos; servidor Node local). Recomendação: seguir com todos.

**R:** Não apontou mudanças; encerrou o grill e pediu o PRD (`/tp`). Padrões tratados como aceitos.

**Depois do PRD:** o assistente listou o que havia decidido sem resposta (padrões da última pergunta, "todos jogam" na hora, quem lança o dado nele, quantidade de Casas especiais) e os dois pontos de teste, e perguntou se podia publicar. **R:** "sim mas sem a etiqueta, apenas aplique um label PRD". É um aceite geral, não uma confirmação item a item.

## Revisão de lacunas (2026-12-28)

Quatro subagentes revisaram o PRD em paralelo: regras, técnica e rede, telas, e rastreio com planejamento. Pietro pediu para corrigir o possível e decidir sozinho as pendências simples. **As decisões abaixo são do assistente, não respostas de Pietro**, e podem ser revertidas.

**Contradições e erros corrigidos**

- A Carta era revelada antes do Dado de movimento em um trecho e no fim do turno em outro. Vale: na marcação do resultado.
- A correção ia "até o próximo turno" em um trecho e "até o próximo Dado de categoria" em outro. Vale: até o próximo "Iniciar", para dar tempo de chegar ao notebook.
- A duração estava superestimada (1h, 1h30 e 2h). Simulação: 40, 65 e 90 minutos.
- O glossário não definia Partida e Turno, e tratava a Equipe como fixa e o Jogador como sempre em uma Equipe.

**Decisões de regra**

- "Todos jogam" gasta a vez do Atuante e tem Dado de categoria, tempo e troca de Carta próprios.
- Qualquer Jogador da Equipe que avança lança o Dado de movimento, também no turno normal (antes, só o Atuante).
- A correção alcança também a Equipe que acertou, o número do Dado de movimento e a vitória.
- Trocar o Atuante depois da Carta vista descarta a Carta e recomeça o tempo. Pular o turno não dá avanço e gasta a vez.
- Carta trocada conta como usada.
- Chegada é a Casa N. Posições das Casas especiais definidas no PRD.
- Jogador pode ser marcado como ausente. Equipe com menos de 2 presentes é pulada, mas pode acertar em "todos jogam".
- Só inicia com todos em Equipes de 2 ou mais. Atrasado assiste até ser alocado.
- Revanche mantém Equipes e configurações, sorteia nova ordem e preserva as Cartas usadas.

**Decisões de tela e uso**

- O Anfitrião também marca o resultado pelo notebook e pode encerrar como erro, porque o celular do Atuante pode apagar no meio da mímica.
- A Carta fica oculta depois de "Iniciar"; segurar o dedo a mostra.
- Número do Dado físico pede confirmação.
- Alarme só na tela compartilhada. Controles e QR code em painel recolhido.
- Nome em uso oferece "Sou eu" para recuperar o lugar, por confiança. Nome pode ser corrigido e cadastro removido antes do início.
- Há "Encerrar partida" e, ao abrir com partida salva, "Continuar" ou "Começar do zero".

**Decisões técnicas**

- Node 24, `npm start`, sem dependências npm, QR code copiado para o repositório e porta fixa.
- TV como espelho do notebook. Controles só por `localhost`.
- Telas recebem o tempo restante. Ações repetidas ou fora de fase são ignoradas.
- Servidor reiniciado com o tempo correndo volta à Carta entregue, com tempo cheio.
- Gravação por arquivo temporário. Arquivo salvo ilegível é guardado e o jogo recomeça.
- Formato atual de `cartas.md` mantido, com erro claro ao abrir se uma Categoria faltar.

**Planejamento:** o PRD ganhou ordem de entrega em 12 fatias e ensaio de rede na primeira.

**P:** Quando é a noite do jogo, e qual rede será usada (roteador ou hotspot)?

**R:** Hoje (2026-12-28). A rede será a da casa, que aguenta; o hotspot do iPhone é temporário.

**Decisão do assistente a partir disso:** entram as fatias 1 a 10. Escolha livre, ajustes, atrasados e revanche ficam por último, se sobrar tempo. A escolha livre foi pedido de Pietro, então ele pode subir a prioridade.

**Cartas reais:** a frase da pergunta sobre categorias continua ambígua. Sem efeito hoje, porque só a lista de Pietro é usada. Não acrescentar cartas do jogo oficial sem perguntar.
