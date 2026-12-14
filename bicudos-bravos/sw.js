// Guarda o jogo no aparelho para abrir rápido e funcionar sem internet.
// Ao publicar mudanças, aumente a VERSAO para os aparelhos baixarem a nova.
const VERSAO = 'bicudos-v11';
const ARQUIVOS = ['./', 'index.html', 'nucleo.js', 'matter.min.js', 'manifest.webmanifest', '../comum/telas.css', '../comum/telas.js',
  'img/lasca.svg', 'img/gelinho.svg', 'img/rocha.svg', 'img/faisca.svg', 'img/furao.svg', 'img/brasa.svg', 'img/bagunco.svg', 'img/roiroi.svg',
  'img/elequitero.svg', 'img/queimada.svg', 'img/azetouro.svg', 'img/bolacha.svg', 'img/ovaldo.svg', 'img/ditoquio.svg', 'img/pegasosdo.svg',
  'img/icone-180.png', 'img/icone-192.png', 'img/icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Rede primeiro (pega a versão nova quando há internet); sem internet, usa a cópia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
