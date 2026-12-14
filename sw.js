// Página "Jogos do Bernardo": guarda a página inicial para abrir rápido e sem internet.
// Cada jogo tem o seu próprio sw.js. Ao publicar mudanças aqui, aumente a VERSAO.
const VERSAO = 'inicio-v10';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'comum/telas.css', 'comum/telas.js',
  'img/icone-180.png', 'img/icone-192.png', 'img/icone-512.png',
  'bicudos-bravos/img/icone-180.png', 'campo-minado/img/icone-180.png', 'snake/img/icone-180.png',
  'forca/apple-touch-icon.png', 'sudoku/img/icone-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('inicio-') && k !== VERSAO).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Só cuida dos arquivos da página inicial; o resto vai direto para a rede.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), base = new URL('./', self.registration.scope);
  const caminho = u.pathname.slice(base.pathname.length);
  if (u.origin !== base.origin || !ARQUIVOS.includes(caminho || './')) return;
  e.respondWith(fetch(e.request).then(r => {
    const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
