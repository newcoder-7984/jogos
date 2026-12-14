// Ajuda comum de tela para todos os jogos (celular e iPad, em pé e deitado).
// Uso: <script src="../comum/telas.js"></script> no <head> ou antes do script do jogo.
//  - Marca o <html> com as classes: em-pe | deitado, celular | tablet.
//  - Telas.aoMudar(fn): chama fn agora e sempre que a tela girar ou mudar de tamanho.
//  - Telas.u(): valor da unidade --u em px (1 no celular, maior no iPad), para canvas/JS.
//  - Telas.dpr(): densidade de pixels (até 2) para desenhar canvas sem borrar.
//  - Telas.instalar('sw.js'): registra o service worker (app instalável e offline).
//  - Telas.voltar(el): põe o botão "← Jogos do Bê" (volta à página inicial) na tela inicial do jogo.
(function () {
  const raiz = document.documentElement, fns = [];
  let sonda = null, espera = 0;
  // App aberto pela Tela de Início no iPhone/iPad: o iOS cobre o topo com uma faixa embaçada (barra de status).
  const appIOS = (navigator.standalone === true) ||
    (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 &&
     matchMedia('(display-mode: standalone)').matches);
  raiz.classList.toggle('app-ios', appIOS);
  function marca() {
    const w = innerWidth, h = innerHeight, tablet = Math.min(w, h) >= 600;
    // altura da faixa: iPhone em pé ~ 62px; iPhone deitado 16px; iPad 34px
    if (appIOS) raiz.style.setProperty('--barra-ios', (tablet ? 34 : (w > h ? 16 : 62)) + 'px');
    raiz.classList.toggle('deitado', w > h); raiz.classList.toggle('em-pe', w <= h);
    raiz.classList.toggle('tablet', tablet); raiz.classList.toggle('celular', !tablet);
  }
  function avisa() { fns.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  function mudou() {
    marca(); avisa();
    // iOS às vezes só acerta o tamanho um pouco depois de girar
    clearTimeout(espera); espera = setTimeout(() => { marca(); avisa(); }, 300);
  }
  addEventListener('resize', mudou);
  addEventListener('orientationchange', mudou);
  if (window.visualViewport) visualViewport.addEventListener('resize', mudou);
  marca();
  window.Telas = {
    aoMudar(fn) { fns.push(fn); fn(); },
    u() {
      if (!sonda) {
        sonda = document.createElement('div');
        sonda.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:calc(100 * var(--u, 1px));height:0';
        (document.body || raiz).appendChild(sonda);
      }
      return (sonda.getBoundingClientRect().width / 100) || 1;
    },
    dpr() { return Math.min(window.devicePixelRatio || 1, 2); },
    deitado() { return innerWidth > innerHeight; },
    tablet() { return Math.min(innerWidth, innerHeight) >= 600; },
    // Botão "← Jogos do Bê" que volta para a página inicial. Coloque na tela inicial do jogo.
    // Por padrão fica fixo no canto superior esquerdo. opcoes: { naBarra: true } para ficar dentro
    // de uma barra do jogo (no fluxo), { antes: true } para entrar como primeiro item.
    voltar(dentro, opcoes) {
      opcoes = opcoes || {};
      const a = document.createElement('a');
      a.className = 'voltar-inicio' + (opcoes.naBarra ? ' na-barra' : '');
      a.href = opcoes.destino || '../'; a.setAttribute('aria-label', 'Voltar para Jogos do Bê');
      a.innerHTML = '<span class="seta">←</span><span>Jogos do <b>Bê</b></span>';
      const alvo = typeof dentro === 'string' ? document.querySelector(dentro) : (dentro || document.body);
      if (opcoes.antes) alvo.insertBefore(a, alvo.firstChild); else alvo.appendChild(a);
      return a;
    },
    instalar(sw) {
      if ('serviceWorker' in navigator && location.protocol !== 'file:')
        addEventListener('load', () => navigator.serviceWorker.register(sw || 'sw.js').catch(() => {}));
    }
  };
})();
