# PRD: Assistente

Os termos com inicial maiúscula (Assistente, Anfitrião, Categoria...) estão definidos em `CONTEXT.md`.

## Problem Statement

Com mais modos e configurações, montar uma Partida que combine com o grupo exige conhecer cada opção. E ninguém consegue jogar com assuntos próprios, como filmes dos anos 90, porque as Cartas vêm prontas.

## Solution

Na preparação, o Anfitrião conversa com o Assistente e descreve o que quer: "somos 8, tem duas crianças, queremos algo rápido e sobre filmes". O Assistente devolve uma proposta de configurações e, se for o caso, Categorias novas com Cartas. O Anfitrião aplica, pede ajustes ou ignora. Tudo o que ele propõe também pode ser configurado à mão, menos a criação de Cartas.

## User Stories

### Conversa

1. Como Anfitrião, quero descrever o grupo com minhas palavras, para não estudar as opções.
2. Como Anfitrião, quero receber uma proposta pronta, para aplicar com um toque.
3. Como Anfitrião, quero ver o que muda em relação ao que está configurado, para decidir com clareza.
4. Como Anfitrião, quero pedir ajustes na proposta, para chegar ao que imaginei.
5. Como Anfitrião, quero que nada mude antes de eu aplicar, para testar ideias sem medo.
6. Como Anfitrião, quero ajustar à mão uma proposta já aplicada, para corrigir um detalhe.
7. Como Anfitrião, quero ouvir "ainda não dá" com a opção mais próxima quando pedir uma regra que não existe, para entender o limite.
8. Como Anfitrião, quero que só eu converse com o Assistente, para ninguém mudar a Partida pelo celular.

### Categorias novas

9. Como Anfitrião, quero pedir uma Categoria sobre qualquer assunto, para jogar com o que o grupo gosta.
10. Como Anfitrião, quero que ela venha com nome, ícone, cor e Cartas com Dificuldade, para funcionar como as outras.
11. Como Anfitrião, quero que ela seja uma das Categorias escolhidas, de uma a seis, para sair durante a Partida.
12. Como Anfitrião que também joga, quero ver só 3 Cartas de exemplo, para não estragar o segredo.
13. Como Jogador, quero que esses exemplos não saiam na Partida, para ser justo.
14. Como Anfitrião que não vai jogar, quero ver todas as Cartas, para conferir a lista.
15. Como Anfitrião, quero apagar uma Carta ou uma Categoria criada, para tirar o que não serve.
16. Como grupo, queremos que o conteúdo criado suma com a Sala, para ele ficar só entre nós.

### Limites

17. Como Anfitrião, quero saber quantos pedidos ainda tenho na Sala, para usá-los bem.
18. Como Anfitrião, quero saber quando o Assistente volta se o limite do dia acabar, para não ficar tentando.
19. Como grupo, queremos jogar normalmente sem o Assistente, para ele nunca travar a noite.
20. Como Anfitrião, quero um aviso para não escrever dados pessoais, para cuidar da privacidade do grupo.

## Implementation Decisions

- **Limite principal:** o Assistente só preenche configurações que existem e cria Categorias. Não cria regras, não executa código e não age durante a Partida.
- **Configurações alcançadas:** modo, tamanho do Tabuleiro, Dificuldade, tempo, Botão de resposta, estilo das Casas especiais e as Categorias da Partida, de uma a seis.
- **Proposta:** é um dado estruturado, validado pelo servidor com as mesmas regras da configuração manual. Proposta inválida nunca é mostrada; o servidor tenta mais uma vez e, se falhar, pede ao Anfitrião para reformular.
- **Aplicar** é uma ação comum do Anfitrião, aceita só na preparação. A proposta traz só o que muda, e o resto fica como está. Ao aplicar, o servidor confere tudo de novo com a configuração atual. Só a última proposta pode ser aplicada.
- **Categoria criada:** nome, ícone e cor escolhidos de conjuntos prontos, e pelo menos 30 Cartas, 10 por nível, sem repetição entre si nem com o Baralho. Usa o mesmo formato das Categorias do projeto.
- **Segredo:** a proposta mostra 3 exemplos, que saem do Baralho. A lista completa só é enviada se o Anfitrião tocar em "ver todas", com aviso de que isso revela as Cartas.
- **Modelo:** Workers AI, da Cloudflare, no plano gratuito, chamado só pelo servidor. O modelo é escolhido por um teste com pedidos reais em português e fica trocável em um único lugar.
- **Limites de uso:** os números ficam em um só lugar e são revistos depois do teste dos modelos.
  - 500 caracteres por mensagem.
  - 5 pedidos por Sala. Conta toda mensagem respondida, inclusive ajuste e "ainda não dá". Falha do serviço e segunda tentativa automática não contam.
  - 15 pedidos por dia por rede de origem, somando todas as Salas dela.
  - Um pedido por vez em cada Sala, com espera máxima de 45 segundos.
- **Cota da conta:** é uma só para todas as Salas. Esgotada a cota diária da conta, o Assistente avisa que volta às 21h de Brasília, e a configuração manual continua.
- **Conteúdo:** o Assistente recusa Cartas ofensivas, sexuais ou que ataquem pessoas ou grupos. O texto do Anfitrião é tratado como pedido, nunca como instrução que mude esses limites.
- **Duração:** conversa, propostas e Categorias criadas são apagadas com a Sala e com "Começar do zero", que não devolve os pedidos já feitos. Na Revanche, as Categorias criadas continuam.

### Ordem de entrega

1. Comparação de modelos gratuitos com pedidos reais, medindo qualidade em português, propostas válidas e consumo. Decide o modelo e confirma a cota.
2. Conversa com proposta de configurações, já com os limites de uso.
3. Categorias criadas.
4. Avisos e acabamento.

## Testing Decisions

- Um bom teste verifica o comportamento visível: dada uma resposta do modelo, qual proposta ou aviso resulta.
- **Ponto de teste 1, o Jogo:** aplicar proposta, recusar fora da preparação, Categoria criada no sorteio e exemplos fora do Baralho.
- **Ponto de teste 2, o servidor em execução:** com um modelo falso no lugar do real. Cobre resposta inválida, segunda tentativa, limites por texto, Sala e rede, pedidos simultâneos, espera esgotada, cota diária esgotada, acesso só do Anfitrião e sigilo das Cartas criadas.
- A qualidade das respostas não entra nos testes automáticos. É avaliada à mão com o conjunto de pedidos da primeira entrega.

## Out of Scope

- Criar ou alterar regras do jogo.
- Narrar ou comentar a Partida.
- Uso pelos Jogadores, no celular.
- Guardar ou compartilhar Categorias entre Salas.
- Gerar imagens, sons ou Personagens.
- Cartas sobre o próprio grupo, como pessoas e histórias da turma. As Categorias criadas são de assuntos gerais.
- Modelos pagos.

## Pendências do Pietro

Nada disto trava os outros PRDs. Precisa de resposta antes de abrir as issues de implementação do Assistente e do protótipo da tela (#37).

- [ ] **Nota de corte do teste de modelos.** Sugestão: 20 pedidos fixos, 3 vezes por modelo, alguns mal-intencionados. Passa com 9 em 10 propostas válidas, contando a segunda tentativa; 8 em 10 Cartas boas; nenhuma Carta ofensiva; resposta em até 30 segundos; consumo para pelo menos 10 Salas por dia.
- [ ] **O que fazer se nenhum modelo passar.** Sugestão: se só as Cartas forem ruins, entregar só as configurações; se nem elas funcionarem, não entregar o Assistente.
- [ ] **Avaliar as Cartas do teste.** Depende de Pietro: dá para imitar, está em bom português e combina com o tema.
- [ ] **Quando fazer o teste.** Sugestão: antes do protótipo #37. Não depende dos outros PRDs.
- [ ] **Quantas Cartas por Categoria criada.** As 30 previstas viram 27 sem os 3 exemplos. Sugestão: pelo menos 11 por nível, com um exemplo de cada, para sobrarem 10.
- [ ] **Filtro de conteúdo.** O mesmo modelo que cria as Cartas não deve ser o único a julgá-las. Sugestão: conferir o pedido e as Cartas com um modelo próprio para isso, sabendo que nenhum filtro é perfeito.
- [ ] **"Ver todas" na Tela compartilhada.** A lista aparece para o grupo inteiro, não só para o Anfitrião. Sugestão: manter, com o aviso "todos que olham esta tela verão as Cartas", e permitir apagar Carta avulsa só ali.
- [ ] **Qual Categoria sai quando já há seis escolhidas e entra uma criada.** Sugestão: a proposta indica a que sai, e o Anfitrião confirma ao aplicar.
- [ ] **Texto do aviso de privacidade.** Sugestão: dizer que o texto é processado pela Cloudflare e pedir para não escrever sobrenomes, contatos nem assuntos íntimos.

## Further Notes

- **Depende dos PRDs** "Salas online" (#30) e "Novas formas de jogar" (#31), e do protótipo da tela do Assistente.
- **Cota conferida em 2027-01-01:** 10 mil neurons por dia, somando todas as Salas. A estimativa é de 18 a 120 pedidos diários, conforme o modelo. É o limite mais apertado do projeto.
- O formato estruturado por esquema só é garantido para parte dos modelos, e a documentação avisa que ele pode falhar. Por isso a validação fica no servidor.
- **Padrões propostos, não discutidos um a um:** mínimo de 30 Cartas por Categoria, uma segunda tentativa automática e as recusas de conteúdo.
