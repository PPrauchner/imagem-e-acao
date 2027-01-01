# Imagem & Ação

Jogo de mímica em rede local. O notebook do Anfitrião é o servidor e mostra a tela
compartilhada; cada Jogador participa pelo navegador do celular.

## Stack

- Node 24 ou mais novo, ES modules, sem dependências npm e sem etapa de build.
- Páginas em HTML, CSS e JavaScript, sem framework.
- Atualizações por Server-Sent Events; ações por HTTP.

## Comandos

- `npm start`: inicia o servidor na porta 4747 e abre a tela compartilhada.
- `npm test`: roda os testes com o executor nativo do Node. Exige `npm install`, porque parte
  deles roda contra o servidor das Salas, com o `wrangler`.
- `npm run salas`: inicia o servidor das Salas, em construção, na porta 8787.

O `npm start` não exige `npm install`. Não há lint nem CI.

## Estrutura

- `src/game/`: regras do jogo. Recebem estado e ação e devolvem o novo estado, sem
  conhecer rede, disco nem relógio.
- `src/server/`: HTTP, tempo real, gravação e a visão de cada destinatário.
- `src/deck.js`: lê `cartas.md` e sorteia as Cartas.
- `public/shared/`: tela compartilhada.
- `public/player/`: página do Jogador, no celular.
- `public/common/`: o que as duas páginas usam.
- `test/`: testes do jogo, do servidor e de módulos das páginas.

O estado do jogo contém segredos (a Carta e os tokens) e nunca sai inteiro do
servidor: cada cliente recebe só a sua visão, montada em `src/server/view.js`.

## Convenções

- Código e identificadores em inglês; documentação, textos de tela e commits em português.
- Commits no formato Conventional Commits, com escopos como `game`, `server` e `pages`.
- Mudanças entram na `main` por Pull Request.

## Documentação

- `CONTEXT.md`: glossário. Use os termos dele no código e nos textos.
- `docs/prd/imagem-e-acao-app.md`: escopo, regras detalhadas e arquitetura.
- `docs/adr/`: decisões de arquitetura, quando houver.

## Agent skills

### Issue tracker

Issues e PRDs ficam no GitHub Issues. Veja `docs/agents/issue-tracker.md`.

### Triage labels

Cinco labels de estado, com os nomes padrão. Veja `docs/agents/triage-labels.md`.

### Domain docs

Contexto único: um `CONTEXT.md` na raiz. Veja `docs/agents/domain.md`.
