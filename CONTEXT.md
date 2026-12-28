# Imagem & Ação

Jogo de adivinhação por mímica para um grupo de amigos reunido no mesmo lugar, em que cada pessoa participa pelo próprio celular.

## Language

**Jogador** (`Player`):
Pessoa que se cadastrou para jogar. Pertence a no máximo uma Equipe e, enquanto não tiver uma, só assiste.
_Avoid_: Participante, usuário

**Equipe** (`Team`):
Grupo de dois ou mais Jogadores que avança junto no Tabuleiro durante toda a Partida. Dupla e trio são apenas tamanhos de Equipe.
_Avoid_: Dupla (como conceito), time, grupo

**Partida** (`Match`):
Disputa completa, da preparação até uma Equipe alcançar a chegada ou o Anfitrião encerrá-la.

**Turno** (`Turn`):
Vez de uma Equipe, do Dado de categoria até o Peão parar ou o erro ser marcado. Um "Todos jogam" acontece dentro do Turno da Equipe que caiu na Casa.
_Avoid_: Rodada, jogada

**Atuante** (`Performer`):
Jogador que faz a mímica no turno da sua Equipe e o único que pode ver a Carta antes da marcação do resultado. O papel se reveza entre os Jogadores da Equipe.
_Avoid_: Desenhista, mímico, ator

**Tabuleiro** (`Board`):
Trilha de Casas que as Equipes percorrem da largada à chegada. Vence a primeira Equipe a chegar ao fim.
_Avoid_: Mapa, placar

**Casa** (`Space`):
Posição do Tabuleiro onde um Peão pode estar. Não define a Categoria da carta.
_Avoid_: Quadrado, célula

**Peão** (`Pawn`):
Marcador da posição de uma Equipe no Tabuleiro.
_Avoid_: Peça, ficha

**Categoria** (`Category`):
Tipo de palavra que a carta pede, sorteado no Dado de categoria no início do turno. São seis, na ordem do dado: Pessoa ou animal, Objeto, Ação, Difícil, Lazer e Mix.
_Avoid_: Tema (reservado à ambientação visual do jogo)

**Dado de categoria** (`CategoryRoll`):
Lançamento que abre o turno e define a Categoria da carta.

**Dado de movimento** (`MovementRoll`):
Lançamento feito só depois de um acerto, que define quantas Casas o Peão avança.

**Dado físico** (`PhysicalDice`):
Modo em que os lançamentos são feitos com um dado real na mesa e o resultado é informado no jogo.

**Carta** (`Card`):
Palavra ou expressão de uma Categoria que o Atuante precisa fazer a Equipe adivinhar.
_Avoid_: Palavra

**Casa especial** (`SpecialSpace`):
Casa com efeito próprio sobre a Equipe que cai nela: "avance 2", "volte 2" ou "todos jogam".
_Avoid_: Casa bônus, armadilha

**Todos jogam** (`AllPlay`):
Desafio aberto por uma Casa especial: um Atuante da Equipe que caiu nela faz a mímica, os Jogadores de todas as Equipes podem adivinhar e só a Equipe que acertar primeiro avança.
"Desafio" sozinho só é usado como forma curta deste termo.
_Avoid_: Rodada geral

**Anfitrião** (`Host`):
Quem controla a tela compartilhada: configura e inicia a partida e corrige resultados. Também pode ser Jogador, pelo próprio celular.
_Avoid_: Administrador, mestre, juiz
