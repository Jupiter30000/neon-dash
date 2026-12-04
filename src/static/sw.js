// Офлайн-режим. Версия и список файлов подставляются при сборке.
const CACHE = 'neon-dash-__VERSION__';
const ASSETS = ['__ASSETS__'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE)
        .then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' }))))
        .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('neon-dash-') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== location.origin) return;
    if (url.pathname.endsWith('/community.json')) {
        // Список уровней: сначала сеть, кэш только без интернета
        e.respondWith(fetch(e.request).then(res => {
            if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('community.json', copy)); }
            return res;
        }).catch(() => caches.open(CACHE).then(c => c.match('community.json'))));
        return;
    }
    // Только свой кэш: пока ставится новая версия, файлы двух версий не должны смешиваться
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
