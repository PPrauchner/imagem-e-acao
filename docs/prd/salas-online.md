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
14. Como Anfitrião, quero um "link do Anfitrião", para retomar o controle em outro aparelho se o notebook falhar.
15. Como Anfitrião, quero que esse link só apareça quando eu pedir, para ninguém copiá-lo da Tela compartilhada.
16. Como Anfitrião, quero remover um cadastro errado, para lidar com quem entrou por engano.
17. Como Jogador, quero que meu nome seja apagado com a Sala, para não deixar dados guardados.

### Continuidade

18. Como Jogador, quero voltar ao meu lugar ao reabrir a página, para um celular bloqueado não me tirar do jogo.
19. Como Jogador, quero que a página se reconecte sozinha, para não precisar recarregá-la.
20. Como Anfitrião, quero que a Partida sobreviva se eu fechar o notebook, para continuar depois.
21. Como Atuante, quero que o tempo continue correto mesmo se todos se desconectarem por um momento, para o Turno não se perder.
22. Como Anfitrião, quero jogar várias Partidas na mesma Sala, para fazer a Revanche sem novo cadastro.
23. Como grupo, queremos que a Sala seja apagada depois de 6 horas sem uso, para não sobrar nada guardado.
24. Como Jogador, quero que a tela do celular não apague enquanto jogo, para não perder minha vez.

### Operação

25. Como mantenedor, quero que a hospedagem custe zero, para manter o jogo no ar.
26. Como visitante, quero um aviso claro quando o limite diário acabar, para saber que o jogo volta mais tarde.
27. Como mantenedor, quero rodar o mesmo servidor no notebook com `npm start`, para desenvolver e testar sem publicar.
28. Como mantenedor, quero publicar com um comando, para entregar mudanças sem passos manuais.

## Implementation Decisions

- **Hospedagem:** Worker da Cloudflare, no plano gratuito, com um Durable Object por Sala. As páginas são arquivos estáticos do mesmo Worker, que não consomem a cota de requisições.
- **Conexão:** WebSocket no lugar de Server-Sent Events e das ações por HTTP. A conexão precisa permitir que a Sala hiberne; sem isso, ela consome a cota de tempo enquanto houver alguém conectado.
- **O que se mantém:** o servidor é a única fonte da verdade e monta uma visão por destinatário. A Carta não é enviada a mais ninguém antes da marcação. Cada conexão recebe primeiro o estado completo. Cada ação leva o Turno e a fase em que o botão foi desenhado.
- **Jogo:** as regras não mudam neste PRD. O módulo já não conhece rede, disco nem relógio e é reaproveitado. O limite de 16 Jogadores é a única regra nova.
- **Baralho:** as Cartas vão junto na publicação. O Anfitrião deixa de editar o arquivo; quem mantém o projeto edita e publica.
- **Gravação:** o estado é salvo no armazenamento da própria Sala a cada ação aceita. A escolha entre "Continuar" e "Começar do zero" ao abrir deixa de existir, porque a Sala nunca para; "Começar do zero" continua como ação do Anfitrião.
- **Tempo:** o fim do tempo e a expiração são alarmes agendados da Sala, que disparam mesmo sem ninguém conectado.
- **Código da Sala:** 4 letras, sem as que se confundem. Nunca coincide com o de uma Sala ativa. Há limite de tentativas e de criação de Salas por origem, para dificultar adivinhação e abuso.
- **Anfitrião:** ao criar a Sala, o navegador recebe uma chave secreta longa, diferente do código. Ela substitui a exigência de `localhost`. O link do Anfitrião carrega essa chave.
- **Expiração:** 6 horas sem nenhuma ação apagam Jogadores, Partida e Cartas usadas.
- **Tela acesa:** com HTTPS, a página pode pedir para manter a tela ligada. Onde não houver suporte, continua o pedido para aumentar o tempo de bloqueio.
- **Dependência:** o `wrangler` é a primeira dependência npm, só de desenvolvimento. O código do jogo continua sem dependências. A restrição do projeto sobre isso é atualizada na mesma entrega.
- **Saída do servidor Node:** ele só é removido depois que o novo passar por uma noite de jogo real. Até lá, não recebe funcionalidades novas.

### Ordem de entrega

1. **Prova de conexão:** uma Sala mínima publicada, com celulares reais, incluindo iPhone. Verificar entrada por Wi-Fi e dados móveis, volta após bloquear a tela, hibernação e `npm start` atendendo celulares na rede local. Se falhar, a decisão do ADR 0001 é reavaliada antes de continuar.
2. Criar Sala, entrar por código, link e QR code.
3. Partida completa no novo servidor, com sigilo da Carta e tempo.
4. Reconexão, link do Anfitrião e expiração.
5. Limites, avisos de cota e publicação com um comando.
6. Noite de jogo real e remoção do servidor Node.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma sequência de ações, qual estado ou visão resulta.
- **Ponto de teste 1, o Jogo:** já existe e permanece igual. Ganha só o limite de 16 Jogadores.
- **Ponto de teste 2, o servidor em execução:** já existe, com clientes simulados conectados de verdade. Passa a rodar contra o Worker local. Cobre sigilo da Carta, isolamento entre Salas, controle do Anfitrião pela chave, reconexão, fim do tempo, expiração e ações atrasadas. As durações são configuráveis nos testes.
- Os testes atuais do servidor são a referência e são portados, não descartados.
- Celulares reais continuam verificados à mão.

## Out of Scope

- Jogar à distância, com vídeo ou voz.
- Jogar só com celulares, sem Tela compartilhada.
- Contas, senhas, lista pública de Salas e histórico.
- Garantia de jogo sem internet. Pode funcionar pelo `npm start`, mas não é uma promessa.
- Domínio próprio, que tem custo.
- Página de portfólio, tratada como projeto separado.

## Further Notes

- **Substitui, do PRD #1:** a exclusão de "jogo pela internet" e de "várias partidas simultâneas", o jogo só em rede local (história 56), a edição do arquivo de Cartas pelo Anfitrião (história 57) e os controles só por `localhost`.
- **Cota gratuita conferida em 2027-01-01:** 100 mil requisições, 13.000 GB-s e 100 mil linhas gravadas por dia, renovadas às 21h de Brasília. A estimativa é de cerca de 28 horas de Sala ativa por dia, somando todas; a prova de conexão deve medir o consumo real.
- **Padrões propostos, não discutidos um a um:** limites de tentativas e de criação de Salas, e link do Anfitrião oculto até ser pedido.
