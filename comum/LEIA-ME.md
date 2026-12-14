# Regra de tela para todos os jogos

Todo jogo precisa funcionar bem **no celular (prioridade) e no iPad**, **em pé e deitado**,
com casas, botões e textos que **crescem em telas maiores**.

## Como fazer
1. No `<head>`, antes do `<style>` do jogo:
   ```html
   <link rel="stylesheet" href="../comum/telas.css">
   <script src="../comum/telas.js"></script>
   ```
2. Tamanhos em `calc(N * var(--u))` em vez de `Npx`. `--u` vale 1px no celular e cresce até ~2px no iPad.
   O layout é pensado para o celular; no iPad tudo cresce junto.
3. Tabuleiros/canvas: calcule o tamanho a partir do espaço livre e recalcule em `Telas.aoMudar(fn)`
   (chamado ao girar ou redimensionar). Canvas: use `Telas.dpr()` para não borrar no iPad.
4. Deitado (`@media (orientation: landscape)`): coloque controles/teclado **ao lado** do tabuleiro,
   não embaixo, para caber no celular deitado.
5. Margens seguras do iPhone: `var(--topo)`, `var(--base)`, `var(--esq)`, `var(--dir)`.
6. Não travar orientação no manifest (sem `"orientation"`), a menos que o jogo só faça sentido deitado;
   nesse caso, mostrar "vire o celular" só no celular, nunca no iPad.
7. App instalável: `manifest.webmanifest`, ícones `img/icone-180/192/512.png`, `sw.js`
   (inclua `../comum/telas.css` e `../comum/telas.js` em ARQUIVOS) e `Telas.instalar('sw.js')`.
   Ao mudar qualquer arquivo, aumente `VERSAO` no `sw.js`.

8. **Botão de voltar:** toda tela inicial do jogo precisa do botão **"← Jogos do Bê"**, que volta para a página
   inicial (no app em tela cheia não existe o voltar do navegador): `Telas.voltar('#tela-inicial')`.
   Ele fica fixo no canto superior esquerdo (mesma posição em todos os jogos) e só aparece com aquela tela.
   Deixe esse canto livre na tela inicial. Se o jogo tem barra no topo, use `{ naBarra: true, antes: true }`
   e esconda o botão durante a partida, para a criança não sair sem querer.
   Também adicione o jogo como cartão na página inicial (`index.html` da raiz).

## Testar antes de publicar
`node comum/testar-telas.js minha-pasta/` gera prints em iPhone (390×844), iPad mini (744×1133)
e iPad Pro (1024×1366), em pé e deitado. Confira se nada fica cortado e se no iPad tudo ficou maior.
