# Grill: documentação e regras de trabalho do projeto

Data: 2027-01-01

**P:** O que é um Jogador "Ausente"? Proposta: quem o Anfitrião marcou como fora por enquanto. Celular desconectado e Jogador sem Equipe são outras coisas.

**R:** É essa a fronteira.

**P:** Registrar no glossário Revanche, Baralho, Escolha livre e Tela compartilhada? Revanche mantém o grupo e as Cartas usadas; começar do zero apaga tudo.

**R:** Registrar os quatro como propostos.

**P:** O que não pode mudar no projeto? Sete restrições propostas, com o formato do `partida.json` livre para mudar.

**R:** As sete valem, e o `partida.json` pode mudar.

**P:** Como dividir o trabalho? Proposta: um commit por camada, com o teste junto do código, e issue quebrada em sub-tarefas quando atravessa as três camadas.

**R:** Sim.

**P:** Organizar os logs de grill em pastas, com um README de regras? Recomendação: não, por haver só um log.

**R:** Com README.

**P:** Criar as labels `needs-triage`, `needs-info` e `ready-for-human`? A prioridade viria do board, que ainda não existe.

**R:** Sim. Excluir também `pessoa-1` e `pessoa-2`.

Nenhum ADR foi criado: as decisões de arquitetura e seus motivos já estão no PRD.

## Restrições, como ficaram

Não pode mudar:

- Sem dependências npm e sem etapa de build: quem baixa o projeto só roda `npm start`.
- Funciona sem internet: fontes, ícones, sons e QR code são locais.
- Até o resultado ser marcado, o servidor só envia a Carta ao Atuante. Esconder na tela não basta.
- A porta é fixa (4747): o navegador guarda a identidade por endereço, e mudá-la faz todos perderem o lugar.
- Os controles do Anfitrião só são aceitos de `localhost`, no notebook.
- `src/game/` não conhece rede, disco nem relógio: a sorte e o horário vêm de fora.
- Não acrescentar Cartas do jogo oficial sem perguntar.

Pode mudar:

- Posições das Casas especiais, tempos por Carta e tamanhos do Tabuleiro.
- Formato do `partida.json`, sem compatibilidade com Partidas salvas por versões anteriores.

Comando de teste: `npm test`. Não há comando de setup.

## Divisão do trabalho, como ficou

- Camadas: `src/game` (escopo `game`), `src/server` (escopo `server`) e `public/` inteiro (escopo `pages`).
- Um commit por camada, na ordem `game`, `server`, `pages`. O teste entra no commit do código que ele testa.
- Issue de uma ou duas camadas: implementar direto, mesmo criando um arquivo de teste novo.
- Issue que atravessa as três: uma sub-tarefa por camada, na mesma ordem.
