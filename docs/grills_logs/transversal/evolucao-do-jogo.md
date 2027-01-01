# Grill: evolução do jogo

Início: 2027-01-01 13:04

Pedido inicial: dificuldade das Cartas; "todos jogam" sem tempo e com botão para quem
apertar primeiro falar (desligável); personalidades e personagens; um bot para
personalizar o jogo; página pública em que cada pessoa cria a própria sala, com o notebook
como servidor local; Tabuleiro 3D com peças de verdade; modo infinito, sem vencedor;
redesenho de todas as telas, com uma issue de protótipo por tela. Saída esperada: um ou
mais PRDs.

**P:** Onde roda o jogo de quem abre a página pública? (A: no navegador do notebook, por WebRTC; B: programa para baixar; C: servidor na nuvem). Recomendação: A, por ser a mais próxima do pedido, com o `npm start` mantido para jogar sem internet.

**R:** C. Pediu a melhor opção de fato, sem se prender à premissa do notebook como servidor. O destino do `npm start` ficou para a próxima pergunta.

**P:** Em que tipo de nuvem, e o que acontece com o `npm start`? (A: o servidor Node atual hospedado, por alguns dólares por mês; B: Cloudflare Workers + Durable Objects, com a camada do servidor reescrita). Recomendação: A, salvo se o custo precisar ser zero.

**R:** O custo precisa ser zero. A ideia do GitHub Pages vinha de outro plano: uma página de portfólio com o KiwiRun e um projeto de LLM que revisa PRs.

Com o custo zero, ficou a Cloudflare: o plano gratuito do Render desliga após 15 minutos sem uso e perde as partidas gravadas. O portfólio será tratado como projeto separado, fora destes PRDs.

**P:** O que acontece com o servidor Node atual? (A: substituir, com o `npm start` rodando o servidor da Cloudflare no notebook pelo `wrangler`; B: manter os dois, com o Node para jogar sem internet). Recomendação: A, com o servidor atual saindo só depois de o novo passar por uma noite de jogo real.

**R:** Pode substituir.

**P:** O que é uma Sala? Proposta: espaço de um grupo, criado por um Anfitrião, com uma Partida por vez; entrada por QR code, link ou código de 4 letras, sem lista pública; controle no navegador que a criou, com um "link do Anfitrião" para recuperá-lo; apagada após 24 horas sem uso. Manter o jogo presencial, com uma tela grande?

**R:** Concorda com a Sala e com o jogo presencial. A duração passa a 6 horas sem uso; 24 é demais.

**P:** O que o nível de dificuldade muda no jogo? (A: configuração da Partida, com Fácil, Média, Difícil ou Misturado; B: aposta do Atuante a cada turno, com Casas a mais). E renomear a Categoria "Difícil" para "Abstrato", para não conflitar com o nível? Recomendação: A, com Misturado como padrão, e renomear.

**R:** Configuração da Partida, e renomear para Abstrato. Revisar as Cartas não faz parte deste grill.

**P:** Como funciona o botão no "Todos jogam"? Proposta: "Botão de resposta", sem tempo. O primeiro toque que chega ao servidor ganha a palavra, os outros travam e o Jogador fala um palpite. Acertou: a Equipe lança o Dado de movimento. Errou: a mímica continua e a Equipe dele espera 10 segundos para apertar de novo. O Atuante ou o Anfitrião marca o resultado e pode encerrar com "Ninguém acertou". Configuração ligada por padrão; desligada, volta o formato atual, com tempo e sem botão.

**R:** Está certo, mas a espera é de 5 segundos.

**P:** Como funciona o Modo infinito? Proposta: Partida sem Equipes, Tabuleiro nem vencedor; mínimo de 2 Jogadores; revezamento em ordem sorteada, com atrasados no fim da fila; todos adivinham; vale a configuração do Botão de resposta (ligado: sem tempo; desligado: 60 segundos, ou 90 em Abstrato); sem placar; termina quando o Anfitrião encerra. Alternativa: manter as Equipes.

**R:** Pode ser assim, sem Equipes e sem placar.

**P:** O que são "personalidades" e "personagens"? (A: aparência do Jogador; B: poderes; C: jeito de atuar; D: apresentador). Recomendação: A para personagem e C para personalidade.

**R:** A ideia era uma Categoria de Cartas: Jack Sparrow como personagem, Lula como personalidade. Mas gostou da A e a quer também. Os personagens da Equipe andam juntos no Tabuleiro. No Modo infinito, o personagem do Atuante aparece na tela se mexendo, fica mais nervoso conforme o tempo passa e faz uma animação triste ao perder ou de comemoração ao ganhar.

O nervosismo do Personagem, com o Botão de resposta ligado, cresce com o tempo decorrido até um máximo, sem encerrar a mímica. Proposto usar a mesma animação nos Turnos do modo Tabuleiro. Figuras originais ou de uso livre.

**P:** Onde entra a Categoria de famosos, se o dado tem seis lados? Proposta de nome: "Famosos", com personagens da ficção e pessoas reais. (A: o Anfitrião escolhe quais seis Categorias ocupam o dado; B: substituir uma de vez; C: juntar a "Pessoa ou animal"). Recomendação: A, com Famosos no lugar de Mix no padrão.

**R:** Pode ser, com Famosos no lugar de Mix no padrão. Tem que ter também a animação do dado.

A animação do dado vale para os dois lançamentos, na Tela compartilhada, e não aparece com o Dado físico.

**P:** O que o bot pode personalizar? Proposta: chat na preparação, só para o Anfitrião, que devolve uma proposta para aplicar ou ajustar, com configurações (modo, Casas, Dificuldade, tempo, Botão de resposta, posição das Casas especiais, seis Categorias) e Categorias novas com Cartas classificadas. Não cria regras nem altera código. Mostra só 3 Cartas de exemplo, que saem do Baralho, e a lista completa fica atrás de "ver todas". O que foi criado some com a Sala. Usa o Workers AI gratuito (10 mil neurons por dia), com limite de 10 pedidos por Sala; sem cota, as configurações seguem à mão. O modelo é escolhido por um teste com pedidos reais.

**R:** Pode ficar limitado a configurações e Categorias novas.

**P:** Como é o Tabuleiro 3D? Proposta: só na Tela compartilhada; figuras simples, de poucos polígonos; câmera automática; 16 Personagens de uso livre com as mesmas animações (parado, andando, nervoso, triste, comemorando) e, por isso, limite de 16 Jogadores por Sala; tempo, Categoria e vez em texto grande por cima; Tabuleiro 2D atual como "modo simples", automático sem suporte a 3D ou por escolha do Anfitrião; Three.js copiado no repositório. Primeira issue: escolher e testar o conjunto de figuras.

**R:** Concorda, com o limite de 16 e o modo simples.

**P:** Quais telas ganham uma issue de protótipo? Proposta: uma issue de identidade visual, que bloqueia as demais, e 13 telas. Início; na Tela compartilhada: Preparação, Assistente, Tabuleiro, Palco da mímica, "Todos jogam", Vitória e revanche, Painel do Anfitrião; no celular: Entrada, Espera, Atuante, Botão de resposta, Dado de movimento e fim da Partida. Cada issue entrega só o protótipo, com dados falsos e três variações, e fecha quando Pietro escolhe uma. A implementação fica em issues separadas.

**R:** A lista está boa, pode seguir assim.

**P:** Como dividir em PRDs e em que ordem? Proposta: 1. Salas online; 2. Novas formas de jogar; 3. Nova cara do jogo, com as 14 issues de protótipo; 4. Assistente. O PRD 1 e os protótipos começam ao mesmo tempo. Publicar 4 PRDs e 14 protótipos como issues; as de implementação ficam para depois da revisão dos PRDs.

**R:** Pode escrever os quatro PRDs e publicar as issues. Quer também mudar o nome do projeto, para não copiar o que já existe, e pediu ideias.

Publicados os PRDs #30 (Salas online), #31 (Novas formas de jogar), #32 (Nova cara do jogo) e #33 (Assistente), e os protótipos #34 a #47.

**P:** Qual é o nome novo? (Micagem, Trejeito ou Bico Calado). Recomendação: Micagem. Ressalva sobre Bico Calado: fica perto de Bico Fechado, jogo de tabuleiro com mímica que já existe. Nenhum foi consultado no INPI.

**R:** Bico Calado.
