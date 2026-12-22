# 🍽️ Fuga de Little Richard

Jogo arcade 2D em pixel art, no estilo do dinossauro do Chrome, feito para a confra.

Na festa na casa do **Luciorito**, o **Little Richard** quebrou o prato da **Nonna**. Agora ele corre pela casa, pulando cadeiras, banquetas, vasos, coolers e pilhas de pratos, e se abaixa para fugir dos chinelos, colheres de pau e pratos que a Nonna arremessa. O Luciorito vem gritando logo atrás.

Às vezes aparece o **monstrinho Luciorito**: encoste nele para ganhar +500 pontos e 5 segundos de invencibilidade.

## Como jogar

| Ação | Teclado | Celular |
| --- | --- | --- |
| Pular (segure para pular mais alto) | `Espaço` / `↑` / `W` | botão **PULAR** ou toque na tela |
| Abaixar (no ar: cai mais rápido) | `↓` / `S` | botão **ABAIXAR** |
| Som liga/desliga | `M` | botão **SOM** |

A partir de 250 pontos a Nonna começa a arremessar coisas. Fique de olho no **!** acima dela.

O recorde fica salvo no navegador.

### Modo hardcore

Na tela inicial ou no game over, troque o modo com `←` / `→` (ou o botão **MODO**). No **hardcore** tudo corre com **2x a velocidade** e cada metro vale **2x os pontos**. A Nonna começa a arremessar mais cedo, a casa fica escura e avermelhada, e os olhos da Nonna e do Luciorito brilham vermelho de ódio. Cada modo tem o seu próprio recorde.

## Rodando localmente

O jogo é só HTML, CSS e JavaScript, sem build e sem dependências:

```bash
python3 -m http.server 8000
```

Depois abra <http://localhost:8000>. A página [`sprites.html`](sprites.html) mostra todas as artes ampliadas.

## Publicando no GitHub Pages

1. Crie um repositório no GitHub e faça o push desta pasta para a branch `main`.
2. No repositório, vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`, e salve.
4. Em um ou dois minutos o jogo fica disponível em `https://<seu-usuario>.github.io/<nome-do-repo>/`.

## Estrutura

```
index.html        página do jogo
sprites.html      galeria das artes
css/style.css     layout
js/sprites.js     pixel art: paleta + matrizes de todos os sprites
js/scenery.js     cenário com parallax (escada, cozinha, piscina, decoração da festa)
js/audio.js       efeitos sonoros 8-bit (WebAudio)
js/game.js        motor do jogo (estados, física, obstáculos, colisão, HUD)
```

Para editar um personagem, altere as linhas dele em `js/sprites.js`: cada caractere é um pixel da paleta `PAL`, e `.` é transparente.
