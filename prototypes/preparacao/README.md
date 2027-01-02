# Protótipo da Preparação na Tela compartilhada

Página descartável da issue #36, com a tela em que o grupo entra e o Anfitrião configura a Partida. Será apagada quando a tela real estiver pronta.

## Como abrir

Abra o `index.html` no navegador, sem servidor. A barra de baixo troca a variação e o estado, e o endereço guarda a escolha, com o Tema: `index.html#passos/sorteadas/teatro`.

**Pietro escolheu a C: Passos**, que abre primeiro. As outras duas ficam para comparar.

- **A: Palco.** O grupo no palco, com as configurações em uma faixa embaixo.
- **B: Painel.** Entrada, Jogadores e configurações lado a lado, sempre à vista.
- **C: Passos.** Uma coisa por vez: entrar, Equipes, regras e iniciar.

Os botões funcionam, com dados falsos: dá para sortear, escolher de 1 a 6 Categorias, mudar o Tema e tocar em um Jogador para movê-lo ou removê-lo. "+1 Jogador" simula alguém entrando.

## O que é falso

- Os QR codes são desenhos e não abrem nada. O endereço é um exemplo.
- "Comida de boteco" é um exemplo de Categoria criada pelo Assistente, que tem protótipo próprio (#37).
- Famosos já aparece no lugar de Mix, como ficará quando as Cartas forem aprovadas.
- No estado "Muitas", as Categorias a mais são só para encher a tela: acima de 8, "Regras" mostra as escolhidas e o botão "Ver todas".
- O nome e o símbolo do jogo são um espaço reservado, porque o nome ainda vai mudar.

As cores, as letras e as figuras vêm de `../identidade-visual/`, onde estão as licenças. Aquela pasta só pode ser apagada depois desta. As imagens `cena-*.webp` foram feitas com os mesmos modelos de `../figuras/`, com o palco vazio.
