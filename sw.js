// ╔══════════════════════════════════════════════════════════════╗
// ║         VITORELLI — SERVICE WORKER (Nó Soberano)            ║
// ║         Holding Labriolag · Motor v12W · Offline-First       ║
// ╚══════════════════════════════════════════════════════════════╝

const CACHE_NAME    = 'vitorelli-v1';
const MOTOR_VERSION = 'Motor v12W';

const ARQUIVOS_CORE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './config.js',
  './manifest.json',
  './sw.js',
];

// ── INSTALL: pré-cache de todos os arquivos core ─────────────
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ARQUIVOS_CORE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

// ── ACTIVATE: limpa caches antigos ───────────────────────────
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// ── FETCH: Stale-While-Revalidate ────────────────────────────
// Responde imediatamente do cache (velocidade zero),
// enquanto busca versão atualizada em background.
self.addEventListener('fetch', function (e) {
  // Só intercepta GET
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(e.request).then(function (cached) {
        var networkFetch = fetch(e.request).then(function (response) {
          if (response && response.status === 200) {
            cache.put(e.request, response.clone());
          }
          return response;
        }).catch(function () {
          // Sem rede — silencioso, cached já foi entregue
          return null;
        });

        // Retorna do cache imediatamente (stale),
        // revalida em background (while-revalidate)
        return cached || networkFetch;
      });
    })
  );
});

// ── MENSAGEM: notificação de versão ──────────────────────────
self.addEventListener('message', function (e) {
  if (e.data && e.data.tipo === 'versao') {
    e.source.postMessage({ motor: MOTOR_VERSION, cache: CACHE_NAME });
  }
});
