
/* CACHE CONFIGURATION */

const CACHE_PREFIX = 'maple-protein-';
const CACHE = CACHE_PREFIX + 'v1.5';

/* AUTOMATIC PRECACHE INVENTORY */

const FILES = /* MAPLE_PRECACHE_FILES */ [];

if (!Array.isArray(FILES) || FILES.length === 0) {
  throw new Error("Offline cache inventory is missing.");
}


/* INSTALL SERVICE WORKER */

self.addEventListener('install', event => {
  const requests = FILES.map(path =>
    new Request(new URL(path, self.registration.scope), {
      cache: 'reload'
    })
  );

  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(requests))
  );
});


/* ACTIVATE SERVICE WORKER */

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))
    ))
  );
});


/* SERVE THE ACTIVE RELEASE */

async function serve(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);

  if (cached) return cached;

  if (request.mode === 'navigate') {
    const page = await cache.match('./index.html');

    if (page) return page;
  }

  return fetch(request);
}


self.addEventListener('fetch', event => {
  const { request } = event;

  if (
    request.method === 'GET' &&
    request.url.startsWith(self.registration.scope)
  ) {
    event.respondWith(serve(request));
  }
});
