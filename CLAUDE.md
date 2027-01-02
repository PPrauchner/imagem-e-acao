# Imagem & Ação

Jogo de mímica em Salas: cada grupo cria a sua, com uma tela compartilhada à vista de todos, e
cada Jogador participa pelo navegador do celular.

## Stack

- Worker da Cloudflare, com um Durable Object por Sala (ADR 0001).
- Node 24 ou mais novo para desenvolver, ES modules, sem etapa de build. A única dependência npm
  é o `wrangler`, para desenvolver e publicar.
- Páginas em HTML, CSS e JavaScript, sem framework.
- Atualizações por WebSocket; ações por HTTP.

## Comandos

- `npm start`: roda o Worker no notebook, na porta 4747, aberto à rede local, e abre o início.
- `npm test`: roda os testes com o executor nativo do Node, parte deles contra o Worker.
- `npm run publicar`: roda os testes e, se passarem, publica o Worker. Só Pietro publica.

Todos exigem `npm install`. Não há lint nem CI. A versão antiga, com servidor Node na rede
local e sem dependências, está na tag `rede-local-final`.

## Estrutura

- `src/game/`: regras do jogo. Recebem estado e ação e devolvem o novo estado, sem
  conhecer rede, disco nem relógio.
- `src/worker.js`: recebe cada requisição e a entrega à Sala dela.
- `src/server/`: a Sala, com ações, tempo, gravação e a visão de cada destinatário.
- `src/main.js`: o `npm start`.
- `src/deck.js`: lê `cartas.md` e sorteia as Cartas.
- `public/home/`: início, para criar uma Sala ou entrar nela.
- `public/shared/`: tela compartilhada.
- `public/player/`: página do Jogador, no celular.
- `public/common/`: o que as páginas de uma Sala usam.
- `test/`: testes do jogo, do servidor e de módulos das páginas.

O estado do jogo contém segredos (a Carta e os tokens) e nunca sai inteiro do
servidor: cada cliente recebe só a sua visão, montada em `src/server/view.js`.

## Convenções

- Código e identificadores em inglês; documentação, textos de tela e commits em português.
- Commits no formato Conventional Commits, com escopos como `game`, `server` e `pages`.
- Mudanças entram na `main` por Pull Request.

## Documentação

- `CONTEXT.md`: glossário. Use os termos dele no código e nos textos.
- `docs/prd/imagem-e-acao-app.md`: escopo e regras detalhadas.
- `docs/prd/salas-online.md`: as Salas e a arquitetura do servidor.
- `docs/adr/`: decisões de arquitetura, quando houver.

## Agent skills

### Issue tracker

Issues e PRDs ficam no GitHub Issues. Veja `docs/agents/issue-tracker.md`.

### Triage labels

Cinco labels de estado, com os nomes padrão. Veja `docs/agents/triage-labels.md`.

### Domain docs

Contexto único: um `CONTEXT.md` na raiz. Veja `docs/agents/domain.md`.
