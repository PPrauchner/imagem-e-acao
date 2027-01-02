# Imagem & Ação

Jogo de adivinhação por mímica para um grupo de amigos reunido no mesmo lugar. Um notebook mostra a tela compartilhada, com o Tabuleiro, o tempo e a vez, e cada Jogador participa pelo navegador do próprio celular.

- O jogo sorteia as Equipes, conta o tempo, lança os dados e move os Peões.
- A Carta aparece só no celular de quem faz a mímica, até o resultado ser marcado.
- Os celulares não instalam nada nem criam conta: basta digitar um nome.
- Tudo funciona na rede local, sem internet.
- A Partida fica gravada e pode continuar se o jogo for fechado.

## Como rodar

### Você vai precisar de

- Um computador com [Node.js](https://nodejs.org/) 24 ou mais novo. Confira com `node --version`.
- Pelo menos 4 Jogadores, cada um com um celular.
- Uma rede Wi-Fi que ligue o computador e os celulares.

### Passo a passo

1. Baixe o projeto. Sem o Git, use **Code > Download ZIP** no GitHub e extraia o arquivo.

   ```sh
   git clone https://github.com/PPrauchner/imagem-e-acao.git
   cd imagem-e-acao
   ```

2. Inicie o jogo. Não é preciso rodar `npm install`, porque o projeto não tem dependências.

   ```sh
   npm start
   ```

   O terminal mostra os endereços, e o navegador abre a tela compartilhada:

   ```text
   Tela compartilhada: http://localhost:4747/tela
   No celular, no mesmo Wi-Fi, abra:
     http://192.168.0.10:4747/  (Wi-Fi)
   Para fechar o jogo, aperte Ctrl+C.
   ```

   Se o Windows perguntar se o Node.js pode acessar a rede, permita.

3. Em cada celular, conectado ao mesmo Wi-Fi, leia o QR code da tela compartilhada ou digite o endereço mostrado. Depois, digite o nome e toque em **Entrar**.

4. Na tela compartilhada, clique em **Ativar som** para ouvir o alarme do fim do tempo. Os navegadores bloqueiam o som até alguém clicar.

5. Clique em **Sortear Equipes** e depois em **Iniciar Partida**.

Para usar uma TV, espelhe nela a tela do notebook. Para fechar o jogo, aperte `Ctrl+C` no terminal.

> [!TIP]
> Aumente o tempo de bloqueio da tela dos celulares para 10 minutos ou mais, para ela não apagar no meio da Partida.

## Como se joga

Vence a primeira **Equipe** cujo **Peão** alcançar ou passar da última **Casa** do **Tabuleiro**.

### O Turno

1. O **Atuante**, Jogador que faz a mímica nesta vez, lança o **Dado de categoria** no celular.
2. A **Carta** aparece só para ele. Antes de começar, ele pode trocá-la uma vez por outra da mesma Categoria.
3. Ele toca em **Iniciar** e faz a mímica, sem falar, fazer sons ou apontar para objetos. São 60 segundos, ou 90 na Categoria Difícil.
4. Se a Equipe adivinhar, ele toca em **Acertaram!**. Se o tempo acabar, ele marca **Acertou** ou **Errou**.
5. A Carta é revelada na tela compartilhada. No acerto, alguém da Equipe lança o **Dado de movimento** e o Peão avança. No erro, ele fica onde está.
6. A vez passa para a próxima Equipe. O papel de Atuante se reveza entre os Jogadores de cada Equipe.

O Dado de categoria define o tipo da Carta:

| Dado | Categoria |
|---|---|
| 1 | Pessoa ou animal |
| 2 | Objeto |
| 3 | Ação |
| 4 | Difícil |
| 5 | Lazer |
| 6 | Mix |

### Casas especiais

- **Avance 2** e **volte 2** movem o Peão mais duas Casas. O efeito não se encadeia: a Casa onde o Peão para depois disso não ativa outro.
- **Todos jogam** abre um desafio na hora. O próximo Atuante da Equipe que caiu na Casa faz a mímica e todas as Equipes podem adivinhar. Só avança a que acertar primeiro.

### O Anfitrião

O **Anfitrião** controla a tela compartilhada e também pode jogar pelo próprio celular. Os controles só funcionam no computador que roda o jogo.

Antes da Partida, ele pode:

- escolher um Tabuleiro de 20, 30 ou 40 Casas (o padrão é 20);
- formar as Equipes por sorteio, em duplas e com um trio se o número for ímpar, ou ligar a **Escolha livre**, em que cada um escolhe a sua no celular;
- ligar o **Dado físico**, para lançar um dado de verdade e informar o número no celular;
- mover Jogadores entre as Equipes ou remover um cadastro.

Para iniciar, são necessárias pelo menos 2 Equipes, todas com 2 Jogadores ou mais, e ninguém pode estar sem Equipe.

Durante a Partida, ele pode:

- marcar o resultado, inclusive encerrar como erro antes do fim do tempo;
- corrigir o último resultado, até o Atuante seguinte tocar em **Iniciar**;
- trocar o Atuante, marcar a ausência de alguém ou pular a vez, em **Alguém saiu?**;
- mover Jogadores ou incluir quem chegou atrasado, entre um Turno e outro;
- remover um cadastro que ainda está sem Equipe;
- encerrar a Partida, sem vencedora.

No fim, **Revanche** volta à preparação com os mesmos Jogadores, Equipes e configurações.

## Como editar as Cartas

As Cartas ficam em [`cartas.md`](cartas.md), que pode ser aberto em qualquer editor de texto. Cada Categoria tem um título e, abaixo dele, as Cartas separadas por vírgula:

```markdown
## P: Pessoa ou animal

Bombeiro, Dentista, Noiva, Pirata

## O: Objeto

Guarda-chuva, Tesoura, Escada
```

- Mantenha as seis Categorias, com os nomes exatamente como estão no arquivo, incluindo acentos e maiúsculas.
- Não use vírgula dentro de uma Carta, porque ela separa uma Carta da outra.
- Não escreva comentários abaixo dos títulos, porque eles viram Cartas.
- Salve o arquivo em UTF-8 e reinicie o jogo. Ele só é lido na abertura.

Se uma Categoria faltar ou estiver vazia, o jogo não abre e o terminal diz qual é:

```text
O jogo não pode abrir. Categoria ausente em cartas.md: Lazer
```

Uma Carta só se repete depois que todas as da Categoria tiverem saído.

## Partida gravada

O jogo grava a Partida em `partida.json`, na raiz do projeto, a cada ação. O Git ignora esse arquivo.

- **Continuar:** rode `npm start` de novo e clique em **Continuar** na tela compartilhada. Se o jogo tiver fechado com o tempo correndo, o Atuante recebe a mesma Carta, com o tempo cheio.
- **Começar do zero:** clique em **Começar do zero** ao reabrir o jogo ou, a qualquer momento, em **Encerrar ou começar do zero**. Isso apaga Jogadores, Equipes, configurações e o registro das Cartas já usadas, e todos precisam entrar de novo.

Se o arquivo estiver ilegível, o jogo o guarda com o nome `partida.json.ilegivel-<número>`, avisa na tela compartilhada e começa do zero.

## Problemas comuns

### O celular não abre o endereço

Confira, nesta ordem:

1. **Mesma rede:** o celular está no mesmo Wi-Fi do computador, e não nos dados móveis? Alguns celulares trocam sozinhos quando o Wi-Fi não tem internet.
2. **Endereço certo:** digite `http://`, e não `https://`, e inclua `:4747`. Não use `localhost` no celular.
3. **Outro endereço:** se o computador tiver mais de uma rede, abra **QR code e controles do Anfitrião** na tela compartilhada e troque o endereço em **Se não abrir, troque o endereço**.
4. **Firewall do Windows:** em **Permitir um aplicativo pelo Firewall do Windows**, libere o Node.js para o tipo da sua rede, privada ou pública.
5. **Isolamento da rede:** redes de convidados, de hotéis e de empresas podem impedir que os aparelhos se enxerguem. Use outra rede ou o roteador de um celular.

### A tela mostra "Sem rede"

Conecte o computador ao Wi-Fi, depois feche e abra o painel **QR code e controles do Anfitrião**.

### A porta 4747 já está em uso

Provavelmente o jogo já está aberto em outro terminal. Feche-o com `Ctrl+C` e tente de novo. No Windows, este comando mostra, na última coluna, o número do processo que usa a porta:

```sh
netstat -ano | findstr :4747
```

A porta é fixa e não há opção para trocá-la na linha de comando. Se outro programa precisar dela, altere `PORT` em [`src/main.js`](src/main.js).

### O navegador não abriu sozinho

Abra `http://localhost:4747/tela` no computador que roda o jogo.

### Os controles do Anfitrião não funcionam

Use a tela compartilhada pelo endereço `http://localhost:4747/tela`, no computador que roda o jogo. Por outro endereço, mesmo `127.0.0.1`, os controles são recusados.

### O celular pede o nome de novo

Isso acontece se o endereço do computador mudar ou se os dados do navegador forem apagados. Digite o mesmo nome, toque em **Entrar** e depois em **Sou eu** para recuperar o lugar.

## Desenvolvimento

O servidor é feito em Node.js com ES modules, e as páginas usam HTML, CSS e JavaScript, sem framework nem etapa de build. Os testes usam o executor nativo do Node. Parte deles roda contra o servidor das Salas, com o `wrangler`, por isso exigem `npm install`; o `npm start` não exige:

```sh
npm install
npm test
```

O servidor das Salas, em que cada grupo joga na sua por um código, está em construção, mas já dá para jogar a Partida inteira nele. Ele roda por um comando separado:

```sh
npm run salas
```

Abra `http://localhost:8787` no computador. Para entrar com um celular do mesmo Wi-Fi, abra o início pelo endereço do computador na rede, como `http://192.168.0.10:8787`, porque o QR code usa o endereço da página.

Na preparação, **Guardar no celular** mostra por 15 segundos um QR code que leva o controle da Sala para o celular do Anfitrião. Se o computador falhar, ele abre a tela compartilhada em outro aparelho pelo celular, em **Controle da Sala guardado neste celular**.

```text
cartas.md        Cartas de cada Categoria
src/
  main.js        Ponto de entrada do npm start
  worker.js      Ponto de entrada do servidor das Salas
  game/          Regras do jogo, sem rede nem disco
  server/        HTTP, atualizações em tempo real e gravação
public/
  home/          Início das Salas
  shared/        Tela compartilhada
  player/        Página do Jogador, no celular
  common/        O que as duas páginas usam
test/            Testes automatizados
docs/            PRD e registros do planejamento
```

- [`CONTEXT.md`](CONTEXT.md): glossário com os termos do jogo e seus nomes no código.
- [PRD](docs/prd/imagem-e-acao-app.md): escopo, regras detalhadas e arquitetura.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
