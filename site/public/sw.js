// Service worker do Meta OPTCG: deixa o site abrir sem internet (ex.: no local do torneio).
// Páginas e dados: rede primeiro, cópia guardada se a rede falhar.
// Arquivos com hash e imagens das cartas: cópia guardada primeiro.
const VERSION = 'v1';
const SHELL = `shell-${VERSION}`;
const DATA = `data-${VERSION}`;
const IMG = `img-${VERSION}`;
const IMG_MAX = 600;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', './data/editions.json', './data/cards.json'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(req)) ?? (await caches.match(req));
    if (hit) return hit;
    throw new Error('offline');
  }
}

async function cacheFirst(req, cacheName, max) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') {
    cache.put(req, res.clone());
    if (max) {
      const keys = await cache.keys();
      for (const k of keys.slice(0, Math.max(0, keys.length - max))) cache.delete(k);
    }
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'img.egmanevents.com') {
    e.respondWith(cacheFirst(req, IMG, IMG_MAX));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req, SHELL).catch(() => caches.match('./')));
  } else if (url.pathname.includes('/data/')) {
    e.respondWith(networkFirst(req, DATA));
  } else if (url.pathname.includes('/assets/')) {
    e.respondWith(cacheFirst(req, SHELL));
  }
});
