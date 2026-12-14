# Jogo da Forca

Jogo educativo infantil em português — versão sem cordas nem enforcamento.
A cada letra errada, uma parte do boneco aparece; ao perder, uma chuva cai sobre ele.

## Como jogar

Abra `index.html` no navegador. Escolha um nível (Iniciante, Intermediário, Avançado ou Impossível) e clique nas letras para descobrir a palavra secreta.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `jogo-da-forca`).
2. Envie os arquivos deste diretório para o branch `main`:
   ```
   index.html
   icon.svg
   apple-touch-icon.png
   favicon-16.png
   favicon-32.png
   favicon-192.png
   manifest.webmanifest
   README.md
   .nojekyll
   ```
3. No repositório: **Settings → Pages → Source: Deploy from branch → Branch: main / (root)**.
4. Em poucos minutos o jogo estará disponível em `https://SEU-USUARIO.github.io/jogo-da-forca/`.

## Estrutura

- `index.html` — jogo completo (HTML + CSS + JS em um só arquivo).
- `icon.svg` — ícone do app.
- `.nojekyll` — evita processamento Jekyll no GitHub Pages.

## Design

Cores e estilo baseados no ícone: fundo areia, madeira quente, boneco navy e letras coloridas (azul, verde, laranja, amarelo, vermelho, roxo). Layout responsivo com foco em iPhone e adaptável para iPad.
