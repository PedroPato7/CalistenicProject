const CACHE_NAME = 'duocalistenia-pwa-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './exercises-data.js',
  './exercise-guides.js',
  './default-profiles.js',
  './cloud-config.js',
  './cloud-sync.js',
  './media-store.js',
  './competition.js',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png'
];

function shouldBypassCache(request) {
  if (!request || request.method !== 'GET') return true;

  const acceptHeader = request.headers ? request.headers.get('accept') || '' : '';
  if (acceptHeader.indexOf('text/event-stream') !== -1) {
    return true;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(request.url);
  } catch (_) {
    return true;
  }

  if (parsedUrl.origin !== self.location.origin) {
    return true;
  }

  const host = parsedUrl.hostname || '';
  if (
    host.indexOf('firebaseio.com') !== -1 ||
    host.indexOf('firebasedatabase.app') !== -1 ||
    host.indexOf('googleapis.com') !== -1
  ) {
    return true;
  }

  if (parsedUrl.pathname.indexOf('.apk') !== -1) {
    return true;
  }

  return false;
}

async function cleanRedirectedResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (url) => {
          const res = await fetch(url, { cache: 'reload' });
          if (res && res.ok) {
            const cleanRes = await cleanRedirectedResponse(res);
            await cache.put(url, cleanRes);
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (shouldBypassCache(event.request)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(async (networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const cleanRes = await cleanRedirectedResponse(networkResponse.clone());
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, cleanRes);
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return (
            (await caches.match('./index.html', { ignoreSearch: true })) ||
            (await caches.match('./', { ignoreSearch: true }))
          );
        }
        return undefined;
      })
  );
});
