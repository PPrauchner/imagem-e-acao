# PRD: Imagem & Ação em rede local

Os termos com inicial maiúscula (Atuante, Equipe, Casa...) estão definidos em `CONTEXT.md`.

## Problem Statement

Um grupo de 7 amigos quer jogar Imagem & Ação, só com mímica, sem depender do jogo físico. Fazer isso à mão exige alguém para sortear cartas sem ver o conteúdo, cronometrar, anotar posições, lembrar de quem é a vez e montar as Equipes. Um único aparelho na mesa também não resolve bem, porque só o Atuante pode ver a Carta.

## Solution

O notebook do Anfitrião vira o servidor do jogo na rede Wi-Fi local. A tela compartilhada (notebook ou TV) mostra o Tabuleiro, o tempo e de quem é a vez. Cada Jogador entra pelo próprio celular, por link ou QR code, e digita o nome. O jogo sorteia as Equipes, conduz os turnos, entrega a Carta apenas ao Atuante, conta o tempo, rola os dados (ou aceita o resultado de um Dado físico) e move os Peões até uma Equipe chegar ao fim.

### Como é um turno

1. O Atuante da vez lança o Dado de categoria.
2. A Carta aparece só no celular dele, com o lembrete das proibições. Ele pode trocá-la uma vez.
3. Ele toca em "Iniciar" e o tempo corre: 60 segundos, ou 90 na categoria Difícil.
4. Durante o tempo, "Acertaram!" encerra a contagem. Se o tempo acabar, ele escolhe "Acertou" ou "Errou".
5. A Carta é revelada na tela compartilhada.
6. No acerto, a Equipe lança o Dado de movimento e o Peão avança. No erro, fica onde está.
7. O efeito da Casa especial, se houver, é aplicado, e a vez passa.

## User Stories

### Entrada e preparação

1. Como Anfitrião, quero abrir o jogo com um único comando, para não perder tempo com configuração.
2. Como Anfitrião, quero que a tela compartilhada mostre um link e um QR code, para todos entrarem rápido.
3. Como Jogador, quero entrar pelo navegador do celular sem instalar nada, para começar logo.
4. Como Jogador, quero me cadastrar só com o nome, para não criar conta nem senha.
5. Como Jogador, quero ser avisado se o nome já estiver em uso, para ninguém ser confundido.
6. Como Jogador, quero ver quem já entrou, para saber quem falta.
7. Como Anfitrião, quero que as Equipes sejam sorteadas por padrão, para misturar o grupo.
8. Como Anfitrião, quero que o sorteio forme duplas e use um trio quando o número for ímpar, para ninguém ficar de fora.
9. Como Anfitrião, quero refazer o sorteio antes de iniciar, para mudar uma combinação de que o grupo não gostou.
10. Como Anfitrião, quero trocar o sorteio pela escolha livre, para quem já tem parceiro.
11. Como Jogador, quero escolher minha Equipe no celular quando a escolha livre estiver ligada, para jogar com quem eu quiser.
12. Como Anfitrião, quero mover Jogadores entre Equipes antes de iniciar, para fazer ajustes.
13. Como Anfitrião, quero escolher entre 20, 30 e 40 Casas, com 20 como padrão, para controlar a duração.
14. Como Anfitrião, quero ligar o Dado físico, para usarmos um dado de verdade.
15. Como Anfitrião, quero ser impedido de iniciar sem pelo menos 2 Equipes de 2 Jogadores, para não começar uma partida impossível.
16. Como Anfitrião, quero também jogar pelo meu celular, para não ficar só controlando a tela.

### Turno

17. Como Jogador, quero que a ordem das Equipes seja sorteada no início, para ser justo.
18. Como Jogador, quero que o Atuante se reveze dentro da Equipe, para todos atuarem.
19. Como Jogador, quero ver no celular e na tela compartilhada de quem é a vez, para ninguém se perder.
20. Como Atuante, quero lançar o Dado de categoria no celular, para abrir o turno.
21. Como Atuante, quero informar de 1 a 6 o que saiu no Dado físico, para o jogo seguir com o resultado real.
22. Como Atuante, quero ser o único a ver a Carta, para o segredo ser mantido.
23. Como Atuante, quero ver a Categoria e o lembrete de não falar, não fazer sons e não apontar para objetos, para respeitar as regras.
24. Como Atuante, quero trocar a Carta uma vez por turno antes de iniciar o tempo, para escapar de uma que não sei representar.
25. Como Atuante, quero que o tempo só comece quando eu tocar em "Iniciar", para me preparar.
26. Como Atuante, quero 60 segundos por Carta e 90 na categoria Difícil, para ter um tempo adequado.
27. Como Jogador, quero ver a Categoria e o tempo em tamanho grande na tela compartilhada, para acompanhar de longe.
28. Como Atuante, quero marcar "Acertaram!" durante o tempo, para encerrar a contagem na hora.
29. Como Jogador, quero ouvir um alarme no fim do tempo, para todos pararem juntos.
30. Como Atuante, quero escolher "Acertou" ou "Errou" quando o tempo acabar, para um palpite dado no último instante valer.
31. Como Jogador, quero ver a Carta na tela compartilhada no fim do turno, para saber qual era e conferir o resultado.
32. Como Jogador, quero que uma Carta só se repita depois que todas as da Categoria saírem, para ter variedade.

### Tabuleiro

33. Como Equipe, quero lançar o Dado de movimento só depois de acertar, para avançar por mérito.
34. Como Jogador, quero ver o Peão andar no Tabuleiro, para acompanhar a disputa.
35. Como Jogador, quero distinguir Equipes e Categorias por cor junto de nome ou ícone, para entender a tela rapidamente mesmo sem diferenciar cores.
36. Como Equipe, quero avançar 2 Casas ao cair em "avance 2", para ter surpresas boas.
37. Como Equipe, quero voltar 2 Casas ao cair em "volte 2", para haver risco.
38. Como Jogador, quero que efeitos de Casas especiais não se encadeiem, para o movimento ser fácil de entender.
39. Como Equipe, quero vencer ao alcançar ou passar da chegada, para não precisar do número exato.
40. Como Jogador, quero ver a Equipe vencedora e as posições finais, para comemorar.
41. Como Anfitrião, quero começar outra partida com os mesmos Jogadores, para fazer a revanche sem novo cadastro.

### Todos jogam

42. Como Jogador, quero que o desafio comece assim que uma Equipe cair na Casa, para a reação ser imediata.
43. Como Jogador, quero que só o próximo Atuante da Equipe que caiu na Casa faça a mímica, para ser simples.
44. Como Jogador de qualquer Equipe, quero poder adivinhar, para participar fora da minha vez.
45. Como Atuante, quero marcar qual Equipe acertou primeiro, ou que ninguém acertou, para registrar o resultado.
46. Como Equipe que acertou, quero lançar o Dado de movimento e avançar, para ser premiada.
47. Como Jogador, quero que esse avanço não abra outro "todos jogam", para a partida não travar.

### Imprevistos

48. Como Jogador, quero voltar ao meu lugar ao reabrir a página, para um celular bloqueado não me tirar do jogo.
49. Como Atuante, quero que o tempo continue correto se meu celular reconectar, para o turno não se perder.
50. Como Anfitrião, quero que a partida continue de onde parou se o servidor reiniciar, para não perder o progresso.
51. Como Anfitrião, quero corrigir o resultado antes do próximo turno, para desfazer um toque errado ou punir uma infração.
52. Como Anfitrião, quero passar o papel de Atuante a outro Jogador da Equipe, para lidar com quem saiu.
53. Como Anfitrião, quero pular um turno, para a partida não ficar parada.
54. Como Anfitrião, quero incluir um atrasado em uma Equipe entre turnos, para ninguém ficar de fora.
55. Como Anfitrião, quero que só a tela do notebook tenha os controles, para ninguém mudar a partida pelo celular.
56. Como grupo, queremos jogar sem internet, só com a rede local, para funcionar em qualquer lugar.

### Cartas

57. Como Anfitrião, quero editar as Cartas em um arquivo de texto, para ampliar a lista sem programar.

## Implementation Decisions

### Arquitetura

- Um servidor em Node, no notebook, serve duas páginas HTML simples: a tela compartilhada e a do Jogador. Sem framework de interface nem etapa de build.
- O servidor é a única fonte da verdade. As páginas enviam ações e desenham o estado recebido.
- O servidor envia atualizações por Server-Sent Events e recebe ações por HTTP, o que dispensa biblioteca de tempo real.
- Nada é carregado da internet: fontes, ícones, sons e o gerador de QR code são locais.

### Módulos

- **Jogo:** todas as regras. Recebe o estado e uma ação e devolve o novo estado. Não conhece rede, disco nem relógio; a sorte e o horário vêm de fora.
- **Baralho:** lê o arquivo de Cartas, valida as seis Categorias e controla quais já saíram.
- **Servidor:** conexões, identidade, visão de cada destinatário, tempo e gravação.
- **Tela compartilhada** e **página do Jogador:** só apresentação e ações.

### Estado e segredo

- Fases da partida: preparação, em andamento e encerrada.
- Fases do turno: aguardando Dado de categoria, Carta entregue, tempo correndo, aguardando marcação, aguardando Dado de movimento e turno concluído.
- "Todos jogam" usa as mesmas fases; mudam quem pode acertar e quem avança.
- O servidor monta uma visão para cada destinatário. Antes do fim do turno, a Carta **não é enviada** a mais ninguém além do Atuante, em vez de ser apenas escondida na tela.
- O fim do tempo é um horário definido pelo servidor. As telas só mostram a contagem.

### Regras detalhadas

- Dado de categoria: 1 Pessoa ou animal, 2 Objeto, 3 Ação, 4 Difícil, 5 Lazer, 6 Mix.
- No turno normal, o Atuante faz os dois lançamentos. Em "todos jogam", qualquer Jogador da Equipe que acertou lança o Dado de movimento, e vale o primeiro.
- A Carta trocada é substituída por outra da mesma Categoria.
- "Volte 2" nunca passa da largada.
- Em "todos jogam", "avance 2" e "volte 2" continuam valendo para a Equipe que avança. Depois do desafio, a vez segue a ordem normal, a partir da Equipe que caiu na Casa.
- A partida termina na hora em que uma Equipe alcança a chegada, sem completar a rodada.
- A correção do Anfitrião restaura o estado anterior à marcação e aplica o resultado certo. Só vale até o próximo Dado de categoria.

### Identidade e gravação

- O celular guarda um identificador emitido no cadastro e o usa para voltar como o mesmo Jogador.
- Os controles do Anfitrião só são aceitos quando a página é aberta no próprio notebook.
- O estado é gravado em disco a cada ação aceita e recuperado ao iniciar o servidor.

### Visual

- Tema genérico de jogo de tabuleiro colorido. Uma cor e um ícone por Categoria e uma cor por Equipe.
- Página do Jogador pensada para celular em pé, com botões grandes. Tela compartilhada legível à distância.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta. Não verifica funções internas nem a estrutura do código.
- **Ponto de teste 1, o Jogo:** aplicar sequências de ações com sorte e horário controlados. Cobre turnos, revezamento, acerto e erro, troca de Carta, repetição, Casas especiais, "todos jogam", vitória, sorteio de Equipes e correção.
- **Ponto de teste 2, o Servidor em execução:** clientes simulados conectados de verdade. Cobre só o que o primeiro não alcança: sigilo da Carta, reconexão, recuperação após reinício, fim do tempo e controles restritos ao Anfitrião.
- O Baralho é coberto pelos dois pontos, sem testes próprios além da validação do arquivo de Cartas.
- As páginas são verificadas à mão, com uma partida de teste usando celulares reais.
- Não há testes anteriores no projeto. Usar o executor de testes que já vem no Node.

## Out of Scope

- Desenho, no papel ou no celular.
- Cartas escritas pelo grupo durante o cadastro.
- Bônus por tirar 6 no dado.
- Palpites digitados e correção automática de respostas.
- Jogo pela internet, contas, senhas e histórico entre partidas.
- Várias partidas simultâneas no mesmo servidor.
- Aplicativo instalável para celular.
- Edição de Cartas pela interface.

## Further Notes

- **Cartas:** `cartas.md` tem 210 Cartas fornecidas pelo grupo, 35 por Categoria, sem repetição.
- **Duração estimada** com 3 Equipes, 60% de acerto e 2 minutos por turno: cerca de 1 hora com 20 Casas, 1h20 a 1h30 com 30 e quase 2 horas com 40. O cálculo não inclui o efeito das Casas especiais.
- **Quantidade de Casas especiais** não foi discutida. Ponto de partida: 2 de cada tipo com 20 Casas, 3 com 30 e 4 com 40, em posições fixas. Ajustar depois da primeira partida.
- **Início imediato do "todos jogam"** e os padrões da última pergunta do grill foram propostos e não contestados, mas não confirmados um a um.
- **Rede:** o Windows deve pedir para liberar o Node no firewall na primeira vez. Redes de convidados podem impedir que os aparelhos se enxerguem. Se o notebook tiver mais de um endereço de rede, o link mostrado precisa ser o do Wi-Fi.
