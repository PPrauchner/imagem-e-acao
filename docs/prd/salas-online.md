# PRD: Salas online

Os termos com inicial maiúscula (Sala, Anfitrião, Jogador...) estão definidos em `CONTEXT.md`. A escolha da hospedagem está no ADR 0001.

## Problem Statement

Hoje só joga quem tem o projeto no notebook: é preciso instalar o Node, baixar o código, abrir o jogo por um comando e ter todos os celulares no mesmo Wi-Fi, com o firewall liberado. Só existe um jogo por servidor. Outras pessoas não conseguem criar o próprio jogo, e o grupo fica preso à rede da casa.

## Solution

O jogo passa a ter um endereço público. Qualquer pessoa abre a página, toca em "Criar sala" e recebe uma Sala só do seu grupo, sem conta nem instalação. Os Jogadores entram pelo celular, em qualquer rede, por QR code, link ou código de 4 letras. O jogo continua presencial: o grupo está no mesmo lugar, com uma Tela compartilhada à vista de todos.

## User Stories

### Criar e entrar

1. Como Anfitrião, quero criar uma Sala com um toque, para começar sem instalar nada.
2. Como Anfitrião, quero criar a Sala sem conta nem senha, para não perder tempo com cadastro.
3. Como Anfitrião, quero que a tela em que criei a Sala vire a Tela compartilhada, para não configurar outro aparelho.
4. Como Jogador, quero entrar pelo QR code, para não digitar nada além do nome.
5. Como Jogador, quero entrar por um link, para recebê-lo no grupo de mensagens.
6. Como Jogador, quero entrar digitando um código de 4 letras, para quando a câmera não funcionar.
7. Como Jogador, quero um código sem letras que se confundem, para acertar de primeira.
8. Como Jogador, quero uma mensagem clara quando o código não existir ou a Sala tiver acabado, para saber o que fazer.
9. Como Jogador, quero jogar usando dados móveis, para não depender do Wi-Fi.
10. Como Jogador, quero ser avisado quando a Sala já tiver 16 Jogadores, para entender por que não entrei.

### Privacidade e controle

11. Como grupo, queremos que nossa Sala não apareça em nenhuma lista pública, para ninguém entrar por acaso.
12. Como grupo, queremos que uma Sala não veja nem altere nada de outra, para jogarmos com tranquilidade.
13. Como Anfitrião, quero que só eu controle a Partida, para ninguém mudá-la pelo celular.
14. Como Anfitrião, quero ser lembrado na preparação de guardar o controle no meu celular, para não perder a Partida se o notebook falhar.
15. Como Anfitrião, quero que o QR code do controle só apareça quando eu pedir e por alguns segundos, para ninguém copiá-lo da Tela compartilhada.
16. Como Anfitrião que também joga, quero controlar a Partida pelo celular em que jogo, para não levantar até o notebook.
17. Como Jogador, quero ver no celular o tempo, a Categoria e a posição das Equipes, para terminar a Partida mesmo sem a Tela compartilhada.
18. Como Anfitrião, quero remover um cadastro errado, antes do início ou durante a Partida, para lidar com quem entrou por engano.
19. Como Jogador, quero que meu nome seja apagado com a Sala, para não deixar dados guardados.

### Continuidade

20. Como Jogador, quero voltar ao meu lugar ao reabrir a página, para um celular bloqueado não me tirar do jogo.
21. Como Jogador, quero que a página se reconecte sozinha, para não precisar recarregá-la.
22. Como Anfitrião, quero que a Partida sobreviva se eu fechar o notebook, para continuar em até 6 horas.
23. Como Atuante, quero que o tempo continue correto mesmo se todos se desconectarem por um momento, para o Turno não se perder.
24. Como Anfitrião, quero jogar várias Partidas na mesma Sala, para fazer a Revanche sem novo cadastro.
25. Como grupo, queremos que a Sala seja apagada depois de 6 horas sem uso, para não sobrar nada guardado.
26. Como Jogador, quero que a tela do celular não apague enquanto jogo, para não perder minha vez.

### Operação

27. Como mantenedor, quero que a hospedagem custe zero, para manter o jogo no ar.
28. Como visitante ou Jogador no meio da Partida, quero um aviso claro quando o limite diário acabar, para saber que o jogo volta às 21h.
29. Como mantenedor, quero rodar o mesmo servidor no notebook com `npm start`, para desenvolver e testar sem publicar.
30. Como mantenedor, quero publicar com um comando, para entregar mudanças sem passos manuais.

## Implementation Decisions

- **Hospedagem:** Worker da Cloudflare, no plano gratuito, com um Durable Object por Sala. As páginas são arquivos estáticos do mesmo Worker, que não consomem a cota de requisições.
- **Conexão:** WebSocket no lugar de Server-Sent Events, só para o servidor enviar as visões. As ações continuam por HTTP, com resposta para cada uma.
- **Hibernação:** a conexão precisa permitir que a Sala hiberne; sem isso, ela consome a cota de tempo enquanto houver alguém conectado. O sinal de vida parte da página, e o servidor responde sem acordar a Sala. Nada que identifique uma conexão fica só na memória.
- **Endereços e identidade:** início, página do Jogador e Tela compartilhada têm endereços separados. O navegador guarda a identidade por Sala, e o início oferece voltar à Sala aberta. "Sou eu" continua valendo: quem tem o código tem acesso de confiança, e a Tela compartilhada avisa a troca.
- **O que se mantém:** o servidor é a única fonte da verdade e monta uma visão por destinatário. A Carta não é enviada a mais ninguém antes da marcação. Cada conexão recebe primeiro o estado completo. Cada ação leva o Turno e a fase em que o botão foi desenhado.
- **Jogo:** o módulo já não conhece rede, disco nem relógio e é reaproveitado. Duas regras são novas. A primeira é o limite de 16 Jogadores, conferido só ao criar um cadastro, para não barrar quem volta com "Sou eu". A segunda é poder remover durante a Partida quem está sem Equipe; quem está em uma só é removido na preparação e, até lá, pode ser marcado como Ausente.
- **Baralho:** as Cartas vão junto na publicação. O Anfitrião deixa de editar o arquivo; quem mantém o projeto edita e publica.
- **Gravação:** o estado é salvo no armazenamento da própria Sala a cada ação aceita. A escolha entre "Continuar" e "Começar do zero" ao abrir deixa de existir, porque a Sala nunca para; "Começar do zero" continua como ação do Anfitrião: mantém a Sala, o código e o controle, e apaga Jogadores, Partida, configurações e Cartas usadas.
- **Cota esgotada:** o aviso fica na própria página, porque o servidor pode não responder. Quando a conexão ou uma ação falha, a página distingue limite diário, falta de internet e Sala que acabou, e nunca deixa um toque sem resposta. Com a cota esgotada, mostra "O limite gratuito de hoje acabou. O jogo volta às 21h". A Partida continua de onde parou se a cota voltar dentro das 6 horas sem uso; depois disso, ela se perde. Não há reserva de cota para Salas abertas.
- **Publicação com Salas abertas:** o estado gravado leva a versão do formato. Se a versão publicada o entende, a Sala continua e as telas se reconectam. Se não, a Sala é encerrada, e as telas mostram "O jogo foi atualizado. Crie uma nova Sala". Não há conversão de Partidas antigas. Uma página aberta com a versão anterior se recarrega sozinha.
- **Tempo:** o fim do tempo e a expiração são alarmes agendados da Sala, que disparam mesmo sem ninguém conectado. A Sala só agenda um alarme por vez, então guarda os prazos e agenda sempre o mais próximo.
- **Código da Sala:** 4 letras, sem as que se confundem. Nunca coincide com o de uma Sala ativa. Há limite de tentativas e de criação de Salas por origem, para dificultar adivinhação e abuso. Só códigos errados contam como tentativa, porque o grupo inteiro pode sair pela mesma rede.
- **Anfitrião:** ao criar a Sala, o navegador recebe uma chave secreta longa, diferente do código. Ela substitui a exigência de `localhost`. A chave vai na parte do endereço que não é enviada ao servidor (depois do `#`) e some da barra assim que a página a guarda. O QR code do controle carrega essa chave para o celular do Anfitrião, com o aviso de não deixar os outros lerem. O lembrete não impede o início. Quem perder o notebook sem ter guardado o controle cria outra Sala.
- **Controles no celular:** ficam na própria página do Jogador, atrás de um botão "Controles", e só para quem tem a chave. Trazem o essencial: iniciar, marcar o resultado, corrigir, pular a vez, marcar ausência, encerrar e Revanche. A Tela compartilhada mantém todos os controles. Os dois aparelhos podem controlar ao mesmo tempo: o servidor já recusa o toque que chega depois de o jogo avançar. Com a chave, o celular também pode abrir a Tela compartilhada em outro aparelho.
- **Partida sem a Tela compartilhada:** o celular de todos mostra, em texto, o tempo, a Categoria e a posição das Equipes. Serve para terminar uma Partida já começada, não para jogar só com celulares.
- **Expiração:** 6 horas sem nenhuma ação apagam Jogadores, Partida e Cartas usadas, e a perda é aceita. Só uma ação aceita renova o prazo; conexão aberta e fim do tempo não renovam. O painel do Anfitrião mostra o prazo. Ao expirar, as telas mostram "Esta Sala acabou" e param de reconectar.
- **Tela acesa:** com HTTPS, a página pode pedir para manter a tela ligada. Onde não houver suporte, continua o pedido para aumentar o tempo de bloqueio.
- **Dependência:** o `wrangler` é a primeira dependência npm, só de desenvolvimento. O código do jogo continua sem dependências. A restrição do projeto sobre isso é atualizada na mesma entrega.
- **`npm start` no notebook:** usa o `wrangler` na porta 4747, aberto à rede local, e o QR code mostra o endereço da rede, não `localhost`. Exige `npm install` e serve para desenvolver e testar.
- **Saída do servidor Node:** a versão atual, já aprovada em uma noite de jogo real, recebe uma tag do Git antes da entrega 2. Ela é o plano B e a forma de jogar sem internet. O servidor Node sai do código quando a Partida completa funcionar no novo, sem outra noite de teste.

### Ordem de entrega

1. **Prova de conexão:** uma Sala mínima publicada, com celulares reais, incluindo iPhone. Verificar entrada por Wi-Fi e dados móveis, volta após bloquear a tela, hibernação com a Sala parada, alarme com todos desconectados e `npm start` atendendo celulares na rede local. Se falhar, a decisão do ADR 0001 é reavaliada antes de continuar.
2. Tag da versão atual e restrições do projeto atualizadas. Criar Sala, entrar por código, link e QR code.
3. Partida completa no novo servidor, com sigilo da Carta e tempo, medição do consumo e remoção do servidor Node.
4. Reconexão, controle pelo celular do Anfitrião e expiração.
5. Limites, avisos de cota e publicação com um comando.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta.
- **Ponto de teste 1, o Jogo:** já existe e permanece igual. Ganha o limite de 16 Jogadores e a remoção durante a Partida.
- **Ponto de teste 2, o servidor em execução:** já existe, com clientes simulados conectados de verdade. Passa a rodar contra o Worker local. Cobre sigilo da Carta, isolamento entre Salas, controle do Anfitrião pela chave, reconexão, fim do tempo, expiração, ações atrasadas e Sala gravada em formato incompatível. As durações são configuráveis nos testes.
- Os testes atuais do servidor são a referência. São portados os que continuam fazendo sentido; os de "Continuar", arquivo em disco, `localhost` e escolha de rede saem ou são substituídos. Um Worker de teste recebe o Baralho falso e as durações curtas.
- Celulares reais continuam verificados à mão.

## Out of Scope

- Jogar à distância, com vídeo ou voz.
- Jogar só com celulares, do início ao fim, sem Tela compartilhada. Fica registrado como ideia para depois: exigiria preparação, placar, som e telas próprias no celular.
- Contas, senhas, lista pública de Salas e histórico.
- Garantia de jogo sem internet. Pode funcionar pelo `npm start`, mas não é uma promessa.
- Domínio próprio, que tem custo.
- Página de portfólio, tratada como projeto separado.

## Further Notes

- **Substitui, do PRD #1:** a exclusão de "jogo pela internet" e de "várias partidas simultâneas", o jogo só em rede local (história 56), a edição do arquivo de Cartas pelo Anfitrião (história 57) e os controles só por `localhost`. Também muda a remoção de cadastro, que só valia antes do início.
- **Cota gratuita conferida em 2027-01-01:** 100 mil requisições, 13.000 GB-s e 100 mil linhas gravadas por dia, renovadas às 21h de Brasília. São cerca de 28 horas de Sala por dia, somando todas, no pior caso, em que nenhuma hiberna. Com hibernação, a estimativa é de 100 a 200 horas. A entrega 3 mede o consumo real.
- **Padrões propostos, não discutidos um a um:** limites de tentativas e de criação de Salas.
