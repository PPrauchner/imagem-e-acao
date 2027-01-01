# PRD: Imagem & Ação em rede local

> Descreve a versão em rede local, já entregue. Os PRDs #30 (Salas online), #31 (Novas formas de jogar), #32 (Nova cara do jogo) e #33 (Assistente) substituem partes dele. Onde houver diferença, valem os novos.

Os termos com inicial maiúscula (Atuante, Equipe, Casa...) estão definidos em `CONTEXT.md`.

## Problem Statement

Um grupo de 7 amigos quer jogar Imagem & Ação, só com mímica, sem depender do jogo físico. Fazer isso à mão exige alguém para sortear cartas sem ver o conteúdo, cronometrar, anotar posições, lembrar de quem é a vez e montar as Equipes. Um único aparelho na mesa também não resolve bem, porque só o Atuante pode ver a Carta.

## Solution

O notebook do Anfitrião vira o servidor do jogo na rede Wi-Fi local. A tela compartilhada (notebook ou TV) mostra o Tabuleiro, o tempo e de quem é a vez. Cada Jogador entra pelo próprio celular, por link ou QR code, e digita o nome. O jogo sorteia as Equipes, conduz os turnos, entrega a Carta apenas ao Atuante, conta o tempo, rola os dados (ou aceita o resultado de um Dado físico) e move os Peões até uma Equipe chegar ao fim.

### Como é um turno

1. O Atuante da vez lança o Dado de categoria.
2. A Carta aparece só no celular dele, com o lembrete das proibições. Ele pode trocá-la uma vez.
3. Ele toca em "Iniciar" e o tempo corre: 60 segundos, ou 90 na categoria Difícil. A Carta fica oculta no celular; segurar o dedo a mostra de novo.
4. Durante o tempo, "Acertaram!" encerra a contagem. Se o tempo acabar, ele escolhe "Acertou" ou "Errou". O Anfitrião pode marcar o mesmo pelo notebook.
5. Marcado o resultado, a Carta é revelada na tela compartilhada.
6. No acerto, a Equipe lança o Dado de movimento e o Peão avança. No erro, fica onde está.
7. O efeito da Casa especial, se houver, é aplicado, e a vez passa.

## User Stories

### Entrada e preparação

1. Como Anfitrião, quero abrir o jogo com um único comando, para não perder tempo com configuração.
2. Como Anfitrião, quero que a tela compartilhada mostre um link e um QR code, para todos entrarem rápido.
3. Como Jogador, quero entrar pelo navegador do celular sem instalar nada, para começar logo.
4. Como Jogador, quero me cadastrar só com o nome, para não criar conta nem senha.
5. Como Jogador, quero ser avisado se o nome já estiver em uso e poder responder "Sou eu", para ninguém ser confundido nem ficar trancado para fora.
6. Como Jogador, quero ver quem já entrou, para saber quem falta.
7. Como Anfitrião, quero que as Equipes sejam sorteadas por padrão, para misturar o grupo.
8. Como Anfitrião, quero que o sorteio forme duplas e use um trio quando o número for ímpar, para ninguém ficar de fora.
9. Como Anfitrião, quero refazer o sorteio antes de iniciar, para mudar uma combinação de que o grupo não gostou.
10. Como Anfitrião, quero trocar o sorteio pela escolha livre, para quem já tem parceiro.
11. Como Jogador, quero escolher minha Equipe no celular quando a escolha livre estiver ligada, para jogar com quem eu quiser.
12. Como Anfitrião, quero mover Jogadores entre Equipes antes de iniciar, para fazer ajustes.
13. Como Anfitrião, quero escolher entre 20, 30 e 40 Casas, com 20 como padrão, para controlar a duração.
14. Como Anfitrião, quero ligar o Dado físico, para usarmos um dado de verdade.
15. Como Anfitrião, quero ser impedido de iniciar sem pelo menos 2 Equipes de 2 Jogadores, e enquanto houver Jogador sem Equipe ou Equipe com um só Jogador, para não começar uma partida impossível.
16. Como Anfitrião, quero também jogar pelo meu celular, para não ficar só controlando a tela.

### Turno

17. Como Jogador, quero que a ordem das Equipes seja sorteada no início, para ser justo.
18. Como Jogador, quero que o Atuante se reveze dentro da Equipe, para todos atuarem.
19. Como Jogador, quero ver no celular e na tela compartilhada de quem é a vez, para ninguém se perder.
20. Como Atuante, quero lançar o Dado de categoria no celular, para abrir o turno.
21. Como Jogador que lança o dado, quero informar de 1 a 6 o que saiu no Dado físico e confirmar antes de valer, para o jogo seguir com o resultado real.
22. Como Atuante, quero ser o único a ver a Carta, para o segredo ser mantido.
23. Como Atuante, quero ver a Categoria e o lembrete de não falar, não fazer sons e não apontar para objetos, para respeitar as regras.
24. Como Atuante, quero trocar a Carta uma vez por turno antes de iniciar o tempo, para escapar de uma que não sei representar.
25. Como Atuante, quero que o tempo só comece quando eu tocar em "Iniciar", para me preparar.
26. Como Atuante, quero 60 segundos por Carta e 90 na categoria Difícil, para ter um tempo adequado.
27. Como Jogador, quero ver a Categoria e o tempo em tamanho grande na tela compartilhada, para acompanhar de longe.
28. Como Atuante, quero marcar "Acertaram!" durante o tempo, para encerrar a contagem na hora.
29. Como Jogador, quero ouvir um alarme no fim do tempo, para todos pararem juntos.
30. Como Atuante, quero escolher "Acertou" ou "Errou" quando o tempo acabar, para um palpite dado no último instante valer.
31. Como Jogador, quero ver a Carta na tela compartilhada assim que o resultado for marcado, para saber qual era e conferir o resultado.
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
51. Como Anfitrião, quero corrigir o resultado até o próximo "Iniciar", para desfazer um toque errado ou punir uma infração.
52. Como Anfitrião, quero passar o papel de Atuante a outro Jogador da Equipe, para lidar com quem saiu.
53. Como Anfitrião, quero pular um turno, para a partida não ficar parada.
54. Como Anfitrião, quero incluir um atrasado em uma Equipe entre turnos, para ninguém ficar de fora.
55. Como Anfitrião, quero que só a tela do notebook tenha os controles da partida, para ninguém mudá-la pelo celular.
56. Como grupo, queremos jogar sem internet, só com a rede local, para funcionar em qualquer lugar.

### Cartas

57. Como Anfitrião, quero editar as Cartas em um arquivo de texto, para ampliar a lista sem programar.

### Acréscimos da revisão de lacunas

58. Como Anfitrião, quero marcar o resultado pelo notebook, para o turno não depender de um celular com a tela apagada.
59. Como Anfitrião, quero encerrar como erro com o tempo correndo, para não esperar o relógio depois de uma infração.
60. Como Anfitrião, quero marcar um Jogador como ausente e desfazer isso depois, para o revezamento não chamar quem saiu.
61. Como Anfitrião, quero mover Jogadores entre Equipes também entre turnos, para recompor uma Equipe que ficou com um só.
62. Como Anfitrião, quero encerrar a partida ou começar do zero, para não ficar preso a uma partida antiga.
63. Como Jogador, quero corrigir meu nome antes do início, e como Anfitrião quero remover um cadastro errado, para a lista ficar certa.
64. Como Jogador de qualquer Equipe, quero ver no celular e na tela compartilhada o aviso "Todos jogam: qualquer Equipe pode adivinhar", para saber que posso participar.

## Implementation Decisions

### Arquitetura

- Um servidor em Node, no notebook, serve duas páginas HTML simples: a tela compartilhada e a do Jogador. Sem framework de interface nem etapa de build.
- O servidor é a única fonte da verdade. As páginas enviam ações e desenham o estado recebido.
- O servidor envia atualizações por Server-Sent Events e recebe ações por HTTP, o que dispensa biblioteca de tempo real.
- Nada é carregado da internet: fontes, ícones, sons e o gerador de QR code são locais.
- Node 24, sem dependências npm. O gerador de QR code é um arquivo do repositório, adaptado da biblioteca do Project Nayuki, com o crédito e a licença MIT no cabeçalho. O comando único é `npm start`, sem `npm install`.
- Porta fixa. O navegador guarda a identidade por endereço, então mudar a porta desconectaria todos.
- `npm start` abre a tela compartilhada em `http://localhost:PORTA`. O QR code usa o endereço do Wi-Fi e, havendo mais de um, o Anfitrião escolhe. A TV é espelho do notebook, por cabo ou transmissão.

### Módulos

- **Jogo:** todas as regras. Recebe o estado e uma ação e devolve o novo estado. Não conhece rede, disco nem relógio; a sorte e o horário vêm de fora.
- **Baralho:** lê o arquivo de Cartas, valida as seis Categorias e controla quais já saíram.
- **Servidor:** conexões, identidade, visão de cada destinatário, tempo e gravação.
- **Tela compartilhada** e **página do Jogador:** só apresentação e ações.

### Estado e segredo

- Fases da partida: preparação, em andamento e encerrada.
- Da fase encerrada, a partida volta à preparação, por revanche ou do zero.
- Fases do turno: aguardando Dado de categoria, Carta entregue, tempo correndo, aguardando marcação, aguardando Dado de movimento e turno concluído.
- Em "turno concluído" a tela já mostra o próximo Atuante, e o Dado de categoria dele abre o turno seguinte. "Entre turnos" é esse intervalo.
- "Todos jogam" usa as mesmas fases; mudam quem pode acertar e quem avança.
- O servidor monta uma visão para cada destinatário. Antes da marcação do resultado, a Carta **não é enviada** a mais ninguém além do Atuante, em vez de ser apenas escondida na tela.
- O fim do tempo é um horário definido pelo servidor. As telas recebem o tempo **restante** e só mostram a contagem, para não depender do relógio do celular.
- Cada conexão recebe primeiro o estado completo. A página reconecta ao voltar a ficar visível.
- Cada ação leva o turno e a fase em que o botão foi desenhado, e o servidor ignora as que não batem. Exceção: um "Acertaram!" do mesmo turno que chega logo após o fim do tempo vale como "Acertou".

### Regras detalhadas

- Dado de categoria: 1 Pessoa ou animal, 2 Objeto, 3 Ação, 4 Difícil, 5 Lazer, 6 Mix.
- O Atuante lança o Dado de categoria. O Dado de movimento pode ser lançado por qualquer Jogador da Equipe que vai avançar, e vale o primeiro.
- A Carta trocada é substituída por outra da mesma Categoria. Toda Carta entregue conta como usada, mesmo trocada ou descartada. Esgotada a Categoria, todas voltam, menos a que acabou de sair.
- Largada é a posição 0 e chegada é a Casa N (20, 30 ou 40). Vence quem alcança posição N ou maior, inclusive por "avance 2".
- Posições das Casas especiais, ajustáveis depois da primeira partida:

| Casas | Avance 2 | Volte 2 | Todos jogam |
|---|---|---|---|
| 20 | 4, 12 | 8, 17 | 6, 14 |
| 30 | 4, 13, 22 | 8, 18, 27 | 6, 15, 24 |
| 40 | 4, 13, 22, 31 | 8, 18, 27, 37 | 6, 15, 24, 34 |

- "Volte 2" nunca passa da largada.
- O desafio "todos jogam" gasta a vez do Atuante no revezamento e tem Dado de categoria, tempo e troca de Carta próprios.
- Em "todos jogam", "avance 2" e "volte 2" continuam valendo para a Equipe que avança. Depois do desafio, a vez segue a ordem normal, a partir da Equipe que caiu na Casa.
- A partida termina na hora em que uma Equipe alcança a chegada, sem completar a rodada.
- A correção do Anfitrião restaura o estado anterior à marcação e aplica o valor certo: resultado, Equipe que acertou ou número do Dado de movimento. Vale até o próximo "Iniciar", inclusive o de um desafio. Uma Carta já entregue nesse intervalo é descartada. A última Carta e seu resultado ficam na tela até lá.
- A vitória também pode ser corrigida, até o Anfitrião começar a revanche ou outra partida.
- Trocar o Atuante vale até o fim do tempo. Se a Carta já foi vista, ela é descartada, sai outra da mesma Categoria e o tempo volta cheio, aguardando "Iniciar". O substituto gasta a própria vez. Com o tempo esgotado, o Anfitrião marca o resultado.
- Pular o turno vale em qualquer fase, com confirmação: ninguém avança e a vez do Atuante é gasta. Em um desafio, pula só o desafio. Depois de pular, o resultado anterior não pode mais ser corrigido, porque a correção devolveria a vez pulada; a confirmação avisa.
- Equipe com menos de 2 Jogadores presentes é pulada, mas ainda pode acertar em "todos jogam".

### Preparação e revanche

- O Anfitrião toca em "Sortear" e pode repetir. Quem entra depois aparece em "Sem Equipe", para ele alocar ou sortear de novo.
- Na escolha livre há uma Equipe para cada 2 Jogadores, arredondando para baixo.
- Durante a partida, quem se cadastra fica sem Equipe e só assiste até ser alocado entre turnos, no fim do revezamento da Equipe.
- A revanche volta à preparação com Jogadores, Equipes e configurações mantidos e editáveis. Zera as posições, sorteia nova ordem e preserva as Cartas já usadas.

### Identidade e gravação

- O celular guarda um identificador emitido no cadastro e o usa para voltar como o mesmo Jogador.
- Se o celular perder o identificador, "Sou eu" no aviso de nome em uso devolve o lugar, invalida o aparelho anterior e avisa na tela compartilhada. É uma escolha baseada em confiança entre amigos.
- Os controles do Anfitrião só são aceitos de `localhost` e da própria página do jogo (conexão local e `Origin` conferidos). Qualquer pessoa junto ao notebook pode usá-los quando o Anfitrião estiver atuando.
- O estado, com o necessário para a correção, é gravado em disco a cada ação aceita e no fim do tempo, em arquivo temporário renomeado sobre o definitivo.
- Ao abrir com partida salva, o Anfitrião escolhe "Continuar" ou "Começar do zero". Se o servidor caiu com o tempo correndo, o turno volta à Carta entregue, com a mesma Carta e tempo cheio.
- Arquivo salvo ilegível é guardado com outro nome, com aviso, e o jogo começa do zero.
- `cartas.md` mantém o formato atual: título `## X: Nome` e Cartas separadas por vírgula. É lido só ao iniciar. Categoria ausente ou vazia impede a abertura, com mensagem dizendo qual. As usadas são salvas por Categoria e texto.

### Visual

- Tema genérico de jogo de tabuleiro colorido. Uma cor e um ícone por Categoria e uma cor por Equipe.
- Página do Jogador pensada para celular em pé, com botões grandes. Tela compartilhada com tempo, Categoria e vez legíveis a 3 metros, mesmo com 40 Casas.
- Controles do Anfitrião e QR code ficam em um painel recolhido, que não cobre o tempo nem a vez. A exceção são os botões de marcar o resultado, sempre visíveis durante o Turno, porque são usados com o tempo correndo.
- "Errou" fica longe da posição de "Acertaram!", para um toque atrasado não marcar erro.
- O alarme toca só na tela compartilhada, junto de um aviso visual. O botão "Ativar som" aparece na preparação e após recarregar a página, porque o navegador bloqueia som sem um clique.
- Em rede local sem HTTPS, a página não consegue manter a tela do celular acesa. A entrada pede para aumentar o tempo de bloqueio.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta. Não verifica funções internas nem a estrutura do código.
- **Ponto de teste 1, o Jogo:** aplicar sequências de ações com sorte e horário controlados. Cobre turnos, revezamento, acerto e erro, troca de Carta, repetição, Casas especiais, "todos jogam", vitória, sorteio de Equipes, correção, escolha livre, mínimo para iniciar, Dado físico, troca de Atuante, turno pulado, ausência, atrasado e revanche.
- **Ponto de teste 2, o Servidor em execução:** clientes simulados conectados de verdade. Cobre só o que o primeiro não alcança: sigilo da Carta, reconexão, recuperação após reinício, fim do tempo, ações repetidas ou atrasadas e controles restritos ao Anfitrião. A duração do tempo é configurável nos testes.
- O Baralho é coberto pelos dois pontos, sem testes próprios além da validação do arquivo de Cartas.
- As páginas são verificadas à mão, com uma partida de teste usando celulares reais e a internet do roteador desligada.
- Não há testes anteriores no projeto. Usar o executor de testes que já vem no Node.

## Ordem de entrega

Cada fatia fica pronta quando os testes do seu ponto passam e o fluxo foi conferido em um celular real.

1. Entrar e aparecer na tela, já provando Wi-Fi e firewall: 1 a 6, 55, 56, 63
2. Sortear Equipes e iniciar: 7 a 9, 15 a 17, 19
3. Um turno completo com Carta secreta: 18, 20, 22, 23, 25 a 31, 57 a 59
4. Tabuleiro até a vitória: 33 a 35, 39, 40. **Primeiro ensaio com o grupo**
5. Reconexão, recuperação e saída da partida: 48 a 50, 62
6. Controles do Anfitrião: 51 a 53, 60
7. Tamanho do Tabuleiro, troca e repetição de Cartas: 13, 24, 32
8. Dado físico: 14, 21
9. "Avance 2" e "volte 2": 36 a 38
10. "Todos jogam": 42 a 47, 64
11. Escolha livre, ajustes e atrasados: 10 a 12, 54, 61
12. Revanche: 41

As fatias 1 a 6 já dão um jogo utilizável.

**Primeira noite: 2026-12-28.** Entram as fatias 1 a 10. As fatias 11 (escolha livre, ajustes e atrasados) e 12 (revanche) só entram se sobrar tempo; sem elas, o sorteio pode ser refeito e "Começar do zero" permite outra partida.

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
- **Duração estimada** por simulação, com 3 Equipes, 60% de acerto e 2 minutos por turno: em média 40 minutos com 20 Casas, 65 com 30 e 90 com 40. Inclui as Casas especiais e supõe 80% de acerto nos desafios.
- **Vantagem de quem começa:** com 20 Casas, a primeira Equipe vence cerca de 38% das partidas e a terceira, 29%. Aceita, porque a ordem é sorteada e a partida termina na chegada.
- **Padrões propostos, não confirmados um a um pelo grupo:** início imediato do "todos jogam", quantidade e posição das Casas especiais, os padrões da última pergunta do grill e as decisões da revisão de lacunas. Todos podem mudar; a lista está no log do grill.
- **Ensaio de rede:** é o maior risco da noite. Testar com todos os celulares possíveis, na rede que será usada, já na fatia 1. A noite usará o Wi-Fi da casa, que segundo Pietro aguenta os 7 celulares; ainda não foi testado com o jogo. O hotspot do iPhone, em uso durante o planejamento, fica como plano B. Trocar de rede muda o link, então conectar o notebook ao Wi-Fi da casa antes de todos entrarem. Alguns celulares podem trocar para dados móveis quando o Wi-Fi não tem internet.
- **Rede:** o Windows deve pedir para liberar o Node no firewall na primeira vez. Redes de convidados podem impedir que os aparelhos se enxerguem. Se o notebook tiver mais de um endereço de rede, o link mostrado precisa ser o do Wi-Fi.
