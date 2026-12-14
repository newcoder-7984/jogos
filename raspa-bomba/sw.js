// Endereço antigo: apaga a cópia guardada e se desliga.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('raspa-bomba')).map(k => caches.delete(k)))).then(() => self.registration.unregister())));
