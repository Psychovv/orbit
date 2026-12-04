// Orbit PWA Service Worker
//
// - Só GET do próprio site. API, POST e outros domínios passam direto (dados sempre do servidor).
// - `/_next/static/*` tem hash no nome: cache primeiro, rede se faltar.
// - Páginas: rede primeiro; sem rede, a página offline.
// - Ícones e manifest: devolve o do cache e atualiza em segundo plano.
//
// Suba CACHE_VERSION quando mudar esta lógica: o activate apaga os caches antigos.
const CACHE_VERSION = 'v2';
const STATIC_CACHE = `orbit-static-${CACHE_VERSION}`;
const PAGES_CACHE = `orbit-pages-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline.html';
const PRECACHE = [OFFLINE_URL, '/icon.svg', '/icon-192.png', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('orbit-') && key !== STATIC_CACHE && key !== PAGES_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached ?? network;
}

async function networkFirstPage(request) {
  try {
    return await fetch(request);
  } catch {
    // Páginas não ficam no cache: cada uma traz a sessão e um nonce de CSP próprios.
    const offline = await caches.match(OFFLINE_URL);
    return offline ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (PRECACHE.includes(url.pathname) || /\.(png|svg|ico|webp)$/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
