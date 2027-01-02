# Bico Calado

Jogo de adivinhação por mímica para um grupo de amigos reunido no mesmo lugar, em que cada pessoa participa pelo próprio celular.

## Language

**Sala** (`Room`):
Espaço de um grupo, criado por um Anfitrião, onde os Jogadores entram por um código. Nela acontece uma Partida por vez, e as Revanches continuam na mesma Sala.
_Avoid_: Lobby, sessão, jogo

**Jogador** (`Player`):
Pessoa que se cadastrou para jogar. Pertence a no máximo uma Equipe e, enquanto não tiver uma, só assiste. No Modo infinito não há Equipes, e todos jogam.
_Avoid_: Participante, usuário

**Personagem** (`Character`):
Figura que representa o Jogador, única na Sala. Ele recebe uma ao entrar e pode trocá-la antes do início. Não muda as regras.
_Avoid_: Avatar, boneco

**Equipe** (`Team`):
Grupo de dois ou mais Jogadores que avança junto no Tabuleiro durante toda a Partida. Dupla e trio são apenas tamanhos de Equipe.
_Avoid_: Dupla (como conceito), time, grupo

**Partida** (`Match`):
Disputa completa, da preparação até uma Equipe alcançar a chegada ou o Anfitrião encerrá-la.

**Modo infinito** (`EndlessMode`):
Partida sem Equipes, Tabuleiro nem vencedor, em que os Jogadores se revezam como Atuante, todos podem adivinhar e só o Anfitrião encerra.
_Avoid_: Modo livre, treino

**Turno** (`Turn`):
Vez de uma Equipe, do Dado de categoria (ou da Carta, com uma Categoria só) até o Peão parar ou o erro ser marcado. No Modo infinito, é a vez de um Jogador e termina na marcação do resultado. Um "Todos jogam" acontece dentro do Turno da Equipe que caiu na Casa.
_Avoid_: Rodada, jogada

**Atuante** (`Performer`):
Jogador que faz a mímica no turno da sua Equipe e o único que pode ver a Carta antes da marcação do resultado. O papel se reveza entre os Jogadores da Equipe.
_Avoid_: Desenhista, mímico, ator

**Tabuleiro** (`Board`):
Trilha de Casas que as Equipes percorrem da largada à chegada. Vence a primeira Equipe a chegar ao fim.
_Avoid_: Placar, mapa (é só o desenho da trilha)

**Mapa** (`BoardMap`):
Desenho da trilha do Tabuleiro em uma Partida. O jogo começa só com a Estrada; quando houver outros, cada Partida sorteia um. Não muda as regras, as Casas especiais nem o Tema.
_Avoid_: Cenário, fase, pista

**Casa** (`Space`):
Posição do Tabuleiro onde um Peão pode estar. Não define a Categoria da carta.
_Avoid_: Quadrado, célula

**Peão** (`Pawn`):
Marcador da posição de uma Equipe no Tabuleiro, formado pelos Personagens dos seus Jogadores juntos.
_Avoid_: Peça, ficha

**Categoria** (`Category`):
Tipo de palavra que a carta pede, sorteado no Dado de categoria no início do turno. Cada Partida usa de uma a seis, que o Anfitrião escolhe entre as disponíveis: Pessoa ou animal, Objeto, Ação, Abstrato, Lazer, Famosos (personagens da ficção e pessoas reais) e Mix, além das criadas pelo Assistente para a Sala.
_Avoid_: Tema (reservado à ambientação visual do jogo)

**Dado de categoria** (`CategoryRoll`):
Lançamento que abre o turno e define a Categoria da carta. Não existe quando a Partida usa uma Categoria só: o Turno já começa na Carta.

**Dado de movimento** (`MovementRoll`):
Lançamento feito só depois de um acerto, que define quantas Casas o Peão avança.

**Dado físico** (`PhysicalDice`):
Modo em que os lançamentos são feitos com um dado real na mesa e o resultado é informado no jogo.

**Carta** (`Card`):
Palavra ou expressão de uma Categoria que o Atuante precisa fazer a Equipe adivinhar.
_Avoid_: Palavra

**Dificuldade** (`Difficulty`):
Nível de uma Carta: Fácil, Média ou Difícil. O Anfitrião escolhe na preparação qual nível sai na Partida, ou Misturado para todos.
_Avoid_: Categoria Difícil (nome antigo da Categoria Abstrato)

**Casa especial** (`SpecialSpace`):
Casa com efeito próprio sobre a Equipe que cai nela: "avance 2", "volte 2" ou "todos jogam".
_Avoid_: Casa bônus, armadilha

**Todos jogam** (`AllPlay`):
Desafio aberto por uma Casa especial: um Atuante da Equipe que caiu nela faz a mímica, os Jogadores de todas as Equipes podem adivinhar e só a Equipe que acertar primeiro avança.
"Desafio" sozinho só é usado como forma curta deste termo.
_Avoid_: Rodada geral

**Botão de resposta** (`Buzzer`):
Botão no celular de quem pode adivinhar, que dá a palavra ao primeiro Jogador que o apertar. Substitui o tempo no "Todos jogam" e no Modo infinito, e pode ser desligado pelo Anfitrião.
_Avoid_: Campainha, buzzer (em português)

**Anfitrião** (`Host`):
Quem criou a Sala e controla a Partida: configura, inicia e corrige resultados, pela Tela compartilhada ou pelo próprio celular. Também pode ser Jogador.
_Avoid_: Administrador, mestre, juiz

**Assistente** (`Assistant`):
Bot com quem o Anfitrião conversa na preparação e que propõe configurações e Categorias novas para a Sala. Nada vale até o Anfitrião aplicar.
_Avoid_: Bot, IA, apresentador

**Ausente** (`Absent`):
Jogador que o Anfitrião marcou como fora do jogo por enquanto. Mantém o lugar na Equipe, mas o revezamento não o chama como Atuante até o Anfitrião desfazer a marcação.
_Avoid_: Desconectado (é o celular, não o Jogador), removido, sem Equipe

**Revanche** (`Rematch`):
Nova Partida preparada depois que a anterior terminou, com os mesmos Jogadores, Equipes e configurações, que ainda podem mudar. As Cartas já usadas não voltam.
_Avoid_: Começar do zero (apaga também os Jogadores e as Cartas usadas), reinício

**Baralho** (`Deck`):
Conjunto de todas as Cartas, separadas por Categoria. Uma Carta só se repete depois que saírem todas as da sua Categoria que a Dificuldade da Partida permite.
_Avoid_: Lista de palavras

**Escolha livre** (`FreeChoice`):
Modo de preparação em que cada Jogador escolhe a própria Equipe, no lugar do sorteio feito pelo Anfitrião.

**Tema** (`Theme`):
Ambientação visual da Sala, escolhida pelo Anfitrião na preparação: Teatro, Brinquedo ou Cartaz. Muda a cena e as cores das telas, nunca as regras nem as cores das Equipes e das Categorias.
_Avoid_: Cenário (é só a cena do Tabuleiro), estilo, aparência

**Tela compartilhada** (`SharedScreen`):
Tela à vista de todos, em geral a do notebook, com o Tabuleiro, o tempo e a vez. Tem todos os controles do Anfitrião; o celular dele tem só os essenciais.
_Avoid_: TV (é só um espelho), tela do Anfitrião
