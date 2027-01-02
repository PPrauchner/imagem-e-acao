# Imagem & Ação

Jogo de adivinhação por mímica para um grupo de amigos reunido no mesmo lugar. Cada grupo joga na sua **Sala**: uma tela à vista de todos, em geral a do notebook, mostra o Tabuleiro, o tempo e a vez, e cada Jogador participa pelo navegador do próprio celular.

- O jogo sorteia as Equipes, conta o tempo, lança os dados e move os Peões.
- A Carta aparece só no celular de quem faz a mímica, até o resultado ser marcado.
- Os celulares não instalam nada nem criam conta: basta ler o QR code e digitar um nome.
- A Partida fica gravada na Sala e continua mesmo se todas as telas forem fechadas.

O jogo está sendo preparado para ser publicado na internet. Por enquanto, ele roda no seu computador, com `npm start`, para desenvolver e testar. Para uma noite de jogo sem internet, use a [versão em rede local](#jogar-sem-internet).

## Como rodar

### Você vai precisar de

- Um computador com [Node.js](https://nodejs.org/) 24 ou mais novo. Confira com `node --version`.
- Pelo menos 4 Jogadores, cada um com um celular.
- Uma rede Wi-Fi que ligue o computador e os celulares.
- Internet no computador, para instalar as dependências.

### Passo a passo

1. Baixe o projeto. Sem o Git, use **Code > Download ZIP** no GitHub e extraia o arquivo.

   ```sh
   git clone https://github.com/PPrauchner/imagem-e-acao.git
   cd imagem-e-acao
   ```

2. Instale as dependências, só na primeira vez, e inicie o jogo:

   ```sh
   npm install
   npm start
   ```

   O terminal mostra os endereços, e o navegador abre o início:

   ```text
   Neste computador: http://localhost:4747/
   No celular, no mesmo Wi-Fi, leia o QR code da Sala ou abra:
     http://192.168.0.10:4747/  (Wi-Fi)
   Para fechar o jogo, aperte Ctrl+C.
   ```

   Se o Windows perguntar se o `workerd` ou o Node.js pode acessar a rede, permita.

3. No computador, clique em **Criar sala**. A página vira a tela compartilhada dessa Sala.

4. Em cada celular, conectado ao mesmo Wi-Fi, leia o QR code da tela compartilhada. Sem a câmera, abra o endereço mostrado ou digite no início o código de 4 letras da Sala. Depois, digite o nome e toque em **Entrar**.

5. Na tela compartilhada, clique em **Ativar som** para ouvir o alarme do fim do tempo. Os navegadores bloqueiam o som até alguém clicar.

6. Clique em **Sortear Equipes** e depois em **Iniciar Partida**.

Para usar uma TV, espelhe nela a tela do notebook. Para fechar o jogo, aperte `Ctrl+C` no terminal.

> [!TIP]
> Aumente o tempo de bloqueio da tela dos celulares para 10 minutos ou mais, para ela não apagar no meio da Partida.

### Jogar sem internet

A última versão com servidor próprio na rede local, já usada em uma noite de jogo real, está na tag `rede-local-final`. Ela não precisa de internet nem de `npm install`, só do Node.js. Com o projeto baixado pelo Git:

```sh
git switch --detach rede-local-final
npm start
```

Sem o Git, baixe o ZIP da tag `rede-local-final` no GitHub. As instruções dessa versão estão no `README.md` dela. Para voltar à versão atual, rode `git switch main`.

Feche uma versão antes de abrir a outra, porque as duas usam a porta 4747.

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

O **Anfitrião** controla a tela compartilhada e também pode jogar pelo próprio celular. Os controles funcionam no navegador em que a Sala foi criada e nos aparelhos que receberem a chave dela.

Na preparação, **Guardar no celular** mostra por 15 segundos um QR code que leva o controle da Sala para o celular do Anfitrião. Se o computador falhar, ele abre a tela compartilhada em outro aparelho pelo celular, em **Controle da Sala guardado neste celular**.

O celular que tem a chave também mostra **Controles** na página do Jogador, com o essencial: iniciar, marcar o resultado, corrigir, pular a vez, marcar ausência, encerrar e Revanche. A tela compartilhada continua com todos os controles.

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
- Salve o arquivo em UTF-8 e reinicie o jogo.

Se uma Categoria faltar ou estiver vazia, o jogo não abre e o terminal diz qual é:

```text
O jogo não pode abrir. Categoria ausente em cartas.md: Lazer
```

Uma Carta só se repete depois que todas as da Categoria tiverem saído.

## Partida gravada

Cada Sala grava a própria Partida a cada ação. No computador, as Salas ficam na pasta `.wrangler/`, que o Git ignora.

- **Continuar:** se o jogo for fechado, rode `npm start` de novo. As telas abertas se reconectam sozinhas; se fechou alguma, abra o início no mesmo navegador e escolha a Sala em **Voltar à Sala**. O tempo de um Turno não para enquanto o jogo está fechado.
- **Começar do zero:** a qualquer momento, clique em **Encerrar ou começar do zero**. A Sala e o código continuam, mas isso apaga Jogadores, Equipes, configurações e o registro das Cartas já usadas, e todos precisam entrar de novo.
- **Prazo:** depois de 6 horas sem nenhuma ação, a Sala é apagada com tudo o que guarda. O painel do Anfitrião mostra o horário.

## Como publicar

Quem mantém o projeto publica o jogo na Cloudflare, no plano gratuito. O endereço oficial ainda não existe: ele sai com a primeira publicação, no formato `https://<nome>.<conta>.workers.dev`.

Só na primeira vez:

1. Crie uma conta na [Cloudflare](https://dash.cloudflare.com/sign-up) e entre nela pelo terminal:

   ```sh
   node node_modules/wrangler/bin/wrangler.js login
   ```

2. Escolha o nome definitivo do Worker, em `name`, no `wrangler.jsonc`. Ele aparece no endereço, e mudá-lo depois faz os navegadores perderem o lugar nas Salas.

Para publicar, inclusive depois de editar as Cartas:

```sh
npm run publicar
```

O comando roda os testes e só publica se todos passarem. Ele publica os arquivos como estão na pasta, então confira antes se você está na versão certa. Para conferir tudo sem publicar, use `npm run publicar -- --dry-run`.

Dá para publicar com Salas abertas. As telas se reconectam e se recarregam sozinhas, e a Partida continua. Na Tela compartilhada, clique em **Ativar som** de novo.

A exceção é uma mudança no formato do que a Sala grava, marcada em `STATE_FORMAT`, em [`src/server/room.js`](src/server/room.js). Nesse caso, as Salas abertas são encerradas, e as telas mostram "O jogo foi atualizado. Crie uma nova Sala".

## Problemas comuns

### O celular não abre o endereço

Confira, nesta ordem:

1. **Mesma rede:** o celular está no mesmo Wi-Fi do computador, e não nos dados móveis? Alguns celulares trocam sozinhos quando o Wi-Fi não tem internet.
2. **Endereço certo:** digite `http://`, e não `https://`, e inclua `:4747`. Não use `localhost` no celular.
3. **Outro endereço:** se o computador tiver mais de uma rede, o QR code usa a primeira da lista do terminal. Para usar outra, abra no computador o endereço dela, como `http://10.0.0.5:4747/`, e crie a Sala por ele.
4. **Firewall do Windows:** em **Permitir um aplicativo pelo Firewall do Windows**, libere o `workerd` e o Node.js para o tipo da sua rede, privada ou pública.
5. **Isolamento da rede:** redes de convidados, de hotéis e de empresas podem impedir que os aparelhos se enxerguem. Use outra rede ou o roteador de um celular.

### O terminal mostra "Sem rede", ou o computador mudou de rede

Conecte o computador ao Wi-Fi, feche o jogo com `Ctrl+C` e rode `npm start` de novo. O endereço do QR code é lido na abertura.

### A porta 4747 já está em uso

Provavelmente o jogo já está aberto em outro terminal. Feche-o com `Ctrl+C` e tente de novo. No Windows, este comando mostra, na última coluna, o número do processo que usa a porta:

```sh
netstat -ano | findstr :4747
```

A porta é fixa e não há opção para trocá-la na linha de comando. Se outro programa precisar dela, altere `PORT` em [`src/main.js`](src/main.js).

### O navegador não abriu sozinho

Abra `http://localhost:4747/` no computador que roda o jogo.

### Os controles do Anfitrião não funcionam

Use o mesmo navegador e o mesmo endereço em que a Sala foi criada, porque é nele que fica a chave do controle. Uma Sala criada em `http://localhost:4747/` não é controlada por `http://192.168.0.10:4747/`. Se a chave se perdeu e ninguém a guardou no celular, crie outra Sala.

### O celular pede o nome de novo

Isso acontece se o endereço do computador mudar ou se os dados do navegador forem apagados. Digite o mesmo nome, toque em **Entrar** e depois em **Sou eu** para recuperar o lugar.

## Desenvolvimento

O servidor é um Worker da Cloudflare, com um Durable Object por Sala, e as páginas usam HTML, CSS e JavaScript, sem framework nem etapa de build. O `npm start` roda no computador, pelo `wrangler`, o mesmo Worker que será publicado. O `wrangler` é a única dependência, só para desenvolver e publicar.

Os testes usam o executor nativo do Node, e parte deles roda contra o Worker. Eles também exigem `npm install`:

```sh
npm test
```

```text
cartas.md        Cartas de cada Categoria
src/
  main.js        Ponto de entrada do npm start
  worker.js      Ponto de entrada do servidor
  game/          Regras do jogo, sem rede nem disco
  server/        A Sala: ações, visões, tempo e gravação
public/
  home/          Início: criar uma Sala ou entrar nela
  shared/        Tela compartilhada
  player/        Página do Jogador, no celular
  common/        O que as duas páginas usam
test/            Testes automatizados
docs/            PRD e registros do planejamento
```

- [`CONTEXT.md`](CONTEXT.md): glossário com os termos do jogo e seus nomes no código.
- [PRD do jogo](docs/prd/imagem-e-acao-app.md): escopo e regras detalhadas.
- [PRD das Salas](docs/prd/salas-online.md) e [ADR 0001](docs/adr/0001-salas-na-cloudflare.md): arquitetura do servidor.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
