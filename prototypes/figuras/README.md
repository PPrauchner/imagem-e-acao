# Teste das 16 figuras

Página descartável da issue #49: 16 figuras, um Tabuleiro de 40 Casas e um dado rolando na mesma cena, com três cenários. Será apagada quando o Tabuleiro real estiver pronto.

## Como rodar

```
node prototypes/figuras/server.js
```

Abra http://localhost:4749, deixe o navegador em tela cheia (F11) com a tela em 1080p e clique em "Medir por 20 segundos".

Testes da trilha e do dado: `node --test prototypes/figuras/figures.test.js`.

## Licenças

| O que | Versão | Licença | Onde está |
|---|---|---|---|
| Three.js | 0.188.0 | MIT | `vendor/three/LICENSE` |
| Mini Characters, da Kenney (figuras) | 2.0 | CC0 | `models/mini-characters/License.txt` |
| Fantasy Town Kit, da Kenney | 2.0 | CC0 | `models/fantasy-town/License.txt` |
| Castle Kit, da Kenney | 2.0 | CC0 | `models/castle/License.txt` |
| Mini Forest, da Kenney | 1.0 | CC0 | `models/mini-forest/License.txt` |
| Survival Kit, da Kenney | 2.0 | CC0 | `models/survival/License.txt` |

Nos arquivos do Three.js, só mudaram os caminhos dos `import`. Os modelos perderam as animações que a página não usa e os dados de tangente. Para gerá-los de novo, descompacte cada pacote em uma pasta com o nome do zip, sem o `kenney_`, e rode `node prepare-models.js <pasta>`.
