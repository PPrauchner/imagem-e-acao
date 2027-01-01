# Salas na Cloudflare no lugar do servidor Node na rede local

O jogo nasceu como um servidor Node no notebook do Anfitrião, para uma rede local. Para qualquer pessoa criar a própria Sala por um link, o servidor passa a ser um Worker da Cloudflare, com um Durable Object por Sala e WebSocket no lugar de Server-Sent Events. As ações continuam por HTTP: o WebSocket só leva as visões às telas. Foi a opção que combinou custo zero, funcionamento em qualquer rede e Partida preservada quando a Sala fica sem uso.

## Opções consideradas

- **Navegador do notebook como servidor, por WebRTC:** manteria o jogo no notebook, mas algumas redes bloqueiam a conexão direta e fechar a aba derruba a Sala.
- **Programa para baixar:** funciona sem internet, mas exige instalar, liberar o firewall e manter uma versão por sistema.
- **Servidor Node hospedado:** aproveitaria quase todo o código, mas o plano gratuito avaliado (Render) desliga após 15 minutos sem uso e perde os arquivos gravados.
- **Manter também o servidor Node, para jogar sem internet:** toda mudança na camada de conexão teria de ser feita e testada duas vezes.

## Consequências

- O `wrangler` vira a primeira dependência npm, só para desenvolver e publicar. O código do jogo continua sem dependências.
- Jogar sem internet deixa de ser uma promessa do produto.
- Ao passar da cota diária gratuita, as Salas param de funcionar até a cota ser renovada.
- A última versão com o servidor Node, aprovada em uma noite de jogo real, fica marcada com uma tag do Git. Ela é o plano B e a forma de jogar sem internet.
- O servidor Node sai do código quando a Partida completa funcionar no novo. Não há uma segunda noite de teste como condição.
